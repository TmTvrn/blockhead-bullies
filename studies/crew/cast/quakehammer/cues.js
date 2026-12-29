// What happens when: dust, sparks, a flash of a swing, and what it does to his springs. A clip names it, it is heard once, when it begins.
import { cos, sides, sin } from '../../../../game/src/actors/kit/curves.js';
import { BASKET, BEDZ, ROW } from './garden.js';
import { BOTTOM, CHIN, FOOTX, MID } from './model.js';
import { V } from './numbers.js';
// Only for the length of one call.
const v = V();

// ---- what is heard and seen the moment something happens
const emit = ({ me }, n, o) => me.fx?.emit(n, o),
  at = ({ J }, n, x, y, z, o = {}) => ({ on: J[n], x, y, z, ...o }),
  ground = ({ J }, x, z, o) => ({ on: J.all, x, y: 0.04, z, ...o }),
  STEEL = ['#c9ced6', '#d8b98a'],
  SOIL = ['#7a4e2a', '#5e3a1f', '#93643a'],
  inGarden = (x, y, z, o) => ({ x, y, z, ...o }),
  // Under his chin, into v.
  under = ({ J, P }) =>
    v
      .set(0, P.bare ? -CHIN : -BOTTOM, MID)
      .applyQuaternion(J.head.quaternion)
      .add(J.head.position);
