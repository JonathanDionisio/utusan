// timer.js: the countdown clock, the goal milestone, and the end of the round.
import { state } from './state.js';
import { setTimerText, showEndScreen, toast } from './ui.js';
import { formatTime } from './utils.js';
import { GOAL, STAR_TIMES } from './config.js';
import { playSound, stopMusic } from './audio.js';

// Called every frame from main.js with dt = seconds since the last frame
export function updateTimer(dt) {
  if (!state.running || state.over || state.userPaused) return;   // not started, finished, or paused with Esc
  state.elapsed += dt;
  state.timeLeft = Math.max(0, state.timeLeft - dt);
  setTimerText(formatTime(Math.ceil(state.timeLeft)), state.timeLeft <= 30);
  if (state.timeLeft === 0) endGame();                             // the round always lasts the full time
}

// The goal is a milestone, not the end: remember how fast you reached it, then keep playing
export function checkGoal() {
  if (state.goalTime === null && state.score >= GOAL) {
    state.goalTime = state.elapsed;
    toast(`🎉 Naabot mo ang ₱${GOAL} sa loob ng ${formatTime(state.goalTime)}! Tuloy lang, may oras pa!`, 4000);
  }
}

export function endGame() {
  if (state.over) return;                                          // only end once
  state.over = true;
  stopMusic();
  playSound('timeUp');
  // 3 stars if the goal was reached under 2:30, 2 under 4:00, 1 later, 0 if never
  const stars = state.goalTime === null ? 0 : 1 + STAR_TIMES.filter(t => state.goalTime <= t).length;
  showEndScreen({ score: state.score, goalTime: state.goalTime, stars });
}
