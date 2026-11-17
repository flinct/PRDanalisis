# DevOps untuk SatuInbox — Performance, Stability & Zero-Downtime Deployment

> **Tipe:** Reference analysis (non-decision-bearing). Dasar: arsitektur nyata dari `Memory/CLAUDE-be.md` + evidence code-verified dari `Assessments/audit/detail-infra/satuinbox-infra-audit.md` dan `Assessments/audit/_source/2026-09-02-*-audit-master.md`.
> **Tanggal:** 2026-10-23 · **Author:** Dany Christian (Product Manager)
> **Scope:** apa yang bisa dikerjakan seorang DevOps di SatuInbox untuk (1) performance, (2) stability, (3) deployment — khususnya menggantikan deploy-malam-hari dengan strategi zero-downtime.

---

## 0. Konteks: Apa yang Sudah Ada

SatuInbox = **SaaS multi-tenant**, 20 microservices NestJS/Nx, gRPC+mTLS sync, RabbitMQ async, MongoDB 8 (DB-per-service, self-hosted sejak migrasi dari Atlas April 2026), Redis, Socket.IO, FE Next.js. Jalan di **EKS (Kubernetes)**, GitLab CI.

**Sudah bagus (jangan dibongkar):**

| Area | Status |
|---|---|
| Autoscaling | HPA + VPA + Cluster Autoscaler, spot-node mix |
| Availability | PodDisruptionBudget (PDB) terpasang, Node Termination Handler |
| Observability stack | Prometheus, Grafana, Loki, Promtail, MongoDB Exporter, YACE — **terpasang** |
| Quality gate | SonarQube aktif di CI (BE) |
| Security transport | mTLS antar service, Helmet, Argon2, webhook signature verify |

**Masalah intinya bukan arsitektur — tapi operational maturity.** Tiga titik lemah paling relevan untuk DevOps:
- **SPOF:** API Gateway & WhatsApp service single-replica.
- **Blind production:** metrik dikumpulkan tapi **0 alerting rule** → tak ada yang di-page saat gagal.
- **Deploy berisiko:** tidak ada canary/blue-green, readiness probe cuma liveness → inilah akar kenapa deploy "harus malam".

---

## 1. Performance — Yang Bisa Dikerjakan DevOps

Semua di bawah ini code-verified (bukan asumsi).

### 1.1 Quick wins (hitungan jam, zero tolerance perf impact terpenuhi)

