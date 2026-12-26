// Puts the parts of the canyon together and says where one can drive.
import * as T from 'three';
import { makeCanyon } from './canyon.js';
import { makeCars } from './cars.js';
import { mist } from './mist.js';
import { HOMES, START, road } from './place.js';
import { makeTrack } from './track.js';

export function buildCanyon(ctx) {
  const root = new T.Group(),
    c = { ...ctx, mist },
    track = makeTrack(c),
    cars = makeCars(c),
    rock = makeCanyon(c),
    parts = [track, rock, cars],
    at = { h: 0, floor: null, water: false };
  for (const p of parts) root.add(p.root);
  // The road paints the shadows of both cars itself (track.cast).
  cars.root.traverse((o) => (o.castShadow = false));
  const steps = parts.flatMap((p) => p.steps ?? []);
  return {
    root,
    cars,
    // Rocks the camera must not end up behind.
    walls: rock.root.children.filter((o) => o.isMesh && !o.isInstancedMesh && o.castShadow),
    track,
    // On wheels he is faster than on foot, and slides through the bends.
    fast: 2.1,
    grip: 3.2,
    stand(x, z, reach = 1e9) {
      at.h = road(x, z);
      for (const s of steps) {
        const h = s(x, z);
        if (h !== null && h > at.h && h <= reach) at.h = h;
      }
      return at;
    },
    // The track keeps him between its rails: hold(me) moves him back and bounces him off.
    blocks: parts.flatMap((p) => p.blocks ?? []),
    pads: [],
    homes: HOMES,
    start: START,
    water: -50,
    limit: track.limit ?? { x: 0, z: -12, r: 26 },
    update(dt, time, calm, me) {
      if (me) track.hold?.(me, dt);
      for (const p of parts) p.update(dt, time, calm, me);
    },
    quality: (level) => parts.forEach((p) => p.quality?.(level)),
    glow: (...a) => parts.forEach((p) => p.glow?.(...a)),
    face: (camera) => parts.forEach((p) => p.face?.(camera)),
  };
}
