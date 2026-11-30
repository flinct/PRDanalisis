# Sub-PRD S3 — Subscription Lifecycle (State Machine + Dunning/Grace/Suspend)

> **Phase:** S3 dari 6 | **Mode:** Standard | **Prioritas:** HIGH
> **Owner:** PM: Dany Christian | **Eng Lead:** Naftal Yunior
> **Path:** `PRD/Auth/new-auth-flow/subscribtion-new/S3-lifecycle.md`
> **Version:** `v0.3` (Draft — PRE-FREEZE) | **Previous:** v0.2 | **Tanggal:** 2026-11-25
> **Perubahan v0.2 (2026-11-19, PM):** grace period **14 hari** (FR-309); aturan perpanjang paket (FR-310); A-8 direvisi. Brief `v1.3`.
> **Perubahan v0.3 (2026-11-25, PM):** **cancelled ikut dapat grace 14 hari** dari endDate (sama seperti sub aktif); lewat `endDate+14` → expired, semua fitur locked sampai bayar lagi. Menutup isu cancelled-vs-grace (test-plan TSG-B3/E8/E14).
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
    cancelled --> expired: endDate + grace 14h habis
    expired --> [*]
```

> ⚠️ `suspended --> terminated` **DI-HOLD** (scope decision 2026-11-05). `suspended` = state akhir aktif saat ini; tenant gagal bayar berhenti di `suspended` (fitur terblok, bisa recover dgn bayar). Transisi ke `terminated` + state `terminated` dibahas fase lanjut (§11).

---

## 3. Functional Requirements

| ID | Requirement |
|---|---|
| FR-301 | Status enum eksplisit: `inactive, active, downgrade_scheduled, past_due, suspended, cancelled, expired`. (`terminated` DI-HOLD — tidak masuk enum untuk sekarang, lihat §11.) |
| FR-302 | Invoice overdue MUST memicu dunning: reminder H-3/H-0 → `past_due` → **grace 14 hari (fitur tetap aktif)** → `suspended` di akhir grace (+14). **Berhenti di `suspended`** (state akhir aktif). Transisi lanjut ke `terminated` DI-HOLD (§11). Angka = A-8 (direvisi v0.2: grace 14, bukan +7). |
| FR-303 | `suspended` MUST blokir fitur; owner hanya akses halaman bayar + logout. **Reuse route-lock auth P5** (bukan bikin mekanisme baru). |
| FR-304 | Cancel MUST efektif akhir periode; tak ada tagihan periode berikut; sisa token per A-6 (tetap pakai sampai habis). **Cancelled tetap dapat grace 14 hari setelah endDate (PM 2026-11-25)** — masa sisa s/d endDate, lalu grace (fitur aktif + banner D6b), lewat grace → expired/locked sampai bayar. |
| FR-305 | Manual-expire (SuperAdmin) MUST punya actor+guard+audit; efek akses + retensi data ter-definisi. |
| FR-306 | Auto-renewal MUST diklarifikasi = toggle VA auto-debit di atas invoice otomatis existing (A-7). |
| FR-307 | Grace period MUST ter-definisi (rujukan FR-030 Referral yang sebelumnya menunjuk rules tak-ada). |
| FR-308 | Timing downgrade SuperAdmin (F-08): efektif tgl 1 (FR-013 existing); suspend untuk kasus abuse. Hindari paid-but-reduced tanpa kredit. |
| FR-309 | **Grace period 14 hari** setelah `endDate`, disimpan sebagai **config** (`graceDays`), bukan hardcode. Selama grace subscription tetap ACTIVE (fitur terbuka). Hari ke-14 berakhir → status non-ACTIVE (`suspended`/EXPIRED, OQ-18) → route-lock P5 (owner login → dipaksa pilih/perpanjang paket). Expiry job + reminder dijadwalkan di `endDate + graceDays`. | **Dev (BE: ubah konstanta 10→14 + jadwal)** |
| FR-310 | **Perpanjang paket**: paket sama, durasi 1/6/12 bln (diskon FR-115), add-on recurring ikut. Masa aktif baru = **endDate + durasi** bila masih ACTIVE/grace (menumpuk, OQ-16); **hari ini + durasi** bila sudah EXPIRED. Hari grace yang terpakai tidak ditagih dan tidak menambah masa aktif (OQ-17). Bayar saat grace/expired → ACTIVE + reaktivasi member (P5-N5). | **Dev (FE + BE renewal)** |

---

## 4. Acceptance Criteria
- **AC-1** Invoice overdue 1/15/31 hari → status & notifikasi & akses sesuai tabel dunning (FR-302).
- **AC-2** `suspended` → owner akses app diblok, redirect halaman bayar; login ulang tetap bisa (align P5).
- **AC-3** Cancel mid-period → akses sampai akhir periode **+ grace 14 hari** (banner D6b, PM 2026-11-25), status `cancelled`, invoice periode berikut tak terbit; lewat grace → locked sampai bayar.
- **AC-4** SuperAdmin manual-expire → audit tercatat, akses sesuai aturan.
- **AC-5** Bayar saat `past_due`/`suspended` → kembali `active`.
- **AC-6** Auto-renewal toggle OFF → tak ada auto-debit; invoice tetap terbit (manual bayar).
- **AC-7 (grace 14)** `endDate` + 1..14 hari → ACTIVE, fitur terbuka, banner masa tenggang; `endDate` + 14 hari berakhir → non-ACTIVE; `endDate` + 13 hari → masih terbuka (batas).
- **AC-8 (pasca-grace)** Grace habis → owner login berhasil lalu dipaksa ke pilih/perpanjang paket; semua route lain terkunci; sesi yang sedang berjalan terkunci pada navigasi/request berikutnya.
- **AC-9 (perpanjang)** Perpanjang saat sisa 7 hari, 6 bulan → masa aktif = sisa 7 + 180 hari; saat grace lewat 4 hari → `endDate` + 180 hari; saat EXPIRED → hari ini + 180 hari. Add-on aktif ikut ditagih.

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
| A-8 | Angka dunning/grace/suspend (**direvisi v0.2, PM 2026-11-19**) | reminder H-3/H-0 · **grace 14 hari (config)** · suspend/lock di +14 (terminate +30 DI-HOLD). Menggantikan "+7/+14" dan "grace 10" |
| A-10 | Timing downgrade SuperAdmin | tgl 1 + suspend untuk abuse |
| A-11 | Perpanjang menumpuk di endDate (OQ-16) | ASSUMED menumpuk |
| A-12 | Hari grace terpakai gratis (OQ-17) | ASSUMED gratis |
| A-13 | Istilah pasca-grace: `suspended` (S3) = EXPIRED (P5) untuk gating (OQ-18) | ASSUMED setara |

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
