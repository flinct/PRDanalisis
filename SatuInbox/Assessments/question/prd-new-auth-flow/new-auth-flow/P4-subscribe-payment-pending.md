# PRD Lite — P4 Subscribe (Pilih Paket → Widget APIBayar → Pending → Aktif)

> **PRD Mode:** Lite | **Phase:** P4 dari 7  
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior  
> **Artifact Path:** `PRD/Auth/new-auth-flow/P4-subscribe-payment-pending.md`  
> **Version:** `v0.5` (Draft — PRE-FREEZE) | **Previous:** v0.4  
> **Changelog:** v0.5 (2026-11-09) — Sync TRD→PRD: route `/settings/subscriptions/*` (OQ-6); R4-1 target `totalDays` = full paid span (OQ-NEW-A14 residual); fresh start tidak hapus utang (PM 2026-11-09). v0.4 (2026-11-06) — LOCKED PM: tidak ada downgrade package — upgrade only. R4-3 (downgrade delayed) DIHAPUS (ID dipertahankan sebagai ~~R4-3~~); mesin subscribe = proration/upgrade/renewal. Regression & OQ-P4-3 disesuaikan. Guard `LOWER_PACKAGE_NOT_ALLOWED` (R4-5) tetap. v0.3 (2026-11-06) — PM: OQ-P4-3 & OQ-P4-4 RESOLVED (LOCKED). OQ-P4-1 vendor tetap OPEN; fallback locked (P4-N3 TTL), vendor unconfirmed  
> **Source:** `register-flow-new-design.md` §8 (8.0-8.6) · `auth-subscription-new-flow-phase-review.md` §5, §14 · `auth-subscription-impact-blast-radius.md` §1 P4, §6.2  
> **Sumber kanonik paket/lifecycle:** `subscribtion-new/PRD-subscription-redesign.md` (paket baru 3 tier + Custom + lifecycle S1/S3/S4) — P4 **mengonsumsi** definisi paket & lifecycle dari sana, tidak mendefinisikan sendiri.  
> **Evidence base:** BE `v2.7.0` `3e2d9bc1`; canvas `QarLx` D4, `JTFiJ` D5, `lYYAQ` W-pending  
> **Tanggal:** 2026-10-29 | **Status:** Draft

---

## ⚠️ Governance Notice

**PRE-BRIEF bypass** (user 2026-10-29). Wajib Gate A + freeze sebelum implementasi.

---

## 0. Ringkasan

P4 = user pilih paket → bayar via **widget APIBayar hosted** → status **Pending** → webhook mengaktifkan. Mesin subscribe (proration/upgrade/renewal) **sudah mature**; gap = **pending-state handling** + 1 bug uang P0.

**Keputusan kunci (locked user 2026-10-29):** metode pembayaran dipilih **DI DALAM widget APIBayar** — SatuInbox tidak build UI metode.

---

## 1. Tujuan & Non-Tujuan

### 1.1 Tujuan

1. Dokumentasikan flow subscribe as-built sebagai requirement.
2. Tutup **pending-state gap**: reconcile (webhook hilang), expiry processor, guard retry, cancel handler.
3. Fix **AUTH-12** (topup double-credit) — money P0.
4. Revisi desain D5 jadi **launcher widget** (bukan daftar metode in-house).
5. Tambah **step add-on offer** setelah pilih paket (P4-N10) + **span-time picker** 1/6/12 bln (P4-N11) + **MUV disclosure** (P4-N12).

### 1.2 Non-Tujuan

- Tidak membangun ulang proration/upgrade/renewal (reuse).
- Tidak membangun payment gateway sendiri (APIBayar).
- Tidak mengubah quota model (reuse).

---

## 2. Requirement

### 2.1 As-Built DIPERTAHANKAN (protected — jangan rusak)

