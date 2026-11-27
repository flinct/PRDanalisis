// BM25 index — sederhana, offline, tanpa dependency
'use strict';

const STOP = new Set(['yang','dan','di','ke','dari','ini','itu','untuk','pada','atau','dengan','adalah','juga','saya','kamu','anda','kami','kita','mereka','dia','itu','apa','bagaimana','kenapa','kapan','dimana','siapa','bisa','dapat','akan','sudah','belum','tidak','bukan','ya','iya','no','the','a','an','is','are','was','were','be','been','to','of','in','for','on','with','and','or','how','what','why','when','where','who','can','could','would','should','do','does','did','not','yes','it','this','that','i','you','we','they']);

function tokenize(t) {
  return String(t || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(function (w) { return w.length > 1 && !STOP.has(w); });
}

class BM25 {
  constructor(k1, b) {
    this.k1 = k1 || 1.2;
    this.b = b || 0.75;
    this.docs = [];   // {id, sourceId, name, page, text, tokens}
    this.df = new Map();
  }
  add(doc) {
    const tokens = tokenize(doc.text);
    doc.tokens = tokens;
    this.docs.push(doc);
    const seen = new Set();
    for (const t of tokens) {
      if (!seen.has(t)) { this.df.set(t, (this.df.get(t) || 0) + 1); seen.add(t); }
    }
  }
  removeBySource(sourceId) {
    this.docs = this.docs.filter(function (d) { return d.sourceId !== sourceId; });
    // rebuild df
    this.df = new Map();
    for (const d of this.docs) {
      const seen = new Set();
      for (const t of d.tokens) {
        if (!seen.has(t)) { this.df.set(t, (this.df.get(t) || 0) + 1); seen.add(t); }
      }
    }
  }
  search(query, k) {
    k = k || 5;
    const q = tokenize(query);
    const N = this.docs.length || 1;
    const avgdl = this.docs.reduce(function (s, d) { return s + d.tokens.length; }, 0) / N || 1;
    const scored = [];
    for (const d of this.docs) {
      const tf = new Map();
      for (const t of d.tokens) tf.set(t, (tf.get(t) || 0) + 1);
      let score = 0;
      for (const t of q) {
        const f = tf.get(t) || 0;
        if (!f) continue;
        const df = this.df.get(t) || 1;
        const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
        score += idf * (f * (this.k1 + 1)) / (f + this.k1 * (1 - this.b + (this.b * d.tokens.length) / avgdl));
      }
      if (score > 0) scored.push({ doc: d, score: score });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, k);
  }
}

module.exports = { BM25, tokenize };
