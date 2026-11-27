# Summary — 2026-11-25 — PRD Analysis WP OP 2908: Widget Domain Topic Filter

## Request
`@url:https://project.ordo.co.id/wp/2908` — pelajari PRD dan analisa → lalu **fix requirement** → lalu **update prototype**.

## Klasifikasi
- **Tipe tugas:** PRD Analysis / Review (decision-bearing) → PRD Writing (v1.5) → Prototype update
- **Change class:** `ADDITIVE_IMPROVEMENT` (existing `WidgetTopicInfo` + optional field) — sudah ditetapkan di Brief v1.2, tidak berubah
- **Verdict awal:** **Proceed with conditions** — 3 P0 (spec), 5 P1, 1 P2 (re-estimasi). Semua kondisi ditutup di PRD v1.5.

## Artefak
- `Assessments/widget/widget-domain-topic-filter/widget-domain-topic-filter-wp2908-prd-analysis.md` (Assessment Report, dibuat session ini)
- `PRD/Widget/PRD Widget - Domain Topic Filter Patch.md` — **v1.5** (213 → 379 baris, 15 §)
- `Assessments/widget/widget-domain-topic-filter/versions/widget-domain-topic-filter-prd-patch-v1.4.md` — arsip v1.4
- OP #2908 description = mirror identik v1.5 (34.856 char, lockVersion 31)
- `prototypes/new prototype satuinbox/widget-domain-filter.html` — prototype v1.5 (43.390 byte); `prototypes/widget-domain-filter.html` disinkronkan byte-identik

## PRD v1.5 — perubahan inti
Requirement dipusatkan di **§1.1 Core Rule** (normatif): *"A topic appears on a domain only when that domain is set for it"*. Korolari: per entry widget account; "set" = ≥1 entry lolos validasi; domain = halaman pengunjung (bukan host widget); fail-open bila tak bisa di-resolve. Plus: origin chain eksplisit; `normalizeDomain()`; validasi menolak `*`/`*.`/`*.`+IPv4/IPv6; filter per entry setelah `$unwind` (bukan `$elemMatch`); FR-020/021 (seed + mapper payload, risiko wipe); FR-022 indikator; EC-004 + §6.1 warning; §13 test 4 layer.

## Prototype v1.5 — tambahan
`normalizeDomain()` (SC 5.4) · `validateEntry()` (SC 5.3, pesan persis PRD) · indikator restriction 🔒 + tooltip & kolom Status 3 state · warning SC 6.1 (banner + confirm sekali, `isAllTopicsRestricted()` testable) · normalizer test bench · preview 10 opsi domain + badge + strip debug EC-004 · footer traceability + rantai origin · layout panel preview tidak menutupi tabel.

## Prototype — pengaturan Topik (permintaan lanjutan)
Tab **Topik** diaktifkan (sebelumnya tab mati) + tab switching `setTab()` dengan panel `panelAccounts` / `panelTopics` / `panelTopicUsage`:
- **Master topik** (base PRD FR-020..FR-024): kolom nama + deskripsi, tag sub topik dengan tombol hapus, kolom "Dipakai di" (jumlah akun + nama), kolom **Dibuat**, tombol Edit & Dampak, search nama/deskripsi/sub topik, expand row detail per akun (badge domain + "Dibatasi ke N domain").
- **Modal Tambah/Edit Topik**: nama wajib & unik case-insensitive, maks 30 char; chip sub topik (Enter/koma, maks 20, unik, maks 30 char, dedupe); warning "topik sudah dipakai akun X" saat edit; footer rujukan FR-021/023/026 + EC-006.
- **Panel Analisa Dampak** (EC-006): kotak merah akun terdampak + domain; tabel aspek → perilaku → sumber spec.
- **Persistence**: `localStorage` key `satuinbox.wdf.v1` — topik buatan user bertahan setelah reload; tombol **Reset data** mengembalikan seed.

## Prototype — topic picker di modal Akun Widget (revisi terakhir)
- Alur berubah: **pilih topik dulu** (kartu checkbox ✓/+) → baru baris "Atur domain per topik" muncul hanya untuk topik terpilih. Sebelumnya semua topik master tampil sekaligus dengan input domain.
- Badge "N domain" di kartu picker; unpick menghapus baris tapi tidak menghapus domain topik lain; re-pick kembali sebagai "Semua website".
- **Bug ditemukan & diperbaiki lewat verifikasi:** `saveAccount()` mengiterasi seluruh `ALL_TOPICS` lalu `querySelector` baris yang tidak ada → `TypeError: Cannot read properties of null` → akun gagal tersimpan. Diganti `collectCurrentTopicDomains()` + validasi "pilih minimal satu topik".
- Wording dirapikan: tombol hapus-topik di kartu dihapus (redundan dengan uncheck), istilah diseragamkan jadi **"Semua website"** (sebelumnya campur "Semua domain"), hint eksplisit "Kosong = tampil di semua website".

