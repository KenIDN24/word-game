// main.js — Vowel Budget: game state, input, the 60-second clock, and the
// deterministic ?shot= presets the screenshots are taken from.

import { VOWELS, dealRack, dealPool, refillRack, draftConsonant, draftVowel, spendVowel } from "./rack.js";
import { checkWord, scoreWord, isVowel } from "./validate.js";
import { renderRack, renderPool, renderVowelKeys, renderBuild, renderWordList, flashFeedback } from "./render.js";
import { renderTimer, renderScore, showHowTo, showEnd, renderEndScreen } from "./hud.js";
import { playValid, playInvalid, playTile, playStart, playEnd } from "./audio.js";

const ROUND_SECONDS = 60;
const $ = (id) => document.getElementById(id);

const els = {
  timer: $("timer"), score: $("score"),
  poolSlots: $("poolSlots"), poolBar: $("poolBar"), poolCount: $("poolCount"), poolRow: $("poolRow"),
  bonusVowel: $("bonusVowel"), bonusLetter: $("bonusLetter"),
  wordList: $("wordList"), wordListEmpty: $("wordListEmpty"), bestWord: $("bestWord"),
  buildTiles: $("buildTiles"), feedback: $("feedback"),
  submit: $("submitWord"), clear: $("clearWord"), shuffle: $("shuffleRack"),
  rack: $("rack"), vowelKeys: $("vowelKeys"),
  howto: $("howto"), start: $("startRound"),
  end: $("endScreen"), endTitle: $("endTitle"), endReason: $("endReason"),
  endStats: $("endStats"), endWordList: $("endWordList"), playAgain: $("playAgain"),
};

const state = {
  phase: "howto", // howto | playing | over
  rack: [], pool: [],
  built: [], // { letter, vowel, source } — source: rack index or vowel letter
  played: [], // { word, points }
  score: 0, letters: 0,
  secondsLeft: ROUND_SECONDS,
  bonusArmed: false,
  timerId: null,
};

function random() {
  return Math.random;
}