function stampDust(him, i, n = 4) {
  const { P } = him;
  emit(him, 'puff', ground(him, sides[i] * FOOTX + P['x' + i], P['z' + i] + 0.2, { n, r: 0.2, speed: 1.3 }));
}
function bothBoots(him, n) {
  stampDust(him, 0, n);
  stampDust(him, 1, n);
}
function clack(him, i, n) {
  emit(him, 'sparks', at(him, 'neck', 0.8, 0.3, 0.55, { dir: [0.8, 0.3, 0.2], n, speed: 2.4 }));
  him.G.hr.v += (i % 2 ? 1 : -1) * 0.9;
}
function knock(him) {
  const { G } = him;
  under(him);
  emit(him, 'puff', ground(him, v.x, v.z + 1.4, { n: 2, r: 0.12, speed: 1 }));
  G.slab.v += 1.2;
  G.wedge.v += 0.6;
}
const EFFECT = {
  over({ G }) {
    G.wy.v -= 1.5;
  },
  whirr: (him) => emit(him, 'sparks', at(him, 'neck', 0, 0.8, 0.6, { dir: [0, 1, -0.5], n: 8, speed: 3 })),
  whip: (him) =>
    emit(him, 'slash', {
      on: him.J.all,
      x: 0,
      y: 2.6,
      z: -0.3,
      axis: [1, 0, 0],
      dir: [0, 1, 0.35],
      r: 4.2,
      sweep: 2.4,
      wide: 0.34,
      life: 0.26,
      color: 'cream',
    }),
  slam(him) {
    const { G } = him;
    under(him);
    emit(him, 'slam', ground(him, v.x, v.z, { r: 2.7, cracks: false, star: false }));
    emit(him, 'puff', ground(him, v.x, v.z + 0.5, { n: 12, r: 0.36, speed: 3.4 }));
    emit(him, 'sparks', ground(him, v.x, v.z + 0.8, { n: 22, speed: 6.5, spread: 1 }));
    emit(him, 'chips', ground(him, v.x, v.z + 0.8, { n: 7, speed: 4.5, colors: STEEL }));
    G.slab.v += 3;
    G.wedge.v += 1.6;
  },
  drop(him) {
    bothBoots(him, 6);
  },
  tock(him) {
    emit(him, 'clink', at(him, 'footL', 0, 0.9, 1.3, { dir: [0, 1, 0.3], r: 0.8 }));
    him.G.slab.v += 3;
  },
  ding({ G }) {
    G.slab.v += 2;
    G.wedge.v += 1;
  },
  scrape(him) {
    under(him);
    emit(him, 'puff', ground(him, v.x, v.z, { n: 3, r: 0.18 }));
  },
  heave(him) {
    bothBoots(him, 6);
  },
  halt(him) {
    bothBoots(him, 7);
    him.G.rx.v += 1.5;
  },
  unlatch(him) {
    emit(him, 'clink', { on: him.J.all, x: 2.3, y: 1.1, z: 4.1, dir: [1, 0.4, 0.4], r: 0.8 });
    emit(him, 'sparks', { on: him.J.all, x: 2.3, y: 1.1, z: 4.1, dir: [1, 0.6, 0], n: 14, speed: 5 });
  },
  corner(him) {
    emit(him, 'slam', ground(him, 1.9, 4.2, { r: 1.2, cracks: false, star: false }));
    emit(him, 'sparks', ground(him, 1.9, 4.2, { n: 14, speed: 5 }));
    emit(him, 'puff', ground(him, 1.9, 4.2, { n: 5, r: 0.24, speed: 2 }));
    him.G.skew.v += 2.5;
  },
  off(him) {
    emit(him, 'clink', { on: him.J.all, x: -2.3, y: 1.1, z: 4.1, dir: [-1, 0.4, 0.4], r: 0.8 });
    him.G.wy.v += 4;
  },
  thump(him) {
    emit(him, 'slam', ground(him, -4.6, 0.8, { r: 1.7, cracks: false, star: false }));
    emit(him, 'puff', ground(him, -4.6, 0.8, { n: 11, r: 0.32, speed: 2 }));
  },
  clank: (him) => emit(him, 'puff', ground(him, -4.6, 0.8, { n: 4, r: 0.2 })),
  tonk(him) {
    under(him);
    emit(him, 'clink', ground(him, v.x, v.z + 1.5, { dir: [0, 1, 0], r: 0.4 }));
    emit(him, 'puff', ground(him, v.x, v.z + 1.2, { n: 2, r: 0.12, speed: 0.8 }));
  },
  sat: (him) => emit(him, 'puff', ground(him, 0, -0.6, { n: 6, r: 0.22, speed: 1.4 })),
  fold: (him) => emit(him, 'puff', ground(him, 0, 3, { n: 3, r: 0.16, speed: 1 })),
  burst(him) {
    emit(him, 'blast', at(him, 'body', 0, 1.8, 0.8, { r: 1.8, colors: ['red', 'blue', 'yellow', 'steel'] }));
    emit(him, 'puff', at(him, 'body', 0, 1.8, 0.8, { n: 12, r: 0.5, speed: 4 }));
    emit(him, 'chips', at(him, 'body', 0, 2, 0.8, { n: 16, speed: 6, colors: ['red', 'blue', '#c9ced6'] }));
  },
  rain1: (him) => emit(him, 'puff', ground(him, 1.5, 1.5, { n: 6, r: 0.2, speed: 1.2 })),
  rain2(him) {
    emit(him, 'puff', ground(him, -3.7, 0.6, { n: 8, r: 0.26, speed: 1.6 }));
  },
  // ---- names with a figure: which one
  ratchet: (him, i) => clack(him, i, 6),
  click: (him, i) => clack(him, i, 2),
  step: (him, i) => stampDust(him, i, 3),
  stamp: (him, i) => stampDust(him, i, 3),
  tread: (him) => bothBoots(him, 2),
  hop: (him) => bothBoots(him, 2),
  thud(him) {
    const { G } = him;
    under(him);
    for (const side of [-1.5, 1.5]) emit(him, 'puff', ground(him, v.x + side, v.z, { n: 4, r: 0.22, speed: 1.8 }));
    G.slab.v += 1.6;
    G.wedge.v += 0.8;
  },
  tap: knock,
  note: knock,
  // ---- in the garden: soil that flies, and the one real knock
  pat(him) {
    under(him);
    for (const side of [-1.8, 1.8]) emit(him, 'puff', ground(him, v.x + side, v.z + 0.6, { n: 3, r: 0.18, speed: 1 }));
    him.G.slab.v += 0.8;
  },
  pop: (him, i) =>
    emit(him, 'chips', inGarden(ROW[i], 0.3, BEDZ, { n: 8, speed: 3.6, colors: SOIL, on: him.J.garden })),
  plop: (him) =>
    emit(him, 'puff', inGarden(BASKET[0], 0.9, BASKET[1], { n: 3, r: 0.13, speed: 0.8, on: him.J.garden })),
  bite: (him) =>
    emit(him, 'chips', inGarden(3.95, 1.0, 3.6, { n: 4, speed: 2, colors: ['#ff8a1f', '#e8680c'], on: him.J.garden })),
  jolt(him) {
    const { G } = him;
    under(him);
    emit(him, 'slam', ground(him, v.x, v.z, { r: 1.9, cracks: false, star: false }));
    emit(him, 'puff', ground(him, v.x, v.z + 0.5, { n: 9, r: 0.26, speed: 2.4 }));
    G.slab.v += 2.4;
    G.wedge.v += 1.2;
  },
  swing(him) {
    const a = him.P.turn;
    emit(him, 'slash', {
      on: him.me.root,
      x: 0,
      y: 3.0,
      z: 0,
      axis: [0, 1, 0],
      dir: [sin(a), 0, cos(a)],
      r: 4.6,
      sweep: 2.4,
      wide: 0.3,
      life: 0.24,
      color: 'cream',
    });
    emit(him, 'puff', ground(him, 0, 0.6, { n: 2, r: 0.16 }));
  },
  slap(him) {
    under(him);
    emit(him, 'puff', ground(him, v.x, v.z + 1.2, { n: 7, r: 0.26, speed: 2 }));
    emit(him, 'sparks', ground(him, v.x, v.z + 1.4, { n: 8, speed: 3.5 }));
    him.G.slab.v += 2;
  },
  rub: (him) => emit(him, 'sparks', at(him, 'arm2', 0, -0.9, 0.5, { dir: [0, 0.5, 1], n: 3, speed: 1.6 })),
};
export function hear(him, name) {
  const at = name.search(/\d/);
  (EFFECT[name] ?? EFFECT[name.slice(0, at)])(him, +name[at]);
}
