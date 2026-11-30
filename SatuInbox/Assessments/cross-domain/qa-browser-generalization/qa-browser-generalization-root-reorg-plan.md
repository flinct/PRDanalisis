# Plan — Reorganisasi Root Folder per Project (SatuInbox / ERP / Custom)

> Status: **PLAN (belum dieksekusi)** — untuk review & approval user.
> Terkait: Fase A/E QA Browser generalization (registry `Setup/workspaces.yaml`).
> Prinsip: **behavior QA Browser harus IDENTIK** — hanya lokasi disk folder project yang dirapikan.

---

## 1. Tujuan

Root `PRDanalisis/` rapi: **setiap project punya folder sendiri**, sama seperti tampilan QA Browser.

```
PRDanalisis/
├── SatuInbox/     ← ⭐ 10 section SatuInbox (Test, PRD, BRD, Assessments, Feature List,
│                       incident report, summary, Release notes, UAT, presentation)
├── ERP/           ← ⭐ 3 section ERP (panduan, templates, examples)  [sudah ada]
├── Custom/        ← ⭐ 3 section Custom (PRD, Test Cases, Catatan Rilis)  [dari ../Contoh-Proyek]
│
├── Setup/  Scripts/  tools/  node_modules/  ...   ← aplikasi QA Browser + file kerja (tetap)
└── (folder app/kerja lain tetap di root — Memory, Rules, prototypes, dst.)
```

---

## 2. Kondisi sekarang → target

| Project | Sekarang (root di disk) | Target |
|---|---|---|
| **SatuInbox** (default) | section `Test/`, `PRD/`, `BRD/`, `Assessments/`, `Feature List/`, `incident report/`, `summary/`, `Release notes/`, `UAT/`, `presentation/` **bertebaran di root** | pindah ke dalam **`SatuInbox/`** |
| **ERP** | `ERP/` (sudah folder sendiri) | tetap `ERP/` |
| **Custom** (dulu Contoh-Proyek) | `../Contoh-Proyek/` (**di luar repo**) | pindah ke dalam repo → **`Custom/`** |

Catatan: folder app/kerja (`Setup/`, `Scripts/`, `tools/`, `Memory/`, `Rules/`, `prototypes/`, `node_modules/`, dll) **bukan dokumen project** — tetap di root (di luar scope permintaan ini; bisa dirapikan terpisah bila perlu).

---

## 3. Langkah eksekusi

1. **Buat `SatuInbox/`** → pindahkan 10 section SatuInbox ke dalamnya (`git mv` agar history terjaga):
   `Test/`, `PRD/`, `BRD/`, `Assessments/`, `Feature List/`, `incident report/`, `summary/`, `Release notes/`, `UAT/`, `presentation/`.
2. **Pindahkan `../Contoh-Proyek/` → `Custom/`** ke dalam repo (3 section: `PRD/`, `Test Cases/`, `Catatan Rilis/`).
3. **ERP tetap** di `ERP/` (tidak dipindah).
4. **Update `Setup/workspaces.yaml`** (registry):
   - `default` (SatuInbox): `root: .` → **`root: SatuInbox`**
   - `erp`: `root: ERP` (tetap)
   - `contoh-proyek` → ganti `id`/`name` jadi `custom`/"Custom": `root: ../Contoh-Proyek` → **`root: Custom`**
   - `allowedRoots`: tambah `SatuInbox` + `Custom` (buang `.` jika tidak dipakai lagi)
5. **Cek & sesuaikan path aplikasi**: `safePath`, `importAll` (`scripts/import.js`), watcher — pastikan resolve ke workspace root baru.
6. **Migrasi `qa.db` (opsional, tergantung relativitas path)** — lihat §4.
7. **Verifikasi** (§6).

---

## 4. Pertimbangan teknis penting

- **Relativitas `test_cases.file_path`** (2365 baris, mis. `Test/auth/AUTH.tsv`):
  - **Jika path relatif ke *workspace root*** → saat root berubah `.` → `SatuInbox`, path `Test/...` tetap valid (file ada di `SatuInbox/Test/...`). **TIDAK perlu migrasi qa.db.** ✅
  - **Jika path relatif ke *repo root*** → path harus jadi `SatuInbox/Test/...`. **Perlu migrasi qa.db** (UPDATE prefix `SatuInbox/` untuk baris default; `Custom/` untuk baris custom).
  - → **Wajib dikonfirmasi saat eksekusi** (cek `safePath`/`filesContentPut` resolve-nya terhadap apa). Ini penentu berat kerja migrasi.
- **Default (SatuInbox) harus identik**: root berubah `.` → `SatuInbox`, tapi yang dilihat user (section + isi) tetap sama. Ini jaminan utama.
- **Git**: pakai `git mv` supaya history file terjaga (bukan copy+delete).
- **`allowedRoots` keamanan**: loader menolak root yang menembus allowlist — pastikan `SatuInbox` + `Custom` terdaftar.

---

## 5. Risiko & mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Path `file_path` di qa.db salah resolve | testcases tidak tampil / tidak bisa buka file | Konfirmasi relativitas path dulu (§4); migrasi qa.db jika perlu; backup qa.db sebelum ubah |
| Behavior SatuInbox berubah | regresi (constraint: harus identik) | Verifikasi tampilan section + jumlah testcase sebelum/sesudah (harus sama: default 2365, custom 3, erp 0) |
| Referensi hardcoded di app | error runtime | Grep `Test/`/`Contoh-Proyek`/`root` di server.js + scripts; sesuaikan |
| File banyak dipindah | risiko salah pindah | `git mv` per section; cek `git status` sebelum commit; backup clone dulu |
| Folder app ikut tergerak | kerusakan app | Scope HANYA 10 section SatuInbox + Contoh-Proyek; JANGAN sentuh Setup/Scripts/node_modules/dll |

---

## 6. Verifikasi (sesudah eksekusi)

1. QA Browser: switch **SatuInbox** → 10 section, **ERP** → 3, **Custom** → 3 (sama seperti sebelum).
2. File tree per section tampil + file bisa dibuka/di-edit.
3. Jumlah testcase: **SatuInbox 2365 · Custom 3 · ERP 0** (identik sebelum/sesudah).
4. Tidak ada error JS / server; import + watcher tetap jalan.

---

## 7. Estimasi

- Pindah folder (`git mv`) 10 section + 1 project: **~1–2 jam** (hati-hati, banyak file).
- Update registry + cek app refs: **~1 jam**.
- Migrasi qa.db (jika perlu) + verifikasi: **~1–2 jam**.
- **Total ± 3–5 jam** (bisa lebih jika ternyata perlu migrasi qa.db besar).

---

## 8. Keputusan yang perlu dikonfirmasi user

1. **Nama folder project ke-3**: `Custom` (sesuai permintaan) atau tetap `Contoh-Proyek`? → default usulan: **`Custom`**.
2. **Folder app/kerja** (Setup/Scripts/Memory/Rules/prototypes/dst) tetap di root, atau ikut dirapikan (mis. ke dalam `_app/`)? → default: **tetap di root** (di luar scope).
3. **Boleh eksekusi sekarang** atau review plan dulu?
