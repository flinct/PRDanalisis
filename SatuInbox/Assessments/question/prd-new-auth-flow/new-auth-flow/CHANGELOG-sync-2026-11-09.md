# CHANGELOG — PRD new-auth-flow sync 2026-11-09 (TRD → PRD back-port)

- **Tanggal (Asia/Jakarta):** 2026-11-09
- **Task:** t_b4f8e8ef — back-port 11 keputusan PM 2026-11-09 dari TRD (v0.10 → v0.17) ke suite PRD; perbaiki konflik uang MUV per-platform dan kontradiksi internal `terminated`.
- **Sumber otoritatif:** `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` (§6.5.4, §6.7.1b, §6.7.1c, §7.4, §11.1, §11.3) + `trd/new-auth-flow/CHANGELOG-v0.10.md` … `CHANGELOG-v0.17.md`. TRD tidak diubah.
- **Status:** SEMUA file tetap **Draft (PRE-BRIEF / PRE-FREEZE)**. Tidak ada freeze, tidak ada Brief/Gate A, tidak ada otorisasi implementasi. **GOV-1 tidak berubah.**
- **Tidak disentuh:** `trd/`, `backend/`, `frontend/`, `review-*.md`, `audit-prd-vs-trd-delta.md`, status temuan keamanan F-01..F-20, `P6-custom-mode-kyb.md`, `subscribtion-new/S4-money-path.md`.
- **Line endings:** tiap file mempertahankan line ending aslinya (CRLF tetap CRLF, LF tetap LF; diverifikasi dengan `file`).

---

## 1. File yang diubah + versi

| File | Dari | Ke | Ruling yang diterapkan |
|---|---|---|---|
| `00-auth-flow-master-diagram.md` | (tanpa versi) | changelog 2026-11-09 | MUV per platform, route OQ-6, OQ-P7-4/5 |
| `00-index-dependency-map.md` | v0.7 | v0.8 | MUV, OQ-P7-4/5, OQ-6, OQ-NEW-A14 residual, OQ-1/2, OQ-S2-1, OQ-S6-5, OQ-P1-9, OQ-R1, OQ-12/16, OQ-S5-2; baris P1-N3 P0 di §3.2 |
| `00-MASTER-auth-subscription.md` | v0.8 | v0.9 | MUV, terminated (historis), OQ-P7-4/5, OQ-NEW-A14 residual, OQ-S6-5, fresh-start/utang, baris OQ baru di §5 |
| `P1-login-session-lifecycle.md` | v0.2 | v0.3 | OQ-1/OQ-2 (24h), OQ-P1-9 (P0), OQ-12/16 (= OQ-P1-3, rilis terpisah) |
| `P2-new-register-email-first.md` | v0.1 | v0.2 | OQ-6 route |
| `P3-register-member-owner-ceiling.md` | v0.2 | v0.3 | OQ-6 route |
| `P4-subscribe-payment-pending.md` | v0.4 | v0.5 | OQ-6 route, OQ-NEW-A14 residual (R4-1 target), fresh-start/utang |
| `P5-subscription-gating.md` | v0.3 | v0.4 | OQ-6 route (semua kemunculan), OQ-R1/RI-4, RI-6, fresh-start/utang |
| `P7-account-recovery-email-change.md` | v0.4 | v0.5 | OQ-P7-4, OQ-P7-5 (tabel §9 + §5 permission) |
| `P8-register-via-lincah.md` | v0.2 | v0.3 | OQ-6 route (OQ-P8-1 tetap OPEN) |
| `design-spec/auth-subscription-design-spec.md` | v1.0 | v1.1 | OQ-6 route, OQ-S2-1 |
| `subscribtion-new/00-index-subscription.md` | v0.6 | v0.7 | OQ-S6-5 detail, OQ-S5-2 baris baru, fresh-start/utang |
| `subscribtion-new/design-spec-subscription-inapp.md` | v1.5 | v1.6 | MUV, OQ-S2-1, fresh-start/utang |
| `subscribtion-new/PRD-subscription-redesign.md` | v0.10 | v0.11 | MUV (FR-112, A-13), terminated (v0.8 historis), OQ-S2-1 (US-003, FR-207, §12), OQ-6 (FR-303, §13), FR-505/EH-005, OQ-R1/RI-1/RI-4, RI-6 baru, fresh-start/utang (§13, RI-3) |
| `subscribtion-new/S1-package-catalog.md` | v0.7 | v0.8 | MUV (FR-112, store, perf, OQ-10), OQ-NEW-A14 residual (FR-115, OQ-11) |
| `subscribtion-new/S2-custom-package.md` | v0.1 | v0.2 | OQ-S2-1 (Sales dihapus → SUPER_ADMIN only) |
| `subscribtion-new/S3-lifecycle.md` | v0.6 | v0.7 | OQ-6 (FR-303, AC-2), fresh-start/utang (§2 note, AC-5, §6, OQ-22a) |
| `subscribtion-new/S5-migration.md` | v0.3 | v0.4 | OQ-S5-2 / OQ-A4 (§2, FR-505, AC-4, §9) |
| `subscribtion-new/S6-billing-contract.md` | v0.3 | v0.4 | OQ-S6-5 detail (voucher tidak mengurangi arrears) |
| `test-plan/00-test-scenario-plan.md` | v0.3 | v0.4 | OQ-6 route, P1-N3 P0 + target 24h, fresh-start/utang |
| `CHANGELOG-sync-2026-11-09.md` | — | baru | file ini |

