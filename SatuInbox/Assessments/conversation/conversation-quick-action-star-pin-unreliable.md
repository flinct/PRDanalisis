# Bug Report — Conversation Quick-Action Star/Pin Unreliable (dev-v2)

> **Reporter:** Dany Christian · **Date:** 2026-10-22 · **Env:** `https://dev-v2.satuinbox.com` · **Account:** `cekerayam01` (admin)
> **Surface:** Conversation Chat List — quick-action (ellipsis) menu · **Severity:** High · **Priority:** P1
> **Found via:** E2E automation regression (SIX-Convo-026–031) + targeted live investigation.

## Summary

The chat-list quick-action menu's **star** and **pin** actions do not reliably change conversation state on dev-v2, and the corresponding card badges (`starred-icon`, `pinned-icon`) are never rendered even when the backend state IS set. This makes star/pin non-functional from the agent's point of view and blocks automation of SIX-Convo-026–031.

## Evidence (live, 2026-10-22, session terpisah)

### 1. Pin action never flips state
Opening the quick-action menu on chat-list card 1 repeatedly:
- Menu initially shows **"Lepas sematan percakapan"** (= Unpin → means card is currently pinned).
- Click it → wait 2.5s → reopen menu → still **"Lepas sematan percakapan"**.
- Expected: after unpin, menu should read **"Sematkan percakapan"** (Pin).
- **Result: pin state never toggles.**

### 2. Star action flips once, then stalls
- `Hapus bintang percakapan` (Unstar) → click → `Beri bintang pada percakapan` (Star) ✓ flipped
- click again → **still `Beri bintang pada percakapan`** ✗ did not flip back

### 3. Card badges never render
- Card 1 is pinned (menu proves it: "Lepas sematan"), **but `chat-list-1-pinned-icon` count = 0**.
- `starred-icon` likewise absent.
- Card 1 rendered `data-cy` hooks: `checkbox, channel-icon, name, timestamp, quick-action, latest-message, account-channel-number` — **no `starred-icon`, no `pinned-icon`**.

### 4. Spam count doesn't update in time
- Mark-as-spam does not decrement the `/your-inbox` list count within 8s (observed 10 vs expected 10, actual 11; and 3 vs 4 in `/spam`). Either the list re-render is very slow or the action didn't apply.

## Impact
- Agents cannot reliably star/pin conversations from the chat list, and cannot see which conversations are starred/pinned (no badge).
- 6 E2E scenarios (SIX-Convo-026–031) cannot pass — skipped as `[FE-UNRELIABLE]` in `convo-list-overview.spec.js`.

## Reproduction
1. Login `cekerayam01` @ dev-v2, go to `/id/conversation/your-inbox`.
2. Open quick-action (ellipsis) on first card.
3. Click Pin (or Star) → reopen menu → observe the label did not flip / no badge appeared on the card.

## Suspected area
- FE: chat-list card does not render `starred-icon`/`pinned-icon` (missing conditional render or wrong state binding).
- FE/BE: pin/star mutation not committing or not reflected via socket back to the list item (optimistic update missing / stale).

## Automation status
- `convo-list-overview.spec.js` SIX-Convo-026–031 → `test.skip('[FE-UNRELIABLE] ...')`.
- `convo-list-features.spec.js` SIX-Convo-612, 654 (Pin conversation) → `test.skip('[FE-UNRELIABLE] ...')` (same pin defect).
- `convo-room.spec.js` SIX-Convo-062–068 (text input validation) → `test.skip('[FE-UNRELIABLE] ...')` — **related but distinct defect: outbound text send does not reliably render as a `Message-Bubble`** within the test window on dev-v2 (verified live 2026-10-22: sent text appears in the DOM via `getByText` but never inside a `Message-Bubble-<id>`; `agentBubble` div.bg-blue-100 selector also doesn't match the new message). Could be slow/async bubble render or outbound not committing.
- Un-skip once FE/BE: (a) commits pin/star mutation reliably, (b) renders the card badges, (c) outbound messages render as `Message-Bubble` promptly.

## Next step
- Confirm with FE whether `starred-icon`/`pinned-icon` render is gated (feature flag / permission) or genuinely broken.
- Confirm with BE whether the pin/star mutation persists (check via API/DB after the click).
- If reproduced on a clean account, file as a product defect in OpenProject.
