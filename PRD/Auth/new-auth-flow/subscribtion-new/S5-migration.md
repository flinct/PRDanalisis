# Sub-PRD S5 — Migration (Ganti Total: Remap / Grandfather Existing Subscriber)

> **Phase:** S5 dari 6 | **Mode:** Standard | **Prioritas:** HIGH (prasyarat rilis)
> **Owner:** PM: Dany Christian | **Eng Lead:** Naftal Yunior
> **Path:** `PRD/Auth/new-auth-flow/subscribtion-new/S5-migration.md`
> **Version:** `v0.1` (Draft — PRE-BRIEF) | **Tanggal:** 2026-10-29
> **Source:** `PRD-subscription-redesign.md` §10 (FR-500) · assessment v1.1 §4 (migrasi WAJIB)
> **Depend:** S1 (paket baru target) + S2 (grandfather via Custom snapshot)

---

## ⚠️ Governance Notice
PRE-BRIEF. Money path. **GANTI TOTAL → migrasi = prasyarat rilis, bukan opsional.** Protected: jangan putus akses tenant aktif.

## 0. Ringkasan
Paket lama di-deprecate total → **semua** existing subscriber harus pindah ke paket baru (0 tersisa di paket lama). Dua strategi: **remap** (mapping tabel paket lama → tier baru terdekat) atau **grandfather** (snapshot paket lama jadi Custom per-company via S2, untuk yang tak cocok tier baru). Over-quota pasca-migrasi di-reconcile.

---

## 1. Tujuan & Non-Tujuan
**Tujuan:** remap/grandfather semua subscriber; no putus akses; reconcile over-quota; dry-run + reversible.
**Non-tujuan:** definisi paket baru (S1), model Custom (S2), lifecycle (S3).

---

## 2. Strategi Migrasi

| Jalur | Kapan | Mekanisme |
|---|---|---|
| **Remap** | paket lama punya padanan tier baru | mapping tabel → set `packageId` baru |
| **Grandfather** | tak cocok tier baru (quota/fitur beda jauh) | snapshot paket lama → record **Custom per-company** (reuse S2 FR-201) |
| **Reconcile over-quota** | existing resource > quota tier baru (mis. channel) | grace untuk kurangi, ATAU grandfather quota (kebijakan A-4) |

---

## 3. Functional Requirements

| ID | Requirement |
|---|---|
| FR-501 | Migrasi MUST memindah **semua** existing subscriber dari paket lama → paket baru (0 tersisa). |
| FR-502 | Mapping default paket lama → tier baru terdekat (tabel mapping = A-4, ASSUMED). |
| FR-503 | Subscriber tak cocok tier baru MUST di-grandfather sebagai Custom snapshot per-company (reuse S2). |
| FR-504 | Migrasi MUST NOT memutus akses tenant aktif (remap tanpa lock/downgrade mendadak). |
| FR-505 | Over-quota pasca-migrasi MUST di-reconcile sesuai kebijakan (grace kurangi / grandfather quota). |
| FR-506 | Migrasi MUST dry-run + reversible (backup state subscription) sebelum eksekusi produksi. |

---

## 4. Acceptance Criteria
- **AC-1** Setelah migrasi: query subscriber di paket lama (`isActive:false`) → **0**.
- **AC-2** Subscriber paket lama X → ter-remap ke tier baru terdekat sesuai mapping; akses tidak terputus (sebelum=sesudah tetap bisa login & pakai fitur).
- **AC-3** Subscriber dengan quota custom (tak cocok tier) → punya record Custom snapshot (`isCustom:true`, `ownerCompanyId`).
- **AC-4** Subscriber dengan 5 channel di tier baru maks 2 → reconcile sesuai kebijakan (tidak langsung putus 3 channel tanpa grace).
- **AC-5** Dry-run menghasilkan report (siapa remap, siapa grandfather, siapa over-quota) tanpa mutasi.
- **AC-6** Rollback mengembalikan state subscription dari backup bila migrasi gagal.

---

## 5. Data & Validation
- Mapping tabel paket lama → tier baru (A-4).
- Backup collection subscription sebelum eksekusi (FR-506).
- Deteksi over-quota: bandingkan resource aktual vs quota tier baru.

## 6. Permission / RBAC
Migrasi = operasi internal (SuperAdmin/ops script), bukan user. Audit wajib.

## 7. Dependency
**IN:** S1 (paket baru + mapping target), S2 (Custom snapshot untuk grandfather). S4 money-path idealnya solid dulu (migrasi menyentuh billing state).
**OUT:** — (terminal; setelah S5, katalog lama benar-benar mati).

## 8. Impact Area
- payment-service (subscription remap, proration re-check), channel/agent quota reconcile.
- **Risk tertinggi:** salah remap = subscriber over/under quota massal → **wajib dry-run + reversible** (FR-506). Protected behavior: no putus akses (FR-504).

## 9. Open Questions
| ID | Pertanyaan | Default |
|---|---|---|
| A-4 | Kebijakan migrasi (remap/grandfather/forced re-pick) + reconcile over-quota | remap + grandfather via Custom (blocker) |

## 10. Traceability
FR-501..506 ← induk §10 ← assessment v1.1 §4. Grandfather reuse S2 FR-201.
