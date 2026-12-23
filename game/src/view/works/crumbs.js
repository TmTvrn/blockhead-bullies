// Whatever was torn out of the ground keeps dropping bits of itself.
import { dist } from '../../core/math.js';
import { Swarm } from './batch.js';
import { rng, shapeOf } from './forge.js';

const MOST = 36;
const EACH = 6;
const NEAR = 60;
const EARTH = [0xff9c62, 0xc75845, 0x7d3145];

// `loose` are { x, y, z, r }: the middle of an underside, and how wide it is.
export function makeCrumbs(loose, paint) {
  const root = new Swarm(EARTH.map((c) => shapeOf((f) => {
    f.solid = true;
    f.box(c, 0, 0, 0, 1, 1, 1);
  })), MOST, paint, { cast: false, receive: false });
  const roll = rng(77);
  const bits = Array.from({ length: MOST }, () => ({ a: roll(), b: roll(), c: roll(), d: roll() }));
  return {
    root,
    update({ hero: h }, t) {
      root.begin();
      for (const l of loose) {
        if (dist(l, h) > NEAR) continue;
        for (let i = 0; i < EACH && root.n < MOST; i++) {
          const u = bits[root.n];
          const p = (t * (0.32 + 0.2 * u.c) + u.d) % 1;
          root.put(l.x + (u.a * 2 - 1) * l.r, l.y - 26 * p * p, l.z + (u.b * 2 - 1) * l.r, (0.12 + 0.2 * u.c) * (1 - p * p), t * 3 * u.b, t * 2 * u.a, 0, root.n % EARTH.length);
        }
      }
      root.end();
    },
  };
}
