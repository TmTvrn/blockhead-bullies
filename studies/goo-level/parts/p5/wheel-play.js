// The wheel that carries him over the top to the dam.

import { HUB } from './places.js';

const { sin, cos, PI, min } = Math;

const ARM = 5.5;

// Five pans that always hang level. Up on the east side, over the top, down at the dam.
export function addWheel(k, west) {
  const { L } = k;
  const pans = Array.from({ length: 5 }, () =>
    k.deck([HUB[0], 57, HUB[2]], 2.8, 3, { skin: 'scoop', move: true, depth: 0.45 }),
  );
  k.thing({
    view: 'wheel',
    at: { x: HUB[0], y: HUB[1], z: HUB[2] },
    a: 0,
    v: 0.42,
    pans,
    arm: ARM,
    west,
    before(_, dt) {
      const flow = pans.includes(L.s.hero.floor) ? 0.62 : 0.42;
      this.v += (flow - this.v) * min(1, dt * 1.2);
      this.a += this.v * dt;
      pans.forEach((s, i) => {
        const u = this.a + (i * 2 * PI) / 5;
        const px = s.x;
        const py = s.top;
        s.x = HUB[0] + ARM * sin(-u + PI);
        s.top = HUB[1] + ARM * cos(-u + PI) + 0.25;
        k.moved(s, px, py, s.z, dt);
      });
    },
  });
  return pans;
}
