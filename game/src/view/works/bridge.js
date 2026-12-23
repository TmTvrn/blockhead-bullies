// A bridge that comes down from the sky, a step at a time, each on a lifter of
// its own. Until somebody has earned it, it waits up there where he can see it.
import * as T from 'three';
import { crew, deck } from './decks.js';
import { Forge } from './forge.js';
import { blades, lifter, links } from './iron.js';
import { ironPaint } from './ironPaint.js';

const { min, max, cos, exp } = Math;
const HIGH = 17;
const HANG = 8.5;
const LATE = 0.13;
const FALL = 0.55;

export function bridgeView(data, ctx) {
  const root = new T.Group();
  const steel = ironPaint({ floors: true });
  const wheel = new Forge(128);
  blades(wheel);
  const blade = wheel.geometry({ floors: true });
  let steps = [];
  const build = (s) => {
    const f = new Forge(1024);
    f.solid = true;
    deck(f, s);
    f.solid = false;
    const x = max(...s.poly.map((p) => p[0])) - 0.35;
    const z = max(...s.poly.map((p) => p[1])) - 0.35;
    for (const a of [-1, 1]) for (const b of [-1, 1]) links(f, [a * x, -0.2, b * z], [a * 0.5, HANG, b * 0.5], 0.8);
    const hubs = lifter(f, 0, HANG + 0.9, 0, 0.3, 0.8);
    const g = new T.Group();
    g.add(f.mesh(steel, { floors: true }));
    const fans = hubs.map((h) => {
      const m = new T.Mesh(blade, steel);
      m.position.set(...h);
      m.scale.setScalar(0.8);
      g.add(m);
      return m;
    });
    root.add(g);
    return { g, fans };
  };
  return {
    root,
    far: 150,
    bind(thing) {
      root.rotation.y = 0;
      root.position.set(0, 0, 0);
      for (const s of steps) root.remove(s.g);
      steps = thing.solids.filter((s) => crew[s.skin]).map(build);
    },
    update(thing, t) {
      root.position.set(0, 0, 0);
      steps.forEach(({ g, fans }, i) => {
        const s = thing.solids[i];
        const u = (thing.down ? thing.age : 0) - i * LATE;
        const k = u <= 0 ? 0 : min(1, u / FALL);
        // Down with a thump and one small bounce that never leaves the boots.
        const sink = u > FALL ? -0.22 * exp(-7 * (u - FALL)) * cos((u - FALL) * 22) : 0;
        const idle = k ? 0 : (ctx.reduce ? 0.1 : 0.5) * cos(t * 0.8 + i * 1.7);
        g.position.set(s.x, s.top + HIGH * (1 - k * k) + sink + idle, s.z);
        fans.forEach((m, j) => { m.rotation.y = t * (ctx.reduce ? 2 : 9) * (j % 2 ? 1 : -1); });
      });
    },
  };
}