---

## 2. Ruling yang diterapkan (semua PM 2026-11-09, sudah CLOSED di TRD)

| # | Ruling | Isi | Sumber TRD |
|---|---|---|---|
| 1 | **MUV granularitas (A-13 follow-up) — MONEY PATH** | Dedup **per PLATFORM**, bukan per channel instance. Key = `platformId` (ObjectId ref koleksi `Platform`, di-resolve dari `channel.platform` — `channel.schema.ts:45`). Satu orang di 2 akun WhatsApp tenant sama = **1**. Per-platform dijumlah lintas platform. **MENURUNKAN billed MUV** vs per-channel 2026-11-06 — revenue impact diterima PM. | §6.7.1b, v0.11 |
| 2 | **`terminated` dihapus** | S3 v0.6 otoritatif. `suspended` +14 hari dari jatuh tempo = final. Tidak ada +30. Klaim +30/`terminated` di changelog MASTER v0.7 dan PRD-sub v0.8 ditandai HISTORIS (dicoret, dengan catatan). | §6.5.3, §6.5.4 |
| 3 | **OQ-P7-4** | Owner ganti email member → konfirmasi dua arah (email lama + baru). RESOLVED. | §6.10.2, v0.11 |
| 4 | **OQ-P7-5** | Member TIDAK bisa ganti email sendiri; email change owner-only. RESOLVED. Dicatat sebagai **baru diputuskan**, bukan restorasi klaim yang dihapus di v0.8. | §6.10.2, v0.11 |
| 5 | **OQ-6 route** | Route subscription = **`/settings/subscriptions/*`** (route kode existing). `/subscription` di PRD = defect; semua kemunculan sebagai route diganti (P2, P3, P5, P8, master diagram, index, design-spec, S3, PRD-sub, test-plan). | §11.1 OQ-6, CF-5 |
| 6 | **OQ-S2-1 Sales role** | Tidak ada role Sales — **SUPER_ADMIN only** untuk provision/flag Custom (FR-207, US-003, §12 permission matrix, S2 §2/§6/AC-5, design-spec-inapp §8). | v0.15, v0.17 |
| 7 | **OQ-NEW-A14 residual** | Untuk span 6/12 bulan, `totalDays` = **full paid span** (12 bln → ~365 hari), bukan bulan kalender transaksi. GAP: `calculateProrata` harus menerima span sebagai input. | §6.7.1c, §11.1 |
| 8 | **OQ-S6-5 detail** | Voucher **tidak pernah** mengurangi line arrears; arrears selalu dibayar penuh; voucher hanya cap base line Rp 0. Urutan assembly tidak berubah. | §6.9.5, v0.11 |
| 9 | **OQ-1 / OQ-2 refresh lifetime** | **24h** (`backend/.env.example:38` `JWT_REFRESH_EXPIRATION=24h`, diverifikasi); `'7d'` = fallback kode saja. P1 R1-2 dikoreksi. Deskripsi bug P1-N3 TIDAK diubah. | C-5, §11.1, v0.13 |
| 10 | **OQ-P1-9 prioritas** | P1-N3 (`expiresAt` unit bug) = **P0**, override PRD §9 P2. Prioritas = urutan; GOV-1 tetap gating. | §11.1 |
| 11 | **OQ-R1 / RI-4 rollout** | Tidak ada forced logout saat rollout. Sesi existing berlanjut; owner-only untuk `suspended` berlaku pada perubahan status berikutnya. Klausul member RI-1 di-override. | §11.3, v0.10 |
| 12 | **OQ-12 / OQ-16 release sequencing** | P1 (refresh hashing + email normalization) ship di **rilis terpisah** dari subscription gating (RI-6 baru di PRD-sub §21.2; catatan di P5 §12.5; OQ-P1-3 di P1 ditutup). | §11.3 RI-6, v0.13 |
| 13 | **OQ-S5-2 / OQ-A4 over-quota** | Grace 14 hari (`payment.dunning.graceDays`), notice H-3/H-0; saat expiry masih over → block identik `suspended`/D-P5-1 (owner ke `/settings/subscriptions/*`, member force-logout). Excess dicharge manual di luar app sebagai invoice normal yang di-inject **SUPER_ADMIN** + **audit record** (preseden `subscription_addon_audit`). Saat resubscribe, invoice belum dibayar ikut invoice baru + owner diberi tahu. Voucher tidak mengurangi. | §7.4, v0.16, v0.17 |
| 14 | **Fresh-start clarification** | Reaktivasi dari `suspended` tetap fresh start (subscription baru, tanpa proration, tanpa carry-over **waktu & benefit**). Invoice belum dibayar **tetap ada** dan dimasukkan ke invoice baru. Setiap "fresh start" / "no carry-over" di konteks suspend/reaktivasi kini punya qualifier utang. | §6.5.4, v0.16 |

