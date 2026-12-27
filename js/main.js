// main.js: the entry point. It connects the modules and runs the game loop.
import { scene, camera, renderer } from './engine.js';
import { state } from './state.js';
import { player, movePlayer, updateEnemies } from './entities.js';
import { findNearby } from './world.js';
import { initInput, getMoveVector } from './input.js';
import { newGiver, handleInteract, updateMark } from './tasks.js';
import { updateTimer } from './timer.js';
import { updateCoins } from './coins.js';
import { updateNpcs } from './npc.js';
import { playSound, startMusic, pauseAudio, toggleMute, isMuted, wireButtonSounds } from './audio.js';
import { updateVehicles } from './vehicles.js';
import { VEHICLE_STUN, NAME_MAX, CREATOR } from './config.js';
import { loadScores, saveScore } from './scoreboard.js';
import { updateChildren, releaseChildren } from './children.js';
import { toast, updateHud, setPauseVisible, showScoreboard, hideScoreboard } from './ui.js';
import { $ } from './utils.js';

let nearby = null;                       // the building whose door the player is standing at
const actionButton = $('act');
actionButton.textContent = 'E';          // just the key letter; it floats above the player

initInput(() => { if (!state.userPaused) handleInteract(nearby); }, togglePause, toggleSound);   // E / Space, Esc, M
actionButton.onclick = () => handleInteract(nearby);

function startGame() {
  $('start').hidden = true;
  camera.position.set(player.x, 16, player.z + 10);   // start the camera at the player, so it does not swoop in
  $('pauseBtn').hidden = false;
  state.paused = false;
  state.running = true;                  // the clock starts now
  $('muteBtn').hidden = false; updateMuteButton();
  startMusic();                          // starts once the browser allows audio (after a click or key press)
  newGiver();
  toast('Maghanap ng bahay na may “!” at kausapin ito.', 4000);
}
$('go').onclick = startGame;

// ---------- Esc pause: freezes the world AND the clock ----------
function togglePause() {
  const open = PANELS.find(id => !$(id).hidden);       // Esc first closes any open panel (how to play, about, scoreboard)
  if (open) { $(open).hidden = true; return; }
  if (!state.running || state.over) return;          // only during a round
  state.userPaused = !state.userPaused;
  setPauseVisible(state.userPaused);
  pauseAudio(state.userPaused);                      // freeze the music and sounds too
}
$('pauseBtn').onclick = $('resume').onclick = togglePause;

// ---------- sound ----------
wireButtonSounds();                                  // every button gets click + hover sounds
const updateMuteButton = () => {
  $('muteBtn').textContent = isMuted() ? '🔇' : '🔊';
  $('pauseMute').textContent = isMuted() ? '🔇 Tunog: Patay' : '🔊 Tunog: Bukas';
};
function toggleSound() { toggleMute(); updateMuteButton(); }
$('muteBtn').onclick = $('pauseMute').onclick = toggleSound;

// ---------- menu panels: how to play, about the creator ----------
const PANELS = ['how', 'about', 'board'];
function openPanel(id) { $(id).hidden = false; $(id + 'Close').focus(); }
$('howBtn').onclick = () => openPanel('how');
$('aboutBtn').onclick = () => openPanel('about');
$('howClose').onclick = () => { $('how').hidden = true; };
$('aboutClose').onclick = () => { $('about').hidden = true; };

// Fill the about screen from CREATOR in config.js. Links only open if they start with http(s).
const isUrl = u => /^https?:\/\//.test(u);
$('creatorName').textContent = CREATOR.name;
$('creatorRole').textContent = CREATOR.role;
$('creatorBio').textContent = CREATOR.bio;
$('creatorAvatar').textContent = CREATOR.name.trim().charAt(0).toUpperCase() || '?';
if (isUrl(CREATOR.portfolio)) $('creatorLink').href = CREATOR.portfolio; else $('creatorLink').hidden = true;
for (const l of CREATOR.links) {
  if (!isUrl(l.url)) continue;
  const a = document.createElement('a');
  a.className = 'btn alt'; a.textContent = l.label; a.href = l.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
  $('creatorLinks').appendChild(a);
}

