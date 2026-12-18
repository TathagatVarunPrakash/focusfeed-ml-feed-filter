
// FocusFeed ML model: on-device content-based relevance classifier.
// TF-IDF vectors + cosine similarity to a topic profile, with Rocchio
// relevance feedback: user likes/dislikes shift the profile centroid.
// Runs entirely in the browser; no data leaves the device.
(function (global) {
  const STOP = new Set(("the a an and or of to in on for with is are was were be been " +
    "this that it its at by from as your you my we i how what why when " +
    "full video watch new best top part episode hindi english").split(" "));

  // Small synonym expansion so related words match even without exact keywords.
  const SYNONYMS = {
    dsa: ["data", "structures", "algorithms"], coding: ["programming", "code"],
    programming: ["coding", "code", "software"], maths: ["mathematics", "math"],
    math: ["mathematics", "maths"], physics: ["mechanics", "thermodynamics"],
    chemistry: ["chemical", "reaction"], biology: ["bio", "cell"],
    exam: ["preparation", "revision", "test"], study: ["learning", "lecture", "tutorial"],
    lecture: ["tutorial", "course", "class"], tutorial: ["lecture", "course"],
    ml: ["machine", "learning"], ai: ["artificial", "intelligence", "machine", "learning"],
    gym: ["fitness", "workout"], fitness: ["gym", "workout"],
    finance: ["money", "investing", "stock"], cooking: ["recipe", "food"],
    algorithms: ["sorting", "graph", "search", "recursion", "dynamic", "complexity", "tree"],
    structures: ["array", "linked", "stack", "queue", "heap", "tree", "hash", "trie", "graph"],
    learning: ["neural", "deep", "model", "training", "regression", "classification"],
    machine: ["learning", "neural", "model"],
  };

  function stem(w) {
    return w.replace(/(ing|edly|edly|ed|es|s)$/, (m) => (w.length - m.length >= 3 ? "" : m));
  }

  function tokenize(text) {
    const raw = (text || "").toLowerCase().replace(/[^a-z0-9+# ]/g, " ").split(/\s+/).filter(Boolean);
    const out = [];
    for (const w of raw) {
      if (STOP.has(w) || w.length < 2) continue;
      out.push(stem(w));
      if (SYNONYMS[w]) out.push(...SYNONYMS[w].map(stem));
      if (["python","java","javascript","code","api","sql","git","compiler","database"].includes(w))
        out.push("programming");
    }
    return out;
  }

  function termFreq(tokens) {
    const tf = new Map();
    for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
    for (const [t, c] of tf) tf.set(t, 1 + Math.log(c)); // sublinear TF
    return tf;
  }

  // IDF from the current feed corpus so common words count less.
  function buildIdf(corpusTexts) {
    const df = new Map();
    for (const text of corpusTexts) {
      for (const t of new Set(tokenize(text))) df.set(t, (df.get(t) || 0) + 1);
    }
    const N = Math.max(corpusTexts.length, 1);
    const idf = new Map();
    for (const [t, c] of df) idf.set(t, Math.log(1 + N / (1 + c)));
    return idf;
  }

  function vectorize(text, idf) {
    const vec = new Map();
    for (const [t, tf] of termFreq(tokenize(text))) {
      vec.set(t, tf * (idf && idf.has(t) ? idf.get(t) : 1.0));
    }
    return vec;
  }

  function addScaled(acc, vec, scale) {
    for (const [t, v] of vec) acc.set(t, (acc.get(t) || 0) + scale * v);
    return acc;
  }

  // Rocchio profile: alpha*topics + beta*mean(liked) - gamma*mean(disliked)
  function buildProfile(topicsText, likedTexts, dislikedTexts, idf) {
    const profile = new Map();
    addScaled(profile, vectorize(topicsText, idf), 1.0);
    if (likedTexts && likedTexts.length) {
      for (const t of likedTexts) addScaled(profile, vectorize(t, idf), 0.75 / likedTexts.length);
    }
    if (dislikedTexts && dislikedTexts.length) {
      for (const t of dislikedTexts) addScaled(profile, vectorize(t, idf), -0.5 / dislikedTexts.length);
    }
    for (const [t, v] of profile) if (v <= 0) profile.delete(t);
    return profile;
  }

  function cosine(a, b) {
    let dot = 0, na = 0, nb = 0;
    for (const v of a.values()) na += v * v;
    for (const v of b.values()) nb += v * v;
    if (!na || !nb) return 0;
    const [small, big] = a.size < b.size ? [a, b] : [b, a];
    for (const [t, v] of small) if (big.has(t)) dot += v * big.get(t);
    return dot / (Math.sqrt(na) * Math.sqrt(nb));
  }

  // Relevance score in [0,1]: cosine similarity of item text to topic profile.
  function score(text, profile, idf) {
    return cosine(vectorize(text, idf), profile);
  }

  const api = { tokenize, buildIdf, vectorize, buildProfile, cosine, score };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.FocusFeedML = api;
})(typeof window !== "undefined" ? window : globalThis);
