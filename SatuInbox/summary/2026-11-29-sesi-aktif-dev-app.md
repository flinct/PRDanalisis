# 2026-11-29 — Cek real function halaman Active Sessions (dev-app)

## Request
User: cek `https://app.satuinbox.com/id/settings/organization/active-sessions` — real function-nya apa, cek di dev-app dulu.

## Status: SELESAI (read-only audit + 1 tes logout terkendali di akun QA dev)

## Cara verifikasi
- Browser named session `devapp-active-sessions` → dev-app.satuinbox.com, login akun QA `ceker` (kredensial `sixV2Automation/.env`, dibaca in-code, tidak dicetak).
- Endpoint diambil dari JS bundle dev-app (`useManageSessionAPIRequest` di chunk `552669f7b122c9cb.js`) + resource entries halaman.
- Response API diverifikasi live via `GET /api/auth/sessions` (read-only).
- Tes empiris klaim "Keluar dari sidebar hanya mengakhiri perangkat ini": snapshot 241 sesi → logout sidebar → cek ulang via token API.

## Temuan (ringkas)
1. Halaman = **Sesi Aktif** (Settings > Organisasi) — manajemen sesi login per perangkat untuk akun sendiri.
2. API surface (dev-v2-api):
   - `GET /api/auth/sessions` → list `{sessionId, userAgent, ipAddress, createdAt, lastSeenAt, isCurrent, location}` — 240 sesi, TANPA pagination.
   - `DELETE /api/auth/sessions/:id` → "Akhiri sesi" per baris (dialog konfirmasi).
   - `POST /api/auth/sessions/logout-all {keepCurrentSession:true}` → "Keluar dari perangkat lain".
   - `POST /api/auth/sessions/logout-all {keepCurrentSession:false}` → "Keluar dari semua perangkat" (FE signOut ke /login).
3. Klaim UI "Keluar dari sidebar hanya mengakhiri perangkat ini" = **TERBUKTI** (logout sidebar menghapus tepat 1 sesi; token perangkat lain tetap valid). Delta vs kode lokal v2.8.4 yang masih `deleteAllSessionsByUserId` (`apps/auth-service/src/app/app.controller.ts:175`) — behavior dev sudah berubah jadi per-session logout.
4. Fitur TIDAK ada di checkout lokal (FE+BE branch `v2.8.4`, grep 0 hit) — bundle dev-app lebih baru.
5. Catatan kualitas: Lokasi = IP mentah `::ffff:172.18.0.1` (di belakang proxy, semua baris sama; tidak ada geo-lookup); sesi stale sejak 17 Nov menumpuk (240) tanpa expiry terlihat; UA tak dikenal (mis. "node") tampil "Perangkat tidak dikenal".

## Cleanup
- Browser session diakhiri di state logout (tab di /id/login). Scratch token/snapshot dihapus.
