# Docs Site SatuInbox — Melengkapi Seluruh Halaman (Fase A–G)

> **Tanggal:** 2026-11-25 · **Author:** Hermes (Analyst) · **Owner:** Dany Christian (PM)
> **Target:** `prototypes/new prototype satuinbox/2026-11-17-docs-site-satuinbox.html`
> **Plan:** `.hermes/plans/2026-11-25_115008-docs-site-satuinbox-lengkapi-halaman.md`
> **Supporting artifact:** `Assessments/cross-domain/docs-literacy-site/docs-literacy-site-content-matrix.md`

## Ringkasan

Prototype docs site sebelumnya punya 38 halaman di navigasi tetapi hanya 4 yang berisi — 32 halaman menampilkan "Konten sedang disusun". Semua fase plan (A–G) dieksekusi: 43 halaman kini punya konten nyata, 5 halaman baru ditambahkan untuk menutup lubang IA, dan satu halaman `Soon` diberi body agar tidak hanya teaser generik.

| Ukuran | Sebelum | Sesudah |
|---|---|---|
| Ukuran file | 34 KB | 188 KB |
| Halaman di nav | 38 | 43 |
| Halaman berisi | 4 | 42 (+1 teaser fitur) |
| Halaman stub | 32 | **0** |

## Yang dikerjakan per fase

| Fase | Halaman | Isi |
|---|---|---|
| A | `konsep-istilah`, `peran-akses` | Istilah inti + T1–T4/rumus SLA; 5 peran, cakupan data, masking telepon/email |
| B | 4 stub + **`detail-percakapan`** | Filter & pencarian global, Chat Room, penugasan/pull queue, Team Inbox, panel detail percakapan |
| C | 5 channel | Ringkasan channel, WA Web (termasuk grup & guard announcement-only), WA API, Widget, Email/IG/Messenger |
| D | 6 stub + **`ticket-workflow-setting`**, **`visit`** | Ticket vs percakapan, daftar, detail, SLA, workflow; Kontak, Leads, Visit |
| E | 7 halaman | Broadcast (jenis, komposer, template, analitik), SLA percakapan, CSAT, analitik per peran |
| F | 7 stub + **`autentikasi`**, **`faq-troubleshooting`**, `coming-soon` rewrite, `changelog` | Settings, Developer (Open API + 2 webhook), changelog dari release notes |
| G | Sanity UI | Counter home jujur (43/42/4/1), 5 baris "Mulai dengan", chip verifikasi seragam di semua halaman |

## Verifikasi (headless Chrome, profil bersih)

| Asersi | Hasil |
|---|---|
| V1 sintaks JS (`node --check`) | `SYNTAX_OK` |
| V2 semua 43 slug render body | **fails=0** (nol "Konten sedang disusun") |
| V3 link internal (`#/seksi/slug`) | **fails=0** — 0 orphan |
| V5 badge nav | `dev=38/38`, `soon=1/1` |
| V8 harga (`Rp \d`) | 0 kemunculan |
| V9 halaman Soon tanpa blok langkah | PASS |
| G-SRC chip sumber per halaman | 0 halaman tanpa chip |
| G-VER chip verifikasi per halaman | 0 halaman tanpa chip |
| G-HOME counter + baris "Mulai dengan" | PASS (7 baris) |
| G-EN toggle | 43 nav item, 0 error JS |
| G-SEARCH | "broadcast" → 15 hit; kueri tak dikenal → empty state |
| JS errors selama 43 halaman dibuka | `[]` |
| Ukuran akhir | 188 KB |

Screenshot bukti (1440×1000): `prototypes/_docs-shots-2026-11-25/` — home, chat-room, wa-web, ticket-detail, open-api, faq.

## Bug nyata yang ditemukan & diperbaiki saat eksekusi

1. **`coming-soon` dirender sebagai teaser generik** meski punya body lengkap — renderer `status==='soon'` selalu mengabaikan `PAGES`. Diperbaiki: halaman Soon memakai body-nya sendiri bila ada, teaser generik hanya untuk yang belum ditulis.
2. **Chip sumber tidak ada di 2 halaman** (`quick-start`, `related-merge`) — dilengkapi.
3. **Sisipan kehilangan baris pembuka key objek** (`'broadcast-ringkasan': {`) sehingga JS invalid; terdeteksi lewat `node --check` di asersi V1 dan diperbaiki.
4. **Indentasi `SECTIONS` bergeser** akibat patch berantai; dirapikan dan diverifikasi via `repr()` per baris.

## Catatan koreksi

- Dua "temuan" dari pemeriksaan visual (`"Audens"` typo dan `"terbaru di atas ke terbaru"`) terbukti **salah baca vision** — teks sumber sudah benar (`Audiens` 11×, `terlama di atas ke terbaru di bawah`). Tidak ada perubahan dilakukan.
- Asersi probe halaman baru awalnya menuntut ≥2 tabel; beberapa halaman sah memakai 1 tabel + daftar. Asersi diperluas menghitung `.mock`/`ul li` agar tidak false-fail.

## Yang belum dikerjakan

| Item | Alasan |
|---|---|
| Verifikasi isi ke dev-app | Perlu sesi terpisah dengan akun dev; semua halaman tetap ber-badge `Draf` |
| Terjemahan EN | ID = sumber; EN fase terpisah agar kualitas terjaga |
| Daftar endpoint Open API | Menunggu OQ-05 (batas publikasi) |
| Video tutorial | Fase akhir pada plan benchmark |

## File berubah

- `prototypes/new prototype satuinbox/2026-11-17-docs-site-satuinbox.html` (satu-satunya file produksi)
- `Assessments/cross-domain/docs-literacy-site/docs-literacy-site-content-matrix.md` (baru)
- `prototypes/_docs-shots-2026-11-25/*.png` (bukti visual, 6 file)