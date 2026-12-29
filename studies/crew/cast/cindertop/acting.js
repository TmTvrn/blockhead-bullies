// How Cinder Top moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// He is a real top: he stands on two boots or on one point, his axis leans and goes round, and how far he can fall over is found from what touches the floor first.
import * as T from 'three';
import { makeSeam } from '../gravitydrop/seam.js';
import { ease, clamp01, mix, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clickKey } from '../../../bullies-v2/kit/hardware.js';
import { weld } from '../../kit/weld.js';
import { MID, HIP, ANKLE, REACH, OUT, FOOTX, SOLE, RIM, PIN, BLADES, CORD, STEP, ROPE, KID_SIZE } from './model.js';
import { look as danceAt, LOOP, FALL, TOPPLE, ROLL, STILL, FULL, limpAt, LIMP } from './motion.js';
const { exp, floor, hypot, sqrt, atan2, acos } = Math,
  U = 1 / SCALE,
  TAU = 2 * PI,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion();
const WALK = 1.15 * U,
  STAND = 0.56,
  PACE = 1.25,
  THIRD = TAU / 3;
export const CARD = {
  name: 'Cinder Top',
  line: 'A star dancer, offended by silence: his face never spins, his skirt never stops, and every fall was meant to be part of it.',
  weapon: 'Pirouette: winds up his skirt, throws out three curved blades and whirls round you on one steel point.',
  tool: 'After each dance he topples and lies there posing. Punch out a blade pin, then the brass buckle on top: the skirt flies off in two halves, and a top without a flywheel falls over.',
  helps:
    'He is a rope winder: he turns slowly on his point and lays a tangled rope round his skirt for a little one. He gives it back as a perfect ring; one tug, and it is a heap again.',
  pace: 1.15,
  size: [1.75, 3.0, 9.2],
};
const T_WIND = 2.1,
  T_REC = 6.4,
  T_WALTZ = 5.0,
  T_DIS = 7.6,
  T_SUR = 4,
  T_HELP = 10.5,
  T_FID = 8.8,
  T_DIE = 2.95,
  T_GASP = 1.1;
