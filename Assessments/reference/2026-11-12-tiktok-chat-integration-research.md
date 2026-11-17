# Research: Integrasi TikTok Chat ke SatuInbox

> **Tipe:** Research reference (non-decision-bearing). Bukan PRD, bukan Assessment Report.
> **Tanggal:** 2026-11-12
> **Scope:** Kelayakan + arsitektur integrasi dua channel TikTok ke omnichannel inbox SatuInbox:
> 1. **TikTok Social Media Chat** (DM akun TikTok non-shop) — via **Business Messaging API**
> 2. **TikTok Shop Chat** (buyer↔seller marketplace) — via **TikTok Shop Customer Service API**
> **Konteks produk:** SatuInbox = omnichannel CRM; sudah punya WhatsApp Web, WA Business API, Instagram DM, Messenger, Email, Live Chat widget.

---

## 0. TL;DR (executive)

- **TikTok chat BUKAN satu integrasi — ada DUA API yang berbeda total**, beda portal developer, beda auth, beda scope approval, beda model data, beda data residency. Harus diperlakukan sebagai **dua channel terpisah** di SatuInbox, bukan satu "TikTok channel".
  - **Social Media Chat** → **TikTok Business Messaging API** (`business-api.tiktok.com`, TikTok Marketing API portal).
  - **Shop Chat** → **TikTok Shop Customer Service API** (`partner.tiktokshop.com`, TikTok Shop Partner Center / TTSPC).
- **Pola integrasi cocok dengan arsitektur existing.** Keduanya adalah **webhook inbound + REST outbound + OAuth per-account** — sama persis pola `instagram` / `messenger` / `whatsapp-api` service yang sudah ada (Meta Graph webhook → channel-service → conversation). Secara arsitektur **tidak ada hal baru yang fundamental**; yang berat adalah **approval/compliance gating**, bukan engineering.
- **Blocker terbesar = approval, bukan kode:**
  - Business Messaging API butuh **data security & privacy review** + akun harus **Advanced Access / Verified Business Account**, owner **≥18 thn**.
  - Shop CS API butuh partner **≥1000 authorized seller** ATAU **≥1 juta API call/hari**, ATAU special approval kalau app category = "TikTok Shop Seller" (punya dev team sendiri). Plus **wajib sudah punya in-app chat window aktif + Order/Fulfillment/After-Sales ter-integrasi** sebagai syarat review.
- **Keduanya punya hard messaging window** (mirip WA 24h session) yang harus dimodelkan di conversation/SLA layer SatuInbox.

---

## 1. Dua API — perbandingan sisi

| Aspek | **Social Media Chat** (Business Messaging API) | **Shop Chat** (Customer Service API) |
|---|---|---|
| Portal developer | TikTok Marketing API — `business-api.tiktok.com` | TikTok Shop Partner Center (TTSPC) — `partner.tiktokshop.com` |
| Base host | `https://business-api.tiktok.com/open_api/v1.3/` | `https://open-api.tiktokglobalshop.com/...` (per region) |
| Siapa yang chat | TikTok user ↔ Business Account (DM biasa) | Buyer ↔ Shop (marketplace order context) |
| Model akun | TikTok account access token (OAuth account-holder) | Seller authorization + `shop_cipher` + `access_token` |
| Auth | OAuth2, `auth_code` → short-term token (`/tt_user/oauth2/token/`), `business_id` = `open_id` | OAuth seller, HMAC-SHA256 request signing (app_key+raw body, app_secret), token refresh |
| Scope/permission | Business Messaging permission; read & send DM; read account type | `seller.customer_service` (+ `seller.order.info`, `seller.authorization.info`) |
| Approval barrier | Data security/privacy review; akun Advanced Access / Verified Business; owner ≥18 | Partner ≥1000 seller **atau** ≥1jt call/hari; wajib ada in-app chat window + core Order/Fulfillment/After-Sales terintegrasi |
| Webhook inbound | Webhook notification saat user kirim DM → `conversation_id` | Webhook `NEW_MESSAGE` (event type `14`) + `NEW_CONVERSATION`; `NEW_MESSAGE_LISTENER` (creator→seller) |
| Ack requirement | HTTP 200 | HTTP **200, body kosong, dalam 3 detik**, TLS ≥1.2 |
| Messaging window | 10 msg / 48 jam setelah user kirim; **dilarang** inisiasi ke user yang belum chat duluan | Conversation auto-close 6 jam kalau buyer diam; agent punya 7 hari respon; inisiasi hanya kalau ada riwayat chat 30hr / order 60hr / return-refund |
| Tipe pesan kirim | Text, Image (via media upload `media_id`, valid 30hr), Q&A button/text-link card, TikTok post, sender action (typing/seen) | Text (≤2000 char), Image (≤10MB), emoji, video (≤100MB), product card, order card, logistics card, order-reverse card, coupon card |
| List conversation | `/business/message/conversation/list/` (≤100) | List conversations endpoint (`seller.customer_service`) |
| List message | `/business/message/content/list/` (20 terbaru) | `GET /customer_service/202309/conversations/{id}/messages` (page_size ≤10, `next_page_token`) |
| Catatan regional | Comment-to-Message hanya VN/ID/TH | Shop CS API region-scoped (per market host + `shop_cipher`) |

