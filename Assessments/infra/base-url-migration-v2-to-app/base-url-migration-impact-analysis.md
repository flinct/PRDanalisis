# Assessment Report — Migrasi Base URL `v2.satuinbox.com` → domain baru

> **Analyst:** Dany Christian (PM) · **Date:** 2026-10-29 · **Status:** Analysis (pre-decision)
> **Scope:** Perubahan base URL aplikasi SatuInbox dari `v2.satuinbox.com` ke domain stabil non-versioned (rekomendasi `app.satuinbox.com`). Landing `satuinbox.com` tetap.
> **Evidence base:** `FE satuinbox/omnichannel-satuinbox-fe`, `BE satuinbox/omnichannel-satuinbox-be`, `sixV2Automation` (code-verified 2026-10-29).

---

## 1. Executive Summary

- **Keputusan nama:** pakai **`app.satuinbox.com`** untuk aplikasi (CS dashboard), **`api.satuinbox.com`** untuk API, landing tetap di apex `satuinbox.com`. Alasan: `v2` = version number bocor ke URL user; begitu ada V3 subdomain usang tapi bookmark/integrasi telanjur. `app` netral-scope + stabil lintas versi + pola SaaS standar.
- **Kabar baik:** arsitektur FE/BE **sudah env-driven**. Mayoritas perpindahan = ganti nilai env + DNS/ingress, **bukan** edit kode. Beberapa file BE malah **sudah hardcode `app.satuinbox.com` sebagai fallback** → target `app.` sudah diantisipasi tim.
- **Titik paling berisiko (external, tidak bisa diubah dari repo saja):** OAuth redirect URI Meta (Facebook/Instagram), WhatsApp API webhook path, payment gateway callback. Keempatnya terdaftar di dashboard pihak ketiga — ganti env saja tidak cukup.
- **Cookie/session:** NextAuth FE pakai cookie **host-only (default, tanpa `domain`)**. Konsekuensi: pindah host = user harus login ulang (session lama tidak terbawa). Tidak ada cross-subdomain cookie yang perlu dijaga saat ini.
- **Blast radius kode:** FE 2 file hardcode (`ingress.yaml`, `media.ts`), BE 6 file fallback/constant, automation 2 file env/auth. Sisanya env.

---

## 2. Arsitektur Domain Saat Ini (FACT)

| Peran | Dev | Prod | Sumber |
|---|---|---|---|
| FE app (dashboard) | `dev-v2.satuinbox.com` | `v2.satuinbox.com` | `FE/.env`, `FE/devops/k8s/ingress.yaml:45` |
| FE widget | `dev-v2-widget.satuinbox.com` | `v2-widget.satuinbox.com` | `FE ingress.yaml:56` |
| BE API | `dev-v2-api.satuinbox.com` | `v2-api.satuinbox.com` | `BE/.env.example:6`, `BE/devops/k8s/03.ingress.yaml:46` |
| Socket | `dev-v2-api.satuinbox.com` | (via API host) | `FE/.env:4 NEXT_PUBLIC_SOCKET_URL` |
| Media / files | `files.satuinbox.com`, `dev.satuinbox.com` | `files.satuinbox.com` | `FE/packages/constants/src/media.ts` |
| Landing | — | `satuinbox.com` | (eksternal, di luar repo ini) |
| Monitoring | — | `monitoring.satuinbox.com` | `BE/devops/monitoring/06-ingress-grafana.yaml:30` |

**Pola yang disarankan (target):**

```
satuinbox.com            → landing (apex, + www → apex redirect)
app.satuinbox.com        → FE dashboard          (ganti v2.satuinbox.com)
api.satuinbox.com        → BE API + socket       (ganti v2-api.satuinbox.com)
widget.satuinbox.com     → FE widget             (ganti v2-widget.satuinbox.com)
files.satuinbox.com      → media (TETAP, jangan diubah)
monitoring.satuinbox.com → Grafana (TETAP)
```

---

## 3. Yang Perlu Diubah — Inventaris (FACT, code-verified)

### 3.1 Konfigurasi ENV (mayoritas — tidak perlu rebuild kode)

