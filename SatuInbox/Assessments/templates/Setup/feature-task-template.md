# Feature / Task Template — OpenProject Work Package

> Template untuk membuat **Feature / Task** di OpenProject project `satuinbox` (ID 7).
> Dipakai **setelah PRD/analisa request selesai** → saat menurunkan requirement jadi ticket OP yang mudah dibaca developer & QA.
> Pola body diturunkan dari WP Feature nyata SatuInbox (mis. #4521–4523 untuk feature request, #4446/#3973 untuk engineering besar).
>
> **Cara pakai:**
> 1. Pastikan **upstream sudah ada** — Change Intake Brief / PRD / Assessment Report. Ticket = turunan, bukan tempat analisa pertama kali.
> 2. Pilih **profil body** sesuai ukuran feature (lihat bawah): **A. Feature Request (ringkas)** atau **B. Engineering Feature (kompleks)**.
> 3. Isi **OpenProject Field Mapping** → create WP.
> 4. Create via MCP `create_work_package` atau UI. Table pakai markdown GFM; OP render ke `op-uc-table`.
>
> Section bertanda **(Optional)** boleh dihapus kalau tidak relevan. Section lain wajib untuk profil terkait.

---

## Kapan pakai profil yang mana

| Profil | Pakai saat | Section inti |
|---|---|---|
| **A. Feature Request** | Request user / enhancement UI/UX, scope jelas & kecil, 1 domain | Current Behavior · Expected Behavior · Acceptance Criteria · Notes |
| **B. Engineering Feature** | Feature besar/lintas-service, ada arsitektur/skema/perf, butuh scope in/out + effort | Buat apa · Scope · Current state · Regression safety · Effort · Ref PRD |

> Ragu → pakai A. Naikkan ke B hanya kalau ada: perubahan skema/DB, lintas microservice, risiko perf, atau effort > ~3 hari.

---

## OpenProject Field Mapping

| Field | Value | Catatan |
|---|---|---|
| **Project** | SatuInbox (ID 7) | tetap |
| **Type** | Feature (ID 4) *atau* Task (ID 1) | Feature = menambah kapabilitas produk; Task = pekerjaan teknis/BAU |
| **Subject** | `[<slug>] <deskripsi ringkas>` | **WAJIB** ikut `Rules/formats/satuinbox-op-task-title.md` — slug lowercase dalam bracket, mis. `[conversation] Jump to mentioned bubble in group` |
| **Priority** | Low (7) / Normal (8) / High (9) / Urgent (10) | sesuai urgensi bisnis dari PRD |
| **Status** | New (1) | alur: New → Confirmed/Scheduled → In progress (7) → Developed (8) → In testing (9) → Tested (10) → Closed (12) |
| **Version** | `prod-x.y.z` | rilis target dari roadmap |
| **Assignee** | engineer / kosong | diisi saat planning |
| **Start / Due date** | dari roadmap schedule | kalau sudah terjadwal |
| **Estimated time** | jam (ISO 8601, mis. `PT16H`) | prefer hour-based, selaras OP |

> **ROADMAP-META (profil B, opsional tapi disarankan):** taruh di baris paling atas description untuk dibaca engine roadmap:
> ```
> <!-- ROADMAP-META:START -->
> Impact/Effort/Testing: M / L / M
> <!-- ROADMAP-META:END -->
> ```
> Skala tiap dimensi: `L` / `M` / `H`.

---

## Profil A — Feature Request (body ringkas untuk `description.raw`)

```markdown
## Current Behavior

<perilaku sekarang — apa yang terjadi hari ini & kenapa jadi masalah/kurang. Sertakan referensi screenshot kalau ada: https://...>

## Expected Behavior

<perilaku yang diinginkan — apa yang user harapkan, deskriptif tapi tidak men-dikte implementasi.>

## Acceptance Criteria

- <kriteria 1 — terukur/terverifikasi>
- <kriteria 2>
- <kondisi batas / negative case — mis. "jika tidak ada X, perilaku lama tetap">
- <scope konsistensi — mis. "berlaku untuk grup & personal chat">

## Notes

<konteks tambahan: asal request, referensi PRD/ticket terkait, dependency, out-of-scope singkat.>
```

---

## Profil B — Engineering Feature (body untuk `description.raw`)

```markdown
<!-- ROADMAP-META:START -->
Impact/Effort/Testing: <L|M|H> / <L|M|H> / <L|M|H>
<!-- ROADMAP-META:END -->

## Buat apa

<1–2 paragraf: tujuan bisnis + kebutuhan inti. Kalau scope hasil keputusan PM/code-audit, sebut tanggal & keputusannya.>

## Scope (yang dibangun)

1. <item konkret — endpoint/komponen/service + perilaku>
2. <item konkret>
3. <item konkret>

<untuk breakdown komponen + estimasi, pakai tabel:>

| # | Komponen | Service | Est |
|---|---|---|---|
| 1 | `<file/komponen>` | `<service>` | `<Nd / Nh>` |

## Out of Scope

- <yang eksplisit TIDAK dikerjakan — cegah scope creep>

## Current State (code-verified)

- <kondisi aktual sekarang di code: apa yang sudah ada, apa yang belum. Sebut file:line kalau sudah diverifikasi.>

## Regression Safety

<dampak ke service/alur existing. Zero-tolerance perf: jelaskan kenapa aman (read-only / additive / tidak menyentuh pipeline X). Kalau ada schema change → sebut migration/backfill.>

## Acceptance Criteria

- <kriteria fungsional terukur>
- <kriteria non-functional: perf, batas, rate limit>

## Dependencies & Open Questions _(Optional)_

- **Dependency:** <PRD/ticket/service lain>
- [ ] <open question / spike yang perlu dijawab sebelum/saat dev>

## Effort & Reference

**<Nd dev + Nd QA>.** **Ref:** `Assessments/<domain>/<feature-slug>/<file>.md` (PRD/breakdown source).
```

---

## Checklist sebelum submit

- [ ] Upstream (Change Intake Brief / PRD / Assessment) sudah ada dan direferensikan
- [ ] Subject ikut format `[<slug>] <deskripsi>` (`Rules/formats/satuinbox-op-task-title.md`)
- [ ] Type benar: Feature (kapabilitas) vs Task (teknis/BAU)
- [ ] Acceptance Criteria terukur & mencakup negative/boundary case
- [ ] Scope in **dan** out jelas (profil B wajib Out of Scope)
- [ ] Regression safety ditulis kalau menyentuh alur/service existing (profil B)
- [ ] Priority & Version selaras roadmap
- [ ] Estimasi hour-based kalau sudah dihitung
