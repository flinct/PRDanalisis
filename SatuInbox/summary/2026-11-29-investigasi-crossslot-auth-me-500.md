# 2026-11-29 — Investigasi CROSSSLOT → 500 `/api/auth/me` (prod)

## Status
Investigasi (belum ada perubahan kode). Root cause TERIDENTIFIKASI dengan bukti kuat.

## Kronologi
1. Build `integration/full-test` (jalur rilis v2.8.4 — runbook `aa2c4f33`) memuat epic **auth-p1 session lifecycle**.
2. Commit `628d5990` (A-08, idle 30m / absolute 8h session timeout) mengubah
   `apps/api-gateway/src/strategies/jwt.strategy.ts` `validate()`: lookup session
   diganti dari 2× `GET` (single-key) menjadi **satu `mget` 2 key**:
   - `auth:session:<sessionId>` (`CacheKeyPrefixEnum.SESSION`)
   - `auth:session-activity:<sessionId>` (`CacheKeyPrefixEnum.SESSION_ACTIVITY`)
3. Redis prod berjalan dalam **Redis Cluster mode** (dibuktikan oleh error `CROSSSLOT` itu sendiri).
   Dua key beda nama → beda hash slot → `MGET` ditolak server: `ReplyError: CROSSSLOT Keys in request don't hash to the same slot`.
4. Error TIDAK di-catch di strategy → naik lewat `JwtAuthGuard` → filter global
   `GrpcToHttpExceptionFilter` (`apps/api-gateway/src/filters/grpc-to-http-exception.filter.ts:144-158`,
   `handleUnknownException` → pesan "Internal server error", log `Error: ...` + stack ReplyError) → **HTTP 500**.
5. 2026-11-29 ~11:51 WIB: error muncul di log api-gateway; ~12:03 WIB FE `app.satuinbox.com`
   menampilkan "Gagal memuat" karena `GET https://v2-api.satuinbox.com/api/auth/me` → 500.

## Root Cause
`mget` multi-key pada Redis Cluster di `JwtStrategy.validate()` (branch `integration/full-test`,
`jwt.strategy.ts:78-81`) — dijalankan di **setiap request yang lewat JwtAuthGuard**, bukan cuma `/me`.

## Cocok dengan log
- `ERROR [GrpcToHttpExceptionFilter] Error: Internal server error` + stack `ReplyError: CROSSSLOT ...`
  = signature persis `handleUnknownException` atas ReplyError mentah (grpc-to-http-exception.filter.ts:157-158).
- `NotFoundException: Cannot GET /` (4:51:23) = noise probe ke root, BUKAN bagian insiden.

## Bukti kode
- Diff `v2.8.4 → integration/full-test` pada `jwt.strategy.ts` menunjukkan penggantian
  `cacheService.get(SESSION:...)` → `mget([SESSION:..., SESSION_ACTIVITY:...])` (tanpa try/catch).
- Tidak ada operasi Redis multi-key tak-ter-catch lain di jalur HTTP api-gateway di semua branch
  (audit: throttler EVAL 2-key = caught/fail-open; web-presence `del([2])` = caught;
  `inbound-message-presence` `mget` N-key = caught/degrade; `session.service.ts` auth-service = single-key).

## Bug sekelas (latent, belum tentu ikut 500)
1. `apps/api-gateway/src/app/throttler/redis-throttler.storage.ts:59` — `EVAL` dengan 2 key
   (`hitKey`, `blockKey`) beda slot → CROSSSLOT di cluster; ketahan try/catch (fail-open) artinya
   **rate limiting diam-diam tidak aktif** + spam warn.
2. `apps/api-gateway/src/websocket/services/web-presence.service.ts:57` — `del([leaseKey, ...])`
   multi-key → caught, presence write degrade.
3. `apps/notification-service/src/app/services/inbound-message-presence.service.ts:69` — `mget`
   N lease key → caught, tapi `hasWebSession` selalu `false` di cluster (presence salah klasifikasi).

## Opsi perbaikan (belum di-apply)
- **A (minimal, direkomendasikan):** ganti `mget` → `Promise.all([get(a), get(b)])` di jwt.strategy —
  cluster-safe, key tidak pindah (tidak logout semua user), throttle/presence tidak tersentuh.
- **B:** hash tag `{sessionId}` pada kedua key (`auth:session:{id}`, `auth:session-activity:{id}`) —
  co-locate slot, tapi key lama orphan saat deploy → semua session expired sekali.
- **C (menyusul):** perbaiki kelas bug-nya — semua key multi-key di repo wajib single-op atau
  share hash tag `{...}` (throttler EVAL, presence mget, web-presence del).

## Open item
- Konfirmasi image tag/SHA api-gateway yang running di prod (logika: error hanya bisa lahir dari build
  yang memuat `628d5990`, karena build lama tidak punya multi-key tak-ter-catch di jalur request).
