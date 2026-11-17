# PRODUCT REQUIREMENT DOCUMENT

**Feature:** Migrasi Base URL Aplikasi — `v2.satuinbox.com` → `app.satuinbox.com`
**Domain:** Infra / Platform (Cross-domain)
**Product Manager:** Dany Christian
**Engineering Lead:** Naftal Yunior
**Status:** Draft v1.0 — pending Gate A
**Source Brief:** `Assessments/infra/base-url-migration-v2-to-app/base-url-migration-change-intake-brief.md`
**Impact Analysis:** `Assessments/infra/base-url-migration-v2-to-app/base-url-migration-impact-analysis.md`

---

## 1. Revision History

| Version | Date | Author | Change |
|---|---|---|---|
| v1.0 | 2026-10-29 | Dany Christian | Initial PRD dari Phase 0 brief + code-verified impact analysis |
| v1.1 | 2026-11-17 | Dany Christian | Constraint baru: Open API/API request `v2-api.*` tetap serve tanpa redirect; redirect hanya FE host; rename API host opsional (alias) |

---

## 2. Overview

Memindahkan base URL aplikasi SatuInbox dari subdomain versioned `v2.satuinbox.com` ke subdomain stabil non-versioned `app.satuinbox.com`, beserta widget (`widget.satuinbox.com`); API opsional (`api.satuinbox.com`) dengan syarat **`v2-api.*` tetap serve**. Host lama FE dipertahankan sebagai redirect 301 permanen agar link, bookmark, dan integrasi existing tidak putus — semua FE path harus dapat diakses via kedua host (lama → redirect ke path yang sama di host baru). **Endpoint Open API dan API request yang mengandung `v2` tetap dapat diakses apa adanya (serve normal, bukan redirect) — kontrak tenant tidak boleh putus.** Landing page `satuinbox.com` tidak berubah.

### 2.1 Scope Definition

**In scope:** perpindahan host app (+widget), DNS + TLS host baru, ingress, env FE/BE, hardcode FE/BE yang tersisa, redirect 301 host lama FE (path+query utuh, semua FE path valid di kedua host), repoint external callback (Meta OAuth, WA/Messenger webhook, payment gateway), fix bug key CORS, update E2E automation. **Constraint: `v2-api.*` (Open API + API request) tetap serve tanpa redirect — rename host API opsional, hanya sebagai alias serve.**

**Out of scope:** landing `satuinbox.com`/`www`, `files.satuinbox.com`, `monitoring.satuinbox.com`, versi path API `/api/v1`, refactor cookie cross-subdomain (keputusan terpisah OQ-02).

### 2.2 Release Scope by Phase

| Phase | Isi |
|---|---|
| P1 — Prepare | DNS + TLS host baru (resolve, belum dipakai) |
| P2 — Dual-serve | Ingress tambah host baru (v2 + app aktif paralel); CORS allow host baru + **fix bug `CORS_ORIGINS`** |
| P3 — External repoint | Meta OAuth FB/IG, WA/Messenger webhook, payment callback → host baru; verifikasi inbound |
| P4 — Cutover | Env + hardcode BE lalu FE → host baru; `app.` jadi canonical |
| P5 — Redirect & retire | `v2.*` → 301 permanent; automation update; monitor 6–12 bln |

---

## 3. Problem Statement

`v2` adalah version number internal yang bocor ke URL yang dilihat user dan integrasi pihak ketiga. Konsekuensi:
1. Saat V3 rilis, subdomain `v2` usang — tapi bookmark, link email, embed widget pelanggan, dan integrasi tenant sudah mengunci `v2`.
2. Version number tidak bermakna bagi user; milik API (path/header), bukan host aplikasi.
3. Biaya migrasi naik seiring waktu karena makin banyak link mengunci `v2`. Memindahkan sekarang (sebelum V3) = biaya terendah.

---

## 4. Objectives and Key Results

| Objective | Key Result |
|---|---|
| Domain aplikasi stabil lintas versi | App diakses via `app.satuinbox.com`; tidak ada version number di host user-facing |
| Zero broken link/integrasi existing | 100% path `v2.*` → 301 ke `app.*`; inbound WA/Messenger/IG tidak putus (0 pesan hilang) selama migrasi |
| Zero perf impact service existing | Tidak ada perubahan latency/throughput pada hot path (hanya config/DNS) |
| Keamanan CORS benar | CORS hanya mengizinkan origin terdaftar (bug fallback `*` diperbaiki) |

---

## 5. User Stories and Acceptance Criteria

