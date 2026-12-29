// What he sets off when something happens in a clip: sparks, dust, slams, and what of him swings from it.
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { playNew } from '../../kit/cues.js';
import { BLOCK } from './burst.js';
import { HEAP } from './chain.js';
import { HALF, hooked, who } from './pose.js';

const emit = ({ me }, n, o) => me.fx?.emit(n, o),
  at = ({ J }, n, x, y, z, o = {}) => ({ on: J[n], x, y, z, ...o }),
  low = ({ J }, x, z, o = {}) => ({ on: J.all, x, y: 0.05, z, ...o }),
  dust = (him, x, z, n = 5, r = 0.2) => emit(him, 'puff', low(him, x, z, { n, r, speed: 1.6 })),
  boot = (him, i, n = 4) => dust(him, him.J[HALF[i].boot].position.x, him.J[HALF[i].boot].position.z + 0.2, n, 0.18),
  tray = ({ J }, i) => J[HALF[i].tray].position,
  spark = (him, i, n = 6, speed = 4) =>
    emit(
      him,
      'sparks',
      at(him, HALF[i].wheel, sides[i] * 0.3, 0.75, 0, { dir: [-sides[i], 0.9, 0.5], n, speed, spread: 0.5 }),
    );

const crash = (him, n, r = 1.6) => {
  const { springs } = him,
    i = who(him, n),
    p = tray(him, i);
  if (['strike', 'recover'].includes(him.asked.phase) && !hooked(him, i)) {
    dust(him, p.x, p.z, 3, 0.16);
    spark(him, i, 4, 3);
    return;
  }
  if (!hooked(him, i)) return; // only a bare chain comes down
  emit(him, 'slam', low(him, p.x, p.z, { y: 0.02, r, cracks: true, star: false }));
  dust(him, p.x, p.z, 9, 0.28);
  springs[HALF[i].g].v += 5;
};

// Things that happen once in a clip, by the name the clip gives them.
const ONCE = {
  go(him) {
    spark(him, 0, 14, 6);
    spark(him, 1, 10, 5);
  },
  crash(him) {
    crash(him, 0, 1.9);
    him.springs.y.v -= 2;
    const p = tray(him, who(him, 0));
    if (!hooked(him, who(him, 0))) return;
    emit(him, 'sparks', low(him, p.x, p.z, { dir: [0, 1, 0], n: 16, speed: 5, spread: 1 }));
    emit(him, 'chips', low(him, p.x, p.z, { n: 7, speed: 4, colors: ['#35d04a', '#8ff09c'] }));
  },
  crash2(him) {
    crash(him, 0, 1.1);
    him.springs.rz.v += 0.8;
  },
  bonk(him) {
    const m = him.other ? -1 : 1;
    emit(him, 'clink', at(him, 'body', 0.9 * m, 3.1, 0.5, { dir: [0.2, 1, 0.3], r: 0.7 }));
    emit(him, 'sparks', at(him, 'body', 0.9 * m, 3.05, 0.5, { dir: [0, 1, 0.4], n: 10, speed: 4 }));
    him.springs.y.v -= 3;
    him.springs.g1.v += 5;
  },
  floor(him) {
    for (const x of [-2.4, -1, 1, 2.4]) dust(him, him.J.hips.position.x + x, 0.45, 4, 0.24);
    him.springs.g1.v += 5;
    him.springs.rx.v += 1.2;
  },
  slide: (him) => crash(him, 1, 0.9),
  land(him) {
    boot(him, 0);
    boot(him, 1);
  },
  jerk(him) {
    spark(him, 0, 5, 3);
    spark(him, 1, 5, 3);
    him.springs.y.v -= 3;
    him.springs.g0.v += 4;
    him.springs.g1.v += 4;
  },
  pat(him) {
    const m = him.other ? -1 : 1;
    emit(him, 'sparks', at(him, 'body', 1.15 * m, 2.45, 2.6, { dir: [0.4 * m, 0.7, 0.8], n: 7, speed: 3 }));
    him.springs.y.v -= 1;
  },
  boom0: (him) => crash(him, 0, 0.9),
  stop(him) {
    boot(him, 0, 5);
    boot(him, 1, 5);
  },
  tick: (him) => emit(him, 'sparks', at(him, 'gemR', -0.3, 1.0, 0.2, { n: 5, speed: 2 })),
  put: (him) => boot(him, 1),
  put2: (him) => boot(him, 1),
  pin0(him) {
    emit(him, 'clink', at(him, 'trayR', 0, 1.8, 0.3, { dir: [-0.4, 0.4, 1], r: 0.7 }));
    emit(him, 'sparks', at(him, 'trayR', 0, 1.8, 0.2, { dir: [0, 1, 0.6], n: 14, speed: 5 }));
  },
  pin1(him) {
    emit(him, 'sparks', at(him, 'trayL', 0, 1.8, 0.2, { dir: [0, 1, 0.6], n: 14, speed: 5 }));
    him.springs.y.v -= 2;
  },
  slap(him) {
    emit(him, 'clink', at(him, 'body', -1.0, 2.4, 1.9, { dir: [-0.3, 0.2, 1], r: 0.6 }));
    him.springs.rx.v -= 1.5;
  },
  boom1: (him) => crash(him, 1, 1.5),
  boom2: (him) => crash(him, 1, 1.0),
  last(him) {
    emit(him, 'sparks', low(him, HEAP[0], HEAP[1], { n: 6, speed: 2.5 }));
    dust(him, HEAP[0], HEAP[1], 3, 0.16);
  },
  fold: (him) => emit(him, 'sparks', at(him, 'wheelL', 0, 0, 0, { n: 3, speed: 1.2 })),
  plop(him) {
    him.springs.y.v -= 1.6;
    emit(him, 'puff', at(him, 'body', 0, 3.3, 0.6, { n: 4, r: 0.12, speed: 1.2 }));
  },
  crumbs(him) {
    for (const s of sides)
      emit(him, 'chips', low(him, 2.9 * s, 3.6, { y: 0.8, n: 4, speed: 1.6, colors: ['#86a83c', '#f3f0d8'] }));
  },
  new(him) {
    him.springs.a0.v += 0.5;
    him.springs.a1.v += 0.5;
  },
  plop2(him) {
    him.springs.a1.v += 0.8;
  },
  burst(him) {
    emit(him, 'blast', at(him, 'body', 0, 1.4, 0.8, { r: 1.7, colors: ['red', 'blue', 'yellow', 'steel'] }));
    emit(him, 'chips', at(him, 'body', 0, 1.4, 1, { n: 16, speed: 6, colors: ['red', 'blue', '#35d04a'] }));
    emit(him, 'puff', at(him, 'body', 0, 1.2, 0.8, { n: 10, r: 0.45, speed: 3.5 }));
  },
  corner(him) {
    emit(him, 'slam', low(him, BLOCK.from[0] - 1, BLOCK.from[1] + 0.8, { y: 0.02, r: 1.1, star: false }));
    dust(him, -2, 0.3, 9, 0.3);
  },
  slam(him) {
    emit(him, 'slam', low(him, BLOCK.to[0], BLOCK.to[1] + 1, { y: 0.02, r: 2.4, cracks: true, star: false }));
    for (const x of [-2, -0.8, 0.8, 2.2]) dust(him, BLOCK.to[0] + x, 0.6, 5, 0.28);
  },
  rest: (him) => dust(him, 2, 0.3, 4, 0.18),
  scrape(him) {
    emit(him, 'sparks', at(him, 'body', 0.9, 3.05, 0.5, { dir: [0.6, 0.6, 0.4], n: 7, speed: 3 }));
    him.springs.g1.v += 3;
  },
  flump(him) {
    for (const x of [-1.6, 1.6]) dust(him, x, 0.5, 4, 0.2);
    him.springs.g1.v += 4;
    him.springs.g0.v += 3;
  },
  rain1: (him) => dust(him, 2.5, 2.5, 5),
  rain2: (him) => dust(him, -3, 2, 5),
  rain3: (him) => dust(him, 0, 4, 4),
};

