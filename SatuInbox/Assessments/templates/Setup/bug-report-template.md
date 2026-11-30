# Bug Report Template — OpenProject Work Package

> Template untuk membuat **Bug** di OpenProject project `satuinbox` (ID 7).
> Struktur mengikuti pola kanonik WP #3006 (Global Search — no toast on release relation label).
>
> **Cara pakai:**
> 1. **Fase 0 — Analisa dulu** (lihat bawah) → kumpulkan observasi + cek code/kondisi app sebelum menulis apa pun.
> 2. Isi **OpenProject Field Mapping** → dipakai saat create WP (type/priority/version, dll).
> 3. Isi **Description body** (section `# 🐞 Bug Report` ke bawah) → jadi `description.raw` (markdown mentah) WP.
> 4. Create via MCP `create_work_package` atau UI. Table pakai markdown GFM; OP akan render ke `op-uc-table`.
>
> Section bertanda **(Optional)** boleh dihapus kalau tidak relevan. Section lain wajib.

---

## Fase 0 — Analisa (WAJIB sebelum menulis description)

> Tujuan: description yang jelas dan akurat lahir dari analisa, bukan tebakan. Lakukan ini **dulu**, baru tulis body.
> Output fase ini mengisi langsung section **Initial Observation**, **Possible Root Cause**, dan **Recommendation** di body.

**Langkah:**

1. **Reproduksi & amati** — jalankan ulang bug, catat state awal, aksi pemicu, dan hasil yang terlihat. Kumpulkan evidence (screenshot/video/jam.dev) sekarang.
2. **Tentukan scope** — domain/platform mana saja terdampak? (Conversation/Ticket, Web/Mobile/API). Tandai yang belum terverifikasi dengan `(to be verified)`.
3. **Cek code / kondisi app sekarang** — telusuri komponen/hook/service/endpoint terkait di repo (FE: `omnichannel-satuinbox-fe`, BE: monorepo Nx). Catat **nama file + perilaku aktual** (mis. field mana yang jadi sumber data, mutation apa yang jalan saat aksi). Ini yang membedakan observasi fakta dari asumsi.
4. **Cek dokumentasi** — apakah perilaku yang benar ada di PRD/Figma? Catat kalau ada **gap** (fitur belum didokumentasikan / belum masuk scope rilis).
5. **Rumuskan hipotesa** — dari fakta code, susun 1–3 dugaan penyebab. Tandai eksplisit sebagai **hipotesa, perlu verifikasi** — bukan kesimpulan final.
6. **Putuskan klasifikasi** — Bug (perilaku salah pada fitur yang sudah seharusnya jalan) vs Unfinished Feature / Requirement Gap (belum ada implementasi/endpoint). Kalau ragu → tulis di Additional Notes + minta konfirmasi PM.

**Pemisahan fakta vs dugaan:**

| Section body | Isi | Aturan |
|---|---|---|
| **Initial Observation** | Fakta terverifikasi — apa yang benar-benar terjadi + temuan code (file + perilaku) | Hanya yang sudah dicek. Jangan ada kesimpulan. |
| **Possible Root Cause** | Hipotesa penyebab | Selalu tandai sebagai dugaan. |
| **Recommendation** | Perbaikan + langkah verifikasi | Boleh termasuk "verifikasi endpoint X ada/tidak". |

---

## OpenProject Field Mapping

| Field | Value | Catatan |
|---|---|---|
| **Project** | SatuInbox (ID 7) | tetap |
| **Type** | Bug (ID 7) | tetap untuk bug report |
| **Subject** | `<Modul> - <ringkasan 1 baris masalah>` | contoh: `Global Search Suggestion - No toast message when release relation label` |
| **Priority** | Low (7) / Normal (8) / High (9) / Urgent (10) | selaras dengan Severity di body |
| **Status** | New (1) saat lapor | alur bug: New → Investigating (22) / Reproducing (25) → In progress (7) → Developed (8) → In testing (9) → Tested (10) / Test failed (11) → Closed (12) |
| **Version** | `prod-x.y.z` / `dev-vN` | versi tempat bug ditemukan |
| **Author** | pelapor | otomatis |
| **Assignee** | kosong saat lapor | diisi saat ditriase |
| **Attachment** | screenshot / evidence | upload ke WP |