**US-1 — Agent/Admin akses aplikasi**
Sebagai user, saya membuka aplikasi via `app.satuinbox.com` dan semua fitur berjalan normal.
- AC-1.1: `https://app.satuinbox.com/dashboard` memuat dashboard dengan TLS valid.
- AC-1.2: Membuka `https://v2.satuinbox.com/<path>?<query>` → 301 ke `https://app.satuinbox.com/<path>?<query>` (path + query utuh).
- AC-1.3: WebSocket (conversation/ticket/notification) connect via host API baru tanpa error CORS.

**US-2 — Pelanggan buka public transcript**
Sebagai pelanggan penerima link transcript, link yang sudah saya terima tetap bisa dibuka.
- AC-2.1: `/t/{share_token}` dari host lama → 301 ke host baru dan transcript tampil.
- AC-2.2: Link transcript baru digenerate dengan host `app.satuinbox.com`.

**US-3 — Admin connect channel**
Sebagai admin, connect Facebook/Instagram/WhatsApp tetap berhasil setelah migrasi.
- AC-3.1: OAuth FB/IG redirect kembali ke host baru tanpa `redirect_uri mismatch`.
- AC-3.2: Pesan WhatsApp/Messenger/Instagram inbound tetap masuk (webhook repoint sebelum cutover).

**US-4 — Widget embed pelanggan**
Sebagai pelanggan yang meng-embed widget, widget tetap jalan.
- AC-4.1: Embed `v2-widget.*` existing → 301 ke `widget.*` dan livechat berfungsi.
- AC-4.2: Snippet embed baru menunjuk `widget.satuinbox.com`.

---

## 6. Functional Requirements

| ID | Requirement | Verifikasi |
|---|---|---|
| FR-01 | App di-serve di `app.satuinbox.com` (ingress + TLS) | buka app, cek cert |
| FR-02 | API + socket tetap di-serve di `v2-api.satuinbox.com` **tanpa redirect**; `api.satuinbox.com` opsional sebagai alias serve tambahan | API call + socket connect via `v2-api` |
| FR-03 | Widget di-serve di `widget.satuinbox.com` | load widget |
| FR-04 | `v2.satuinbox.com/*` → 301 permanent ke `app.satuinbox.com`, path+query dipertahankan (host-level wildcard, khusus FE/browser host; `v2-widget.*` → `widget.*` boleh 301 dengan retensi terpanjang) | curl -I, cek `Location` |
| FR-04b | **`v2-api.*` TIDAK di-redirect** — semua endpoint Open API/API request yang mengandung `v2` tetap serve normal tanpa perubahan; jika `api.satuinbox.com` dibuat hanya sebagai alias serve tambahan | uji call Open API via `v2-api` pasca-cutover |
| FR-05 | FE env `NEXT_PUBLIC_FE_BASE_URL`, `NEXT_PUBLIC_FE_WIDGET_BASE_URL` → host baru; `NEXT_PUBLIC_BASE_URL`, `NEXT_PUBLIC_SOCKET_URL` **TETAP `v2-api.*`** (tidak berubah) | build + runtime |
| FR-06 | BE env `FRONTEND_URL`, `FACEBOOK_REDIRECT_URI`, `INSTAGRAM_OAUTH_REDIRECT_URI` → host FE baru; `APP_URL`, `WHATSAPP_API_WEBHOOK_PATH` **TETAP `v2-api.*`** (host API tidak berubah → webhook WA/Messenger tidak perlu repoint) | config audit |
| FR-07 | Hardcode BE diganti: `instagram/webhook.controller.ts:227`, `livechat-transcript.constant.ts:6`, `widget/info.constant.ts:11` | code diff |
| FR-08 | Hardcode FE diganti: `ingress.yaml:45,56`; `media.ts:46` **tambah** `app.satuinbox.com` (jangan hapus `v2` selama window) | code diff + next/image render |
| FR-09 | `CORS_ORIGINS` + `WEBSOCKET_CORS_ORIGIN` memuat `app.` + `widget.` | preflight test |
| FR-10 | **Bug fix:** env key diseragamkan `CORS_ORIGIN` → `CORS_ORIGINS` agar `parseOrigins()` tidak fallback ke `'*'` | unit/integration CORS test |
| FR-11 | External repoint: Meta FB/IG OAuth redirect, WA/Messenger webhook, payment gateway callback → host baru | test connect + kirim pesan uji + transaksi sandbox |
| FR-12 | Automation `sixV2Automation/.env` `PROD_BASE_URL`/`PROD_API_BASE` → host baru; regenerate `.auth/*.json` | run smoke E2E |

