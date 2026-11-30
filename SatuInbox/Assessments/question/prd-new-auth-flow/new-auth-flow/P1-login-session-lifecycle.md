# PRD Lite — P1 Login (Existing User Session Lifecycle)

> **PRD Mode:** Lite | **Phase:** P1 dari 7  
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior  
> **Artifact Path:** `PRD/Auth/new-auth-flow/P1-login-session-lifecycle.md`  
> **Version:** `v0.3` (Draft — PRE-BRIEF)  
> **Changelog:** v0.3 (2026-11-09) — Sync TRD→PRD: refresh lifetime = 24h (OQ-1/OQ-2); P1-N3 priority = P0 (OQ-P1-9). v0.2 (2026-11-06) — OQ-P1-1 RESOLVED (PM): idle 30m, absolute 8h. Lihat §2 P1-N9 & §9.  
> **Source:** `Assessments/audit/detail-auth/auth-subscription-new-flow-phase-review.md` §2 · `auth-subscription-impact-blast-radius.md` §1 P1  
> **Evidence base:** BE `omnichannel-satuinbox-be` `v2.7.0` `3e2d9bc1`; FE branch `data-cy`  
> **Tanggal:** 2026-10-29 | **Status:** Draft

---

## ⚠️ Governance Notice (WAJIB DIBACA)

PRD ini dibuat **SEBELUM Change Intake Brief + Reviewer Gate A + Requirement Package Freeze**. Ini **bypass eksplisit** atas kontrol non-bypassable `Rules/profiles/satuinbox.yml` (`change_intake_brief`, `reviewer_gates`, `requirement_package_freeze`).

- **Keputusan bypass:** user (2026-10-29), sadar risiko, "nanti brief menyusul".
- **Konsekuensi:** PRD ini **BELUM bisa jadi baseline implementasi**. Wajib lewat Gate A + freeze sebelum dipakai coding.
- **Tindak lanjut wajib:** Change Intake Brief P1 → Reviewer Gate A → freeze → PRD ini di-reconcile ke hasil brief (naik versi).

---

## 0. Ringkasan

P1 **bukan fitur baru** — session lifecycle existing sudah matang & production-grade. PRD ini **mendokumentasikan** perilaku as-built + mendaftarkan **hardening item** (L-1..L-10) sebagai scope terbatas.

**Nilai bisnis:** menutup lubang keamanan session (token reuse, bootstrap gate) tanpa mengubah UX login.

---

## 1. Tujuan & Non-Tujuan

### 1.1 Tujuan

1. Dokumentasikan lifecycle login/session/refresh/logout as-built sebagai requirement resmi (domain ini sebelumnya tanpa PRD).
2. Tutup gap keamanan P1: refresh reuse-detection (L-1), bootstrap re-validate (L-2).
3. Tambah **session management** (L-8/X4): daftar sesi aktif + remote-terminate + logout-this-device vs logout-all.
4. Tegaskan semantik `isActive` untuk **self-deactivate** (L-9/X3) — self-deactivate HARUS blokir login, beda dari subscription-expired.

### 1.2 Non-Tujuan

- Tidak mengubah alur login UI (identifier+password tetap).
- Tidak menambah SSO/2FA (out-of-scope — lihat §11).
- Tidak menyentuh subscription gating (itu P5).

---

## 2. Requirement

### 2.1 As-Built yang DIPERTAHANKAN (protected, jangan rusak)

| # | Perilaku | Bukti |
|---|---|---|
| R1-1 | Session **stateful revocable** — gateway cek `SESSION:{sessionId}` cache per-request | `jwt.strategy.ts:57-87` |
| R1-2 | Access TTL 15m / refresh **24h** (prod `JWT_REFRESH_EXPIRATION=24h`, `.env.example:38`; `'7d'` hanya fallback kode saat env absent — OQ-1/OQ-2 PM 2026-11-09) | `jwt-token.service.ts:47-48`, `backend/.env.example:38` |
| R1-3 | Lockout 5 attempt / 15 menit | `base.constant.ts` |
| R1-4 | Gate login: `lockUntil>now` / `!isActive` / `!emailVerified` | `local.strategy.ts:222-231` |
| R1-5 | Force-logout + reason enum (one-time read → toast FE) | `session.service.ts` |
| R1-6 | Deactivate propagasi lintas service (`USER_DEACTIVATED` RabbitMQ) | `app.controller.ts:741` |

