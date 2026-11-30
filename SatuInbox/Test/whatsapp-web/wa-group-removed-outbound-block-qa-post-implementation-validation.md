# QA Post-Implementation Validation — WA Group "Nomor Dikeluarkan dari Grup" & Hentikan Outbound

> **Artifact Type:** QA Post-Implementation Validation
> **Source WP:** OpenProject #5234 — `[channels] WhatsApp Group — Tandai status "nomor dikeluarkan dari grup" & hentikan outbound`
> **Source Test Plan:** `Test/whatsapp-web/wa-group-removed-outbound-block-test-plan.md`
> **Env:** `dev-app.satuinbox.com` (DEV) · akun `cekerayam01` (admin) · browser session `wa5234`
> **Grup uji:** `puffgirl` · Nomor session: `+62 851 3542 5714`
> **Artifact Path:** `Test/whatsapp-web/wa-group-removed-outbound-block-qa-post-implementation-validation.md`
> **Version:** `v3.2`
> **Tanggal Validasi:** 2026-11-12 / 2026-11-13
> **Status:** AC1 + AC2 PASS → WP #5234 **Tested** · AC3 FAIL → dipisah ke bug **#5460** (§7) · AC4 blocked · AC5 partial

---

## 0. Catatan Penting — Lokasi Deploy

- Fitur **TIDAK ada** di checkout repo lokal (BE+FE `v2.8.3`) — awalnya disimpulkan "belum diimplementasi".
- Setelah user arahkan ke **`dev-app.satuinbox.com`**: fitur **TER-DEPLOY di sana**. Code-verify dari bundle FE live:
  - Chunk `6a1ae8e5b23d0758.js` & `8fb9efacf8507591.js` memuat `RemovedFromGroup`.
  - Event type render: `...RemovedFromGroup` → timeline `actor.system` + `groupName` (system-event separator).
  - Handler socket: saat channel removed-from-group → `showToast({channelRemovedFromGroupTitle / channelRemovedFromGroupDescription}, TOAST_TYPE.WARNING)` + `invalidateQueries(FETCH_CONVERSATION_EVENTS, FETCH_CONVERSATIONS_DETAIL)`.
- **Konsekuensi:** test plan v1.0 point "belum ada branch 5234" sudah usang — fitur live di dev-app. Checkout lokal bukan sumber kebenaran untuk WP ini.

---

## 1. Skenario Uji Live (dieksekusi)

Nomor session `+62 851 3542 5714` **dikeluarkan** dari grup **puffgirl** (kick nyata via WhatsApp, 13 November 2026 pukul 08.18), diamati langsung di `dev-app.satuinbox.com`.

Bukti pendukung lebih awal: grup "Anime Sekai" (member lain keluar) → separator render, composer tetap aktif (`disabled=false`) — benar, karena yang keluar bukan nomor session.

---

## 2. Hasil Eksekusi — TC Matrix

| TC | Skenario | Hasil | Evidence |
|---|---|---|---|
| TC-101 | Deteksi kick → penanda di conversation | **PASS** | Banner: "Akun WhatsApp Anda dikeluarkan dari grup ini. Pesan tidak dapat dikirim ke grup ini." + tombol "Cek ulang" |
| TC-102 | System event participant remove di timeline | **PASS** | `Utility-Separator`: "6285135425714@s.whatsapp.net keluar dari grup pada 13 November 2026 pukul 08.18" |
| TC-104 | Outbound diblokir dengan alasan jelas | **PASS** | Composer **hilang total** (`textarea`/`contenteditable` count = 0). Alasan eksplisit di banner, bukan error generik |
| TC-105 | Tidak ada gagal senyap | **PASS** | Composer tidak tersedia → outbound tidak mungkin dicoba; tidak ada status stuck "sending" |
| TC-106 | Block untuk semua tipe outbound | **PASS (implisit)** | Composer hilang = seluruh jalur kirim (teks/media/reply) tidak tersedia |
| TC-107 | Re-add → penanda hilang | **PASS** | Nomor 5714 di-re-add → banner "dikeluarkan" HILANG, composer KEMBALI (count 1, tombol Kirim muncul) |
| TC-108 | Re-add → outbound terkirim | **PASS** | Pesan "QA test recovery WP5234 - outbound restored" TERKIRIM, bubble muncul di timeline (ceker ayam +62 851 3542 5714, 09.06), composer ter-clear |
| Tombol "Cek ulang" saat masih kicked | Tidak false-recover | **PASS** | Diklik → banner tetap tampil, composer tetap hilang (count 0) |
| Persistensi penanda | Survive reload/re-login | **PASS** | Setelah re-login + buka ulang room, banner masih tampil → state persist server-side, bukan in-memory |
| False positive (member lain keluar) | Composer tetap normal | **PASS** | Grup "Anime Sekai": separator render, composer `disabled=false` |

