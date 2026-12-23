// What the bullies built: every solid of theirs, still, moving or flipping
// with a clap, and whatever holds the rest up in the air.
import * as T from 'three';
import { OURS } from './land.js';
import { makeSolid, makeTerrain, setSwap } from './terrain.js';

export function makeWorks({ course, finish, shade }) {
  const root = new T.Group();
  const theirs = course.solids.filter((s) => !OURS.has(s.skin) && !s.path && s.swap === undefined);
  root.add(makeTerrain(theirs, finish).root);
  const moving = (solid) => {
    const o = shade(makeSolid(solid, finish));
    root.add(o);
    return o;
  };
  const movers = course.solids.filter((s) => s.path).map(moving);
  const swaps = course.solids.filter((s) => s.swap !== undefined).map((s) => ({ root: moving(s), on: s.swap === 0 ? 1 : 0 }));
  return {
    root,
    update(stage, t, dt) {
      stage.movers.forEach((s, i) => movers[i].position.set(s.x, s.top, s.z));
      const age = stage.time - (stage.flipped ?? -9);
      stage.swaps.forEach((s, i) => {
        const w = swaps[i];
        w.on += ((s.on ? 1 : 0) - w.on) * Math.min(1, dt * 26);
        setSwap(w.root, w.on, s.on && age < 0.3 ? 1 - age / 0.3 : 0);
      });
    },
  };
}
