// tasks.js: the rules of the game: chores, shopping, handing over items, repeat/cancel, rewards.
// A chore is plain data:
//   { text, bonus?, bag?, advance?, steps: [ {kind:'give', building, items?} | {kind:'fetch', building, names} ] }
// `advance` is the money the giver hands you for buying. `items` is what must be handed over.
import { playSound } from './audio.js';
import { allFollowing, clearChildren, spawnChildren } from './children.js';
import { ADVANCE_SPARE, CHILD_NAMES, MAX_REPEATS, MAX_WRONG_HANDOVERS, PACKAGES, PRICE, REPEAT_LINES, UPSET_FRACTION, WRONG_LINES } from './config.js';
import { makeSprite } from './engine.js';
import { clearEnemies, spawnEnemy } from './entities.js';
import { bangTexture } from './sprites.js';
import { state } from './state.js';
import { checkGoal } from './timer.js';
import { setShopMessage, showDialog, showShop, toast, updateHud } from './ui.js';
import { pick, rand } from './utils.js';
import { clearVehicles, spawnVehicles } from './vehicles.js';
import { clearBarricades, houses, setBarricades, stores } from './world.js';

// ---------- the "!" marker ----------
const mark = makeSprite(bangTexture, 1.8, 1.8);
mark.visible = false;
let markBase = 7.6;                                 // height of the marker, set above the giver's roof
export function updateMark(time) { if (mark.visible) mark.position.y = markBase + Math.sin(time * 4) * 0.35; }

export function newGiver() {
  let g;
  do g = pick(houses); while (g === state.giver);   // never the same house twice in a row
  state.giver = g;
  mark.visible = true;
  markBase = g.top + 1.6;
  mark.position.set(g.x, markBase, g.doorZ - 1);
  updateHud();
}

// ---------- items and money ----------
const costOf = items => Object.entries(items).reduce((sum, [name, q]) => sum + PRICE[name] * q, 0);
const have = name => state.inventory[name] || 0;
const addItem = (name, q) => { state.inventory[name] = have(name) + q; };
function removeItem(name, q) {
  state.inventory[name] = have(name) - q;
  if (state.inventory[name] <= 0) delete state.inventory[name];
}
const sentence = items => Object.entries(items).map(([name, q]) => `${q} ${name.toLowerCase()}`).join(' at ');

// ---------- creating a chore ----------
function pickItems(store) {
  const count = pick([2, 2, 3]), items = {};
  store.stock.slice().sort(() => Math.random() - 0.5).slice(0, count).forEach(item => items[item.name] = 1 + Math.floor(Math.random() * 3));
  return items;
}

function generateTask(giver) {
  // Harder chore types unlock as you finish more chores
  const kinds = state.done < 1 ? ['A', 'B'] : state.done < 3 ? ['A', 'B', 'D', 'E'] : ['A', 'B', 'C', 'D', 'E'];
  const kind = pick(kinds);
  const s1 = pick(stores), s2 = pick(stores.filter(s => s !== s1)), target = pick(houses.filter(h => h !== giver));
  const i1 = pickItems(s1.store), i2 = pickItems(s2.store), pack = pick(PACKAGES);
  const spare = ADVANCE_SPARE;   // a little extra money, so one small mistake is affordable

  if (kind === 'A') return { steps: [{ kind: 'give', building: giver, items: i1 }], advance: costOf(i1) + spare,
    text: `Anak, heto ang pera. Pabili nga ng ${sentence(i1)} sa ${s1.name}. Dalhin mo agad dito pagkabili ha!` };
  if (kind === 'B') return { steps: [{ kind: 'give', building: target }], bag: pack,
    text: `Pakihatid mo itong ${pack} kay ${target.name}. Huwag mong ibabagsak at huwag kang magpapagabi!` };
  if (kind === 'C') { const both = { ...i1, ...i2 };   // item names are unique across stores
    return { steps: [{ kind: 'give', building: giver, items: both }], advance: costOf(both) + spare,
      text: `Una, bumili ka ng ${sentence(i1)} sa ${s1.name}. Tapos ${sentence(i2)} naman sa ${s2.name}. Pagkatapos, dito mo dalhin sa akin.` }; }
  if (kind === 'E') {   // fetch the giver's child (or two children later on)
    const names = CHILD_NAMES.slice().sort(() => Math.random() - 0.5).slice(0, state.done >= 4 && Math.random() < 0.5 ? 2 : 1);
    return { steps: [{ kind: 'fetch', building: giver, names }], bonus: 15 * names.length,
      text: names.length === 1
        ? `Anak, hanapin mo nga si ${names[0]}, naglalaro lang sa labas. Iuwi mo siya rito ha, kanina pa ako naghahanap!`
        : `Pakihanap mo sina ${names[0]} at ${names[1]}, nagtatakbuhan sa labas. Iuwi mo silang dalawa rito.` };
  }
  return { steps: [{ kind: 'give', building: target, items: i1 }], advance: costOf(i1) + spare,
    text: `Bumili ka ng ${sentence(i1)} sa ${s1.name}, tapos ihatid mo kay ${target.name}. Heto ang pamasahe at pambili.` };
}

