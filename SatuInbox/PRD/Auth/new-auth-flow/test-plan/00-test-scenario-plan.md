# Test Scenario Plan — Auth New-Flow (P1-P8 + Subscription S1-S6)

> **Artifact Type:** Test scenario plan (pre-implementation) — kerangka coverage + traceability
> **Owner:** Analyst | **PM/QA:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Path:** `PRD/Auth/new-auth-flow/test-plan/00-test-scenario-plan.md`
> **Version:** `v0.4` | **Previous:** v0.3 | **Tanggal:** 2026-11-19 | **Status:** Draft (PRE-FREEZE)
> **Perubahan v0.2 (2026-11-04):** +coverage MUV overage (arrears), add-on channel/akun, span-time prepay, add-on offer flow. Naming Basic/Pro/Business.
> **Perubahan v0.3 (2026-11-19):** P4-N10 → Benefit & add-on (1 halaman); + P4-N13/N14 (peringatan kuota channel gratis), S1-FREE-1..3 (kuota gratis per tier, kunci, Basic WA API hold); MUV overage Rp 200/visitor (S1-MUV-1 angka baru).
> **Perubahan v0.4 (2026-11-19):** + P5-N13/N14 (banner masa tenggang, pasca-grace force pilih/perpanjang), P4-N15 (Perpanjang paket), S3-GRACE-1/2 (grace 14 hari, perpanjang menumpuk).
> **Source PRD:** `PRD/Auth/new-auth-flow/` P1-P8 + `subscribtion-new/` S1-S6
> **Rules:** `core/test-design.md` · `profiles/satuinbox.yml` · `formats/satuinbox-manual-tsv.md`

---

## ⚠️ Governance Notice

Suite PRD = **PRE-BRIEF (Draft v0.1)**, belum lewat Change Intake Brief → Gate A → Requirement Package Freeze.
**Implikasi test:** plan ini = **kerangka pre-implementation** (coverage map + test strategy + traceability skeleton). **Bukan** test case final executable. Requirement bisa berubah pasca-freeze → test wajib di-reconcile. **Tidak ada eksekusi/hasil Pass-Fail yang boleh dikarang** (`no_invented_test_results`). Data test tanpa PII produksi (`no_production_pii`).

---

## 0. Ringkasan & keputusan yang dibutuhkan

Plan ini memetakan **seluruh requirement new-flow → kebutuhan test** sebelum menulis test case detail. Existing `Test/auth/AUTH.tsv` (79 cases) hanya cover **auth lama** (register 5-field, login existing) → new-flow = **greenfield**.

**Keputusan yang diminta ke user (akhir dokumen §9):**
1. Granularity output: TSV manual (`SIX-AUTH-NNN`) saja, atau TSV + supporting traceability doc?
2. Urutan generate: ikut urutan eksekusi PRD (P3→P2→P1→P4→P5→P6) atau nomor phase?
3. Scope batch pertama: mana yang didahulukan (lihat §4 prioritas).

---

## 1. Tipe test yang relevan (coverage model)

Dari `core/test-design.md` + skill test-generation, suite auth menyentuh:

| Tipe | Relevan untuk | Catatan |
|---|---|---|
| **Functional / happy-path** | semua phase | alur normal register/login/subscribe/gating |
| **Negative / validasi** | P2,P3,P4,P7,P8 | email invalid, password lemah, token expired |
| **Boundary** | P1 (TTL/lockout), P4 (proration), P5 (grace H-10/expired) | nilai batas waktu & hitung uang |
| **State transition** | P1,P4,P5,P6 | lifecycle session/payment/subscription/KYB |
| **Permission / RBAC** | P3 (owner-ceiling), P5 (API-key/WS), P6 (superadmin) | gate per-role |
| **Security** | P1 (reuse-detection), P2 (enumeration/rate-limit), P7 (token binding), P8 (OAuth CSRF/PKCE) | surface serangan |
| **Integration** | P4 (webhook APIBayar), P5 (JWT claim+cache), P8 (OAuth Lincah) | lintas service/eksternal |
| **Concurrency / idempotency** | P4 (double-credit webhook), P1-N8 (event dedup) | race & duplikat event |
| **Regression** | P1,P2,P5 (shared behavior) | proxy/JWT/session shape, money path |
| **Migration** | P2-N5/X7 (email normalisasi), S5 (paket) | data existing |

