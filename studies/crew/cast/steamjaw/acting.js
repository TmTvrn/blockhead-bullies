// How Steamjaw moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// The jaw works: brick and jaw turn on one hinge line, the jaw stops at the floor and lifts the brick from there on, the pistons are solved between their pegs.
// Pressure shows in his body: the cap rides up on its hot neck, the brick swells and trembles, and hops like the lid of a pot.
import * as T from 'three';
import { makeSeam } from '../gravitydrop/seam.js';
import { ease, clamp01, mix, hop } from '../../../../game/src/core/math.js';
import {
  PI,
  sin,
  cos,
  max,
  min,
  abs,
  sides,
  beat,
  pulse,
  knock,
  now,
  span,
} from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { weld } from '../../kit/weld.js';
import { clickKey } from '../../../bullies-v2/kit/hardware.js';
import { H, BODY, HIP, FOOTX, FOOTZ, ANKLE, THIGH, SHIN, EYE, ROD, SOLE, MOUTH, RIM, ROOF } from './model.js';
const { exp, floor, hypot, sqrt } = Math,
  U = 1 / SCALE,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion();
const WALK = 1.35 * U,
  STAND = 0.56,
  PACE = 1.7,
  REACH = THIGH + SHIN - 0.02,
  WIDE = 1.16,
  FAR = 1.7;
export const CARD = {
  name: 'Steamjaw',
  line: 'A guard dog who has forgotten what he guards: always chewing on one old bolt, and proud of a bite he cannot open again.',
  weapon: 'Rears up, ratchets his jaw open down to the floor, leaps and snaps it shut.',
  tool: 'When he is stuck shut, knock the two brass caps out of his hinge: the jaw stays on the floor. Then his upper teeth fall out too.',
  helps: 'Without teeth, his mouth is the safest bed there is: he rocks a little one to sleep between his tusks.',
  size: [1.45, 2.7, 8.2],
};
const T_WIND = 2,
  T_STRIKE = 0.6,
  T_REC = 6.5,
  T_SPIT = 4.4,
  T_DIS = 7,
  T_SUR = 4,
  T_HELP = 4.8,
  T_FID = 8.6,
  T_DIE = 2.4;
