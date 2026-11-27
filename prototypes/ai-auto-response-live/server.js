#!/usr/bin/env node
// AI Auto Response — Live prototype server (Hermes-backed, localhost only)
// Jalankan: npm start → http://127.0.0.1:5173
'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');
const os = require('os');
const dns = require('dns').promises;
const { spawn, execSync } = require('child_process');

const { BM25 } = require('./lib/search');
const { extractPdf, extractDocx, extractHtml, extractTxt, chunkText } = require('./lib/extract');

const PORT = Number(process.env.PORT || 5173);
const BIND = '127.0.0.1'; // WAJIB localhost — endpoint ini mengeksekusi agent
const DATA_DIR = path.join(__dirname, 'data');
const FILES_DIR = path.join(DATA_DIR, 'files');
const PROXY_MODELS = process.env.PROXY_MODELS || 'http://127.0.0.1:20128/v1/models';
const MAX_UPLOAD = 20 * 1024 * 1024;      // 20MB
const MAX_PAGES = 300;
const MAX_CRAWL_PAGES = 5;
const CRAWL_DELAY_MS = 3500;               // etika: 3-5s antar halaman
const RUN_BUDGET = 30;                     // detik budget per spawn
const HARD_TIMEOUT = 45 * 1000;            // ms hard-kill
const QUEUE_MAX = 3;
const HISTORY_MAX = 12;                    // turn riwayat terakhir
const STRICT_MIN_SCORE = 1.0;              // ambang BM25 -> strict fallback
const FALLBACK_TEXT = 'Saya tidak menemukan informasi itu di dokumentasi kami. Saya bisa menghubungkan Anda dengan agent kami untuk hal ini — tekan “Hubungi agent” atau ketik “agent”.';

/* ---------------- hermes.exe resolution (Windows spawn trap) ---------------- */
function resolveHermes() {
  const candidates = [];
  if (process.env.HERMES_CMD) candidates.push(process.env.HERMES_CMD);
  try {
    const out = execSync('where hermes', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    for (const line of out.split(/\r?\n/)) {
      const p = line.trim();
      if (p.toLowerCase().endsWith('.exe')) candidates.push(p); // .exe dulu — JANGAN .cmd
    }
    for (const line of out.split(/\r?\n/)) {
      const p = line.trim();
      if (p && !p.toLowerCase().endsWith('.cmd')) candidates.push(p);
    }
  } catch (e) { /* where gagal — lanjut ke kandidat statis */ }
  candidates.push(
    path.join(os.homedir(), '.hermes', 'bin', 'hermes.exe'),
    path.join(os.homedir(), 'AppData', 'Local', 'hermes', 'hermes-agent', '.hermes', 'bin', 'hermes.exe')
  );
  for (const c of candidates) {
    try { if (c && fs.existsSync(c)) return c; } catch (e) {}
  }
  return null;
}
const HERMES_CMD = resolveHermes();
if (!HERMES_CMD) {
  console.error('[FATAL] hermes.exe tidak ditemukan. Set env HERMES_CMD ke path absolut hermes.exe.');
  process.exit(1);
}
console.log('[hermes] using', HERMES_CMD);

/* ---------------- state + persistence ---------------- */
const state = {
  sources: [],   // {id,type:'url'|'file',name,status:'processing'|'indexed'|'failed',pages,error,url,addedAt}
  seq: 0,
};
const index = new BM25();

function persist() {
  try {
    fs.mkdirSync(FILES_DIR, { recursive: true });
    fs.writeFileSync(path.join(DATA_DIR, 'sources.json'), JSON.stringify(state.sources, null, 1));
    const chunks = index.docs.map(function (d) { return { sourceId: d.sourceId, name: d.name, page: d.page, text: d.text }; });
    fs.writeFileSync(path.join(DATA_DIR, 'chunks.json'), JSON.stringify(chunks));
  } catch (e) { console.error('[persist]', e.message); }
}
function rebuildIndex() {
  index.docs = [];
  index.df = new Map();
  for (const s of state.sources) {
    if (s.status !== 'indexed') continue;
    try {
      const chunks = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'chunks.json'), 'utf8'))
        .filter(function (c) { return c.sourceId === s.id; });
      chunks.forEach(function (c, i) {
        index.add({ id: s.id + '-' + i, sourceId: s.id, name: s.name, page: c.page, text: c.text });
      });
    } catch (e) {}
  }
}
(function boot() {
  try {
    state.sources = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'sources.json'), 'utf8'));
    state.seq = state.sources.reduce(function (m, s) { return Math.max(m, s.id); }, 0);
    rebuildIndex();
    console.log('[boot] sources:', state.sources.length, 'chunks:', index.docs.length);
  } catch (e) { /* fresh */ }
})();

