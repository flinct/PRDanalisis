# 2026-11-13 — Mobile Group Chat QA Status → WP #4517

## Tujuan Session
Merekam hasil QA group chat **mobile app** (bukan web) ke OpenProject WP #4517 dan menormalkan body ticket yang rusak.

## Konteks
- WP: **#4517 — MOBILE - Group chat implementation** (Feature, prod-2.8.4, assignee harry kurniawan)
- Parent: #4528 Mobile Improvement - ticket, groupchat
- Kondisi awal: `description.raw` = `[object Object]` + blok ROADMAP-META (body korup, tidak ada konten yang bisa diselamatkan)
- Koreksi user di tengah session: **ini soal mobile app, bukan web app** — konteks web (PRD WA Web Group Fase 1/2/3, `omnichannel-satuinbox-fe`) TIDAK boleh dipakai untuk menyimpulkan status/acceptance mobile

## Hasil Intake QA (dari user)
| Kategori | Item |
|---|---|
| PASSED | Group chat muncul semua di mobile |
| BUG (B-01) | Group chat dengan multiple connected number tidak bisa kirim chat — hipotesis resolve ke account channel **latest**, bukan **active** |
| GAP (F-01) | Belum ada pilihan kirim pakai active account channel mana |
| GAP (F-02) | Account channel di-kick dari grup → harus disable composer + notice "anda telah keluar dari grup" |

## Yang Dikerjakan
- Rewrite penuh `description` WP #4517 (lockVersion 8 → 9), ROADMAP-META dipertahankan verbatim di baris pertama
- Isi baru: tabel konteks MOBILE vs Web · tabel status QA (PASSED / B-01 / F-01 / F-02) · acceptance criteria per item · 3 keputusan terbuka · catatan risiko
- Ditambahkan analisis turunan: **F-02 dan F-01 saling terkait** (kalau grup punya 2+ channel dan hanya satu yang di-kick, hanya channel itu yang di-disable)
- Ditambahkan dependency yang perlu dicek: apakah payload conversation mobile sudah membawa status keanggotaan nomor kita; kalau belum, F-02 butuh perubahan backend

## Keputusan Terbuka (belum dijawab)
1. Scope versi: B-01 + F-01 + F-02 dikejar di prod-2.8.4 atau dipecah ke versi berikutnya
2. Bahasa copy F-02: Indonesia (sesuai brief) vs English (konsisten dengan mobile yang hardcoded English tanpa i18n)
3. Sumber kebenaran status self-kicked (mobile-only vs butuh BE)

## Rekomendasi
- Status WP masih **Developed** padahal ada 1 bug terbuka → usul turunkan ke **In progress** sampai B-01 beres (belum dieksekusi, menunggu keputusan)
- Belum dibuat ticket turunan untuk B-01/F-01/F-02 — semua masih di dalam body #4517 sesuai instruksi user

## Referensi
- `Memory/CLAUDE-mobile.md` — mobile punya kontrak sendiri, tidak ada test runner/lint/CI, outbound lewat `socket.outbound.message`, copy hardcoded English
- `PRD/Whatsapp web v2/PRD WA Web - Group Visibility (Fase 1).md` EC-004 — perilaku setelah grup di-kick eksplisit **di luar scope** PRD web
