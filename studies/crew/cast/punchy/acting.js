// How Punchy moves. He is small and his fist is not: whatever the fist does, he has to go along.
// Poses say where he is, where his boots stand and where the ball of his wrist is (all in his own space on the floor); `apply()` then turns
// drum, king-pin and the ten bars of the lattice so that they reach it. Shorter or longer than the lattice can be, the fist gives way.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, now } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { STAND, HALF, HIP, ANKLE, ROD, SHOULDER, RAIL, CELLS, BAR, BALL, SHUT, OPEN, PLATE, LOW } from './model.js';
import { weld } from '../../kit/weld.js';
import { springOf as spring, run } from '../../kit/springs.js';
const { exp, floor, round, hypot, atan2, asin, acos } = Math,
  U = 1 / SCALE,
  TAU = 2 * PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k;
const UPTO = 1.75,
  LONG = BAR * CELLS,
  SHORTEST = RAIL + BALL + LONG * cos(SHUT),
  LONGEST = RAIL + BALL + LONG * cos(OPEN),
  REST = [3.3, LOW, 0.7],
  FLAT = PI / 2;
export const CARD = {
  name: 'Punchy',
  line: 'A very small bully with one very big idea.',
  weapon: 'Shoots his giant fist out on a scissor lattice; it is heavier than he is and takes him along',
  tool: 'Sidestep and he flies past. Hit the steel latch at his shoulder: the lattice jams, he reels it in with his feet and the arm comes off',
  helps: 'His arm becomes a lift that carries the little ones up to high ledges',
  size: [1.75, 1.95, 12],
};
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'Big punch!': [
    ['notice', 0.6],
    ['wind', 1.7],
    ['strike', 1.22],
    ['recover', 2.7],
  ],
  'Jack-drop': [
    ['notice', 0.45],
    ['wind', 1.7, { mode: 'jack' }],
    ['strike', 0.95, { mode: 'jack' }],
    ['recover', 1.5, { mode: 'jack' }],
  ],
  Walk: [['idle', 2.85, { move: 1 }]],
  Fidget: [['idle', 9, { calm: true }]],
  Laugh: [['laugh', 2]],
  Gasp: [['gasp', 0.75]],
  Panic: [['panic', 1.6]],
  Fume: [['fume', 0.95]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 1.9, { hit: 1 }]],
  Disarmed: [...act('disarmed', 5.4), ...act('surrender', 4)],
  Surrender: act('surrender', 4),
  Helps: [...act('helps', 4), ...act('helps', 4)],
  Waves: act('waves', 4),
  'Knocked out': [['die', 3.1]],
};
const CYCLE = 0.95,
  STANDS = 0.56,
  WALK = 1.15 * U,
  BURST = 0.72,
  DIE = 3.1;
// Two clips run by the clock of an older, tighter version; these say which old moment (0..1) belongs to which second. FIRE holds the picture "the fist is gone", TOW walks home faster and tugs twice.
const FIRE = [
    [0, 0],
    [0.13, 0.124],
    [0.33, 0.165],
    [1.22, 1],
  ],
  TOW = [
    [0, 0],
    [0.7, 0.24],
    [1.2, 0.5],
    [1.88, 0.67],
    [2.7, 1],
  ],
  clockOf = (l, x, i = 0, o = 1) => {
    let k = 1;
    while (k < l.length - 1 && x > l[k][i]) k++;
    const a = l[k - 1],
      b = l[k];
    return a[o] + ((b[o] - a[o]) * (x - a[i])) / (b[i] - a[i]);
  };

const HULL = [-1, 1]
  .flatMap((i) =>
    [-1, 1].flatMap((j) =>
      [
        [i * 1.6, j * 0.78, 1],
        [i * 1.18, j * 1.22, 1],
        [i * 1.4, j * 0.7, 1.13],
      ].flatMap(([x, y, z]) => [V(x, y, 0.82 * z), V(x, y, -0.82 * z)]),
    ),
  )
  .concat(
    [-1, 1].flatMap((i) => [
      V(i * 0.95, -0.9, 1.25),
      V(i * 0.95, 0.95, 1.25),
      V(i * 1.0, -0.85, -1.1),
      V(i * 1.0, 0.85, -1.1),
      V(i * 0.6, 1.5, -0.1),
    ]),
    [-0.8, 0.8].flatMap((y) => [V(2.85, y, -0.85), V(2.85, y, -0.2)]),
    [-1, 1].flatMap((i) =>
      [0, 1, 2, 3, 4, 5].map((k) => V(i * HIP[0] + 0.42 * cos((k * PI) / 3), -1.33, 0.42 * sin((k * PI) / 3))),
    ),
  );