(Kartu menyebut "11 rulings"; tabel memecah beberapa menjadi baris terpisah — OQ-P7-4/P7-5, fresh-start — tanpa menambah keputusan baru.)

---

## 3. Sengaja dibiarkan OPEN (tidak ada jawaban yang dikarang)

| ID | Kenapa tetap OPEN |
|---|---|
| OQ-P4-1 / F-2 | Endpoint inquiry APIBayar — vendor, NOT CONFIRMED. Fallback TTL tetap locked. |
| OQ-P8-1 / F-1 | Kontrak OAuth Lincah — vendor. P8 tidak bisa di-freeze. |
| F-4 | HMAC webhook APIBayar — vendor. |
| OQ-R2 | Expired di luar D-P5-1 — rollout ops. |
| OQ-R3 | Tanggal & copy komunikasi rilis. |
| OQ-R4 | Sizing record overdue/suspended/expired/`terminated` legacy di runtime. (Kata `terminated` di OQ-R4 dan RI-3 merujuk record **legacy** di data, bukan status produk — dipertahankan.) |
| OQ-S4-2 | Tabel status delivered per channel — butuh code tracing. |
| OQ-S5-1 | Query subscriber paket lama — butuh code tracing. |
| OQ-17 residual (S5) | Isi tabel mapping A-4. |
| OQ-S2-2 | Daftar feature flag Custom — gap PRD (S2 §9 baris "—", tetap TBD). |
| OQ-P6-2 | KYB evolve: CLOSED, tetapi trigger tetap undefined. |

---

## 4. Verifikasi (grep atas `prd/new-auth-flow/`)