---

## 7. Error Handling

| Kondisi | Behavior |
|---|---|
| User buka host lama `v2.*` | 301 transparan ke host baru; tidak ada error ke user |
| OAuth redirect_uri belum repoint | Connect gagal → tampilkan pesan error jelas; rollback env tidak diperlukan karena host lama masih serve |
| Webhook POST ke host lama setelah retire | **Harus dicegah** — jangan retire sebelum semua provider repoint (webhook POST tidak follow 301) |
| TLS host baru belum terbit | Jangan arahkan user ke host baru sampai cert valid |
| CORS origin tidak terdaftar | Request ditolak (perilaku benar setelah FR-10) |

---

## 8. Edge Cases

- Link `v2.*` di email/QR/dokumen sales/Open API tenant (non-repo) — tercakup oleh 301 selama host lama hidup; inventaris OQ-04.
- Session aktif saat cutover — cookie host-only → user logout sekali; tampilkan maintenance notice.
- Widget embed lama di situs pihak ketiga — host `v2-widget` dipertahankan paling lama.
- Payment callback in-flight saat cutover — repoint sebelum cutover; host lama tetap serve selama window.
- Deep link dengan query/anchor — 301 wajib mempertahankan path+query (anchor fragment dipertahankan browser).

---

## 9. UI & UX Requirements

- Tidak ada perubahan UI fungsional.
- Snippet embed widget di Settings menampilkan host baru `widget.satuinbox.com`.
- Opsional: banner maintenance singkat saat cutover (user perlu login ulang).

---

## 10. Field & Validation

Tidak ada field data baru. Validasi berlaku pada konfigurasi:
- Semua env URL harus HTTPS absolut, tanpa trailing slash ganda.
- `CORS_ORIGINS` = daftar origin dipisah koma, trim, tanpa wildcard di prod.

---

## 11. Non-Functional Requirements

| Aspek | Requirement |
|---|---|
| Performance | **Zero** tambahan latency pada service existing; migrasi hanya config/DNS/ingress (zero-tolerance) |
| Availability | Dual-serve (host lama + baru paralel) selama cutover → tanpa downtime terencana selain window login-ulang |
| Security | CORS hanya origin terdaftar (FR-10); TLS valid semua host baru; redirect 301 HTTPS-only |
| Compatibility | Host lama `v2.*` dipertahankan min. 6–12 bulan sebagai 301 |
| Reliability | Inbound messaging tidak boleh drop selama migrasi |

---

## 12. Dependencies & Risks

| Dependency | Catatan |
|---|---|
| DNS provider | A/CNAME `app.`/`api.`/`widget.` |
| cert-manager / TLS | Sertifikat per host baru |
| Meta (FB/IG/WA Cloud API) | Repoint OAuth redirect + webhook (external, tidak bisa dari repo) |
| Payment gateway (apibayar) | Repoint callback/return URL |
| DevOps | Ingress, env prod |

| Risk | Severity | Mitigasi |
|---|---|---|
| Inbound WA/Messenger putus | CRITICAL | Repoint webhook (P3) sebelum cutover; verifikasi pesan uji; jangan retire host lama sebelum confirmed |
| OAuth connect gagal | HIGH | Repoint redirect URI (P3) |
| Payment callback gagal | HIGH | Repoint + test sandbox |
| CORS fallback `*` (bug) | HIGH | FR-10 fix + verifikasi env prod (OQ-03) |
| User logout massal | MEDIUM | Umumkan maintenance; atau refactor cookie `.satuinbox.com` (OQ-02) |
| Link `v2` non-repo tak terpetakan | MEDIUM | 301 wildcard + inventaris OQ-04 |

---

## 13. Success Metrics

- 100% request `v2.*` menerima 301 ke host baru (cek log/ingress metric).
- 0 pesan inbound hilang selama window migrasi (bandingkan volume H-1 vs H+1).
- 0 kegagalan connect channel pasca repoint (uji FB/IG/WA).
- 0 error CORS dari host baru.
- Trafik langsung ke `v2.*` turun mendekati 0 sebelum retire (threshold: <1% dalam 30 hari berturut).

---

## 14. Future Considerations

- Setelah V3, pola `app.` tetap — tidak perlu migrasi domain lagi (hanya deploy di belakang host yang sama).
- Pertimbangkan `status.satuinbox.com` / `docs.satuinbox.com` untuk ekspansi, bukan subdomain versioned.
- Versi API tetap di path (`/api/v1` → `/api/v2`), tidak pernah di subdomain.

