# PRD Lite — P4 Subscribe (Pilih Paket → Widget APIBayar → Pending → Aktif)

> **PRD Mode:** Lite | **Phase:** P4 dari 7
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Artifact Path:** `PRD/Auth/new-auth-flow/P4-subscribe-payment-pending.md`
> **Version:** `v0.4` (Draft — PRE-FREEZE) | **Previous:** v0.3 | **Perubahan v0.4 (2026-11-19):** + P4-N15 layar **Perpanjang paket** (CTA banner H-10 / masa tenggang / halaman terkunci); grace 14 hari (via P5/S3).
> **Source:** `register-flow-new-design.md` §8 (8.0-8.6) · `auth-subscription-new-flow-phase-review.md` §5, §14 · `auth-subscription-impact-blast-radius.md` §1 P4, §6.2
> **Sumber kanonik paket/lifecycle:** `subscribtion-new/PRD-subscription-redesign.md` (paket baru 3 tier + Custom + lifecycle S1/S3/S4) — P4 **mengonsumsi** definisi paket & lifecycle dari sana, tidak mendefinisikan sendiri.
> **Evidence base:** BE `v2.7.0` `3e2d9bc1`; canvas `QarLx` D4, `JTFiJ` D5, `lYYAQ` W-pending
> **Tanggal:** 2026-10-29 | **Status:** Draft

---

## ⚠️ Governance Notice
**PRE-BRIEF bypass** (user 2026-10-29). Wajib Gate A + freeze sebelum implementasi.

---

## 0. Ringkasan

P4 = user pilih paket → bayar via **widget APIBayar hosted** → status **Pending** → webhook mengaktifkan. Mesin subscribe (proration/upgrade/downgrade/renewal) **sudah mature**; gap = **pending-state handling** + 1 bug uang P0.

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
- Tidak membangun ulang proration/upgrade/downgrade/renewal (reuse).
- Tidak membangun payment gateway sendiri (APIBayar).
- Tidak mengubah quota model (reuse).

---

## 2. Requirement

### 2.1 As-Built DIPERTAHANKAN (protected — jangan rusak)

| # | Perilaku | Bukti |
|---|---|---|
| R4-1 | Proration `(remainingDays/totalDaysInMonth) × price` | `calculateProrata` |
| R4-2 | **Upgrade**: carry-over quota + cancel old subscription | `subscription.service.ts:707-729` |
| R4-3 | **Downgrade**: delayed transition via processor (aktif di endDate lama) | `:687-689` + `downgrade-transition.processor.ts` |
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
| **P4-N10 (Benefit & add-on — satu halaman, REVISI v0.3)** | **Setelah pilih paket+durasi, sebelum D5:** satu halaman **"Benefit & add-on"** (menggantikan 2 step "Aktifkan Channel" + "Add-on"). Kartu paket memuat **pilihan channel premium gratis per tier (Basic 1 / Pro 2 / Business semua), OPSIONAL, terkunci setelah dipilih**; WA Web otomatis aktif; WA API = benefit Pro (**tidak tersedia di Basic — on hold**). Di bawahnya 3 add-on collapsible: member (max 100, harga ikut paket), channel (Rp 300k/jenis/bln), akun channel (Rp 25k/akun/bln, max per jenis). Menutup add-on = perubahan hilang + notice. Semua add-on recurring. Detail: S1 §11.2. | **P1** | User baru melihat benefit paket, memilih channel gratis (atau menunda), menambah add-on, lalu bayar |
| **P4-N11 (span-time picker)** | **D4 pilih span-time 1/6/12 bulan.** 6 bln = bayar 5; 12 bln = bayar 10 (diskon prabayar). Ringkasan D5 tampilkan durasi + harga efektif. Sumber: S1 FR-115. | **P1** | D4 punya pilihan durasi; D5 ringkas harga efektif prabayar |
| **P4-N12 (MUV disclosure)** | **D4/D5 tampilkan kuota MUV tier + aturan overage Rp 200/visitor (post-paid arrears).** Informasi, bukan charge saat subscribe. Sumber: S1 FR-111/112. | P2 | User tahu kuota MUV & overage sebelum subscribe |
| **P4-N13 (peringatan sebelum bayar — kasus 1)** | Klik "Lanjut ke pembayaran" dengan ≥1 channel gratis terpilih → kotak peringatan **mencolok di atas tombol**: *channel yang dipilih sudah ditentukan dan tidak bisa diubah*; tombol jadi **"Lanjutkan"** (klik kedua → D5/widget). Mengubah pilihan membatalkan peringatan. Sumber: S1 FR-117/119. | **P1** | Peringatan terlihat jelas; tidak bisa bayar tanpa melihatnya |
| **P4-N14 (peringatan sebelum bayar — kasus 2 + pilih belakangan)** | Klik bayar **tanpa** memilih channel gratis → peringatan *channel gratis dapat dipilih nanti di halaman Langganan*; tombol "Lanjutkan". Di **Langganan**: kartu "Channel aktif" + badge sisa kuota; pilih lalu Simpan → **terkunci**. Business: tanpa peringatan. Sumber: S1 FR-116/119, AC-26/27. | **P1** | Pilihan bisa ditunda; setelah dipilih tak bisa diubah |
| **P4-N15 (Perpanjang paket, PM 2026-11-19)** | **Layar "Perpanjang paket"** (entry: CTA banner H-10, banner masa tenggang, banner halaman terkunci pasca-grace, tombol di Langganan). Paket **sama**, durasi **1/6/12 bln** (bayar 1/5/10, diskon hanya atas harga paket), **add-on recurring ikut** (tanpa diskon durasi), PPN = config global. Masa aktif baru = **endDate + durasi** (aktif/grace, menumpuk) atau **hari ini + durasi** (EXPIRED); hari grace tidak ditagih. Tombol "Ganti paket" → D4. **Custom diperpanjang lewat CS** (tidak bisa self-serve); never-subscribed → D4. Setelah bayar: sukses "berhasil diperpanjang N bulan" + tanggal aktif; banner hilang. Sumber: S3 FR-310. | **P1** | Perpanjang tanpa kehilangan sisa hari; expired bisa pulih tanpa pilih paket ulang |