function ingestChunks(source, chunks) {
  chunks.forEach(function (c, i) {
    index.add({ id: source.id + '-' + i, sourceId: source.id, name: source.name, page: c.page, text: c.text });
  });
  source.pages = source.pages || chunks.length;
  source.status = 'indexed';
  delete source.error;
  persist();
}

/* ---------------- hermes spawn ---------------- */
function stripSessionId(s) {
  return String(s || '').split(/\r?\n/).filter(function (l) { return !/^session_id:/.test(l.trim()); }).join('\n').trim();
}

function spawnHermes(prompt, model) {
  return new Promise(function (resolve) {
    // --model WAJIB prefix ninerouter/ explicit (tanpa prefix -> rute ke OpenAI -> gagal)
    const argv = ['chat', '--query-file', '-', '--oneshot', '-Q',
                  '--max-turns', '1', '--run-budget', String(RUN_BUDGET),
                  '--model', 'ninerouter/' + model];
    const child = spawn(HERMES_CMD, argv, { shell: false }); // shell:false — anti injection
    let out = '', err = '';
    const timer = setTimeout(function () {
      try { child.kill('SIGKILL'); } catch (e) {}
      resolve({ ok: false, error: 'timeout ' + HARD_TIMEOUT / 1000 + 's', output: stripSessionId(out) });
    }, HARD_TIMEOUT);
    child.stdout.on('data', function (d) { out += d; });
    child.stderr.on('data', function (d) { err += d; });
    child.on('error', function (e) { clearTimeout(timer); resolve({ ok: false, error: e.message }); });
    child.on('close', function (code) {
      clearTimeout(timer);
      resolve({ ok: code === 0, code: code, output: stripSessionId(out), stderr: stripSessionId(err).slice(-500) });
    });
    child.stdin.end(prompt);
  });
}

// FIFO serialize queue — jangan tolak pesan user (429 hanya saat overflow)
let inFlight = false;
const waiters = [];
function enqueue(fn) {
  return new Promise(function (resolve, reject) {
    if (inFlight && waiters.length >= QUEUE_MAX) {
      reject({ status: 429, error: 'antrean penuh, coba lagi' });
      return;
    }
    waiters.push({ fn: fn, resolve: resolve, reject: reject });
    drain();
  });
}
async function drain() {
  if (inFlight) return;
  const w = waiters.shift();
  if (!w) return;
  inFlight = true;
  try { w.resolve(await w.fn()); }
  catch (e) { w.reject(e); }
  finally { inFlight = false; drain(); }
}

/* ---------------- prompt assembly ---------------- */
const MODEL_RE = /^[A-Za-z0-9._\-/:]+$/;

