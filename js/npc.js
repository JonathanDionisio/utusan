// npc.js: idle animations for every NPC person standing by a door.
//
// IdleAnimation is the shared BASE class. It holds the sprite and a random phase, and update() runs
// the animation. Each variation (Breathe, LookAround, Wave) EXTENDS it and only overrides animate().
// So every NPC shares the same logic, and a new variation is just one more small class.
import { makeSprite, setFlip } from './engine.js';
import { personTexture, personSheetTexture } from './sprites.js';
import { rand, pick } from './utils.js';

const W = 1.5, H = 2.25;                      // NPC size in the world

class IdleAnimation {
  constructor(sprite) {
    this.sprite = sprite;
    this.phase = rand(0, 6.28);               // so neighbors do not move in perfect sync
  }
  update(dt, time) { this.animate(dt, time + this.phase); }
  animate() {}                                // each variation overrides this
  stand(height = H, lift = 0) {               // keep the feet on the ground even when the sprite grows or hops
    this.sprite.position.y = height / 2 + lift;
  }
}

// 1) Breathe: slowly grows a little taller and thinner, then back.
class Breathe extends IdleAnimation {
  animate(dt, t) {
    const s = Math.sin(t * 2.2) * 0.03;                       // -3% .. +3%
    this.sprite.scale.set(W * (1 - s * 0.6), H * (1 + s), 1);
    this.stand(H * (1 + s));
  }
}

// 2) LookAround: every few seconds turns to face the other way, with a tiny hop.
class LookAround extends IdleAnimation {
  constructor(sprite) {
    super(sprite);
    this.timer = rand(0.5, 3);
    this.facingLeft = Math.random() < 0.5;
    this.hop = 0;
    setFlip(sprite, this.facingLeft);
  }
  animate(dt) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = rand(1.5, 4);
      this.facingLeft = !this.facingLeft;
      setFlip(this.sprite, this.facingLeft);
      this.hop = 1;
    }
    this.hop = Math.max(0, this.hop - dt * 4);                // hop lasts a quarter second
    this.stand(H, Math.sin(this.hop * Math.PI) * 0.12);
  }
}

// 3) Wave: raises and lowers one arm a few times, rests, then waves again.
//    This one uses a 2-frame picture (arm down / arm up), like a tiny sprite sheet.
class Wave extends IdleAnimation {
  constructor(sprite) {
    super(sprite);
    sprite.material.map.repeat.set(0.5, 1);                   // show half the picture: one frame
    this.timer = rand(0.5, 3);
    this.flaps = 0;                                           // arm movements left in the current wave
    this.frame = 0;
  }
  animate(dt) {
    this.timer -= dt;
    if (this.timer <= 0) {
      if (this.flaps > 0) { this.flaps--; this.frame = 1 - this.frame; this.timer = 0.28; }   // arm up, down, up...
      else { this.frame = 0; this.flaps = 6; this.timer = rand(2, 5); }                       // rest, then start a new wave
    }
    this.sprite.material.map.offset.x = this.frame * 0.5;     // pick the left or right half of the picture
    this.stand(H);
  }
}

const VARIATIONS = { breathe: Breathe, lookAround: LookAround, wave: Wave };
const npcs = [];

// Creates an NPC standing at (x, z) with a random idle variation, or the one you name.
export function createNpc(x, z, look, variation = pick(Object.keys(VARIATIONS))) {
  const options = { pants: '#444', skin: look.skin };
  const texture = variation === 'wave'
    ? personSheetTexture(look.shirt, look.hair, options)
    : personTexture(look.shirt, look.hair, options);
  const sprite = makeSprite(texture, W, H);
  sprite.position.set(x, H / 2, z);
  npcs.push(new VARIATIONS[variation](sprite));
  return sprite;
}

// Called every frame from main.js
export function updateNpcs(dt, time) {
  for (const n of npcs) n.update(dt, time);
}