> **Severity ↔ Priority mapping (saran):**
> Urgent = blocker/data loss/prod down · High = fungsi utama rusak, tanpa workaround · Normal = fungsi rusak dgn workaround · Low = kosmetik/feedback gap/visibility.

---

## Description body (markdown mentah untuk `description.raw`)

```markdown
# 🐞 Bug Report

## Summary

<2–4 kalimat: apa yang terjadi, di mana, dan kenapa itu masalah. Sebutkan konfirmasi PM/stakeholder kalau ada. Jangan masukkan langkah reproduksi di sini.>

## Environment

| Field | Value |
|---|---|
| Environment | DEV (dev-v2) / STAGING / PROD |
| Module | <modul/area, mis. Global Search — Conversation & Ticket> |
| Feature | <fitur spesifik, mis. System Relation Labels — "Lepas Label Relasi" Action> |
| Platform | Web / Mobile / API |
| Browser | Chrome / Firefox / Safari (+ versi kalau relevan) |
| Version | <prod-x.y.z / dev-vN> |

## Steps to Reproduce

1. <langkah 1 — mulai dari state awal yang jelas>
2. <langkah 2>
3. <langkah 3>
4. <aksi yang memicu bug>
5. <observasi: apa yang dilihat setelah aksi>

## Actual Result

- <apa yang benar-benar terjadi — perilaku salah>
- <efek samping / tidak ada feedback / error yang muncul>

## Expected Result

- <apa yang seharusnya terjadi — perilaku benar>
- <mengacu ke PRD/Figma/konfirmasi PM kalau ada>

## Impact

| Area | Description |
|---|---|
| User Impact | <dampak ke pengguna akhir> |
| Business Impact | <dampak ke bisnis/trust/operasional> |
| Severity | **Low / Normal / High / Urgent** — <alasan singkat> |

## Evidence

| Type | Link |
|---|---|
| Jam.dev | <url> |
| Screenshot | <url attachment / link> |
| Video | <url> |

## Initial Observation

> Isi dari hasil **Fase 0**. Fakta terverifikasi saja — pisahkan dari hipotesa.

- <apa yang benar-benar terjadi saat diamati — perilaku konkret>
- <temuan code: nama file/komponen/hook + perilaku aktual, mis. "badge dari field X di `File.tsx`; aksi Y memanggil mutation Z">
- <scope: domain/platform mana saja yang terdampak `(to be verified)` kalau belum dicek>
- <catatan gap PRD/dokumentasi kalau ada>

## Possible Root Cause _(Optional)_

Possible affected areas:

- <FE/BE/area komponen>
- <komponen/handler spesifik yang dicurigai>

<1 paragraf hipotesis root cause — tandai sebagai dugaan, bukan fakta.>

## Recommendation _(Optional)_

1. <perbaikan konkret 1>
2. <perbaikan konkret 2>
3. <konsistensi antar domain / update PRD supaya traceable>

## Additional Notes

- **Related PRD/Ticket**: #<id> — <judul>
- **PM Confirmation**: <isi kalau ada konfirmasi PM>
- **PRD Gap**: <isi kalau ada gap dokumentasi>
- **Consistency Reference**: <pola/flow lain yang jadi acuan>
- **Domain**: <domain terdampak — verify during fix>
```

---

## Checklist sebelum submit

- [ ] Subject format `<Modul> - <masalah>` dan ringkas (≤ ~100 char)
- [ ] Severity di body konsisten dengan Priority WP
- [ ] Steps to Reproduce bisa diikuti dari state awal yang bersih
- [ ] Actual vs Expected jelas terpisah
- [ ] Minimal 1 evidence (screenshot/video/jam.dev) terlampir
- [ ] Related PRD/Ticket di-link kalau ada
- [ ] Version (tempat bug ditemukan) terisi
