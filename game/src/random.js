// Seeded randomness for Nusantara Drift. Every random choice in the game
// comes from one of these generators, so a fixed seed renders the same
// sky, the same belt and the same storms every time.

// mulberry32: a small, fast, deterministic PRNG.
export function makeSeededRandom(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Turn any short string into a stable 32-bit seed.
export function seedFromText(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Pick a value in [min, max) from a generator.
export function randomRange(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one item from an array using a generator.
export function randomPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
