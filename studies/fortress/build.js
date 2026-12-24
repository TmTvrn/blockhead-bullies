// Puts the parts of the fortress together and says where one can stand.
import * as T from 'three';
import { makeFloor } from './floor.js';
import { makeMagnet } from './magnet.js';
import { makeSky } from './sky.js';
import { makeWalls } from './walls.js';
import { mist } from './mist.js';
import { EDGE, HOMES, START } from './place.js';

const MIST = -7,
  SOLID = { safe: true }; // where he comes back to

export function buildFortress(ctx) {
  const root = new T.Group(),
    c = { ...ctx, mist },
    magnet = makeMagnet(c),
    floor = makeFloor(c),
    sky = makeSky(c),
    parts = [floor, makeWalls(c), magnet, sky],
    at = { h: 0, floor: null, water: false };
  for (const p of parts) root.add(p.root);
  const steps = parts.flatMap((p) => p.steps ?? []);
  return {
    root,
    magnet,
    floor,
    sky,
    stand(x, z, reach = 1e9) {
      at.h = z > EDGE ? 0 : MIST;
      at.floor = z > EDGE + 1 ? SOLID : null;
      for (const s of steps) {
        const h = s(x, z);
        if (h !== null && h > at.h && h <= reach) at.h = h;
      }
      at.water = at.h === MIST;
      return at;
    },
    blocks: parts.flatMap((p) => p.blocks ?? []),
    pads: [],
    homes: HOMES,
    start: START,
    brink: -0.5,
    water: MIST, // whoever falls into the mist comes back
    limit: { x: 2, z: -16, r: 27 },
    update(dt, time, calm, me) {
      for (const p of parts) p.update(dt, time, calm, me);
    },
    quality: (level) => parts.forEach((p) => p.quality?.(level)),
    glow: (...a) => parts.forEach((p) => p.glow?.(...a)),
    face: (camera) => parts.forEach((p) => p.face?.(camera)),
  };
}
