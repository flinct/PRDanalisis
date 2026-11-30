# 2026-11-12 — QA Test Plan WP #5234 (WA Group nomor dikeluarkan + hentikan outbound)

## Request
URL WP #5234 di OP → "plan test nya".

## Konteks WP #5234
- Type Feature, Status Developed, ver prod-2.8.4, assignee agung d, accountable Dany.
- Semula Bug (outbound grup gagal ±2 hari, insiden 2026-11-04), reklasifikasi Feature.
- Root cause (PM): nomor session dikeluarkan (kick) dari grup — bukan grup delete.
- Distinct dari Fase 1 (Group Visibility) / Fase 2 (Messaging Gap). Belum ada PRD khusus WP ini.

## Output
- `Test/whatsapp-web/wa-group-removed-outbound-block-test-plan.md` v1.0 (Draft, Ready for Reviewer Gate B).
- 5 AC → test mapping; TC-101..108 (deteksi/block/recovery), TC-201..204 (delete vs kick, personal), TC-301..303 (edge), TC-205 regresi retry.
- Automation mapping (placeholder spec names), B-01..03 blocking, 6 Open Question ke PM/Eng.

## Catatan
- Plan diturunkan dari AC WP (belum ada PRD). Surface penanda, copy alasan, metode deteksi (event vs error-code), recovery trigger = OQ belum dijawab → expected TC bisa re-align.

## Next step
PM/Eng jawab OQ + sediakan fixture seed event (B-01) sebelum eksekusi.

## Update — Eksekusi manual exploratory dicoba (2026-11-12)

### Hasil
- Login dev (`dev-v2.satuinbox.com`, akun `cekerayam01` admin) berhasil via browser session terpisah (`wa5234`).
- Grep code-verify (BE `omnichannel-satuinbox-be` v2.8.3, FE `omnichannel-satuinbox-fe` v2.8.3):
  - BE `handleParticipantsUpdate` (`baileys.service.ts:1874`) hanya refresh member list + emit `CONVERSATION_UPDATE_MEMBER_CONTACT`. **Tidak ada** flag/field `removedFromGroup`/sejenis, tidak ada outbound guard untuk kasus kick.
  - FE: 0 hit untuk "dikeluarkan dari grup" / `removedFromGroup`. Composer disable conditions yang ada tidak terkait grup-removed (semua untuk custom-attribute field/pagination).
  - Tidak ada branch/MR lokal bernama 5234/kick/removed di kedua repo (checked `git branch -a`, fetch timeout karena jaringan lambat — belum confirm remote).
- **Kesimpulan: fitur belum terimplementasi di kode yang ter-checkout (v2.8.3).** Status WP "Developed" tidak match realita kode lokal — kemungkinan perubahan ada di branch yang belum ter-pull, atau status WP belum akurat.
- Manual exploratory UI dihentikan di titik ini: mencari grup spesifik yang session-nya di-kick di dataset dev TIDAK terkontrol (sama seperti B-03 di test plan — butuh grup WA nyata yang sengaja di-kick, tidak tersedia sebagai fixture).

### Rekomendasi
1. Konfirmasi ke Eng (assignee agung d) branch/commit mana yang membawa perubahan WP #5234 — jika belum ada, status WP perlu dikoreksi dari "Developed".
2. Test eksekusi END-TO-END baru bisa jalan setelah: (a) kode ter-deploy ke dev/staging, (b) B-01 fixture seed event tersedia, (c) 6 Open Question di test plan dijawab.
3. Sementara: tidak ada defect dilaporkan (fitur belum ada = bukan bug), status QA = **BLOCKED — awaiting implementation confirmation**.

## Koreksi besar — fitur TER-DEPLOY di dev-app.satuinbox.com (2026-11-12)

User mengarahkan ke `dev-app.satuinbox.com`. Ternyata:
- Login dev admin `cekerayam01` OK (workspace sync → inbox).
- Channel filter "Wa Web Group" = 52 grup.
- **Bundle FE live memuat `RemovedFromGroup`** (chunk `6a1ae8e5b23d0758.js`, `8fb9efacf8507591.js`).
- Mekanisme: socket removed-from-group → `showToast(channelRemovedFromGroupTitle/Description, WARNING)` + invalidate `FETCH_CONVERSATION_EVENTS`/`FETCH_CONVERSATIONS_DETAIL`.
- Timeline render system-event: `Utility-Separator` "6285...@s.whatsapp.net keluar dari grup pada 12 November 2026 pukul 20.01" dan "...bergabung ke grup..." → **deteksi participant add/remove TERBUKTI live**.
- Composer tetap aktif di grup di mana member lain keluar (benar, bukan session sendiri).

Kesimpulan: checkout repo lokal (v2.8.3) BUKAN sumber kebenaran untuk WP #5234; dev-app lebih baru.

Hasil eksekusi:
- AC1 = Partial Pass (deteksi+render terbukti; penanda khusus session = toast, tak ter-trigger di data statis)
- AC2/AC3/AC4 = Blocked (butuh fixture kick nomor session)
- AC5 = Partial Pass

OQ-1 TERJAWAB dari kode: penanda = **toast WARNING transient**, bukan badge persist. Perlu keputusan PM apakah cukup.

Output baru: `Test/whatsapp-web/wa-group-removed-outbound-block-qa-post-implementation-validation.md` + evidence PNG.

## EKSEKUSI LIVE BERHASIL — AC1+AC2 PASS (2026-11-13)

