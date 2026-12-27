// portraits.js: the face pictures shown beside the dialogue box (and in shops).
// Faces come from one sprite sheet made in Aseprite. If it is missing, a simple face is drawn in code
// from the NPC's own colors, so the game always works.
import { PORTRAIT_SHEET, NPC_PORTRAITS } from './config.js';

// Turns Aseprite's JSON into one rectangle per portrait. Slices win; otherwise each frame is one portrait.
export function rectsFromData(data) {
  const slices = (data.meta && data.meta.slices) || [];
  if (slices.length) return slices.map(s => s.keys[0].bounds);
  const frames = Array.isArray(data.frames) ? data.frames : Object.values(data.frames);
  return frames.map(f => f.frame);
}

// No JSON? Cut the picture into equal cells and keep the cells that are not empty.
function gridRects(img, [cw, ch]) {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
  const g = canvas.getContext('2d');
  g.drawImage(img, 0, 0);
  const rects = [];
  for (let y = 0; y + ch <= canvas.height; y += ch)
    for (let x = 0; x + cw <= canvas.width; x += cw)
      if (g.getImageData(x, y, cw, ch).data.some((v, i) => i % 4 === 3 && v > 0)) rects.push({ x, y, w: cw, h: ch });   // alpha > 0 = something is drawn
  return rects;
}

async function loadSheet() {
  try {
    const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = PORTRAIT_SHEET.image; });
    let rects = null;
    try { const res = await fetch(PORTRAIT_SHEET.data); if (res.ok) rects = rectsFromData(await res.json()); }
    catch { /* no JSON file: try the grid below */ }
    if (!rects && PORTRAIT_SHEET.cell) rects = gridRects(img, PORTRAIT_SHEET.cell);
    if (!rects || !rects.length) throw new Error('found the picture but no portrait rectangles (export the JSON with Slices, or set PORTRAIT_SHEET.cell)');
    return { image: PORTRAIT_SHEET.image, w: img.naturalWidth, h: img.naturalHeight, rects };
  } catch (err) {
    console.info('Portraits not loaded, using drawn placeholders:', (err && err.message) || 'file missing');
    return null;
  }
}
const sheet = await loadSheet();

// Gives each NPC a different face (the faces are shuffled, and reused only if there are fewer faces than NPCs).
let queue = [];
export function nextPortrait(name) {
  if (!sheet) return -1;
  const fixed = NPC_PORTRAITS[name];
  if (fixed !== undefined && fixed < sheet.rects.length) return fixed;           // a face you chose for this person
  if (!queue.length) {
    const reserved = Object.values(NPC_PORTRAITS);
    queue = sheet.rects.map((_, i) => i).filter(i => !reserved.includes(i)).sort(() => Math.random() - 0.5);
    if (!queue.length) queue = sheet.rects.map((_, i) => i);
  }
  return queue.pop();
}

// A simple face drawn from the NPC's colors, used when there is no portrait sheet
const placeholders = new Map();
function placeholderFor(npc) {
  if (!placeholders.has(npc.name)) {
    const look = npc.look || { shirt: '#888', hair: '#444', skin: '#c68b59' };
    const c = document.createElement('canvas'); c.width = c.height = 48;
    const g = c.getContext('2d');
    g.fillStyle = look.shirt; g.fillRect(6, 34, 36, 14);                                // shoulders
    g.fillStyle = look.skin; g.fillRect(19, 28, 10, 8); g.beginPath(); g.arc(24, 20, 12, 0, 7); g.fill();   // neck, head
    g.fillStyle = look.hair; g.beginPath(); g.arc(24, 17, 12, Math.PI, 0); g.fill();    // hair
    g.fillStyle = '#111'; g.fillRect(19, 21, 2, 3); g.fillRect(27, 21, 2, 3);           // eyes
    placeholders.set(npc.name, c.toDataURL());
  }
  return placeholders.get(npc.name);
}

// Show this NPC's face inside an HTML element, `size` pixels tall.
// The whole sheet is the element's background; size and position pick out one rectangle of it.
export function showPortrait(el, npc, size = PORTRAIT_SHEET.size) {
  const r = sheet && npc.portrait >= 0 ? sheet.rects[npc.portrait] : null;
  el.style.height = size + 'px';
  if (r) {
    const k = size / r.h;                                        // scale so this portrait is `size` pixels tall
    el.style.width = r.w * k + 'px';
    el.style.backgroundImage = `url(${sheet.image})`;
    el.style.backgroundSize = `${sheet.w * k}px ${sheet.h * k}px`;
    el.style.backgroundPosition = `${-r.x * k}px ${-r.y * k}px`;
  } else {
    el.style.width = size + 'px';
    el.style.backgroundImage = `url(${placeholderFor(npc)})`;
    el.style.backgroundSize = '100% 100%';
    el.style.backgroundPosition = '0 0';
  }
}
