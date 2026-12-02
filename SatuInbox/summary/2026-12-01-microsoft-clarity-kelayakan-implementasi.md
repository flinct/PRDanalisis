# 2026-12-01 — Microsoft Clarity: Kelayakan Implementasi di SatuInbox

## Status
Analisis kelayakan + risiko SELESAI (v1.0). Tidak ada perubahan kode. Keputusan: **PROCEED_WITH_CAUTION** (bersyarat).

## Objective
Menilai apakah Microsoft Clarity (session replay + heatmap, gratis) layak dipasang di FE SatuInbox, dan di surface mana. Request user: "microsoft clarity jika di implement ke satuinbox".

## Lane / Rules
- Lane: **governed** (menyentuh data pelanggan lintas tenant + pihak ketiga).
- Rules dimuat: `core/task-router.md`, `profiles/satuinbox.yml`, `core/change-management.md`, `core/analysis-and-risk.md`, `core/artifact-governance.md`.
- Phase 0 brief dibuat (wajib, non-bypassable). Gate A/B belum dijalankan (belum ada PRD).

## Keputusan
**PROCEED_WITH_CAUTION.** Clarity boleh dipakai, tetapi bertahap:
- v1: `apps/omnichannel` saja — **tanpa** `apps/widget`, **tanpa** `/t/{token}` & `/csat/{token}`.
- Conversation room: heatmap/click saja; replay dilarang (isi chat pelanggan = PII tenant).
- Masking `Strict` + allowlist unmask via selector (bukan mode global).
- Wajib consent gating + kill switch + runbook.

**Kondisi berubah ke HOLD_FEATURE:** legal menolak status "data controller", atau replay di area chat dipaksakan tanpa consent, atau budget performa conversation tidak terpenuhi.

## Temuan kunci (bukti)
1. **Titik pemasangan sudah ada, tapi salah tempat** — `apps/omnichannel/app/[locale]/layout.tsx:64-66` memuat GA4 di ROOT, sehingga ikut mencakup `(auth)`, `(main)`, `/t/[token]`, `/csat/[token]`. Clarity di root = halaman token publik ikut terekam.
2. **Token publik di URL** (`/t/{token}`, `/csat/{token}`) = kapabilitas akses; tidak ada redaksi path otomatis di Clarity.
3. **Baseline cookie tanpa konsen sudah ada** (GA4 aktif, grep `consent` = 0 hit). Clarity menambah `_clck`/`_clsk` + third-party `CLID`/`MUID`/`MR`/`SM`/`ANONCHK` (advertising/operasional).
4. **CSP belum aktif di mana pun** — `SECURITY_HEADERS` di `libs/security/.../security.constants.ts:90-99` adalah konstanta mati (0 referensi); BE hanya `helmet()` default di `api-gateway/src/main.ts:54`. Jadi "Clarity merusak CSP" bukan isu nyata hari ini.
5. **Vendor facts (Learn/MS, dicapture 2026-12-01):** gratis tanpa batas trafik; 100.000 sesi/project/hari; retensi playback 30 hari, click data & favorited 9 bulan (hapus permanen); `Balanced` default hanya mask angka+email; input box & dropdown selalu ter-mask; perubahan masking hingga 1 jam dan **tidak retroaktif**; deletion hanya bisa seluruh project; tidak bisa merekam canvas/iframe third-party; Clarity = **data controller** dan Microsoft punya akses data; Consent Mode default `denied` (cookieless), enforcement EEA/UK/CH sejak 31 Okt 2025.
6. **Pay-widget tidak relevan** — `WidgetPayment.tsx` memuat script eksternal di iframe pihak ketiga (Clarity tidak merekam isi third-party iframe), tetapi nominal invoice di DOM SatuInbox tetap terekam.

## Artefak yang dibuat
1. `SatuInbox/Assessments/infra/microsoft-clarity/microsoft-clarity-change-intake-brief.md` (v1.0)
2. `SatuInbox/Assessments/infra/microsoft-clarity/microsoft-clarity-implementation-assessment.md` (v1.0 — 22 findings: P1×4, P2×9, P3×8 + 3 requirement gap + 5 unknown)

## Asumsi & keputusan orkestrasi
- Assessment dibuat langsung oleh orchestrator (bukan subagent). Alasan: pekerjaan berbasis bukti kode + dokumentasi vendor, tidak ada downstream consumer yang butuh konteks bersih; biaya loop reviewer > manfaat. **Reviewer gate A/B belum dijalankan** — dicatat sebagai open item, bukan dilewati secara diam-diam.
- Interpretasi "semua surface yang masuk akal": BUKAN "pasang di semua surface", melainkan "nilai semua surface lalu putuskan". Hasilnya justru 3 surface dikecualikan.
- Demand screen: **L1** (satu permintaan, tanpa bukti blocker). Tidak diprioritaskan tanpa kenaikan dari user.

## Open items (butuh keputusan PM/Eng/Legal sebelum PRD)
- OQ-P1 cakupan v1 · OQ-P2 conversation replay/heatmap · OQ-P3 consent banner sekarang vs tunda · OQ-P4 definisi sukses (3–5 pertanyaan desain).
- OQ-T1 mekanisme (npm vs `<Script>`) · OQ-T2 deny-list final · OQ-T3 kill switch env vs runtime · OQ-T4 budget TBT.
- U-01 region data akun · U-02 status data controller/DPA · U-03 tenant audiens <18 · U-04 perubahan terms R&D.

## Next action
Jawab OQ-P1…P4 + telaah legal → update Change Intake Brief v1.1 (surface lock) → tulis PRD `PRD/Infra/prd-microsoft-clarity.md` → Gate A → QA pre-implementation.

---

## Transkrip Verbatim

### Turn 1 — User
microsoft clarity
jika di implement ke satuinbox

### Turn 1 — Assistant
[mengajukan klarifikasi: jenis pekerjaan + surface target]

### Turn 2 — User
Jawaban klarifikasi: (1) "Analisis kelayakan + risiko implementasi Clarity di SatuInbox (privacy, data residency, apa yang bisa/kagak bisa ditrack)"; (2) surface: "Semua surface yang masuk akal untuk Clarity".

### Turn 2 — Assistant
Memuat `workflow-orchestrator`, `workflow-analyzer`, `agent-init`; membaca `Rules/core/task-router.md`, `Rules/profiles/satuinbox.yml`, `Rules/core/change-management.md`, `Rules/core/analysis-and-risk.md`, `Rules/core/artifact-governance.md`. Memeriksa kode FE (layout root, GoogleAnalytics, WidgetScripts, WidgetPayment, MessageItem, proxy.ts, route list) dan BE (helmet, security constants). Mengambil dokumentasi Microsoft Clarity (setup, masking, cookies, consent management, data retention, npm package) dan menyusun Change Intake Brief v1.0 + Assessment Report v1.0 + summary ini. Keputusan: PROCEED_WITH_CAUTION dengan 5 syarat.