function buildPrompt(message, history, grounding, retrieved, persona) {
  const parts = [];
  const personaText = (persona && String(persona).trim()) ? String(persona).trim().slice(0, 2000) : null;
  if (personaText) {
    parts.push('Persona / instruksi dari admin perusahaan (IKUTI ini):\n' + personaText);
    parts.push('ATURAN MUTLAK: Jawab LANGSUNG sebagai asisten chat biasa. JANGAN menggunakan tools, JANGAN membaca/menulis file, JANGAN menjalankan perintah apa pun, JANGAN menampilkan teks berpikir. Hanya balasan chat untuk customer.');
  } else {
    parts.push('Anda adalah asisten customer service "SatuInbox Bot" untuk Toko Dummy. Jawab singkat, sopan, dalam bahasa yang dipakai customer (ID/EN).');
    parts.push('ATURAN MUTLAK: Jawab LANGSUNG sebagai asisten chat biasa. JANGAN menggunakan tools, JANGAN membaca/menulis file, JANGAN menjalankan perintah apa pun, JANGAN menampilkan teks berpikir. Hanya balasan chat untuk customer.');
    parts.push('Jangan membahas refund, perubahan harga, atau kebijakan finansial — arahkan ke agent.');
  }
  if (grounding) {
    parts.push('URUTAN PRIORITAS ATURAN (WAJIB ikuti): (1) Jika pertanyaan customer tercakup dalam konteks dokumentasi di bawah — termasuk pertanyaan umum tentang produk, layanan, fitur, atau hal yang dijelaskan dokumentasi — WAJIB jawab dari konteks tersebut. Batasan cakupan dalam persona (mis. "di luar pesanan") TIDAK berlaku untuk topik yang dicakup dokumentasi. (2) Batasan persona berlaku hanya untuk topik yang TIDAK dicakup dokumentasi. (3) Larangan sistem (refund/finansial) tetap berlaku mutlak.');
    parts.push('Jawab HANYA berdasarkan konteks dokumentasi berikut. Jika jawaban tidak ada di konteks, JANGAN mengarang dan JANGAN memakai kalimat template/patuh baku — sampaikan dengan gaya bahasa natural (sesuai persona) bahwa informasi itu belum tersedia di dokumentasi, lalu tawarkan bantuan agent. Maksimal 2 kalimat, tanpa kutipan "Sumber".');
    parts.push('=== KONTEKS DOKUMENTASI ===');
    retrieved.forEach(function (r, i) {
      parts.push('[Konteks ' + (i + 1) + '] ' + r.doc.name + (r.doc.page ? ' (hlm. ' + r.doc.page + ')' : '') + ':\n' + r.doc.text);
    });
    parts.push('=== AKHIR KONTEKS ===');
    parts.push('Jika jawaban diambil dari konteks, tambahkan di BARIS TERAKHIR jawaban: "Sumber: <nama sumber> hlm. <halaman>" (halaman jika ada).');
  }
  if (history && history.length) {
    parts.push('=== RIWAYAT PERCAKAPAN (terbaru di bawah) ===');
    history.forEach(function (h) {
      parts.push((h.role === 'customer' ? 'Customer' : (h.role === 'agent' ? 'Agent' : 'Bot')) + ': ' + String(h.text).slice(0, 500));
    });
    parts.push('=== AKHIR RIWAYAT ===');
  }
  parts.push('Customer: ' + message);
  parts.push('Jawaban Anda (hanya balasan chat):');
  return parts.join('\n\n');
}

function parseCite(output) {
  const m = String(output || '').match(/(?:^|\n)\s*Sumber:\s*(.+?)\s*$/);
  if (!m) return { output: String(output || '').trim(), cite: null };
  const cite = 'Sumber: ' + m[1];
  const rest = String(output).slice(0, m.index).trim();
  return { output: rest || String(output).trim(), cite: cite };
}

/* ---------------- SSRF guard ---------------- */
function isPrivateIp(ip) {
  if (ip === '::1' || ip === '0.0.0.0') return true;
  const m = ip.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return false; // IPv6 publik — terima (selain ::1)
  const a = +m[1], b = +m[2];
  return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254);
}
async function assertUrlSafe(raw) {
  let u;
  try { u = new URL(raw); } catch (e) { throw { status: 400, error: 'URL tidak valid' }; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw { status: 400, error: 'Hanya http/https yang diizinkan' };
  const host = u.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) throw { status: 400, error: 'URL internal tidak diizinkan' };
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) && isPrivateIp(host)) throw { status: 400, error: 'Alamat internal tidak diizinkan' };
  let addrs;
  try { addrs = await dns.lookup(host, { all: true }); } catch (e) { throw { status: 400, error: 'DNS tidak terresolve: ' + host }; }
  for (const a of addrs) { if (isPrivateIp(a.address)) throw { status: 400, error: 'Alamat internal tidak diizinkan (DNS rebinding guard)' }; }
  return u;
}

async function robotsAllows(u) {
  try {
    const r = await fetch(new URL('/robots.txt', u.origin).href, { signal: AbortSignal.timeout(8000), redirect: 'manual' });
    if (r.status !== 200) return true;
    const txt = await r.text();
    let applies = false, disallowAll = false;
    for (const line of txt.split(/\r?\n/)) {
      const l = line.trim().toLowerCase();
      if (l.startsWith('user-agent:')) applies = l.includes('*');
      else if (applies && l.startsWith('disallow:')) {
        const p = l.slice(9).trim();
        if (p === '/') disallowAll = true;
      }
    }
    return !disallowAll;
  } catch (e) { return true; } // robots gagal diambil -> teruskan sopan
}

