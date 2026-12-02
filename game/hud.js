// hud.js — the clock, the score, the how-to-play card and the end screen.

/** Paint the timer; under 10 seconds it turns red. */
export function renderTimer(timerEl, secondsLeft) {
  timerEl.textContent = String(Math.max(0, Math.ceil(secondsLeft)));
  timerEl.classList.toggle("low", secondsLeft <= 10);
}

/** Paint the score. */
export function renderScore(scoreEl, score) {
  scoreEl.textContent = String(score);
}

/** Show or hide the how-to-play overlay. */
export function showHowTo(howtoEl, show) {
  howtoEl.classList.toggle("hidden", !show);
}

/** Show or hide the end screen; when shown, move keyboard focus to the
 *  Play Again button so ENTER starts a new round at once. */
export function showEnd(endEl, show, focusEl) {
  endEl.classList.toggle("hidden", !show);
  if (show && focusEl) focusEl.focus();
}

/** Fill the end screen: reason, three big stats, and the full word list. */
export function renderEndScreen(endTitleEl, endReasonEl, endStatsEl, endListEl, result) {
  endTitleEl.textContent = result.title;
  endReasonEl.textContent = result.reason;
  endStatsEl.innerHTML = "";
  const stats = [
    { n: result.score, l: "SCORE" },
    { n: result.words, l: "WORDS" },
    { n: result.letters, l: "LETTERS" },
  ];
  for (const s of stats) {
    const d = document.createElement("div");
    d.className = "endStat";
    const n = document.createElement("span");
    n.className = "n";
    n.textContent = String(s.n);
    const l = document.createElement("span");
    l.className = "l";
    l.textContent = s.l;
    d.appendChild(n);
    d.appendChild(l);
    endStatsEl.appendChild(d);
  }
  endListEl.innerHTML = "";
  for (const p of result.played) {
    const li = document.createElement("li");
    const w = document.createElement("span");
    w.textContent = p.word;
    const pts = document.createElement("span");
    pts.textContent = `+${p.points}`;
    li.appendChild(w);
    li.appendChild(pts);
    endListEl.appendChild(li);
  }
}
