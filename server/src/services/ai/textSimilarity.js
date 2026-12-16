/**
 * Small, dependency-free text-retrieval toolkit used by the self-made models:
 *   - tokenizer with stop-word removal and light stemming
 *   - BM25 ranking (admission knowledge retrieval)
 *   - TF-IDF cosine similarity (resume ↔ job description)
 * Everything is deterministic and explainable; no API call, no cost.
 */
const STOP = new Set(
  ('a an the and or of to in on at for from by with without is are was were be been being am do does did have has had this that these those it its ' +
    'i me my we our you your he she they them their what which who whom how when where why can could should would will shall may might must ' +
    'about into over under than then there here as if so not no yes also any all each per via etc please tell give need want like get').split(' '),
);

export function stem(w) {
  if (w.length <= 3) return w;
  if (/ies$/.test(w)) return `${w.slice(0, -3)}y`;
  if (/(ss|us|is)$/.test(w)) return w;
  if (/(ches|shes|xes|zes|ses)$/.test(w)) return w.slice(0, -2);
  if (/ing$/.test(w) && w.length > 5) return w.slice(0, -3);
  if (/ed$/.test(w) && w.length > 4) return w.slice(0, -2);
  if (/s$/.test(w)) return w.slice(0, -1);
  return w;
}

export function terms(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/\./g, '') // b.tech → btech, node.js → nodejs
    .replace(/[^a-z0-9+#\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t && !STOP.has(t) && (t.length > 1 || /\d/.test(t)))
    .map(stem);
}

/** BM25 over small document sets. Returns [{ index, score }] sorted best-first, scores > 0 only. */
export function bm25Rank(query, docs, { k1 = 1.4, b = 0.75 } = {}) {
  const q = [...new Set(terms(query))];
  const tokenized = docs.map((d) => terms(d));
  const N = docs.length || 1;
  const avgLen = tokenized.reduce((s, t) => s + t.length, 0) / N || 1;
  const df = new Map();
  for (const t of tokenized) for (const w of new Set(t)) df.set(w, (df.get(w) || 0) + 1);
  const scored = tokenized.map((toks, index) => {
    const tf = new Map();
    toks.forEach((w) => tf.set(w, (tf.get(w) || 0) + 1));
    let score = 0;
    for (const w of q) {
      const f = tf.get(w);
      if (!f) continue;
      const idf = Math.log(1 + (N - (df.get(w) || 0) + 0.5) / ((df.get(w) || 0) + 0.5));
      score += (idf * f * (k1 + 1)) / (f + k1 * (1 - b + (b * toks.length) / avgLen));
    }
    return { index, score };
  });
  return scored.filter((s) => s.score > 0).sort((x, y) => y.score - x.score);
}

/** TF-IDF cosine similarity of two texts (0–1), IDF estimated from the pair plus an optional background corpus. */
export function tfidfCosine(a, b, background = []) {
  const docs = [terms(a), terms(b), ...background.map(terms)];
  const df = new Map();
  docs.forEach((d) => new Set(d).forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
  const vec = (toks) => {
    const tf = new Map();
    toks.forEach((w) => tf.set(w, (tf.get(w) || 0) + 1));
    const v = new Map();
    tf.forEach((f, w) => v.set(w, (1 + Math.log(f)) * (Math.log((docs.length + 1) / ((df.get(w) || 0) + 1)) + 1)));
    return v;
  };
  const [va, vb] = [vec(docs[0]), vec(docs[1])];
  let dot = 0, na = 0, nb = 0;
  va.forEach((x, w) => { na += x * x; if (vb.has(w)) dot += x * vb.get(w); });
  vb.forEach((x) => { nb += x * x; });
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}
