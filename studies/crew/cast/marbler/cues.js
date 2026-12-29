// Effects: what is seen and what jolts the moment something happens.
import { a1, head } from './balls.js';
import { LIE } from './clips-bare.js';
import { TOP, side } from './model.js';
import { FAN } from './numbers.js';
const { cos } = Math;

const emit = (him, n, o) => him.me.fx?.emit(n, o);
const at = (him, n, x, y, z, o = {}) => ({ on: him.J[n], x, y, z, ...o });
const dust = (him, x, z, n = 5, r = 0.2) => emit(him, 'puff', { on: him.me.root, x, y: 0.05, z, n, r, speed: 1.5 });
const ONCE = {
  thud: (him) => {
    const { G } = him;
    emit(him, 'puff', at(him, 'tube', 0, TOP + 0.05, 0.6, { n: 9, r: 0.26, speed: 2.4, dir: [0, 0.3, 1] }));
    emit(him, 'sparks', at(him, 'tube', 0, TOP, 0.8, { dir: [0, 0.4, 1], n: 6, speed: 4 }));
    G.y.v -= 2;
    G.crown.v += 2;
    G.lid.v += 3;
  },
  stood: (him) => {
    const { G } = him;
    emit(him, 'sparks', at(him, 'body', 1.9, 2.4, 0.3, { dir: [0.6, 0.6, 1], n: 6, speed: 3 }));
    dust(him, -1.7, -1.4, 6, 0.22);
    dust(him, 1.7, -1.4, 6, 0.22);
    G.crown.v += 2.4;
    G.tip.v += 1.2;
  },
  slump: (him) => {
    const { G } = him;
    dust(him, -1.7, 1.1, 4, 0.17);
    dust(him, 1.7, 1.1, 4, 0.17);
    G.crown.v += 2;
  },
  sigh: (him) =>
    emit(him, 'puff', at(him, 'body', -0.1, 0.9, 1.9, { kind: 'steam', n: 3, r: 0.15, speed: 1.1, dir: [0, -0.4, 1] })),
  fire: (him) => {
    const { G } = him;
    emit(him, 'sparks', at(him, 'tube', 0, TOP + 0.2, 0, { dir: [0, 1, 0], n: 12, speed: 8, spread: 0.35 }));
    emit(him, 'puff', at(him, 'tube', 0, TOP + 0.6, 0, { n: 3, r: 0.18, speed: 8, dir: [0.25, 1, 0] }));
    dust(him, -1.7, -0.6, 6, 0.24);
    dust(him, 1.7, -0.6, 6, 0.24);
    G.crown.v += 1;
  },
  kick: (him) => {
    const { G } = him;
    G.crown.v += 2.4;
    dust(him, -1.7, -1.6, 8, 0.26);
    dust(him, 1.7, -1.6, 8, 0.26);
    emit(him, 'puff', at(him, 'tube', 0, TOP + 0.4, 0, { n: 5, r: 0.24, speed: 5, dir: [0, 1, 0] }));
  },
  gap: ({ G }) => {
    G.lid.v += 2;
  },
  down: (him) => {
    const { G } = him;
    emit(him, 'sparks', at(him, 'body', 1.9, 2.4, 0.3, { dir: [0.6, 0.6, 1], n: 9, speed: 4 }));
    G.y.v -= 2;
    G.crown.v += 1.6;
  },
  fullup: (him) => {
    const { G } = him;
    emit(him, 'clink', at(him, 'tube', 0, TOP + 0.3, 0, { dir: [0, 1, 0], r: 0.45 }));
    G.lid.v += 4;
  },
  clonk: (him) => {
    const { me, G } = him;
    head(him, a1);
    a1.y -= 0.3;
    emit(him, 'clink', { on: me.root, x: a1.x, y: a1.y, z: a1.z, dir: [0, 1, 0.3], r: 0.35 });
    G.y.v -= 1.5;
  },
  // The gold one is back where it always is.
  home: (him) => {
    const { x, y, z } = him.balls.at[0];
    emit(him, 'clink', { on: him.me.root, x, y: y - 0.3, z, dir: [0, 1, 0.3], r: 0.45 });
  },
  gone: ({ G }) => {
    G.lid.v += 7;
    G.crown.v += 1.5;
  },
  ouchfoot: (him) => {
    const { me } = him;
    emit(him, 'clink', { on: me.root, x: -1.6, y: 1.5, z: 1.4, dir: [0, 0.7, 1], r: 0.5 });
  },
  jolt: ({ G }) => {
    G.crown.v += 2.4;
    G.lid.v += 5;
  },
  ring: (him) => {
    const { G } = him;
    emit(him, 'sparks', at(him, 'tube', 0, 0.3, 1.1, { dir: [0, 0.3, 1], n: 6, speed: 3 }));
    G.tip.v += 1.6;
    G.crown.v += 2;
  },
  take: ({ G }) => {
    G.crown.v += 0.8;
  },
  shot: (him) => {
    const { me } = him;
    emit(him, 'sparks', { on: me.root, x: -1.45, y: 2.1, z: 3.6, dir: [0.1, 0, 1], n: 14, speed: 7, spread: 0.3 });
    dust(him, -1.6, 3.2, 5, 0.16);
  },
  caught: (him) => {
    const { me, grasp } = him;
    emit(him, 'clink', { on: me.root, x: grasp.x, y: grasp.y, z: grasp.z, dir: [-0.5, 0.4, -1], r: 0.3 });
  },
  haa: (him) =>
    emit(
      him,
      'puff',
      at(him, 'body', -0.1, 1.45, 1.9, { kind: 'steam', n: 4, r: 0.17, speed: 1.6, dir: [-0.2, -0.05, 1] }),
    ),
  glint: (him) =>
    emit(him, 'clink', {
      on: him.me.root,
      x: him.grasp.x,
      y: him.grasp.y + 0.2,
      z: him.grasp.z + 0.4,
      dir: [0, 0.2, 1],
      r: 0.42,
    }),
  glint2: (him) =>
    emit(him, 'clink', {
      on: him.me.root,
      x: him.grasp.x + 0.2,
      y: him.grasp.y,
      z: him.grasp.z + 0.4,
      dir: [0, 0.2, 1],
      r: 0.24,
    }),
  pin: (him) => {
    emit(him, 'clink', at(him, 'body', 2, 2.8, 0.4, { dir: [0.5, 0.3, 1], r: 0.7 }));
    emit(him, 'sparks', at(him, 'body', 2, 2.8, 0.3, { dir: [0.6, 0.8, 0.6], n: 14, speed: 5 }));
  },
  tubedown: (him) => {
    const { me, G } = him;
    emit(him, 'slam', { on: me.root, x: LIE.to.x, y: 0.02, z: LIE.to.z + 0.3, r: 1.1, cracks: false, star: false });
    dust(him, 4.6, -0.8, 10, 0.28);
    G.y.v += 3;
  },
  heave: (him) => {
    const { G } = him;
    dust(him, 1.7, 0.9, 5, 0.22);
    G.y.v -= 3;
  },
  plop: (him) => dust(him, -0.9, 3.8, 2, 0.12),
  bump: (him) => {
    emit(him, 'puff', at(him, 'body', 2.3, 2.5, -1.8, { n: 4, r: 0.16, speed: 1.8, dir: [1, 0.3, -0.2] }));
    him.G.crown.v += 1.6;
  },
  fold: (him) => dust(him, 0, 1.4, 3, 0.16),
  burst: (him) => {
    emit(him, 'blast', at(him, 'body', 0, 1.8, 0.4, { r: 1.6, colors: ['red', 'blue', 'yellow', 'brass'] }));
    emit(him, 'chips', at(him, 'body', 0, 1.8, 0.6, { n: 16, speed: 6, colors: ['red', 'blue', 'yellow'] }));
    emit(him, 'puff', at(him, 'body', 0, 1.0, 0.6, { n: 10, r: 0.45, speed: 3 }));
  },
};
export function hear(him, n) {
  const { me, grasp, G } = him;
  if (ONCE[n]) return ONCE[n](him);
  const k = n.replace(/\d+$/, ''),
    i = +(n.match(/\d+$/)?.[0] ?? 0);
  if (k === 'pull') {
    G.y.v -= 1.6;
    G.lid.v += 1.5;
    emit(him, 'sparks', at(him, 'tube', -0.4, -2.0, -0.4, { dir: [0, -0.4, -1], n: 2 + i, speed: 2.5 }));
  } else if (k === 'click') {
    emit(him, 'sparks', at(him, 'tube', 0, -2.2, 0.3, { dir: [0, -1, 0.2], n: 4, speed: 3 }));
    G.aim.v += 0.5;
  } else if (k === 'hit') {
    const p = FAN[(i * 2) % 6];
    dust(him, p.x * 0.65, p.z * 0.75, 4, 0.18);
  } else if (k === 'in') {
    emit(him, 'sparks', at(him, 'tube', 0, TOP, 0.8, { dir: [0, 1, 0.3], n: 3, speed: 2 }));
    G.tip.v += 1.5;
    G.crown.v += 0.9;
    G.y.v -= 1.2;
  } else if (k === 'gone')
    emit(him, 'sparks', at(him, 'tube', 0, TOP + 0.1, 0, { dir: [0, 1, 0], n: 5, speed: 7, spread: 0.3 }));
  else if (k === 'stamp') {
    dust(him, side[i % 2] * 1.8, 0.8, 6, 0.2);
    G.y.v -= 2;
    G.crown.v += 1.2;
  } else if (k === 'step') {
    dust(him, side[i % 2] * 2, 0.9, 2, 0.13);
    G.y.v -= 0.5;
    G.rz.v += side[i % 2] * 0.35;
    G.crown.v += 0.5;
  } else if (k === 'clack') {
    G.lid.v += 3;
    emit(him, 'sparks', at(him, 'tube', 0, TOP + 0.1, 1, { dir: [0, 0.4, 1], n: 4, speed: 2 }));
  } else if (k === 'clatter' || k === 'slap') {
    G.crown.v += 1.1;
    if (k === 'slap' && i % 2) dust(him, -1.9, 1.3, 2, 0.12);
  } else if (k === 'miss') {
    const [x, z] = [
      [-2.7, 3.2],
      [-0.6, 3.9],
      [-3.4, 2.2],
    ][i];
    dust(him, x, z, 4, 0.17);
  } else if (k === 'shine')
    emit(him, 'sparks', {
      on: me.root,
      x: grasp.x,
      y: grasp.y,
      z: grasp.z,
      dir: [0, 0.3, 1],
      n: 2,
      speed: 1.4,
      life: 0.3,
    });
  else if (k === 'pant')
    emit(
      him,
      'puff',
      at(him, 'body', -0.1, 0.9, 1.9, { kind: 'steam', n: i > 1 ? 4 : 2, r: 0.16, speed: 1.3, dir: [0.1, -0.3, 1] }),
    );
  else if (k === 'tock') {
    emit(him, 'sparks', at(him, 'tube', -0.8, 0.8, 0.6, { dir: [0, 0.4, 1], n: 3, speed: 2 }));
    G.tip.v += 1.1;
    G.lid.v += 3;
    G.crown.v += 1;
  } else if (k === 'chug') {
    dust(him, -1.75, -1.5, 1, 0.12);
    dust(him, 1.75, -1.5, 1, 0.12);
    G.crown.v += 0.6;
  } else if (k === 'rain') {
    for (const s of [1, -1]) dust(him, s * (1.2 + i), 1.5 * cos(i * 2 + s), 4, 0.18);
  }
}
