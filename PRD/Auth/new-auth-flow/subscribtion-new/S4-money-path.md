# Sub-PRD S4 — Money-Path Hardening (F-01 / F-02 / F-12)

> **Phase:** S4 dari 6 | **Mode:** Standard | **Prioritas:** **P0 (parallel-safe)**
> **Owner:** PM: Dany Christian | **Eng Lead:** Naftal Yunior
> **Path:** `PRD/Auth/new-auth-flow/subscribtion-new/S4-money-path.md`
> **Version:** `v0.3` (Draft — PRE-FREEZE) | **Previous:** v0.2 | **Tanggal:** 2026-11-19 (MUV overage Rp 200.000/1000 MUV — Brief v1.2)
> **Source:** `PRD-subscription-redesign.md` §9 (FR-400) · findings F-01 (race token), F-02 (double-credit = AUTH-12), F-12 (HMAC), F-15 (delivered status)
> **Evidence:** BE `v2.7.0` — F-02 **code-verified** `wallet.service.ts:459-498`; F-01 dari spesifikasi broadcast costing.
> **Depend:** — (parallel-safe, bug uang aktif; tak nunggu S1)

---

## ⚠️ Governance Notice
PRE-BRIEF. **P0 money path — bug aktif di produksi.** Bisa jalan paralel sebagai bug-fix tanpa nunggu brief penuh. Regresi billing wajib.

## 0. Ringkasan
Dua bug jalur uang aktif: **F-01** race check-saldo-vs-deduct broadcast (saldo bisa negatif / pesan terkirim tanpa bayar), **F-02** topup webhook double-credit (replay webhook = kredit dobel, code-verified). Plus **F-12** webhook static-secret (pemalsuan). Ketiganya diperparah satu sama lain. **Tambahan 2026-11-04:** MUV overage (Rp 200/visitor di atas kuota) = jalur uang baru, model **post-paid arrears** (line-item invoice periode berikut) — idempotent + non-negatif, terpisah dari broadcast Rp 100/pesan.

---

## 1. Tujuan & Non-Tujuan
**Tujuan:** invariant saldo ≥ 0; topup idempotent; webhook authenticated (HMAC); definisi deduct per-channel.
**Non-tujuan:** katalog (S1), lifecycle (S3) — S4 murni hardening jalur uang existing.

---

## 2. Functional Requirements

| ID | Requirement | Finding |
|---|---|---|
| FR-401 | Broadcast token MUST **reserve-then-deduct**: reserve estimasi saat approve → deduct aktual on-delivery → release sisa. Atomic + idempotency key per pesan. Saldo MUST NOT < 0. | F-01 |
| FR-402 | Topup webhook MUST idempotent: cek state sebelum credit; `Paid` yang sudah diproses → return sukses tanpa `$inc`. | F-02 (=AUTH-12) |
| FR-403 | Payment webhook MUST HMAC signature + replay protection (timestamp), bukan static-secret; rotasi secret. | F-12 |
| FR-404 | Definisi "delivered" pemicu deduct MUST tabel per-channel (WA Web / WA API / Email terminal status). | F-15 |
| FR-405 | **MUV overage billing (post-paid arrears)** — charge Rp 200 × (MUV − kuota) MUST dihitung di akhir periode dan masuk **invoice periode berikut** sebagai line-item (model arrears, BUKAN deduct wallet). MUST idempotent + guard non-negatif (overage < 0 → 0). MUV counter = entity terpisah dari broadcast. | MUV (Brief 2026-11-04) |

---

## 3. Acceptance Criteria
- **AC-1** 2 broadcast estimasi 200 dengan saldo 200 dikirim bersamaan → total deduct tak pernah buat saldo < 0; tiap pesan delivered tercatat **exactly-once**. (F-01)
- **AC-2** Replay webhook topup `Paid` yang sama 2× → saldo naik **tepat sekali**. (F-02)
- **AC-3** Webhook dengan signature salah / replay di luar window → **ditolak**, no mutasi wallet. (F-12)
- **AC-4** Pesan stuck di "sent" tanpa delivery receipt (per channel) → perilaku deduct sesuai tabel FR-404. (F-15)
- **AC-5** Broadcast di-approve tapi gagal kirim → reserve di-release (tak ada deduct hantu).
- **AC-6 (MUV arrears)** Akhir periode, tenant Pro MUV 520 (kuota 500) → line-item overage 20 × Rp 200 muncul di **invoice periode berikut**, dihitung **tepat sekali** (idempotent), tidak memotong wallet broadcast.
- **AC-7 (MUV guard)** MUV ≤ kuota → tidak ada line-item overage (overage 0, non-negatif).

---

## 4. Data & Validation
- Token ledger: operasi reserve/deduct/release atomic + idempotency key per pesan.
- Webhook: unique constraint per event id (F-02); HMAC verify (F-12).
- Tabel `channel → terminal status yang deduct` (F-404).

## 5. Permission / RBAC
Internal (system/webhook) — tak ada aksi user langsung. Guard = signature webhook.

## 6. Dependency
**IN:** wallet-service, broadcast costing, gateway webhook (semua existing). Tak depend S1.
**OUT:** S3 (lifecycle), S5 (migrasi) lebih aman setelah money-path solid. Auth **P4** (AUTH-12 = FR-402, prasyarat subscribe money-safe).

## 7. Impact Area
- wallet-service (`wallet.service.ts`), broadcast module, gateway webhook handler.
- **HIGH money path** — regresi billing wajib. Reserve-then-deduct = perubahan hot-path broadcast send → hati-hati perf (NFR-001/002).

## 8. Open Questions
| ID | Pertanyaan | Default |
|---|---|---|
| OQ-1 | Deduct on-delivery > saldo (F-01) | reserve saat approve cegah over-draw; blokir bila reserve gagal |
| — | HMAC secret rotation mechanism | TBD Eng Lead |

## 9. Traceability
FR-401..404 ← induk §9 ← F-01/F-02/F-12/F-15. FR-402 = AUTH-12 (auth P4 money safety).
