// ui.js: everything that touches the HTML panels (HUD, toast, dialog, shop).
// It only displays things; the rules of the game live in tasks.js.
import { $, formatTime } from './utils.js';
import { GOAL, PRICE } from './config.js';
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
export function showDialog(who, text, buttonLabel, onClose) {
  state.paused = true;
  $('who').textContent = who; $('txt').textContent = text; $('ok').textContent = buttonLabel;
  $('dlg').hidden = false;
  $('ok').onclick = () => { $('dlg').hidden = true; state.paused = false; if (onClose) onClose(); };
}

// Show a shop. handlers.buy / handlers.refund are called with (building, {itemName: quantity}).
export function showShop(building, handlers, message = '') {
  state.paused = true;
  const qty = {};
  $('shn').textContent = building.name;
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

export function showEndScreen(won, { score, elapsed, stars }) {
  state.paused = true;
  $('dlg').hidden = true; $('shop').hidden = true;   // close anything open underneath
  $('endTitle').textContent = won ? '🎉 Nakaipon ka na!' : '⏰ Naubusan ng oras!';
  $('stars').textContent = won ? '⭐'.repeat(stars) : '';
  $('endText').textContent = won
    ? `Naabot mo ang ₱${score} sa loob ng ${formatTime(elapsed)}. Kapag mas mabilis, mas maraming bituin!`
    : `₱${score} pa lang ang naipon mo sa layuning ₱${GOAL}. Subukan ulit!`;
  $('end').hidden = false;
}
$('again').onclick = () => location.reload();   // simplest restart: reload the page
