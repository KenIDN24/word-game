// render.js — everything the player sees on the board: rack tiles, the pool
// meter, the word being built, the word list, and the valid/invalid flashes.

import { VOWELS, POOL_MAX } from "./rack.js";

/** Draw the rack tiles; `used` tiles are dimmed and unclickable. */
export function renderRack(rackEl, rack, onPick) {
  rackEl.innerHTML = "";
  rack.forEach((tile, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "rackTile" + (tile.used ? " used" : "");
    b.textContent = tile.letter;
    b.disabled = tile.used;
    b.addEventListener("click", () => onPick(i));
    rackEl.appendChild(b);
  });
}

/** Draw the vowel pool as slots: filled slots glow, spent slots are grey. */
export function renderPool(slotsEl, barEl, countEl, rowEl, pool) {
  slotsEl.innerHTML = "";
  for (let i = 0; i < POOL_MAX; i++) {
    const s = document.createElement("div");
    const filled = i < pool.length;
    s.className = "poolSlot" + (filled ? "" : " spent") + (filled && pool.length <= 2 ? " low" : "");
    s.textContent = filled ? pool[i] : "·";
    slotsEl.appendChild(s);
  }
  const pct = Math.round((pool.length / POOL_MAX) * 100);
  barEl.style.width = pct + "%";
  barEl.classList.toggle("low", pool.length <= 2);
  countEl.textContent = `${pool.length} / ${POOL_MAX}`;
  rowEl.classList.toggle("warning", pool.length <= 1);
}

/** Draw the five vowel keys under the rack; disable letters the pool lacks. */
export function renderVowelKeys(keysEl, pool, onPick) {
  keysEl.innerHTML = "";
  for (const v of VOWELS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "vowelKey";
    b.textContent = v;
    const left = pool.filter((x) => x === v).length;
    b.disabled = left === 0;
    b.title = left === 0 ? `${v} — pool is dry` : `${v} — ${left} left in pool`;
    b.addEventListener("click", () => onPick(v));
    keysEl.appendChild(b);
  }
}

/** Draw the tiles of the word currently being built. */
export function renderBuild(tilesEl, built) {
  tilesEl.innerHTML = "";
  built.forEach((t, i) => {
    const d = document.createElement("div");
    d.className = "buildTile" + (t.vowel ? " vowel" : "") + (i === built.length - 1 ? " pop" : "");
    d.textContent = t.letter;
    tilesEl.appendChild(d);
  });
}

/** Draw the list of banked words with their points. */
export function renderWordList(listEl, emptyEl, bestEl, played) {
  listEl.innerHTML = "";
  emptyEl.style.display = played.length === 0 ? "block" : "none";
  for (const p of played) {
    const li = document.createElement("li");
    const w = document.createElement("span");
    w.textContent = p.word;
    const pts = document.createElement("span");
    pts.className = "pts";
    pts.textContent = `+${p.points}`;
    li.appendChild(w);
    li.appendChild(pts);
    listEl.appendChild(li);
  }
  const best = played.reduce((a, p) => (p.points > (a?.points || 0) ? p : a), null);
  bestEl.textContent = best ? `BEST WORD ${best.word} · +${best.points}` : "BEST WORD —";
}

/** Flash one feedback line under the build area (green = good, red = bad). */
export function flashFeedback(feedbackEl, text, good) {
  feedbackEl.textContent = text;
  feedbackEl.className = good ? "good" : "bad shake";
  if (!good) {
    // Restart the shake animation on the next bad flash.
    void feedbackEl.offsetWidth;
    feedbackEl.classList.add("shake");
  }
}
