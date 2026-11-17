# Sub-PRD S3 — Subscription Lifecycle (State Machine + Dunning/Grace/Suspend)

> **Phase:** S3 dari 6 | **Mode:** Standard | **Prioritas:** HIGH
> **Owner:** PM: Dany Christian | **Eng Lead:** Naftal Yunior
> **Path:** `PRD/Auth/new-auth-flow/subscribtion-new/S3-lifecycle.md`
> **Version:** `v0.1` (Draft — PRE-BRIEF) | **Tanggal:** 2026-10-29
> **Source:** `PRD-subscription-redesign.md` §8/§13 (FR-300) · findings F-03, F-07, F-08 (`worker-internal-review-satuinbox.md`)
> **Depend:** S1 (paket). Konsumen: auth **P5 gating** (route-lock reuse).

---

## ⚠️ Governance Notice
PRE-BRIEF (user 2026-10-29). Money path. Menutup F-03/F-07 (lifecycle nol definisi di PRD lama).

## 0. Ringkasan
PRD lama hanya definisikan sampai invoice terbit; `cancelled`/`expired`/`auto-renewal`/`grace`/`suspend` **nol definisi** (F-03/F-07) → tenant bisa pakai tanpa bayar. S3 = state machine subscription lengkap + dunning/grace/suspend + aturan cancel/expire/auto-renewal.

> **🔒 SCOPE DECISION (user 2026-11-05):** `terminated` **DI-HOLD** — tidak masuk scope PRD subscription baru untuk sekarang. Lifecycle dunning **berhenti di `suspended`** (state akhir aktif). `suspended` cukup untuk memblok tenant gagal bayar. Definisi `terminated` (timing +M hari, penghapusan/retensi data, akses, re-aktivasi) **dibahas fase lanjut** — lihat §11 HOLD.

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
    active --> downgrade_scheduled: request downgrade
    downgrade_scheduled --> active: tgl 1 (level baru)
    active --> cancelled: cancel (efektif akhir periode)
    active --> past_due: invoice overdue
    past_due --> active: bayar
    past_due --> suspended: grace habis
    suspended --> active: bayar
    active --> expired: SuperAdmin manual-expire
    cancelled --> [*]
    expired --> [*]
```

> ⚠️ `suspended --> terminated` **DI-HOLD** (scope decision 2026-11-05). `suspended` = state akhir aktif saat ini; tenant gagal bayar berhenti di `suspended` (fitur terblok, bisa recover dgn bayar). Transisi ke `terminated` + state `terminated` dibahas fase lanjut (§11).

---

## 3. Functional Requirements

| ID | Requirement |
|---|---|
| FR-301 | Status enum eksplisit: `inactive, active, downgrade_scheduled, past_due, suspended, cancelled, expired`. (`terminated` DI-HOLD — tidak masuk enum untuk sekarang, lihat §11.) |
| FR-302 | Invoice overdue MUST memicu dunning: reminder H-3/H-0 → `past_due` → grace → `suspended`. **Berhenti di `suspended`** (state akhir aktif). Transisi lanjut ke `terminated` DI-HOLD (§11). Angka = A-8 (ASSUMED H-3/+7/+14). |
| FR-303 | `suspended` MUST blokir fitur; owner hanya akses halaman bayar + logout. **Reuse route-lock auth P5** (bukan bikin mekanisme baru). |
| FR-304 | Cancel MUST efektif akhir periode; tak ada tagihan periode berikut; sisa token per A-6 (tetap pakai sampai habis). |
| FR-305 | Manual-expire (SuperAdmin) MUST punya actor+guard+audit; efek akses + retensi data ter-definisi. |
| FR-306 | Auto-renewal MUST diklarifikasi = toggle VA auto-debit di atas invoice otomatis existing (A-7). |
| FR-307 | Grace period MUST ter-definisi (rujukan FR-030 Referral yang sebelumnya menunjuk rules tak-ada). |
| FR-308 | Timing downgrade SuperAdmin (F-08): efektif tgl 1 (FR-013 existing); suspend untuk kasus abuse. Hindari paid-but-reduced tanpa kredit. |

---

## 4. Acceptance Criteria
- **AC-1** Invoice overdue 1/15/31 hari → status & notifikasi & akses sesuai tabel dunning (FR-302).
- **AC-2** `suspended` → owner akses app diblok, redirect halaman bayar; login ulang tetap bisa (align P5).
- **AC-3** Cancel mid-period → akses sampai akhir periode, status `cancelled`, invoice periode berikut tak terbit.
- **AC-4** SuperAdmin manual-expire → audit tercatat, akses sesuai aturan.
- **AC-5** Bayar saat `past_due`/`suspended` → kembali `active`.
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
| Manual-expire / suspend / reactivate | ❌ | ✅ |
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
| A-8 | Angka dunning/grace/suspend | H-3/+7/+14 (terminate +30 DI-HOLD) |
| A-10 | Timing downgrade SuperAdmin | tgl 1 + suspend untuk abuse |

## 10. Traceability
FR-301..308 ← induk §8/§13 ← F-03, F-07, F-08. FR-303 align auth P5.

## 11. DI-HOLD — `terminated` (future)
> **Scope decision (user 2026-11-05):** `terminated` tidak masuk PRD subscription baru untuk sekarang. Lifecycle berhenti di `suspended`. Disimpan di sini agar bisa diaktifkan kembali tanpa redesain.

Yang belum didefinisikan & perlu dibahas saat `terminated` di-reaktivasi:
- Transisi masuk: `suspended --(+M hari)--> terminated` + angka M (sebelumnya ASSUMED +30 hari dari suspend).
- Perilaku akses setelah `terminated` (owner masih bisa login? force-logout? nasib member?).
- Retensi / penghapusan data tenant (hard-delete? berapa lama simpan? — samakan rigor dgn FR-305 manual-expire yang wajib definisikan retensi).
- Path re-aktivasi (tenant terminated bisa langganan ulang atau akun mati permanen?).
- Acceptance Criteria khusus `terminated`.