/** A tiny seeded RNG so screenshot states are reproducible. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function renderAll() {
  renderRack(els.rack, state.rack, pickRackTile);
  renderPool(els.poolSlots, els.poolBar, els.poolCount, els.poolRow, state.pool);
  renderVowelKeys(els.vowelKeys, state.pool, pickVowel);
  renderBuild(els.buildTiles, state.built);
  renderWordList(els.wordList, els.wordListEmpty, els.bestWord, state.played);
  renderTimer(els.timer, state.secondsLeft);
  renderScore(els.score, state.score);
  const canBonus = state.phase === "playing" && state.bonusArmed;
  els.bonusVowel.disabled = !canBonus || state.pool.length >= 6;
  els.bonusLetter.disabled = !canBonus;
  els.bonusVowel.classList.toggle("armed", canBonus);
  els.bonusLetter.classList.toggle("armed", canBonus);
  els.submit.disabled = state.phase !== "playing" || state.built.length === 0;
  els.clear.disabled = state.phase !== "playing" || state.built.length === 0;
}

function builtWord() {
  return state.built.map((t) => t.letter).join("");
}

function pickRackTile(i) {
  if (state.phase !== "playing") return;
  const tile = state.rack[i];
  if (!tile || tile.used) return;
  tile.used = true;
  state.built.push({ letter: tile.letter, vowel: false, source: i });
  playTile();
  renderAll();
}

function pickVowel(letter) {
  if (state.phase !== "playing") return;
  const next = spendVowel(state.pool, letter);
  if (!next) return;
  state.pool = next;
  state.built.push({ letter, vowel: true, source: letter });
  playTile();
  renderAll();
}

function unbuildLast() {
  const t = state.built.pop();
  if (!t) return;
  if (t.vowel) state.pool = [...state.pool, t.letter];
  else state.rack[t.source].used = false;
  renderAll();
}

function clearBuilt() {
  while (state.built.length > 0) unbuildLast();
  els.feedback.textContent = "";
  els.feedback.className = "";
}

function submitWord() {
  if (state.phase !== "playing" || state.built.length === 0) return;
  const word = builtWord();
  const check = checkWord(word, state.rack, state.pool, state.built);
  if (!check.ok) {
    flashFeedback(els.feedback, `✗ ${check.reason}`, false);
    playInvalid();
    return;
  }
  const { points, bonus } = scoreWord(word);
  state.played.push({ word, points });
  state.score += points;
  state.letters += word.length;
  // Banked letters vanish: used rack tiles are refilled, vowels stay spent.
  state.rack = refillRack(state.rack, random());
  state.built = [];
  state.bonusArmed = true;
  flashFeedback(els.feedback, `✓ ${word} · +${points}${bonus ? ` (long-word +${bonus})` : ""}`, true);
  playValid();
  if (state.pool.length === 0) {
    renderAll();
    endRound("POOL RAN DRY", "Your last vowel is spent — the pool is dry.");
    return;
  }
  renderAll();
}

function takeBonusVowel() {
  if (!state.bonusArmed) return;
  state.pool = draftVowel(state.pool, random());
  state.bonusArmed = false;
  els.feedback.textContent = "Bonus: +1 vowel in the pool";
  els.feedback.className = "good";
  renderAll();
}

function takeBonusLetter() {
  if (!state.bonusArmed) return;
  state.rack = draftConsonant(state.rack, random());
  state.bonusArmed = false;
  els.feedback.textContent = "Bonus: +1 consonant on the rack";
  els.feedback.className = "good";
  renderAll();
}

function shuffleRack() {
  if (state.phase !== "playing") return;
  const free = state.rack.filter((t) => !t.used);
  for (let i = free.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [free[i], free[j]] = [free[j], free[i]];
  }
  let k = 0;
  state.rack = state.rack.map((t) => (t.used ? t : free[k++]));
  renderAll();
}

function tickClock() {
  state.secondsLeft = Math.max(0, state.secondsLeft - 0.25);
  renderTimer(els.timer, state.secondsLeft);
  if (state.secondsLeft <= 0) endRound("TIME'S UP!", "Sixty seconds, gone — here is what you banked.");
}

function startRound() {
  const rnd = random();
  state.rack = dealRack(rnd);
  state.pool = dealPool(rnd);
  state.built = [];
  state.played = [];
  state.score = 0;
  state.letters = 0;
  state.secondsLeft = ROUND_SECONDS;
  state.bonusArmed = false;
  state.phase = "playing";
  showHowTo(els.howto, false);
  showEnd(els.end, false);
  els.feedback.textContent = "";
  els.feedback.className = "";
  clearInterval(state.timerId);
  state.timerId = setInterval(tickClock, 250);
  playStart();
  renderAll();
}

function endRound(title, reason) {
  clearInterval(state.timerId);
  state.phase = "over";
  playEnd();
  renderAll();
  renderEndScreen(els.endTitle, els.endReason, els.endStats, els.endWordList, {
    title, reason,
    score: state.score, words: state.played.length, letters: state.letters,
    played: state.played,
  });
  showEnd(els.end, true, els.playAgain);
}

function onKey(e) {
  if (state.phase !== "playing") return;
  if (e.key === "Enter") { e.preventDefault(); submitWord(); return; }
  if (e.key === "Backspace") { e.preventDefault(); unbuildLast(); return; }
  if (e.key === "Escape") { clearBuilt(); return; }
  const ch = e.key.toUpperCase();
  if (!/^[A-Z]$/.test(ch)) return;
  if (isVowel(ch)) { pickVowel(ch); return; }
  const at = state.rack.findIndex((t) => !t.used && t.letter === ch);
  if (at >= 0) pickRackTile(at);
}

// ---- deterministic screenshot states (?shot=cover|play|low|end&seed=N) ----

function presetShot(shot, seed) {
  const rnd = mulberry32(seed || 7);
  state.rack = dealRack(rnd);
  state.pool = dealPool(rnd);
  state.phase = "playing";
  state.secondsLeft = ROUND_SECONDS;
  if (shot === "cover") {
    state.phase = "howto";
    showHowTo(els.howto, true);
    state.built = [
      { letter: "S", vowel: false, source: 0 }, { letter: "T", vowel: false, source: 1 },
      { letter: "O", vowel: true, source: "O" }, { letter: "N", vowel: false, source: 2 },
      { letter: "E", vowel: true, source: "E" },
    ];
  } else if (shot === "play") {
    showHowTo(els.howto, false);
    state.played = [
      { word: "STONE", points: 5 }, { word: "CRAB", points: 4 }, { word: "MILK", points: 4 },
    ];
    state.score = 13;
    state.letters = 13;
    state.secondsLeft = 41;
    state.pool = ["E", "I", "O"];
    // Rack holds the letters of PLAY plus spares.
    state.rack = ["P", "L", "Y", "R", "T", "S", "N", "C", "D", "B", "G", "M"].map((letter) => ({ letter, used: false }));
    state.built = [
      { letter: "P", vowel: false, source: 0 }, { letter: "L", vowel: false, source: 1 },
      { letter: "A", vowel: true, source: "A" }, { letter: "Y", vowel: false, source: 2 },
    ];
    state.rack[0].used = true; state.rack[1].used = true; state.rack[2].used = true;
    els.feedback.textContent = "✓ PLAY · +4";
    els.feedback.className = "good";
  } else if (shot === "low") {
    showHowTo(els.howto, false);
    state.played = [
      { word: "STONE", points: 5 }, { word: "CRAB", points: 4 }, { word: "MILK", points: 4 },
      { word: "BREAD", points: 6 }, { word: "CLOUD", points: 6 }, { word: "FROG", points: 4 },
    ];
    state.score = 29;
    state.letters = 29;
    state.secondsLeft = 12;
    state.pool = ["U"];
    state.rack = ["S", "K", "Y", "R", "T", "N", "C", "D", "B", "G", "M", "L"].map((letter) => ({ letter, used: false }));
    state.built = [
      { letter: "S", vowel: false, source: 0 }, { letter: "K", vowel: false, source: 1 },
      { letter: "Y", vowel: false, source: 2 },
    ];
    state.rack[0].used = true; state.rack[1].used = true; state.rack[2].used = true;
    els.feedback.textContent = "✓ SKY · +3 — pool nearly dry!";
    els.feedback.className = "good";
  } else if (shot === "end") {
    showHowTo(els.howto, false);
    state.played = [
      { word: "STONE", points: 5 }, { word: "CRAB", points: 4 }, { word: "MILK", points: 4 },
      { word: "BREAD", points: 6 }, { word: "CLOUD", points: 6 }, { word: "FROG", points: 4 },
    ];
    state.score = 29;
    state.letters = 29;
    state.secondsLeft = 0;
    state.pool = [];
    state.phase = "over";
    renderAll();
    renderEndScreen(els.endTitle, els.endReason, els.endStats, els.endWordList, {
      title: "POOL RAN DRY", reason: "Your last vowel is spent — the pool is dry.",
      score: 29, words: 6, letters: 29, played: state.played,
    });
    showEnd(els.end, true);
    return;
  }
  renderAll();
}

// ---- wiring ----

els.start.addEventListener("click", startRound);
els.playAgain.addEventListener("click", startRound);
els.submit.addEventListener("click", submitWord);
els.clear.addEventListener("click", clearBuilt);
els.shuffle.addEventListener("click", shuffleRack);
els.bonusVowel.addEventListener("click", takeBonusVowel);
els.bonusLetter.addEventListener("click", takeBonusLetter);
document.addEventListener("keydown", onKey);

// Test hook for the maker's own QA automation.
window.__vb = { state, startRound, submitWord, checkWord, scoreWord, renderAll };

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
if (shot) {
  presetShot(shot, Number(params.get("seed") || 7));
} else {
  const rnd = random();
  state.rack = dealRack(rnd);
  state.pool = dealPool(rnd);
  renderAll();
}
