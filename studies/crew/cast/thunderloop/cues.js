// What happens once in a clip: dust, sparks, slams, and what of him rattles from it. And what his pads do to the floor all the time.
import * as T from 'three';
import { clamp01 } from '../../../../game/src/core/math.js';
import { BEAD, PAD0, PADS, PIN, R } from './model.js';
import { OVER, PADAT, RAD, SIDE, TAU, rnd } from './numbers.js';
import { KX, THERE, X0, X1 } from './ride.js';
import { AWAYRINGS, DROP, FREE, FROM, HOME, LOOP, RINGS, SLIP, SPIN } from './rolling.js';
import {
  BURST,
  CHIN,
  EDGE,
  FEET,
  HOMEW,
  KNOCKS,
  LATE,
  LEANS,
  LIES,
  LOOSE,
  LOST,
  PLOP,
  PUSH,
  SET,
  SITS,
  SLAM,
  SPUN,
  STOP,
  TIP,
  TIPS,
  TOTAL,
  TRY,
  UPS,
  floorTime,
} from './times.js';
const { PI, abs, cos, floor, round, sin } = Math;
const v = new T.Vector3(); // only for the length of one call

const emit = ({ me }, name, o) => me.fx?.emit(name, o),
  dust = (him, x, z, n = 4, r = 0.2) => emit(him, 'puff', { on: him.J.all, x, y: 0.05, z, n, r }),
  ring = (him, x, y, z, r, life = 0.26, color = 'cream', wide = 0.05) =>
    emit(him, 'slash', { on: him.J.all, x, y, z, axis: [0, 1, 0], dir: [0, 0, 1], r, sweep: 6, wide, life, color });
// Both boots come down.
function land(him) {
  dust(him, -1.6, -0.6, 3, 0.16);
  dust(him, 1.6, 0.6, 3, 0.16);
  him.G.r.v += 1;
}
// His left boot strikes the floor and pushes him up.
function leftDown(him) {
  dust(him, 1.8, 1.2, 6, 0.22);
  emit(him, 'slam', { on: him.J.all, x: 1.8, y: 0, z: 1.2, r: 0.6, cracks: false, star: false });
}
// Sparks where the three pieces of the hoop meet.
function seams(him) {
  for (let i = 0; i < 3; i++) {
    const a = 120 * i * RAD;
    v.set(cos(a) * BEAD, sin(a) * BEAD, 0.6).applyMatrix4(him.ring);
    emit(him, 'sparks', {
      on: him.J.all,
      x: v.x,
      y: v.y,
      z: v.z,
      dir: [cos(a), 0.4, 0.8],
      n: 5,
      speed: 3,
      spread: 0.8,
      life: 0.35,
    });
  }
}
// The pad he looks at is clean, sheds a crumb, clicks round.
function shine(him) {
  v.set(cos(PADAT) * 2.75, sin(PADAT) * 2.75, 0.75).applyMatrix4(him.disk);
  emit(him, 'clink', { on: him.J.all, x: v.x, y: v.y, z: v.z, dir: [0.3, 0.3, 1], r: 0.3 });
}
function crumbs(him) {
  v.set(cos(PADAT) * 2.7, sin(PADAT) * 2.7, 0.8).applyMatrix4(him.disk);
  emit(him, 'puff', { on: him.J.all, x: v.x, y: v.y, z: v.z, dir: [0.4, -0.3, 0.6], n: 2, r: 0.1, speed: 1 });
}
function tick(him) {
  dust(him, him.P.x + 0.3, 0.3, 2, 0.1);
  him.G.r.v -= 0.5;
}