// ---------- menu buttons, scoreboard and saving ----------
let lastRank = 0;                                    // where your saved score landed (for highlighting)
function restart(autoplay) {                         // reloading is the simplest full reset
  try { if (autoplay) sessionStorage.setItem('autoplay', '1'); } catch { /* ignore */ }
  location.reload();
}
$('again').onclick = () => restart(true);            // straight into a new round
$('menuBtn').onclick = () => restart(false);          // back to the main menu
$('quit').onclick = () => { $('quit').hidden = true; $('quitConfirm').hidden = false; };   // ask first: "are you sure?"
$('quitNo').onclick = () => { $('quitConfirm').hidden = true; $('quit').hidden = false; };
$('quitYes').onclick = () => restart(false);
$('boardBtn').onclick = () => showScoreboard(loadScores());
$('boardBtn2').onclick = () => showScoreboard(loadScores(), lastRank - 1);   // mark your own row
$('boardClose').onclick = hideScoreboard;

$('save').onclick = () => {
  const name = $('nameInput').value.trim().slice(0, NAME_MAX) || 'Bata';   // max 10 letters, never empty
  lastRank = saveScore({ name, score: state.score, goalTime: state.goalTime });
  $('saveBox').hidden = true;                        // one save per round
  $('saveMsg').textContent = lastRank === 1 ? `🏆 Bagong record, ${name}!`
    : lastRank ? `Na-save! Ika-${lastRank} ka sa scoreboard, ${name}.`
    : 'Na-save, pero hindi pumasok sa top 10.';
};
$('nameInput').oninput = () => { $('nameCount').textContent = $('nameInput').value.length + '/' + NAME_MAX; };   // live letter counter
$('nameInput').onkeydown = e => { if (e.key === 'Enter') $('save').click(); };

// Called when a dog or bully catches the player
function onBite(type) {
  state.stun = 0.8;
  const loss = Math.min(state.score, type === 'dog' ? 3 : 5);
  state.score -= loss;
  updateHud();
  const lost = releaseChildren();                       // a bite makes the kids run away
  playSound(type === 'dog' ? 'dogBite' : 'bullyHit');
  toast((type === 'dog' ? `Kinagat ka ng aso! -₱${loss}` : `Kinuha ng bully ang barya mo! -₱${loss}`) + (lost ? ' Nakawala ang bata!' : ''));
}

// Called when a car or motorbike hits the player: stun + children let go
function onVehicleHit(kind) {
  state.stun = VEHICLE_STUN;
  playSound('carHit');
  const lost = releaseChildren();
  toast(`Nabangga ka ng ${kind === 'car' ? 'kotse' : 'motor'}! Nadulas ka…` + (lost ? ' Nakawala ang bata!' : ''));
}

// ---------- the game loop: runs about 60 times a second ----------
let last = performance.now(), time = 0;
function loop(now) {
  requestAnimationFrame(loop);                          // schedule the next frame first
  const dt = Math.min(0.05, (now - last) / 1000);       // seconds since last frame (capped)
  last = now; time += dt;

  if (!state.running) return;                           // on the main menu nothing is drawn or updated behind it

  if (state.userPaused) { renderer.render(scene, camera); return; }   // Esc pause: nothing moves

  updateTimer(dt);                                      // the clock keeps running during dialogs
  updateNpcs(dt, time);                                 // people idle even while you talk to them

  if (!state.paused) {
    state.stun = Math.max(0, state.stun - dt);
    movePlayer(dt, time, getMoveVector(), state.stun);
    updateEnemies(dt, time, state.stun > 0, onBite);
    updateCoins(dt, time);
    updateChildren(dt, time);
    updateVehicles(dt, time, state.stun > 0, onVehicleHit);
    nearby = findNearby(player.x, player.z);
    actionButton.hidden = !nearby;
  } else actionButton.hidden = true;

  updateMark(time);
  // Camera glides toward a spot behind and above the player
  camera.position.lerp(new THREE.Vector3(player.x, 16, player.z + 10), 0.12);
  camera.lookAt(camera.position.x, 0, camera.position.z - 10.5);

  // Float the "E" prompt above the player's head: project a 3D point to screen pixels
  if (!actionButton.hidden) {
    camera.updateMatrixWorld();
    const p = new THREE.Vector3(player.x, 2.7, player.z).project(camera);   // -1..1 on each axis
    actionButton.style.left = (p.x * 0.5 + 0.5) * innerWidth + 'px';        // convert to pixels
    actionButton.style.top = (-p.y * 0.5 + 0.5) * innerHeight + 'px';
  }
  renderer.render(scene, camera);
}
updateHud();
requestAnimationFrame(loop);

try { if (sessionStorage.getItem('autoplay')) { sessionStorage.removeItem('autoplay'); startGame(); } } catch { /* ignore */ }