| # | Perilaku | Bukti |
|---|---|---|
| R4-1 | Proration `(remainingDays/totalDaysInMonth) × price` (as-is). **Target (OQ-NEW-A14 residual, PM 2026-11-09):** untuk span 6/12 bulan `totalDays` = **full paid span** (12 bln → ~365 hari), bukan bulan kalender tanggal transaksi — GAP: `calculateProrata` harus menerima span sebagai input (TRD §6.7.1c) | `calculateProrata` |
| R4-2 | **Upgrade**: carry-over quota + cancel old subscription | `subscription.service.ts:707-729` |
| ~~R4-3~~ | ~~**Downgrade**: delayed transition via processor (aktif di endDate lama)~~ — **DIHAPUS 2026-11-06 (LOCKED PM): tidak ada downgrade package.** Kode existing `:687-689` + `downgrade-transition.processor.ts` tidak lagi menjadi perilaku produk yang dilindungi. | `:687-689` + `downgrade-transition.processor.ts` |
| R4-4 | **Renewal**: extend period (`periodStart >= endDate`) | `payment.service.ts:777-788` |
| R4-5 | Tier-order guard (`LOWER_PACKAGE_NOT_ALLOWED`, `SAME_PACKAGE_SHORTER_DURATION`) | `subscription.constant.ts` |
| R4-6 | Quota roll-over type-dependent (CHANNEL/AGENT carry, BROADCAST reset) | `quota-usage.service.ts` |
| R4-7 | Zero-amount bypass (voucher 100% → aktif langsung) | `payment.service.ts:516` |
| R4-8 | Voucher pending dedup | `voucher.service.ts:280` |

### 2.2 Requirement BARU / perubahan

| ID | Requirement | Prioritas | Acceptance |
|---|---|---|---|
| **P4-N1 (AUTH-12/B3)** | **Idempotency guard TOPUP webhook** — `handleTopupWebhook` (`wallet.service.ts:459-508`) **TIDAK cek `status !== Paid` sebelum `updateToken` ($inc murni, `wallet.repository.ts:85`)** → webhook `Paid` 2x = **double-credit**. **CODE-VERIFIED (bug nyata, pinpoint).** Fix: `if (topupTransaction.status === Paid) return;` sebelum update, atau atomic `findOneAndUpdate({status:{$ne:Paid}})`. **Catatan:** billing path (`payment.service.ts:722`) & zero-amount (`:588`) SUDAH idempoten (cek `status !== COMPLETED`) — **hanya topup yang bocor** (asimetri). | **P0** | Webhook `Paid` dikirim 2x → kredit hanya sekali |
| **P4-N2 (CW-1/N8)** | **Status-inquiry/reconcile ke APIBayar** — tombol/polling "cek status" di frame pending yg query transaksi. **Prasyarat: APIBayar punya endpoint inquiry** (OQ). Fallback: TTL-expiry (P4-N3). | P1 | User/webhook-hilang → status bisa direkonsiliasi |
| **P4-N3 (CW-2/N9)** | **Pending-payment expiry processor** — set `Expired` untuk pending lewat TTL, mencakup **billing DAN topup**. **CODE-VERIFIED:** satu-satunya cleanup = `cancelPendingByCompany` (`wallet-transaction.repository.ts:57`) yang **hanya `type: TOPUP`** + **hanya dipicu saat topup baru** (`wallet.service.ts:164`), BUKAN cron by-age. Grep `@Cron` pending-expiry = kosong → **billing pending menggantung selamanya; topup pending bersih hanya saat topup berikutnya.** Butuh processor by-age baru. | P1 | Pending abandoned → auto-expire |
| **P4-N4 (GAP-1/N12)** | **Guard pending di `requestPaymentBill`** — cegah paymentLog Pending menumpuk. **CODE-VERIFIED:** `requestPaymentBill` (`payment.service.ts:500`) langsung `paymentLogRepository.create` status Pending (`:521`) **tanpa cek/cancel pending existing** untuk cycle sama → retry bayar = paymentLog Pending ganda. Fix: reuse atau cancel pending cycle sama sebelum create. | P1 | Retry bayar bill sama → tidak buat paymentLog ganda |
| **P4-N5 (GAP-2/N13)** | **Handler tombol "Batalkan"** frame pending → set transaksi `Cancelled` | P2 | Tombol batalkan berfungsi |
| **P4-N6 (N11)** | **Revisi frame D5 (`JTFiJ`)** jadi **launcher widget APIBayar** (ringkasan paket + CTA), hapus daftar metode in-house | P2 (desain) | D5 tanpa daftar metode; CTA → widget |
| **P4-N7 (S-7)** | **Landing pricing → preselect plan** (plan-intent handoff, BE-stored intent, single-use) | P2 | Klik paket di landing → register → paket ter-highlight |
| **P4-N8 (§6.2)** | **Notification reminder/comeback alignment** — align copy dgn semantik expired baru (P5). **CODE-VERIFIED (sebagian SUDAH ada):** `cancelScheduledReminders` **sudah dipanggil saat payment Paid** (`payment.service.ts:729`) → cancel-on-renew OK. Pipeline lengkap: `SUBSCRIPTION_REMINDER_SCHEDULE/CANCEL` (`reminder-schedule.service.ts:87,107`) + comeback DAY_3/DAY_7 keyed grace-end (`reminder.constant.ts:118-119`). Scope P4-N8 = **align copy** (user di-remind "expired" padahal masih bisa login per G-3), bukan bangun pipeline. | MED | Copy reminder align; renew → cancel reminder (sudah) |
| **P4-N9 (X6)** | **Naming + harga paket — LOCKED (sementara, spec M pen frame `WRIND`):** **Basic** Rp199rb (2 member) · **Pro** Rp699rb (3 member, Rekomendasi) · **Business** Rp1.499rb (5 member, 👑) · **Custom** (Hubungi Sales). Add-on member per tier: 99rb/149rb/199rb. Dipakai di D4/D5. | MED (resolved) | Paket final dipakai di D4/D5 |
| **P4-N10 (channel activation + add-on, 2 step)** | **Flow onboarding 2 langkah setelah pilih paket+durasi:** (1) **Aktifkan Channel** — WA Web default terkunci + pilih **1 channel tambahan** (WA API hanya Pro/Business); channel awal tak bisa diganti. (2) **Section Add-on** (opsional, bisa skip) — member (max 100, harga ikut paket), add-on channel (buka jenis, Rp 300k/jenis/bln), akun channel (Rp 25k/akun/bln, max per jenis). Semua add-on recurring. Detail: S1 §11. | **P1** | User baru pilih channel awal lalu ditawari add-on sebelum bayar |
| **P4-N11 (span-time picker)** | **D4 pilih span-time 1/6/12 bulan.** 6 bln = bayar 5; 12 bln = bayar 10 (diskon prabayar). Ringkasan D5 tampilkan durasi + harga efektif. Sumber: S1 FR-115. | **P1** | D4 punya pilihan durasi; D5 ringkas harga efektif prabayar |
| **P4-N12 (MUV disclosure)** | **D4/D5 tampilkan kuota MUV tier + aturan overage Rp 300/visitor (post-paid arrears).** Informasi, bukan charge saat subscribe. Sumber: S1 FR-111/112. | P2 | User tahu kuota MUV & overage sebelum subscribe |