// ---------- chore lifecycle ----------
function startTask(giver) {
  const task = generateTask(giver);
  state.task = task; state.stepIndex = 0; state.mistakes = 0; state.repeats = 0; state.bag = task.bag || '';
  mark.visible = false;
  showDialog(giver, task.text, 'Sige po! (Aalis na)', () => {
    if (task.advance) { state.errandCash = task.advance; state.errandSpent = 0; }   // the giver hands you money for buying (separate from your pesos)
    // Obstacles only start after the player closes the dialog
    setBarricades(2);
    spawnVehicles(state.done < 2 ? 1 : state.done < 5 ? 2 : 3);   // after the barricades, so lanes are checked against them
    for (let i = 0; i < 1 + Math.min(2, Math.floor(state.done / 2)); i++) spawnEnemy('dog');
    if (state.done >= 1 && Math.random() < 0.7) spawnEnemy('bully');
    if (state.done >= 4) spawnEnemy('bully');
    if (task.steps[0].kind === 'fetch') spawnChildren(task.steps[0].names);   // the kids appear when you leave
    updateHud();
    toast((task.advance ? `Binigyan ka ng ₱${task.advance} na pambili. ` : '') + 'May ilang kalsadang sarado. Mag-ingat sa aso at bully!');
  });
}

// `accepted` = the items the NPC takes. `upset` = the NPC ran out of patience and took only what matched.
function finishTask(building, accepted = {}, upset = false) {
  const task = state.task;
  Object.entries(accepted).forEach(([n, q]) => removeItem(n, q));            // the NPC takes the items

  // Settle the giver's money. Normal: whatever is left is your "sukli". Upset: they take it back.
  let sukli = 0, takenBack = 0;
  if (upset) {
    const owed = Math.min(state.score, Math.max(0, state.errandSpent - costOf(accepted)));   // spent on items they did not take
    state.score -= owed;
    takenBack = owed + state.errandCash;
  } else {
    sukli = state.errandCash;
    state.score += sukli;                                                                     // the change joins your pesos
  }
  state.errandCash = 0; state.errandSpent = 0;

  const base = Math.max(8, 25 + 10 * task.steps.length + (task.bonus || 0) - 3 * state.mistakes - 2 * state.repeats);
  const reward = upset ? Math.max(1, Math.round(base * UPSET_FRACTION)) : base + Math.floor(rand(0, 6));
  state.score += reward; state.done++; state.task = null; state.bag = '';
  clearBarricades(); clearEnemies(); clearChildren(); clearVehicles();

  const changeText = upset
    ? (takenBack ? ` Kukunin ko na ang ₱${takenBack} kong pambili.` : '')
    : (sukli ? ` Sa iyo na ang sukli na ₱${sukli}.` : '');
  showDialog(building, upset
      ? `Hay naku, ang tagal na! Itong ${sentence(accepted)} na lang ang kukunin ko.${changeText} Heto ang konting barya. +₱${reward}`
      : `Salamat, iho!${changeText} Heto ang barya mo.${state.mistakes ? ' (Medyo nagkamali ka, kaya bawas.)' : ' Ang galing mo!'} +₱${reward}`,
    'Salamat po!');
  checkGoal();                                                                 // did this reward reach the goal?
  newGiver();
  updateHud();
}

function repeatInstruction(giver) {
  if (state.repeats >= MAX_REPEATS) { cancelTask(giver); return; }   // too many questions
  const opening = pick(REPEAT_LINES[state.repeats]);                 // angrier lines for later repeats
  state.repeats++;
  showDialog(giver, opening + state.task.text, state.repeats >= MAX_REPEATS ? 'Opo, hindi na po ako makakalimot!' : 'Sige po!');
}

