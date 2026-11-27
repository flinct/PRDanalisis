# 2026-11-18 — Jawaban PM: pertanyaan auth + subscription (integration/full-test)

## Ringkasan
Membahas `Downloads/pm-questions-2026-11-18.md` (5 keputusan yang menahan implementasi PRD auth + subscription). Jawaban final ditulis ke `Downloads/pm-questions-2026-11-18-ANSWERED.md`.

## Glosarium (dari sumber PRD `PRD/Auth/new-auth-flow/`)
- **P0** = prioritas P0 (kritis/masuk rilis), bukan fase — mis. "Bug-fix P0: REJECTED screen blank" (`00-MASTER-auth-subscription.md:147`).
- **P2** = dokumen fase registrasi `P2-new-register-email-first.md`; out-of-scope-nya eksplisit mencakup referral (`P2:211`) → form daftar tanpa input referral.
- **FR-602** (`subscribtion-new/S6-billing-contract.md:32`) = bentuk hadiah referral "free month": line-item kredit invoice ber-periode (reuse mekanisme voucher), bukan manipulasi end-date. Trigger & penerima TIDAK diatur FR-602.
- **AC-20** (`subscribtion-new/S1-package-catalog.md:208`) = add-on in-app efektif & tertagih mulai periode berikutnya (sumber kontradiksi dengan §11.5 tombol "Lanjutkan pembayaran").

## Keputusan PM (✅ 2026-11-18)
1. **PPN**: tarif dari config global, diset **0%**.
2. **Referral**: hanya **yang mengajak** (referrer) mendapat benefit; undangan tidak.
3. **Auto-renewal**: **ditunda**, tidak masuk rilis; toggle tidak dibuat; invoice manual tetap (AC-6).
4. **Add-on**: **prorate** — invoice terbit saat itu (prorata sisa periode), aktif setelah bayar → AC-20 di-rewrite, §11.5 dipertahankan.
5. **KYB**: **opsi b** — fix P0 cukup tombol "Hubungi CS"; ajukan ulang mandiri ditunda → patch P6:89/202 + TRD AC-8 jadi deferred.

## Usulan menunggu konfirmasi (🔶, sebelumnya clarify timeout)
- 1.3 kredit kurangi DPP PPN → usulan **Ya** (konsisten urutan OQ-S6-5).
- 2.1 trigger hadiah referral → usulan **saat undangan bayar invoice pertama**.
- 2.3 pencatatan referral → usulan **link referral** (tanpa ubah form daftar, sesuai out-of-scope P2).
- 4 pengurangan add-on → usulan **tetap efektif akhir periode** (AC-23 tetap).

## Tindak lanjut
- Patch PRD 6 titik (tabel konsekuensi di file ANSWERED) setelah item 🔶 dikonfirmasi — masuk jalur change intake sesuai `Rules/core/change-management.md`.
- Kartu: `t_1af9c619`, `t_139d8621`, `t_b655f5f2` boleh jalan; `t_2fe22515`/`t_b9bad47d` ditunda; `t_6c5bb7f0` menunggu 2.1/2.3.

## Update 2026-11-18 — revisi span-time (FR-115)
- **12 bulan: bayar 11 → bayar 10** (dapat 12; hemat 2 bulan ≈ 16,7%). 6 bln tetap bayar 5; 1 bln tanpa diskon.
- Harga 12 bln baru: Basic **1.990rb** · Pro **6.990rb** · Business **14.990rb**.
- Catatan: tarif efektif per bulan 6 bln & 12 bln kini sama-sama −16,7%; badge 12 bln = "hemat 2 bulan".
- Patch diterapkan ke PRD (S1/S6/P4/00-MASTER/00-index/design-spec/test-plan), salinan question packet, TRD (consolidated + trd-S + delta), change intake brief (naik v1.1), impact review 2026-11-04.
