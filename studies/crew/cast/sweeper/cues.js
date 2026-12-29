// What happens once, on its moment: sparks, dust, clinks, and what of him rattles from it.
import { HOLE, ground } from './garden.js';
import { NUT } from './model.js';
import { SOIL, TALL } from './plot.js';
import { BURST, CATCH, CLONK, FOLD, GARDEN, HITLOG, HITNUT, LEN, SIT, TEAR, TICK, WIND, WINDTICK } from './times.js';
const { PI, abs, cos, sin } = Math;

// ---- what happens once, on its moment
const puff = ({ me }, x, z, n = 4, r = 0.22, o) =>
  me.fx?.emit('puff', { on: me.root, x, y: 0.06, z, n, r, speed: 1.6, ...o });
// Dust on the bed: along the row, out of it, how high over the earth.
const dig = (him, x, z, n, r, y = 0, o) => puff(him, ...ground(x, z), n, r, { y: SOIL + 0.1 + y, ...o });
const spark = ({ me, J }, j, n, o) => me.fx?.emit('sparks', { on: J[j], x: 0, y: 0.4, z: 0, n, speed: 3.5, ...o });
const clink = ({ me, J }, j, r, o) => me.fx?.emit('clink', { on: J[j], x: 0, y: 0.6, z: 0, dir: [0, 0, 1], r, ...o });
export const jolt = ({ G }, n) => {
  G.plate.v += 1.1 * n;
  G.key.v += 3 * n;
  G.lid.v += 1.2 * n;
  G.tx.v += 0.5 * n;
};
const thud = ({ me, P }, r) => {
  me.fx?.emit('slam', { on: me.root, x: P.x, y: 0.03, z: P.z, r });
};
const has = ({ J }, n) => !J['arm' + n].userData.off;
const snapL = (him) => {
  const { G } = him;
  if (!has(him, 'L')) return;
  G.eL.v += 2.4;
  jolt(him, 0.4);
  clink(him, 'latchL', 0.3);
};
const snapR = (him) => {
  const { G } = him;
  if (!has(him, 'R')) return;
  G.eR.v -= 2.4;
  jolt(him, 0.4);
  clink(him, 'latchR', 0.3);
};
const tock = (him) => {
  const { G } = him;
  jolt(him, 0.35);
  G.tz.v += 0.4;
};
const at = (k, s, f) => [k, s / (LEN[k.replace(/^act/, '')] ?? 1), f];
const tinks = (k, ok = () => true) => [
  at(k, 0.05, (him) => ok(him) && clink(him, 'lid', 0.2, { x: 1.2, y: 0.1, z: 1 })),
  at(k, 0.6, (him) => {
    if (!ok(him)) return;
    clink(him, 'nut', 0.3, { y: 0 });
    puff(him, NUT[0], NUT[2], 2, 0.12);
  }),
];
const EVENTS = [
  ...tinks('notice'),
  ...tinks('actfidget', ({ lost }) => !lost.L),
  ...tinks('actdisarmed'),
  at('wind', WIND.one, (him) => (him.lost.L || him.lost.R ? tock(him) : snapR(him))),
  at('wind', WIND.other, (him) => {
    const { lost } = him;
    if (lost.L) snapR(him);
    else snapL(him);
    if (lost.L || lost.R) jolt(him, 0.6);
  }),
  at('wind', WIND.down, (him) => {
    jolt(him, 1);
    puff(him, 1.8, 1.6, 3);
    puff(him, -1.8, 1.6, 3);
  }),
  ...[0, 1, 2, 3, 4].map((i) => at('wind', 0.97 + i * 0.16, tock)),
  ...[HITNUT, CATCH].map((when) =>
    at('strike', when, ({ lost, me }) => {
      if (when !== (lost.L ? CATCH : HITNUT) || (lost.L && lost.R)) return;
      me.fx?.emit('clink', { on: me.root, x: NUT[0], y: 0.4, z: NUT[2], dir: [0, 0, 1], r: 0.4 });
      me.fx?.emit('sparks', { on: me.root, x: NUT[0], y: 0.4, z: NUT[2], n: 8 });
    }),
  ),
  at('strike', 1.5, (him) => {
    const { lost } = him;
    if (!lost.L) spark(him, 'latchL', 14);
    puff(him, -1, 1, 4);
    puff(him, 1, 1, 4);
  }),
  at('strike', TEAR, (him) => {
    const { lost, G } = him;
    if (lost.L) return;
    jolt(him, 1.6);
    G.tz.v += 1.5;
    G.s.v += 1.6;
  }),
  at('strike', CLONK, (him) => {
    const { lost, G } = him;
    if (lost.L) return;
    G.plate.v += 2.4;
    G.key.v += 7;
    G.lid.v += 2.6;
    G.eL.v += 3;
    clink(him, 'armL', 0.45, { x: 1.5, z: -0.8, y: 1.35 });
    spark(him, 'armL', 18, { x: 1.4, z: -0.7, y: 0.5 });
  }),
  at('strike', 2.04, (him) => puff(him, 0.6, 1.2, 3)),
  at('strike', 2.34, (him) => puff(him, -0.6, 1.2, 3)),
  at('recover', SIT.bump, (him) => {
    const { G } = him;
    jolt(him, 1.8);
    G.y.v -= 1;
    thud(him, 1.1);
    puff(him, 1.4, 2.2, 5);
    puff(him, -1.4, 2.2, 5);
  }),
  at('recover', SIT.hit, (him) => {
    const { lost, G } = him;
    if (lost.L && lost.R) return;
    jolt(him, 0.5);
    G.lt.v += 1;
    clink(him, 'lid', 0.4, { x: 0.5, y: 0.5, z: 0.9 });
  }),
  at('recover', SIT.lies, (him) => puff(him, NUT[0], NUT[2], 2, 0.12)),
  at('recover', SIT.clank, (him) => {
    clink(him, 'ring', 0.4, { y: 0.4, z: 2.5 });
    puff(him, 0, -2.4, 4);
    jolt(him, 0.8);
  }),
  at('recover', 5.38, (him) => jolt(him, 0.6)),
  at('recover', 3.67, (him) => {
    puff(him, 0, 1.4, 5);
    jolt(him, 0.6);
  }),
  at('recover', 3.24, (him) => {
    puff(him, 0.8, 1.9, 2, 0.14);
    puff(him, -0.8, 1.9, 2, 0.14);
  }),
  at('recover', 3.84, (him) => him.late.L && tock(him)),
  at('recover', SIT.pin, (him) => {
    const { late } = him;
    if (late.L || !has(him, 'L')) return;
    snapL(him);
    spark(him, 'latchL', 6);
  }),
  at('recover', SIT.fold, (him) => {
    snapL(him);
    snapR(him);
  }),
  at('windtick', WINDTICK.out, (him) => {
    snapL(him);
    snapR(him);
  }),
  at('windtick', WINDTICK.down, (him) => {
    jolt(him, 1);
    puff(him, 1.8, 1.6, 3);
    puff(him, -1.8, 1.6, 3);
  }),
  ...[0, 1, 2, 3, 4, 5].map((i) =>
    at('striketick', i * TICK + 0.06, (him) => {
      const { P, J } = him;
      tock(him);
      const a = -P.Y;
      if (!J.armL.userData.off) puff(him, 5 * cos(a), 5 * sin(a), 2, 0.16);
      if (!J.armR.userData.off) puff(him, -5 * cos(a), -5 * sin(a), 2, 0.16);
    }),
  ),
  at(
    'striketick',
    2 * TICK + 0.05,
    ({ lost, me }) =>
      !lost.L && me.fx?.emit('clink', { on: me.root, x: NUT[0], y: 0.4, z: NUT[2], dir: [0, 0, 1], r: 0.4 }),
  ),
  at('striketick', 2.82, (him) => {
    const { G } = him;
    jolt(him, 1.5);
    G.eL.v += 2;
    G.eR.v += 2;
    puff(him, 1, 1, 4);
    puff(him, -1, 1, 4);
  }),
  at('recovertick', 0.36, (him) => {
    tock(him);
    if (has(him, 'L')) puff(him, 5, -0.9, 2, 0.16);
    if (has(him, 'R')) puff(him, -5, 0.9, 2, 0.16);
  }),
  at('recovertick', 0.73, tock),
  at('recovertick', 1.06, tock),
  at('recovertick', FOLD, (him) => {
    snapL(him);
    snapR(him);
  }),
  [
    'gasp',
    0.26,
    (him) => {
      jolt(him, 0.8);
      puff(him, 1.8, 1.8, 4);
      puff(him, -1.8, 1.8, 4);
      thud(him, 0.7);
    },
  ],
  [
    'ouch',
    0.06,
    (him) => {
      jolt(him, 2);
      clink(him, 'ring', 0.4, { y: 0, z: 2.6 });
    },
  ],
  ['stun', 0.03, (him) => jolt(him, 1.5)],
  at('actfidget', 1.45, (him) => !him.lost.L && clink(him, 'nut', 0.15, { y: 0 })),
  at('actfidget', 2.65, (him) => !him.lost.L && clink(him, 'nut', 0.15, { y: 0 })),
  at('actfidget', 4.04, (him) => {
    const { lost } = him;
    if (lost.L) return;
    clink(him, 'nut', 0.4, { y: 0 });
    spark(him, 'nut', 6);
  }),
  at('actfidget', 5.62, (him) => {
    const { lost } = him;
    if (lost.L) {
      snapR(him);
      if (has(him, 'R')) puff(him, -6.2, 0, 4);
    } else {
      snapL(him);
      if (has(him, 'L')) puff(him, 6.2, 0, 4);
    }
  }),
  at('actfidget', 6.56, (him) => {
    const { lost } = him;
    if (lost.L || !has(him, 'R')) return;
    snapR(him);
    puff(him, -6.2, 0, 4);
  }),
  at('actfidget', 7.57, (him) => {
    const { lost } = him;
    if (lost.L && lost.R) return;
    snapL(him);
    snapR(him);
    jolt(him, 0.8);
    if (has(him, 'L')) puff(him, 6.2, 0, 4);
    if (has(him, 'R')) puff(him, -6.2, 0, 4);
  }),
  at('actfidget', 8.76, (him) => jolt(him, 0.4)),
  at('actdisarmed', 0.02, (him) => {
    jolt(him, 2);
    spark(him, 'latchR', 16);
    clink(him, 'latchR', 0.6);
  }),
  at('actdisarmed', 0.45, (him) => puff(him, -5.6, -1.4, 5)),
  at('actdisarmed', HITLOG, (him) => {
    const { G } = him;
    jolt(him, 1.8);
    G.eL.v -= 3;
    clink(him, 'armL', 0.7, { x: 2.6, y: 0.2 });
    spark(him, 'armL', 12, { x: 2.6, y: 0.2 });
    puff(him, -3.2, 4, 4);
  }),
  at('actdisarmed', 2.75, (him) => puff(him, -6, 3.4, 3)),
  at('actdisarmed', 3.27, (him) => {
    jolt(him, 2);
    spark(him, 'latchL', 16);
    clink(him, 'latchL', 0.6);
  }),
  at('actdisarmed', 3.7, (him) => puff(him, 4.4, 3.2, 5)),
  at('actdisarmed', 4.36, (him) => {
    jolt(him, 0.8);
    puff(him, 1.8, 1.6, 3);
    puff(him, -1.8, 1.6, 3);
  }),
  at('actdisarmed', 5.86, (him) => jolt(him, 1)),
  at('acthelps', GARDEN.press + 0.01, (him) => {
    jolt(him, 0.9);
    for (const x of HOLE) dig(him, x, 0.6, 2, 0.2);
  }),
  ...GARDEN.land.map((a, i) => at('acthelps', a, (him) => dig(him, HOLE[2 - i], 0.6, 2, 0.14))),
  at('acthelps', 2.76, ({ G }) => {
    G.key.v += 8;
    G.lt.v += 1;
  }),
  ...GARDEN.ticks.map((a, i) =>
    at('acthelps', a + 0.06, (him) => {
      jolt(him, 0.4 + 0.2 * i);
      if (i === 2) dig(him, HOLE[1], 0.7, 2, 0.13);
    }),
  ),
  ...[0, 1, 2].map((i) =>
    at('acthelps', GARDEN.pop + 0.12 * i, (him) => dig(him, HOLE[2 - i], 0, 2, 0.12, TALL, { kind: 'steam' })),
  ),
  at('actsurrender', 0.4, (him) => jolt(him, 0.4)),
  ...[0, 1, 2, 3, 4, 5].map((i) =>
    at('actsurrender', 3.02 + i * 0.195, ({ G }) => {
      G.s.v += 0.5;
      G.key.v += 1;
    }),
  ),
  ...[0.75, 1.15, 1.5].map((s, i) =>
    at('die', s, (him) => {
      const { me, J } = him;
      jolt(him, 1.5 + i);
      spark(him, 'body', 10, { y: 2, z: 1.2 });
      me.fx?.emit('chips', {
        on: J.plate,
        x: 0.8 - 0.7 * i,
        y: 0.7 - 0.5 * i,
        z: 0.1,
        n: 5 + i,
        colors: ['red', 'yellow'],
      });
    }),
  ),
  at('die', BURST, (him) => {
    const { me } = him,
      o = { on: me.root, x: 0, y: 2.6, z: 0 };
    clink(him, 'all', 1.6, { y: 2.6, z: 1.4 });
    me.fx?.emit('chips', { ...o, n: 34, speed: 6, size: 0.09, colors: ['red', 'red', 'blue', 'blue', 'yellow'] });
    me.fx?.emit('sparks', { ...o, n: 22, speed: 6, spread: 1 });
    me.fx?.emit('puff', { ...o, n: 9, r: 0.34, speed: 4 });
  }),
  at('die', 2.97, (him) => clink(him, 'nut', 0.3, { y: 0 })),
];

