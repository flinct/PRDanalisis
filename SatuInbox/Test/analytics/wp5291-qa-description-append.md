

---

## QA Validation — WP #5291 (BE: group senders in MUV)

> QA oleh Dany Christian · 2026-11-13 · repo BE lokal `v2.8.4` (commit `fbe92c73` OP-5291 present) + live dev-app.satuinbox.com (tenant `cekerayam01`). Metode: AC1/AC3 unit test jest, AC2 live UI `/statistic?section=unique-inbound-clients`.

**Verdict: CONDITIONAL PASS** — AC1 & AC3 terverifikasi penuh; AC2 terverifikasi di level deployment/behavior (angka group-only tidak bisa direkonsiliasi tanpa akses DB dev).

| AC | Metode | Hasil |
|---|---|---|
| AC1 — unit test unique-inbound lolos | jest 4 spec area unique-inbound (`unique-inbound-aggregation.service`, `identity-hashing.service`, `unique-inbound-identity.util`, `conversation-aggregation.controller`) | **PASS** — 66/66 (aggregation service sendiri 27/27). Angka "44 test" di AC sudah stale; nol kegagalan di seluruh area unique-inbound. |
| AC2 — hitungan grup terverifikasi vs data dev | drive dev-app `/statistic?section=unique-inbound-clients`, tenant `cekerayam01` | **PASS (partial)** — MUV live, Nov 2026 **WhatsApp Web = 65** (gabungan 1:1 + group sender), channel lain 0/1; cron update harian **13 Nov 2026 01.00 WIB**. Group path aktif (hasil non-nol, merge ke channel `whatsapp_web`). Isolasi kontribusi group-only tidak terukur dari UI (tidak ada akses query collection `messages` di DB dev). |
| AC3 — flag off == baseline | spec `does not change the 1:1 conversation pipeline when enabled` + path flag `'false'`/`'TRUE'` | **PASS** — flag off → `messageModel.aggregate` TIDAK dipanggil; pipeline & hash 1:1 identik dengan sebelum fitur. Default on hanya saat unset atau tepat `'true'`. |

**Catatan / keterbatasan (jujur):**
- AC2 terbukti bahwa aggregation group **ter-deploy dan menghasilkan hitungan masuk akal**, bukan rekonsiliasi angka group-only yang eksak. Rekonsiliasi eksak butuh `mongosh` ke DB dev (tenant Lion/chicken) membandingkan distinct `sender.referenceId`/`phoneNumber` inbound group vs kontribusi ke WhatsApp Web MUV — belum dijalankan (tidak ada kredensial DB di repo lokal; Mongo dev read-only hanya via Grafana metrics).
- "44 test" di AC tidak lagi akurat setelah penambahan test lanjutan; hitungan aktual 27 (service) / 66 (area). Bukan blocker.
- Evidence: `Test/analytics/evidence-wp5291-muv-dev-app-nov2026.png` (tidak bisa di-attach via MCP — path repo; attach manual di UI bila perlu).

**Rekomendasi:** untuk menaikkan AC2 ke PASS penuh, jalankan rekonsiliasi `mongosh` group-only count saat akses DB dev tersedia, atau minta dev lampirkan bukti query group vs total.