async function fetchPage(u) {
  let cur = u;
  for (let hop = 0; hop < 4; hop++) {
    const r = await fetch(cur.href, { redirect: 'manual', signal: AbortSignal.timeout(12000),
      headers: { 'user-agent': 'SatuInbox-Prototype-Ingest/1.0' } });
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
      cur = await assertUrlSafe(new URL(r.headers.get('location'), cur).href); // re-validasi tiap redirect
      continue;
    }
    if (!r.ok) throw { status: 400, error: 'HTTP ' + r.status + ' dari ' + cur.host };
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    if (!/text\/(html|plain)/.test(ct)) throw { status: 400, error: 'Konten bukan HTML/teks (' + ct + ')' };
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 2 * 1024 * 1024) throw { status: 400, error: 'Halaman terlalu besar (>2MB)' };
    return { url: cur, body: buf.toString('utf8') };
  }
  throw { status: 400, error: 'Terlalu banyak redirect' };
}

/* ---------------- express ---------------- */
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(express.raw({ type: 'application/octet-stream', limit: MAX_UPLOAD + 1024 }));

// loopback guard untuk SEMUA /api (endpoint mengeksekusi agent lokal)
app.use('/api', function (req, res, next) {
  const ip = String(req.ip || req.connection?.remoteAddress || '').replace('::ffff:', '');
  const ok = ip === '127.0.0.1' || ip === '::1' || ip.startsWith('127.');
  if (!ok) return res.status(403).json({ error: 'hanya dari localhost', ip: ip });
  next();
});

app.get('/api/health', function (req, res) {
  res.json({ ok: true, hermes: HERMES_CMD, sources: state.sources.length, chunks: index.docs.length, model_default: 'combo-2' });
});

let modelsCache = null, modelsCacheAt = 0;
app.get('/api/models', async function (req, res) {
  try {
    if (modelsCache && Date.now() - modelsCacheAt < 5 * 60 * 1000) return res.json({ ok: true, models: modelsCache, cached: true });
    const r = await fetch(PROXY_MODELS, { signal: AbortSignal.timeout(8000) });
    const j = await r.json();
    modelsCache = (j.data || []).map(function (m) {
      return { id: m.id, context: m.context_length || null, tools: !!(m.capabilities || {}).tools, reasoning: !!(m.capabilities || {}).reasoning, vision: !!(m.capabilities || {}).vision };
    });
    modelsCacheAt = Date.now();
    res.json({ ok: true, models: modelsCache });
  } catch (e) {
    res.json({ ok: false, error: 'proxy model tidak terjangkau: ' + e.message, models: modelsCache || [] });
  }
});

