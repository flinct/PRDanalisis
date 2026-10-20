# SatuInbox OpenProject Task Title Convention (Format Adapter)

**Purpose:** Konvensi penulisan **title/subject** Work Package (WP) OpenProject SatuInbox berbasis **kategori roadmap**. Loaded saat membuat WP baru di OP satuinbox, atau saat menyarankan edit title WP existing.

**Scope:** Semua WP baru di project OpenProject `satuinbox` (id `7`). WP existing boleh disarankan untuk di-edit agar sesuai rule (non-destruktif — suggest, bukan auto-apply).

**Source of truth kategori:** `Assessments/reference/roadmap-milestone-categories.md` + engine `Test/modules/ui-roadmap.js` (`RM_CATEGORY_DEFAULTS`, `suggestCategory`). Title convention harus parity dengan slug di sana — jangan buat slug baru di luar vocab tanpa menambahkannya ke dua sumber itu dulu.

---

## Aturan Title

### Format wajib

```
[<slug>] <Deskripsi ringkas task>
```

- `<slug>` = slug kategori roadmap, **lowercase**, dalam kurung siku, **tanpa spasi di dalam bracket**.
- Satu spasi setelah `]`, lalu deskripsi.
- Deskripsi: ringkas, objek-sentris, sentence-case. Boleh ada sub-prefix objek/fase di deskripsi (mis. `Phase-A`, `1A —`, `Conversation -`) — tapi slug bracket tetap wajib di paling depan.

**Contoh benar:**

```
[conversation] Global search typo tolerance fix
[billing] Pay Invoice — QRIS & e-wallet gagal load di modal
[export] Phase-A advance export — Row-Level Collections + Zero-Impact Sync
[release] Align repo & create branch v2.8.3
```

**Contoh salah:**

```
Global Search Suggestion - typo tolerance        → tidak ada slug
[Conversation] ...                               → slug harus lowercase
[conversation & inbox] ...                        → pakai slug, bukan nama kategori
conversation: ...                                 → pakai [bracket], bukan colon
```

### Prinsip pemilihan slug

**Objek menentukan kategori, bukan jenis aktivitas.** `ops` adalah last-resort, bukan default untuk semua "kerjaan".

- Bug fix pada modul Conversation → `[conversation]`, bukan `[stab]` (kecuali incident/RCA produksi — lihat `stab`).
- Research/meeting tentang channel WhatsApp → `[channels]`, bukan `[ops]`.
- Meeting/presentasi/BAU umum tanpa objek produk spesifik → `[ops]`.

---

## Daftar Slug (18 — parity dengan roadmap)

### Primary (14)

| slug | Kategori |
|---|---|
| `superadmin` | SuperAdmin Global Company Access |
| `export` | Advanced Offline Export Suite |
| `release` | Release Engineering |
| `sales` | Sales Module & Leads |
| `conversation` | Conversation & Inbox Experience |
| `ticket` | Ticketing & Post-Sales Flow |
| `channels` | Channel Expansion & WhatsApp Web |
| `broadcast` | Broadcast & Anti-Spam Engine |
| `analytics` | Analytics & Reporting |
| `ai` | AI & Automation |
| `notification` | Notification Service |
| `widget` | Widget Platform |
| `setting` | Settings & Onboarding |
| `growth` | Growth, GTM & Demo Readiness |

### Supporting (4)

| slug | Kategori |
|---|---|
| `infra` | Infra, Performance & Security |
| `billing` | Billing, Subscription & Fraud |
| `stab` | Production Stabilization (incidents & bugfix) |
| `ops` | Ops, QA & BAU (last-resort) |

> Tambah/edit/hapus slug hanya lewat validasi ke `roadmap-milestone-categories.md`. Slug tidak pernah berubah saat rename kategori (task override tetap valid).

---

## Auto-suggest (bukan auto-decide)

`suggestCategory(title, desc)` di `ui-roadmap.js` memberi **saran** slug via keyword ordered-rules. Gunakan sebagai starting point, **bukan keputusan final**:

- Engine bersifat ordered — keyword rule yang lebih atas menang. Contoh nyata: title "Global Search Suggestion - No toast when release relation label..." akan di-suggest `[release]` (keyword `release`) padahal objek sebenarnya `conversation`. **Penulis/reviewer wajib koreksi ke objek yang benar.**
- Jika suggest = `ops` tapi task sebenarnya menyentuh objek produk → override ke slug objek.
- Keyword baru yang sering salah-klasifikasi → tambahkan/urut-ulang di `RM_CAT_RULES` (`ui-roadmap.js`) agar engine makin akurat.

---

## Existing WP — suggest edit

WP lama boleh (tidak wajib) disarankan untuk rename agar berprefix slug.

**Alur suggest-edit:**

1. Tarik WP target (`list_work_packages` filter version/subject, metadata saja).
2. Jalankan `suggestCategory` → slug kandidat; koreksi manual ke objek yang benar.
3. Susun title baru `[<slug>] <title lama dirapikan>` — **pertahankan makna; jangan buang info**. Bersihkan noise markdown (`**`, dash ganda) secukupnya.
4. Sajikan sebagai **daftar saran** (WP id · title lama → title baru) ke user untuk approval.
5. Apply hanya setelah approval: `update_work_package(id=<id>, subject="[slug] ...")`. **Jangan auto-rename massal tanpa konfirmasi** (governance: non-bypassable).

---

## Checklist sebelum create / rename WP

- [ ] Title diawali `[<slug>]` dengan slug lowercase dari vocab 18 kategori.
- [ ] Slug dipilih berdasarkan **objek**, bukan jenis aktivitas; `ops` benar-benar last-resort.
- [ ] Hasil `suggestCategory` dicek, bukan diterima mentah.
- [ ] Deskripsi ringkas, objek-sentris, tidak membuang informasi dari title lama (saat rename).
- [ ] Slug di luar vocab? Tambahkan dulu ke `roadmap-milestone-categories.md` + `ui-roadmap.js`, baru dipakai.