| # | Masalah | Evidence | Aksi | Dampak |
|---|---|---|---|---|
| P1 | `refetchOnReconnect` tidak aktif di FE | `makeQueryClientHelper.ts:11-12` — hanya `refetchOnWindowFocus:false` + `staleTime:2m` | Tambah `refetchOnReconnect:true` | Hilangkan stale list pasca socket putus — ini akar unread-counter inkonsisten |
| P2 | Socket singleton tanpa reconnect config eksplisit | `packages/helpers/src/socket.ts` + `use-socket-connection.ts` dua sumber config bentrok | Satukan `reconnection/attempts/delay` di satu tempat | Hilangkan reconnect-loop tak terbatas vs reconnect berhenti terlalu cepat |
| P3 | Compound index chat-list filter belum ada | audit P-01 (register #21) | Tambah compound index untuk irisan `Inbox × Channel × Team × RBAC` + migration | Query chat list p95 turun; ini hot path #1 |
| P4 | `$regex` user-input tanpa escape di 10+ lokasi | audit H-S2 | `escapeRegex()` di semua call site | Cegah regex-DoS (query lambat dari input jahat) sekaligus perf |

### 1.2 Structural (hari–minggu)

- **Aktifkan Atlas Search dengan benar.** PERF-02: flag `GLOBAL_SEARCH_ATLAS_ENABLED` didokumentasikan tapi property `ENABLED` **tidak ada di kode** (`base.constant.ts:216` cuma `CONVERSATIONS_INDEX`); code-path Atlas ada tapi gate-nya mungkin dead/selalu truthy. DevOps action: verifikasi index Atlas benar-benar dibuat di MongoDB production, pastikan gate flag berfungsi, baru klaim "search cepat". Sampai itu, **jangan anggap global search sudah cepat di produksi.**
- **MongoDB tuning.** Pool size per service sudah dibedakan (conversation terbesar, max 20). DevOps: pantau `mongodb-exporter` untuk slow query + connection saturation, tambah index dari query plan nyata, bukan tebakan.
- **gRPC caching.** Repo punya `@GrpcCacheable` + Redis. Audit pola hot-path cross-service yang masih synchronous → pindahkan ke denormalized snapshot via event (pola yang sudah dipakai conversation).

### 1.3 Load testing (wajib sebelum klaim NFR)

PERF-04: **tidak ada tooling load test** (`k6|artillery|locust` → nihil). NFR PRD (`send handoff ≤1.5s`, `status query ≤600ms`, `10k+ recipients`; broadcast 10k ≈ 13 jam wall-clock) **belum pernah diverifikasi**.

DevOps action: tambah CI stage `performance` dengan k6 untuk: chat-list query p95, broadcast send-handoff, socket emission throughput. Jalankan terjadwal (nightly/pre-release), bukan tiap commit.

---

## 2. Stability / Reliability — Yang Bisa Dikerjakan DevOps

### 2.1 Hilangkan SPOF (prioritas tertinggi)

```
          SEKARANG (SPOF)                      TARGET
   ┌──────────────────────────┐      ┌──────────────────────────┐
   │  API Gateway  × 1 replica │      │  API Gateway  × ≥2 (HPA) │
   │  (satu-satunya pintu)     │      │  min 2, scale on CPU/RPS │
   └──────────────────────────┘      └──────────────────────────┘
   crash gateway = TOTAL OUTAGE        crash 1 pod = pod lain ambil alih

   ┌──────────────────────────┐      ┌──────────────────────────┐
   │  WhatsApp svc × 1 replica │      │  WA svc + session persist │
   │  Baileys stateful, pinned │      │  recover cepat; WA API    │
   │  crash = semua sesi hilang│      │  utk akun non-kritis      │
   └──────────────────────────┘      └──────────────────────────┘
```

| # | Masalah | Fix | Effort |
|---|---|---|---|
| S1 | **API Gateway single-replica** — satu-satunya pintu HTTP/WS, hanya VPA | Tambah HPA, `minReplicas: 2` | ~1 jam |
| S2 | **WhatsApp single-replica stateful** — Baileys pinned, crash = sesi hilang, perlu re-auth | Session persistence utk recovery cepat; long-term migrasi akun non-kritis ke WA Business API | hari–minggu |
| S3 | **Single NAT Gateway** — semua outbound lewat satu GW | NAT redundan per-AZ | 1 hari |

### 2.2 Health & graceful lifecycle (ini kunci deploy aman — lihat §3)

OPS-01: endpoint `/health` ada tapi **cuma liveness** (up/down). Tidak ada readiness (DB connected? RabbitMQ connected? Socket.IO ready?). Akibatnya K8s route traffic ke pod yang "up" tapi belum siap → error saat rolling update.

DevOps action:
- Tambah **`/readyz`** di semua service: ping MongoDB + cek channel RabbitMQ + gRPC health check.
- Tambah **`preStop` hook + `terminationGracePeriodSeconds`** → pod berhenti terima traffic, drain in-flight request, baru mati. **Tanpa ini, rolling update tetap putus koneksi.**
- Pastikan Socket.IO client re-handshake mulus saat pod lama drain (sticky session / connection draining di ingress).

### 2.3 Resilience antar service

| # | Masalah | Fix |
|---|---|---|
| S4 | **No circuit breaker** di gRPC — gateway hang saat downstream gagal | Circuit breaker + timeout per gRPC client (1 hari) |
| S5 | **DLX cuma di conversation-service** — service lain diam-diam drop message | Audit semua queue RabbitMQ, pasang Dead Letter Exchange + DLQ consumer |
| S6 | **No NetworkPolicy** — any pod → any pod | Default-deny NetworkPolicy (1 hari) |
| S7 | RabbitMQ quorum/cluster + Redis cluster mode **undocumented** | Verifikasi & konfigurasi quorum queue (tahan node loss) |

### 2.4 Observability → bikin "mata" produksi

S-2: Prometheus mengumpulkan metrik tapi **0 PrometheusRule / alerting**. Monitoring yang ada cuma cron akun SAP (GitHub Actions 4×/hari), **bukan** system health.

DevOps action — pasang alert (via Alertmanager → Google Chat, channel sudah dipakai di PRD Broadcast):
- `pod-not-ready > 5m`
- `MongoDB replica-set unhealthy`
- `gRPC error rate > 5%`
- `memory > 85%`
- `RabbitMQ queue depth` (backlog), `SLA breach rate`, `socket disconnect storm`
- **Distributed tracing** (OpenTelemetry + Jaeger/Tempo) — untuk debug latency lintas 20 service.

### 2.5 Backup / DR

- H-A6: backup CronJob **terdokumentasi tapi belum terverifikasi jalan** → DevOps: verifikasi (5 menit, tinggi prioritas).
- H-A7: **RPO 24 jam** (backup harian) → tambah oplog/PITR untuk turunkan potensi kehilangan data.
- Runbook (OPS-04) belum ada: tulis minimal untuk service-down, queue backlog, socket storm, WA disconnect massal, DB failover.

---

## 3. Deployment — Mengganti "Deploy Malam Hari"

### 3.1 Kenapa sekarang terpaksa malam hari?

Deploy malam = gejala, bukan solusi. Akar teknisnya:

```
  Deploy siang hari SEKARANG berisiko karena:
  ─────────────────────────────────────────────
  1. Readiness probe cuma liveness  → traffic masuk ke pod belum siap → error burst
  2. Tak ada graceful shutdown      → in-flight request + socket keputus saat pod mati
  3. Tak ada canary/blue-green      → bug baru langsung kena 100% user, tak ada rem
  4. Tak ada alerting               → kalau rusak, baru tahu dari komplain customer
  5. Rollback manual, 20 service    → recovery lambat & rawan versi tak konsisten (QA-03)
  ─────────────────────────────────────────────
  → "Aman"-nya didapat dengan cara menghindari user (deploy jam sepi), bukan dengan
    membuat deploy itu sendiri aman.
```

Masalah: SaaS multi-tenant lintas zona waktu — "malam" relatif; selalu ada tenant aktif. Deploy malam juga membebani tim (kerja larut), memperlambat frekuensi rilis, dan tetap tidak menjamin zero-downtime.

### 3.2 Alternatif yang lebih baik (urut dari paling cepat diadopsi)

#### Fondasi dulu (prasyarat semua strategi di bawah)
Rolling update yang benar **butuh** §2.2: readiness probe + graceful shutdown + `maxUnavailable:0 / maxSurge:1`. Tanpa ini, strategi apa pun tetap putus. **Ini pekerjaan pertama.**

#### Tingkat 1 — Rolling Update + Readiness (deploy kapan saja, zero-downtime)
```
   Pod v1  Pod v1  Pod v1          ← traffic penuh
      │       │       │
   [+Pod v2 ready?]──ya──► route ke v2, drain v1 (preStop), matikan
      ▼
   Pod v2  Pod v1  Pod v1  → ... → Pod v2  Pod v2  Pod v2
   Satu per satu, selalu ada kapasitas melayani. 0 downtime.
```
- **Cukup untuk 90% deploy** begitu readiness + graceful shutdown jalan.
- Tidak butuh tooling tambahan — ini native Kubernetes Deployment.
- **Menghapus kebutuhan deploy malam untuk rilis biasa.**

#### Tingkat 2 — Canary (Argo Rollouts) untuk service kritis
Audit M-A6 merekomendasikan evaluasi Argo Rollouts. Untuk `api-gateway` + `conversation-service`:
```
   v2 terima 5% traffic → pantau error rate/latency 10 menit
        │ sehat?
        ├─ ya  → 25% → 50% → 100% (promote otomatis)
        └─ tidak → auto-rollback ke v1 (user dampak minimal, bukan 100%)
```
- Butuh **alerting/metrics (§2.4) lebih dulu** — canary tanpa metrik = buta.
- Mengubah rollback dari "manual, panik, 20 service" jadi otomatis & terbatas.

#### Tingkat 3 — Blue-Green untuk rilis high-risk (migrasi besar)
```
   BLUE (v1, live) ──100% traffic
   GREEN (v2) di-deploy penuh, di-smoke-test terpisah
   switch ingress → GREEN jadi live, BLUE standby
   masalah? switch balik ke BLUE dalam detik (instant rollback)
```
- Dipakai untuk rilis berisiko tinggi di critical path (audit QA-03 menyarankan blue-green untuk conversation-service + api-gateway).
- Biaya: butuh kapasitas 2× sementara.

#### Pelengkap wajib — Feature Flags (decouple deploy dari release)
- SatuInbox **sudah punya pola feature flag** (`GLOBAL_SEARCH_ATLAS_ENABLED`, dll, default OFF).
- Perluas: deploy kode kapan saja (dark), **aktifkan fitur** terpisah lewat flag — bisa di jam sepi atau bertahap per-tenant, **tanpa deploy ulang**.
- Ini memisahkan "deploy" (teknis, zero-downtime kapan saja) dari "release" (bisnis, kapan fitur dinyalakan). Inilah pengganti paling bersih untuk "harus malam".

### 3.3 Catatan khusus yang mem-blok zero-downtime

| Hambatan | Kenapa penting | Aksi |
|---|---|---|
| **Schema/DB migration** | Migrasi breaking + rolling update = v1 & v2 jalan bareng di DB berbeda schema | Pakai **expand-contract** (backward-compatible migration): tambah kolom → deploy baca-dua-skema → backfill → hapus lama. Rollback DB undocumented (audit Low) → dokumentasikan. |
| **WhatsApp stateful (S2)** | Rolling WA svc = sesi Baileys hilang | Butuh session persistence dulu; sampai itu, WA svc di-deploy terjadwal + reconnect otomatis |
| **`maxUnavailable:1` di node MongoDB** | Rolling node MongoDB lambat (audit Low) | Tuning drain MongoDB RS, pastikan PDB tidak terlalu agresif (M-A5: channel-service `minAvailable:3`) |
| **Socket.IO long-lived connections** | Client putus saat pod drain | Connection draining di ingress + reconnect config (P2) + `refetchOnReconnect` (P1) |

---

## 4. Tabel Prioritas (Quick Win vs Long-Term)

| Prioritas | Item | Kategori | Effort | Blokir deploy siang? |
|---|---|---|---|---|
| 🔴 P0 | HPA API Gateway min 2 replica (S1) | Stability | ~1 jam | Ya (SPOF) |
| 🔴 P0 | Alerting rules Prometheus (S-2) | Stability | 1 hari | Ya (blind) |
| 🔴 P0 | Readiness probe `/readyz` semua service (OPS-01) | Deploy | 1–2 hari | **Ya (fondasi)** |
| 🔴 P0 | Graceful shutdown (preStop + grace period) | Deploy | 1 hari | **Ya (fondasi)** |
| 🟠 P1 | `refetchOnReconnect:true` (P1) | Perf | jam | — |
| 🟠 P1 | Reconnect config socket tunggal (P2) | Perf | jam | — |
| 🟠 P1 | Verifikasi backup CronJob jalan (H-A6) | DR | 5 menit | — |
| 🟠 P1 | Circuit breaker gRPC (S4) | Stability | 1 hari | — |
| 🟠 P1 | Audit DLX semua queue (S5) | Stability | hari | — |
| 🟠 P1 | Compound index chat list (P3) | Perf | 2 hari | — |
| 🟡 P2 | Rolling update zero-downtime (Tingkat 1) | Deploy | setelah fondasi | **menghapus deploy-malam** |
| 🟡 P2 | k6 load test di CI (PERF-04) | Perf | 3 hari | — |
| 🟡 P2 | NetworkPolicy default-deny (S6) | Stability | 1 hari | — |
| 🟡 P2 | Distributed tracing OTel (§2.4) | Observability | minggu | — |
| 🟢 P3 | Canary via Argo Rollouts (Tingkat 2) | Deploy | minggu | upgrade safety |
| 🟢 P3 | Blue-green critical path (Tingkat 3) | Deploy | minggu | rilis high-risk |
| 🟢 P3 | PITR / oplog backup, RPO < 24h (H-A7) | DR | minggu | — |
| 🟢 P3 | Expand-contract migration pattern | Deploy | ongoing | migrasi besar |

---

## 5. Urutan Eksekusi (Roadmap DevOps)

```
  MINGGU 1 — Stop the bleeding + fondasi deploy
  ├─ HPA gateway ≥2 (hapus SPOF)
  ├─ Alerting dasar (pod-not-ready, MongoDB RS, gRPC error, memory)
  ├─ Verifikasi backup jalan
  └─ MULAI readiness probe + graceful shutdown  ◄── fondasi zero-downtime

  BULAN 1 — Harden + zero-downtime deploy aktif
  ├─ Selesaikan readiness/graceful → Rolling Update zero-downtime  ◄── STOP deploy malam utk rilis biasa
  ├─ Circuit breaker gRPC, audit DLX, NetworkPolicy
  ├─ Compound index + refetchOnReconnect + reconnect config
  └─ k6 load test stage di CI

  KUARTAL 1 — Mature
  ├─ Distributed tracing (OTel)
  ├─ Canary (Argo Rollouts) utk gateway + conversation-service
  ├─ Blue-green utk rilis high-risk
  ├─ WhatsApp session persistence (hapus SPOF stateful)
  ├─ Expand-contract migration + rollback DB terdokumentasi
  └─ PITR (turunkan RPO dari 24 jam)
```

**Inti jawaban deployment:** deploy malam hari bukan strategi — itu kompensasi atas 4 kekurangan (no readiness, no graceful shutdown, no canary, no alerting). Perbaiki keempatnya → **rolling update + feature flags** memungkinkan deploy kapan saja tanpa downtime, dengan **canary/blue-green + auto-rollback** sebagai jaring pengaman untuk rilis berisiko. Itu lebih baik dari deploy malam di setiap dimensi: zero-downtime nyata, rollback otomatis, frekuensi rilis naik, tim tidak begadang.

---

## Sumber

- `Memory/CLAUDE-be.md` — arsitektur BE (20 service, stack, infra defaults, feature flags, deployment notes)
- `Memory/global-memory.md` — SaaS multi-tenant only, hot paths, dependency map
- `Assessments/audit/detail-infra/satuinbox-infra-audit.md` — 69 temuan infra code-verified (SPOF, alerting, HPA/VPA, PDB, backup, canary)
- `Assessments/audit/_source/2026-09-02-satuinbox-comprehensive-system-audit-master.md` — PERF-01..04, OPS-01..04, QA-03 rollback
