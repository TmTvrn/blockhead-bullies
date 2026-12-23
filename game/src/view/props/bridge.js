// A bridge that comes down from the sky, a step at a time, each on a lifter of
// its own. Until somebody has earned it, it waits up there where he can see it.
import * as T from 'three';
import { crew, deck } from '../works/decks.js';
import { meshOf } from '../works/forge.js';
import { lifter, links } from '../works/iron.js';
import { ironPaint } from '../works/ironPaint.js';
import { makeRotors } from '../works/turning.js';

const { min, max, cos, exp } = Math;
const HIGH = 17;
const HANG = 8.5;
const LATE = 0.13;
const FALL = 0.55;

export function bridgeView(data, ctx) {
  const root = new T.Group();
  const steel = ironPaint();
  let steps = [];
  let fans = null;
  const build = (s) => {
    let hubs;
    const mesh = meshOf((f) => {
      f.solid = true;
      deck(f, s);
      f.solid = false;
      const x = max(...s.poly.map((p) => p[0])) - 0.35;
      const z = max(...s.poly.map((p) => p[1])) - 0.35;
      for (const a of [-1, 1]) for (const b of [-1, 1]) links(f, [a * x, -0.2, b * z], [a * 0.5, HANG, b * 0.5], 0.8);
      hubs = lifter(f, 0, HANG + 0.9, 0, 0.3, 0.8);
    }, steel);
    root.add(mesh);
    return { mesh, hubs };
  };
  return {
    root,
    far: 150,
    bind(thing) {
      root.rotation.y = 0;
      root.position.set(0, 0, 0);
      if (steps.length) return;
      steps = thing.solids.filter((s) => crew[s.skin]).map(build);
      fans = makeRotors(steps.length * 4, ironPaint(), { cast: false });
      root.add(fans);
    },
    update(thing, t) {
      root.position.set(0, 0, 0);
      fans.begin();
      steps.forEach(({ mesh, hubs }, i) => {
        const s = thing.solids[i];
        const u = (thing.down ? thing.age : 0) - i * LATE;
        const k = u <= 0 ? 0 : min(1, u / FALL);
        // Down with a thump and one small bounce that never leaves the boots.
        const sink = u > FALL ? -0.22 * exp(-7 * (u - FALL)) * cos((u - FALL) * 22) : 0;
        const idle = k ? 0 : (ctx.reduce ? 0.1 : 0.5) * cos(t * 0.8 + i * 1.7);
        const y = s.top + HIGH * (1 - k * k) + sink + idle;
        mesh.position.set(s.x, y, s.z);
        hubs.forEach((o, j) => fans.put(s.x + o.x, y + o.y, s.z + o.z, 0.8, t * (ctx.reduce ? 2 : 9) * (j % 2 ? 1 : -1)));
      });
      fans.end();
    },
  };
}
