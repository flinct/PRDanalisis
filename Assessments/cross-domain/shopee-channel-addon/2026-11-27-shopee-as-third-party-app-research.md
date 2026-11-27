# Riset: Shopee sebagai Third-Party App di SatuInbox

**Tanggal:** 2026-11-27 · **Author:** Dany Christian · **Status:** riset awal (belum Phase 0 intake)

Sumber:
- Qiscus Shopee Chat add-on — https://documentation.qiscus.com/app-center/shopee
- Shopee Open Platform — https://open.shopee.com/
- Repo lokal: `PRD/Conversationv2/PRD - Omnichannel Inbox - Shopee Channel Add-On.md` (v1.0, 2026-06-17),
  `Assessments/cross-domain/shopee-channel-addon/shopee-channel-addon-qa-assessment.md`,
  `Assessments/cross-domain/new-external-channel-add-on/new-external-channel-add-on-change-intake-brief.md`

---

## 1. Ringkasan Jawaban

Premis bahwa "SatuInbox belum punya opsi third-party app Shopee" **tidak sepenuhnya benar**.
Kondisinya:

| Aspek | Fakta terverifikasi |
|---|---|
| Dokumen | PRD Shopee Channel Add-On v1.0 sudah ada sejak 2026-06-17 (Phase 1, Core Inbox) + QA assessment |
| Implementasi BE | **Tidak ada** — tidak satu pun kode `shopee` di `apps/` maupun `libs/` BE |
| Implementasi FE | **Tidak ada** — tidak satu pun kode `shopee` di `apps/omnichannel` FE |
| Lanscape channel sekarang | BE hanya punya kontrak `whatsapp`, `instagram`, `messenger`, `email` |
| Dokumen channel lain | Brief TikTok/Tokopedia masih `Hold Needs Discovery` |

Jadi: **gap SatuInbox bukan pada dokumen, tapi pada "App" sebagai konsep.**

Qiscus memaketkan integrasi marketplace sebagai **add-on app di App Center** (marketplace add-on:
Shopee, Tokopedia, Lazada, Omnimorm/Omniform, MiiTel, dll). SatuInbox belum punya wadah
seperti itu; model-nya masih `Platform → Channel → AccountChannel` yang di-seed per channel
dan dikerjakan oleh tim engineering — bukan app yang dipasang tenant dari katalog.

Yang juga belum ada di SatuInbox (vs Qiscus), dan perlu diputuskan terpisah:

1. **App Center / add-on marketplace** (katalog, install, settings per add-on, entitlement)
2. **Integrasi marketplace commerce**: produk, order, voucher, dan widget di room
3. **Add-on billing**: Qiscus menjual Shopee sebagai biaya add-on bulanan, SatuInbox belum punya mekanismenya

---

## 2. Cara Qiscus Packaging Shopee (pelajaran desain)

### 2.1 Model integrasi
- Tipe: **`Seller In House System`** app di Shopee Open Platform milik **Qiscus**, bukan milik seller.
- Seller **tidak membuat app**, hanya **authorize** tokonya ke app Qiscus lewat `Integrated Shop` →
  login Seller Center → `Confirm Authorization`.
- Kredensial app: **Partner ID** + **Partner Key** (live), disimpan Qiscus.
- **IP address whitelist**: IP Qiscus didaftarkan ke app Shopee, toggle `Enable IP Address Whitelist` aktif.
  (Butuh IP statis egress untuk jaringan kita sendiri.)
- Otorisasi seller **berjangka 1 tahun** → wajib **re-authorize**; selain itu ada risiko tiba-tiba
  connectivity mati di hari ke-365 (SatuInbox belum punya mekanisme umur-izin).
- Shopee hasil authorisasi tetap berstatus **app pihak ketiga di seller center** → seller melihatnya
  di `seller.shopee.co.id/portal/partner-platform/shop` dan bisa mencabut kapan saja.

### 2.2 Capability (fase lanjut Qiscus)
- Inbound yang dibaca: **text, sticker, image, video, product, invoice**
- Outbound yang dikirim: **text dan image** saja
- **Order status mapping**: UNPAID/PROCESSED/SHIPPED/TO_CONFIRM_RECEIVE/COMPLETED/CANCELLED/RETURN
  → ditampilkan sebagai pesan order di room
- **Widget App Center di room** dengan 3 tab: **Product / Order / Voucher**
- **Kirim voucher**: daftar voucher diambil dari toko dari customer yang sedang chat
- **Rekonsiliasi produk vokal**: sinkronisasi produk/voucher dibatasi **1× per 10 menit**
  (menghindari rate limit platform partner)

Yang tak terlihat di deliverable Qiscus: import history chat lama, auto-close conversation, SLA
marketplace, dsb. Jadi fitur Qiscus pun fokus ke chat + konteks transaksi, bukan order management.

---

## 3. Kesimpulan desain

### 3.1 Dua model berbeda, pilih sadar
| | Qiscus App Center add-on | SatuInbox `Platform → Channel` (PRD v1.0) |
|---|---|---|
| Konfigurasi | Dikunci Qiscus di shopee console | Tenant menghubungkan account channel sendiri |
| Kunci API | Partner ID/Key platform | Kredensial di-encrypt per tenant |
| Kecepatan rilis | Rilis 1× untuk semua tenant | Per channel |
| Batasan platform | Terikat persetujuan app-level yang sama | Terikat kebijakan Shopee juga |

PRD v1.0 yang ada **mengasumsikan** kontrak auth/inbound/outbound tersedia legal dipakai tenant.
Perlu dicek: apakah Shopee mengizinkan seller membuat in-house app sendiri (kebijakan berubah —
lihat risiko `D-001`).