// Clip -> [second, what].
const CUES = {
  notice: [
    [
      0.33,
      (him) => {
        dust(him, 1.9, 1.1, 3, 0.18);
        dust(him, -1.9, -1.1, 3, 0.18);
        him.G.r.v -= 1.5;
      },
    ],
  ],
  wind: [
    [
      STOP,
      (him) => {
        ring(him, FROM, 0.15, 0, 1.6, 0.3);
        emit(him, 'slam', { on: him.J.all, x: FROM, y: 0, z: 0, r: 0.9, cracks: false, star: false });
        him.G.r.v += 2;
      },
    ],
  ],
  strike: [
    [
      0.0,
      (him) => {
        dust(him, FROM - 0.4, 0, 10, 0.36);
        emit(him, 'slam', { on: him.J.all, x: FROM, y: 0, z: 0, r: 0.8, cracks: false });
      },
    ],
    ...[0.35, 0.65, 0.95, 1.25, 1.55].map((a) => [
      a,
      (him) => {
        emit(him, 'puff', { on: him.J.all, x: him.P.x, y: 0.05, z: him.P.z, n: 4, r: 0.24 });
        emit(him, 'slash', {
          on: him.J.all,
          x: him.P.x,
          y: him.centre.y,
          z: him.P.z,
          axis: [sin(him.P.w), 0.4, cos(him.P.w)],
          dir: [cos(him.P.w), 0.3, -sin(him.P.w)],
          r: 1.4,
          sweep: -2.4,
          wide: 0.07,
          life: 0.24,
          color: 'cream',
        });
      },
    ]),
    [
      LOOP,
      (him) => {
        emit(him, 'slam', { on: him.J.all, x: him.P.x, y: 0, z: him.P.z, r: 1.6, cracks: true, star: false });
        dust(him, him.P.x, him.P.z, 8, 0.3);
      },
    ],
    ...[0.25, 0.42, 0.6, 0.8].map((k, i) => [
      LOOP + SPIN * k,
      (him) => ring(him, 0, 1.0 + i * 1.3, 0, 1.4, 0.26, 'cream', 0.06),
    ]),
  ],
  // The sound of it: a ring on the floor each time the edge comes round, quicker and quicker, and one great one at the end.
  recover: [
    ...RINGS.map((a, i) => [
      a,
      (him) => {
        ring(him, him.P.x, 0.12, him.P.z, 1.4 + 0.02 * i, 0.2, 'cream', 0.045);
        if (i % 2) dust(him, him.P.x + sin(him.P.w) * 2.9, him.P.z + cos(him.P.w) * 2.9, 2, 0.14);
      },
    ]),
    [
      LIES,
      (him) => {
        emit(him, 'slam', { on: him.J.all, x: 0, y: 0, z: -R, r: 1.7, cracks: false });
        for (let i = 0; i < 6; i++) dust(him, sin(i) * 3, -R + cos(i) * 3, 3, 0.22);
      },
    ],
    [LIES + 0.32, (him) => dust(him, 0, -R - 2, 4, 0.18)],
    [UPS + 0.34, leftDown],
    [
      TRY + 1.32,
      (him) => {
        emit(him, 'slam', { on: him.J.all, x: 0, y: 0, z: -R, r: 1.4, cracks: false, star: false });
        dust(him, 0, -2 * R, 6, 0.26);
      },
    ],
    [
      FEET,
      (him) => {
        land(him);
        him.G.r.v += 3;
      },
    ],
  ],
  windfetch: [
    [0.46, land],
    [1.55, (him) => dust(him, 1.9, 1.0, 3, 0.16)],
  ],
  strikefetch: [
    [
      0.0,
      (him) => {
        dust(him, 0, 0, 8, 0.3);
        ring(him, 0, 0.15, 0, 1.4);
      },
    ],
    [0.27, (him) => dust(him, 1.9, 1.0, 5, 0.18)],
    [0.72, (him) => dust(him, him.P.x, him.P.z, 6, 0.24)],
    [
      1.62,
      (him) => {
        dust(him, him.P.x, him.P.z, 8, 0.3);
      },
    ],
    [1.93, (him) => dust(him, 1.9, 1.0, 4, 0.16)],
  ],
  recoverfetch: [
    [
      0.0,
      (him) => {
        emit(him, 'clink', { on: him.J.hub, x: 0, y: 1.5, z: 1.3, dir: [0, 0.5, 1], r: 0.6 });
        dust(him, him.P.x, him.P.z, 9, 0.3);
        him.G.s0.v += 4;
        him.G.s1.v += 4;
      },
    ],
    [0.75, (him) => dust(him, him.P.x, him.P.z, 5, 0.22)],
    [1.27, land],
  ],
  gasp: [[0.33, land]],
  panic: [0.17, 0.34, 0.51, 0.68, 0.85, 1.02, 1.2, 1.37].map((a) => [a, (him) => dust(him, him.P.x, 0, 3, 0.18)]),
  laugh: [0.3, 0.68, 1.05, 1.38].map((a) => [a, (him) => dust(him, him.P.x, 0, 2, 0.13)]),
  stun: [
    [
      0.02,
      (him) => emit(him, 'chips', { on: him.J.hub, x: 0, y: 0.4, z: 1.45, dir: [0, 0.4, 1], n: 4, colors: ['yellow'] }),
    ],
  ],
  actfidget: [
    ...[0.73, 1.18, 1.63].map((a) => [a, tick]),
    [2.6, crumbs],
    [2.82, crumbs],
    [3.04, crumbs],
    [3.4, shine],
    [3.75, shine],
    [
      5.2,
      (him) => {
        v.set(2.8, -0.9, 0.6).applyMatrix4(him.disk);
        emit(him, 'clink', { on: him.J.all, x: v.x, y: v.y, z: v.z, dir: [1, 0, 0.6], r: 0.35 });
      },
    ],
    [
      7.54,
      (him) => {
        dust(him, 2.4, 1.2, 6, 0.22);
      },
    ],
  ],
  acthelps: [
    [PUSH + 0.02, (him) => dust(him, X0 - 1.9, -1.1, 4, 0.18)],
    ...THERE.slice(0, 3).map((a, k) => [a, (him) => dust(him, KX[k], 2.9, 2, 0.11)]),
    [
      SLAM,
      (him) => {
        emit(him, 'slam', { on: him.J.all, x: X1, y: 0.05, z: 0, r: 1.1, cracks: false, star: false });
        dust(him, X1, 2.9, 5, 0.2);
        him.G.a.v += 0.5;
      },
    ],
    [
      PLOP,
      (him) => {
        emit(him, 'puff', { on: him.J.all, x: him.P.x, y: 2 * R + 0.2, z: 0.1, n: 3, r: 0.12 });
        him.G.a.v += 0.7;
      },
    ],
    [HOMEW + 0.04, (him) => dust(him, X1 + 1.9, 1.1, 4, 0.18)],
    [SET - 0.12, (him) => dust(him, X0 - 1.9, -1.1, 3, 0.16)],
    [SET + 0.32, (him) => dust(him, X0 - 0.7, 2.75, 2, 0.1)],
  ],
  actdisarmed: [
    [
      0.0,
      (him) => {
        emit(him, 'clink', { on: him.J.hub, x: 0, y: -PIN, z: 1.35, dir: [0.2, 0.3, 1], r: 0.55 });
        emit(him, 'sparks', { on: him.J.hub, x: 0, y: -PIN, z: 1.2, dir: [0.3, 0.6, 1], n: 16 });
      },
    ],
    [0.155, (him) => him.fell && leftDown(him)],
    [0.54, (him) => dust(him, 0, -SLIP, 5, 0.22)],
    [0.72, (him) => dust(him, -1.9, -1.1, 3, 0.16)],
    ...[0.4, 0.75, 1.1].map((a) => [LOOSE + a, (him) => dust(him, him.P.x, him.P.z, 3, 0.18)]),
    ...AWAYRINGS.map((a) => [LOOSE + a, (him) => ring(him, HOME[0], 0.12, HOME[1], 1.4, 0.2, 'cream', 0.045)]),
    [
      LOOSE + FREE + DROP,
      (him) => emit(him, 'slam', { on: him.J.all, x: HOME[0], y: 0, z: HOME[1], r: 1.5, cracks: false }),
    ],
    [SPUN + 0.4 + LATE, (him) => ring(him, SIDE + 0.8, 2.2, 0.2, 1.1, 0.3)],
    [SPUN + 0.8 + LATE, (him) => ring(him, SIDE + 0.8, 3.4, 0.2, 1.1, 0.3)],
    [LOST + LATE, (him) => emit(him, 'sparks', { on: him.J.hub, x: 0, y: -PIN, z: 0.5, dir: [0, 0.2, 1], n: 12 })],
    [
      SITS + LATE,
      (him) => {
        dust(him, SIDE, 0.4, 9, 0.28);
        him.G.rx.v += 2;
      },
    ],
  ],
  die: [
    [
      0.0,
      (him) =>
        emit(him, 'chips', { on: him.J.hub, x: 0, y: 0.4, z: 1.45, dir: [0, 0.3, 1], n: 6, colors: ['yellow', 'red'] }),
    ],
    ...KNOCKS.map((a, i) => [
      a,
      (him) => {
        seams(him);
        dust(him, -1.1, 0.2, 3 + 2 * i, 0.2 + 0.05 * i);
        dust(him, 1.1, 0.2, 3 + 2 * i, 0.2 + 0.05 * i);
        emit(him, 'slam', { on: him.J.all, x: him.P.x, y: 0, z: 0, r: 0.55 + 0.25 * i, cracks: false, star: false });
      },
    ]),
    [
      BURST,
      (him) => {
        emit(him, 'slam', { on: him.J.all, x: 0, y: 0, z: 0, r: 2.1 });
        emit(him, 'puff', { on: him.J.all, x: 0, y: 3.4, z: 0, kind: 'steam', n: 12, r: 0.4, speed: 3 });
        emit(him, 'chips', {
          on: him.J.all,
          x: 0,
          y: 3.6,
          z: 0,
          n: 20,
          speed: 5,
          colors: ['red', 'yellow', 'blue', 'steel'],
        });
        ring(him, 0, 3, 0, 1.7, 0.3, 'cream', 0.08);
      },
    ],
    [BURST + CHIN, (him) => dust(him, 0.1, 0.7, 7, 0.26)],
    [BURST + 0.3, (him) => dust(him, 3.2, 0.3, 4, 0.2)],
    [BURST + LEANS, (him) => dust(him, 1.4, 0.8, 4, 0.18)],
    [
      BURST + 0.82,
      (him) => {
        dust(him, -0.8, -4.4, 4, 0.22);
        dust(him, 2.6, -4.4, 4, 0.22);
      },
    ],
    [BURST + EDGE, (him) => dust(him, OVER[0], OVER[1], 4, 0.2)],
    [
      BURST + TIP + TIPS,
      (him) => {
        dust(him, -6.4, -1, 3, 0.2);
        dust(him, -3, -1.4, 3, 0.2);
      },
    ],
    [BURST + 2.5, (him) => dust(him, 1.6, 3.7, 3, 0.12)],
  ],
};
// How many seconds the 0..1 of these clips are.
const LONG = {
  notice: TOTAL.notice,
  wind: TOTAL.wind,
  strike: TOTAL.strike,
  recover: TOTAL.recover,
  windfetch: TOTAL.fWind,
  strikefetch: TOTAL.fetch,
  recoverfetch: TOTAL.fRec,
  gasp: TOTAL.gasp,
  panic: TOTAL.panic,
  laugh: TOTAL.laugh,
  stun: TOTAL.stun,
  actfidget: TOTAL.fidget,
  acthelps: TOTAL.helps,
  actdisarmed: TOTAL.disarmed,
  die: TOTAL.die,
};
// Everything whose time has come since the last picture, unless that is long past.
export function playCues(him) {
  const { asked, cue } = him,
    { phase } = asked,
    gags = phase === 'idle' && him.gag >= 0, // the gags of Fidget, while he only stands there
    key = gags
      ? 'actfidget'
      : asked.mode === 'fetch' && CUES[phase + 'fetch'] // a mode left standing does not count
        ? phase + 'fetch'
        : phase + (phase === 'act' ? (asked.extra?.act ?? '') : ''),
    s = gags ? him.gag : clamp01(asked.p ?? 0) * (LONG[key] ?? 1),
    u = him.fell && key === 'actdisarmed' ? floorTime(s) : s;
  if (key !== cue.clip || u < cue.at) {
    cue.at = -1e-6;
    cue.clip = key;
  }
  for (const [at, what] of CUES[key] ?? []) if (at > cue.at && at <= u && u - at < 0.2) what(him);
  cue.at = u;
}