app.post('/api/hermes', async function (req, res) {
  try {
    const body = req.body || {};
    const message = String(body.message || '').trim();
    if (!message) return res.status(400).json({ error: 'pesan kosong' });
    const model = MODEL_RE.test(String(body.model || '')) ? String(body.model) : 'combo-2';
    const grounding = !!body.grounding;
    const persona = body.persona ? String(body.persona) : null;
    const banned = !!body.banned;
    const history = Array.isArray(body.history) ? body.history.slice(-HISTORY_MAX) : [];

    if (banned) {
      // topik terlarang: aturan deterministik tetap di client, hanya FRAASING yang natural via LLM
      const prompt = (persona ? 'Persona / instruksi dari admin perusahaan (IKUTI ini):\n' + persona + '\n\n' : '') +
        'ATURAN MUTLAK: Jawab LANGSUNG sebagai chat biasa, tanpa tools, tanpa teks berpikir.\n\n' +
        'Customer menyinggung topik yang di luar cakupanmu (dikawal sistem: topik terlarang). Tolak dengan gaya natural sesuai persona (jangan kalimat baku/template), JANGAN membahas isi topik sama sekali, lalu tawarkan bantuan agent secara natural. Maksimal 2 kalimat.\n\n' +
        'Customer: ' + message + '\nJawaban Anda:';
      const result = await enqueue(function () { return spawnHermes(prompt, model); });
      if (!result.ok) return res.json({ ok: true, output: FALLBACK_TEXT, cite: null, strict: true, degraded: true });
      return res.json({ ok: true, output: parseCite(result.output).output, cite: null, strict: true });
    }

    let retrieved = [];
    if (grounding) {
      retrieved = index.search(message, 5);
      if (!retrieved.length || retrieved[0].score < STRICT_MIN_SCORE) {
        // Tidak ditemukan: JANGAN kirim template — minta LLM menyampaikan natural sesuai persona
        const prompt = (persona ? 'Persona / instruksi dari admin perusahaan (IKUTI ini):\n' + persona + '\n\n' : '') +
          'ATURAN MUTLAK: Jawab LANGSUNG sebagai chat biasa, tanpa tools, tanpa teks berpikir.\n\n' +
          'Pertanyaan customer TIDAK dapat dijawab dari dokumentasi yang tersedia (relevansi rendah). Tugasmu: sampaikan dengan gaya natural dan manusiawi (sesuai persona) bahwa informasi itu belum tersedia di dokumentasi kami, lalu WAJIB tawarkan untuk menyambungkan ke agent manusia (katakan dengan variasi bahasa: "saya sambungkan ke agent", "mau saya hubungkan ke tim agent?", dst). JANGAN memakai kalimat template/patuh baku, JANGAN mengarang alasan/fakta, JANGAN mengarahkan ke halaman/fitur lain sebagai pengganti agent. Maksimal 2 kalimat. Tanpa baris "Sumber".\n\n' +
          'Customer: ' + message + '\nJawaban Anda:';
        const result = await enqueue(function () { return spawnHermes(prompt, model); });
        if (!result.ok) return res.json({ ok: true, output: FALLBACK_TEXT, cite: null, strict: true, degraded: true });
        return res.json({ ok: true, output: parseCite(result.output).output, cite: null, strict: true, topScore: retrieved[0] ? retrieved[0].score : 0 });
      }
    }
    const prompt = buildPrompt(message, history, grounding, retrieved, persona);
    const result = await enqueue(function () { return spawnHermes(prompt, model); });
    if (!result.ok) return res.status(500).json({ ok: false, error: result.error || ('exit ' + result.code), stderr: result.stderr });
    const parsed = parseCite(result.output);
    res.json({ ok: true, output: parsed.output, cite: parsed.cite, topScore: retrieved[0] ? retrieved[0].score : undefined });
  } catch (e) {
    if (e && e.status) return res.status(e.status).json({ error: e.error });
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/key/test', async function (req, res) {
  try {
    const model = MODEL_RE.test(String(req.body?.model || '')) ? String(req.body.model) : 'combo-2';
    const result = await enqueue(function () { return spawnHermes('reply exactly: PONG', model); });
    res.json({ ok: result.ok, pong: /PONG/.test(result.output || ''), model: model, error: result.ok ? undefined : (result.error || result.stderr) });
  } catch (e) {
    if (e && e.status) return res.status(e.status).json({ error: e.error });
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/sources', function (req, res) {
  res.json({ ok: true, sources: state.sources.map(function (s) {
    return { id: s.id, type: s.type, name: s.name, status: s.status, pages: s.pages || 0, error: s.error, url: s.url, addedAt: s.addedAt };
  }) });
});

app.post('/api/sources/upload', async function (req, res) {
  try {
    const name = String(req.query.name || '').trim();
    const buf = req.body;
    if (!buf || !buf.length) return res.status(400).json({ error: 'berkas kosong' });
    if (buf.length > MAX_UPLOAD) return res.status(400).json({ error: 'ukuran > 20MB' });
    const lower = name.toLowerCase();
    const isPdf = buf.slice(0, 5).toString('latin1') === '%PDF-';
    const isZip = buf.slice(0, 2).toString('latin1') === 'PK';
    if (!isPdf && !isZip && !/\.(txt|md)$/.test(lower)) {
      return res.status(400).json({ error: 'Format tidak didukung (PDF, DOCX, TXT, MD)' });
    }
    if (/\.doc$/.test(lower) && !isZip) return res.status(400).json({ error: 'Format .doc lama — konversi ke DOCX dulu' });
    if (/\.docx$/.test(lower) && !isZip) return res.status(400).json({ error: 'DOCX tidak valid (bukan zip)' });

    const source = { id: ++state.seq, type: 'file', name: name || 'berkas', status: 'processing', pages: 0, addedAt: new Date().toISOString() };
    state.sources.push(source);
    persist();
    res.json({ ok: true, source: source });

    setImmediate(async function () {
      try {
        fs.mkdirSync(FILES_DIR, { recursive: true });
        fs.writeFileSync(path.join(FILES_DIR, source.id + '.bin'), buf);
        let r;
        if (isPdf) r = await extractPdf(buf);
        else if (isZip) r = await extractDocx(buf);
        else r = extractTxt(buf);
        if (r.chunks.length > MAX_PAGES * 4) r.chunks = r.chunks.slice(0, MAX_PAGES * 4);
        source.pages = r.pages;
        ingestChunks(source, r.chunks);
        console.log('[ingest] file', source.name, '->', r.chunks.length, 'chunks');
      } catch (e) {
        source.status = 'failed';
        source.error = e.code === 'SCANNED' ? 'PDF hasil scan — OCR belum didukung' : ('Gagal ekstrak: ' + e.message);
        persist();
      }
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/sources/url', async function (req, res) {
  const raw = String(req.body?.url || '').trim();
  if (!raw) return res.status(400).json({ error: 'URL tidak boleh kosong' });
  let u;
  try { u = await assertUrlSafe(raw); } catch (e) { return res.status(e.status || 400).json({ error: e.error || 'URL tidak valid' }); }
  if (!(await robotsAllows(u))) return res.status(400).json({ error: 'Ditolak oleh robots.txt situs' });

  const source = { id: ++state.seq, type: 'url', name: u.href, url: u.href, status: 'processing', pages: 0, addedAt: new Date().toISOString() };
  state.sources.push(source);
  persist();
  res.json({ ok: true, source: source });

  setImmediate(async function () {
    try {
      const queue = [u.href];
      const seen = new Set();
      const all = [];
      while (queue.length && seen.size < MAX_CRAWL_PAGES) {
        const next = queue.shift();
        if (seen.has(next)) continue;
        seen.add(next);
        const page = await fetchPage(new URL(next));
        const ex = extractHtml(page.body);
        all.push({ text: ex.text, page: null });
        if (seen.size === 1 && ex.title) source.name = ex.title + ' — ' + u.host;
        // link sama-ori (depth 1)
        if (seen.size === 1) {
          const links = (page.body.match(/href="([^"#?]+)"/gi) || [])
            .map(function (m) { return m.slice(6, -1); })
            .filter(function (h) { try { const lu = new URL(h, u.origin); return lu.origin === u.origin && /^https?:/.test(lu.protocol) && !/\.(png|jpg|jpeg|gif|svg|pdf|zip|css|js)$/i.test(lu.pathname); } catch (e) { return false; } })
            .map(function (h) { return new URL(h, u.origin).href; });
          for (const l of links.slice(0, MAX_CRAWL_PAGES - 1)) if (!seen.has(l)) queue.push(l);
        }
        if (queue.length) await new Promise(function (r) { setTimeout(r, CRAWL_DELAY_MS); }); // etika crawl
      }
      const chunks = [];
      all.forEach(function (p) { chunkText(p.text).forEach(function (c) { chunks.push({ text: c, page: null }); }); });
      if (!chunks.length) throw new Error('Tidak ada teks yang bisa diekstrak');
      source.pages = seen.size;
      ingestChunks(source, chunks);
      console.log('[ingest] url', source.name, '->', chunks.length, 'chunks,', seen.size, 'halaman');
    } catch (e) {
      source.status = 'failed';
      source.error = 'Gagal crawl: ' + e.message;
      persist();
    }
  });
});

app.post('/api/sources/:id/refresh', function (req, res) {
  const s = state.sources.find(function (x) { return x.id === Number(req.params.id); });
  if (!s) return res.status(404).json({ error: 'tidak ada' });
  if (s.type !== 'url') return res.status(400).json({ error: 'refresh hanya untuk URL — upload ulang untuk berkas' });
  s.status = 'processing';
  persist();
  res.json({ ok: true, source: s });
  // re-crawl sederhana: panggil ulang alur url
  setImmediate(async function () {
    try {
      const u = await assertUrlSafe(s.url);
      const page = await fetchPage(u);
      const ex = extractHtml(page.body);
      index.removeBySource(s.id);
      const chunks = chunkText(ex.text).map(function (c) { return { text: c, page: null }; });
      s.pages = 1;
      ingestChunks(s, chunks);
    } catch (e) {
      s.status = 'failed';
      s.error = 'Gagal refresh: ' + e.message;
      persist();
    }
  });
});

app.delete('/api/sources/:id', function (req, res) {
  const id = Number(req.params.id);
  const s = state.sources.find(function (x) { return x.id === id; });
  if (!s) return res.status(404).json({ error: 'tidak ada' });
  state.sources = state.sources.filter(function (x) { return x.id !== id; });
  index.removeBySource(id);
  try { fs.unlinkSync(path.join(FILES_DIR, id + '.bin')); } catch (e) {}
  persist();
  res.json({ ok: true });
});

app.use(express.static(__dirname));

app.listen(PORT, BIND, function () {
  console.log('[live] http://127.0.0.1:' + PORT + ' (localhost only)');
});
