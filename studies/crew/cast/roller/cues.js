// Effects: what is seen and what jolts the moment something happens.
import { ARM } from './model.js';
import { BUMPS } from './path.js';
import { spot } from './trip.js';
const { cos, sin } = Math;
const emit = (him, n, o) => him.me.fx?.emit(n, o),
  at = (him, n, x, y, z, o = {}) => ({ on: him.J[n], x, y, z, ...o });
/** A place of his own space on the floor. */
export const here = ({ P }, x, z) => {
  const c = cos(P.ry),
    s = sin(P.ry);
  return { x: P.x + x * c + z * s, z: P.z - 1.5 - x * s + z * c };
};
const dust = (him, x, z, n = 5, r = 0.2, speed = 1.5) =>
    emit(him, 'puff', { on: him.me.root, ...here(him, x, z), y: 0.05, n, r, speed }),
  toot = (him, n = 2, r = 0.18, speed = 2.4) =>
    emit(him, 'puff', at(him, 'stack', 0, 3.0, 0, { kind: 'steam', n, r, speed, dir: [0, 1, 0] }));
// The empty fork (g: +1 left, -1 right) scrapes over the floor.
export const scrape = (him, g) =>
  emit(him, 'sparks', {
    on: him.me.root,
    ...here(him, 1.5 * g, 2.6 + him.P.dz + 1.5),
    y: 0.08,
    dir: [g * 0.5, 0.6, -0.8],
    n: 5,
    speed: 3.5,
  });
