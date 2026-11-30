# 2026-11-24 — Sales PRD: Resolusi 2 Divergensi PRD↔UAT (sesuai prototype)

**Tipe tugas:** Requirements review / decision resolution (PRD + UAT alignment)
**Rules:** `Rules/core/task-router.md`, `Rules/core/analysis-and-risk.md`, `Rules/core/requirements.md`, `Rules/core/artifact-governance.md`

## Objective
Menyelesaikan dua divergensi yang direkam sebagai OPEN PM items antara PRD Sales Module dengan UAT prototype, dengan keputusan PM: **"buat sesuai prototype aja"**.

## Divergensi & Keputusan

| ID | Divergensi | Keputusan (sesuai prototype) |
|----|-----------|------------------------------|
| DIV-01 | FR-11 (far jump diizinkan via forward map) vs UAT-13 ("hanya next stage; lompat jauh diblok") | **Far jump diizinkan.** FR-11 diklarifikasi; expected UAT-13 dikoreksi. |
| DIV-02 | FR-13+OQ-01 (request→Spv/Admin approval) vs UAT-15 ("terminal terkunci, tidak bisa balik") | **Terminal lock penuh di v1, tanpa request path.** FR-13 & OQ-01 di-amend; request+approval+audit flow pindah seluruhnya ke v1.1. UAT-15 berdiri. |

## Material Evidence
- Prototype `sales-clone-standalone.html` (`getForwardMap()`): forward map = `stages.slice(i+1)` → semua stage non-terminal berikutnya ditawarkan = far jump diizinkan (memihak FR-11/UAT-13-revisi).
- Prototype `openTransition()`: backward options dirender `tp-option locked` tanpa onclick = tidak ada mekanisme request (memihak UAT-15; FR-13 lama melebih-lebih prototype).
- UAT belum pernah dieksekusi (kolom Pass/Fail kosong) — koreksi expected aman untuk traceability.

## Changed Artifacts
| File | Perubahan |
|------|-----------|
| `PRD/Sales/PRD - Sales Module New (Prospek Pipeline + Visit).md` | v1.2→v1.3: FR-11 clarified, FR-13 amended (v1 = full lock), OQ-01 amended, role table backward row → v1.1, §12 change summary, header UAT revision note |
| `PRD/Sales/versions/PRD - Sales Module v1.2.md` | Archived (snapshot sebelum perubahan) |
| `prototypes/satuinbox-prototype/uat/uat-prototype-sales.md` | Revision v1.1: UAT-13 expected dikoreksi (far jump diizinkan); header revision note |
| `Assessments/sales/sales-module-v2/sales-module-v2-change-intake-brief.md` | OQ-01 amended di §7; change log row 2026-11-24 |

## Open Items
- None blocking. P1.1 backlog tetap: backward-transition request+approval flow + audit (sekarang satu paket di v1.1).

## Next Action
PRD v1.3 siap untuk Reviewer Gate / PM sign-off bila diperlukan sebelum freeze.
