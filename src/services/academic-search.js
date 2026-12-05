// src/services/academic-search.js
// Pure search/rank service for academic selectors (integration plan §9).
// No IndexedDB, no DOM: callers pass candidate records and a label function.
//
// Deterministic ranking (spec §9):
//   1. exact normalized match
//   2. prefix match
//   3. token-prefix match
//   4. substring match
//   5. conservative spelling-tolerance match (edit distance <= 1 on tokens)
//
// Fuzzy matching NEVER silently commits a value; it only orders suggestions.

export function normalize(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

// Bounded Levenshtein distance (early-out above `max`). Used only for the
// conservative spelling-tolerance tier.
export function editDistance(a, b, max = 2) {
  const s = String(a);
  const t = String(b);
  if (s === t) return 0;
  if (Math.abs(s.length - t.length) > max) return max + 1;
  let prev = Array.from({ length: t.length + 1 }, (_, i) => i);
  for (let i = 1; i <= s.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[t.length];
}

const TIER = { EXACT: 0, PREFIX: 1, TOKEN_PREFIX: 2, SUBSTRING: 3, FUZZY: 4 };

function tierOf(query, normalizedLabel) {
  if (!query) return TIER.SUBSTRING;
  if (normalizedLabel === query) return TIER.EXACT;
  if (normalizedLabel.startsWith(query)) return TIER.PREFIX;
  const tokens = normalizedLabel.split(' ');
  if (tokens.some((tok) => tok.startsWith(query))) return TIER.TOKEN_PREFIX;
  if (normalizedLabel.includes(query)) return TIER.SUBSTRING;
  // Conservative fuzzy: query within edit distance 1 of any token.
  if (query.length >= 3 && tokens.some((tok) => editDistance(query, tok, 1) <= 1)) return TIER.FUZZY;
  return null;
}

/**
 * Rank candidate records against a query string.
 * @param {Array<object>} candidates
 * @param {string} query
 * @param {{labelOf?:(c:object)=>string, filter?:(c:object)=>boolean, limit?:number}} [opts]
 * @returns {Array<{item:object, label:string, tier:number, score:number}>}
 */
export function search(candidates, query, opts = {}) {
  const labelOf = opts.labelOf ?? ((c) => c?.name ?? c?.label ?? c?.id ?? '');
  const filter = opts.filter ?? (() => true);
  const q = normalize(query);
  const results = [];
  for (const item of candidates || []) {
    if (!filter(item)) continue;
    const label = String(labelOf(item));
    const tier = tierOf(q, normalize(label));
    if (tier === null) continue;
    // Secondary alphabetical ordering keeps ranking deterministic within a tier.
    results.push({ item, label, tier, score: tier });
  }
  results.sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    return a.label.localeCompare(b.label);
  });
  return opts.limit ? results.slice(0, opts.limit) : results;
}

/**
 * Build a committed context value with provenance (spec §6.4). A highlighted
 * suggestion is not a committed value; this is only called on explicit select.
 * @param {{id?:string, label:string, source?:string, verified?:string}} v
 */
export function contextValue({ id, label, source, verified } = {}) {
  return {
    id: id ?? null,
    label: String(label ?? ''),
    source: source ?? 'teacher_supplied',
    verified: verified ?? 'unverified',
  };
}

export default { normalize, editDistance, search, contextValue };
