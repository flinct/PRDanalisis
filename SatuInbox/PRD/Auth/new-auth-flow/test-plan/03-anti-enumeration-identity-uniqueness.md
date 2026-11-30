# Anti-Enumerasi & Unikness Identitas — Auth New Flow (Email / Username)

**Versi:** 1.0 · **Tanggal:** 2026-11-21 · **Status:** terverifikasi terhadap BE lokal `integration/full-test` (2026-11-20/21)
**Ruang lingkup:** skenario "email sama dipakai berulang dengan username beda", semantik unikness email/username/companyName, dan prinsip anti-enumeration pada alur registrasi/login baru.
**Referensi:** PRD P2 (`../P2-new-register-email-first.md`) · Test `p2-register-email-first.spec.js` · Matrix `02-traceability-matrix.md` · Bug list `PRDanalisis/summary/2026-11-20-authnew-spec-fill-132.md`

---

## 1. Prinsip anti-enumeration

**Definisi.** Penyerang tidak boleh dapat membedakan *"identifier (email/username) ada di database"* vs *"tidak ada"* melalui respons server — baik dari **status HTTP**, **isi body**, **waktu respons (timing)**, maupun **perilaku sampingan** lain. Tanpa ini, endpoint registrasi/login menjadi *akun-oracle* untuk mengumpulkan daftar email/username valid (bahan phishing, credential stuffing, spam).

**Ancaman yang ditutup:**

| Vektor | Contoh serangan | Proteksi |
|---|---|---|
| Status/body beda | 202 vs 409 "sudah terdaftar" | Respons generik identik |
| Timing | "ada → kirim email" lebih lambat dari "tidak ada" | Floor 300ms untuk SEMUA respons |
| Pesan error per-field | "User with email X already exists" | 409 gabungan *"email **or** username"* |
| Login probe | 401 beda untuk user tak dikenal vs salah password vs belum verifikasi | 401 identik |
| Varian casing | `User@X` vs `user@x` membuka sinyal kedua | Normalisasi + lookup case-insensitive |

**Lapisan pertahanan per tahap alur:**

```mermaid
flowchart LR
    A["① start-email-registration<br/>202 generik + body identik<br/>+ floor 300ms"] --> B["② complete-registration<br/>wajib token dari mailbox<br/>unikness di belakang token<br/>409 gabungan email-or-username"]
    B --> C["③ login<br/>semua kegagalan = 401 identik"]
    C -.-> D["⚠️ GAP: send-email-verification<br/>send-link-reset-password<br/>register legacy 5-field"]
```

| Tahap | Endpoint | Proteksi anti-enumeration | Status |
|---|---|---|---|
| ① Mulai daftar | `POST /api/auth/start-email-registration` | 202 generik untuk email terdaftar maupun belum, body deep-equal, floor 300ms (`START_REGISTRATION_MIN_RESPONSE_MS`) | ✅ diuji `[P2-N3]` |
| ② Selesaikan daftar | `POST /api/auth/complete-registration` | Wajib **token dari mailbox** (biaya enumerasi = 1 mailbox per percobaan); pesan 409 **digabung** "email or username" | ✅ diuji `[P2-N1b]`, `[P2-N5a2]` |
| ③ Login | `POST /api/auth/login` | 401 identik untuk user tak dikenal / belum verifikasi / salah password; pesan lockout identik | ✅ diuji `[R1-4]`, `[R1-3]` |
| ④ Recovery | `POST /api/auth/send-email-verification`, `POST /api/auth/send-link-reset-password` | **BELUM** — masih membocorkan eksistensi email (lihat §6) | ⚠️ gap |
| ⑤ Register legacy | `POST /api/auth/register` (5-field, selama flag lama on) | **BELUM** — 409 spesifik per field ("User with phone X already exists") | ⚠️ gap |

