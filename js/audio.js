// audio.js: ALL sound in the game goes through this one file.
//
//   playSound('coin')   play one short sound effect by name
//   startMusic()        start the looping background music (stopMusic() ends it)
//
// The names live in config.js (SOUNDS). If a sound's file exists in sounds/, the file plays.
// If not, a small synthesized sound made with the Web Audio API plays instead.
import { SOUNDS, MUSIC, AUDIO } from './config.js';
import { rand } from './utils.js';

const MUTE_KEY = 'pabili-po-muted';
const AC = window.AudioContext || window.webkitAudioContext;
const ctx = AC ? new AC() : null;                      // the browser's audio engine (starts "suspended" until the player clicks or presses a key)

// Mixer: sfx and music each have a volume, both pass through one master volume (also the mute switch)
const master = ctx && ctx.createGain(), sfx = ctx && ctx.createGain(), music = ctx && ctx.createGain();
if (ctx) {
  sfx.gain.value = AUDIO.sfx; music.gain.value = AUDIO.music;
  sfx.connect(master); music.connect(master); master.connect(ctx.destination);
}
let muted = false;
try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch { /* storage blocked: start unmuted */ }
const applyMute = () => { if (master) master.gain.value = muted ? 0 : AUDIO.master; };
applyMute();
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  applyMute();
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* ignore */ }
}

// ---------- loading sound files (all optional) ----------
const buffers = {};                                     // decoded sounds by name
async function loadSounds() {
  if (!ctx) return;
  await Promise.all(Object.entries(SOUNDS).map(async ([name, def]) => {
    try {
      const res = await fetch(def.file);
      if (!res.ok) return;                              // no file: the synthesized sound is used
      buffers[name] = await ctx.decodeAudioData(await res.arrayBuffer());
    } catch { /* unreadable file: fall back to the synthesized sound */ }
  }));
}
loadSounds();

// ---------- the one function the rest of the game calls ----------
const lastPlayed = {};
export function playSound(name, { volume = 1 } = {}) {
  const def = SOUNDS[name];
  if (!ctx || !def || muted || ctx.state !== 'running') return;   // not unlocked yet, muted, or paused
  const now = ctx.currentTime;
  if (now - (lastPlayed[name] ?? -1) < 0.04) return;              // never stack the same sound within 40 ms
  lastPlayed[name] = now;
  const vol = volume * (def.volume ?? 1);
  const rate = 1 + (def.jitter ? rand(-def.jitter, def.jitter) : 0);
  if (buffers[name]) {                                            // your sound file
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buffers[name]; src.playbackRate.value = rate; g.gain.value = vol;
    src.connect(g); g.connect(sfx); src.start();
  } else if (SYNTH[name]) SYNTH[name]({ vol, rate });             // built-in fallback
}

// Every button press and mouse hover, in one place (no need to touch each button)
export function wireButtonSounds() {
  document.addEventListener('click', e => { if (e.target.closest('button, a.btn')) playSound('click'); });
  document.addEventListener('pointerover', e => {
    const b = e.target.closest('button, a.btn');
    if (b && e.pointerType === 'mouse' && !b.contains(e.relatedTarget)) playSound('hover');   // only when ENTERING the button
  });
}

// ---------- synthesized fallback sounds ----------
function tone(freq, dur, { type = 'sine', vol = 0.3, to = freq, delay = 0, out = sfx } = {}) {
  const t = ctx.currentTime + delay, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);     // slide the pitch
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol), t + 0.008);   // quick fade in, then fade out: no clicks
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(out);
  osc.start(t); osc.stop(t + dur + 0.02);
}
let noiseBuffer = null;
function noise(dur, { vol = 0.3, freq = 800, delay = 0, type = 'lowpass' } = {}) {
  if (!noiseBuffer) {                                                        // one second of random static, made once
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + delay, src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuffer; filter.type = type; filter.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter); filter.connect(g); g.connect(sfx);
  src.start(t); src.stop(t + dur + 0.02);
}