// Thunder: each pad that comes down claps up dust, more of it the harder he drives.
export function thunder(him, dt) {
  const { J, P, asked, cue } = him,
    pad = floor((-PI / 2 - PAD0 - P.f) / (TAU / PADS)),
    isNew = pad !== cue.pad;
  cue.pad = pad;
  cue.nextPuff -= dt;
  if (!isNew || cue.nextPuff > 0 || P.burst >= 0 || P.free || P.lift >= 0.1 || abs(P.a) >= 0.9) return;
  cue.nextPuff = 0.055;
  if (asked.phase === 'idle' && !(asked.move > 0)) return;
  const g = P.grind;
  emit(him, 'puff', {
    on: J.all,
    x: P.x + (g > 0 ? 0.9 : 0),
    y: 0.04,
    z: P.z + 0.5 * cos(P.w),
    n: 1 + round(2 * g),
    r: 0.09 + 0.12 * g,
    speed: 1 + g,
  });
}
// Steel on the floor: sparks and dust while the hoop spins faster than it rolls.
export function burnPads(him, dt) {
  const { J, P, cue } = him;
  cue.nextSpark -= dt;
  if (P.grind <= 0 || cue.nextSpark > 0 || P.burst >= 0) return;
  cue.nextSpark = 0.045;
  const s = P.back ? 1 : -1,
    cx = cos(P.w),
    cz = -sin(P.w);
  emit(him, 'sparks', {
    on: J.all,
    x: P.x,
    y: 0.08,
    z: P.z + 0.5 * cos(P.w),
    dir: [s * cx, 0.35, s * cz],
    n: 2 + round(5 * P.grind),
    speed: 3 + 5 * P.grind,
    spread: 0.35,
    life: 0.45,
  });
  if (rnd(floor(P.t * 60)) < 0.3 + 0.4 * P.grind)
    emit(him, 'puff', {
      on: J.all,
      x: P.x + s * cx * 0.8,
      y: 0.1,
      z: P.z + s * cz * 0.8,
      dir: [s * cx, 0.4, s * cz],
      n: 1,
      r: 0.16 + 0.2 * P.grind,
      speed: 2,
    });
}