### 2.3 Keputusan Locked

| ID | Keputusan | Tanggal |
|---|---|---|
| D-P4-1 | **Metode pembayaran di widget APIBayar**, bukan layar SatuInbox. SatuInbox tidak build daftar metode. | 2026-10-29 |
| D-P4-2 | D5 = launcher widget (ringkasan + CTA). | 2026-10-29 |

---

## 3. Flow (state)

```mermaid
flowchart TD
    A["D4 Pilih Paket + span-time (1/6/12 bln)<br/>canvas o7S14N / DKbNZ"] --> BA["Benefit & add-on (1 halaman)<br/>kuota channel gratis per tier (opsional, terkunci) + add-on member/channel/akun<br/>canvas I7PVC/pjtSY = SUPERSEDED, perlu desain ulang"]
    BA -->|"Lanjut ke pembayaran (+ peringatan P4-N13/N14 bila Basic/Pro)"| B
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

### 3.2 Flow onboarding "Benefit & add-on" (detail P4-N10/N13/N14 — REVISI v0.3)

> Satu halaman setelah pilih paket+durasi, **sebelum** D5. Menggantikan screen terpisah `I7PVC` (Aktifkan Channel) + `pjtSY` (Add-on) — **canvas perlu didesain ulang** (belum diubah). Rule detail: S1 §11.2 (FR-116/117/119).

```mermaid
flowchart TD
    P["Paket + span-time dipilih (D4)"] --> BA["Benefit & add-on (1 halaman)"]
    BA --> BEN["Kartu paket: WA Web otomatis · WA API benefit (Pro) · kuota channel gratis opsional<br/>Basic 1 / Pro 2 / Business semua"]
    BA --> AO["Add-on collapsible (tutup = perubahan hilang):<br/>Member · Channel Rp 300k · Akun channel Rp 25k"]
    BEN --> PAY1{"Klik 'Lanjut ke pembayaran'"}
    AO --> PAY1
    PAY1 -->|"Business"| D5["D5 Pembayaran (APIBayar)"]
    PAY1 -->|"Basic/Pro ada channel dipilih"| W1["Peringatan: tidak bisa diubah"]
    PAY1 -->|"Basic/Pro tidak memilih"| W2["Peringatan: bisa dipilih nanti di Langganan"]
    W1 -->|"tombol jadi 'Lanjutkan'"| D5
    W2 -->|"tombol jadi 'Lanjutkan'"| D5
    W2 -.-> L["Langganan › Channel aktif: pilih sisa kuota → Simpan → TERKUNCI"]