// rate = the random pitch jitter (about 1). Each sound is a few tones and bursts of noise.
const SYNTH = {
  click:    ({ vol, rate }) => tone(620 * rate, 0.06, { type: 'square', vol: vol * 0.18, to: 380 * rate }),
  hover:    ({ vol, rate }) => tone(980 * rate, 0.04, { vol: vol * 0.1 }),
  interact: ({ vol, rate }) => { tone(523 * rate, 0.08, { type: 'triangle', vol: vol * 0.3 }); tone(784 * rate, 0.14, { type: 'triangle', vol: vol * 0.3, delay: 0.08 }); },
  step:     ({ vol, rate }) => noise(0.06, { vol: vol * 0.5, freq: 380 * rate }),
  dogBite:  ({ vol, rate }) => { for (const d of [0, 0.16]) { tone(430 * rate, 0.12, { type: 'sawtooth', vol: vol * 0.3, to: 170 * rate, delay: d }); noise(0.1, { vol: vol * 0.25, freq: 1800, delay: d, type: 'bandpass' }); } },
  bullyHit: ({ vol, rate }) => { tone(160 * rate, 0.2, { vol: vol * 0.6, to: 45 * rate }); noise(0.09, { vol: vol * 0.4, freq: 900 }); },
  carHit:   ({ vol, rate }) => { noise(0.4, { vol: vol * 0.5, freq: 1400 }); tone(120 * rate, 0.35, { type: 'sawtooth', vol: vol * 0.4, to: 50 * rate }); tone(392 * rate, 0.25, { type: 'square', vol: vol * 0.12 }); tone(494 * rate, 0.25, { type: 'square', vol: vol * 0.12 }); },
  catchKid: ({ vol, rate }) => [523, 659, 784].forEach((f, i) => tone(f * rate, 0.12, { type: 'triangle', vol: vol * 0.3, delay: i * 0.09 })),
  coin:     ({ vol, rate }) => { tone(988 * rate, 0.07, { type: 'square', vol: vol * 0.15 }); tone(1319 * rate, 0.22, { type: 'square', vol: vol * 0.15, delay: 0.07 }); },
  timeUp:   ({ vol, rate }) => [[440, 220], [330, 165], [220, 110]].forEach(([a, b], i) => tone(a * rate, i === 2 ? 0.5 : 0.25, { type: 'sawtooth', vol: vol * 0.3, to: b * rate, delay: i * 0.28 })),
};

// ---------- background music ----------
// A music file if sounds/music.mp3 exists, otherwise a little looping tune made from notes.
const MELODY = [392, 0, 440, 0, 523, 0, 440, 0,  392, 0, 330, 0, 392, 0, 0, 0,  294, 0, 330, 0, 392, 0, 330, 0,  294, 0, 262, 0, 294, 0, 0, 0];   // 0 = rest
const BASS = [131, 131, 98, 98, 110, 110, 87, 87];                       // C  G  Am  F
const STEP = 0.25;                                                        // seconds per note
let wantMusic = false, musicEl = null, musicFile, musicTimer = null, starting = false, nextNote = 0, noteIndex = 0;

function scheduleMusic() {                                                // plays the notes due in the next 0.4 s
  while (nextNote < ctx.currentTime + 0.4) {
    const i = noteIndex % MELODY.length;
    if (MELODY[i]) tone(MELODY[i], STEP * 1.8, { type: 'triangle', vol: 0.22, delay: nextNote - ctx.currentTime, out: music });
    if (i % 4 === 0) tone(BASS[(i / 4) % BASS.length], STEP * 3.6, { vol: 0.3, delay: nextNote - ctx.currentTime, out: music });
    nextNote += STEP; noteIndex++;
  }
}

async function tryStartMusic() {
  if (!wantMusic || !ctx || ctx.state !== 'running' || starting) return;
  if (musicTimer || (musicEl && !musicEl.paused)) return;                // already playing
  starting = true;
  if (musicFile === undefined) {                                          // check once whether the music file exists
    try { musicFile = (await fetch(MUSIC.file, { method: 'HEAD' })).ok; } catch { musicFile = false; }
  }
  if (wantMusic && ctx.state === 'running') {
    if (musicFile) {
      if (!musicEl) { musicEl = new Audio(MUSIC.file); musicEl.loop = true; ctx.createMediaElementSource(musicEl).connect(music); }
      musicEl.volume = MUSIC.volume ?? 1;
      try { await musicEl.play(); } catch { /* blocked until the player clicks: the next click or key retries */ }
    } else {
      nextNote = ctx.currentTime + 0.05; noteIndex = 0;
      musicTimer = setInterval(scheduleMusic, 100);
    }
  }
  starting = false;
}
export function startMusic() { wantMusic = true; tryStartMusic(); }
export function stopMusic() {
  wantMusic = false;
  clearInterval(musicTimer); musicTimer = null;
  if (musicEl) { musicEl.pause(); musicEl.currentTime = 0; }
}

// Esc pause: freeze every sound, including the music
let gamePaused = false;
export function pauseAudio(paused) {
  gamePaused = paused;
  if (!ctx) return;
  if (paused) { ctx.suspend(); if (musicEl) musicEl.pause(); }
  else ctx.resume().then(() => { if (wantMusic && musicEl && musicFile) musicEl.play().catch(() => {}); });
}

// Browsers keep audio locked until the player clicks, taps or presses a key. Unlock on the first one.
function unlock() {
  if (!ctx || gamePaused) return;
  if (ctx.state === 'suspended') ctx.resume().then(tryStartMusic);
  else tryStartMusic();
}
for (const type of ['pointerdown', 'keydown', 'touchstart']) addEventListener(type, unlock, { passive: true });
