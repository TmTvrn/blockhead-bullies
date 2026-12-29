// What he sets off when something happens in a clip: what rings, sparks and dusts at the moment two things meet, and what of him rattles from it. The times stand in times.js.
import { BALL, BLOCK, HUB, SHOULDER } from './model.js';
import { LOOT } from './times.js';

const emit = ({ me }, name, o) => me.fx?.emit(name, o);
const near = ({ J }, n, x = 0, y = 0, z = 0) => ({ on: J[n], x, y, z });

const EFFECT = {
  clack(him, i) {
    const o = LOOT[i].on,
      j = near(him, o[0], ...o[1]);
    emit(him, 'sparks', { ...j, dir: o[2], n: 5, speed: 2.4, life: 0.3 });
    emit(him, 'clink', { ...j, dir: o[2], r: 0.24 });
    him.G.lever.v += 5;
    him.G.bp.v += i === 4 ? 2.4 : 0.5;
  },
  over(him) {
    him.G.rx.v += 1.6;
    him.G.lever.v -= 6;
    emit(him, 'puff', { on: him.J.all, x: 0, y: 0.1, z: 0.4, n: 6, r: 0.24, speed: 1.8 });
  },
  shot(him) {
    for (const n of ['footL', 'footR']) {
      emit(him, 'puff', { ...near(him, n, 0, -0.3), kind: 'steam', n: 6, r: 0.24, speed: 3.5, dir: [0, -1, 0] });
      emit(him, 'sparks', { ...near(him, n, 0, -0.2), dir: [0, -1, 0], n: 16, speed: 7, spread: 0.45 });
      emit(him, 'clink', { ...near(him, n, 0, -0.2), dir: [0, -1, 0], r: 0.6 });
    }
    emit(him, 'puff', { on: him.J.all, x: 0, y: 0.1, z: -1, n: 7, r: 0.28, speed: 2.4 });
  },
  clonk(him) {
    emit(him, 'clink', { ...near(him, 'lever', 0, 0.8, 0), dir: [0, 1, 0.3], r: 0.4 });
    emit(him, 'sparks', { ...near(him, 'lever', 0, 0.8, 0), dir: [0, 1, 0.4], n: 6, speed: 3, life: 0.3 });
    him.G.lever.v += 6;
  },
  bonk(him) {
    emit(him, 'clink', { ...near(him, 'block', 0.35, 1.4, 0.35), dir: [0, 1, 0], r: 0.45 });
    him.G.sz.v += 0.7;
  },
  tick(him) {
    him.G.lever.v += 5;
    emit(him, 'clink', { ...near(him, 'lever', 0, 0.7, 0), dir: [0, 1, 0], r: 0.22 });
  },
  slam(him) {
    emit(him, 'slam', { on: him.J.all, x: 0, y: 0, z: 0.2, r: 1.5, cracks: true, star: false });
    emit(him, 'puff', { on: him.J.all, x: 0, y: 0.1, z: 0, n: 12, r: 0.34, speed: 3.2 });
  },
  slap(him) {
    emit(him, 'puff', { ...near(him, 'footR'), n: 5, r: 0.24, speed: 1.6 });
    emit(him, 'clink', { ...near(him, 'footR'), dir: [0, 1, 0], r: 0.35 });
  },
  plop(him) {
    emit(him, 'puff', { ...near(him, 'footR', 0, -0.2), kind: 'steam', n: 4, r: 0.2 });
  },
  flop(him) {
    emit(him, 'puff', { ...near(him, 'block', -1.2, -1.0, 0.6), n: 8, r: 0.28, speed: 2.2 });
    him.G.lever.v += 8;
    him.G.bp.v += 0.8;
  },
  thud(him) {
    emit(him, 'puff', { on: him.J.all, x: 0, y: 0.05, z: 0.3, n: 8, r: 0.26, speed: 2 });
    him.G.lever.v += 6;
  },
  click(him) {
    emit(him, 'clink', { ...near(him, 'footL', 0, -0.1), dir: [0, 0, 1], r: 0.2 });
  },
  huff(him) {
    emit(him, 'puff', {
      ...near(him, 'block', -0.4, -0.3, 1.2),
      kind: 'steam',
      n: 4,
      r: 0.13,
      speed: 2.2,
      dir: [-0.8, -0.1, 0.8],
    });
  },
  gleam(him) {
    emit(him, 'clink', { ...near(him, 'footR', 0, -0.5), dir: [0, 0, 1], r: 0.32 });
  },
  crack(him, i) {
    const [n, x, y, z] = [
      ['lowerL', 0.4, -1.2, 0.7],
      ['hub', 0, 0.2, 0.7],
      ['block', -1.3, -0.4, 0],
      ['block', 1.2, 0.8, 0.8],
    ][i];
    emit(him, 'sparks', { ...near(him, n, x, y, z), dir: [x, 0.4, 0.8], n: 7, speed: 3.5, life: 0.35 });
    him.G.lever.v += 5;
  },
  bong(him, i) {
    emit(him, 'clink', {
      ...near(him, 'yoke', (i % 2 ? -1 : 1) * 2.0, BLOCK - HUB - BALL, 0.2),
      dir: [i % 2 ? -1 : 1, 0.5, 0.6],
      r: 0.24,
    });
    him.G.lever.v += 4;
  },
  clap(him) {
    emit(him, 'sparks', { on: him.J.all, x: 0, y: 0.5, z: 0.5, dir: [0, 1, 0], n: 10, speed: 3 });
    him.G.bp.v += 1;
  },
  apart(him) {
    emit(him, 'puff', { on: him.J.all, x: 0, y: 0.1, z: 0, n: 6, r: 0.24, speed: 2.4 });
  },
  pin(him) {
    emit(him, 'clink', { ...near(him, 'hub', SHOULDER, 0, 0.8), dir: [0.3, 0.3, 1], r: 0.6 });
    emit(him, 'sparks', { ...near(him, 'hub', SHOULDER, 0, 0.8), dir: [0.4, 0.5, 1], n: 14, speed: 5 });
  },
  armdown(him) {
    emit(him, 'slam', { on: him.J.all, x: 4.2, y: 0, z: 0.4, r: 0.9, cracks: false, star: false });
    emit(him, 'puff', { on: him.J.all, x: 4.2, y: 0.1, z: 0.4, n: 9, r: 0.28, speed: 2 });
  },
  stomp(him) {
    emit(him, 'slam', { ...near(him, 'footR'), r: 0.7, cracks: false, star: false });
    emit(him, 'puff', { ...near(him, 'footR'), n: 5, r: 0.22, speed: 1.8 });
  },
  cough(him) {
    emit(him, 'puff', { ...near(him, 'footR', 0, 0.7, 0), kind: 'soot', n: 5, r: 0.2 });
  },
  clink(him) {
    emit(him, 'clink', { ...near(him, 'footL', 0, -0.1), dir: [0, -1, 0.4], r: 0.2 });
  },
  in(him) {
    emit(him, 'puff', { on: him.J.chest, x: 0, y: 0.8, z: 0, n: 2, r: 0.12, speed: 0.6 });
  },
  // The crate hangs on him; then it is back on the floor, and what was in it is not.
  swings(him) {
    him.G.lever.v += 5;
    him.G.bp.v += 0.6;
  },
  crash(him) {
    emit(him, 'slam', { on: him.J.chest, x: 0, y: 0, z: 0, r: 1.0, cracks: false, star: false });
    emit(him, 'puff', { on: him.J.all, x: 5, y: 0.15, z: 1.6, n: 9, r: 0.24, speed: 2 });
  },
  pop(him) {
    emit(him, 'blast', { on: him.J.all, x: 0, y: 2.2, z: 0, r: 1.5, colors: ['red', 'blue', 'yellow', 'steel'] });
  },
};

// What happened since the last picture. Each cue of a clip sounds once; one that is long past when the clip is first seen stays silent. If the clip has gone back, it plays once more and sounds once more.
export function happen(him) {
  const { u, cue } = him.P,
    { heard } = him;
  if (u < him.heardAt) heard.clear();
  him.heardAt = u;
  for (const c of cue) {
    const [at, name, i] = c;
    if ((u > at || at === 0) && !heard.has(c)) {
      heard.add(c);
      if (u - at < 0.09) EFFECT[name](him, i);
    }
  }
}
