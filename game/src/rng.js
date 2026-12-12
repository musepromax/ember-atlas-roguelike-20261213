'use strict';
/* Ember Atlas — deterministic randomness.
   A seed string is hashed (xmur3-style) into a mulberry32 stream, so the
   same seed always charts the same map, shuffles and rewards. */
window.EA = window.EA || {};

EA.hashSeed = function (str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
};

EA.makeRng = function (seedStr) {
  let a = EA.hashSeed(String(seedStr)) || 1;
  const next = function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    pick(arr) { return arr[Math.floor(next() * arr.length)]; },
    chance(p) { return next() < p; },
    shuffle(arr) {
      const a2 = arr.slice();
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const t = a2[i]; a2[i] = a2[j]; a2[j] = t;
      }
      return a2;
    },
    weighted(pairs) { // [[value, weight], ...]
      let total = 0;
      for (const p of pairs) total += p[1];
      let roll = next() * total;
      for (const p of pairs) { roll -= p[1]; if (roll <= 0) return p[0]; }
      return pairs[pairs.length - 1][0];
    },
  };
};

EA.clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
EA.esc = function (s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
};