---

## 2. Business Messaging API (Social Media Chat) — detail teknis

**Auth flow**
1. App di Marketing API portal, pilih permission **Business Messaging**.
2. Business buka "TikTok account holder authorization URL" → setujui permission (send/read DM, read account type, read+manage inbox).
3. Redirect balik dengan `code` = `auth_code`.
4. Tukar `auth_code` → token via `/tt_user/oauth2/token/`; `open_id` dipakai sebagai `business_id`.

**Inbound (receive)**
- User kirim DM → webhook notification. Pesan pertama memicu conversation event + `conversation_id` unik.

**Outbound (send)** — `POST /open_api/v1.3/business/message/send/`
- `business_id` (= open_id), `recipient_type=CONVERSATION`, `recipient` = `conversation_id`.
- Satu pesan **tidak boleh text + image sekaligus**.
- **Limit: 10 pesan / 48 jam** per window yang dibuka oleh pesan user. Window baru reset tiap user kirim lagi.
- **Tidak boleh inisiasi** ke user yang belum pernah chat.
- Prasyarat: akun **Advanced Access / Verified Business** (`has_advanced_access=true` via `/business/get/`), owner ≥18.

**Media**
- Upload: `/business/message/media/upload/` → `media_id` (valid 30 hari).
- Download: `/business/message/media/download/` (butuh `media_id`+`message_id`+`conversation_id`) → `download_url`.
- Cek kapabilitas kirim media: `/business/message/capabilities/get/` (image attachment tidak tersedia di semua market).

**Templates**: Q&A button card, Q&A text-link card — klik tombol mengirim teks tombol sebagai balasan user.

---

## 3. Shop Customer Service API (Shop Chat) — detail teknis

**Peran dalam percakapan**: `BUYER`, `SHOP` (owner/main account, satu-satunya yang didukung), `CUSTOMER_SERVICE` (agent — di-pass sebagai main account ke buyer, keluar dari grup saat selesai).
**Peran sender**: `BUYER`, `CUSTOMER_SERVICE`, `SHOP`, `SYSTEM`, `ROBOT` (chatbot seller center).

**Identifier penting**
- `im_user_id` — ID internal CS participant, **tidak bisa** untuk query order.
- `buyer_user_id` — = `buyer_user_id` di Order API; untuk lookup order/buyer di sistem eksternal.

**Webhook `NEW_MESSAGE` (event type `14`)** — field yang WAJIB dipreservasi sebelum normalisasi:
`tts_notification_id` (idempotency key utama), `shop_id`, `message_id`, `conversation_id`, `index` (sort: makin besar makin baru — **jangan asumsi urutan arrival = urutan pesan**), `create_time`, `type`, `is_visible`, `sender{im_user_id, role}`.
- Juga: `NEW_CONVERSATION`, `NEW_MESSAGE_LISTENER` (creator kirim ke seller).
- Konfigurasi: Partner Center atau `PUT /event/202309/webhooks`.

**Ack webhook (ketat)**: HTTP `200` + **body kosong** + **≤3 detik** + TLS ≥1.2. Ada retry kalau gagal/timeout.

**Rekonsiliasi history** (webhook ≠ source of truth):
`GET /customer_service/202309/conversations/{conversation_id}/messages` — scope `seller.customer_service`, `page_size` ≤10, `next_page_token`; sort by `index`; **tidak** menandai read (Read Message op terpisah). Trigger rekonsiliasi saat: gap `index`, worker gagal berulang, shop re-auth, stream mati, laporan pesan hilang.

**Signature**: HMAC-SHA256 pakai app_key + **raw body** di-sign app_secret; constant-time compare; jangan log app_secret.

**Window & inisiasi**: auto-close 6 jam (buyer diam); agent 7 hari respon; inisiasi butuh chat 30hr / order 60hr / return-refund history. Target metrik seller: 24h response ≥80%, resolution ≥65%, CSAT ≥75%.

**Message type didukung API** (sebagian TTS fitur TIDAK via API): text, image, emoji, video, product card, order card, logistics card, order-reverse card, coupon card. **Tidak didukung**: Smart Tools, Chat Assistant, Add Notes, CSAT review, FAQ/Auto-Reply, order management, tagging, translation, conversation monitoring, service data → SatuInbox harus sediakan sendiri kalau butuh (tagging, notes, FAQ sudah ada di produk).

---

