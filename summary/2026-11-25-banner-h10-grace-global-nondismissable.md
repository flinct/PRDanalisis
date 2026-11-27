# Summary — 2026-11-25 Banner H-10 & Grace: Global + Non-dismissible

## Konteks
User menanyakan apakah banner H-10 (pre-expiry) dan banner masa tenggang tampil terus-menerus di setiap halaman workspace dan tidak bisa di-close. Ternyata PRD belum mendefinisikan scope halaman maupun perilaku dismiss.

## Keputusan (PM, via clarify)
1. Banner H-10 & banner masa tenggang = **GLOBAL** — tampil di **semua halaman workspace, termasuk Langganan/Billing** (konsisten).
2. Keduanya **non-dismissible** — tanpa tombol close, tidak bisa ditutup user; persist selama trigger terpenuhi, hilang otomatis setelah bayar / trigger lewat.

## Perubahan dokumen
- `PRD/Auth/new-auth-flow/banner-subscription-expiry.md` — **DOKUMEN BARU** (permintaan PM "doc terpisah"): konsolidasi perilaku banner H-10/grace — aturan tampil global + non-dismissible, matriks trigger, copy, cross-ref, open items.
- `design-spec/auth-subscription-design-spec.md` — §7.1 (D6) + §7.1b (D6b) ditambah "Aturan tampil (PM 2026-11-25, LOCKED)"; changelog v1.5; bump versi v1.4→v1.5; pointer ke doc baru di §7.
- `P5-subscription-gating.md` — P5-N6 + P5-N13 ditambah global + non-dismissible; changelog v0.3; bump versi v0.2→v0.3.
- `test-plan/04-subscription-gate-login-and-feature-validation.md` — test case baru TSG-E13 (banner H-10) + TSG-E14 (banner grace), keduanya BLOCKED-fixture (belum ada sub endDate ≤10 hari / grace aktif); §4 prioritas & §5 mapping diperbarui.

## Catatan
- ~~TSG-E8 masih BLOCKED-PM~~ **RESOLVED (2026-11-25):** grace = akses aktif (FR-309/AC-7/P5 R5-1) — expected ditulis di test-plan.
- Banner D7 (lock pasca-grace) tetap route-lock global (belum diubah).
- Phase 0 change-intake: keputusan mikro ini direkam inline sebagai anotasi "PM 2026-11-25" di dokumen (konsisten dengan pola "PM 2026-11-19" yang sudah ada), bukan brief terpisah.

## Keputusan lanjutan (bahas open items, 2026-11-25)
- **Cancelled-vs-grace (PM):** grace **14 hari dari endDate** berlaku untuk SEMUA sub termasuk CANCELLED; lewat `endDate+14` = expired, semua fitur locked sampai bayar lagi.
- Dampak fixture: **F17** (endDate 2026-11-23) = fixture grace s/d **2026-12-07** (as-built grace 10 hari → 2026-12-03) untuk TSG-E8/E14 — run segera sebelum habis; TSG-E13 pakai **F14** di window **2026-12-08..12-18** (alt F13 mulai 2026-12-10).
- Doc diupdate: `S3-lifecycle.md` v0.3 (state machine `cancelled --> expired: endDate+grace`, FR-304, AC-3), `test-plan/04` (TSG-B3/E8/E13/E14 + prioritas), `banner-subscription-expiry.md` (aturan cancelled + open items resolved).
- Catatan teknis untuk fix FIX-GAP: `pickGatingSubscription`/`evaluateSubscriptionAccess` harus 3 cabang (aktif / grace ≤14 hari / expired), bukan sekadar cek endDate.
