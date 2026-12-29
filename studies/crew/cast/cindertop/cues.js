// What is heard and seen the moment something happens. The clips say when (cue in pose.js).
import { PI, cos, sides, sin } from '../../../../game/src/actors/kit/curves.js';
import { BLADES, PIN, RIM } from './model.js';
import { HEAP, KID } from './numbers.js';
import { left, noBlade, off } from './pose.js';
const { hypot } = Math;

// ---- what is heard and seen the moment something happens
const emit = ({ me }, n, o) => me.fx?.emit(n, o);
const dust = (him, x = him.P.x, z = him.P.z, n = 4, r = 0.18) =>
  emit(him, 'puff', { on: him.me.root, x, y: 0.05, z, n, r, speed: 1.4 });
const spark = (him, x, y, z, dir, n = 8, speed = 4) => emit(him, 'sparks', { on: him.me.root, x, y, z, dir, n, speed });
const touch = ({ P }) => {
  const l = hypot(P.lx, P.lz) || 1;
  return [P.x + (P.lx / l) * 3.0, P.z + (P.lz / l) * 3.0, P.lx / l, P.lz / l];
};
const atSeam = (him, n, speed) =>
  emit(him, 'sparks', { on: him.J.skirt, x: 0, y: 0.1, z: RIM + 0.1, dir: [0, 0.6, 1], n, speed });
// An arc in the plane of his skirt, `mid` = the direction of its middle.
const slash = (him, mid, r, sweep, wide, life) =>
  emit(him, 'slash', {
    on: him.J.body,
    x: 0,
    y: -0.42,
    z: 0,
    axis: [0, 1, 0],
    dir: [sin(mid), 0, cos(mid)],
    r,
    sweep,
    wide,
    life,
    color: 'cream',
  });
