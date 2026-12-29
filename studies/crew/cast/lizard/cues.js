// Effects: what is seen and what jolts the moment something happens.
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { SPOT } from './numbers.js';
import { WELL } from './props.js';

const emit = (him, n, o) => him.me.fx?.emit(n, o);
const at = (him, n, x, y, z, o = {}) => ({ on: him.J[n], x, y, z, ...o });
const low = (him, x, z, o = {}) => ({ on: him.me.root, x, y: 0.05, z, ...o });
const dust = (him, x, z, n = 5, r = 0.2) => emit(him, 'puff', low(him, x, z, { n, r, speed: 1.6 }));
const ONCE = {
  ping: ({ G }) => {
    G.tw.v -= 6;
  },
  freeze: ({ G }) => {
    G.tw.v -= 5;
    G.tn.v += 4;
  },
  fire: (him) => {
    for (const i of sides)
      emit(
        him,
        'puff',
        at(him, 'head', i * 1.0, -0.75, 1.7, { kind: 'steam', n: 2, r: 0.2, speed: 6, dir: [i * 0.7, -0.35, 1] }),
      );
  },
  crack: (him) => {
    const { P, J } = him;
    emit(him, 'slash', {
      on: J.body,
      x: 0,
      y: 1.4,
      z: -2.4,
      axis: [1, 0, 0],
      dir: [0, 1, -0.4],
      r: 1.3,
      sweep: -2.2,
      color: 'cream',
    });
    emit(him, 'sparks', { on: J.body, x: 0, y: 0.3, z: -1.6, dir: [0, 1, -0.5], n: 14, speed: 5 });
    dust(him, 0, P.z - 1, 6, 0.22);
  },
  slap: (him) => {
    const { G } = him;
    emit(him, 'slam', low(him, 0, SPOT, { r: 0.85, cracks: false, star: true }));
    dust(him, 0, SPOT, 9, 0.24);
    G.hx.v += 3;
  },
  whirr: (him) => {
    emit(him, 'sparks', at(him, 'drum', 0, 0.5, 0.2, { dir: [0, 0.6, 1], n: 14, speed: 3 }));
  },
  chin: (him) => {
    const { J, G } = him;
    emit(him, 'clink', { on: J.plug, x: 0, y: 0, z: 0, dir: [0, 1, 0], r: 0.6 });
    dust(him, 0, SPOT, 6, 0.2);
    G.tn.v += 2;
  },
  letgo: (him) => {
    dust(him, 0, SPOT, 5, 0.18);
  },
  seat: (him) => {
    const { P, G } = him;
    dust(him, 0, P.z - 0.4, 10, 0.28);
    emit(him, 'slam', low(him, 0, P.z - 0.4, { r: 1.1, cracks: false, star: false }));
    G.tw.v -= 7;
    G.hx.v += 4;
  },
  face: (him) => {
    const { G } = him;
    emit(him, 'clink', at(him, 'head', 0.42, 1.62, 1.8, { dir: [0, 0, 1], r: 0.6 }));
    G.tw.v -= 8;
  },
  plop: (him) => {
    const { J, G } = him;
    emit(him, 'puff', { on: J.plug, x: 0, y: 0, z: 1.2, n: 4, kind: 'steam', r: 0.16, speed: 1.6, dir: [0, 0, 1] });
    G.tw.v += 5;
  },
  dock: ({ G }) => {
    G.cup.v -= 9;
    G.hx.v += 2;
  },
  drop: ({ G }) => {
    G.cup.v += 7;
    G.swing.v += 5;
  },
  pin: (him) => {
    emit(him, 'clink', at(him, 'head', 1.5, -0.44, 1, { dir: [1, 0.2, 0.4], r: 0.7 }));
    emit(him, 'sparks', at(him, 'head', 1.3, -0.44, 1, { dir: [1, 0.5, 0], n: 14, speed: 5 }));
  },
  drumdrop: ({ G }) => {
    G.hx.v -= 3;
  },
  sproing: (him) => {
    const { J, G } = him;
    emit(him, 'sparks', { on: J.body, x: 0, y: 0.3, z: -1.6, dir: [0, 1, -0.5], n: 18, speed: 6 });
    emit(him, 'puff', { on: J.body, x: 0, y: 0.3, z: -1.6, n: 5, r: 0.24, speed: 2 });
    G.hx.v += 5;
  },
  flop: (him) => {
    dust(him, 0, -4.5, 8, 0.24);
  },
  tipslap: (him) => {
    const { J, G } = him,
      { x, z } = J.tip.position;
    dust(him, x, z, 8, 0.22);
    G.hx.v += 2;
  },
  fold: (him) => dust(him, 0, 1.4, 3, 0.15),
  grip: ({ G }) => {
    G.cup.v -= 4;
  },
  in: (him) => {
    const { G } = him;
    emit(him, 'puff', low(him, WELL.x, WELL.z, { y: 1.4, n: 5, r: 0.16, speed: 1.4, dir: [0, 1, 0] }));
    G.hx.v -= 3;
  },
  burst: (him) => {
    emit(him, 'blast', at(him, 'body', 0, 0.8, 0.2, { r: 1.5, colors: ['red', 'blue', 'yellow', 'brass'] }));
    emit(him, 'puff', at(him, 'body', 0, 0.8, 0.2, { n: 12, r: 0.45, speed: 4 }));
    emit(him, 'chips', at(him, 'body', 0, 1.2, 0.5, { n: 16, speed: 6, colors: ['red', 'blue', 'yellow'] }));
  },
  rain1: (him) => dust(him, 1.6, 1.6, 7),
  rain2: (him) => dust(him, -2.2, 1, 7),
  rain3: (him) => dust(him, 1.4, -2.6, 7),
};
export function hear(him, n) {
  const { P, J, G, me } = him;
  if (ONCE[n]) return ONCE[n](him);
  const k = n.replace(/\d+[ab]?$|[ab]$/, ''),
    i = +(n.match(/\d+/)?.[0] ?? 0);
  if (k === 'click') {
    G.tw.v -= 2.5;
    emit(him, 'sparks', { on: J.body, x: 0, y: 0.4, z: -1.5, dir: [0, 1, -0.3], n: 3, speed: 2 });
  } else if (k === 'stamp') dust(him, sides[i % 2], P['z' + (i % 2)] + 0.4, 4, 0.16);
  else if (k === 'step') {
    G.cup.v -= 1.5;
    G.tw.v += 1.2;
    dust(him, P.x, P.z + 0.5, 1, 0.1);
  } else if (k === 'tug') {
    G.tw.v -= 1.2;
    emit(him, 'sparks', at(him, 'drum', 0, 0.5, 0.2, { dir: [0, 1, 0.4], n: 6, speed: 2.5 }));
  } else if (k === 'skid') {
    for (const j of [0, 1]) emit(him, 'puff', low(him, sides[j], P['z' + j] - 0.3, { n: 2, r: 0.2, speed: 1.4 }));
  } else if (k === 'coil') {
    const w = [3, 5, 6, 9, 5, 3][i];
    dust(him, 0, -0.4, w, 0.22);
    if (i === 3) emit(him, 'slam', low(him, 0, -0.4, { r: 1.5, cracks: true, star: false }));
    G.hx.v += w;
  } else if (k === 'jump') {
    if (i === 2) {
      emit(him, 'slash', {
        on: me.root,
        x: 0,
        y: 3,
        z: -0.6,
        axis: [0, 0, 1],
        dir: [1, 0, 0],
        r: 1.5,
        sweep: 2,
        color: 'cream',
      });
      dust(him, 0, -0.4, 10, 0.26);
    }
  } else if (k === 'tap') emit(him, 'sparks', { on: J.tip, x: 0, y: 0.7, z: 0, n: 3, speed: 1.4 });
  else if (k === 'clang') {
    emit(him, 'sparks', { on: J.drum, x: 0, y: -0.5, z: 0, n: 9 - 2 * i, speed: 3 });
    dust(him, 0, 2.6, 4, 0.18);
  } else if (k === 'slip' || k === 'pop') {
    G.cup.v += 6;
    if (k === 'slip')
      emit(him, 'puff', at(him, 'head', 0, -0.44, 2.6, { kind: 'steam', n: 2, r: 0.14, speed: 2, dir: [0, 0, 1] }));
  }
}
