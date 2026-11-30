# Guide — Quick Tunnel QA Browser (tanpa domain)

> File ini mendampingi `start-qa-tunnel.bat`. Dibuat: 2026-11-28.
> Fungsi: membagikan QA Browser ke tim lewat URL publik sementara dari Cloudflare,
> tanpa membeli domain. **Login ditangani oleh aplikasi** (halaman login QA Browser
> seperti biasa) — Cloudflare hanya meneruskan koneksi.

---

## Cara pakai (3 langkah)

1. **Jalankan server QA Browser** dulu (kalau belum): server harus hidup di `localhost:3001`.
2. **Double-click `start-qa-tunnel.bat`** (folder ini). Jendela hitam akan terbuka — **biarkan terbuka**; selama jendela itu hidup, tunnel hidup.
3. Tunggu ±10 detik sampai muncul tulisan hijau **"URL BARU siap dibagikan ke tim"**. Copy URL itu, kirim ke tim.

Selesai. Tim tinggal buka URL itu di browser → login dengan akun masing-masing di halaman login QA Browser.

---

## Cara melihat URL-nya (3 cara, pilih yang paling enak)

| Cara | Di mana |
|---|---|
| **1. File di Desktop** | Buka `QA-TUNNEL-URL.txt` di Desktop — isinya URL terakhir yang dibuat |
| **2. Jendela tunnel** | Lihat jendela hitam "QA Browser - Quick Tunnel" — URL di garis hijau |
| **3. Clipboard** | URL otomatis tersalin — tinggal `Ctrl+V` di chat |

---

## Penting: URL BERUBAH tiap start

- Setiap kali `start-qa-tunnel.bat` dijalankan ulang (atau laptop restart), Cloudflare memberi **URL acak baru** — URL lama **langsung mati**.
- Kalau tim bilang "link-nya mati", kemungkinan tunnel kamu tertutup/restart → buka lagi `QA-TUNNEL-URL.txt` / jendela tunnel, **bagikan URL barunya**.
- File `QA-TUNNEL-URL.txt` selalu berisi URL **terakhir** — yang berlaku hanya yang saat ini hidup di jendela tunnel.

---

## Cara berhenti

Tutup jendela "QA Browser - Quick Tunnel" (atau `Ctrl+C` di jendela itu). URL langsung tidak berlaku.

## Auto-start saat laptop nyala (opsional)

Biar tidak lupa menjalankan:
1. `Win+R` → ketik `shell:startup` → Enter (folder Startup terbuka).
2. Copy `start-qa-tunnel.bat` ke folder itu.
3. Tiap login Windows, tunnel otomatis jalan — tinggal cek `QA-TUNNEL-URL.txt` di Desktop.

## Jangan dobel

Jangan jalankan `start-qa-tunnel.bat` dua kali / bersamaan dengan tunnel lain — nanti ada 2 URL dan membingungkan. Kalau script menampilkan peringatan kuning "sudah ada proses cloudflared", tutup dulu jendela tunnel yang lama.

---

## Troubleshooting

| Gejala | Penyebab / solusi |
|---|---|
| "cloudflared belum terpasang" | Jalankan: `winget install --id Cloudflare.cloudflared --source winget` |
| "Server QA Browser (:3001) belum terdeteksi" | Server belum jalan — start server QA Browser dulu; tunnel tetap jalan tapi halaman error sampai server hidup |
| Tim bilang link mati | Tunnel tertutup / restart → URL baru, bagikan ulang dari `QA-TUNNEL-URL.txt` |
| Halaman minta login | Itu memang halaman login app — tim login dengan akun masing-masing (ditangani aplikasi, bukan Cloudflare) |
| Mau ganti ke URL tetap + login SSO | Beli domain (~$11/thn) → pakai named tunnel + Cloudflare Access (lihat Assessment Lampiran C) |

## Catatan keamanan

- URL ini **publik** — siapa pun yang pegang URL bisa membuka halaman login QA Browser. Bagikan **hanya ke tim**.
- Lapis keamanan utama = **login aplikasi**. Saat ini API mutasi app masih terbuka tanpa auth (temuan Fase C) — untuk pemakaian tim rutin, kerjakan **Fase C** (session token + hash password + ACL) agar aman.
- Quick tunnel tanpa akun **tanpa jaminan uptime** (resmi dari Cloudflare) — cocok untuk pemakaian internal, bukan layanan publik.