## 4. Pemetaan ke arsitektur SatuInbox

SatuInbox sudah punya pola persis yang dibutuhkan (ref `Memory/CLAUDE-be.md`):
- `channel-service` (`:50058`, `satuinbox_channel`) — channel + account-channel integration, client contacts.
- Per-channel service webhook-based: `instagram` (`:50067`, Meta Graph webhook), `messenger` (`:50070`, Meta Graph webhook), `whatsapp-api` (`:50068`, Cloud API + webhooks).
- Pattern: webhook inbound → service → event RabbitMQ / gRPC ke conversation.
- Realtime via 4 WebSocket emitter (conversation, ticket, channel, notification).
- SLA per-channel dengan default tenant + office hours; breach/reminder via RabbitMQ delayed queue.

**Rekomendasi bentuk (mirror pola existing):**

| Komponen | Social Media Chat | Shop Chat |
|---|---|---|
| Service baru | `tiktok` service (mirror `instagram`) | `tiktok-shop` service (mirror `whatsapp-api`) |
| DB | `satuinbox_tiktok` | `satuinbox_tiktok_shop` |
| Channel type (channel-service) | `tiktok` | `tiktok_shop` |
| account-channel | OAuth TikTok account token per akun | seller auth + `shop_cipher` per shop |
| Inbound | webhook DM | webhook `NEW_MESSAGE`/`NEW_CONVERSATION` → **durable inbox** sebelum ack 3 detik → worker async normalisasi |
| Outbound | `/business/message/send/` | send message op (HMAC-signed) |
| Capability matrix | text/image/Q&A card; no self-init; 48h/10msg | text/image/video/cards; init bersyarat; 6h/7d window |

**Catatan arsitektural wajib untuk Shop CS API** (dari strict ack 3-detik): webhook handler **hanya** authenticate + persist (durable inbox, PK = `tts_notification_id`) + ack 200 kosong; semua normalisasi/routing/enrich jalan di worker async (RabbitMQ) — **sejalan** dengan prinsip "RabbitMQ untuk async/fan-out/retry" yang sudah dipakai SatuInbox.

---

## 5. Dampak ke domain SatuInbox (preview, bukan impact analysis final)

- **Conversation/SLA layer**: dua messaging window baru (48h/10msg; 6h auto-close + 7d agent). SLA per-channel sudah ada → extend capability matrix + reopen behavior. Hati-hati interaksi dengan open risk existing (Hold/Snooze/SLA 3-way, reopen undefined).
- **Channel capability matrix** (`accountChannel[].widgetProperties` style): tambah kapabilitas per channel (card types, media limit, self-init allowed?, window rules).
- **Contact/People**: Shop punya `buyer_user_id` (link ke order) vs `im_user_id`; Social punya TikTok user id. Perlu mapping identitas + dedup lintas channel.
- **Ticket**: Shop card types (order/logistics/refund card) natural dipetakan ke konteks order → kandidat kuat untuk fitur "order context in conversation" (yang di memory dicatat mahal karena cross-domain).
- **Compliance/approval timeline** harus masuk roadmap sebagai pra-syarat sebelum engineering effort apa pun — ini jalur kritis, bukan kode.

---

## 6. Open questions (untuk user / Phase 0 kalau lanjut ke change intake)

1. **Scope rilis**: satu channel dulu atau dua? (rekomendasi: pisah brief — approval path beda total).
2. **Target market/region** TikTok Shop? (Shop CS API region-scoped + `shop_cipher` per market; Comment-to-Message hanya VN/ID/TH).
3. **Eligibility Shop CS API**: SatuInbox memenuhi ≥1000 seller / ≥1jt call/hari / "TikTok Shop Seller" app category? Kalau tidak, approval bisa ditolak.
4. **Fitur TTS yang tidak ada di API** (tagging, notes, FAQ, CSAT) — pakai milik SatuInbox atau skip? (SatuInbox sudah punya notes/tags/CSAT di conversation-service).
5. **Business Messaging API**: akun target sudah Advanced Access / Verified Business?
6. Apakah ini masuk roadmap sebagai 1 epik "TikTok" atau 2 epik terpisah?

---

## Sumber

- TikTok Business Messaging API — Manage DM: `business-api.tiktok.com/portal/docs/manage-direct-messages-for-a-business-account/v1.3`
- Send a message to a conversation: `.../portal/docs/send-a-message-to-a-conversation/v1.3`
- Authorization: `.../portal/docs/authorization/v1.3`
- TikTok Shop Customer Service API Overview: `partner.tiktokshop.com/docv2/page/customer-service-api-overview`
- New Message webhook (type 14): `partner.tiktokshop.com/docv2/page/14-new-message`
- Get conversation messages: `.../docv2/page/get-conversation-messages-202309`
- Prod webhook guides (3rd-party, corroborating): unifyport.ai, dev.to/unifyport
