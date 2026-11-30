# Sub-PRD S3 — Subscription Lifecycle (State Machine + Dunning/Grace/Suspend)

> **Phase:** S3 dari 6 | **Mode:** Standard | **Prioritas:** HIGH  
> **Owner:** PM: Dany Christian | **Eng Lead:** Naftal Yunior  
> **Path:** `PRD/Auth/new-auth-flow/subscribtion-new/S3-lifecycle.md`  
> **Version:** `v0.7` (Draft — PRE-BRIEF) | **Tanggal:** 2026-11-09  
> **Changelog:** v0.7 (2026-11-09) — Sync TRD→PRD: MUV per platform (A-13 follow-up); `terminated` sudah final-dihapus (konfirmasi); fresh start tidak hapus utang (PM 2026-11-09). v0.6 (2026-11-06) — PM LOCKED (human decision 2026-11-06): status `terminated` DIHAPUS; `suspended` = status final. Grace = +14 hari dari jatuh tempo (bukan +7); suspended pada +14 hari dari jatuh tempo (grace berakhir = suspend dimulai). Reaktivasi dari suspended = subscription BARU (fresh start — owner pilih paket baru via halaman subscription), bukan bayar invoice lama. D-P5-1 berlaku untuk suspended (owner-only login, member force-logout + blok). FR-301/302/303, §2 state diagram, A-8, OQ-22a, AC-2/AC-5, §6 permission diperbarui. v0.5 (2026-11-06) — PM FINAL OQ-22a: status `suspended` pada +14 hari dari jatuh tempo (perubahan status, bukan notice); `terminated` pada +30 hari dari jatuh tempo (bukan dari suspend). Grace +7 = masa tenggang (fitur masih aktif) sebelum suspend. Diagram §2, FR-302, A-8, OQ-22a diselaraskan; OQ-22a RESOLVED (menggantikan keputusan awal "notice only" dan konflik v0.2). v0.4 (2026-11-06) — PM: A-14 / OQ-11 (S1) RESOLVED — FR-304 & AC-3 diperjelas untuk span-time (tanpa refund/kredit atas sisa waktu; akses sampai akhir periode berbayar). v0.3 (2026-11-06) — PM LOCKED: tidak ada downgrade package, upgrade only. Dihapus: status `downgrade_scheduled` (FR-301, §2 state diagram), FR-308 & A-10 (timing downgrade SuperAdmin). Traceability F-08 kini tertutup oleh keputusan ini. v0.2 (2026-11-06) — PM: OQ-22a LOCKED "notice only, no state change" (§9). **Konflik** dengan FR-302 & §2 state machine (suspend di +14) belum diselaraskan — OPEN, lihat §9  
> **Source:** `PRD-subscription-redesign.md` §8/§13 (FR-300) · findings F-03, F-07, F-08 (`worker-internal-review-satuinbox.md`)  
> **Depend:** S1 (paket). Konsumen: auth **P5 gating** (route-lock reuse).

---

## ⚠️ Governance Notice

PRE-BRIEF (user 2026-10-29). Money path. Menutup F-03/F-07 (lifecycle nol definisi di PRD lama).

## 0. Ringkasan

PRD lama hanya definisikan sampai invoice terbit; `cancelled`/`expired`/`auto-renewal`/`grace`/`suspend` **nol definisi** (F-03/F-07) → tenant bisa pakai tanpa bayar. S3 = state machine subscription lengkap + dunning/grace/suspend + aturan cancel/expire/auto-renewal.

---

## 1. Tujuan & Non-Tujuan

**Tujuan:** status enum eksplisit + transisi; dunning schedule; grace; suspend; cancel; manual-expire; auto-renewal.

**Non-tujuan:** FE routing gating (P5 auth — S3 cuma suplai status), money-path (S4), katalog (S1).

---

## 2. State Machine (kanonik)

```mermaid
stateDiagram-v2
    [*] --> inactive: registrasi
    inactive --> active: invoice pertama lunas
    active --> cancelled: cancel (efektif akhir periode)
    active --> past_due: invoice overdue
    past_due --> active: bayar
    past_due --> suspended: +14 hari (dari jatuh tempo, grace berakhir)
    active --> expired: SuperAdmin manual-expire
    cancelled --> [*]
    suspended --> [*]
    expired --> [*]
```

> **Reaktivasi dari suspended:** bukan transisi status pada subscription ini. Owner memilih paket baru via halaman subscription → subscription BARU dibuat (fresh start, mulai dari `inactive`). Subscription lama tetap `suspended` permanen. Tidak ada proration atau carry-over **waktu/benefit** dari subscription lama. **Namun invoice yang belum dibayar TIDAK dihapus** (fresh start mengatur subscription, BUKAN utang): tagihan lama tetap ada dan dimasukkan ke invoice baru saat resubscribe, owner diberi tahu (PM 2026-11-09; TRD §6.5.4).

---

## 3. Functional Requirements

