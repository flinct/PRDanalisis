# 2026-11-26 — CSAT SatuInbox: Audit Existing + Change Intake "Skip CSAT on Close"

**Tanggal:** 2026-11-26
**Domain:** Conversation / CSAT
**Lane:** governed (Phase 0 change intake)
**Status:** Brief + Assessment selesai; menunggu jawaban OQ → patch PRD

---

## 1. Scope Session

1. Membahas fitur CSAT SatuInbox berdasarkan kode eksisting (bukan asumsi PRD).
2. Re-read kode setelah user menyatakan ada pull baru.
3. Request baru user: opsi **kirim / tidak kirim CSAT saat close conversation** → analisa + plan.

---

## 2. Temuan Audit CSAT (kode eksisting)

Repo acuan: BE `v2.8.4` @ `92ebd515`, FE `v2.8.4` @ `0a6bbd78` (sebelumnya `integration/full-test` @ `740ca126`).

### 2.1 Re-read setelah "pull baru"

- Tidak ada perubahan CSAT: `git diff integration/full-test v2.8.4` untuk seluruh path CSAT = kosong (byte-identik).
- Kedua branch = tip upstream yang sama; hanya nama branch lokal berbeda.
- `git fetch` ke gitlab.com **gagal** (`could not read Username`) → validasi hanya untuk state lokal, bukan jaminan remote. Tercatat sebagai keterbatasan, bukan temuan.

### 2.2 Gap CSAT yang terverifikasi

| ID | Temuan |
|----|--------|
| G-01 | `csats` tanpa index apa pun (tidak ada unique, tidak ada `companyId`) di kedua service |
| G-02 | "One response per entity" hanya dijamin token one-time Redis; cek `alreadySubmitted` hanya saat GET, bukan saat POST submit |
| G-03 | Response Rate = responses / messages `isCsat=true` (bukan prompt sukses) |
| G-04 | Token TTL 7 hari vs PRD EC-003 14 hari |
| G-05 | `isEnabled` (master switch) tidak dicek di jalur trigger CSAT |
| G-06 | Dialog close di FE hanya muncul bila ada tiket belum CLOSED |

Catatan koreksi penting: `autoTicketCreation` + `threshold` **tidak punya UI sama sekali** (key i18n yatim), bukan "toggle berbohong". Default `threshold` tidak konsisten: `0` (service tanpa config) / `1` (schema & fallback) / `2` (PRD).

---

## 3. Artefak yang Dibuat

| Artefak | Path |
|---|---|
| Change Intake Brief (Phase 0) | `Assessments/change-intake/2026-11-26-csat-skip-on-close-brief.md` |
| Assessment Report | `Assessments/2026-11-26-csat-skip-on-close-assessment.md` |
| **PRD baru** | `PRD/CSAT/PRD CSAT - Closing Decision (Send or Skip).md` (v1.1) |

### 3.1 Klasifikasi

- Change Class: `ADDITIVE_CHANGE` yang memicu `BEHAVIOR_CHANGE` pada trigger CSAT
- Complexity: **High** (lifecycle + api_contract + report)
- Routing: `SPLIT_REQUEST` → parent `ROUTE_PATCH_EXISTING_PRD` (patch PRD CSAT Inline Closing Survey)
- Split: **S1** backend+contract, **S2** UI single close, **S3** bulk close

### 3.2 Decision

**`PROCEED_WITH_CAUTION`**

Syarat proceed:
1. Default harus aman — tiga state (`UNSPECIFIED`/`SEND`/`SKIP`), enum bukan bool, agar client lama tidak berubah perilaku.
2. Metrik diselesaikan bersamaan — skip menurunkan denominator sehingga Response Rate naik artifisial.
3. Kebijakan siapa-boleh-skip harus diputuskan sebelum coding (OQ-01).

### 3.3 Open Questions (blocking)

| ID | Pertanyaan | Rekomendasi Analyst |
|----|-----------|---------------------|
| OQ-01 | Siapa boleh skip? | Supervisor+Admin; Agent bila Admin aktifkan |
| OQ-02 | Reopen → close ulang? | Ambil keputusan ulang |
| OQ-04 | Response Rate? | Metrik "Prompt Coverage" + rate berbasis prompt eligible |
| OQ-05 | Bentuk UI? | Dua entri aksi (Close / Close tanpa survei) |
| OQ-06 | Default company existing? | Kirim (tidak berubah) |

### 3.4 Estimasi

**v1.1 (setelah keputusan PM):**

| Irisan | BE | FE | QA |
|---|---|---|---|
| S1 backend + kontrak + permission + index | 14 | 0 | 5 |
| S2 popup close | 0 | 8 | 5 |
| S3 bulk popup | 3 | 4 | 3 |
| S4 metrik baru + breakdown | 10 | 6 | 4 |
| **Total** | **27** | **18** | **17** |

MVP (S1+S2) = **32 jam**; penuh = 62 jam.

---

## 3.5 Keputusan PM (2026-11-26)

| OQ | Keputusan | Konsekuensi |
|----|-----------|-------------|
| OQ-01 | **"Yang punya permission"** | Permission baru `conversation:skip_csat`; bukan role hardcoded |
| OQ-02 | **Ambil keputusan ulang, itu room baru** | Cocok dengan kode: reopen = `createUniqueConversation` → record baru, tanpa pekerjaan tambahan |
| OQ-04 | **Metrik baru + breakdown** | Aditif; sumber data `csatDecision` di conversation (bukan koleksi `csats`) |
| OQ-05 | **Popup pilih kirim/abaikan setelah klik Tutup** | Refactor `useHandleCloseConversation`; popup juga memuat daftar tiket terbuka |
| OQ-06 | **Default kirim** | `UNSPECIFIED` = perilaku lama; tanpa migrasi |