| File | Key | Nilai lama (prod) | Nilai baru |
|---|---|---|---|
| `FE/.env` | `NEXT_PUBLIC_BASE_URL` | `v2-api...` | `api.satuinbox.com` |
| `FE/.env` | `NEXT_PUBLIC_SOCKET_URL` | `v2-api...` | `api.satuinbox.com` |
| `FE/.env` | `NEXT_PUBLIC_FE_BASE_URL` | (kosong/`v2`) | `app.satuinbox.com` |
| `FE/.env` | `NEXT_PUBLIC_FE_WIDGET_BASE_URL` | `v2-widget...` | `widget.satuinbox.com` |
| `BE/.env` | `APP_URL` | `v2-api...` | `api.satuinbox.com` |
| `BE/.env` | `FRONTEND_URL` | `v2...` | `app.satuinbox.com` |
| `BE/.env` | `CORS_ORIGINS` ⚠️ | localhost / `v2...` | `app.satuinbox.com`,`widget.satuinbox.com` |
| `BE/.env` | `WEBSOCKET_CORS_ORIGIN` | localhost / `v2...` | `app.satuinbox.com`,`widget.satuinbox.com` |
| `BE/.env` | `FACEBOOK_REDIRECT_URI` | `v2.../id/settings/channels/addon` | `app.../id/settings/channels/addon` |
| `BE/.env` | `INSTAGRAM_OAUTH_REDIRECT_URI` | `v2.../id/login` | `app.../id/login` |
| `BE/.env` | `WHATSAPP_API_WEBHOOK_PATH` | `v2-api.../api/webhook/whatsapp-api` | `api.../api/webhook/whatsapp-api` |

> ⚠️ **BUG ditemukan saat analisa:** `BE/.env.example` mendefinisikan **`CORS_ORIGIN`** (singular), tapi kode baca **`CORS_ORIGINS`** (plural) di `apps/api-gateway/src/main.ts:85`. Kalau env prod juga pakai singular, `parseOrigins()` dapat `undefined` → **fallback ke `'*'` (reflect any origin)**. Harus diperbaiki bareng migrasi ini — kalau tidak, CORS efektif terbuka. (`main.ts:70-86`)

### 3.2 Hardcode di kode (perlu edit + rebuild/deploy)

| Repo | File:line | Isi | Aksi |
|---|---|---|---|
| FE | `devops/k8s/ingress.yaml:45,56` | `host: v2.satuinbox.com`, `v2-widget...` | ganti host + TLS secret |
| FE | `packages/constants/src/media.ts:46` | `hostname: 'v2.satuinbox.com'` (allowlist next/image) | tambah `app.satuinbox.com` (jangan hapus `v2` dulu) |
| BE | `devops/k8s/03.ingress.yaml:42,46` | `v2-api.satuinbox.com` | ganti host + TLS secret |
| BE | `apps/api-gateway/.../instagram/webhook.controller.ts:227` | default `https://v2-api.satuinbox.com` | ganti default → `api.` (lebih baik: baca env, hilangkan hardcode) |
| BE | `apps/conversation-service/.../livechat-transcript.constant.ts:6` | `SATUINBOX_LOGO_URL = dev-v2.../logos/...svg` | ganti ke `app.` |
| BE | `apps/widget/.../info.constant.ts:11` | default `https://v2.satuinbox.com` | ganti default → `app.`/`widget.` |
| Automation | `sixV2Automation/.env:13-14` | `PROD_BASE_URL`, `PROD_API_BASE` = `v2...` | ganti + re-generate `.auth/*.json` (storage state, origin terikat domain) |

> **Catatan positif:** `BE/apps/payment-service/.../subscription.constant.ts:101` dan `livechat-transcript-webhook.service.ts:205` **sudah** pakai `https://app.satuinbox.com` sebagai fallback `FRONTEND_URL`. Ini mengkonfirmasi `app.` adalah target yang benar dan sebagian kode sudah siap.

### 3.3 External — WAJIB diubah di luar repo (highest risk)