export const REEL = {
  'Pirouette!': [
    ['notice', 0.7],
    ['wind', T_WIND],
    ['strike', LOOP],
    ['recover', T_REC],
  ],
  'Waltz!': [
    ['notice', 0.45],
    ['act', T_WALTZ, { extra: { act: 'waltz' } }],
  ],
  Walk: [['idle', 3.2, { move: 1 }]],
  Fidget: [['act', T_FID, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', 2.4]],
  Gasp: [['gasp', T_GASP]],
  Panic: [['panic', 1.4]],
  Punched: [['ouch', 0.5, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: [['act', T_DIS, { extra: { act: 'disarmed' }, hit: 1 }]],
  Surrender: [['act', T_SUR, { extra: { act: 'surrender' } }]],
  Helps: [['act', T_HELP, { extra: { act: 'helps' } }]],
  'Knocked out': [['die', T_DIE, { hit: 1 }]],
};
export const SOLES = ['footL', 'footR'];
const UNDER = (([w, back, mid, tip]) => [
  [-w, back],
  [w, back],
  [w, mid],
  [-w, mid],
  [w * 0.7, tip],
  [-w * 0.7, tip],
])(SOLE).map(([x, z]) => V(x, 0, z));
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
const KA = -0.7,
  KID = V(4.15 * sin(KA), 0, 4.15 * cos(KA)),
  HEAP = V(-1.0, 0, 4.75),
  LAID = RIM + CORD,
  REACHES = 34; // where the little one stands and where his rope waits; pieces of rope in the air between skirt and heap

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { spin: 0, dizzy: 0 }),
    L = me.lights;
  const foot0 = (i) => ({
    ['x' + i]: 0,
    ['y' + i]: 0,
    ['z' + i]: 0,
    ['p' + i]: 0,
    ['w' + i]: sides[i] * 0.3,
    ['a' + i]: 0,
    ['ax' + i]: sides[i] * 0.98,
    ['ay' + i]: 1.77,
    ['az' + i]: 0,
    ['qx' + i]: 0,
    ['qy' + i]: 0,
    ['qz' + i]: 0,
    ['qw' + i]: 1,
  });
  const fresh = () => ({
    x: 0,
    z: 0,
    y: 0,
    dy: 0,
    lx: 0,
    lz: 0,
    yaw: 0,
    tip: 0,
    ext: 0,
    flat: 0,
    spin: 0,
    w: 0,
    tx: 0,
    tz: 0,
    drop: 0,
    open: 1,
    oA: 0,
    oB: 0,
    oC: 0,
    hy: 0,
    nod: 0,
    roll: 0,
    bx: 0,
    bz: 0,
    key: 0,
    shake: 0,
    dizzy: 0,
    crack: 0,
    sad: 0,
    gap: 0,
    ...foot0(0),
    ...foot0(1),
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
    rest = 0;
  const G = {
    lx: spring(9, 0.24, 0.22, 0.14),
    lz: spring(9, 0.24, 0.22, 0.14),
    y: spring(17, 0.3, 0.2, 0.12),
    tx: spring(13, 0.14, 0.35, 0.09),
    tz: spring(13, 0.14, 0.35, 0.09),
    drop: spring(24, 0.16, 0, 0.09),
    spin: spring(11, 0.2, 0.1, 0.35),
    A: spring(15, 0.12, 0, 0.3),
    B: spring(17, 0.12, 0, 0.3),
    C: spring(13, 0.12, 0, 0.3),
    key: spring(20, 0.1, 0, 0.6),
  };

  // ---- corners of each piece, for floors and falls: the outermost points in 386 directions
  const dirs = [];
  for (let x = -4; x < 5; x++)
    for (let y = -4; y < 5; y++)
      for (let z = -4; z < 5; z++) if (max(abs(x), abs(y), abs(z)) === 4) dirs.push(V(x, y, z).normalize());
  me.root.updateMatrixWorld(true);
  const corners = (root, more = []) => {
    const best = dirs.map(() => [-1e9, null]),
      known = new Set(),
      back = J[root].matrixWorld.clone().invert(),
      M = new T.Matrix4(),
      v = V(),
      seen = new Map();
    for (const n of [root, ...more])
      for (const m of J[n].children) {
        if (!m.isMesh || m.name === 'cracks' || m.name === 'face' || /^rope/.test(m.name)) continue;
        M.multiplyMatrices(back, m.matrixWorld);
        const A = m.geometry.attributes.position;
        for (let i = 0; i < A.count; i++) {
          v.fromBufferAttribute(A, i).applyMatrix4(M);
          const id = `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
          if (known.has(id)) continue;
          known.add(id);
          dirs.forEach((d, k) => {
            const s = d.dot(v);
            if (s > best[k][0]) best[k] = [s, v.clone()];
          });
        }
      }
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
  const PTS = Object.fromEntries(
      [
        ['head'],
        ['body'],
        ['halfL'],
        ['halfR'],
        ['buckle'],
        ['point'],
        ['bladeA'],
        ['bladeB'],
        ['bladeC'],
        ['legL'],
        ['legR'],
        ['footL'],
        ['footR'],
        ['kid'],
      ].map(([n]) => [n, corners(n)]),
    ),
    SHELL = { halfL: corners('halfL', ['buckle']), halfR: PTS.halfR },
    WITH = { halfL: corners('halfL', ['bladeC']), halfR: corners('halfR', ['bladeB']) };
  for (let i = 0; i < 12; i++) PTS.head.push(V(0.86 * cos((i * PI) / 6), 4.05, 0.86 * sin((i * PI) / 6)));
  for (const e of sides) for (const d of dirs) PTS.body.push(V(e * HIP[0], HIP[1] - MID, 0).addScaledVector(d, 0.52));
  PTS.kid = corners('kid', ['kidL', 'kidR']);
  const REST = {},
    HOME = {};
  for (const n in PTS) {
    const o = V();
    for (let j = J[n]; j && j !== J.all; j = j.parent) o.add(j.position);
    REST[n] = o;
  }
  for (const n of ['body', 'head', 'skirt', ...Object.keys(PTS)]) HOME[n] = J[n].position.clone();
  const v0 = V(),
    lowOf = (n, q, pts = PTS[n]) => {
      let y = 1e9;
      for (const p of pts) y = min(y, v0.copy(p).applyQuaternion(q).y);
      return y;
    };

  // ---- what he has lost. Blades hang on their half; the heavy side is where the others still are.
  const off = (n) => !!J[n].userData.off,
    HALFOF = { A: 'halfL', C: 'halfL', B: 'halfR' },
    wasOff = {};
  let lastLost = null;
  const noBlade = (k) =>
      off('blade' + k) || off(HALFOF[k]) || P.fl.some((f) => f.n === 'blade' + k || f.n === HALFOF[k]),
    left = () => Object.keys(BLADES).filter((k) => !noBlade(k));
  const heavy = { size: 0, way: 0 },
    weigh = () => {
      const l = left();
      let x = 0,
        z = 0;
      for (const k of l) {
        x += sin(BLADES[k]);
        z += cos(BLADES[k]);
      }
      heavy.size = l.length === 2 ? 0.045 : l.length === 1 ? 0.07 : 0;
      heavy.way = atan2(x, z);
      return heavy;
    };
  const lame = (k) => {
    if (weigh().size) lean(heavy.size * k, P.spin + heavy.way);
  }; // goes round with the skirt

  // ---- wishes
  const put = (i, x, z, y = 0, pitch = 0, yaw = sides[i] * 0.3) => {
    P['x' + i] = x;
    P['z' + i] = z;
    P['y' + i] = max(0, y);
    P['p' + i] = pitch;
    P['w' + i] = yaw;
  };
  // First position: heels together, toes out.
  const first = (k = 1) => {
    for (const i of [0, 1]) {
      P['x' + i] = mix(P['x' + i], -sides[i] * 0.23, k);
      P['w' + i] = mix(P['w' + i], sides[i] * 0.5, k);
    }
  };
  // A boot in the air: its ankle in the space of his body (rest coordinates) and how it is turned. k = how much of it.
  const qa = Q(),
    qb = Q(),
    m0 = new T.Matrix4(),
    X = V(),
    Y = V(),
    Z = V(),
    SKYWARD = V(0, 1, 0);
  const air = (i, k, x, y, z, q) => {
    const a = P['a' + i],
      u = a > 0 ? k : 1;
    for (const [n, v] of [
      ['ax', x],
      ['ay', y],
      ['az', z],
      ['qx', q.x],
      ['qy', q.y],
      ['qz', q.z],
      ['qw', q.w],
    ])
      P[n + i] = mix(P[n + i], v, u);
    P['a' + i] = a + (1 - a) * clamp01(k);
  };
  const tuck = (k, only) => {
    for (const i of [0, 1])
      if (only === undefined || only === i)
        air(i, k, sides[i] * 0.98, 1.79, -0.08, qa.setFromAxisAngle(Y.set(0, 1, 0), sides[i] * 0.12));
  };
  // A leg stretched out: way = where to (0 front, PI/2 out to its own side), up = angle from hanging down, point = how far the toe is pointed.
  const kick = (i, k, way, up, long = 1.7, point = 0.8) => {
    const a = way * sides[i],
      dir = v0.set(sin(up) * sin(a), -cos(up), sin(up) * cos(a)).clone();
    Y.copy(dir).negate();
    Z.set(0, sin(up) * cos(a), 1 - (1 - cos(up)) * cos(a));
    Z.addScaledVector(Y, -Z.dot(Y)).normalize();
    X.crossVectors(Y, Z);
    qa.setFromRotationMatrix(m0.makeBasis(X, Y, Z)).multiply(qb.setFromAxisAngle(X.set(1, 0, 0), point));
    air(i, k, sides[i] * HIP[0] + dir.x * long, HIP[1] + dir.y * long, dir.z * long, qa);
  };
  const cue = (name, when) => {
    if (when) P.on[name] = true;
  };
  const fling = (n, t, to, lie, up = 14, turnAxis = [1, 0, 0], turns = 1, w = false) => {
    if (t > 0) P.fl.push({ n, t, to, lie, up, spin: turnAxis, turns, w });
  };
  const lean = (size, way) => {
    P.lx += size * sin(way);
    P.lz += size * cos(way);
  };
  // Up on the point: clack, boots off the floor. k 0..1
  const rise = (k) => {
    P.ext = ease(k / 0.35);
    P.tip = ease((k - 0.25) / 0.2);
    tuck(ease((k - 0.35) / 0.6));
  };

  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * WALK,
      a = min(0.75, (v * STAND) / PACE / 2),
      up = min(1, m * 1.4);
    // Down a stage. The toe goes first, reaches, points and takes the floor; then the hip drops over it, the cube leans the other way with its chin up, and the skirt swings on by one blade and too far.
    for (const i of [0, 1]) {
      const u = (((t * PACE + i / 2) % 1) + 1) % 1,
        x = -sides[i] * 0.42 * up,
        w = sides[i] * mix(0.5, 0.22, up);
      P['a' + i] = 0;
      if (u < STAND) {
        const s = u / STAND;
        put(i, x, a * (1 - 2 * s), 0, up * (0.78 * (1 - ease(s / 0.3)) + 0.12 + 0.62 * ease((s - 0.6) / 0.4)), w);
      } else {
        const s = (u - STAND) / (1 - STAND),
          k = ease(s / 0.72),
          out = 0.24 * up * sin(PI * clamp01((s - 0.3) / 0.7));
        put(
          i,
          x + sides[i] * 0.3 * up * sin(PI * s),
          mix(-a, a, k) + out,
          0.62 * up * sin(PI * s ** 0.8),
          up * mix(0.74, 0.78, s) - 0.5 * up * sin(PI * clamp01(s / 0.55)),
          w,
        );
      }
    }
    // q: 0 when the boot of side 0 lands, PI when the other does.
    const n = floor(t * PACE * 2),
      f = t * PACE * 2 - n,
      on = ((n % 2) + 2) % 2 ? 1 : 0,
      was = 1 - on,
      side = mix(sides[was], sides[on], ease(f / 0.4)),
      dip = beat(f, 0, 0.26, 0.4, 0.85);
    P.dy += up * (0.2 - 0.34 * dip);
    P.x += 0.2 * up * side;
    P.lx += 0.15 * up * side;
    P.lz += up * (-0.13 - 0.05 * dip + 0.09 * beat(f, 0.55, 0.85, 0.9, 1));
    P.tx -= 0.075 * up * side;
    P.hy = -0.16 * up * side;
    P.roll = 0.035 * up * side;
    P.key = 0.5 * up * side;
    const go = clamp01((f - 0.02) / 0.5),
      swing = go < 1 ? 1 - (1 - go) ** 3 : 1,
      past = 0.3 * sin(PI * clamp01((f - 0.1) / 0.62));
    P.spin = up * (((((n % 3) + 3) % 3) + swing) * THIRD + past);
    P.open = 1 - 0.55 * up * beat(f, 0.66, 0.9, 0.96, 1) - 0.55 * up * (1 - ease(f / 0.2));
    P.F.up = 0.3;
    P.F.brow = -0.2;
    if (up > 0.5) {
      P.F.mood = dip > 0.75 ? 'sleepy' : 'smug';
      cue('tap' + on, true);
    }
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
    // Chin high, heels together, the skirt breathing.
    if (k === 'idle' || k === 'notice') {
      const w = 1 - min(1, m * 2);
      first();
      P.dy = 0.035 * sin(2.2 * t) * w;
      P.lz = -0.05 * w;
      P.lx = 0.035 * sin(1.1 * t) * w;
      P.spin = 0.16 * sin(1.1 * t + 0.6) * w;
      P.open = 1 - (0.12 + 0.12 * sin(2.2 * t + 1)) * w;
      P.tx = 0.03 * sin(1.1 * t + 2) * w;
      P.tz = 0.03 * w + 0.02 * sin(2.2 * t) * w;
      P.hy = 0.06 * sin(0.7 * t) * w;
    }
    if (k === 'idle') walk(t, m);
    if (k === 'notice') {
      const s = p * 0.7,
        up = beat(s, 0.05, 0.2, 0.42, 0.62),
        c = beat(s, 0.36, 0.42, 0.44, 0.52);
      P.dy += 0.14 * up - 0.1 * c;
      P.lz -= 0.09 * up;
      P.hy = 0.5 * beat(s, 0, 0.12, 0.2, 0.34);
      for (const i of [0, 1]) {
        P['p' + i] = 0.4 * up;
      }
      P.open = mix(P.open, 0.2, up);
      F.mood = s < 0.26 ? 'smug' : 'angry';
      F.look = s < 0.24 ? 0.8 : 0;
      F.brow = -0.7 * p;
      cue('click', s > 0.46);
    } else if (k === 'wind') wind(p * T_WIND, t, F, calm);
    else if (k === 'strike') pirouette(p * LOOP, t, F, calm);
    else if (k === 'recover') pirouette(LOOP + p * T_REC, t, F, calm);
    else if (k === 'laugh') laugh(p * 2.4, t, F, calm);
    else if (k === 'gasp') {
      // Up on his point as on a chair, boots off the floor.
      const s = p * T_GASP,
        go = clamp01((s - 0.42) / 0.22),
        tip = go * go,
        caught = ease((s - 0.63) / 0.05),
        sink = beat(s, 0.64, 0.72, 0.76, 0.92),
        push = ease((s - 0.77) / 0.2),
        over = beat(s, 0.86, 0.96, 0.97, 1.08),
        d = ease(s / 0.07) * (1 - ease((s - 0.77) / 0.17)),
        r = exp(-max(0, s - 0.07) * 7) * cos(max(0, s - 0.07) * 30) * (s > 0.07 ? 1 : 0),
        q = s * 75,
        scared = 1 - ease((s - 0.72) / 0.12);
      P.ext = ease(s / 0.07) * (1 + 0.24 * r) * (1 - 0.2 * sink) * (1 - ease((s - 0.78) / 0.15));
      P.tip = ease(s / 0.05) * (1 - push);
      P.y = 0.95 * hop(clamp01(s / 0.24));
      first(1);
      // Boots shiver under the skirt; then the point begins to tip over, one boot goes out for the floor and catches him: he hangs there on a short leg, then pushes himself up and brings the boot home.
      for (const i of [0, 1]) {
        const j = calm * (0.1 * sin(q + i * 2.1)) * ease((s - 0.1) / 0.06) * (1 - tip),
          low = i ? tip : 0.35 * tip;
        qa.setFromEuler(new T.Euler(1.6 * j + 0.2 * low * (1 - i), sides[i] * (0.12 + j), i ? 0.33 * low : 0, 'YXZ'));
        air(
          i,
          ease(s / 0.07),
          sides[i] * (0.98 + 0.42 * low),
          1.72 + 0.6 * j - (i ? 0.5 : 0.75) * low,
          -0.08 + 0.7 * j,
          qa,
        );
      }
      const step = clamp01((s - 0.86) / 0.18);
      if (caught > 0) {
        P.x1 = mix(0.72, -0.23, ease(step));
        P.y1 = 0.3 * sin(PI * step);
        P.p1 = 0.3 * sin(PI * step);
      }
      P.a1 *= 1 - caught;
      P.a0 *= 1 - ease((s - 0.77) / 0.15);
      P.open = mix(1, 0.02, ease(s / 0.06)) + 0.12 * abs(sin(q * 0.5)) * d * scared + 0.9 * max(tip, push) - 0.5 * sink;
      P.lx = 0.33 * tip * (1 - push) - 0.075 * over;
      P.dy = 0.08 * over - 0.1 * beat(s, 0.96, 1.03, 1.04, 1.1);
      P.lz = -0.14 * beat(s, 0.02, 0.1, 0.3, 0.5) - 0.05 * tip;
      P.shake = 1.6 * d * scared;
      P.drop = 0.1 * d;
      P.key = -2.6 * ease(s / 0.06) * (1 - ease((s - 0.7) / 0.2)) + 0.8 * r + 0.9 * sink;
      P.bz = -0.12 * beat(s, 0, 0.06, 0.12, 0.34);
      P.roll = 0.09 * beat(s, 0.65, 0.72, 0.78, 0.92);
      P.hy = 0.04 * sin(q) * d * scared + 0.35 * tip * (1 - push);
      F.mood = s < 0.8 ? 'shock' : 'idle';
      F.brow = 0.9 * (1 - push);
      F.look = tip > 0.12 && s < 0.86 ? 1 : 0;
      F.up = tip > 0.12 && s < 0.86 ? -0.8 : 0;
      cue('clack', s > 0.2);
      cue('caught', s > 0.65);
      cue('home', s > 1.03);
    } else if (k === 'panic') {
      // He runs for his life, and has forgotten to pull in his point.
      const s = p * 1.4,
        d = ease(s / 0.12),
        q = t * 24;
      P.ext = d;
      P.tip = ease(s / 0.08);
      for (const i of [0, 1]) {
        const u = sin(q + i * PI);
        kick(i, d, 0, 0.75 * u * calm, 1.08 - 0.3 * max(0, cos(q + i * PI)), 0.2);
      }
      lean(0.16 * d, 0.5 * sin(s * 8));
      P.lx += 0.1 * sin(q) * calm;
      P.spin = -0.5 * sin(q) * calm;
      P.open = 0.5 + 0.5 * sin(q * 0.5);
      P.hy = 0.55 * sin(s * 9);
      P.key = 3 * s;
      F.mood = 'shock';
      F.look = sin(s * 9);
      F.brow = 1;
      cue('clack', s > 0.05);
    } else if (k === 'ouch') {
      const s = p * 0.5,
        r = snap(s, 0.045, 0) * (1 - ease((s - 0.15) / 0.2)),
        a = extra.from ?? 0,
        e = sin(a) >= 0 ? 1 : -1,
        back = beat(s, 0.26, 0.37, 0.4, 0.5),
        i = e > 0 ? 1 : 0,
        whip = clamp01(s / 0.34);
      // The cube is knocked back on its collar, the skirt whipped round by one blade, one boot thrown up; then he falls forward into his own balance.
      P.bz = -0.24 * r + 0.1 * back;
      P.bx = -0.08 * r * e;
      P.nod = -0.1 * r + 0.03 * back;
      P.roll = 0.08 * r * e;
      P.lz = -0.36 * r + 0.24 * back;
      P.lx = -0.24 * r * e + 0.06 * back * e;
      P.spin = -e * (THIRD * (1 - (1 - whip) ** 2.6) + 0.2 * back);
      P.w = whip < 0.8 ? -e * 22 : 0;
      P.open = 1.1 - 0.5 * back;
      P.hy = -0.4 * r * e;
      P.tz = 0.07 * r;
      P.dy = -0.2 * r - 0.25 * back;
      first();
      P['p' + (1 - i)] = -0.35 * r + 0.35 * back;
      P['y' + i] = 0.85 * sin(PI * clamp01(s / 0.36)) ** 0.8;
      P['p' + i] = -0.75 * r;
      P['z' + i] = 0.3 * r;
      P['x' + i] += sides[i] * 0.5 * r;
      P.key = -2 * r;
      F.mood = s < 0.28 ? 'stun' : 'dazed';
      F.brow = 0.6;
      cue('stamp' + i, s > 0.36);
    } else if (k === 'stun') dizzy(p * 2, t, F, calm);
    else if (k === 'sleep') {
      const b = 0.5 + 0.5 * sin(t * 1.6);
      first();
      P.dy = -0.8 - 0.1 * b;
      P.lz = 0.16 + 0.05 * b;
      P.open = 0.1 + 0.15 * b;
      P.nod = 0.03;
      F.mood = 'sleepy';
    } else if (k === 'fume') {
      const s = p * 3,
        i = floor(s),
        q = s - i;
      first();
      P.y = 0;
      if (p < 1) {
        P['y' + (i % 2)] = 0.5 * sin(PI * min(1, q * 1.3));
        P['p' + (i % 2)] = 0;
      }
      P.lx = 0.08 * (i % 2 ? 1 : -1) * sin(PI * q);
      P.spin = -THIRD * (min(i, 3) + (p < 1 ? ease(q * 2) : 0));
      P.open = 1 - 0.7 * sin(PI * q);
      P.lz = -0.12;
      F.mood = 'rage';
      cue('stamp' + i, q > 0.75);
    } else if (k === 'held' || k === 'thrown') {
      P.y = 0.5;
      for (const i of [0, 1]) kick(i, 1, 0.3, 0.6 * sin(t * 15 + i * PI), 1.4, 0.3);
      P.spin = t * 3;
      P.lx = 0.1 * sin(t * 7);
      if (k === 'thrown') P.yaw = p * 6;
      F.mood = 'shock';
    } else if (k === 'die') die(p * T_DIE, t, F, calm);
    else if (k === 'act')
      (({ waltz, fidget, disarmed, surrender, helps })[extra.act] ?? (() => {}))(
        p * ({ waltz: T_WALTZ, fidget: T_FID, disarmed: T_DIS, surrender: T_SUR, helps: T_HELP }[extra.act] ?? 1),
        t,
        F,
        calm,
      );
    else if (k === 'idle' && extra.calm && m < 0.01) {
      const u = (t % 17) - 7;
      if (u > 0 && u < T_FID) {
        Object.assign(P, fresh());
        fidget(u, t, F, calm);
      }
    }
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle') {
      P.lz -= 0.16 * clamp01(flash);
      P.open -= 0.4 * clamp01(flash);
    }
  }

  // ---- Pirouette!  A curtsy, up on the point, four clicks backwards, and one long breath.
  const NOTCH = [0.92, 1.1, 1.26, 1.4],
    CREEP = 0.34,
    BACKWARD = -0.62 * NOTCH.length - CREEP;
  function wind(u, t, F, calm) {
    const down = beat(u, 0, 0.26, 0.46, 0.64),
      up = clamp01((u - 0.56) / 0.4),
      hang = ease((u - 1.5) / 0.12),
      full = clamp01((u - 1.5) / 0.6),
      gone = ease((u - 0.5) / 0.14);
    let a = 0,
      jolt = 0;
    NOTCH.forEach((at, i) => {
      a += snap(u - at, 0.07, 0.2);
      jolt += beat(u, at - 0.05, at + 0.02, at + 0.05, at + 0.15) * (i % 2 ? 1 : -1);
      cue('notch' + i, u > at);
    });
    first();
    P.x += 0.34 * down;
    /* the left boot stands still, he goes over it */ P.x0 = mix(P.x0, 0.1, down);
    P.z0 = -0.85 * down;
    P.p0 = 0.6 * down;
    P.y0 = 0.25 * sin(PI * clamp01(u / 0.26)) + 0.28 * sin(PI * clamp01((u - 0.45) / 0.36));
    P.dy = -0.62 * down;
    P.lz = 0.3 * down * (1 - gone * 0.4);
    P.lx = 0.12 * down;
    P.open = mix(1, 0.25, beat(u, 0, 0.12, 0.14, 0.44));
    P.spin = 0.5 * down;
    F.up = 0.8 * down;
    rise(up);
    cue('clack', up > 0.35);
    P.spin += -0.62 * a;
    P.open = min(P.open, 1 - 0.95 * ease((u - 0.82) / 0.5));
    P.hy = 0.1 * abs(jolt) + ((0.13 * a) / 4) * (1 - hang) + 0.0;
    P.lx += 0.075 * jolt;
    P.lz += -0.05 * abs(jolt) + 0.07 * hang;
    P.key = 1.5 * a;
    P.shake = hang * calm * (0.7 + 4 * full * full);
    P.spin -= CREEP * (full - 0.05 * hang * sin(u * 38) * full);
    P.key -= 0.8 * full + 0.25 * sin(u * 70) * full * calm;
    P.drop = 0.08 * full;
    P.nod = 0.03 * full;
    lame(up);
    P.gap = 0.3 * ease((u - 0.5) / 0.9) + 0.35 * abs(jolt) + 0.06 * hang * sin(u * 70); // without its buckle the seam rattles at every notch
    P.ext -= 0.34 * full ** 1.4; // he presses down on his point: the load before the leap
    F.mood = u < 0.6 ? 'smug' : u < 0.95 ? 'idle' : hang < 0.5 ? 'grit' : u < 1.86 ? 'angry' : 'manic';
    F.brow = hang > 0.5 ? -1 : -0.3;
    F.glow = 0.7 * hang;
  }
  const D = {},
    POSE = STILL + 0.1,
    UP = 7.45 - 0.1;
  // The dance itself comes from motion.js. Here is what he makes of it.
  function pirouette(s, t, F, calm) {
    danceAt(s, D);
    const lie = ease((s - TOPPLE) / 0.12),
      end = ease((s - UP) / 0.3),
      slow = clamp01((s - LOOP) / (TOPPLE - LOOP));
    P.ext = mix(0.66, 1, ease(s / 0.08));
    P.tip = 1;
    P.y = 0.5 * hop(clamp01(s / 0.2));
    P.x = D.x;
    P.z = D.z;
    P.lx = D.lx;
    P.lz = D.lz;
    P.w = D.w;
    P.spin = BACKWARD * (1 - ease(s / 0.3)) + D.a;
    P.open = mix(0.05, 1, ease((s - 0.04) / 0.1)) * (1 - 0.55 * ease((s - 2.3) / 1.1));
    P.open = mix(P.open, -0.35, ease((s - FALL + 0.12) / 0.26));
    /* the blades fold, so that the rim takes the floor */ P.key =
      -0.5 * D.a * (s < TOPPLE ? 1 : 1) + 6 * (1 - ease(s / 0.3));
    tuck(1);
    P.hy = 0;
    const px = D.lx,
      pz = D.lz;
    {
      // Blades lost: the heavy side pulls his axis round with it, and once he slows down it thumps once a turn. Buckle lost: the wind drives the seam open, the clang claps it shut.
      const till = 1 - ease((s - FALL + 0.1) / 0.3),
        slowly = ease((s - 1.5) / 0.4) * till,
        turn = D.a / TAU;
      if (till > 0) lame(till);
      if (heavy.size && slowly > 0) {
        P.y += (heavy.size > 0.05 ? 0.24 : 0.15) * hop(turn - floor(turn)) * slowly * calm;
        cue('lump' + floor(turn), true);
      }
      const h = s - TOPPLE;
      P.gap =
        h < 0
          ? 0.3 + (0.7 * D.w) / FULL + 0.08 * sin(s * 40) * clamp01(D.w / 12)
          : 0.5 * (1 - ease(h / 0.04)) + 0.4 * beat(h, 0.05, 0.11, 0.13, 0.2) + 0.15 * beat(h, 0.22, 0.27, 0.28, 0.34);
      if (h > 0.03) cue('seam', true);
    }
    if (s < LOOP) {
      cue('go', true);
      cue('hop', s > 0.2);
      F.mood = s < 0.3 ? 'bellow' : s < 1.35 ? 'manic' : 'smug';
      F.brow = s < 1.35 ? -0.7 : 0;
      if (s > 0.25) cue('trail' + floor(s * 14), true);
      P.shake = 0.3 * calm;
    } else if (s < TOPPLE + 0.12) {
      // Slower. The lean grows. He calls it dancing: always the leg opposite to where he is falling goes out.
      const way = atan2(px, pz),
        k = ease((slow - 0.12) / 0.25);
      for (const i of [0, 1]) {
        const o = max(0, -sin(way) * sides[i]) ** 0.7,
          f = max(0, -cos(way));
        kick(i, k * max(o, f * 0.7), mix(0.15, PI / 2, o), 0.75, 1.62, 0.9);
      }
      P.hy = -0.35 * k * sin(way + 0.6) * slow;
      F.mood = slow < 0.34 ? 'smug' : slow < 0.62 ? 'idle' : slow < 0.8 ? 'grit' : 'shock';
      F.look = -sin(way) * k;
      F.up = slow > 0.6 ? 0.6 * cos(way) : 0;
      F.brow = slow;
      cue('wob' + floor(D.f / TAU + 40), slow > 0.2 && s < TOPPLE);
    }
    if (s >= TOPPLE) {
      cue('clang', true);
      if (s < STILL - 0.35) cue('grind' + floor(s * 11), true);
      // The clang: the cube comes down after the skirt and stays there for a breath, one small bounce, and only then the roll.
      const h = s - TOPPLE,
        late = beat(h, 0.03, 0.09, 0.17, 0.34);
      P.roll = 0.1 * late * sin(D.f);
      P.nod = 0.1 * late * cos(D.f);
      P.bx = 0.16 * late * sin(D.f);
      P.bz = 0.16 * late * cos(D.f);
      // Round he goes on the rim, legs in the air. Then the pose: that was the finale.
      const roll = 1 - ease((s - STILL + 0.5) / 0.4),
        pose = ease((s - STILL + 0.15) / 0.3) * (1 - end),
        sag = ease((s - 6.65) / 0.6);
      for (const i of [0, 1]) {
        const q = t * 13 + i * PI,
          under = max(sides[i] * sin(D.f), cos(D.f)),
          free = 1 - ease((under + 0.35) / 0.6);
        tuck(ease((s - TOPPLE) / 0.12) * roll, i);
        /* the boot on the low side stays in */ kick(
          i,
          free * roll * ease((s - TOPPLE) / 0.25),
          0.3 + 0.2 * sin(q),
          0.6 + 0.42 * sin(q) * calm,
          1.4,
          0.2,
        );
      }
      // A split, toes pointed, and it is heavy: the legs shake, slip a bit, are hurried up again, each time not quite as high. Nobody claps, so in the end it wilts.
      const st = (at, deep, back) => deep * ease((s - at) / 0.07) - back * ease((s - at - 0.17) / 0.13),
        strain =
          calm *
          (beat(s, 5.72, 5.8, 5.96, 6.0) * 0.6 + beat(s, 6.2, 6.28, 6.42, 6.46) * 0.8 + beat(s, 6.62, 6.7, 6.84, 6.88)),
        jit = sin(s * 62) * strain,
        slipA = st(5.98, 0.6, 0.5) + st(6.86, 0.75, 0.1),
        slipB = st(6.44, 0.75, 0.6) + st(6.93, 0.7, 0.05);
      void sag;
      kick(1, pose, 1.3, 1.2 - 0.75 * slipA + 0.08 * jit, 1.86 - 0.3 * slipA, 1.1 - 0.9 * slipA);
      kick(0, pose, 1.3, 1.2 - 0.7 * slipB + 0.08 * sin(s * 62 - 2.1) * strain, 1.86 - 0.36 * slipB, 1.1 - 0.8 * slipB);
      P.oC = -0.7 * ease((s - 5.0) / 0.4) * (1 - end);
      const jolt =
        beat(s, 5.98, 6.04, 6.06, 6.3) - beat(s, 6.44, 6.5, 6.52, 6.78) + 0.8 * beat(s, 6.86, 6.94, 6.98, 7.25);
      P.lx += pose * (0.13 * jolt + 0.02 * jit);
      P.oA =
        pose *
        (-0.32 * ease((s - 6.0) / 0.12) -
          0.3 * ease((s - 6.88) / 0.14) +
          0.12 * sin(max(0, s - 6.0) * 17) * exp(-max(0, s - 6.0) * 3.5));
      P.oB = pose * (0.1 * jit - 0.35 * ease((s - 6.96) / 0.12));
      P.key +=
        pose *
        0.55 *
        (snap(s - 5.75, 0.05, 0.3) + snap(s - 6.15, 0.05, 0.3) + snap(s - 6.55, 0.05, 0.3) + snap(s - 6.95, 0.05, 0.3));
      cue('slip0', s > 6.0);
      cue('slip1', s > 6.46);
      cue('slip2', s > 6.88);
      if (s < UP) {
        P.hy = roll * 0.5 * sin(D.f * 1.0 + 1) * lie;
        const l = beat(s, 6.0, 6.12, 6.32, 6.42),
          r = beat(s, 6.42, 6.54, 6.76, 6.9);
        P.hy += 0.5 * l - 0.5 * r;
        P.nod += 0.03 * (l + r) + 0.02 * jolt;
        F.mood =
          s < STILL - 0.2
            ? s < TOPPLE + 0.5
              ? 'shock'
              : 'dazed'
            : s < 6.02
              ? 'sleepy'
              : s < 6.8
                ? 'wink'
                : s < 7.02
                  ? 'idle'
                  : 'angry';
        F.look = s > 6 ? l - r : 0;
        F.brow = s > 6.8 ? -0.6 : 0.4 + 0.5 * strain;
        F.up = 0.1;
        P.open = mix(P.open, 1.0, ease((s - STILL + 0.1) / 0.25));
        P.sad = s > 6.74 ? 1 : 0;
        cue('there', s > STILL + 0.05);
      } else {
        // Knees to the chest, a kick, and he stands as if nothing had been.
        // One arc: from lying back over the top into a crouch that leans forward. The change from point to boots runs along the whole hop.
        const q = s - UP,
          h = clamp01((q - 0.13) / 0.41),
          arc = h * h * (3 - 2 * h),
          land = ease((q - 0.36) / 0.17),
          done = max(0, q - 0.54);
        P.lx *= 1 - ease(q / 0.12);
        P.lz = mix(-0.47, 0.25, arc) * (1 - ease((q - 0.56) / 0.24)) - 0.06 * ease((q - 0.7) / 0.2);
        P.tip = 1 - ease((q - 0.17) / 0.34);
        P.ext = 1 - ease((q - 0.26) / 0.24);
        P.y = 0.85 * hop(h);
        kick(0, beat(q, 0.08, 0.2, 0.26, 0.4), 0, 0.9, 1.7, 0);
        kick(1, beat(q, 0.08, 0.2, 0.26, 0.4), 0, 0.9, 1.7, 0);
        for (const i of [0, 1]) P['a' + i] *= 1 - land;
        first(land);
        P.dy = -0.5 * beat(done, -0.03, 0.06, 0.1, 0.3);
        P.open = mix(1, 0.15, ease((q - 0.1) / 0.15));
        P.spin = D.a + TAU * ease((q - 0.56) / 0.45);
        P.open = mix(P.open, 1, ease((q - 0.58) / 0.2));
        P.hy = 0;
        cue('land', q > 0.53);
        F.mood = q < 0.55 ? 'grit' : 'smug';
        F.brow = q < 0.5 ? -0.5 : 0;
        F.up = 0.2;
      }
    }
  }

  // ---- Waltz!  One, two, SWISH. Three bars, a third of a turn on every third beat, and a bow that nobody claps for.
  // Small and neat, then wide, then the long run-up and a whole turn that nearly takes him off his feet.
  const BEAT = 0.34,
    BARS = [
      [0, 0],
      [0.62, 0.35],
      [-0.95, 1.05],
      [0, 1.95],
    ],
    SIZE = [0.6, 1, 1.5],
    BARAT = [0, 3 * BEAT, 6 * BEAT, 10.2 * BEAT],
    RUNUP = [2, 2, 2.75],
    ROUND = [THIRD, THIRD, THIRD + TAU],
    LONG = [0.13, 0.16, 0.36];
  function waltz(u, t, F, calm) {
    const bar = u < BARAT[1] ? 0 : u < BARAT[2] ? 1 : 2,
      big = SIZE[bar],
      R = RUNUP[bar],
      s = u - BARAT[bar],
      fin = u - BARAT[3],
      [ax, az] = BARS[bar],
      [bx, bz] = BARS[bar + 1],
      lead = bar === 1 ? 0 : 1,
      st = (i) => clamp01((s - (i === lead ? 0.02 : BEAT + 0.02)) / (BEAT * 0.82));
    for (const i of [0, 1]) {
      const k = st(i),
        e = ease(k);
      put(i, mix(ax, bx, e) - sides[i] * 0.2, mix(az, bz, e), 0.32 * sin(PI * k), 0.45 * sin(PI * k), sides[i] * 0.45);
      cue('step' + bar + i, k >= 1);
    }
    const go = ease(s / (2 * BEAT)),
      way = atan2(bx - ax, bz - az),
      load = big * beat(s, BEAT * 0.7, BEAT * (R - 0.3), BEAT * (R - 0.05), BEAT * (R + 0.12)),
      hit = s - R * BEAT,
      turn = LONG[bar],
      swing = ease(hit / turn),
      off = bar === 2 ? beat(hit, 0.06, 0.24, 0.3, 0.48) : 0,
      one = beat(s, 0, BEAT * 0.5, BEAT * 0.9, BEAT * 1.7);
    P.x = mix(ax, bx, go);
    P.z = mix(az, bz, go);
    lean((0.1 + 0.1 * big) * one - 0.1 * load + 0.14 * big * beat(hit, 0, 0.1, 0.16, 0.34), way);
    P.lx += 0.27 * off;
    P.x += 0.2 * off;
    P.dy = -0.18 * big * one - 0.28 * load + 0.3 * min(1, big) * beat(hit, -0.02, 0.08, 0.18, 0.34);
    for (const i of [0, 1]) if (hit > 0) P['p' + i] = 0.45 * beat(hit, 0, 0.08, 0.18, 0.32);
    if (off > 0) {
      P.y0 = 0.75 * off;
      P.x0 -= 0.5 * off;
      P.p0 = -0.2 * off;
      P.p1 *= 0.5;
    }
    P.spin =
      THIRD * bar -
      0.6 * load +
      ROUND[bar] * swing +
      0.12 * sin(max(0, hit) * 30) * exp(-max(0, hit) * 9) * (hit > turn ? 1 : 0);
    P.open = 1 - 0.63 * load - 0.2 * one + (hit > 0 ? 0.1 : 0);
    P.tx = -0.05 * sin(way) * load;
    P.hy = 0.12 * sin(way) * one;
    P.w = hit > 0 && hit < turn + 0.03 ? 14 + 5 * bar : 0;
    P.gap =
      0.25 * load +
      (hit > 0
        ? ease(hit / 0.06) * (1 - ease((hit - turn) / 0.05)) + 0.3 * beat(hit - turn, 0.06, 0.1, 0.12, 0.18)
        : 0);
    cue('seam' + bar, hit > turn + 0.05);
    cue('swish' + bar, hit > 0.01);
    if (bar === 2) cue('swish3', hit > 0.17);
    F.mood = off > 0.45 ? 'shock' : hit > 0 ? (bar ? 'bellow' : 'smug') : load > 0.4 ? 'grit' : 'smug';
    F.brow = -0.7 * load;
    F.look = 0.7 * sin(way) * one;
    if (fin > 0) {
      const back = clamp01((fin - 0.92) / 0.6),
        n = min(2.999, back * 3),
        bow = beat(fin, 0.1, 0.3, 0.55, 0.8);
      P.spin = THIRD * 3 + TAU;
      P.open = 1 - 0.8 * bow;
      P.dy = -0.4 * bow;
      P.lx = 0;
      P.lz = 0.44 * bow - 0.08 * ease(fin / 0.1) * (1 - bow);
      P.x = 0;
      P.z = 1.95 * (1 - back);
      P.w = 0;
      P.hy = 0;
      for (const i of [0, 1]) {
        const q = clamp01(back * 1.6 - (i ? 0.6 : 0));
        put(
          i,
          -sides[i] * mix(0.2, 0.23, back),
          1.95 * (1 - ease(q)) - (i ? 0 : 0.7 * bow),
          0.36 * sin(PI * q) +
            (i ? 0 : 0.2 * (sin(PI * clamp01((fin - 0.1) / 0.2)) + sin(PI * clamp01((fin - 0.57) / 0.22)))),
          (i ? 0 : 0.5 * bow) + 0.3 * sin(PI * q),
          sides[i] * mix(0.45, 0.5, back),
        );
      }
      void n;
      F.mood = fin < 0.62 ? 'smug' : fin < 1.0 ? 'idle' : 'smug';
      F.brow = fin > 0.6 && fin < 1 ? 0.6 : 0;
      F.up = 0.7 * bow;
    }
  }

  // ---- while nobody fights: a leg held too long, and a bow into silence
  function fidget(u, t, F, calm) {
    first();
    P.lz = -0.05;
    P.open = 0.85;
    if (u < 4.3) {
      // One boot out, the other boot out, and a small hop brings the heels together: click. The skirt nods after it.
      const w = [clamp01((u - 0.03) / 0.13), clamp01((u - 0.13) / 0.13)],
        h = clamp01((u - 0.34) / 0.13),
        sink = beat(u, 0.22, 0.31, 0.33, 0.38) + 0.7 * beat(u, 0.46, 0.51, 0.53, 0.64);
      for (const i of [0, 1]) {
        P['x' + i] = -sides[i] * 0.23 + sides[i] * 0.27 * (ease(w[i]) - ease(h));
        P['y' + i] = 0.2 * sin(PI * w[i]) + 0.26 * sin(PI * h);
      }
      P.dy = 0.16 * sin(PI * h) - 0.14 * sink;
      P.lx = 0.05 * (sin(PI * w[0]) - sin(PI * w[1]));
      P.spin = 0.12 * beat(u, 0.5, 0.56, 0.58, 0.72);
      cue('click', u > 0.47);
      // Out goes the left leg, higher, higher still. Eyes shut: art.
      const out = ease((u - 0.7) / 0.35),
        high = ease((u - 1.05) / 1.1),
        fall = clamp01((u - 2.25) / 0.62),
        save = u - 2.87,
        on = 1 - ease((u - 3.75) / 0.28),
        leg = out * on;
      kick(1, leg, 1.25, 0.35 + 0.55 * high + 0.1 * fall, 1.55 + 0.25 * high, 1.0);
      P.x = -0.45 * leg * (save > 0 ? 0 : 1);
      P.lx += -0.12 * high * on - 0.32 * fall * fall * on;
      P.p0 = 0.35 * high * (1 - fall) * on;
      P.dy += 0.1 * high * on;
      P.open = mix(0.85, 1, high);
      P.spin += 0.5 * high * on;
      P.hy = 0.25 * high * (1 - fall);
      if (u > 0.6) {
        F.mood = u < 2.3 ? 'sleepy' : u < 3.05 ? 'shock' : u < 3.35 ? 'idle' : 'smug';
        F.brow = u < 2.3 ? 0.4 : u < 3.3 ? 1 : 0;
        F.look = fall > 0 && u < 3.05 ? -1 : 0;
      }
      if (fall > 0 && save < 0) {
        P.p0 = -0.35 * fall;
        P.spin += 0.6 * sin(u * 30) * fall;
        P.open = 0.5 + 0.5 * sin(u * 34);
      }
      if (save >= 0) {
        // The point shoots out and catches him. As planned. He crosses his legs on it.
        const k = ease(save / 0.06),
          r = exp(-save * 6),
          sit = ease((save - 0.3) / 0.25);
        P.ext = k * mix(0.6, 1, on) * (1 - ease((u - 4.03) / 0.2));
        P.tip = k * ease((3.98 - u) / 0.1);
        P.x = mix(-0.45, 0, ease(save / 0.05)) * on - 0.2 * on;
        P.lx = (-0.44 + 0.3 * ease(save / 0.3) + 0.12 * r * sin(save * 26)) * on;
        P.p0 = 0;
        cue('clack', true);
        P.spin = 0.5 * on;
        tuck(k * on, 0);
        if (sit > 0 && on > 0) {
          kick(0, sit * on, 0.0, 0.75, 1.25, 0.3);
          kick(1, sit * on, -0.5, 1.0, 1.35, 0.4);
        }
        P.hy = 0.3 * beat(save, 0.4, 0.5, 0.6, 0.75);
        P.y1 = 0.42 * sin(PI * clamp01((u - 3.82) / 0.33)); /* the left boot comes down where it will stand */
      }
    } else {
      const s = u - 4.3,
        bow = beat(s, 0.15, 0.5, 0.95, 1.3),
        l = beat(s, 1.45, 1.6, 1.95, 2.1),
        r = beat(s, 2.05, 2.2, 2.5, 2.65),
        ear = beat(s, 2.7, 2.88, 3.3, 3.42),
        huff = s - 3.42,
        h = clamp01(huff / 0.2);
      P.lz = -0.05 + 0.5 * bow - 0.09 * (l + r);
      P.dy = -0.35 * bow + 0.1 * (l + r);
      P.z0 = -0.8 * bow;
      P.p0 = 0.6 * bow;
      P.y0 = 0.22 * (sin(PI * clamp01((s - 0.15) / 0.3)) + sin(PI * clamp01((s - 0.97) / 0.3)));
      P.x0 = mix(P.x0, 0, bow);
      P.open = 0.85 - 0.8 * bow + 0.15 * (l + r) - 0.5 * ear;
      P.spin = 0.35 * (l - r);
      P.hy = 0.6 * l - 0.6 * r + 0.85 * ear;
      P.lx = 0.04 * (l - r) - 0.24 * ear;
      P.key = 1.2 * ear;
      F.mood =
        s < 0.5
          ? 'smug'
          : s < 1.4
            ? 'sleepy'
            : s < 2.1
              ? 'chuckle'
              : s < 2.7
                ? 'idle'
                : s < 3.3
                  ? 'sniff'
                  : s < 3.45
                    ? 'shock'
                    : 'angry';
      P.sad = s > 2.2 && s < 2.75 ? 1 : 0;
      F.look = l - r - ear;
      F.brow = ear;
      if (huff > 0) {
        // Silence. Then not. The skirt flounces, the face turns its back on you; one eye comes round again.
        const peek = beat(huff, 0.62, 0.78, 0.9, 1.02),
          away = ease(huff / 0.16) * (1 - ease((huff - 0.82) / 0.24));
        P.hy = -1.9 * away + 0.75 * peek * away;
        P.spin = -TAU * snap(huff - 0.03, 0.34, 0.02);
        P.open = 0.4 + 0.6 * ease((huff - 0.03) / 0.1);
        P.lz = -0.05 - 0.1 * away;
        P.dy = 0.1 * beat(huff, 0, 0.1, 0.14, 0.24);
        P.y1 = 0.42 * sin(PI * clamp01((huff - 0.24) / 0.2));
        cue('stamp1', huff > 0.42);
        F.mood = huff < 0.6 ? 'angry' : 'smug';
        F.look = huff > 0.6 ? 1 : 0;
        F.brow = -0.5;
        void h;
      }
    }
  }

  // He slaps his thighs. He has three of them, and they are knives.
  function laugh(s, t, F, calm) {
    const on =
        ease(s / 0.12) * (1 - ease((s - 1.62) / 0.1)) + 0.8 * ease((s - 1.95) / 0.08) * (1 - ease((s - 2.25) / 0.12)),
      q = s * 6.2 * PI,
      c = abs(sin(q)),
      n = floor(s * 6.2),
      i = n % 2,
      w = on * calm,
      hold = beat(s, 1.66, 1.74, 1.88, 1.96);
    first();
    P.open = 1 - 0.95 * (1 - c) * on;
    P.spin = 0.34 * sin(q) * w;
    P.lz = -0.36 * on + 0.09 * c * on + 0.16 * hold;
    P.lx = 0.07 * sin(q) * w;
    P.dy = -0.22 * on + 0.24 * c * w;
    P.drop = 0.06 * (1 - c) * on;
    P.key = 0.9 * sin(q) * w + 0.4 * s;
    P.nod = -0.02 * on;
    if (on > 0.3) {
      P['y' + i] = 0.5 * c * w;
      P['p' + i] = -0.4 * c * w;
    }
    F.mood = s < 1.62 ? 'haha' : s < 1.94 ? 'grit' : 'chuckle';
    F.brow = 0.3;
    F.up = 0.3 * on;
    cue('clap' + n, on > 0.5 && c < 0.6);
  }

  function dizzy(u, t, F, calm) {
    // His axis goes round on a half drawn point; the boots only touch where he is not falling. The face lags behind and turns the wrong way.
    const w = ease(u / 0.25) * (1 - ease((u - 1.68) / 0.3)),
      q = u * 6.6 + 2.6,
      l = (0.27 + 0.07 * sin(u * 4)) * w;
    P.ext = 0.42 * w;
    P.tip = w;
    P.dy = -0.72 * w;
    first(1 - w);
    lean(l, q);
    P.spin = 3.2 * ease(u / 1.8) + 0.5 * sin(q) * w;
    P.open = 1 - 0.65 * w + 0.2 * sin(q * 1.3) * w;
    P.hy = -0.6 * sin(q - 0.9) * w;
    P.dizzy = w;
    P.key = -2 * u;
    for (const i of [0, 1]) {
      const o = max(0, -sin(q) * sides[i]);
      kick(i, w * o * 0.9, 1.1, 0.75, 1.1, 0.3);
      P['x' + i] = mix(P['x' + i], sides[i] * 0.25, w);
      P['y' + i] = max(
        P['y' + i],
        0.4 * o * w,
        0.3 * (sin(PI * clamp01(u / 0.25)) + sin(PI * clamp01((u - 1.68) / 0.3))),
      );
    }
    F.mood = u < 0.4 ? 'stun' : 'dazed';
    F.look = sin(q + 2) * w;
    F.up = cos(q + 2) * w;
    cue('thud', u > 0.2);
  }

  // ---- broken: where everything lies
  const e3 = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ')),
    LIES = {
      bladeA: [V(4.7, 0, 3.0), e3(0, 0.6, 0)],
      halfL: [V(3.9, 0, -1.6), e3(0, 0.35, 0)],
      halfR: [V(-3.3, 0, -1.3), e3(0, -0.5, 0)],
      buckle: [V(2.1, 0, 5.3), e3(-PI / 2, 0.5, 0)],
      bladeB: [V(-4.6, 0, 2.6), e3(PI, -0.9, 0)],
    };
  const gone = (a = 9, b = 9) => {
    P.off = b > 0 ? 1 : 0;
    if (b > 0) {
      fling('halfL', b, ...LIES.halfL, 12, [1, 0, 0], 1, true);
      fling('halfR', b, ...LIES.halfR, 14, [1, 0, 0], -1, true);
      fling('buckle', b, ...LIES.buckle, 4, [1, 0, 0], 2);
    }
    fling('bladeA', a, ...LIES.bladeA, 17, [0.2, 1, 0], 3); /* parents first */
  };
  function disarmed(u, t, F, calm) {
    const RUN = 1.35,
      POP = RUN + LIMP,
      TILT = 4.88,
      HIT = 6.2;
    gone(u - 0.02, u - POP);
    cue('pin', true);
    if (u < POP) {
      // A pin flies. He looks at the hole. Two are plenty.
      const hit = beat(u, 0, 0.05, 0.1, 0.42),
        see = beat(u, 0.4, 0.54, 0.8, 0.94),
        up = clamp01((u - 0.95) / 0.36),
        s = u - RUN,
        part = (P.part = off('bladeA') ? lastLost : 'bladeA'),
        e = part === 'buckle' ? 0 : part === 'bladeB' ? -1 : 1;
      first();
      /* the blow goes where the part was: a blade throws him over to the other side, the buckle folds him backwards and the seam springs open */ P.lx =
        e * (-0.24 * hit + 0.1 * see);
      P.lz = e ? -0.1 * hit + 0.05 * see : -0.34 * hit + 0.2 * see;
      P.spin = 0.5 * hit * e;
      P.open = 1 - 0.5 * hit;
      P.hy = 0.75 * see * e;
      if (!e) {
        P.bz = -0.16 * hit;
        P.dy = -0.3 * hit;
        P.nod = 0.05 * see;
        P.gap = 1.5 * hit + 0.35 * beat(u, 0.3, 0.4, 0.42, 0.52) + 0.2 * see * abs(sin(u * 26));
        for (const i of [0, 1]) P['p' + i] = -0.3 * hit;
      }
      F.mood =
        u < 0.4
          ? 'stun'
          : u < 0.76
            ? 'shock'
            : u < RUN + 0.5
              ? 'smug'
              : u < RUN + 1.0
                ? 'grit'
                : u < RUN + 1.7
                  ? 'chatter'
                  : 'shock';
      F.look = see * e;
      F.up = -0.8 * see;
      F.brow = u > 0.76 && u < RUN + 0.5 ? -0.2 : 0.9;
      rise(up);
      cue('clack', up > 0.35);
      if (s > 0) {
        // Thump, thump, thump: the side with two blades is the heavy one, and it goes round with them.
        const a = limpAt(s),
          grow = ease(s / 0.5) * (0.07 + 0.24 * (s / LIMP) ** 1.3);
        P.spin = a;
        P.w = 15 * ease(s / 0.5);
        lean(grow, a - PI / 3 + PI);
        const turn = a / TAU,
          f = turn - floor(turn);
        P.y = (0.1 + 0.55 * (s / LIMP)) * hop(f) * ease(s / 0.6) * calm;
        P.x = 0.35 * sin(a * 0.31) * (s / LIMP);
        cue('thump' + floor(turn), turn > 0.8);
        P.hy = 0.25 * sin(a) * (s / LIMP);
        P.key = -0.5 * a;
      }
    } else {
      // The buckle goes, the skirt goes. He is still up! Who needs a skirt: attitude, chin high ... and nothing turns any more that could hold him.
      const s = u - POP,
        k = ease((s - 0.42) / 0.35),
        th = clamp01((u - TILT) / (HIT - TILT)),
        down = u - HIT,
        drop = ease((u - HIT - 0.37) / 0.16);
      cue('buckle', true);
      P.ext = 1;
      P.tip = 1;
      const was = limpAt(9),
        ebb = exp(-s * 9),
        part = was / TAU - floor(was / TAU);
      P.y = 0.5 * hop(clamp01(s / 0.26)) + 0.65 * hop(part) * calm * (1 - ease(s / 0.12));
      tuck(1);
      lean(0.31 * ebb, was + (2 * PI) / 3);
      P.hy = 0.5 * beat(s, 0.1, 0.2, 0.26, 0.36) - 0.5 * beat(s, 0.26, 0.36, 0.4, 0.5);
      lean(0.07 * exp(-s * 2.4) * (1 - ebb), 7 * s);
      // It works, it works ... each time he has to save it with the leg, and each time more of it. The last one he does not get back: oh no.
      const c = max(0, s - 0.55),
        more = 0.03 + 0.13 * clamp01(c / 0.6),
        fix = sin(c * 10.5) * more * ease(c / 0.12) * (1 - ease((u - 4.78) / 0.12)) * calm,
        oh = ease((u - 4.78) / 0.07) * (1 - th);
      lean(fix, 1.45);
      P.lx -= 0.05 * oh;
      P.roll = -0.4 * fix;
      P.hy -= 0.25 * oh;
      kick(
        1,
        k,
        1.35 + 1.2 * fix,
        mix(1.42 + 2.6 * fix + 0.1 * oh, 0.2, drop),
        mix(1.84, 1.6, drop),
        mix(1.1, 0.2, drop),
      );
      kick(0, k, mix(-0.75, -0.2, drop), mix(1.0, 0.3, drop), mix(1.12, 1.3, drop), 1.0);
      P.spin = limpAt(9);
      P.key = -0.5 * limpAt(9) + 0.3 * s + 1.4 * ease((u - 6.95) / 0.5);
      const flat = PI / 2,
        first_ = 1.05;
      let a = first_ * th ** 2.3;
      if (down > 0) a = mix(first_, flat, clamp01(down / 0.24) ** 2) - 0.16 * hop(clamp01((down - 0.24) / 0.2));
      P.flat = 1;
      P.lx = P.lx * (1 - th) - a - 0.05 * th;
      P.x =
        0.35 * sin(limpAt(9) * 0.31) * (1 - th) +
        (a > first_ ? 0.35 * ((a - first_) / (flat - first_)) : 0) +
        1.3 * ease(th);
      cue('edge', down > 0);
      cue('cheek', down > 0.24);
      cue('leg', u > HIT + 0.53);
      F.mood =
        s < 0.34
          ? 'shock'
          : u < 4.45
            ? 'smug'
            : u < 4.78
              ? 'grit'
              : th < 0.62
                ? 'shock'
                : down < 0
                  ? 'idle'
                  : u < HIT + 0.45
                    ? 'stun'
                    : 'sleepy';
      P.sad = down > 0.4 ? 1 : 0;
      F.look = oh > 0.3 || (th > 0.3 && down < 0) ? -1 : 0;
      F.up = 0;
      F.brow = th > 0 || oh > 0 ? 1 : 0;
      if (down > 0) {
        P.hy = 0;
        F.up = -0.2;
      }
    }
  }

  // He hides behind his own skirt. Buckle and two blades are gone, so it opens: he drops onto his point, kicks the two halves out to the sides, catches them on his soles and stands them up before his face as two arches, one above the other like roof tiles:
  // first the left half over the eyes, close to the plate, then the right one in front of it over the mouth. So no wedge is left open from any side. He shivers so that they rattle, lifts the upper one like a visor and looks out under it with his mouth still hidden, drops it, and at last lays both on the floor and his boots on top.
  const HALF = [
      { p: V(), q: Q(), off: 0 },
      { p: V(), q: Q(), off: 0 },
    ],
    FLIP = V(0, 1, 1).normalize(),
    ARCH = [V(1, -1, -1).normalize(), V(1, 1, 1).normalize()],
    TILT = 0.28,
    UPPER = V(0, 0.48, 1.78),
    LOWER = V(0, -0.42, 2.27),
    HANG = V(2.0, 0.1, 0),
    GRIP = V(0.05, -0.34, 2.02),
    GRIPS = V(1.4, -0.34, -1.4),
    qz = Q(),
    mh = new T.Matrix4(); // GRIP: where the sole presses on the underside of the left half
  const folded = {},
    under = () =>
      (folded.l ??= [
        PTS.halfR,
        [
          ...PTS.halfL,
          ...PTS.bladeC.map((p) =>
            p
              .clone()
              .applyQuaternion(Q().setFromAxisAngle(V(0, 1, 0), 1.12))
              .add(HOME.bladeC),
          ),
        ],
      ]); // all of a half that could touch the floor, its blade folded
  function surrender(u, t, F, calm) {
    const low = under();
    const has = [!J.halfR.userData.off, !J.halfL.userData.off],
      bare = !has[0] && !has[1];
    P.off = 1;
    fling('bladeA', u + 0.02, ...LIES.bladeA, 11, [0.2, 1, 0], 2);
    fling('bladeB', u + 0.02, ...LIES.bladeB, 12, [0.2, 1, 0], -2);
    fling('buckle', u + 0.02, ...LIES.buckle, 8, [1, 0, 0], 2);
    const up = ease((u - 0.04) / 0.16),
      out = ease((u - 0.08) / 0.24),
      turn = ease((u - 0.2) / 0.42),
      shut = u - 0.62,
      bang = shut > 0 ? exp(-shut * 9) * sin(shut * 34) : 0,
      peek = beat(u, 1.42, 1.72, 2.06, 2.14),
      again = u - 2.14,
      slam = again > 0 ? exp(-again * 11) * sin(again * 38) : 0,
      down = ease((u - 2.85) / 0.66),
      lay = down * down * (0.4 + 0.6 * down);
    // Shivers in bouts; between them he holds his breath. The shutters answer a moment later.
    const bout =
        calm *
        (beat(u, 0.78, 0.84, 1.16, 1.28) +
          0.55 * beat(u, 1.76, 1.8, 1.92, 1.98) +
          1.1 * beat(u, 2.24, 2.3, 2.58, 2.76) +
          0.5 * beat(u, 3.44, 3.5, 3.62, 3.72) +
          0.35 * beat(u, 3.82, 3.86, 3.92, 3.98)),
      tr = 0.022 * sin(u * 62) * bout,
      late = sin(u * 62 - 2.5) * bout,
      sway = 0.035 * up * calm * (1 - down);
    first(1 - up);
    P.ext = 0.86 * up;
    P.tip = ease((u - 0.02) / 0.12);
    P.y = 0.75 * hop(clamp01((u - 0.04) / 0.4));
    P.dy = -0.25 * beat(u, 0, 0.05, 0.08, 0.16) * (1 - up);
    lean(sway, u * 3.1 + 1);
    P.lx += tr * (1 - down) + 0.035 * peek;
    P.lz += -0.13 * beat(u, 0.02, 0.12, 0.3, 0.6) + 0.05 * bang;
    P.ext -= 0.04 * down - 0.05 * ease(shut / 0.3) * (1 - down);
    const hide = ease((u - 0.3) / 0.3) * (1 - 0.6 * down);
    P.bz = -0.1 * hide;
    P.nod = 0.03 * hide + 0.02 * bang;
    P.hy = 0.16 * peek + tr * 0.8 - 0.12 * beat(u, 0, 0.08, 0.2, 0.4);
    P.key = 0.16 * late - 1.2 * beat(u, 0.02, 0.12, 0.3, 0.7) + 0.5 * slam;
    P.drop = 0;
    P.open = 0;
    for (const i of [0, 1]) {
      const e = sides[i],
        h = HALF[i],
        top = i === 1,
        at = top ? UPPER : LOWER,
        rat = 0.022 * sin(u * 62 - 2.5 - i * 1.3) * bout,
        k1 = ease((u - (top ? 0.14 : 0.2)) / 0.34),
        k2 = ease((u - (top ? 0.36 : 0.44)) / 0.2),
        dn = ease((u - (top ? 2.95 : 2.85)) / 0.56),
        sunk = dn * dn * (0.4 + 0.6 * dn),
        away = ease(dn / 0.6);
      // Standing up: an arch in a plane that leans out at the top. The upper one turns on the left sole when he peeks.
      qz.setFromAxisAngle(X.set(1, 0, 0), TILT * k1);
      const roll = (top ? -0.43 * peek - 0.05 * slam : 0.03 * peek) + rat;
      q.setFromAxisAngle(Z.set(0, 0, 1), roll);
      v0.copy(HANG);
      v0.x *= e;
      w.copy(v0).applyQuaternion(q);
      v0.sub(w).applyQuaternion(qz);
      h.p.set(e * 2.95 * out * (1 - k2), at.y * k1 + 0.5 * sin(PI * k1), at.z * ease((u - 0.1) / 0.26)).add(v0);
      h.p.z += (top ? 0.02 : 0.1) * abs(bang) + 0.05 * abs(slam);
      h.p.y += 0.03 * late * e * (1 - dn) - (top ? 0 : 0.2 * peek);
      h.off = has[i] ? 0 : 1;
      h.q
        .setFromAxisAngle(ARCH[i], ((2 * PI) / 3) * k1)
        .premultiply(q)
        .premultiply(qz);
      // Laid down: apart, over and onto the floor, their red side down.
      if (dn > 0) {
        qz.setFromAxisAngle(FLIP, e * PI);
        qz.premultiply(q.setFromAxisAngle(X.set(1, 0, 0), PI / 2));
        h.q.slerp(qz, dn);
        h.p.set(mix(h.p.x, e * 2.76, away), mix(h.p.y, -1.9, sunk) + 0.2 * hop(dn), mix(h.p.z, 2.6, dn));
      }
      {
        let y = 9;
        for (const p of low[i]) y = min(y, v0.copy(p).applyQuaternion(h.q).y);
        h.p.y = max(h.p.y, OUT * (1 - P.ext) - P.y - MID - y + 0.02 + 0.17 * (1 - dn));
      }
      v0.lerpVectors(GRIP, GRIPS, dn);
      v0.x *= e;
      v0.applyQuaternion(h.q).add(h.p);
      Y.set(0, -1, 0).applyQuaternion(h.q);
      Z.set(e * (1 - dn), 0, 0.99 * dn).applyQuaternion(h.q);
      X.crossVectors(Y, Z);
      /* the boot lies along the hoop */ qa.setFromRotationMatrix(mh.makeBasis(X, Y, Z));
      const k = ease((u - 0.06) / 0.3);
      air(i, k, v0.x + Y.x * ANKLE, v0.y + Y.y * ANKLE + MID, v0.z + Y.z * ANKLE, qa);
    }
    P.hold = HALF;
    if (bare) P.hy = (PI * (1 - 0.35 * peek) * hide) / 0.999 + tr; // nothing left to hide behind: then you get only his back
    F.mood = u < 0.5 ? 'shock' : u < 1.4 ? 'sleepy' : u < 2.2 ? 'shock' : 'dazed';
    if (u > 2.3) F.mood = 'sleepy';
    P.sad = u > 2.2 ? 1 : 0;
    F.look = 0.7 * peek;
    F.up = 0.1 * peek + 0.35 * down;
    F.brow = 1;
    cue('clack', u > 0.4);
    cue('shut', shut > 0);
    cue('shut2', again > 0);
    cue('laid', u > 3.48);
  }

  // He turns slowly on his point and lays the little one's tangled rope round his bladeless skirt, turn beside turn. Once it catches, and it is the little one that comes along.
  // When it is all on he hands it over, a perfect ring. The little one pulls it home. It is a heap again. Well then.
  const smooth = (u, a, b, e) => {
    const l = b - a,
      x = max(0, min(l, u - a)),
      top = 1 / (l - e);
    return (x < e ? (x * x) / (2 * e) : x > l - e ? l - e - (l - x) ** 2 / (2 * e) : x - e / 2) * top;
  };
  const UPSY = 8.62,
    TUG = 8.6; // he hops over it at the very moment the little one pulls
  function helps(u, t, F, calm) {
    const lift = beat(u, 2.72, 2.92, 3.55, 3.98),
      stop = beat(u, 2.8, 2.95, 4.1, 4.5),
      bend = beat(u, 3.12, 3.42, 3.85, 4.25),
      free = beat(u, 3.5, 3.58, 3.6, 3.7) - beat(u, 3.62, 3.7, 3.74, 3.86),
      give = beat(u, 7.55, 7.78, 8.06, 8.3),
      jig = give * sin((u - 7.72) * 24) * (u > 7.72 ? 1 : 0) * calm,
      duck = beat(u, UPSY - 0.17, UPSY - 0.03, UPSY, UPSY + 0.05),
      jump = clamp01((u - UPSY) / 0.62),
      down = u - UPSY - 0.62,
      squash = beat(down, -0.005, 0.06, 0.09, 0.26),
      ring = down > 0 ? exp(-down * 6) * sin(down * 17) : 0,
      see = beat(u, 9.42, 9.6, 9.95, 10.25),
      work = 1 - stop - ease((u - 7.1) / 0.3) + ease((u - 10.1) / 0.4);
    P.rope = 1;
    P.off = 0;
    P.ext = 1 - 0.24 * duck - 0.27 * squash;
    P.tip = 1;
    tuck(1);
    P.hu = u;
    P.w = 0;
    P.key = 0;
    P.laid = ROPE * (0.5 * smooth(u, 0.15, 2.78, 0.35) + 0.5 * smooth(u, 4.25, 7.25, 0.5));
    P.spin = P.laid * STEP - 0.12 * bend - 0.1 * free + (3 * TAU - ROPE * STEP) * ease((u - UPSY + 0.05) / 0.95);
    P.keyTurn = -P.spin;
    lean(0.055 * work, KA + 0.9 * sin((u / T_HELP) * TAU * 3));
    lean(-0.12 * beat(u, 2.75, 2.85, 2.95, 3.15) + 0.3 * bend + 0.05 * free + 0.27 * see + 0.33 * give, KA);
    lean(0.1 * jig, KA + PI / 2);
    lean(0.13 * ring + 0.03 * jig, KA + 0.4);
    P.y = 1.5 * hop(jump);
    P.tx = 0.05 * jig;
    P.drop = 0.1 * beat(down, 0.02, 0.1, 0.12, 0.3);
    P.key = 1.1 * ring + 0.5 * jig;
    P.dy = 0;
    P.hy = mix(KA * 0.55, 0.2, 0.8 * beat(u, 7.2, 7.4, 7.5, 7.7)) + 0.08 * sin((u / T_HELP) * TAU * 4) * work;
    P.hy += 0.3 * jig;
    P.nod = 0.035 * (bend + see + beat(down, 0.02, 0.1, 0.12, 0.3));
    P.shake = 0.5 * lift * (1 - bend) * calm;
    // Knees knock while he looks, boots fly up in the hop.
    if (bend > 0.02)
      for (const i of [0, 1])
        air(
          i,
          1,
          sides[i] * 0.98,
          1.79 - 0.3 * bend,
          -0.08 - 0.25 * bend,
          qa.setFromAxisAngle(X.set(1, 0, 0), 0.5 * bend),
        );
    if (jump > 0 && jump < 1)
      for (const i of [0, 1]) kick(i, sin(PI * jump) ** 0.7, 1.4, 1.0 * sin(PI * jump ** 1.25), 1.45, 0.7);
    if (down > 0 && down < 0.5)
      for (const i of [0, 1])
        air(
          i,
          1,
          sides[i] * (0.98 + 0.12 * beat(down, 0, 0.05, 0.08, 0.3)),
          1.79 - 0.32 * beat(down, 0, 0.09, 0.12, 0.34),
          -0.08,
          qa.setFromAxisAngle(X.set(1, 0, 0), 0.3 * beat(down, 0, 0.1, 0.14, 0.4)),
        );
    cue('snag', u > 2.75);
    cue('knot', u > 3.6);
    cue('ring', u > 8.12);
    cue('clack', down > 0);
    cue('heap', u > TUG + 0.5);
    for (const [i, a] of [
      [0, 7.35],
      [1, 7.55],
      [2, 7.75],
    ])
      cue('patter' + i, u > a + 0.17);
    F.look = -0.5;
    F.up = -0.5;
    F.brow = 0.6;
    F.mood =
      u < 2.8
        ? 'chuckle'
        : u < 3.2
          ? 'shock'
          : u < 3.98
            ? 'dazed'
            : u < 7.2
              ? u < 4.4
                ? 'blink'
                : 'chuckle'
              : u < 7.72
                ? 'smug'
                : u < 8.12
                  ? 'grit'
                  : u < UPSY - 0.05
                    ? 'smug'
                    : u < 9.4
                      ? 'haha'
                      : u < 9.8
                        ? 'shock'
                        : u < 10.02
                          ? 'blink'
                          : 'chuckle';
    if (u > 7.2 && u < 7.7) F.up = 0.3;
  }

  // Wound up once too often.
  function die(u, t, F, calm) {
    // It starts as a small wobble and gets out of hand. Then everything stands still for a moment, wide eyes, and up he goes.
    const B = 1.03,
      STOP = 0.95,
      v = min(u, STOP),
      k = v / STOP,
      s = u - B,
      held = u > STOP ? 0 : 1;
    P.ext = ease(u / 0.1);
    P.tip = ease(u / 0.08);
    P.y = 0.3 * hop(clamp01(u / 0.2));
    P.spin = -1.2 * ease(u / 0.2) + 17 * k * k * k;
    P.w = 40 * k * k * held;
    P.open = 0.3 + 0.7 * k;
    lean((0.05 + 0.28 * k ** 1.25) * ease(u / 0.1), v * 13 + 0.2);
    for (const i of [0, 1])
      kick(
        i,
        1,
        0.9 + 0.3 * k * sin(v * 23 + i),
        0.35 + 0.55 * k + (0.08 + 0.42 * k) * sin(v * 27 + i * PI),
        1.45,
        0.3,
      );
    P.roll = 0.09 * k * sin(v * 31);
    P.shake = (0.5 + 2 * k * k) * calm * held;
    P.crack = ease(k * 1.3 - 0.2);
    P.key = 14 * k * k;
    P.hy = (0.08 + 0.42 * k) * sin(v * 25);
    F.glow = k;
    F.mood = k < 0.3 ? 'stun' : 'shock';
    F.brow = 1;
    if (s <= 0) return;
    cue('burst', true);
    P.crack = P.shake = P.w = 0;
    P.off = 1;
    P.dead = min(1, s * 4);
    F.glow = 0;
    F.mood = 'ko';
    F.brow = 0;
    P.hy = 0;
    P.key = 14;
    P.boom = s;
    P.y = 0;
    P.roll = 0;
    P.open = 1; // thrown from where he stood, so the lean stays
    const f = (n, x, z, q, up, ax, turns) => fling(n, s, V(x, 0, z), q, up, ax, turns);
    f('body', -0.4, -3.2, e3(0, 0.4, 0), 18, [1, 0, 0], 1);
    f('head', 0.1, -0.5, e3(0, 0.24, 0), 22, [0.2, 0, 1], 1);
    f('halfL', 3.6, -1.4, e3(0, 0.6, 0), 15, [0, 0, 1], 1);
    f('halfR', -3.4, -0.9, e3(PI, -0.7, 0), 17, [0, 0, 1], -1);
    f('buckle', 1.0, 4.9, e3(-PI / 2, 0.5, 0), 24, [1, 0, 0], 3);
    f('bladeA', 5.2, 3.0, e3(0, 0.6, 0), 20, [0, 1, 0.2], 3);
    f('bladeB', -4.4, 4.1, e3(PI, -0.9, 0), 22, [0.2, 1, 0], 3);
    f('bladeC', -5.4, -3.4, e3(0, 2, 0), 19, [0, 1, 0], 2);
    f('footL', -0.6, 3.0, e3(0, 0.8, 0), 16, [1, 0, 0], 2);
    f('footR', -2.1, 2.2, e3(0, -0.4, PI / 2), 19, [1, 0, 0], 1);
    f('legL', 2.4, 5.4, e3(PI / 2, 1.2, 0), 18, [1, 0, 0], 2);
    f('legR', -3.3, 5.6, e3(PI / 2, -0.5, 0), 21, [1, 0, 0], 2);
    for (let i = 1; i < 4; i++) cue('rain' + i, s > 0.3 + 0.2 * i);
  }
  // The last dancer: his point stands on its tip among the pieces, spins, wobbles, and lies down.
  function lastDance(s) {
    const T1 = 0.42,
      h = s < T1 ? 2.6 * hop(s / T1) * 0.9 + OUT * (1 - s / T1) * 0.6 : 0,
      q = clamp01((s - T1) / 1.05),
      l = 0.1 + 1.32 * q ** 3.2,
      way = 5 + 9 * q + 6 * q * q,
      j = J.point;
    Y.set(cos(way), 0, -sin(way));
    qa.setFromAxisAngle(Y, min(l, LAY)).multiply(qb.setFromAxisAngle(Z.set(0, 1, 0), 34 * s - 9 * s * s));
    v0.set(mix(0, 2.3, ease(s / T1)) + 0.25 * sin(q * 5), h, mix(0, 2.4, ease(s / T1)) + 0.2 * cos(q * 4));
    const y = v0.y - lowOf('point', qa);
    v0.set(2.3 * ease(s / T1) + 0.25 * sin(q * 5), y, 2.4 * ease(s / T1) + 0.2 * cos(q * 4));
    N.compose(v0, qa, ONE);
    N.premultiply(inAll(J.body, M).invert());
    N.decompose(j.position, j.quaternion, w);
    cue('topple', q > 0.97);
  }
  const LAY = PI / 2 - 0.02;

  // ---- numbers into joints
  const q = Q(),
    q2 = Q(),
    qBody = Q(),
    v = V(),
    w = V(),
    hip = V(),
    ankle = V(),
    M = new T.Matrix4(),
    N = new T.Matrix4(),
    B4 = new T.Matrix4(),
    ONE = V(1, 1, 1),
    SKY = V(0, 1, 0),
    axis = V(),
    qe = new T.Euler();
  function inAll(j, out) {
    j.updateMatrix();
    out.copy(j.matrix);
    for (let p = j.parent; p && p !== J.all; p = p.parent) {
      p.updateMatrix();
      out.premultiply(p.matrix);
    }
    return out;
  }
  // All of him that could touch the floor, in the space of his body, with the skirt as it stands.
  function shell() {
    const l = [],
      add = (n, m) => {
        for (const p of PTS[n]) l.push(p.clone().applyMatrix4(m));
      };
    J.head.updateMatrix();
    add('head', J.head.matrix);
    if (P.off) {
      l.push(...PTS.body);
      return l;
    }
    J.skirt.updateMatrix();
    for (const n of ['halfL', 'halfR']) {
      J[n].updateMatrix();
      M.multiplyMatrices(J.skirt.matrix, J[n].matrix);
      for (const p of SHELL[n]) l.push(p.clone().applyMatrix4(M));
    }
    if (!P.rope)
      for (const k in BLADES)
        if (!P.fl.some((f) => f.n === 'blade' + k)) {
          J['blade' + k].updateMatrix();
          add('blade' + k, M.multiplyMatrices(J.skirt.matrix, J['blade' + k].matrix));
        }
    return l;
  }
  let skirtTurn = 0;
  const own = {},
    held = Object.keys(PTS).map((n) => [n, { p: V(), q: Q() }]);
  function flung({ n, t, to, lie, up, spin, turns, w: whole }) {
    const j = J[n],
      pts = whole ? WITH[n] : PTS[n],
      late = whole ? 0.09 : 0;
    q2.identity();
    const h0 = REST[n].y + (whole ? 0 : 0.3) + lowOf(n, q2, pts),
      [h, k] = thrown(t - late, max(0, h0), up);
    q.slerpQuaternions(q2, lie, ease(k));
    q2.setFromAxisAngle(axis.set(...spin).normalize(), turns * TAU * (1 - (whole ? ease(k / 0.96) : min(1, k / 0.96))));
    q.premultiply(q2);
    const stay = 1 - ease(t / 0.14);
    if (whole) {
      // half a skirt first shoots out sideways, along the plane it was turning in, and only when it is clear of him it rises and turns over
      const kk = 0.88 * (1 - exp(-t / 0.055)) + 0.12 * k,
        y = h - lowOf(n, q, pts);
      v.set(to.x * kk, 0, to.z * k * k);
      q.slerp(own[n].q, stay);
      q2.identity().slerp(J.body.quaternion, stay);
      v.applyQuaternion(q2);
      v.x += own[n].p.x * stay;
      v.z += own[n].p.z * stay;
      v.y += mix(y, own[n].p.y, stay);
      v.y = max(v.y, -lowOf(n, q, pts));
    } else {
      v.set(mix(REST[n].x, to.x, k), 0, mix(REST[n].z, to.z, k));
      v.y = h - lowOf(n, q, pts);
      if (stay > 0) {
        v.lerp(own[n].p, stay);
        q.slerp(own[n].q, stay);
        v.y = max(v.y, -lowOf(n, q, pts));
      }
    }
    N.compose(v, q, ONE);
    if (j.parent !== J.all) N.premultiply(inAll(j.parent, M).invert());
    N.decompose(j.position, j.quaternion, w);
  }
  function apply() {
    const t = P.t,
      wob = P.shake * P.calm,
      calmTop = P.flat ? 0 : 1;
    for (const n in HOME) {
      J[n].position.copy(HOME[n]);
      J[n].quaternion.identity();
    }
    // Skirt, blades, head: first, because they decide how far he can lean.
    J.skirt.rotation.set(P.tz + G.tz.x, 0, -P.tx - G.tx.x);
    q.setFromEuler(J.skirt.rotation);
    J.skirt.quaternion.copy(q).multiply(q2.setFromAxisAngle(SKY, P.spin + G.spin.x));
    skirtTurn = P.spin + G.spin.x;
    J.skirt.position.y = -max(0, min(0.12, P.drop + G.drop.x));
    for (const k in BLADES) {
      const o = max(0, min(1.12, P.open + P['o' + k] + G[k].x));
      J['blade' + k].quaternion.setFromAxisAngle(SKY, 1.12 * (1 - o));
      J['blade' + k].visible = !P.rope;
    }
    if (P.gap > 0.001 && off('buckle') && !P.off)
      for (const [n, e] of [
        ['halfL', 1],
        ['halfR', -1],
      ]) {
        const a = 0.075 * P.gap;
        J[n].quaternion.setFromAxisAngle(SKY, e * a);
        J[n].position.add(v.set(e * 1.8 * sin(a), 0, 1.8 * (cos(a) - 1)));
      } // they turn on the hook at the back
    J.head.quaternion.setFromEuler(qe.set(P.nod + 0.006 * wob * sin(t * 91), P.hy, -P.roll, 'YXZ'));
    J.head.position.x += P.bx;
    J.head.position.z += P.bz;
    J.head.position.y += 1.2 * (abs(P.nod) + abs(P.roll)) * (P.bz || P.roll ? 1 : 0); // a tilted cube rides up on its collar
    J.point.position.y = HOME.point.y - OUT * P.ext;
    // His axis. On the point it turns about the tip, on his boots about the hips.
    let lx = P.lx + G.lx.x * calmTop + 0.012 * wob * sin(t * 83),
      lz = P.lz + G.lz.x * calmTop + 0.012 * wob * sin(t * 97),
      th = hypot(lx, lz);
    const pts = shell(),
      high = mix(MID + P.dy + max(-0.1, G.y.x), MID - OUT * (1 - P.ext), P.tip);
    if (th > 1e-5) {
      lx /= th;
      lz /= th;
    } else {
      lx = 0;
      lz = 1;
    }
    if (P.tip > 0.5 && !P.flat && !P.dead)
      for (const p of pts) {
        const r = p.x * lx + p.z * lz;
        if (r > 0.5) th = min(th, atan2(p.y + high, r));
      }
    qBody.setFromAxisAngle(axis.set(lz, 0, -lx), th).multiply(q2.setFromAxisAngle(SKY, P.yaw));
    v.set(0, high, 0);
    w.copy(v).applyQuaternion(qBody);
    v.lerp(w, P.tip);
    J.body.position.set(P.x + v.x, P.y + v.y, P.z + v.z);
    J.body.quaternion.copy(qBody);
    let low = 0;
    for (const p of pts) low = min(low, v.copy(p).applyQuaternion(qBody).y + J.body.position.y);
    if (P.tip > 0.05)
      for (const p of PTS.point)
        low = min(
          low,
          v
            .copy(p)
            .add(w.set(0, J.point.position.y, 0))
            .applyQuaternion(qBody).y + J.body.position.y,
        );
    if (low < 0) J.body.position.y -= low;
    // Boots on the floor, turned about toe or heel, or in the air with his body.
    const hipAt = (i) =>
      hip
        .set(sides[i] * HIP[0], HIP[1] - MID, 0)
        .applyQuaternion(qBody)
        .add(J.body.position);
    const stand = [0, 1].map((i) => {
      const n = 'RL'[i],
        f = J['foot' + n],
        pitch = P['p' + i],
        a = P['a' + i];
      f.quaternion.setFromEuler(new T.Euler(pitch, P['w' + i], 0, 'YXZ'));
      let fl = 9;
      for (const p of UNDER) fl = min(fl, v.copy(p).applyQuaternion(f.quaternion).y);
      const c = pitch > 0 ? SOLE[3] : SOLE[1];
      f.position
        .set(sides[i] * FOOTX + P['x' + i], P['y' + i] - fl, P['z' + i])
        .add(v.set(0, 0, c * (1 - cos(pitch))).applyAxisAngle(SKY, P['w' + i]));
      if (a > 0) {
        q.set(P['qx' + i], P['qy' + i], P['qz' + i], P['qw' + i])
          .normalize()
          .premultiply(qBody);
        w.set(P['ax' + i], P['ay' + i] - MID, P['az' + i])
          .applyQuaternion(qBody)
          .add(J.body.position)
          .sub(v.set(0, ANKLE, 0).applyQuaternion(q));
        f.position.lerp(w, a);
        f.quaternion.slerp(q, a);
        const l = lowOf('foot' + n, f.quaternion) + f.position.y;
        if (l < 0) f.position.y -= l;
      }
      return a < 0.02 && P['y' + i] < 0.001;
    });
    // Legs too short for the wish? A standing boot pulls him down to it, one in the air comes along.
    const reach = (i) => {
      ankle
        .set(0, ANKLE, 0)
        .applyQuaternion(J['foot' + 'RL'[i]].quaternion)
        .add(J['foot' + 'RL'[i]].position);
      hipAt(i);
      return v.subVectors(hip, ankle).length();
    };
    if (P.tip < 0.5 && !P.dead)
      for (let n = 0; n < 4; n++)
        for (const i of [0, 1]) {
          const d = reach(i);
          if (d > REACH && stand[i]) J.body.position.sub(v.multiplyScalar((d - REACH) / d));
        }
    for (const i of [0, 1]) {
      const n = 'RL'[i];
      const d = reach(i);
      if (d > REACH && !P.dead) {
        J['foot' + n].position.add(v.multiplyScalar((d - REACH) / d));
        reach(i);
      }
      const leg = J['leg' + n];
      leg.position.copy(ankle);
      Y.set(0, 1, 0).applyQuaternion(qBody).multiplyScalar(0.25).add(hip).sub(ankle).normalize();
      X.set(1, 0, 0).applyQuaternion(qBody);
      X.addScaledVector(Y, -X.dot(Y)).normalize();
      Z.crossVectors(X, Y);
      leg.quaternion.setFromRotationMatrix(m0.makeBasis(X, Y, Z));
      J['hip' + n].quaternion.copy(qBody).invert().multiply(leg.quaternion);
      if (P.dead) J['hip' + n].quaternion.identity();
    }
    if (P.hold) {
      J.skirt.updateMatrix();
      M.copy(J.skirt.matrix).invert();
      ['halfR', 'halfL'].forEach((n, i) => {
        const h = P.hold[i];
        if (!h.off) N.compose(h.p, h.q, ONE).premultiply(M).decompose(J[n].position, J[n].quaternion, w);
      });
    }
    J.key.rotation.z = clickKey(t, { every: 1.3 }) * (P.rope || P.dead ? 0 : 1) + P.key + (P.keyTurn ?? 0) + G.key.x;
    if (P.fl.length) {
      for (const f of P.fl) {
        inAll(J[f.n], M).decompose((own[f.n] ??= { p: V(), q: Q() }).p, own[f.n].q, w);
      }
      for (const f of P.fl) flung(f);
      if (P.boom) lastDance(P.boom);
    }
    J.kid.visible = me.rope.cord.mesh.visible = !!P.rope;
    if (P.rope) string();
    L.cracks.visible = P.crack > 0.02;
    if (L.cracks.visible) {
      const k = P.crack * (0.8 + 0.3 * sin(t * 51));
      L.cracks.material.color.setRGB(2.1 * k, 0.62 * k * (0.6 + 0.6 * min(1, k)), 0.03 * k);
    }
    const few = !P.rope && !P.off && left().length < 3,
      blur = few ? clamp01((abs(P.w) - 4) / 14) : 0;
    for (const k in BLADES) {
      const m = me.fans[k];
      m.visible = blur > 0.02 && !noBlade(k);
      m.scale.x = P.w < 0 ? -1 : 1;
      m.material.opacity = 0.8 * blur;
    }
    Object.assign(live, { spin: P.off || P.rope || few ? 0 : P.w, dizzy: P.dizzy });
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
  void held;
  // One rope, ROPE pieces long. What is wound up lies on the skirt, then it goes straight to two small hands, over a shoulder and down to the heap: whatever comes out of the heap goes on the skirt.
  const a0 = V(),
    a1 = V(),
    a2 = V(),
    a3 = V(),
    a4 = V(),
    hands = V(0, 0.36, 0.72).multiplyScalar(KID_SIZE),
    B5 = new T.Matrix4();
  const heapAt = (k, o) => {
    const u = 1 - k / ROPE,
      a = u * TAU * 8.3,
      r = 0.42 + 0.5 * abs(sin(u * 9.2 + 0.4)) + 0.13 * sin(a * 0.7);
    return o.set(
      HEAP.x + cos(a) * r * 1.15 + 0.1 * sin(a * 2.3),
      CORD + 0.62 * u * (1.25 - r) + 0.06 * sin(a * 1.7) ** 2,
      HEAP.z + sin(a) * r,
    );
  };
  // On the skirt, in the space of his body: piece k, when `laid` pieces are on it. `loose` = the coil springs open and comes off.
  const onSkirt = (k, laid, f, loose, o) => {
    const a = f + (laid - k) * STEP,
      b = a - P.spin - G.spin.x,
      side = (((b / (PI / 6) + 0.5) % 1) + 1) % 1,
      r = mix(LAID / cos((side - 0.5) * (PI / 6)), 3.05, loose);
    return o.set(sin(a) * r, -0.17 + (0.37 * k) / ROPE, cos(a) * r);
  };
  const hopTo = (u, a, b, h) => h * hop(clamp01((u - a) / (b - a)));
  function string() {
    const u = P.hu,
      kid = J.kid,
      calm = P.calm,
      lift = beat(u, 2.72, 2.92, 3.55, 3.98),
      near = ease((u - 7.35) / 0.55) * (1 - ease((u - 8.32) / 0.3)),
      away = ease((u - 8.32) / 0.3) * (1 - ease((u - 9.5) / 0.45)),
      tug = beat(u, TUG - 0.12, TUG + 0.02, TUG + 0.2, TUG + 0.42),
      pull = u < 7.2 && !(u > 2.7 && u < 4.2) ? 1 : 0,
      throwing = beat(u, 9.92, 10.02, 10.06, 10.2);
    // The little one: feeds the rope hand over hand, hangs on it when it catches, hops with joy, fetches the ring and drags it home.
    kid.position.copy(KID).multiplyScalar(1 - 0.09 * lift + 0.05 * near);
    kid.position.x += (-0.15 - 0.3 * tug) * away;
    kid.position.z += (1.75 + 0.55 * tug) * away;
    kid.position.y =
      1.15 * lift +
      0.07 * abs(sin(P.laid * 0.24)) * pull +
      hopTo(u, 7.35, 7.52, 0.5) +
      hopTo(u, 7.55, 7.72, 0.5) +
      hopTo(u, 7.75, 7.92, 0.4) +
      hopTo(u, 8.3, 8.46, 0.35) +
      hopTo(u, 9.12, 9.3, 0.4) +
      hopTo(u, 9.5, 9.7, 0.35) +
      hopTo(u, 9.72, 9.92, 0.3);
    const home = atan2(-kid.position.x, -kid.position.z),
      sway = lift * sin((u - 2.8) * 11) * exp(-(u - 2.8) * 1.4);
    kid.rotation.set(
      -0.1 * pull - 0.5 * lift + 0.25 * near - 0.62 * tug - 0.35 * throwing + 0.25 * beat(u, 9.2, 9.3, 9.4, 9.5),
      home - 0.85 * (1 - near) + 0.12 * sin(P.laid * 0.12) * pull,
      0.07 * sin(P.laid * 0.24) * pull + 0.35 * sway * calm,
      'YXZ',
    );
    const reach = 0.13 * sin(P.laid * 0.24) * pull;
    J.kidL.position.set(0, 0.1 * max(0, cos(P.laid * 0.24)) * pull + 0.5 * throwing, reach);
    J.kidR.position.set(0, 0.1 * max(0, -cos(P.laid * 0.24)) * pull + 0.5 * throwing, -reach);
    {
      q.copy(kid.quaternion);
      let l = lowOf('kid', q);
      l -= 0.06;
      if (kid.position.y + l < 0) kid.position.y = -l;
    }
    kid.updateMatrix();
    inAll(J.skirt, B5);
    M.makeRotationY(-skirtTurn);
    B5.multiply(M);
    // Where the rope runs in: the tangent from his hands to the skirt.
    a1.copy(hands).applyMatrix4(kid.matrix);
    const px = a1.x - J.body.position.x,
      pz = a1.z - J.body.position.z,
      f = atan2(px, pz) + acos(min(1, LAID / hypot(px, pz))),
      laid = u > 9.9 ? 0 : P.laid,
      C = REACHES,
      taut = lift;
    const again = clamp01((u - 9.95) / 0.3),
      grip = beat(u, 8.4, 8.5, TUG + 0.42, TUG + 0.55),
      slack = 0.16 * ease((u - 7.76) / 0.07) + 0.2 * ease((u - 7.9) / 0.07),
      knotted = beat(u, 2.75, 2.85, 3.55, 3.62),
      pop = hop(clamp01((u - 3.6) / 0.24));
    onSkirt(laid, laid, f, 0, a0).applyMatrix4(B5);
    heapAt(min(ROPE, laid + C), a2);
    a2.y += 0.5 * knotted;
    a3.copy(a4.set(0.62, 0.62, 0.05).multiplyScalar(KID_SIZE)).applyMatrix4(kid.matrix);
    a4.set(0.3, 0.5, -0.62).multiplyScalar(KID_SIZE).applyMatrix4(kid.matrix);
    const l1 = a0.distanceTo(a1),
      l2 = a1.distanceTo(a3),
      l3 = a3.distanceTo(a4),
      l4 = a4.distanceTo(a2),
      all = l1 + l2 + l3 + l4,
      sag = 0.4 * (1 - taut) * clamp01((ROPE - laid) / 30);
    const inAir = (k, o) => {
      let s = clamp01(k / C) * all;
      if (s < l1) {
        const h = s / l1;
        o.lerpVectors(a0, a1, h);
        o.y -= sag * 4 * h * (1 - h);
      } else if ((s -= l1) < l2) {
        const h = s / l2;
        o.lerpVectors(a1, a3, h);
        o.y += 0.1 * sin(PI * h);
      } else if ((s -= l2) < l3) {
        o.lerpVectors(a3, a4, s / l3);
      } else {
        const h = min(1, (s - l3) / l4);
        o.lerpVectors(a4, a2, h);
        o.y -= 0.9 * (1 - 0.8 * taut) * h * (1 - h);
      }
      o.y = max(CORD, o.y);
      return o;
    };
    me.rope.cord.set((_, o, k) => {
      if (u < 7.7 || again >= 1) {
        const d = k - laid;
        if (d <= 0) onSkirt(k, laid, f, 0, o).applyMatrix4(B5);
        else if (d < C) inAir(d, o);
        else {
          heapAt(k, o);
          o.y += (0.5 * knotted + 0.7 * pop) * max(0, 1 - (d - C) / 40);
        }
        return;
      }
      if (u < 9.95) {
        // He shakes it loose, the low side goes first. It lies round him until the little one leans into it: that side stretches, the rest comes after, and it is a heap again.
        const rk = k / ROPE,
          lie = CORD + 2.57 * CORD * rk,
          side = 0.5 - 0.5 * cos(f + (laid - k) * STEP - KA),
          off = clamp01((u - 7.98 - 0.13 * side) / 0.19);
        onSkirt(k, laid, f, max(slack, ease(off / 0.4)), o);
        const bx = o.x,
          bz = o.z;
        o.y += 0.12 * slack * (1 - off) * (1 + sin(u * 48 + k * 0.05));
        o.applyMatrix4(B5);
        o.y = max(lie, mix(o.y, lie, off * off));
        const flat = ease((off - 0.5) / 0.5);
        if (flat > 0) {
          o.x = mix(o.x, bx, flat);
          o.z = mix(o.z, bz, flat);
          o.y = mix(o.y, lie, flat);
        }
        if (u > 8.36) {
          const d = ROPE - k,
            m = clamp01((u - TUG - 0.2 * side - 0.1 * (1 - rk)) / 0.27),
            e = m * m * (3 - 2 * m);
          heapAt(k, a2w);
          o.lerp(a2w, e);
          o.y += 0.45 * sin(PI * e) * (0.4 + 0.6 * rk);
          if (d < 26 && grip > 0) o.lerp(a1, grip * (1 - ease(d / 26)));
          o.y = max(CORD, o.y);
        }
        return;
      }
      heapAt(k, o);
      if (k < C) {
        const m = ease(clamp01(again * 1.4 - 0.4 * (1 - k / C) * 0.5));
        inAir(k, a2w);
        o.lerp(a2w, m);
        o.y += 1.1 * sin(PI * m) * (1 - k / C);
      }
    });
  }
  const a2w = V();
  // A mouth turned down is in no mood of the kit: the same mouth, upside down (after pounder). Written only when it changes, so the last one read is kept.
  const MOUTH = [68, 108],
    mine = [],
    raw = [];
  let frown = 0;
  function mouth(dt) {
    const u = me.face?.uniforms,
      l = u?.uP?.value;
    if (!l) return;
    frown += (P.sad - frown) * (1 - exp(-dt * 26));
    if (abs(P.sad - frown) < 0.01) frown = P.sad;
    const n = u.uL.value[2].y,
      B = u.uB.value[2];
    let lo = 1e9,
      hi = -1e9;
    if (mine.n !== n || mine.some((y, i) => y !== l[MOUTH[0] + i].y)) {
      raw.length = 0;
      for (let i = 0; i < n; i++) raw.push(l[MOUTH[0] + i].y);
    }
    for (const y of raw) {
      lo = min(lo, y);
      hi = max(hi, y);
    }
    mine.length = 0;
    mine.n = n;
    raw.forEach((y, i) => mine.push((l[MOUTH[0] + i].y = mix(y, lo + hi - y, frown))));
    if (frown) {
      B.y = lo;
      B.w = hi;
    }
  }

  const SOLID = new Set(['t', 'calm', 'off', 'rope', 'dead', 'boom', 'flat', 'hu', 'laid', 'keyTurn', 'w', 'spin']);
  // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows joint by joint (gravitydrop/seam.js), so his own fade is off then.
  let downed = false;
  const carry = makeSeam(me, 'body>hip*>leg*>foot*');
  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      id = k + (s.extra?.act ?? '') + (k === 'idle' && (s.move ?? 0) > 0.01 ? '+' : ''),
      old = P;
    for (const n of ['bladeA', 'buckle', 'bladeB']) {
      if (off(n) && !wasOff[n]) lastLost = n;
      wasOff[n] = off(n);
    }
    aim(s);
    if (id !== wasK || t < wasT) {
      downed = carry.next(s, wasK, wasT);
      from =
        !downed && t >= wasT && t - wasT < 0.12 && !old.fl.length && !P.fl.length && !old.rope && !P.rope ? old : null;
      start = t;
      heard = {};
      rest = 0;
      if (from) {
        const n = old.spin - P.spin;
        rest = n - TAU * Math.round(n / TAU);
        /* the skirt takes the short way round, and more time than the rest of him */ from = { ...old, key: P.key };
      }
    }
    if (rest && t - start < 0.5) P.spin += rest * (1 - ease((t - start) / 0.5));
    wasK = id;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.12) : 0;
    if (left > 0) {
      for (const n in from)
        if (typeof P[n] === 'number' && typeof from[n] === 'number' && !SOLID.has(n)) P[n] = mix(P[n], from[n], left);
      for (const i of [0, 1])
        if (
          P['a' + i] < 0.02 &&
          hypot(from['x' + i] - P['x' + i], from['z' + i] - P['z' + i]) > 0.03 &&
          P['y' + i] < 0.05
        )
          P['y' + i] = max(P['y' + i], 0.07 * sin(PI * left));
    }
    carry.free();
    apply();
    carry.mend(S.time ?? 0);
  }

  // ---- what is heard and seen the moment something happens
  const emit = (n, o) => me.fx?.emit(n, o),
    dust = (x = P.x, z = P.z, n = 4, r = 0.18) => emit('puff', { on: me.root, x, y: 0.05, z, n, r, speed: 1.4 }),
    spark = (x, y, z, dir, n = 8, speed = 4) => emit('sparks', { on: me.root, x, y, z, dir, n, speed });
  const touch = () => {
    const l = hypot(P.lx, P.lz) || 1;
    return [P.x + (P.lx / l) * 3.0, P.z + (P.lz / l) * 3.0, P.lx / l, P.lz / l];
  };
  const seam = (n, speed) => emit('sparks', { on: J.skirt, x: 0, y: 0.1, z: RIM + 0.1, dir: [0, 0.6, 1], n, speed });
  const DO = {
    click: () => {
      spark(0, 0.2, -0.4, [0, 0.6, -1], 3, 2);
      G.drop.v += 0.8;
    },
    clack: () => {
      spark(P.x, 0.05, P.z, [0, 0.5, 1], 9, 4);
      emit('slam', { on: me.root, x: P.x, y: 0.02, z: P.z, r: 0.7, cracks: false, star: false });
      G.drop.v += 2.5;
      for (const k of 'ABC') G[k].v += 3;
    },
    go: () => {
      spark(0, 0.05, 0, [0, 1, 0], 16, 6);
      dust(0, 0, 8, 0.26);
    },
    hop: () => {
      spark(P.x, 0.05, P.z, [1, 0.3, 0], 8, 4);
    },
    clang: () => {
      const [x, z, a, b] = touch();
      emit('slam', { on: me.root, x, y: 0.02, z, r: 1.2, cracks: true, star: false });
      spark(x, 0.05, z, [a, 0.6, b], 14, 6);
      dust(x, z, 7, 0.24);
      G.drop.v += 3;
      G.key.v += 14;
    },
    there: () => {
      emit('clink', { on: J.footL, x: 0, y: 0.2, z: 1.0, dir: [0, 0, 1], r: 0.4 });
    },
    land: () => {
      dust(0.9, 0.2);
      dust(-0.9, 0.2);
      G.drop.v += 2;
      G.y.v -= 1.5;
    },
    caught: () => {
      dust(1.75, 0.2, 4, 0.16);
      G.drop.v += 2.5;
      G.key.v += 7;
    },
    home: () => dust(0.8, 0.2, 2, 0.12),
    pin: () => {
      const e = P.part === 'bladeB' ? -1 : 1;
      if (P.part === 'buckle') seam(16, 6);
      else
        emit('sparks', {
          on: e > 0 ? J.halfL : J.halfR,
          x: e * sin(PI / 3) * PIN,
          y: 0.3,
          z: cos(PI / 3) * PIN,
          dir: [e, 1, 0.5],
          n: 16,
          speed: 6,
        });
      G.key.v += 10;
    },
    buckle: () => {
      emit('sparks', { on: J.body, x: 0, y: 0, z: 2.5, dir: [0, 0.6, 1], n: 22, speed: 7 });
      for (const e of [-1, 1])
        emit('chips', {
          on: J.body,
          x: e * 1.5,
          y: 0,
          z: 2,
          dir: [e, 0.8, 0.4],
          n: 6,
          speed: 5,
          colors: ['red', 'blue', 'brass'],
        });
      dust(0, 0, 7, 0.22);
      G.key.v -= 16;
    },
    edge: () => {
      emit('slam', { on: me.root, x: P.x - 3.1, y: 0.02, z: 0, r: 1.1, cracks: true, star: false });
      dust(P.x - 3.1, 0.6, 8, 0.24);
    },
    cheek: () => {
      dust(P.x - 4, 1.4, 6, 0.24);
      G.key.v += 12;
    },
    leg: () => dust(P.x - 1, 0.5, 3, 0.14),
    thud: () => dust(0, 0, 6, 0.22),
    snag: () => {
      G.drop.v += 2;
      dust(HEAP.x, HEAP.z, 4, 0.16);
    },
    knot: () => {
      dust(HEAP.x, HEAP.z, 5, 0.18);
    },
    ring: () => {
      for (let i = 0; i < 8; i++) dust(2.7 * sin(i * 0.785), 2.7 * cos(i * 0.785), 1, 0.18);
    },
    heap: () => dust(HEAP.x, HEAP.z, 8, 0.24),
    burst: () => {
      emit('blast', { on: me.root, x: 0, y: 2.8, z: 0, r: 1.5, colors: ['red', 'blue', 'yellow', 'steel'] });
      dust(0, 0, 10, 0.32);
    },
    topple: () => spark(2.3, 0.05, 2.4, [1, 0.5, 0], 5, 2),
  };
  function hear(n) {
    if (DO[n]) return DO[n]();
    const k = n.replace(/\d+$/, ''),
      i = +(n.match(/\d+$/)?.[0] ?? 0),
      a = P.spin;
    if (k === 'notch') {
      spark(sin(a) * 1.5, 2.6, 1.5, [0, 1, 1], 5, 2.5);
      G.drop.v += 1.5;
      G.key.v += 5;
      for (const b of 'ABC') G[b].v += 2;
    } else if (k === 'trail') {
      spark(P.x, 0.05, P.z, [cos(i * 2), 0.35, sin(i * 2)], 4, 3);
      if (i % 3 === 0) dust(P.x, P.z, 1, 0.14);
    } else if (k === 'grind') {
      const [x, z, u, w] = touch();
      spark(x, 0.05, z, [-w, 0.4, u], 5, 3.5);
    } else if (k === 'wob') {
      dust(P.x, P.z, 1, 0.12);
    } else if (k === 'seam') {
      if (off('buckle')) {
        seam(6, 3);
        G.drop.v += 1;
      }
    } else if (k === 'lump') {
      emit('slam', { on: me.root, x: P.x, y: 0.02, z: P.z, r: 0.42, cracks: false, star: false });
      G.drop.v += 1.5;
      G.key.v += 4;
    } else if (k === 'swish' && left().length < 3) {
      for (const b of left()) {
        const mid = P.spin + BLADES[b] + 0.95;
        emit('slash', {
          on: J.body,
          x: 0,
          y: -0.42,
          z: 0,
          axis: [0, 1, 0],
          dir: [sin(mid), 0, cos(mid)],
          r: 1.66,
          sweep: 1.9,
          wide: 0.05,
          life: 0.24,
          color: 'cream',
        });
      }
      dust(P.x, P.z, 4, 0.18);
    } // an arc begins at a blade that is there
    else if (k === 'swish') {
      for (const [mid, r, wide, sweep, life] of [
        [0.3, 1.66, 0.05, 2.3, 0.24],
        [-0.5, 1.56, 0.02, 1.5, 0.2],
      ])
        emit('slash', {
          on: J.body,
          x: 0,
          y: -0.42,
          z: 0,
          axis: [0, 1, 0],
          dir: [sin(mid), 0, cos(mid)],
          r,
          sweep,
          wide,
          life,
          color: 'cream',
        });
      dust(P.x, P.z, 4, 0.18);
    } else if (k === 'slip') {
      G.A.v -= 3;
      G.B.v += 2;
      G.key.v += 6;
      G.drop.v += 0.8;
    } else if (k === 'thump') {
      emit('slam', { on: me.root, x: P.x, y: 0.02, z: P.z, r: 0.5 + 0.08 * i, cracks: i > 2, star: false });
      G.drop.v += 2;
      G.key.v += 6;
    } else if (k === 'clap') {
      for (const b of 'ABC') G[b].v += 1.5;
      const e = !noBlade('A') ? 1 : !noBlade('B') ? -1 : 0;
      if (i % 2 && e) emit('sparks', { on: J.skirt, x: 2.6 * e, y: 0, z: 1, dir: [e, 0.6, 0.3], n: 3, speed: 2.5 });
    } else if (k === 'tap' || k === 'step') {
      if (i % 2) emit('puff', { on: me.root, x: P.x, y: 0.04, z: P.z - 0.3, n: 1, r: 0.1, speed: 0.6 });
    } else if (k === 'stamp') {
      dust(sides[i % 2] * 0.8, 0.3, 4, 0.18);
      G.drop.v += 1.5;
    } else if (k === 'shut') {
      spark(0, 4.2, 3.2, [0, 1, 0.6], i ? 6 : 12, i ? 3 : 4.5);
      G.key.v += i ? 6 : 12;
      G.C.v += 5;
    } else if (k === 'laid') {
      for (const e of sides) dust(e * 2.4, 3.6, 3, 0.16);
      G.key.v += 5;
    } else if (k === 'patter') dust(KID.x, KID.z, 2, 0.1);
    else if (k === 'rain') dust(3 * sin(i * 2.4), 2.6 * cos(i * 2.1), 5, 0.2);
  }

  // ---- time passes
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    turned = Q(),
    root = V(),
    rootWas = V();
  let seen = 0,
    spun = 0,
    fast = 0,
    turnd = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1;
      J.head.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.head.matrixWorld).divideScalar(size);
      J.body.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        acc.copy(top).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 160)
          .applyQuaternion(turned);
        vel.copy(v);
      } else vel.set(0, 0, 0);
      was.copy(top);
      seen = 1;
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      const a = P.fl.length > 5 ? acc.set(0, 0, 0) : acc.multiplyScalar(P.calm),
        step = P.spin - spun - TAU * Math.round((P.spin - spun) / TAU),
        v1 = max(-40, min(40, step / dt)),
        jerk = abs(v1 - fast) < 60 ? v1 - fast : 0,
        slowly = 1 - min(1, abs(v1) / 14);
      spun = P.spin;
      fast = v1;
      const top0 = P.tip > 0.5 ? 0 : 1;
      if (!top0 || P.flat) {
        G.lx.was = G.lz.was = null;
      }
      run(G.lx, dt, P.lx, a.x * 0.03 * top0);
      run(G.lz, dt, P.lz, a.z * 0.03 * top0);
      run(G.y, dt, P.dy, -a.y * 0.04);
      run(G.tx, dt, P.lx * top0, -a.x * 0.02 * slowly);
      run(G.tz, dt, P.lz * top0, -a.z * 0.02 * slowly);
      run(G.drop, dt, 0, a.y * 0.12 * slowly);
      if (slowly < 0.5) G.spin.was = null;
      turnd += step;
      run(G.spin, dt, turnd);
      for (const k of 'ABC') run(G[k], dt, 0, -jerk * 1.6 * P.calm);
      run(G.key, dt, 0, -a.x * 0.4);
      const b = floor(((S.time ?? 0) + 1.1) / 2.96);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face?.blink?.();
      }
      for (const n in P.on) if (!heard[n]) hear(n);
      for (const n in heard) if (!P.on[n]) delete heard[n];
      for (const n in P.on) heard[n] = true;
      carry.free();
      apply();
      carry.mend(S.time ?? 0);
    }
    me.face?.tick?.(dt);
    mouth(dt);
  }
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.lx.v += 1.6 * x * power;
      G.lz.v += 1.6 * z * power;
      G.spin.v += 4 * x * power;
      G.drop.v += 2 * power;
      G.key.v += 8 * power;
      for (const k of 'ABC') G[k].v += 3 * power;
    },
  };
}
