// Deterministic Mulberry32 pseudo-random generator for reproducible runs and showcase screenshots.

export function createSeededRng(seed) {
  let state = (seed >>> 0) || 0x6d2b79f5;
  return function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function jitterRange(rng, min, max) {
  return min + rng() * (max - min);
}

export function pickWeighted(rng, entries) {
  let total = 0;
  for (let i = 0; i < entries.length; i += 1) total += entries[i].weight;
  let roll = rng() * total;
  for (let i = 0; i < entries.length; i += 1) {
    roll -= entries[i].weight;
    if (roll <= 0) return entries[i].value;
  }
  return entries[entries.length - 1].value;
}
