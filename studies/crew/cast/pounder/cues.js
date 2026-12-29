// What happens when in a clip: dust, sparks, a jolt through his springs. Each is heard once, in the first picture that has reached its second.
import { UPPER } from './model.js';
import { FX } from './numbers.js';
import { PEGS, SEAT, STOOL } from './stool.js';
import { BURST, CLICK, GLOVE, HOPOFF, LATCH, OVER, POP, THUMP, TICKS } from './times.js';
import { bareHand, noArm } from './walk.js';
const emit = ({ me, J }, what, on, o) => me.fx?.emit(what, { on: J[on], ...o }),
  ground = ({ me }, what, o) => me.fx?.emit(what, { on: me.root, ...o }),
  slam = (him, o) => ground(him, 'slam', { x: 0, y: 0.02, z: 0, ...o });
export const puff = (him, o) => ground(him, 'puff', { x: 0, y: 0.1, z: 0, ...o });
const steam = (him, on, o) => emit(him, 'puff', on, { x: 0, y: 0, z: 0, kind: 'steam', ...o });
// Everything loose on him jumps.
export function rattle({ G }, k) {
  G.key.v += 6 * k;
  G.fan.v += 1.2 * k;
  G.ck.v += 5 * k;
  G.hx.v += 1.4 * k;
}

// at: from that second on, after: later than it. `may` = only if that is so.
const at = (id, second, effect, may) => ({ id, second, effect, may, on: true }),
  after = (id, second, effect, may) => ({ id, second, effect, may, on: false });
const jolt = (k) => (him) => rattle(him, k),
  dust = (o) => (him) => puff(him, o);

