// The gutter of the acid press, and the five overflow tubes over it.

import { pay } from '../../foes/kit.js';

// The gutter of the acid press, along the north wall behind the wheel. Full, nobody walks there. Dry, it is the short way past the wheel.
export function gutter(k) {
  const { L } = k;
  k.deck([60.4, 57.2, -158], 12.8, 2.7, { skin: 'gutter', depth: 0.7, cut: 0.05, leg: false });
  const acid = k.pool({
    name: 'gutter',
    x: 60.4,
    z: -158,
    w: 12.3,
    d: 2.2,
    y: 58.15,
    deep: 1.3,
    over: 1.2,
    bare: true,
    acid: true,
  });
  for (let i = 0; i < 8; i++) k.gem(65.6 - i * 1.15, 57.2, -158);
  k.sponge([55.4, 57.2, -158], [0.9], { kind: 'bale', dry: 0.8, spring: 7 });
  let dry = false;
  k.thing({
    view: 'gutter',
    at: { x: 60.4, y: 58, z: -158 },
    pool: acid,
    range: 80,
    tick() {
      if (!dry && L.flags.press === 'off') {
        dry = true;
        acid.to(57.0, 2.6);
        L.later(2.2, () => (acid.on = false));
      }
      this.dry = dry;
    },
  });
}

// Once the gutter is dry one can play on its five overflow tubes. All five: beads.
export function overflowTubes(k) {
  const { L } = k;
  const tubes = Array.from({ length: 5 }, (_, i) => ({ x: 64.6 - i * 1.6, z: -159.05, t: 9, on: false }));
  let paid = false;
  k.thing({
    view: 'tubes',
    at: { x: 61.4, y: 57.2, z: -159.05 },
    tubes,
    tick(_, dt) {
      for (const o of tubes) o.t += dt;
    },
  });
  tubes.forEach((o, i) =>
    k.thing({
      at: { x: o.x, y: 57.2, z: o.z },
      target: k.target({
        x: o.x,
        y: 57.4,
        z: o.z,
        r: 0.35,
        h: 1.5,
        kind: 'tube',
        hit() {
          o.t = 0;
          o.on = true;
          L.emit('chime', { x: o.x, y: 59, z: o.z, n: i });
          if (!paid && tubes.every((q) => q.on)) {
            paid = true;
            L.later(0.5, () => {
              L.emit('gong', { x: 61.4, y: 59, z: o.z });
              pay(L, { x: 61.4, y: 57.2, z: -157.8 }, 10);
            });
          }
        },
      }),
    }),
  );
}