const DO = {
  click: (him) => {
    const { G } = him;
    spark(him, 0, 0.2, -0.4, [0, 0.6, -1], 3, 2);
    G.drop.v += 0.8;
  },
  clack: (him) => {
    const { P, me, G } = him;
    spark(him, P.x, 0.05, P.z, [0, 0.5, 1], 9, 4);
    emit(him, 'slam', { on: me.root, x: P.x, y: 0.02, z: P.z, r: 0.7, cracks: false, star: false });
    G.drop.v += 2.5;
    for (const k of 'ABC') G[k].v += 3;
  },
  go: (him) => {
    spark(him, 0, 0.05, 0, [0, 1, 0], 16, 6);
    dust(him, 0, 0, 8, 0.26);
  },
  hop: (him) => {
    const { P } = him;
    spark(him, P.x, 0.05, P.z, [1, 0.3, 0], 8, 4);
  },
  clang: (him) => {
    const { me, G } = him,
      [x, z, a, b] = touch(him);
    emit(him, 'slam', { on: me.root, x, y: 0.02, z, r: 1.2, cracks: true, star: false });
    spark(him, x, 0.05, z, [a, 0.6, b], 14, 6);
    dust(him, x, z, 7, 0.24);
    G.drop.v += 3;
    G.key.v += 14;
  },
  there: (him) => {
    const { J } = him;
    emit(him, 'clink', { on: J.footL, x: 0, y: 0.2, z: 1.0, dir: [0, 0, 1], r: 0.4 });
  },
  land: (him) => {
    const { G } = him;
    dust(him, 0.9, 0.2);
    dust(him, -0.9, 0.2);
    G.drop.v += 2;
    G.y.v -= 1.5;
  },
  caught: (him) => {
    const { G } = him;
    dust(him, 1.75, 0.2, 4, 0.16);
    G.drop.v += 2.5;
    G.key.v += 7;
  },
  home: (him) => dust(him, 0.8, 0.2, 2, 0.12),
  pin: (him) => {
    const { P, J, G } = him,
      e = P.part === 'bladeB' ? -1 : 1;
    if (P.part === 'buckle') atSeam(him, 16, 6);
    else
      emit(him, 'sparks', {
        on: e > 0 ? J.halfL : J.halfR,
        x: e * sin(PI / 3) * PIN,
        y: 0.3,
        z: cos(PI / 3) * PIN,
        dir: [e, 1, 0.5],
        n: 16,
        speed: 6,
      });
    G.key.v += 10;
  },
  buckle: (him) => {
    const { J, G } = him;
    emit(him, 'sparks', { on: J.body, x: 0, y: 0, z: 2.5, dir: [0, 0.6, 1], n: 22, speed: 7 });
    for (const e of [-1, 1])
      emit(him, 'chips', {
        on: J.body,
        x: e * 1.5,
        y: 0,
        z: 2,
        dir: [e, 0.8, 0.4],
        n: 6,
        speed: 5,
        colors: ['red', 'blue', 'brass'],
      });
    dust(him, 0, 0, 7, 0.22);
    G.key.v -= 16;
  },
  edge: (him) => {
    const { me, P } = him;
    emit(him, 'slam', { on: me.root, x: P.x - 3.1, y: 0.02, z: 0, r: 1.1, cracks: true, star: false });
    dust(him, P.x - 3.1, 0.6, 8, 0.24);
  },
  cheek: (him) => {
    const { P, G } = him;
    dust(him, P.x - 4, 1.4, 6, 0.24);
    G.key.v += 12;
  },
  leg: (him) => dust(him, him.P.x - 1, 0.5, 3, 0.14),
  thud: (him) => dust(him, 0, 0, 6, 0.22),
  snag: (him) => {
    const { G } = him;
    G.drop.v += 2;
    dust(him, HEAP.x, HEAP.z, 4, 0.16);
  },
  knot: (him) => {
    dust(him, HEAP.x, HEAP.z, 5, 0.18);
  },
  ring: (him) => {
    for (let i = 0; i < 8; i++) dust(him, 2.7 * sin(i * 0.785), 2.7 * cos(i * 0.785), 1, 0.18);
  },
  heap: (him) => dust(him, HEAP.x, HEAP.z, 8, 0.24),
  burst: (him) => {
    const { me } = him;
    emit(him, 'blast', { on: me.root, x: 0, y: 2.8, z: 0, r: 1.5, colors: ['red', 'blue', 'yellow', 'steel'] });
    dust(him, 0, 0, 10, 0.32);
  },
  topple: (him) => spark(him, 2.3, 0.05, 2.4, [1, 0.5, 0], 5, 2),
  notch: (him) => {
    const { G, P } = him;
    spark(him, sin(P.spin) * 1.5, 2.6, 1.5, [0, 1, 1], 5, 2.5);
    G.drop.v += 1.5;
    G.key.v += 5;
    for (const b of 'ABC') G[b].v += 2;
  },
  trail: (him, i) => {
    const { P } = him;
    spark(him, P.x, 0.05, P.z, [cos(i * 2), 0.35, sin(i * 2)], 4, 3);
    if (i % 3 === 0) dust(him, P.x, P.z, 1, 0.14);
  },
  grind: (him) => {
    const [x, z, u, w] = touch(him);
    spark(him, x, 0.05, z, [-w, 0.4, u], 5, 3.5);
  },
  wob: (him) => {
    const { P } = him;
    dust(him, P.x, P.z, 1, 0.12);
  },
  seam: (him) => {
    const { G } = him;
    if (off(him, 'buckle')) {
      atSeam(him, 6, 3);
      G.drop.v += 1;
    }
  },
  lump: (him) => {
    const { P, G, me } = him;
    emit(him, 'slam', { on: me.root, x: P.x, y: 0.02, z: P.z, r: 0.42, cracks: false, star: false });
    G.drop.v += 1.5;
    G.key.v += 4;
  },
  swish: (him) => {
    const { P } = him,
      blades = left(him);
    // With all three it is one long arc and its echo; else an arc begins at each blade that is there.
    if (blades.length < 3) for (const b of blades) slash(him, P.spin + BLADES[b] + 0.95, 1.66, 1.9, 0.05, 0.24);
    else {
      slash(him, 0.3, 1.66, 2.3, 0.05, 0.24);
      slash(him, -0.5, 1.56, 1.5, 0.02, 0.2);
    }
    dust(him, P.x, P.z, 4, 0.18);
  },
  slip: (him) => {
    const { G } = him;
    G.A.v -= 3;
    G.B.v += 2;
    G.key.v += 6;
    G.drop.v += 0.8;
  },
  thump: (him, i) => {
    const { P, G, me } = him;
    emit(him, 'slam', { on: me.root, x: P.x, y: 0.02, z: P.z, r: 0.5 + 0.08 * i, cracks: i > 2, star: false });
    G.drop.v += 2;
    G.key.v += 6;
  },
  clap: (him, i) => {
    const { G, J } = him;
    for (const b of 'ABC') G[b].v += 1.5;
    const e = !noBlade(him, 'A') ? 1 : !noBlade(him, 'B') ? -1 : 0;
    if (i % 2 && e) emit(him, 'sparks', { on: J.skirt, x: 2.6 * e, y: 0, z: 1, dir: [e, 0.6, 0.3], n: 3, speed: 2.5 });
  },
  tap: (him, i) => {
    const { P, me } = him;
    if (i % 2) emit(him, 'puff', { on: me.root, x: P.x, y: 0.04, z: P.z - 0.3, n: 1, r: 0.1, speed: 0.6 });
  },
  stamp: (him, i) => {
    const { G } = him;
    dust(him, sides[i % 2] * 0.8, 0.3, 4, 0.18);
    G.drop.v += 1.5;
  },
  shut: (him, i) => {
    const { G } = him;
    spark(him, 0, 4.2, 3.2, [0, 1, 0.6], i ? 6 : 12, i ? 3 : 4.5);
    G.key.v += i ? 6 : 12;
    G.C.v += 5;
  },
  laid: (him) => {
    const { G } = him;
    for (const e of sides) dust(him, e * 2.4, 3.6, 3, 0.16);
    G.key.v += 5;
  },
  patter: (him) => {
    dust(him, KID.x, KID.z, 2, 0.1);
  },
  rain: (him, i) => {
    dust(him, 3 * sin(i * 2.4), 2.6 * cos(i * 2.1), 5, 0.2);
  },
};
DO.step = DO.tap;
// A cue may carry a number: 'notch2' is the third notch.
export function hear(him, name) {
  const [, what, i] = name.match(/^(.*?)(\d*)$/);
  DO[what]?.(him, +i);
}