- **`per channel` / `lintas channel` / `PER CHANNEL` / `satu orang di N channel`**: sisa hit hanya (a) baris changelog/revision-history yang ditandai historis (PRD-sub v0.4, changelog lama), (b) frasa non-MUV: "kuota akun per channel" (S1 FR-114, add-on akun) dan "delivery receipt (per channel)" (S4 AC-4, F-15). Tidak ada definisi MUV aktif yang per-channel.
- **`terminated`**: semua hit = changelog historis (dicoret/ditandai), catatan "`terminated` dihapus" (FR-301), atau record legacy (RI-3, OQ-R4). Tidak ada state diagram atau FR yang memakai `terminated`. State diagram §13 PRD-sub dan §2 S3 hanya `suspended --> [*]`.
- **`/subscription` sebagai route**: 0 hit. Sisa string berisi `/subscription` hanya nama service (`payment/wallet/subscription`), "Company/subscription binding", dan path dokumen.
- **`Sales/SuperAdmin`, `sales-gated`**: 0 hit. Sisa kata "Sales" = modul produk (Ticketing & Sales, pipeline) dan CTA marketing "Hubungi Sales" di kartu Custom (bukan role RBAC; dicatat di changelog design-spec v1.1).
- **`BELUM DIPUTUSKAN`**: hanya di changelog historis (MASTER v0.8, index v0.7, P7 v0.4). OQ-P7-4/5 RESOLVED di ketiga tabel (MASTER §5, index §5, P7 §9).
- **`7d` / `7 hari`**: R1-2 sekarang 24h (7d = fallback kode); deskripsi bug P1-N3 (`ONE_WEEK`, "7 hari menjadi 1 hari") tidak diubah sesuai instruksi; acceptance P1 #7 dan test-plan P1-N3 memakai target 24h (TRD v0.13 / Appendix B item 11).
- **Konsistensi tabel OQ konsolidasi**: MASTER §5 dan index §5 kini memuat baris yang sama untuk OQ-P7-4/5, OQ-1/2, OQ-6, OQ-S2-1, OQ-S6-5, OQ-P1-9, OQ-R1, OQ-12/16, OQ-S5-2, A-13 (per platform), A-14 residual, dan baris OPEN gabungan. Phase file cocok: P7 §9, P1 R1-2/N3/OQ-P1-3, P5 §12.5, S5 §9, S6 §9, S2 §2/§3, S1 FR-112/OQ-10, PRD-sub §21.
- **Status**: tidak ada Status line yang berubah dari Draft / PRE-BRIEF / PRE-FREEZE.

---

## 5. Eskalasi — TIDAK diselesaikan (butuh keputusan produk atau di luar 11 ruling)

| # | File : lokasi | Temuan | Pembacaan yang bersaing |
|---|---|---|---|
| E-1 | `subscribtion-new/PRD-subscription-redesign.md` Appendix A, baris **A-3** ("2 member incl. owner?" — ASSUMED, blocker); `00-index-subscription.md` §5 baris A-3 | TRD §11.1 **OQ-15** sudah CLOSED (ruling 2026-11-09): owner TIDAK dihitung kuota member (Basic = owner + 2). OQ-15 **tidak** termasuk dalam daftar ruling kartu ini, jadi tidak di-back-port. | (a) Back-port OQ-15 → A-3 RESOLVED; (b) biarkan ASSUMED sampai orchestrator konfirmasi scope. Nilai default PRD sudah sama dengan ruling TRD, jadi tidak ada konflik isi — hanya status. **closed by t_6b2ed90e** (2026-11-09): A-3 ditandai RESOLVED di PRD Appendix A dan index §5; nilai tidak diubah. |
| E-2 | `P1-login-session-lifecycle.md` P1-N3 kolom "Fix: samakan ke `ONE_WEEK`" | Deskripsi bug dipertahankan apa adanya (instruksi kartu). Target fix TRD sekarang `expiresAt = now + refresh lifetime (24h)` (TRD X-D1, Appendix B item 11), bukan `ONE_WEEK`. Acceptance P1-N3 dan test-plan sudah memakai 24h; teks "Fix:" di sel deskripsi masih menyebut `ONE_WEEK`. | (a) Ubah teks fix ke 24h (menyentuh deskripsi bug — dilarang kartu); (b) biarkan dan andalkan kolom acceptance. Dipilih (b); orchestrator boleh memutuskan perlu tidaknya edit sel deskripsi. |
| E-3 | `subscribtion-new/S5-migration.md` §9 / TRD v0.16 §1.2 | TRD membuka **OQ-S5-3** baru (penanda debt vs abandoned draft di `billing_cycles`) — detail implementasi, bukan ruling PM. Tidak ditambahkan ke PRD. | Catat di PRD sebagai OPEN, atau biarkan TRD-only. |
| E-4 | `00-auth-flow-master-diagram.html` | Dirujuk oleh master diagram `.md` tetapi **file tidak ada** di repo. Tidak bisa diverifikasi apakah versi HTML masih memuat `/subscription`, per-channel, atau `terminated`. | Buat ulang/hapus link — keputusan pemilik diagram. |

---

## 6. Catatan untuk orchestrator

- `subscribtion-new` (salah eja "subscription") adalah nama folder existing; tidak diganti.
- PRD tetap PRE-BRIEF. Kartu ini tidak membuka Gate A, tidak mem-freeze, dan tidak membuat kartu implementasi.