export const REEL = {
  'CHOMP!': [
    ['notice', 0.7],
    ['wind', 1.9],
    ['strike', T_STRIKE],
    ['recover', T_REC],
  ],
  'Spit!': [
    ['notice', 0.45],
    ['act', T_SPIT, { extra: { act: 'spit' } }],
  ],
  Walk: [['idle', 2.4, { move: 1 }]],
  Fidget: [['act', T_FID, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', 2.4]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.3]],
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
const CRUMB = [1.42, 2.25, 2.16]; // the nut that sticks beside his left tusk
const CIG = [-1.42, 2.13, 2.1]; // the bolt hangs out of the other corner of his mouth like a dog's bone
export const SOLES = ['footL', 'footR'];
const UNDER = (([w, back, mid, tip]) => [
  [-w, back],
  [w, back],
  [w, mid],
  [-w, mid],
  [w * 0.8, tip],
  [-w * 0.8, tip],
])(SOLE).map(([x, z]) => V(x, 0, z));
// One loose thing: how far it is behind where the pose wants it. `lag` = how much of a sudden move it misses.
const spring = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
function run(s, dt, want, push = 0) {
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
// A thing thrown up with `up` from height `h`: [height, how far along 0..1, number of landings].
function thrown(t, h, up, g = 62, e = 0.36) {
  const t1 = (up + sqrt(up * up + 2 * g * h)) / g;
  if (t <= 0) return [h, 0, 0];
  if (t < t1) return [max(0, h + up * t - (g * t * t) / 2), (0.86 * t) / t1, 0];
  let v = (g * t1 - up) * e,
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

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { valve: 0, side: 0, dizzy: 0 }),
    L = me.lights;
  const foot0 = () => ({ x0: 0, y0: 0, z0: 0, p0: 0, w0: -0.14, r0: 0, x1: 0, y1: 0, z1: 0, p1: 0, w1: 0.14, r1: 0 });
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    sit: 0,
    hop: 0,
    turn: 0,
    gape: 0,
    share: 0.27,
    cx: 0,
    cy: 0,
    cr: 0,
    nod: 0,
    press: 0.12,
    lid: 0,
    shake: 0,
    heat: 0,
    cig: 1,
    key: 0,
    tip: 0,
    bot: 0,
    dizzy: 0,
    valve: 0,
    side: 0,
    crack: 0,
    sk: 0,
    ox: 0,
    oy: 0,
    oz: 0,
    oa: 0,
    ob: 0,
    roll: 0,
    cx1: 0,
    cy1: -9,
    cz1: 0,
    ring: 0,
    ringY: 0,
    ringZ: 0,
    ringR: 1,
    ringX: 0,
    jam: 0,
    jy: 0,
    jr: 0,
    jz: 0,
    stuck: 0,
    lift: 0,
    fat: 0,
    ride: 0,
    toss: 0,
    dent: 0,
    baby: 0,
    by: 0,
    br: 0,
    hk: 1,
    rat: 0,
    loose: 0,
    crook: 1,
    throat: 0,
    m: 1,
    ...foot0(),
  });
  let P = Object.assign(fresh(), { F: {}, on: {}, fl: [] }),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    wasM = 0,
    S = { time: 0, phase: 'idle', p: 0 },
    speed = null,
    winks = 0,
    heard = {},
    lost = { capL: 0, capR: 0 };
  const off = (n) => !!J[n].userData.off; // seconds since a blow took a cap
  const G = {
    nod: spring(17, 0.16, 0.12, 0.35),
    low: spring(21, 0.18, 0.12, 0.25),
    loose: spring(26, 0.1, 0, 0.12),
    lid: spring(40, 0.14, 0.4, 0.5),
    roof: spring(30, 0.12, 0.4, 0.2),
    y: spring(17, 0.3, 0.22, 0.14),
    rx: spring(10, 0.25, 0.25, 0.2),
    rz: spring(10, 0.22, 0.25, 0.2),
    swing: spring(8, 0.09, 0, 1),
    swing2: spring(9, 0.09, 0, 0.6),
  };

  // ---- corners of each piece, for floors and falls: the outermost points in 386 directions
  const skip = new Set(['cracks', 'steam ring', 'throat light', 'face']),
    dirs = [];
  for (let x = -4; x < 5; x++)
    for (let y = -4; y < 5; y++)
      for (let z = -4; z < 5; z++) if (max(abs(x), abs(y), abs(z)) === 4) dirs.push(V(x, y, z).normalize());
  me.root.updateMatrixWorld(true);
  const corners = (root, more = []) => {
    const best = dirs.map(() => [-1e9, null]),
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
          dirs.forEach((d, k) => {
            const s = d.dot(v);
            if (s > best[k][0]) {
              best[k][0] = s;
              best[k][1] = i;
              best[k][2] = m;
            }
          });
        }
      }
    const seen = new Map();
    for (const [, i, m] of best)
      if (m) {
        const p = V()
          .fromBufferAttribute(m.geometry.attributes.position, i)
          .applyMatrix4(M.multiplyMatrices(back, m.matrixWorld));
        seen.set(
          p
            .toArray()
            .map((x) => x.toFixed(2))
            .join(),
          p,
        );
      }
    return [...seen.values()];
  };
  const PTS = {
    lower: corners('lower'),
    upper: corners('upper', ['roof', 'cylL', 'cylR']),
    brick: corners('upper'),
    roof: corners('roof'),
    denture: corners('denture'),
    capL: corners('capL'),
    capR: corners('capR'),
    snack: corners('snack'),
    crumb: corners('crumb'),
    cylL: corners('cylL', ['rodL']),
    cylR: corners('cylR', ['rodR']),
    footL: corners('footL'),
    footR: corners('footR'),
    thighL: corners('thighL'),
    thighR: corners('thighR'),
    shinL: corners('shinL'),
    shinR: corners('shinR'),
  };
  for (const [x, z] of [
    [1.1, -0.12],
    [1.1, 1.3],
    [0.85, 1.55],
  ])
    for (const s of [-1, 1]) PTS.lower.push(V(s * x, 0.39 - H[1], z - H[2])); // the skid he lands on, to the last corner
  for (let i = 0; i < 16; i++)
    for (const [r, z] of [
      [0.87, -2.62],
      [0.78, -2.76],
      [0.54, -2.91],
    ]) {
      const a = (i * PI) / 8;
      for (const set of [PTS.upper, PTS.brick]) set.push(V(r * cos(a), 1.2 + r * sin(a), z));
    } // the winding key sweeps these circles
  const REST = {};
  for (const n in PTS) {
    if (!J[n]) continue;
    const o = V();
    for (let j = J[n]; j && j !== J.all; j = j.parent) o.add(j.position);
    REST[n] = o;
  }
  const lowOf = (n, q, pts = PTS[n === 'upper' ? 'brick' : n]) => {
      let y = 1e9;
      for (const p of pts) y = min(y, v0.copy(p).applyQuaternion(q).y);
      return y;
    },
    v0 = V();

  // ---- wishes
  const put = (i, z, y = 0, pitch = 0, x = 0, yaw = sides[i] * 0.14, roll = 0) => {
    P['x' + i] = x;
    P['y' + i] = max(0, y);
    P['z' + i] = z;
    P['p' + i] = pitch;
    P['w' + i] = yaw;
    P['r' + i] = roll;
  };
  const both = (z, y = 0, pitch = 0, wide = 0, yaw = 0.14) => {
    for (const i of [0, 1]) put(i, z, y, pitch, sides[i] * wide, sides[i] * yaw);
  };
  const shift = (x, z) => {
    P.x += x;
    P.z += z;
    P.x0 += x;
    P.x1 += x;
    P.z0 += z;
    P.z1 += z;
  };
  // A step of one boot from a to b while k goes 0..1.
  const step = (i, a, b, k, up = 0.35) => {
    const s = ease(k);
    P['z' + i] = mix(a, b, s);
    P['y' + i] = up * sin(PI * clamp01(k));
    P['p' + i] = 0.35 * sin(2 * PI * clamp01(k));
  };
  const cue = (name, when) => {
    if (when) P.on[name] = true;
  };
  // Throws a joint off him: where it ends, how it lies there, how high it goes, turns on the way.
  const fling = (n, t, to, lie, up = 14, spin = [1, 0, 0], turns = 1, o = NONE) => {
    if (t > 0) P.fl.push({ n, t, to, lie, up, spin, turns, ...o });
  };
  const bolt = (x, y, z, a = 0, b = 0, k = 1) => {
    P.sk = k;
    P.ox = x;
    P.oy = y;
    P.oz = z;
    P.oa = a;
    P.ob = b;
  };
  const seat = (w, z = 0, kick = 0) => {
    P.sit = w;
    for (const i of [0, 1])
      put(
        i,
        mix(P['z' + i], z + 2.45, w),
        mix(P['y' + i], 0.1 + 0.2 * max(0, kick * sides[i]), w) + 1.4 * w * (1 - w),
        mix(P['p' + i], -1.0 + 0.16 * kick * sides[i], w),
        sides[i] * 0.45 * w,
        sides[i] * mix(0.14, 0.75, w),
      );
  };

  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * WALK,
      a = min(0.82, (v * STAND) / PACE / 2),
      up = min(1, m * 1.4);
    for (const i of [0, 1]) {
      const u = (((t * PACE + i / 2) % 1) + 1) % 1;
      if (u < STAND) put(i, a * (1 - (2 * u) / STAND));
      else {
        const s = (u - STAND) / (1 - STAND);
        put(i, -a * cos(PI * s), 0.42 * up * sin(PI * s), 0.5 * up * sin(2 * PI * s));
      }
    }
    // A bulldog on patrol: chest out, all of the weight thrown over the standing boot, the jaw claps shut on every stamp.
    const q = (t * PACE - STAND / 2) * 2 * PI;
    P.x = sides[0] * 0.34 * up * cos(q);
    P.rz += -sides[0] * 0.15 * up * cos(q - 0.35);
    P.ry += 0.17 * up * sin(q);
    P.y += 0.02 * up + 0.13 * up * abs(cos(q));
    P.rx += -0.07 * up + 0.05 * up * cos(2 * q + 0.6);
    const c = (((q / PI + 0.62) % 1) + 1) % 1;
    P.gape = up * 0.3 * (c < 0.72 ? ease(c / 0.72) : 1 - ease((c - 0.72) / 0.14));
    P.share = 0.7;
    P.nod -= 0.04 * up * cos(2 * q);
    P.cx = 0.05 * up * sin(q);
    P.roll = 0.6 * sin(q);
    P.lid = 0.12 * up * (c > 0.8 ? 1 - (c - 0.8) / 0.2 : 0);
    cue('step' + (sin(q) > 0 ? 'a' : 'b'), up > 0.5);
  }

  function aim({ time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, reduce = false, extra = NONE }) {
    P = fresh();
    P.F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 };
    P.on = {};
    P.fl = [];
    extra = extra ?? NONE;
    p = clamp01(p);
    const F = P.F,
      calm = (P.calm = reduce ? 0.35 : 1);
    P.t = t;
    // He is never quite still: a slow chew, a cap that breathes, weight from boot to boot.
    if (k === 'idle' || k === 'notice') {
      const w = 1 - min(1, m * 2);
      P.y = 0.03 * sin(2.4 * t) * w;
      P.x = -0.07 * sin(1.2 * t) * w;
      P.rz = 0.04 * sin(1.2 * t) * w;
      P.press = 0.14 + 0.07 * sin(2.4 * t);
      chew(t, w * (k === 'idle' ? 1 : 1 - p));
    }
    if (k === 'idle') walk(t, m);
    if (k === 'notice') {
      const s = p * 0.8,
        a = beat(s, 0.04, 0.13, 0.16, 0.26) + beat(s, 0.3, 0.38, 0.42, 0.52);
      P.nod = -0.16 * a;
      P.rx = 0.12 * ease(p * 2) - 0.1 * a;
      P.y += 0.12 * a;
      P.press = 0.15 + 0.2 * a;
      P.lid = 0.2 * a;
      F.mood = p < 0.68 ? 'sniff' : 'angry';
      F.look = 0.4 * sin(s * 9) * (1 - p);
      F.brow = p < 0.68 ? 0.3 : -0.8;
      cue('sniff', a > 0.4 && s < 0.28);
      cue('sniff2', a > 0.4 && s > 0.28);
    } else if (k === 'wind') wind(p * T_WIND, t, F, calm);
    else if (k === 'strike') strike(p * T_STRIKE, F);
    else if (k === 'recover') recover(p * T_REC, t, F, calm);
    else if (k === 'laugh') laugh(p, t, F, calm);
    else if (k === 'gasp') {
      const s = p * 0.8,
        d = snap(s, 0.09, 0.2) * (1 - ease((s - 0.6) / 0.2));
      P.gape = 0.85 * d;
      P.share = 0.6;
      P.rx = 0.06 * d;
      P.y = 0.3 * d;
      P.key = -0.6 * d;
      for (const i of [0, 1]) P['p' + i] = 0.32 * ease(s / 0.1) * (1 - ease((s - 0.55) / 0.2));
      P.lid = 0.55 * beat(s, 0.03, 0.12, 0.3, 0.6);
      F.mood = 'shock';
      F.brow = 0.8;
      cue('chin', s > 0.09);
    } else if (k === 'panic') {
      const s = t * 27;
      P.gape = 0.16 * abs(sin(t * 34)) * calm;
      P.rz = 0.09 * sin(s) * calm;
      P.x = 0.2 * sin(t * 6.4);
      P.ry = 0.35 * sin(t * 6.4);
      P.lid = 0.25 * abs(sin(t * 19));
      P.valve = 0.5;
      P.press = 0.8;
      for (const i of [0, 1]) {
        const q = sin(s + i * PI);
        const a = calm * ease((q - 0.25) / 0.6);
        put(i, 0.34 * a, 0.36 * calm * sqrt(max(0, q)), -0.3 * a);
      }
      F.mood = 'shock';
      F.look = sin(t * 6.4);
      cue('pant' + floor(t * 5), true);
    } else if (k === 'ouch') {
      // all of the blow on the first two pictures; whatever hangs loose comes after it, and one boot gives way
      const s = p * 0.5,
        blow = (s, home) => ease(s / 0.03) * (1 - ease((s - 0.07) / home)),
        r = blow(s, 0.17),
        l = blow(s - 0.05, 0.2),
        a = extra.from ?? 0,
        i = sin(a) >= 0 ? 0 : 1,
        sl = ease(s / 0.05) * (1 - ease((s - 0.2) / 0.16));
      P.rx = -0.36 * r + 0.07 * beat(s, 0.16, 0.24, 0.26, 0.4);
      P.z = -0.5 * r;
      P.y = 0.06 * r - 0.16 * beat(s, 0.04, 0.09, 0.14, 0.3);
      P.rz = 0.2 * r * (i ? -1 : 1);
      P.nod = -0.12 * r;
      P.gape = 0.42 * l;
      P.share = 0.7;
      P.cx = 0.5 * l * (i ? 1 : -1);
      P.lid = 0.8 * l;
      P.key = -0.8 * l;
      put(i, -0.55 * sl, 0.22 * beat(s, 0, 0.04, 0.05, 0.1) + 0.2 * beat(s, 0.2, 0.27, 0.29, 0.36), 0.3 * sl);
      F.mood = s < 0.3 ? 'stun' : 'dazed';
    } else if (k === 'stun') dizzy(p * 2, t, F, calm);
    else if (k === 'sleep') {
      const b = 0.5 + 0.5 * sin(t * 1.6);
      seat(1);
      P.share = 0.1;
      P.rx = -0.2;
      P.gape = 0.1 + 0.3 * b;
      P.press = 0.6 * (1 - b);
      P.lid = 0.12 * (1 - b);
      P.rz = 0.05 * sin(t * 0.8);
      F.mood = 'sleepy';
    } else if (k === 'fume') {
      const s = p * 3,
        i = floor(s),
        q = s - i;
      P.y = 0.1 * sin(PI * q);
      if (p < 1) put(i % 2, 0, 0.5 * sin(PI * min(1, q * 1.3)), -0.2 * sin(PI * q));
      P.valve = 0.8;
      P.lid = 0.25 * abs(sin(t * 23));
      P.press = 0.7;
      P.gape = 0.08 * abs(sin(t * 30));
      F.mood = 'rage';
      cue('stamp' + i, q > 0.75);
    } else if (k === 'held' || k === 'thrown') {
      P.y = 0.5;
      P.gape = 0.4 + 0.3 * sin(t * 9);
      for (const i of [0, 1]) {
        const q = sin(t * 15 + i * PI);
        put(i, 0.5 * q, 0.75 + 0.2 * q, -0.6 * q);
      }
      P.rx = -0.15;
      P.rz = 0.1 * sin(t * 7);
      if (k === 'thrown') P.turn = p * 6;
      F.mood = 'shock';
    } else if (k === 'die') die(p * T_DIE, t, F, calm);
    else if (k === 'act')
      (({ spit, fidget, disarmed, surrender, helps })[extra.act] ?? (() => {}))(
        p * ({ spit: T_SPIT, fidget: T_FID, disarmed: T_DIS, surrender: T_SUR, helps: T_HELP }[extra.act] ?? 1),
        t,
        F,
        calm,
      );
    else if (k === 'idle' && extra.calm && m < 0.01) {
      const u = (t % 16) - 6;
      if (u > 0 && u < T_FID) fidget(u, t, F, calm);
    }
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle' || k === 'recover') {
      P.rx -= 0.18 * clamp01(flash);
      P.nod -= 0.15 * clamp01(flash);
      P.lid += 0.3 * clamp01(flash);
    }
  }
  // Chewing: round and round, sideways like something that lives on grass.
  function chew(t, w, pace = 1.25) {
    const q = t * pace * 2 * PI,
      o = max(0, sin(q));
    P.gape += 0.2 * o * w;
    P.cx += 0.13 * cos(q) * w;
    P.cr += 0.05 * cos(q) * w;
    P.roll += 0.8 * sin(q) * w;
    P.nod += -0.02 * o * w;
  }

  // He sucks the bolt in over the corner of his mouth with a jerk of the jaw; clack. Or chews it out again, and it wobbles once.
  const suck = (s) => {
    P.cig = 1 - ease((s - 0.06) / 0.13);
    P.gape += 0.34 * beat(s, 0, 0.07, 0.15, 0.21);
    P.cx += 0.45 * beat(s, 0.03, 0.12, 0.16, 0.27);
    P.cr += 0.05 * beat(s, 0.03, 0.12, 0.16, 0.27);
    P.rz += 0.06 * beat(s, 0.03, 0.12, 0.16, 0.3);
    cue('suck', s > 0.2 && s < 0.5);
  };
  const push = (s) => {
    P.cig = ease((s - 0.07) / 0.15);
    P.gape += 0.34 * beat(s, 0, 0.08, 0.18, 0.27);
    P.cx -= 0.4 * beat(s, 0.02, 0.12, 0.2, 0.32);
    P.rz -= 0.05 * beat(s, 0.02, 0.12, 0.2, 0.32);
    if (s > 0.18) P.roll += 1.1 * sin((s - 0.18) * 22) * exp(-(s - 0.18) * 7);
    cue('suck', s > 0.26 && s < 0.5);
  };

  // ---- CHOMP!  Notch by notch, each with a toot; he gets up on his boots and leans over you.
  // The lower jaw does its half of the work and he leans over you, so that the face goes on looking at you over the open mouth.
  const LOWER = 0.58;
  const NOTCH = [0.27, 0.55, 0.8, 1.01, 1.18, 1.31];
  function wind(u, t, F, calm) {
    let g = 0,
      jolt = 0,
      n = 0;
    NOTCH.forEach((at, i) => {
      g += snap(u - at, 0.08, 0.3) / NOTCH.length;
      jolt += beat(u, at, at + 0.05, at + 0.06, at + 0.17) * (i % 2 ? 1 : -1);
      if (u > at) {
        n = i + 1;
        cue('notch' + i, true);
      }
    });
    const hang = ease((u - 1.36) / 0.12),
      load = ease((u - 1.62) / 0.3),
      climb = u / 1.4,
      tr = hang * calm * (0.6 + 0.6 * load);
    P.gape = WIDE * g;
    P.share = LOWER;
    P.rx = 0.2 * ease(climb) + 0.04 * load;
    P.y = 0.85 * ease(climb) + 0.08 * abs(jolt) - 0.45 * load;
    P.key = -1.3 * g;
    P.z = 0.15 * climb - 0.45 * load;
    P.rz = 0.07 * jolt;
    P.ry = 0.05 * jolt;
    P.press = 0.15 + 0.85 * ease(climb);
    P.lid = 0.4 * abs(jolt) + 0.14 * hang * abs(sin(t * 47));
    P.shake = 0.7 * tr;
    P.heat = 0.2 * climb + 0.8 * hang;
    P.valve = 0.45 * hang;
    // Feet apart, one after the other, on notch two and three.
    for (const [i, at] of [
      [0, 0.55],
      [1, 0.8],
    ]) {
      const s = clamp01((u - at) / 0.22);
      P['x' + i] = sides[i] * 0.24 * ease(s);
      P['z' + i] = -0.4 * ease(s);
      P['y' + i] = 0.3 * sin(PI * s);
      cue('stamp' + i, s >= 1);
    }
    if ((P.throat = ease((u - 1.0) / 0.6))) P.roll += 0.5 * P.throat;
    P.hk =
      1 +
      NOTCH.reduce(
        (a, at) =>
          a -
          0.65 * beat(u, at, at + 0.03, at + 0.08, at + 0.12) +
          0.45 * beat(u, at + 0.1, at + 0.14, at + 0.15, at + 0.24),
        0,
      ); // a side without its cap drops a notch behind
    suck(u);
    F.mood = n < 2 ? 'grit' : n < 4 ? 'angry' : hang > 0.5 ? 'rage' : 'manic';
    F.brow = -1;
    F.glow = min(1, 0.15 * climb + 0.8 * hang);
    F.up = -0.3 * hang;
  }
  // One leap forward, and shut.
  function strike(u, F) {
    const go = clamp01((u - 0.07) / 0.25),
      shut = u < 0.27 ? 0 : ease((u - 0.27) / 0.055),
      s = u - 0.325,
      z = FAR * (go < 1 ? 0.35 * go + 0.65 * go * go : 1),
      air = hop(go);
    P.gape = (WIDE + 0.08 * ease(u / 0.1)) * (1 - shut);
    P.share = LOWER;
    P.press = mix(1, 0.05, shut);
    P.gape = max(P.gape, JAM);
    P.cr = askew() * shut;
    jam(0);
    P.jam = u < 0.1 ? 0 : ease((u - 0.1) / 0.17);
    P.throat = 1 - P.jam;
    P.hk = 1 + 0.9 * beat(u, 0.27, 0.31, 0.375, 0.395) - 0.75 * beat(u, 0.375, 0.395, 0.405, 0.46);
    cue('late', u > 0.39);
    P.z = z - 0.45 * (1 - ease(go * 2));
    P.y = mix(0.27, 0, ease(go * 1.2)) + 0.85 * air - (s > 0 ? 0.42 * beat(s, 0, 0.03, 0.05, 0.16) : 0);
    P.rx = mix(0.22, 0.1, ease(go * 1.3)) + 0.1 * air + 0.12 * shut * (1 - ease(s / 0.2));
    P.cig = 0;
    for (const i of [0, 1])
      put(
        i,
        z * (i ? 1 : ease(go * 1.1)) - 0.4 * (1 - ease(go * 2)),
        0.55 * air,
        0.7 * air * mix(1, -0.6, ease((go - 0.4) / 0.4)),
        sides[i] * 0.24,
      );
    if (s > 0) {
      shock(s);
      P.side = 1 - ease(s / 0.2);
      P.lid = 0.6 * beat(s, 0, 0.05, 0.08, 0.26);
      cue('snap', true);
      cue('land', go >= 1);
    }
    P.heat = 0.9 * (1 - shut);
    F.mood = shut < 0.6 ? 'bellow' : 'grit';
    F.glow = 1 - shut;
    F.brow = -1;
  }
  // The blow of his own bite lifts all of him off the floor, twice.
  const shock = (s) => {
    P.hop = s < 0.24 ? 0.5 * hop(s / 0.24) : s < 0.38 ? 0.14 * hop((s - 0.24) / 0.14) : 0;
    const r = exp(-s * 7);
    P.rz += 0.11 * sin(s * 46) * r;
    P.nod += 0.05 * sin(s * 60) * r;
  };
  // Proud. Then stuck. Then very stuck. Then: POP.
  // From the bite on the bolt sticks between his tusks like a cork, its shank under the brick, and keeps the jaws wide apart and crooked: no way on, no way back.
  const JAM = 0.56,
    JROLL = 0.15,
    askew = () => (off('capL') ? -JROLL : JROLL),
    /* a side without its cap is the low one */ jam = (give, twist = 0) => {
      P.jam = 1;
      P.jy = 0.5 * give;
      P.jr = twist;
      P.jz = 0.12 * give;
    };
  const POP = 3.62,
    SEEN = 4.65,
    UP = 5.0,
    JERK = [2.84, 3.07, 3.28],
    HEAVE = [1.3, 1.65, 2.0, 2.8],
    BACK = [0, -0.35, -0.7, -FAR];
  // Stuck: he stays down over the mouth that will not shut, nose to the floor, seat up.
  const crouch = (w) => {
    P.rx += 0.38 * w;
    P.y -= 0.02 * w;
    P.nod += 0.1 * w;
  };
  // The cork: flat and fast, two bounces, and a slow roll all the way back to him. [height, z, landings, roll, heading]
  const cork = (s) => {
      const f = clamp01(s / 0.15),
        a = clamp01((s - 0.15) / 0.3),
        b = clamp01((s - 0.45) / 0.17),
        k = ease((s - 0.7) / 0.68);
      return [
        s < 0.15 ? 2.9 * (1 - f * f) : 1.3 * hop(a) + 0.28 * hop(b),
        k > 0 ? mix(7.2, REST_Z, k) : 2.6 + 2.9 * f + 1.35 * a + 0.35 * b,
        (s > 0.15) + (s > 0.45) + (s > 0.62),
        s < 0.7 ? PI * (1 + 3 * clamp01(s / 0.62)) : 4 * PI * (1 - k),
        (PI / 2) * (s < 0.15 ? 1 : s < 0.7 ? 1 - ease(a) : ease((k - 0.62) / 0.36)),
      ];
    },
    REST_Z = 2.6;
  function recover(real, t, F, calm) {
    let u = min(real, 4) + max(0, real - 4) * 1.217;
    P.cig = 0; // from the seat on everything goes a little faster
    const wide = 0.24 * (1 - ease((u - 5) / 0.3));
    both(0, 0, 0, wide);
    let base = FAR;
    P.press = 0.1;
    let give = 0,
      twist = 0,
      creep = 0;
    if (u < 1.3) {
      if (u < 0.12) shock(u + 0.275);
      const pr = beat(u, 0.12, 0.34, 0.6, 0.78),
        tug = beat(u, 0.8, 0.87, 0.93, 1.02) + beat(u, 1.05, 1.12, 1.2, 1.3);
      P.rx = -0.16 * pr - 0.13 * tug;
      P.y = 0.12 * pr + 0.18 * tug;
      P.rz = 0.06 * sin(u * 24) * pr;
      P.nod = -0.03 * tug;
      P.shake = 0.5 * tug;
      P.press = 0.1 + 0.25 * tug;
      P.lid = 0.06 * tug;
      F.mood = u < 0.8 ? 'smug' : u < 1.03 ? 'idle' : 'shock';
      F.up = u > 0.85 ? -0.8 : 0.2;
      F.look = u > 1.03 ? 0.5 : 0;
      F.brow = u > 0.8 ? 0.7 : -0.2;
      cue('tug1', u > 0.85);
      cue('tug2', u > 1.1);
      give = 0.7 * tug;
      crouch(ease((u - 0.76) / 0.14) * (1 - 0.8 * tug));
      P.rat = tug;
      {
        const paw = beat(u, 0.92, 1.0, 1.03, 1.1) + beat(u, 1.15, 1.2, 1.23, 1.29);
        P.y1 += 0.42 * paw;
        P.p1 -= 0.35 * paw;
      } // one boot scrapes for a hold between the tugs
    } else if (u < POP) {
      // Two short jerks that end in a stumble, one deep heave with a boot that slips; then up on his toes in three jerks, each time a bit of the bolt comes out. Quiet. POP.
      const n = u < HEAVE[1] ? 0 : u < HEAVE[2] ? 1 : u < HEAVE[3] ? 2 : 3,
        q = n < 3 ? (u - HEAVE[n]) / (HEAVE[n + 1] - HEAVE[n]) : 1,
        toe = JERK.reduce((a, at) => a + snap(u - at, 0.07, 0.25) / 3, 0),
        jolt = max(...JERK.map((at) => beat(u, at, at + 0.04, at + 0.06, at + 0.17))),
        late = clamp01((u - 2.84) / 0.6),
        quiet = 1 - ease((u - 3.44) / 0.03);
      if (n < 3) {
        base = FAR;
        const a = BACK[n],
          b = BACK[n + 1],
          d = n % 2 ? 1 : -1;
        let heave;
        if (n < 2) {
          heave = beat(q, 0.02, 0.26, 0.42, 0.74);
          for (const i of [0, 1]) {
            const k = clamp01((q - (i === n ? 0.12 : 0.5)) / 0.4);
            step(i, a, b, k, i === n ? 0.5 : 0.3);
            cue('heave' + n + i, k > 0.95);
          }
          P.z = mix(a, b, ease(q / 0.7));
          P.rz = 0.2 * heave * d - 0.07 * d * beat(q, 0.7, 0.84, 0.9, 1);
          P.ry = -0.14 * heave * d;
          P.y = 0.24 * heave - 0.14 * beat(q, 0.72, 0.84, 0.9, 1);
          P.rx = -0.3 * heave;
        } else {
          heave = beat(q, 0.1, 0.32, 0.7, 0.9);
          const tr = heave * sin(u * 58),
            slip = beat(q, 0.46, 0.56, 0.62, 0.78);
          step(0, a, b, clamp01((q - 0.02) / 0.22), 0.5);
          step(1, a, b, clamp01((q - 0.16) / 0.22), 0.45);
          P.z1 += 0.75 * slip;
          P.y1 += 0.05 * slip + 0.4 * beat(q, 0.62, 0.68, 0.7, 0.78);
          P.p1 -= 0.3 * slip;
          cue('heave20', q > 0.24);
          cue('heave21', q > 0.78);
          P.z = mix(a, b, ease(q / 0.6)) + 0.12 * slip;
          P.rx = -0.5 * heave;
          P.y = 0.4 * heave - 0.22 * slip;
          P.rz = 0.05 * tr + 0.17 * slip;
          P.ry = 0.03 * tr - 0.12 * slip;
          twist = 0.25 * tr;
        }
        P.rat = heave;
        give = heave * (n === 2 ? 1.2 : 0.8);
        P.nod = -0.05 * heave;
        P.shake = 0.8 * heave;
        F.mood = n === 0 ? 'grit' : n === 1 ? 'chatter' : 'rage';
        P.press = 0.25 + 0.2 * n + 0.22 * heave;
        P.lid = 0.08 + 0.14 * heave * abs(sin(t * 40));
        cue('tug' + (3 + n), heave > 0.6);
        F.up = -0.5;
        crouch(1 - heave);
      } else {
        base = 0;
        for (const i of [0, 1]) P['p' + i] = 0.66 * toe;
        P.y = 0.8 * toe;
        P.rx = -0.04 - 0.16 * toe - 0.06 * jolt;
        P.rz = (0.09 * late * late * sin(u * 52) + 0.05 * jolt) * quiet;
        P.key = -2.4 * toe;
        P.shake = (0.25 + 3 * late * late) * quiet * calm;
        P.press = 0.4 + 0.75 * toe;
        P.lift = 1.4 * toe;
        P.lid = 0.35 * jolt + 0.3 * late * abs(sin(t * 52)) * quiet;
        give = 0.25 + 0.75 * toe;
        creep = 0.75 * toe;
        P.rat = late;
        crouch(1 - ease((u - 2.8) / 0.1));
        P.heat = 0.9 * late;
        F.glow = late;
        F.mood = u < JERK[2] ? 'chatter' : 'shock';
        F.brow = 0.9;
        F.up = 0.9 * ease((late - 0.3) / 0.2);
        P.side = 0.45 * late * quiet;
        JERK.forEach((at, i) => cue('jerk' + i, u > at));
      }
      P.valve = (0.35 + 0.65 * ease((u - 2.4) / 0.6)) * (1 - ease((u - 3.44) / 0.03));
    } else {
      base = 0;
      const s = u - POP,
        fall = clamp01(s / 0.36),
        sit = s < 0.36 ? ease(fall * 1.2) : 1 - ease((u - UP) / 0.26),
        land = max(0, s - 0.36),
        r = exp(-land * 4.2),
        rise = ease((u - UP) / 0.3),
        away = -1.15;
      cue('pop', true);
      cue('seat', s > 0.36 && u < UP);
      // Off his feet and onto his seat; the mouth flaps after it.
      P.z = away * ease(s / 0.36) * (1 - ease((u - UP) / 0.36));
      seat(sit, P.z, sin(u * 21) * r);
      if (s < 0.36) {
        P.y = 1.5 * hop(fall);
        for (const i of [0, 1]) P['y' + i] += 1.3 * hop(fall);
      }
      if (u > UP)
        for (const i of [0, 1]) P['y' + i] = max(P['y' + i] * (1 - rise), 0.5 * hop(clamp01((u - UP) / 0.36)));
      P.rx =
        sit * (-0.5 * mix(1, 0.35 + 0.65 * r * cos(land * 13), ease(land * 9)) + 0.1 * ease((u - SEEN + 0.1) / 0.2));
      const tall = 1 - ease(s / 0.13);
      P.rx -= 0.2 * tall;
      P.y += 0.8 * tall;
      if (tall > 0) for (const i of [0, 1]) P['p' + i] += 0.66 * tall;
      P.rz = 0.1 * r * sin(land * 15) * sit;
      P.gape = snap(s, 0.05, 0.2) * mix(1.05, 0.42 + 0.4 * r * abs(cos(land * 12)), ease(land * 6));
      P.gape = max(P.gape, (JAM + 0.12) * (1 - ease(s / 0.06)));
      P.cr = askew() * (1 - ease(s / 0.12));
      P.share = 0.5;
      P.press = 0.05;
      P.side = beat(s, -0.01, 0, 0.2, 0.5);
      P.valve = beat(s, -0.01, 0, 0.1, 0.4);
      P.lid = 0.7 * beat(s, 0, 0.08, 0.14, 0.42);
      P.key = 9 * 2 * PI * ease(s / 1.1) - 2 * (1 - ease(s / 0.1));
      F.mood = s < 0.4 ? 'shock' : u < 4.35 ? 'stun' : u < SEEN ? 'dazed' : 'haha';
      F.up = u > 4.35 ? -1 : 0;
      F.look = u > 4.35 ? 0.3 : 0;
      F.brow = 0.8;
      // Out falls what he has been chewing all the time.
      const [h, z, n, oa, ob] = cork(s);
      bolt(0.55 * ease(s / 0.4) * (1 - ease((s - 0.9) / 0.4)), h, z, oa, ob, ease(s / 0.03));
      if (s < 0.04) {
        jam(1);
        P.jz += 0.75;
      }
      for (let i = 1; i <= n; i++) cue('clang' + i, u < 5);
      cue('jetB' + floor(s * 30), s < 0.14);
      if (u > SEEN && u < UP) {
        P.rz += 0.07 * sin((u - SEEN) * 26);
        P.gape = 0.3 + 0.1 * abs(sin((u - SEEN) * 26));
      }
      if (u > UP) {
        // Jaw down to the floor, a push under the bent end, up on the lip it goes; a jerk of the head, gone.
        const a = u - UP,
          dn = ease((a - 0.08) / 0.24),
          dig = ease((a - 0.38) / 0.22),
          hook = ease((a - 0.52) / 0.09),
          toss = ease((a - 0.78) / 0.11),
          done = ease((a - 1.16) / 0.18),
          bend = dn * (1 - toss),
          bite = ease((a - 1.08) / 0.06),
          c = clamp01((a - 0.8) / 0.32);
        P.rx = mix(P.rx, 0.08 + 0.06 * dig, bend) - 0.34 * toss * (1 - done);
        P.y = 0.62 * bend + 0.3 * toss * (1 - done);
        P.z += (-0.35 * dn + 1.25 * dig - 0.45 * toss) * (1 - done);
        P.gape = mix(mix(P.gape, 1.15, dn), 1.05, toss) * (1 - bite);
        P.share = mix(0.72, 0.4, toss);
        P.shake = 0.8 * beat(a, 0.38, 0.42, 0.55, 0.62);
        F.up = toss > 0.5 ? 0.8 : -1;
        F.mood = bite < 0.5 ? 'haha' : 'chuckle';
        F.look = 0;
        cue('chindown', dn > 0.95);
        cue('scrape' + floor(dig * 5), dig > 0.05 && dig < 0.95);
        if (bite > 0.6) cue('gulp', true);
        if (hook > 0) {
          P.sk = 1 - hook;
          P.ride = c < 1 ? 1 : 0;
          P.toss = c;
        }
        // Bliss: chewing with his whole head, one gulp.
        const joy = done * (1 - ease((u - 6.6) / 0.15));
        if (done > 0) {
          chew(u - 6.1, joy, 2.2);
          P.rz = 0.07 * sin(u * 14) * joy;
          P.rx -= 0.08 * joy;
        }
        if (u > 6.62) push(u - 6.62);
      }
    }
    if (u < POP) {
      P.gape = JAM + 0.12 * give;
      P.share = 0.4;
      P.cr += askew() + 0.06 * twist;
      jam(give, twist);
      P.jz += creep;
    }
    shift(0, base);
  }

  // ---- second trick: he lobs his bolt at you, forgets where it went, and learns
  function spit(u, t, F, calm) {
    P.cig = 0;
    const OUT = 1.42,
      HIT = 3.05,
      load = beat(u, 0.86, 1.12, 1.34, OUT + 0.04),
      r = u - OUT;
    P.press = 0.15 + 0.85 * load;
    if (u < 0.92) {
      const q = u * 13;
      P.cr = 0.1 * sin(q);
      P.cx = 0.16 * sin(q);
      P.rz = -0.1 * sin(q);
      P.gape = 0.13 + 0.05 * cos(2 * q);
      P.roll = sin(q);
      F.mood = 'smug';
      F.look = 0.8 * sin(q);
      cue('cheek' + (sin(q) > 0 ? 1 : 0), abs(sin(q)) > 0.7);
    }
    if (u < 0.6) suck(u);
    P.rx = -0.3 * load;
    P.y = -0.45 * load;
    P.z = -0.3 * load;
    P.shake = 0.6 * load;
    const open = ease((u - OUT + 0.13) / 0.11);
    if (r <= 0) {
      P.gape = max(P.gape, 0.8 * open);
      P.share = 0.5;
      P.rx -= 0.08 * open;
      P.heat = open;
    }
    if (load > 0.05) {
      F.mood = 'grit';
      F.brow = -1;
      F.glow = load;
      P.cx = 0.1 * sin(t * 70) * load;
    }
    if (r > 0) {
      const blow = ease(r / 0.05),
        kick = blow * (1 - ease((r - 0.24) / 0.26));
      P.rx = mix(P.rx - 0.08, -0.38 * (1 - ease((r - 0.1) / 0.36)) - 0.1 * kick, blow);
      P.heat = max(kick, 1 - blow);
      P.share = 0.5;
      P.y = mix(P.y, 0.3 * kick, blow);
      P.z = mix(P.z, -0.45 * kick, blow);
      P.gape = mix(0.8, 0.95 * kick, blow);
      P.lid = 0.5 * kick;
      P.side = 0;
      for (const i of [0, 1]) P['p' + i] = 0.3 * kick;
      cue('spit', true);
      cue('jetA' + floor(r * 30), r < 0.16);
      F.mood = 'bellow';
      F.glow = kick;
      // Up it goes, and comes down on him.
      const T1 = HIT - OUT,
        w = clamp01(r / T1),
        top = 10;
      if (u < HIT) {
        bolt(
          0,
          mix(2.0, ROOF, w) + top * hop(w),
          mix(2.3, 0.7, w) + 1.7 * hop(w),
          8 * r,
          0.4,
          ease((r + 0.017) / 0.06),
        );
        if (w < 0.34 || w > 0.72) cue('trail' + floor(r * 40), true);
      } else {
        const c = clamp01((u - HIT) / 0.42);
        bolt(
          0.05,
          mix(ROOF, 1.7, c * c) + 2.4 * hop(c) * 0.8,
          mix(0.7, 1.95, ease(c * 1.3)) + 1.2 * hop(c),
          13 + 7 * c,
          0.4,
          1 - ease((c - 0.9) / 0.1),
        );
      }
      if (r > 0.35) {
        // Right? Left? ... up.
        const a = beat(u, 1.8, 1.92, 2.12, 2.22),
          b = beat(u, 2.2, 2.32, 2.5, 2.62),
          c = beat(u, 2.62, 2.78, 3.02, 3.06),
          d = u - HIT,
          h = ease((r - 0.35) / 0.16);
        P.ry = 0.34 * (a - b);
        P.nod = -0.1 * (a + b);
        P.rx = mix(P.rx, 0.1 * (a + b) - 0.26 * c, h);
        P.y = mix(P.y, 0.08 * (a + b) + 0.12 * c, h);
        F.look = a - b;
        F.up = c;
        P.gape = mix(P.gape, 0.24 * c + 0.05 * (a + b), h);
        F.mood = u < 1.95 ? 'smug' : u < 2.62 ? 'idle' : 'shock';
        F.brow = 0.8 * (a + b) + c;
        if (d > 0) {
          const s = beat(d, 0, 0.04, 0.07, 0.26);
          cue('bonk', true);
          P.y = -0.5 * s;
          P.nod = 0.16 * s;
          P.rx = 0.18 * s;
          P.lid = 0.5 * beat(d, 0, 0.06, 0.1, 0.3);
          P.gape = 0.85 * beat(d, 0.12, 0.26, 0.37, 0.42);
          P.share = 0.55;
          P.rx += -0.12 * beat(d, 0.12, 0.26, 0.4, 0.5);
          P.dizzy = beat(d, 0.02, 0.1, 0.5, 0.9);
          F.mood = d < 0.2 ? 'stun' : d < 0.42 ? 'shock' : 'wink';
          if (d > 0.42) {
            cue('bite', true);
            const e = d - 0.42;
            P.y = -0.16 * beat(e, 0, 0.04, 0.06, 0.2);
            P.rz = 0.1 * sin(e * 11) * (1 - ease(e / 0.8));
            P.gape = 0;
            chew(e, beat(e, 0.15, 0.3, 0.6, 0.85), 2);
          }
        }
      }
    }
    if (u > 3.96) push(u - 3.96);
  }

  // ---- two gags while nobody fights: the thing between his teeth, and the perfect ring
  function fidget(u, t, F, calm) {
    P.press = 0.14;
    const A = span(u, 0.3, 1.7, 0.2);
    chew(u, A, 1.6);
    P.rz += 0.07 * sin(u * 5) * A;
    if (A > 0.4) F.mood = 'sleepy';
    // The nut that has been stuck between two side teeth from the start: you see it before he feels it.
    if (u < 2.8) {
      P.stuck = 1;
      P.cy1 = 0;
      P.jr =
        0.1 * sin(u * 5) * A +
        (u > 1.9 ? 0.25 * sin(t * 50) * max(beat(u, 2.0, 2.04, 2.1, 2.2), beat(u, 2.36, 2.4, 2.46, 2.56)) : 0);
    }
    if (u > 1.6 && u < 4.2) {
      // Hm. There is something. Pfft. Pfft. PFFFT.
      const on = span(u, 1.75, 3.2, 0.12),
        jet = [2.0, 2.36, 2.8].map((at, i) => {
          const k = beat(u, at, at + 0.04, at + (i > 1 ? 0.2 : 0.09), at + (i > 1 ? 0.34 : 0.2));
          cue('jet' + i, u > at && u < at + 0.2);
          return k * (i > 1 ? 1 : 0.55);
        }),
        j = max(...jet),
        draw = beat(u, 2.5, 2.68, 2.76, 2.82);
      P.rz = -0.2 * on + 0.1 * j;
      P.x = 0.12 * on;
      P.ry = -0.24 * on + 0.1 * j;
      P.cr = -0.08 * on;
      P.cx = -0.14 * on;
      P.gape = 0.05 * on + 0.05 * j;
      P.shake = 0.5 * j;
      P.press = 0.14 + 0.7 * draw - 0.1 * j;
      P.y = -0.22 * draw + 0.14 * j;
      F.mood = u < 1.98 ? 'stun' : u < 2.98 ? 'grit' : u < 3.3 ? 'shock' : 'smug';
      F.look = u > 1.75 ? 1 : 0;
      F.up = u > 2.9 ? -0.7 : -0.2;
      P.lid = 0.3 * j;
      put(1, 0, 0.28 * draw);
      const [h, k, n] = thrown(u - 2.8, 2.0, 13);
      if (u >= 2.8) {
        P.cx1 = mix(CRUMB[0], 3.7, k);
        P.cy1 = h;
        P.cz1 = mix(CRUMB[2], 3.0, k);
      }
      if (n) cue('tick' + n, u < 3.9);
      // He looks after it, all the way to the floor. Well.
      const see = beat(u, 2.86, 3.0, 3.5, 3.66),
        down = ease((u - 3.0) / 0.3),
        ok = beat(u, 3.52, 3.66, 3.8, 3.98);
      P.ry += 0.42 * see;
      P.rx = 0.2 * down * see - 0.14 * ok;
      P.rz += -0.08 * see;
      P.nod = 0.08 * down * see;
      P.y += 0.1 * ok;
      if (see > 0.4) {
        F.up = 0.6 - 1.6 * down;
        F.look = 1;
        F.mood = 'shock';
      }
    }
    if (u > 4.3) {
      const jolt = beat(u, 4.5, 4.56, 4.6, 4.78) + 1.3 * beat(u, 5.0, 5.06, 5.1, 5.3),
        grow = ease((u - 4.3) / 1.1) * (1 - ease((u - 5.55) / 0.5)),
        o = beat(u, 5.42, 5.56, 5.9, 6.2),
        pr = beat(u, 6.5, 6.8, 7.7, 8.3);
      cue('hic0', u > 4.52 && u < 4.7);
      cue('hic1', u > 5.02 && u < 5.2);
      cue('burp', u > 5.5 && u < 5.7);
      P.press = 0.14 + 0.85 * grow;
      P.y = 0.24 * jolt - 0.15 * o + 0.1 * pr;
      P.lid = 0.5 * jolt;
      P.nod = 0.03 * jolt;
      P.gape = 0.42 * o;
      P.share = 0.45;
      P.rx = 0.07 * grow - 0.16 * jolt * 0.5 + 0.1 * o;
      for (const i of [0, 1]) P['p' + i] = 0.3 * min(1, jolt);
      const f = clamp01((u - 5.5) / 2.3);
      P.ring = f;
      const g = 1 - (1 - f) ** 2;
      P.ringR = mix(0.4, 1.35, g);
      P.ringZ = mix(2.9, 4.0, g);
      P.ringX = -3.5 * ease(f * 1.9) - 0.4 * f;
      P.ringY = mix(2.3, 6.4, f ** 1.2);
      cue('wisp', f > 0.62);
      cue('wisp2', f > 0.76);
      if (f > 0.03 && f < 0.95) F.look = -0.9 * ease(f * 4);
      F.mood = u < 4.5 ? 'idle' : u < 5.42 ? 'shock' : u < 6.0 ? 'yawn' : u < 6.6 ? 'manic' : u < 8.1 ? 'smug' : 'idle';
      F.up = u > 5.9 ? min(1, (u - 5.9) * 1.2) * (1 - ease((u - 7.8) / 0.3)) : u > 4.5 && u < 5.4 ? -0.6 : 0;
      F.brow = 0.6 * grow;
      // His whole head goes after it, round and up. Tap, tap: he did that.
      const go = ease((u - 5.85) / 1.3) * (1 - ease((u - 7.75) / 0.45)),
        high = ease((u - 6.2) / 1.4) * (1 - ease((u - 7.75) / 0.45)),
        q = max(0, sin((u - 6.7) * 11)) * pr;
      P.ry = -0.43 * go;
      P.x = -0.16 * go;
      P.rz = 0.11 * go + 0.03 * q;
      P.rx -= 0.27 * high;
      P.y += 0.1 * high + 0.04 * q;
      P.lid += 0.22 * q;
      if (pr > 0.1) put(1, 0, 0.2 * q, -0.5 * q);
    }
  }

  // His laugh is a wind-up set of teeth: it chatters off with him, he hops back after himself.
  function laugh(p, t, F, calm) {
    const s = p * 2.4,
      on = 1 - ease((s - 1.3) / 0.08) + ease((s - 1.92) / 0.08) * (1 - ease((s - 2.3) / 0.1)),
      q = s * 8.5 * PI,
      c = abs(sin(q)),
      i = floor(s * 8.5) % 2,
      far = ease(s / 1.3),
      back = clamp01((s - 1.56) / 0.32),
      x = 1.45 * far * (1 - ease(back));
    P.gape = 0.42 * c * on;
    P.share = 0.4;
    P.hop = 0.24 * c * on * calm + 0.7 * hop(back);
    P.rx = -0.12 + 0.1 * c * on;
    P.rz = 0.09 * sin(q) * on * calm - 0.16 * beat(s, 1.36, 1.44, 1.5, 1.6);
    P.ry = -0.3 * far * (1 - ease(back));
    P.lid = 0.25 * c * on;
    P.press = 0.3 + 0.3 * c * on;
    P.key = 2 * PI * (6 * min(1, s / 1.3) + 2 * ease((s - 1.92) / 0.38));
    P.nod = -0.05 * c * on;
    both(0, 0, 0, 0);
    const z = 0.35 * far * (1 - ease(back));
    shift(x, z);
    for (const j of [0, 1]) {
      P['w' + j] -= 0.3 * far * (1 - ease(back));
      if (on > 0.5) P['p' + j] = -0.25 * c * (j === i ? 1 : 0.2);
    }
    F.mood = s < 1.3 ? 'haha' : s < 1.9 ? 'shock' : 'chuckle';
    F.up = s < 1.3 ? 0.3 : 0;
    F.look = s > 1.3 && s < 1.9 ? -1 : 0;
    cue('clack' + floor(s * 8.5), on > 0.5);
    cue('back', back >= 1);
  }

  function dizzy(u, t, F, calm) {
    const down = ease(u / 0.22),
      up = ease((u - 1.7) / 0.28),
      w = down * (1 - up),
      r = exp(-u * 1.2),
      q = u * 7.5;
    P.z = -0.9 * w;
    seat(w, P.z, sin(t * 7) * r);
    P.y = 0.5 * hop(clamp01(u / 0.22)) + 0.3 * hop(up);
    // The big head goes round on its hinge, the lower jaw hangs and swings.
    P.share = 0.4;
    P.rx = w * (-0.3 + 0.1 * cos(q) * calm);
    P.rz = w * 0.17 * sin(q) * calm;
    P.gape = 0.36 * w + 0.12 * w * sin(q * 1.3);
    P.cx = 0.2 * w * sin(q - 1);
    P.cr = 0.1 * w * sin(q - 1);
    P.nod = 0.1 * w * cos(q + 1);
    P.lid = 0.3 * beat(u, 0.1, 0.24, 0.3, 0.6) + 0.05 * w * abs(sin(q * 1.5));
    P.valve = 0.25 * w;
    P.dizzy = w;
    P.roll = sin(q);
    F.mood = u < 0.5 ? 'stun' : 'dazed';
    F.look = sin(q) * w;
    F.up = cos(q) * w;
    cue('seat', u > 0.24 && w > 0.5);
  }

  // ---- broken: where jaw and teeth lie
  // The jaw stays where it falls: under him. The teeth end up beside it.
  const JAW = { x: 0.25, z: H[2] + 0.35, yaw: 0.32 },
    TEETH = { to: V(3.9, 0, 2.3), lie: Q().setFromEuler(new T.Euler(PI, 0.5, 0, 'YXZ')) },
    CAPL = { to: V(5.5, 0, -1.2), lie: Q().setFromEuler(new T.Euler(0, 0.5, 0.41)) },
    CAPR = { to: V(-5.3, 0, 1.6), lie: Q().setFromEuler(new T.Euler(0, -0.7, -0.41)) },
    tipped = Q();
  const gone = (jaw = 9, teeth = 9, capL = 9, capR = 9) => {
    P.off = jaw > 0 ? 1 : 0;
    P.cig = 0;
    fling('capL', capL, CAPL.to, CAPL.lie, 12, [0, 1, 0], 1, { quick: 0.55 });
    fling('capR', capR, CAPR.to, CAPR.lie, 14, [0, 1, 0], -1, { quick: 0.55 });
    fling('lower', jaw, null, null, 0, [0, 0, 1], 0, { jaw: true });
    if (teeth > 0 && teeth < 1.2) P.dent = teeth;
    else fling('denture', teeth, TEETH.to, TEETH.lie, 12, [1, 0, 0], 1);
    bolt(-1.6, 0, 5.2, 1.3, 1.9);
  };
  // From the corner of his mouth to the floor in front of him, s seconds after the jaw let go of it.
  const drop = (s) => {
    const [h, k, n] = thrown(s, 2.3, 11);
    P.cig = 1;
    bolt(mix(-2.0, -1.6, k), h, mix(2.9, 5.2, k), 1.3 + 7 * (1 - k), 1.9 * k, ease(s / 0.07));
    if (n) cue('clang' + n, n < 3 && s < 1.34);
  };
  function disarmed(u, t, F, calm) {
    // One cap flies, the jaw hangs down on one side. He shows you that he can still bite. Clack, clack - and the other cap goes, and the jaw with it.
    const BITE = [1.0, 1.5],
      DROP = 1.66,
      OUTT = 4.32,
      PULL = 4.42,
      hit = snap(u, 0.05, 0) * (1 - ease((u - 0.12) / 0.4)),
      m = (P.m = off('capR') && !off('capL') ? -1 : 1),
      sag = (off('capL') || off('capR') ? 1 : snap(u - 0.1, 0.08, 0.35)) * (1 - ease((u - DROP) / 0.16)),
      cl = max(...BITE.map((at) => beat(u, at - 0.24, at - 0.06, at, at + 0.05))),
      sad = ease((u - 6.3) / 0.4);
    {
      const c = [u - 0.02, u - DROP + 0.05];
      if (m < 0) c.reverse();
      gone(u - DROP, u - OUTT, ...c);
    }
    if (u < DROP) {
      P.sk = 0;
      P.cig = 1;
    } else drop(u - DROP);
    P.rz = m * (-0.16 * hit - 0.08 * sag);
    P.x = -0.25 * hit * m;
    P.cr = -0.13 * sag * m;
    P.loose = m * sag;
    P.cy = 0.2 * sag;
    P.y = 0.3 * sag;
    P.lid = 0.6 * hit;
    P.side = hit;
    P.press = 0.4 * (1 - ease(u)) + 0.4 * cl;
    cue('pin', true);
    cue('pin2', u > DROP - 0.05);
    if (u <= DROP) {
      // Crooked bites: the left side swings after the right one.
      const peer = beat(u, 0.3, 0.42, 0.6, 0.72);
      P.gape = 0.75 * cl;
      P.share = 0.45;
      P.cr -= 0.1 * cl * m;
      P.rx = 0.1 * peer - 0.06 * cl;
      P.ry = 0.22 * peer * m;
      P.y += 0.2 * cl;
      for (const [i, at] of BITE.entries()) {
        cue('clap' + i, u > at + 0.04);
        P.y -= 0.18 * beat(u, at, at + 0.04, at + 0.06, at + 0.2);
        P.z += 0.25 * beat(u, at - 0.06, at + 0.03, at + 0.08, at + 0.3);
      }
      F.mood = u < 0.3 ? 'stun' : u < 0.7 ? 'shock' : 'rage';
      F.look = peer * m;
      F.up = -peer;
      F.brow = u < 0.7 ? 0.9 : -1;
    } else {
      // It crashes down askew, he jumps up and back from it. Air. Then he bends down to look; a last small peep. Then: who needs two?
      const look = beat(u, 2.16, 2.34, 2.62, 2.8),
        leap = clamp01((u - DROP - 0.07) / 0.3),
        air = beat(u, DROP + 0.07, DROP + 0.19, 2.14, 2.32),
        home = ease((u - 2.62) / 0.24),
        Z0 = 0.4;
      P.y += 0.66 * air + 0.45 * hop(leap);
      P.rx -= 0.14 * air;
      P.z = -0.8 * ease(leap) * (1 - home);
      for (const i of [0, 1]) {
        put(i, -0.8 * ease(leap), 0.5 * hop(leap), 0.4 * sin(2 * PI * leap));
        if (u > 2.6) step(i, -0.8 - Z0, 0, clamp01((u - 2.6 - 0.1 * i) / 0.16), 0.3);
      }
      cue('jawdrop', u > DROP + 0.16);
      cue('peep', u > 2.3);
      P.lid += 0.35 * beat(u, 2.28, 2.33, 2.4, 2.6);
      P.valve = 0.3 * beat(u, 2.28, 2.33, 2.4, 2.6);
      P.y += 0.3 * look;
      P.rx += 0.34 * look;
      F.mood = u < 1.8 ? 'stun' : u < 2.35 ? 'shock' : u < 2.75 ? 'dazed' : u < 2.95 ? 'angry' : 'rage';
      F.up = -look;
      F.brow = u < 2.7 ? 0.9 : -1;
      // He hammers his upper teeth into his own jaw. Peck! Peck! PECK.
      [
        [3.02, 0.5, 0.17, 0.05],
        [3.42, 0.85, 0.2, 0.07],
      ].forEach(([at, a, lead, hang], i) => {
        const s = u - at,
          up = beat(s, -lead, -hang, -0.02, 0.06),
          dn = beat(s, 0.01, 0.07, 0.11, 0.28);
        P.rx += (-0.3 * up + 0.2 * dn) * a;
        P.y += (0.38 * up - 0.12 * dn) * a;
        P.z += (-0.25 * up + 0.12 * dn) * a;
        cue('peck' + i, s > 0.05);
        if (dn > 0.3) F.mood = i ? 'bellow' : 'grit';
      });
      // The third one gets a run-up: back, back, hang - and he lands with his teeth on his own tusks.
      const back = beat(u, 3.66, 3.92, 4.16, 4.27),
        go = ease((u - 4.17) / 0.14),
        lunge = go * (1 - ease((u - PULL) / 0.16)),
        pull = ease((u - PULL) / 0.14) * (1 - ease((u - 5.5) / 0.35)),
        hang = beat(u, 3.9, 3.96, 4.12, 4.17);
      P.rx += -0.44 * back - 0.07 * lunge;
      P.y += 0.5 * back + 0.42 * lunge + 0.72 * pull;
      P.z += -0.65 * back + 0.95 * lunge - 0.2 * pull;
      P.shake += 0.9 * hang;
      P.lid += 0.25 * hang * abs(sin(t * 40)) + 0.5 * beat(u, OUTT, OUTT + 0.05, OUTT + 0.08, OUTT + 0.3);
      if (u > 3.6) {
        step(0, 0, -0.45, (u - 3.66) / 0.14, 0.25);
        step(1, 0, -0.45, (u - 3.78) / 0.14, 0.25);
        if (u > 4.17) for (const i of [0, 1]) put(i, mix(-0.45, 0.45, go), 0.45 * hop(go), 0.3 * sin(2 * PI * go));
        if (u > 4.46) {
          step(1, 0.45, 0, (u - 4.46) / 0.16, 0.25);
          step(0, 0.45, 0, (u - 4.58) / 0.16, 0.25);
        }
      }
      cue('peck2', u > OUTT);
      if (go > 0.3) F.mood = 'bellow';
      if (back > 0.4) F.up = -0.6;
      // Up he comes without them. There they sit, between his tusks. And off they go.
      if (u > PULL) {
        const at_ = ease((u - 4.54) / 0.12),
          see = ease((u - 4.9) / 0.22) * (1 - ease((u - 5.95) / 0.16));
        F.mood = u < 4.5 ? 'grit' : u < 5.18 ? 'shock' : u < 5.95 ? 'stun' : u < 6.35 ? 'sniff' : 'sleepy';
        if (u > 5.4 && u < 5.95) F.mood = 'shock';
        F.brow = 1;
        F.up = u < 5.95 ? -0.9 : 0;
        F.look = 0.9 * see;
        P.rx += 0.2 * at_ * (1 - ease((u - 5.9) / 0.2));
        P.ry = 0.2 * see + 0.05 * ease((u - 5.95) / 0.16);
        P.rz += -0.07 * see + 0.09 * beat(u, 5.95, 6.1, 6.3, 6.5) - 0.05 * sad;
        P.y += 0.1 * beat(u, 5.95, 6.08, 6.28, 6.4);
        for (let n = 1; n < 3; n++) cue('teeth' + n, u > OUTT + 0.66 + n * 0.2);
      }
      P.y -= 0.24 * sad;
      P.rx += 0.04 * sad;
      P.press = 0.02 + 0.25 * beat(u, 5.95, 6.2, 6.3, 6.5);
      P.valve += 0.3 * beat(u, 6.36, 6.42, 6.55, 6.85);
      P.lid += 0.4 * beat(u, 6.34, 6.38, 6.42, 6.6);
      cue('peep2', u > 6.36);
      // From the first peck on he stands in line with his jaw, as crooked as it lies.
      P.ry += JAW.yaw * home;
      P.x += sin(JAW.yaw) * P.z * home;
      P.z += Z0 * home;
      if (u > 2.6) {
        P.z0 += Z0;
        P.z1 += Z0;
      }
      // The teeth go on without him for a moment.
      P.chat = beat(u, 5.54, 5.58, 5.85, 5.95);
    }
  }

  // A blow really took a cap, or both (kit/burst.js says so in userData.off). One: that side of the jaw hangs, whatever he does. Both: the jaw drops out at once, and there is nothing left to bite with.
  function limp(k, act, t) {
    const l = off('capL'),
      r = off('capR');
    if ((!l && !r) || act === 'helps' || act === 'disarmed' || (k === 'die' && P.dead)) return;
    if (!(l && r)) {
      if (act === 'surrender') return;
      const d = l ? 1 : -1,
        w = snap(lost[l ? 'capL' : 'capR'] + 0.02, 0.08, 0.35);
      P.loose = d * w;
      P.cr -= 0.13 * d * w * P.hk;
      P.cy += 0.2 * w * P.hk;
      P.y += 0.3 * w * (1 - P.sit);
      P.rz -= 0.07 * d * w;
      return;
    }
    const s = min(lost.capL, lost.capR);
    if (act === 'surrender') {
      P.fl = P.fl.map((f) => (f.jaw ? { ...f, t: max(0.001, s) } : f));
      if (s < 1.2) drop(s);
      return;
    }
    const F = P.F,
      w = ease((s - 0.07) / 0.12);
    if (['notice', 'wind', 'strike', 'recover', 'act'].includes(k)) {
      P = Object.assign(fresh(), { F, on: {}, fl: [], t, calm: P.calm });
      P.rx = 0.16 + 0.03 * sin(2.4 * t);
      P.rz = 0.05 * sin(1.2 * t);
      P.lid = 0.12 * max(0, sin(2.4 * t));
      P.press = 0.05;
      F.mood = s < 0.9 ? 'shock' : 'sleepy';
      F.up = -0.9;
      F.look = 0.25 * sin(1.2 * t);
      F.glow = 0;
      F.brow = 0.9;
    }
    P.gape *= 0.25;
    P.y += 0.62 * w * (1 - P.sit);
    P.z -= 0.25 * w;
    P.sk = P.ride = P.jam = 0;
    P.off = 1;
    fling('lower', max(0.001, s), null, null, 0, [0, 0, 1], 0, { jaw: true });
    drop(s);
    cue('jawdrop', s > 0.13);
  }

  // Nothing left to hide behind but his own jaw: he squats down in it, and its two tusks stand before his eyes like two hands.
  function surrender(u, t, F, calm) {
    const down = ease(u / 0.3),
      peek = beat(u, 1.18, 1.4, 1.74, 1.81),
      deep = ease((u - 1.74) / 0.08),
      up = ease((u - 2.95) / 0.75),
      w = down * (1 - up),
      fear = max(
        span(u, 0.38, 0.7, 0.08),
        span(u, 0.9, 1.14, 0.08),
        span(u, 1.88, 2.28, 0.07),
        0.8 * span(u, 2.58, 2.88, 0.07),
      ),
      still = fear * w * calm;
    P.tip = (0.32 + 0.22 * deep) * w + 0.04 * sin((u - 0.04) * 63) * still;
    gone(9, 0);
    fling('denture', u - 0.02, TEETH.to, TEETH.lie, 9, [1, 0, 0], 1, { quick: 0.4 });
    P.crook = 1 - ease((u - 0.04) / 0.24); // he shivers in short bouts, the jaw a moment later; between them he holds his breath
    // He leans until one eye looks through the gap, ducks back at the first movement, deeper and longer than before, and comes up slowly in the end.
    P.z = -0.22 * deep * (1 - up);
    P.y = -1.27 * down - 0.29 * deep * (1 - up) + 0.8 * up + 0.14 * peek * w + 0.03 * sin(u * 5) * w;
    P.rx = -0.1 * w - 0.025 * deep * w - 0.03 * up;
    P.rz = -0.2 * peek * w;
    P.x = 0.12 * peek * w;
    P.rz += 0.036 * sin(u * 63) * still;
    P.y += 0.02 * sin(u * 57) * still;
    P.press = 0.02;
    P.lid = 0.22 * abs(sin(u * 40)) * still;
    F.mood =
      u > 0.2 && u < 1.2
        ? 'sleepy'
        : u > 1.76 && u < 2.9
          ? 'sleepy'
          : u > 2.8 && u < 3.2
            ? 'sleepy'
            : u > 3.6
              ? 'sleepy'
              : 'shock';
    F.brow = 1;
    F.look = peek > 0.4 ? 0.5 * sin((u - 1.28) * 9) : up > 0.7 ? 0.3 * sin(u * 2.2) : 0;
    F.up = up > 0.1 ? 0.4 * (1 - up) - 0.1 : 0;
    cue('fold', u > 0.24);
  }

  // The most dangerous mouth in the valley is now its safest bed: jaw back on its hinge, the tusks are the bedposts.
  function helps(u, t, F, calm) {
    // All of him is the cradle: weight from boot to boot, the hips lead, the jaw follows, his head comes last. `turns` stands still while he holds his breath; after it he starts again smaller, on tiptoe.
    const turns = (u) => {
        if (u < 2.45) return (1.4 * u) / 2.45;
        const k = clamp01((u - 3.85) / 0.95);
        return 1.4 + 0.6 * k * k * (3 - 2 * k) + 0.543 * k * k * (k - 1);
      },
      size = (u) =>
        u < 2.45
          ? 0.72 + 0.28 * ease((u + 0.1) / 1.0)
          : mix(1, mix(0.42, 0.72, ease((u - 4.1) / 0.7)), ease((u - 2.9) / 0.9)),
      sway = (u) => {
        const w = (u + T_HELP) % T_HELP;
        return (size(w) * Math.tanh(1.2 * sin(2 * PI * turns(w)))) / Math.tanh(1.2);
      },
      held = (lag) => (u > 2.45 && u < 3.85 ? 2.45 - lag * (1 - ease((u - 2.45) / 0.05)) : u - lag),
      s = sway(u),
      j = sway(held(0.09)),
      b = sway(held(0.2));
    // The little one jerks. He freezes, bends down to look, lays his head over it like a blanket, breathes out.
    const jerk = beat(u, 2.4, 2.45, 2.48, 2.6),
      again = beat(u, 2.68, 2.73, 2.76, 2.9),
      look = ease((u - 2.6) / 0.24) * (1 - ease((u - 3.75) / 0.4)),
      warm = ease((u - 2.92) / 0.26) * (1 - ease((u - 3.72) / 0.36)),
      full = beat(u, 2.95, 3.25, 3.32, 3.72),
      out = beat(u, 3.3, 3.4, 3.55, 3.78);
    P.off = 0;
    P.cig = 0;
    fling('denture', 9, TEETH.to, TEETH.lie);
    bolt(-2.2, 0, 4.0, 1.3, 1.2);
    P.baby = 1;
    P.cr = 0.1 * j - 0.03 * s;
    P.cx = 0.35 * j;
    P.rz = -0.1 * s;
    P.x = 0.52 * s;
    P.y = 0.12 + 0.08 * (1 - abs(s)) - 0.2 * look + 0.1 * full;
    P.rx = 0.08 + 0.2 * look;
    P.ry = 0.13 * b;
    P.nod = 0.03 * abs(b) + 0.08 * look + 0.24 * warm - 0.05 * full;
    P.gape = 0.8;
    P.share = 0.35;
    P.press = 0.3 + 0.9 * full;
    P.valve = 0.25 * out;
    P.lid = 0.25 * full;
    P.by = 0.2 * jerk + 0.1 * again + 0.02 * sin((u / T_HELP) * 8 * PI) * (1 - look);
    P.br = 0.3 * jerk - 0.22 * again - 0.05 * b;
    for (const i of [0, 1]) {
      const f = ease((-sides[i] * s - 0.18) / 0.6);
      put(i, 0, 0.36 * f * size(u), 0.3 * f);
      cue('tread' + i, f < 0.02 && abs(s) > 0.1);
    }
    F.mood = u < 1.2 ? 'chuckle' : u < 2.46 ? 'sleepy' : u < 3.1 ? 'shock' : u < 3.75 ? 'blink' : 'chuckle';
    F.up = -1;
    F.look = u > 2.46 && u < 3.7 ? 0 : 0.35 * s;
    F.brow = 0.8;
    cue('hush', u > 3.2 && u < 3.4);
  }

  // Too much steam for one toy.
  const LEANT = 0.25;
  function die(now, t, F, calm) {
    // It starts as a shiver and grows: wider stamps, a fatter brick, the jaw forced open in jerks. One stretched picture of quiet. Then.
    const B = 0.86,
      u = min(now, B),
      k = clamp01(u / 0.74),
      s = now - B,
      g = k * k,
      hold = ease((u - 0.74) / 0.05),
      loose = (1 - hold) * calm,
      force = [0.2, 0.42, 0.6].reduce((n, at) => n + snap(u - at, 0.05, 0.3) / 3, 0),
      sway = sin(u * 32);
    P.key = -3 * k;
    P.press = 0.25 + 1.0 * k + 0.2 * hold;
    P.lift = force + 0.6 * hold;
    P.fat = 0.15 * k + 0.6 * force * k + 0.5 * hold;
    P.shake = (0.1 + 3.2 * g) * loose;
    P.gape = 0.03 + 0.42 * force + 0.3 * hold + 0.1 * g * abs(sin(t * 41)) * loose;
    P.share = 0.5;
    P.lid = 0.05 + 0.6 * g * abs(sin(t * 33)) * loose;
    P.valve = 0.2 + 0.8 * k;
    P.side = 0.6 * g;
    P.y = 0.25 * g + 0.4 * hold;
    P.rx = -0.2 * snap(u, 0.05, 0) * (1 - k) - 0.06 * g - 0.14 * hold;
    P.rz = 0.17 * g * sway * loose;
    P.x = 0.22 * g * sway * loose;
    for (const i of [0, 1]) {
      const q = max(0, sin(u * 32 + i * PI)) * loose;
      put(i, 0, (0.05 + 0.75 * g) * q, 0.5 * g * q + 0.5 * hold, sides[i] * 0.35 * g);
    }
    P.crack = ease(k * 1.2 - 0.2);
    P.heat = k;
    F.glow = k;
    F.mood = k < 0.4 ? 'stun' : k < 0.8 ? 'chatter' : 'shock';
    F.brow = 1;
    if (s <= 0) return;
    cue('burst', true);
    P.crack = P.valve = P.side = P.heat = P.shake = 0;
    P.fat *= 1 - ease(s / 0.1);
    F.glow = 0;
    F.mood = 'ko';
    P.dead = min(1, s * 4); // every piece flies from where it was in the last stretched picture
    const e = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ')),
      v = (x, z) => V(x, 0, z);
    // The brick comes down on one lower corner, tips over it, thumps onto his own shin and rocks; there it stays, crooked.
    const td = s - 0.66,
      lean =
        td < 0
          ? 0.85
          : td < 0.17
            ? mix(0.85, LEANT, (td / 0.17) ** 2)
            : LEANT + 0.2 * abs(sin((td - 0.17) * 17)) * exp(-(td - 0.17) * 8);
    fling('upper', s, v(0.3, -1.6), e(0, 0.3, lean), 17, [0.15, 0, 1], 1, { still: 0.86, e: 0.05 });
    cue('thump', td > 0.17);
    fling('roof', s, v(3.4, -2.3), e(0, 0.8, 0), 24, [1, 0, 0], 2);
    fling('denture', s, v(-1.5, 4.6), e(PI, -0.4, 0), 19, [1, 0, 0], 2);
    fling('lower', s, v(-3.6, 1.1), e(0, -0.7, 0), 15, [1, 0, 0.2], 1);
    fling('capL', s, v(4.6, 0.6), e(0, 0.5, 0.41), 19, [0, 1, 0], 2);
    fling('capR', s, v(-3.4, 4.3), e(0, 0.9, -0.41), 17, [0, 1, 0], 2);
    fling('cylL', s, v(3.7, 1.9), e(PI / 2, 1.1, 0), 18, [1, 0, 0], 1);
    fling('cylR', s, v(-3.2, -3.3), e(PI / 2, -0.7, 0), 20, [1, 0, 0], 2);
    fling('footL', s, v(2.0, 2.6), e(0, 0.7, 0), 16, [1, 0, 0], 2);
    fling('footR', s, v(-0.6, 2.4), e(0, 0.3, PI / 2), 19, [1, 0, 0], 1);
    fling('thighL', s, v(2.6, -0.4), e(PI / 2, 0.4, 0), 20, [1, 0, 0], 2);
    fling('thighR', s, v(-4.4, -1.4), e(PI / 2, 2, 0), 15, [1, 0, 0], 2);
    fling('shinL', s, v(4.4, 3.0), e(PI / 2, 2.2, 0), 17, [1, 0, 0], 2);
    fling('shinR', s, v(1.5, -1.6), e(PI / 2, 0.3, 0), 8, [1, 0, 0], 1);
    const [h, f, n] = thrown(s, 2.5, 20);
    bolt(0.7 * f, h, mix(1.7, 6.0, f), 1.3 + 12 * (1 - f), 0.6 * f, ease(s / 0.09));
    for (let i = 1; i < 4; i++) cue('clang' + i, n >= i);
    cue('rain1', s > 0.55);
    cue('rain2', s > 0.75);
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    q = Q(),
    q2 = Q(),
    v = V(),
    w = V(),
    hip = V(),
    knee = V(),
    ankle = V(),
    X = V(),
    Y = V(),
    Z = V(),
    M = new T.Matrix4(),
    N = new T.Matrix4(),
    DOWN = V(0, -1, 0),
    SKY = V(0, 1, 0),
    ONE = V(1, 1, 1),
    hinge = J.lower.position.clone(),
    roofRest = J.roof.position.clone(),
    eye0 = [1, -1].map((s) => V(s * EYE[0], EYE[1], EYE[2]).sub(V(...H))),
    hipAt = sides.map((s) => V(s * HIP[0], HIP[1], HIP[2]).sub(V(...H))),
    hipNow = [V(), V()];
  const SWALLOWED = V(...MOUTH).sub(V(...H)),
    CORNER = V(...CIG).sub(V(...H)),
    LEAN = Q().setFromUnitVectors(V(1, 0, 0), V(0.72, -0.42, -0.5).normalize());
  const HOME = {};
  for (const n in PTS) if (J[n]) HOME[n] = J[n].position.clone();
  // From a joint's own space to that of `all`.
  function inAll(j, out) {
    j.updateMatrix();
    out.copy(j.matrix);
    for (let p = j.parent; p && p !== J.all; p = p.parent) {
      p.updateMatrix();
      out.premultiply(p.matrix);
    }
    return out;
  }
  const axis = V(),
    pa = V(),
    qa = Q(),
    sa = V();
  function flung({ n, t, to, lie, up, spin, turns, still = 0.96, e = 0.36, quick = 0, jaw, pa, qa }) {
    const j = J[n];
    if (jaw) return jawDown(t, pa, qa);
    const h0 = pa.y + lowOf(n, qa);
    let [h, k] = thrown(t, max(0, h0), up, 62, e);
    if (quick) k = 1 - (1 - min(1, t / quick)) ** 3;
    q.copy(qa).slerp(lie, ease(k)); // quick: a blow, fastest at the start q2.setFromAxisAngle(axis.set(...spin).normalize(), turns * 2 * PI * (1 - min(1, k / still)) * (turns ? 1 : 0)); q.premultiply(q2);
    v.set(mix(pa.x, to.x, k), 0, mix(pa.z, to.z, k));
    if (n === 'denture') v.z += 2.6 * min(1, k * 9, t / 0.12) * (1 - k);
    /* out past the tusks, not through the face */ if (n === 'denture' && P.chat) {
      q2.setFromAxisAngle(axis.set(1, 0, 0), 0.16 * abs(sin(P.t * 40)) * P.chat);
      q.multiply(q2);
      v.x += 0.3 * P.chat;
    }
    const flat = lowOf(n, q);
    v.y = h - flat;
    settle(j);
  }
  const settle = (j) => {
    N.compose(v, q, w.set(1, 1, 1));
    if (j.parent !== J.all) N.premultiply(inAll(j.parent, M).invert());
    N.decompose(j.position, j.quaternion, w);
  };
  // The jaw without its hinge: straight down, hard, one bounce over a corner that leaves it askew, a small one. When he squats in it he shoves it straight again (crook 0) and tips it up before his eyes.
  function jawDown(s, pa, qa) {
    const T = 0.13,
      f = clamp01(s / T),
      a = clamp01((s - T) / 0.24),
      b = clamp01((s - T - 0.24) / 0.12),
      k = ease((s - 0.1) / 0.34) * P.crook,
      free = ease(s / T);
    q.setFromEuler(e.set(-P.tip + 0.16 * sin(PI * a), JAW.yaw * k, -0.2 * sin(PI * a) + 0.05 * sin(PI * b), 'YXZ'));
    q2.copy(qa).slerp(q, free);
    q.copy(q2);
    v.set(mix(pa.x, JAW.x * k, free), 0, mix(pa.z, mix(H[2], JAW.z, k), free));
    v.y = max(0, pa.y + lowOf('lower', qa)) * (1 - f * f) + 0.42 * hop(a) + 0.09 * hop(b) - lowOf('lower', q);
    settle(J.lower);
  }
  // The upper teeth after the great peck: stuck between the tusks, a wobble, over the side, a bounce. (After that they lie like any other piece.)
  const qs = Q(),
    qt = Q();
  function denture(t) {
    const j = J.denture,
      a = ease((t - 0.34) / 0.17),
      f = clamp01((t - 0.51) / 0.35),
      g = clamp01((t - 0.86) / 0.2),
      l = clamp01((t - 1.06) / 0.1);
    inAll(j, M).decompose(pa, qa, sa);
    qs.setFromEuler(e.set(0, 0, 0.05 * sin(t * 55) * exp(-t * 9) - 0.42 * a, 'YXZ'));
    qs.premultiply(qt.setFromAxisAngle(SKY, JAW.yaw));
    q.copy(qs).slerp(qt.copy(TEETH.lie), ease((f - 0.35) / 0.65));
    const flat = -lowOf('denture', q);
    v.set(0.4 * a, 0, 2.14 + 0.35 * a - H[2]).applyAxisAngle(SKY, JAW.yaw);
    /* in the jaw, as it lies */ v.set(
      mix(JAW.x + v.x, 3.5, f) + 0.4 * g,
      mix(2.5 + 0.12 * a, flat, f ** 1.5) + 0.4 * hop(g) + 0.08 * hop(l),
      mix(JAW.z + v.z, TEETH.to.z, f) + 0.9 * hop(f),
    );
    v.y = max(v.y, flat);
    const stay = 1 - ease(t / 0.05);
    v.lerp(pa, stay);
    q.slerp(qa, stay);
    N.compose(v, q, w.set(1, 1, 1))
      .premultiply(inAll(j.parent, M).invert())
      .decompose(j.position, j.quaternion, w);
  }
  const babyY = J.baby.position.y;
  function apply() {
    const t = P.t,
      body = J.body,
      wob = P.shake * P.calm,
      on = P.off ? 0 : 1;
    for (const n in HOME) {
      J[n].position.copy(HOME[n]);
      J[n].quaternion.identity();
    }
    J.all.position.y = P.hop;
    J.all.rotation.y = P.turn;
    // Brick and jaw. They never shut further than shut.
    let up = -P.gape * (1 - P.share) + P.nod + G.nod.x,
      lo = P.gape * P.share + G.low.x;
    if (on && lo - up < 0) {
      const c = (up - lo) / 2;
      up -= c;
      lo += c;
    }
    if (!on) lo = 0;
    body.rotation.set(
      P.rx + G.rx.x + 0.016 * wob * sin(t * 97),
      P.ry + 0.014 * wob * sin(t * 71),
      P.rz + G.rz.x + 0.02 * wob * sin(t * 83),
    );
    q.setFromEuler(body.rotation);
    const swell = max(0, P.press - 0.35) * (1 - (P.dead || 0));
    const puff = (k) => 1 + 0.06 * (1 - exp(-k / 0.05));
    J.upper.scale.set(puff(0.04 * swell + 0.06 * P.fat), puff(0.05 * P.fat), puff(0.02 * swell + 0.06 * P.fat)); // cast metal: never more than 6 percent
    const sl = P.loose * (G.loose.x + 0.035 * P.rat * sin(t * 57)),
      roll = P.cr - sl;
    J.lower.position.set(hinge.x + P.cx * 0.35, hinge.y - P.cy - 1.2 * abs(P.loose) * max(-0.1, G.loose.x), hinge.z);
    const jig = 0.006 * wob * sin(t * 91),
      lowest = (pts, j) => {
        let l = 0;
        for (const p of pts) l = min(l, v.copy(p).applyQuaternion(j.quaternion).add(j.position).applyQuaternion(q).y);
        return l;
      },
      jawAt = (a) => {
        J.lower.rotation.set(a, P.cx * 0.25, roll);
        return lowest(PTS.lower, J.lower);
      };
    J.upper.rotation.set(up + jig, 0, 0);
    // The floor holds him up: first the brick (when he sits, all of him rests on it), then the jaw, which opens only as far as the floor lets it and lifts the brick from there on.
    let floor0 = -P.hop - lowest(PTS.brick, J.upper);
    if (on) floor0 = max(floor0, -P.hop - jawAt(min(lo, 0)));
    const y = BODY[1] + P.y + max(-0.1, G.y.x);
    body.position.set(P.x, mix(max(y, floor0 + 0.01), floor0 + max(0, P.y), P.sit), BODY[2] + P.z);
    const fit = () => {
      if (on) {
        const room = -P.hop - body.position.y;
        if (jawAt(lo) < room) {
          let a = min(lo, 0),
            b = lo;
          for (let n = 0; n < 9; n++) {
            const c = (a + b) / 2;
            if (jawAt(c) < room) b = c;
            else a = c;
          }
          jawAt(a);
          up -= min(0.5, (lo - a) * (1 - P.sit));
          lo = a;
          J.upper.rotation.x = up + jig;
        }
      }
      floor0 = max(floor0, -P.hop - lowest(PTS.brick, J.upper));
      body.position.y = max(body.position.y, floor0);
    };
    fit();
    if (!on) J.lower.rotation.set(0, P.cx * 0.25, roll); // the jaw leaves him as crooked as it hung
    // Boots: turned about toe or heel, whichever stays down.
    for (const i of [0, 1]) {
      const foot = J['foot' + 'RL'[i]],
        pitch = P['p' + i];
      foot.rotation.set(pitch, P['w' + i], P['r' + i], 'YXZ');
      let fl = 9;
      for (const p of UNDER) fl = min(fl, v.copy(p).applyQuaternion(foot.quaternion).y);
      const c = pitch > 0 ? SOLE[3] : SOLE[1];
      foot.position
        .set(sides[i] * FOOTX + P['x' + i], P['y' + i] - fl, FOOTZ + P['z' + i])
        .add(v.set(0, 0, c * (1 - cos(pitch))).applyAxisAngle(SKY, P['w' + i]));
    }
    // Legs too short for the wish? A standing boot pulls him down to it, one in the air comes along. The hips sit on the brick.
    const place = () => {
      inAll(J.upper, M);
      for (const i of [0, 1]) hipNow[i].copy(hipAt[i]).applyMatrix4(M);
    };
    place();
    const reach = (i) => {
      ankle
        .set(0, ANKLE, 0)
        .applyQuaternion(J['foot' + 'RL'[i]].quaternion)
        .add(J['foot' + 'RL'[i]].position);
      hip.copy(hipNow[i]);
      return v.subVectors(hip, ankle).length();
    };
    if (P.sit < 0.5)
      for (let n = 0; n < 4; n++)
        for (const i of [0, 1]) {
          const d = reach(i);
          if (d > REACH && P['y' + i] < 0.001) {
            v.multiplyScalar((d - REACH) / d);
            body.position.sub(v);
            place();
          }
        }
    fit();
    place(); // the legs may have pulled him down
    for (const i of [0, 1]) {
      const n = 'RL'[i],
        foot = J['foot' + n];
      let d = reach(i);
      if (d > REACH) {
        v.multiplyScalar((d - REACH) / d);
        foot.position.add(v);
        foot.position.y = max(foot.position.y, 0);
        d = reach(i);
      }
      // Two bones; the knees point back and a little outwards: bowed. When he sits down they go round the outside until they point up.
      d = min(d, THIGH + SHIN - 0.001);
      Y.subVectors(ankle, hip).normalize();
      const a = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d),
        h = sqrt(max(0, THIGH * THIGH - a * a));
      w.set(sides[i] * (0.42 * (1 - P.sit) + 4.8 * P.sit * (1 - P.sit)), P.sit, P.sit - 1).applyAxisAngle(
        SKY,
        0.6 * P.ry,
      );
      v0.copy(w);
      const bend = (k) => {
        w.copy(v0);
        w.y += k;
        w.addScaledVector(Y, -w.dot(Y)).normalize();
        return knee.copy(hip).addScaledVector(Y, a).addScaledVector(w, h).y;
      };
      if (bend(0) < 0.7) {
        let lo = 0,
          hi = 3;
        for (let m = 0; m < 9; m++) {
          const c = (lo + hi) / 2;
          if (bend(c) < 0.7) lo = c;
          else hi = c;
        }
        bend(hi);
      } // never through the floor
      bone(J['thigh' + n], hip, knee);
      bone(J['shin' + n], knee, ankle);
    }
    // Pistons hang between their pegs; without a jaw they dangle.
    J.upper.updateMatrix();
    J.lower.updateMatrix();
    q2.copy(body.quaternion).multiply(J.upper.quaternion);
    const free = V(G.swing2.x * 0.4, -1, G.swing.x).normalize(),
      gone0 = clamp01((P.fl.find((f) => f.n === 'lower')?.t ?? 9) / 0.15),
      up4 = inAll(J.upper, N);
    [
      ['L', 0],
      ['R', 1],
    ].forEach(([n, i]) => {
      const cyl = J['cyl' + n];
      w.copy(eye0[i]).applyMatrix4(J.lower.matrix).applyMatrix4(M.copy(J.upper.matrix).invert()).sub(cyl.position);
      const d = w.length();
      w.normalize();
      if (!on) {
        w.applyQuaternion(q2).lerp(free, gone0).normalize();
        /* too low to hang: the eye rests on the floor in front of him */ const room =
            v.copy(cyl.position).applyMatrix4(up4).y + P.hop,
          a = Math.acos(min(1, max(0.2, (room - 0.32) / (ROD - 0.3)))),
          has = Math.atan2(w.z, -w.y),
          near = min(1, a * 5) * gone0,
          g = mix(has, max(has, a), near);
        w.set(w.x * (1 - near), -cos(g), sin(g))
          .normalize()
          .applyQuaternion(qa.copy(q2).invert());
      }
      cyl.quaternion.setFromUnitVectors(DOWN, w);
      J['rod' + n].position.y = mix(min(0.3, ROD - d), 0.3, on ? 0 : gone0) * (1 - ease(P.dead || 0));
    });
    // Cap, lid, key, light.
    const heat = P.heat * (0.85 + 0.15 * sin(t * 43)),
      pot = max(0, P.press - 0.12),
      rattle = max(0, P.press - 0.55) * P.calm;
    J.roof.position.y =
      roofRest.y + max(0, min(0.34, 0.24 * pot + 0.05 * rattle * sin(t * 61) + G.roof.x)) + 0.1 * P.lift;
    const lid = max(0, P.lid + G.lid.x);
    J.roof.position.y += 0.26 * lid;
    J.roof.rotation.set(
      0.035 * rattle * sin(t * 53) - 0.09 * lid,
      0,
      0.04 * rattle * sin(t * 47 + 1) + 0.06 * lid * sin(t * 27 + 1),
    );
    J.key.rotation.z = clickKey(t, { every: 1.4 }) + P.key;
    const c = (m, k) => m.material.color.setRGB(2.1 * k, 0.62 * k * (0.6 + 0.6 * min(1, k)), 0.03 * k);
    c(L.throat, 0.05 + 0.25 * pot * (P.dead ? 0 : 1) + 0.8 * heat);
    L.cracks.visible = P.crack > 0.02;
    if (L.cracks.visible) c(L.cracks, P.crack * (0.8 + 0.3 * sin(t * 51)));
    for (const f of P.fl) {
      inAll(J[f.n], M).decompose((f.pa = V()), (f.qa = Q()), sa);
    }
    for (const f of P.fl) flung(f);
    if (P.dent > 0) denture(P.dent);
    J.baby.visible = !!P.baby;
    if (P.baby) {
      J.baby.position.y = babyY + P.by;
      J.baby.rotation.set(0.05, 0.12, P.br);
    }
    // The bolt: on his tongue, or out in the world.
    q.setFromEuler(e.set(0.4 * P.roll, 0.25 * P.roll, 0));
    v.set(0.28 * P.roll, 0.03, -0.95 * P.throat).add(SWALLOWED);
    if (P.cig > 0) {
      const c = 1 - P.cig;
      q2.setFromAxisAngle(w.set(1, 0, 0), 0.9 * P.roll).premultiply(LEAN);
      q.slerp(q2, 1 - ease((c - 0.6) / 0.4));
      v0.copy(CORNER).addScaledVector(w.set(1, 0, 0).applyQuaternion(LEAN), 1.3 * min(1, c / 0.6));
      v0.y += 0.05 * P.roll * P.cig;
      v.lerp(v0, 1 - ease((c - 0.6) / 0.4));
    } // along its own length, over the lip
    if (P.jam) {
      const k = P.jam;
      q2.setFromEuler(e.set(PI + 0.8 * P.jr, PI / 2 + 0.6 * P.jr, 0.05, 'YXZ')).premultiply(
        qs.setFromAxisAngle(w.set(1, 0, 0), -0.3),
      );
      q.slerp(q2, k);
      v0.set(0, RIM + 0.72 + 0.12 * P.jy, 2.1 + 0.7 * P.jz).sub(w.set(...H));
      v.set(mix(v.x, v0.x, k), mix(v.y, v0.y, k * k), mix(v.z, v0.z, k));
    } // rolls out over the tongue, up between the tusks, and there it sticks
    if (P.ride) {
      const c = P.toss;
      q.setFromEuler(e.set(0, PI / 2, 0, 'YXZ')).premultiply(
        q2.setFromAxisAngle(w.set(1, 0, 0), -0.25 - 2 * PI * ease(c / 0.8)),
      );
      v.set(0, RIM + 0.3, 2.12)
        .sub(w.set(...H))
        .lerp(SWALLOWED, ease((c - 0.25) / 0.75));
      v.y += 1.7 * hop(c);
      v.z += 0.7 * hop(c);
    }
    N.compose(v, q, ONE);
    inAll(J.lower, M).multiply(N).decompose(pa, qa, sa);
    J.snack.visible = !(P.off && P.sk < 0.5 && !P.fl.length);
    if (P.sk > 0) {
      q.setFromEuler(e.set(P.oa, P.ob, 0, 'YXZ'));
      v.set(P.ox, P.oy - lowOf('snack', q) - P.hop, P.oz);
      pa.lerp(v, P.sk);
      qa.slerp(q, P.sk);
    }
    J.snack.position.copy(pa);
    J.snack.quaternion.copy(qa);
    J.crumb.visible = P.cy1 > -1;
    if (P.stuck) {
      q.setFromEuler(e.set(PI / 2 + P.jr, 0, PI / 2 - 0.35, 'XYZ'));
      q.setFromEuler(e.set(0.2 + P.jr, PI / 2 - 0.3, 0));
      N.compose(v.set(...CRUMB).sub(w.set(...H)), q, w.set(1, 1, 1));
      inAll(J.lower, M).multiply(N).decompose(J.crumb.position, J.crumb.quaternion, sa);
    } else if (J.crumb.visible) {
      J.crumb.rotation.set((PI / 2) * ease((P.cx1 - 1.6) / 2.2), 0, P.cx1 * 5);
      q.setFromEuler(J.crumb.rotation);
      J.crumb.position.set(P.cx1, P.cy1 - lowOf('crumb', q), P.cz1);
    }
    const R = me.ring.mesh;
    me.ring.set(P.ring, P.ringR);
    R.position.set(P.ringX, P.ringY, P.ringZ);
    R.rotation.set(-0.2, -0.3 * ease(P.ring * 2), 0);
    Object.assign(live, { valve: P.valve, side: P.side, dizzy: P.dizzy });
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
  // A bone drawn hanging down from its joint; its pins lie across the plane the leg bends in.
  function bone(j, a, b) {
    j.position.copy(a);
    Y.subVectors(a, b).normalize();
    X.crossVectors(w, Y).normalize();
    if (X.x < 0) X.negate();
    Z.crossVectors(X, Y);
    j.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  }

  // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows joint by joint (gravitydrop/seam.js), so his own fade is off then.
  let downed = false;
  const seam = makeSeam(me, 'upper>body>lower upper>thigh*>shin*>foot*');
  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      id = k + (s.extra?.act ?? ''),
      old = P;
    aim(s);
    for (const n in lost) if (!off(n)) lost[n] = 0;
    limp(k, s.extra?.act, t);
    const easy = (l) => l.every((f) => f.n.startsWith('cap') || (f.jaw && old.off && P.off));
    // What was cut short fades into what comes next; blows and leaps land on their first frame.
    if (id !== wasK || t < wasT || abs((s.move ?? 0) - wasM) > 0.3) {
      downed = seam.next(s, wasK, wasT);
      from =
        !downed &&
        k !== 'ouch' &&
        t >= wasT &&
        t - wasT < 0.12 &&
        easy(old.fl) &&
        easy(P.fl.filter((f) => f.n !== 'denture' || f.t > 0.2 || !old.off))
          ? old
          : null;
      start = t;
      heard = {};
    }
    wasK = id;
    wasT = t;
    wasM = s.move ?? 0;
    const left = from ? 1 - ease((t - start) / 0.12) : 0;
    if (left > 0)
      for (const n in from)
        if (typeof P[n] === 'number' && typeof from[n] === 'number' && !SOLID.has(n)) P[n] = mix(P[n], from[n], left);
    seam.free();
    apply();
    seam.mend(S.time ?? 0);
  }
  const SOLID = new Set([
    't',
    'calm',
    'cy1',
    'cx1',
    'cz1',
    'ring',
    'ringY',
    'ringZ',
    'ringR',
    'ringX',
    'jam',
    'jy',
    'jz',
    'jr',
    'stuck',
    'ride',
    'toss',
    'dent',
    'off',
    'baby',
    'dead',
    'chat',
    'ox',
    'oy',
    'oz',
    'oa',
    'ob',
    'sk',
    'm',
    'hk',
    'crook',
    'throat',
    'loose',
  ]);

  // ---- what is heard and seen the moment something happens
  const emit = (n, o) => me.fx?.emit(n, o),
    at = (n, x, y, z, o = {}) => ({ on: J[n], x, y, z, ...o });
  const dust = (n = 5, r = 0.2, z = 0) => emit('puff', { on: me.root, x: P.x, y: 0.05, z: P.z + z, n, r, speed: 1.6 });
  const toot = (n = 2, r = 0.16, speed = 2.2) => {
    for (const s of [-1, 1])
      emit(
        'puff',
        at('upper', s * 1.72, ROOF - 0.12 - H[1], 0.2, {
          kind: 'steam',
          n: Math.ceil(n / 2),
          r,
          speed,
          dir: [s, 0.7, 0],
        }),
      );
  };
  const bite = (n) => {
    for (const s of [-1, 0, 1])
      emit(
        'sparks',
        at('lower', s * 1.4, -0.1, 3.0 - abs(s) * 0.4, { dir: [s * 1.2, 0.4, 1], n, speed: 6, spread: 0.7 }),
      );
  };
  const ringPuff = (a) => {
    for (const k of [0, 2.1, 4.2])
      emit('puff', {
        on: me.root,
        x: P.ringX + P.ringR * cos(a + k),
        y: P.ringY + P.ringR * sin(a + k),
        z: P.ringZ,
        kind: 'steam',
        n: 1,
        r: 0.2,
        speed: 0.3,
        dir: [0, 1, 0],
      });
  };
  const DO = {
    sniff: () => 0,
    sniff2: () => 0,
    snap: () => {
      bite(16);
      emit('clink', at('lower', 0, 0.1, 3.4, { dir: [0, 0, 1], r: 0.75 }));
      G.nod.v += 5;
      G.low.v += 4;
    },
    land: () => {
      emit('slam', { on: me.root, x: 0, y: 0.02, z: P.z + 0.2, r: 1.5, cracks: true, star: false });
      dust(8, 0.26);
    },
    pop: () => {
      emit('puff', at('lower', 0, 0.1, 2.8, { kind: 'steam', n: 9, r: 0.34, speed: 4, dir: [0, 0.25, 1] }));
      emit('sparks', at('lower', 0, 0.2, 3.1, { dir: [0, 0.6, 1], n: 12, speed: 5 }));
      G.roof.v -= 6;
    },
    seat: () => {
      dust(9, 0.3);
      emit('slam', { on: me.root, x: P.x, y: 0.02, z: P.z - 0.6, r: 1.1, cracks: false, star: false });
      G.lid.v += 5;
      G.nod.v -= 4;
    },
    chindown: () => dust(6, 0.2, 1.4),
    suck: () => {
      G.low.v += 3;
      G.nod.v += 3;
      bite(2);
    },
    gulp: () => {
      toot(3, 0.14);
      G.low.v += 3;
    },
    bite: () => bite(5),
    spit: () => {
      emit('puff', at('lower', 0, 0.5, 3.0, { kind: 'steam', n: 8, r: 0.3, speed: 7, dir: [0, 1.3, 1] }));
      emit('sparks', at('lower', 0, 0.4, 3.2, { dir: [0, 1.4, 1], n: 18, speed: 8, spread: 0.35 }));
      G.nod.v -= 4;
    },
    wisp: () => ringPuff(0.4),
    wisp2: () => ringPuff(2.6),
    snapback: () => {
      bite(4);
      G.nod.v += 3;
      G.low.v += 2;
    },
    bonk: () => {
      emit('clink', at('upper', 0, 3.0, 1.2, { dir: [0, 1, 0.3], r: 0.6 }));
      G.nod.v += 5;
    },
    chin: () => {
      emit('puff', { on: me.root, x: 0, y: 0.05, z: 3, n: 6, r: 0.2, speed: 1.6 });
      G.low.v -= 3;
      G.nod.v -= 3;
    },
    burp: () => {
      G.roof.v += 4;
      G.nod.v -= 2;
    },
    back: () => dust(5),
    fold: () => dust(4, 0.18, 0.8),
    peep: () => toot(2, 0.13, 3),
    peep2: () => toot(2, 0.13, 2),
    clap: () => bite(5),
    hush: () => emit('puff', at('lower', 0, 1.0, 1.0, { kind: 'steam', n: 2, r: 0.16, speed: 0.6, dir: [0, 0.6, 1] })),
    late: () => {
      if (P.loose) {
        emit('sparks', at('lower', 1.7 * P.loose, 0, 2.0, { dir: [P.loose, 0.4, 0.6], n: 7, speed: 4 }));
        G.loose.v += 1.5;
      }
    },
    pin: () => {
      emit('clink', at('upper', 2.1 * P.m, 0, 0, { dir: [P.m, 0.2, 0.4], r: 0.7 }));
      emit('sparks', at('upper', 2.1 * P.m, 0, 0, { dir: [P.m, 0.5, 0], n: 14, speed: 5 }));
      G.nod.v -= 3;
    },
    pin2: () => {
      emit('sparks', at('upper', -2.1 * P.m, 0, 0, { dir: [-P.m, 0.5, 0], n: 14, speed: 5 }));
      G.nod.v -= 2;
    },
    jawdrop: () => {
      dust(9, 0.28, 1);
      G.swing.v += 7;
      G.swing2.v += 4;
    },
    burst: () => {
      emit('blast', at('body', 0, 0.2, 1.4, { r: 1.5, colors: ['red', 'blue', 'yellow', 'brass'] }));
      emit('puff', at('body', 0, 0.2, 1.4, { kind: 'steam', n: 12, r: 0.5, speed: 4 }));
      emit('chips', at('body', 0, 0.2, 1.4, { n: 16, speed: 6, colors: ['red', 'blue', 'yellow'] }));
    },
    thump: () => {
      dust(10, 0.28);
      emit('slam', { on: me.root, x: 0.3, y: 0.02, z: -1.6, r: 1.0, cracks: false, star: false });
    },
    rain1: () => emit('puff', { on: me.root, x: 1.5, y: 0.05, z: 1.5, n: 6, r: 0.2, speed: 1.2 }),
    rain2: () => emit('puff', { on: me.root, x: -2, y: 0.05, z: 1, n: 6, r: 0.2, speed: 1.2 }),
  };
  function hear(n) {
    if (DO[n]) return DO[n]();
    const k = n.replace(/\d+[ab]?$|[ab]$/, ''),
      i = +(n.match(/\d+/)?.[0] ?? 0);
    if (k === 'notch') {
      toot(2 + (i > 3), 0.13 + 0.02 * i, 2.6);
      G.nod.v -= 1.5;
      G.roof.v += 2;
    } else if (k === 'stamp' || k === 'heave') {
      const j = n.at(-1) === '1' ? 1 : 0;
      emit('puff', {
        on: me.root,
        x: sides[j] * FOOTX,
        y: 0.05,
        z: P['z' + j] + FOOTZ + 0.3,
        n: 4,
        r: 0.18,
        speed: 1.3,
      });
    } else if (k === 'tread')
      emit('puff', { on: me.root, x: sides[i] * FOOTX, y: 0.04, z: FOOTZ + 0.3, n: 2, r: 0.12, speed: 0.6 });
    else if (k === 'step') emit('puff', { on: me.root, x: P.x, y: 0.04, z: -0.8, n: 1, r: 0.12, speed: 0.7 });
    else if (k === 'tug') {
      toot(2, 0.14);
      G.nod.v -= 1;
    } else if (k === 'clang') {
      emit('sparks', { on: me.root, x: P.ox, y: 0.05, z: P.oz, n: 7 - i, speed: 2.5 });
    } else if (k === 'trail') {
      emit('sparks', {
        on: me.root,
        x: P.ox,
        y: P.oy,
        z: P.oz,
        dir: [0, i < 30 ? -1 : 1, 0],
        n: 3,
        speed: 1.2,
        spread: 0.25,
        life: 0.5,
      });
      if (i < 22 && i % 2 === 0)
        emit('puff', {
          on: me.root,
          x: P.ox,
          y: P.oy - 0.4,
          z: P.oz,
          kind: 'steam',
          n: 1,
          r: 0.16,
          speed: 0.2,
          dir: [0, -1, 0],
        });
    } else if (k === 'scrape') {
      for (const x of [-1.3, 0, 1.3])
        emit('sparks', { on: me.root, x, y: 0.05, z: P.z + 1.3, dir: [x * 0.3, 0.4, 1], n: 4, speed: 3 });
      if (i === 1) dust(4, 0.18, 1.2);
    } else if (k === 'jetB')
      emit('puff', at('lower', 0, 0.2, 2.9, { kind: 'steam', n: 3, r: 0.26, speed: 11, dir: [0, -0.05, 1] }));
    else if (k === 'jerk') {
      toot(2 + 2 * i, 0.13 + 0.03 * i, 2.5 + i);
      G.roof.v += 2 + i;
      dust(2, 0.12, -1.4);
    } else if (k === 'jetA')
      emit('puff', at('lower', 0, 0.5, 2.8, { kind: 'steam', n: 2, r: 0.2, speed: 8, dir: [0, 1.4, 1] }));
    else if (k === 'tick') emit('sparks', { on: me.root, x: P.cx1, y: 0.05, z: P.cz1, n: 3, speed: 1.5 });
    else if (k === 'jet') {
      emit(
        'puff',
        at('lower', 1.5, 0.05, 2.8, {
          kind: 'steam',
          n: 3 + 3 * i,
          r: 0.12 + 0.06 * i,
          speed: 3 + 1.6 * i,
          dir: [1, 0.05, 0.5],
        }),
      );
    } else if (k === 'hic') {
      G.lid.v += 5;
      G.roof.v += 3;
      toot(1, 0.12);
    } else if (k === 'clack') {
      if (i % 2) emit('sparks', at('lower', i % 4 > 1 ? 0.8 : -0.8, 0.1, 3.3, { dir: [0, 0.6, 1], n: 3, speed: 2.5 }));
    } else if (k === 'peck') {
      emit('sparks', at('upper', 0, -0.7, 2.2, { dir: [0, 0.8, 1], n: 7 + 5 * i, speed: 4 }));
      G.nod.v -= 3;
    } else if (k === 'teeth') emit('sparks', { on: me.root, x: 3.5, y: 0.05, z: 1.7, n: 4, speed: 2 });
    else if (k === 'pant') {
      if (i % 2) toot(1, 0.12);
    }
  }

  // ---- time passes
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    turned = Q(),
    root = V(),
    rootWas = V();
  let seen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1;
      J.upper.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.upper.matrixWorld).divideScalar(size);
      J.body.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        acc.copy(top).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 240);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(top);
      acc.applyQuaternion(turned);
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      const a = P.fl.length > 4 ? acc.set(0, 0, 0) : acc.multiplyScalar(P.calm),
        sat = P.sit > 0.5;
      run(G.rx, dt, P.rx, -a.z * 0.05);
      run(G.rz, dt, P.rz, a.x * 0.05);
      run(G.y, dt, sat ? 0 : P.y, -a.y * 0.04);
      for (const n in lost) if (off(n)) lost[n] += dt;
      run(G.loose, dt, 0, P.loose ? max(-60, min(60, -a.y)) * 0.5 : 0);
      run(G.nod, dt, P.nod - P.gape * (1 - P.share), a.y * 0.05);
      run(G.low, dt, P.gape * P.share * 0.4, -a.y * 0.05);
      run(G.lid, dt, P.lid, -a.y * (P.lid > 0.02 || a.y < -40 ? 0.7 : 0.1));
      if (P.lid + G.lid.x < 0) {
        G.lid.x = -P.lid;
        if (G.lid.v < 0) G.lid.v *= -0.35;
      }
      run(G.roof, dt, 0.24 * max(0, P.press - 0.2), -a.y * 0.12);
      run(G.swing, dt, 0, -a.z * 0.5 - a.y * 0.1);
      run(G.swing2, dt, 0, -a.x * 0.4);
      const b = floor(((S.time ?? 0) + 1.1) / 2.96);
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
  }
  pose(S);
  // `punch(dir, power)`: a blow knocks at everything loose, whatever he is doing. `dir` in his own space.
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 2.4 * z * power;
      G.rz.v -= 2.4 * x * power;
      G.nod.v -= 3 * power;
      G.low.v += 2 * power;
      G.lid.v += 5 * power;
    },
  };
}