const ONCE = {
  dip: ({ G }) => {
    G.slop.v += 5;
    G.slop2.v += 3;
  },
  drawer: ({ G }) => {
    G.rx.v -= 0.5;
    G.slop.v -= 4;
  },
  back: (him) => {
    dust(him, -2, 0.6, 3);
    dust(him, 2, 0.6, 3);
  },
  rear: (him) => {
    toot(him, 5, 0.26, 4);
    dust(him, -2, 0.4, 5, 0.24);
    dust(him, 2, 0.4, 5, 0.24);
  },
  slam: (him) => {
    const { G } = him;
    emit(him, 'slam', { on: him.me.root, x: 0, y: 0.02, z: him.P.z + 2.9, r: 1.7, cracks: true, star: false });
    emit(him, 'puff', { on: him.me.root, x: 0, y: 0.06, z: him.P.z + 3, n: 9, r: 0.28, speed: 2.6 });
    G.cap.v += 6;
    G.lean.v += 3;
    G.nod.v += 5;
    G.slop.v += 6;
  },
  seat: (him) => {
    const { G } = him;
    emit(him, 'slam', { on: him.me.root, x: 0, y: 0.04, z: him.P.z, r: 1.5, cracks: false, star: false });
    G.lean.v += 5;
    G.nod.v -= 3;
  },
  sigh: (him) => toot(him, 4, 0.24, 1.2),
  clap: ({ G }) => {
    G.rx.v += 0.6;
  },
  plop: ({ G }) => {
    G.lean.v += 4;
    G.y.v -= 1.5;
  },
  knock1: (him) => {
    const { G } = him;
    G.lean.v += 2;
    emit(him, 'clink', at(him, 'stack', -0.4, 0.4, 0.2, { dir: [-1, 0.4, 0.4], r: 0.35 }));
    toot(him, 1, 0.14);
  },
  knock2: (him) => {
    emit(him, 'clink', at(him, 'stack', 0.4, 0.4, 0.2, { dir: [1, 0.4, 0.4], r: 0.35 }));
    toot(him, 1, 0.14);
  },
  knock3: (him) => toot(him, 1, 0.1, 1),
  whip: ({ G }) => {
    G.cap.v += 3;
    G.rz.v += 0.8;
  },
  chin: (him) => {
    const { G } = him;
    emit(him, 'clink', at(him, 'body', 0, 1.2, 3.1, { dir: [0, 0.4, 1], r: 0.55 }));
    G.nod.v -= 5;
    toot(him, 4, 0.24, 4);
  },
  pins: (him) => {
    const { G } = him;
    for (const s of [1, -1]) {
      emit(him, 'clink', { on: him.me.root, x: 2.3 * s, y: 1.15, z: 2.5, dir: [s, 0.2, 0.3], r: 0.6 });
      emit(him, 'sparks', { on: him.me.root, x: 2.2 * s, y: 1.15, z: 2.5, dir: [s, 0.6, 0], n: 12, speed: 5 });
    }
    G.hang.v += 3;
    G.hang2.v += 2;
    G.lean.v += 3;
  },
  stop: (him) => {
    const { G } = him;
    dust(him, -2, 1.0, 4);
    dust(him, 2, 1.0, 4);
    G.nod.v += 4;
  },
  clank: (him) => {
    const { G } = him;
    for (const s of [1, -1])
      emit(him, 'sparks', {
        on: him.me.root,
        x: 1.93 * s,
        y: 0.06,
        z: him.P.z + 2.6,
        dir: [0, 1, 0.5],
        n: 12,
        speed: 4,
      });
    emit(him, 'slam', { on: him.me.root, x: 0, y: 0.02, z: him.P.z + 2.6, r: 0.9, cracks: false, star: false });
    G.droop.v += 4;
    G.cap.v += 4;
  },
  hush: (him) => toot(him, 3, 0.2, 1.4),
  burst: (him) => {
    emit(him, 'blast', at(him, 'body', 0, 1.6, 1.6, { r: 1.6, colors: ['red', 'blue', 'yellow', 'brass'] }));
    emit(him, 'puff', at(him, 'body', 0, 1.6, 1.6, { kind: 'steam', n: 12, r: 0.5, speed: 4 }));
    emit(him, 'chips', at(him, 'body', 0, 1.6, 1.6, { n: 16, speed: 6, colors: ['red', 'blue', 'yellow'] }));
  },
};
export function hear(him, n) {
  const { G } = him;
  if (ONCE[n]) return ONCE[n](him);
  const k = n.replace(/-?\d+$|[LR]$/, ''),
    i = +(n.match(/\d+$/)?.[0] ?? 0);
  if (k === 'chuff') toot(him, 1, 0.13, 1.6);
  else if (k === 'toot' || k === 'ha') {
    toot(him, k === 'ha' ? 3 : 4, 0.2, 3.4);
    G.lean.v += (i % 2 ? 1 : -1) * 0.8;
  } else if (k === 'breath') toot(him, 1, 0.12, 1.2);
  else if (k === 'rev') {
    toot(him, 2, 0.2, 4);
    G.cap.v += 1;
  } else if (k === 'go') {
    for (const s of [2, -2]) dust(him, s, -0.6, 1, 0.2, 1);
  } else if (k === 'skid') {
    for (const s of [2, -2]) dust(him, s, 0.5, 2, 0.18);
  } else if (k === 'slap') {
    emit(him, 'puff', { on: him.me.root, ...here(him, 0, 4), y: 0.05, n: 4, r: 0.17, speed: 1.5 });
    G.nod.v += 1;
  } else if (k === 'slurp') {
    G.slop.v += i % 2 ? 2.5 : -2;
  } else if (k === 'snip') {
    emit(him, 'sparks', at(him, i % 2 ? 'ramL' : 'ramR', 0, 0.3, ARM, { dir: [0, 1, 0], n: 4, speed: 2.5 }));
  } else if (k === 'clang')
    emit(him, 'sparks', { on: him.me.root, x: -1.4, y: 0.06, z: 3.4, n: 8 - 2 * i, speed: 2.4 });
  else if (k === 'rain')
    emit(him, 'puff', { on: him.me.root, x: [0, 3, -3, 1][i], y: 0.05, z: [0, 1, 0, 4][i], n: 5, r: 0.2, speed: 1.2 });
  else if (k === 'squeeze') {
    G.rz.v += 0.5;
    toot(him, 2, 0.16);
  } else if (k === 'jerk') {
    toot(him, 2 + i, 0.2, 3);
    G.cap.v += 2 + 2 * i;
    for (const s of [2, -2]) dust(him, s, 0, 2 + i, 0.17);
  } else if (k === 'bump') {
    emit(him, 'puff', { on: him.me.root, ...here(him, 0, 4.2), y: 0.2, n: 5 + 2 * i, r: 0.2 + 0.04 * i, speed: 2 });
    G.nod.v += 3;
    G.cap.v += 2;
  } else if (k === 'mole') {
    const [x, z] = spot(BUMPS[i][0], BUMPS[i][1]);
    emit(him, 'puff', { on: him.me.root, x, y: 0.4, z, n: 3 + i, r: 0.16 + 0.03 * i, speed: 2 });
  } else if (k === 'mop') {
    emit(him, 'puff', { on: him.me.root, ...here(him, 0, 4), y: 0.05, n: 2, r: 0.14, speed: 1.2 });
    G.lean.v += i % 2 ? 2 : -2;
  } else if (k === 'tip') dust(him, n.endsWith('L') ? 2 : -2, 0, 3, 0.16);
}
