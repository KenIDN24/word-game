// rack.js — the consonant rack and the vowel pool: drawing, spending, refilling.
// Consonants are free and plentiful; vowels are the scarce resource.

export const VOWELS = ["A", "E", "I", "O", "U"];
export const RACK_SIZE = 12;
export const POOL_START = 6;
export const POOL_MAX = 6;

// Weighted consonant bag: common letters show up more often, so the rack
// usually holds something spellable. Q, X, Z, J are rare on purpose.
const CONSONANT_BAG = [
  "T", "T", "T", "T", "N", "N", "N", "N", "R", "R", "R", "R",
  "S", "S", "S", "S", "L", "L", "L", "C", "C", "C", "D", "D", "D",
  "P", "P", "P", "M", "M", "M", "B", "B", "G", "G", "F", "F",
  "H", "H", "K", "K", "W", "W", "Y", "Y", "V", "J", "X", "Z", "Q",
];

export function drawConsonant(random) {
  const bag = CONSONANT_BAG;
  return bag[Math.floor(random() * bag.length)];
}

/** Deal a fresh rack of consonants. */
export function dealRack(random) {
  const rack = [];
  for (let i = 0; i < RACK_SIZE; i++) rack.push({ letter: drawConsonant(random), used: false });
  return rack;
}

/** Deal the starting vowel pool: six tokens, vowels drawn at random. */
/** Deal the opening pool: POOL_START vowel tokens, always holding at least
 *  one A and one E so the player can always build the commonest words. */
export function dealPool(random) {
  const pool = ["A", "E"];
  for (let i = pool.length; i < POOL_START; i++) pool.push(VOWELS[Math.floor(random() * VOWELS.length)]);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

/** Refill the rack back up to RACK_SIZE after a word is banked. */
export function refillRack(rack, random) {
  const fresh = rack.filter((t) => !t.used).map((t) => ({ letter: t.letter, used: false }));
  while (fresh.length < RACK_SIZE) fresh.push({ letter: drawConsonant(random), used: false });
  return fresh;
}

/** Add one bonus consonant tile (max 14 on the rack). */
export function draftConsonant(rack, random) {
  if (rack.length >= 14) return rack;
  return [...rack, { letter: drawConsonant(random), used: false }];
}

/** Add one bonus vowel token to the pool (max POOL_MAX). */
export function draftVowel(pool, random) {
  if (pool.length >= POOL_MAX) return pool;
  return [...pool, VOWELS[Math.floor(random() * VOWELS.length)]];
}

/** Count how many of `letter` the rack still has unused. */
export function rackCount(rack, letter) {
  return rack.filter((t) => !t.used && t.letter === letter).length;
}

/** Count how many of `letter` the pool still holds. */
export function poolCount(pool, letter) {
  return pool.filter((v) => v === letter).length;
}

/** Spend one pool token of `letter`; returns the new pool or null when empty. */
export function spendVowel(pool, letter) {
  const at = pool.indexOf(letter);
  if (at < 0) return null;
  const next = [...pool];
  next.splice(at, 1);
  return next;
}
