// Ekstraksi teks: PDF (page-aware), DOCX, HTML, TXT + chunker
'use strict';

const pdfParseMod = require('pdf-parse');
// kompatibel v1 (function) dan v2 (class PDFParse)
const pdfParse = (typeof pdfParseMod === 'function') ? pdfParseMod : null;
const PDFParseClass = (pdfParseMod && pdfParseMod.PDFParse) || null;
const mammoth = require('mammoth');

// chunk ~1800 char dengan overlap 200 (≈ 450 token, aman untuk context apa pun)
function chunkText(text, size, overlap) {
  size = size || 1800;
  overlap = overlap || 200;
  const chunks = [];
  const paras = String(text || '').split(/\n{2,}/);
  let buf = '';
  for (const p of paras) {
    if (buf.length + p.length + 2 > size && buf.length) {
      chunks.push(buf.trim());
      buf = buf.slice(Math.max(0, buf.length - overlap));
    }
    buf += (buf ? '\n\n' : '') + p;
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks.filter(function (c) { return c.length > 40; });
}

async function extractPdf(buffer) {
  let pages = [];
  let text = '';
  let numpages = 0;
  if (PDFParseClass) {
    // pdf-parse v2: pages sudah terpisah per halaman
    const parser = new PDFParseClass({ data: new Uint8Array(buffer) });
    const r = await parser.getText();
    text = (r.text || '').trim();
    numpages = r.total || (r.pages || []).length || 1;
    (r.pages || []).forEach(function (pg) { pages.push({ num: pg.num, text: pg.text || '' }); });
  } else {
    // pdf-parse v1 fallback
    const data = await pdfParse(buffer, {
      pagerender: function (pageData) {
        return pageData.getTextContent().then(function (tc) {
          const txt = tc.items.map(function (i) { return i.str; }).join(' ');
          pages.push({ num: pages.length + 1, text: txt });
          return txt;
        });
      },
    });
    text = (data.text || '').trim();
    numpages = data.numpages || pages.length || 1;
  }
  // deteksi PDF hasil scan: hampir tidak ada teks
  if (text.length < 40) {
    const err = new Error('PDF hasil scan — OCR belum didukung');
    err.code = 'SCANNED';
    throw err;
  }
  // pecah per halaman → chunk page-aware
  const out = [];
  pages.forEach(function (pg) {
    chunkText(pg.text).forEach(function (c) {
      out.push({ text: c, page: pg.num || null });
    });
  });
  if (!out.length) chunkText(text).forEach(function (c) { out.push({ text: c, page: null }); });
  return { chunks: out, pages: numpages, text: text };
}

async function extractDocx(buffer) {
  const r = await mammoth.extractRawText({ buffer: buffer });
  return { chunks: chunkText(r.value).map(function (c) { return { text: c, page: null }; }), pages: 1, text: r.value };
}

function extractHtml(html) {
  const title = ((String(html).match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || '').trim();
  const body = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ');
  return { title: title, text: body.trim() };
}

function extractTxt(buffer) {
  return { chunks: chunkText(buffer.toString('utf8')).map(function (c) { return { text: c, page: null }; }), pages: 1, text: buffer.toString('utf8') };
}

module.exports = { chunkText, extractPdf, extractDocx, extractHtml, extractTxt };
