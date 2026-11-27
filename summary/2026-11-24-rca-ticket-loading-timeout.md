# 2026-11-24 — RCA: Ticket loading sampai timeout (10–11 WIB)

**Tipe tugas:** Bug/incident investigation (RCA, log & metric evidence via Grafana/Loki/Prometheus).
**Author:** Dany Christian (PM) / Hermes agent. **Status:** Root cause teridentifikasi, confidence tinggi.

## Kronologi (WIB, 24 Nov 2026)

| Waktu | Kejadian |
|---|---|
| 09:00 | SLA cron: 67x `VersionError` (write contention doc ticket) — noise, bukan penyebab |
| 09:51–09:56 | Pod ticket-service lama (`tckfz`, `xm6sm`) mulai diganti; boot gelombang pertama |
| 10:00:33 | 2 node spot (`ip-192-168-180-240` m6i.large, `ip-192-168-129-208` m5.large) kena **REBALANCE_RECOMMENDATION** (AWS spot) |
| 10:01:27 | **SPOT_ITN** (interruption notice) → NTH drain node `129-208` |
| 10:02:16 | NTH drain node `180-240`. Evict `ticket-service-5wgcj` **DITOLAK PDB** (`Cannot evict pod as it would violate the pod's disruption budget`) → retry tiap 5 detik selama 2 menit |
| 10:04:16 | `global timeout reached: 2m0s` — evict gagal, **node tetap mati → pod di-hard-kill** (tidak graceful) |
| 10:02–10:06 | `api-gateway` mulai banjir `ECONNREFUSED 10.100.36.83:50064` (gRPC ticket-service) + `read ETIMEDOUT` |
| 10:06:34 | Node ke-3 (`ip-192-168-188-207`) kena rebalance + SPOT_ITN, membawa 2 pod ticket (`55vns`, `bfq48`) — evict `bfq48` lagi-lagi diblok PDB |
| 10:06:28–10:07 | 4 pod ticket-service baru boot serentak (butuh ~30-60 dtk sampai siap) |
| 10:00–11:00 | **Puncak insiden**: 2.622 ECONNREFUSED + ~900 ETIMEDOUT di api-gateway → FE ticket loading → timeout |
| 11:24–11:33 | Gelombang ganti pod kedua (9 boot) — gejala berlanjut ringan sampai ~12:00 |
| 11:59 | cluster-autoscaler: **25 pod unschedulable** ("failed to find place") — scale-up kalah cepat dari gelombang spot |

## Bukti kunci

1. **api-gateway (app=api-gateway), `ERROR [GrpcToHttpExceptionFilter]`** per jam WIB: 9→139, **10→1.931**, 11→176. Isi dominan: `connect ECONNREFUSED 10.100.36.83:50064` (port gRPC ticket-service) + `read ETIMEDOUT`.
2. **Perbandingan 5 hari** (window 09–12 WIB): ECONNREFUSED/ETIMEDOUT = **0** di 20–23 Nov, **2.690 + 929** di 24 Nov → ini **insiden**, bukan pola kronis.
3. **NTH (app=aws-node-termination-handler)**: node `instanceLifeCycle: spot` (m6i.large / m5.large); sequence rebalance → drain → evict diblok PDB → timeout → node mati membawa pod.
4. **Churn pod ticket-service**: replica count tetap 4 tapi identitas pod berganti terus sejak 09:51 (24x boot 09–12 WIB vs 11/22 di 22 Nov) — tiap boot memicu `TicketSearchRepository ensureIndexes` + reconnect gRPC/Rabbit.
5. Bukan OOM/CPU: mem limit 4GB (pemakaian <15%), throttle CPU ~5%, tidak ada restart/OOMKilled, tidak ada node MemoryPressure.

## Root cause

**Gelombang AWS Spot interruption (rebalance recommendation + spot ITN) menjatuhkan ≥3 node berdekatan ~10:00–10:08 WIB, yang kebetulan memuat pod ticket-service.** Eviction graceful gagal karena **PDB menolak evict** (butuh ≥1 pod ready, tapi 2 pod ticket ada di node yang di-drain bersamaan) → NTH timeout 2 menit → node mati → pod **hard-kill**. Akibatnya sempat tidak ada/tinggal 1 endpoint gRPC ticket-service yang sehat; api-gateway menerima ECONNREFUSED + ETIMEDOUT → halaman Ticket di FE loading terus sampai timeout. cluster-autoscaler gagal menempatkan 25 pod (capacity crunch) memperpanjang window degradasi.

## Faktor sekunder (bukan penyebab insiden, tapi perlu dibersihkan)

1. **Index cap `satuinbox_ticket.tickets`**: `ensureIndexes` gagal — `add index fails, too many indexes` untuk key `{companyId, organizationId, updatedAt}`. Koleksi sudah di batas 64 index → index untuk list/sort ticket tidak pernah dibuat → query list berpotensi COLLSCAN (kontributor `read ETIMEDOUT`).
2. **SLA cron VersionError** (67x @09:00): write concurrency tinggi pada doc ticket saat evaluasi SLA vs update pesan.
3. **Webhook out ke api.lincah.id** gagal (timeout 5s / canceled) — noise outbound.

## Rekomendasi (belum dieksekusi)

1. **PDB ticket-service**: longgarkan (mis. `maxUnavailable: 1` dengan 4 replica sudah ideal; kalau sudah, masalahnya 2 pod se-node — tambah anti-affinity `topologySpreadConstraints` antar-ASG/node agar 1 node tidak membawa >1 pod ticket-service).
2. **Node pool on-demand** untuk service kritikal (ticket/conversation/auth) — jangan 100% spot; atau diversifikasi instance type/ASG.
3. **NTH**: kecilkan window paparan — `--grace-period` / drain timeout yang match, dan monitor alert `PodCrashingLooping` tidak menangkap kasus ini (pod dihapus, bukan crash) → tambah alert: spike `ECONNREFUSED|ETIMEDOUT` di app=api-gateway.
4. **Index hygiene tickets**: audit index `satuinbox_ticket.tickets`, drop yang redundan, buat index `{companyId, organizationId, updatedAt}`.
5. Konfirmasi deploy/rollout hari ini ke tim infra (di luar akses read-only Grafana) — pastikan bukan ada rollout yang memperparah.

## Tindak lanjut

- OP WP [#5595](https://project.ordo.co.id/work_packages/5595) — `[stab] Ticket-service availability hardening` (Feature, prod-2.8.4, High, est 20h) dibuat 2026-11-24 berisi scope mitigasi 1–4 di atas.

## Artefak

- Probe data: `~/.hermes/cache/scratch/ticket_probe/` (ticket_err.jsonl)
- Sumber: Loki `loki-ds` (api-gateway, ticket-service, aws-node-termination-handler, cluster-autoscaler, vpa-updater), Prometheus `prometheus-ds` (kube_pod_*, container_*, mongodb_connections).