const WIND = [
  ...[0.9, 0.9, 1.5].map((k, i) =>
    after(
      'c' + i,
      1.31 + i * 0.17,
      (him) => {
        rattle(him, k);
        him.G.ck.v += 6;
        emit(him, 'sparks', 'fore', { x: -1.1, y: 1.3, z: 0.3, n: i > 1 ? 9 : 5, speed: 2.5 });
      },
      i === 1 && ((him) => !bareHand(him)), // bare fingers slip off the crank
    ),
  ),
  after('low', 1.91, (him) => {
    puff(him, { x: -2.9, z: 2.6, n: 6, r: 0.2 });
    rattle(him, 1);
  }),
  after('free', 2.13, dust({ x: -2.9, z: 2.6, n: 5, r: 0.18 })),
  after('up', 2.46, (him) => steam(him, 'fore', { y: 2.2, n: 5, r: 0.2 })),
];
const METEOR = {
  wind: WIND,
  windthin: WIND,
  strike: [
    at('hit', 0.24, (him) => {
      slam(him, { x: FX, z: 3.5, r: 2.1 });
      slam(him, { x: FX, z: 3.5, r: 1.1, star: false });
      puff(him, { x: FX, y: 0, z: 4.0, n: 9, r: 0.22, speed: 3.6 });
      rattle(him, 2.4);
    }),
  ],
  recover: [
    after('ring2', 0.1, (him) => slam(him, { x: FX, z: 3.5, r: 3.0, cracks: false, star: false })),
    ...[1.1, 1.88, 2.4].map((s, i) =>
      after('t' + i, s, (him) => {
        rattle(him, 1);
        puff(him, { x: FX, z: 3.0, n: 3, r: 0.16 });
      }),
    ),
    ...CLICK.map((s, i) =>
      after('r' + i, s + 0.19, (him) => {
        rattle(him, 0.9 + 0.5 * i);
        emit(him, 'sparks', 'fore', { x: 0, y: 2.3, z: 0, n: 5, speed: 2 });
      }),
    ),
    after('pop', POP, (him) => {
      ground(him, 'chips', { x: FX, y: 0.2, z: 3.5, n: 12, colors: ['black', 'steel'], speed: 4.5 });
      puff(him, { x: FX, z: 3.5, n: 8, r: 0.3 });
      rattle(him, 2);
    }),
    after('land', 4.9, (him) => {
      puff(him, { z: -2.4, n: 12, r: 0.32, speed: 2.6 });
      rattle(him, 2.5);
    }),
    at('thump', THUMP, (him) => {
      slam(him, { x: -3.7, z: -1.5, r: 1.2, cracks: false });
      puff(him, { x: -3.7, z: -1.3, n: 12, r: 0.3, speed: 2.8 });
      rattle(him, 2.4);
    }),
    at('over', OVER, (him) => {
      puff(him, { x: -3.2, z: 1.7, n: 8, r: 0.24 });
      puff(him, { n: 5, r: 0.18 });
      rattle(him, 1.6);
    }),
    after('steam', 4.98, (him) => steam(him, 'head', { y: -0.2, z: 1, n: 4, r: 0.16 })),
  ],
  windbare: [
    after('oh', 0.9, (him) => {
      rattle(him, 1.2);
      him.G.vx.v -= 5;
    }),
    after('back', 2.5, jolt(1)),
  ],
  strikebare: [
    at('hit', 0.24, (him) => {
      slam(him, { x: 1.35, z: 4.4, r: 0.6, cracks: false, star: false });
      puff(him, { x: 1.35, z: 4.4, n: 5, r: 0.14, speed: 1.6 });
      rattle(him, 1.2);
    }),
  ],
  recoverbare: [
    after('ow', 0.84, jolt(1.4)),
    ...[2.5, 3.24].map((s, i) =>
      after('b' + i, s, (him) => steam(him, 'head', { x: 0.2, y: -0.25, z: 1, n: 5, r: 0.13, dir: [0.2, -0.3, 1] })),
    ),
    at('sit', 4.1, (him) => {
      puff(him, { z: -1.0, n: 10, r: 0.26, speed: 2 });
      rattle(him, 2.2);
    }),
    after('up', 6.3, jolt(1)),
  ],
};
const SHOT = {
  strikeshot: [
    after('go', 0.01, (him) => {
      steam(him, 'fore', { y: 2.3, n: 8, r: 0.24 });
      emit(him, 'sparks', 'fore', { x: 0, y: 2.3, z: 0, n: 14, speed: 5 });
      rattle(him, 2);
    }),
    after('hit', 0.4, (him) => {
      slam(him, { x: -2.0, z: 5.0, r: 1.3 });
      puff(him, { x: -2.0, z: 5.0, n: 8 });
    }),
  ],
  recovershot: [
    after('bonk', 0.23, (him) => {
      emit(him, 'clink', 'fore', { x: 0, y: 2.2, z: 0.6, r: 0.5 });
      puff(him, { x: 0.4, z: 3.2, n: 8 });
      rattle(him, 2.4);
    }),
    // He drags the fist back in three pulls.
    ...[
      [1.78, -2.4, 3.2],
      [2.62, -2.8, 1.7],
      [2.97, -3.1, 0.4],
    ].flatMap(([s, x, z], i) => [
      after('s' + i, s - 0.12, dust({ x, z: z + 1.4, n: 4, r: 0.15 })),
      at('d' + i, s, (him) => {
        puff(him, { x, z, n: 6, r: 0.2 });
        rattle(him, 1.2);
        him.G.by.v -= 0.8;
      }),
    ]),
  ],
  windshotbare: [
    after('slap', 1.13, (him) => {
      emit(him, 'clink', 'chest', { x: -0.4, y: 1.2, z: 1.6, r: 0.4 });
      rattle(him, 1.6);
      him.G.cx.v += 1;
    }),
  ],
  strikeshotbare: [
    after('go', 0.05, (him) => {
      puff(him, { z: -0.8, n: 6, r: 0.18 });
      rattle(him, 1);
    }),
    at('hit', 0.4, (him) => {
      slam(him, { x: 0.1, z: 3.0, r: 1.0, cracks: false, star: false });
      puff(him, { x: 0.1, z: 3.2, n: 12, r: 0.28, speed: 2.4 });
      rattle(him, 2.6);
    }),
  ],
};
const REST = {
  laugh: [
    ...[0.4, 0.76, 1.12].map((s, i) => at('b' + i, s, jolt(1))),
    at('b3', 1.6, (him) => {
      rattle(him, 2.6);
      steam(him, 'head', { y: -0.3, z: 1.1, n: 9, r: 0.2, dir: [0, 0.2, 1] });
      emit(him, 'clink', 'chest', { x: -0.3, y: 0.5, z: 1.7, r: 0.5 });
    }),
    after('down', 1.94, dust({ x: 1, z: -0.4, n: 4 })),
  ],
  laughbare: [0.4, 0.76, 1.12].map((s, i) =>
    at('b' + i, s, (him) => {
      rattle(him, 0.8);
      emit(him, 'clink', 'chest', { x: -1.1, y: 1.2, z: 1.4, r: 0.3 });
    }),
  ),
  gasp: [after('l', 0.26, dust({ n: 5, z: -0.7 }))],
  stun: [
    after('l', 0.3, (him) => {
      puff(him, { n: 6, z: -0.6 });
      rattle(him, 1.5);
    }),
  ],
  disarmed: [
    after('off', LATCH, (him) => {
      emit(him, 'sparks', 'upper', { x: 0, y: UPPER, z: 0, n: 16, speed: 4 });
      emit(him, 'chips', 'upper', { x: 0, y: UPPER, z: 0, n: 8, colors: ['brass', 'red'] });
      him.G.vx.v -= 8;
    }),
    after(
      'thud',
      0.55,
      (him) => {
        puff(him, { x: -3.8, z: 0.8, n: 12, r: 0.32, speed: 2.4 });
        slam(him, { x: -4, z: 1.2, r: 0.9, cracks: false });
      },
      (him) => !noArm(him),
    ),
    after('fall', 0.95, (him) => {
      puff(him, { x: 2.6, z: -0.2, n: 12, r: 0.32, speed: 2.4 });
      rattle(him, 2.4);
    }),
    after('glove', GLOVE, (him) => {
      emit(him, 'clink', 'hand', { x: 0, y: 0.3, z: 0.3, r: 0.45 });
      emit(him, 'chips', 'hand', { n: 5, colors: ['blue'] });
      him.G.sx.v += 4;
    }),
    after('gl', 4.66, dust({ x: 4.2, z: 1.4, n: 3, r: 0.14 })),
  ],
  helps: [
    ...TICKS.map((s, i) =>
      at('t' + i, s, (him) => {
        ground(him, 'sparks', { x: STOOL.x + PEGS[i], y: SEAT + 0.2, z: STOOL.z, n: 3, speed: 1.3, life: 0.3 });
        him.G.key.v += 2;
      }),
    ),
    // The little one lands on the seat, and out they jump.
    at('plop', HOPOFF[1], (him) => {
      puff(him, { x: STOOL.x, y: SEAT, z: STOOL.z, n: 5, r: 0.13 });
      rattle(him, 0.6);
    }),
  ],
  surrender: [after('sit', 0.32, dust({ z: -0.8, n: 5, r: 0.2 }))],
  die: [
    after('crack', 0.02, (him) => emit(him, 'chips', 'chest', { y: 1.4, z: 1.4, n: 8 })),
    ...[
      [1.5, 1, 0.6],
      [-1.4, 1.6, 0.8],
      [0.4, 2.4, 0.9],
      [0, 0.6, 1.3],
    ].map(([x, y, z], i) =>
      after('s' + i, 0.15 + i * 0.12, (him) => emit(him, 'sparks', 'chest', { x, y, z, n: 9, speed: 3 })),
    ),
    at('boom', BURST, (him) => {
      puff(him, { y: 2.6, z: -0.3, n: 16, r: 0.42, speed: 4, kind: 'steam' });
      ground(him, 'chips', { y: 2.6, n: 18, speed: 6, colors: ['red', 'blue', 'yellow'] });
      ground(him, 'sparks', { y: 2.8, n: 24, speed: 7 });
    }),
    // The great fist comes down last: burst() knows when.
    at(
      'fist',
      0,
      (him) => {
        const { x, z } = him.J.fore.position;
        slam(him, { x, z, r: 1.5 });
        puff(him, { x, z, n: 11, r: 0.26 });
      },
      (him) => !noArm(him) && him.P.s >= BURST + him.down - 0.009,
    ),
  ],
};
const CUES = { ...METEOR, ...SHOT, ...REST };
// him.heard = what this clip has already let him hear. If the clip has gone back, it plays once more and sounds once more.
export function hear(him) {
  const { P } = him,
    cues = CUES[P.name],
    s = P.s ?? 0;
  if (s < him.heardAt) him.heard = {};
  him.heardAt = s;
  if (!cues) return;
  const { heard } = him;
  for (const { id, second, effect, may, on } of cues) {
    if (heard[id] || !(on ? s >= second : s > second) || (may && !may(him))) continue;
    heard[id] = true;
    effect(him);
  }
}