---

## 2. Coverage map per phase (requirement → test area)

> Kolom "Test focus" = objektif test utama. "Prio" = prioritas test (turunan impact PRD). "Blocker/Note" = alasan belum-dapat-diuji atau prasyarat.

### P1 — Login / Session Lifecycle (ISOLATED, X3=HIGH)
| Req | Test focus | Tipe | Prio | Blocker/Note |
|---|---|---|---|---|
| P1-N1 | refresh-token reuse → revoke all sessions | security/state | **P1** | butuh BE impl reuse-detection |
| P1-N2 | bootstrap `/me` re-validate (user revoked tak masuk shell) | functional | P1 | |
| P1-N3 | sesi tetap 7d setelah refresh (bukan turun 1d) | boundary | **P1** | fix one-liner — mudah diverifikasi |
| P1-N4 | refresh token tersimpan hash | security | P2 | verifikasi via DB inspect (non-UI) |
| P1-N5 | deactivate reason → FE toast | functional | P3 | |
| P1-N6 | session-mgmt: list + remote-terminate + logout this/all | functional/state | MED | |
| P1-N7 | self-deactivate blokir login (beda dari expired) | state/permission | HIGH | **bareng P5-N3 (X3)** |
| P1-N8 | USER_DEACTIVATED consumer idempotent | concurrency | P3 | event dup — butuh harness |
| P1-N9 | idle/absolute timeout enforced | boundary | P3 | OQ-P1-1 angka belum fix |
| P1-N10 | lockout-as-DoS mitigasi; forgot-password tetap jalan | security | MED | |
| P1-N11 | socket-disconnect-on-invalidation (4 event) | integration/security | **HIGH** | **shared P5-N10** — 1 test harness 4 trigger |
| R1-1..R1-6 | **regression** as-built (session revocable, TTL, lockout, gate login, force-logout, propagasi) | regression | P1 | protected behavior |

### P2 — New Register Email-First (HIGH: X1,X7)
| Req | Test focus | Tipe | Prio | Blocker/Note |
|---|---|---|---|---|
| P2-N1 | complete-registration → akun aktif + company; token invalid ditolak | functional/state | **P0** | **B1 blocker: endpoint belum ada** |
| P2-N2 | register step-1 = email only (no fullName/phone) | functional | P1 | breaking DTO |
| P2-N3 | anti-enumeration (respons identik terdaftar vs belum) | security | P1 | |
| P2-N4 | rate-limit register+resend (1/60s, 5/jam/email) | security/boundary | P1 | |
| P2-N5 | normalisasi email (`User@X`==`user@x`) + migrasi | negative/migration | P1 | **X7 migrasi data existing** |
| P2-N6 | token binding (flow A tak valid di B) | security | P1 | |
| P2-N7 | pending identity non-usable + TTL auto-expire | state/security | P1 | |
| P2-N8 | jenis usaha 18 enum + Other free-text | functional/negative | P2 | field baru |
| P2-N9 | non-custom skip waiting_approval → APPROVED; custom tetap | state | **HIGH** | **X1 — ripple semua route** |
| P2-N10 | CAPTCHA hook (wire-now) | security | MED | enable-on-abuse, test hook ada |
| P2-N11 | klik link → form D3, bukan auto-login | functional | P1 | |
| R2-1..R2-5 | regression: bcrypt, strong-password, token 48h, TTL, approval custom | regression | P1 | |

### P3 — Register Member + Owner-Ceiling (HIGH: RBAC core)
| Req | Test focus | Tipe | Prio | Blocker/Note |
|---|---|---|---|---|
| P3-N1 | ceiling di invite: role > owner ditolak | permission | **P1** | 0% implemented |
| P3-N2 | ceiling di updateRoleMember | permission | **P1** | |
| P3-N3 | owner turun → member out-of-ceiling di-strip (async) + RoleInfo re-sync + session invalidate | permission/concurrency | P1 | butuh event harness |
| P3-N4 | SUPER_ADMIN bypass ceiling | permission | P1 | |
| P3-N5 | FE dropdown role difilter ⊆ owner | functional | P2 | |
| P3-N6 | CAPTCHA hook invite | security | MED | |
| P3-N7 | member ikut gating tenant expired | state | P2 | **OQ-P3-5 (invite sebelum bayar?)** |
| P3-N8 | member wajib fullName (beda dari owner) | functional | P2 | |
| R3-1..R3-6 | regression: invite/resend/validate-member/user-info/TTL/gen-password | regression | P1 | |

