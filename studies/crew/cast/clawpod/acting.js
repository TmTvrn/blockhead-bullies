// How Clawpod moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// Four fingers are his legs and his hands. A standing finger is solved from the floor up (hand.js), a free one is posed by angles; `u` glides between the two.
// The floor holds everything: a body that rests, a fist that lies under it, a finger that would dip in.
import * as T from 'three';
import { makeSeam } from '../gravitydrop/seam.js';
import { ease, clamp01, mix, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clickKey } from '../../../bullies-v2/kit/hardware.js';
import { turnOf } from '../../../bullies-v2/fx/swish.js';
import { weld } from '../../kit/weld.js';
import { SX, SZ, ROOT, OFF, L1, L2, TIP, FOOT, OUT, DEG, solve } from './hand.js';
import { BODY, BALL, HUT, POCKET } from './model.js';
const { exp, floor, hypot, sqrt, atan2 } = Math,
  U = 1 / SCALE,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion(),
  ALL = [0, 1, 2, 3],
  wrap = (a) => atan2(sin(a), cos(a));
export const CARD = {
  name: 'Clawpod',
  line: 'A collector with itchy fingers: what he has grabbed is his, even if it is only air.',
  weapon: 'Flies over you, spreads his four fingers, drops and claps them shut.',
  tool: 'When he squats on his catch the rotor nods down to one side: knock the brass collar off its mast. When he jumps after it, the grip pin under his belly pops out and the hand no longer closes.',
  helps:
    'He sets the roof on a hut so softly that nothing clicks, counts the corners, finds it crooked, tugs it straight and does it again.',
  size: [1.7, 3.45, 9.6],
};
const FAR = 2.06,
  WALK = 1.15 * U,
  PACE = 1.55,
  STAND = 0.7;
const T_WIND = 2.3,
  T_STRIKE = 0.5,
  T_REC = 6.94,
  T_FLICK = 5.1,
  T_DIS = 7.4,
  T_SUR = 4,
  T_HELP = 6.3,
  T_FID = 8.6,
  T_DIE = 2.5;
