// ui.js: everything that touches the HTML panels (HUD, toast, dialog, shop).
// It only displays things; the rules of the game live in tasks.js.
import { $, formatTime } from './utils.js';
import { PRICE, NAME_MAX } from './config.js';
import { showPortrait } from './portraits.js';
import { state } from './state.js';

let toastTimer;
export function toast(text, ms = 2600) {
  const el = $('toast');
  el.textContent = text; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.hidden = true, ms);
}

// Redraw the HUD from the current state
export function updateHud() {
  $('sc').textContent = '₱' + state.score;
  const parts = [];
  const carried = [state.bag, ...Object.entries(state.inventory).map(([n, q]) => `${q} ${n.toLowerCase()}`)].filter(Boolean);
  if (carried.length) parts.push('Bitbit: ' + carried.join(', '));
  const errand = state.task && state.task.advance;                    // does this chore come with money for buying?
  $('cash').hidden = !errand;
  $('cash').textContent = `Pambili ng nag-utos: ₱${state.errandCash}`;
  if (state.following.length) parts.push('Kasama: ' + state.following.join(', '));
  $('bag').textContent = parts.join(' | ');
  $('stat').textContent = state.task ? '💭 Inuulit-ulit mo ang bilin sa isip…' : 'Hanapin ang may “!” sa itaas ng bahay';
}

// Show a conversation. The game pauses until the button is pressed, then `onClose` runs.
export function showDialog(npc, text, buttonLabel, onClose) {
  state.paused = true;
  $('who').textContent = npc.name;
  showPortrait($('portrait'), npc);                  // the face beside the box
  $('txt').textContent = text; $('ok').textContent = buttonLabel;
  $('dlg').hidden = false;
  $('ok').onclick = () => { $('dlg').hidden = true; state.paused = false; if (onClose) onClose(); };
}

// Show a shop. handlers.buy / handlers.refund are called with (building, {itemName: quantity}).
export function showShop(building, handlers, message = '') {
  state.paused = true;
  const qty = {};
  $('shn').textContent = building.name;
  showPortrait($('shopPortrait'), building, 64);     // the shopkeeper's face
  $('shm').textContent = message;
  const list = $('lst');
  list.innerHTML = '';
  const update = () => {                                  // live total of what is selected
    const total = Object.entries(qty).reduce((sum, [n, q]) => sum + PRICE[n] * q, 0);
    const errand = state.task && state.task.advance ? `  |  Pambili: ₱${state.errandCash}` : '';
    $('shw').textContent = `Kabuuan: ₱${total}${errand}  |  Pera mo: ₱${state.score}`;
  };
  building.store.stock.forEach(({ name, price }) => {
    qty[name] = 0;
    const carrying = state.inventory[name] || 0;
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<span>${name} <small>₱${price}${carrying ? ' · dala mo: ' + carrying : ''}</small></span><span><button class="alt">−</button><span class="q">0</span><button class="alt">+</button></span>`;
    const label = row.querySelector('.q');
    const [minus, plus] = row.querySelectorAll('button');
    minus.onclick = () => { label.textContent = qty[name] = Math.max(0, qty[name] - 1); update(); };
    plus.onclick = () => { label.textContent = qty[name] = Math.min(9, qty[name] + 1); update(); };
    list.appendChild(row);
  });
  const chosen = () => Object.fromEntries(Object.entries(qty).filter(([, q]) => q > 0));
  $('pay').onclick = () => handlers.buy(building, chosen());
  $('refund').onclick = () => handlers.refund(building, chosen());
  update();
  $('shop').hidden = false;
}
export const setShopMessage = text => $('shm').textContent = text;
export function closeShop() { $('shop').hidden = true; state.paused = false; }
$('out').onclick = closeShop;

// ---------- timer + end screen ----------
export function setTimerText(text, low) {
  const el = $('timer');
  el.textContent = '⏱ ' + text;
  el.classList.toggle('low', low);       // turns red when time is almost out
}

// ---------- end screen ----------
const END_MESSAGES = [
  'Hindi pa naabot ang ₱300 ngayon. Subukan mo ulit, kaya mo iyan!',
  'Naabot mo ang ₱300. Maganda!',
  'Magaling! Mabilis mong naabot ang ₱300.',
  'Pambihira! Ang bilis mo, tunay na batang tindero!',
];

// Count a number up from 0 so the score feels earned
function countUp(el, target, ms = 900) {
  const start = performance.now();
  const step = now => {
    const t = Math.min(1, (now - start) / ms);
    el.textContent = '₱' + Math.round(target * (1 - Math.pow(1 - t, 3)));     // fast at first, slowing down
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// A shower of coins over the end panel (only when you earned at least one star)
function confetti() {
  const box = $('confetti');
  box.innerHTML = '';
  for (let i = 0; i < 26; i++) {
    const c = document.createElement('i');
    c.textContent = i % 3 ? '🪙' : '₱';
    c.style.cssText = `left:${Math.random() * 100}%;--d:${2.5 + Math.random() * 2.5}s;--delay:${Math.random() * 1.2}s;font-size:${16 + Math.random() * 16}px`;
    box.appendChild(c);
  }
}

export function showEndScreen({ score, goalTime, stars }) {
  state.paused = true; state.userPaused = false;
  $('dlg').hidden = true; $('shop').hidden = true; $('pauseBtn').hidden = true; $('muteBtn').hidden = true;   // close anything open underneath
  $('endTitle').textContent = '⏰ Tapos na ang oras!';
  $('endText').textContent = END_MESSAGES[stars];
  [...$('stars').children].forEach((el, i) => {                              // earned stars pop in one after another
    el.className = i < stars ? 'on' : '';
    el.style.animationDelay = (0.5 + i * 0.35) + 's';
  });
  $('endGoal').textContent = goalTime === null ? '—' : formatTime(goalTime);
  $('endChores').textContent = state.done;
  $('endScore').textContent = '₱0';
  $('nameInput').value = ''; $('nameCount').textContent = '0/' + NAME_MAX;
  $('saveMsg').textContent = ''; $('saveBox').hidden = false;
  $('end').hidden = false;
  countUp($('endScore'), score);
  if (stars > 0) confetti(); else $('confetti').innerHTML = '';
  setTimeout(() => $('nameInput').focus(), 300);
}

// ---------- pause screen ----------
export function setPauseVisible(on) {
  if (on) {
    $('pauseTime').textContent = formatTime(Math.ceil(state.timeLeft));
    $('pauseScore').textContent = '₱' + state.score;
    $('quitConfirm').hidden = true; $('quit').hidden = false;                // always start without the "are you sure" box
  }
  $('pause').hidden = !on;
}

// ---------- scoreboard ----------
const MEDALS = ['🥇', '🥈', '🥉'];
// `highlight` = the index of the row to mark as yours (-1 = none)
export function showScoreboard(entries, highlight = -1) {
  const body = $('boardBody');
  body.innerHTML = '';
  if (!entries.length) body.innerHTML = '<tr><td colspan="4">Wala pang naka-save. Maglaro ka na!</td></tr>';
  entries.forEach((e, i) => {
    const row = document.createElement('tr');
    if (i === highlight) row.className = 'me';
    [MEDALS[i] || i + 1, e.name, '₱' + e.score, e.goalTime == null ? '—' : formatTime(e.goalTime)].forEach(value => {
      const cell = document.createElement('td');
      cell.textContent = value;                              // textContent (not innerHTML) keeps names harmless
      row.appendChild(cell);
    });
    body.appendChild(row);
  });
  $('board').hidden = false;
  $('boardClose').focus();
}
export const hideScoreboard = () => { $('board').hidden = true; };