### P4 — Subscribe / Payment Pending (HIGH: money/queue)
| Req | Test focus | Tipe | Prio | Blocker/Note |
|---|---|---|---|---|
| P4-N1 | **TOPUP webhook idempotent** (Paid 2x = kredit 1x) | concurrency/security | **P0** | **AUTH-12 money bug** — butuh webhook replay harness |
| P4-N2 | reconcile/inquiry status | integration | P1 | **OQ-P4-1: APIBayar inquiry ada?** |
| P4-N3 | pending-expiry processor (billing+topup) by-age | state/boundary | P1 | cron baru |
| P4-N4 | guard pending di requestPaymentBill (no stacking) | state | P1 | |
| P4-N5 | tombol Batalkan → Cancelled | functional/state | P2 | |
| P4-N6 | D5 = launcher widget (no metode in-house) | functional | P2 (desain) | |
| P4-N7 | landing preselect plan handoff | functional | P2 | |
| P4-N8 | reminder/comeback copy align | functional | MED | sebagian sudah ada |
| P4-N9 | paket+harga final di D4/D5 (Basic/Pro/Business/Custom) | functional | MED | **konsumsi S1** |
| P4-N10 | **Benefit & add-on** (1 halaman) setelah pilih paket: kuota channel gratis per tier + add-on member/channel/akun, collapsible, sebelum bayar | functional/flow | **P1** | screen baru (revisi 2026-11-19) |
| P4-N11 | **span-time picker** 1/6/12 bln; 6→bayar 5, 12→bayar 10 (prepay discount) | boundary/money | **P1** | **money — hitung prabayar** |
| P4-N12 | **MUV disclosure** kuota + overage Rp 200/visitor di D4/D5 | functional | P2 | info-only saat subscribe |
| P4-N13 | **peringatan bayar kasus 1** — channel gratis dipilih → "tidak bisa diubah" di atas tombol, tombol "Lanjutkan" | functional | **P1** | 2 klik: peringatan → lanjut |
| P4-N14 | **peringatan bayar kasus 2** — tidak memilih → "bisa dipilih nanti di Langganan"; pilih di Langganan lalu **terkunci** | functional/state | **P1** | Business tanpa peringatan |
| P4-N15 | **Perpanjang paket**: durasi 1/6/12 (bayar 1/5/10), add-on ikut, masa aktif menumpuk (aktif/grace) / dari hari ini (expired), Custom via CS | functional/money | **P1** | **money — hitung masa aktif** |
| R4-1..R4-8 | **regression money:** proration/upgrade/downgrade/renewal/tier-guard/quota-rollover/zero-amount/voucher-dedup | regression | **P1** | protected — wajib sebelum ship |
| S1-MUV-1 | **MUV overage arrears** (MUV 520 kuota 500 → line-item 20 × Rp 200 di invoice periode berikut, idempotent, non-negatif) | money/boundary | **P1** | **money — counter+billing baru** |
| S1-MUV-2 | MUV counter dari **semua channel**; reset tgl 1 00:00 WIB; terpisah dari broadcast | state/boundary | P1 | definisi unique-visitor OPEN (A-13) |
| S1-ADD-1 | add-on channel Rp 300k **Basic&Pro only** (Business opsi disabled) | functional/permission | P1 | |
| S1-ADD-2 | add-on akun channel Rp 25k **semua tier** (tambah akun ke-2 di 1 channel) | functional | P1 | |
| S1-FREE-1 | kuota channel gratis **Basic 1 / Pro 2 / Business semua**; channel ke-N+1 ditolak (server-side) | functional/boundary | P1 | FR-116 |
| S1-FREE-2 | channel gratis **terkunci** setelah dipilih; ubah/tukar via API → ditolak | state/security | P1 | FR-117 |
| S1-FREE-3 | **Basic**: WA API tidak bisa dipilih gratis & tidak bisa dibeli add-on (hold) | permission | P1 | FR-113/FR-103, OQ-14 |
| S3-GRACE-1 | grace = **14 hari** dari config; endDate+13 buka, endDate+14 terkunci; ubah config → ikut | boundary/config | P1 | BE `SUBSCRIPTION_GRACE_PERIOD_DAYS` 10→14 |
| S3-GRACE-2 | perpanjang saat sisa 7 hari (6 bln) = +187 hari; saat grace lewat 4 hari = endDate+180; saat expired = hari ini+180; hari grace tidak ditagih | money/boundary | P1 | OQ-16/17 |
| S1-SPAN-1 | span-time 6 bln=5×base, 12 bln=10×base; PPN atas net | money/boundary | **P1** | **money — prepay discount** |

