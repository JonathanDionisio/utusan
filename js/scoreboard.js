// scoreboard.js: saving and loading high scores. They live in the browser (localStorage),
// so they stay on this device and survive closing the page.
import { NAME_MAX, MAX_SCORES, SCORE_KEY } from './config.js';

export function loadScores() {
  try { return JSON.parse(localStorage.getItem(SCORE_KEY)) || []; }
  catch { return []; }                                  // storage blocked or data broken: show an empty board
}

// Saves a score and returns its rank (1 = best), or 0 if it did not make the top list.
export function saveScore({ name, score, goalTime }) {
  const list = loadScores();
  const entry = { name: name.slice(0, NAME_MAX), score, goalTime, date: Date.now() };
  list.push(entry);
  // Highest score first; if tied, whoever reached the goal sooner (never reached = last)
  list.sort((a, b) => b.score - a.score || (a.goalTime ?? 1e9) - (b.goalTime ?? 1e9));
  const rank = list.indexOf(entry) + 1;
  try { localStorage.setItem(SCORE_KEY, JSON.stringify(list.slice(0, MAX_SCORES))); }
  catch { /* ignore: the score just won't be kept */ }
  return rank <= MAX_SCORES ? rank : 0;
}