const SOLE = [
  [-0.45, -0.74],
  [0.45, -0.74],
  [0.66, -0.5],
  [-0.66, -0.5],
  [0.66, 0.46],
  [-0.66, 0.46],
  [0.33, 1.08],
  [-0.33, 1.08],
].map(([x, z]) => V(x, 0, z));

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 });
  me.tip = J.glove;
  // x y z: his middle, off its place at rest. fx fz: where his boots belong (follows x z unless a pose holds them). gx gy gz: ball of the wrist.
  // ga gb gc: how the fist is turned (pitch, yaw, roll); gf 1 = it follows the lattice. For each boot x outwards, y, z, p pitch, w yaw, h 1 = it dangles from him.
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    fx: null,
    fz: null,
    gx: REST[0],
    gy: REST[1],
    gz: REST[2],
    ga: 0,
    gb: 0.14,
    gc: 0,
    gf: 0,
    off: 0,
    ow: 0,
    op: 0,
    oa: OPEN,
    key: 0,
    shake: 0,
    strain: 0,
    grip: 0,
    guest: 0,
    lag: 0,
    squash: 0,
    soot: 1,
    cheer: 0,
    boom: -1,
    plate: 0,
    crack: 0,
    free: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    p0: 0,
    w0: 0.14,
    h0: 0,
    x1: 0,
    y1: 0,
    z1: 0,
    p1: 0,
    w1: 0.14,
    h1: 0,
    r0: 0,
    r1: 0,
  });
  let P = fresh(),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    speed = null,
    winks = 0,
    last = { k: '', p: 0 },
    wound = 0,
    armLong = 0;
  const G = {
    rx: spring(11, 0.17, 0.3, 0.3),
    rz: spring(10, 0.17, 0.3, 0.3),
    y: spring(18, 0.24, 0.25, 0.25),
    grip: spring(23, 0.12, 0, 1.5),
    key: spring(40, 0.16, 0.8, 0.8),
    ga: spring(16, 0.14, 0, 0.4),
    gc: spring(14, 0.14, 0, 0.4),
    ring: spring(44, 0.07, 0, 0.35),
    plate: spring(70, 0.1, 0, 0.06),
  };

  // A move as a list of stations: [when, { numbers }, how]. how: 'in' speeds up, 'out' slows down, 'lin'; else both. A number not named keeps its last value.
  const HOW = { in: (u) => u * u, out: (u) => 1 - (1 - u) ** 2, lin: (u) => u, slam: (u) => u ** 3 };
  function track(p, list) {
    const seen = {};
    for (const [, o] of list) for (const n in o) seen[n] = 1;
    for (const n in seen) {
      let a = P[n],
        ta = 0,
        v = null;
      for (const [t, o, how] of list) {
        if (!(n in o)) continue;
        const b = o[n] === null ? P[n] : o[n];
        if (p <= t) {
          const u = t > ta ? clamp01((p - ta) / (t - ta)) : 1;
          v = mix(a, b, (HOW[how] ?? ease)(u));
          break;
        }
        a = b;
        ta = t;
      }
      P[n] = v ?? a;
    }
  }
  const put = (i, o) => {
      for (const n in o) P[n + i] = o[n];
    },
    both = (o) => (put(0, o), put(1, o));
  // Steps measured by the way he goes: a standing sole stays where it is, forwards or backwards.
  function steps(way, k = 1, a = 0.62) {
    for (let i = 0; i < 2; i++) {
      const u = (((way / ((2 * a) / STANDS) + i / 2) % 1) + 1) % 1;
      if (u < STANDS) {
        P['z' + i] = k * a * (1 - (2 * u) / STANDS);
        P['y' + i] = P['p' + i] = 0;
      } else {
        const s = (u - STANDS) / (1 - STANDS);
        P['z' + i] = -k * a * cos(PI * s);
        P['y' + i] = 0.34 * k * sin(PI * s);
        P['p' + i] = 0.4 * k * sin(TAU * s);
      }
    }
  }

  // Waddle, waddle, heave: the fist stands on the floor, he walks past it and swings it on.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * WALK,
      k = min(1, m * 1.4),
      a = min(0.95, (v * CYCLE * STANDS) / 2),
      u = (((t / CYCLE) % 1) + 1) % 1,
      g = 0.6,
      reach = min(1.05, (v * CYCLE * g) / 2);
    for (let i = 0; i < 2; i++) {
      const w = (u + i / 2) % 1;
      if (w < STANDS) put(i, { z: a * (1 - (2 * w) / STANDS) * k });
      else {
        const s = (w - STANDS) / (1 - STANDS);
        put(i, { z: -a * cos(PI * s) * k, y: 0.36 * k * sin(PI * s), p: 0.42 * k * sin(TAU * s) });
      }
    }
    const q = (u - STANDS / 2) * TAU,
      w = (u + 0.3) % 1,
      lift = w > g ? sin((PI * (w - g)) / (1 - g)) : 0,
      mid = 1.75;
    P.gz = mix(P.gz, w < g ? mid + reach * (1 - (2 * w) / g) : mid - reach * cos((PI * (w - g)) / (1 - g)), k);
    P.gy = LOW + 0.85 * lift * k;
    P.gx = 2.7 + 0.15 * lift;
    P.ga = -0.25 * lift * k;
    P.gb = 0.1;
    P.x = -0.16 * k * cos(q) - 0.12 * lift * k;
    P.rz = (0.1 * cos(q - 0.35) + 0.2 * lift) * k;
    P.ry = (0.08 * sin(q) - 0.14 * cos((w - g) * 4) * (w > g ? 1 : 0)) * k;
    P.y = (0.04 + 0.09 * abs(cos(q)) - 0.12 * lift) * k;
    P.rx = (0.09 - 0.16 * lift) * k;
    P.grip = 0.2 * k;
  }

  function aim({
    time: t = 0,
    phase: k = 'idle',
    p = 0,
    move: m = 0,
    flash = 0,
    mode = '',
    yaw = 0,
    reduce = false,
    extra,
  }) {
    P = fresh();
    extra = extra ?? {};
    const calm = reduce ? 0.35 : 1,
      F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0, flinch: 0, k: 1 };
    P.F = F;
    P.t = t;
    P.p = p;
    P.calm = calm;
    P.dizzy = 0;
    // At rest the fist lies on the floor beside him and he leans a little against its weight.
    P.y = 0.03 * sin(t * 4.4) * calm;
    P.rz = 0.05 + 0.03 * sin(t * 2.2) * calm;
    P.x = -0.05;
    P.ry = 0.05 * sin(t * 1.1 + 1) * calm;
    if (k === 'idle') walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 11);
    if (f.mood && !['held', 'thrown'].includes(k)) emote(t, k, p, f, F, calm);
    if (k === 'wind') (mode === 'jack' ? climb : heave)(t, p, F, calm);
    else if (k === 'strike') (mode === 'jack' ? drop : fire)(t, p, F, calm);
    else if (k === 'recover') (mode === 'jack' ? alight : tow)(t, p, F, calm);
    else if (k === 'stun') dizzy(t, p, F, calm);
    else if (k === 'act') (({ disarmed, surrender, helps, waves })[extra.act] ?? drum)(t, p, F, calm, extra);
    else if (k === 'die') launch(t, p, F, calm);
    else if (k === 'sleep') {
      const b = 0.5 + 0.5 * sin(t * 1.7);
      P.y = -0.95;
      P.rz = -0.3;
      P.x = 0.25;
      both({ z: 1.35, p: -0.9, x: 0.15 });
      P.rx = 0.05 * b;
      P.key = 0.3 * b;
      F.mood = 'sleepy';
    } else if (k === 'held') {
      P.y = 1.1;
      P.rx = 0.15 * sin(t * 6);
      P.rz = 0.25 + 0.15 * sin(t * 4.5);
      both({ h: 1 });
      for (const i of [0, 1]) P['p' + i] = 0.8 * sin(t * 15 + i * PI);
      P.gx = 2.9 + 0.7 * sin(t * 4.5);
      P.gy = 1.9 + 0.15 * sin(t * 9);
      P.gz = 0.6 * cos(t * 4.5);
      P.ga = 1.2;
      P.gb = 0;
      F.mood = f.mood;
    } else if (k === 'thrown') {
      P.y = 1.2;
      P.rx = t * 7;
      both({ h: 1 });
      P.gx = 2.6;
      P.gy = STAND + 1.2 + 4 * cos(t * 7 + 2);
      P.gz = -4 * sin(t * 7 + 2);
      P.gf = 1;
      F.mood = 'shock';
    } else if (k === 'idle' && extra.calm) fidget(t, F, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle') P.rx -= 0.2 * clamp01(flash);
  }

  // ---- the big punch. Heave it up, wind it back, aim along it. Fire: the lattice shoots out, the fist is gone, and then it is his turn.
  // He backs off first to make room for it, so that the fist never flies further than 3.4 m from where he stood.
  const ROOM = -1.95,
    back = (by, boots = 1, fist = 1) => {
      P.z += by;
      P.fz = (P.fz ?? P.z - by) + by * boots;
      P.gz += by * fist;
    };
  function heave(t, p, F, calm) {
    const wob = sin(t * 9) * calm,
      up = ease((p - 0.12) / 0.2),
      hang = ease((p - 0.82) / 0.08);
    track(p, [
      [0.12, { y: -0.42, rz: -0.2, rx: 0.16, x: 0.15 }],
      [0.32, { y: 0.05, rz: 0.24, rx: -0.16, x: -0.35, ry: 0.1, gx: 3.3, gy: 3.3, gz: 0.4, gb: 0, gf: 0.5 }],
      [0.4, { y: -0.1, rz: 0.16 }],
      [0.75, { ry: 0.5, z: -0.35, rx: -0.12, gx: 3.35, gy: 3.2, gz: -0.7, gf: 0.75, key: -9 }, 'lin'],
      [0.85, { y: -0.36, rx: -0.24, rz: 0.12, z: -0.5, gy: 2.9, gz: -1.1, ry: 0.62 }],
      [1, { y: -0.42, z: -0.55 }],
    ]);
    P.fx = 0;
    P.fz = 0;
    put(0, { x: 0.25 * up, z: 0.5 * up, w: 0.2 });
    put(1, { x: 0.12 * up, z: -0.6 * up, w: 0.5 });
    {
      const by = ROOM * ease((p - 0.34) / 0.4),
        b = beat(p, 0.32, 0.37, 0.7, 0.76),
        a = P.z0,
        c = P.z1;
      if (b > 0) {
        steps(by, 1);
        P.z0 = mix(a, P.z0, b);
        P.z1 = mix(c, P.z1, b);
        for (const n of ['y0', 'y1', 'p0', 'p1']) P[n] *= b;
        const hop = 0.28 * (sin(PI * clamp01((p - 0.32) / 0.05)) + sin(PI * clamp01((p - 0.7) / 0.06)));
        P.y0 += hop;
        P.y1 += hop;
      }
      back(by);
    }
    P.gy += up * (1 - hang) * (0.16 * wob + 0.05 * sin(t * 23));
    P.rz += 0.05 * up * wob * (1 - hang);
    P.gc = 0.12 * up * wob;
    P.shake = 0.3 * up + 0.8 * hang;
    P.strain = up;
    F.mood = p < 0.32 ? 'grit' : p < 0.55 ? 'angry' : p < 0.8 ? 'wink' : 'manic';
    F.look = -0.6 * ease((p - 0.4) / 0.2);
    F.glow = 0.3 * p + 0.5 * hang;
    F.brow = -0.6 * hang;
    F.up = p < 0.3 ? 0 : 0.1;
  }
  function fire(t, p, F, calm) {
    const s = p * 1.22,
      gone = beat(s, 0.1, 0.16, 0.3, 0.36);
    p = clockOf(FIRE, s); // `gone`: full reach, boots still on the floor, and it dawns on him
    // Boots: they stand for as long as they can, then they are pulled out of the ground and trail behind him.
    const go = ease((p - 0.17) / 0.05),
      slide = ease((p - 0.4) / 0.06);
    P.fx = 0;
    P.fz = mix(0, 4.2, ease((p - 0.7) / 0.1));
    put(0, { x: 0.25, z: 0.5, w: 0.2 });
    put(1, { x: 0.12, z: -0.6, w: 0.5 });
    Object.assign(P, {
      y: -0.42,
      z: -0.55,
      rx: -0.24,
      ry: 0.62,
      rz: 0.12,
      gx: 3.35,
      gy: 2.9,
      gz: -1.1,
      gb: 0,
      gf: 0.75,
      key: -9,
    });
    track(p, [
      [0.055, { ry: -0.42, rx: 0.3, y: 0, z: 0.3, rz: -0.05 }, 'out'],
      [0.075, { gx: 1.9, gy: 2.1, gz: 5.6, gf: 1, key: 9 }, 'out'],
      [0.17, { ry: -0.5, rx: 0.42, z: 0.5, gz: 6.1, gy: 2.0 }],
      [0.36, { z: 3.0, y: 0.75, rx: 0.98, ry: -0.2, rz: -0.25, gz: 6.3, gx: 1.95, gf: 0 }, 'out'],
      [0.4, { gy: LOW, ga: 0, gb: 0.1 }, 'in'],
      [0.52, { y: -1.0, rx: 0.8, rz: 0.1, z: 3.6, ry: 0 }, 'in'],
      [0.66, { z: 4.6, gz: 6.45, ry: 0.1 }, 'out'],
      [0.74, { y: -0.55, rx: -0.35, z: 4.15 }],
      [0.84, { y: -1.06, rx: -0.3, rz: 0.12 }, 'in'],
      [1, { rx: -0.22, z: 4.1 }],
    ]);
    P.rx += 0.16 * gone;
    P.z += 0.18 * gone;
    P.gx += 0.05 * sin(s * 95) * gone * calm;
    P.gy += 0.04 * sin(s * 81) * gone * calm;
    P.p0 += 0.22 * gone;
    P.p1 += 0.3 * gone;
    const sit = ease((p - 0.72) / 0.12),
      h = go * (1 - sit);
    both({ h });
    for (const i of [0, 1]) {
      P['p' + i] = h * (0.9 + 0.35 * sin(t * 26 + i * 2) * (1 - slide)) - 0.95 * sit;
      P['z' + i] = mix(P['z' + i], 1.45, sit);
      P['x' + i] = mix(P['x' + i], 0.2, sit);
    }
    P.grip = 2.0 * go * (1 - sit);
    P.shake = 0.35 * slide * (1 - sit);
    back(ROOM);
    F.mood = s < 0.15 ? 'bellow' : p < 0.5 ? 'shock' : p < 0.76 ? 'stun' : 'dazed';
    F.glow = 0.8 * (1 - p * 3);
    F.up = p > 0.17 && p < 0.5 ? 0.3 : 0;
    F.k = 1;
    F.brow = gone;
  }
  // The fist stays where it is. He walks home, the lattice gets longer, he hangs on it with both heels, and then it comes all at once.
  function tow(t, p, F, calm) {
    const s = p * 2.7,
      tugs = beat(s, 1.22, 1.38, 1.5, 1.57) + 1.25 * beat(s, 1.6, 1.74, 1.82, 1.88),
      slipped = ease((s - 1.62) / 0.14) * (1 - ease((s - 1.88) / 0.08)),
      plod = beat(s, 0.7, 0.78, 1.14, 1.22);
    p = clockOf(TOW, s);
    const up = ease((p - 0.12) / 0.08),
      pull = ease((p - 0.23) / 0.03),
      tug = pull * (1 - ease((p - 0.68) / 0.03)),
      hit = beat(p, 0.74, 0.765, 0.78, 0.86);
    Object.assign(P, { y: -1.06, z: 4.1, rx: -0.22, rz: 0.12, ry: 0.1, gx: 1.95, gz: 6.45, gb: 0.1, key: 9 });
    track(p, [
      [0.12, { y: -1.0, rx: -0.12 }],
      [0.2, { y: 0, rx: 0.05, rz: 0.05 }],
      [0.26, { ry: 0.12, rx: -0.3, z: 4.1 }],
      [0.5, { z: 0.35, rx: -0.42 }, 'lin'],
      [0.67, { z: 0.05, y: -0.35, rx: -0.55, gx: 2.0 }],
      [0.72, { z: -0.35, rx: -0.75 }, 'in'],
      [0.755, { gx: 2.75, gz: 1.35, gy: LOW + 0.25 }, 'in'],
      [0.8, { y: -0.2, rx: 0.12, gz: 1.0, gy: LOW, gx: REST[0], z: -0.55, key: 0 }],
      [0.92, { y: 0, z: -0.3, gb: 0.14 }],
      [1, { z: 0, gz: REST[2], rx: 0, ry: 0, x: -0.05 }],
    ]);
    if (p < 0.21) both({ z: mix(1.45, 0, up), p: -0.95 * (1 - up), y: 0.3 * sin(PI * up), x: 0.2 * (1 - up) });
    else if (p < 0.5) steps(P.z, pull);
    else if (p < 0.72) {
      const h = ease((p - 0.5) / 0.04);
      steps(0.35, 1 - h);
      P.fz = mix(P.z, 0.7, h);
      for (const i of [0, 1]) {
        P['p' + i] -= 0.5 * h;
        P['z' + i] += 0.3 * sides[i] * h;
      }
    } else {
      const a = ease((p - 0.72) / 0.04),
        hop = sin(PI * clamp01((p - 0.72) / 0.05));
      P.fz = mix(0.7, P.z, a);
      for (const i of [0, 1])
        put(i, { z: (0.3 * sides[i] + (i ? 0.2 : -0.2)) * (1 - a), p: -0.5 * (1 - a), y: 0.25 * hop });
    }
    P.rx += 0.2 * beat(s, 1.16, 1.22, 1.24, 1.36) - 0.24 * tugs + 0.24 * beat(s, 1.5, 1.57, 1.59, 1.7);
    P.z -= 0.36 * tugs;
    P.y -= 0.12 * tugs;
    P.z1 += 0.5 * slipped;
    P.p1 -= 0.2 * slipped;
    P.rz += 0.1 * sin(s * 27) * plod;
    P.y += 0.1 * abs(sin(s * 27)) * plod;
    P.rx += 0.1 * sin(s * 54) * plod;
    P.shake = 0.9 * tug * ease((p - 0.48) / 0.04);
    P.strain = tug;
    P.rx += -0.35 * hit;
    P.y += 0.35 * hit;
    P.dizzy = 1 - ease((p - 0.1) / 0.05);
    P.grip = 1.2 * hit;
    {
      const u = ease((p - 0.81) / 0.15),
        b = beat(p, 0.8, 0.83, 0.94, 0.98);
      if (b > 0) steps(P.z + ROOM * (1 - u), b);
      back(ROOM * (1 - u));
    }
    F.mood =
      p < 0.13
        ? 'dazed'
        : p < 0.24
          ? 'shock'
          : p < 0.48
            ? 'angry'
            : p < 0.71
              ? s > 1.53 && s < 1.62
                ? 'stun'
                : 'grit'
              : p < 0.8
                ? 'shock'
                : p < 0.9
                  ? 'stun'
                  : 'smug';
    F.look = p < 0.24 && p > 0.13 ? 0.7 : 0;
    F.brow = p > 0.13 && p < 0.24 ? 1 : 0;
  }

  // ---- the jack-drop: the lattice is a lift as well. Up he goes on his own fist; at the top he picks it up from under himself.
  function climb(t, p, F, calm) {
    const rise = ease((p - 0.3) / 0.5),
      notch = rise * 6,
      step = (floor(notch) + ease((notch % 1) / 0.45)) / 6,
      sway = sin(t * 3.4) * rise * calm;
    track(p, [
      [0.14, { y: -0.4, rx: 0.12, rz: -0.12 }],
      [0.26, { y: 0.1, rz: 0.2, gy: 2.5, gx: 2.45, gz: 1.6, gb: 0 }],
      [0.33, { y: -0.12, rz: 0.02, gy: 1.5, ga: 0.95, gz: 1.75 }, 'in'],
    ]);
    if (p >= 0.33) {
      P.gy = 1.5;
      P.ga = 0.95;
      P.gz = 1.75;
      P.gb = 0;
      P.gx = 2.45;
    }
    P.y += 3.75 * step;
    P.z = 1.0 * step + 0.12 * sway;
    P.x = 0.14 * sway;
    P.rz += 0.13 * sway + 0.05 * step;
    P.rx += 0.12 * step;
    P.key += 7 * step;
    const h = ease(rise * 6);
    both({ h });
    for (const i of [0, 1]) P['p' + i] = h * 0.45 * sin(t * 9 + i * PI);
    P.fz = 0;
    P.shake = 0.25 * rise;
    P.strain = rise;
    F.mood = p < 0.33 ? 'grit' : p < 0.8 ? 'smug' : 'manic';
    F.up = -0.8 * rise;
    F.glow = 0.5 * ease((p - 0.75) / 0.2);
    F.brow = -0.5 * rise;
  }
  function drop(t, p, F, calm) {
    Object.assign(P, { y: 3.63, z: 1, rx: 0.12, rz: 0.07, gx: 2.45, gy: 1.5, gz: 1.75, ga: 0.95, gb: 0, key: 7 });
    track(p, [
      [0.1, { y: 3.3, rx: -0.1 }],
      [0.2, { y: 5.3, rx: -0.25, z: 1.5 }, 'out'],
      [0.35, { gy: 9.3, gz: 3.0, ga: -0.9, gx: 2.3 }],
      [0.36, { y: 6.1, rx: 0.1, z: 2.0 }],
      [0.47, { gy: 1.4, gz: 4.7, ga: 1.05, gx: 1.7 }, 'slam'],
      [0.5, { y: 3.9, rx: 0.55, z: 2.9 }, 'in'],
      [0.62, { y: 2.1, z: 3.0, rx: 0.3 }],
      [0.74, { y: 2.6, z: 2.6, rx: -0.1 }, 'out'],
      [0.86, { y: -0.3, z: 2.4, rx: 0.1, gz: 4.6, ga: 0.3 }, 'in'],
      [1, { y: 0, rx: 0, ga: 0, gy: LOW }],
    ]);
    const land = ease((p - 0.8) / 0.06);
    both({ h: 1 - land });
    for (const i of [0, 1]) P['p' + i] = (1 - land) * (0.3 + 0.5 * sin(t * 14 + i * 2.6));
    P.grip = 1.4 * beat(p, 0.36, 0.45, 0.5, 0.65);
    F.mood = p < 0.34 ? 'manic' : p < 0.5 ? 'bellow' : p < 0.8 ? 'stun' : 'smug';
    F.glow = 0.8 * (1 - p);
    P.shake = beat(p, 0.46, 0.48, 0.5, 0.7);
  }
  function alight(t, p, F, calm) {
    Object.assign(P, { z: 2.4, gx: 1.7, gz: 4.6, gb: 0.05, key: 7 });
    track(p, [
      [0.1, { rz: 0 }],
      [0.75, { z: 0, rx: -0.22 }, 'lin'],
      [0.86, { rx: 0 }],
      [1, { rx: 0 }],
    ]);
    P.gz = max(P.z + REST[2], 4.6 - 3.65 * ease((p - 0.2) / 0.6));
    P.gx = mix(1.7, REST[0], ease((p - 0.3) / 0.5));
    P.gb = 0.24 * ease((p - 0.5) / 0.4);
    P.key = 7 * (1 - ease((p - 0.2) / 0.6));
    steps(P.z, beat(p, 0.02, 0.1, 0.66, 0.76));
    P.strain = beat(p, 0.05, 0.15, 0.6, 0.8);
    F.mood = p < 0.2 ? 'haha' : p < 0.75 ? 'grit' : 'smug';
  }

  function emote(t, k, p, f, F, calm) {
    F.mood = f.mood;
    P.rx += f.lean;
    P.rz += f.roll;
    P.ry += f.look;
    F.look = f.look;
    if (k === 'laugh') {
      // He pounds the floor with it, and every pound throws him off his boots.
      const s = sin(t * 11),
        hit = abs(s);
      P.gy = LOW + 1.15 * hit ** 0.8;
      P.ga = -0.35 * hit;
      P.gz = 1.3;
      P.y = 0.3 * max(0, 1 - hit * 1.7) - 0.1;
      P.rx = -0.26 * f.back + 0.1;
      P.rz = 0.1 + 0.12 * hit;
      P.grip = 0.7 * (1 - hit);
      for (const i of [0, 1])
        put(i, { y: 0.32 * max(0, 1 - hit * 1.7), p: -0.3 * max(0, sin(t * 11 + i * PI)), z: 0.2 });
      F.up = 0.5 * f.back;
    } else if (k === 'notice') {
      // He sees you. He looks at his fist. He looks at you.
      const jump = beat(p, 0, 0.1, 0.14, 0.3),
        at = beat(p, 0.32, 0.42, 0.62, 0.72);
      P.y += 0.45 * jump;
      both({ y: 0.4 * jump });
      P.ry = 0.42 * at;
      P.rz = 0.05 - 0.14 * at;
      F.look = at;
      F.up = -0.4 * at;
      F.mood = p < 0.32 ? 'shock' : p < 0.7 ? 'smug' : 'manic';
      P.gc = 0;
      P.gy += 0.2 * beat(p, 0.7, 0.78, 0.8, 0.88);
      F.brow = p > 0.7 ? -0.6 : 0;
    } else if (k === 'gasp') {
      // The arm stands on end.
      const up = beat(p, 0.02, 0.16, 0.5, 0.95);
      track(up, [[1, { gx: 2.6, gy: 5.6, gz: 0.4, gf: 1, y: 0.55, rx: -0.16 }, 'lin']]);
      both({ y: 0.42 * up, p: 0.2 * up });
      P.rz = 0.05;
      P.key = 5 * up;
      P.grip = 2 * up;
      F.up = 0.4 * up;
    } else if (k === 'panic') {
      // He runs. The fist does not.
      track(p, [
        [0.06, { ry: 0.0 }],
        [0.36, { z: -3.0, rx: 0.12 }, 'lin'],
        [0.62, { z: -3.9, rx: -0.25 }, 'out'],
        [0.72, { z: 0.35, rx: 0.55, y: 0.5 }, 'in'],
        [0.8, { z: 0.1, y: -0.3, rx: -0.2 }],
        [1, { z: 0, y: 0, rx: 0 }],
      ]);
      const go = beat(p, 0.02, 0.08, 0.6, 0.66),
        fly = beat(p, 0.62, 0.66, 0.7, 0.76);
      for (const i of [0, 1]) {
        const s = t * 30 + i * PI;
        put(i, { z: 0.6 * cos(s) * go, y: 0.45 * max(0, -sin(s)) * go, p: 0.5 * sin(s) * go, h: fly });
      }
      P.rz = 0.05 + 0.08 * sin(t * 30) * go;
      P.gx = 2.6;
      P.gz = 1.5;
      P.shake = 0.5 * go;
      P.grip = 1.6 * fly;
      F.mood = p < 0.62 ? 'shock' : p < 0.82 ? 'stun' : 'dazed';
      F.look = 0.7 * go;
    } else if (k === 'fume') {
      const up = f.hop * 4;
      P.y = up * 0.7 - 1.2 * max(0, f.squash);
      both({ y: up * 0.7, p: 0.2 * up });
      P.gy = LOW + 1.3 * up;
      P.ga = -0.3 * up;
      F.glow = 0.3;
      F.brow = -0.8;
      P.grip = up;
    } else if (k === 'ouch') {
      const hit = beat(p, -0.02, 0.08, 0.2, 1);
      P.z += 0.35 * f.lean;
      P.x -= 0.5 * f.roll;
      P.fx = P.fz = 0;
      put(0, { p: -0.35 * max(0, f.roll), z: 0.1 * hit });
      F.flinch = -hit;
      P.grip = 1.2 * hit;
    }
  }
  function dizzy(t, p, F, calm) {
    // Down on his bottom, back against his own fist.
    const on = ease(p / 0.1) * (1 - ease((p - 0.86) / 0.12)),
      a = t * 4.4;
    P.y = mix(0, -1.05, on) + 0.35 * beat(p, 0.84, 0.92, 0.93, 1);
    P.rz = -0.16 * on + 0.16 * sin(a) * on * calm;
    P.rx = 0.14 * cos(a) * on * calm - 0.1 * on;
    P.x = 0.12 * on;
    both({ z: 1.45 * on, p: -0.95 * on, x: 0.2 * on });
    P.w0 += 0.3 * sin(a) * on;
    P.w1 += 0.3 * cos(a) * on;
    P.dizzy = on;
    F.mood = p < 0.2 ? 'stun' : 'dazed';
    F.look = sin(a) * on;
    F.up = cos(a) * on;
    P.grip = 0.9 * beat(p, 0.05, 0.1, 0.12, 0.25);
  }
  function drum(t, p, F) {
    const s = abs(sin(p * PI * 4));
    P.gy = LOW + 0.7 * s;
    P.ga = -0.2 * s;
    F.mood = 'smug';
  }

  // Idle: he leans on his fist like somebody important, and it rolls away. Later he wants to know how it is to be tall.
  function fidget(t, F, calm) {
    const cool = now(t, 9, 3.2, 0.8),
      tall = now(t, 9, 3.6, 4.9);
    if (cool >= 0) {
      track(cool, [
        [0.13, { rz: -0.3, x: 0.3, gx: 2.85, gz: 1.15 }],
        [0.46, { rz: -0.34, x: 0.34 }],
        [0.56, { rz: -0.62, x: 0.7, gx: 4.0, gc: -1.0 }, 'in'],
        [0.62, { rz: -1.12, x: 1.0, y: -0.75 }, 'in'],
        [0.66, { rz: -0.98 }],
        [0.72, { rz: -1.1 }],
        [0.84, { rz: 0.16, x: -0.1, y: 0.35, gx: 3.4 }],
        [0.92, { rz: 0.05, y: 0, gx: null, gz: null, gc: 0 }],
        [1, { x: null, rz: null }],
      ]);
      const cross = beat(cool, 0.08, 0.16, 0.46, 0.56),
        tap = cross * max(0, sin(cool * 60)),
        fall = beat(cool, 0.52, 0.6, 0.76, 0.84);
      P.fx = 0;
      put(0, {
        x: -1.1 * cross + 0.3 * fall,
        z: 0.75 * cross,
        p: 0.35 * cross - 0.25 * tap,
        y: 0.5 * fall + 0.35 * sin(PI * clamp01((cool - 0.06) / 0.1)),
        w: 0.14 - 0.4 * cross,
      });
      put(1, { p: 0, y: 0.0, x: 0.2 * fall });
      F.mood =
        cool < 0.08
          ? 'idle'
          : cool < 0.5
            ? 'smug'
            : cool < 0.63
              ? 'shock'
              : cool < 0.8
                ? 'stun'
                : cool < 0.86
                  ? 'shock'
                  : 'chuckle';
      F.look = cool > 0.8 && cool < 0.95 ? sin(cool * 60) : -0.4 * cross;
      P.grip = beat(cool, 0.6, 0.64, 0.66, 0.8);
    } else if (tall >= 0) {
      const up = ease((tall - 0.14) / 0.3),
        sink = clamp01((tall - 0.62) / 0.24) * 3,
        down = tall > 0.62 ? (floor(sink) + ease((sink % 1) / 0.3)) / 3 : 0,
        k = up * (1 - min(1, down)),
        sway = sin(t * 3) * k;
      track(tall, [
        [0.07, { gy: 2.0, rz: 0.14, gx: 2.5, gz: 1.5, gb: 0 }],
        [0.12, { gy: 1.5, ga: 0.95, gz: 1.7, rz: 0.02 }, 'in'],
        [0.88, { gy: 1.5, ga: 0.95, gz: 1.7, gx: 2.5 }],
        [0.96, { gy: null, ga: 0, gz: null, gx: null, gb: null, rz: null }],
      ]);
      P.y += 3.0 * k;
      P.z += 0.9 * k;
      P.x = 0.12 * sway - 0.05;
      P.rz += 0.1 * sway;
      P.key = 6 * k;
      const h = ease(k * 8);
      both({ h });
      P.fz = 0;
      for (const i of [0, 1]) P['p' + i] = h * 0.3 * sin(t * 6 + i * PI);
      P.ry = 0.35 * sin(tall * 24) * k;
      P.grip = 0.8 * beat(tall, 0.84, 0.88, 0.89, 0.97);
      P.y -= 0.25 * beat(tall, 0.84, 0.88, 0.89, 0.96);
      P.strain = k;
      F.mood =
        tall < 0.14
          ? 'grit'
          : tall < 0.62
            ? tall > 0.36 && tall < 0.58
              ? 'haha'
              : 'smug'
            : tall < 0.86
              ? 'shock'
              : 'chuckle';
      F.up = tall < 0.62 ? -0.7 * k : 0;
      F.look = 0.7 * sin(tall * 24) * k;
    }
  }

  // ---- the latch is hit: the lattice springs out and jams. Tough look. Then he sits down and reels it in with his boots, until all of it comes.
  const LIES = { gx: 1.25, gy: LOW, gz: 2.75, ow: -FLAT, op: 0.1, gb: -FLAT, ga: 0 };
  function disarmed(t, p, F, calm) {
    const tough = beat(p, 0.17, 0.2, 0.3, 0.33),
      haul = beat(p, 0.36, 0.4, 0.58, 0.6),
      n = (p - 0.38) / 0.055,
      u = ((n % 1) + 1) % 1,
      i = floor(n) & 1,
      sit = beat(p, 0.34, 0.39, 0.69, 0.7),
      pop = clamp01((p - 0.66) / 0.1);
    track(p, [
      [0.02, { rx: -0.12, rz: 0.2 }],
      [0.05, { gz: 5.7, gx: 2.75, gb: 0.05, z: 0.15, rx: 0.2, rz: 0 }, 'out'],
      [0.1, { rx: 0, z: 0 }],
      [0.13, { ry: 0.3 }],
      [0.17, { ry: 0.3 }],
      [0.2, { ry: 0, rx: -0.08, y: 0.06 }],
      [0.33, { rx: -0.08, y: 0 }],
      [0.39, { y: -1.03, ry: 0.42, rx: -0.12 }],
      [0.6, { rx: -0.12 }],
      [0.655, { rx: -0.42, ry: 0.42, y: -1.0 }],
    ]);
    if (p > 0.2 && p < 0.33) {
      const tug = beat(p, 0.23, 0.25, 0.26, 0.275) + beat(p, 0.28, 0.3, 0.31, 0.325);
      P.rx -= 0.3 * tug;
      P.z -= 0.35 * tug;
      P.fz = 0;
      P.shake = 0.7 * tug;
    }
    if (sit > 0) {
      for (const j of [0, 1]) {
        const mine = j === i,
          pull = mine ? ease((u - 0.3) / 0.45) : 1 - ease(u / 0.6),
          lift = mine ? 0 : sin(PI * clamp01(u / 0.6));
        put(j, {
          x: sit * (j ? 0.95 : -2.0),
          z: sit * mix(p > 0.5 ? 2.15 : 0.6, mix(2.15, 1.25, pull), haul),
          y: sit * (0.42 + 0.45 * lift * haul),
          p: sit * -0.75,
          w: 0.14 * (1 - sit) + 0.4 * sit * (j ? 1 : -1),
        });
      }
      const got = haul * ease((u - 0.3) / 0.35) * (1 - ease((u - 0.8) / 0.12));
      P.gz -= 0.55 * got;
      P.rx -= 0.16 * got;
      P.shake = 0.35 * got;
      P.strain = haul;
      const big = beat(p, 0.6, 0.625, 0.65, 0.66);
      for (const j of [0, 1]) if (p > 0.6) put(j, { z: 2.15 - 0.5 * big, y: 0.42 });
      P.gz -= 0.3 * big;
      P.shake += big;
      P.fz = 0;
    }
    if (p >= 0.66) {
      // Everything lets go at once: over backwards he goes, and his arm lands in front of him.
      P.off = 1;
      const a = pop;
      Object.assign(P, {
        gx: mix(2.75, LIES.gx, ease(a)),
        gz: mix(5.4, LIES.gz, ease(a)),
        gy: LOW + 3.4 * 4 * a * (1 - a) + 0.35 * beat(p, 0.76, 0.775, 0.78, 0.8),
        ow: LIES.ow * ease(a),
        op: LIES.op - 0.5 * sin(PI * a),
        gb: LIES.gb * ease(a),
        ga: -0.6 * sin(PI * a),
        oa: mix(OPEN, SHUT, ease(a * 1.6)),
      });
      const r = clamp01((p - 0.66) / 0.13),
        sat = ease((p - 0.775) / 0.03),
        stand = ease((p - 0.85) / 0.05);
      P.ry = 0.42 * (1 - r);
      P.z = -2.3 * (1 - (1 - r) ** 2) + 2.3 * ease((p - 0.92) / 0.07);
      P.rx = -0.42 - (TAU - 0.24) * r + 0.18 * 0;
      if (r >= 1) P.rx = mix(-0.18, 0.04, stand) + 0.12 * sin((p - 0.79) * 90) * exp(-(p - 0.79) * 40);
      P.y = mix(-1.0 + 1.9 * sin(PI * r) ** 0.8, -1.03, sat) * (1 - stand);
      P.rz = 0;
      both({ h: (1 - sat) * ease((p - 0.66) / 0.025) });
      if (p > 0.7) both({ z: 1.45 * sat * (1 - stand), p: -0.95 * sat * (1 - stand), x: 0.2 * (1 - stand) });
      if (p > 0.92) steps(P.z - 1.6 * (1 - ease((p - 0.92) / 0.07)), beat(p, 0.92, 0.925, 0.98, 0.99));
      P.dizzy = beat(p, 0.79, 0.8, 0.84, 0.86);
      const miss = beat(p, 0.88, 0.9, 0.93, 0.95);
      P.ry += 0.4 * miss;
      F.look = miss;
      F.up = -0.3 * miss;
    }
    {
      const by = -1.6 * (1 - (1 - clamp01((p - 0.015) / 0.05)) ** 2),
        stay = 1 - ease((p - 0.92) / 0.07);
      back(by * stay, 1, p < 0.66 ? 1 : 1 - ease(pop));
      if (p < 0.08) for (const i of [0, 1]) P['p' + i] -= 0.4 * sin(PI * clamp01((p - 0.015) / 0.06));
    }
    F.mood =
      p < 0.05
        ? 'stun'
        : p < 0.17
          ? 'shock'
          : p < 0.33
            ? 'grit'
            : p < 0.6
              ? u < 0.3
                ? 'angry'
                : 'grit'
              : p < 0.66
                ? 'rage'
                : p < 0.79
                  ? 'shock'
                  : p < 0.86
                    ? 'dazed'
                    : 'shock';
    F.k = p > 0.86 ? 0.8 : 1;
    if (p > 0.05 && p < 0.17) F.look = 0.8;
    F.brow = tough ? -0.8 : p > 0.86 ? 1 : 0;
  }
  // The biggest thing he has is still his fist, so he gets behind it. He looks over the top. He goes down again. He looks once more, and pushes it away.
  function surrender(t, p, F, calm) {
    const s = p * 4,
      down = clamp01((s - 0.13) / 0.15) ** 1.6,
      land = beat(s, 0.28, 0.33, 0.35, 0.46) - 0.5 * beat(s, 0.44, 0.5, 0.52, 0.62),
      wake = (x) =>
        (beat(x, 0.62, 0.7, 0.98, 1.06) + beat(x, 1.28, 1.35, 1.52, 1.58) + beat(x, 2.36, 2.42, 2.56, 2.64)) * calm,
      bout = wake(s),
      late = wake(s - 0.04),
      peek = beat(p, 0.4, 0.48, 0.555, 0.58),
      look = ease((p - 0.67) / 0.09),
      away = ease((p - 0.81) / 0.13),
      fear = 0.3 * down * (1 - look);
    P.off = 1;
    Object.assign(P, LIES, { oa: SHUT });
    P.y = mix(mix(0, -1.02, down), 0, max(0.72 * peek, 0.8 * look + 0.2 * away));
    P.rx = mix(0.1 * down, 0.06, away);
    P.z = -0.15 + 0.12 * down;
    P.rz = 0.07 * peek - 0.05 * look + 0.04 * sin(t * 1.8) * look - 0.1 * beat(p, 0.8, 0.86, 0.9, 0.98);
    P.ry = 0.12 * peek - 0.1 * look * (1 - away);
    P.shake = 1.1 * fear;
    P.y -= 0.12 * land;
    P.rz += 0.09 * land + 0.026 * sin(t * 63) * bout;
    P.rx += 0.012 * sin(t * 63 + 1) * bout;
    P.key = 1.7 * (sin(t * 31) * bout + land);
    P.grip = 0.35 * abs(sin(t * 31)) * bout + 0.7 * land;
    const squat = 1 - clamp01(1 + P.y / 1.02);
    void squat;
    const out = ease((s - 0.12) / 0.17),
      hopIn = sin(PI * out);
    both({ x: 0.55 * out, z: 0.35 * out, w: 0.14 + 0.5 * out, y: 0.3 * hopIn });
    P.fx = P.fz = 0;
    P.gx = LIES.gx + 3.1 * away + 0.022 * sin((t - 0.04) * 63) * late;
    P.gc = 0;
    const boot = beat(p, 0.79, 0.84, 0.92, 0.98);
    const home = p > 0.88 ? ease((p - 0.88) / 0.1) : 0;
    put(1, {
      x: 0.55 * (1 - home) + 1.0 * boot * (0.4 + 0.6 * away),
      z: 0.35 * (1 - home) + 1.5 * boot,
      y: 0.4 * min(1, 3 * boot),
      p: -0.25 * boot,
      w: 0.64 - 0.5 * home,
    });
    F.mood = s < 0.13 ? 'shock' : p < 0.39 || (p > 0.57 && p < 0.665) ? 'stun' : 'shock';
    F.k = p < 0.39 ? 1 : 0.92 - 0.1 * away;
    F.brow = 1;
    F.up = 0.35 * look;
    F.look = 0.4 * peek * sin(p * 60) - 0.1 * look + 0.5 * beat(p, 0.79, 0.84, 0.9, 0.95);
  }
  // Later: a little one stands on the knuckles and wants to reach the soot under the ledge. Up, four long wipes, a good squeeze, down again. He feels every one of them in his boots.
  function helps(t, p, F, calm) {
    const s = p * 4,
      x = s - 0.55,
      over = x > 0 ? 0.3 * exp(-9 * x) * sin(x * 22) : 0,
      n = clamp01(s / 0.5) * clamp01(s / 0.5) * (3 - 2 * clamp01(s / 0.5)) * (1 - ease((s - 2.45) / 0.5)),
      w = beat(s, 0.7, 0.82, 1.86, 1.98),
      wipe = (q) => sin(((q - 0.76) * PI) / 0.28) * w,
      side = wipe(s),
      squash = beat(s, 2.02, 2.14, 2.28, 2.42),
      heft = beat(s, 2.9, 2.97, 3.0, 3.25),
      load = beat(s, 0.0, 0.08, 0.1, 0.3) + heft;
    Object.assign(P, {
      gx: 2.62 + 0.95 * side,
      gy: 4.35 + UPTO * n + over - 0.12 * abs(side) - 0.3 * squash - 0.18 * load,
      gz: -0.35 + 0.25 * n,
      gf: 1,
      gc: 0,
      guest: 1,
      key: 10 * n,
      y: -0.12 - 0.1 * n - 0.16 * load - 0.08 * squash,
      x: -0.3 - 0.1 * n - 0.12 * side,
      rz: 0.1 + 0.05 * n - 0.105 * side + 0.06 * load,
      rx: -0.1 - 0.05 * n,
      ry: 0.12 - 0.05 * side,
      strain: 0.4,
    });
    P.fx = -0.15;
    P.fz = 0;
    put(0, { x: 0.3, z: 0.2, p: 0.34 * max(0, side), y: 0.05 * max(0, side) });
    put(1, { x: 0.05, z: -0.15, p: 0.34 * max(0, -side), y: 0.05 * max(0, -side) });
    P.shake = 0.12 * n;
    P.grip = 0.5 * abs(side) + load;
    P.lag = (wipe(s - 0.06) - side) * calm;
    P.squash = 0.45 * squash + 0.22 * abs(side) + 0.3 * load;
    P.soot = s < 0.8 ? 1 : 1 - clamp01((s - 0.8) / 1.12);
    P.cheer = beat(s, 3.2, 3.3, 3.75, 3.9);
    F.mood =
      s < 0.5 ? 'grit' : s < 1.95 ? 'chuckle' : s < 2.45 ? 'haha' : s < 3.0 ? 'grit' : s < 3.12 ? 'blink' : 'chuckle';
    F.up = 0.4 + 0.6 * n;
    F.look = 0.6 + 0.35 * side;
    F.brow = 0.6;
  }

  // Friends now, and far away. The fist goes up on its lattice and swings, and he swings with it, the wrong way round; the third time it wins, and down he sits. So he waves
  // with both boots instead. Without the fist it is a boot that he throws up from the start: one leg is not enough for a box, and he sits down all the same.
  function waves(t, p, F, calm, extra) {
    const s = p * 4,
      bare = !!(extra.bare || J.arm.userData.off),
      big = mix(1, calm, 0.5),
      up = beat(s, 0.24, 0.5, 1.62, 1.86),
      a = min(((s - 0.5) * PI) / 0.42, 2.5 * PI),
      swing = sin(a) * beat(s, 0.46, 0.62, 1.72, 1.98) * big,
      late = sin(a - 0.7) * beat(s, 0.5, 0.7, 1.72, 1.98) * big,
      tip = beat(s, 1.58, 1.84, 1.9, 2.06),
      down = clamp01((s - 1.76) / 0.2) ** 2 * (1 - ease((s - 3.42) / 0.14)),
      thump = beat(s, 1.94, 2.0, 2.02, 2.16) - 0.4 * beat(s, 2.12, 2.2, 2.22, 2.34),
      legs = ease((s - 1.8) / 0.18) * (1 - ease((s - 3.36) / 0.14)),
      feet = beat(s, 2.4, 2.54, 3.18, 3.34),
      b = ((s - 2.44) * PI) / 0.2,
      crouch = beat(s, 0.02, 0.16, 0.2, 0.34),
      hop = beat(s, 3.42, 3.56, 3.6, 3.74),
      land = beat(s, 3.7, 3.77, 3.79, 3.96),
      shy = beat(s, 2.3, 2.5, 3.2, 3.4);
    Object.assign(P, { x: -0.05, y: 0, z: 0, rx: 0, ry: 0, rz: 0.05 });
    if (bare) {
      // One boot out and up, its sole to you, the other leg stretched under him.
      P.off = 1;
      Object.assign(P, LIES, { gx: LIES.gx + 4.0, oa: SHUT });
      const k = up;
      P.x = mix(-0.05, 0.55, k) + 0.1 * swing;
      P.rz = mix(0.05, -0.27, k) - 0.1 * late - 0.2 * tip;
      P.y = 0.16 * k + 0.06 * abs(swing);
      P.rx = -0.1 * k;
      P.fx = 0;
      put(0, {
        x: 1.35 * k - 0.32 * swing,
        y: 1.95 * k + 0.28 * abs(swing),
        z: 0.95 * k,
        p: -1.25 * k,
        r: 0.2 * k + 0.85 * swing,
      });
      put(1, { p: 0.22 * tip, w: 0.14 });
    } else {
      track(s, [
        [0.2, { gx: 3.1, gy: LOW, gz: 0.8, gf: 0, ga: 0 }],
        [0.5, { gx: 2.75, gy: 5.75, gz: 0.35, gf: 1 }, 'out'],
        [1.58, { gx: 2.75, gy: 5.7 }],
        [1.92, { gx: 5.2, gy: LOW + 0.1, gz: 0.8, gf: 0.2 }, 'in'],
        [3.44, { gx: 4.6, gy: LOW, gz: 0.8, gf: 0 }, 'out'],
        [3.8, { gx: REST[0], gz: REST[2] }],
        [4, { gx: REST[0] }],
      ]);
      P.gx += 2.05 * swing;
      P.gy -= 0.5 * swing * swing;
      P.gc = -0.25 * late;
      P.x = -0.05 - 0.34 * swing * up + 0.3 * tip;
      P.rz = 0.05 + 0.17 * late * up - 0.34 * tip;
      P.y = 0.12 * up;
      P.gy += 0.4 * beat(s, 3.5, 3.6, 3.64, 3.8);
      P.fx = 0;
      put(0, { x: 0.3 * up, y: 0.55 * max(0, late) * up + 0.6 * tip, p: 0.3 * max(0, late) * up });
      put(1, { x: 0.2 * up, y: 0.55 * max(0, -late) * up, p: 0.3 * max(0, -late) * up });
    }
    // Down he sits. Oh. Then the arches of his eyes come up again, and the boots go like two hands.
    P.y -= 0.35 * crouch;
    P.y = mix(P.y, -1.05, down) + 0.55 * hop - 0.3 * land - 0.06 * thump + 0.035 * sin(s * 2 * PI) * calm;
    P.x = mix(P.x, 0, down);
    P.rz = mix(P.rz, 0.05, down) + 0.1 * sin(b / 2) * feet * big - 0.11 * shy;
    P.rx = mix(P.rx, -0.16, down) + 0.12 * thump + 0.13 * beat(s, 2.2, 2.3, 2.36, 2.5);
    P.ry = 0.16 * shy;
    for (const i of [0, 1]) {
      const w = feet * sin(b) * big;
      for (const [n, v] of [
        ['x', 0.3 + 0.95 * feet + 0.3 * w * sides[i]],
        ['y', 0.7 * feet + 0.25 * max(0, thump)],
        ['z', 1.45 - 0.4 * feet],
        ['p', -0.98 - 0.32 * feet],
        ['r', 0.75 * w],
      ])
        P[n + i] = mix(P[n + i], v, legs);
      P['y' + i] += 0.5 * hop;
    }
    P.fz = 0;
    P.key = 1.6 * swing + 7 * ease((s - 0.2) / 0.3) - 7 * ease((s - 3.4) / 0.4) + 0.9 * w2(b) * feet;
    P.grip = 1.1 * hop + 0.8 * max(0, thump) + 0.35 * abs(late) * up + 0.3 * feet * abs(sin(b));
    P.strain = bare ? 0 : up;
    F.mood = s < 0.2 ? 'chuckle' : s < 1.6 ? 'haha' : s < 2.36 ? 'shock' : s < 3.36 ? 'haha' : 'chuckle';
    F.brow = 0.8;
    F.up = s > 2.0 && s < 2.36 ? -0.8 : 0.2 * up;
    F.look = bare ? -0.35 * up : 0.35 * up + 0.3 * swing * up;
  }
  const w2 = (b) => sin(b - 0.6);

  // ---- the lattice goes mad: it pumps him about on his own fist, shoots him up, folds, and he comes down on top of it.
  function launch(t, p, F, calm) {
    p = (p * DIE) / 2.4;
    const mad = beat(p, 0.04, 0.09, 0.36, 0.42),
      w = sin(p * 92);
    track(p, [
      [0.06, { rx: -0.35, z: -0.5, y: 0.25 }, 'out'],
      [0.12, { gz: 1.9, gx: 2.3, gb: 0, rx: 0 }],
      [0.38, { y: 0.3, z: 0 }],
      [0.43, { y: -0.4, z: 0.2, ga: 0.9 }],
      [0.56, { y: 5.0, z: 1.5, rx: -0.3 }, 'out'],
      [0.63, { y: 5.25, rx: 0.1 }],
      [BURST, { y: 0.7, z: 1.8, rx: 0.7 }, 'in'],
    ]);
    P.z -= mad * (1.3 + 1.3 * w);
    P.y += mad * 0.6 * abs(cos(p * 46));
    P.rz += 0.4 * mad * sin(p * 60);
    P.ry += 0.35 * mad * w;
    P.key = 8 * w * mad;
    const h = max(mad, ease((p - 0.43) / 0.04));
    both({ h });
    for (const i of [0, 1]) P['p' + i] = h * 0.8 * sin(t * 28 + i * PI);
    P.grip = 1.8 * h;
    P.fz = 0;
    P.shake = mad;
    P.crack = (p > 0.15) + (p > 0.22) + (p > 0.3);
    P.plate = 0.02 * P.crack;
    F.mood = p < 0.08 ? 'stun' : p < 0.42 ? 'chatter' : 'shock';
    F.up = p > 0.5 ? -1 : 0;
    F.look = w * mad;
    if (p > 0.36 && p < 0.44) F.mood = 'dazed';
    P.boom = p > BURST ? (p - BURST) * 2.4 : -1;
    if (P.boom >= 0) F.mood = 'ko';
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    qg = new T.Quaternion(),
    v = V(),
    w = V(),
    A = V(),
    B = V(),
    D = V(),
    M = new T.Matrix4(),
    M2 = new T.Matrix4(),
    UP = V(0, 1, 0),
    ONE = V(1, 1, 1),
    FWD = V(0, 0, 1),
    ORDER = ['R', 'L'];
  function lattice(a) {
    const step = BAR * cos(a);
    for (let c = 0; c < CELLS; c++) {
      const z = RAIL + step * (c + 0.5);
      J[`bar${c}a`].position.z = J[`bar${c}b`].position.z = z;
      J[`bar${c}a`].rotation.x = -a;
      J[`bar${c}b`].rotation.x = a;
    }
    J.wrist.position.set(0, 0, RAIL + step * CELLS);
  }
  // The outermost corners of a joint's own meshes in 200 directions: enough to lay it on a floor exactly.
  const hulls = {},
    hullOf = (n) =>
      (hulls[n] ??= (() => {
        const pts = new Set(),
          c = V(),
          all = [];
        for (const o of J[n].children)
          if (o.isMesh && o !== me.guest) {
            o.updateMatrix();
            const A = o.geometry.attributes.position;
            for (let i = 0; i < A.count; i++) all.push(c.fromBufferAttribute(A, i).applyMatrix4(o.matrix).clone());
          }
        for (let k = 0; k < 200; k++) {
          const y = 1 - (2 * k + 1) / 200,
            r = Math.sqrt(1 - y * y),
            g = k * 2.39996;
          c.set(r * cos(g), y, r * sin(g));
          let best = null,
            most = -1e9;
          for (const p of all) {
            const d = p.dot(c);
            if (d > most) {
              most = d;
              best = p;
            }
          }
          pts.add(best);
        }
        return [...pts];
      })());
  // The fist lies on the floor, never in it.
  function floorOf(quat) {
    let low = 9;
    for (const p of hullOf('glove')) low = min(low, v.copy(p).applyQuaternion(quat).y);
    return -low;
  }
  function fist(up) {
    const body = J.body,
      t = P.t;
    void t;
    // The fist: its own turn, mixed with the way the lattice points; then the lattice that gets there.
    const wish = B.set(P.gx, P.gy + up, P.gz),
      air = clamp01((P.gy - LOW - 0.15) / 0.5) * (P.ga > 0.6 && P.gy < 2 ? 0 : 1);
    qg.setFromEuler(e.set(P.ga + air * G.ga.x, P.gb, P.gc + air * G.gc.x, 'YXZ'));
    const arm = J.arm,
      turret = J.turret;
    let angle;
    if (P.off) {
      wish.y = max(wish.y, floorOf(qg));
      angle = P.oa;
      turret.position.set(HALF[0], SHOULDER[1], SHOULDER[2]);
      const long = RAIL + BALL + LONG * cos(angle);
      q.setFromEuler(e.set(P.op, P.ow, 0, 'YXZ'));
      D.set(0, 0, 1).applyQuaternion(q);
      A.copy(wish).addScaledVector(D, -long);
      A.y = max(A.y, 0.9);
      turret.rotation.set(0, 0, 0);
      turret.updateMatrix();
      M.multiplyMatrices(body.matrix, turret.matrix)
        .invert()
        .multiply(M2.compose(A, q, ONE))
        .decompose(arm.position, arm.quaternion, v);
    } else {
      A.set(...SHOULDER).applyMatrix4(body.matrix);
      q2.copy(body.quaternion).invert();
      if (P.gf > 0) {
        D.subVectors(wish, A).normalize();
        q.setFromUnitVectors(FWD, D);
        qg.slerp(q, P.gf);
      }
      wish.y = max(wish.y, floorOf(qg));
      D.subVectors(wish, A);
      const d = D.length(),
        long = max(SHORTEST, min(LONGEST, d + air * G.ring.x));
      D.applyQuaternion(q2).normalize();
      const yaw = asin(max(-0.95, min(0.95, D.x))),
        pitch = atan2(-D.y, D.z);
      turret.rotation.set(pitch, 0, 0);
      arm.position.set(SHOULDER[0] - HALF[0], 0, 0);
      arm.rotation.set(0, yaw, 0);
      angle = acos(max(0, min(1, (long - RAIL - BALL) / LONG)));
    }
    // Whatever a burst has moved goes home first: every pose starts from the same place.
    J.turret.position.set(HALF[0], SHOULDER[1], SHOULDER[2]);
    J.key.position.copy(keyAt);
    J.key.rotation.x = keyTurn.x;
    J.key.rotation.y = keyTurn.y;
    for (let c = 0; c < CELLS; c++)
      for (const n of ['a', 'b']) {
        const j = J[`bar${c}${n}`];
        j.position.x = j.position.y = 0;
        j.rotation.y = j.rotation.z = 0;
      }
    J.wrist.quaternion.identity();
    armLong = angle;
    lattice(angle);
    body.updateMatrixWorld(true);
    J.wrist.updateWorldMatrix(true, false);
    J.wrist.getWorldQuaternion(q);
    J.all.getWorldQuaternion(q2);
    q.premultiply(q2.invert()); // the wrist in his own space
    w.set(0, 0, 1).applyQuaternion(q);
    v.set(0, 0, 1).applyQuaternion(qg);
    const kink = w.angleTo(v);
    if (kink > 1.0) {
      q2.setFromUnitVectors(v, w);
      qg.premultiply(new T.Quaternion().slerp(q2, 1 - 1.0 / kink));
    }
    J.glove.position.set(0, 0, BALL);
    J.glove.quaternion.copy(q.invert().multiply(qg));
    J.key.rotation.z = P.key * 0.9 + wound + G.key.x;
    J.grip.position.set(0, HALF[1] + 0.2, -0.1);
    J.grip.rotation.set(-max(0, P.grip + G.grip.x), 0, 0);
    J.plate.position.set(PLATE[0], PLATE[1], PLATE[2] + max(0, G.plate.x) + P.plate);
    J.plate.rotation.set(-0.5 * G.plate.x + P.plate, 0, 0.8 * P.plate);
    J.back.position.set(0, 0, -0.035 * P.crack);
    J.back.rotation.set(0, 0.02 * P.crack, 0);
    const guest = me.guest;
    guest.visible = me.ledge.visible = P.guest > 0;
    me.soot.visible = guest.visible && P.soot > 0.02;
    me.soot.scale.set(P.soot, 1, 1);
    if (guest.visible) {
      const s = 1 + 0.05 * sin(t * 9) * (P.squash > 0.05 ? 0 : 1) - 0.5 * P.squash,
        hop = abs(sin(P.p * 4 * 11)) * P.cheer;
      guest.position.set(-0.4 * P.lag, 0.25, 2.72 + 0.35 * hop);
      guest.rotation.set(FLAT + 0.07 * sin(t * 5), 0, 0.35 * P.lag + 0.16 * sin(P.p * 4 * 11) * P.cheer);
      guest.scale.set(1.1 / s ** 0.5, 1.1 * s, 1.1 / s ** 0.5);
    }
    v.set(0, 0, RAIL + BALL + LONG * cos(angle))
      .applyQuaternion(J.arm.quaternion)
      .add(J.arm.position)
      .applyMatrix4(J.turret.matrix.compose(J.turret.position, J.turret.quaternion, ONE))
      .applyMatrix4(body.matrix);
    return v.y - floorOf(qg);
  }
  function apply() {
    const t = P.t,
      wob = P.shake * P.calm,
      body = J.body,
      boom = P.boom >= 0,
      soft = P.off ? 0.6 : 1;
    body.rotation.set(
      P.rx + soft * G.rx.x + 0.014 * wob * sin(t * 97),
      P.ry + 0.012 * wob * sin(t * 71),
      P.rz + soft * G.rz.x + 0.014 * wob * sin(t * 83),
      'YXZ',
    );
    let low = 9;
    for (const p of HULL) low = min(low, v.copy(p).applyQuaternion(body.quaternion).y);
    body.position.set(P.x, max(STAND + P.y + G.y.x, 0.02 - low), P.z);
    body.updateMatrix();
    // The fist: solved until neither its own turn nor a stiff wrist puts it under the floor. If the lattice cannot fold any shorter, he goes up himself.
    let up = 0;
    for (let n = 0; n < 7; n++) {
      const y = fist(up);
      if (y > -0.004) break;
      up += 0.004 - y;
      if (n > 2 && !P.off) {
        body.position.y -= y;
        body.updateMatrix();
      }
    }
    // Boots, then the rods that slide up into him.
    for (let i = 0; i < 2; i++) {
      const n = ORDER[i],
        s = sides[i],
        boot = J['boot' + n],
        leg = J['leg' + n];
      q.setFromEuler(e.set(P['p' + i], s * P['w' + i], 0, 'YXZ'));
      if (P['r' + i]) q.premultiply(q2.setFromAxisAngle(FWD, P['r' + i]));
      let sole = 9;
      for (const p of SOLE) sole = min(sole, v.copy(p).applyQuaternion(q).y);
      boot.position.set((P.fx ?? P.x * 0.6) + s * (HIP[0] + P['x' + i]), P['y' + i] - sole, (P.fz ?? P.z) + P['z' + i]);
      boot.quaternion.copy(q);
      const h = clamp01(P['h' + i]);
      if (h > 0) {
        q2.setFromEuler(e.set(P['p' + i] * 0.7, s * 0.2, s * 0.1, 'YXZ'));
        q2.premultiply(body.quaternion);
        v.set(s * (HIP[0] + 0.06), HIP[1] - 0.62, 0.05 + 0.35 * -P['p' + i]).applyMatrix4(body.matrix);
        w.set(0, ANKLE, -0.1).applyQuaternion(q2);
        v.sub(w);
        let down = 9;
        for (const p of SOLE) down = min(down, w.copy(p).applyQuaternion(q2).y);
        v.y = max(v.y, -down);
        boot.position.lerp(v, h);
        boot.quaternion.slerp(q2, h);
      }
      A.set(0, ANKLE, -0.1).applyQuaternion(boot.quaternion).add(boot.position);
      B.set(s * HIP[0], HIP[1], 0).applyMatrix4(body.matrix);
      D.subVectors(B, A);
      const far = D.length();
      if (far > ROD - 0.15) {
        v.copy(D).multiplyScalar((far - ROD + 0.15) / far);
        boot.position.add(v);
        A.add(v);
        D.subVectors(B, A);
      }
      leg.position.copy(A);
      leg.scale.set(1, max(0.15, min(1, (D.length() + 0.14) / ROD)), 1);
      leg.quaternion.setFromUnitVectors(UP, D.normalize()); // the rod slides into itself like an aerial
    }
    if (boom) burst(P.boom);
    live.dizzy = P.dizzy ?? 0;
    const F = P.F,
      face = me.face;
    face.express(F.mood, F.k);
    face.look(max(-1, min(1, F.look)), F.up);
    face.brow = F.brow;
    face.glow = max(0, F.glow);
    face.flinch = F.flinch;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }
  const keyAt = J.key.position.clone(),
    keyTurn = J.key.rotation.clone();
  // Every piece flies from where it was, turns, bounces and lies on the floor.
  const PIECES = [
      'body',
      'back',
      'plate',
      'grip',
      'key',
      'turret',
      'arm',
      ...Array.from({ length: CELLS }, (_, c) => [`bar${c}a`, `bar${c}b`]).flat(),
      'wrist',
      'glove',
      'bootL',
      'bootR',
      'legL',
      'legR',
    ],
    SPEED = {
      body: [-1.0, 5, -1.6],
      back: [-1.6, 6.5, -4.6],
      plate: [0.4, 7.4, 4.4],
      grip: [-0.6, 10, 0.4],
      key: [-5.2, 7, 0.6],
      turret: [3.6, 6, -1.4],
      arm: [4.2, 5, 1.0],
      wrist: [3.4, 7, 3.0],
      glove: [1.6, 4.2, 1.6],
      bootL: [2.6, 6.5, 3.4],
      bootR: [-3.4, 7.2, 3.0],
      legL: [2.4, 8, -1],
      legR: [-3, 8, -0.6],
    },
    corners = {};
  const dice = (i, k) => {
      const x = sin(i * 12.9 + k * 78.2) * 43758.5;
      return (x - floor(x)) * 2 - 1;
    },
    boxOf = (n) =>
      (corners[n] ??= (() => {
        const b = new T.Box3(),
          m = new T.Matrix4();
        for (const c of J[n].children)
          if (c.isMesh && c !== me.guest) {
            c.geometry.computeBoundingBox();
            c.updateMatrix();
            b.union(c.geometry.boundingBox.clone().applyMatrix4(m.copy(c.matrix)));
          }
        return Array.from({ length: 8 }, (_, i) =>
          V(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z),
        );
      })());
  const s1 = new T.Quaternion();
  function burst(a) {
    J.legL.scale.y = J.legR.scale.y = 1;
    const root = J.all;
    me.root.updateWorldMatrix(true, true);
    const inv = new T.Matrix4().copy(root.matrixWorld).invert(),
      done = PIECES.map((n) => new T.Matrix4().multiplyMatrices(inv, J[n].matrixWorld));
    PIECES.forEach((n, i) => {
      const p0 = V(),
        r0 = new T.Quaternion(),
        s0 = V(),
        end = new T.Quaternion(),
        box = boxOf(n),
        low = (Q) => {
          if (n === 'glove') return -floorOf(Q);
          let m = 9;
          for (const c of box) m = min(m, v.copy(c).applyQuaternion(Q).y);
          return m;
        };
      done[i].decompose(p0, r0, s0);
      const c0 = SPEED[n] ?? [dice(i, 1) * 5 + 1, 6 + 4.5 * abs(dice(i, 2)), dice(i, 3) * 5 + 1],
        om = n === 'glove' ? [1.2, 0.6, 0.8] : [dice(i, 4) * 6, dice(i, 5) * 3, dice(i, 6) * 6],
        G0 = n === 'glove' ? 46 : 30;
      // Its lowest corner falls and bounces once; how long that takes says how far it has turned, and it always ends on its flat side.
      const h0 = max(0, p0.y + low(r0)),
        land = (c0[1] + Math.sqrt(c0[1] ** 2 + 2 * G0 * h0)) / G0,
        hop = ((0.22 * (G0 * land - c0[1])) / G0) * 2,
        all = land + hop,
        at = min(a, all),
        y = at < land ? h0 + c0[1] * at - (G0 * at * at) / 2 : ((at - land) * (hop - at + land) * G0) / 2;
      end.setFromEuler(e.set(om[0] * all, om[1] * all, om[2] * all, 'XYZ')).multiply(r0);
      const size = w.set(box[1].x - box[0].x, box[2].y - box[0].y, box[4].z - box[0].z),
        thin = size.x <= size.y && size.x <= size.z ? 0 : size.y <= size.z ? 1 : 2;
      D.set(thin === 0 ? 1 : 0, thin === 1 ? 1 : 0, thin === 2 ? 1 : 0).applyQuaternion(end);
      if (D.y < 0) D.negate();
      q2.setFromUnitVectors(D, UP);
      q.setFromEuler(e.set(om[0] * at, om[1] * at, om[2] * at, 'XYZ')).multiply(r0);
      q.premultiply(s1.identity().slerp(q2, ease(at / all)));
      const slow = (1 - exp(-at * 2.2)) / 1.5;
      p0.set(p0.x + c0[0] * slow, y - low(q), p0.z + c0[2] * slow);
      const j = J[n];
      j.parent.updateWorldMatrix(true, false);
      M.multiplyMatrices(inv, j.parent.matrixWorld)
        .invert()
        .multiply(M2.compose(p0, q, ONE))
        .decompose(j.position, j.quaternion, s0);
      j.updateWorldMatrix(false, true);
    });
  }

  const KEEP = ['t', 'calm', 'off', 'boom', 'guest', 'soot', 'p', 'crack', 'ow', 'oa', 'op'];
  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      key = k + (s.mode ?? '') + (s.extra?.act ?? ''),
      old = P;
    aim(s);
    if (key !== wasK || t < wasT) {
      from =
        k !== 'strike' && k !== 'die' && t >= wasT && t - wasT < 0.12 && old.boom < 0 && old.off === P.off ? old : null;
      start = t;
    }
    wasK = key;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0) {
      from.rx -= TAU * round((from.rx - P.rx) / TAU);
      from.key -= ((PI * round((from.key - P.key) / PI)) / 0.9) * 0;
      P.fx ??= P.x * 0.6;
      P.fz ??= P.z;
      const f = { ...from, fx: from.fx ?? from.x * 0.6, fz: from.fz ?? from.z };
      for (const n in P) if (typeof P[n] === 'number' && !KEEP.includes(n)) P[n] = mix(P[n], f[n] ?? P[n], left);
    }
    apply();
  }

  // ---- what happens once, on its moment
  const puff = (n, r, o) => me.fx?.emit('puff', { on: me.root, x: P.x, y: 0.05, z: P.z, n, r, speed: 2, ...o }),
    jolt = (n) => {
      G.grip.v += 5 * n;
      G.plate.v += 1.1 * n;
      G.ring.v += 2 * n;
      G.key.v += 3 * n;
    },
    sparks = (on, n = 10, o) => me.fx?.emit('sparks', { on, x: 0, y: 0, z: 0, n, speed: 3.5, ...o }),
    slam = (r) =>
      me.fx?.emit('slam', {
        on: me.root,
        x: P.gx + 1.6 * sin(P.gb),
        y: 0.03,
        z: P.gz + 1.6 * cos(P.gb) * (P.ga > 0.6 ? 0.2 : 1),
        r,
      });
  const EVENTS = [
    ['notice', 0.29, () => (jolt(1), puff(3, 0.16))],
    ['wind', 0.13, () => puff(4, 0.18, { x: 2.9, z: 2 })],
    ['wind', 0.86, () => jolt(0.5)],
    [
      'strike',
      0.02,
      () => {
        jolt(2);
        puff(7, 0.24);
        sparks(J.arm, 12, { z: 0.4, dir: [0, 0.6, -1] });
      },
    ],
    [
      'strike',
      0.04,
      () =>
        me.fx?.emit('slash', {
          on: me.root,
          x: 2.0,
          y: 2.1,
          z: 1.5,
          axis: [1, 0, 0],
          dir: [0, 0.35, 1],
          r: 1.7,
          sweep: 1.5,
          wide: 0.13,
          color: 'cream',
        }),
    ],
    [
      'strike',
      0.075,
      () => {
        jolt(4);
        me.fx?.emit('clink', { on: J.glove, x: 0, y: 0, z: 3.0, dir: [0, 0, 1], r: 0.8 });
      },
    ],
    ['strike', 0.19, () => puff(5, 0.2, { z: ROOM })],
    [
      'strike',
      0.4,
      () => {
        slam(1.0);
        jolt(2);
      },
    ],
    [
      'strike',
      0.53,
      () => {
        puff(8, 0.26);
        sparks(J.body, 14, { y: -1.1, z: 0.9, dir: [0, 0.4, -1] });
        jolt(3);
      },
    ],
    [
      'strike',
      0.66,
      () => {
        jolt(4);
        me.fx?.emit('clink', { on: J.wrist, x: -0.8, y: 0, z: 0, dir: [0, 0, 1], r: 0.5 });
      },
    ],
    ['strike', 0.84, () => (puff(4, 0.2), jolt(1))],
    [
      'recover',
      0.7,
      () => {
        jolt(3);
        puff(6, 0.24, { x: 2, z: 5 });
      },
    ],
    [
      'recover',
      0.755,
      () => {
        jolt(4);
        me.fx?.emit('clink', { on: J.wrist, x: 0, y: 0, z: -0.3, dir: [0, 0, -1], r: 0.6 });
        puff(4, 0.2);
      },
    ],
    ['windjack', 0.33, () => (slam(0.7), jolt(2))],
    ...[0.42, 0.5, 0.58, 0.66, 0.73].map((a) => ['windjack', a, () => jolt(0.8)]),
    ['strikejack', 0.1, () => (jolt(2), puff(5, 0.2, { x: 2.4, z: 2.6 }))],
    [
      'strikejack',
      0.47,
      () => {
        me.fx?.emit('slam', { on: me.root, x: 1.7, y: 0.03, z: 5.7, r: 1.35 });
        jolt(4);
        puff(9, 0.3, { x: 1.7, z: 5.7 });
      },
    ],
    ['strikejack', 0.86, () => (puff(5, 0.2), jolt(1))],
    ['actdisarmed', 0.01, () => sparks(J.arm, 20, { y: 0.7 })],
    [
      'actdisarmed',
      0.05,
      () => {
        jolt(4);
        me.fx?.emit('clink', { on: J.arm, x: 0, y: 0.7, z: 0, dir: [0, 1, 0], r: 0.5 });
        puff(5, 0.22, { x: 2.8, z: 5.6 });
      },
    ],
    ...[0, 1, 2, 3].map((i) => ['actdisarmed', 0.38 + 0.055 * (i + 0.85), () => (jolt(1.2), sparks(J.wrist, 4))]),
    [
      'actdisarmed',
      0.66,
      () => {
        jolt(4);
        sparks(J.turret, 18);
        me.fx?.emit('clink', { on: J.turret, x: 0.6, y: 0, z: 0, dir: [1, 0, 0], r: 0.7 });
      },
    ],
    [
      'actdisarmed',
      0.76,
      () => {
        slam(0.9);
        puff(6, 0.24, { x: 0, z: 2.8 });
      },
    ],
    ['actdisarmed', 0.79, () => (puff(5, 0.2), jolt(2))],
    ['actwaves', 0.495, () => (puff(7, 0.22), jolt(2))],
    ['actwaves', 0.945, () => (puff(4, 0.18), jolt(1))],
    ...[0.84, 0.89].map((a) => ['actsurrender', a, () => puff(2, 0.13, { x: 1.6, z: 2.6, speed: 0.8 })]),
    ...[0.15, 0.22, 0.3].map((a, i) => [
      'die',
      a,
      () => {
        jolt(3);
        sparks(J.arm, 8);
        me.fx?.emit('chips', { on: J.plate, x: 1 - i, y: 0.7 - 0.5 * i, z: 0.1, n: 5 + i, colors: ['red', 'yellow'] });
      },
    ]),
    ['die', 0.44, () => (puff(8, 0.26), jolt(3))],
    [
      'die',
      BURST,
      () => {
        const o = { on: me.root, x: 0.6, y: 1.8, z: 2 };
        me.fx?.emit('clink', { ...o, r: 1.5 });
        me.fx?.emit('chips', {
          ...o,
          n: 34,
          speed: 6.5,
          size: 0.09,
          colors: ['red', 'red', 'blue', 'yellow', 'brass'],
        });
        me.fx?.emit('sparks', { ...o, n: 22, speed: 6, spread: 1 });
        puff(8, 0.32, { z: 2, speed: 3 });
      },
    ],
  ];
  for (const E of EVENTS) {
    if (E[0] === 'strike') E[1] = clockOf(FIRE, E[1], 1, 0) / 1.22;
    if (E[0] === 'recover') E[1] = clockOf(TOW, E[1], 1, 0) / 2.7;
    if (E[0] === 'die') E[1] *= 2.4 / DIE;
  }
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    turned = new T.Quaternion(),
    root = V(),
    rootWas = V(),
    seenG = V(),
    wasG = V(),
    velG = V(),
    accG = V();
  let seen = 0,
    down = 1;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        k = P.calm;
      // How he and his fist are thrown about: that is what moves handle, key and wrist.
      const feelIt = (j, now1, was1, vel1, acc1) => {
        j.updateWorldMatrix(true, false);
        now1.setFromMatrixPosition(j.matrixWorld).divideScalar(size);
        acc1.set(0, 0, 0);
        if (seen && now1.distanceTo(was1) < 60 * dt + 0.3) {
          acc1.copy(now1).sub(was1).divideScalar(dt);
          v.copy(acc1);
          acc1
            .sub(vel1)
            .divideScalar(max(dt, 1 / 60))
            .clampLength(0, 300);
          if (seen < 2) acc1.set(0, 0, 0);
          vel1.copy(v);
        } else vel1.set(0, 0, 0);
        was1.copy(now1);
      };
      feelIt(J.body, top, was, vel, acc);
      feelIt(J.wrist, seenG, wasG, velG, accG);
      seen = min(2, seen + 1);
      J.body.getWorldQuaternion(turned).invert();
      acc.applyQuaternion(turned).multiplyScalar(k);
      J.wrist.getWorldQuaternion(turned).invert();
      accG.applyQuaternion(turned).multiplyScalar(k);
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      const hard = S.phase === 'strike' || S.phase === 'die' || P.off;
      if (hard) for (const n of ['rx', 'rz', 'y']) if (G[n].was !== null) G[n].was = mix(P[n], G[n].was, 0.25);
      if (abs(P.rx) > 1.3) G.rx.was = P.rx;
      run(G.rx, dt, P.rx, max(-60, min(60, -acc.z)) * 0.07);
      run(G.rz, dt, P.rz, max(-60, min(60, acc.x)) * 0.07);
      run(G.y, dt, P.y, 0);
      run(G.key, dt, P.key * 0.9);
      run(G.plate, dt, 0);
      run(G.ring, dt, 0, max(-40, min(40, -accG.z)) * 0.4);
      run(G.ga, dt, 0, accG.y * 0.16);
      run(G.gc, dt, 0, accG.x * 0.12);
      run(G.grip, dt, 0, -acc.y * 1.1 - 26 * (P.grip > 0 ? 0 : 1));
      if (P.grip + G.grip.x < 0) {
        G.grip.x = -P.grip;
        if (G.grip.v < 0) G.grip.v *= -0.35;
      }
      if (S.phase === 'idle' || S.phase === 'laugh') {
        const high = P.gy - LOW;
        if (high > 0.25) down = 0;
        else if (!down && high < 0.06) {
          down = 1;
          puff(3, 0.17, { x: P.gx, z: P.gz + 1.5 });
          jolt(S.phase === 'laugh' ? 1.2 : 0.6);
        }
      }
      wound += dt * (S.phase === 'idle' ? 0.5 : 0) * k;
      const key = S.phase + (S.mode ?? '') + (S.extra?.act ?? ''),
        p = S.p ?? 0,
        before = last.k === key && p >= last.p ? last.p : -1;
      for (const [n, a, f] of EVENTS) if (n === key && before < a && p >= a && p - a < 0.2) f();
      last = { k: key, p };
      const b = floor(((S.time ?? 0) + 0.9) / 2.7);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink();
      }
      apply();
    }
    me.face.tick(dt);
  }
  void armLong;
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 4 * z * power;
      G.rz.v -= 4 * x * power;
      jolt(2 * power);
    },
  };
}