### P5 — Subscription Gating (HIGHEST)
| Req | Test focus | Tipe | Prio | Blocker/Note |
|---|---|---|---|---|
| P5-N1 | proxy force /subscription (nol route lolos) | functional/state | **P1** | 11 handler proxy |
| P5-N2 | subscription JWT claim (no per-request fetch) | integration | **P1** | |
| P5-N3 | expired: owner bisa login→/subscription; member force-logout+blok | state/permission | **P1** | **X3 bareng P1-N7; D-P5-1** |
| P5-N4 | reason SUBSCRIPTION_EXPIRED toast | functional | P1 | |
| P5-N5 | member non-owner reactivate saat subscription pulih | state | **P1** | **reactivateOrganizationMembers BARU** |
| P5-N6 | banner pre-expiry H-10 | boundary/functional | P2 | |
| P5-N7 | never-subscribed → /subscription (copy beda) | state | **P1** | **jalur utama semua register non-custom** |
| P5-N8 | ApiKeyGuard subscription check (11 open-controller) | permission/integration | **HIGH** | |
| P5-N9 | WsAuthGuard API-key subscription check | permission/integration | **HIGH** | |
| P5-N10 | socket-disconnect (shared P1-N11) | integration/security | **HIGH** | |
| P5-N11 | reminder/comeback copy align | functional | MED | |
| P5-N12 | zero-perf: guard via cache (no latency) | non-functional | P1 | perf assertion |
| P5-N13 | **banner masa tenggang** — endDate+1..+14 hari: app buka + banner "tersisa N hari"; +13 masih buka | boundary/functional | **P1** | butuh kontrol tanggal; batas 13/14 |
| P5-N14 | **pasca-grace**: login owner berhasil → dipaksa pilih/perpanjang paket; nol route lolos; **sesi berjalan** terkunci pada navigasi berikutnya | state/security | **P1** | uji juga claim refresh (P5-N2) |
| R5-1..R5-5 | regression: grace=ACTIVE, reason toast, status enum, reminder, 3-jalur-lain tetap blokir | regression | **P1** | |

### P6 — Custom Mode KYB (HIGH)
| Req | Test focus | Tipe | Prio | Blocker/Note |
|---|---|---|---|---|
| P6-N1 | entry Custom hanya saat subscription ACTIVE | permission/state | P2 | |
| P6-N2 | gate Contact CS (KYB terkunci) | state | P2 | |
| P6-N3 | kybUnlocked toggle (CS/superadmin) | permission/state | P2 | field baru |
| P6-N4 | superadmin assign custom package (replace tier) | functional/state | P2 | **endpoint baru** |
| P6-N5 | custom package terikat 1 company (no bocor lintas tenant) | permission/security | P2 | **companyId binding baru** |
| P6-N6 | feature-flag tipis per-company | functional | P2 | field baru |
| P6-N7 | RBAC custom = reuse + ceiling | permission | — | reuse |
| P6-N8 | API-key tunduk ceiling + flag | permission | P2 | |
| P6-N9 | **REJECTED/APPROVED screen** (fix blank) | functional | **P0** | **AUTH-02 bug-fix track** |
| R6-1..R6-8 | regression: owner/isCustom/hidden-filter/onboarding-4state/approval-event/upgrade-engine | regression | P1 | |

