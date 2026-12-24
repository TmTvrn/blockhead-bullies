// Puts the parts of the lab together and says where one can stand.
import * as T from 'three';
import { makeGoo } from './goo.js';
import { makeGround } from './ground.js';
import { makeMachines } from './machines.js';
import { mist } from './mist.js';
import { HOLE, HOMES, SLIME, START } from './place.js';

const inside = (list, x, z) => {
  let odd = false;
  for (let i = 0, j = list.length - 1; i < list.length; j = i++) {
    const [ax, az] = list[i],
      [bx, bz] = list[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd;
  }
  return odd;
};
export function buildLab(ctx) {
  const root = new T.Group(),
    c = { ...ctx, mist },
    parts = [makeGround(c), makeMachines(c), makeGoo(c)],
    at = { h: 0, floor: null, water: false };
  for (const p of parts) root.add(p.root);
  // A part may offer `steps`: { inside(x, z), h } or functions of (x, z) that give a height or null.
  const steps = parts.flatMap((p) => p.steps ?? []),
    blocks = parts.flatMap((p) => p.blocks ?? []);
  function stand(x, z, reach = 1e9) {
    at.floor = null;
    // The big hole, or a place where acid has just eaten through the floor.
    at.water = inside(HOLE, x, z) || parts.some((p) => p.pit?.(x, z));
    at.h = at.water ? SLIME : 0;
    for (const s of steps) {
      const h = s(x, z);
      if (h !== null && h > at.h && h <= reach) {
        at.h = h;
        at.water = false;
      }
    }
    return at;
  }
  return {
    root,
    stand,
    blocks,
    pads: [],
    homes: HOMES,
    start: START,
    water: SLIME,
    limit: { x: 0, z: -14, r: 19.4 },
    update: (...a) => parts.forEach((p) => p.update(...a)),
    quality: (level) => parts.forEach((p) => p.quality?.(level)),
    glow: (...a) => parts.forEach((p) => p.glow?.(...a)),
    face: (camera) => parts.forEach((p) => p.face?.(camera)),
  };
}