Status: **PROCEED** (v1.0 `PROCEED_WITH_CAUTION` → v1.1 `PROCEED`).

---

## 3.6 Temuan RBAC baru (di luar scope, perlu WP terpisah)

Terverifikasi saat menjawab OQ-01:

- `POST /company/csat/config` dan `GET /company/csat/config` **tidak punya `@RequirePermissions`** — hanya `@UseGuards(JwtAuthGuard)`. Siapa pun yang login dapat mengubah konfigurasi CSAT seluruh company.
- Page `settings/inbox/csat` (`ManageCsatSettings.tsx`) **tidak punya permission guard**; gating hanya pada nav item (`SettingNavItemDefault.tsx:73`).
- `MANAGE_CSAT` = `setting:csat` bersifat setting-level, bukan per-room — jadi **tidak bisa** dipakai untuk gate aksi skip per-conversation.

---

## 4. Asumsi & Keputusan Orkestrasi

- **Ticket CSAT dikecualikan** dari scope meski berada di modul yang sama — request user eksplisit menyebut conversation, dan menyentuh ticket berarti mengubah per-stage state machine. Dicatat sebagai out-of-scope di brief §4.2.
- **Mobile tidak diubah** — `undefined` = perilaku lama menutup celah ini.
- **Tidak ada migrasi data** — field baru default `null`.
- Assessment ditulis langsung (tanpa delegate subagent) karena seluruh evidence sudah dikumpulkan di turn sebelumnya; delegation tidak menambah nilai dan berisiko kehilangan jejak file.
- Formasi artefak dipisah 2 file (brief + assessment) sesuai template Phase 0, bukan digabung.

---

## 5. Next Step

1. User menjawab OQ-01, OQ-02, OQ-04, OQ-05, OQ-06.
2. Patch `PRD/CSAT/PRD Setting - CSAT Inline Closing Survey.md` (tambah FR group + 2 EC + 1 EH, revisi FR-001/FR-002).
3. Gate B (FE/BE/Tech Lead) → Requirement Package Freeze.
4. Buat 3 WP OpenProject (S1/S2/S3) sesuai `Rules/formats/satuinbox-op-task-title.md`.

---

## 6. Transkrip Verbatim

### Turn 1 — User
bahas soal fitur CSAT satuinbox

### Turn 1 — Assistant
[Analisis CSAT berbasis kode: struktur arsitektur, 11 gap (autoTicketCreation dead, isEnabled tidak dipakai di trigger, tanpa idempoten, tanpa unique index, response rate berbasis message, window 14 hari vs TTL 7 hari, tanpa text-reply mode, template variable tidak ada, atribusi agent tidak konsisten, channel ordering, organizationId kosong). Ditutup dengan prioritas perbaikan dan tawaran Assessment Report / patch teknis.]

### Turn 2 — User
cari juga dengan eksisting code

### Turn 2 — Assistant
[Verifikasi dengan git history: WP #180, tanpa index, temuan baru threshold default 0, ticket-service DB terpisah, riwayat commit. **Koreksi:** autoTicketCreation/threshold bukan "toggle berbohong" — tidak ada UI sama sekali, key i18n yatim. Tabel peta requirement PRD vs kode (~40% P0 tercakup penuh), revisi prioritas.]

### Turn 3 — User
reread code nya, ada pull baru

### Turn 3 — Assistant
[Verifikasi: FE branch berpindah integration/full-test → v2.8.4; kedua branch = tip upstream sama. `git diff` seluruh path CSAT kosong = byte-identik. `git fetch` gagal karena credential gitlab. Kesimpulan: tidak ada perubahan CSAT, semua temuan berlaku. Ditawarkan cek repo/WP lain bila user yakin ada perubahan.]

### Turn 4 — User
saya mau tambah ada opsi kirim dan tidak kirim csat saat close conversation
cb analisa dan plan

### Turn 4 — Assistant
[Bootstrap rules (task-router, profil governance strict, change-management), lalu analisis kode 3 jalur close. Menulis 2 artefak: Change Intake Brief `Assessments/change-intake/2026-11-26-csat-skip-on-close-brief.md` dan Assessment Report `Assessments/2026-11-26-csat-skip-on-close-assessment.md`. Hasil: PROCEED_WITH_CAUTION, split S1/S2/S3, 8 OQ (4 blocking), estimasi 27 jam untuk S1+S2.]

### Turn 5 — User
1. yang punya permission
2. ya ambil keputusan ulang, itu kan room baru
4. metrik baru. bisa breakdown juga biar kelaitan
5. popup, pilih kirim atau abaikan csat setelah klik button tutup
6. default kirim

update plan

### Turn 5 — Assistant
[Verifikasi RBAC eksisting (tidak ada action `skip_csat`; `MANAGE_CSAT` = setting-level; endpoint `company/csat/config` tanpa `@RequirePermissions`; page CSAT Settings tanpa guard). Update Brief → v1.1 (OQ resolved, Status Ready for PRD, tambah OQ-09..12 + C-01..C-07) dan Assessment → v1.1 (UI popup, P1 wajib sebagai sumber metrik, metrik baru + breakdown, RBAC permission-based, reopen, bentuk final, estimasi 32 jam MVP / 62 jam penuh, Decision → PROCEED). Summary diupdate.]