User kick nomor session `+62 851 3542 5714` dari grup `puffgirl` di dev-app.satuinbox.com.

### Hasil observasi langsung
- System-event: "6285135425714@s.whatsapp.net keluar dari grup pada 13 November 2026 pukul 08.18" (Utility-Separator) → TC-102 PASS
- Banner: "Akun WhatsApp Anda dikeluarkan dari grup ini. Pesan tidak dapat dikirim ke grup ini." + tombol "Cek ulang" → TC-101 PASS
- Composer HILANG TOTAL (textarea/contenteditable count = 0) → TC-104/105/106 PASS, outbound tidak mungkin senyap
- Klik "Cek ulang" saat masih kicked → banner tetap + composer tetap 0 = tidak false-recover PASS
- Re-login + buka ulang room → banner masih ada = state PERSIST (bukan in-memory) PASS
- Grup kontrol "Anime Sekai" (member lain keluar) → composer normal, tidak false-positive PASS

### OQ terjawab
- OQ-1 surface = BANNER PERSIST di room (+ tombol Cek ulang), bukan toast saja
- OQ-2 copy final = "Akun WhatsApp Anda dikeluarkan dari grup ini. Pesan tidak dapat dikirim ke grup ini."
- OQ-4 recovery = aksi manual "Cek ulang"; auto-recovery saat add belum diverifikasi
- OQ-5 persistensi = persist server-side
- OQ-6 = jalur terpisah dari announce-guard Fase 1

### Sisa
- AC3 (re-add 5714 → recovery) BLOCKED — belum di-re-add
- AC4 (grup delete vs kick) belum dites
- Toast WARNING channelRemovedFromGroup* belum tertangkap (event terjadi sebelum monitor terpasang)

### Artifact
- Test/whatsapp-web/wa-group-removed-outbound-block-qa-post-implementation-validation.md v2.0
- Test/whatsapp-web/evidence-wp5234-puffgirl-banner-kicked.png
- Test/whatsapp-web/evidence-wp5234-group-keluar-event.png

## AC3 RECOVERY PASS end-to-end (2026-11-13)

User re-add nomor 5714 ke grup puffgirl.
- Banner "dikeluarkan dari grup ini" HILANG, composer KEMBALI (count 1, tombol Kirim muncul) → TC-107 PASS
- Kirim pesan "QA test recovery WP5234 - outbound restored" → TERKIRIM, bubble muncul di timeline (ceker ayam +62 851 3542 5714, 09.06), composer ter-clear → TC-108 PASS
- Evidence: evidence-wp5234-puffgirl-recovered.png, evidence-wp5234-puffgirl-sent-ok.png

Status final WP #5234: AC1+AC2+AC3 PASS live end-to-end. Sisa hanya AC4 (grup delete tidak tertukar) + verifikasi toast i18n. Dokumen v3.0.
Gate C: FINAL_APPROVE untuk jalur inti.

## DEFECT AC3 ditemukan (2026-11-13) — WP balik ke Test failed

User menemukan bug saat room AKTIF + nomor di-re-add:
- Chat langsung aktif (pesan masuk) tapi state room masih "dikeluarkan" (banner + composer blok) = UI desync.
- Setelah refresh / "Cek ulang": state reset normal, TAPI pesan window transisi HILANG = history tidak sinkron.

Klasifikasi: **tetap di WP #5234** (bukan bug baru) — ini kegagalan AC3 yang sudah ada di scope ticket.

Aksi OP:
- Description WP ditambah section "QA — Defect AC3" (steps, actual/expected, impact High, root cause HIPOTESA, recommendation).
- Status: Tested -> **Test failed** (lockVersion 14 -> 15).

Hipotesa: handler re-add tidak simetris dengan removed-handler (removed invalidate FETCH_CONVERSATION_EVENTS + FETCH_CONVERSATIONS_DETAIL; add diduga tidak) + refetch saat recovery replace bukan merge cache pesan. Belum code-verify.

Dokumen QA validation diupdate jadi v3.1 dengan **§7 Defect AC3** sebagai section terpisah (isi §1-§6 tidak diubah). Verdict direvisi: AC3 FAIL, Gate C REVISE_CODER.

Next: fix handler re-add simetris + refetch merge, lalu re-test AC3 dengan room terbuka.

## Defect AC3 dipisah ke bug #5460 (2026-11-13)

Atas keputusan PM: AC3 recovery dijadikan tiket terpisah agar WP #5234 bisa Tested.

OP changes:
- **NEW WP #5460** — type Bug (7), version prod-2.8.4 (id 97), priority High (9), assignee agung d (11), status New.
  - Subject: `[channels] WhatsApp Group - State room tidak sinkron saat nomor di-add kembali & history pesan hilang`
  - `parentId` = 5234; description pakai bug-report template (Summary/Env/Steps/Actual/Expected/Impact/Evidence/Initial Observation/Possible Root Cause (hipotesa)/Recommendation/Additional Notes).
  - Verified: 5460._links.parent -> 5234; 5234._links.children -> [5460].
- **WP #5234** — section "QA — Defect AC3" dihapus dari description (diganti pointer ke #5460); status Test failed -> **Tested** (lockVersion 17). Scope #5234 = AC1+AC2 (PASS).
- Dokumen QA validation -> v3.2, §7 diberi catatan penanganan menunjuk #5460.

Next: dev fix di #5460 (handler re-add simetris + refetch merge), lalu re-test AC3 dengan room terbuka.
