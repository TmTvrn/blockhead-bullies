// How Marbler moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints and balls, `tick()` lets the springs run.
// The balls are never faked: each has a place on one closed way, measured in turns of the screw (`c`): 0..3 up the tube, 3..3.5 through the spout, 3.5..6.5 round his head,
// 6.5..7 into the foot. Six are steel; the place of the seventh stays empty, for the gold one (ball 0) lies on his head. The hand turns the crank, the crank the shaft, the shaft the gear, the gear the screw.
import { split } from '../gravitydrop/split.js';
import { makeSeam } from '../gravitydrop/seam.js';
import * as T from 'three';
import { ease, clamp01, mix, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { weld } from '../../kit/weld.js';
import {
  BODY,
  PIV,
  LEAN,
  REST,
  BALL,
  N,
  PITCH,
  S0,
  RB,
  TOP,
  HOME,
  TREAD,
  HIP,
  ANKLE,
  SHOULDER,
  L1,
  L2,
  CRANK,
  ARM,
  GRIP,
  DIMPLE,
  GEARS,
  KIDS,
  side,
  WAY,
  onWay,
} from './model.js';
const { exp, floor, hypot, sqrt, atan2 } = Math,
  U = 1 / SCALE,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion(),
  TAU = 2 * PI,
  mod = (a, n) => ((a % n) + n) % n;
const WALK = 1.5 * U,
  PACE = 0.8,
  F = 0.25,
  SPLAY = 0.85,
  OPEN = 1.85; // idle turns a second; how far into a turn the screw stands when he is loaded; how far two balls on one turn lie apart
export const CARD = {
  name: 'Marbler',
  line: 'He has seven marbles, counts them all day, and always loses the same one: it is lying on his head.',
  weapon: 'Cranks his screw lift full, tips the glass tube over his shoulder and lets the whole herd go.',
  tool: 'Knock the brass latch pin out of the trunnion while the tube is tipped: it falls off his shoulder and the marbles run away.',
  helps:
    'The gutter round his head is the best slide in the valley: he lifts the little ones up, one by one, again and again.',
  size: [1.75, 3.6, 12],
};
const T_WIND = 2.3,
  T_STRIKE = 1.0,
  T_REC = 10.4,
  T_FLICK = 4.6,
  T_DIS = 6.7,
  T_SUR = 4,
  T_HELP = 5.4,
  T_FID = 8.4,
  T_DIE = 2.6;
export const REEL = {
  'Stampede!': [
    ['notice', 0.6],
    ['wind', T_WIND],
    ['strike', T_STRIKE],
    ['recover', T_REC],
  ],
  'Flick!': [
    ['notice', 0.4],
    ['act', T_FLICK, { extra: { act: 'flick' } }],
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
const snap = (s, quick = 0.07, ring = 0.25) =>
  s <= 0 ? 0 : ease(s / quick) + (s > quick ? ring * sin((s - quick) * 42) * exp(-(s - quick) * 13) : 0);
// Thrown up with `up` from height h: [height, way 0..1, landings].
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
// A steel ball bounces better: [height, landings].
function bounce(t, h, up = 0, keep = 0.52, g = 62) {
  let v = up,
    y = h,
    n = 0;
  for (; n < 6; n++) {
    const T1 = (v + sqrt(max(0, v * v + 2 * g * y))) / g;
    if (t < T1) return [max(0, y + v * t - (g * t * t) / 2), n];
    t -= T1;
    v = (g * T1 - v) * keep;
    y = 0;
    if (v < 1.2) break;
  }
  return [0, n + 1];
}
// Where each ball of the herd comes to rest: a fan; and where they run when the tube falls.
const FAN = [2, 0, 4, 1, 5, 3].map((k, j) => {
  const a = -0.42 + 0.168 * k,
    l = 6.9 + 0.5 * sin(j * 2.4 + 0.5);
  return V(sin(a) * l + 0.4, BALL, cos(a) * l);
});
const LOST = [2, 0, 4, 1, 5, 3].map((k, j) => {
  const a = -2.0 + 0.8 * k + 0.12 * sin(j * 5),
    l = 5.6 + 1.5 * abs(sin(j * 1.7 + 1));
  return V(sin(a) * l + 0.4, BALL, cos(a) * l + 0.3);
});
const FAR = V(0.35, BALL, 5.8); // where his great throw ends
// Slots of the full tube from below: [turn, side]. The gap in the middle, in front, belongs to the gold one.
const SLOT = [
    [0, -1],
    [0, 1],
    [1, -1],
    [2, -1],
    [2, 1],
    [3, -1],
  ],
  GAP = [1, 1],
  ALL = SLOT.length;

export function makeActing(me) {
  weld(me);
  split(me, me.balls, N, (i) => i);
  split(me, 'cuff', 2, me.cuffs); // seven balls; two rings with only the glass between them // nothing leaves me.root when he bursts: the joints fly, the one skin goes with them
  const J = me.joints,
    live = (me.live = { dizzy: 0 });
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    hop: 0,
    turn: 0,
    aim: 0,
    tip: 0,
    swing: 0,
    out: 0,
    scoop: 0,
    lid: 0,
    back: 0,
    turns: 0,
    rattle: 0,
    bump: 0,
    shake: 0,
    heat: 0,
    dizzy: 0,
    crack: 0,
    dead: 0,
    crown: 0,
    jump: 0,
    stance: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    p0: 0,
    w0: 0,
    x1: 0,
    y1: 0,
    z1: 0,
    p1: 0,
    w1: 0,
  });
  let P = Object.assign(fresh(), { F: {}, on: {}, fl: [], h: [], balls: null, kids: -1, gi: 0 }),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    wasM = 0,
    S = { time: 0, phase: 'idle', p: 0 },
    speed = null,
    winks = 0,
    heard = {},
    lap = 0,
    gi = 0;
  const G = {
    aim: spring(15, 0.16, 0.22, 0.3),
    tip: spring(13, 0.14, 0, 0.14),
    rx: spring(11, 0.24, 0.25, 0.22),
    rz: spring(10, 0.2, 0.25, 0.22),
    y: spring(16, 0.26, 0.25, 0.2),
    lid: spring(30, 0.16, 0.3, 0.6),
    crown: spring(34, 0.12, 0, 0.12),
    swing: spring(9, 0.12, 0, 0.8),
    swing2: spring(8, 0.12, 0, 0.8),
  };

  // ---- corners of each piece, for falls: the outermost points in 386 directions
  const skip = new Set(['cracks', 'face', 'balls', 'little ones', 'belt']),
    dirs = [];
  for (let x = -4; x < 5; x++)
    for (let y = -4; y < 5; y++)
      for (let z = -4; z < 5; z++) if (max(abs(x), abs(y), abs(z)) === 4) dirs.push(V(x, y, z).normalize());
  me.root.updateMatrixWorld(true);
  const corners = (root, more = [], extra = []) => {
    const seen = new Map(),
      back = J[root].matrixWorld.clone().invert(),
      M = new T.Matrix4(),
      v = V(),
      best = dirs.map(() => [-1e9, null]);
    for (const n of [root, ...more])
      for (const m of J[n].children) {
        if (!m.isMesh || skip.has(m.name)) continue;
        M.multiplyMatrices(back, m.matrixWorld);
        const A = m.geometry.attributes.position;
        for (let i = 0; i < A.count; i++) {
          v.fromBufferAttribute(A, i).applyMatrix4(M);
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
            .map((x) => x.toFixed(3))
            .join(),
          p,
        );
    return [...seen.values(), ...extra];
  };
  const belt = [];
  for (const [z, y] of [
    [1.12, 0.6],
    [-1.12, 0.6],
    [0, 1.4],
  ])
    for (let i = 0; i < 12; i++)
      for (const x of [-0.48, 0.48])
        belt.push(V(x, y + 0.6 * cos((i * PI) / 6) * (y > 1 ? 0.83 : 1), z + 0.6 * sin((i * PI) / 6)));
  const PTS = {
    body: corners('body'),
    crown: corners('crown'),
    crank: corners('crank'),
    latch: corners('latch'),
    tube: corners('tube', ['screw', 'pinion', 'gate', 'cap', 'cuff']),
    upper: corners('upper'),
    fore: corners('fore'),
    hand: corners('hand', ['f0', 'f1', 'f2', 'thumb']),
  };
  for (const n of ['L', 'R']) {
    PTS['slide' + n] = corners('slide' + n);
    PTS['shank' + n] = corners('shank' + n);
    PTS['tread' + n] = corners('tread' + n, ['wheel' + n + 0, 'wheel' + n + 1], belt);
  }
  const RESTAT = {};
  for (const n in PTS) {
    const o = V();
    for (let j = J[n]; j && j !== J.all; j = j.parent) o.add(j.position);
    RESTAT[n] = o;
  }
  const v0 = V(),
    lowOf = (n, q) => {
      let y = 1e9;
      for (const p of PTS[n]) y = min(y, v0.copy(p).applyQuaternion(q).y);
      return y;
    };

  // ---- wishes
  const cue = (name, when) => {
    if (when) P.on[name] = true;
  };
  const fling = (n, t, to, lie, up = 14, spin = [1, 0, 0], turns = 1) => {
    if (t > 0) P.fl.push({ n, t, to, lie, up, spin, turns });
  };
  // Hand: where (b = goes with the body, a = stands in the room), its wrist or what it holds (`hold`), where the fingers point, where the back of the hand looks.
  const hand = (k, w, p, f, n, curl = 0.3, o = {}) => {
    if (w > 0) P.h.push({ k, w: min(1, w), p, f, n, curl, spread: 0, thumb: 0.2, ...o });
  };
  const hang = (w = 1) => hand('b', w, [-2.75, 2.75, 0.25], [-0.12, -1, 0.12], [-1, 0.1, 0.2], 0.35);
  const hip = (w = 1) => hand('b', w, [-2.35, 2.62, 0.35], [0.75, -0.6, 0.2], [-0.5, -0.3, 0.9], 0.5);
  // Lifts a tread and lets it down: k 0..1, up and forward.
  const lift = (i, y, pitch = 0, z = 0) => {
    P['y' + i] += y;
    P['p' + i] += pitch;
    P['z' + i] += z;
  };
  const roll = (z) => {
    P.z += z;
    P.z0 += z;
    P.z1 += z;
  };

  // ---- balls: `P.balls(i, out)` says where ball i is, in the space of `all`; ball 0 is the gold one. Matrices are ready when it is called.
  const MT = new T.Matrix4(),
    MB = new T.Matrix4(),
    HP = V(),
    inTube = (s, phi, r, out) => out.set(sin(phi) * r, s, cos(phi) * r).applyMatrix4(MT),
    onBody = (p, out) => out.copy(p).sub(B0).applyMatrix4(MB),
    B0 = V(...BODY),
    a1 = V(),
    a2 = V(),
    DIM = V(...DIMPLE);
  const spout = (out) => out.set(-1.45, 2.9, 0).applyMatrix4(MT),
    long = WAY.long;
  const brow = (d, out, up = 0) => {
    onWay(d, out);
    out.y += up + P.bump * abs(sin(P.t * 17 + d * 2.3));
    return onBody(out, out);
  };
  // The whole closed way.
  function way(c, out, phi = 0) {
    c = mod(c, N);
    const j = P.rattle * sin(P.t * 43 + floor(c) * 1.9);
    if (c < 2.75) {
      const k = ease(c / 0.12);
      phi = mix(PI, phi, k) + 0.4 * j;
      return inTube(S0 + PITCH * (c + (phi / TAU) * (c < 0.12 ? 0 : 1)), phi, RB, out);
    }
    if (c < 3) {
      const k = ease((c - 2.75) / 0.25);
      return inTube(mix(S0 + PITCH * c, 2.98, k), mix(phi, -PI / 2, k), mix(RB, 1.2, k), out);
    }
    if (c < 3.5) {
      const k = (c - 3) / 0.5;
      spout(a1);
      brow(0.1, a2);
      out.lerpVectors(a1, a2, k);
      out.y = mix(a1.y, a2.y, k * k);
      return out;
    }
    if (c < 6.5) return brow(((c - 3.5) / 3) * long, out);
    const k = (c - 6.5) / 0.5;
    brow(long, a1);
    if (k < 0.6) {
      inTube(-1.0, PI, 1.4, a2);
      out.lerpVectors(a1, a2, k / 0.6);
      return out;
    }
    inTube(-1.0, PI, mix(1.4, RB, (k - 0.6) / 0.4), out);
    return out;
  }
  const cOf = (i, turns) => mod(i + P.gi + turns, N);
  const loop = (i, out) => way(cOf(i, P.turns), out);
  // The crank stood still from turn `t0` on, `tau` seconds ago: what lies on the gutter runs on to its end and waits there in a row. Whoever's turn comes goes on.
  const queue = (t0, tau) => (i, out) => {
    let c = cOf(i, t0);
    const go = P.turns - t0,
      spot = long - 0.45 - 0.86 * floor(6.5 - c),
      on = ((c + go - 3.5) / 3) * long;
    if (c >= 2.85 && c < 3.5) {
      const u = c + 2.2 * tau;
      if (u < 3.5 && c + go < 3.5) return way(u, out);
      if (c + go < 6.5) return brow(max(min(spot, 0.1 + 3.4 * max(0, tau - (3.5 - c) / 2.2)), on), out);
    }
    if (c >= 3.5 && c < 6.5 && c + go < 6.5) {
      const d0 = ((c - 3.5) / 3) * long;
      return brow(max(on, min(max(spot, d0), d0 + 3.4 * tau)), out);
    }
    return way(c >= 6.5 && go < 0.3 ? min(6.99, c + max(go, tau * 1.5)) : c + go, out);
  };
  const slot = (r, out, [k, s] = SLOT[r]) => {
    const phi = s * SPLAY + P.rattle * 0.3 * sin(P.t * 47 + k);
    return inTube(S0 + PITCH * (k + F + phi / TAU), phi, RB, out);
  };
  const head = (out, up = 0) => {
    onBody(a1.copy(DIM), out);
    out.y += up + 0.6 * P.bump * abs(sin(P.t * 17));
    return out;
  };
  // Counting: seven turns, then the empty place is on his brow and the crank stands still for a while. W(x) = turns done after x seconds.
  const GAPAT = 4.2,
    PAUSE = 2.7,
    ROUND = N / PACE + PAUSE,
    W = (x) => GAPAT + N * floor(x / ROUND) + min(N, PACE * mod(x, ROUND)),
    unW = (y) => {
      const k = y - GAPAT,
        n = floor(k / N + 1e-9);
      return n * ROUND + max(0, k - n * N) / PACE;
    };
  // Rolls over the floor from a to b.
  const floorRun = (a, b, k, out) => {
    out.lerpVectors(a, b, k);
    return out;
  };

  // ---- clips
  function aim({ time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, reduce = false, extra = NONE }) {
    P = fresh();
    P.F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 };
    P.on = {};
    P.fl = [];
    P.h = [];
    P.kids = -1;
    P.cranks = 1;
    P.gi = gi;
    extra = extra ?? NONE;
    p = clamp01(p);
    P.t = t;
    const f = P.F,
      calm = (P.calm = reduce ? 0.35 : 1),
      turn = (at) => W(at + lap) - gi;
    P.turns = turn(t);
    P.balls = loop;
    P.key = k;
    P.seam = 0.35;
    P.gold = 0;
    if (k === 'idle' || k === 'notice') idle(t, m, k, p, f, flash);
    if (k === 'wind') wind(p * T_WIND, t, f, calm, turn(t - p * T_WIND));
    else if (k === 'strike') strike(p * T_STRIKE, t, f, calm, turn(t - p * T_STRIKE));
    else if (k === 'recover') recover(p * T_REC, t, f, calm, turn(t - p * T_REC));
    else if (k === 'laugh') laugh(p * 2.4, t, f, calm, turn(t - p * 2.4));
    else if (k === 'gasp') {
      const s = p * 0.8,
        d = snap(s, 0.08, 0.2) * (1 - ease((s - 0.62) / 0.18));
      P.turns = turn(t - s);
      const q = clamp01(s / 0.55);
      P.balls = (i, o) => {
        loop(i, o);
        const c = cOf(i, P.turns);
        if (c > 3.5 && c < 6.5) o.y += (1.1 + 0.4 * sin(i * 2.6)) * hop(q) ** 0.6;
        return o;
      };
      P.y = 0.2 * d;
      P.hop = 0.42 * hop(clamp01(s / 0.3));
      P.rx = -0.22 * d;
      P.aim = -0.16 * d;
      P.lid = 0.75 * d;
      P.p0 = P.p1 = -0.12 * d;
      hand('b', d, [-1.75, 3.0, 2.25], [0.93, 0.36, 0], [0, 0, 1], 0.1, { thumb: 0 });
      f.mood = 'shock';
      f.brow = 1;
      cue('jolt', s > 0.02);
    } else if (k === 'panic') {
      const s = p * 1.3,
        q = t * 7.4,
        z = sin(q),
        T0 = turn(t - s);
      P.turns = T0 + 0.35 * sin(s * 15);
      P.balls = queue(T0, 0);
      P.ry = 0.34 * z;
      P.x = 0.3 * z;
      P.rz = -0.12 * cos(q);
      P.aim = 0.16 * sin(t * 21);
      P.bump = 0.35;
      P.rattle = 1;
      P.lid = 0.5 * abs(sin(t * 18));
      for (const i of [0, 1]) {
        const u = sin(t * 24 + i * PI);
        lift(i, 0.3 * max(0, u) * calm, 0.12 * u);
      }
      hand('b', 1, [-2.44, 4.72 + 0.07 * sin(t * 30), 0.95], [0.1, 1, 0.04], [-1, 0.12, 0.1], 0.45, { spread: 0.25 });
      f.mood = 'shock';
      f.look = z;
      f.up = 0.5;
      cue('clatter' + floor(t * 6), true);
    } else if (k === 'ouch') {
      const s = p * 0.5,
        r = snap(s, 0.05, 0) * (1 - ease((s - 0.12) / 0.34)),
        a = extra.from ?? 0,
        w = sin(a) >= 0 ? 1 : -1;
      P.turns = turn(t - s);
      P.rx = -0.34 * r;
      P.rz = 0.16 * r * w;
      P.y = -0.12 * r;
      roll(-0.4 * ease(s / 0.12) * (1 - ease((s - 0.25) / 0.25)));
      P.p0 = P.p1 = -0.2 * beat(s, 0.02, 0.09, 0.13, 0.3);
      P.aim = 0.2 * r * cos(s * 26);
      P.lid = 0.6 * beat(s, 0, 0.06, 0.1, 0.32);
      P.bump = 0.6 * r;
      P.rattle = r;
      hand('b', r, [-3.1, 3.7, 0.6], [-0.5, 0.7, 0.5], [0, 0.5, -0.8], 0.1, { spread: 0.4 });
      f.mood = s < 0.3 ? 'stun' : 'dazed';
      cue('ring', true);
    } else if (k === 'stun') dizzy(p * 2, t, f, calm, turn(t - p * 2));
    else if (k === 'sleep') {
      const b = 0.5 + 0.5 * sin(t * 1.6);
      P.turns = turn(0);
      P.balls = queue(P.turns, 9);
      P.y = -0.4 - 0.08 * b;
      P.rx = 0.16 + 0.05 * b;
      P.aim = 0.12 + 0.05 * b;
      P.lid = 0.15 * b;
      hang();
      f.mood = 'sleepy';
    } else if (k === 'fume') {
      const s = p * 3,
        i = floor(s),
        q = s - i;
      P.turns = turn(t) + 2 * s;
      if (p < 1) lift(i % 2, 0.5 * sin(PI * min(1, q * 1.3)), -0.25 * sin(PI * q));
      P.y = 0.08 * sin(PI * q);
      P.lid = 0.4 * abs(sin(t * 21));
      P.rattle = 0.7;
      P.bump = 0.2;
      f.mood = 'rage';
      cue('stamp' + i, q > 0.75);
    } else if (k === 'held' || k === 'thrown') {
      P.y = 0.5;
      P.turns = turn(0);
      P.balls = queue(P.turns, 9);
      for (const i of [0, 1]) {
        const q = sin(t * 15 + i * PI);
        lift(i, 0.75 + 0.2 * q, -0.4 * q, 0.35 * q);
      }
      P.rz = 0.1 * sin(t * 7);
      P.aim = 0.2 * sin(t * 9);
      hand('b', 1, [-3.2, 5 + 0.3 * sin(t * 19), 0.6], [-0.4, 1, 0], [0, 0, -1], 0.1, { spread: 0.4 });
      if (k === 'thrown') P.turn = p * 6;
      f.mood = 'shock';
    } else if (k === 'die') die(p * T_DIE, t, f, calm, turn(t - p * T_DIE));
    else if (k === 'act') {
      const [fn, len] = {
        flick: [flick, T_FLICK],
        fidget: [fidget, T_FID],
        disarmed: [disarmed, T_DIS],
        surrender: [surrender, T_SUR],
        helps: [helps, T_HELP],
      }[extra.act] ?? [() => {}, 1];
      fn(p * len, t, f, calm, turn(t - p * len));
    }
    if (!P.gold) {
      const rest = P.balls;
      P.balls = (i, o) => (i ? rest(i, o) : head(o));
    }
    if (k === 'idle' && flash > 0.42) f.mood = 'stun';
    if (k === 'idle' || k === 'recover') {
      P.rx -= 0.14 * clamp01(flash);
      P.lid += 0.3 * clamp01(flash);
    }
  }

  // Turning the crank and counting. His eyes run with a ball over his brow, he nods it off; now and then he looks at you, to see whether you count, too.
  function idle(t, m, k, p, f) {
    const w = 1 - min(1, m * 2),
      x = mod(t + lap, ROUND),
      q0 = x - N / PACE,
      a = P.turns * TAU,
      u = mod(P.turns + 0.5, 1),
      here = mix(1, -1, ease(clamp01(u / 0.82))) * (u > 0.82 ? 1 - 2 * ease((u - 0.82) / 0.18) : 1); // here: the ball that runs over his brow
    P.balls = queue(
      floor((t + lap) / ROUND) * N + GAPAT - gi,
      t + lap < 0 ? 9 : x + (x < N / PACE ? PAUSE : -N / PACE),
    );
    if (q0 >= 0) P.balls = queue(P.turns, q0);
    P.y = 0.045 * cos(a) * w;
    P.rz = (0.03 * sin(a) + 0.025 * sin(t * 1.1)) * w;
    P.ry = 0.03 * cos(a) * w;
    P.x = 0.05 * sin(1.1 * t) * w;
    P.aim = 0.02 * sin(a + 1) * w;
    if (k === 'idle' && q0 < 0 && w > 0) {
      const nod = beat(u, 0.3, 0.42, 0.5, 0.72);
      f.look = here;
      f.up = 0.9;
      P.rx += (0.13 * nod - 0.05) * w;
      P.y -= 0.1 * nod * w;
      P.ry += 0.09 * here * w;
    }
    // One place is empty. Finger on it, left, right, scratching his head just beside the gold one; well, once more from the start.
    if (k === 'idle' && q0 >= 0 && w > 0) {
      const s = q0,
        pt = beat(s, 0.02, 0.24, 0.72, 0.9),
        scan = span(s, 0.8, 1.45, 0.12),
        scr = beat(s, 1.35, 1.62, 2.15, 2.4),
        z = sin((s - 0.8) * 9.6);
      f.mood = s < 0.12 ? 'idle' : s < 0.75 ? 'shock' : s < 1.45 ? 'idle' : s < 2.2 ? 'dazed' : 'grit';
      f.brow = 1;
      f.up = s < 0.8 ? 0.9 : s < 1.45 ? 0.2 : 0.7;
      f.look = s < 0.8 ? 0.2 : s < 1.45 ? z : 0;
      P.y += w * (0.12 * beat(s, 0.05, 0.12, 0.2, 0.4) - 0.08 * scr);
      P.rx += w * (-0.1 * pt + 0.05 * scr);
      P.ry += w * 0.22 * z * scan;
      P.rz += w * (0.13 * scr - 0.05 * pt);
      hand('b', pt * w, [-1.35, 5.75 + 0.07 * sin(s * 26) * pt, 2.0], [0.88, 0.42, -0.25], [-0.35, 0.8, 0.5], 1.45, {
        point: 1,
        thumb: 1,
      });
      hand(
        'b',
        scr * w,
        [-1.45, 6.45 + 0.08 * sin(s * 30), 0.0],
        [0.93, 0.05 + 0.15 * sin(s * 30), 0.0],
        [-0.1, 1, 0.1],
        0.7,
        { spread: 0.1 },
      );
      cue('gap', s < 0.5);
    }
    if (m > 0.01) {
      // A stubborn little tractor: left tread, right tread; the body turns with each push, the hip on that side gives, the heavy tube swings late, his eyes run round with the balls.
      const v = min(1, m * 1.4),
        q = t * 1.15 * TAU,
        c = cos(q),
        n = sin(q),
        push = 1 - abs(c) ** 3;
      P.z0 += 0.3 * n * v;
      P.z1 -= 0.3 * n * v;
      P.w0 += 0.09 * n * v;
      P.w1 += 0.09 * n * v;
      P.ry += 0.27 * n * v;
      P.rz += 0.13 * c * v;
      P.x += -0.16 * c * v;
      P.y += (0.1 * push - 0.12) * v;
      P.rx += (0.15 + 0.07 * sin(2 * q + 0.6)) * v;
      P.p0 -= 0.13 * max(0, c) * v;
      P.p1 -= 0.13 * max(0, -c) * v;
      P.aim += (0.04 + 0.08 * sin(2 * q - 0.9)) * v;
      P.tip += (0.1 - 0.17 * sin(q - 1.1)) * v;
      P.bump = 0.05 * v;
      P.lid = 0.16 * v * max(0, sin(2 * q));
      f.look = here;
      f.up = 0.75;
      f.mood = 'grit';
      cue('chug' + floor(mod(2 * q, 2 * TAU) / TAU), true);
    }
    if (k === 'notice') {
      const s = p * 0.6,
        d = beat(s, 0.06, 0.16, 0.36, 0.56),
        c = max(beat(s, 0.12, 0.17, 0.2, 0.26), beat(s, 0.3, 0.35, 0.38, 0.46));
      P.rx += 0.16 * d;
      P.y += 0.12 * d;
      P.lid = 0.6 * c;
      f.mood = s < 0.12 ? 'shock' : 'smug';
      f.brow = -0.6;
      f.look = 0;
      f.up = 0;
      cue('clack0', s > 0.24);
      cue('clack1', s > 0.43);
    }
  }

  // ---- Stampede!
  const AIM = 0.6,
    FULL = 1.32,
    LEVEL = 1.36,
    LOW = -0.36,
    SLID = -0.9,
    SIDE = 0.3,
    WIDE = 0.28,
    SWING = 0.16,
    KICKUP = 1.1; // tube down (added to its rest); when it is loaded; tube at the shot: 8 degrees down, so that the herd dives under his face; body at the shot; turned to the side of the tube, tube held off: the face stays free, seen from there, too
  function wind(u, t, f, calm, T0) {
    const X = 3 + mod(F - T0, 1),
      lev = ease((u - 2.08) / 0.16),
      q = clamp01(u / FULL),
      E = q * q * (3 - 2 * q) * 0.35 + 0.65 * q ** 1.6,
      down = snap(u - 1.42, 0.2, 0.12),
      pull = ease((u - 1.62) / 0.36),
      hold = ease((u - 1.95) / 0.12),
      wob = hold * calm;
    P.turns = T0 + X * E;
    const a = P.turns * TAU,
      fast = beat(u, 0.05, 0.6, FULL - 0.06, FULL + 0.04);
    // He throws his weight into the crank, faster and faster.
    P.y = -0.14 * fast + 0.13 * cos(a) * fast;
    P.rz = 0.09 * sin(a) * fast;
    P.rx = 0.1 * fast + 0.05 * sin(a) * fast;
    P.rattle = 0.5 * fast;
    P.aim = 0.05 * sin(a * 2) * fast;
    P.lid = 0.12 * fast * abs(sin(a)) + 0.3 * beat(u, FULL - 0.02, FULL + 0.03, FULL + 0.05, FULL + 0.12);
    if (u < FULL) {
      const c = mod(P.turns, 1);
      f.look = mix(1, -1, c);
      f.up = 0.9;
      f.mood = u < 0.5 ? 'smug' : u < 1.0 ? 'grit' : 'manic';
      for (let i = 0; i < 6; i++) cue('pull' + i, P.turns - T0 > i + 0.5);
    } else {
      f.mood = u < 1.6 ? 'angry' : 'rage';
      f.brow = -1;
      f.glow = pull;
      f.up = -0.1;
    }
    // Down comes the tube. The lid holds; the screw winds itself out behind against its spring.
    P.aim += AIM * down + 0.22 * pull;
    P.aim = mix(P.aim, LEVEL, lev);
    P.rx = P.rx * (1 - down) + (0.14 * down - 0.36 * pull);
    P.rx = mix(P.rx, 0, lev);
    P.y += -0.1 * down - 0.12 * pull;
    P.y = mix(P.y, LOW, lev);
    P.rz += -0.07 * down;
    P.ry = SIDE * down;
    P.tip = 0.34 * down;
    P.out = WIDE * down;
    P.swing = SWING * down;
    roll(SLID * pull);
    P.back = HOME * (0.15 * floor(pull * 6.99) + 0.1 * pull);
    P.back = min(HOME, P.back);
    P.shake = wob;
    P.rattle += 0.35 * wob;
    P.heat = pull;
    P.p0 = P.p1 = -0.05 * hold;
    P.stance = ease(u / 0.2) * (1 - ease((u - 1.36) / 0.25));
    for (let i = 0; i < 6; i++) cue('click' + i, pull * 6.99 > i + 1);
    cue('down', u > 1.6);
    cue('fullup', u > FULL);
    // Hand: off the crank, flat on his hip, then a fist that will give the sign.
    hand('b', ease((u - 1.36) / 0.2), [-3.0, 5.0, 0.4], [-0.15, 1, 0.1], [-0.5, 0, -0.85], 1.5, { thumb: 1 });
    const c0 = Array.from({ length: N }, (_, i) => {
        const c = cOf(i, T0);
        return c < 2.85 ? c : c - N;
      }),
      order = [1, 2, 3, 4, 5, 6].sort((a, b) => c0[a] - c0[b]),
      rank = [];
    order.forEach((i, r) => {
      rank[i] = r;
    });
    P.balls = (i, o) => {
      const [k, s] = SLOT[rank[i] ?? 0],
        to = k + F;
      let e = c0[i];
      if (e > to) e -= N;
      const g = E,
        c = mix(e, to, g),
        phi = s * SPLAY * ease((u - FULL + 0.35) / 0.3);
      if (g >= 1) return slot(0, o, [k, s]);
      if (k === 3 && c > 1.5) return inTube(S0 + PITCH * (c + phi / TAU), phi, RB, o);
      /* the top one stops under the lid, short of the spout */ return way(c, o, phi);
    };
  }
  const T_OUT = 0.1,
    leave = (r) => T_OUT + (ALL - 1 - r) * 0.06,
    SHOOT = 26,
    KICK = 0.58; // one after the other; only behind the last one comes the kick
  const kickAt = (u) => snap(u - KICK, 0.08, 0) * (1 - 0.45 * ease((u - KICK - 0.22) / 0.4)),
    KE = kickAt(T_STRIKE),
    goneAt = SLOT.map(([k], r) => leave(r) + (TOP + 0.3 - S0 - PITCH * (k + F)) / SHOOT);
  // Where ball r of the herd is, `u` seconds after the sign.
  function herd(r, u, out) {
    const w = u - leave(r),
      S1 = S0 + PITCH * (SLOT[r][0] + F),
      tube = (TOP + 0.3 - S1) / SHOOT;
    if (w < tube) return inTube(S1 + max(0, w) * SHOOT, SLOT[r][1] * SPLAY, RB, out);
    const a = w - tube,
      k = 1 - exp(-3.6 * a),
      [y] = bounce(a, MZ.y - BALL, 0.8 * (r % 3));
    out.lerpVectors(MZ, FAN[r], k);
    out.y = BALL + y;
    if (a < 0.1) {
      inTube(TOP + 0.3 + SHOOT * 0.8 * a, SLOT[r][1] * SPLAY, RB, a2);
      out.lerp(a2, 1 - ease(a / 0.1));
    }
    return out;
  }
  const LAND = 0.42; // the gold one hops on his head with the kick and comes down again in its cup
  function goldUp(u, out) {
    const w = u - KICK,
      L = T_STRIKE + LAND - KICK;
    if (w <= 0) return head(out);
    if (w < L) return head(out, 3.4 * hop(w / L));
    return head(out, bounce(w - L, 0, 7, 0.45)[0]);
  }
  function strike(u, t, f, calm, T0) {
    const s = u - T_OUT,
      go = ease(s / 0.05),
      kick = kickAt(u),
      flow = clamp01(s / (KICK - T_OUT));
    P.turns = T0;
    P.seam = 0;
    let jolt = 0;
    for (const g of goneAt) jolt = max(jolt, beat(u, g - 0.03, g, g + 0.01, g + 0.055));
    P.back = HOME * (1 - flow);
    P.lid = 0.02 + (OPEN - 0.02) * snap(s, 0.05, 0.05);
    P.aim = LEVEL - 0.05 * jolt - KICKUP * kick;
    P.rx = -0.05 * jolt - 0.36 * kick;
    P.y = LOW + 0.2 * kick;
    P.rz = -0.07;
    P.ry = SIDE;
    P.tip = 0.34 * (1 - ease((u - KICK) / 0.35));
    P.out = WIDE;
    P.swing = SWING;
    roll(SLID - 0.35 * flow - 0.06 * jolt - 1.0 * ease((u - KICK) / 0.3));
    P.p0 = P.p1 = -0.05 - 0.3 * beat(u, KICK, KICK + 0.07, KICK + 0.15, KICK + 0.4);
    P.shake = 0.5 * go * (1 - ease((u - KICK) / 0.3));
    P.rattle = go * (1 - flow);
    P.heat = 1 - flow;
    hand(
      'b',
      1,
      [-2.9, 4.9 - 0.4 * go, 0.7 + 1.5 * go],
      [0.0, 0.85 - 0.85 * go, 0.35 + 0.7 * go],
      [-0.5, 0.6 * go, -0.85 + 0.9 * go],
      1.5 * (1 - go) + 0.05,
      { spread: 0.3 * go },
    );
    f.mood = 'bellow';
    f.glow = 1 - flow;
    f.brow = -1;
    f.look = 0.2;
    cue('fire', s > 0);
    cue('kick', u > KICK);
    goneAt.forEach((g, i) => cue('gone1' + i, u > g));
    for (let i = 0; i < 3; i++) cue('hit' + i, u > 0.62 + i * 0.1);
    P.gold = 1;
    P.balls = (i, o) => (i ? herd(i - 1, u, o) : goldUp(u, o));
  }
  // Spent: the tube falls on its mouth, he falls over it. One look through the glass, two knocks with his forehead: nothing in there. Then he counts them home, and one is missing.
  const CALL = 2.3,
    SPIN = 2.0,
    IN = (TOP + 0.3 - S0) / PITCH,
    R4 = 4,
    HOMECOMING = SLOT.map(([k, s]) => k + F + R4 + (s * SPLAY) / TAU - IN),
    revs = (u) => R4 * clamp01((u - CALL) / SPIN) ** 1.15,
    when = (r) => CALL + SPIN * (HOMECOMING[r] / R4) ** (1 / 1.15);
  const UPAT = 4.42,
    D = UPAT + 0.35 - 4.72,
    HEAVE = UPAT + 0.16,
    STOOD = HEAVE + 0.24,
    TOUCH = 0.5,
    SEE = 5.45 + D,
    LOOK1 = 5.72 + D,
    LOOK2 = 6.38 + D,
    SHAKE = 7.04 + D,
    BOW = 7.5 + D,
    ROLL = 7.98 + D,
    BONK = 8.3 + D,
    CATCH = 8.66 + D,
    PUT = 9.2 + D + 0.1;
  function recover(u, t, f, calm, T0) {
    P.seam = 0;
    const settle = ease((u - 0.05) / 0.5),
      up = ease((u - HEAVE) / 0.24),
      scoop =
        (clamp01((u - TOUCH + 0.32) / 0.32) ** 2 -
          0.045 * hop(clamp01((u - TOUCH) / 0.13)) * (u < TOUCH + 0.13 ? 1 : 0)) *
        (1 - up),
      over = u - STOOD,
      sway = over > 0 ? exp(-over * 8) * sin(over * 21) : 0,
      heave = beat(u, UPAT - 0.06, UPAT + 0.1, HEAVE + 0.03, STOOD - 0.04),
      kick = (1 - settle) * KE,
      back = 1 - ease((u - 0.6) / 0.5),
      T1 = T0 - R4,
      X = 3 + mod(0.3 - F, 1);
    P.turns = T0 - revs(u);
    P.gold = 1;
    roll((SLID - 1.35) * back);
    P.aim = mix(mix(LEVEL - KICKUP * KE, 0.12, ease(u / 0.5)), 0, up);
    P.swing = 0.27 * scoop + SWING * (1 - settle);
    P.out = max(0.2 * scoop, WIDE * (1 - settle));
    P.lid =
      u < STOOD + 0.14
        ? OPEN + 0.07 * ease((u - TOUCH + 0.02) / 0.14) * (1 - ease((u - HEAVE) / 0.2))
        : max(0, OPEN * (1 - snap(u - STOOD - 0.14, 0.09, 0.0)));
    P.rx = -0.36 * kick;
    P.y = LOW * (1 - settle) + 0.2 * kick;
    P.ry = SIDE * (1 - settle);
    P.rz = -0.07 * (1 - settle);
    {
      const by = 4 * scoop * (1 - scoop);
      /* past his face, not across it */ P.swing += 0.4 * by;
      P.ry += 0.22 * by;
    }
    P.scoop = scoop;
    P.tip = 0.16 * ease((u - 0.08) / 0.4) * (1 - ease((u - TOUCH + 0.3) / 0.3)) - 0.45 * scoop;
    // Down it falls and hits the floor: he sinks in, the rim hops once. Up again: first he ducks under it, throws it over, it swings past, and the whole of him rocks after it.
    {
      const thud = beat(u, TOUCH - 0.01, TOUCH + 0.04, TOUCH + 0.07, TOUCH + 0.27);
      P.y -= 0.34 * thud;
      P.rx += 0.13 * thud;
      P.p0 -= 0.1 * thud;
      P.p1 -= 0.1 * thud;
      P.aim -= 0.16 * beat(u, TOUCH - 0.46, TOUCH - 0.36, TOUCH - 0.32, TOUCH - 0.2);
      P.rx -= 0.1 * beat(u, TOUCH - 0.46, TOUCH - 0.34, TOUCH - 0.28, TOUCH - 0.12);
      cue('thud', u > TOUCH);
    }
    P.y += -0.34 * heave + 0.24 * max(0, sway);
    P.rx += 0.2 * heave - 0.3 * sway;
    P.rz -= 0.12 * heave;
    roll(0.22 * heave - 0.3 * max(0, sway));
    P.aim -= 0.42 * sway;
    P.p0 -= 0.16 * max(0, sway);
    P.p1 -= 0.16 * max(0, sway);
    cue('stood', over > 0);
    P.jump = over > 0 ? hop(clamp01(over / 0.2)) : 0;
    f.mood = 'smug';
    if (u < CALL - 0.15) {
      // The gold one comes down on his head. He notices nothing.
      const c = u - LAND,
        b = beat(c, 0, 0.04, 0.07, 0.25);
      P.y -= 0.14 * b;
      P.rx += 0.08 * b;
      f.mood = u < 0.32 ? 'manic' : c > 0 && c < 0.16 ? 'blink' : 'smug';
      cue('clonk', c > 0);
      hang(ease(u / 0.35));
    } else hip(1);
    if (scoop > 0) {
      // Mouth of the tube on the floor, screw backwards: come along!
      P.rx += 0.1 * scoop;
      P.rz -= 0.1 * scoop;
      P.y -= 0.3 * scoop;
      P.ry -= 0.12 * scoop;
      f.look = 0.75 * scoop;
      f.up = -0.75 * scoop;
      f.mood = 'chuckle';
      const a = -P.turns * TAU;
      P.rattle = 0.25 * beat(u, CALL, CALL + 0.4, UPAT - 0.2, UPAT);
      hand(
        'crank',
        ease((u - CALL + 0.15) / 0.22) * (1 - ease((u - HEAVE - 0.02) / 0.2)),
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
        1.6,
      );
      let nod = 0;
      SLOT.forEach((_, r) => {
        const e = u - when(r);
        nod += beat(e, -0.07, 0, 0.03, 0.17);
        cue('in' + r, e > 0);
      });
      nod = min(1, nod);
      P.rx += 0.12 * nod;
      P.y -= 0.2 * nod - 0.02 * sin(a);
      P.p0 -= 0.24 * nod;
      P.p1 -= 0.1 * nod;
      P.rz += 0.1 * nod;
      P.swing += 0.1 * nod;
      const got = SLOT.filter((_, r) => u > when(r)).length;
      if (got > 3) f.mood = 'haha';
      else if (nod > 0.5) f.mood = 'smug';
      f.look += 0.25 * nod;
      if (u < CALL + 0.25) {
        const c = beat(u, CALL - 0.22, CALL - 0.12, CALL + 0.1, CALL + 0.25);
        f.mood = 'shock';
        P.rx -= 0.14 * c;
        P.y += 0.12 * c;
      }
    }
    const slump = clamp01((u - 0.16) / (TOUCH - 0.12)) ** 2 * (1 - ease((u - CALL + 0.12) / 0.34));
    if (slump > 0) {
      // Forehead towards the glass, hand on the floor, treads apart, out of breath.
      const pant = sin((u - TOUCH) * 10.5) * (1 - 0.7 * span(u, 1.22, 1.72, 0.1)),
        peer = span(u, 1.12, 1.8, 0.14),
        knock = beat(u, 1.3, 1.36, 1.38, 1.47) + beat(u, 1.5, 1.56, 1.58, 1.68),
        sigh = beat(u, 1.74, 1.86, 1.94, 2.12);
      P.y -= (0.3 - 0.05 * pant + 0.08 * sigh) * slump;
      P.rx += (0.3 + 0.045 * pant - 0.05 * peer + 0.07 * sigh) * slump;
      P.rz -= (0.17 + 0.05 * peer + 0.1 * knock) * slump;
      P.ry += (0.12 + 0.2 * peer) * slump;
      P.x += (0.1 + 0.08 * knock) * slump;
      P.tip -= 0.06 * knock * slump;
      P.rattle += 0.6 * knock;
      P.lid -= 0.1 * knock;
      P.stance = max(P.stance, slump);
      P.w0 += 0.14 * slump;
      P.w1 -= 0.14 * slump;
      hand('b', slump, [-2.75, 1.75 + 0.04 * pant, 1.0 + 0.1 * pant], [0.05, -1, 0.3], [-1, 0.1, 0.2], 0.25, {
        spread: 0.12,
      });
      cue('pant0', u > 0.72);
      cue('pant1', u > 1.05);
      cue('tock0', u > 1.36);
      cue('tock1', u > 1.56);
      cue('pant2', u > 1.84);
      if (u < CALL - 0.22) {
        f.look = 0.5 * slump + 0.4 * peer;
        f.up = -0.5;
        f.brow = 1;
        f.mood = u < 0.32 ? 'manic' : u < TOUCH + 0.12 ? 'stun' : u < 1.12 ? 'dazed' : u < 1.72 ? 'idle' : 'sleepy';
      }
    }
    if (u > STOOD + 0.12) {
      const pt = beat(u, STOOD + 0.17, STOOD + 0.42, SEE - 0.1, SEE + 0.05),
        n = clamp01((u - 5.03 - D) / 0.4),
        dab = abs(sin(n * PI * 3)); // One finger goes up the tube: two, two, ... and there.
      hand(
        'b',
        pt,
        [mix(-1.0, -0.8, n) - 2.2 * (1 - pt), mix(5.75, 6.35, n) + 0.16 * dab, 1.9],
        [0.86, 0.45 + 0.1 * dab, 0.1],
        [-0.4, 0.75, 0.5],
        1.4,
        { point: 1, thumb: 1 },
      );
      P.ry += 0.26 * pt;
      P.rz -= 0.07 * pt;
      P.rx -= 0.04 * pt;
      f.look = pt > 0.2 ? 0.95 : 0;
      f.up = pt > 0.2 ? mix(-0.3, 0.7, n) : 0;
      if (pt > 0.2) f.mood = u < 5.24 + D ? 'smug' : 'idle';
      const sh = beat(u, SEE, SEE + 0.07, SEE + 0.18, SEE + 0.3);
      P.y += 0.42 * sh;
      P.rx -= 0.18 * sh;
      P.p0 -= 0.1 * sh;
      P.p1 -= 0.1 * sh;
      if (u > SEE) {
        f.mood = 'shock';
        f.brow = 1;
      }
      P.rattle = 0;
      hand(
        'b',
        ease((u - SEE) / 0.07) * (1 - ease((u - SEE - 0.26) / 0.15)),
        [-2.46, 4.8, 1.0],
        [0.1, 1, 0.04],
        [-1, 0.12, 0.1],
        0.35,
        { spread: 0.3 },
      );
      cue('gone', u > SEE);
    }
    // Not under this one. Not under that one.
    for (const [at, i, s] of [
      [LOOK1, 1, 1],
      [LOOK2, 0, -1],
    ]) {
      const w = beat(u, at, at + 0.17, at + 0.44, at + 0.64);
      if (w <= 0) continue;
      lift(i, (s > 0 ? 0.72 : 0.95) * w, -0.42 * w);
      P['x' + i] += s * (s > 0 ? 0.62 : 0.35) * w;
      P.rz += (s > 0 ? 0.13 : 0.2) * w;
      P.rx += 0.3 * w;
      P.ry += (s > 0 ? 0.34 : -0.12) * w;
      if (s < 0) P.tip = 0.28 * w;
      P.x -= s * 0.35 * w;
      P.y -= 0.22 * w;
      f.look = s;
      f.up = -1;
      f.mood = 'shock';
      P.aim -= 0.1 * w * (s > 0 ? 1 : 0);
      if (s < 0) hand('b', w, [-2.9, 2.3, 1.9], [0.1, -0.7, 0.7], [-0.4, 0.6, 0.7], 0.6);
      cue('stamp' + i, u > at + 0.6);
    }
    {
      const w = beat(u, SHAKE, SHAKE + 0.08, SHAKE + 0.34, SHAKE + 0.46),
        q = sin((u - SHAKE) * 36);
      P.aim += 0.24 * q * w;
      P.rz += 0.14 * sin((u - SHAKE) * 36 + 1) * w;
      P.rattle += w;
      P.lid += 0.5 * w * abs(q);
      P.y += 0.12 * abs(q) * w;
      if (w > 0.1) {
        f.mood = 'rage';
        f.look = 1;
        f.up = 0.6;
        hand('b', w, [-2.6, 5.0 + 0.4 * q, 1.4], [0.2, 1, 0.1], [-0.3, 0, -1], 1.5, { thumb: 1 });
        cue('clatter' + floor(u * 9), true);
      }
    }
    // Then where? He bends down to look under himself ... and off his own head it rolls.
    const bow = beat(u, BOW, BOW + 0.36, BONK - 0.02, BONK + 0.2),
      hurt = beat(u, BONK, BONK + 0.05, BONK + 0.12, BONK + 0.3);
    P.rx += 0.62 * bow;
    P.y += 0.12 * bow;
    roll(-0.75 * bow);
    P.aim -= 0.2 * bow;
    P.tip = 0.3 * bow;
    if (bow > 0.1) {
      f.mood = u < ROLL + 0.12 ? 'idle' : 'shock';
      f.up = u < ROLL + 0.1 ? -1 : 0.2;
      f.look = u < ROLL ? 0.7 * sin((u - BOW) * 13) : -0.2;
      hand('b', bow, [-3.0, 3.6, -0.5], [-0.4, 0.3, -0.85], [-0.4, 0.8, 0], 0.2, { spread: 0.3 });
    }
    lift(0, 0.55 * hurt, -0.35 * hurt);
    P.rz -= 0.1 * hurt;
    if (u > BONK && u < BONK + 0.16) f.mood = 'stun';
    cue('ouchfoot', u > BONK);
    const joy = ease((u - CATCH) / 0.1) * (1 - ease((u - PUT + 0.05) / 0.2));
    if (u > BONK + 0.16) {
      f.mood = u < CATCH ? 'shock' : u < CATCH + 0.4 ? 'haha' : 'chuckle';
      f.look = -0.5 * joy;
      f.up = 0.35 * joy;
      f.brow = 0.6;
    }
    P.y += 0.16 * joy * abs(sin((u - CATCH) * 13));
    P.rz += 0.1 * joy;
    P.lid += 0.35 * joy * abs(sin((u - CATCH) * 13));
    const grab = ease((u - BONK - 0.05) / 0.24) * (1 - ease((u - PUT) / 0.24)),
      cu = clamp01((u - CATCH) / 0.2),
      lay = ease((u - PUT + 0.26) / 0.2);
    hand(
      'b',
      grab,
      [
        mix(mix(-1.75, -1.95, cu), DIM.x, lay),
        mix(mix(3.0, 4.35, ease(cu)), DIM.y + 0.9 * hop(lay), lay),
        mix(mix(2.9, 2.6, cu), DIM.z, lay),
      ],
      [0.7, 0.15, mix(0.6, -0.1, lay)],
      [0, mix(-1, 1, ease(lay * 1.4)), 0.15],
      0.6,
      { hold: 1, thumb: 0.6 },
    );
    // Where is it safe? Exactly. Back to work: the whole herd out of the tube and round.
    const g = ease((u - PUT - 0.2) / (T_REC - PUT - 0.2));
    if (u > PUT) {
      P.turns = T1 + X * g;
      P.y += 0.05 * sin(P.turns * TAU) * (1 - g);
      f.mood = u < PUT + 0.5 ? 'chuckle' : 'idle';
      f.up = 0.8 * beat(u, PUT, PUT + 0.2, T_REC - 0.4, T_REC);
      f.look = -0.6;
    }
    P.gi = mod(N - 0.7 - (T1 + X), N);
    P.gi = Math.round(P.gi) % N;
    P.balls = (i, o) => {
      if (i) {
        const r = i - 1;
        if (u > PUT) {
          way(mix(SLOT[r][0] + F, i - 0.7, g), o, SLOT[r][1] * SPLAY * (1 - g));
          const still = SLOT[r][0] === 3 ? 1 - ease((u - PUT) / 0.3) : 0;
          return still > 0 ? o.lerp(slot(r, a1), still) : o;
        }
        const at = when(r),
          c = SLOT[r][0] + F + R4 - revs(u);
        if (u >= at)
          return inTube(
            min(TOP + 0.3, S0 + PITCH * (c + (SLOT[r][1] * SPLAY) / TAU) + 0.32 * P.jump * (0.6 + 0.4 * sin(r * 2.1))),
            SLOT[r][1] * SPLAY + P.rattle * 0.3 * sin(t * 47 + r),
            RB,
            o,
          );
        herd(r, u + T_STRIKE, o);
        const go = max(CALL - 0.1 + 0.03 * r, at - 1.0),
          k = clamp01((u - go) / (at - go));
        if (k > 0) {
          a2.copy(o);
          inTube(TOP + 0.3, SLOT[r][1] * SPLAY, RB, a1);
          a1.y = max(BALL, a1.y);
          const e = k * k * (1.6 - 0.6 * k);
          o.lerpVectors(a2, a1, e);
          o.x += 0.5 * sin(PI * k) * (r % 2 ? 1 : -1);
          o.z += 0.7 * sin(PI * k);
          o.y = mix(BALL + 0.95 * hop(clamp01((k - 0.7) / 0.3)), a1.y, ease((k - 0.88) / 0.12));
        }
        return o;
      }
      if (u < ROLL) {
        goldUp(u + T_STRIKE, o);
        o.x += 0.13 * sin((u - 0.45) * 19) * beat(u, 0.5, 0.58, 0.68, 0.98);
        return o;
      }
      if (u < BONK) {
        const w = u - ROLL,
          off = 0.13;
        if (w < off) {
          const k = w / off;
          a2.set(-0.05, DIM.y + 0.22 * hop(k) + 0.2 * k, mix(DIM.z, 1.75, k * k));
          return onBody(a2, o);
        }
        const k = (w - off) / (BONK - ROLL - off);
        onBody(a2.set(-0.05, DIM.y + 0.2, 1.75), a1);
        o.set(mix(a1.x, -1.55, k), mix(a1.y, 1.5 + BALL, k * k), mix(a1.z, 1.35, k));
        return o;
      }
      const k = clamp01((u - BONK) / (CATCH - BONK));
      if (k < 1) {
        o.set(mix(-1.55, HP.x, k), mix(1.5 + BALL, HP.y, k) + 1.9 * hop(k), mix(1.35, HP.z, k));
        return o;
      }
      if (u < PUT) return o.copy(HP);
      head(o);
      const l = 1 - ease((u - PUT) / 0.12);
      return l > 0 ? o.lerp(HP, l) : o;
    };
  }

  // ---- Flick!  One shot, all the way round, and he does not even look.
  const TAKE = 0.38,
    SHOT = 1.72,
    BACK = 3.1,
    TOSS = 3.42,
    DOWN = 4.0;
  // Its way: straight out as from a gun, turns far out, home behind his back.
  const TRACK = new T.CatmullRomCurve3([
    V(-1.25, 0, 3.0),
    V(-1.0, 0, 5.8),
    V(0.4, 0, 7.3),
    V(3.4, 0, 6.6),
    V(5.7, 0, 3.4),
    V(4.9, 0, -1.8),
    V(1.6, 0, -4.4),
    V(-1.4, 0, -3.6),
    V(-2.8, 0, -1.9),
  ]);
  function flick(u, t, f, calm, T0) {
    P.gold = 1;
    const crouch = beat(u, 0.6, 0.95, SHOT, SHOT + 0.045),
      cock = beat(u, 1.3, 1.55, SHOT - 0.02, SHOT + 0.03),
      dip = beat(u, SHOT - 0.17, SHOT - 0.06, SHOT - 0.005, SHOT + 0.03),
      r = u - SHOT,
      kick = beat(r, 0, 0.042, 0.07, 0.25),
      late = beat(r, 0, 0.05, 0.1, 0.24) - 0.6 * beat(r, 0.16, 0.26, 0.3, 0.5),
      again = max(0, u - DOWN - 0.1);
    P.turns = T0 + 0.5 * again * again * 1.33;
    const gold = (i, o) => head(o),
      rest = queue(T0, u),
      G0 = [-1.25, 2.1, 3.0];
    hand(
      'b',
      ease(u / 0.24) * (1 - ease((u - 0.7) / 0.2)),
      [DIM.x, DIM.y, DIM.z],
      [0.75, 0.1, -0.05],
      [-0.1, 1, 0.1],
      mix(0.3, 0.85, ease((u - 0.3) / 0.1)),
      { hold: 1, thumb: 0.7 },
    );
    // Low behind his hand, one eye shut, the other one over the ball.
    P.rx = 0.2 * crouch - 0.06 * cock + 0.15 * dip - 0.4 * kick;
    P.y = -0.52 * crouch - 0.1 * dip + 0.24 * kick;
    P.x0 = -0.1 * crouch;
    P.stance = crouch;
    P.p0 -= 0.2 * kick;
    P.p1 -= 0.2 * kick;
    P.rz = 0.2 * crouch;
    P.ry = 0.1 * crouch;
    P.x = -0.2 * crouch;
    roll(-0.35 * crouch + 0.12 * dip - 0.6 * kick);
    P.aim = -0.12 * crouch + 0.34 * late;
    lift(1, 0.0, 0.12 * crouch);
    hand(
      'a',
      ease((u - 0.62) / 0.3) * (1 - ease(r / 0.04)),
      [G0[0], G0[1], G0[2] - 0.1 * cock],
      [0.08, -0.05, 1],
      [-1, 0.05, 0],
      r > 0 ? mix(1.0, 0.05, ease(r / 0.05)) : 0.6 + 0.4 * cock,
      { hold: 1, thumb: r > 0 ? 0 : 1 },
    );
    P.shake = 0.35 * cock;
    hand('b', beat(r, 0, 0.045, 0.17, 0.42), [-3.0, 5.35, 1.7], [-0.15, 0.95, 0.35], [-0.2, 0.3, -1], 0.05, {
      spread: 0.45,
      thumb: 0,
    });
    f.mood =
      u < 0.6 ? 'smug' : u < 1.3 ? 'wink' : r < 0 ? 'grit' : r < 0.3 ? 'manic' : u < BACK - 0.1 ? 'smug' : 'wink';
    f.up = u < 0.4 ? 0.7 : crouch > 0.3 ? -0.2 : 0;
    f.look = u < 0.4 ? -0.8 : 0;
    cue('take', u > TAKE);
    cue('shot', r > 0);
    if (r > 0.25) {
      // He leans back, polishes nothing, watches nobody. Behind him an open hand waits.
      // Two steps back into the lean, then he hums, rocks from tread to tread and shows that he does not look. Just before the ball is there the hand opens.
      const pose = (0.5 * ease((r - 0.27) / 0.16) + 0.5 * ease((r - 0.6) / 0.14)) * (1 - ease((u - TOSS) / 0.3)),
        hum = beat(r, 0.42, 0.55, BACK - SHOT - 0.16, BACK - SHOT),
        z = sin((r - 0.42) * 11.4),
        ready = ease((u - BACK + 0.3) / 0.12),
        got = beat(u, BACK, BACK + 0.05, BACK + 0.09, BACK + 0.28),
        th = beat(u, TOSS - 0.2, TOSS - 0.06, TOSS - 0.02, TOSS + 0.1),
        th2 = beat(u, TOSS, TOSS + 0.1, TOSS + 0.2, TOSS + 0.4);
      P.rx -= 0.24 * pose;
      P.rz += 0.1 * pose + 0.075 * z * hum;
      P.ry += 0.22 * pose;
      P.x += 0.1 * pose + 0.09 * z * hum;
      P.y -= 0.07 * abs(z) * hum;
      P.p0 -= 0.1 * max(0, z) * hum;
      P.p1 -= 0.1 * max(0, -z) * hum;
      P.lid += 0.3 * hum * abs(z);
      if (u < BACK) {
        f.look = 0.9;
        f.up = 0.7;
        f.mood = hum > 0.3 && z > 0.1 ? 'blink' : 'smug';
      }
      hand(
        'b',
        ease((r - 0.35) / 0.35),
        [
          -2.55 - 0.4 * ready + 0.1 * got - 0.7 * th2,
          1.62 - 0.12 * got - 0.25 * th + 3.6 * th2,
          -1.05 + 0.45 * got + 1.6 * th2,
        ],
        [-0.35, -0.55 + 1.2 * th2, -0.7],
        [0.4, 0.2, 0.75],
        0.35 + 0.95 * (1 - ready) + 0.5 * ease((u - BACK) / 0.05) * (1 - ease((u - TOSS) / 0.05)),
        { hold: 1 },
      );
      P.x += 0.12 * got;
      P.rz += 0.08 * got;
      roll(0.14 * got);
      P.y -= 0.2 * th;
      P.y += 0.12 * th2;
      cue('caught', u > BACK);
      cue('tossed', u > TOSS);
      if (u > TOSS) {
        f.up = u < DOWN ? 0.9 : 0.4;
        f.look = -0.6;
        f.mood = u < DOWN ? 'smug' : 'chuckle';
      }
      cue('clonk', u > DOWN);
      P.y -= 0.1 * beat(u, DOWN, DOWN + 0.04, DOWN + 0.07, DOWN + 0.2);
    }
    hand('crank', ease((u - DOWN + 0.05) / 0.22), [0, 0, 0], [0, 0, 0], [0, 0, 0], 1.6);
    P.balls = (i, o) => {
      if (i) return rest(i, o);
      if (u < TAKE) return gold(0, o);
      if (r < 0) {
        gold(0, a2);
        a1.copy(a2);
        return o.lerpVectors(a1, HP, ease((u - TAKE) / 0.1));
      }
      if (u < BACK) {
        const k = r / (BACK - SHOT);
        TRACK.getPointAt(min(1, 0.78 * (1 - (1 - k) ** 2) + 0.22 * k), o);
        o.y = BALL + bounce(r, G0[1] - BALL, 0, 0.42)[0];
        const l = ease((k - 0.88) / 0.12);
        if (l > 0) o.lerp(HP, l);
        return o;
      }
      if (u < TOSS) return o.copy(HP);
      gold(0, a2);
      const k = clamp01((u - TOSS) / (DOWN - TOSS));
      if (k < 1) {
        o.lerpVectors(a1.set(-2.8, 0, -0.9), a2, ease(k));
        o.y = mix(2.2, a2.y, k) + 5 * hop(k);
        o.z -= 0.6 * hop(k);
        return o.lerp(HP, 1 - ease((u - TOSS) / 0.12));
      }
      return head(o, bounce(u - DOWN, 0, 7, 0.42)[0]);
    };
  }

  // ---- alone with his favourite: he breathes on it, rubs it bright, looks at it; then spins it on one finger until his own head goes round
  function fidget(u, t, f, calm, T0) {
    P.gold = 1;
    const TK = 0.4,
      SPUN = 3.75,
      SLIP = 6.72,
      GOT = 7.02,
      PUTB = 7.62,
      again = max(0, u - PUTB - 0.12);
    P.turns = T0 + 0.5 * again * again * 1.2;
    const gold = (i, o) => head(o),
      rest = queue(T0, u);
    hand(
      'b',
      ease(u / 0.26) * (1 - ease((u - 0.62) / 0.2)),
      [DIM.x, DIM.y, DIM.z],
      [0.75, 0.1, -0.05],
      [-0.1, 1, 0.1],
      mix(0.3, 0.85, ease((u - 0.3) / 0.1)),
      { hold: 1, thumb: 0.7 },
    );
    cue('take', u > TK);
    const breath = beat(u, 0.95, 1.12, 1.35, 1.5),
      rub = span(u, 1.62, 2.62, 0.16),
      show = beat(u, 2.66, 2.92, 3.4, 3.7),
      q = u * 17,
      spin = span(u, SPUN, SLIP, 0.3),
      dz = ease((u - 4.6) / 1.2) * (1 - ease((u - SLIP - 0.1) / 0.5)),
      w = 4 * (u - SPUN) + 1.1 * max(0, u - SPUN) ** 2;
    hand(
      'b',
      ease((u - 0.64) / 0.24) * (1 - ease((u - 1.5) / 0.14)),
      [-0.62, 3.35, 3.05],
      [0.35, 0.3, 0.88],
      [-0.3, -0.9, 0.3],
      0.75,
      { hold: 1, thumb: 0.7 },
    );
    P.rx +=
      0.1 * ease((u - 0.7) / 0.2) * (1 - ease((u - 1.45) / 0.15)) -
      0.09 * beat(u, 0.85, 0.97, 1.0, 1.12) +
      0.1 * breath;
    cue('haa', u > 1.12 && u < 1.3);
    hand('b', rub, [-1.6 + 0.3 * cos(q), 2.58 + 0.17 * sin(q), 1.86], [0.92, 0.2, -0.2], [-0.15, 0.2, 1], 0.75, {
      hold: 1,
    });
    P.rz += 0.045 * cos(q) * rub;
    P.y += 0.03 * sin(q) * rub;
    cue('shine' + floor(u * 5), rub > 0.6);
    hand('b', show, [-1.75, 5.55, 2.35], [0.2, 0.75, 0.6], [-0.3, -0.5, 0.75], 0.65, { hold: 1, thumb: 0.8 });
    P.rx -= 0.2 * show;
    P.ry -= 0.24 * show;
    P.rz += 0.08 * show;
    P.y += 0.12 * show;
    cue('glint', u > 3.0);
    cue('glint2', u > 3.28);
    // On the tip of one finger.
    const seek = (x) => beat(x, 3.85, 4.1, 4.9, 5.6) * 1.7 * (sin(x * 8.3) + 0.6 * sin(x * 13.7 + 1)),
      wob = dz * 0.16,
      cx = -2.0 + wob * sin(w * 0.9) + 0.13 * seek(u),
      cz = 2.2 + wob * cos(w * 0.9) + 0.09 * seek(u + 0.4);
    P.rz -= 0.045 * seek(u - 0.12);
    P.x += 0.07 * seek(u - 0.12);
    P.rx += 0.03 * seek(u + 0.28);
    P.aim += 0.05 * seek(u - 0.2);
    const on = ease((u - 3.55) / 0.25) * (1 - ease((u - SLIP - 0.05) / 0.12));
    hand('b', on, [cx + 0.1, 4.55 - 0.86 - 0.9 + 0.3, cz], [0.0, 1, 0], [-0.35, 0, -1], 1.45, { point: 1, thumb: 1 });
    P.ry -= 0.2 * on;
    const ang = w * 0.55;
    P.rx += 0.17 * dz * cos(ang);
    P.rz += 0.17 * dz * sin(ang);
    P.x += 0.14 * dz * sin(ang);
    P.aim += 0.12 * dz * sin(ang + 1);
    const fall = beat(u, SLIP + 0.05, SLIP + 0.2, GOT + 0.12, GOT + 0.42);
    hand(
      'b',
      ease((u - SLIP - 0.08) / 0.16) * (1 - ease((u - GOT - 0.3) / 0.2)),
      [-1.85, 1.5, 2.4],
      [0.15, 0.1, 1],
      [-0.1, -1, 0.1],
      0.3 + 0.55 * ease((u - GOT) / 0.05),
      { hold: 1 },
    );
    P.rx += 0.38 * fall;
    P.y -= 0.4 * fall;
    P.rz += 0.16 * fall;
    roll(-0.2 * fall);
    cue('caught', u > GOT);
    const lay = ease((u - GOT - 0.32) / 0.22);
    hand(
      'b',
      lay * (1 - ease((u - PUTB - 0.02) / 0.1)),
      [DIM.x, DIM.y, DIM.z],
      [0.75, 0.1, -0.05],
      [-0.1, 1, 0.1],
      0.8,
      { hold: 1 },
    );
    cue('clonk', u > PUTB);
    hand('crank', ease((u - PUTB) / 0.2), [0, 0, 0], [0, 0, 0], [0, 0, 0], 1.6);
    f.mood =
      u < 0.7
        ? 'idle'
        : u < 1.0
          ? 'chuckle'
          : u < 1.42
            ? 'shock'
            : u < 2.62
              ? 'grit'
              : u < 3.6
                ? 'manic'
                : u < 4.7
                  ? 'chuckle'
                  : u < 5.7
                    ? 'idle'
                    : u < SLIP
                      ? 'dazed'
                      : u < GOT + 0.14
                        ? 'shock'
                        : u < PUTB
                          ? 'blink'
                          : 'smug';
    f.look = u < 0.7 ? -0.9 : u < 3.55 ? -0.65 : u < SLIP ? -0.6 + 0.6 * dz * sin(ang * 1.4) : -0.7;
    f.up =
      u < 0.7
        ? 0.8
        : u < 1.5
          ? -0.5
          : u < 2.6
            ? -1
            : u < 3.55
              ? 0.8
              : u < SLIP
                ? 0.1 + 0.7 * dz * cos(ang * 1.4)
                : u < GOT + 0.2
                  ? -1
                  : 0.6;
    f.brow = 0.4;
    P.spin = u > 3.7 && u < SLIP ? w * 2.2 : 0;
    P.balls = (i, o) => {
      if (i) return rest(i, o);
      gold(0, a2);
      if (u < TK) return o.copy(a2);
      if (u > PUTB) return o.lerpVectors(HP, a2, ease((u - PUTB) / 0.1));
      o.lerpVectors(a2, HP, ease((u - TK) / 0.1));
      const tip = ease((u - 3.55) / 0.25);
      if (tip > 0) {
        P.tipAt(a1);
        const l = clamp01((u - 3.55) / 0.25);
        a1.y += 1.1 * hop(l);
        if (u < SLIP) o.lerp(a1, tip);
        else {
          const k = clamp01((u - SLIP) / (GOT - SLIP));
          a1.set(cx + 0.35, 4.85, cz + 0.2);
          onBody(a1, a1);
          o.lerpVectors(a1, HP, k * k);
          o.x += 0.3 * hop(k);
          const l = 1 - ease((u - SLIP) / 0.14);
          if (l > 0) {
            P.tipAt(a1);
            o.lerp(a1, l);
          }
        }
      }
      return o;
    };
  }

  // His lid laughs with him, every marble hops, and his hand slaps the tread.
  function laugh(s, t, f, calm, T0) {
    const on = 1 - ease((s - 1.95) / 0.3),
      q = s * 4.6 * PI,
      c = abs(sin(q)),
      i = floor(s * 4.6),
      slap = ease(s / 0.14) * (1 - ease((s - 2.1) / 0.2)),
      big = beat(s, 0.05, 0.3, 1.5, 2.1);
    P.turns = T0;
    P.balls = queue(T0, 0);
    P.turns = T0 + 0.1 * c * on;
    const T2 = queue(T0, 0);
    P.balls = (n, o) => T2(n, o);
    P.y = (0.26 * c - 0.1) * on * calm;
    P.rx = (-0.3 + 0.14 * c) * big;
    P.rz = 0.09 * sin(q) * on * calm;
    P.lid = 0.85 * c * on;
    P.aim = -0.1 * c * on;
    P.bump = 0.75 * on * calm;
    P.rattle = on;
    for (const j of [0, 1]) lift(j, 0, -0.17 * c * on * (j === i % 2 ? 1 : 0.15));
    hand(
      'a',
      slap,
      [-1.95, 2.05 + 0.75 * (1 - c) ** 1.5, 0.75],
      [0.15, -0.35 + 0.5 * (1 - c), 0.9],
      [0, 1, 0.3],
      0.05,
      { spread: 0.1 },
    );
    f.mood = s < 1.9 ? 'haha' : 'chuckle';
    f.up = 0.3;
    f.brow = 0.5;
    cue('slap' + i, on > 0.5);
  }
  function dizzy(u, t, f, calm, T0) {
    const w = ease(u / 0.2) * (1 - ease((u - 1.68) / 0.3)),
      q = u * 6.6,
      far = exp(-u * 0.5);
    P.turns = T0;
    P.balls = queue(T0, 0);
    P.rx = w * (0.08 + 0.22 * cos(q) * far) * calm;
    P.rz = w * 0.26 * sin(q) * far * calm;
    P.x = 0.35 * w * sin(q) * far;
    P.y = -0.3 * w;
    P.ry = 0.2 * w * sin(q * 0.5);
    P.aim = w * (0.32 + 0.3 * sin(q - 1.1));
    P.lid = w * (0.3 + 0.3 * sin(q * 2));
    P.rattle = 0.8 * w;
    P.bump = 0.1 * w;
    lift(0, 0, -0.15 * w * max(0, sin(q)));
    lift(1, 0, -0.15 * w * max(0, -sin(q)));
    hand(
      'b',
      w,
      [-2.8, 2.55, 0.2 + 0.4 * sin(q - 1.4)],
      [-0.15 - 0.2 * sin(q - 1), -1, 0.5 * sin(q - 1.6)],
      [-1, 0.1, 0.2],
      0.3,
      { spread: 0.1 },
    );
    P.dizzy = w;
    f.mood = u < 0.4 ? 'stun' : 'dazed';
    f.look = sin(q) * w;
    f.up = cos(q) * w;
    cue('ring', true);
  }

  // ---- broken
  const Eu = (x, y, z, o = 'YXZ') => Q().setFromEuler(new T.Euler(x, y, z, o)),
    YAW = 0.15,
    LIE = { to: V(4.5, 0, -2.5), lie: Eu(PI / 2 + 0.055, YAW, 0) },
    PIN = { to: V(3.0, 0, 3.4), lie: Eu(PI / 2, 0.6, 0) };
  const broken = (tube = 9, pin = 9) => {
    fling('latch', pin, PIN.to, PIN.lie, 17, [1, 0, 0.3], 3);
    fling('tube', tube, LIE.to, LIE.lie, 3, [0, 0, 1], 0);
    P.off = tube > 0 ? 1 : 0;
  };
  // Out of the tube, off the gutter, away.
  const spill = (u, at, c0) => (r, o) => {
    const c = c0(r),
      w = u - at - (c < 3 ? 0.28 + 0.08 * (3 - c) : 0.02 * r);
    if (w <= 0) return way(c, o);
    const k = 1 - exp(-1.5 * w);
    if (c < 3) {
      a1.copy(LIE.to);
      a1.x += 3.5 * sin(YAW);
      a1.z += 3.5 * cos(YAW);
      a1.y = 1.2;
    } else {
      onWay(((min(6.4, max(3.5, c)) - 3.5) / 3) * long, a1);
    }
    o.lerpVectors(a1, LOST[r], k);
    const [y] = bounce(w, a1.y - BALL, c < 3 ? 0 : 3, 0.5);
    o.y = BALL + y;
    const l = 1 - ease(w / 0.12);
    if (l > 0) {
      way(c, a2);
      o.lerp(a2, l);
    }
    return o;
  };
  function disarmed(u, t, f, calm, T0) {
    const DROP = 0.5,
      hit = snap(u, 0.05, 0) * (1 - ease((u - 0.14) / 0.4)),
      sag = ease((u - 0.1) / 0.4) ** 2;
    P.turns = T0;
    P.gold = 1;
    P.stance = ease((u - 0.75) / 0.2) * (1 - ease((u - 2.1) / 0.3));
    broken(u - DROP, u - 0.02);
    P.lid = 1.1 * ease((u - DROP) / 0.2) + 0.4 * hit;
    P.rx = -0.22 * hit;
    P.rz = 0.2 * hit - 0.16 * sag * (1 - ease((u - 0.7) / 0.3));
    P.x = -0.2 * hit;
    P.aim = 0.75 * sag;
    P.tip = 0.35 * sag;
    cue('pin', true);
    cue('tubedown', u > DROP + 0.32);
    f.mood = u < 0.3 ? 'stun' : 'shock';
    f.brow = 1;
    hand('b', hit, [-3.1, 3.7, 0.6], [-0.5, 0.7, 0.5], [0, 0.5, -0.8], 0.1, { spread: 0.4 });
    hang(ease((u - 0.3) / 0.3));
    // Come back! Left, right, left: always where the ball has just been.
    [
      [0.95, -2.7, 2.9],
      [1.38, -0.6, 3.6],
      [1.81, -3.4, 1.9],
    ].forEach(([at, x, z], i) => {
      const w = beat(u, at - 0.2, at, at + 0.12, at + 0.36);
      if (w <= 0) return;
      const s = clamp01((u - at + 0.2) / 0.2);
      hand('a', w, [x, 0.75 + 1.1 * hop(s), z], [0.1, -0.5, 0.8], [0, 0.85, 0.5], u < at ? 0.1 : 1.3, {
        spread: u < at ? 0.35 : 0,
      });
      P.rx += 0.42 * w;
      P.y -= 0.42 * w;
      P.ry += [-0.3, 0.3, -0.55][i] * w;
      P.rz += [0.1, -0.05, 0.12][i] * w;
      f.look = [-0.7, 0.6, -1][i];
      f.up = -0.8;
      cue('miss' + i, u > at);
    });
    // No tube? No matter. There is one left, on his head as ever; and he has an arm.
    const TK = 2.62,
      THROW = 3.72,
      reach = ease((u - 2.28) / 0.28) * (1 - ease((u - TK - 0.12) / 0.2)),
      load = beat(u, 2.78, 3.2, 3.52, THROW),
      go = beat(u, 3.52, THROW, THROW + 0.62, THROW + 0.98),
      sinks = ease((u - THROW - 0.3) / 0.5);
    if (u > 2.2) {
      f.mood = u < 2.6 ? 'idle' : u < 3.5 ? 'rage' : u < THROW + 0.2 ? 'bellow' : u < THROW + 0.72 ? 'shock' : 'idle';
      f.brow = u < THROW + 0.2 ? -1 : 1;
      f.up = u < TK ? 1 : u > THROW + 0.2 ? -0.7 : 0;
      f.look = u > THROW + 0.2 ? 0.1 : 0;
    }
    hand(
      'b',
      reach,
      [DIM.x, DIM.y, DIM.z],
      [0.75, 0.1, -0.05],
      [-0.1, 1, 0.1],
      mix(0.3, 0.85, ease((u - TK + 0.1) / 0.1)),
      { hold: 1, thumb: 0.7 },
    );
    hand('b', load, [-3.1, 5.2, -2.0], [-0.25, 0.85, -0.5], [0, -0.3, -1], 0.85, { hold: 1, thumb: 0.8 });
    P.rx += -0.42 * load + 0.42 * go;
    P.ry += -0.55 * load + 0.4 * go;
    P.rz += 0.16 * load - 0.1 * go;
    P.y += 0.1 * load - 0.2 * go;
    roll(-0.5 * load + 0.35 * go);
    lift(1, 0.55 * load, -0.4 * load);
    P.x1 += 0.5 * load;
    P.shake = 0.5 * beat(u, 3.2, 3.3, 3.5, 3.6);
    hand(
      'b',
      go,
      [-1.7, 3.2 - 0.95 * sinks, 3.0 - 0.3 * sinks],
      [0.15, -0.35 - 0.4 * sinks, 0.95],
      [0, 0.95, 0.3],
      0.1 + 0.35 * sinks,
      { spread: 0.25 * (1 - sinks) },
    );
    {
      const jerk = beat(u, THROW + 0.38, THROW + 0.42, THROW + 0.45, THROW + 0.6);
      /* plop: he feels it */ P.y -= 0.12 * go * sinks + 0.1 * jerk;
      P.rx += 0.1 * sinks * go - 0.12 * jerk;
      P.rz -= 0.07 * sinks * go;
    }
    cue('take', u > TK);
    cue('heave', u > THROW - 0.04);
    cue('plop', u > THROW + 0.42);
    // Plop. Come? ... it does not come. It rolls away.
    if (u > 4.55) {
      const call = beat(u, 4.68, 4.9, 5.32, 5.5),
        c = 0.5 + 0.5 * sin((u - 4.85) * 13),
        half = beat(u, 5.42, 5.6, 5.82, 5.9),
        fall = u - 5.84,
        drop = fall > 0 ? ease(fall / 0.13) + 0.16 * sin(max(0, fall - 0.13) * 24) * exp(-max(0, fall - 0.13) * 9) : 0,
        last = ease((fall - 0.1) / 0.16),
        sigh = beat(u, 6.12, 6.26, 6.32, 6.62);
      hand('b', call, [-1.75, 2.9, 2.9], [0.25, 0.15, 0.95], [-0.1, -0.95, 0.2], 1.2 * c, { point: 0 });
      P.rx += 0.16 * call + 0.05 * (c - 0.5) * call;
      P.rz += 0.05 * call;
      // It rolls off. Once more the hand goes up, stops half way in the air ... and then all of him drops at once, the empty shoulder last.
      hand('b', half, [-2.35, 3.35, 2.35], [-0.1, 0.45, 0.9], [-0.3, -0.9, 0.4], 0.45, { spread: 0.15 });
      P.rx -= 0.08 * half;
      P.y += 0.1 * half;
      P.x += 0.05 * half;
      P.rx += 0.42 * drop - 0.09 * sigh;
      P.y -= 0.5 * drop - 0.13 * sigh;
      P.rz -= 0.15 * last;
      P.p0 -= 0.07 * drop;
      P.p1 -= 0.07 * drop;
      P.w0 += 0.14 * drop;
      P.w1 -= 0.14 * drop;
      P.shake += 0.55 * beat(u, 6.3, 6.36, 6.55, 6.68);
      cue('slump', fall > 0.1);
      cue('sigh', u > 6.32);
      f.look = -0.2 - 0.5 * ease((u - 5.3) / 0.5) * (1 - drop);
      f.up = -0.6 - 0.3 * drop;
      f.mood = u < 5.4 ? 'idle' : fall < 0.05 ? 'shock' : 'sleepy';
      f.brow = 1;
    }
    P.brokenHang = 1;
    const run1 = spill(u, DROP - 0.12, (r) => cOf(r + 1, T0));
    P.balls = (i, o) => {
      if (i) return run1(i - 1, o);
      if (u < THROW - 0.05) {
        head(a2, u < 0.45 ? 1.5 * hop(u / 0.45) : bounce(u - 0.45, 0, 6, 0.4)[0]);
        return o.lerpVectors(a2, HP, ease((u - TK) / 0.08));
      }
      const w = u - THROW + 0.05,
        [y] = bounce(w, 3.1, 1, 0.22),
        k2 = 1 - exp(-2.6 * w),
        g = V(-0.9, BALL, 4.1);
      a1.set(-1.6, 3.4, 2.6);
      o.lerpVectors(a1, g, k2);
      o.y = BALL + y;
      o.lerp(a2.copy(FAR), 0);
      const away = ease((u - 5.0) / 1.0);
      o.x += (FAR.x - g.x) * away;
      o.z += (FAR.z - g.z) * away;
      const l = 1 - ease(w / 0.11);
      return l > 0 ? o.lerp(HP, l) : o;
    };
  }
  const lie =
    (gold = FAR) =>
    (i, o) =>
      o.copy(i ? LOST[i - 1] : gold);
  // Down goes his face until it sees nothing but the floor, one flat hand before eyes and mouth. Then the chin comes up a little and two fingers open. Nobody hits? The hand sinks, he rolls upright.
  function surrender(u, t, f, calm, T0) {
    P.gold = 1;
    P.turns = T0;
    broken();
    P.lid = 1.1;
    P.off = 1;
    P.balls = lie();
    const c = ease(u / 0.42),
      chin = ease((u - 1.4) / 0.3),
      peek = ease((u - 1.55) / 0.2) * (1 - ease((u - 2.55) / 0.2)),
      up = ease((u - 2.6) / 0.95),
      sink = ease((u - 2.55) / 0.6),
      fear = c * (1 - up);
    P.stance = fear;
    P.rx = mix(0.95 * c, 0.5, chin);
    P.rx = mix(P.rx, 0.03, up);
    P.y = mix(-0.6 * c, -0.46, chin);
    P.y = mix(P.y, -0.14, up);
    P.ry = 0.16 * c * (1 - chin) + 0.1 * chin * (1 - up);
    P.rz = -0.08 * fear;
    roll(mix(mix(-1.15 * c, -0.95, chin), -0.6, up));
    P.shake = 0.45 * fear * (1 - 0.6 * peek) * calm;
    for (const i of [0, 1]) {
      lift(i, 0.045 * abs(sin(t * 31 + i * 1.3)) * fear * calm, 0.02 * sin(t * 37 + i) * fear * calm);
      P['w' + i] += (i ? 1 : -1) * -0.12 * fear;
    }
    // He shivers in short bouts, ten a second, the hand a little later; between them he holds his breath.
    const bout =
        (beat(u, 0.42, 0.5, 0.74, 0.84) +
          0.8 * beat(u, 1.0, 1.06, 1.26, 1.36) +
          0.5 * beat(u, 1.86, 1.94, 2.1, 2.2) +
          0.35 * beat(u, 2.5, 2.56, 2.7, 2.85)) *
        calm,
      q = u * 10 * TAU,
      late = sin(q - 2.5) * bout;
    P.rx += 0.022 * sin(q) * bout;
    P.rz += 0.014 * sin(q + 0.8) * bout;
    P.shake += 1.2 * bout;
    hang(1);
    hand(
      'b',
      c * (1 - ease((u - 3.0) / 0.65)),
      [mix(-0.98, -1.75, sink) + 0.05 * late, mix(3.98 - 0.3 * peek, 2.75, sink) + 0.04 * late, mix(2.02, 2.15, sink)],
      [mix(0.97, 0.55, sink), mix(0.22, 0.45, sink), mix(0, 0.5, sink)],
      [0.05, mix(0, -0.7, sink), mix(1, 0.6, sink)],
      0.05,
      { spread: 0.42 * peek, thumb: 0 },
    );
    f.mood = u > 3.55 && u < 3.68 ? 'blink' : 'shock';
    f.brow = 1;
    f.look = peek > 0.3 ? 0.35 + 0.5 * sin((u - 1.75) * 7) : up > 0.4 ? 0.25 * sin(u * 2.1) : -0.2;
    f.up = peek > 0.3 ? 0.9 : up > 0.3 ? 0.25 : -0.4;
    cue('fold', u > 0.2);
  }
  // The slide: hand down, up you go, over his brow, round the back, off the end, and again.
  function helps(u, t, f, calm, T0) {
    P.gold = 1;
    P.turns = floor(T0);
    /* whole turns: the crank stands the same however often he starts anew */ broken();
    P.lid = 1.1;
    P.balls = (i, o) =>
      i
        ? o.set(-5.7 * cos(-0.55 + i * 0.17), BALL, 1.0 + 5.7 * sin(-0.55 + i * 0.17))
        : o.copy(a2.set(0, BALL + 0.0, 5.7)).setX(-1.6);
    P.kids = u;
    P.stance = 1;
    const beatT = T_HELP / KIDS,
      s = mod(u, beatT);
    // Three little ones, three ways up: the first with one good push; the second is heavy, he sinks back half way and has to heave again; the third gets a toss at the top.
    const at = [-2.35, 0.55, 2.35],
      top = [-0.45, 6.75, 1.75],
      n = floor(mod(u, T_HELP) / beatT),
      rise = (x) =>
        n === 1
          ? 0.5 * ease(x / 0.24) -
            0.17 * beat(x, 0.2, 0.32, 0.36, 0.48) +
            0.5 * (1 - (1 - clamp01((x - 0.36) / 0.26)) ** 2)
          : 1 - (1 - ease(x / 0.62)) ** 1.35,
      step = beat(s, 0.17, 0.23, 0.27, 0.42),
      dn = ease((s - 1.12) / 0.5),
      k = rise(s - 0.31),
      h = k * (1 - dn),
      b = rise(s - 0.24) * (1 - ease((s - 1.16) / 0.5)),
      hopOff = beat(s, 0.9, 0.94, 0.95, 1.1),
      toss = n === 2 ? beat(s, 0.84, 0.93, 0.96, 1.12) : 0,
      load = n === 1 ? beat(s, 0.46, 0.56, 0.64, 0.78) : 0;
    hand(
      'b',
      1,
      [
        mix(at[0], top[0], h) - 1.5 * hop(h),
        mix(at[1] + 0.35, top[1], h) - 0.24 * step - 0.13 * hopOff * (n === 2 ? 0 : 1) + 0.3 * toss,
        mix(at[2], top[2], h) + 0.5 * hop(h),
      ],
      [mix(0.35, 0.8, h), -0.05, mix(0.9, 0.1, h)],
      [mix(0, 0.35, beat(s, 0.8, 0.95, 1.02, 1.2)), -1, 0],
      0.12,
      { hold: 1, palm: 1, thumb: 0 },
    );
    P.rx = 0.26 * (1 - b) - 0.06 * b + 0.07 * step + 0.08 * load - 0.08 * toss;
    P.y = -0.34 * (1 - b) + 0.08 * b - 0.16 * step - 0.2 * load + 0.2 * toss;
    P.rz = 0.11 * (1 - b) - 0.05 * b + 0.05 * step + 0.09 * load;
    P.ry = -0.12 * (1 - b) + 0.05 * b;
    P.p0 -= 0.05 * step + 0.08 * load;
    if (load > 0.3) f.brow = -0.5;
    const over = s > 0.95 ? clamp01((s - 0.95) / 0.5) : s < 0.1 ? 1 : -1;
    f.mood = s > 0.9 && s < 1.5 ? 'haha' : load > 0.3 ? 'grit' : 'chuckle';
    f.look = over >= 0 ? mix(-0.1, -1, over) : -0.6 * (1 - h) - 0.2 * h;
    f.up = over >= 0 ? 0.9 : mix(-0.8, 0.8, h);
    f.brow = 0.7;
    cue('whee' + floor(u / beatT), s > 2.4 % beatT);
  }
  // Too many turns. All of them, everywhere.
  function die(u, t, f, calm, T0) {
    const B = 0.9,
      k = clamp01(u / B),
      s = u - B;
    P.turns = T0 + 3 * k * k * u;
    P.gi = gi;
    P.shake = (0.5 + 2 * k * k) * calm;
    P.rattle = 1;
    P.bump = 0.2 + 0.7 * k;
    P.lid = (0.2 + 0.7 * k) * abs(sin(t * 29));
    P.rx = -0.24 * snap(u, 0.05, 0) * (1 - k) - 0.12 * k;
    P.rz = 0.1 * sin(u * 27) * k * calm;
    P.y = -0.25 * beat(k, 0, 0.2, 0.35, 0.7) + 0.3 * k * k;
    P.aim = 0.12 * sin(u * 31) * k;
    for (const i of [0, 1]) lift(i, (0.1 + 0.25 * k) * max(0, sin(u * 34 + i * PI)) * ease(k * 3) * calm, -0.1 * k);
    hand(
      'b',
      ease(u / 0.2),
      [-2.44 - 0.04 * abs(sin(u * 40)), 4.74 + 0.08 * sin(u * 40), 0.95],
      [0.1, 1, 0.04],
      [-1, 0.12, 0.1],
      0.45,
      { spread: 0.3 },
    );
    P.crack = ease(k * 1.3 - 0.15);
    P.heat = k;
    f.glow = k;
    f.mood = k < 0.35 ? 'stun' : 'shock';
    f.brow = 1;
    if (s <= 0) return;
    cue('burst', true);
    P.crack = P.heat = P.shake = P.bump = P.rattle = 0;
    f.glow = 0;
    f.mood = 'ko';
    P.dead = 1;
    P.lid = 1.1 * ease(s * 5);
    P.turns = T0 + 3 * B;
    const v = (x, z) => V(x, 0, z);
    fling('body', s, v(0.2, -0.2), Eu(-0.32, 0.25, 0), 15, [0.3, 0, 1], 1);
    fling('crown', s, v(-3.4, -2.4), Eu(0.03, 0.9, 0.16), 17, [1, 0, 0.2], 1);
    fling('tube', s, v(3.4, -2.3), Eu(PI / 2 + 0.055, 1.35, 0), 19, [1, 0, 0], 1);
    fling('crank', s, v(-3.9, 2.7), Eu(0, 0.5, 1.2), 20, [0, 1, 1], 2);
    fling('latch', s, v(3.6, 3.2), PIN.lie, 22, [1, 0, 0], 3);
    fling('treadL', s, v(2.9, 2.4), Eu(0, 0.7, 0), 13, [1, 0, 0], 1);
    fling('treadR', s, v(-3.6, 1.4), Eu(0, 0.3, PI / 2), 16, [1, 0, 0.2], 1);
    fling('slideL', s, v(1.5, 3.9), Eu(PI / 2, 0.5, 0), 19, [1, 0, 0], 2);
    fling('slideR', s, v(-2.2, -2.7), Eu(PI / 2, 1.5, 0), 17, [1, 0, 0], 2);
    fling('shankL', s, v(3.4, 0.6), Eu(PI / 2, 2.2, 0), 21, [1, 0, 0], 2);
    fling('shankR', s, v(-3.6, -2.2), Eu(PI / 2, 0.4, 0), 18, [1, 0, 0], 2);
    fling('upper', s, v(-1.0, -4.4), Eu(PI / 2, 2.0, 0), 18, [1, 0, 0], 1);
    fling('fore', s, v(-0.6, 4.6), Eu(PI / 2, 0.9, 0), 20, [1, 0, 0], 2);
    fling('hand', s, v(-2.3, 4.4), Eu(-PI / 2 + 0.25, 0.4, 0), 21, [1, 0, 0], 2);
    P.gold = 1;
    P.balls = (i, o) => {
      const a = i * 2.4,
        R = 3.8 + 0.6 * i,
        e = 1 - exp(-1.7 * s),
        up = 9 + 5 * abs(sin(i * 1.3)),
        [y] = bounce(s, 4, up, 0.55);
      i ? way(cOf(i, P.turns), a2) : head(a2);
      a2.y = 0;
      o.lerpVectors(a2, a1.set(sin(a) * R, 0, cos(a) * R), e);
      o.y = BALL + y * 1;
      return o;
    };
    for (let i = 0; i < 4; i++) cue('rain' + i, s > 0.5 + 0.14 * i);
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    q = Q(),
    q2 = Q(),
    v = V(),
    w = V(),
    hipP = V(),
    ank = V(),
    X = V(),
    Y = V(),
    Z = V(),
    M = new T.Matrix4(),
    W1 = V(1, 1, 1),
    sc = V(),
    HOMEAT = {};
  for (const n in PTS) HOMEAT[n] = J[n].position.clone();
  const ballM = new T.Matrix4(),
    ballQ = Array.from({ length: N }, (_, i) => Q().setFromEuler(new T.Euler(i, i * 2, 0))),
    ballP = Array.from({ length: N }, () => V()),
    ballWas = Array.from({ length: N }, () => V()),
    off = Array.from({ length: N }, () => V()),
    thumbZ = J.thumb.rotation.z;
  let seamAt = -9,
    seamLong = 0.35;
  const handAt = V(),
    handQ = Q(),
    handRaw = V(),
    handOff = V(),
    handOffQ = Q(),
    grip = [0, 0, 0, 0],
    gripOff = [0, 0, 0, 0];
  function frame(f, n, out) {
    Y.set(...f).normalize();
    Z.set(...n);
    Z.addScaledVector(Y, -Z.dot(Y)).normalize();
    X.crossVectors(Y, Z);
    return out.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  }
  function bone(j, a, b, hinge) {
    j.position.copy(a);
    Y.subVectors(b, a).normalize();
    X.copy(hinge).addScaledVector(Y, -hinge.dot(Y)).normalize();
    Z.crossVectors(X, Y);
    j.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  }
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
    ND = new T.Matrix4();
  function flung({ n, t, to, lie, up, spin, turns }) {
    const j = J[n];
    inAll(j, M).decompose(pa, qa, sc);
    q2.identity();
    const h0 = RESTAT[n].y + lowOf(n, q2),
      [h, k] = thrown(t, max(0, h0), up);
    if (n === 'tube') {
      q2.setFromEuler(e.set(REST + 0.7, 0, -LEAN - 0.3, 'ZXY'));
      if (P.dead) q2.setFromEuler(e.set(REST, 0, -LEAN, 'ZXY'));
    }
    q.copy(q2).slerp(lie, ease(k * 1.1));
    q2.setFromAxisAngle(axis.set(...spin).normalize(), turns ? turns * TAU * (1 - min(1, k / 0.96)) : 0);
    q.premultiply(q2);
    v.set(mix(RESTAT[n].x, to.x, k), 0, mix(RESTAT[n].z, to.z, k));
    v.y = h - lowOf(n, q);
    const stay = 1 - ease(t / 0.14);
    if (stay > 0) {
      v.lerp(pa, stay);
      q.slerp(qa, stay);
      v.y = max(v.y, -lowOf(n, q));
    }
    ND.compose(v, q, W1);
    if (j.parent !== J.all) ND.premultiply(inAll(j.parent, M).invert());
    ND.decompose(j.position, j.quaternion, sc);
  }

  function handPose(h, outP, outQ) {
    if (h.k === 'crank') {
      const a = P.turns * TAU * (P.cranks ?? 1);
      outP.set(GRIP, CRANK[1] + ARM * cos(a), CRANK[2] + ARM * sin(a)).sub(B0);
      frame([0, -0.55, 0.83], [-0.12, 0.83, 0.55], outQ);
      outP.sub(w.set(0, 0.64, -0.42).applyQuaternion(outQ));
    } else {
      outP.set(...h.p);
      if (h.k === 'b') outP.sub(B0);
      frame(h.f, h.n, outQ);
      if (h.hold) outP.sub(w.set(0, h.palm ? 0.8 : 1.0, h.palm ? -0.28 : -0.6).applyQuaternion(outQ));
    }
    if (h.k !== 'a') {
      outP.applyQuaternion(J.body.quaternion).add(J.body.position);
      outQ.premultiply(J.body.quaternion);
    }
  }
  // The hand never goes through him: whatever way it is sent, it is led round a rounded box as big as body, face plate and gutter (middle MID, half sizes HALF).
  const MID = [0, 4.02, 0.2],
    HALF = [1.84, 1.96, 1.6],
    IB = new T.Matrix4(),
    feel = Array.from({ length: 11 }, () => V());
  function guard(c, pt) {
    IB.copy(J.body.matrix).invert();
    const set = (i, x, y, z) => feel[i].set(x, y, z);
    set(0, 0, 0.1, 0);
    set(1, -0.6, 0.3, 0);
    set(2, 0.6, 0.3, 0);
    set(3, -0.6, 0.85, 0);
    set(4, 0.6, 0.85, 0);
    for (const i of [0, 1, 2]) {
      const a = i === 2 ? c * (1 - pt) : c,
        x = (i - 1) * 0.45;
      set(5 + 2 * i, x, 0.92 + 0.45 * cos(a), -0.45 * sin(a));
      set(6 + 2 * i, x, 0.92 + 0.94 * cos(a), -0.94 * sin(a));
    }
    for (let n = 0; n < 4; n++) {
      let deep = 1,
        best = null;
      for (const f of feel) {
        v0.copy(f).applyQuaternion(handQ).add(handAt).applyMatrix4(IB);
        v0.y += BODY[1];
        const F =
          (abs((v0.x - MID[0]) / HALF[0]) ** 14 +
            abs((v0.y - MID[1]) / HALF[1]) ** 14 +
            abs((v0.z - MID[2]) / HALF[2]) ** 14) **
          (1 / 14);
        if (F < deep) {
          deep = F;
          best = (best ?? a1).copy(v0);
        }
      }
      if (!best) return;
      const k = min(3, 1 / max(0.05, deep)) - 1;
      best.x -= MID[0];
      best.y -= MID[1];
      best.z -= MID[2];
      best.multiplyScalar(k).applyQuaternion(J.body.quaternion);
      handAt.add(best);
    }
  }
  // Nor does it leap round his corner in one picture: so many units and so far a turn in a second and no more. Who falls behind may hurry.
  const seenP = V(),
    seenQ = Q();
  let seenHand = false,
    reach = 1,
    behind = 0;
  function hurry(c, pt) {
    if (!seenHand) return 0;
    const step = reach * (1 + 5 * behind);
    let slow = 0;
    const a = handQ.angleTo(seenQ);
    if (a > 0.62 * step) {
      handQ.copy(q2.copy(seenQ).rotateTowards(handQ, 0.62 * step));
      slow = 1;
    }
    const d = handAt.distanceTo(seenP);
    if (d > step) {
      handAt.lerp(seenP, 1 - step / d);
      slow = 1;
    }
    if (slow) guard(c, pt);
    return slow;
  }
  let slowed = 0;
  function apply() {
    const t = P.t,
      wob = P.shake * P.calm,
      body = J.body;
    for (const n in HOMEAT) {
      J[n].position.copy(HOMEAT[n]);
      if (n !== 'tube') J[n].quaternion.identity();
    }
    J.all.position.y = P.hop;
    J.all.rotation.y = P.turn;
    body.rotation.set(
      P.rx + G.rx.x + 0.014 * wob * sin(t * 97),
      P.ry + 0.012 * wob * sin(t * 71),
      P.rz + G.rz.x + 0.016 * wob * sin(t * 83),
    );
    body.position.set(P.x, BODY[1] + max(-0.62, P.y + G.y.x), P.z);
    body.updateMatrix();
    MB.copy(body.matrix);
    J.crown.position.y = max(0, G.crown.x) + 0.02 * wob * abs(sin(t * 61));
    MB.multiply(M.makeTranslation(0, J.crown.position.y, 0));
    J.crank.rotation.x = P.turns * TAU;
    // The tube on its trunnion. With its mouth on the floor the angle is found from the floor.
    const tube = J.tube,
      setTube = (a) => {
        tube.rotation.set(a, 0, -LEAN - P.tip - G.tip.x, 'ZXY');
        tube.quaternion.premultiply(q2.setFromAxisAngle(axis.set(0, 1, 0), P.swing));
        tube.position.x = HOMEAT.tube.x + P.out;
        tube.updateMatrix();
        return MT.multiplyMatrices(body.matrix, tube.matrix);
      };
    let a = REST + P.aim + G.aim.x + 0.02 * wob * sin(t * 67);
    if (P.scoop > 0) {
      let lo = 0.9,
        hi = 2.9;
      for (let n = 0; n < 12; n++) {
        const c = (lo + hi) / 2;
        setTube(c);
        const E = MT.elements;
        const y = E[13] + E[5] * TOP - 1.27 * sqrt(max(0, 1 - E[5] * E[5]));
        if (y > 0.1) lo = c;
        else hi = c;
      }
      a = mix(a, lo, P.scoop);
    }
    setTube(max(0.12, a));
    J.screw.rotation.y = -P.turns * TAU;
    J.screw.position.y = -P.back + 0.02 * wob * sin(t * 90);
    J.pinion.rotation.y = P.turns * TAU * (GEARS[0] / GEARS[1]) + PI / 8;
    me.coil.stretch(0.32 + P.back - 0.02 * wob * sin(t * 90));
    me.coil.mesh.position.y = -1.92 - J.screw.position.y * -1;
    const gate = J.gate,
      setGate = (g) => {
        gate.rotation.set(g, -PI / 2, 0, 'YXZ');
        gate.updateMatrix();
        M.multiplyMatrices(MT, gate.matrix);
        let y = 9;
        for (let i = 0; i < 8; i++) {
          const b = ((i + 0.5) * PI) / 4;
          y = min(
            y,
            v.set(1.2 * sin(b), 0.02, 1.36 + 1.2 * cos(b)).applyMatrix4(M).y,
            v.set(0.6 * sin(b), 0.34, 1.36 + 0.6 * cos(b)).applyMatrix4(M).y,
          );
        }
        return y;
      };
    let g = -2.1 * max(0, P.lid + G.lid.x),
      low = setGate(g) - 0.04;
    if (P.scoop > 0 && low < 0) {
      const s = setGate(g + 0.02) > setGate(g - 0.02) ? 0.05 : -0.05;
      for (let i = 0; i < 24 && low < 0; i++) {
        const was = low;
        g += s;
        low = setGate(g) - 0.04;
        if (low > 0) g -= (s * low) / (low - was);
      }
      setGate(g);
    } // the open lid lies on the floor, not in it
    // Treads stand on their lowest wheel; legs reach from ball to ball.
    for (const i of [0, 1]) {
      const n = 'RL'[i],
        tr = J['tread' + n],
        p = P['p' + i];
      tr.rotation.set(p, P['w' + i], 0, 'YXZ');
      let low = 9;
      for (const z of [1.12, -1.12]) low = min(low, 0.6 * cos(p) - z * sin(p) - 0.6);
      v.set(side[i] * 1.42, 2.36 - BODY[1], 1.5).applyMatrix4(body.matrix);
      const wide =
        0.3 * max(P.stance, ease((2.12 - v.y + P['y' + i] * 0.5) / 0.32) * ease((2.3 - abs(v.z - P['z' + i])) / 0.5)); // where his chin comes low the treads give way to the side; `stance` 1: they stand like that all the time
      tr.position.set(side[i] * (TREAD + wide) + P['x' + i], P['y' + i] - low, P['z' + i]);
      const r = rolled[i];
      for (const k of [0, 1]) J['wheel' + n + k].rotation.x = r / 0.52;
      me.belts[n].roll(r);
      // A leg at its end takes its tread along.
      ank
        .set(side[i] * (ANKLE[0] - TREAD), ANKLE[1], 0)
        .applyQuaternion(tr.quaternion)
        .add(tr.position);
      hipP.set(side[i] * HIP[0], HIP[1] - BODY[1], 0).applyMatrix4(body.matrix);
      {
        const h = hypot(ank.x - hipP.x, ank.z - hipP.z),
          up = hipP.y - ank.y - sqrt(max(0, 1.27 * 1.27 - h * h));
        if (up > 0) {
          ank.y += up;
          tr.position.y += up;
        }
      }
      v.set(1, 0, 0);
      v.set(0, 0, 1);
      Y.subVectors(hipP, ank).normalize();
      bone(J['shank' + n], ank, hipP, v.crossVectors(Y, v).clone());
      J['slide' + n].position.copy(hipP);
      J['slide' + n].quaternion.copy(J['shank' + n].quaternion);
    }
    // Arm: the hand first, then two bones to it.
    let c = 1.6,
      sp = 0,
      th = 0.6,
      pt = 0;
    const base = P.brokenHang || P.off ? null : 1;
    handPose(
      base ? { k: 'crank' } : { k: 'b', p: [-2.75, 2.75, 0.25], f: [-0.12, -1, 0.12], n: [-1, 0.1, 0.2] },
      handAt,
      handQ,
    );
    if (!base) {
      c = 0.35;
      th = 0.2;
    }
    for (const h of P.h) {
      handPose(h, v0, q2);
      const k = h.w;
      handAt.lerp(v0, k);
      handQ.slerp(q2, k);
      c = mix(c, h.curl, k);
      sp = mix(sp, h.spread, k);
      th = mix(th, h.thumb, k);
      pt = mix(pt, h.point ?? 0, k);
    }
    {
      const lowest = lowOf('hand', handQ);
      if (handAt.y + lowest < 0.02) handAt.y = 0.02 - lowest;
    }
    handRaw.copy(handAt);
    const soft = 1 - ease((t - seamAt) / 0.2);
    if (soft > 0 && seamAt > -5) {
      handAt.addScaledVector(handOff, soft);
      q2.identity().slerp(handOffQ, soft);
      handQ.premultiply(q2);
      c += gripOff[0] * soft;
      sp += gripOff[1] * soft;
      th += gripOff[2] * soft;
      pt += gripOff[3] * soft;
    }
    grip[0] = c;
    grip[1] = sp;
    grip[2] = th;
    grip[3] = pt;
    guard(c, pt);
    slowed = hurry(c, pt);
    hipP
      .set(...SHOULDER)
      .sub(B0)
      .applyMatrix4(body.matrix);
    v.subVectors(handAt, hipP);
    let d = v.length();
    const most = L1 + L2 - 0.02;
    if (d > most) {
      handAt.copy(hipP).addScaledVector(v, most / d);
      d = most;
    }
    {
      const near1 = 0.62;
      if (d < near1) {
        v.multiplyScalar(near1 / max(d, 1e-3));
        handAt.copy(hipP).add(v);
        d = near1;
      }
    }
    Y.subVectors(handAt, hipP).normalize();
    w.set(-1, -0.25, -0.75).applyQuaternion(body.quaternion);
    w.addScaledVector(Y, -w.dot(Y)).normalize();
    const A = (L1 * L1 - L2 * L2 + d * d) / (2 * d),
      H = sqrt(max(0, L1 * L1 - A * A));
    ank.copy(hipP).addScaledVector(Y, A).addScaledVector(w, H);
    const hinge = axis.crossVectors(w, Y).normalize().clone();
    bone(J.upper, hipP, ank, hinge);
    bone(J.fore, ank, handAt, hinge);
    J.hand.position.copy(handAt);
    J.hand.quaternion.copy(handQ);
    for (const i of [0, 1, 2])
      J['f' + i].rotation.set(-mix(c * (1 + 0.06 * (i - 1)), i === 2 ? 0 : c, pt), 0, -(i - 1) * sp);
    J.thumb.rotation.set(-0.75 * th, 0, thumbZ - 0.35 * th);
    HP.set(0, 1.0, -0.6).applyQuaternion(handQ).add(handAt);
    P.tipAt = (out) =>
      out
        .set(0.45, 0.92 + 0.94 + BALL, 0)
        .applyQuaternion(handQ)
        .add(handAt);
    me.cracks.visible = P.crack > 0.02;
    if (me.cracks.visible)
      me.cracks.material.color.setRGB(2.1 * P.crack, 0.7 * P.crack * (0.8 + 0.3 * sin(t * 51)), 0.05);
    for (const f of P.fl) flung(f);
    if (P.off || P.fl.length) {
      inAll(J.tube, MT);
    }
    // Balls.
    const B = me.balls,
      late = 1 - ease((t - seamAt) / max(0.01, seamLong));
    for (let i = 0; i < N; i++) {
      const o = ballP[i];
      P.balls(i, o);
      if (late > 0 && seamAt > -5) o.addScaledVector(off[i], late);
      o.y = max(o.y, BALL - P.hop);
      if (P.spin && !i) {
        q.setFromAxisAngle(axis.set(0, 1, 0), P.spin);
        ballM.compose(o, q.multiply(q2.setFromEuler(e.set(1.1, 0, 0.3, 'XYZ'))), W1);
      } else ballM.compose(o, ballQ[i], W1);
      B.setMatrixAt(i, ballM);
    }
    B.instanceMatrix.needsUpdate = true;
    kids();
    Object.assign(live, { dizzy: P.dizzy });
    const f = P.F,
      face = me.face;
    face.express(f.mood);
    face.look?.(max(-1, min(1, f.look)), max(-1, min(1, f.up)));
    face.brow = f.brow;
    face.glow = f.glow;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }
  // Seconds of one little one's round: on the hand, up, slide, jump, run round to the front, wait.
  const kp = V(),
    kq = Q(),
    ks = V(),
    WALKWAY = new T.CatmullRomCurve3([
      V(2.55, 0, -2.9),
      V(2.72, 0, -1.5),
      V(2.78, 0, 1.4),
      V(1.8, 0, 3.5),
      V(-1.0, 0, 3.9),
      V(-2.35, 0, 3.2),
    ]);
  function kids() {
    const K = me.kids;
    K.visible = P.kids >= 0;
    if (!K.visible) return;
    for (let i = 0; i < KIDS; i++) {
      const s = mod(P.kids + (i * T_HELP) / KIDS, T_HELP);
      let yaw = 0,
        sq = 1,
        lean = 0;
      const palm = (o) => o.set(0, 0.8, -0.28).applyQuaternion(handQ).add(handAt);
      if (s < 0.2) {
        palm(a1);
        kp.lerpVectors(WALKWAY.getPoint(1, a2), a1, s / 0.2);
        kp.y += 0.5 * hop(s / 0.2);
        yaw = PI * 0.8;
      } else if (s < 0.95) {
        palm(kp);
        yaw = 0.2;
        sq = 1 + 0.04 * sin(s * 30);
      } else if (s < 2.5) {
        const k = (s - 0.95) / 1.55,
          d = 1.95 + (long - 1.95) * (0.35 * k + 0.65 * k * k);
        brow(d, kp);
        kp.y -= BALL;
        brow(min(long, d + 0.15), a1);
        brow(d - 0.15, a2);
        a1.sub(a2);
        yaw = atan2(a1.x, a1.z);
        lean = -0.32;
        const l = 1 - ease((s - 0.95) / 0.13);
        if (l > 0) {
          palm(a2);
          kp.lerp(a2, l);
          kp.y += 0.15 * hop(l);
        }
      } else if (s < 2.95) {
        const k = (s - 2.5) / 0.45;
        brow(long, a1);
        a1.y -= BALL;
        kp.lerpVectors(a1, WALKWAY.getPoint(0, a2), k);
        kp.y = a1.y * (1 - k * k) + 0.9 * hop(k);
        yaw = PI / 2;
        lean = -0.2;
        sq = 1.08;
      } else {
        const k = (s - 2.95) / (T_HELP - 2.95),
          h = abs(sin(k * PI * 9));
        WALKWAY.getPoint(min(1, k * 1.08), kp);
        WALKWAY.getPoint(min(1, k * 1.08 + 0.02), a2);
        yaw = k < 0.92 ? atan2(a2.x - kp.x, a2.z - kp.z) : PI * 0.8;
        kp.y = 0.32 * h * (k < 0.92 ? 1 : 0.4);
        sq = 0.86 + 0.2 * h;
        if (k < 0.05) sq = 0.7;
      }
      kq.setFromEuler(e.set(lean, yaw, 0, 'YXZ'));
      K.setMatrixAt(i, ballM.compose(kp, kq, ks.set(1.14 / sqrt(sq), 1.14 * sq, 1.14 / sqrt(sq))));
    }
    K.instanceMatrix.needsUpdate = true;
  }

  const rolled = [0, 0],
    SOLID = new Set([
      't',
      'turns',
      'gi',
      'dead',
      'kids',
      'scoop',
      'calm',
      'off',
      'spin',
      'seam',
      'cranks',
      'brokenHang',
      'crack',
      'gold',
      'jump',
    ]);
  // Hit while he is stuck in the opening: he gets from there into what follows, joint by joint (gravitydrop/seam.js).
  const carry = makeSeam(me, 'body>slide*>shank*>tread* body>upper>fore>hand', 'screw pinion');
  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      id = k + (s.extra?.act ?? ''),
      old = P,
      go = s.move ?? 0,
      change = id !== wasK || t < wasT || abs(go - wasM) > 0.3,
      close = t >= wasT && t - wasT < 0.12;
    if (change) {
      if (close && old.turns !== undefined) {
        gi = old.gi ?? gi;
        lap = unW(old.turns + gi) - wasT;
      } else {
        lap = 0;
        gi = 0;
      }
      if (abs(lap) > 1e4) lap = mod(lap, ROUND);
    }
    if (t < wasT || t - wasT > 0.12) seenHand = false;
    aim(s);
    const fade = (left) => {
      if (from && left > 0)
        for (const n in from)
          if (typeof P[n] === 'number' && typeof from[n] === 'number' && !SOLID.has(n)) P[n] = mix(P[n], from[n], left);
    };
    if (change) {
      carry.next(s, wasK, wasT);
      const cut = !close || old.fl.length || P.fl.length > 3;
      from = cut ? null : old;
      start = t;
      heard = {};
      const oldB = ballP.map((p) => p.clone()),
        oldH = handAt.clone(),
        oldQ = handQ.clone(),
        oldG = [...grip];
      seamAt = -9;
      fade(1);
      const seenWas = seenHand;
      seenHand = false;
      apply();
      seenHand = seenWas; // where hand and balls would be with the body still in the old pose
      if (!cut) {
        // Steel balls are all alike: each new place is filled by the nearest old one.
        const free = new Set(oldB.keys());
        free.delete(0);
        off[0].subVectors(oldB[0], ballP[0]);
        for (let i = 1; i < N; i++) {
          let b = -1,
            m = 1e9;
          for (const j of free) {
            const d = oldB[j].distanceToSquared(ballP[i]);
            if (d < m) {
              m = d;
              b = j;
            }
          }
          free.delete(b);
          off[i].subVectors(oldB[b], ballP[i]);
        }
        if (P.seam === 0)
          off.forEach((o) => {
            if (o.length() > 1.2) o.set(0, 0, 0);
          });
        handOff.subVectors(oldH, handRaw);
        oldG.forEach((x, i) => {
          gripOff[i] = x - grip[i];
        });
        handOffQ.copy(oldQ).multiply(q2.copy(handQ).invert());
        seamAt = t;
        seamLong = P.seam || 0.1;
      }
    }
    wasK = id;
    wasT = t;
    wasM = go;
    fade(1 - ease((t - start) / 0.14));
    carry.free();
    apply();
    carry.mend(S.time ?? 0);
  }

  // ---- what is heard and seen the moment something happens
  const emit = (n, o) => me.fx?.emit(n, o),
    at = (n, x, y, z, o = {}) => ({ on: J[n], x, y, z, ...o }),
    dust = (x, z, n = 5, r = 0.2) => emit('puff', { on: me.root, x, y: 0.05, z, n, r, speed: 1.5 });
  const DO = {
    thud: () => {
      emit('puff', at('tube', 0, TOP + 0.05, 0.6, { n: 9, r: 0.26, speed: 2.4, dir: [0, 0.3, 1] }));
      emit('sparks', at('tube', 0, TOP, 0.8, { dir: [0, 0.4, 1], n: 6, speed: 4 }));
      G.y.v -= 2;
      G.crown.v += 2;
      G.lid.v += 3;
    },
    stood: () => {
      emit('sparks', at('body', 1.9, 2.4, 0.3, { dir: [0.6, 0.6, 1], n: 6, speed: 3 }));
      dust(-1.7, -1.4, 6, 0.22);
      dust(1.7, -1.4, 6, 0.22);
      G.crown.v += 2.4;
      G.tip.v += 1.2;
    },
    slump: () => {
      dust(-1.7, 1.1, 4, 0.17);
      dust(1.7, 1.1, 4, 0.17);
      G.crown.v += 2;
    },
    sigh: () =>
      emit('puff', at('body', -0.1, 0.9, 1.9, { kind: 'steam', n: 3, r: 0.15, speed: 1.1, dir: [0, -0.4, 1] })),
    fire: () => {
      emit('sparks', at('tube', 0, TOP + 0.2, 0, { dir: [0, 1, 0], n: 12, speed: 8, spread: 0.35 }));
      emit('puff', at('tube', 0, TOP + 0.6, 0, { n: 3, r: 0.18, speed: 8, dir: [0.25, 1, 0] }));
      dust(-1.7, -0.6, 6, 0.24);
      dust(1.7, -0.6, 6, 0.24);
      G.crown.v += 1;
    },
    kick: () => {
      G.crown.v += 2.4;
      dust(-1.7, -1.6, 8, 0.26);
      dust(1.7, -1.6, 8, 0.26);
      emit('puff', at('tube', 0, TOP + 0.4, 0, { n: 5, r: 0.24, speed: 5, dir: [0, 1, 0] }));
    },
    gap: () => {
      G.lid.v += 2;
    },
    down: () => {
      emit('sparks', at('body', 1.9, 2.4, 0.3, { dir: [0.6, 0.6, 1], n: 9, speed: 4 }));
      G.y.v -= 2;
      G.crown.v += 1.6;
    },
    fullup: () => {
      emit('clink', at('tube', 0, TOP + 0.3, 0, { dir: [0, 1, 0], r: 0.45 }));
      G.lid.v += 4;
    },
    clonk: () => {
      head(a1);
      a1.y -= 0.3;
      emit('clink', { on: me.root, x: a1.x, y: a1.y, z: a1.z, dir: [0, 1, 0.3], r: 0.35 });
      G.y.v -= 1.5;
    },
    gone: () => {
      G.lid.v += 7;
      G.crown.v += 1.5;
    },
    ouchfoot: () => {
      emit('clink', { on: me.root, x: -1.6, y: 1.5, z: 1.4, dir: [0, 0.7, 1], r: 0.5 });
    },
    jolt: () => {
      G.crown.v += 2.4;
      G.lid.v += 5;
    },
    ring: () => {
      emit('sparks', at('tube', 0, 0.3, 1.1, { dir: [0, 0.3, 1], n: 6, speed: 3 }));
      G.tip.v += 1.6;
      G.crown.v += 2;
    },
    take: () => {
      G.crown.v += 0.8;
    },
    shot: () => {
      emit('sparks', { on: me.root, x: -1.45, y: 2.1, z: 3.6, dir: [0.1, 0, 1], n: 14, speed: 7, spread: 0.3 });
      dust(-1.6, 3.2, 5, 0.16);
    },
    caught: () => {
      emit('clink', { on: me.root, x: HP.x, y: HP.y, z: HP.z, dir: [-0.5, 0.4, -1], r: 0.3 });
    },
    haa: () =>
      emit('puff', at('body', -0.1, 1.45, 1.9, { kind: 'steam', n: 4, r: 0.17, speed: 1.6, dir: [-0.2, -0.05, 1] })),
    glint: () => emit('clink', { on: me.root, x: HP.x, y: HP.y + 0.2, z: HP.z + 0.4, dir: [0, 0.2, 1], r: 0.42 }),
    glint2: () => emit('clink', { on: me.root, x: HP.x + 0.2, y: HP.y, z: HP.z + 0.4, dir: [0, 0.2, 1], r: 0.24 }),
    pin: () => {
      emit('clink', at('body', 2, 2.8, 0.4, { dir: [0.5, 0.3, 1], r: 0.7 }));
      emit('sparks', at('body', 2, 2.8, 0.3, { dir: [0.6, 0.8, 0.6], n: 14, speed: 5 }));
    },
    tubedown: () => {
      emit('slam', { on: me.root, x: LIE.to.x, y: 0.02, z: LIE.to.z + 0.3, r: 1.1, cracks: false, star: false });
      dust(4.6, -0.8, 10, 0.28);
      G.y.v += 3;
    },
    heave: () => {
      dust(1.7, 0.9, 5, 0.22);
      G.y.v -= 3;
    },
    plop: () => dust(-0.9, 3.8, 2, 0.12),
    fold: () => dust(0, 1.4, 3, 0.16),
    burst: () => {
      emit('blast', at('body', 0, 1.8, 0.4, { r: 1.6, colors: ['red', 'blue', 'yellow', 'brass'] }));
      emit('chips', at('body', 0, 1.8, 0.6, { n: 16, speed: 6, colors: ['red', 'blue', 'yellow'] }));
      emit('puff', at('body', 0, 1.0, 0.6, { n: 10, r: 0.45, speed: 3 }));
    },
  };
  function hear(n) {
    if (DO[n]) return DO[n]();
    const k = n.replace(/\d+$/, ''),
      i = +(n.match(/\d+$/)?.[0] ?? 0);
    if (k === 'pull') {
      G.y.v -= 1.6;
      G.lid.v += 1.5;
      emit('sparks', at('tube', -0.4, -2.0, -0.4, { dir: [0, -0.4, -1], n: 2 + i, speed: 2.5 }));
    } else if (k === 'click') {
      emit('sparks', at('tube', 0, -2.2, 0.3, { dir: [0, -1, 0.2], n: 4, speed: 3 }));
      G.aim.v += 0.5;
    } else if (k === 'hit') {
      const p = FAN[(i * 2) % 6];
      dust(p.x * 0.65, p.z * 0.75, 4, 0.18);
    } else if (k === 'in') {
      emit('sparks', at('tube', 0, TOP, 0.8, { dir: [0, 1, 0.3], n: 3, speed: 2 }));
      G.tip.v += 1.5;
      G.crown.v += 0.9;
      G.y.v -= 1.2;
    } else if (k === 'gone')
      emit('sparks', at('tube', 0, TOP + 0.1, 0, { dir: [0, 1, 0], n: 5, speed: 7, spread: 0.3 }));
    else if (k === 'stamp') {
      dust(side[i % 2] * 1.8, 0.8, 6, 0.2);
      G.y.v -= 2;
      G.crown.v += 1.2;
    } else if (k === 'clack') {
      G.lid.v += 3;
      emit('sparks', at('tube', 0, TOP + 0.1, 1, { dir: [0, 0.4, 1], n: 4, speed: 2 }));
    } else if (k === 'clatter' || k === 'slap') {
      G.crown.v += 1.1;
      if (k === 'slap' && i % 2) dust(-1.9, 1.3, 2, 0.12);
    } else if (k === 'miss') {
      const [x, z] = [
        [-2.7, 3.2],
        [-0.6, 3.9],
        [-3.4, 2.2],
      ][i];
      dust(x, z, 4, 0.17);
    } else if (k === 'shine')
      emit('sparks', { on: me.root, x: HP.x, y: HP.y, z: HP.z, dir: [0, 0.3, 1], n: 2, speed: 1.4, life: 0.3 });
    else if (k === 'pant')
      emit(
        'puff',
        at('body', -0.1, 0.9, 1.9, { kind: 'steam', n: i > 1 ? 4 : 2, r: 0.16, speed: 1.3, dir: [0.1, -0.3, 1] }),
      );
    else if (k === 'tock') {
      emit('sparks', at('tube', -0.8, 0.8, 0.6, { dir: [0, 0.4, 1], n: 3, speed: 2 }));
      G.tip.v += 1.1;
      G.lid.v += 3;
      G.crown.v += 1;
    } else if (k === 'chug') {
      dust(-1.75, -1.5, 1, 0.12);
      dust(1.75, -1.5, 1, 0.12);
      G.crown.v += 0.6;
    } else if (k === 'rain') {
      for (const s of [1, -1]) dust(s * (1.2 + i), 1.5 * cos(i * 2 + s), 4, 0.18);
    }
  }

  // ---- time passes
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    turned = Q(),
    root = V(),
    rootWas = V(),
    rollAx = V(),
    zWas = [null, null];
  let seen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1;
      J.crown.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.crown.matrixWorld).divideScalar(size);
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
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? go : null;
      rootWas.copy(root);
      const a = P.fl.length > 4 ? acc.set(0, 0, 0) : acc.multiplyScalar(P.calm);
      run(G.rx, dt, P.rx, -a.z * 0.05);
      run(G.rz, dt, P.rz, a.x * 0.05);
      run(G.y, dt, P.y, -a.y * 0.03);
      run(G.aim, dt, P.aim, -a.z * 0.12);
      run(G.tip, dt, 0, -a.x * 0.09);
      run(G.lid, dt, P.lid, max(0, -a.y) * 0.5);
      if (P.lid + G.lid.x < 0) {
        G.lid.x = -P.lid;
        if (G.lid.v < 0) G.lid.v *= -0.35;
      }
      run(G.crown, dt, 0, max(0, -a.y - 60) * 0.2);
      if (G.crown.x < 0) {
        G.crown.x = 0;
        if (G.crown.v < 0) G.crown.v *= -0.4;
      }
      // Treads turn exactly as far as they go.
      const drive = S.phase === 'idle' && (S.move ?? 0) > 0.01 ? (speed ?? S.move * WALK) * dt : speed ? speed * dt : 0;
      for (const i of [0, 1]) {
        const z = P['z' + i];
        if (zWas[i] !== null && abs(z - zWas[i]) < 1.5) rolled[i] += z - zWas[i];
        zWas[i] = z;
        rolled[i] += drive;
      }
      const b = floor(((S.time ?? 0) + 1.1) / 2.96);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face?.blink?.();
      }
      for (const n in P.on) if (!heard[n]) hear(n);
      for (const n in heard) if (!P.on[n]) delete heard[n];
      for (const n in P.on) heard[n] = true;
      reach = max(0.05, dt * 62);
      carry.free();
      apply();
      carry.mend(S.time ?? 0);
      seenP.copy(handAt);
      seenQ.copy(handQ);
      seenHand = true;
      behind = slowed ? behind + dt : 0;
      // Balls roll by the way they have gone.
      for (let i = 0; i < N; i++) {
        v.subVectors(ballP[i], ballWas[i]);
        const d = v.length();
        ballWas[i].copy(ballP[i]);
        if (d > 1e-5 && d < 1) {
          rollAx.set(v.z, 0, -v.x);
          const l = rollAx.length();
          if (l > 1e-5) ballQ[i].premultiply(q.setFromAxisAngle(rollAx.multiplyScalar(1 / l), l / BALL)).normalize();
          else ballQ[i].premultiply(q.setFromAxisAngle(rollAx.set(1, 0, 0), (d / BALL) * 0.5)).normalize();
        }
      }
    }
    me.face?.tick?.(dt);
  }
  // Where the mouth of the tube is when it goes off.
  const MZ = V(2, 3.4, 3.4);
  aim({ time: 0, phase: 'strike', p: 0.35 });
  P.balls = (i, o) => o.set(0, 5, 0);
  apply();
  inTube(TOP + 0.3, 0, 0, MZ);
  wasK = '';
  lap = 0;
  gi = 0;
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 2.4 * z * power;
      G.rz.v -= 2.4 * x * power;
      G.aim.v += 2.5 * power;
      G.tip.v += 1.2 * power;
      G.lid.v += 5 * power;
      G.crown.v += 2 * power;
    },
  };
}