### 2.3 Keputusan Locked

| ID | Keputusan | Tanggal |
|---|---|---|
| D-P4-1 | **Metode pembayaran di widget APIBayar**, bukan layar SatuInbox. SatuInbox tidak build daftar metode. | 2026-10-29 |
| D-P4-2 | D5 = launcher widget (ringkasan + CTA). | 2026-10-29 |

---

## 3. Flow (state)

```mermaid
flowchart TD
    A["D4 Pilih Paket + span-time (1/6/12 bln)<br/>canvas o7S14N / DKbNZ"] --> AC["Aktifkan Channel<br/>WA Web terkunci + pilih 1 channel tambahan<br/>canvas I7PVC"]
    AC -->|"Lanjut ke Add-on"| AO["Add-on (opsional)<br/>member / channel / akun channel<br/>canvas pjtSY"]
    AC -->|"Lewati ke pembayaran"| B
    AO -->|"Lanjut dgn add-on"| B
    AO -->|"Lewati"| B
    B["D5 Launcher widget APIBayar<br/>(ringkasan paket+durasi+add-on + CTA)<br/>canvas JTFiJ"]
    B --> C["Widget APIBayar hosted<br/>user pilih metode (VA/QRIS/Kartu) DI DALAM widget"]
    C --> D["callApiBayar(referenceId, nominal)"]
    D --> E["Status Pending → frame W"]
    E --> F{"Webhook APIBayar"}
    F -->|Paid| G["Aktifkan subscription / kredit wallet"]
    F -->|Expired/Cancelled| H["BillingCycle FAILED / tx Cancelled"]
    F -.->|"tak datang"| I["P4-N2 reconcile / P4-N3 TTL expiry"]
    E --> J["User klik Batalkan → P4-N5"]
```

### 3.1 Lifecycle pending (as-built + target)

```mermaid
stateDiagram-v2
    [*] --> Pending: callApiBayar sukses
    Pending --> Paid: webhook Paid (idempotent — P4-N1)
    Pending --> Expired: webhook Expired OR TTL processor (P4-N3)
    Pending --> Cancelled: webhook Cancelled OR user cancel (P4-N5)
    Paid --> [*]
    Expired --> [*]
    Cancelled --> [*]
    note right of Pending
      P4-N2: reconcile bila webhook hilang
      P4-N4: guard retry (no stacking)
    end note
```