export const REEL = {
  'Mine!': [
    ['notice', 0.7],
    ['wind', T_WIND],
    ['strike', T_STRIKE],
    ['recover', T_REC],
  ],
  'Flick!': [
    ['notice', 0.4],
    ['act', T_FLICK, { extra: { act: 'flick' } }],
  ],
  Walk: [['idle', 2.6, { move: 1 }]],
  Fidget: [['act', T_FID, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', 2.4]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.8]],
  Punched: [['ouch', 0.5, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: [['act', T_DIS, { extra: { act: 'disarmed' }, hit: 1 }]],
  Surrender: [['act', T_SUR, { extra: { act: 'surrender' } }]],
  Helps: [
    ['act', T_HELP, { extra: { act: 'helps' } }],
    ['act', T_HELP, { extra: { act: 'helps' } }],
  ],
  'Knocked out': [['die', T_DIE, { hit: 1 }]],
};
export const SOLES = ['tip0', 'tip1', 'tip2', 'tip3'];
const spring = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
function run(s, dt, want, push = 0) {
  if (!Number.isFinite(want + push + s.x + s.v + (s.was ?? 0))) {
    s.x = s.v = 0;
    s.was = null;
    return;
  }
  if (s.was !== null) s.x -= (want - s.was) * s.lag;
  s.was = want;
  for (let left = dt; left > 1e-6; left -= 1 / 240) {
    const h = min(left, 1 / 240);
    s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h;
    s.x += s.v * h;
  }
  if (!Number.isFinite(s.x + s.v)) {
    s.x = s.v = 0;
    s.was = null;
  }
  if (abs(s.x) > s.limit) {
    s.x = max(-s.limit, min(s.limit, s.x));
    s.v *= 0.4;
  }
}
// Something that snaps into place and rings a little. s = seconds since.
const snap = (s, quick = 0.07, ring = 0.25) =>
  s <= 0 ? 0 : ease(s / quick) + (s > quick ? ring * sin((s - quick) * 42) * exp(-(s - quick) * 13) : 0);
// Fear in short bouts: `at` when it starts, how long, ten shivers a second, strong first and dying away. -1..1.
const bout = (u, at, long = 0.28) => {
  const s = u - at;
  return s <= 0 || s >= long ? 0 : sin(s * 62) * min(1, s / 0.04) * (1 - ease((s - long * 0.45) / (long * 0.55)));
};
// A thing thrown up with `up` from height `h`: [height, how far along 0..1, number of landings].
function thrown(t, h, up, g = 62) {
  const t1 = (up + sqrt(up * up + 2 * g * h)) / g;
  if (t <= 0) return [h, 0, 0];
  if (t < t1) return [max(0, h + up * t - (g * t * t) / 2), (0.86 * t) / t1, 0];
  let v = (g * t1 - up) * 0.36,
    s = t - t1,
    n = 1;
  const far = 0.86 + 0.14 * (1 - exp(-s * 5));
  while (n < 4) {
    const d = (2 * v) / g;
    if (s < d) return [max(0, v * s - (g * s * s) / 2), far, n];
    s -= d;
    v *= 0.38;
    n++;
  }
  return [0, far, n];
}
// Shapes of one finger: [yaw, bone, shank, tip] in degrees. 0 hangs, 90 points out, 180 points up, negative curls in.
const d4 = (l) => l.map((v) => v * DEG),
  HANG = d4([0, 58, 6, -24]),
  OPEN = d4([0, 128, 61, 12]),
  UP = d4([0, 158, 176, 180]),
  FLOP = d4([0, 96, 84, 88]),
  LAP = d4([0, 108, 38, 8]);
// Wrist to a place on the standing drawing (body space), tip at an absolute angle: for touching his own body.
const touch = (i, x, y, z, c, bend = 1) => [
  ...solve(i, x - SX[i] * ROOT[0], y - ROOT[1], z - SZ[i] * ROOT[2], bend),
  c * DEG,
];
// The closed hand: four hooks point to point under the belly. `k` squeezes: knuckles and wrists come up, the points stay together.
const CORE = hypot(ROOT[0], ROOT[2]),
  fist = (i, k = 0) =>
    touch(i, (SX[i] * ROOT[0] * 1.5) / CORE, ROOT[1] - 0.98 + 0.2 * k, (SZ[i] * ROOT[2] * 1.5) / CORE, -40 - 8 * k),
  FIST = ALL.map((i) => fist(i)),
  LAP2 = d4([0, 128, 96, 62]);
// The whole finger turned so that it points a certain way round (0 = ahead).
const aimed = (i, way, a, b, c) => [wrap(way * DEG - OUT[i]), a * DEG, b * DEG, c * DEG];

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { spin: 0, dizzy: 0 });
  const fingers0 = () =>
    Object.fromEntries(
      ALL.flatMap((i) => [
        ['x' + i, 0],
        ['y' + i, 0],
        ['z' + i, 0],
        ['p' + i, 0],
        ['u' + i, 0],
        ['q' + i, 0],
        ['a' + i, 1],
        ['b' + i, 0],
        ['c' + i, 0],
      ]),
    );
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    rest: 0,
    level: 0,
    turn: 0,
    nod: 0,
    jig: 0,
    spin: 1.2,
    rot: 0,
    grip: 0,
    sq: 0,
    held: 0,
    sad: 0,
    tight: 0,
    air: 0,
    key: 0,
    shake: 0,
    dizzy: 0,
    crack: 0,
    ring: 0,
    ringK: 0,
    ball: 0,
    bx: 0,
    by: 0,
    bz: -2.9,
    br: 0,
    hut: 0,
    hsq: 0,
    bhold: 0,
    by2: 0,
    rox: 0,
    ry1: 0,
    rx1: 0,
    rz1: 0,
    rt: 0,
    by1: 0,
    ...fingers0(),
  });
  let P = Object.assign(fresh(), { F: {}, on: {}, fl: [] }),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    speed = null,
    winks = 0,
    heard = {},
    wheel = 0;
  const G = {
    rx: spring(9, 0.25, 0.25, 0.22),
    rz: spring(9, 0.22, 0.25, 0.22),
    y: spring(15, 0.3, 0.2, 0.2),
    nod: spring(13, 0.14, 0.15, 0.3),
    sx: spring(8, 0.16, 0, 0.6),
    sz: spring(8, 0.16, 0, 0.6),
    sy: spring(11, 0.18, 0, 0.5),
  };

  // ---- corners of each piece, for floors and falls: the outermost points in many directions
  const skip = new Set(['cracks', 'warning', 'face', 'welded']),
    dirs = [],
    few = [];
  for (const [l, n] of [
    [dirs, 4],
    [few, 2],
  ])
    for (let x = -n; x <= n; x++)
      for (let y = -n; y <= n; y++)
        for (let z = -n; z <= n; z++) if (max(abs(x), abs(y), abs(z)) === n) l.push(V(x, y, z).normalize());
  me.root.updateMatrixWorld(true);
  const corners = (root, more = [], D = dirs) => {
    const best = D.map(() => [-1e9, null]),
      known = new Set(),
      back = J[root].matrixWorld.clone().invert(),
      M = new T.Matrix4(),
      v = V();
    for (const n of [root, ...more])
      for (const m of J[n].children) {
        if (!m.isMesh || skip.has(m.name)) continue;
        M.multiplyMatrices(back, m.matrixWorld);
        const A = m.geometry.attributes.position;
        for (let i = 0; i < A.count; i++) {
          v.fromBufferAttribute(A, i).applyMatrix4(M);
          const id = `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
          if (known.has(id)) continue;
          known.add(id);
          D.forEach((d, k) => {
            const s = d.dot(v);
            if (s > best[k][0]) best[k] = [s, v.clone()];
          });
        }
      }
    const seen = new Map();
    for (const [, p] of best)
      if (p)
        seen.set(
          p
            .toArray()
            .map((x) => x.toFixed(2))
            .join(),
          p,
        );
    return [...seen.values()];
  };
  const PTS = {
    body: corners('body', ['post0', 'post1', 'post2', 'post3']),
    rotor: corners('rotor', ['bent']),
    bent: corners('bent'),
    nut: corners('nut'),
    pin: corners('pin'),
  };
  for (const i of ALL)
    for (const n of ['bone', 'shank', 'tip']) PTS[n + i] = corners(n + i, [], n === 'tip' ? dirs : few);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    PTS.body.push(V(0.82 * cos(a), 0.32 + 0.82 * sin(a), -2.67));
  } // the winding key sweeps this circle
  const HOME = {};
  for (const n in PTS) HOME[n] = J[n].position.clone();
  HOME.mast = J.mast.position.clone();
  const REST = {},
    v0 = V(),
    lowOf = (n, q) => {
      let y = 1e9;
      for (const p of PTS[n]) y = min(y, v0.copy(p).applyQuaternion(q).y);
      return y;
    };

  // ---- wishes
  const plant = (i, x, z, y = 0, p = 0) => {
    P['x' + i] = x;
    P['y' + i] = max(0, y);
    P['z' + i] = z;
    P['p' + i] = p;
  };
  const free = (i, u, l) => {
    u = clamp01(u);
    if (u <= 0) return;
    const w = P['u' + i] <= 0 ? 1 : u;
    ['q', 'a', 'b', 'c'].forEach((k, n) => {
      P[k + i] = mix(P[k + i], l[n], w);
    });
    P['u' + i] = max(P['u' + i], u);
  };
  const every = (u, l) => {
      for (const i of ALL) free(i, u, Array.isArray(l[0]) ? l[i] : l);
    },
    clench = (k) => {
      for (const i of ALL) free(i, 1, fist(i, typeof k === 'function' ? k(i) : k));
    },
    bend = (i, a, b = a, c = b) => {
      P['a' + i] += a;
      P['b' + i] += b;
      P['c' + i] += c;
    };
  const lift = (h) => {
      P.y += h;
      for (const i of ALL) P['y' + i] += h;
    },
    shift = (x, z) => {
      P.x += x;
      P.z += z;
      for (const i of ALL) {
        P['x' + i] += x;
        P['z' + i] += z;
      }
    };
  const blend = (a, b, k) => a.map((v, n) => mix(v, b[n], k)),
    cue = (name, when) => {
      if (when) P.on[name] = true;
    };
  const fling = (n, t, to, lie, up = 14, spin = [1, 0, 0], turns = 1) => {
    if (t > 0) P.fl.push({ n, t, to, lie, up, spin, turns });
  };
  const ball = (x, z, y = 0, roll = z / BALL) => {
    P.ball = 1;
    P.bx = x;
    P.bz = z;
    P.by = y;
    P.br = roll;
  };

  // Sitting on his belly: the height of the box when he leans like this; a wrist brought to a place in the room; a pose laid down while he sat in the middle and looked straight ahead (leaning `rx`), its tip kept where it lies while he turns.
  const ra = V(),
    rq = Q(),
    re = new T.Euler(),
    HP = J.pin.position.clone();
  const seat = () => {
    rq.setFromEuler(re.set(P.rx, P.ry, P.rz));
    let y = 1e9;
    for (const p of PTS.body) y = min(y, ra.copy(p).applyQuaternion(rq).y);
    if (!P.fl.some((f) => f.n === 'pin'))
      for (const p of PTS.pin) {
        ra.copy(p).add(HP);
        ra.y += 0.5 * P.grip;
        y = min(y, ra.applyQuaternion(rq).y);
      }
    return 0.03 - y + max(0, P.y);
  };
  const sitting = (i, x, y, z, c) => {
    const h = seat();
    rq.invert();
    ra.set(x - P.x, y - h, z - P.z).applyQuaternion(rq);
    return touch(i, ra.x + BODY[0], ra.y + BODY[1], ra.z + BODY[2], c);
  };
  const lies = (i, l, rx = P.rx) => {
      const ry = P.ry,
        x = P.rx;
      P.ry = 0;
      P.rx = rx;
      const h = seat(),
        way = OUT[i] + l[0],
        d = OFF + L1 * sin(l[1]) + L2 * sin(l[2]);
      ra.set(
        SX[i] * ROOT[0] + d * sin(way) - BODY[0],
        ROOT[1] - L1 * cos(l[1]) - L2 * cos(l[2]) - BODY[1],
        SZ[i] * ROOT[2] + d * cos(way) - BODY[2],
      ).applyQuaternion(rq);
      P.ry = ry;
      P.rx = x;
      return [ra.x, ra.y + h, ra.z];
    },
    laid = (i, l, rx) => sitting(i, ...lies(i, l, rx), l[3] / DEG);
  // One clean step to the standing place, from where the wrist is now with the tip pitched by `p0`: up, over and down. k 0..1.
  const stepIn = (i, [x, y, z], p0, k, high) => {
    const z0 = p0 > 0 ? INNER : OUTER,
      o = z0 - (TIP * sin(p0) + z0 * cos(p0));
    plant(
      i,
      (x - SX[i] * FOOT[0] - o * sin(OUT[i])) * (1 - k),
      (z - SZ[i] * FOOT[1] - o * cos(OUT[i])) * (1 - k),
      max(0, y + lowTip(p0)) * (1 - k) + high * sin(PI * k),
      p0 * (1 - k),
    );
  };
  // A place beside a finger that lies on the floor and points `way` (degrees, 0 = ahead): `d` along it, `side` before its inner side. A ball there is pushed by it.
  const beside = (i, way, d, side) => {
    const w = way * DEG;
    return [SX[i] * ROOT[0] + d * sin(w) - SX[i] * side * cos(w), SZ[i] * ROOT[2] + d * cos(w) + SX[i] * side * sin(w)];
  };

  // Four fingertips drumming over a table: one after the other, left side first, and the box glides along on top.
  const BEAT = [0.5, 0, 0.78, 0.28];
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * WALK,
      a = min(0.78, (v * STAND) / PACE / 2),
      up = min(1, m * 1.4);
    for (const i of ALL) {
      const u = (((t * PACE + BEAT[i]) % 1) + 1) % 1;
      if (u < STAND) plant(i, 0, a * (1 - (2 * u) / STAND));
      else {
        const s = (u - STAND) / (1 - STAND);
        plant(i, 0, -a * cos(PI * s), 0.62 * up * sin(PI * s), -0.75 * up * sin(PI * s) + 0.3 * up * sin(2 * PI * s));
      }
      cue('tap' + i, up > 0.5 && u < 0.2);
    }
    const q = t * PACE * 2 * PI;
    P.y += up * (-0.12 + 0.09 * cos(2 * q + 0.4));
    P.rx += up * (0.13 + 0.03 * sin(2 * q));
    P.rz += 0.07 * up * sin(q + 0.6);
    P.ry += 0.06 * up * cos(q);
    P.x += 0.12 * up * sin(q + 0.3);
    P.nod -= 0.12 * up * sin(q + 0.2);
    P.spin = 4;
  }
  // Two front tips rub together: he has seen something.
  const rub = (t, w) => {
    if (w <= 0) return;
    const s = sin(t * 15);
    for (const i of [0, 1]) {
      plant(i, mix(0, -SX[i] * 1.8, w), w * (0.8 + 0.2 * s * SX[i]), 0.1 * w + 0.4 * sin(PI * w), 0.15 * w);
    }
    P.rx -= 0.02 * w;
    P.y += 0.85 * w;
    P.z += 0.12 * w;
  };

  function aim({ time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, reduce = false, extra = NONE }) {
    P = fresh();
    P.F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 };
    P.on = {};
    P.fl = [];
    P.hand = 0;
    extra = extra ?? NONE;
    p = clamp01(p);
    const F = P.F,
      calm = (P.calm = reduce ? 0.35 : 1);
    P.t = t;
    if (k === 'idle' || k === 'notice') {
      // High on his tips, bent forward like somebody at a shop window; now and then the tips rub.
      const w = 1 - min(1, m * 2),
        u = ((t % 6.2) + 6.2) % 6.2,
        r = k === 'idle' ? beat(u, 2.6, 2.9, 4.6, 4.95) * w : 0;
      P.rx = 0.07 * w;
      P.y = (0.05 * sin(2.1 * t) - 0.02) * w;
      P.rz = 0.035 * sin(1.05 * t) * w;
      P.x = -0.08 * sin(1.05 * t) * w;
      P.nod = -0.05 * sin(1.05 * t + 0.5) * w;
      rub(t, r);
      if (r > 0.5) {
        F.mood = 'smug';
        F.look = 0.5 * sin(t * 1.7);
        F.up = -0.3;
      }
    }
    if (k === 'idle') walk(t, m);
    if (k === 'notice') {
      const s = p * 0.7,
        a = beat(s, 0.02, 0.12, 0.2, 0.34),
        r = ease((s - 0.28) / 0.14);
      P.y += 0.2 * a;
      P.rx -= 0.16 * a;
      P.rx += 0.1 * r;
      rub(t, r * (1 - ease((s - 0.62) / 0.08) * 0.0));
      F.mood = s < 0.3 ? 'shock' : 'manic';
      F.brow = s < 0.3 ? 0.6 : -0.3;
      P.spin = 3 + 6 * r;
    } else if (k === 'wind') wind(p * T_WIND, t, F, calm);
    else if (k === 'strike') strike(p * T_STRIKE, F);
    else if (k === 'recover') recover(p * T_REC, t, F, calm);
    else if (k === 'laugh') laugh(p * 2.4, t, F, calm);
    else if (k === 'gasp') {
      const s = p * 0.8,
        d = snap(s, 0.08, 0.2) * (1 - ease((s - 0.6) / 0.2));
      P.y = 0.55 * d;
      for (const i of ALL) plant(i, SX[i] * 0.1 * d, 0, 0, -0.5 * d);
      P.rx = -0.1 * d;
      P.spin = 2 + 26 * beat(s, 0, 0.06, 0.2, 0.5);
      P.key = -0.6 * d;
      F.mood = 'shock';
      F.brow = 0.8;
      cue('gasp', s > 0.05);
    } else if (k === 'panic') panic(p * 1.8, t, F, calm);
    else if (k === 'ouch') {
      const s = p * 0.5,
        r = snap(s, 0.05, 0) * (1 - ease((s - 0.14) / 0.34)),
        a = extra.from ?? 0,
        side = sin(a) >= 0 ? 1 : -1;
      P.rx = -0.32 * r;
      P.z = -0.5 * r;
      P.y = -0.25 * r;
      P.rz = 0.2 * r * side;
      P.nod = -0.42 * snap(s, 0.08, 0.5) * (1 - ease((s - 0.2) / 0.3)) * side;
      const f = side > 0 ? 1 : 0;
      free(f, r, UP);
      bend(f, 0.2 * sin(s * 50) * r);
      P.spin = 9 * r;
      F.mood = s < 0.3 ? 'stun' : 'dazed';
    } else if (k === 'stun') dizzy(p * 2, t, F, calm);
    else if (k === 'sleep') {
      const b = 0.5 + 0.5 * sin(t * 1.6);
      P.rest = 1;
      P.hand = 1;
      clench(0.6 * b);
      P.rx = 0.1 + 0.05 * b;
      P.nod = 0.5;
      P.spin = 0.3;
      F.mood = 'sleepy';
    } else if (k === 'fume') {
      const s = p * 3,
        i = floor(s) % 4,
        q = s % 1;
      plant(i, 0, 0, 0.6 * sin(PI * min(1, q * 1.3)), -0.3);
      P.rx = 0.15;
      P.spin = 14;
      P.nod = 0.12 * sin(t * 23);
      F.mood = 'rage';
      cue('tap' + i, q > 0.75);
    } else if (k === 'held' || k === 'thrown') {
      P.y = 0.6;
      P.air = 1;
      every(1, HANG);
      for (const i of ALL) bend(i, 0.5 * sin(t * 15 + i * 1.6));
      P.rz = 0.1 * sin(t * 7);
      P.spin = 16;
      if (k === 'thrown') P.turn = p * 6;
      F.mood = 'shock';
    } else if (k === 'die') die(p * T_DIE, t, F, calm);
    else if (k === 'act')
      (({ flick, fidget, disarmed, surrender, helps })[extra.act] ?? (() => {}))(
        p * ({ flick: T_FLICK, fidget: T_FID, disarmed: T_DIS, surrender: T_SUR, helps: T_HELP }[extra.act] ?? 1),
        t,
        F,
        calm,
      );
    else if (k === 'idle' && extra.calm && m < 0.01) {
      const u = (t % 18) - 8;
      if (u > 0 && u < T_FID && wasK === 'idle' && t - start > u) /* never from the middle */ {
        P = Object.assign(P, fresh());
        fidget(u, t, F, calm);
      }
    }
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle' || k === 'recover') {
      P.rx -= 0.16 * clamp01(flash);
      P.nod += 0.3 * clamp01(flash);
    }
  }

  // What a blow has really taken: without the collar the blades slip and he only gets as far as a hop; without the pin the hand does not close, it plops.
  const slips = () => !!J.nut.userData.off,
    limp = () => !!J.pin.userData.off,
    high = () => (slips() ? 0.75 : HIGH),
    sagging = (k) => {
      if (limp()) for (const i of ALL) free(i, 0.42 * k, OPEN);
    };
  // ---- MINE!  Crouch, screw himself up into the air, hang over you with a hand that cannot wait.
  const HIGH = 2.9,
    hover = (t, w = 1) => {
      P.y += 0.12 * sin(t * 5.2) * w;
      P.x += 0.1 * sin(t * 2.6) * w;
      P.rz -= 0.05 * cos(t * 2.6) * w;
    };
  const wide = (i, k) => bend(i, 0.12 * k, 0.24 * k, 0.34 * k); // the last bit of stretch before the drop, more and more
  function wind(u, t, F, calm) {
    const load = beat(u, 0, 0.38, 0.46, 0.62),
      up = ease((u - 0.46) / 0.42),
      go = ease((u - 0.62) / 0.6),
      over = ease((u - 1.12) / 0.3),
      hang = ease((u - 1.9) / 0.14),
      more = clamp01((u - 1.96) / 0.27),
      grow = more ** 1.4,
      quake = u < 2.235 ? (0.25 + 0.75 * more) * hang * calm : 0,
      dip = beat(u, 0.6, 0.78, 0.95, 1.15),
      brake = beat(u, 1.05, 1.2, 1.3, 1.5);
    P.spin = 6 + 30 * ease(u / 0.5) + 10 * hang;
    P.y = -0.95 * load + high() * up + 0.45 * snap(u - 1.9, 0.12, 0.2);
    P.z = FAR * go;
    P.rx = 0.12 * load + 0.38 * dip - 0.2 * brake + 0.26 * over * (1 - brake);
    P.nod = -0.03 * sin(t * 30) * up;
    P.air = up;
    if (up > 0) hover(t, up * (1 - hang));
    P.shake = 2.2 * quake;
    P.y += 0.3 * grow;
    P.rx -= 0.2 * grow;
    P.nod += 0.13 * quake * sin(u * 66);
    if (slips()) {
      P.spin *= 0.45;
      P.nod += 0.3 * up * sin(u * 13);
      P.rz += 0.09 * up * sin(u * 13 - 0.7);
    }
    // The fingers let go of the floor one by one, trail behind, then open like a flower and wiggle.
    for (const i of ALL) {
      free(i, ease((u - 0.46 - 0.05 * i) / 0.2), HANG);
      const o = ease((u - 1.12 - 0.09 * [1, 0, 2, 3][i]) / 0.22),
        w = o * (1 - hang) * calm;
      if (o > 0) free(i, o, OPEN);
      bend(
        i,
        0.16 * w * sin(t * 17 + i * 1.5),
        0.42 * w * sin(t * 17 + i * 1.5 - 0.7),
        0.7 * w * sin(t * 17 + i * 1.5 - 1.4),
      );
      bend(i, 0.12 * hang, 0.3 * hang, 0.55 * hang);
      wide(i, grow);
      bend(
        i,
        0.03 * quake * sin(u * 66 + i * 1.3),
        0.08 * quake * sin(u * 66 + i * 1.3 - 0.6),
        0.2 * quake * sin(u * 66 + i * 1.3 - 1.2),
      );
      P['q' + i] += 0.12 * w * sin(t * 8 + i * 2);
    }
    P.ring = ease((u - 0.95) / 0.25);
    P.ringK = ease((u - 1.1) / 0.85);
    P.grip = -0.12 * over;
    F.mood = u < 0.46 ? 'grit' : u < 1.15 ? 'angry' : hang > 0.4 ? 'rage' : 'manic';
    F.up = -0.5 * over;
    F.brow = -1;
    F.glow = 0.6 * hang;
    cue('spool', u > 0.05);
    cue('off', u > 0.52);
    for (let i = 0; i < 9; i++) cue('wash' + i, u > 0.5 + i * 0.09);
  }
  function strike(u, F) {
    const fall = clamp01((u - 0.03) / 0.21),
      shut = ease((u - 0.16) / 0.1),
      s = u - 0.24,
      r = s > 0 ? exp(-s * 9) : 0;
    P.z = FAR;
    P.air = 1 - ease(s / 0.1);
    P.spin = 3;
    P.hand = 1;
    P.rest = s > 0 ? 1 : fall * fall * fall;
    P.y = (high() + 0.75) * (1 - fall * fall) + (s > 0 ? 0.55 * hop(clamp01((s - 0.02) / 0.15)) : 0);
    P.rx = 0.06 * (1 - fall) + 0.08 * r * sin(s * 40);
    for (const i of ALL) {
      free(i, 1, blend(OPEN, fist(i, s > 0 ? 1.7 * r * abs(cos(s * 20)) : 0), shut));
      bend(i, 0.12 * (1 - shut), 0.3 * (1 - shut), 0.55 * (1 - shut));
      wide(i, 1 - shut);
    }
    sagging(shut);
    P.grip = shut * (1 + 0.35 * r);
    P.ring = 1 - ease(s / 0.1);
    P.ringK = 1;
    P.nod = 0.3 * r * sin(s * 30);
    F.mood = s < 0 ? 'bellow' : 'grit';
    F.brow = -1;
    F.glow = 1 - shut;
    cue('clap', s > 0);
    cue('land2', s > 0.17);
  }
  // Smug on his catch. The hand opens: nothing. Count the fingers: one, two, three. Three?! The fourth taps him on the roof from behind.
  const OVER = touch(3, 2.25, 6.13, -1.9, -74, -1),
    LEFT = [aimed(0, -76, 142, 170, 178), aimed(1, 88, 142, 170, 178), d4([28, 150, 172, 178]), OVER],
    PEEP = 1.7,
    SIT = 2.5,
    PLOP = 0.58,
    SAT = 0.74,
    TAP = 4.5,
    JUMP = 5.06,
    HOMEAT = 5.48,
    TRAIL = [
      [0, 74, 48, 24],
      [0, 84, 62, 40],
      [0, 34, 8, -14],
      [0, 26, 0, -24],
    ].map(d4),
    LAPS = (i) => (i < 2 ? LAP : d4([SX[i] * -10, 100, 60, 40]));
  function recover(u, t, F, calm) {
    P.z = FAR;
    P.spin = 1.5;
    P.hand = 1;
    if (u < SIT) {
      const open = ease((u - PEEP) / 0.42),
        look = ease((u - PEEP - 0.33) / 0.22),
        sway = 1 - ease((u - PEEP) / 0.1),
        br = beat(u, 0.1, 0.32, 1.45, 1.7);
      // The braking rotor nods down to one side, then to the other: here you can hit the collar.
      P.nod = br * (u < 0.95 ? 0.6 * snap(u - 0.1, 0.2, 0.12) : 0.6 * cos(PI * ease((u - 0.92) / 0.24)));
      P.spin = 3 * (1 - br) + 1.2;
      P.rest = 1 - open;
      P.grip = 1 - open;
      const giggle = beat(u, 0.5, 0.65, 1.0, 1.2);
      P.rz = (0.06 * sin(u * 7) - 0.12 * P.nod) * sway;
      P.y = 0.08 * abs(sin(u * 22)) * giggle;
      clench((i) => (0.5 + 0.5 * sin(u * 9 + i * 1.6)) * sway + 0.9 * beat(u, 1.5, 1.62, 1.68, 1.78));
      sagging(sway);
      P.rx = 0.05 * sway;
      F.mood = u < 0.45 ? 'smug' : u < 1.2 ? 'chuckle' : 'smug';
      F.look = u > 1.2 ? 0.6 : 0;
      F.up = -0.4;
      if (open > 0) {
        // Up on his tips, the front ones apart, bent over the empty place.
        // He pushes up on the closed fist, then the tips step out in small arcs one after the other, the back pair last, and only then the weight goes over.
        const o = u - PEEP,
          p0 = -46 * DEG,
          off = OUTER - (TIP * sin(p0) + OUTER * cos(p0));
        P.rest = P.hand = 0;
        P.grip = 1 - open;
        P.level = mix(-1.19 + 0.26 * ease(o / 0.1), 0, ease((o - 0.25) / 0.17));
        for (const i of ALL) {
          const k = ease((o - [0.05, 0.08, 0.13, 0.16][i]) / 0.12),
            wx = SX[i] * ((ROOT[0] * 1.5) / CORE - FOOT[0]) - off * sin(OUT[i]),
            wz = SZ[i] * ((ROOT[2] * 1.5) / CORE - FOOT[1]) - off * cos(OUT[i]);
          plant(
            i,
            mix(wx, SX[i] * (i < 2 ? 0.3 : 0), k),
            FAR + mix(wz, i < 2 ? -0.1 : -0.5, k),
            (1 - k) * (0.95 + lowTip(p0)) + 0.36 * sin(PI * k),
            p0 * (1 - k),
          );
          P['u' + i] = 0;
          free(i, 1 - ease(o / 0.06), fist(i, 0.5));
        }
        const tilt = 0.09 * sin((u - 2.1) * 9) * look;
        P.y = 0.1 * open;
        P.rx += 0.42 * look;
        P.z = FAR - 0.1 * look;
        P.rz += tilt;
        F.mood = u < 2.12 ? 'smug' : 'shock';
        F.up = -1;
        F.look = 0.7 * sin((u - 2.1) * 9) * look;
        F.brow = 0.6;
        cue('empty', u > 2.12);
      }
      return;
    }
    if (u < SIT + SAT) {
      // Nothing! Up he goes, stiff. Then the knuckles give way, the tips fly up, and he sits down like a dropped crate.
      const s = u - SIT,
        up = ease(s / 0.13),
        fall = clamp01((s - 0.36) / (PLOP - 0.36)),
        r = s > PLOP ? exp(-(s - PLOP) * 22) : 0,
        hit = ease((s - PLOP) / 0.06),
        tip = ease((s - 0.27) / 0.14) * (1 - hit);
      P.rest = fall ** 2.4;
      P.hand = 0;
      P.y = (0.1 + 0.42 * up) * (1 - fall) - 0.3 * ease((s - 0.28) / 0.1) * (1 - fall);
      P.z = FAR - 0.1 * (1 - up);
      P.x = 0.12 * tip;
      P.rx = 0.42 * (1 - up) - 0.1 * up + 0.12 * fall * (1 - hit) - 0.06 * hit;
      P.rz = -0.2 * tip;
      P.grip = 0.9 * fall;
      P.spin = 1.2 * (1 - up);
      P.sq = r;
      P.nod = -0.06 * up - 0.25 * tip;
      // The front left knuckle goes first and he tips over it; the others follow one by one. Their tips slap down after the box has hit.
      for (const i of ALL) {
        const n = [2, 0, 3, 1][i],
          arms = ease((s - 0.26 - 0.05 * n) / 0.15),
          slap = ease((s - PLOP - 0.02 - 0.02 * n) / 0.07);
        plant(i, SX[i] * (i < 2 ? 0.3 : 0), FAR + (i < 2 ? -0.1 : -0.5), 0.9 * arms, 0);
        free(i, arms, blend(blend(LAP2, UP, 0.18 * (n % 2)), LAPS(i), slap));
      }
      F.mood = 'shock';
      F.up = up * 0.3;
      F.brow = 1;
      F.look = 0;
      cue('plop', s > PLOP);
      return;
    }
    u -= SAT - 0.28 - 0.22;
    if (u < JUMP) {
      const down = 1,
        n = [3.04, 3.36, 3.7],
        up = n.map((at) => snap(u - at, 0.09, 0.2));
      P.rest = 1;
      P.hand = 0;
      P.z = FAR;
      P.rx = -0.06;
      P.grip = 0.9;
      for (const i of ALL) {
        plant(i, SX[i] * (i < 2 ? 0.3 : 0), FAR + (i < 2 ? -0.1 : -0.5));
        free(i, down, i < 2 ? LAP : d4([SX[i] * -10, 100, 60, 40]));
      }
      // Left, right, and one from behind.
      free(1, up[0], LEFT[1]);
      free(0, up[1], LEFT[0]);
      free(2, up[2], LEFT[2]);
      up.forEach((_, i) => cue('count' + i, u > n[i]));
      const nod = n.reduce((q, at) => q + beat(u, at - 0.02, at + 0.06, at + 0.1, at + 0.24), 0);
      P.rx += 0.1 * nod;
      P.rz = 0.07 * (up[0] * (u < n[1] ? 1 : 0) - up[1] * (u < n[2] ? 1 : 0));
      F.mood = u < 4.0 ? 'idle' : 'dazed';
      F.look = u < n[1] ? 1 : u < n[2] ? -1 : -0.8;
      F.up = 0.3;
      F.brow = 0.4;
      if (u > 3.95) {
        // Three? He looks left, he looks right.
        const a = beat(u, 3.95, 4.05, 4.2, 4.28),
          b = beat(u, 4.22, 4.32, 4.42, 4.5);
        P.ry = 0.3 * (a - b);
        F.look = a - b;
        F.up = 0;
        F.brow = 0.8;
        F.mood = 'dazed';
        for (const i of [0, 1, 2]) bend(i, 0.1 * sin(u * 24) * calm);
      }
      // The fourth has been behind him all the time. Tap. Tap.
      const rise = ease((u - 3.75) / 0.4),
        k = [TAP, TAP + 0.2].reduce((q, at) => q + beat(u, at - 0.13, at - 0.05, at - 0.03, at + 0.02), 0);
      if (rise > 0) {
        free(3, rise, OVER);
        bend(3, -0.05 * k, -0.2 * k, 0.75 * k + 0.5 * (1 - ease((u - 4.32) / 0.08)));
      }
      cue('knock0', u > TAP);
      cue('knock1', u > TAP + 0.2);
      if (u > TAP) {
        const f =
          beat(u, TAP, TAP + 0.03, TAP + 0.05, TAP + 0.16) + beat(u, TAP + 0.2, TAP + 0.23, TAP + 0.25, TAP + 0.36);
        P.rx += 0.07 * f;
        P.ry = 0;
        F.mood = u < TAP + 0.22 ? 'stun' : 'shock';
        F.up = 1;
        F.look = 0;
        P.shake = 0.8 * ease((u - 4.8) / 0.1);
      }
      P.nod = 0.3 * rise;
      // Fright: all four slap down on the floor and he ducks between them, ready to push.
      const duck = ease((u - 4.84) / 0.1);
      if (duck > 0) {
        for (const i of ALL) {
          P['u' + i] *= 1 - ease((u - 4.84 - 0.012 * i) / 0.1);
          plant(i, 0, FAR);
        }
        P.sq = 1.2 * duck;
        P.rx += 0.14 * duck;
        P.nod *= 1 - duck;
        F.up = 0.4;
        cue('duck', u > 4.94);
      }
    } else {
      // A leap back home, and there they are: four!
      const f = clamp01((u - JUMP) / (HOMEAT - JUMP)),
        s = u - HOMEAT,
        h = 2.2 * hop(f),
        wave = beat(u, 5.7, 5.82, 6.22, 6.42),
        push = f < 0.17;
      P.rest = 1 - ease(f * 6);
      P.sq = 1.2 * (1 - ease(f * 6)) - 0.8 * beat(f, 0.05, 0.2, 0.3, 0.6);
      P.hand = 0;
      P.z = 0;
      shift(0, FAR * (1 - f));
      lift(h);
      P.air = hop(f);
      P.spin = 3 + 22 * hop(f);
      P.nod = 0.3 * (1 - f) + 0.1 * sin(u * 20) * hop(f);
      for (const i of ALL) {
        const k = ease((f - 0.07) / 0.26);
        plant(i, 0, mix(FAR, FAR * (1 - f), k), h * k, -0.9 * min(1, f / 0.17) * (1 - ease((f - 0.17) / 0.5)));
        if (!push)
          free(
            i,
            ease((f - 0.17) / 0.16) * (1 - ease((f - 0.62) / 0.38)),
            blend(TRAIL[i], HANG, ease((f - 0.5) / 0.4)),
          );
      }
      P.rx = -0.25 * hop(f) + 0.07;
      if (s > 0) P.y -= 0.5 * beat(s, 0, 0.05, 0.08, 0.25);
      cue('leap', true);
      cue('home', s > 0);
      free(3, wave, d4([-52, 142, 172, 180]));
      bend(3, 0, 0.3 * sin(u * 24) * wave, 0.6 * sin(u * 24 - 0.5) * wave);
      P.ry += 0.18 * wave;
      P.rz += -0.08 * wave;
      F.mood = s < 0.2 ? 'shock' : s < 0.55 ? 'haha' : 'chuckle';
      F.look = wave;
      F.up = 0.4 * wave;
      F.brow = 0.6;
    }
  }

  // ---- second trick: his dearest ball, one finger cocked like a trigger, and so much backspin that it comes home by itself
  function flick(u, t, F, calm) {
    const OUTS = 1.55,
      BACK = 3.3,
      AT = 3.35,
      s = u - OUTS,
      slip = beat(u, 1.36, 1.385, 1.4, 1.46),
      more = clamp01((u - 0.95) / (OUTS - 0.95)),
      gone = 1 - ease((s + 0.0) / 0.03),
      load = (0.42 * ease((u - 0.72) / 0.28) + 0.58 * more - 0.24 * slip) * gone,
      jit = more * more * gone * (s < 0 ? 1 : 0),
      kick = beat(s, 0, 0.04, 0.12, 0.45);
    P.spin = 1.5;
    // Out of the pocket behind the palm it drops, a back finger gives it a push. Later it trembles behind the trigger.
    const drop = clamp01(u / 0.13),
      roll = ease((u - 0.1) / 0.46);
    if (s < 0)
      ball(
        0.05 * sin(u * 67) * jit,
        mix(POCKET[0], AT, roll) + 0.05 * jit,
        u < 0.13 ? 2.72 * (1 - drop * drop) : 0.22 * hop(clamp01((u - 0.13) / 0.14)),
        mix(POCKET[0], AT, roll) / BALL + 0.16 * sin(u * 61) * jit,
      );
    else {
      const k = clamp01(s / (BACK - OUTS)),
        z =
          k < 0.24
            ? mix(AT, 6.9, 1 - (1 - k / 0.24) ** 2)
            : k < 0.42
              ? 6.9
              : mix(6.9, AT - 0.2, ease((k - 0.42) / 0.58));
      ball(0.12 * sin(k * PI), z, 0.35 * hop(clamp01(k / 0.12)), AT / BALL - 26 * (1 - (1 - k) ** 1.6));
      if (k > 0.22 && k < 0.5) cue('spin' + floor(u * 16), true);
    }
    plant(2, 0, 0, 0.5 * beat(u, 0.06, 0.13, 0.17, 0.28), 0);
    P.rx = 0.06 + 0.17 * load;
    P.z = -0.85 * load;
    P.y = -0.95 * load;
    P.shake = 1.6 * jit;
    // Cocked: curled up tight behind the ball, tighter and tighter, held by the other one, which bends under the load and lets go.
    const cock = [wrap(6 * DEG - OUT[0]), ...d4([mix(84, 70, load), mix(34, 2, load), mix(-44, -92, load)])],
      shot = [wrap(8 * DEG - OUT[0]), ...d4([96, 78, 84])];
    free(
      0,
      ease((u - 0.6) / 0.25) * (1 - ease((s - 0.5) / 0.25)),
      s < 0 ? cock : blend(cock, shot, snap(s, 0.045, 0.3)),
    );
    bend(0, 0.02 * jit * sin(u * 67), -0.05 * jit * sin(u * 67), -0.14 * jit * sin(u * 67 - 0.5));
    const hold = beat(u, 0.62, 0.85, OUTS, OUTS + 0.12);
    if (hold > 0)
      plant(
        1,
        -1.05 * hold,
        (0.95 + 0.3 * load - 0.14 * slip) * hold,
        0.35 * sin(PI * min(1, hold)) * (hold < 1 ? 1 : 0),
        (0.12 + 0.4 * load + 0.05 * jit * sin(u * 67)) * hold,
      );
    P.rx += -0.2 * kick;
    P.z -= 0.35 * kick;
    P.ry = 0.14 * load - 0.2 * kick;
    P.nod = 0.2 * kick + 0.09 * jit * sin(u * 63);
    F.mood = u < 0.7 ? 'smug' : s < 0 ? (slip > 0.3 ? 'shock' : 'grit') : s < 0.3 ? 'bellow' : 'manic';
    F.up = -0.4;
    F.brow = s < 0 ? -0.8 : 0.4;
    F.glow = 0.4 * jit;
    cue('shoot', s > 0);
    cue('push', u > 0.13);
    cue('slip', u > 1.37);
    if (s > 0.42) {
      // Parted already? Both arms out for it: come here!
      const miss = beat(u, 2.05, 2.25, 2.95, 3.25),
        beck = sin(u * 17);
      P.rx += 0.14 * miss;
      P.z += 0.35 * miss;
      P.y -= 0.35 * miss;
      for (const i of [0, 1]) {
        free(i, miss, aimed(i, SX[i] * 12, 100, 88, 92));
        bend(i, 0, 0.12 * miss * beck, 0.55 * miss * beck);
      }
      F.mood = u < 2.3 ? 'shock' : u < BACK ? 'dazed' : 'chuckle';
      F.brow = 1;
      F.up = u < BACK ? -0.1 : -0.8;
      // The left one catches it, the right one closes in, up it goes before his eyes, and he rocks it. Then down, under him, and a back finger tips it into the pocket.
      const c1 = beat(u, 3.1, 3.28, 4.42, 4.6),
        c0 = beat(u, 3.34, 3.5, 4.4, 4.56),
        up = ease((u - 3.52) / 0.2) * (1 - ease((u - 4.28) / 0.16)),
        rock = 1.25 * beat(u, 3.66, 3.76, 4.2, 4.34),
        hug = max(c0, c1);
      for (const [i, c] of [
        [1, c1],
        [0, c0],
      ]) {
        const x = SX[i] * (0.74 - 0.1 * up);
        free(i, c, blend(touch(i, x, 1.32, 3.1, -14), touch(i, x, 2.95, 3.2, -6, -1), up));
      } // knuckles down, so that he and we can see it
      cue('hug', u > BACK - 0.04);
      cue('hug1', u > 3.48);
      P.rx += 0.12 * hug - 0.16 * up;
      P.rz = 0.24 * sin(((u - 3.72) * 2 * PI) / 0.3) * rock * calm;
      P.x = 0.3 * sin(((u - 3.72) * 2 * PI) / 0.3) * rock * calm;
      P.y -= 0.2 * hug;
      P.nod -= 0.3 * sin(((u - 3.8) * 2 * PI) / 0.3) * rock * calm;
      if (u > BACK) {
        const under = ease((u - 4.5) / 0.18),
          toss = clamp01((u - 4.68) / 0.13);
        ball(
          0.06 * ease((u - BACK) / 0.05) * (1 - ease((u - 3.4) / 0.1)),
          mix(AT - 0.2 + 0.05 * up, POCKET[0], under),
          1.63 * up + 2.75 * ease(toss),
          (AT - 0.2) / BALL - 26 - 9 * under + 0.5 * rock * sin(u * 9),
        );
        P.bhold = up;
        if (toss >= 1) P.ball = 0;
        const tip = beat(u, 4.38, 4.64, 4.84, 5.06);
        if (tip > 0) P.y2 = 0.9 * sin(PI * tip);
        free(
          2,
          tip,
          touch(
            2,
            -0.15,
            mix(1.95 + 0.6 * (1 - ease((u - 4.52) / 0.14)), 3.0, ease((u - 4.67) / 0.13)),
            mix(-1.9, -1.75, ease((u - 4.67) / 0.13)),
            52,
          ),
        );
        P.y -= 0.5 * beat(u, 4.5, 4.66, 4.72, 4.88);
        P.y += 0.16 * beat(u, 4.78, 4.84, 4.87, 5.0);
        cue('pocket', toss >= 1);
        if (toss >= 1) {
          F.mood = 'smug';
          F.up = 0;
        }
      }
    }
  }

  // ---- two gags while nobody fights
  function fidget(u, t, F, calm) {
    P.rx = 0.07;
    P.y = 0.03 * sin(u * 2.1);
    P.spin = 1.2;
    if (u < 3.7) {
      // Bored: the fingertips drum on the floor, faster and faster. Then one gets stuck, and is cracked.
      const w = span(u, 0.25, 1.75, 0.2),
        q = u * (1.7 + 0.5 * u);
      for (const i of ALL) {
        const c = (((q - [0.75, 0, 0.5, 0.25][i]) % 1) + 1) % 1;
        if (c < 0.3) plant(i, 0, 0, 0.45 * w * sin((PI * c) / 0.3), -0.45 * w * sin((PI * c) / 0.3));
        cue('drum' + i + (floor(q - [0.75, 0, 0.5, 0.25][i]) % 2), w > 0.6 && c > 0.3 && c < 0.45);
      }
      F.mood = u < 1.9 ? 'sleepy' : 'idle';
      F.look = 0.7 * sin(u * 1.6);
      P.rz = 0.04 * sin(q * 2 * PI) * w;
      const out = beat(u, 1.95, 2.2, 3.3, 3.6),
        pull = ease((u - 2.3) / 0.45) * (1 - ease((u - 2.86) / 0.04)),
        cr = u - 2.86;
      free(0, out, aimed(0, -28, 128, 150, 170));
      bend(0, 0, 0.25 * pull, 0.75 * pull - 0.5 * snap(cr, 0.05, 0.6) * out);
      if (out > 0) {
        P.rz += -0.09 * out;
        P.ry = -0.12 * out;
        P.x = 0.2 * out;
        F.look = -0.9;
        F.up = 0.3;
        F.mood = u < 2.3 ? 'idle' : cr < 0 ? 'grit' : cr < 0.14 ? 'stun' : 'sleepy';
        P.shake = 0.6 * pull;
      }
      if (cr > 0) {
        cue('crack', true);
        const j = beat(cr, 0, 0.05, 0.08, 0.35);
        P.y += 0.3 * j;
        P.nod = 0.3 * snap(cr, 0.05, 0.5) * (1 - ease((cr - 0.2) / 0.3));
        P.rot = 0.785 * snap(cr, 0.07, 0.2);
      }
    } else {
      // The ball: out, up to the eyes, a look left, a look right, and under him it goes: he broods on it like a hen.
      const SPREAD = d4([0, 116, 74, 60]),
        s = u - 3.7,
        down = ease(s / 0.25),
        hold = beat(u, 4.45, 4.8, 6.15, 6.4),
        hopp = clamp01((u - 6.45) / 0.36),
        on = ease((u - 6.72) / 0.1),
        end = ease((u - 8.15) / 0.35);
      P.rot = 0.785 * (1 - end);
      P.rest = down * (1 - end);
      P.grip = 0.9 * P.rest;
      P.y = P.rest > 0.99 ? 0 : P.y;
      for (const i of ALL) {
        P['y' + i] = 0.6 * sin(PI * down);
        free(i, down * (1 - end), i < 2 ? aimed(i, SX[i] * 34, 98, 78, 60) : SPREAD);
        if (end > 0) P['y' + i] = 0.3 * sin(PI * end);
      }
      // It rolls out of the pocket, a back finger sweeps it round the outside, the front one lifts, lets it pass, drops behind it and rakes it in.
      const out = clamp01((u - 3.62) / 0.13),
        away = ease((u - 3.66) / 0.3),
        W3 = mix(172, 108, ease((u - 4.0) / 0.22)),
        hook = beat(u, 3.72, 3.95, 4.2, 4.4),
        W1 = mix(76, -14, ease((u - 4.5) / 0.32)),
        by3 = beside(3, W3, 2.7, 0.8),
        by1 = beside(1, W1, mix(2.7, 2.15, ease((u - 4.5) / 0.32)), 0.86),
        run = clamp01((u - 4.2) / 0.31);
      let bx, bz;
      if (u < 4.0) {
        bx = by3[0] * away;
        bz = mix(POCKET[0], by3[1], away);
      } else if (u < 4.2) [bx, bz] = by3;
      else {
        const k = 1 - run,
          mx = 5.2,
          mz = 0.6;
        bx = k * k * by3[0] + 2 * k * run * mx + run * run * by1[0];
        bz = k * k * by3[1] + 2 * k * run * mz + run * run * by1[1];
      }
      // The arms close, the narrowing gap squeezes it forward and up: there he holds it between both wrists, below his face, till they open.
      const up = ease((u - 4.72) / 0.16),
        open = ease((u - 6.3) / 0.13),
        pat = beat(u, 4.98, 5.04, 5.06, 5.14) + beat(u, 5.18, 5.24, 5.26, 5.34);
      bx = mix(bx, -0.03, up);
      bz = mix(bz, 4.3, up);
      ball(
        bx,
        bz,
        2.72 * (1 - out * out) +
          (1.0 * up + 0.2 * sin(PI * clamp01((u - 4.74) / 0.24)) + 0.16 * pat) * (1 - open * open),
        (bz + 0.8 * bx) / BALL + 0.35 * sin(u * 5) * hold,
      );
      free(3, hook, aimed(3, W3, 134, 66, mix(-20, 40, ease((u - 4.0) / 0.22))));
      P.rx = 0.05 - 0.17 * hold;
      F.mood = 'manic';
      F.up = -0.8 + 0.4 * hold;
      F.brow = 0.6;
      const l = beat(u, 5.2, 5.3, 5.55, 5.65),
        r = beat(u, 5.62, 5.74, 6.0, 6.1);
      P.ry = 0.18 * (l - r);
      P.x = -1.2 * P.ry;
      P.z = -1.2 * abs(P.ry); // he turns about the front corner on the far side, the arms stay round the ball
      if (l + r > 0) for (const i of [2, 3]) free(i, 1, laid(i, SPREAD));
      if (l + r > 0.1) {
        F.mood = 'sniff';
        F.look = l - r;
        F.up = 0;
        F.brow = -0.6;
      }
      {
        const c1 = beat(u, 4.2, 4.33, 6.3, 6.5),
          high = 1 - ease((u - 4.42) / 0.09),
          c0 = beat(u, 4.5, 4.7, 6.26, 6.46),
          low0 = ease((u - 4.68) / 0.14);
        if (c1 > 0) free(1, c1, laid(1, blend(aimed(1, W1, 96, 84, 80), aimed(1, W1, 158, 112, 70), high)));
        if (c0 > 0)
          free(
            0,
            c0,
            laid(0, blend(aimed(0, 40, 138, 100, 70), aimed(0, 14, 104 + 9 * pat, 79 + 8 * pat, 50 + 12 * pat), low0)),
          );
      }
      if (hopp > 0) {
        P.y = 1.0 * hop(hopp);
        P.bz = mix(bz, 0, ease(hopp * 1.15));
        P.bx = mix(bx, 0, ease(hopp * 1.15));
        P.by = 0;
        P.br = (P.bz + 0.8 * P.bx) / BALL;
        const w = on * (1 - end),
          a = sin(u * 8.5) * exp(-max(0, u - 7.6) * 1.5);
        if (on > 0) {
          P.y = max(P.y, w * 0.72);
          P.rz = 0.2 * a * w;
          P.rx = 0.05 + 0.07 * cos(u * 8.5) * w;
          P.x = -0.25 * a * w;
          P.bx = -0.12 * a * w;
          P.nod = -0.25 * a * w;
          for (const i of ALL) {
            free(i, w, i < 2 ? aimed(i, SX[i] * 62, 100, 40, 4) : d4([0, 100, 40, 4]));
            bend(i, 0.14 * w * (1 + SX[i] * a), 0.1 * w);
          }
        }
        F.mood = u < 6.75 ? 'grit' : u < 7.3 ? 'shock' : 'smug';
        F.look = u > 7.3 ? 0.4 * sin(u * 4) : 0;
        F.up = 0;
        cue('brood', on > 0.3); // He wriggles until it sits right under the pocket, squats deep, and when he gets up it is gone.
        const set = ease((u - 7.75) / 0.2),
          deep = beat(u, 7.9, 8.08, 8.16, 8.4);
        if (u > 7.75) {
          ball(P.bx * (1 - set), POCKET[0] * set);
          P.z = 0.0;
          P.y = max(0, P.y - 0.72 * deep);
          P.sq = 0.8 * deep;
          P.nod += 0.2 * deep;
          F.mood = u < 8.1 ? 'grit' : 'smug';
          cue('pocket', u > 8.08);
          if (u > 8.1) P.ball = 0;
        }
      }
    }
  }

  // He laughs like people who slap their thighs: down on his belly, one finger beats the floor, his hat bobs along.
  function laugh(s, t, F, calm) {
    // One blow every .36 s: flat on the floor for a picture, slowly up, a short hang, down like a whip. The box hops from it.
    const EACH = 0.36,
      FIRST = 0.42,
      LAST = FIRST + 4 * EACH,
      down = ease(s / 0.18),
      end = ease((s - 2.1) / 0.28),
      w = down * (1 - end),
      n = floor((s - FIRST) / EACH + 1e-6),
      c = s >= LAST ? 0 : (s - FIRST) / EACH - n,
      since = n < 0 ? 9 : s - FIRST - min(n, 4) * EACH,
      high = (c) => (c < 0.8 ? ease((c - 0.2) / 0.42) : 1 - ((c - 0.8) / 0.2) ** 2),
      h = high(c),
      late = c < 0.8 ? high(max(0, c - 0.12)) : h,
      bump = hop(clamp01(since / 0.17)) * w * calm,
      roll = sin(s * 5.2);
    P.rest = w;
    P.grip = 0.9 * w;
    P.y = 0.26 * bump;
    P.sq = 0.9 * exp(-since * 26) * w - 0.5 * bump;
    P.rx = w * (-0.1 - 0.1 * h + 0.1 * bump);
    P.rz = (0.06 * roll + 0.07 * h - 0.05 * bump) * w;
    P.nod = 0.16 * roll * w * calm;
    P.spin = 2 + 7 * w * h;
    for (const i of ALL) {
      free(i, w, i === 1 ? UP : FLOP);
      if (end > 0) P['y' + i] = 0.3 * sin(PI * end);
    }
    free(0, w, touch(0, -1.5, 3.5, 2.6, 165, -1));
    P['c0'] += 0.12 * bump;
    free(1, w, aimed(1, 38, mix(90, 146, h), mix(82, 162, mix(h, late, 0.6)), mix(88, 186, late)));
    if (h < 0.02) bend(1, -0.07 * bump);
    for (let i = 0; i < 5; i++) cue('slap' + i, s >= FIRST + i * EACH - 1e-6);
    F.mood = s < 1.7 ? 'haha' : 'chuckle';
    F.up = 0.4;
    F.brow = 0.5;
  }
  // Half a pilot: the rotor stutters, he turns the wrong way round under it and paddles with all fingers.
  function panic(u, t, F, calm) {
    const w = calm,
      a = t * 7;
    P.air = 1;
    P.y = 1.7 + 0.35 * sin(t * 9) * w;
    P.x = 0.6 * sin(t * 3.5) * w;
    P.z = 0.35 * sin(t * 4.6) * w;
    P.rz = 0.24 * sin(a) * w;
    P.rx = 0.16 * cos(a) * w;
    P.ry = 0.5 * sin(t * 5) * w;
    P.nod = -0.42 * sin(a + 0.9) * w;
    P.spin = 16 + 14 * sin(t * 13);
    every(1, HANG);
    for (const i of ALL)
      bend(
        i,
        0.5 * sin(t * 21 + (i * PI) / 2) * w + 0.2,
        0.8 * sin(t * 21 + (i * PI) / 2 - 0.8) * w + 0.2,
        0.9 * sin(t * 21 + (i * PI) / 2 - 1.5) * w,
      );
    F.mood = 'shock';
    F.look = sin(t * 6);
    F.up = 0.3;
    F.brow = 1;
    cue('wash' + (floor(t * 8) % 9), true);
  }
  function dizzy(u, t, F, calm) {
    const w = ease(u / 0.16) * (1 - ease((u - 1.7) / 0.28)),
      q = u * 6.6;
    P.x = 0.55 * sin(q) * w * calm;
    P.z = 0.4 * cos(q) * w * calm;
    P.y = -0.75 * w - 0.2 * sin(q * 2) * w;
    P.rz = -0.2 * sin(q + 0.5) * w * calm;
    P.rx = 0.17 * cos(q + 0.5) * w * calm;
    P.nod = w * (0.42 * sin(q - 0.9));
    P.spin = 2;
    P.dizzy = w;
    // One knuckle gives way after the other.
    for (const i of ALL) {
      const at = (i * PI) / 2 + 0.4,
        c = max(0, sin(q - at)) ** 3 * w;
      plant(
        i,
        SX[i] * 0.3 * w,
        SZ[i] * 0.2 * w,
        u < 0.16 ? 0.3 * sin((PI * u) / 0.16) : u > 1.7 ? 0.2 * sin(PI * clamp01((u - 1.7) / 0.28)) : 0,
        0,
      );
      free(i, 0.55 * c, UP);
    }
    F.mood = u < 0.45 ? 'stun' : 'dazed';
    F.look = sin(q) * w;
    F.up = cos(q) * w;
  }

  // ---- broken: where the pieces lie
  const eu = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ')),
    NUTL = [V(-3.7, 0, 1.5), eu(0.05, 0.4, 0)],
    PINL = [V(-1.5, 0, 4.4), eu(PI / 2 - 0.22, 0.9, 0)],
    ROTL = [V(4.6, 0, -1.6), eu(0, 0.5, 0)],
    CRASH = 2.75,
    POP = 4.96,
    DROP_G = 62,
    DROP_V = 8,
    CLINK = 0.16;
  const gone = (nut = 9, rotor = 9, pin = 9) => {
    fling('nut', nut, ...NUTL, 13, [0, 0, 1], 2);
    if (rotor > 0) P.fl.push({ n: 'rotor', t: rotor, fly: true });
    if (pin > 0) P.fl.push({ n: 'pin', t: pin, drop: true });
    P.spin = 0;
  };
  function disarmed(u, t, F, calm) {
    gone(u - 0.03, u - 0.06, u - POP);
    P.rot = 9 * (1 - exp(-u * 1.2));
    P.hand = 1 - ease((u - 0.52) / 0.2);
    const hit = snap(u, 0.05, 0.2) * (1 - ease((u - 0.2) / 0.3));
    cue('nutoff', true);
    cue('whirr', u > 0.4);
    P.rest = ease(u / 0.14);
    P.grip = 0.9;
    every(ease(u / 0.12), FIST);
    P.rz = 0.22 * hit;
    P.nod = -0.4 * hit;
    F.mood = u < 0.4 ? 'stun' : 'manic';
    if (u > 0.38 && u < 4.0) {
      // Up, up and away! Arms ahead, legs behind, a bank to the left, a bank to the right. The floor does not move at all.
      const jump = clamp01((u - 0.38) / 0.38),
        fly = ease((u - 0.44) / 0.24),
        see = ease((u - CRASH - 0.12) / 0.16),
        off = ease((u - 3.6) / 0.35),
        b = sin((u - 0.75) * 3.6),
        w = fly * (1 - see);
      for (const i of ALL)
        free(
          i,
          fly,
          aimed(
            i,
            i < 2 ? SX[i] * 36 : 180 - SX[i] * 9,
            104 + 7 * SX[i] * b * w,
            97 + 9 * SX[i] * b * w,
            i < 2 ? 98 : 84,
          ),
        );
      P.rx = -0.1 * fly;
      P.rz = 0.17 * b * w;
      P.ry = 0.16 * b * w;
      P.nod = -0.3 * b * w;
      P.y = 0.05 * abs(sin(u * 9)) * w * ease((u - 0.8) / 0.2) + 1.1 * hop(jump);
      P.sq = 1.2 * beat(u, 0.755, 0.79, 0.8, 0.95) - 0.6 * hop(jump);
      cue('belly', jump >= 1);
      F.mood = u < CRASH ? 'manic' : u < 3.1 ? 'stun' : 'shock';
      F.up = 0.7 * w;
      F.look = 0.5 * b * w;
      F.brow = -0.4;
      cue('crash', u > CRASH);
      if (u > CRASH) {
        // Clang. That was his. Up: a bare stick. Down: the floor.
        const a = beat(u, 2.85, 2.97, 3.2, 3.3),
          c = beat(u, 3.24, 3.36, 3.5, 3.58),
          d = ease((u - 3.52) / 0.12);
        const cut = 1 - ease((u - CRASH) / 0.12);
        P.ry = P.ry * cut + 0.42 * a;
        F.look = a;
        F.up = -0.5 * a + c - d;
        P.rx = -0.1 - 0.1 * c + 0.2 * d;
        P.nod = P.nod * cut + 0.12 * sin(u * 24) * c;
        F.brow = 1;
        for (const i of [0, 1]) bend(i, -0.1 * d, -0.35 * d * (1 + sin(u * 26) * 0.3), -0.9 * d);
        // The fright pulls both back fingers in, one hop each; there the tips stay while the box turns and tips above them.
        for (const i of [2, 3]) {
          const k = ease((u - CRASH - 0.03 - 0.06 * (3 - i)) / 0.1);
          if (k > 0) {
            free(i, k, laid(i, aimed(i, 180 - SX[i] * 24, 132, 66, 40), -0.1));
            bend(i, 0.35 * sin(PI * k), 0.35 * sin(PI * k), 0.2 * sin(PI * k));
          }
        }
      }
      if (off > 0)
        for (const i of ALL) {
          // tips in: one step each, the front pair first
          const o = u - 3.6 - [0, 0.05, 0.08, 0.12][i],
            k = ease(o / 0.2),
            l = i < 2 ? aimed(i, SX[i] * 36, 98, 77, 46) : aimed(i, 180 - SX[i] * 24, 132, 66, 40);
          if (o <= 0) continue;
          stepIn(i, lies(i, l, -0.1), l[3], k, 0.5);
          P['u' + i] = 0;
          free(i, 1 - ease(o / 0.07), laid(i, l, -0.1));
        }
      if (off > 0) {
        P.rest = 1 - off;
        P.rx *= 1 - off;
      }
    } else if (u >= 4.0) {
      // Then without! A crouch, a jump, a hand's width of sky. The pin drops out and all four fingers go to sleep.
      const crouch = beat(u, 4.02, 4.3, 4.5, 4.58),
        j = clamp01((u - 4.56) / 0.32),
        land = u - 4.88,
        slip = clamp01((u - POP - CLINK - 0.08) / 0.4),
        sad = ease((u - 6.75) / 0.4);
      for (const i of ALL) {
        P['u' + i] = 0;
        plant(i, 0, 0);
      }
      P.rest = 0;
      P.y = -1.0 * crouch + 0.05;
      P.grip = 0;
      P.shake = 0.7 * crouch;
      P.rx = 0.08;
      lift(0.62 * hop(j));
      if (j > 0 && j < 1)
        for (const i of ALL) {
          P['p' + i] = -0.6 * hop(j);
        }
      if (land > 0) P.y -= 0.35 * beat(land, 0, 0.05, 0.1, 0.3);
      F.mood = u < 4.56 ? 'rage' : land < 0.1 ? 'bellow' : 'stun';
      F.brow = -1;
      cue('jump', j > 0);
      cue('thud', land > 0);
      if (u > POP) {
        cue('pinoff', true);
        cue('pinhit', u > POP + CLINK);
        F.mood = 'stun';
        F.up = -1;
        F.brow = 1;
      } // clink: what was that?
      if (slip > 0) {
        for (const i of ALL) {
          const k = ease((slip - 0.04 * i) / 0.8);
          P['y' + i] = 0.5 * sin(PI * k);
          free(i, k, FLOP);
        }
        P.rest = slip * slip;
        P.y = mix(P.y, 0, slip);
        P.rx = 0.08 * (1 - slip) - 0.04;
        F.mood = 'shock';
        F.brow = 1;
        cue('splat', slip >= 1);
        // A fist? His right folds half way, trembles, flops; the left comes late and gives up first. Then the left alone, and the right only twitches.
        let grit = 0;
        [
          [0, 5.62, 0.26, 0.41, 1],
          [1, 5.69, 0.22, 0.28, 0.74],
          [1, 6.22, 0.26, 0.38, 0.9],
          [0, 6.28, 0.1, 0.14, 0.28],
        ].forEach(([i, at, a, b, how], n) => {
          const s = u - at,
            up = beat(s, 0, a, b, b + 0.07) * how,
            second = n > 1 ? 1 : 0;
          if (up > 0) {
            free(i, up, aimed(i, SX[i] * 22, 118 - 8 * second, 140 - 22 * second, 100 - 40 * second));
            bend(i, 0, 0.06 * sin(u * 55 + i) * up, 0.14 * sin(u * 61 + i) * up);
          }
          grit = max(grit, up);
          P.shake += 0.35 * up;
          P.rx -= 0.04 * up;
          P.rz += 0.03 * SX[i] * up;
          cue('flop' + (2 * n + i), s > b + 0.07);
        });
        if (grit > 0.2) {
          F.mood = 'grit';
          F.brow = -0.6;
        } else if (u > 6.05) F.mood = u > 6.6 ? 'stun' : 'shock';
        if (sad > 0) {
          F.mood = 'shock';
          P.sad = sad;
          F.up = -0.9;
          F.brow = 1; // One deep breath, then all of it out: the box sinks onto its nose, the bare mast tips over last, a fingertip asks once more.
          const breath = beat(u, 6.74, 6.86, 6.9, 7.1),
            out = ease((u - 6.9) / 0.5);
          P.sq = -1.2 * breath + 1.2 * out;
          P.rx = 0.05 * sad - 0.09 * breath + 0.12 * out;
          P.nod = 0.12 * sad + 0.42 * ease((u - 7.02) / 0.34);
          bend(0, 0, 0.1 * beat(u, 7.1, 7.16, 7.18, 7.28), 0.5 * beat(u, 7.1, 7.16, 7.18, 7.28));
        }
      }
    }
  }

  // Flat on his belly, both front fingers over the eyes. They part a little: the oldest peek there is. Then down, one at a time.
  function surrender(u, t, F, calm) {
    const start = beat(u, 0, 0.07, 0.09, 0.17),
      cov = [ease((u - 0.13) / 0.2), ease((u - 0.07) / 0.2)],
      cover = cov[0],
      peek = beat(u, 1.45, 1.72, 2.2, 2.34),
      dn = [ease((u - 3.15) / 0.55), ease((u - 2.7) / 0.5)],
      w = min(cover, 1 - min(dn[0], dn[1])),
      quiver = (d) =>
        (bout(u - d, 0.4, 0.3) +
          0.8 * bout(u - d, 0.98, 0.26) +
          0.45 * bout(u - d, 1.92, 0.2) +
          0.5 * bout(u - d, 2.44, 0.2)) *
        calm,
      sh0 = quiver(0),
      sh1 = quiver(0.04),
      sh2 = quiver(0.07),
      last = ease((u - 3.5) / 0.45);
    gone();
    P.rest = 1;
    P.grip = 0;
    every(1, FLOP);
    P.nod = 0.35 + 0.22 * sh1 + 0.17 * ease((u - 3.66) / 0.26);
    // Breath held between the bouts, the box sinking a little each time; at the very end it all goes out of him.
    P.sq =
      1.7 * start -
      0.5 * beat(u, 0.14, 0.24, 0.27, 0.34) +
      0.8 * beat(u, 0.3, 0.38, 0.4, 0.6) +
      0.4 * ease((u - 0.7) / 0.25) -
      1.3 * beat(u, 0.88, 0.98, 1.0, 1.1) +
      0.4 * ease((u - 1.22) / 0.2) -
      1.2 * peek +
      0.1 * ease((u - 2.64) / 0.2) -
      1.6 * beat(u, 3.3, 3.5, 3.52, 3.8) +
      0.3 * last;
    for (const i of [2, 3]) bend(i, 0.03 * sh2, 0.05 * sh2, 0.12 * sh2 * SX[i]);
    bend(3, 0, 0, 0.45 * beat(u, 3.74, 3.79, 3.81, 3.9));
    for (const i of [0, 1]) {
      bend(i, 0.5 * start, -0.2 * start, -0.8 * start);
      const on = cov[i] * (1 - dn[i]),
        part = peek * (i ? 1 : 0.45),
        sh = 3.2 * (i ? sh1 : sh2);
      free(
        i,
        on,
        i
          ? aimed(1, -43 + 36 * part, 116 - 1 * part, 181 + sh, 180 + 3 * sh)
          : aimed(0, 43 - 39 * part, 121 - 8 * part, 178 + sh, 204 + 3 * sh),
      );
    }
    P.rx = 0.1 * w - 0.03 + 0.02 * sh0 + 0.08 * last;
    P.x = 0.05 * sh0;
    P.rz = -0.07 * peek + 0.036 * sh0;
    P.sad = u < 2 ? ease((u - 0.24) / 0.1) * (1 - ease((u - 1.4) / 0.1)) : ease((u - 2.3) / 0.12);
    P.tight = w * (1 - ease(peek * 3));
    F.mood = (u > 0.3 && u < 1.42) || (u > 2.32 && u < 2.72) ? 'blink' : 'shock'; // eyes shut tight behind the fingers
    F.brow = 1;
    F.look = peek > 0.4 ? 0.6 * sin((u - 1.6) * 8) : 0;
    F.up = u > 2.7 ? 0.8 * ease((u - 2.7) / 0.5) : 0;
    cue('fold', u > 0.32);
  }

  // The same hand, later: it sets the roof on a hut without a click, counts the corners, finds it a hair crooked, and does it again.
  // A wrist brought to a place in the room, whatever the body does (its numbers must be set before).
  const reach = (i, x, y, z, c) => {
    rq.setFromEuler(re.set(P.rx, P.ry, P.rz)).invert();
    ra.set(x - P.x, y - BODY[1] - P.y, z - P.z).applyQuaternion(rq);
    return touch(i, ra.x + BODY[0], ra.y + BODY[1], ra.z + BODY[2], c);
  };
  const EAVE = HUT[1] + 0.01,
    TAPS = [2.0, 2.36, 2.72, 3.08],
    DROP = 1.2,
    HANGS = 0.34,
    TUG = 4.5;
  function helps(u, t, F, calm) {
    // Down almost to the walls, hang back a moment, and the last hand's width it falls: that is where it gets crooked.
    const SEE = 3.42,
      dn = ease((u - 0.2) / 0.75),
      fall = clamp01((u - DROP + 0.09) / 0.09),
      hitAt = u - DROP,
      up = ease((u - 5.35) / 0.85),
      let1 = ease((u - DROP + 0.05) / 0.32),
      grab = ease((u - 3.98) / 0.3),
      open = let1 * (1 - grab),
      hook = mix(1.05, HANGS, dn) * (1 - let1) + 1.05 * up,
      h = u < DROP ? mix(1.05, HANGS, dn) * (1 - fall * fall) : 1.05 * up + 0.14 * hop(clamp01(hitAt / 0.13)),
      air = u < DROP ? 1 - 0.6 * fall : ease(up * 4),
      load = 1 - ease((hitAt + 0.02) / 0.12) * (1 - ease((u - 5.25) / 0.2));
    const jolt = (s) => (s > 0 ? exp(-s * 9) * cos(s * 34) : 0),
      set = u - TUG - 0.06,
      askew = u < DROP ? 0 : ease(hitAt / 0.1),
      skew = 0.36 * (u < DROP ? 0.25 * ease((u - 0.9) / 0.2) : mix(0.25, 1, ease(hitAt / 0.1))),
      wind = beat(u, TUG - 0.26, TUG - 0.06, TUG - 0.02, TUG + 0.06),
      turnIn = ease((u - TUG) / 0.07);
    P.hut = 1;
    P.held = 1 - open;
    P.spin = 22 + 10 * load;
    P.air = 0;
    P.ry1 = h;
    P.rt = (skew + 0.07 * wind) * (1 - turnIn) - 0.05 * (set > 0 ? exp(-set * 9) * sin(set * 32) : 0);
    P.rz1 =
      0.05 * sin(((u * 2 * PI) / T_HELP) * 3) * air +
      0.06 * jolt(hitAt) * (u < TUG ? 1 : 0) -
      0.1 * askew * (1 - turnIn);
    P.rx1 = 0.04 * cos(((u * 2 * PI) / T_HELP) * 3) * air + 0.07 * askew * (1 - turnIn);
    P.rox = 0.2 * askew * (1 - turnIn);
    P.ry1 += 0.13 * askew * (1 - turnIn);
    P.hsq = 1.1 * jolt(hitAt) * (u < TUG ? 1 : 0) + 0.7 * jolt(set);
    P.y =
      0.5 +
      0.03 * sin(t * 4) * open +
      hook -
      0.12 * load +
      0.62 * open +
      0.55 * beat(hitAt, 0, 0.14, 0.18, 0.5) -
      0.22 * wind +
      0.18 * beat(u, TUG, TUG + 0.08, TUG + 0.12, TUG + 0.4);
    P.ry = (P.rt + 0.16 * wind - 0.2 * beat(u, TUG, TUG + 0.07, TUG + 0.14, TUG + 0.45)) * (1 - open);
    P.rx = 0.05 + 0.08 * open;
    F.up = -0.9;
    // One, two, three, four corners: a finger goes up, comes down on its corner, and he bends over to see.
    const order = [1, 0, 2, 3],
      b = order.map((_, k) => beat(u, TAPS[k] - 0.26, TAPS[k] - 0.06, TAPS[k] + 0.05, TAPS[k] + 0.2));
    order.forEach((i, k) => {
      const e = b[k];
      P.rz -= SX[i] * 0.13 * e;
      P.rx += SZ[i] * 0.09 * e;
      P.ry += SX[i] * SZ[i] * 0.16 * e;
      P.x += SX[i] * 0.15 * e;
      if (e > 0.3) F.look = SX[i];
      cue('corner' + i, u > TAPS[k]);
    });
    // Wait. He leans back, one eye shut, and holds his look at the corner that sticks out.
    const see = beat(u, SEE, SEE + 0.15, 3.92, 4.12),
      nice = beat(u, 4.72, 4.86, 5.1, 5.3);
    P.rz += 0.24 * see + 0.1 * nice;
    P.ry += 0.12 * see;
    P.rx -= 0.2 * see;
    P.z -= 0.55 * see;
    P.y += 0.2 * see;
    for (const i of ALL) {
      const k = order.indexOf(i),
        c = cos(P.rt),
        s = sin(P.rt),
        x0 = SX[i] * mix(0.98, 1.2, open),
        z0 = SZ[i] * mix(0.88, 1.08, open),
        x = x0 * c + z0 * s + P.rox,
        z = z0 * c - x0 * s + 0.7 * P.rox,
        y = EAVE + hook + x * P.rz1 * (1 - open) - z * P.rx1,
        dx = SX[i] * 0.74 * c + SZ[i] * 0.68 * s,
        dz = SZ[i] * 0.68 * c - SX[i] * 0.74 * s,
        s0 = u - TAPS[k];
      const grip = reach(i, x + 1.15 * dx, y + 0.29, z + 1.15 * dz, -40),
        off = reach(i, x + 1.75 * dx, y + 0.35, z + 1.75 * dz, -12);
      let l = blend(grip, off, open);
      if (b[k] > 0) {
        const raise = beat(s0, -0.26, -0.12, -0.08, 0),
          hit = reach(
            i,
            x + 1.02 * dx,
            y + 1.17 + 0.5 * raise + 0.25 * ease((s0 - 0.04) / 0.12),
            z + 1.02 * dz,
            -20 + 22 * raise,
          );
        l = blend(l, hit, b[k]);
      }
      free(i, 1, l);
    }
    F.mood =
      u < DROP ? 'idle' : u < SEE ? 'smug' : u < 3.98 ? 'dazed' : u < TUG ? 'grit' : u < 5.4 ? 'chuckle' : 'idle';
    F.brow = see > 0.3 ? 0.9 : 0.5;
    cue('soft', hitAt > 0);
    cue('bolt', u > TUG + 0.06);
    const out = beat(u, 1.55, 1.95, 5.0, 5.5);
    P.by1 = 0.5 + 0.75 * out;
    P.by2 =
      u > DROP && u < TUG
        ? 0.3 * hop(clamp01((hitAt - 0.02) / 0.22))
        : 0.34 * hop(clamp01((set - 0.02) / 0.2)) + 0.2 * hop(clamp01((set - 0.24) / 0.17));
    cue('wash' + (floor(t * 5) % 9), true);
    P.grip = 0.6 * (1 - open);
  }

  // His fingers clench until he bursts.
  function die(u, t, F, calm) {
    const B = 0.86,
      k = clamp01(u / B),
      s = u - B,
      stop = ease((u - 0.74) / 0.04),
      alive = 1 - stop,
      pull = 0.36 * ease((u - 0.1) / 0.09) + 0.32 * ease((u - 0.32) / 0.08) + 0.32 * ease((u - 0.54) / 0.08);
    P.shake = (0.6 + 4.2 * k * k) * calm * alive;
    P.spin = 8 + 34 * k;
    P.rx = -0.22 * snap(u, 0.05, 0) * (1 - k);
    P.nod = 0.5 * sin(u * 31) * k * calm * alive;
    P.grip = pull;
    // Three jerks and the four hooks are a fist: tips together, knuckles up, the box squeezed up on top of it. One stop, everything tight.
    P.hand = 1;
    P.rest = ease(pull * 1.2);
    P.y = 0.5 * pull * pull;
    P.sq = -0.4 * pull - 0.7 * stop;
    for (const i of ALL) {
      plant(i, -SX[i] * 0.5 * min(1, pull * 2), -SZ[i] * 0.45 * min(1, pull * 2), 0, 0.2 * min(1, pull * 2));
      free(i, ease((pull - 0.3) / 0.7), fist(i, 1 + 1.6 * pull));
      bend(i, 0.05 * sin(u * 66 + i * 1.6) * pull * alive * calm);
    }
    P.crack = ease(k * 1.3 - 0.15);
    F.glow = k;
    F.mood = k < 0.35 ? 'stun' : stop > 0.5 ? 'blink' : 'grit';
    F.brow = 1;
    for (let n = 0; n < 3; n++) cue('clench' + n, u > 0.12 + 0.22 * n);
    if (s <= 0) return;
    cue('burst', true);
    P.dead = 1;
    P.crack = P.shake = P.spin = F.glow = P.sq = 0;
    P.nod = 0.3;
    F.mood = 'ko';
    const v = (x, z) => V(x, 0, z),
      side = (y) => eu(0, y, PI / 2),
      back = (y) => eu(PI / 2, y, 0);
    fling('body', s, v(-0.3, -0.5), eu(0.05, 0.3, -1.75), 17, [0.15, 0, 1], 1);
    P.fl.at(-1).rock = 0.34;
    fling('rotor', s, v(3.4, -2.4), eu(0, 0.3, 0), 27, [0, 1, 0], 3);
    fling('bent', s, v(-1.0, -4.7), eu(0.35, 0.8, 0), 24, [0, 0, 1], 2);
    fling('nut', s, v(-3.4, 3.4), eu(0, 0.2, 0), 22, [1, 0, 0], 2);
    fling('pin', s, v(0.4, 4.7), eu(PI / 2 - 0.22, 2.2, 0), 14, [1, 0, 0], 2);
    [
      [-2.9, 2.0, -4.3, 0.2, -1.9, 4.6],
      [3.1, 1.0, 5.2, 0.3, 2.7, 3.6],
      [-3.4, -2.8, -5.2, -1.4, -5.0, 2.2],
      [0.9, -4.6, 4.9, -1.2, 4.6, 2.6],
    ].forEach(([a, b, c, d, e, f], i) => {
      fling('bone' + i, s, v(a, b), i % 2 ? side(i + 0.4) : back(i * 1.7), 15 + i * 2, [1, 0, 0], 2);
      fling('shank' + i, s, v(c, d), i % 2 ? back(i * 1.3) : side(i + 1), 21 - i * 2, [1, 0, 0.3], 2);
      fling('tip' + i, s, v(e, f), i % 2 ? eu(0, i * 2, 0) : side(i * 2 + 0.7), 16 + i * 3, [1, 0, 0], i % 2 ? 2 : 1);
    });
    cue('rain1', s > 0.55);
    cue('rain2', s > 0.75);
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    q = Q(),
    q2 = Q(),
    qa = Q(),
    v = V(),
    w = V(),
    pa = V(),
    sa = V(),
    axis = V(),
    M = new T.Matrix4(),
    N = new T.Matrix4(),
    B = new T.Matrix4(),
    I = new T.Matrix4(),
    ONE = V(1, 1, 1),
    SKY = V(0, 1, 0),
    root = ALL.map((i) => V(SX[i] * ROOT[0], ROOT[1], SZ[i] * ROOT[2]).sub(V(...BODY)));
  function inAll(j, out) {
    j.updateMatrix();
    out.copy(j.matrix);
    for (let p = j.parent; p && p !== J.all; p = p.parent) {
      p.updateMatrix();
      out.premultiply(p.matrix);
    }
    return out;
  }
  for (const n in PTS) REST[n] = V().setFromMatrixPosition(inAll(J[n], M));
  function flung(f) {
    const { n, t, to, lie, up, spin, turns } = f,
      j = J[n];
    inAll(j, M).decompose(pa, qa, sa);
    if (f.fly) {
      // The loose rotor screws itself off the mast, tours the room by itself, and comes down like a dropped plate.
      const T0 = 0.42,
        T1 = CRASH - 0.06,
        a = P.rot;
      if (t < T0) {
        v.set(0, 1.1 * ease(t / T0) ** 1.4, 0).applyQuaternion(qa);
        pa.add(v);
        q.copy(qa);
        v.copy(pa);
      } else {
        const k = clamp01((t - T0) / (T1 - T0)),
          s = max(0, t - T1),
          x = ease(k),
          r = exp(-s * 5);
        q.setFromEuler(
          e.set(
            0.3 * sin(k * 8) * hop(k) + 0.42 * r * cos(s * 24) * (k >= 1 ? 1 : ease((k - 0.7) / 0.3)),
            a + (k >= 1 ? 2.2 * (1 - exp(-s * 3)) : 0),
            0.35 * sin(k * 6) * hop(k) + 0.42 * r * sin(s * 24) * (k >= 1 ? 1 : 0),
            'XZY',
          ),
        );
        q2.identity();
        const low = -lowOf('rotor', q);
        v.set(
          mix(0, ROTL[0].x, x) - 2.2 * sin(PI * k),
          mix(4.9, low, k * k) + 2.4 * hop(k) + (s > 0 ? thrown(s, 0, 9)[0] : 0),
          mix(0, ROTL[0].z, x),
        );
        v.y = max(v.y, low);
        if (k < 0.15) {
          v.lerp(w.copy(pa).add(sa.set(0, 1.1, 0)), 1 - ease(k / 0.15));
          sa.set(1, 1, 1);
        }
      }
    } else if (f.drop) {
      // The grip pin falls straight down out of the palm, rings on the floor, hops forward under the face and rolls to where it stays.
      q2.identity();
      const h = REST.pin.y - 0.25 + lowOf('pin', q2),
        t1 = (sqrt(DROP_V ** 2 + 2 * DROP_G * h) - DROP_V) / DROP_G,
        s = t - t1,
        k = s > 0 ? 1 - exp(-s * 4.2) : 0,
        [to, lie] = PINL;
      q.copy(q2)
        .slerp(lie, ease(k * 1.3))
        .premultiply(q2.setFromAxisAngle(axis.set(1, 0, 0), -2 * PI * (1 - k) + (s > 0 ? 0 : (0.25 * t) / t1)));
      v.set(
        to.x * k * k,
        (s > 0 ? thrown(s, 0, 6.6)[0] : h - DROP_V * t - (DROP_G * t * t) / 2) - lowOf('pin', q),
        to.z * k,
      );
      const stay = 1 - ease(t / 0.06);
      if (stay > 0) {
        v.lerp(pa, stay);
        q.slerp(qa, stay);
      }
    } else {
      q2.identity();
      const h0 = REST[n].y + 0.3 + lowOf(n, q2),
        [h, k] = thrown(t, max(0, h0), up);
      q.copy(q2).slerp(lie, ease(k));
      if (f.rock && k > 0.86)
        (q.premultiply(
          q2.setFromAxisAngle(
            axis.set(0.3, 0, 1).normalize(),
            f.rock * sin(((k - 0.86) / 0.14) * 9.4) * (1 - (k - 0.86) / 0.14),
          ),
        ),
          q2.identity());
      q2.setFromAxisAngle(axis.set(...spin).normalize(), turns * 2 * PI * (1 - min(1, k / 0.96)));
      q.premultiply(q2);
      v.set(mix(REST[n].x, to.x, k), 0, mix(REST[n].z, to.z, k));
      v.y = h - lowOf(n, q);
      const stay = 1 - ease(t / 0.14);
      if (stay > 0) {
        v.lerp(pa, stay);
        q.slerp(qa, stay);
        v.y = max(v.y, -lowOf(n, q));
      }
    }
    N.compose(v, q, ONE);
    if (j.parent !== J.all) N.premultiply(inAll(j.parent, M).invert());
    N.decompose(j.position, j.quaternion, j.scale); // the scale undoes a squeezed parent
  }
  const A = ALL.map(() => [0, 0, 0, 0]),
    padQ = ALL.map(() => Q()),
    wrist = ALL.map(() => V()),
    INNER = -0.76,
    OUTER = -0.42;
  const lowTip = (p) => {
    let y = 1e9;
    for (const q of PTS.tip0) y = min(y, q.y * cos(p) + q.z * sin(p));
    return y;
  }; // how far the hook reaches below its wrist when it is pitched
  const bones = (i, l) => {
    J['post' + i].rotation.set(0, OUT[i] + l[0], 0);
    J['bone' + i].rotation.set(-l[1], 0, 0);
    J['shank' + i].rotation.set(l[1] - l[2], 0, 0);
    J['tip' + i].rotation.set(l[2] - l[3], 0, 0);
  };
  // Lowest point of a finger in the space of `all`, with the body where B says.
  const under = (i) => {
    let y = 1e9;
    M.copy(B);
    for (const n of ['post', 'bone', 'shank', 'tip']) {
      const j = J[n + i];
      j.updateMatrix();
      M.multiply(j.matrix);
      if (n === 'post') continue;
      const m = M.elements;
      for (const p of PTS[n + i]) y = min(y, m[1] * p.x + m[5] * p.y + m[9] * p.z + m[13]);
    }
    return y;
  };
  function apply() {
    const t = P.t,
      body = J.body,
      wob = P.shake * P.calm;
    for (const n in HOME) {
      J[n].position.copy(HOME[n]);
      J[n].quaternion.identity();
      J[n].scale.set(1, 1, 1);
    }
    J.all.rotation.y = P.turn;
    J.pin.position.y += 0.5 * P.grip;
    J.bent.rotation.x = P.hut ? 0.5 : 0;
    body.rotation.set(
      P.rx + G.rx.x + 0.014 * wob * sin(t * 97),
      P.ry + 0.012 * wob * sin(t * 71),
      P.rz + G.rz.x + 0.018 * wob * sin(t * 83),
    );
    q.setFromEuler(body.rotation);
    body.position.set(0, 0, 0);
    body.updateMatrix();
    B.copy(body.matrix);
    // Free fingers first: angles, and what the ride does to them.
    const ride = P.air;
    for (const i of ALL) {
      const l = A[i],
        out = G.sx.x * SX[i] * 0.7 + G.sz.x * SZ[i] * 0.7 + G.sy.x;
      l[0] = P['q' + i] + ride * 0.4 * (G.sx.x * SZ[i] - G.sz.x * SX[i]);
      l[1] = P['a' + i] + ride * out;
      l[2] = P['b' + i] + ride * 1.5 * out;
      l[3] = P['c' + i] + ride * 1.9 * out;
    }
    // What he rests on: the tray and the pin, or also the closed hand.
    let low = 1e9;
    {
      const m = B.elements;
      for (const p of PTS.body) low = min(low, m[1] * p.x + m[5] * p.y + m[9] * p.z);
      if (!P.fl.some((f) => f.n === 'pin'))
        for (const p of PTS.pin)
          low = min(
            low,
            m[1] * (p.x + J.pin.position.x) + m[5] * (p.y + J.pin.position.y) + m[9] * (p.z + J.pin.position.z),
          );
    }
    let fist = low;
    if (P.hand && P.rest > 0)
      for (const i of ALL) {
        bones(i, A[i]);
        fist = min(fist, mix(low, under(i), ease(P['u' + i] * 3) * P.hand));
      }
    const ground = -fist + 0.03,
      y = BODY[1] + P.y + P.level + G.y.x * (1 - P.rest);
    body.position.set(P.x, max(mix(y, ground + max(0, P.y), P.rest), -low + 0.005), BODY[2] + P.z);
    // Standing tips: exactly where they stand, whatever the body does. Too far away? Then the finger pulls him.
    for (const i of ALL) {
      const p = P['p' + i],
        z0 = p > 0 ? INNER : OUTER;
      padQ[i].setFromAxisAngle(SKY, OUT[i]).multiply(q2.setFromAxisAngle(axis.set(1, 0, 0), -p));
      const o = z0 - (TIP * sin(p) + z0 * cos(p));
      wrist[i].set(
        SX[i] * FOOT[0] + P['x' + i] + o * sin(OUT[i]),
        P['y' + i] - lowTip(p),
        SZ[i] * FOOT[1] + P['z' + i] + o * cos(OUT[i]),
      );
    }
    const most = L1 + L2 - 0.03;
    for (let n = 0; n < 4; n++)
      for (const i of ALL)
        if (P['u' + i] < 0.4 && P['y' + i] < 0.01) {
          v.copy(root[i]).applyQuaternion(q).add(body.position);
          w.subVectors(wrist[i], v);
          const flatd = max(0, hypot(w.x, w.z) - OFF),
            d = hypot(flatd, w.y);
          if (d > most) {
            const f = ((d - most) / d) * (1 - ease(P['u' + i] / 0.4));
            body.position.addScaledVector(w, f);
          }
        }
    // A squeezed box keeps its belly where it was: the lid comes down (or up), not the floor.
    const sq = 1.15 * Math.tanh(P.sq / 1.15);
    if (abs(sq) > 0.01) {
      body.scale.set(1 + 0.025 * sq, 1 - 0.05 * sq, 1 + 0.025 * sq);
      body.position.y += 0.05 * sq * low * P.rest;
    }
    body.updateMatrix();
    B.copy(body.matrix);
    I.copy(B).invert();
    qa.copy(q).invert();
    for (const i of ALL) {
      const u = ease(P['u' + i]),
        f = A[i],
        l = [0, 0, 0, 0];
      // On the way from the floor to a free pose the hook may dip in: then the whole wish goes up a little. A free finger is turned up at its root.
      const put = (more) => {
        for (let n = 0; n < 4; n++) l[n] = f[n];
        let s = null;
        if (u < 1) {
          w.copy(wrist[i]);
          w.y += more;
          w.applyMatrix4(I).sub(root[i]);
          s = solve(i, w.x, w.y, w.z);
          s[3] = P['p' + i];
          for (let n = 0; n < 4; n++) l[n] = u > 0 ? s[n] + (l[n] - s[n]) * u : s[n];
        }
        bones(i, l);
        if (u < 1) {
          const tip = J['tip' + i];
          q2.copy(q)
            .multiply(J['post' + i].quaternion)
            .multiply(J['bone' + i].quaternion)
            .multiply(J['shank' + i].quaternion)
            .invert()
            .multiply(padQ[i]);
          tip.quaternion.slerp(q2, 1 - u);
        }
      };
      put(0);
      if (u > 0 && u < 0.6 && !P.dead)
        for (let n = 0, more = 0, y; n < 5 && (y = under(i)) < 0; n++) put((more -= (y - 0.003) / (1 - u)));
      if (u > 0.3 && !P.dead && under(i) < -0.004) {
        let a = 0,
          b = 0,
          way = 0;
        const off = (d) => {
          J['bone' + i].rotation.x = -l[1] - d;
          return under(i) >= 0.002;
        };
        do {
          a = b;
          b += 0.14;
          way = off(b) ? 1 : u < 1 && b < 0.6 && off(-b) ? -1 : 0;
        } while (b < 3 && !way);
        a *= way || 1;
        b *= way || 1;
        /* up and out, or a little inward if that is nearer */ for (let n = 0; n < 6; n++) {
          const c = (a + b) / 2;
          J['bone' + i].rotation.x = -l[1] - c;
          if (under(i) < 0.002) a = c;
          else b = c;
        }
        J['bone' + i].rotation.x = -l[1] - b;
      }
    }
    // Mast, wheel, key, light.
    J.mast.rotation.set(0, 0, max(-0.62, min(0.62, P.nod + G.nod.x + 0.02 * wob * sin(t * 77))));
    J.rotor.rotation.y = P.rot + wheel;
    J.key.rotation.z = clickKey(t, { every: 1.4 }) + P.key;
    me.cracks.visible = P.crack > 0.02;
    if (P.crack > 0.02) {
      const k = P.crack * (0.8 + 0.3 * sin(t * 51));
      me.cracks.material.color.setRGB(2.1 * k, 1.2 * k, 0.05 * k);
    }
    for (const f of P.fl) flung(f);
    const K = me.mark;
    K.visible = P.ring > 0.01;
    K.position.set(P.x * 0.3, 0.02, FAR);
    K.userData.u.uK.value = P.ringK;
    K.userData.u.uA.value = P.ring;
    J.ball.visible = !!P.ball;
    J.ball.position.set(P.bx, BALL + P.by, P.bz);
    if (P.bhold > 0)
      J.ball.position.lerp(
        v
          .copy(J.ball.position)
          .sub(w.set(...BODY))
          .applyMatrix4(B),
        P.bhold,
      );
    J.ball.rotation.set(P.br, 0, 0.5);
    J.hut.visible = J.roof.visible = J.baby.visible = !!P.hut;
    me.hut.visible = me.roof.visible = !!P.hut;
    J.roof.position.set(P.rox, HUT[1] + 0.03 + P.ry1 - HUT[1] * 0.07 * P.hsq + max(-0.02, P.held * G.y.x), 0.7 * P.rox);
    J.hut.scale.set(1 + 0.05 * P.hsq, 1 - 0.07 * P.hsq, 1 + 0.05 * P.hsq);
    J.roof.rotation.set(P.rx1, P.rt, P.rz1);
    J.baby.position.set(0, 0.12 + P.by2, P.by1);
    J.baby.rotation.set(P.by1 > 0.9 ? -0.25 : 0, 0.1 * sin(t * 3), 0.05 * sin(t * 5));
    Object.assign(live, { spin: P.spin > 9 && !P.dead ? P.spin : 0, dizzy: P.dizzy });
    const F = P.F,
      face = me.face;
    face.express(F.mood);
    face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }

  // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows joint by joint (gravitydrop/seam.js), so his own fade is off then.
  let downed = false;
  const seam = makeSeam(me, 'body', 'rotor');
  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      id = k + (s.extra?.act ?? '') + (k === 'idle' && s.move > 0.01 ? ' walk' : ''),
      old = P;
    aim(s);
    // What was cut short fades into what comes next; blows and drops land on their first frame.
    if (id !== wasK || t < wasT) {
      downed = seam.next(s, wasK, wasT);
      from = !downed && t >= wasT && t - wasT < 0.12 && !old.fl.length && !P.fl.length ? old : null;
      start = t;
      heard = {};
    }
    wasK = id;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0) {
      for (const n in from)
        if (typeof P[n] === 'number' && typeof from[n] === 'number' && !SOLID.has(n)) P[n] = mix(P[n], from[n], left);
      for (const i of ALL) {
        if (from['u' + i] <= 0) for (const n of ['q', 'a', 'b', 'c']) P[n + i] = P.raw?.[n + i] ?? P[n + i];
        P['y' + i] += min(0.3, hypot(P['x' + i] - from['x' + i], P['z' + i] - from['z' + i])) * sin(PI * left);
      }
    }
    seam.free();
    apply();
    seam.mend(S.time ?? 0);
  }
  const SOLID = new Set([
    't',
    'calm',
    'hand',
    'dead',
    'ball',
    'bx',
    'by',
    'bz',
    'br',
    'hut',
    'ry1',
    'rt',
    'by1',
    'by2',
    'rox',
    'hsq',
    'bhold',
    'ring',
    'ringK',
    'rot',
    'crack',
  ]);

  // ---- what is heard and seen the moment something happens
  const emit = (n, o) => me.fx?.emit(n, o),
    at = (n, x, y, z, o = {}) => ({ on: J[n], x, y, z, ...o }),
    ground = (x, z, o = {}) => ({ on: me.root, x, y: 0.05, z, ...o });
  const dust = (x = P.x, z = P.z, n = 6, r = 0.22) => emit('puff', ground(x, z, { n, r, speed: 1.6 })),
    tick1 = (i, n = 3) =>
      emit('sparks', ground(SX[i] * FOOT[0] + P['x' + i], SZ[i] * FOOT[1] + P['z' + i], { n, speed: 1.6 }));
  const DO = {
    spool: () => 0,
    off: () => dust(0, 0, 10, 0.3),
    gasp: () => {
      G.nod.v += 3;
    },
    clap: () => {
      emit('slam', ground(0, FAR, { y: 0.02, r: slips() || limp() ? 0.8 : 1.7, cracks: !limp(), star: false }));
      if (!limp()) emit('sparks', ground(0, FAR + 1.2, { y: 0.4, dir: [0, 0.6, 1], n: 22, speed: 7 }));
      for (const s of [-1, 1]) dust(s * 2, FAR, 7, 0.3);
      G.nod.v += 7;
      G.rx.v += 2;
    },
    land2: () => dust(0, FAR + 1, 5),
    plop: () => {
      emit('slam', ground(0, FAR, { y: 0.02, r: 1.3, cracks: false, star: false }));
      for (const s of [-1, 1]) dust(s * 1.9, FAR + 0.6, 6, 0.28);
      G.nod.v += 9;
      G.rx.v += 1.2;
    },
    empty: () => {
      G.nod.v += 3;
      G.rx.v += 1;
    },
    leap: () => dust(0, FAR, 8, 0.28),
    home: () => {
      for (const i of ALL) dust(SX[i] * FOOT[0], SZ[i] * FOOT[1], 3, 0.2);
      G.nod.v -= 5;
    },
    push: () => tick1(2),
    shoot: () => {
      emit('clink', ground(P.bx, P.bz - 0.2, { y: 0.5, dir: [0, 0.3, 1], r: 0.6 }));
      emit('sparks', ground(0, 3.4, { y: 0.3, dir: [0, 0.4, 1], n: 16, speed: 7, spread: 0.4 }));
      G.nod.v -= 4;
      G.rx.v -= 2;
    },
    hug: () => {
      G.rz.v += 1.2;
    },
    hug1: () => {
      G.rz.v -= 1.4;
    },
    slip: () => {
      tick1(1, 5);
      G.nod.v += 3;
    },
    pocket: () => {
      G.nod.v += 3;
    },
    duck: () => {
      for (const i of ALL) dust(SX[i] * FOOT[0], SZ[i] * FOOT[1] + FAR, 2, 0.18);
      G.nod.v += 5;
    },
    belly: () => {
      dust(1.6, 1.4, 4, 0.2);
      dust(-1.6, 1.4, 4, 0.2);
    },
    bolt: () => {
      emit('sparks', ground(P.x, P.z + 1.2, { y: 1.9, n: 8, speed: 3 }));
      G.nod.v += 3;
    },
    crack: () => {
      emit('sparks', at('shank0', 0, -L2, 0, { dir: [0, 1, 0], n: 9, speed: 3 }));
      emit('puff', at('shank0', 0, -L2, 0, { kind: 'steam', n: 2, r: 0.12, speed: 1 }));
      G.rz.v += 1.5;
    },
    brood: () => {
      G.nod.v += 4;
    },
    whirr: () => emit('sparks', at('mast', 0, 0.9, 0, { n: 12, speed: 4 })),
    fold: () => dust(0, 2.4, 3, 0.16),
    nutoff: () => {
      emit('clink', at('mast', 0, 0.4, 0, { dir: [-1, 0.3, 0.4], r: 0.7 }));
      emit('sparks', at('mast', 0, 0.4, 0, { dir: [-1, 0.5, 0.2], n: 16, speed: 5 }));
      G.nod.v += 5;
    },
    crash: () => {
      emit('slam', ground(ROTL[0].x, ROTL[0].z, { y: 0.02, r: 1.0, cracks: false, star: false }));
      emit('sparks', ground(ROTL[0].x - 1, ROTL[0].z, { n: 14, speed: 4 }));
      dust(ROTL[0].x, ROTL[0].z, 6);
    },
    jump: () => dust(0, 0, 6),
    thud: () => {
      for (const i of ALL) dust(SX[i] * FOOT[0], SZ[i] * FOOT[1], 2, 0.18);
    },
    pinoff: () => {
      emit('sparks', at('body', 0, -1.6, 0.4, { dir: [-0.3, 0.2, 1], n: 12, speed: 4 }));
      G.nod.v += 4;
    },
    pinhit: () => {
      emit('clink', ground(0, 0.4, { y: 0.15, dir: [0, 0.4, 1], r: 0.7 }));
      emit('sparks', ground(0, 0.5, { y: 0.1, dir: [0, 0.4, 1], n: 8, speed: 3 }));
    },
    splat: () => {
      emit('slam', ground(0, 0, { y: 0.02, r: 1.5, cracks: false, star: false }));
      for (const i of ALL) dust(SX[i] * 4, SZ[i] * 3.6, 3, 0.2);
      G.nod.v += 6;
    },
    soft: () => {
      for (const s of [-1, 1]) emit('puff', ground(s * 1.5, 0.6, { y: HUT[1], n: 3, r: 0.14, speed: 1.4 }));
      G.nod.v += 3;
    },
    burst: () => {
      emit('blast', at('body', 0, 0, 0, { r: 1.5, colors: ['red', 'blue', 'yellow', 'steel'] }));
      emit('puff', at('body', 0, 0, 0, { kind: 'dust', n: 12, r: 0.5, speed: 4 }));
      emit('chips', at('body', 0, 0, 0, { n: 16, speed: 6, colors: ['red', 'blue', 'yellow'] }));
    },
    rain1: () => dust(2, 1.5),
    rain2: () => dust(-2.6, 1),
  };
  function hear(n) {
    if (DO[n]) return DO[n]();
    const k = n.replace(/\d+$/, ''),
      i = +(n.match(/\d+/)?.[0] ?? 0);
    if (k === 'wash') {
      const a = i * 2.4;
      for (const s of [0, PI])
        emit(
          'puff',
          ground(P.x + 2.4 * cos(a + s), P.z + 2.4 * sin(a + s), {
            n: 1,
            r: 0.2,
            speed: 1.4,
            dir: [cos(a + s), 0.12, sin(a + s)],
          }),
        );
    } else if (k === 'tap') emit('puff', ground(SX[i] * FOOT[0], SZ[i] * FOOT[1] + 0.5, { n: 1, r: 0.1, speed: 0.6 }));
    else if (k === 'drum') {
      tick1(floor(i / 10), 2);
      G.nod.v += 0.6;
    } else if (k === 'knock') {
      emit('clink', at('body', 1.05, 1.75, -0.7, { dir: [0.2, 1, 0], r: 0.4 }));
      G.rx.v += 0.8;
    } else if (k === 'count') {
      G.nod.v += 1.5;
    } else if (k === 'slap') {
      v.set(0, -TIP * 0.7, 0).applyMatrix4(inAll(J.tip1, M));
      emit('sparks', ground(v.x, v.z, { n: 7, speed: 3 }));
      dust(v.x, v.z, 3, 0.18);
      G.nod.v += i % 2 ? 4 : -4;
      G.sy.v += 1;
    } else if (k === 'flop') {
      const s = SX[i % 2];
      dust(s * 3, 3.4, i > 5 ? 1 : 2, 0.16);
      G.nod.v -= s * (i > 5 ? 0.6 : 1.6);
    } else if (k === 'corner') G.nod.v += 0.8;
    else if (k === 'clench') {
      G.nod.v += 5;
      for (const j of ALL) dust(SX[j] * 1.8, SZ[j] * 1.6, 1, 0.14);
    } else if (k === 'spin')
      emit('sparks', ground(P.bx, P.bz, { dir: [0, 0.3, 1], n: 3, speed: 2.4, spread: 0.4, life: 0.35 }));
  }

  // What no mood of the kit has: a small sad mouth (the open one of 'shock' upside down and pressed flat, P.sad) and eyes squeezed together behind the fingers (P.tight).
  // The kit writes an outline only when it changes, so the last one read is kept: [first corner, axis] of eyes and mouth.
  const LINES = [
      [0, 'x'],
      [34, 'x'],
      [68, 'y'],
    ].map(([first, axis]) => ({ first, axis, raw: [], mine: [], n: -1 })),
    soft = { sad: 0, tight: 0 };
  function mouth(dt) {
    const u = me.face?.uniforms,
      L = u?.uP?.value;
    if (!L) return;
    for (const k in soft) {
      if (!Number.isFinite(soft[k] + P[k])) {
        soft[k] = 0;
        continue;
      }
      soft[k] += (P[k] - soft[k]) * (1 - exp(-dt * 25));
      if (abs(P[k] - soft[k]) < 0.01) soft[k] = P[k];
    }
    LINES.forEach((l, k) => {
      const n = u.uL.value[k].y,
        B4 = u.uB.value[k],
        amount = k < 2 ? soft.tight : soft.sad;
      if (l.n !== n || l.mine.some((v, i) => v !== L[l.first + i][l.axis])) {
        l.raw = [];
        for (let i = 0; i < n; i++) l.raw.push(L[l.first + i][l.axis]);
        l.n = n;
      }
      const lo = min(...l.raw),
        hi = max(...l.raw),
        mid = (lo + hi) / 2;
      l.mine = l.raw.map((v, i) => (L[l.first + i][l.axis] = mix(v, k < 2 ? v * 0.66 : mid - 0.5 * (v - mid), amount)));
      if (!n || !amount) return;
      if (k < 2) {
        B4.x = min(...l.mine);
        B4.z = max(...l.mine);
      } else {
        B4.y = lo;
        B4.w = hi;
      }
    });
  }

  // ---- time passes
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    turned = Q(),
    here = V(),
    hereWas = V();
  let seen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1;
      J.body.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.body.matrixWorld).divideScalar(size);
      J.body.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        acc.copy(top).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 200);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(top);
      acc.applyQuaternion(turned);
      here.copy(me.root.position).divideScalar(size);
      const go = hypot(here.x - hereWas.x, here.z - hereWas.z) / dt;
      speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null;
      hereWas.copy(here);
      const a = P.dead ? acc.set(0, 0, 0) : acc.multiplyScalar(P.calm);
      v.copy(vel)
        .applyQuaternion(turned)
        .multiplyScalar(P.dead ? 0 : P.air * P.calm);
      run(G.rx, dt, P.rx, -a.z * 0.03);
      run(G.rz, dt, P.rz, a.x * 0.03);
      run(G.y, dt, P.rest > 0.5 ? 0 : P.y, 0);
      run(G.nod, dt, P.nod, a.x * 0.12);
      // Hanging fingers trail behind the ride like the ribbons of a kite.
      run(G.sx, dt, 0, -v.x * 2.6 - a.x * 0.25);
      run(G.sz, dt, 0, -v.z * 2.6 - a.z * 0.25);
      run(G.sy, dt, 0, -v.y * 2.2 - a.y * 0.2);
      wheel = (wheel + (P.spin > 9 ? turnOf(P.spin, dt, 4) : P.spin * dt)) % (2 * PI);
      if (!Number.isFinite(wheel)) wheel = 0;
      const b = floor(((S.time ?? 0) + 1.7) / 3.1);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face?.blink?.();
      }
      for (const n in P.on) if (!heard[n]) hear(n);
      for (const n in heard) if (!P.on[n]) delete heard[n];
      for (const n in P.on) heard[n] = true;
      seam.free();
      apply();
      seam.mend(S.time ?? 0);
    }
    me.face?.tick?.(dt);
    mouth(dt);
  }
  pose(S);
  // `punch(dir, power)`: a blow knocks at everything loose, whatever he is doing. `dir` in his own space.
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 2.4 * z * power;
      G.rz.v -= 2.4 * x * power;
      G.nod.v -= 4 * x * power;
      G.sy.v += 2 * power;
    },
  };
}
