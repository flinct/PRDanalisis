# Sub-PRD S5 — Migration (Ganti Total: Remap / Grandfather Existing Subscriber)

> **Phase:** S5 dari 6 | **Mode:** Standard | **Prioritas:** HIGH (prasyarat rilis)  
> **Owner:** PM: Dany Christian | **Eng Lead:** Naftal Yunior  
> **Path:** `PRD/Auth/new-auth-flow/subscribtion-new/S5-migration.md`  
> **Version:** `v0.4` (Draft — PRE-BRIEF) | **Tanggal:** 2026-11-09  
> **Changelog:** v0.4 (2026-11-09) — Sync TRD→PRD: OQ-S5-2/OQ-A4 RESOLVED (PM 2026-11-09): grace 14 hari, block identik suspended/D-P5-1, manual invoice SUPER_ADMIN, audit record. v0.3 (2026-11-06) — LOCKED PM: tidak ada downgrade package, upgrade only. FR-504 frasa "downgrade mendadak" dihapus (tidak ada downgrade). v0.2 (2026-11-06) — PM: OQ-17 (= A-4) RESOLVED — LOCKED remap + grandfather; tag ASSUMED dihapus  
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
| **Reconcile over-quota** | existing resource > quota tier baru (mis. channel) | grace 14 hari untuk kurangi → bila tetap over: block = `suspended` + manual invoice (OQ-S5-2 / OQ-A4, PM 2026-11-09; lihat FR-505) |

---

## 3. Functional Requirements

| ID | Requirement |
|---|---|
| FR-501 | Migrasi MUST memindah **semua** existing subscriber dari paket lama → paket baru (0 tersisa). |
| FR-502 | Mapping default paket lama → tier baru terdekat (tabel mapping = A-4). |
| FR-503 | Subscriber tak cocok tier baru MUST di-grandfather sebagai Custom snapshot per-company (reuse S2). |
| FR-504 | Migrasi MUST NOT memutus akses tenant aktif (remap tanpa lock mendadak). |
| FR-505 | Over-quota pasca-migrasi MUST di-reconcile: grace **14 hari** (`payment.dunning.graceDays`), notice H-3 & H-0; bila saat grace berakhir masih over quota → block identik `suspended` / D-P5-1 (owner ke `/settings/subscriptions/*`, member force-logout). Excess dicharge manual di luar app sebagai invoice normal yang di-inject **SUPER_ADMIN** + audit record. Invoice belum dibayar ikut invoice baru saat resubscribe (owner diberi tahu). Voucher tidak mengurangi. (OQ-S5-2 / OQ-A4 RESOLVED, PM 2026-11-09.) |
| FR-506 | Migrasi MUST dry-run + reversible (backup state subscription) sebelum eksekusi produksi. |

---

## 4. Acceptance Criteria

- **AC-1** Setelah migrasi: query subscriber di paket lama (`isActive:false`) → **0**.
- **AC-2** Subscriber paket lama X → ter-remap ke tier baru terdekat sesuai mapping; akses tidak terputus (sebelum=sesudah tetap bisa login & pakai fitur).
- **AC-3** Subscriber dengan quota custom (tak cocok tier) → punya record Custom snapshot (`isCustom:true`, `ownerCompanyId`).
- **AC-4** Subscriber dengan 5 channel di tier baru maks 2 → grace 14 hari (notice H-3/H-0), tidak langsung putus 3 channel. Bila saat grace berakhir masih over quota → block identik `suspended` (D-P5-1) + excess ditagih via invoice manual (SUPER_ADMIN, audit record) (FR-505).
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
| A-4 | Kebijakan migrasi (remap/grandfather/forced re-pick) + reconcile over-quota | ~~ASSUMED~~ **RESOLVED — LOCKED remap + grandfather via Custom (PM 2026-11-06, = OQ-17).** |
| ~~OQ-S5-2 / OQ-A4~~ **RESOLVED** | Reconcile over-quota pasca-migrasi | **CLOSED (PM 2026-11-09):** grace **14 hari** (`payment.dunning.graceDays`); notice H-3 dan H-0; saat expiry tetap over quota → block identik `suspended` / D-P5-1 (owner ke /settings/subscriptions/*, member force-logout). Excess dicharge **manual di luar app**, dicatat sebagai invoice normal yang di-inject oleh **SUPER_ADMIN** (bukan Sales) + **audit record** (who, when, amount, tenant, period; preseden `subscription_addon_audit`, [REV F-11]). Saat resubscribe, invoice belum bayar **dimasukkan** ke invoice baru + owner diberi tahu. **Voucher tidak mengurangi arrears** (OQ-S6-5). TRD §7.4. |

## 10. Traceability

FR-501..506 ← induk §10 ← assessment v1.1 §4. Grandfather reuse S2 FR-201.