---

### 3.2 Flow onboarding Channel + Add-on (detail P4-N10 — canvas verified)

> Screen setelah pilih paket+durasi, **sebelum** D5. Verified di canvas `auth.pen`: `I7PVC` (Aktifkan Channel) + `pjtSY` (Add-on). Rule detail: S1 §11 (FR-116/117), harga add-on S1 FR-107/113/114.

```mermaid
flowchart TD
    P["Paket + span-time dipilih (D4)"] --> AC["① Aktifkan Channel (I7PVC)"]
    AC --> AC1["WA Web aktif default (TERKUNCI)"]
    AC --> AC2["Pilih 1 channel tambahan:<br/>IG / FB / Widget / Email / WA API*<br/>(*WA API hanya Pro/Business)"]
    AC2 --> G1{"CTA"}
    G1 -->|"Lanjut ke Add-on"| AO["② Add-on — opsional (pjtSY)"]
    G1 -->|"Lewati ke pembayaran"| PAY["D5 Pembayaran"]
    AO --> M["Add-on Member (max 100, harga ikut tier)"]
    AO --> CH["Add-on Channel (buka jenis, Rp 300k/bln — Basic&Pro)"]
    AO --> AK["Add-on Akun Channel (Rp 25k/akun/bln — semua tier)"]
    M --> SUM["Ringkasan Add-on (recurring)"]
    CH --> SUM
    AK --> SUM
    SUM -->|"Lanjut dgn add-on"| PAY
    AO -->|"Lewati"| PAY
```

**Aturan kunci (semua verified canvas + S1):**

- **Channel awal = WA Web + 1 pilihan, semua tier** (bukan sejumlah kuota paket). Channel awal **tak bisa diganti** setelah aktif — hanya add/remove via add-on.
- **Add-on bersifat opsional & skippable** di onboarding (bisa ditambah nanti via in-app "Kelola add-ons", canvas `b2zD9`).
- **Semua add-on recurring/bulan**, tertagih di invoice.
- Max akun channel per jenis: WA Web/WA API/Email/FB/IG = 10, Widget = 20 (S1 §11.1).

---

## 4. Data & Validation

- `payment_logs`: `referenceId, billingCyclesId, amount, requestAmount, status, transactionId, paymentMethod, paymentChannel, webhooksResponse`. `paymentMethod`/`paymentChannel` **diisi dari webhook** (SatuInbox tak pilih).
- `wallet_transactions`: idem + `type, requestToken, lastToken`.
- **ReferenceId contract (asimetris — jangan diubah tanpa keduanya):** topup `INV-TU-<unixMs>` → `findByReferenceId`; billing `paymentLog._id` (ObjectId 24 char) → `findById`.
- Enum status: `Pending | Paid | Expired | Cancelled`.

---

## 5. Permission / RBAC

- Pilih paket/subscribe = user tenant sendiri (`SettingPermission.MANAGE_SUBSCRIPTION` untuk settings page).
- Tidak ada permission baru.
- Topup wallet = permission existing.

---

## 6. Dependency

### 6.1 Dependency IN

| Item | Kenapa | Status |
|---|---|---|
| **N8: APIBayar inquiry endpoint** | P4-N2 butuh; kalau tidak ada → fallback P4-N3 | **BELUM DIKONFIRMASI (OQ)** |
| **Naming + harga paket (X6)** | D4/D5 menampilkan paket final — **sumber = `subscribtion-new/PRD-subscription-redesign.md` FR-101**. Naming **LOCKED = Basic/Pro/Business/Custom** (PM 2026-10-29) | ✅ LOCKED (harga 199/699/1.499k) |
| **Paket baru + Custom snapshot** | Katalog yang di-pilih di D4 = 3 tier baru (ganti total) + Custom per-company | `subscribtion-new` S1/S2 — **sumber kanonik** |
| **P5 Gating** | setelah bayar → aktif → gating lepas | Belum |
| **AUTH-12 fix** | prasyarat money safety | **BUG AKTIF (P0)** |

### 6.2 Dependency OUT

| Phase | Ketergantungan |
|---|---|
| P5 | subscription aktif/expired → gating |
| P6 | custom package = replace (pakai upgrade engine P4) |
| P7 | — |

### 6.3 Cross-cutting

