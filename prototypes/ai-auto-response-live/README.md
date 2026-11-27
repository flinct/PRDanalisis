# AI Auto Response — Live Prototype (Hermes-backed)

Prototype **real interactive** dari fitur AI Auto Response (SatuInbox): jawaban AI sungguhan via **Hermes CLI**, grounding dokumen nyata (PDF/DOCX/URL) dengan sitasi, model picker, dan sinkron 2 window (customer widget ↔ agent inbox).

## Run

```bash
cd prototypes/ai-auto-response-live
npm install
npm start          # → http://127.0.0.1:5173
```

Server hanya listen di **127.0.0.1** (endpoint mengeksekusi agent lokal — jangan diekspos ke LAN).

Prasyarat:
- `hermes.exe` di PATH (atau set env `HERMES_CMD` ke path absolut).
- 9Router proxy `127.0.0.1:20128` hidup (untuk daftar model + routing LLM).

## Mode

- **Live** (badge "Hermes (testing)" di topbar): server terdeteksi → chat memanggil Hermes sungguhan, upload/crawl nyata, retrieval BM25 + sitasi asli.
- **Canned demo** (badge "Canned demo"): server mati → otomatis fallback ke demo script — aman untuk presentasi di mana saja.

## Fitur

| Fitur | Keterangan |
|---|---|
| Chat AI | `POST /api/hermes` → spawn `hermes chat --oneshot` (model `ninerouter/<id>`, prompt via stdin, anti injection) |
| Model picker | Dropdown + search dari 414 model `/v1/models` proxy; tombol **Uji model** = smoke PONG per model |
| Knowledge sources | Upload **multiple** PDF/DOCX/TXT/MD sekaligus (drag & drop / file picker; ekstrak asli, page-aware) + tautan URL (crawl + SSRF guard + robots.txt) |
| Grounding | Toggle "Jawab berdasarkan dokumentasi" → jawaban dari chunk (BM25) + sitasi `Sumber: … hlm. N`; skor rendah → strict "tidak tahu" + tawaran agent (tanpa panggil LLM) |
| Multi-window | Tombol 🪟 Customer / 🪟 Agent → window terpisah, state sinkron via BroadcastChannel + localStorage |
| Fallback | Semua jalur live punya fallback canned — error server tidak pernah mematikan demo |

## Security (prototype-level, sudah sesuai plan)

- Loopback-only guard untuk semua `/api`.
- SSRF guard untuk crawl: blok localhost/IP privat/169.254 (cek literal + DNS resolve), validasi ulang tiap redirect, timeout + size limit.
- `spawn(..., {shell:false})` + prompt via stdin (`--query-file -`) — anti shell injection.
- `hermes.exe` di-resolve absolut saat startup (hindari jebakan `hermes.cmd` batch).
- Key/API tidak disimpan — provider testing = Hermes; jalur OpenAI-compatible (BYOK) = fase berikutnya.

## Catatan jujur untuk demo

- **Latency:** tiap pesan = full agent spawn (bisa 5-30 detik) — **bukan** representasi latency produksi (direct LLM API = 1-5 detik). Badge "Hermes (testing)" ada karena itu.
- **Strict fallback** bekerja deterministik dari skor BM25 (bukan LLM) — pertanyaan di luar dokumen yang di-upload akan ditolak dengan kalimat "tidak ditemukan" + tawaran agent.
- Riwayat percakapan dikirim maksimal 12 turn terakhir.
- Crawl: maks 5 halaman per tautan, delay 3.5 detik antar halaman, robots.txt dihormati.

## Struktur

```
server.js        # express: /api/hermes, /api/models, /api/sources/*, /api/key/test
lib/search.js    # BM25 index
lib/extract.js   # PDF (page-aware), DOCX, HTML, TXT + chunker
index.html       # prototype UI (live-mode layer + fallback canned)
data/            # sources.json, chunks.json, files/ (persisten, bisa dihapus kapan saja)
```