### 2.2 Requirement BARU / perubahan

| ID | Requirement | Prioritas | Acceptance |
|---|---|---|---|
| **P1-N1 (L-1)** | Refresh token **reuse-detection**: bila token dikirim ≠ `session.refreshToken` → revoke seluruh sesi user + alarm. **CODE-VERIFIED (celah nyata):** `refresh.strategy.ts:94-105` `validate()` hanya cek `session.isActive`, **TIDAK** bandingkan token masuk vs `session.refreshToken`. Token di-rotate (`updateTokenPair` `app.controller.ts:917`) tapi token lama **tidak di-invalidate** → refresh token lama tetap valid = dipakai paralel tanpa deteksi. | P1 | Token lama dipakai ulang → 401 + semua sesi user terhapus |
| **P1-N2 (L-2)** | FE **re-validate sesi saat bootstrap** via `GET /me` (endpoint sudah ada) — gate loading pada hasil | P1 | User nonaktif/revoked tidak masuk shell sebelum request API pertama |
| **P1-N3 (L-3)** | Refresh **tidak memperpendek** sesi: `ONE_DAY` → `ONE_WEEK`. **CODE-VERIFIED (bug nyata):** `app.controller.ts:922` `handleSessionUpdate` set `expiresAt: today + CacheTTLEnum.ONE_DAY` saat refresh (komentar inline keliru tulis `// One Week`), padahal login awal `:814` set `ONE_WEEK`. → refresh pertama memangkas sesi 7 hari menjadi **1 hari**. Fix: samakan ke `ONE_WEEK` atau definisikan sliding+absolute eksplisit. | **P0** (OQ-P1-9 PM 2026-11-09 — override §9 P2; prioritas = urutan saja, GOV-1 tetap gating) | `expiresAt` = now + refresh lifetime (24h prod, OQ-1/OQ-2 PM 2026-11-09) setelah login & refresh |
| **P1-N4 (L-4)** | Refresh token disimpan **hash** (SHA-256), bukan plaintext | P2 | DB dump tidak menghasilkan token usable |
| **P1-N5 (L-5)** | `deactivateUser` set **reason** (`USER_DEACTIVATED`) → FE toast | P3 | User lihat pesan "akun dinonaktifkan" |
| **P1-N6 (L-8/X4)** | **Session management**: daftar sesi aktif (device/location/lastActivity) + **remote-terminate** per sesi + **logout-this-device** (default) vs **logout-all** (eksplisit). **Remote-terminate WAJIB memutus socket aktif** (lihat P1-N11), bukan hanya hapus session record. | MED | User bisa lihat & akhiri sesi device lain; logout default hanya device ini; **socket device yang di-terminate langsung putus** |
| **P1-N11 (gap WS / X4+P5-N10)** | **Socket-disconnect-on-invalidation**: saat session di-invalidate (remote-terminate, force-logout, `USER_DEACTIVATED`, `SUBSCRIPTION_EXPIRED`) → **putus socket WS aktif** user tsb. **CODE-VERIFIED (gap nyata):** 6 call-site `deleteAllSessionsByUserId` (`app.controller.ts:176/599/639/707/745/1042`) hanya hapus session record + cache; **tidak ada consumer event di WS** (`apps/api-gateway/src/websocket` tak punya `@MessagePattern` utk invalidation) → socket yang sudah connect tetap hidup & bisa kirim/terima event. **Infra sudah ada** (socket join `PREFIX_USER+userId` `auth.service.ts:172`; `server.to(userRoom).emit` dipakai luas) → cukup tambah consumer yang `server.in(PREFIX_USER+userId).disconnectSockets(true)`. | **HIGH** (keamanan) | User di-terminate/force-logout/expired → socket WS langsung putus; tidak bisa lagi kirim/terima event |
| **P1-N7 (L-9/X3)** | **Self-deactivate** (`PATCH /auth/deactivate`) tetap **blokir login** (`isActive=false`) — terpisah dari subscription-expired | HIGH (konsistensi P5) | User self-deactivate → tidak bisa login ulang sampai diaktifkan |
| **P1-N8 (L-10)** | Consumer `USER_DEACTIVATED` **idempotent** + rekonsiliasi bila event hilang | P3 | Event duplikat tidak menyebabkan error; event hilang terdeteksi |
| **P1-N9 (L-7)** | Idle/absolute timeout **eksplisit** (idle 15-30m, absolute 4-8h → **LOCKED: idle 30m, absolute 8h**, PM 2026-11-06) enforced server-side | P3 | Sesi idle > ambang → re-auth |
| **P1-N10 (A-12)** | Lockout-as-DoS mitigasi: CAPTCHA/backoff setelah N gagal; **forgot-password tetap jalan** saat akun terkunci | MED | Korban tidak bisa dikunci permanen oleh attacker |