// And those that happen again and again: the clip adds a number, or a and b.
const both = (him, n) => {
  boot(him, 0, n);
  boot(him, 1, n);
};
const AGAIN = {
  pull(him, i) {
    const side = i % 2 ? 0 : 1;
    spark(him, side, 7, 4);
    him.springs.y.v -= 1.6;
    him.springs[HALF[side].g].v += 4;
  },
  tooth(him) {
    spark(him, 0, 3, 2.5);
    him.springs.a0.v += 0.5;
  },
  plant: (him, i) => boot(him, i % 2, 4),
  stamp: (him, i) => boot(him, i % 2, 4),
  hop(him) {
    both(him, 3);
    him.springs.y.v -= 1.2;
  },
  step: (him, i) => boot(him, i, 1),
  creak(him) {
    for (const i of [0, 1])
      emit(him, 'sparks', low(him, him.J[HALF[i].boot].position.x, 0.1, { dir: [sides[i], 0.3, 0.2], n: 4, speed: 2 }));
  },
  strain: (him) => spark(him, who(him, 0), 6, 3),
  tug(him, i) {
    const side = who(him, 0),
      { x, z } = tray(him, side);
    dust(him, x, z, 4 + i, 0.18);
    him.springs.y.v -= 1.5;
    him.springs[HALF[side].g].v += 2;
  },
  jig(him, i) {
    boot(him, i % 2, 2);
    him.springs[HALF[i % 2].g].v += 4;
  },
  ha({ springs }) {
    springs.rx.v -= 0.4;
  },
  whirl({ springs }) {
    springs.rz.v += 0.3;
  },
  rattle(him, i) {
    spark(him, i % 2, 3, 3);
    emit(him, 'sparks', low(him, HEAP[0], HEAP[1], { n: 2, speed: 2 }));
  },
  fray(him, i) {
    emit(him, 'sparks', at(him, 'trayL', 0, 1.8, 0.2, { dir: [i % 2 ? 0.6 : -0.6, 0.8, 0.6], n: 6, speed: 3.5 }));
    spark(him, 1, 3, 3);
    him.springs.g1.v += 2;
  },
  drag(him) {
    for (const i of [0, 1]) {
      const { x } = him.J[HALF[i].boot].position;
      emit(him, 'sparks', low(him, x, 0.3, { dir: [sides[i], 0.35, 0.3], n: 5, speed: 2.5 }));
      dust(him, x + sides[i] * 0.4, 0.2, 4, 0.2);
    }
    him.springs.rx.v += 0.5;
  },
  saw(him) {
    spark(him, 0, 6, 4);
    spark(him, 1, 6, 4);
  },
  whirr(him, i) {
    spark(him, i % 2, 2, 3);
    him.springs.rx.v += (i % 2 ? 1 : -1) * 0.25;
  },
  whoosh(him, i) {
    if (i % 3 === 0) dust(him, 0, 0.3, 2, 0.16);
  },
};
function play(him, name) {
  if (ONCE[name]) return ONCE[name](him);
  const [, kind, count] = /^(.*?)([ab]|\d*)$/.exec(name);
  AGAIN[kind]?.(him, count === 'b' ? 1 : +count || 0);
}
export const cues = (him) => playNew(him.P.on, him.heard, him.asked, (name) => play(him, name));