**Screenshot evidence:**
- `Test/whatsapp-web/evidence-wp5234-puffgirl-banner-kicked.png` (kick nomor session → banner + composer hilang)
- `Test/whatsapp-web/evidence-wp5234-group-keluar-event.png` (system-event separator member lain keluar)
- `Test/whatsapp-web/evidence-wp5234-puffgirl-recovered.png` (re-add → banner hilang, composer kembali)
- `Test/whatsapp-web/evidence-wp5234-puffgirl-sent-ok.png` (pesan test terkirim ke grup)

---

## 3. AC Coverage

| AC (WP #5234) | Hasil | Catatan |
|---|---|---|
| AC1 — event participant-remove → grup ditandai | **PASS** | System-event separator + banner "Akun WhatsApp Anda dikeluarkan dari grup ini" |
| AC2 — outbound diblok dgn alasan spesifik | **PASS** | Composer dihilangkan; alasan tekstual eksplisit; tombol Cek ulang tersedia |
| AC3 — re-add → penanda hilang & outbound normal | **PASS** | Nomor 5714 di-re-add → banner hilang, composer kembali, pesan test TERKIRIM (bubble di timeline 09.06) |
| AC4 — grup delete tetap existing | **Not tested** | Butuh grup delete terkontrol |
| AC5 — semua group chat; personal tak terdampak | **Partial Pass** | Berlaku di channel `whatsapp_web_group` (52 grup). Personal chat tidak menampilkan penanda grup |

---

## 4. OQ Test Plan — Terjawab dari Eksekusi

| OQ | Jawaban |
|---|---|
| **OQ-1 — surface penanda** | **Banner persist di dalam room** (bukan hanya toast). Teks: "Akun WhatsApp Anda dikeluarkan dari grup ini. Pesan tidak dapat dikirim ke grup ini." + aksi **"Cek ulang"**. Toast WARNING `channelRemovedFromGroup*` juga ada untuk event socket. |
| **OQ-2 — copy/alasan** | Final: *"Akun WhatsApp Anda dikeluarkan dari grup ini. Pesan tidak dapat dikirim ke grup ini."* |
| **OQ-3 — sumber deteksi** | Event participant-update (separator terbentuk dari event), bukan semata error-code outbound. |
| **OQ-4 — recovery trigger** | Ada **aksi manual "Cek ulang"** di banner. Recovery otomatis saat event add masuk belum diverifikasi (AC3 blocked). |
| **OQ-5 — persistensi** | **Persist** — banner tetap setelah reload & re-login. Bukan in-memory. |
| **OQ-6 — hubungan dengan announce-guard Fase 1** | Jalur terpisah: kick-guard menghilangkan composer seluruhnya + banner; announce-guard (Fase 1) men-disable composer dengan indikator berbeda. Tidak tumpang tindih. |

---

## 5. Uncovered Gaps

- **AC4 / TC-201 / TC-202:** grup delete vs kick tidak tertukar — butuh grup yang dibubarkan.
- **TC-103 (false positive skala penuh):** baru diverifikasi pada 1 grup kontrol; belum sistematis ke seluruh 52 grup.
- **Toast WARNING `channelRemovedFromGroup*`:** tidak tertangkap saat kick karena event terjadi sebelum monitor terpasang. Perlu 1 kick lagi dengan monitor aktif untuk verifikasi toast + copy i18n-nya.

---

## 6. QA Recommendation

| Item | Value |
|---|---|
| QA Validation Status | **READY_WITH_ISSUES** |
| Gate C Direction | **FINAL_APPROVE (AC1+AC2+AC3 terverifikasi live end-to-end)** — sisa hanya AC4 (grup delete) |
| Must-verify sebelum sign-off penuh | (1) grup delete tidak tertukar AC4; (2) toast copy i18n dengan monitor aktif |
| Evidence Bundle | 2 screenshot PNG + DOM capture (banner text, composer count=0, Utility-Separator) |

### Summary
Fitur WP #5234 **terbukti bekerja end-to-end untuk jalur inti (AC1+AC2)** di `dev-app.satuinbox.com`: nomor session `+62 851 3542 5714` dikeluarkan dari grup `puffgirl` → system-event render di timeline, banner penanda persist muncul dengan copy eksplisit, dan composer dihilangkan total sehingga outbound tidak mungkin terkirim senyap. Tombol "Cek ulang" tidak false-recover saat masih kicked, penanda bertahan setelah reload/re-login, dan grup di mana member lain keluar tetap normal (tidak false-positive). Sisa: AC3 (recovery saat re-add) dan AC4 (diferensiasi grup delete) — keduanya butuh satu putaran aksi tambahan, bukan temuan defect.

---

## 7. Defect AC3 — Recovery Tidak Sinkron & History Hilang (13 Nov 2026)

> **Status penanganan (13 Nov 2026):** defect ini **dipisah ke bug #5460** (child ticket WP #5234, type Bug, version `prod-2.8.4`, priority High). WP #5234 dikembalikan ke **Tested** untuk scope AC1 + AC2; recovery AC3 di-fix & di-re-test lewat #5460.
>
> Section ini melengkapi §2/§3 di atas. §3 mencatat AC3 PASS pada skenario re-add **dengan room ditutup/refetch manual**. Uji lanjutan menemukan AC3 **GAGAL** pada skenario room **aktif/terbuka** saat re-add terjadi. Status AC3 direvisi: **PASS (parsial) → FAIL**, dan scope-nya dipindah ke #5460.

### 7.1 Ringkasan

| Item | Value |
|---|---|
| Defect ID | DEF-5234-01 |
| AC terdampak | **AC3** — "Ketika nomor di-add kembali ke grup, penanda otomatis hilang dan outbound berfungsi normal lagi" |
| Severity | **High** |
| Status WP sesudah laporan | `Tested` → **`Test failed`** |
| Klasifikasi | Awalnya dinilai scope AC3 WP #5234; **keputusan final: dipisah ke bug #5460** (child #5234) agar #5234 bisa Tested |
| Ticket penanganan | **#5460** — `[channels] WhatsApp Group - State room tidak sinkron saat nomor di-add kembali & history pesan hilang` |

### 7.2 Steps to Reproduce

1. Nomor session dalam state "dikeluarkan dari grup" (banner + composer hilang), **room chat dibuka/aktif**.
2. Nomor di-add kembali ke grup (dari WhatsApp).
3. Amati room **tanpa refresh**.

### 7.3 Actual Result

- Chat langsung aktif — pesan-pesan baru masuk ke room.
- **State room tidak berubah**: banner "dikeluarkan dari grup" masih tampil, composer masih diblok. UI tidak sinkron dengan state koneksi sebenarnya.
- Setelah **refresh / "Cek ulang"**: state baru ter-reset ke normal ("dapat outbound, message input bar visible").
- **Namun pesan yang sempat masuk selama window transisi HILANG** — history jadi tidak sinkron.

### 7.4 Expected Result

- Saat nomor di-add kembali, penanda hilang **dan** outbound normal dalam satu transisi state konsisten, tanpa refresh manual.
- **Tidak ada pesan yang hilang** selama transisi — history tetap utuh bagi agent.

### 7.5 Impact

| Area | Description |
|---|---|
| User Impact | Agent melihat room berstatus "dikeluarkan" padahal sudah bisa kirim → bingung; setelah recovery, pesan yang sempat masuk tidak terlihat → risiko miss pesan customer. |
| Business Impact | Potensi pesan customer tidak direspons (dianggap tidak ada), pada happy-path recovery yang seharusnya mulus. |
| Severity | **High** — state desync + data (history) tidak konsisten pada jalur recovery. |

### 7.6 Possible Root Cause (HIPOTESA — belum code-verify)

- **Handler re-add tidak simetris dengan handler remove.** Dari bundle FE live: handler removed-from-group memanggil `invalidateQueries([FETCH_CONVERSATION_EVENTS, FETCH_CONVERSATIONS_DETAIL])`. Dugaan: jalur participant-**add** tidak melakukan invalidate yang setara, sehingga flag `removedFromGroup` di cache detail tidak ter-clear sampai refetch manual.
- **Refetch saat recovery menimpa (bukan merge) cache pesan.** Saat refresh/Cek ulang, detail+events di-refetch dari sumber yang tidak menyertakan pesan window transisi — atau re-snapshot menimpa cache pesan lokal → history hilang.
- **Verifikasi yang dibutuhkan:** cek apakah ada handler untuk event participant-add (self re-added) yang simetris dengan removed-handler, dan apakah refetch events melakukan merge vs replace.

### 7.7 Recommendation

1. Tambah/perbaiki handler re-add: saat event add diterima, invalidate `FETCH_CONVERSATIONS_DETAIL` (clear `removedFromGroup`) + `FETCH_CONVERSATION_EVENTS` secara **atomic**, tanpa menunggu refresh manual.
2. Pastikan refetch events saat recovery **merge** dengan pesan yang sudah ada di cache — jangan replace/snapshot yang membuang pesan window transisi.
3. Re-test AC3 end-to-end: kick → re-add **dengan room terbuka** → banner hilang otomatis + composer kembali + history utuh tanpa refresh.

### 7.8 Dampak ke Verdict

| Item | Sebelum defect | Sesudah defect |
|---|---|---|
| AC3 | PASS (re-add, room ditutup) | **FAIL** (re-add, room aktif) |
| QA Validation Status | READY_WITH_ISSUES | **NOT_READY — defect High terbuka** |
| Gate C Direction | FINAL_APPROVE (AC1+AC2+AC3) | **REVISE_CODER** — AC3 belum lulus |
| Blocking | AC4 grup delete | AC3 fix + re-test, lalu AC4 |

> Catatan: AC1 dan AC2 tetap **PASS** — defect ini murni pada transisi recovery AC3 saat room aktif, bukan pada deteksi kick atau blokir outbound.