// How each clip's effects follow each other: [part of the clip, what].
const BY_CLIP = {};
for (const [clip, p, effect] of EVENTS) (BY_CLIP[clip] ??= []).push([p, effect]);
// What has happened since the last picture. What lies too far back (the clip was entered in its middle) stays unheard.
export function happen(him) {
  const { asked, told } = him,
    act = asked.extra?.act ?? '',
    moded = asked.phase + (asked.mode ?? '') + act,
    id = BY_CLIP[moded] ? moded : asked.phase + act, // a mode left standing counts only where it has a clip of its own
    p = asked.p ?? 0,
    before = told.id === id && p >= told.p ? told.p : -1,
    effects = BY_CLIP[id];
  if (effects) for (const [at, effect] of effects) if (before < at && p >= at && p - at < 0.2) effect(him);
  told.id = id;
  told.p = p;
}
// Dust before the logs as long as they fly low.
export function dustOfLogs(him, dt) {
  const { P, J, asked } = him,
    way = abs(P.Y - him.ring),
    fast = way / dt;
  him.ring = P.Y;
  if (asked.phase !== 'strike' || asked.mode || asked.extra?.act || !(fast > 4 && fast < 40)) return;
  him.turned += way;
  if (him.turned <= 0.8) return;
  him.turned = 0;
  for (const o of [0, PI]) {
    if (J[o ? 'armR' : 'armL'].userData.off) continue;
    const a = -P.Y + o + 0.1;
    puff(him, 5.6 * cos(a), 5.6 * sin(a), 1, 0.24, { dir: [-sin(a), 0.25, cos(a)], speed: 2.4 });
  }
}
