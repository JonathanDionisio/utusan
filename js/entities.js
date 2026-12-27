// entities.js: things that move: the player, dogs, and bullies.
import { scene, makeSprite, setFlip } from './engine.js';
import { personTexture, dogTexture } from './sprites.js';
import { collide, randomRoadPoint } from './world.js';
import { rand } from './utils.js';
import { playSound } from './audio.js';
import { PLAYER_SPEED, PLAYER_SPRITE } from './config.js';
import { loadSpriteSheet, createAnimator } from './animation.js';

// Use the Aseprite sprite sheet if it exists; otherwise fall back to the kid drawn in code (sprites.js)
const sheet = await loadSpriteSheet(PLAYER_SPRITE.image, PLAYER_SPRITE.data);
const playerH = sheet ? PLAYER_SPRITE.height : 2.25;
const playerW = sheet ? playerH * sheet.frames[0].w / sheet.frames[0].h : 1.5;   // keep the frame's shape
const FACE = PLAYER_SPRITE.facing === 'left' ? -1 : 1;                           // flip if the art faces left

export const player = {
  x: 0, z: 10, dir: 1, face: '', stepTimer: 0, w: playerW, h: playerH,   // face: '' = side view, '_down' = toward the camera, '_up' = away
  sprite: makeSprite(sheet ? sheet.texture : personTexture('#e63946', '#1b1b1b', { cap: '#2a9d8f', pants: '#3a5a8c' }), playerW, playerH),
  anim: sheet ? createAnimator(sheet) : null,
};
export const enemies = [];

export function spawnEnemy(type) {
  let p;
  do p = randomRoadPoint(); while (Math.hypot(p[0] - player.x, p[1] - player.z) < 16); // not right next to the player
  const dog = type === 'dog';
  const sprite = dog
    ? makeSprite(dogTexture, 1.9, 1.27)
    : makeSprite(personTexture('#222', '#111', { angry: true, big: true, pants: '#222', skin: '#b07a4f' }), 1.9, 2.85);
  enemies.push({ type, x: p[0], z: p[1], sprite, speed: dog ? 4.8 : 4.3, range: dog ? 9 : 11, cool: 0, angle: rand(0, 6.28), timer: 0, dir: 1 });
}

export function clearEnemies() {
  enemies.forEach(e => scene.remove(e.sprite));
  enemies.length = 0;
}

// `input` is {x, z} from -1 to 1. Movement = speed * time passed (dt), so it is frame-rate independent.
export function movePlayer(dt, time, input, stun) {
  let { x: ix, z: iz } = input;
  const len = Math.hypot(ix, iz), moving = len > 0.05;
  if (moving) {
    if (len > 1) { ix /= len; iz /= len; }
    const speed = PLAYER_SPEED * (stun > 0 ? 0.35 : 1);
    player.x += ix * speed * dt;
    player.z += iz * speed * dt;
    if (Math.abs(ix) > 0.1) player.dir = ix > 0 ? 1 : -1;   // face left or right by flipping the sprite
    collide(player, 0.55);
    player.stepTimer -= dt;                              // a footstep sound every 0.3 s (slower when stunned)
    if (player.stepTimer <= 0) { playSound('step'); player.stepTimer = stun > 0 ? 0.5 : 0.3; }
  } else player.stepTimer = 0;                           // standing still: the next step sounds immediately
  if (moving) player.face = Math.abs(iz) > Math.abs(ix) * 1.2 ? (iz > 0 ? '_down' : '_up') : '';   // remember which way we face
  if (player.anim) {                                    // animation from the sprite sheet
    const base = moving ? 'walk' : 'idle';
    const tag = player.anim.has(base + player.face) ? base + player.face : base;        // walk_up / walk_down only if you drew them
    player.anim.play(tag);
    player.anim.update(dt);
    player.anim.setFlip(tag === base && player.dir * FACE < 0);                          // mirror the side view when walking left (not the front/back views)
  } else setFlip(player.sprite, player.dir < 0);
  const bob = !player.anim && moving ? Math.abs(Math.sin(time * 12)) * 0.14 : 0;        // the drawn fallback has no animation, so bob it
  player.sprite.position.set(player.x, player.h / 2 + bob, player.z);                   // feet on the ground (bottom of the frame)
  player.sprite.material.opacity = stun > 0 && Math.floor(time * 14) % 2 ? 0.4 : 1;  // blink when stunned
}

// Each enemy either chases the player (if close) or wanders. `onBite(type)` runs when one catches you.
export function updateEnemies(dt, time, stunned, onBite) {
  for (const e of enemies) {
    const dx = player.x - e.x, dz = player.z - e.z, d = Math.hypot(dx, dz);
    e.cool = Math.max(0, e.cool - dt);
    let vx, vz;
    if (d < e.range && e.cool <= 0) { vx = dx / d; vz = dz / d; }          // chase
    else {
      e.timer -= dt;
      if (e.timer <= 0) { e.timer = rand(1, 3); e.angle = rand(0, 6.28); }  // wander in a new direction
      vx = Math.cos(e.angle) * 0.45; vz = Math.sin(e.angle) * 0.45;
      if (e.cool > 0 && d > 0) { vx = -dx / d; vz = -dz / d; }              // run away after biting
    }
    const px = e.x, pz = e.z;
    e.x += vx * e.speed * dt; e.z += vz * e.speed * dt;
    collide(e, 0.6);
    if (Math.hypot(e.x - px, e.z - pz) < e.speed * dt * 0.2) e.angle += 2;  // stuck on a wall: turn
    if (Math.abs(vx) > 0.1) e.dir = vx > 0 ? 1 : -1;
    const dog = e.type === 'dog', bob = Math.abs(Math.sin(time * (dog ? 16 : 11))) * (dog ? 0.1 : 0.12);
    e.sprite.position.set(e.x, (dog ? 0.63 : 1.42) + bob, e.z);
    setFlip(e.sprite, e.dir < 0);
    if (d < 0.95 && e.cool <= 0 && !stunned) { e.cool = 3.5; onBite(e.type); }
  }
}