### P7 — Account Recovery & Email Change (ISOLATED)
| Req | Test focus | Tipe | Prio | Blocker/Note |
|---|---|---|---|---|
| P7-N1 | confirm email change (verif 2-arah lama+baru) | functional/state | P2 | **fitur baru (0 hit BE)** |
| P7-N2 | token binding email-change | security | P2 | |
| P7-N3 | throttle resend verif ketat (1/60s, 5/jam) | security/boundary | **P1** | endpoint saat ini TANPA throttle |
| P7-N4 | email change tak rusak subscription/company binding | integration | P2 | |
| R7-1..R7-4 | regression: reset-password flow, resend, change-password, TTL 30m | regression | P1 | |

### P8 — Register via Lincah OAuth (MEDIUM-HIGH)
| Req | Test focus | Tipe | Prio | Blocker/Note |
|---|---|---|---|---|
| P8-N1 | tombol Daftar dengan Lincah di D1 | functional | P1 | |
| P8-N2 | OAuth authorize/callback (state mismatch ditolak) | integration/security | **P0** | **BLOCKER: kontrak OAuth Lincah belum ada** |
| P8-N3 | trust-verified email: `=true` skip D2, `=false` fallback D2 | state/security | **P0** | |
| P8-N4 | reuse complete-registration (P2-N1) | functional | P0 | depend P2-N1 |
| P8-N5 | dedup lintas-jalur (email terdaftar → login, bukan akun ganda) | state/negative | P1 | |
| P8-N6 | password lokal wajib di D3 | functional/negative | P1 | |
| P8-N7 | OAuth security: state+PKCE, token tak dipersist | security | P1 | |
| P8-N8 | normalisasi email Lincah (reuse P2-N5) | negative | P1 | |
| P8-N9 | cancel/error → balik D1 bersih | functional/negative | P2 | |
| P8-N10 | non-custom self-serve reuse (D-P2-1) | state | HIGH | |
| R8-1..R8-5 | regression: bcrypt/strong-pw/TTL/approval-custom/login-lokal-P1 | regression | P1 | |

---

## 3. Subscription sub-PRD (S1-S6) — konsumsi oleh P4/P5/P6

> Subscription = **sumber kanonik** paket/lifecycle/money. Test sub ini **dipisah** dari auth karena money-path regresi wajib tersendiri. Auth phase hanya **mengonsumsi**.

| Sub | Test focus | Tipe | Prio | Blocker/Note |
|---|---|---|---|---|
| **S1** | katalog 3 paket baru (Basic/Pro/Business), deprecate lama, feature-gate resolver | functional/migration | HIGH | `features[]` GAP dev baru |
| **S2** | Custom = snapshot per-company + flag; eksklusif 1 company | functional/security | HIGH | `ownerCompanyId`+`features[]` GAP |
| **S3** | state machine lifecycle (cancel/expire/auto-renewal/dunning/grace/suspend) | state | HIGH | align P5 route-lock |
| **S4** | **money-path P0**: F-01 token reservation, F-02 idempotency, F-12 HMAC webhook | concurrency/security | **P0** | parallel-safe, bug uang aktif |
| **S5** | migrasi paket: remap/grandfather existing subscriber + reconcile | migration | HIGH | prasyarat rilis |
| **S6** | billing contract: arrears-voucher/free-month/feature-gate/credit-note/PPN/quota-reset | functional/boundary | MED | |

> **Catatan traceability:** P4-N1 (topup idempotency) vs S4-F02 (billing idempotency) = **asimetri yang sama** — test keduanya, jangan asumsikan 1 fix cover semua.

---

## 4. Prioritas test (urutan rekomendasi)

Turunan dari impact PRD + bug-track:

| # | Batch | Isi | Alasan |
|---|---|---|---|
| **1** | **Money P0** | P4-N1, S4 (F-01/F-02/F-12) | bug uang aktif, double-credit |
| **2** | **Bug-fix blank/security P0** | P6-N9 (REJECTED screen), P1-N3 (sesi 1d bug), P7-N3 (throttle) | quick-win, high-value |
| **3** | **RBAC core** | P3-N1..N4 (owner-ceiling) | 0% implemented, write-path guard |
| **4** | **Register pipeline** | P2-N1 (B1), P2-N2..N11 | blocker endpoint; semua register depend |
| **5** | **Gating HIGHEST** | P5-N1..N12 | semua route + API-key + WS; paling berisiko |
| **6** | **Session hardening** | P1-N1,N2,N6,N11 | reuse-detection + socket-disconnect |
| **7** | **Custom + Recovery** | P6, P7 | setelah P4/P5 aktif |
| **8** | **Lincah (blocked)** | P8 | **tunggu kontrak OAuth Lincah** |