| ID | Requirement |
|---|---|
| FR-301 | Status enum eksplisit: `inactive, active, past_due, suspended, cancelled, expired`. (`terminated` dihapus 2026-11-06 — suspended = status final. `downgrade_scheduled` dihapus 2026-11-06 — upgrade only.) |
| FR-302 | Invoice overdue MUST memicu dunning: reminder H-3/H-0 → `past_due` → grace (+14 hari dari jatuh tempo, fitur masih aktif) → `suspended` (+14 hari dari jatuh tempo, grace berakhir, fitur terkunci). `suspended` = status final; tidak ada status setelahnya. Angka = A-8 (H-3/H-0 ASSUMED; +14 LOCKED PM 2026-11-06). |
| FR-303 | `suspended` MUST blokir fitur produk. Hanya OWNER yang bisa login (force /settings/subscriptions/*; OQ-6 PM 2026-11-09); MEMBER force-logout + blok login (sama dengan expired, D-P5-1). Owner hanya boleh akses halaman subscription + logout. **Reuse route-lock auth P5** (bukan bikin mekanisme baru). Reaktivasi = subscription baru (fresh start; unpaid invoices survive, PM 2026-11-09, TRD §6.5.4). |
| FR-304 | Cancel MUST efektif akhir periode; tak ada tagihan periode berikut; sisa token per A-6 (tetap pakai sampai habis). Span-time 6/12 bln (A-14 RESOLVED, PM 2026-11-06): cancel mid-term tanpa refund & tanpa kredit atas sisa waktu; akses sampai akhir periode berbayar, lalu tidak diperpanjang. |
| FR-305 | Manual-expire (SuperAdmin) MUST punya actor+guard+audit; efek akses + retensi data ter-definisi. |
| FR-306 | Auto-renewal MUST diklarifikasi = toggle VA auto-debit di atas invoice otomatis existing (A-7). |
| FR-307 | Grace period MUST ter-definisi (rujukan FR-030 Referral yang sebelumnya menunjuk rules tak-ada). |
| FR-308 | ~~Timing downgrade SuperAdmin (F-08)~~ — **DIHAPUS 2026-11-06 (LOCKED PM):** tidak ada downgrade package; upgrade only. Pengurangan paket ditolak oleh guard `LOWER_PACKAGE_NOT_ALLOWED` (S1 FR-110, AC-7). Tidak ada rule timing downgrade. |

---

## 4. Acceptance Criteria

- **AC-1** Invoice overdue 1/15/31 hari → status & notifikasi & akses sesuai tabel dunning (FR-302).
- **AC-2** `suspended` → hanya OWNER bisa login (force /settings/subscriptions/*; OQ-6 PM 2026-11-09); MEMBER force-logout + blok login (D-P5-1). Owner hanya bisa akses halaman subscription + logout (align P5 route-lock).
- **AC-3** Cancel mid-period → akses sampai akhir periode, status `cancelled`, invoice periode berikut tak terbit. Span-time: tanpa refund/kredit atas sisa waktu (A-14).
- **AC-4** SuperAdmin manual-expire → audit tercatat, akses sesuai aturan.
- **AC-5** Bayar saat `past_due` → kembali `active`. `suspended` → tidak bisa membayar untuk menghidupkan subscription lama; owner pilih paket baru (fresh start = subscription baru). **Invoice yang belum dibayar TIDAK hangus** — ikut ditagih pada invoice baru saat resubscribe (PM 2026-11-09; TRD §6.5.4).
- **AC-6** Auto-renewal toggle OFF → tak ada auto-debit; invoice tetap terbit (manual bayar).

---

## 5. Data & Validation

- `subscription.status` enum (FR-301) — saat ini schema tipis (`companyId, packageId, status`), nilai enum runtime = verify.
- Dunning schedule config (angka A-8).
- `invoice.status` transisi (sebelumnya enum ada tapi transisi tak didefinisikan).

## 6. Permission / RBAC

| Aksi | Owner | SuperAdmin |
|---|---|---|
| Cancel | ✅ | ✅ |
| Manual-expire / suspend (manual) | ❌ | ✅ |
| Reaktivasi dari suspended | ✅ (self-service: pilih paket baru = subscription baru, fresh start; invoice belum dibayar tetap ditagih, PM 2026-11-09) | ❌ (tidak perlu — owner self-service) |
| Toggle auto-renewal | ✅ | ✅ |

## 7. Dependency

**IN:** S1 (paket). `SESSION_INVALIDATION` `SUBSCRIPTION_EXPIRED` existing (reuse). Event RabbitMQ existing (reuse untuk refresh claim).

**OUT:** auth **P5 gating** (konsumsi status), S6 (grace rujukan voucher/referral), auth P6 (status Custom selama KYB).

## 8. Impact Area

- payment-service (state machine, dunning processor, cron expiry existing diperluas).
- **Zero-perf:** status di JWT claim + event refresh (bukan DB hit per-request, NFR-001). `suspended` enforcement reuse P5 route-lock.

## 9. Open Questions

| ID | Pertanyaan | Default |
|---|---|---|
| A-6 | Sisa token saat cancel/expire | tetap pakai sampai habis |
| A-7 | Auto-renewal = toggle? | toggle VA auto-debit |
| A-8 | Angka dunning/grace/suspend | H-3/H-0 reminder, grace +14 (dari jatuh tempo), suspend +14 (dari jatuh tempo). Grace berakhir = suspend dimulai. Tidak ada +30. +14 LOCKED (PM 2026-11-06); H-3/H-0 ASSUMED |
| **OQ-22a** | Dunning +14 offset (S3) | **RESOLVED (PM 2026-11-06, keputusan final — SUPERSEDED by human decision 2026-11-06):** `suspended` pada +14 hari dari jatuh tempo = status FINAL. `terminated` DIHAPUS. Grace = +14 hari dari jatuh tempo (fitur aktif selama grace). Reaktivasi dari suspended = subscription baru (fresh start — tidak menghapus invoice belum dibayar, PM 2026-11-09). FR-302 & §2 sudah diselaraskan. | RESOLVED (PM 2026-11-06, updated) |
| ~~A-10~~ | ~~Timing downgrade SuperAdmin~~ — **DIHAPUS 2026-11-06 (LOCKED PM): tidak ada downgrade (upgrade only)** | — |

## 10. Traceability

FR-301..308 ← induk §8/§13 ← F-03, F-07, F-08. FR-303 align auth P5.