```

**Aturan kunci:**
- **Kuota channel premium gratis per tier** (Basic 1 / Pro 2 / Business semua) — **opsional**; **terkunci** setelah dipilih (hanya bisa menambah via add-on). *(Menggantikan aturan v0.2 "WA Web + 1 semua tier".)*
- **Basic tidak bisa memakai WA API** (gratis maupun add-on) — on hold.
- **Add-on bersifat opsional** dan tertutup secara default; menutup kartu menghapus isiannya (notice + toast). Bisa ditambah nanti via in-app "Kelola add-ons".
- **Semua add-on recurring/bulan**, tertagih di invoice. PPN mengikuti config global (0%).
- Max akun channel per jenis: WA Web/WA API/Email/FB/IG = 10, Widget = 20 (S1 §11.1).

### 3.3 Flow Perpanjang paket (P4-N15)

```mermaid
flowchart TD
    B1["Banner H-10 (P5-N6)"] --> R["Perpanjang paket (P4-N15)"]
    B2["Banner masa tenggang (P5-N13)"] --> R
    B3["Halaman terkunci pasca-grace (P5-N14)"] --> R
    L["Langganan › Perpanjang / ganti paket"] --> R
    R --> D["Pilih durasi 1/6/12 bln (bayar 1/5/10)"]
    D --> S["Ringkasan: paket + diskon durasi + add-on recurring + PPN(config)"]
    S --> PAY["Widget APIBayar"]
    PAY -->|"Paid"| OK["Sukses: diperpanjang N bulan, tanggal aktif sampai"]
    OK --> HOME["Conversation (banner hilang)"]
    R -->|"Ganti paket"| D4["D4 Pilih paket"]
    R -.->|"Custom"| CS["Hubungi CS (tidak self-serve)"]
```

**Aturan masa aktif:** ACTIVE/grace → `endDate + durasi` (menumpuk); EXPIRED → `hari ini + durasi`; hari grace tidak ditagih (OQ-16/17).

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
| Regression | upgrade/downgrade/renewal/proration; wallet; voucher; auto-renewal |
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
8. First-register pilih paket → halaman **Benefit & add-on** muncul sebelum bayar (P4-N10); kuota channel gratis opsional.
9. Pilih 6 bln → ringkasan D5 = 5 × harga base; 12 bln → 10 × base (P4-N11).
10. D4/D5 menampilkan kuota MUV + overage Rp 200/visitor arrears (P4-N12).
11. Klik bayar dengan channel gratis terpilih → peringatan "tidak bisa diubah" di atas tombol, tombol "Lanjutkan" (P4-N13).
12. Klik bayar tanpa memilih → peringatan "bisa dipilih nanti di Langganan"; di Langganan pilihan terkunci setelah Simpan (P4-N14).
13. Banner H-10 / masa tenggang / halaman terkunci → "Perpanjang paket" → layar Perpanjang; bayar → masa aktif bertambah sesuai aturan (P4-N15).

---

## 9. Open Questions

| ID | Pertanyaan | Default |
|---|---|---|
| **OQ-P4-1 (N8)** | APIBayar punya endpoint **inquiry status**? | Belum dikonfirmasi vendor → fallback P4-N3 TTL-expiry |
| ~~OQ-P4-2 (X6)~~ **RESOLVED** | Naming + harga paket final? | **LOCKED (PM 2026-11-04):** Basic 199rb / Pro 699rb / Business 1.499rb / Custom. Lihat P4-N9. |
| OQ-P4-3 (Open-Q#7) | Ganti paket saat expired = proration atau fresh? | Renewal (paket sama) / upgrade-downgrade (ganti) via engine existing |
| OQ-P4-4 | "Batas waktu" pending ikut APIBayar atau SatuInbox TTL sendiri? | Ikut APIBayar + TTL SatuInbox sbg jaring |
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