### 3.2 Rekomendasi dari sisi PM

1. **Kuasai Open Shopee dulu sebelum komit apa pun.** Kunci ke Open Platform **butuh pengajuan app
   `Seller In House System`** dan review ~3 hari + 24 jam. Kalau SatuInbox mau jadi *multi-tenant*
   (seperti Qiscus), harus **app partner**, bukan in-house — kelayakannya harus dikonfirmasi ke Shopee
   sebelum Scope Phase 1 dibekukan. **Ini dependency kritis #1, dan belum diuji.**
2. **Pisahkan dua pekerjaan yang tampak kecil tapi melibatkan seluruh stack:**
   - **A.** Jalur data Shopee (webhook → conversation → outbound) — sesuai PRD v1.0
   - **B.** **App Center / add-on framework**: katalog, install per tenant, `entitlements`, settings
     app, metrik app. Ini yang membuat Shopee called "add-on" dan yang sebenarnya tidak ada di SatuInbox.
   Kalau B tidak mau dibangun, jujur saja di positioning: **"Shopee Channel"**, bukan **"Shopee App / App Center"**.
3. **Jangan meng-Copy seluruh capability Qiscus di fase pertama.** Qiscus pun punya batas (outbound
   text+image saja, product sync tiap 10 menit). Urutan yang masuk akal:
   - Fase 1: text + image in/out, label channel, outbound status — ini sudah mengubah satu hal
     fundamental: PRD v1.0 saat ini **text-only**. Inbound image dari marketplace praktis pasti terjadi.
   - Fase 2: order status message + product/invoice context (butuh scope API order)
   - Fase 3: voucher, widget room, sync produk
4. **Semua prasyarat infrastruktur harus dinyatakan eksplisit** sebelum estimasi: IP egress statis,
   secret store per `accountChannelId`, mekanisme **re-authorization 1 tahun** (reminder + health), dan
   rate-limit budget per shop (Qiscus cuma berani sync produk tiap 10 menit).
5. **Phase 0 wajib dijalankan** sebelum PRD v1.1 / BRD dibuat. Ini task type *Add external channel*,
   bukan bugfix. Brief yang ada (`new-external-channel-add-on-change-intake-brief.md`) sudah
   meng-cover TikTok/Tokopedia tapi **belum** meng-angkat Shopee sebagai satu track resmi. Brief itu
   harus di-update (atau dibuat Shopee-specific intake) yang memisahkan "marketplace chat" dari
   "App Center framework".

---

## 4. Pemetaan ke PRD v1.0 yang sudah ada

| Item | Status terhadap dokumen | Catatan |
|---|---|---|
| Phase 1 Core Inbox (text only, 1–n akun per tenant) | Sudah ditulis (FR-001..FR-057) | Batal meliputi image — padahal Shopee pengirim image. |
| Auth model Shopee (partner app vs per-tenant) | **Open Question #1**, tidak dijawab | Ini penentu apakah arsitektur perlu "App Center" |
| Thread identity stabil | Open Question #2 | — |
| Status read/delivered | Open Question #3 | Qiscus pun tidak mengekspos ini di deliverable |
| Rate limit per shop | Open Question #5 | Wajib untuk sync produk / voucher |
| Order context, produk, voucher | `Out of Scope` Phase 1 | Sama dengan Qiscus yang memisahkannya ke widget |
| Re-authorization (umur izin 1 tahun) | **Tidak ada di PRD** | Gap operasional: harus ada reminder + flow re-auth |
| IP whitelist / egress statis | **Tidak ada di PRD** | Prasyarat infra yang harus dicek sebelum build |
| App Center / add-on framework | **Tidak ada di PRD** | Bukan `Platform` enum baru; ini lapisan produk baru |
| Add-on billing / entitlement | Disebut sebagai "reuse add-on commercial flow" | SatuInbox belum punya flow itu |

---

## 5. Risiko utama

| ID | Risiko | Dampak | Mitigasi |
|---|---|---|---|
| R-01 | Shopee menolak model partner/multi-tenant di Open Platform | Integrasi mustahil secara legal | Ajukan app ke Shopee **sebelum** Phase 1 dibekukan |
| R-02 | Tidak ada App Center framework | "Add-on" jadi janji pemasaran tanpa produk | Pilih positioning jujur atau bangun framework |
| R-03 | Izin seller expired (1 tahun) tanpa alarm | Channel mati diam-diam untuk semua tenant | Health check + email/notif re-auth |
| R-04 | Inbound image dianggap unsupported | Buyer kirim foto produk → chat tidak terbaca | Paling tidak simpan sebagai placeholder + link |
| R-05 | Rate limit Shopee tidak di-budget | Sync produk/voucher memicu 429 massal | Budget per shop + interval ≥10 menit |
| R-06 | Blast radius kekanal existing | Channel non-Shopee ikkut berisiko | PRD v1.0 FR sudah mewajibkan 0 regresi P0 |

---

## 6. Next steps

1. Konfirmasi ke Shopee: app type apa yang legal untuk platform multi-tenant (in-house vs partner).
2. Keputusan produk singkat: apakah App Center framework dibangun sekarang, atau Shopee tetap
   dijalankan sebagai channel biasa.
3. Update / buat Change Intake Brief Shopee (Phase 0) yang mencakup `App Center` sebagai decision point.
4. Setelah itu baru patch PRD v1.0 → v1.1 (image inbound, re-auth, IP whitelist, rate limit).
5. Slug uncovered: **dokumen ini hanya riset, tidak mengubah PRD/QA artifact mana pun.**