---

## 3. Lifecycle (state)

```mermaid
stateDiagram-v2
    [*] --> Anonymous
    Anonymous --> Authenticated: login sukses (isActive && emailVerified && !locked)
    Anonymous --> Locked: 5x gagal / 15m
    Locked --> Anonymous: timeout
    Authenticated --> Refreshing: access expired
    Refreshing --> Authenticated: refresh valid + reuse-detection OK
    Refreshing --> Anonymous: refresh invalid / reuse detected → revoke all
    Authenticated --> Anonymous: logout (device ini)
    Authenticated --> Anonymous: logout-all
    Authenticated --> Anonymous: force-logout (reason set)
    Authenticated --> Deactivated: self-deactivate (isActive=false, BLOKIR login)
    Deactivated --> Authenticated: diaktifkan kembali
```

---

## 4. Data & Validation

- `session.schema`: `sessionId, accessToken, refreshToken (→ hash), ipAddress, userAgent, deviceId, deviceInfo, location, isActive, lastActivity, expiresAt, invalidatedAt, reason` — **sudah ada**, hanya `refreshToken` berubah ke hash (P1-N4).
- Tidak ada migrasi data existing untuk P1 (kecuali hash refresh: token aktif lama invalid → user re-login sekali; **catat sebagai dampak rilis**).

---

## 5. Permission / RBAC

- Tidak ada perubahan permission model.
- `member/:id/deactivate` (admin) tetap `MemberSettingPermission.UPDATE`.
- Session-management (P1-N6) = self-service (user kelola sesinya sendiri), tidak butuh permission baru.

---

## 6. Dependency

### 6.1 Dependency IN (harus selesai/diputuskan dulu)

| Item | Kenapa | Status |
|---|---|---|
| **X3 4-jalur split** (P5 §15.7) | P1-N7 self-deactivate harus konsisten dgn pelepasan account-disable expired. Keduanya berbagi `deactivateAuthByUserId`. | **WAJIB dikerjakan bersama P5** — jangan P1 duluan tanpa koordinasi |

### 6.2 Dependency OUT (siapa bergantung ke P1)

| Phase | Ketergantungan |
|---|---|
| P5 Gating | Session shape + `isActive` semantik dipakai gating expired |
| Semua phase | Semua butuh login bekerja; P1-N2 (bootstrap gate) mempengaruhi semua |

### 6.3 Cross-cutting

- **X4** session-management = bagian P1.
- **Mobile**: `PATCH /auth/deactivate` adalah jalur mobile (`auth.controller.ts:604`) → rilis mobile harus dikoordinasi.
- **WS socket-disconnect (P1-N11) = SHARED dengan P5-N10**: mekanisme putus-socket yang sama dipakai untuk remote-terminate/force-logout (P1) DAN subscription-expired (P5). **Bangun sekali, konsumsi 4 event** (`USER_DEACTIVATED`, force-logout, remote-terminate, `SUBSCRIPTION_EXPIRED`). Jangan duplikasi implementasi di P1 vs P5 — koordinasikan.

---

## 7. Impact Area (ringkas — detail di impact doc §1 P1)