## Prototype — preview widget: gabungan semua akun (revisi terakhir)
- **Koreksi perilaku:** preview sebelumnya scoping ke satu akun widget (ada selector "Akun Widget"), padahal `GET /account-channel/topics` bersifat **company-scoped** — widget yang dibuka mengembalikan topik dari **semua akun widget aktif** yang allowed di domain pengunjung.
- Selector akun dihapus; sekarang hanya ada selector **Domain pengunjung**. Header preview jadi "Semua akun widget · <domain>".
- Topik yang sama (`topicId`) dari beberapa akun tampil **sekali**; strip debug menampilkan jumlah per akun (`· Toko A: 2 topik allowed`) + jumlah pasangan topik-akun yang disembunyikan domain + catatan bahwa response API membawa `accountChannelId` sehingga asal akun tetap terlacak.
- Hasil uji: `toko-a.com` → Umum, Support Teknis, Billing (3 topik gabungan 2 akun); `toko-b.com` → Umum, Billing; `lainnya.com` → Billing; domain kosong → fail-open 3 topik.

## Verifikasi yang dijalankan
- **Syntax/struktur:** SYNTAX OK (32.5KB), 41 fungsi, 0 duplikat.
- **Unit (`node verify-wdf.js`, ekstrak fungsi dari file):** 8/8 `normalizeDomain`, 14/14 `matchDomain` (§5.2 + `*`/`*.`), 5/5 fail-open, 11/11 `validateEntry` → **ALL PASS**.
- **E2E headless Chrome CDP — alur akun:** modal/chip/invalid/dedupe/max-10/banner/confirm/normalizer/save/edit-seed round-trip/preview 9 variasi → sesuai spec.
- **E2E headless Chrome CDP — alur topik:** tab switching, search (nama/deskripsi/sub topik/kosong), expand detail, tambah topik + sub topik (dedupe), validasi nama (kosong/duplikat/31 char), edit topik terpakai (warning usage), hapus sub topik, impact panel (terpakai vs belum), topik baru muncul di modal akun + tercatat di usage setelah di-assign → semua sesuai.
- **Review visual** 7 screenshot via vision; temuan yang diperbaiki: sel Status kosong, label `N/M` ambigu, panel preview menutupi tabel, kolom Sumber pecah dua baris, alignment kolom Aksi.

## Temuan P0 (blocking)
1. **Origin plumbing salah tempat.** `apiGetTopics()` jalan di dalam iframe widget (`…/livechat/home`) → `window.location.origin` = host widget, bukan situs customer. Jalur yang benar: embed script (`chat-widget-setup.ts:245` livechat, `:264` marketplace) → param `origin` di URL iframe → dibaca `useSearchParams()` di app widget → `?domain=`. PRD tidak menyebut ketiganya.
2. **Filter bukan `$elemMatch`.** Endpoint company-scoped + multi-account; predicate harus jalan per entry setelah `$unwind` sebelum `$group`. Granularitas riil = per pasangan (accountChannel, topic), bukan per topic. Subtopik ikut parent entry.
3. **Tabel validasi kontradiktif.** `window.location.origin` selalu menyertakan port (`localhost:3000`) tapi §5.3 menolak `:`; IPv6 (`[::1]`) tak pernah dinyatakan out-of-scope; `*.192.168.1.1` diberi truth table padahal dilarang di §1 dan tidak ditolak validasi; §7 mencampur field persisten dengan query param transient.

## Temuan P1 (sebelum freeze)
- Blast radius FE tak disebut sama sekali — **`useWidgetAccountAction.ts:101-118` rebuild payload jadi `{topicId, subTopic?}` → setiap edit akun akan menghapus `allowedDomains` diam-diam** (risiko terbesar).
- "Tanpa topic match" = widget mati (`hasNoTopics` → `isFormDisabled` + `EmptyStateWidget`), bukan sekadar pemilih topik disembunyikan.
- Domain param client-controlled & fail-open → bukan batas keamanan ke dua arah.
- Staleness: `getWidgetChannelIds()` pakai cache; query key `FETCH_WIDGET_TOPICS` belum memuat domain.
- `www.` strip bikin pattern `www.toko-a.com` identik `toko-a.com`; IDN/punycode & trailing-dot tak tertangani.

## Status implementasi (verified)
- BE `648d50e9`, FE `740ca126` → **0 hit** `allowedDomains|matchDomain`. Belum ada implementasi sama sekali.
- Estimasi 2026-08-22 (26h dev / 12h QA) dibuat **sebelum** wildcard; OP masih 12h → rekomendasi dev 30-34h, QA 14-16h.

## Next
- Set `estimatedTime` OP bila disetujui; freeze Requirement Package.
- QA: matriks unit `matchDomain()` (11 kasus §5.2) automatable; 2-3 manual browser ber-harness embed untuk TS-50..56.
- Prototype v1.5 dipakai sebagai acuan perilaku saat implementasi BE/FE — perhatikan R-01 (mapper payload FE wajib membawa `allowedDomains`).