| Sistem eksternal | Apa yang terdaftar | Konsekuensi jika tidak diubah |
|---|---|---|
| **Meta — Facebook Login** | Valid OAuth redirect URI = `v2.../id/settings/channels/addon` | Connect channel Facebook **gagal** (redirect_uri mismatch) |
| **Meta — Instagram OAuth** | Redirect URI = `v2.../id/login` | Connect Instagram **gagal** |
| **Meta — WhatsApp Cloud API** | Webhook callback URL = `v2-api.../api/webhook/whatsapp-api` | Inbound WA **berhenti masuk** (Meta kirim ke host lama) |
| **Meta — Messenger webhook** | Callback + verify token | Inbound Messenger berhenti |
| **Payment gateway (apibayar)** | Callback/return URL | Status pembayaran tidak update / redirect gagal |
| **DNS provider** | A/CNAME record | `app.`/`api.`/`widget.` tidak resolve |
| **TLS / cert-manager** | Sertifikat per host | HTTPS gagal di host baru |

---

## 4. Page yang Perlu Redirect Otomatis (301)

Prinsip: **host lama `v2.*` tetap hidup sebagai 301 permanen ke host baru, path + query dipertahankan.** Ini bukan per-page rule melainkan **wildcard host-level redirect** di ingress — jauh lebih aman dan lengkap daripada daftar page manual.

| Host lama | Redirect ke | Tipe | Durasi pertahankan |
|---|---|---|---|
| `v2.satuinbox.com/*` | `app.satuinbox.com/$1` (path+query utuh) | 301 permanent | min. 6–12 bulan |
| `v2-api.satuinbox.com/*` | `api.satuinbox.com/$1` | 301 | **Hati-hati:** webhook/OAuth callback eksternal lebih baik diarahkan ulang di sumbernya, bukan hanya diandalkan 301 (beberapa provider tidak follow redirect pada POST) |
| `v2-widget.satuinbox.com/*` | `widget.satuinbox.com/$1` | 301 | **Widget embed di web pelanggan** → pertahankan paling lama (link ada di situs pihak ketiga) |

**Page user-facing yang WAJIB tetap valid lewat redirect (link tersebar di luar sistem):**

- `/t/{share_token}` — public transcript share link (dikirim via webhook/email ke pelanggan). `livechat-transcript-webhook.service.ts:205`
- `/id/login`, `/login` — bookmark user + target OAuth
- `/id/settings/channels/addon` — Facebook OAuth landing
- `/deletion-status?code=...` — Instagram data-deletion status (Meta compliance, publik). `webhook.controller.ts`
- `/dashboard` — entry utama (dipakai di `.gitlab-ci.yml:820` smoke)
- Widget `livechat` route — embed di situs pelanggan

**Yang TIDAK boleh sekadar di-301 (harus repoint di sumber):** WhatsApp/Messenger/Instagram webhook (POST dari Meta), payment callback (POST dari gateway). Repoint URL di dashboard masing-masing.

---

## 5. Urutan Perubahan (deploy order — tidak boleh dibalik)

```
Fase 0  Decision + inventaris final + daftar external dashboard
        ↓
Fase 1  DNS: buat app./api./widget. (CNAME) → arahkan ke ingress yang sama
        TLS: terbitkan sertifikat host baru (cert-manager)
        → host baru RESOLVE + HTTPS valid, TAPI belum ada yang pakai
        ↓
Fase 2  Ingress: tambah host baru ke rules (JANGAN hapus v2 dulu)
        → app = alias dari v2, dua-duanya serve app yang sama
        ↓
Fase 3  BE: CORS_ORIGINS + WEBSOCKET_CORS_ORIGIN = tambah host baru
        (sekaligus FIX bug CORS_ORIGIN→CORS_ORIGINS, §3.1)
        → host baru lolos CORS sebelum FE dipindah
        ↓
Fase 4  External dashboard repoint (Meta OAuth, WA/Messenger/IG webhook,
        payment callback) → ke host baru. Verifikasi inbound WA masih masuk.
        ↑ TITIK PALING RAWAN — uji satu per satu
        ↓
Fase 5  BE env: APP_URL, FRONTEND_URL, redirect URI, webhook path → host baru
        BE kode: fix hardcode §3.2 → deploy
        ↓
Fase 6  FE env: NEXT_PUBLIC_* → host baru; media.ts allowlist +app
        FE kode deploy; set app.satuinbox.com sbg canonical
        → semua user baru masuk via app.
        ↓
Fase 7  v2.* ubah jadi 301 permanent → app. (host lama = redirect-only)
        Automation: .env PROD_* + regenerate .auth storage state
        ↓
Fase 8  Monitor 6–12 bln: akses v2.*, error OAuth/webhook, 301 hit rate.
        Baru boleh pensiunkan v2.* setelah trafik mendekati nol.
```

