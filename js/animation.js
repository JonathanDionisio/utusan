// animation.js: plays sprite-sheet animations exported from Aseprite.
// In Aseprite: File > Export Sprite Sheet, tick "JSON Data" (Array) and "Tags" under Meta.
// A sprite sheet is ONE picture holding every frame; to show a frame we point the texture at that rectangle.

// Turns Aseprite's JSON + a loaded texture into the data we need. (Pure logic, no loading.)
export function makeSheet(data, texture) {
  const list = Array.isArray(data.frames) ? data.frames : Object.values(data.frames);   // "Array" and "Hash" exports both work
  const frames = list.map(f => ({ x: f.frame.x, y: f.frame.y, w: f.frame.w, h: f.frame.h, ms: f.duration }));
  const tags = {};                                                                      // tag name -> list of frame numbers in play order
  for (const t of data.meta.frameTags || []) {
    const order = [];
    for (let i = t.from; i <= t.to; i++) order.push(i);
    if (t.direction === 'reverse') order.reverse();
    if (t.direction === 'pingpong') for (let i = t.to - 1; i > t.from; i--) order.push(i);   // forward, then back
    tags[t.name] = order;
  }
  return { texture, frames, tags, sheetW: data.meta.size.w, sheetH: data.meta.size.h };
}

// Loads player.png + player.json. Returns null if anything is missing, so the game can use its fallback sprite.
export async function loadSpriteSheet(imageUrl, jsonUrl) {
  try {
    const res = await fetch(jsonUrl);
    if (!res.ok) throw new Error(jsonUrl + ' not found');
    const data = await res.json();
    const texture = await new Promise((ok, fail) => new THREE.TextureLoader().load(imageUrl, ok, undefined, fail));
    texture.magFilter = THREE.NearestFilter;      // keep pixel art sharp when it is scaled up
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    return makeSheet(data, texture);
  } catch (err) {
    console.info('Sprite sheet not loaded, using the sprite drawn in code instead:', err.message);
    return null;
  }
}

// Point the texture at one frame of the sheet (UV coordinates run 0..1 and start at the bottom-left).
// A negative repeat.x mirrors the frame, which is how we turn the character to face left.
function showFrame(sheet, f, flipped) {
  sheet.texture.repeat.set((flipped ? -1 : 1) * f.w / sheet.sheetW, f.h / sheet.sheetH);
  sheet.texture.offset.set((flipped ? f.x + f.w : f.x) / sheet.sheetW, 1 - (f.y + f.h) / sheet.sheetH);
}

// An animator remembers which animation is playing and which frame we are on.
export function createAnimator(sheet) {
  let name = null, order = [], step = 0, timer = 0, flipped = false, current = null;
  return {
    has: tag => !!sheet.tags[tag],
    play(tag) {                                    // switch animation; does nothing if it is already playing
      if (tag === name) return;
      name = tag; step = 0; timer = 0;
      order = sheet.tags[tag] || (tag.startsWith('idle') ? [0] : sheet.frames.map((_, i) => i));   // no tag? idle = first frame, else every frame
      current = sheet.frames[order[0]];
      showFrame(sheet, current, flipped);
    },
    setFlip(flag) {                                // mirror the picture (walking left)
      if (flag === flipped) return;
      flipped = flag;
      if (current) showFrame(sheet, current, flipped);
    },
    update(dt) {                                   // call every frame with the seconds that passed
      if (order.length < 2) return;
      timer += dt * 1000;
      let moved = false, frame = sheet.frames[order[step]];
      while (timer >= frame.ms) {                  // a long frame may need several steps
        timer -= frame.ms;
        step = (step + 1) % order.length;
        frame = sheet.frames[order[step]];
        moved = true;
      }
      if (moved) { current = frame; showFrame(sheet, current, flipped); }
    },
  };
}