- **Money path** (webhook, queue) = HIGH.
- **notification-service**: reminder/comeback pipeline (P4-N8) — grace-keyed.
- **ReferenceId contract** topup vs billing — beda lookup, jangan samakan.

---

## 7. Impact Area (ringkas — impact doc §1 P4, §6.2)

| Dimensi | Nilai |
|---|---|
| Service | payment-service (payment/wallet/subscription), api-gateway (payment), notification-service |
| Shared behavior | **YA** — money path + queue (reminder/comeback) |
| Data/migration | tidak ada schema baru; TTL expiry processor baru |
| API/webhook/queue | webhook APIBayar (topup+billing), reminder/comeback queue |
| RBAC | tidak berubah |
| Regression | upgrade/renewal/proration; wallet; voucher; auto-renewal |
| Cross-phase | P5 gating, P6 custom replace, X6 naming |

**Verdict impact: HIGH-RIPPLE (money/queue).**

---

## 8. Acceptance Criteria

1. Webhook `Paid` ganda → kredit sekali (P4-N1).
2. Pending abandoned → auto-expire setelah TTL (P4-N3).
3. Retry bayar bill sama → tidak menumpuk paymentLog (P4-N4).
4. Tombol Batalkan → transaksi Cancelled (P4-N5).
5. D5 tanpa daftar metode; CTA membuka widget (P4-N6).
6. Webhook hilang → user bisa cek status / sistem rekonsiliasi (P4-N2) atau TTL fallback.
7. Reminder/comeback konsisten dgn semantik expired baru + cancel saat renew.
8. First-register pilih paket → screen add-on muncul sebelum bayar (P4-N10).
9. Pilih 6 bln → ringkasan D5 = 5 × harga base; 12 bln → 10 × base (P4-N11).
10. D4/D5 menampilkan kuota MUV + overage Rp 300/visitor arrears (P4-N12).

---

## 9. Open Questions

| ID | Pertanyaan | Default |
|---|---|---|
| **OQ-P4-1 (N8)** | APIBayar punya endpoint **inquiry status**? — **OPEN (vendor, NOT CONFIRMED, owner: APIBayar)** | **Fallback locked, vendor unconfirmed** (PM 2026-11-06): pending pakai TTL-expiry (P4-N3) |
| ~~OQ-P4-2 (X6)~~ **RESOLVED** | Naming + harga paket final? | **LOCKED (PM 2026-11-04):** Basic 199rb / Pro 699rb / Business 1.499rb / Custom. Lihat P4-N9. |
| ~~OQ-P4-3 (Open-Q#7)~~ **RESOLVED** | Ganti paket saat expired = proration atau fresh? | **LOCKED (PM 2026-11-06):** paket sama = renewal; ganti paket = upgrade via engine existing. Bagian downgrade CLOSED 2026-11-06 (tidak ada downgrade package). **UPDATE (human decision 2026-11-06):** dari `suspended`, reaktivasi SELALU fresh start (subscription baru, pilih paket baru via /settings/subscriptions/*; OQ-6 PM 2026-11-09) — bukan renewal subscription lama. **Klarifikasi PM 2026-11-09:** fresh start tidak menghapus utang — invoice lama ikut ke invoice baru saat resubscribe. |
| ~~OQ-P4-4~~ **RESOLVED** | "Batas waktu" pending ikut APIBayar atau SatuInbox TTL sendiri? | **LOCKED (PM 2026-11-06):** timeout APIBayar, dengan TTL SatuInbox sebagai safety net |
| OQ-P4-5 | Custom mode (paket ke-4) ditampilkan di D4? | Tidak — via upgrade P6 |

---

## 10. Out of Scope

Payment gateway in-house, pilihan metode in-house, kartu kredit tokenization sendiri, multi-currency.

---

## 11. Traceability

| Requirement | Sumber |
|---|---|
| P4-N1 | AUTH-12 / N10 / B3 |
| P4-N2 | CW-1 / N8 |
| P4-N3 | CW-2 / N9 |
| P4-N4 | GAP-1 / N12 |
| P4-N5 | GAP-2 / N13 |
| P4-N6 | N11 / D-P4-2 |
| P4-N7 | S-7 / landing-preselect |
| P4-N8 | impact §6.2 (notification) |
| P4-N9 | X6 |
| P4-N10 | add-on offer (Brief 2026-11-04) |
| P4-N11 | span-time (Brief 2026-11-04) |
| P4-N12 | MUV (Brief 2026-11-04) |