Catatan desain: email "kamu sudah punya akun" (`account-exists-notice`) dikirim **ke pemilik akun asli** saat orang lain mencoba mendaftarkan email itu — sinyalnya keluar *out-of-band* ke mailbox pemilik, tidak ke penyerang.

---

## 2. Semantik unikness identitas (divalidasi dengan probe)

| Identitas | Normalisasi | Unikness | Hasil duplikat |
|---|---|---|---|
| **Email** | `trim` + **lowercase** (`NormalizeEmail`) | **Case-insensitive** — `User@X` == `user@x` | 1 akun; pendaftaran ulang tidak pernah membuka akun ke-2 |
| **Username** | disimpan apa adanya (case-preserved) | **Case-SENSITIVE** (persis) | kembar persis → 409; beda kapital (`dup` vs `Dup`) → **2 akun** ⚠️ |
| **companyName** | apa adanya | **Unik GLOBAL** (lintas tenant/run) | 409 `Company with name ... already exists` |
| **phone** (register legacy) | apa adanya | Unik | 409 per-field (bocor — lihat §6) |

Aturan format (complete-registration): username `3–30` karakter `[a-zA-Z0-9_.]`; password `8–128` kombinasi lower+upper+digit+special; `businessCategory` enum 18 + `OTHER` (wajib `businessCategoryOther`, else 422).

**Pesan error unikness yang anti-enumeration-aware:**

```
409  "An account with this email or username already exists"
```

Field yang tabrakan **tidak dibedakan** — pemegang token pun belajar sesedikit mungkin. Kontras dengan register legacy yang menyebut field persis.

⚠️ **Catatan bug terkait:** username berhuruf kapital **tidak bisa login** (identifier di-lowercase saat lookup, username tersimpan apa adanya) — jadi akun hasil "beda kapital" praktis cacat. Tercatat sebagai bug #4 di summary.

---

## 3. Skenario inti: **email sama dipakai berulang dengan username beda**

### Aturan main (jawaban ringkas)
> **Selalu hanya 1 akun.** Email adalah kunci unik; **hasil completion PERTAMA yang berlaku** — semua percobaan ulang diabaikan (username baru tidak pernah dipakai, password tidak berubah).

### 3a. Setelah akun jadi (probe `reuse-probe.js`, 2026-11-21)

