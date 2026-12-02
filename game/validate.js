// validate.js — is this word legal, and can the player actually build it?
// A word is legal when it is on the list, at least 3 letters, and every
// letter it needs is on the rack (consonants) or in the pool (vowels).

import { WORDS } from "./words.js";
import { VOWELS, rackCount, poolCount } from "./rack.js";

export const MIN_WORD = 3;

export function isVowel(letter) {
  return VOWELS.includes(letter);
}

/** Count the vowels inside a word (upper-case). */
export function vowelCost(word) {
  let n = 0;
  for (const ch of word) if (isVowel(ch)) n++;
  return n;
}

/**
 * Check a built word against the rack and the pool.
 * The word's own built tiles already count as spent (they were marked used
 * when picked), so they are added back to the available counts — the pick
 * step enforces spendability, this step double-checks the dictionary.
 * Returns { ok: true } or { ok: false, reason } with a human-readable reason.
 */
export function checkWord(word, rack, pool, built = []) {
  const w = word.toUpperCase();
  if (w.length < MIN_WORD) return { ok: false, reason: `Too short — ${MIN_WORD}+ letters` };
  if (!WORDS.has(w.toLowerCase())) return { ok: false, reason: `"${w}" is not in the word list` };
  // Every letter must be spendable exactly once. Built tiles are already
  // marked used, so they count toward what the player had.
  const need = {};
  for (const ch of w) need[ch] = (need[ch] || 0) + 1;
  const builtCount = {};
  for (const t of built) builtCount[t.letter] = (builtCount[t.letter] || 0) + 1;
  for (const [ch, n] of Object.entries(need)) {
    const have = (isVowel(ch) ? poolCount(pool, ch) : rackCount(rack, ch)) + (builtCount[ch] || 0);
    if (have < n) {
      return isVowel(ch)
        ? { ok: false, reason: `Need ${n}× ${ch} — pool is dry` }
        : { ok: false, reason: `Need ${n}× ${ch} — not on the rack` };
    }
  }
  return { ok: true };
}

/** Score a word: one point per letter placed, plus a long-word bonus. */
export function scoreWord(word) {
  const n = word.length;
  const bonus = n >= 6 ? 3 : n >= 5 ? 1 : 0;
  return { points: n + bonus, bonus };
}