---

## 5. Un-testable / blocked (traceability honesty)

Requirement yang **belum dapat diuji** sekarang + alasan (wajib dicatat, `traceability`):

| Req | Alasan belum dapat diuji | Prasyarat |
|---|---|---|
| P2-N1, P8-N4 | endpoint `complete-registration` belum ada (B1) | BE impl |
| P4-N2 | APIBayar inquiry endpoint belum dikonfirmasi (OQ-P4-1) | konfirmasi vendor; fallback P4-N3 |
| P8-N2/N3/N7 | kontrak OAuth Lincah belum ada | konfirmasi tim Lincah (OQ-P8-1) |
| P5-N5 | `reactivateOrganizationMembers` komponen baru | BE impl |
| P6-N4/N5 | endpoint superadmin + companyId binding baru | BE impl |
| P1-N9 | angka idle/absolute timeout belum fix (OQ-P1-1) | keputusan PM |
| S1/S2 feature-gate | `features[]`/`ownerCompanyId` GAP dev | BE impl; re-cek prod 2.8.1 |

> Requirement net-new = test ditulis sebagai **kerangka** (expected result dari acceptance criteria PRD), ditandai **blocked-on-impl** sampai endpoint/field ada. Tidak ada eksekusi dikarang.

---

## 6. Format & konvensi output

- **Manual test case** → TSV per `formats/satuinbox-manual-tsv.md`, prefix **`SIX-AUTH-NNN`** (ikut pola existing `Test/auth/`). File per phase atau 1 file suite (keputusan §9).
- **ID requirement↔test** → traceability matrix supporting doc (TSV tak punya kolom Req ID; taruh terpisah per format adapter §31).
- **Test data** → sintetis/masked, no PII produksi. Email test pola `qa+p2-<case>@satuinbox.test`.
- **Automation readiness** → tandai kandidat Playwright (deterministic UI flow: register, login, gating redirect); webhook/event/concurrency → harness BE/script, bukan Playwright.

---

## 7. Automation vs manual (pembagian awal)

| Kategori | Metode | Contoh |
|---|---|---|
| UI flow deterministik | Playwright (sixV2Automation) | register email-first, login, gating redirect, REJECTED screen |
| Webhook/money idempotency | BE script / replay harness | P4-N1, S4-F02 |
| Event-driven (reconcile, reactivate, socket-disconnect) | event harness + socket client | P1-N8/N11, P3-N3, P5-N5/N10 |
| RBAC ceiling | API test (role matrix) | P3-N1..N4 |
| Security (enumeration, rate-limit, OAuth CSRF) | API fuzzing/script | P2-N3/N4, P8-N7 |

---

## 8. Traceability skeleton (akan diisi saat test case dibuat)

| Requirement | Test ID(s) | Metode | Status |
|---|---|---|---|
| P1-N1 | SIX-AUTH-NNN | event harness | TODO |
| ... | ... | ... | ... |

> Satu baris per requirement net-new + per R-protected (regression). Total target ≈ 80-100 skenario (8 phase × N-req + regression + 6 sub). Angka final ditetapkan saat generate.

---

## 9. Keputusan diminta ke user

1. **Output granularity:** TSV `SIX-AUTH-NNN` saja, atau TSV + traceability matrix terpisah?
2. **Urutan generate:** ikut prioritas §4 (money→bug→RBAC→register→gating) atau nomor phase (P1→P8)?
3. **Struktur file:** 1 file suite besar, atau per-phase (`SIX-AUTH-P1.tsv` dst)?
4. **Scope subscription:** masukkan S1-S6 ke suite auth atau file terpisah (`SIX-SUB-NNN`)?
5. **Batch pertama:** generate full semua, atau mulai dari batch #1-#2 (money+bug P0) dulu?