---

## 15. Limitations

- Nilai env prod aktual belum diaudit dari repo (hanya `.env.example` + dev) — OQ-03.
- Inventaris link `v2` di luar repo (materi sales, integrasi tenant) belum lengkap — OQ-04.
- Pengelolaan apex/`www` landing di luar scope PRD ini — OQ-05.

---

## 16. Appendix

Inventaris file code-verified: lihat §3 Impact Analysis. Ringkas:
- FE hardcode: `devops/k8s/ingress.yaml:45,56`, `packages/constants/src/media.ts:46`
- BE hardcode: `devops/k8s/03.ingress.yaml:42,46`, `instagram/webhook.controller.ts:227`, `livechat-transcript.constant.ts:6`, `widget/info.constant.ts:11`
- BE sudah fallback `app.`: `payment-service/subscription.constant.ts:101`, `livechat-transcript-webhook.service.ts:205`

---

## 17. State Transition Model

Model host selama migrasi:

```
[v2 only] → (P1 DNS/TLS) → [v2 live, app resolvable-unused]
          → (P2 ingress+CORS) → [v2 + app dual-serve]
          → (P3 external repoint) → [dual-serve, webhook→app]
          → (P4 cutover env) → [app canonical, v2 still serves]
          → (P5 redirect) → [app only, v2 = 301 permanent]
          → (monitor 6-12 bln) → [v2 retired]
```

Aturan transisi: tidak boleh maju ke P5 sebelum semua external (P3) confirmed repoint.

---

## 18. Permission Matrix

Tidak ada perubahan RBAC. Eksekusi perubahan infra = DevOps/Eng Lead. Keputusan nama = PM. Not applicable untuk role aplikasi.

---

## 19. API / Event Contract

- **Base URL contract berubah** untuk konsumen eksternal: API `v2-api.*` → `api.*`; path `/api/v1` tidak berubah.
- Webhook endpoint path tidak berubah (`/api/webhook/whatsapp-api`), hanya host.
- OAuth redirect URI berubah host.
- Socket URL berubah host.
- **Breaking untuk integrasi yang hardcode host lama** → dimitigasi 301 (GET) + repoint (POST webhook/callback).
- **Open API tenant yang hardcode `v2-api.*` TIDAK terdampak** — host lama API tetap serve tanpa redirect (FR-04b), kontrak lama tetap berlaku penuh.

---

## 20. Migration & Rollout Plan

Urutan wajib (tidak boleh dibalik), detail di Impact Analysis §5:

1. **P1** DNS + TLS host baru.
2. **P2** Ingress tambah host baru (v2 tetap); CORS allow host baru + fix FR-10.
3. **P3** Repoint external (Meta OAuth, WA/Messenger webhook, payment). Verifikasi inbound.
4. **P4** Cutover env + hardcode BE lalu FE; `app.` canonical.
5. **P5** `v2.*` → 301; automation update; monitor.

**Rollback:** di P1–P4 host lama masih serve → rollback = kembalikan env + hapus host baru dari canonical. Setelah P5, rollback = kembalikan ingress v2 ke serve (bukan 301). Tidak ada perubahan data → rollback murni config.

---

## 21. Data Lifecycle & Retention

Tidak ada perubahan data persisten. Retensi yang relevan: host lama `v2.*` dipertahankan sebagai 301 **minimal 6–12 bulan**; widget host `v2-widget` paling lama (embed pihak ketiga).

---

## 22. Analytics & Observability Plan

- Metrik 301 hit per host lama (ingress access log) → ukur migrasi link.
- Alert jika webhook inbound rate drop signifikan pasca P3/P4 (deteksi webhook putus).
- Monitor error rate CORS pasca P2.
- Dashboard trafik `v2.*` vs `app.*` sampai threshold retire tercapai.

---

## 23. Concurrency, Rate Limit & Idempotency

- 301 redirect idempoten (GET). Webhook POST **tidak** diandalkan ke 301 — repoint di sumber (lihat FR-11).
- Tidak ada perubahan rate limit; config existing terbawa ke host baru.
- Dual-serve: request paralel ke host lama/baru melayani app yang sama → tidak ada state konflik.

---

## Open Questions (blocking Gate A)

| ID | Pertanyaan | Owner |
|---|---|---|
| OQ-01 | Nama final: `app.` vs `my.`/`inbox.`? | PM / Eng Lead |
| OQ-03 | Env prod CORS key singular/plural aktual? | DevOps |