| Dimensi | Nilai |
|---|---|
| Service | auth-service, api-gateway (jwt.strategy, session), people-service (USER_DEACTIVATED) |
| Shared behavior | **YA** — session/JWT shape dipakai semua route (tapi **shape tidak berubah**, hanya semantik internal) |
| Data/migration | `refreshToken` → hash (token aktif invalid, re-login sekali) |
| API/queue | `USER_DEACTIVATED` consumer (idempotensi), endpoint baru session-list/terminate, **WS consumer putus-socket (P1-N11)** |
| RBAC | tidak berubah |
| Regression | Semua flow login; force-logout; admin deactivate; **WS conversation/ticket/notification gateway (disconnect)** |
| Cross-phase | X3 (harus bareng P5), X4 (bagian P1), **P1-N11 socket-disconnect shared dgn P5-N10** |

**Verdict impact: ISOLATED** (body P1), kecuali **P1-N7 (X3) = HIGH** dan **P1-N11 (socket-disconnect, shared P5) = HIGH** (shared `deactivateAuthByUserId` + WS gateway).

---

## 8. Acceptance Criteria (ringkas)

1. Token refresh lama dipakai ulang → seluruh sesi user revoked.
2. User di-deactivate saat login → tidak masuk app shell (bootstrap `/me` gagal → signOut).
3. User bisa lihat daftar sesi + akhiri sesi device lain.
4. **Remote-terminate / force-logout / deactivate / expired → socket WS device tsb langsung putus** (tidak bisa kirim/terima event lagi).
5. Logout default = device ini; logout-all tersedia eksplisit.
6. Self-deactivate → tidak bisa login; subscription-expired → **bisa** login (beda jalur, lihat P5).
7. Setelah refresh, DB session `expiresAt` = now + refresh lifetime (**24h** di production, `.env.example:38`; OQ-1/OQ-2 CLOSED PM 2026-11-09) dalam milidetik — tidak lagi ~10 menit (login) / ~86 detik (refresh) akibat bug unit P1-N3. Target 7d sebelumnya DIGANTI (TRD v0.13, §6.1 X-D1).
8. Refresh token di DB = hash.

---

## 9. Open Questions

| ID | Pertanyaan | Default yang dipakai |
|---|---|---|
| ~~OQ-P1-1~~ **RESOLVED (PM 2026-11-06)** | Idle timeout angka pasti (15m? 30m?) & absolute (4h? 8h?) | **LOCKED: idle 30m, absolute 8h** (PM 2026-11-06). |
| OQ-P1-2 | Logout default = this-device (ubah as-built hapus-semua)? | Ya, this-device + opsi logout-all |
| ~~OQ-P1-3~~ **RESOLVED (= OQ-12/OQ-16)** | Hash refresh token → semua sesi aktif invalid saat rilis. Terima re-login massal? | **CLOSED (PM 2026-11-09):** Ya, sekali saat rilis — diterima. **Dan P1 ship dalam rilis TERPISAH dari subscription-gating release (RI-6)**: karena P1 hashing memaksa re-login massal dan itu konflik dengan RI-4 (no forced logout saat gating release). |

> **Catatan pasca verifikasi kode (2026-10-29):** N1 & N3 **bukan asumsi** — keduanya terkonfirmasi di `3e2d9bc1`. **N3 = fix one-liner** (`ONE_DAY`→`ONE_WEEK` di `app.controller.ts:922`), dampak tinggi (user ke-logout tiap 24 jam) × effort minimal → kandidat **quick-win P1** (naik dari P2). **N1** butuh tambah pembandingan token di `refresh.strategy.ts validate()` + revoke-all on mismatch — scope kecil, nilai keamanan tinggi.

---

## 10. Out of Scope (eksplisit)

2FA/MFA, SSO/social login, impersonation, audit-log auth terpusat, phone/OTP verification, referral — semua **0 hit di kode**, bukan bagian P1.

---

## 11. Traceability

| Requirement | Sumber |
|---|---|
| P1-N1..N5 | deep-review A-1, A-3, A-6, A-7, A-8 |
| P1-N6 | deep-review A-9 (X4) |
| P1-N11 | gap WS socket-disconnect (code-verified 2026-10-29) — shared dgn P5-N10 |
| P1-N7 | orchestrator review X3 |
| P1-N8 | deep-review A-13 |
| P1-N9 | deep-review A-10 |
| P1-N10 | deep-review A-12 |