**Aturan urutan kritis:**
1. DNS + TLS **sebelum** apa pun (Fase 1) — tanpa ini host baru mati.
2. CORS **sebelum** FE pindah (Fase 3) — kalau tidak, API call dari host baru ditolak.
3. External repoint (Fase 4) **sebelum** matikan v2 — webhook POST tidak selalu follow 301.
4. 301 (Fase 7) **paling akhir** — jangan matikan host lama sebelum semua eksternal repoint + user migrasi.

---

## 6. Impact Area

| Area | Impact | Severity | Mitigasi |
|---|---|---|---|
| **Session / login** | NextAuth cookie host-only → semua user **logout** saat pindah host | HIGH | Umumkan maintenance; user login ulang. (Alternatif: set cookie `domain=.satuinbox.com` + `useSecureCookies` agar lintas subdomain — perubahan kode NextAuth) |
| **OAuth channel (FB/IG)** | Connect gagal kalau redirect URI belum di-repoint | HIGH | Fase 4 sebelum cutover |
| **WhatsApp/Messenger inbound** | Pesan masuk berhenti kalau webhook belum repoint | CRITICAL | Fase 4; verifikasi terima pesan uji |
| **Payment callback** | Status bayar tidak update | HIGH | Repoint gateway; test transaksi sandbox |
| **Public transcript `/t/`** | Link lama (sudah terkirim ke pelanggan) mati tanpa 301 | MEDIUM | 301 wildcard Fase 7 pertahankan lama |
| **Widget embed pelanggan** | Script `v2-widget` di situs pihak ketiga | MEDIUM | Pertahankan `v2-widget` 301 paling lama; dorong re-embed |
| **CORS** | Bug key `CORS_ORIGIN`/`CORS_ORIGINS` → fallback `*` | HIGH | Fix bareng Fase 3 |
| **E2E automation** | Storage state `.auth/*.json` origin-bound → test gagal | LOW | Regenerate auth + ganti `PROD_BASE_URL` |
| **next/image** | Domain tak di-allowlist → gambar tak tampil | LOW | Tambah host di `media.ts` |
| **SEO landing** | Minimal (app non-indexed), landing tak berubah | INFO | — |
| **Performa service existing** | **Nol** — hanya config/DNS, tidak sentuh runtime hot path | INFO (zero-tolerance OK) | — |

---

## 7. Rekomendasi Nama (ringkas)

| Peran | Rekomendasi | Alternatif | Hindari |
|---|---|---|---|
| App | **`app.satuinbox.com`** | `my.`, `inbox.` | `v2.`/`v3.` (version bocor), `inbox.` (kunci ke 1 fungsi, padahal ada Broadcast+Analytics) |
| API | **`api.satuinbox.com`** (versi di path `/api/v1`, bukan subdomain) | — | `v2-api.` |
| Widget | **`widget.satuinbox.com`** | `chat.`, `cdn-widget.` | `v2-widget.` |

Version number milik **path API** (`/api/v1`) atau header — bukan subdomain yang dilihat user.

---

## 8. Unknowns / Perlu Konfirmasi

- **U-1:** Nilai env prod aktual (repo cuma punya `.env.example` + `dev` `.env`). Perlu akses config prod untuk audit CORS key (singular vs plural) sebenarnya.
- **U-2:** Apakah ada link `v2.satuinbox.com` di materi eksternal (email template, QR code, dokumen sales, integrasi tenant via Open API) — perlu inventaris non-repo.
- **U-3:** Apakah landing `satuinbox.com` dikelola di repo berbeda (bukan di 2 repo ini) — redirect `www`/apex di luar scope file ini.

## 9. Next Action

1. Konfirmasi nama final (`app.satuinbox.com`?) — keputusan PM/Eng Lead.
2. Jika setuju → buat **Change Intake Brief (Phase 0)** untuk eksekusi + Gate A (ini perubahan shared behavior + blast radius external besar → non-bypassable).
3. Fix bug `CORS_ORIGINS` key mismatch sebagai item terpisah (independen dari migrasi, tapi harus kelar sebelum Fase 3).
