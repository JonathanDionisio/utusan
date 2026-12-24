// vehicles.js: cars and motorbikes driving along the streets.
// They stay on the street lanes, turn around before a barricade, and stun the player on a hit.
import { scene, makeSprite, setFlip } from './engine.js';
import { vehicleTexture } from './sprites.js';
import { collide, isFree } from './world.js';
import { player } from './entities.js';
import { VEHICLE_TYPES } from './config.js';
import { pick, rand } from './utils.js';

const vehicles = [];
const ROADS = { x: [-10, 10], z: [-15, 15] };   // street center lines: z-values for vehicles driving along x, x-values for those driving along z
const LIMIT = { x: 43, z: 30 };                  // how far along each street a vehicle goes before turning around
const COLORS = ['#e63946', '#457b9d', '#2a9d8f', '#f4a261', '#ffb703', '#9d4edd'];

// World position from the vehicle's road, lane offset and position along the road
const posOf = (v, along = v.along) => v.axis === 'x' ? [along, v.road + v.off] : [v.road + v.off, along];

export function spawnVehicles(count) {
  for (let n = 0; n < count; n++) {
    const type = pick(VEHICLE_TYPES);
    const axis = Math.random() < 0.5 ? 'x' : 'z';
    const v = { type, axis, road: pick(ROADS[axis]), dir: Math.random() < 0.5 ? 1 : -1, wait: 0, hitCool: 0, along: 0, off: 0 };
    v.off = v.dir * 1.5;                     // each direction has its own lane
    for (let tries = 0; tries < 30; tries++) {
      v.along = rand(-LIMIT[axis] + 2, LIMIT[axis] - 2);
      const [x, z] = posOf(v);
      const farFromPlayer = Math.hypot(x - player.x, z - player.z) > 14;
      const clear = [-4, -2, 0, 2, 4].every(o => isFree(...posOf(v, v.along + o), 0.5));   // no barricade right here
      if (farFromPlayer && clear) break;
    }
    const view = v.axis === 'x' ? 'side' : 'front';
    [v.w, v.h] = type.size[view];
    v.sprite = makeSprite(vehicleTexture(type.kind, view, pick(COLORS)), v.w, v.h);
    vehicles.push(v);
  }
}

export function clearVehicles() {
  vehicles.forEach(v => scene.remove(v.sprite));
  vehicles.length = 0;
}

// onHit(kind) runs when a vehicle hits the player
export function updateVehicles(dt, time, stunned, onHit) {
  for (const v of vehicles) {
    v.hitCool = Math.max(0, v.hitCool - dt);

    if (v.wait > 0) v.wait -= dt;                                       // paused before turning around
    else {
      // Look a little ahead of the front bumper. A barricade, wall or the map edge there means: turn around.
      const ahead = v.along + v.dir * (v.type.halfLen + 1);
      if (Math.abs(ahead) > LIMIT[v.axis] || !isFree(...posOf(v, ahead), 0.5)) { v.dir = -v.dir; v.wait = 0.5; }
      else v.along += v.dir * v.type.speed * dt;
    }
    v.off += (v.dir * 1.5 - v.off) * Math.min(1, dt * 3);               // swerve smoothly into the other lane
    const [x, z] = posOf(v);

    // Hit test: a rectangle around the vehicle against the player's circle (radius about 0.5)
    const hx = v.axis === 'x' ? v.type.halfLen : v.type.halfW, hz = v.axis === 'x' ? v.type.halfW : v.type.halfLen;
    if (v.hitCool <= 0 && !stunned && Math.abs(player.x - x) < hx + 0.5 && Math.abs(player.z - z) < hz + 0.5) {
      v.hitCool = 2;
      const side = (v.axis === 'x' ? player.z - z : player.x - x) >= 0 ? 1 : -1;   // which side of the vehicle the player is on
      if (v.axis === 'x') player.z += side * 2; else player.x += side * 2;          // knock the player off the road line
      collide(player, 0.55);
      onHit(v.type.kind);
    }

    v.sprite.position.set(x, v.h / 2, z);
    setFlip(v.sprite, v.axis === 'x' && v.dir < 0);                     // face the way it drives (side view only)
  }
}