function cancelTask(giver) {
  // The giver takes back what is left, and the part you already spent (as much as you can pay)
  const fromScore = Math.min(state.score, state.errandSpent);
  const back = state.errandCash + fromScore;
  state.score -= fromScore; state.errandCash = 0; state.errandSpent = 0;
  state.task = null; state.bag = '';                                 // (items you already bought stay in your bag)
  clearBarricades(); clearEnemies(); clearChildren(); clearVehicles();
  showDialog(giver, 'Naku, ang kulit-kulit mo na! Ako na lang ang gagawa.' + (back ? ` Kukunin ko na ang ₱${back} kong pambili.` : '') + ' Sa susunod, makinig kang mabuti!', 'Sorry po…');
  newGiver();
  updateHud();
}

// ---------- shopping: buy anything you can afford, refund anything you carry ----------
const SHOP = { buy: buyItems, refund: refundItems };

function buyItems(store, chosen) {
  const total = costOf(chosen);
  if (!total) { setShopMessage('Wala ka pang napipili.'); return; }
  const funds = state.errandCash + state.score;                      // the giver's money plus your own pesos
  if (total > funds) { setShopMessage(`Kulang ang pera! ₱${total} ang kabuuan pero ₱${funds} lang ang magagamit mo.`); return; }
  const fromErrand = Math.min(state.errandCash, total);              // the giver's money is used first
  state.errandCash -= fromErrand; state.errandSpent += fromErrand;
  state.score -= total - fromErrand;
  Object.entries(chosen).forEach(([n, q]) => addItem(n, q));
  updateHud();
  showShop(store, SHOP, `Nabili mo na! -₱${total}`);                 // redraw the shop with the new numbers
}

function refundItems(store, chosen) {
  const total = costOf(chosen);
  if (!total) { setShopMessage('Piliin mo muna kung ano ang isasauli.'); return; }
  const tooMany = Object.entries(chosen).find(([n, q]) => q > have(n));
  if (tooMany) { setShopMessage(`Wala kang ganoong karaming ${tooMany[0].toLowerCase()} na isasauli.`); return; }
  Object.entries(chosen).forEach(([n, q]) => removeItem(n, q));
  const toErrand = Math.min(total, state.errandSpent);               // money that came from the giver goes back to the giver's pouch
  state.errandSpent -= toErrand; state.errandCash += toErrand;
  state.score += total - toErrand;                                   // the rest is yours
  updateHud();
  showShop(store, SHOP, `Naisauli mo na! +₱${total}`);
}

// ---------- handing items to an NPC ----------
function handOver(b, step) {
  const need = step.items || {}, names = Object.keys(need);
  const lacking = names.filter(n => have(n) < need[n]);
  if (!lacking.length) { finishTask(b, need); return; }              // everything is there (or nothing was needed)

  if (!names.some(n => have(n) > 0)) {                               // brought nothing useful
    if (b === state.giver) repeatInstruction(b);                     // empty-handed at the giver = asking again
    else showDialog(b, 'Ha? Wala ka namang dalang para sa akin.', 'Sorry po');
    return;
  }
  if (state.mistakes >= MAX_WRONG_HANDOVERS) {                       // too many wrong trips: take only what matches
    const accepted = {};
    names.forEach(n => { const q = Math.min(have(n), need[n]); if (q > 0) accepted[n] = q; });
    finishTask(b, accepted, true);
    return;
  }
  // First mistakes: say exactly what is wrong and send the player back to the store
  const problems = lacking.map(n => have(n) === 0
    ? `wala akong nakitang ${n.toLowerCase()}`
    : `kulang ang ${n.toLowerCase()}: ${have(n)} lang ang dala mo, dapat ${need[n]}`);
  const opening = WRONG_LINES[state.mistakes];
  state.mistakes++;
  showDialog(b, `${opening}${problems.join('; ')}. Isauli mo sa tindahan ang mali at bilhin ang tamang bilang, tapos balik ka rito.`, 'Sige po');
}

// ---------- what pressing E does ----------
export function handleInteract(b) {
  if (state.paused || !b) return;
  playSound('interact');
  if (b.store) { showShop(b, SHOP); return; }
  if (!state.task) {
    if (b === state.giver) startTask(b);
    else showDialog(b, 'Magandang araw! Wala akong ipapabili ngayon.', 'Sige po');
    return;
  }
  const step = state.task.steps[state.stepIndex];
  if (step && step.building === b) {
    if (step.kind === 'give') { handOver(b, step); return; }
    if (step.kind === 'fetch') { if (allFollowing()) finishTask(b); else repeatInstruction(b); return; }
  }
  if (b === state.giver) repeatInstruction(b);
  else showDialog(b, 'Ha? Wala naman akong inaasahang padala. Baka ibang bahay ang pinunta mo.', 'Sorry po');
}
