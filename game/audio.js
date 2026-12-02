// audio.js — tiny WebAudio blips, generated in code. No sound files.
// Audio starts only after a user gesture (the START button), so browsers allow it.

let ctx = null;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function blip(freq, ms, type, gain) {
  const ac = audioCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + ms / 1000);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + ms / 1000);
}

/** Two-note happy chime for a banked word. */
export function playValid() {
  blip(660, 120, "sine", 0.12);
  setTimeout(() => blip(880, 160, "sine", 0.12), 90);
}

/** Low buzz for a rejected word. */
export function playInvalid() {
  blip(160, 200, "square", 0.07);
}

/** Soft tick when a tile is placed. */
export function playTile() {
  blip(520, 60, "triangle", 0.06);
}

/** Three-note countdown fanfare when the round starts. */
export function playStart() {
  blip(440, 110, "sine", 0.1);
  setTimeout(() => blip(554, 110, "sine", 0.1), 110);
  setTimeout(() => blip(659, 180, "sine", 0.12), 220);
}

/** Two descending notes when the round ends. */
export function playEnd() {
  blip(523, 140, "sine", 0.1);
  setTimeout(() => blip(392, 220, "sine", 0.1), 140);
}