| Langkah | Respons | Keterangan |
|---|---|---|
| complete #1 (email E, username `ua1`) | **201** → userId A | akun terbentuk |
| `start` ulang email E | **202** generik (identik) | anti-enumeration terjaga; email "sudah punya akun" ke pemilik |
| cek capture QA | token **TIDAK berputar** (tetap token #1) | tidak ada welcome baru untuk akun yang sudah ada |
| complete #2 (token sama, username `ua2`) | **201 idempotent** → userId **tetap A** | payload ulangan diabaikan |
| login `ua1` | ✅ **201** | username pertama tetap aktif |
| login `ua2` | ❌ **401** | username ulangan tidak pernah dipakai |

### 3b. Sebelum akun jadi (start 2x, token berputar?)

| Langkah | Hasil |
|---|---|
| start(E) → capture tokenA | tokenA terbit + email verifikasi dikirim |
| start(E) lagi **< 60 detik** | ditahan **throttle 1/60s** (P2-N4) — tidak ada token baru, capture tidak berubah |
| start(E) lagi **> 60 detik** | **token BARU diterbitkan (ROTASI)** + email verifikasi **dikirim ulang**; `pendingIdentityId` tetap sama (probe `rotate-probe.js`, 2026-11-21: token `24d43d218a...` → `9ce0177945...`, sentAt berubah) |
| complete(token terakhir, `ub2`) | 201 → userId B |
| complete(token yang SUDAH digantikan rotasi) | **410** — "Registration link is invalid or has expired" (hanya link email TERBARU yang berlaku; probe `reenter-probe.js`, 2026-11-21) |
| complete ULANG token yang sudah dipakai (replay setelah menang) | 201 idempotent → **userId tetap B**; login `ub2` ✅, login `ub1` ❌ |

*(Koreksi v1.0: observasi awal "token tidak berputar" keliru — saat itu kedua start berjarak <60 detik sehingga kena throttle, bukan karena token tidak berputar. Rotasi token memang didesain terjadi pada setiap resend yang lolos throttle.)*

### 3c. Diagram keputusan

```mermaid
flowchart TD
    S["start(E) — bisa berulang"] --> K{"E sudah punya<br/>akun aktif?"}
    K -- "belum" --> T["token welcome terbit<br/>(rotasi tiap resend lolos throttle<br/>1/60s + 5/jam; pendingIdentityId tetap)"]
    T --> C["complete(token, username, ...)"]
    C --> W{"token sudah<br/>pernah complete?"}
    W -- "belum" --> OK["201 — user + company dibuat<br/>username/password melekat di sini"]
    W -- "sudah (replay)" --> ID["201 idempotent — userId SAMA<br/>payload diabaikan (username tidak berubah)<br/>⚠️ BUG: company ke-2 dalam jendela ~3-5 dtk"]
    K -- "sudah" --> N["202 generik + notice ke pemilik<br/>(tidak ada token baru, tidak ada akun ke-2)"]
```

### 3d. Bug yang terungkap dari skenario ini (summary bug #2)
Replay `complete-registration` yang dikirim **segera** setelah complete pertama (sebelum `companyId` ter-propagasi ke auth record, jendela ~3–5 detik) membuat **company ke-2** untuk userId yang sama — terverifikasi **sekuensial** (repro mudah, bukan hanya race):

```
complete #1 -> userId X, companyId C1
complete #2 (replay) -> userId X, companyId C2   ← BEDA
complete #2 (replay setelah jendela propagasi) -> companyId C1 (idempotent penuh)
```

Dampak: binding subscription/kanal per company bisa terpecah. Rekomendasi: replay harus **ditolak** (409/410), bukan dibalas 201.

---

## 4. Validasi anti-enumeration yang sudah berjalan (test suite)

| Test | File | Assert |
|---|---|---|
| `[P2-N3]` | p2-register-email-first.spec.js | start email terdaftar vs baru → status **202 & body deep-equal identik**; **timing keduanya ≥ 295ms** (floor 300ms) |
| `[P2-N5a]` | p2-register-email-first.spec.js | varian casing email = 1 akun; login casing apa pun resolve ke userId sama; email tersimpan lowercase; start ulang casing lain tetap generik |
| `[P2-N5a2]` | p2-register-email-first.spec.js | skenario §3: 1 akun per email; token tidak berputar; replay idempotent; username ulangan tidak dipakai (login 401) |
| `[P2-N1b]` | p2-register-email-first.spec.js | token invalid → 410; replay tidak membuat akun ke-2 / tidak mengubah password |
| `[R1-4]` | regression-asbuilt.live.spec.js | login akun belum-terverifikasi vs user tak dikenal → **401 dengan body identik** |
| `[R1-3]` | p1-session-lifecycle.spec.js | pesan lockout identik (tidak membuka status akun) |

Batas jujur: (a) timing diuji lewat **floor**, bukan statistik distribusi penuh; (b) email notice ke pemilik bersifat out-of-band, tidak terlihat penyerang; (c) rate-limit enumerasi massal (`[P2-N4a]`) menunggu flag `AUTH_REGISTRATION_IP_THROTTLE_ENABLED` (test adaptif sudah siap).

---

## 5. Matriks skenario email × username (ringkas)

| Email | Username | Akun di DB | Catatan |
|---|---|---|---|
| sama (termasuk beda kapital) | bebas | **1** | pemenang = completion pertama; ulangan generik/idempotent |
| beda | sama persis | **1** | complete ke-2 → 409 gabungan (di belakang token) |
| beda | beda kapital saja | **2** | case-sensitive ⚠️; 1 akun cacat login (bug #4) |
| beda | beda | 2 (sah) | — |

---

## 6. Gap yang belum tertutup (usulan untuk Eng)

1. `POST /api/auth/send-email-verification` — bocor **3-arah**: 404 "User ... not found" (tak dikenal) / 201 (belum verified) / 400 "Email Already verified" (sudah verified).
2. `POST /api/auth/send-link-reset-password` — bocor **2-arah**: 404 vs 201.
3. `POST /api/auth/register` (legacy) — 409 **per field** ("User with email/phone X already exists").
4. **Plus-tag email = identitas & throttle terpisah** (probe `gap-probe.js`, 2026-11-21): `a+x1@g.com`, `a+x2@g.com`, `a+x3@g.com` → 3 pending identity terpisah + 3 token berbeda + 3 bucket throttle (masing-masing 5/jam) untuk **satu mailbox yang sama** → (a) bypass throttle = spam-bombing inbox korban tanpa batas, (b) satu mailbox bisa punya banyak akun. Rekomendasi: normalisasi strip `+tag` (A-12 saat ini hanya trim+lowercase) atau throttle per base-mailbox.
5. **Tidak ada reserved username** (review kode 2026-11-21): `admin`, `support`, `satuinbox`, `system` bisa didaftarkan siapa saja → impersonation/phishing. Rekomendasi: daftar username cadangan.
6. Replay `complete-registration` (bug #2 di atas) — satu-satunya sinyal yang justru muncul **tanpa** perlu mailbox: tidak ada, tapi merusak invarian data (company ganda).
7. (Observasi) Tanpa CAPTCHA + flag `AUTH_REGISTRATION_IP_THROTTLE_ENABLED` masih off → mass-registration murah (per-email throttle hanya membatasi 5/jam per varian email — lihat poin 4).

Rekomendasi: samakan pola respons generik ala `start-email-registration` (atau minimal pesan gabungan) untuk 1–3; tolak replay untuk 6; normalisasi plus-tag untuk 4; reserved list untuk 5. Setelah behavior berubah, skenario test-nya tinggal diaktifkan dari dokumen ini.

---

## 7. Bukti probe (rekam jejak)

- `dup-probe.js` (2026-11-21): `dupp4blo8` → 201; username sama persis → 409 "An account with this email or username already exists"; `Dupp4blo8` → 201.
- `reuse-probe.js` (2026-11-21): skenario §3a & §3b lengkap (token tidak berputar; replay userId sama, companyId bisa beda dalam jendela propagasi).
- `uname-check.js` (2026-11-21): login `ua1`/`ub2` → 201; `ua2`/`ub1` → 401.
- `rotate-probe.js` (2026-11-21): start ulang pending dengan jarak 62 detik → token **BERPUTAR** (`24d43d218a...` → `9ce0177945...`) + email verifikasi dikirim ulang (sentAt 03:12:47 → 03:14:11); jarak <60 detik = ditahan throttle (bukan tidak berputar).
- `reenter-probe.js` (2026-11-21): TTL token = **48 jam** (expiresAt terukur); token BARU valid, **token lama otomatis MATI (410) setelah rotasi** — hanya link dari email terbaru yang berlaku.
- Probe gap (2026-11-20): tabel §6 baris 1–2.
- Kode acuan: `apps/auth-service/src/app/services/registration.service.ts` (`startEmailRegistration` — `existing` = record user dengan email itu, apa pun status verifikasi; akun lengkap → `emitAccountExistsNotice`, tanpa link verifikasi) + unit test `registration.service.spec.ts` ("sends only an account-exists notice ... X-D10, P2-N3").

Semua probe berjalan terhadap `http://localhost:3000/api/` (build `integration/full-test`, DB dev) dengan akun sekali-pakai via `start-email-registration` + QA capture (`X-QA-Key`), tanpa menyentuh DB langsung (keputusan K3).
