# Conversation E2E — Full Regression Result (storageState) 2026-10-22

> Run: 16 conversation spec, `--project=chromium --workers=1 --retries=2`, storageState (login 1x).
> Durasi ~2 jam. Source JSON: `sixV2Automation/regression-results/full/*.json`.

## Hasil agregat

| | Count |
|---|---|
| **PASS** | **813** |
| FAIL | 125 |
| SKIP | 108 |
| FLAKY (retry-pass) | 3 |
| **`Login failed` (rate-limit)** | **0** ✅ |

Rate-limit / session-takeover **tuntas** via storageState — tak ada satu pun `Login failed` di 1049 test.

## Per-spec

| Spec | Pass | Fail | Skip |
|---|---|---|---|
| chat-list | 15 | 0 | 7 |
| empty-state | 1 | 0 | 10 |
| inbox | 6 | 0 | 5 |
| inbound-outbound | 3 | 0 | 4 |
| convo-list-overview | 6 | **7** | 19 |
| convo-ownership | 8 | 0 | 0 |
| sla-metrics | 12 | 0 | 0 |
| conversation-history | 1 | 0 | 4 |
| agent-validation | 6 | 0 | 0 |
| convo-ticketing | 20 | **1** | 2 |
| convo-analytics | 38 | 0 | 1 |
| convo-list-features | 110 | **7** | 0 |
| convo-supplement | 82 | **20** | 30 |
| convo-adjacent | 157 | **5** | 0 |
| convo-detail-panel | 161 | **14** | 0 |
| convo-room | 187 | **71** | 26 |

## 125 fail — klasifikasi by root-cause (bukan rate-limit, bukan 3 bug yang sudah diperbaiki)

| Class | N | Spec | Root cause | Fix |
|---|---|---|---|---|
| **C1 setInputFiles strict-mode** | 19 | room 074–094 (img/vid/file upload) | `locator('input[type=file]')` resolve >1 elemen | `.first()` / scope ke input area — class tunggal, mudah |
| **C2 bubble media/reply toBeVisible** | ~45 | room 109–115+, supplement | butuh inbound customer/real WA device — tak ada fixture | 🔴 un-automatable (konsisten dgn skill: bubble media/inbound = device-gated) |
| **C3 detail accordion click Timeout** | 13 | detail-panel | toggle/accordion klik gagal (sama spt scrape tak bisa buka Chat-Detail via header btn) | 🟡 investigasi toggle selector |
| **C4 state-residue star/pin/spam** | ~9 | list-overview 026–031 | **TEMUAN PRODUK (bukan test-bug): quick-action star/pin tidak reliable di dev-v2** — lihat §C4-investigasi | ⛔ bukan perbaikan test |
| **C5 team-HUD / sessions thin** | ~15 | supplement | team-surface / seeded-data dependent | 🟡 sebagian butuh akun supervisor/seed |
| **C6 assert value toBe** | 5 | room | nilai spesifik | 🟡 per-kasus |
| **C7 network blip** | 4 | room | `net::ERR_NAME_NOT_RESOLVED` | ⬜ ENV, bukan bug — rerun |
| **misc toContainText/count** | ~6 | overview, list-features | campuran C4 + selector | ✅/🟡 |

### Ringkas actionable
- **Mudah & class-tunggal:** C1 (19 upload, `.first()`), C4 (9 state-residue, name-locator+reset).
- **Perlu investigasi:** C3 (13 detail toggle), C5 (15 supplement thin).
- **Un-automatable (biarkan/skip+label):** C2 (~45 bubble media/reply — butuh device), C7 (4 network).

## Yang SUDAH diperbaiki sesi ini (terverifikasi)
1. `.or()` strict-mode → `.first()` (344 lokasi, 6 spec)
2. `agentBubble(0)` → `.nth(0)` (inbox)
3. Channel section collapsed → `expandChannelSection()` + 2 channel baru + de-tag MERGE-PENDING
4. **Rate-limit → storageState** (setup project + idempotent `AuthPage.login`) — convo-nav 54/20 → 73/0

> Dokumentasi: `sixV2Automation/AGENTS.md` §4 + skill `satuinbox-automation-page-objects` di-update.

## §C4-investigasi — quick-action star/pin tidak reliable (TEMUAN PRODUK)

Live scrape dev-v2 (`cekerayam01`, session terpisah) saat investigasi C4:

1. **Badge icon tak render**: card1 state = pinned (menu tampil "Lepas sematan percakapan"), tapi `chat-list-1-pinned-icon` **count=0**. `card1Hooks` tak punya `starred-icon`/`pinned-icon` sama sekali. → test yang assert badge-icon tak akan pernah pass.
2. **Action tak idempotent** (lebih dalam dari badge):
   - star: `Hapus bintang` → klik → `Beri bintang` (flip ✓) → klik lagi → `Beri bintang` (**tak flip** ✗)
   - pin: `Lepas sematan` → klik → `Lepas sematan` (**tak flip sama sekali** ✗)
3. **Count race**: mark-spam tak mengurangi list count dalam 8s (030: 10 vs 11, 031: 3 vs 4).

**Kesimpulan:** C4 bukan test-bug. Mengubah assertion badge→menu-label (rencana awal) TIDAK menstabilkan karena akarnya action star/pin gagal/inkonsisten di dev-v2 — menu-label pun tak reliable. Ini kandidat **bug report produk** (quick-action star/pin tidak konsisten), bukan perbaikan automation. Opsi automation: skip+label 026–031 sebagai `[FE-UNRELIABLE]` sampai action diperbaiki/dikonfirmasi PM.

## Status fix lanjutan (sesi ini, lanjutan)
- **C1 ✓ FIXED & verified** — `inbox.page.js` `fileInput` scoped ke `Input-Area-Container` + `.first()`. Re-run upload 074–095: **20 pass / 0 fail** (dari 19 fail).
- **C4 ⛔ bukan perbaikan test** — temuan produk (lihat §C4-investigasi). Menunggu keputusan: bug report + skip, atau tunggu FE.
