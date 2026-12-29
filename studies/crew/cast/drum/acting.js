// How the drum moves. He knows one song: BOOM, boom, ba-boom, BOOM. Everything he does has it in it.
// `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets springs, skin and nuts run.
// The skin is a real sheet: a grid that waves run over. Beaters, a falling stick and the little one push it down, the rest it does alone.
import { split } from '../gravitydrop/split.js';
import { makeSeam } from '../gravitydrop/seam.js';
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import {
  FLOOR,
  SKIN,
  RS,
  SHOULDER,
  L1,
  L2,
  LS,
  BALL,
  TREAD,
  HUB,
  WR,
  CRANK,
  WHEELS,
  SPRINGS,
  PIVOT,
  NUTS,
  TOY,
  FEET,
  LIDS,
  RINGS,
  RSEG,
} from './model.js';
const { exp, floor, hypot, sin, cos, PI, max, min, abs, sqrt, sign } = Math,
  U = 1 / SCALE,
  NONE = Object.freeze({}),
  V = () => new T.Vector3(),
  mix = (a, b, k) => a + (b - a) * k,
  TAU = PI * 2,
  GRAV = 9.81 * U;
const beat = (p, a, b, c, d) => ease((p - a) / (b - a)) * (1 - ease((p - c) / (d - c))),
  side = [-1, 1],
  WALK = 1.35 * U,
  PARK = -0.52;
// At rest the arms hang beside him, mallets low before his treads. From there to his skin the way goes round the outside of the hood, over WAY. REST = let them hang.
const HANG0 = [3.4, -4.43, 1.2, -0.85, 1.75],
  WAY = [4.9, 2.0, 0.9, 0.7, 1.7],
  REST = null,
  NEAR = [0.92, 0.52, 0.3, 0.3, 0.12],
  SPLAT = [4.75, 0.53, 1.35, -0.5, 2.45];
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

// ---- the song. A hit = [time, hand 0 right 1 left 2 both, power]
const BAR = [
  [0, 0, 0.75],
  [0.25, 1, 0.6],
  [0.375, 0, 0.45],
  [0.5, 1, 0.65],
  [0.75, 2, 1],
];
const bar = (at, long, k = 1) => BAR.map(([u, h, p]) => [at + u * long, h, p * k]);
const roll = (at, long, n, k = 0.4) => Array.from({ length: n }, (_, i) => [at + (i / n) * long, i % 2, k]);
const TICKS = [0.46, 0.8, 1.14, 1.48],
  COUNT = 1.74;
const FIRST = 0.13,
  BARS = [1.2, 0.88, 0.64, 0.48, 0.36],
  SOLO = [],
  STARTS = [];
{
  let t = FIRST;
  for (const l of BARS) {
    STARTS.push(t);
    SOLO.push(...bar(t, l));
    t += l;
  }
  STARTS.push(t);
  SOLO.push(...roll(t, 0.5, 9, 0.5));
}
// BOOM, boom (off the floor), ba-boom (in the air), BOOM (down again): one hop in each bar, as high as its time allows, so lower and quicker each time. Rings run out only from beats on the floor.
const JUMPS = BARS.map((l, n) => [STARTS[n] + 0.25 * l, STARTS[n] + 0.75 * l]),
  GROUND = SOLO.filter(([x, , k]) => k >= 0.44 && !JUMPS.some(([a, b]) => x > a + 0.01 && x < b - 0.01)),
  HANG = [0.95, 1.85, 0.05, 0.85, 0.08];
// With one arm he plays two bars with holes in them, then the one hand hurries to do both parts: later and wider with every beat. ONE[i] = the song without arm i, HOLES[i] = what arm i would have beaten. Fifth number: where on the skin (+ = his left).
const ONE = [[], []],
  HOLES = [[], []];
for (const i of [0, 1]) {
  let last = -9;
  for (const [t, h, k] of SOLO) {
    const n = STARTS.filter((x) => t >= x - 1e-6).length - 1,
      m = max(0, n - 2),
      s = side[1 - i];
    if (n < 2) {
      if (h === i) HOLES[i].push(t);
      else {
        ONE[i].push([t, 1 - i, h === 2 ? k * 0.75 : k, h === 2 ? 2 : 0, s * 0.62]);
        last = t;
      }
      continue;
    }
    const at = max(t + (h === i ? 0.04 : 0), last + 0.135);
    if (at > STARTS[5] + 0.28) break;
    last = at;
    ONE[i].push([
      at,
      1 - i,
      h === 2 ? k * 0.75 : max(k, 0.5),
      h === 2 ? 2 : 0,
      h === i ? -s * (0.66 + 0.16 * m) : s * (0.66 + 0.2 * m),
    ]);
  }
}
const ONEGROUND = ONE.map((l) =>
    l.filter(([x, , k]) => k >= 0.44 && !JUMPS.some(([a, b]) => x > a + 0.01 && x < b - 0.01)),
  ),
  KNOCKS = [0.94, 1.18, 1.42];
const MISS = STARTS.at(-1) + 0.6,
  RISE = 1.75,
  UPV = sqrt(2 * GRAV * RISE),
  LAND1 = MISS + 0.03 + (UPV + sqrt(2 * GRAV * (RISE + 0.45))) / GRAV,
  HOPS = [0.62, 0.42, 0.27, 0.17, 0.11, 0.07];
const LANDS = [LAND1];
for (const h of HOPS) LANDS.push(LANDS.at(-1) + h);
const FALLEN = LANDS.at(-1) + 0.27,
  STRIKE = FALLEN + 0.06;
const STICK_HITS = LANDS.map((t, i) => [t, 0, 0.9 * 0.7 ** i]);
const TOTAL = {
  recover: 2.3,
  wind: COUNT,
  notice: 0.55,
  bwind: 1.35,
  bstrike: 1.35,
  brecover: 1.7,
  laugh: 2.95,
  disarmed: 7.6,
  surrender: 4.8,
  helps: 4,
  die: 4.15,
  fidget: 8.4,
};
export const REEL = {
  'Solo!': [
    ['notice', TOTAL.notice],
    ['wind', TOTAL.wind],
    ['strike', STRIKE],
    ['recover', TOTAL.recover],
  ],
  'One big BOOM': [
    ['wind', TOTAL.bwind, { mode: 'boom' }],
    ['strike', TOTAL.bstrike, { mode: 'boom' }],
    ['recover', TOTAL.brecover, { mode: 'boom' }],
  ],
  Walk: [['idle', 3.2, { move: 1 }]],
  Fidget: [['idle', TOTAL.fidget, { calm: true }]],
  Laugh: [['laugh', TOTAL.laugh]],
  Gasp: [['gasp', 0.7]],
  Panic: [['panic', 1.5]],
  Punched: [['ouch', 0.5, { hit: 1 }]],
  Dizzy: [['stun', 2.4, { hit: 1 }]],
  Disarmed: [['act', TOTAL.disarmed, { extra: { act: 'disarmed' } }]],
  Surrender: [['act', TOTAL.surrender, { extra: { act: 'surrender' } }]],
  Helps: [
    ['act', TOTAL.helps, { extra: { act: 'helps' } }],
    ['act', TOTAL.helps, { extra: { act: 'helps' } }],
  ],
  'Knocked out': [['die', TOTAL.die]],
};
export const CARD = {
  name: 'Drum',
  line: 'He knows one song and thinks it is the best song there is.',
  weapon: 'Beats rings over the floor, faster and faster, until he loses the beat.',
  tool: 'Hit the brass shoulder sockets while he hangs there dazed after his solo: each arm pops off by itself.',
  helps: 'Lies still as a trampoline and rolls after small toys so that they land soft.',
  size: [1.75, 4.0, 10.6],
};
const HELP = [
    [0, 0.95, 0],
    [0.95, 0.95, 1.25],
    [1.9, 0.85, 0],
    [2.75, 1.25, 0],
  ],
  HG = 10; // the little one's jumps: [start, long, where he comes from]
const BURST = 1.36,
  CRACKS = [
    [0.16, 0.33],
    [0.48, 0.67],
    [0.8, 1.17],
  ]; // the seams fly open and snap shut again: [when, how far]

// A thing that falls and bounces: height at u, from y0 with speed v0 down to y1. Also says how far it is on its way to lying still.
function bounce(u, y0, v0, y1, e = 0.42, g = GRAV) {
  let t = (v0 + sqrt(v0 * v0 + 2 * g * max(0, y0 - y1))) / g;
  const vi = sqrt(v0 * v0 + 2 * g * max(0, y0 - y1)),
    end = t + (2 * vi * e) / g / (1 - e);
  if (u < t) return [y0 + v0 * u - (g * u * u) / 2, u / end];
  let v = vi * e,
    left = u - t;
  for (let i = 0; i < 7; i++) {
    const d = (2 * v) / g;
    if (left < d) return [y1 + v * left - (g * left * left) / 2, min(1, u / end)];
    left -= d;
    v *= e;
  }
  return [y1, 1];
}

export function makeActing(me) {
  weld(me);
  split(me, me.nuts, NUTS, (i) => i);
  const J = me.joints,
    live = (me.live = { dizzy: 0 }),
    OFF = ['x', 'y', 'z'];
  const fresh = () => ({
    x: 0,
    z: 0,
    yaw: 0,
    hop: 0,
    tip: 0,
    y: 0,
    heel: 0,
    rx: 0.12,
    ry: 0,
    rz: 0,
    tl: 0,
    tr: 0,
    drive: 0,
    vis: 0,
    lidA: 0,
    lidB: 0,
    lidC: 0,
    dome: 0,
    shake: 0,
    part: 0,
    turn: 0,
    tuner: 0,
    h0: 1,
    h1: 1,
    sw0: 0,
    sw1: 0,
    x0: NEAR[0],
    y0: NEAR[1],
    z0: NEAR[2],
    e0: NEAR[3],
    a0: NEAR[4],
    x1: NEAR[0],
    y1: NEAR[1],
    z1: NEAR[2],
    e1: NEAR[3],
    a1: NEAR[4],
    k0: 0,
    k1: 0,
    X0: 0,
    Y0: 0,
    Z0: 0,
    E0: 0,
    A0: 0,
    X1: 0,
    Y1: 0,
    Z1: 0,
    E1: 0,
    A1: 0,
  });
  let P = fresh(),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    rolled = 0,
    turned = 0,
    keyBy = 0,
    lastU = -1,
    lastId = '',
    calmAt = 0,
    winks = 0,
    seed = 1;
  const G = {
    rx: spring(13, 0.2, 0.3, 0.2),
    rz: spring(13, 0.2, 0.3, 0.2),
    y: spring(24, 0.22, 0.35, 0.22),
    vis: spring(26, 0.13, 0.55, 0.7),
    visz: spring(31, 0.14, 0, 0.12),
    key: spring(46, 0.18, 1, 0.8),
    rim: spring(70, 0.1, 0, 0.09),
    swing: [spring(15, 0.2, 0, 0.5), spring(15, 0.2, 0, 0.5)],
  };

  // ---- hands
  const put = (i, x, y, z, e, a) => {
    P['x' + i] = x;
    P['y' + i] = y;
    P['z' + i] = z;
    P['e' + i] = e;
    P['a' + i] = a;
    P['h' + i] = 0;
  };
  // h = how much he lets the arm hang: 1 all, 0 it is where x, y, z, e, a say. A new wish takes over from hanging and from the last wish alike.
  const to = (i, q, k) => {
    if (!(k > 0)) return;
    k = min(1, k);
    const h = P['h' + i];
    if (!q) {
      P['h' + i] = mix(h, 1, k);
      return;
    }
    const h2 = h * (1 - k),
      w = k / (1 - h + h * k);
    ['x', 'y', 'z', 'e', 'a'].forEach((n, j) => (P[n + i] = mix(P[n + i], q[j], w)));
    P['h' + i] = h2;
  };
  const root = (i, q, k) => {
    P['k' + i] = k;
    ['X', 'Y', 'Z', 'E', 'A'].forEach((n, j) => (P[n + i] = q[j]));
  };
  // An arm that lies on the floor beats nothing: the song has holes, and what both hands did one does, not as loud. -1 = both are there, 0 or 1 = this one is missing, 2 = none left.
  const lame = () => (J.stickR.userData.off ? (J.stickL.userData.off ? 2 : 0) : J.stickL.userData.off ? 1 : -1),
    kept = [0, 1].map(
      (i) =>
        new Map([
          [SOLO, ONE[i]],
          [GROUND, ONEGROUND[i]],
        ]),
    ),
    NOTHING = [];
  const mine = (hits) => {
    const i = lame();
    if (i < 0 || !hits.length) return hits;
    if (i > 1) return NOTHING;
    let l = kept[i].get(hits);
    if (!l)
      kept[i].set(
        hits,
        (l = hits
          .filter((h) => h[1] !== i)
          .map((h) => (h[1] === 2 ? [h[0], 1 - i, h[2] * 0.75, 2, side[1 - i] * (h[4] ?? 0.62)] : h))),
      );
    return l;
  };
  // Both hands play a list of hits. Up slowly, hang, down like a hammer; a long wait makes a high swing.
  function play(hits, u, { high = 1.75, only = -1, from: f = -9, spread = 0.62 } = {}) {
    for (let i = 0; i < 2; i++) {
      if (only >= 0 && i !== only) continue;
      let was = null,
        next = null;
      for (const h of hits) {
        if (h[1] !== i && h[1] !== 2) continue;
        if (h[0] <= u) was = h;
        else {
          next = h;
          break;
        }
      }
      const spot = (h) => (h[4] === undefined ? spread + 0.05 * sin((next?.[0] ?? 0) * 9) : side[i] * h[4]);
      let x = spot(next ?? was ?? NOTHING);
      const z = 0.28 + 0.06 * cos((next?.[0] ?? 0) * 7);
      if (!next) {
        if (was) {
          const a = u - was[0],
            k = ease((a - 0.04) / 0.5);
          put(i, x, -0.2 * was[2] * max(0, 1 - a / 0.05) + 0.02, z, -0.34, 0.1);
          to(i, REST, k);
        }
        continue;
      }
      if (!was && u <= max(f, next[0] - 0.8)) continue;
      const t0 = was ? was[0] : max(f, next[0] - 0.8),
        long = max(0.03, next[0] - t0),
        s = clamp01((u - t0) / long),
        h = min(high, max(0.3, 3.1 * long)),
        lift = s < 0.66 ? 1 - (1 - s / 0.66) ** 2 : 1 - ((s - 0.66) / 0.34) ** 2,
        near = max(was ? was[2] * max(0, 1 - (u - was[0]) / 0.045) : 0, next[2] * max(0, 1 - (next[0] - u) / 0.03));
      if (was && next[4] !== undefined) x = mix(spot(was), x, ease(s));
      put(
        i,
        x + 0.35 * lift * min(1, h),
        h * lift - 0.24 * near,
        z - 0.2 * lift,
        mix(-0.34, 0.62, lift * min(1, h * 0.8)),
        0.1,
      );
      if (!was) P['h' + i] = 1 - ease(s / 0.72);
    }
  }
  // What each hit does to all of him: down on his springs, over to the side, a nod; big ones throw him off the floor.
  function feelIt(hits, u, { hop = 0, amount = 1 } = {}) {
    hits = mine(hits);
    for (const [t, h, k, , x] of hits) {
      const a = u - t;
      if (a < 0 || a > 0.9) continue;
      const d = exp(-a * 10);
      P.y -= 0.2 * k * d * cos(a * 26) * amount * P.calm;
      P.rx += 0.075 * k * exp(-a * 8) * cos(a * 20) * amount * P.calm;
      if (h < 2) P.rz -= (x ? 1.6 * x : side[h]) * 0.06 * k * exp(-a * 7) * amount * P.calm;
      P.vis += 0.17 * k * exp(-a * 9) * amount;
      if (hop && h === 2) {
        const l = sqrt((8 * hop * k) / GRAV);
        P.hop = max(P.hop, a < l ? 4 * hop * k * (a / l) * (1 - a / l) : 0);
      }
    }
    P.rings.push(
      ...hits
        .filter(([t, , k]) => u >= t && u - t < 0.8 && k >= 0.44)
        .slice(-RINGS)
        .map(([t, , k]) => [(u - t) / 0.8, k]),
    );
  }
  // The empty shoulder does its part all the same: a jerk forward and down on that side. d = seconds after the beat.
  const shrug = (d, s, k = 1) => {
    const w = k * beat(d, -0.12, 0, 0.05, 0.3);
    P.ry -= s * 0.26 * w;
    P.rz -= s * 0.19 * w;
    P.y -= 0.14 * w;
    P.rx += 0.06 * w;
    P.vis += 0.25 * w;
    return w;
  };
  const cues = (id, u, hits, more = []) => {
    P.id = id;
    P.u = u;
    P.hits = mine(hits);
    P.cue = more;
  };

  function aim({
    time: t = 0,
    phase: k = 'idle',
    p = 0,
    move: m = 0,
    flash = 0,
    mode = '',
    yaw = 0,
    reduce = false,
    extra = NONE,
  }) {
    P = fresh();
    extra = extra ?? NONE;
    p = clamp01(p);
    const F = (P.F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 }),
      calm = (P.calm = reduce ? 0.35 : 1);
    P.rings = [];
    P.free = [null, null];
    P.loose = [-1, -1];
    P.arms = 1;
    P.toy = null;
    P.id = '';
    P.hits = [];
    P.cue = [];
    P.u = 0;
    P.t = t;
    P.dizzy = 0;
    P.burst = -1;
    P.nuts = 1;
    P.fly = [];
    // Standing about: his engine hums, his beaters cannot keep still.
    P.y = 0.025 * sin(4.1 * t) * calm;
    P.rz = 0.025 * sin(2.05 * t) * calm;
    for (const i of [0, 1])
      P['sw' + i] = (0.05 * sin(2.05 * t + i * 0.7) + 0.05 * abs(sin(4.1 * t + i * 1.57)) ** 3) * calm;
    if (m > 0.01) march(t, m, F);
    const boom = mode === 'boom',
      f = feel(t, k, p, { extra, reduce, yaw }, 12);
    if (k === 'notice') notice(p * TOTAL.notice, F);
    else if (k === 'wind') boom ? load(p * TOTAL.bwind, F, t) : count(p * TOTAL.wind, F, t);
    else if (k === 'strike') boom ? slam(p * TOTAL.bstrike, F) : solo(p * STRIKE, F, t);
    else if (k === 'recover') boom ? rain(p * TOTAL.brecover, F) : cough(p * TOTAL.recover, F, t);
    else if (k === 'laugh') laugh(p * TOTAL.laugh, F, t);
    else if (k === 'gasp') gasp(p, F);
    else if (k === 'panic') panic(p, F, t);
    else if (k === 'ouch') ouch(p, f, F);
    else if (k === 'stun') stun(p, F, t, extra.from || 0);
    else if (k === 'act' && extra.act === 'surrender') surrender(p * TOTAL.surrender, F, t);
    else if (k === 'act' && extra.act === 'helps') helps(p * TOTAL.helps, F);
    else if (k === 'act') disarmed(p * TOTAL.disarmed, F, t);
    else if (k === 'die') die(p * TOTAL.die, F, t);
    else if (k === 'fume') {
      const h = bar(0.32, 0.6);
      play(h, p * 0.95, { from: 0 });
      feelIt(h, p * 0.95, { hop: 0.6 });
      cues('fume', p * 0.95, h);
      F.mood = 'angry';
      F.glow = 0.3;
    } else if (k === 'sleep') {
      P.y = -0.22 + 0.05 * sin(t * 1.7);
      P.vis = 0.9;
      P.rx = 0.17;
      P.dome = 0.35 * (0.5 + 0.5 * sin(t * 1.7));
      F.mood = 'sleepy';
    } else if (k === 'idle' && extra.calm && m < 0.01) {
      const u = p > 0 ? p * TOTAL.fidget : (t - calmAt - 1.6) % (TOTAL.fidget + 3);
      if (u > 0 && u < TOTAL.fidget) fidget(u, F, t);
    }
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle' || k === 'recover') {
      P.rx -= 0.16 * clamp01(flash);
      P.vis += 0.5 * clamp01(flash);
    }
  }

  // Left, right: his march is the song at a stroll. The treads waddle under him, the arms swing far too wide.
  function march(t, m, F) {
    const L = 1.7,
      n = floor(t / L),
      hits = [...bar((n - 1) * L, L, 0.8), ...bar(n * L, L, 0.8), ...bar((n + 1) * L, L, 0.8)],
      w = min(1, m * 1.4),
      q = (t / L) * TAU * 2,
      sway = sign(sin(q)) * abs(sin(q)) ** 0.6,
      late = sin(q - 0.7),
      step = abs(cos(q)) ** 6;
    // On the way he only hums it: the skin bulges with every beat, the arms swing low, one against the other, a little behind his feet.
    feelIt(hits, t, { hop: 0.1 });
    P.rings.length = 0;
    cues('march', t, []);
    for (const [x, , k] of hits) {
      const a = t - x;
      if (a > 0 && a < 0.6) P.dome += 0.5 * k * min(1, a * 30) * exp(-a * 9) * w;
    }
    for (const i of [0, 1]) {
      const a = side[i] * sin(q - 0.35);
      P['sw' + i] = (0.12 + (a > 0 ? 0.62 : 0.4) * a) * w;
    }
    // His weight goes over one tread, its springs sink, the other one lifts its nose: like a big drummer in a parade. He dips each time he comes down.
    P.rx = mix(0.09, P.rx - 0.07 + 0.1 * step, w);
    P.rz += 0.2 * sway * w;
    P.ry = 0.16 * sin(q + 0.6) * w;
    P.tl = 0.3 * max(0, sway) * w;
    P.tr = 0.3 * max(0, -sway) * w;
    P.y += (0.16 * abs(sway) - 0.26 * step) * w;
    P.vis += (0.12 + 0.5 * abs(cos(q - 0.55)) ** 8) * w;
    P.visz = -0.05 * late * w;
    F.mood = (t / L) % 2 < 1 ? 'smug' : 'idle';
    F.look = 0.7 * late;
  }
  function notice(u, F) {
    const jump = beat(u, 0, 0.1, 0.2, 0.42);
    P.vis = -0.75 * jump + 0.35 * ease((u - 0.36) / 0.15);
    P.y += 0.32 * jump;
    P.rx -= 0.16 * jump;
    for (const i of [0, 1]) {
      to(i, [1.3, 1.3, -0.1, 0.9, 0.1], 0.45 * beat(u, 0, 0.14, 0.2, 0.42));
      P['sw' + i] -= 0.35 * ease((u - 0.38) / 0.17);
    }
    F.mood = u < 0.3 ? 'shock' : 'smug';
    F.brow = u > 0.3 ? -0.6 : 0.5;
  }

  // One, two, three, four. Both sticks over his head, wood on wood.
  function count(u, F, t) {
    const gap = lame();
    if (gap === 2) return bareCount(u, F);
    if (gap >= 0) return countOne(u, F, gap);
    const n = TICKS.filter((x) => u >= x).length,
      up = ease((u - 0.04) / 0.36),
      cross = [-0.42, 1.95, 0.5, 0.6, 0.05];
    let close = 0,
      kick = 0;
    for (const x of TICKS) {
      const a = u - x;
      if (a < 0) close = max(close, a > -0.13 ? 1 - (a / -0.13) ** 2 * (a < 0 ? 1 : 0) : 0);
      else {
        close = max(close, 1 - ease(a / 0.13));
        kick += exp(-a * 9) * cos(a * 24);
      }
    }
    const g = 1 - close;
    for (const i of [0, 1])
      to(
        i,
        [
          mix(cross[0], 0.95, g),
          cross[1] + 0.12 * n + 0.25 * g + (i ? 0.1 : 0),
          cross[2] + (i ? 0.17 : -0.17),
          mix(cross[3], 0.95, g),
          cross[4],
        ],
        up,
      );
    for (const i of [0, 1]) P['sw' + i] -= 0.35 * (1 - up);
    P.y += -0.05 * n - 0.17 * kick + 0.12 * up - 0.3 * beat(u, -0.1, 0.07, 0.1, 0.34);
    P.rx = 0.12 - 0.13 * up + 0.05 * kick - 0.015 * n;
    P.rz += 0.06 * (n % 2 ? 1 : -1) * ease((u - 0.2) * 4) * (n < 4 ? 1 : 0);
    P.vis = 0.08 + 0.2 * kick;
    P.tl = 0.06 * n * (n % 2) * exp(-(u - (TICKS[n - 1] ?? 0)) * 6);
    P.tr = 0.06 * n * ((n + 1) % 2) * exp(-(u - (TICKS[n - 1] ?? 0)) * 6);
    P.shake = 0.12 * n;
    F.mood = n < 2 ? 'idle' : n < 4 ? 'grit' : 'manic';
    F.brow = -0.7;
    F.up = 0.5 * up;
    F.glow = 0.13 * n;
    cues(
      'count',
      u,
      [],
      TICKS.map((x) => [x, 'tick']),
    );
    // After the fourth he hangs there a moment.
    const last = ease((u - TICKS[3] - 0.1) / 0.16);
    for (const i of [0, 1]) to(i, HANG, last);
    P.y += 0.22 * last;
    P.rx -= 0.07 * last;
  }

  // With one stick there is no wood on wood. "One" goes right through the place where the other should be. He looks at the hole, then he counts the rest on his own hood.
  const KNOCK = [0.95, 0.44, 1.87, -0.25, 0.75],
    AHEAD = [1.15, 1.35, 1.5, 0.75, 0.7];
  function countOne(u, F, gap) {
    const o = 1 - gap,
      g = side[gap],
      one = TICKS[0],
      up = ease((u - 0.02) / 0.3),
      a = u - one,
      swing = ease((u - one + 0.13) / 0.2),
      glance = ease((a - 0.09) / 0.08) * (1 - ease((a - 0.34) / 0.1)),
      over = beat(a, -0.13, 0.08, 0.22, 0.42),
      n = KNOCKS.filter((x) => u >= x).length;
    let kick = 0,
      down = 0;
    for (const x of KNOCKS) {
      const d = u - x;
      if (d > -0.08 && d < 0) down = clamp01((d + 0.08) / 0.08) ** 2;
      else if (d >= 0) {
        down = max(down, d < 0.045 ? 1 : 1 - ease((d - 0.045) / 0.1));
        kick += exp(-d * 9) * cos(d * 24);
      }
    }
    to(o, [1.0, 2.35, 0.5, 0.95, 0.05], up);
    to(o, [-0.95, 1.75, 0.6, 0.2, 0.05], swing);
    to(o, AHEAD, ease((a - 0.24) / 0.19));
    to(o, KNOCK, down);
    P['sw' + o] -= 0.35 * (1 - up);
    P.y += 0.14 * up - 0.12 * kick - 0.04 * n - 0.3 * beat(u, -0.1, 0.07, 0.1, 0.34);
    P.rx = 0.12 - 0.12 * up + 0.05 * kick;
    P.rz -= g * (0.2 * over - 0.05 * (n ? 1 : 0));
    P.ry -= -g * 0.26 * over;
    P.vis = -0.1 - 0.3 * glance + 0.12 * kick;
    P.shake = 0.1 * n;
    F.mood = a < 0.09 ? 'smug' : u < KNOCKS[0] - 0.1 ? 'shock' : n < 3 ? 'grit' : 'manic';
    if (F.mood === 'shock') F.k = 0.75;
    F.brow = F.mood === 'shock' ? 0.9 : -0.7;
    F.look = g * glance;
    F.up = 0.5 * up * (1 - ease((a - 0.4) / 0.1)) + 0.15 * glance;
    F.glow = 0.13 * n;
    cues(
      'count',
      u,
      [],
      KNOCKS.map((x) => [x, 'knock']),
    );
    const last = ease((u - KNOCKS[2] - 0.12) / 0.18);
    to(o, HANG, last);
    P.y += 0.22 * last;
    P.rx -= 0.07 * last;
  }
  // No stick at all. He tries it with his shoulders, tick, tick. His skin stays as flat as it was. He hops once, that is all the noise there is; looks left, looks right; and lets it be.
  function bareCount(u, F) {
    const up = ease((u - 0.02) / 0.3);
    P.y += 0.16 * up;
    P.rx = 0.12 - 0.1 * up;
    TICKS.slice(0, 2).forEach((x, n) => shrug(u - x, side[n]));
    const seek = beat(u, 1.0, 1.15, 1.32, 1.42),
      seek2 = beat(u, 1.34, 1.48, 1.6, 1.74);
    P.rx -= 0.1 * (seek + seek2);
    P.vis -= 0.5 * (seek + seek2);
    P.ry += 0.14 * (seek2 - seek);
    F.look = 0.8 * (seek2 - seek);
    F.up = 0.8 * (seek + seek2);
    F.brow = u > 0.95 ? 0.9 : -0.6;
    F.mood = u < 0.95 ? 'grit' : 'shock';
    F.k = 0.75;
    cues(
      'count',
      u,
      [],
      [
        [TICKS[0], 'click'],
        [TICKS[1], 'click'],
      ],
    );
  }
  const BUMPS = [
      [0.16, 0, 1],
      [0.46, 1, 1],
      [0.64, 0, 0.8],
      [0.82, 1, 0.9],
      [3.35, 0, 0.7],
      [3.8, 1, 0.5],
    ],
    LEAP = [1.12, 1.42],
    DROOP = 4.25;
  function bareSolo(u, F, t) {
    for (const [x, i, k] of BUMPS) shrug(u - x, side[i], k);
    const [a, b] = LEAP,
      f = b - a,
      x = clamp01((u - a) / f),
      d = u - b;
    P.hop = (GRAV * f * f * x * (1 - x)) / 2;
    P.y -= 0.34 * beat(u, a - 0.14, a - 0.02, a, a + 0.07);
    if (d > 0) {
      const e = exp(-d * 8);
      P.y -= 0.4 * e * cos(d * 21);
      P.vis += 0.3 * e;
      P.rx += 0.05 * e;
    }
    if (d > 0 && d < 0.8) P.rings = [[d / 0.8, 0.44]];
    const l = beat(u, 1.85, 2.02, 2.32, 2.5),
      r = beat(u, 2.5, 2.67, 2.97, 3.12),
      low = ease((u - DROOP) / 0.6),
      sigh = beat(u, 4.95, 5.25, 5.3, 5.75) + 0.8 * beat(u, 6.2, 6.45, 6.5, 6.95),
      sniff = beat(u, 5.85, 5.93, 5.95, 6.08);
    P.ry += 0.2 * (r - l);
    P.rz += 0.09 * (r - l);
    P.vis += -0.5 * (l + r) + 0.75 * low - 0.3 * sigh;
    P.y += -0.42 * low + 0.17 * sigh + 0.06 * sniff + 0.02 * sin(u * 4) * low;
    P.rx += 0.16 * low - 0.05 * sigh - 0.03 * sniff;
    P.tl = 0.05 * low;
    P.visz = 0.05 * low * sin(u * 2.3);
    F.mood = u < a ? 'grit' : u < 1.8 ? 'manic' : u < 3.2 ? 'shock' : u < DROOP ? 'stun' : 'dazed';
    if (F.mood === 'shock') F.k = 0.7;
    F.look = r - l;
    F.up = -0.2 * (l + r) - 0.6 * low;
    F.brow = u < 1.8 ? -0.7 : 0.9;
    cues('bare', u, [], [...BUMPS.map(([y]) => [y, 'click']), [b, 'plop'], [5.95, 'soft']]);
  }
  function bareCough(u, F) {
    // up again; nobody saw that
    const up = ease((u - 0.35) / 0.5),
      aside = beat(u, 0.95, 1.12, 1.6, 1.8);
    P.vis += 0.75 * (1 - up) - 0.3 * aside;
    P.y += -0.42 * (1 - up) + 0.1 * aside;
    P.rx += 0.16 * (1 - up) - 0.14 * aside;
    P.tl = 0.05 * (1 - up);
    P.ry = 0.28 * aside;
    P.rz += 0.1 * aside;
    F.mood = u < 0.3 ? 'dazed' : u < 0.42 ? 'blink' : u < 0.95 ? 'stun' : u < 1.7 ? 'sniff' : 'idle';
    F.look = aside;
    F.up = 0.9 * aside - 0.6 * (1 - up);
    F.brow = 0.6 * (1 - up);
    cues('cough', u, []);
  }

  function solo(u, F, t) {
    if (lame() === 2) return bareSolo(u, F, t);
    // The miss is a blow for the hoop, not for him: his body needs a tenth of a second to leave the swing of the roll.
    // And the first beat is struck out of the hang after the fourth click: the hands fall faster and faster, he goes down after them.
    const first = u < FIRST + 0.12,
      miss = u >= MISS && u <= MISS + 0.12;
    if (!first && !miss) return song(u, F, t);
    const now = P,
      twin = () => {
        P = { ...now, F: { ...F }, rings: [] };
      };
    twin();
    if (first) count(COUNT, P.F, t);
    else song(MISS - 1e-4, P.F, t);
    const was = P;
    P = now;
    song(u, F, t);
    if (miss) {
      const k = ease((u - MISS) / 0.12);
      for (const n of BODY) P[n] = mix(was[n], P[n], k);
      return;
    }
    const fall = clamp01(u / FIRST) ** 2.2,
      k = clamp01((u - 0.03) / (FIRST - 0.01)) ** 1.6,
      up = 1 - ease((u - 0.02) / 0.23);
    for (const n of BODY) if (!/^([xyzeah]|sw)[01]$/.test(n)) P[n] = mix(was[n], P[n], k);
    to(0, HANG, 1 - fall);
    to(1, HANG, up);
  }
  const BODY = [
    'hop',
    'yaw',
    'heel',
    'rx',
    'ry',
    'rz',
    'y',
    'vis',
    'tl',
    'tr',
    'shake',
    'x1',
    'y1',
    'z1',
    'e1',
    'a1',
    'x0',
    'y0',
    'z0',
    'e0',
    'a0',
    'h0',
    'h1',
  ];
  function song(u, F, t) {
    const n = STARTS.filter((x) => u >= x).length - 1,
      fast = clamp01(u / MISS);
    if (u < MISS) {
      const gap = lame();
      play(gap < 0 ? SOLO : ONE[gap], u, { from: 0 });
      feelIt(SOLO, u, { amount: 1 + 0.25 * fast });
      P.rings = mine(GROUND)
        .filter(([x]) => u >= x && u - x < 0.8)
        .slice(-RINGS)
        .map(([x, , k]) => [(u - x) / 0.8, k]);
      const q = n >= 0 ? (u - STARTS[n]) / (BARS[n] ?? 0.5) : 0;
      // He turns on the spot with the song, one tread against the other, further with every bar.
      P.yaw = (0.07 + 0.075 * max(0, n)) * sin((max(0, n) + q) * PI) * P.calm;
      P.rx += 0.14 + 0.07 * fast;
      P.vis -= 0.12;
      for (const [a, b] of JUMPS) {
        if (u < a - 0.12 || u > b + 0.6) continue;
        const f = b - a,
          x = (u - a) / f,
          k = sqrt(f / 0.6) * P.calm,
          d = u - b,
          air = x > 0 && x < 1 ? sin(PI * x) : 0;
        if (air) P.hop = (GRAV * f * f * x * (1 - x)) / 2;
        P.y -= 0.34 * k * beat(u, a - 0.12, a - 0.02, a, a + 0.07);
        P.tl += 0.2 * k * air;
        P.tr += 0.14 * k * air;
        P.rx -= 0.1 * k * air;
        if (d > 0) {
          const e = exp(-d * 9);
          P.y -= 0.42 * k * e * cos(d * 21);
          P.vis += 0.3 * k * e;
          P.rx += 0.06 * k * e;
        }
      }
      if (n >= 4) {
        const w = ease((u - STARTS[5] + 0.03) / 0.1),
          r = sin((u - STARTS[5]) * 38);
        P.shake = 0.4 + 0.4 * w;
        P.rz += 0.05 * r * w;
        P.tl += 0.07 * w * max(0, r);
        P.tr += 0.07 * w * max(0, -r);
        P.y += (0.08 + 0.05 * abs(r)) * w;
      } // the roll: he rattles on the floor, tread by tread
      F.mood = ['smug', 'chuckle', 'manic', 'haha', 'rage', 'bellow'][max(0, n)];
      F.glow = 0.75 * fast;
      F.look = 0.5 * sin(u * 5) * (1 - fast);
      F.brow = -fast;
      cues('solo', u, SOLO);
      if (gap >= 0) {
        // The beats of the arm that is gone: its shoulder plays them, nothing sounds, he looks. From the third bar the other one runs after both parts, and his whole weight with it.
        const g = side[gap];
        for (const x of HOLES[gap]) {
          const w = shrug(u - x, g);
          if (u > x - 0.12 && u < x + 0.26) {
            F.look = g * min(1, 1.6 * w);
            F.up = 0.3;
            F.brow = 0.8;
            F.mood = n < 1 ? 'shock' : 'stun';
            F.k = 0.75;
          }
        }
        const hurry = ease((u - STARTS[2]) / 0.5),
          next = ONE[gap].find((h) => h[0] > u - 0.03);
        if (hurry > 0) {
          const x = P['x' + (1 - gap)] * -g;
          P.rz -= 0.1 * x * hurry;
          P.ry += 0.1 * x * hurry;
          if (next) F.look = max(-1, min(1, 0.9 * next[4]));
          F.up = 0.7 * hurry;
          F.brow = n < 4 ? 0.5 * hurry : -1;
          if (n === 2) F.mood = 'grit';
        }
        if (!gap) {
          const k = ease((u - STARTS[5] - 0.33) / 0.17);
          to(1, SWING, k);
          P.rz -= 0.12 * k;
          P.ry += 0.3 * k;
          P.rx -= 0.14 * k;
          P.shake *= 1 - k;
          return;
        }
      }
      // The last one of the roll goes wide: out and over in an arc, down on the hoop.
      const w = clamp01((u - STARTS[5] - 0.45) / (MISS - STARTS[5] - 0.45));
      if (w > 0) {
        to(0, [2.0, 0.25, 0.1, -0.2, 0.1], w * w * (3 - 2 * w));
        P.y0 += 0.6 * sin(PI * w);
      }
      return;
    }
    if (lame() === 0) return spun(u, F);
    // Off the beat: the right one comes down on his own hoop, and the stick has had enough.
    const a = u - MISS,
      clang = exp(-a * 7) * cos(a * 30),
      lands = LANDS.filter((x) => u >= x).length,
      last = lands ? u - LANDS[lands - 1] : 9,
      awake = ease((a - 0.12) / 0.2),
      sight = ease((a - 0.25) / 0.25);
    P.rings = mine(GROUND)
      .filter(([x]) => u - x < 0.8)
      .slice(-RINGS)
      .map(([x, , k]) => [(u - x) / 0.8, k]);
    put(
      0,
      mix(2.0, 1.15, ease((a - 0.3) / 0.5)),
      mix(0.25, 1.45, ease((a - 0.05) / 0.5)),
      mix(0.1, 0.35, awake),
      mix(-0.2, 0.75, awake),
      0.1,
    );
    if (u > LAND1) to(0, [0.95, 0.75, 0.3, 0.35, 0.1], ease((u - LAND1) / 0.7)); // the empty hand waits for it, palm up
    put(1, 0.75, 1.25, 0.1, 0.75, 0.1);
    to(1, [0.95, 0.9, 0.2, 0.5, 0.1], ease((u - LAND1) / 0.6));
    P.rz = 0.2 * clang - 0.05 * sight;
    P.rx = 0.09 - 0.17 * sight * (1 - ease((u - LAND1 + 0.1) / 0.15)) + 0.09 * ease((u - LAND1) / 0.2);
    P.vis = -0.9 * sight * (1 - ease((u - LAND1) / 0.2)) + 0.4 * clang;
    P.y += -0.1 * clang;
    P.yaw = 0;
    for (const [x, , k] of STICK_HITS) {
      const d = u - x;
      if (d > 0 && d < 0.7) {
        P.y -= 0.2 * k * exp(-d * 9) * cos(d * 22);
        P.rx += 0.06 * k * exp(-d * 8);
        P.vis += 0.35 * k * exp(-d * 8);
      }
    }
    // It lands, and all the air goes out of him: down on his springs, hood up, both arms flat out beside him, stars. So he stays until he has seen what lies there: this is when to hit him.
    for (const i of [0, 1]) to(i, REST, ease((u - LAND1) / 0.26));
    flatOut(
      ease((u - LAND1 - 0.1) / 0.24),
      u - LAND1,
      LANDS.slice(1).map((x) => u - x),
    );
    const y0 = SKIN + BALL + 0.45;
    let y, th;
    if (a < 0.03) P.free[0] = null;
    else {
      const v = u - MISS - 0.03,
        fly = LAND1 - MISS - 0.03,
        k = v / fly;
      if (u < LAND1) {
        y = y0 + UPV * v - (GRAV * v * v) / 2;
        th = mix(-0.2, -PI / 2 - TAU * 3, k);
        P.free[0] = { x: mix(-1.95, -0.42, ease(k)), y, z: mix(0.12, 0.3, k), th };
      } else {
        const i = lands - 1,
          d = HOPS[i],
          s = d ? min(1, last / d) : 1;
        y =
          SKIN +
          BALL +
          (d ? (GRAV * d * d * s * (1 - s)) / 2 : 0) -
          0.2 * 0.7 ** i * max(0, 1 - min(last, d ? d - last : 9) / 0.04);
        const lean = 0.05 * i * i * 0.35 * sin(u * 9),
          down = ease((u - LANDS.at(-2)) / 0.42) ** 1.6;
        P.free[0] = { x: -0.42 + 0.05 * sin(i * 2.3), y, z: 0.3, th: mix(-PI / 2 + lean, 0.07, down) };
      }
    }
    F.mood = u < LAND1 ? 'shock' : 'stun';
    F.up =
      u < LAND1
        ? sight
        : -0.3 +
          1.1 *
            (HOPS[lands - 1]
              ? 4 * clamp01(last / HOPS[lands - 1]) * (1 - clamp01(last / HOPS[lands - 1])) * 0.72 ** (lands - 1)
              : 0);
    F.look = 0;
    F.brow = 0.7;
    if (u > LANDS[4]) {
      F.mood = 'shock';
      F.k = 0.8;
      F.up = 0;
    }
    cues('solo', u, STICK_HITS, [
      [MISS, 'clang'],
      [LANDS.at(-1) + 0.27, 'clack'],
    ]);
  }
  // Only the left one there: his widest swing goes past the skin. The mallet pulls him round once, on one tread, comes up behind its own swing and down on his hood. Then he lies there as always.
  const SWING = [2.1, 2.3, -0.7, 1.15, 0.3],
    PAST = [4.5, -0.9, 1.7, -0.25, 1.95],
    ROUND = [4.75, 0.1, 1.2, 0.12, 2.4],
    ABOVE = [1.5, 2.3, 1.1, 1.0, 0.6];
  const FLOPS = [0.62, 1.0, 1.26, 1.44, 1.56]; // his hood, flung open, flaps itself to rest
  function spun(u, F) {
    const a = u - MISS,
      T = LAND1 - MISS,
      k = clamp01((a - 0.03) / (T - 0.17)),
      turn = 1 - (1 - k) ** 1.7,
      go = beat(a, 0.02, 0.2, T - 0.34, T - 0.12),
      d = a - T,
      e = d > 0 ? exp(-d * 8) : 0;
    P.rings = mine(GROUND)
      .filter(([x]) => u - x < 0.8)
      .slice(-RINGS)
      .map(([x, , p]) => [(u - x) / 0.8, p]);
    put(1, ...SWING);
    to(1, PAST, clamp01(a / 0.11) ** 1.6);
    to(1, ROUND, ease((a - 0.12) / 0.18));
    to(1, ABOVE, ease((a - T + 0.34) / 0.2));
    to(1, KNOCK, clamp01((d + 0.1) / 0.1) ** 2);
    to(1, REST, ease((d - 0.07) / 0.26));
    P.yaw = P.calm < 1 ? -0.3 * go : -TAU * turn;
    P.heel = -0.24 * go;
    P.rz = -0.17 * go;
    P.ry = 0.3 * (1 - ease(a / 0.15));
    P.rx = 0.1 + 0.08 * beat(a, 0, 0.1, 0.12, 0.3) - 0.1 * beat(a, T - 0.34, T - 0.14, T - 0.08, T);
    P.y += 0.12 * go;
    P.vis = -0.35 * go - 0.1;
    if (d > 0) {
      P.y -= 0.3 * e * cos(d * 22);
      P.rx += 0.16 * e;
      P.vis += 0.9 * e;
      P.rz -= 0.1 * e;
    }
    flatOut(
      ease((d - 0.12) / 0.24),
      d,
      FLOPS.map((x) => d - x),
    );
    F.mood = a < 0.05 ? 'bellow' : d < 0 ? 'shock' : d < 0.7 ? 'stun' : 'dazed';
    F.up = d < -0.3 ? 0 : d < 0 ? 1 : -0.3;
    F.look = d < 0 ? 0.8 * go : 0.7 * sin(d * 3.1) * ease((d - 0.7) / 0.3);
    F.brow = 0.8;
    cues(
      'solo',
      u,
      [],
      [
        [MISS + 0.02, 'whoosh'],
        [MISS + 0.3, 'skid'],
        [LAND1, 'bonk'],
        ...FLOPS.map((x, i) => [LAND1 + x, i < 2 ? 'clack' : 'soft']),
      ],
    );
  }
  function flatOut(k, a, knocks = []) {
    if (!(k > 0)) return;
    let bump = 0;
    knocks.forEach((d, i) => {
      if (d > 0 && d < 0.4) bump += 0.8 ** i * exp(-d * 11) * sin(min(PI, d * 24));
    });
    for (const i of [0, 1]) root(i, [SPLAT[0], SPLAT[1] + 0.35 * bump, SPLAT[2], SPLAT[3] + 0.06 * bump, SPLAT[4]], k);
    P.y = mix(P.y, -0.62 + 0.05 * sin(a * 5), k);
    P.rx = mix(P.rx, 0.3 + 0.03 * sin(a * 5 - 0.6) + 0.05 * bump, k);
    P.rz = mix(P.rz, -0.2 + 0.05 * sin(a * 3.1) * P.calm, k);
    P.tip = 0.13 * k;
    P.tl = mix(P.tl, 0.2, k);
    P.tr = mix(P.tr, 0.12, k);
    P.vis = mix(P.vis, -0.95 + 0.25 * bump, k);
    P.dizzy = max(P.dizzy, k);
  }
  // Only the left one there: nothing on his right, one mallet on the floor. It does not want to come up; the second heave does it. Whistle, last note with that one, all planned.
  function heave(u, F) {
    const HIT = 1.72,
      hits = [[HIT, 2, 0.8]],
      miss = beat(u, 0.06, 0.2, 0.4, 0.52),
      down = 1 - ease((u - 0.54) / 0.24),
      look = beat(u, 0.46, 0.58, 1.02, 1.14),
      first = beat(u, 0.68, 0.79, 0.83, 0.92),
      lift = ease((u - 0.92) / 0.24),
      pull = first + beat(u, 0.9, 1.0, 1.08, 1.24),
      aside = beat(u, 1.16, 1.28, 1.5, 1.62);
    P.rx = 0.09;
    play(hits, u, { from: 1.2, high: 1.5 });
    if (u < 1.3) {
      const l = [P.x1, P.y1, P.z1, P.e1, P.a1];
      put(1, 1.45, 0.95, 0.1, 0.6, 0.2);
      to(1, l, ease((u - 1.2) / 0.1));
    }
    to(1, [1.45, 0.75, 0.1, 0.5, 0.2], aside);
    P.yaw = 0;
    feelIt(hits, u);
    flatOut(down, u + STRIKE - LAND1);
    root(1, [SPLAT[0], SPLAT[1] + 0.75 * first, ...SPLAT.slice(2)], 1 - lift);
    P.rz += 0.22 * pull - 0.12 * miss + 0.1 * aside;
    P.ry += 0.1 * miss + 0.22 * look * (1 - down) + 0.28 * aside;
    P.y += 0.2 * pull - 0.3 * beat(u, 0.6, 0.68, 0.69, 0.78) - 0.25 * beat(u, 0.84, 0.91, 0.92, 1.0) + 0.1 * aside;
    P.rx -= 0.12 * pull + 0.13 * aside;
    P.vis += 0.35 * pull - 0.2 * miss - 0.2 * aside;
    P.heel = 0;
    P.tr = max(P.tr, 0.1 * pull);
    P.shake = 0.8 * pull;
    F.mood = u < 0.46 ? 'shock' : u < 0.66 ? 'stun' : u < 1.14 ? 'grit' : u < 1.56 ? 'sniff' : 'smug';
    if (F.mood === 'shock') F.k = 0.8;
    F.look = -miss + look + aside;
    F.up = 0.1 * miss - 0.7 * look + 0.9 * aside;
    F.brow = u < 0.66 ? 0.9 : -0.4;
    cues('cough', u, hits, [[0.92, 'drop']]);
  }
  // Nose to the stick. Eyes to the audience. Snatch. Whistle. The last note, and that was all planned.
  function cough(u, F, t) {
    const gap = lame();
    if (gap === 2) return bareCough(u, F);
    if (gap === 0) return heave(u, F);
    const lie = { x: -0.42 + 0.05 * sin(6 * 2.3), y: SKIN + BALL, z: 0.3, th: 0.07 },
      HAND = [-lie.x, 0, 0.3, 0.07, 0],
      HIT = 1.72,
      hits = [[HIT, 2, 0.8]],
      grab = ease((u - 0.86) / 0.13),
      have = u > 1.0;
    if (!have) P.free[0] = lie;
    const stare = ease((u - 0.02) / 0.2) * (1 - ease((u - 0.52) / 0.12)),
      you = beat(u, 0.52, 0.64, 0.84, 0.92),
      down = 1 - ease((u - 0.54) / 0.2),
      lunge = beat(u, 0.84, 0.98, 1.02, 1.16),
      aside = beat(u, 1.06, 1.2, 1.5, 1.62);
    put(0, 0.95, 0.75, 0.3, 0.35, 0.1);
    put(1, 0.95, 0.9, 0.2, 0.5, 0.1);
    to(0, [1.35, 1.0, 0.2, 0.6, 0.1], stare);
    to(1, [1.35, 1.0, 0.2, 0.6, 0.1], stare);
    to(0, HAND, grab);
    if (have) {
      play(hits, u, { from: 1.12, high: 1.5 });
      if (u < 1.2) {
        const q = [P.x0, P.y0, P.z0, P.e0, P.a0];
        put(0, ...HAND);
        to(0, q, ease((u - 1.0) / 0.2));
        const l = [P.x1, P.y1, P.z1, P.e1, P.a1];
        put(1, 0.95, 0.9, 0.2, 0.5, 0.1);
        to(1, l, ease((u - 1.0) / 0.2));
      }
      to(0, [1.45, 0.75, 0.1, 0.5, 0.2], aside);
      to(1, [1.45, 0.75, 0.1, 0.5, 0.2], aside);
    }
    P.rx = 0.09 + 0.3 * stare - 0.1 * you + 0.2 * lunge - 0.14 * aside;
    P.rz += -0.15 * stare - 0.2 * lunge + 0.12 * aside;
    P.ry = -0.12 * stare + 0.3 * aside;
    P.y += -0.3 * stare - 0.2 * lunge + 0.12 * you + 0.1 * aside;
    P.yaw = 0;
    P.vis = -0.6 * stare - 0.3 * you + 0.5 * lunge;
    P.tl = 0.12 * lunge;
    feelIt(hits, u);
    for (const i of [0, 1]) to(i, REST, 1 - ease((u - 0.6) / 0.28));
    flatOut(down, u + STRIKE - LAND1);
    F.mood =
      u < 0.52
        ? 'shock'
        : u < 0.86
          ? u > 0.7 && u < 0.76
            ? 'blink'
            : 'stun'
          : u < 1.06
            ? 'grit'
            : u < 1.56
              ? 'sniff'
              : 'smug';
    F.look = -0.5 * stare + 1 * aside;
    F.up = 0.9 * stare + 0.9 * aside;
    F.brow = u < 0.86 ? 0.8 : -0.3;
    cues('cough', u, hits, [[0.98, 'clack']]);
  }

  // One note, but what a note.
  // The two nuts that come down on his hood: when after the blow, where on the hood (in its own space), where they stood, where they end on the skin.
  const NUTFALL = [
      { at: TOTAL.bstrike - 0.13 + 0.42, on: [-0.75, 0.62, 2.35], by: [-0.95, 0.95], rest: [-0.8, 0.75] },
      { at: TOTAL.bstrike - 0.13 + 0.82, on: [0.7, 0.62, 2.35], by: [1.1, 0.75], rest: [0.85, 0.6] },
    ],
    TOK = 0.5;
  const OVER = [0.35, 2.15, -0.75, 1.05, -0.35];
  const TOP = { y: 0.6, rx: -0.34, tl: 0.46, tr: 0.42, q: [0.3, 1.95, -1.25, 0.72, -0.6] },
    DIP = { y: 0.48, rx: -0.46, tl: 0.5, tr: 0.46, q: [0.3, 1.75, -1.5, 0.5, -0.75] };
  function load(u, F, t) {
    // down into the springs, up on the toes of his treads, and there he hangs
    const down = beat(u, 0.02, 0.3, 0.42, 0.66),
      up = ease((u - 0.42) / 0.26),
      w = ease((u - 0.55) / 0.68),
      dip = ease((u - 1.23) / 0.1);
    for (const i of [0, 1]) {
      P['sw' + i] -= 0.75 * down;
      to(i, OVER, ease((u - 0.38) / 0.34));
      to(i, TOP.q, w);
      to(i, DIP.q, dip);
    }
    // It grows until it goes off: sticks further back, higher on his toes, everything trembles harder and faster; a last small dip backwards.
    const q = u * (48 + 26 * w),
      r = w * w * P.calm,
      hold = mix(0.28, TOP.y, w);
    P.y += -0.75 * down;
    P.y = mix(P.y, mix(hold, DIP.y, dip), up);
    P.rx = 0.09 + 0.2 * down;
    P.rx = mix(P.rx, mix(mix(-0.17, TOP.rx, w), DIP.rx, dip), up);
    P.rz += 0.018 * r * sin(q * 0.7);
    P.vis = 0.55 * down - 0.4 * up + 0.2 * r * sin(q + 1);
    P.tl = mix(mix(0.2, TOP.tl, w), DIP.tl, dip) * up + 0.05 * r * sin(q);
    P.tr = mix(mix(0.17, TOP.tr, w), DIP.tr, dip) * up - 0.05 * r * sin(q);
    P.shake = 0.3 + w * w * 2.2;
    P.dome = lame() > 1 ? 0 : 0.5 * up;
    {
      const i = lame(),
        s = side[1 - i];
      if (i === 0 || i === 1) {
        P.rz -= s * 0.2 * w;
        P.ry -= s * 0.16 * w;
        P.heel = -s * 0.1 * w;
      }
    } // one heavy mallet pulls him over to its side
    F.mood = u < 0.45 ? 'grit' : u < 0.75 ? 'manic' : 'rage';
    F.glow = w * w;
    F.brow = -0.9;
    F.up = -0.3 * down + 0.6 * up;
    cues(
      'load',
      u,
      [],
      lame() > 1
        ? []
        : [
            [0.78, 'jig'],
            [0.92, 'jig'],
            [1.03, 'jig'],
            [1.12, 'jig'],
            [1.19, 'jig'],
            [1.25, 'jig'],
            [1.31, 'jig'],
          ],
    );
  }
  const HIT = 0.13,
    BLOW = [[HIT, 2, 1.5, 0, 1.15]],
    AIR = 0.8,
    HIGH = (GRAV * AIR * AIR) / 8;
  const THUD = [
      [HIT, 'boom'],
      [HIT + AIR, 'thud'],
    ],
    THUD2 = [
      [HIT, 'boom'],
      [HIT + AIR, 'thud'],
      [HIT + AIR + 0.2, 'thud2'],
    ];
  // What one mallet does: it lands beside the middle, he goes up crooked, turns too far, and comes down on one tread; the other one follows.
  const FAR = 0.95,
    DROP2 = 0.2;
  function crooked(a, i) {
    const s = side[1 - i],
      land = a - AIR,
      sp = clamp01(a / AIR),
      back = ease((land - DROP2 + 0.05) / 0.3),
      fall = clamp01(land / DROP2) ** 2;
    P.yaw = P.calm < 1 ? 0 : s * (TAU * ease(sp * 1.02) + FAR * ease(sp) * (1 - back));
    P.heel =
      -s * 0.34 * (land < 0 ? ease(a / 0.4) : 1 - fall) -
      s * 0.05 * max(0, sin((land - DROP2) * 17)) * exp(-max(0, land - DROP2) * 9) * (land > DROP2 ? 1 : 0);
    P.rz =
      -s *
      (mix(0.2, 0.06, ease((a - 0.45) / 0.3)) * ease(a / 0.2) * (1 - back) -
        0.14 * exp(-max(0, land - DROP2) * 7) * sin(max(0, land - DROP2) * 15));
    if (land > DROP2) {
      const e = exp(-(land - DROP2) * 9);
      P.y -= 0.35 * e * cos((land - DROP2) * 19);
      P.vis += 0.5 * e;
    }
  }
  // Without a mallet the great leap onto his toes ends in: plop. Left? Right? No.
  function bareSlam(u, F) {
    const a = u - HIT,
      fall = clamp01(u / HIT) ** 2,
      l = beat(a, 0.4, 0.55, 0.72, 0.85),
      r = beat(a, 0.82, 0.96, 1.1, 1.22);
    P.y = a < 0 ? mix(DIP.y, -0.5, fall) : -0.5 * exp(-a * 6) * cos(a * 17);
    P.rx = a < 0 ? mix(DIP.rx, 0.26, fall) : 0.1 + 0.16 * exp(-a * 5);
    P.tl = DIP.tl * (1 - fall);
    P.tr = DIP.tr * (1 - fall);
    P.vis = 0.5 * exp(-max(0, a) * 6) - 0.5 * (l + r);
    P.ry = 0.2 * (r - l);
    if (a > 0 && a < 0.8) P.rings = [[a / 0.8, 0.44]];
    F.mood = a < 0.3 ? 'grit' : 'shock';
    if (a > 0.3) F.k = 0.7;
    F.look = r - l;
    F.brow = a < 0.3 ? -0.9 : 0.9;
    F.glow = max(0, 1 - a * 5) * fall;
    cues('slam', u, [], [[HIT, 'plop']]);
  }
  function bareRain(u, F) {
    const low = ease(u / 0.35) * (1 - ease((u - 1.15) / 0.45)),
      sigh = beat(u, 0.42, 0.66, 0.7, 1.0);
    P.y += -0.3 * low + 0.2 * sigh;
    P.rx += 0.14 * low - 0.05 * sigh;
    P.vis = 0.7 * low - 0.3 * sigh;
    F.mood = u < 1.15 ? 'dazed' : u < 1.25 ? 'blink' : 'idle';
    F.up = -0.6 * low;
    F.brow = 0.8 * low;
    cues('rain', u, [], [[0.95, 'soft']]);
  }
  // How the arms hang about while he waits for his nuts: half down.
  const WAIT = [1.75, 0.55, 0.45, 0.6, 0.3];
  function slam(u, F) {
    const gap = lame();
    if (gap > 1) return bareSlam(u, F);
    const a = u - HIT,
      hits = BLOW,
      fall = clamp01(u / HIT) ** 2;
    for (const i of [0, 1]) {
      put(i, ...DIP.q);
      to(i, [gap < 0 ? 0.5 : 1.15, -0.42, 0.3, -0.42, 0.1], fall);
      if (a > 0) to(i, [1.5, 1.6, -0.1, 0.95, 0], ease(a / 0.28));
      if (a > AIR) {
        const l = a - AIR;
        to(i, WAIT, ease(l / 0.24));
        P['y' + i] -= 0.55 * exp(-l * 8) * sin(l * 13 - i * 0.3 * ease(l / 0.1));
      }
    }
    P.y = mix(DIP.y, -0.6, fall);
    P.rx = mix(DIP.rx, 0.28, fall);
    P.vis = 0.2;
    P.tl = DIP.tl * (1 - fall);
    P.tr = DIP.tr * (1 - fall);
    if (a > 0) P.fly = NUTFALL.map(() => a);
    if (a > 0) {
      const s = clamp01(a / AIR),
        land = a - AIR;
      P.hop = 4 * HIGH * s * (1 - s);
      P.y = mix(-0.55, 0.3, ease(a / 0.12));
      if (land > 0) P.y = -0.62 * exp(-land * 8) * cos(land * 17);
      P.rx = 0.24 - 0.5 * beat(a, 0, 0.2, 0.5, AIR);
      P.rz = 0.16 * sin(s * TAU) * P.calm;
      P.yaw = P.calm < 1 ? 0 : TAU * ease(s * 1.02);
      P.vis = -0.9 * beat(a, 0, 0.15, 0.55, AIR) + 0.8 * exp(-max(0, land) * 7) * (land > 0 ? 1 : 0);
      P.drive = 1.6 * sin(s * 9) * (1 - s);
      if (gap >= 0) crooked(a, gap);
      P.rings = [
        [0, 1.5],
        [0.11, 1.1],
        [0.22, 0.8],
      ]
        .map(([w, k]) => [(a - w) / 0.95, k])
        .filter(([x]) => x > 0 && x < 1);
    }
    F.mood = a < 0 ? 'bellow' : a < 0.12 ? 'bellow' : a < AIR ? 'haha' : 'grit';
    F.glow = a < 0.3 ? 1 : 0;
    cues('slam', u, hits, gap < 0 ? THUD : THUD2);
  }
  // Two of the nuts went up higher than the third. He knows, looks up and waits for them. Tok. ... Tok.
  function rain(u, F) {
    if (lame() > 1) return bareRain(u, F);
    const [A, B] = NUTFALL.map((n) => n.at - (TOTAL.bstrike - HIT)),
      look = 1 - ease((u - A + 0.02) / 0.05) + ease((u - A - 0.17) / 0.12) * (1 - ease((u - B + 0.02) / 0.05));
    P.fly = NUTFALL.map(() => u + TOTAL.bstrike - HIT);
    for (const [x, k, s] of [
      [A, 0.5, -1],
      [B, 0.4, 1],
    ]) {
      const d = u - x;
      if (d > 0) {
        const e = k * exp(-d * 6);
        P.vis += 1.1 * e;
        P.y -= 0.6 * k * exp(-d * 9) * cos(d * 18);
        P.rx += 0.22 * e;
        P.rz += 0.16 * s * e;
      }
    }
    P.y -= 0.1 * exp(-u * 5) * cos(u * 17);
    P.rx -= 0.2 * look * ease(u / 0.2);
    P.vis -= 0.45 * look * ease(u / 0.2); // The arms stay up all the time: they wait, jump at each nut, open into the wink and come down once, at the end.
    const jump = [beat(u, A - 0.01, A + 0.05, A + 0.08, A + 0.3), beat(u, B - 0.01, B + 0.05, B + 0.1, B + 0.3)];
    for (const i of [0, 1]) {
      put(i, ...WAIT);
      P['y' + i] += 0.05 * sin(u * 9 + i * 2) + 0.25 * ease(u / 0.3);
      to(i, [1.45, 1.05, 0.9, 0.95, 0.5], 0.55 * jump[0] + 0.9 * jump[1]);
      to(i, [1.75, 1.35, 0.15, 1.2, 0], ease((u - B - 0.13 - 0.03 * i) / 0.26));
      to(i, REST, ease((u - 1.4 - 0.04 * i) / 0.26));
    }
    P.ry = 0.08 * sin(u * 9) * look;
    F.up = look > 0.3 ? 1 : 0;
    F.look = look > 0.3 ? (u < A ? -0.35 : 0.35) : 0;
    F.mood =
      u < A
        ? u < 0.12
          ? 'grit'
          : 'shock'
        : u < A + 0.2
          ? 'stun'
          : u < B
            ? 'shock'
            : u < B + 0.24
              ? 'dazed'
              : u < 1.1
                ? 'stun'
                : 'wink';
    if (F.mood === 'shock') F.k = 0.7;
    P.rz += 0.14 * beat(u, 1.05, 1.25, 1.5, 1.7);
    cues(
      'rain',
      u,
      [],
      [
        [A, 'tok0'],
        [B, 'tok1'],
      ],
    );
  }

  const SLIP = [3.06, 6.76, 0.87],
    SLIPTH = 1.89 - TAU * 3.25,
    GAP = V(); // where his hand is when the stick leaves it
  // With an arm gone he only listens. Tap, tap: right. Then the other side has its turn, and nothing comes. So he reaches over and taps there himself, too. Without arms he looks from one shoulder to the other.
  function listen(u, F) {
    const gap = lame();
    if (gap > 1) {
      const l = beat(u, 0.6, 0.8, 1.5, 1.7),
        r = beat(u, 1.65, 1.85, 2.5, 2.7),
        low = beat(u, 2.7, 3.1, 4.0, 4.6);
      P.ry = 0.2 * (r - l);
      P.rz += 0.12 * (r - l);
      P.vis = -0.4 * (l + r) + 0.6 * low;
      P.y -= 0.25 * low;
      P.rx += 0.1 * low;
      F.look = r - l;
      F.up = 0.1 - 0.6 * low;
      F.brow = 0.8 * max(l, r, low);
      F.mood = l + r > 0.3 ? 'shock' : low > 0.3 ? 'dazed' : 'idle';
      F.k = 0.7;
      cues('listen', u, [], [[4.3, 'soft']]);
      return;
    }
    const o = 1 - gap,
      g = side[gap],
      hits = TAPS[gap],
      ear = beat(u, 0.5, 0.74, 1.5, 1.7) + beat(u, 4.02, 4.2, 4.75, 4.95),
      wait = beat(u, 1.72, 1.95, 2.9, 3.1),
      yes = beat(u, 4.9, 5.05, 5.7, 5.95),
      nod = yes * abs(sin((u - 4.95) * 10)),
      reach = beat(u, 3.0, 3.3, 3.95, 4.2);
    play(hits, u, { from: 0.1, high: 0.8 });
    if (u > 1.02 && u < 3.0) {
      if (u < 2.75) put(o, 0.6, 0.02, 0.32, -0.34, 0.1);
      else P['h' + o] = 0;
      to(o, [1.75, 1.0, 0.2, 1.0, 0.1], ease((u - 1.02) / 0.25) * (1 - ease((u - 2.8) / 0.2)));
    }
    if (u > 3.7) {
      put(o, -0.7, 0.02, 0.32, -0.34, 0.1);
      to(o, [1.75, 1.15, 0.2, 1.1, 0], ease((u - 3.99) / 0.3));
      to(o, REST, ease((u - 5.85) / 0.45));
    }
    shrug(u - 2.2, g, wait);
    shrug(u - 2.62, g, 1.2 * wait);
    P.rx += 0.24 * ear + 0.22 * nod - 0.06 * wait;
    P.rz -= g * (0.16 * ear + 0.13 * reach);
    P.ry += -g * (-0.16 * ear) + g * 0.1 * wait;
    P.y -= 0.28 * ear - 0.12 * nod;
    P.vis = 0.3 * ear - 0.45 * wait + 0.3 * nod;
    F.look = g * max(wait, reach, ear);
    F.up = ear > 0.4 ? 0.9 : 0.4 * wait;
    F.brow = 0.8 * wait;
    F.mood =
      ear > 0.3
        ? 'sniff'
        : wait > 0.3
          ? u < 2.25
            ? 'idle'
            : 'shock'
          : reach > 0.3
            ? 'grit'
            : yes > 0.3
              ? 'chuckle'
              : 'idle';
    F.k = wait > 0.3 ? 0.7 : 1;
    cues('listen', u, hits, [
      [2.2, 'click'],
      [2.62, 'click'],
    ]);
  }
  const TAPS = [0, 1].map((i) => {
    const o = 1 - i;
    return [
      [0.78, o, 0.5, 0, side[o] * 0.6],
      [1.0, o, 0.6, 0, side[o] * 0.6],
      [3.5, o, 0.5, 0, side[i] * 0.7],
      [3.72, o, 0.6, 0, side[i] * 0.7],
    ];
  });
  // Tunes, listens, tunes back. Then the trick with the stick that has never worked.
  const NOD = [1.75, 1.1, 0.2, 1.15, 0],
    SINK = 0.36;
  function fidget(u, F, t) {
    if (lame() >= 0) return listen(u, F);
    if (u < 4.2) {
      // Two shoves with the beater turn the key of the rod: it follows the ball. Then nose to the skin: wrong. Again: right.
      const t1 = 2.2 * ease((u - 0.42) / 0.5),
        t2 = 1.0 * ease((u - 2.32) / 0.34),
        turn = t1 + t2,
        on1 = beat(u, 0.05, 0.36, 0.96, 1.15),
        on2 = beat(u, 2.0, 2.24, 2.7, 2.9),
        on = on1 + on2,
        a = u < 1.5 ? turn : turn - PI,
        hits = [
          [1.4, 0, 0.5],
          [1.62, 0, 0.6],
          [3.12, 0, 0.5],
          [3.34, 0, 0.6],
        ];
      P.tuner = turn;
      to(1, [1.82 + 0.44 * cos(a) + 0.62 * sin(a), 0.17, 1.28 - 0.44 * sin(a) + 0.62 * cos(a), 0.42, 0.2], on);
      play(hits, u, { only: 0, high: 0.7, from: 1.1 });
      const ear = beat(u, 1.12, 1.36, 1.64, 1.7) + beat(u, 2.86, 3.08, 3.38, 3.46),
        ouch = beat(u, 1.65, 1.73, 1.92, 2.06),
        yes = ease((u - 3.44) / 0.12) * (1 - ease((u - 4.02) / 0.15)),
        nod = yes * abs(sin((u - 3.44) * 11)),
        push = on1 * sin(PI * clamp01((u - 0.42) / 0.5)) + on2 * sin(PI * clamp01((u - 2.32) / 0.34));
      P.rx += 0.26 * ear + 0.1 * on - 0.32 * ouch + 0.24 * nod;
      P.rz += -0.13 * on - 0.12 * push + 0.2 * ear - 0.12 * ouch;
      P.ry = 0.2 * on - 0.2 * push - 0.22 * ear + 0.15 * ouch;
      P.y -= 0.16 * on + 0.32 * ear - 0.25 * ouch + 0.16 * nod;
      P.vis = 0.2 * on1 + 0.55 * on2 + 0.35 * ear - 0.6 * ouch + 0.35 * nod;
      P.tr = 0.12 * push + 0.2 * ouch;
      P.tl = 0.2 * ouch;
      const up = ease((u - 3.44) / 0.12);
      to(1, NOD, u > 3.08 ? 1 : min(1, ear + ouch));
      to(0, [1.6, 1.3, 0.2, 1.1, 0], min(1, ouch + 0.8 * up * (1 - ease((u - 4.0) / SINK))));
      F.mood = ouch > 0.3 ? 'stun' : on > 0.5 ? 'grit' : ear > 0.3 ? 'sniff' : yes > 0.3 ? 'chuckle' : 'idle';
      F.look = on > 0.4 ? 0.9 : ear > 0.4 ? -0.5 : 0;
      F.up = on > 0.4 ? 0.8 : ear > 0.4 ? 0.9 : 0;
      cues('tune', u, hits, [
        [0.55, 'creak'],
        [0.72, 'creak'],
        [1.68, 'clack'],
        [2.42, 'creak'],
        [2.55, 'creak'],
      ]);
      return;
    }
    const v = u - 4.2,
      UP = [2.6, 2.7, 0.93, 1.2, 0.55],
      on = ease(v / 0.3),
      slip = 1.3,
      see = slip + 0.22,
      ground = [3.28, 0.55, 2.4, 0.06, 1.5],
      reach = ease((v - 2.35) / 0.55),
      got = v - 2.98;
    if (v < 0.3) {
      put(1, ...NOD);
      P.h1 = 0;
    }
    to(0, [1.6, 1.3, 0.2, 1.1, 0], 0.8 * (1 - ease((u - 4.0) / SINK)));
    if (u > 4.2) P.sw0 += 0.3 * sin((u - 4.2) * 9) * exp(-(u - 4.2) * 3);
    to(1, UP, (v < 0.3 ? ease(v / 0.3) : 1) * (1 - ease((v - see - 0.12) / 0.4)));
    // The hand is still up there, open and empty, before he understands. Then his eyes go after the stick, up and down.
    P.F.mood = v < see ? (v < 0.35 ? 'idle' : 'smug') : v < 1.95 ? 'shock' : v < 3.3 ? 'chuckle' : 'smug';
    if (v < see) {
      F.look = 0.8 * on;
      F.up = 0.6 * on;
    } else if (v < 1.95) {
      F.look = 1;
      F.up = mix(0.9, -1, ease((v - see - 0.05) / 0.3));
      F.brow = 1;
    } else {
      const w = ease((v - 1.95) / 0.2) * (1 - ease((v - 3.4) / 0.2));
      F.look = -1 * w;
      F.up = 0.9 * w;
    }
    P.ry = 0.1 * on * (1 - ease((v - 1.9) / 0.3)) - 0.16 * beat(v, 1.95, 2.2, 3.1, 3.5);
    const bow = beat(v, 2.25, 2.7, 3.02, 3.3);
    P.rz -= 0.42 * bow;
    P.y -= 0.42 * bow;
    if (v > 1.95 && v < 3.3) P.rx = 0.02 + 0.03 * sin(v * 15);
    if (got < 0) root(1, ground, reach);
    else if (got < 0.52) {
      const w = ease(got / 0.24),
        clear = [3.75, 5.3, 1.0, 0.5, 0.7];
      root(
        1,
        ground.map((g, j) => mix(g, clear[j], 0.12 * sin(PI * w))),
        1 - ease(got / 0.5),
      );
    } // up with it, and back to where it hangs
    P.vis = v > slip && v < 1.95 ? -0.5 : 0.1;
    // Twirl: the stick turns round his hand, faster; then it is no longer in his hand.
    const th0 = 1.89,
      w = clamp01((v - 0.28) / (slip - 0.28));
    if (v > 0.28 && v < slip) P.free[1] = { twirl: th0 - TAU * 3.25 * w ** 1.7, k: min(1, w * 5) };
    else if (v >= slip && got < 0) {
      // It goes on turning as it did, about its own middle now, slower and slower: out and up over the shoulder, then down.
      const s = v - slip,
        th = th0 - TAU * 3.25 - (5.75 * (1 - exp(-s / 0.25)) + 11 * s),
        [y] = bounce(s, SLIP[1] + 0.27, 4.2, 0.46, 0.3),
        flat = ease((s - 0.92) / 0.3),
        low = 0.05;
      const go = 1 - (1 - min(1, s / 1.25)) ** 1.6,
        end = [-cos(ground[4]) * cos(low), sin(low), sin(ground[4]) * cos(low)];
      P.free[1] = {
        slip: s,
        c: [
          mix(SLIP[0] + 0.83, ground[0] - end[0] * LS * 0.5, go) + 0.9 * sin(PI * go),
          y,
          mix(SLIP[2] - 0.24, ground[2] - end[2] * LS * 0.5, go),
        ],
        th,
        flat,
        end,
      };
    }
    cues(
      'twirl',
      v,
      [],
      [
        [slip + 0.95, 'clatter'],
        [slip + 1.22, 'clatter'],
        [2.98, 'grip'],
      ],
    );
  }

  // A roll on his own head, ba, dum. Tss.
  function laugh(u, F, t) {
    u -= 0.3; // both sticks have to come up first
    const hits = [...roll(0.05, 1.15, 18, 0.45), [1.4, 0, 0.8], [1.62, 1, 0.8]],
      ha = abs(sin(t * 13)),
      on = 1 - ease((u - 1.2) / 0.15);
    play(hits, u, { from: -0.3, high: 1.3 });
    feelIt(hits, u, { amount: 0.7 });
    P.rings.length = 0;
    P.rx += (-0.2 - 0.08 * ha) * on;
    P.y += 0.16 * ha * on;
    P.rz += 0.1 * sin(t * 4.5) * on;
    P.vis = -0.3 - 0.5 * ha * on;
    P.tl = P.tr = 0.05 * ha * on;
    F.mood = on > 0.5 ? (ha > 0.25 ? 'haha' : 'chuckle') : 'grit';
    P.hop = 0.07 * ha * on;
    P.dome = 0.3 * ha * on;
    // The visor is his cymbal. He holds the wink, then the left stick comes down, the right one after it.
    // One arm gone: the other has the stroke. None: he waits for a tss, and none comes.
    const s = u - 1.92,
      gap = lame(),
      c = gap === 1 ? 0 : 1,
      m = side[c];
    if (u > 1.4 && c) {
      put(0, 0.62, 0.02, 0.34, -0.34, 0.1);
      to(0, [1.7, 1.3, 0.1, 1.2, 0], ease((u - 1.44) / 0.24));
      to(0, REST, ease((s - 0.33) / 0.3));
    }
    if (u > 1.62) {
      const w = ease((u - 1.66) / 0.14),
        home = ease((s - 0.25) / 0.3),
        late = ease((s - 0.33) / 0.3);
      if (!c) put(0, 0.62, 0.02, 0.34, -0.34, 0.1);
      to(c, [1.1, 1.25, 1.4, 0.7, 0.7], w * (s < 0 ? 1 - clamp01((s + 0.1) / 0.1) ** 2 : 0));
      if (s > -0.1) {
        to(c, KNOCK, s < 0 ? clamp01((s + 0.1) / 0.1) ** 2 : 1);
        to(c, [1.25, 1.0, 1.6, 0.35, 0.7], ease((s - 0.02) / 0.1));
        to(c, REST, home);
      }
      P.rz -= m * 0.12 * w * (1 - late);
      P.ry = m * 0.14 * w * (1 - late);
      F.mood = s < 0 ? 'smug' : s < 0.42 ? (gap > 1 ? 'shock' : 'wink') : 'smug';
      F.look = m * 0.3 * (1 - late);
      P.vis = s > 0 && gap < 2 ? 0.55 * exp(-s * 5) * cos(s * 30) + 0.06 * home : -0.1;
    }
    cues('laugh', u, hits, gap > 1 ? [] : [[1.92, 'tss']]);
  }
  function gasp(p, F) {
    const up = beat(p, 0, 0.14, 0.62, 1);
    P.y += 0.42 * up;
    P.rx -= 0.26 * up;
    P.vis = -1.1 * up;
    P.dome = 1 * up;
    for (const i of [0, 1]) to(i, [1.9, 1.75, -0.2, 1.25, -0.1], up);
    P.drive = -0.5 * ease(p / 0.3) + 0.5 * ease((p - 0.6) / 0.4);
    P.z = P.drive;
    P.drive = 0;
    F.mood = 'shock';
    F.brow = 1;
    P.shake = 0.5 * up;
    cues('gasp', p, [], [[0.02, 'start']]);
  }
  // One tread forward, one back: he does not get anywhere, but fast.
  function panic(p, F, t) {
    const on = ease(p / 0.1) * (1 - ease((p - 0.88) / 0.12)),
      q = p * 1.5 * 9;
    P.yaw = 0.62 * sin(q) * on * P.calm;
    P.rz += 0.12 * cos(q) * on;
    P.y += 0.12 * on + 0.06 * sin(t * 40) * on;
    P.rx = 0.0;
    P.vis = -0.5 * on + 0.25 * sin(t * 33) * on;
    for (const i of [0, 1])
      to(
        i,
        [
          1.55 + 0.3 * sin(t * 24 + i * 2),
          1.5 + 0.55 * sin(t * 27 + i * PI),
          0.1 + 0.4 * cos(t * 24 + i),
          0.9 + 0.5 * sin(t * 27 + i * PI),
          0,
        ],
        min(1, ease(p / 0.2)) * (1 - ease((p - 0.78) / 0.22)),
      );
    F.mood = (p * 5) % 1 < 0.6 ? 'shock' : 'chatter';
    F.look = cos(q) * on;
    P.shake = 0.4;
    P.dome = 0.4 * abs(sin(t * 20)) * on;
    cues('panic', p, []);
  }
  function ouch(p, f, F) {
    const h = beat(p, -0.02, 0.07, 0.28, 1);
    P.rx -= 0.34 * h * (f.lean < 0 ? -1 : 1) * 0.8;
    P.rz += f.roll * 0.7;
    P.z = -0.55 * h;
    P.y -= 0.16 * h;
    P.vis = 0.5 * beat(p, 0, 0.12, 0.3, 0.7);
    for (const i of [0, 1])
      to(i, [1.75, 1.0 + 0.5 * i, 0.5, 0.95, 0.4], (0.4 + 0.1 * i) * beat(p, -0.02, 0.16, 0.3, 1));
    P.tl = 0.2 * h;
    P.tr = 0.12 * h;
    F.mood = p < 0.55 ? 'stun' : 'grit';
    cues('ouch', p, [], [[0.02, 'dong']]);
  }
  // One tread still goes; the arms dangle beside him, the mallets always too late.
  function stun(p, F, t, a) {
    const u = p * 2.4,
      on = ease(p / 0.08) * (1 - ease((p - 0.86) / 0.14)),
      r = exp(-u * 1.1);
    P.yaw = (0.5 * sin(u * 2.1) + 0.12 * sin(u * 4.7)) * on;
    P.rx = mix(P.rx, 0.12 + 0.15 * cos(u * 5) * (0.4 + r), on);
    P.rz = mix(P.rz, 0.17 * sin(u * 5) * (0.5 + 0.5 * r), on);
    P.y -= 0.2 * on;
    P.vis = 0.3 * on + 0.08 * sin(u * 10) * on;
    P.visz = 0.12 * on;
    for (const i of [0, 1]) {
      P['sw' + i] += 0.6 * sin(u * 5 - 0.9 + i * 0.8) * on;
      P['h' + i] = 1 - on * (0.12 + 0.1 * sin(u * 5 + i * PI));
    }
    P.tl = 0.1 * max(0, sin(u * 5)) * on;
    F.mood = p < 0.25 ? 'stun' : 'dazed';
    F.look = sin(u * 5) * on;
    F.up = cos(u * 5) * on;
    P.dizzy = on;
    cues('stun', p, [], [[0.02, 'dong']]);
  }

  // Without the right arm the song has holes. He plays it anyway, and hears it.
  const SAD = [
      [1.75, 1, 0.7],
      [2.35, 0, 0],
      [2.55, 1, 0.45],
      [2.75, 0, 0],
      [3.15, 1, 0.55],
      [3.75, 1, 0.3],
    ],
    GONE = 4.62;
  function disarmed(u, F, t) {
    P.loose[0] = u - 0.1;
    const hits = SAD.filter((h) => h[1] === 1),
      hurt = beat(u, 0, 0.09, 0.2, 0.7);
    P.rz += -0.26 * hurt;
    P.rx -= 0.12 * hurt;
    P.z = -0.3 * beat(u, 0, 0.12, 0.6, 1.2);
    P.vis = 0.6 * beat(u, 0, 0.09, 0.15, 0.4);
    // He looks for it. It is over there.
    const seek = beat(u, 0.5, 0.75, 1.2, 1.45);
    P.ry -= 0.2 * seek;
    P.rz += 0.12 * seek;
    F.look = -1 * seek;
    F.up = -0.7 * seek;
    F.mood = u < 0.45 ? 'stun' : u < 1.3 ? 'shock' : u < 1.75 ? 'angry' : 'grit';
    F.brow = seek;
    P.vis -= 0.55 * seek;
    if (u > 1.2 && u < GONE) {
      play(hits, u, { only: 1, from: 1.25 });
      feelIt(hits, u, { amount: 1 });
      for (const [x, h, k] of SAD)
        if (!h) {
          const d = u - x;
          if (d > -0.2 && d < 0.4) {
            const w = beat(d, -0.2, 0, 0.04, 0.4);
            P.rz += 0.2 * w;
            P.y -= 0.1 * w;
            F.look = -0.8 * w;
          }
        } // the empty shoulder still plays its part
      if (u > 2.4) F.mood = u < 2.7 ? 'stun' : u < 3.2 ? 'grit' : u < 3.8 ? 'stun' : 'dazed';
      if (u > 3.3) {
        F.brow = 1;
        F.up = -0.5 * ease((u - 3.3) / 0.3);
        P.rx += 0.06;
        P.y -= 0.1 * ease((u - 3.3) / 0.4);
      }
      // Then with everything he has got left: and that lets go as well.
      const all = ease((u - 4.05) / 0.4);
      if (all > 0) {
        to(1, [0.6, 2.2, -0.4, 1.0, -0.2], all);
        P.y += 0.35 * all;
        P.rx -= 0.16 * all;
        P.rz -= 0.1 * all;
        F.mood = 'rage';
        F.brow = -1;
        F.up = 0.4;
        F.look = 0;
        P.shake = 0.7 * all;
      }
    }
    if (u >= GONE) {
      P.loose[1] = u - GONE;
      const a = u - GONE,
        try1 = beat(a, 0.12, 0.28, 0.3, 0.5),
        try2 = beat(a, 0.55, 0.7, 0.72, 0.95),
        look = beat(a, 0.95, 1.1, 1.3, 1.45),
        look2 = beat(a, 1.4, 1.55, 1.8, 1.95),
        small = ease((a - 2.0) / 0.5);
      P.rx = 0.05 + 0.24 * (try1 + try2) + 0.05 * small;
      P.y += -0.3 * (try1 + try2) - 0.25 * small;
      P.ry = 0.2 * look - 0.2 * look2;
      P.rz += -0.1 * look + 0.1 * look2;
      P.vis = 0.55 * (try1 + try2) - 0.5 * (look + look2) + 0.3 * small;
      P.shake = 0;
      F.mood = a < 0.5 ? 'bellow' : a < 0.95 ? 'grit' : 'shock';
      if (a > 1.95) {
        F.k = 0.7;
        if (a < 2.05) F.mood = 'blink';
      }
      F.look = look - look2;
      F.up = -0.8 * (look + look2);
      F.brow = a > 0.95 ? 1 : -1;
      F.glow = 0;
      const sigh = beat(u, 7.0, 7.2, 7.24, 7.56);
      P.y += 0.14 * sigh;
      P.rx -= 0.04 * sigh;
      P.vis -= 0.25 * sigh;
      P.dome += 0.4 * sigh;
      const kept = 1 - ease(a / 0.13);
      to(1, [0.6, 2.2, -0.4, 1.0, -0.2], a < 0.13 ? 1 : 0);
      P.y += 0.35 * kept;
      P.rx -= 0.1 * kept;
      P.rz -= 0.1 * kept;
    }
    cues('disarmed', u, hits, [
      [0.02, 'pop0'],
      [0.1 + dropAt(0), 'drop0'],
      [0.4 + dropAt(0), 'slap0'],
      [GONE, 'pop1'],
      [GONE + dropAt(1), 'drop1'],
      [GONE + 0.3 + dropAt(1), 'slap1'],
      [2.35, 'click'],
      [2.75, 'click'],
      [GONE + 0.28, 'click'],
      [GONE + 0.7, 'click'],
    ]);
  }
  // The hood claps down, one shutter after the other, and he makes himself small behind them. Later two eyes under the rim. Nobody hits.
  function surrender(u, F, t) {
    P.loose = [90, 90];
    const calmly = P.calm,
      back = ease((u - 0.08) / 0.5),
      low = ease((u - 0.1) / 0.35),
      peek = ease((u - 2.0) / 0.42) * (1 - ease((u - 2.86) / 0.13)),
      end = ease((u - 3.6) / 0.85),
      hide = low * (1 - 0.72 * end),
      tremble = low * (1 - ease((u - 3.2) / 0.6)) * (1 - 0.8 * peek),
      open = max(peek, end);
    P.z = -1.15 * back + 0.25 * end;
    P.y = -0.4 * hide + 0.014 * sin(t * 47) * tremble - 0.03;
    P.rx = 0.09 + 0.2 * hide - 0.1 * peek + 0.006 * sin(t * 53) * tremble;
    P.rz = 0.012 * sin(t * 43) * tremble + 0.07 * peek;
    P.tip = 0.16 * hide;
    P.ry = 0.05 * peek;
    P.vis = 0.85 * ease((u - 0.02) / 0.15) - 0.55 * peek - 0.85 * end;
    P.lidA = ease((u - 0.17) / 0.08) * (1 - ease(open / 0.8));
    P.lidB = ease((u - 0.24) / 0.08) * (1 - ease(open / 0.6));
    P.lidC = ease((u - 0.31) / 0.09) * (1 - ease(open / 0.42));
    P.visz = -0.05 * peek;
    P.dome = -0.25 * hide;
    // He shivers in bouts, the hood a moment behind him; between two of them he holds his breath and swallows. While he peeks, his head goes with his eyes.
    const bout = (x) =>
        tremble *
        calmly *
        (beat(x, 0.5, 0.6, 0.95, 1.08) + beat(x, 1.25, 1.33, 1.62, 1.74) + 1.4 * beat(x, 3.02, 3.08, 3.28, 3.42)),
      gulp = beat(u, 1.05, 1.13, 1.15, 1.3) + beat(u, 1.74, 1.84, 1.87, 2.0),
      peer = sin((u - 2.4) * 9) * peek * (1 - end);
    P.rx += 0.02 * sin(u * 63) * bout(u) - 0.03 * gulp;
    P.rz += 0.02 * sin(u * 58) * bout(u) + 0.03 * peer;
    P.ry += 0.06 * peer;
    P.vis += 0.09 * sin((u - 0.04) * 63) * bout(u - 0.04) - 0.1 * gulp;
    P.y += 0.1 * gulp;
    P.dome += 0.3 * gulp;
    F.mood = u < 1.95 || (u > 2.86 && u < 3.62) ? 'stun' : 'shock';
    F.k = u < 0.15 ? 1 : 0.6;
    F.brow = 1;
    F.look = peek > 0.6 ? 0.75 * sin((u - 2.4) * 9) : 0;
    F.up = peek > 0.3 || end > 0.2 ? 0.55 : -0.4;
    if ((u > 2.55 && u < 2.62) || (u > 4.3 && u < 4.38)) F.mood = 'blink';
    cues(
      'surrender',
      u,
      [],
      [
        [0.16, 'clack'],
        [0.25, 'clack'],
        [0.32, 'clack'],
        [0.4, 'clack'],
        [2.98, 'soft'],
        [4.45, 'sigh'],
        ...[0.56, 0.7, 0.84, 1.3, 1.44, 1.58, 3.06, 3.17, 3.28].map((x) => [x, 'shiver']),
      ],
    );
  }
  // The same drum later: he holds still, except when the little one is about to miss.
  function helps(u, F) {
    P.arms = 0;
    P.nuts = 0;
    let i = HELP.length - 1;
    while (i > 0 && u < HELP[i][0]) i--;
    const [t0, long, z0] = HELP[i],
      z1 = HELP[(i + 1) % HELP.length][2],
      s = clamp01((u - t0) / long),
      high = (HG * long * long) / 8,
      y = 4 * high * s * (1 - s),
      press = max(exp(-(u - t0) * 11), exp(-(t0 + long - u) * 26)),
      big = i === HELP.length - 1;
    // He leans back to see the little one, and rolls to where it will come down.
    const catching = mix(z0, z1, ease((s - 0.12) / 0.62)),
      fly = sin(PI * s),
      land = exp(-(u - t0) * 7),
      side1 = i % 2 ? -1 : 1,
      nudge = beat(u, 2.45, 2.62, 2.68, 2.8);
    P.z = catching;
    P.y = -0.5 * land * cos((u - t0) * 15) - 0.35 * nudge;
    P.rx = 0.1 - (big ? 0.34 : 0.26) * fly + 0.06 * (z1 - z0) * beat(s, 0.05, 0.25, 0.5, 0.95) + 0.1 * nudge;
    P.rz = (big ? 0.1 : 0.07) * side1 * fly;
    P.vis = 0.1 + 0.3 * land - 0.3 * fly;
    P.tl = P.tr = big ? 0.16 * fly : 0.05 * fly;
    P.toy = {
      x: 0,
      y: SKIN + FEET + y - 0.5 * press,
      z: mix(z0, z1, s) + 0.55,
      rx: big ? -TAU * ease((s - 0.12) / 0.72) : 0.2 * sin(s * TAU) + (z1 - z0) * 0.12 * sin(s * PI),
      rz: big ? 0 : 0.24 * fly * side1,
      press,
    };
    F.up = clamp01(0.3 + y / 1.2);
    F.look = -0.3 * side1 * fly;
    F.mood = big ? (s < 0.55 ? 'shock' : 'haha') : z1 !== z0 && s > 0.12 && s < 0.6 ? 'shock' : 'chuckle';
    if (F.mood === 'shock') F.k = 0.85;
    F.brow = 0.7;
    cues(
      'helps',
      u,
      [],
      HELP.map(([x]) => [x + 0.005, 'boing']),
    );
  }
  // The sticks play without him. Then the last note of the song, and he is a set of parts.
  function die(u, F, t) {
    u -= 0.2; // the sticks fly up on their own
    const hits = [
        ...CRACKS.map(([x], i) => [x, 2, 0.6 + 0.2 * i]),
        [0.3, 0, 0.3],
        [0.38, 1, 0.3],
        [0.58, 0, 0.4],
        [0.64, 1, 0.4],
        [0.7, 0, 0.45],
        [0.89, 1, 0.5],
        [0.94, 0, 0.5],
        [0.99, 1, 0.55],
        [1.04, 0, 0.55],
        [1.09, 1, 0.6],
      ],
      w = clamp01(u / BURST),
      full = ease((u - 1.1) / 0.12);
    play(hits, u, { from: -0.2, high: 1.3 });
    feelIt(hits, u);
    P.rings.length = 0;
    P.part = 0.05 * w;
    P.dome = 0;
    P.vis = -0.2 * w;
    P.tl = P.tr = 0;
    // Three beats, each opens him wider: seams, treads, hood. Then he is full to the brim and holds his breath.
    CRACKS.forEach(([x, wide], i) => {
      const d = u - x,
        o = beat(d, -0.01, 0.04, 0.11 + 0.03 * i, 0.2 + 0.02 * i),
        k = (i + 1) / 3;
      P.part = max(P.part, wide * o);
      P.dome += 0.9 * k * o;
      P.vis -= 0.85 * k * o;
      P.tl += (i === 1 ? 0.12 : 0.34 * k) * o;
      P.tr += (i === 1 ? 0.3 : 0.24 * k) * o;
      P.y += 0.42 * k * o;
      P.rz += [0.09, -0.15, 0.1][i] * o;
      P.rx -= 0.14 * k * o;
      P.yaw += [0.1, -0.2, 0.28][i] * o * P.calm;
    });
    for (const x of [0.89, 0.94, 0.99, 1.04, 1.09]) {
      const d = u - x;
      if (d > 0) P.dome += 0.9 * (x - 0.7) * exp(-d * 9);
    }
    P.part = max(P.part, 1.17 * full);
    P.dome = mix(P.dome, 1.6, full);
    P.vis = mix(P.vis, -1.05, full);
    P.y = mix(P.y, 0.55, full);
    P.rx = mix(P.rx, -0.16, full);
    P.rz *= 1 - full;
    P.tl = mix(P.tl, 0.22, full);
    P.tr = mix(P.tr, 0.22, full);
    P.shake = 0.6 + 1.6 * w * (1 - 0.5 * full);
    for (const i of [0, 1]) to(i, [1.75, 1.7, -0.1, 1.1, 0], full);
    if (u > 1.1) F.k = 1;
    F.mood = u < 0.5 ? 'stun' : 'shock';
    F.brow = 1;
    F.glow = w;
    if (u > BURST) {
      P.burst = u - BURST;
      F.mood = 'ko';
      F.glow = max(0, 1 - P.burst * 2);
    }
    cues('die', u, hits, [
      [BURST, 'burst'],
      [BURST + 0.75, 'clatter'],
      [BURST + 1.15, 'clatter'],
      [BURST + 2.05, 'soft'],
    ]);
  }

  // ---- the skin: a square grid under a round sheet
  const N = 33,
    DX = (2 * RS) / (N - 1),
    H = new Float32Array(N * N),
    W = new Float32Array(N * N),
    IN = new Uint8Array(N * N),
    C2 = (15 / DX) ** 2;
  for (let i = 0; i < N * N; i++) {
    const x = (i % N) * DX - RS,
      z = floor(i / N) * DX - RS;
    IN[i] = hypot(x, z) < RS - DX * 0.6 ? 1 : 0;
  }
  const press = [];
  let old = [];
  function wave(dt, dome) {
    const h = 1 / 240;
    let n = min(15, max(1, Math.round(dt / h)));
    while (n-- > 0) {
      for (let j = 1; j < N - 1; j++)
        for (let k = j * N + 1, e = j * N + N - 1; k < e; k++)
          if (IN[k]) {
            const l = H[k - 1] + H[k + 1] + H[k - N] + H[k + N] - 4 * H[k];
            W[k] += (C2 * l + dome * 128 - 3.4 * W[k]) * h + 0;
            if (W[k] !== W[k]) W[k] = 0;
          }
      for (let k = 0; k < N * N; k++)
        if (IN[k]) {
          const l = W[k - 1] + W[k + 1] + W[k - N] + W[k + N] - 4 * W[k];
          H[k] = max(-0.75, min(0.75, H[k] + (W[k] + l * 0.045) * h)) || 0;
        }
      for (const [x, y, z, r] of press) {
        const i0 = max(1, floor((x - r + RS) / DX)),
          i1 = min(N - 2, Math.ceil((x + r + RS) / DX)),
          j0 = max(1, floor((z - r + RS) / DX)),
          j1 = min(N - 2, Math.ceil((z + r + RS) / DX));
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            const k = j * N + i,
              d = (i * DX - RS - x) ** 2 + (j * DX - RS - z) ** 2;
            if (!IN[k] || d > r * r) continue;
            const low = y - sqrt(r * r - d);
            if (H[k] > low) {
              H[k] = max(-0.75, low);
              W[k] = min(W[k], 0);
            }
          }
      }
    }
  }
  // A blow: the sheet is driven down round the spot and the ring runs out from there.
  const hit = (x, z, k, r = 0.5) => {
    for (let i = 0; i < N * N; i++)
      if (IN[i]) {
        const d = ((i % N) * DX - RS - x) ** 2 + (floor(i / N) * DX - RS - z) ** 2;
        W[i] -= k * exp(-d / (r * r));
      }
  };
  const see = (A, x, z) => {
    const a = max(0, min(N - 1.001, (x + RS) / DX)),
      b = max(0, min(N - 1.001, (z + RS) / DX)),
      i = floor(a),
      j = floor(b),
      u = a - i,
      v = b - j,
      k = j * N + i;
    return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + N] * (1 - u) + A[k + N + 1] * u) * v;
  };
  const sheet = me.skin.geometry,
    SP = sheet.attributes.position,
    SN = sheet.attributes.normal,
    SC = sheet.attributes.color,
    flat = Array.from({ length: SP.count }, (_, i) => [SP.getX(i), SP.getZ(i)]);
  const GX = new Float32Array(N * N),
    GZ = new Float32Array(N * N),
    CR = new Float32Array(N * N),
    RELIEF = 1.7; // drawn a little higher than it swings
  // Where every point of the sheet lies in the grid, once: its field, the four shares see() would take, how much it lifts, how much it shades (below 0: on the rim, never lifted).
  const SPOT = new Int32Array(flat.length),
    MIX = new Float64Array(flat.length * 6);
  flat.forEach(([x, z], n) => {
    const a = max(0, min(N - 1.001, (x + RS) / DX)),
      b = max(0, min(N - 1.001, (z + RS) / DX)),
      i = floor(a),
      j = floor(b),
      r = min(1, hypot(x, z) / RS);
    SPOT[n] = j * N + i;
    MIX.set(
      [1 - (a - i), a - i, 1 - (b - j), b - j, 1 - r ** 10, r > 0.995 ? -(1 - r ** 6) - 1e-300 : 1 - r ** 6],
      n * 6,
    );
  });
  function drape() {
    for (let j = 3; j < N - 3; j++)
      for (let k = j * N + 3, e = k + N - 6; k < e; k++) {
        GX[k] = (H[k + 1] - H[k - 1]) / (2 * DX);
        GZ[k] = (H[k + N] - H[k - N]) / (2 * DX);
        CR[k] = H[k] - (H[k + 3] + H[k - 3] + H[k + 3 * N] + H[k - 3 * N]) / 4;
      }
    const p = SP.array,
      m = SN.array,
      c = SC.array;
    for (let i = 0, o = 0, q = 0; i < flat.length; i++, o += 6, q += 3) {
      const k = SPOT[i],
        a = MIX[o],
        b = MIX[o + 1],
        d = MIX[o + 2],
        e = MIX[o + 3],
        h = (H[k] * a + H[k + 1] * b) * d + (H[k + N] * a + H[k + N + 1] * b) * e,
        s = h * MIX[o + 4] * RELIEF,
        gx = ((GX[k] * a + GX[k + 1] * b) * d + (GX[k + N] * a + GX[k + N + 1] * b) * e) * RELIEF * 1.5,
        gz = ((GZ[k] * a + GZ[k + 1] * b) * d + (GZ[k + N] * a + GZ[k + N + 1] * b) * e) * RELIEF * 1.5,
        l = sqrt(gx * gx + 1 + gz * gz),
        r = (CR[k] * a + CR[k + 1] * b) * d + (CR[k + N] * a + CR[k + N + 1] * b) * e;
      p[q + 1] = MIX[o + 5] < 0 ? 0 : s;
      m[q] = -gx / l;
      m[q + 1] = 1 / l;
      m[q + 2] = -gz / l;
      c[q] = c[q + 1] = c[q + 2] = 0.5 + 0.5 * max(-1, min(1, (s * 0.5 + r * 26) * abs(MIX[o + 5])));
    }
    SP.needsUpdate = SN.needsUpdate = SC.needsUpdate = true;
  }

  // ---- the nuts that dance on it
  const nuts = Array.from({ length: NUTS }, (_, i) => ({
    x: [-0.95, 1.1, 0.1][i],
    z: [0.95, 0.75, -1.05][i],
    y: 0,
    v: 0,
    a: i * 1.3,
    s: 0,
    r: 0,
    vx: 0,
    vz: 0,
    home: [
      [-0.95, 0.95],
      [1.1, 0.75],
      [0.1, -1.05],
    ][i],
  }));
  function dance(dt) {
    for (const n of nuts) {
      const own = NUTFALL[nuts.indexOf(n)];
      if (own && P.fly[nuts.indexOf(n)] < own.at + TOK) continue;
      const h = see(H, n.x, n.z),
        w = see(W, n.x, n.z);
      if (n.y <= h + 0.01) {
        if (w > 1.7 && n.v <= w) {
          n.v = min(9.5, w * 1.25);
          n.s = 5 + 9 * abs(sin(++seed * 3.7));
          n.vx = (n.home[0] - n.x) * 1.2 + 0.7 * sin(seed * 5.1);
          n.vz = (n.home[1] - n.z) * 1.2 + 0.7 * cos(seed * 4.3);
          n.y = h + 0.02;
        } else {
          if (n.v < -3) {
            n.v *= -0.3;
            n.y = h + 0.02;
          } else {
            n.y = h;
            n.v = 0;
            n.s = 0;
            n.r = Math.round(n.r / PI) * PI;
          }
        }
      }
      if (n.y > h + 0.01) {
        n.v -= GRAV * dt;
        n.y += n.v * dt;
        n.x += n.vx * dt;
        n.z += n.vz * dt;
        n.r += n.s * dt;
        n.a += dt * 2;
        const q = hypot(n.x, n.z);
        if (q > 1.6) {
          n.x *= 1.6 / q;
          n.z *= 1.6 / q;
        }
      }
    }
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    v = V(),
    w = V(),
    M = new T.Matrix4(),
    MB = new T.Matrix4(),
    MI = new T.Matrix4(),
    X = V(),
    Y = V(),
    Z = V(),
    A = V(),
    B = V(),
    D = V(),
    E = V(),
    HD = V(),
    one = new T.Vector3(1, 1, 1),
    hub = V();
  const basis = (o, at, y, n) => {
    Y.copy(y).normalize();
    Z.copy(n).addScaledVector(Y, -n.dot(Y));
    if (Z.lengthSq() < 1e-8) Z.set(0.3, 0.2, 1).addScaledVector(Y, -(0.3 * Y.x + 0.2 * Y.y + Y.z));
    Z.normalize();
    X.crossVectors(Y, Z);
    o.position.copy(at);
    o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  };
  // Lowest corner of a joint's parts when it is turned by a quaternion: so that nothing lies in the floor.
  const clouds = {},
    cloud = (n) =>
      (clouds[n] ??= (() => {
        const l = [],
          o = J[n];
        J.all.parent.updateMatrixWorld(true);
        const inv = o.matrixWorld.clone().invert();
        o.traverse((m) => {
          if (!m.isMesh || m === me.glow) return;
          if (m.isInstancedMesh) {
            const g = m.geometry;
            g.computeBoundingBox();
            const { min: a, max: b } = g.boundingBox,
              one = new T.Matrix4();
            for (let i = 0; i < m.count; i++) {
              m.getMatrixAt(i, one);
              for (let c = 0; c < 8; c++)
                l.push(
                  V()
                    .set(c & 1 ? a.x : b.x, c & 2 ? a.y : b.y, c & 4 ? a.z : b.z)
                    .applyMatrix4(one)
                    .applyMatrix4(m.matrixWorld)
                    .applyMatrix4(inv),
                );
            }
            return;
          }
          const a = m.geometry.attributes.position,
            k = max(1, floor(a.count / 1500));
          for (let i = 0; i < a.count; i += k)
            l.push(V().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv));
        });
        return l;
      })()),
    under = (n, quat) => {
      let y = 0;
      for (const p of cloud(n)) {
        const c = quat;
        const ix = c.w * p.x + c.y * p.z - c.z * p.y,
          iy = c.w * p.y + c.z * p.x - c.x * p.z,
          iz = c.w * p.z + c.x * p.y - c.y * p.x,
          iw = -c.x * p.x - c.y * p.y - c.z * p.z;
        y = min(y, iy * c.w + iw * -c.y + iz * -c.x - ix * -c.z);
      }
      return y;
    };
  // Throws one joint out of the burst. `at` rest place, `rest` angles, `up` speed, `turns` about `axis`.
  function toss(
    n,
    u,
    origin,
    home,
    { to: [x, z], rest = [0, 0, 0], up = 8, axis = [1, 0, 0], turns = 1, e: el = 0.4, first = false },
  ) {
    const o = J[n];
    if (first) {
      // all its turning is done when it lands, tilted; one low hop, a rock on the rim, still
      const T1 = (up + sqrt(up * up + 2 * GRAV * (home[1] - 0.5))) / GRAV,
        fly = min(1, u / T1),
        a = u - T1,
        HOP = 0.4,
        b = a - HOP,
        tilt = a < HOP ? mix(0.4, -0.22, a / HOP) : -0.22 * exp(-b * 6) * cos(b * 15),
        s = 1 - (1 - min(1, u / (T1 + HOP + 0.15))) ** 1.5;
      e.set(...rest, 'YXZ');
      q2.setFromEuler(e);
      q.identity()
        .slerp(q2, ease(fly))
        .premultiply(
          new T.Quaternion().setFromAxisAngle(v.set(...axis).normalize(), a < 0 ? (turns * TAU + 0.4) * fly : tilt),
        );
      o.quaternion.copy(q);
      const low = -under(n, q);
      const y0 = home[1] + up * u - (GRAV * u * u) / 2;
      o.position
        .set(
          mix(home[0], x, s),
          a < 0 ? max(low, y0 + (low - 0.5) * fly ** 6) : low + (a < HOP ? (GRAV * a * (HOP - a)) / 2 : 0),
          mix(home[2], z, s),
        )
        .sub(w.set(...origin));
      return;
    }
    e.set(...rest, 'YXZ');
    q2.setFromEuler(e);
    const y1 = -under(n, q2),
      [y, k0] = bounce(u, home[1], up, y1, el),
      k = ease(k0 * 1.05),
      s = 1 - (1 - min(1, k0 * 1.02)) ** 1.7;
    q.identity().slerp(q2, k);
    q.premultiply(new T.Quaternion().setFromAxisAngle(v.set(...axis).normalize(), turns * TAU * ease(k0 * 1.05)));
    o.quaternion.copy(q);
    o.position
      .set(mix(home[0], x, s), max(y, -under(n, q) + (n === 'back' ? 0.09 * (1 - k) : 0)), mix(home[2], z, s))
      .sub(w.set(...origin));
  }
  const Q0 = new T.Quaternion(),
    bones = ['upper', 'fore', 'hand', 'stick'];
  // An arm that has left: up and out, once over in a plane beside him (never through his tread), down on the shoulder end, then the rest topples over, the stick away from him.
  const DROP = [
      [4.08, 0.4, 6.5],
      [4.0, -0.75, 7.6],
    ],
    dropAt = (i) => (DROP[i][2] + sqrt(DROP[i][2] ** 2 + 2 * GRAV * (SHOULDER[1] - 0.36))) / GRAV;
  function looseArm(i, u, k) {
    const s = side[i],
      n = i ? 'L' : 'R',
      d = P.burst >= 0 ? 0.7 : 0,
      [x1, z1, v0] = DROP[i],
      T1 = dropAt(i),
      fly = clamp01(u / T1),
      a = u - T1,
      h = 1 - (1 - fly) ** 1.5,
      over = clamp01(a / 0.3) ** 1.8,
      slap = a - 0.3,
      hop = a > 0 && a < 0.2 ? (GRAV * a * (0.2 - a)) / 2 : 0;
    const topple =
        a < 0
          ? TAU * (1 - (1 - fly) ** 1.35)
          : TAU + (PI / 2) * over - (slap > 0 && slap < 0.18 ? 1.1 * slap * (0.18 - slap) * 14 : 0),
      flop = 0.2 * sin(max(0, slap) * 22) * exp(-max(0, slap) * 9),
      open = ease(u / (!i && P.burst < 0 ? 0.3 : T1 * 0.55));
    e.set(topple, s * 0.2 * h, 0, 'YXZ');
    Q0.setFromEuler(e);
    A.set(
      s * mix(SHOULDER[0], x1 + d, h),
      a < 0 ? SHOULDER[1] + v0 * u - (GRAV * u * u) / 2 : 0.36 + hop,
      mix(0, z1 - d, h),
    );
    const up0 = !i && P.burst < 0,
      ph = [
        mix(up0 ? -1.2 : 1.2, mix(1.35, 0.75, over), open),
        mix(up0 ? -1.4 : 1.75, mix(1.6, 1.85, over), open),
        mix(up0 ? -1.0 : 3.5, mix(1.3, 0.98, over), up0 ? ease((u - 0.12) / 0.36) : open) + flop,
      ],
      nrm = D.set(0, 0, s).applyQuaternion(Q0).clone(),
      dir = (a) =>
        V()
          .set(s * cos(a), sin(a), 0)
          .applyQuaternion(Q0),
      d1 = dir(ph[0]),
      d2 = dir(ph[1]),
      d3 = dir(ph[2]);
    const at = [A.clone()];
    at.push(at[0].clone().addScaledVector(d1, L1));
    at.push(at[1].clone().addScaledVector(d2, L2));
    at.push(at[2].clone().addScaledVector(d3, LS));
    let low = 0;
    at.forEach((p, j) => (low = min(low, p.y - [0.31, 0.44 * abs(nrm.y) + 0.27 * (1 - abs(nrm.y)), 0.36, BALL][j])));
    at.forEach((p) => (p.y -= low));
    [
      [at[0], d1],
      [at[1], d2],
      [at[2], d3],
      [at[3], d3],
    ].forEach(([p, dd], j) => {
      const o = J[bones[j] + n];
      if (k < 1) {
        v.copy(o.position);
        q.copy(o.quaternion);
      }
      basis(o, p, dd, nrm);
      if (k < 1) {
        o.position.lerpVectors(v, o.position, k);
        o.quaternion.copy(q.slerp(o.quaternion.clone(), k));
      }
    });
  }

  // Steel wire from saddle to cup: three turns, the ends lie flat, it stays round and leans with the cup.
  const coil = (c, a, b) => {
    const h = max(0.17, b.y - a.y);
    c.set((u, o) => {
      const g = u * 3 * TAU,
        k = clamp01((u * 3 - 0.6) / 1.8),
        s = k * k * (3 - 2 * k);
      o.set(
        a.x + (b.x - a.x) * s + cos(g) * 0.28,
        a.y + 0.062 + k * (h - 0.124),
        a.z + (b.z - a.z) * s + sin(g) * 0.28,
      );
    });
  };
  function apply() {
    const t = P.t,
      all = J.all,
      body = J.body,
      wob = P.shake * P.calm,
      burst = P.burst,
      gone = burst >= 0;
    // All of him rocks on the round of his front or back wheels.
    const tip = gone ? 0 : P.tip;
    e.set(tip, gone ? 0 : P.yaw, 0, 'YXZ');
    all.quaternion.setFromEuler(e);
    hub.set(0, HUB, tip >= 0 ? WHEELS[0] : WHEELS[2]);
    v.copy(hub);
    q.setFromEuler(e.set(tip, 0, 0));
    v.sub(w.copy(hub).applyQuaternion(q));
    q.setFromEuler(e.set(0, P.yaw, 0));
    v.applyQuaternion(q);
    all.position.set(P.x + v.x, P.hop + v.y, P.z + v.z);
    if (gone) all.position.set(0, 0, 0);
    if (P.heel && !gone) {
      v.set(-sign(P.heel) * (TREAD + 0.4), 0, 0);
      w.copy(v).applyQuaternion(q.setFromAxisAngle(X.set(0, 0, 1), P.heel));
      all.position.add(v.sub(w).applyQuaternion(all.quaternion));
      all.quaternion.multiply(q);
    } // up on one tread
    // The drum on its four springs: never into the saddles.
    body.rotation.set(
      P.rx + G.rx.x + 0.01 * wob * sin(t * 91),
      P.ry + 0.008 * wob * sin(t * 71),
      P.rz + G.rz.x + 0.012 * wob * sin(t * 83),
    );
    let y = P.y + G.y.x;
    for (const s of side)
      for (const z of [-1.75, 1.75]) {
        v.set(s * 1.45, 0, z).applyEuler(body.rotation);
        y = max(y, 1.72 - (FLOOR - 0.16) - v.y + (abs(z) > 1 ? -0.12 : 0));
      }
    body.position.set(0, FLOOR + min(0.62, y), 0);
    if (gone) {
      body.position.set(...PIVOT);
      body.rotation.set(0, 0, 0);
    }
    for (const [i, n] of [
      [1, 'L'],
      [0, 'R'],
    ]) {
      const o = J['tread' + n],
        a = i ? P.tl : P.tr;
      o.rotation.set(-a, 0, 0);
      hub.set(0, HUB, a >= 0 ? WHEELS[2] : WHEELS[0]);
      v.copy(hub).applyQuaternion(o.quaternion);
      o.position.set(side[i] * TREAD, HUB - v.y, hub.z - v.z);
      const far = rolled + P.z + P.drive - P.yaw * side[i] * TREAD,
        ang = far / WR;
      me.belts[n].roll(far);
      for (let j = 0; j < 3; j++) J[`wheel${n}${j}`].rotation.x = ang;
      J['rod' + n].position.set(side[i] * 0.2, HUB - sin(ang) * CRANK, cos(ang) * CRANK);
    }
    const vis = max(-1.3, min(1.12, P.vis + G.vis.x));
    J.lidA.position.y = -LIDS[0] * P.lidA;
    J.lidB.position.y = J.lidA.position.y - LIDS[1] * P.lidB;
    J.lidC.position.y = J.lidB.position.y - LIDS[2] * P.lidC;
    J.visor.rotation.set(min(0, PARK + (vis > 0 ? 0.42 + 0.07 * vis : 0.085) * vis), 0, (P.visz ?? 0) + G.visz.x);
    J.hoop.position.set(0, SKIN - FLOOR + G.rim.x, 0);
    J.hoop.rotation.set(0, 0, 0);
    J.key.rotation.z = PI / 2 + turned + G.key.x;
    J.tuner.rotation.y = P.tuner;
    J.front.position.set(0, 0, 0.3 * P.part);
    J.back.position.set(0, 0, -0.3 * P.part);
    J.front.quaternion.identity();
    J.back.quaternion.identity();
    J.low.quaternion.identity();
    J.low.position.set(0, 0, 0);
    J.visor.position.set(0, SHOULDER[1] - FLOOR, 0.2 * P.part);
    me.glow.visible = P.part > 0.01 && !gone;
    me.glow.material.color.setRGB(1.6, 0.62, 0.1).multiplyScalar(0.4 + P.part);
    all.updateMatrix();
    body.updateMatrix();
    MB.copy(all.matrix)
      .multiply(body.matrix)
      .multiply(M.makeTranslation(-PIVOT[0], -PIVOT[1], -PIVOT[2]));
    MI.copy(MB).invert();
    // Springs: from saddle to cup.
    me.springs.visible = !gone;
    if (!gone) {
      me.coils.forEach((c, k) => {
        const s = side[k >> 1],
          tr = J['tread' + (s > 0 ? 'L' : 'R')];
        tr.updateMatrix();
        v.set(0, 1.7, SPRINGS[k & 1]).applyMatrix4(tr.matrix);
        w.set(s * TREAD, 1.96, SPRINGS[k & 1])
          .sub(D.set(...PIVOT))
          .applyMatrix4(body.matrix);
        coil(c, v, w);
      });
      me.springs.geometry.attributes.position.needsUpdate = me.springs.geometry.attributes.normal.needsUpdate = true;
    }
    // Arms: where the beater wants to be, then the hand behind it, then two bones to the hand.
    press.length = 0;
    const toSkin = (p, r) => {
      v.copy(p).applyMatrix4(MI);
      if (hypot(v.x, v.z) < RS && v.y - SKIN < 1.5) press.push([v.x, v.y - SKIN, v.z, r]);
    };
    for (let i = 0; i < 2; i++) {
      const n = i ? 'L' : 'R',
        s = side[i],
        parts = bones.map((b) => J[b + n]),
        free = P.free[i];
      for (const o of parts) o.visible = !!P.arms;
      if (!P.arms) continue;
      const lost = gone ? burst : P.loose[i];
      if (lost < 0.12) {
        const aimAt = (x, y, z, el, a) => {
          B.set(x, y, z);
          D.set(-s * cos(el) * cos(a), sin(el), cos(el) * sin(a));
        };
        A.set(s * SHOULDER[0], SHOULDER[1], 0).applyMatrix4(MB);
        const hg = P['h' + i],
          g = 1 - hg,
          sw = P['sw' + i] + G.swing[i].x + 0.8 * (body.rotation.x - 0.12),
          hy = HANG0[1] + SKIN + BALL - SHOULDER[1],
          hz = HANG0[2],
          low = [
            HANG0[0],
            hy * cos(sw) + hz * sin(sw) + SHOULDER[1] - SKIN - BALL,
            hz * cos(sw) - hy * sin(sw),
            HANG0[3] + sw,
            HANG0[4],
          ],
          on = ['x', 'y', 'z', 'e', 'a'].map((c, j) => hg * hg * low[j] + 2 * hg * g * WAY[j] + g * g * P[c + i]);
        aimAt(s * on[0], SKIN + BALL + on[1], on[2], on[3] + G.swing[i].x * 0.3 * g, on[4]);
        B.applyMatrix4(MB);
        if (hg > 0) B.y = max(B.y, BALL + 0.03);
        D.transformDirection(MB);
        const k = P['k' + i];
        if (k > 0) {
          const b0 = B.clone(),
            d0 = D.clone();
          aimAt(s * P['X' + i], P['Y' + i], P['Z' + i], P['E' + i], P['A' + i]);
          B.lerpVectors(b0, B, k);
          D.lerpVectors(d0, D, k).normalize();
        }
        HD.copy(B).addScaledVector(D, -LS);
        v.subVectors(HD, A);
        let far = v.length();
        const most = L1 + L2 - 0.02,
          least = 0.75;
        if (far > most || far < least) {
          const g = far > most ? most : least;
          HD.copy(A).addScaledVector(v, g / max(1e-4, far));
          B.copy(HD).addScaledVector(D, LS);
          far = g;
        }
        v.subVectors(HD, A).normalize();
        const a = (L1 * L1 - L2 * L2 + far * far) / (2 * far),
          h = sqrt(max(0, L1 * L1 - a * a));
        const wide = 4 * hg * g;
        w.set(s * (1 - 0.9 * wide), 0.1, -0.35 - 0.8 * wide).transformDirection(MB);
        w.addScaledVector(v, -w.dot(v)).normalize();
        E.copy(A).addScaledVector(v, a).addScaledVector(w, h);
        X.crossVectors(v, w).multiplyScalar(-1);
        const nrm = X.clone();
        basis(parts[0], A, D.clone().subVectors(E, A), nrm);
        basis(parts[1], E, v.clone().subVectors(HD, E), nrm);
        basis(parts[2], HD, D, nrm);
        basis(parts[3], B, D, nrm);
        if (free) {
          if (free.twirl !== undefined) {
            D.set(cos(free.twirl), sin(free.twirl), mix(0.2, -0.9 * sin(free.twirl), free.k)).normalize();
            basis(parts[3], v.copy(HD).addScaledVector(D, LS), D, nrm.set(0, 0, 1));
            parts[2].quaternion.copy(parts[3].quaternion);
          } else if (free.slip !== undefined) {
            const f = free.flat;
            D.set(cos(free.th), sin(free.th), -0.9 * sin(free.th)).normalize();
            if (f > 0) {
              D.lerp(w.set(...free.end), f);
              if (D.lengthSq() < 1e-3) D.set(0.3, 0.1, 1);
              D.normalize();
            }
            B.set(...free.c).addScaledVector(D, LS * 0.5);
            const off = 1 - ease(free.slip / 0.2);
            if (off > 0)
              B.addScaledVector(
                v
                  .copy(HD)
                  .sub(w.set(...SLIP))
                  .addScaledVector(
                    GAP.set(cos(SLIPTH), sin(SLIPTH), -0.9 * sin(SLIPTH))
                      .normalize()
                      .multiplyScalar(LS * 0.5)
                      .sub(w.set(0.83, 0.27, -0.24)),
                    1,
                  ),
                off,
              );
            B.y = max(B.y, BALL, 0.16 + D.y * (LS + 0.6));
            basis(parts[3], B, D, nrm.set(0.1 * f, 0.2 * f, 1));
          } else if (free.root) {
            D.set(free.dx, free.dy, free.dz);
            if (D.lengthSq() < 1e-3) D.set(1, 0, 0);
            D.normalize();
            B.set(free.x, free.y, free.z);
            B.y = max(B.y, BALL, 0.16 + D.y * (LS + 0.6));
            basis(parts[3], B, D, nrm.set(0.1, 0.2, 1));
          } else {
            D.set(cos(free.th), sin(free.th), 0).transformDirection(MB);
            B.set(free.x, free.y, free.z).applyMatrix4(MB);
            basis(parts[3], B, D, nrm.set(0, 0, 1));
          }
        }
        if (lost < 0 && !parts[3].userData.off) toSkin(parts[3].position, BALL);
      }
      if (lost >= 0) looseArm(i, lost, ease(lost / 0.12));
    }
    if (gone) shatter(burst);
    J.toy.visible = !!P.toy;
    if (P.toy) {
      const o = P.toy;
      J.toy.position.set(o.x, 0, 0);
      v.set(0, o.y, o.z - P.z).sub(w.set(0, 0, 0));
      v.applyMatrix4(MB);
      J.toy.position.set(v.x, v.y, v.z);
      J.toy.rotation.set(o.rx, 0, o.rz);
      w.set(0, TOY - FEET, 0)
        .applyEuler(J.toy.rotation)
        .add(J.toy.position);
      toSkin(w, TOY);
    }
    // Nuts. Those on their way to his hood fly in the world, not with him; when they are home on the skin they are loose again.
    NUTFALL.forEach((N, i) => {
      const a = P.fly[i],
        n = nuts[i];
      if (!(a < N.at + TOK)) return;
      const spot = A.set(...N.on)
          .applyMatrix4(J.visor.matrix)
          .applyMatrix4(body.matrix)
          .applyMatrix4(all.matrix),
        d = a - N.at;
      if (d < 0) {
        const s = a / N.at,
          y0 = SKIN - 0.6,
          y1 = HOODTOP,
          v0 = (y1 - y0 + (GRAV * N.at * N.at) / 2) / N.at,
          near = ease((s - 0.7) / 0.3);
        B.set(mix(N.by[0], N.on[0], s), y0 + v0 * a - (GRAV * a * a) / 2, mix(N.by[1], N.on[2], s));
        D.set(N.on[0], y1, N.on[2]);
        B.addScaledVector(D.subVectors(spot, D), near);
        B.applyMatrix4(MI);
        n.x = B.x;
        n.y = B.y - SKIN;
        n.z = B.z;
      } else {
        const s = d / TOK;
        B.copy(spot).applyMatrix4(MI);
        n.x = mix(B.x, N.rest[0], s);
        n.z = mix(B.z, N.rest[1], s);
        n.y = mix(B.y - SKIN, 0, s) + (GRAV * TOK * TOK * s * (1 - s)) / 2;
      }
      n.v = d > 0 ? -4 : 0;
      n.vx = n.vz = 0;
      n.s = 7;
      n.r = a * (d < 0 ? 13 : 9);
      n.a = a * 2;
    });
    me.nuts.visible = !!P.nuts;
    nuts.forEach((n, i) => {
      if (gone) {
        const [ny, k] = bounce(burst, SKIN + 0.6, 9 + i * 2, 0.0, 0.5),
          s = 1 - (1 - min(1, k)) ** 1.5;
        const roll = n.r * (1 - k) + 2 * TAU * k;
        e.set(roll, n.a, 0);
        M.makeRotationFromEuler(e);
        M.setPosition(
          mix(n.x, [-2.4, 2.1, 0.7][i], s),
          ny - SKIN + 0.22 * abs(sin(roll)) + 0.18 * max(0, -cos(roll)) + 0.01,
          mix(n.z, [4.0, 3.6, 4.7][i], s),
        );
      } else {
        e.set(n.r, n.a, 0);
        M.makeRotationFromEuler(e);
        M.setPosition(n.x, n.y + 0.02 + 0.12 * abs(sin(n.r)), n.z);
      }
      me.nuts.setMatrixAt(i, M);
    });
    me.nuts.instanceMatrix.needsUpdate = true;
    ripple();
    live.dizzy = P.dizzy;
    const F = P.F,
      face = me.face;
    if (face) {
      face.express(F.mood, F.k ?? 1);
      face.look(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
      face.brow = F.brow;
      face.glow = min(1, F.glow);
      face.flash = clamp01(S.flash ?? 0);
      face.reduce = !!S.reduce;
    }
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }
  const O = [0, 0, 0],
    HOODTOP = 5.4;
  function shatter(u) {
    toss('low', u, PIVOT, PIVOT, { to: [0.2, -1.1], up: 3, axis: [0, 0, 1], turns: 0, rest: [0.0, 0.5, 0.04] });
    toss('front', u, PIVOT, PIVOT, {
      to: [-0.35, 1.7],
      up: 6.5,
      axis: [1, 0, 0],
      turns: -1,
      rest: [-0.34, 0.25, 0.05],
      e: 0.3,
    });
    toss('back', u, PIVOT, PIVOT, {
      to: [-2.7, -2.5],
      up: 9.5,
      axis: [1, 0, 0.3],
      turns: -1,
      rest: [PI / 2, 0.5, 0],
      e: 0.35,
    });
    toss('visor', u, PIVOT, [0, SHOULDER[1], 0], {
      to: [-3.5, 2.3],
      up: 10,
      axis: [0, 0, 1],
      turns: 2,
      rest: [0, 0.9, 0],
      first: true,
    });
    toss('treadL', u, O, [TREAD, 0, 0], {
      to: [3.3, -2.6],
      up: 5,
      axis: [0, 0, 1],
      turns: 0,
      rest: [0, 0.9, 0],
      e: 0.35,
    });
    toss('treadR', u, O, [-TREAD, 0, 0], {
      to: [-3.4, -0.1],
      up: 6,
      axis: [0, 0, 1],
      turns: 1,
      rest: [0, -0.5, PI / 2],
      e: 0.3,
    });
    for (const n of ['L', 'R']) me.belts[n].roll(rolled + 9 * (1 - exp(-u * 1.6)));
    for (const n of ['L', 'R']) {
      const a = (rolled + 9 * (1 - exp(-u * 1.6))) / WR;
      for (let j = 0; j < 3; j++) J[`wheel${n}${j}`].rotation.x = a;
      J['rod' + n].position.set((n === 'L' ? 1 : -1) * 0.2, HUB - sin(a) * CRANK, cos(a) * CRANK);
    }
    // The head hoop comes down on its edge and spins like a coin, lower and faster, until it hums flat.
    const [y, k] = bounce(u, SKIN, 8, 0.32, 0.3),
      s = 1 - (1 - min(1, u / 1.5)) ** 2,
      left = clamp01((2.35 - u) / 1.5),
      tilt = 1.15 * ease(u / 0.5) * left ** 0.7,
      spin = u < 0.5 ? u * 4 : 2 + 5 * (u - 0.5) + 9 * max(0, u - 0.8) ** 2 * (u < 2.35 ? 1 : 0),
      o = J.hoop;
    q.setFromAxisAngle(v.set(cos(spin), 0, sin(spin)), tilt);
    o.quaternion.copy(q);
    o.position.set(3.9 * s, max(y, -under('hoop', q)), 1.7 * s).sub(w.set(...PIVOT));
    void k;
  }
  const RP = me.rings.geometry.attributes.position;
  function ripple() {
    const l = P.rings.filter(([u]) => u > 0 && u < 1).slice(-RINGS);
    me.rings.visible = l.length > 0;
    if (!l.length) return;
    for (let r = 0; r < RINGS; r++) {
      const [u, k] = l[r] ?? [1, 0],
        R = 2.35 + (3.4 + 1.4 * min(1.3, k)) * (1 - (1 - u) ** 1.7),
        wide = 0.36 * k * (1 - u) ** 0.8 * min(1, u * 9);
      for (let j = 0; j <= RSEG; j++) {
        const a = (j / RSEG) * TAU,
          dry = max(
            0,
            min(1, 1.25 + 0.8 * sin(a * 3 + r * 2.1) * sin(a * 7 + r) - 1.1 * u * (0.6 + 0.5 * sin(a * 5 + r * 1.7))),
          ),
          b = wide * dry,
          i = (r * (RSEG + 1) + j) * 3,
          c = cos(a),
          s = sin(a);
        RP.setXYZ(i, P.x + s * (R - b), 0.02, P.z + c * (R - b));
        RP.setXYZ(i + 1, P.x + s * (R - b * 0.3), 0.02 + b * 0.35, P.z + c * (R - b * 0.3));
        RP.setXYZ(i + 2, P.x + s * (R + b * 0.5), 0.02, P.z + c * (R + b * 0.5));
      }
    }
    RP.needsUpdate = true;
  }

  const sound = (x, d) => (x === undefined || Number.isFinite(x) ? x : d);
  // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows (gravitydrop/seam.js): first the weight, a moment later boots and hands (names that end in a figure).
  let downed = false;
  const LIMB = /\d$/,
    seam = makeSeam(me, 'body>tread* body>upper*>fore*>hand*>stick*');
  function pose(s) {
    // A bad number never gets in: springs, skin and treads would keep it for good.
    if (
      sound(s.p, null) === null ||
      sound(s.time, null) === null ||
      sound(s.move, null) === null ||
      sound(s.flash, null) === null ||
      sound(s.yaw, null) === null
    )
      s = {
        ...s,
        p: sound(s.p, 0),
        time: sound(s.time, max(0, wasT)),
        move: sound(s.move, 0),
        flash: sound(s.flash, 0),
        yaw: sound(s.yaw, 0),
      };
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle', mode = '', extra } = s,
      id = `${k}/${mode}/${extra?.act ?? ''}/${k === 'idle' ? ((s.move ?? 0) > 0.01 ? 'walk' : extra?.calm ? 'calm' : '') : ''}`,
      before = P;
    if (id !== wasK || t < wasT) calmAt = t;
    aim(s);
    {
      const i = lame();
      if ((i === 0 || i === 1) && k !== 'act' && k !== 'die') {
        P.rz += side[i] * 0.09;
        P.vis += 0.12;
      }
    } // the arm he has left weighs him down
    if (id !== wasK || t < wasT) {
      downed = seam.next(s, wasK, wasT);
      from =
        (downed || (k !== 'strike' && k !== 'ouch')) && t >= wasT && t - wasT < 0.12 && !(before.burst >= 0)
          ? before
          : null;
      start = t;
    }
    wasK = id;
    wasT = t;
    const left = from ? (downed ? seam.k(t) : 1 - ease((t - start) / 0.14)) : 0,
      lag = from && downed ? seam.lag(t) : left;
    if (left > 0)
      for (const n in P)
        if (typeof P[n] === 'number' && !['t', 'u', 'calm', 'burst', 'arms', 'nuts', 'dizzy'].includes(n))
          P[n] = mix(
            P[n],
            (n === 'yaw' ? from.yaw - TAU * Math.round((from.yaw - P.yaw) / TAU) : from[n]) ?? P[n],
            LIMB.test(n) ? lag : left,
          );
    seam.free();
    apply();
    seam.mend(S.time ?? 0);
  }

  // ---- time passes
  const emit = (n, o) => me.fx?.emit(n, o),
    at = V(),
    where = (n, p = [0, 0, 0]) => {
      const o = J[n];
      o.updateWorldMatrix(true, false);
      at.set(...p).applyMatrix4(o.matrixWorld);
      return { x: at.x, y: at.y, z: at.z };
    };
  const dust = (x, z, n) => {
    me.root.updateWorldMatrix(true, false);
    at.set(x, 0.07, z).applyMatrix4(me.root.matrixWorld);
    emit('puff', { x: at.x, y: at.y, z: at.z, n, r: 0.15, speed: 0.8 });
  };
  const low = (i) => {
    const p = where(i ? 'stickL' : 'stickR');
    p.y -= BALL * 0.8 * SCALE;
    p.z += BALL * 0.3 * SCALE;
    return p;
  };
  const CUE = {
    tick() {
      G.vis.v += 4;
      keyBy++;
      emit('clink', { ...where('stickL', [0, 0.1 - BALL, 0]), dir: [0, 0.3, 1], r: 0.2 });
    },
    clang() {
      if (J.stickR.userData.off) return;
      emit('clink', { on: J.hoop, x: -2.0, y: 0.2, z: 0.4, dir: [-0.4, 0.6, 0.6], r: 0.42 });
      G.rim.v += 5;
      G.visz.v += 3;
      G.vis.v -= 5;
      keyBy += 3;
    },
    clack() {
      G.vis.v -= 3;
      G.visz.v += 1.2;
    },
    soft() {
      G.visz.v += 0.8;
    },
    boom() {
      hit(lame() < 0 ? 0 : side[1 - lame()] * 1.1, 0.3, 30, 1.0);
      emit('slam', { on: J.all, x: 0, y: 0, z: 0, r: lame() < 0 ? 2.2 : 1.9, cracks: true });
      for (const n of nuts) {
        n.v = 13;
        n.y = 0.1;
        n.s = 14;
      }
    },
    thud() {
      emit('slam', { on: J.all, x: 0, y: 0, z: 0, r: lame() < 0 ? 1.9 : 1.4, star: false });
      G.vis.v += 8;
      G.visz.v += 2;
    },
    start() {
      G.vis.v += 5;
      G.visz.v += 1.5;
    },
    drop() {
      G.vis.v += 3;
      const p = where('stickL', [0, 0, 0]);
      emit('puff', { ...p, y: 0.03, n: 4, r: 0.13, speed: 0.8 });
    },
    plop() {
      emit('slam', { on: J.all, x: 0, y: 0, z: 0, r: 0.9, cracks: false, star: false });
      G.vis.v += 5;
    },
    knock() {
      const o = lame() === 0 ? 1 : 0;
      emit('clink', { ...low(o), dir: [0, 0.7, 0.6], r: 0.17 });
      G.vis.v += 5;
      G.visz.v -= side[o] * 2;
    },
    bonk() {
      emit('clink', { ...low(1), dir: [0, 0.9, 0.5], r: 0.5 });
      G.vis.v += 9;
      G.visz.v -= 4;
      G.y.v -= 3;
      keyBy += 3;
    },
    whoosh() {
      emit('slash', {
        on: J.all,
        at: [0, 3.9, 0],
        axis: [0, 1, 0],
        dir: [-0.2, 0, 1],
        r: 2.0,
        sweep: -2.6,
        wide: 0.12,
        life: 0.34,
        color: 'cream',
      });
    },
    skid() {
      emit('puff', { on: J.all, x: 0, y: 0.04, z: 0, n: 8, r: 0.16, speed: 1.6 });
    },
    thud2() {
      emit('puff', { on: J.all, x: side[lame() ? 1 : 0] * TREAD, y: 0.04, z: 0, n: 7, r: 0.16, speed: 1.3 });
      G.vis.v += 5;
      G.visz.v += 2;
      G.rim.v += 2;
    },
    tok0() {
      G.vis.v += 6;
      G.visz.v += 2.5;
      emit('clink', { ...where('visor', NUTFALL[0].on), dir: [0, 1, 0.3], r: 0.2 });
    },
    tok1() {
      G.vis.v += 5;
      G.visz.v -= 2.5;
      emit('clink', { ...where('visor', NUTFALL[1].on), dir: [0, 1, 0.3], r: 0.17 });
    },
    grip() {
      G.visz.v += 0.8;
      emit('clink', { ...where('handL'), dir: [0.5, 0.6, 0.6], r: 0.12 });
    },
    jig() {
      nuts.forEach((n, i) => {
        if (n.y < 0.3) {
          n.v = 2.2 + 3 * P.F.glow + 0.8 * sin(++seed * 2.3 + i);
          n.y = max(n.y, 0.05);
          n.s = 9;
        }
      });
      G.vis.v += 1.5;
    },
    creak() {
      emit('sparks', { on: J.tuner, x: 0, y: 0.1, z: 0, n: 4, speed: 1.6, life: 0.3 });
      G.rim.v += 0.6;
    },
    tss() {
      emit('clink', {
        ...where('visor', [lame() === 1 ? -1.6 : 1.6, 0.45, 2.75]),
        dir: [lame() === 1 ? -0.3 : 0.3, 0.8, 0.5],
        r: 0.34,
      });
      G.vis.v += 6;
      G.visz.v += 4;
    },
    dong() {
      G.rim.v += 4;
      G.visz.v += 3;
      for (let i = 0; i < N * N; i++) if (IN[i]) W[i] += 5;
    },
    click() {
      keyBy++;
      G.vis.v += 3;
    },
    pop0() {
      emit('clink', { on: J.body, at: [-2.6, 1.3, 0], dir: [-1, 0.4, 0.5], r: 0.45 });
      G.visz.v -= 3;
    },
    pop1() {
      emit('sparks', { on: J.body, at: [2.6, 1.3, 0], dir: [1, 0.6, 0.3], n: 16, speed: 4 });
      emit('puff', { on: J.body, at: [2.6, 1.3, 0], kind: 'steam', n: 4, r: 0.16 });
    },
    drop0() {
      dust(-4.2, 0.4, 5);
    },
    slap0() {
      dust(-5.8, 2.6, 3);
    },
    drop1() {
      dust(4.0, -0.75, 5);
    },
    slap1() {
      dust(5.4, 1.6, 3);
    },
    shiver() {
      nuts.forEach((n, i) => {
        if (n.y < 0.2) {
          n.v = 1.7 + 0.5 * sin(++seed * 2.3 + i);
          n.y = max(n.y, 0.05);
          n.s = 0;
        }
      });
    },
    clatter() {
      dust(3.4, 1.5, 3);
    },
    sigh() {
      for (let i = 0; i < N * N; i++) if (IN[i]) W[i] += 2.2;
      emit('puff', { ...where('hoop', [0, 0.2, 1.4]), kind: 'steam', n: 2, r: 0.11, speed: 0.4, dir: [0, 0.6, 0.6] });
    },
    boing() {
      hit(0, 0.55, 26, 0.7);
      G.rim.v += 1.5;
      G.visz.v += 0.5 * sign(sin(++seed));
      emit('puff', { on: J.all, x: 0, y: 0.05, z: 0, n: 3, r: 0.12, speed: 1.6 });
    },
    burst() {
      emit('blast', { ...where('body', [0, 1.2, 0]), r: 1.15, colors: ['red', 'red', 'brass', 'steel', 'blue'] });
    },
  };
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    place = V(),
    placeWas = V();
  let seen = 0;
  function tick(dt, camera) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        go = P.calm;
      // How the drum is thrown about tells everything loose which way to lag.
      top.set(0, 2, 0).applyMatrix4(J.body.matrix).applyMatrix4(J.all.matrix);
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        v.copy(top).sub(was).divideScalar(dt);
        acc
          .copy(v)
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
      // Treads turn as far as he really goes; on the bench he walks at his own speed.
      place.copy(me.root.position).divideScalar(size);
      const step = v.copy(place).sub(placeWas),
        way = me.root.rotation.y,
        ahead = step.x * sin(way) + step.z * cos(way),
        real = hypot(step.x, step.z);
      placeWas.copy(place);
      if (S.phase !== 'die') rolled += real > 1e-4 && real < 2 ? ahead : (S.move ?? 0) * WALK * dt;
      // What happened since the last call.
      if (P.id === lastId && P.u > lastU && P.u - lastU < 0.3) {
        for (const [x, name] of P.cue) if (x > lastU && x <= P.u) CUE[name]?.();
        for (const [x, h, k, last_, sx] of P.hits)
          if (x > lastU && x <= P.u) {
            for (const i of h === 2 ? [0, 1] : [h])
              if (k > 0) hit(h < 2 && sx ? sx : side[i] * 0.62, 0.28, 24 * k * go);
            if (P.id === 'solo' && (h === 2 || last_ === 2))
              emit('slam', { on: J.all, x: 0, y: 0, z: 0, r: 2.8, cracks: false, star: false });
            if (P.id !== 'cough' && k > 0.35 && (h !== 0 || x % 0.2 < 0.12))
              for (const i of h === 2 ? [0, 1] : [h])
                emit('slash', {
                  on: J.body,
                  at: [side[i] * 1.9 + (h < 2 && sx ? sx - side[i] * 0.62 : 0), 2.9, 0.4],
                  axis: [0, 0, -side[i]],
                  dir: [-side[i] * 0.75, 0.75, 0],
                  r: 0.62,
                  sweep: 1.0 + 0.5 * k,
                  wide: 0.07,
                  life: 0.2,
                  color: 'cream',
                });
            keyBy++;
            G.rim.v += 3 * k;
            G.visz.v += (h === 2 ? 0 : side[h]) * 1.6 * k;
            G.swing[h & 1].v += 4 * k;
            if (k > 0.7 && P.id !== 'march' && P.id !== 'laugh')
              emit('puff', { on: J.all, x: (h === 2 ? 0 : side[h]) * 1.6, y: 0.04, z: 1.5, n: 2, r: 0.13, speed: 0.7 });
          }
      } else if (P.id !== lastId) for (const [x, name] of P.cue) if (x <= P.u && x > P.u - 0.05) CUE[name]?.();
      lastId = P.id;
      lastU = P.u;
      run(G.rx, dt, P.rx, -acc.z * 0.05 * go);
      run(G.rz, dt, P.rz, acc.x * 0.05 * go);
      run(G.y, dt, P.y, -acc.y * 0.06 * go);
      run(G.vis, dt, P.vis, acc.y * 0.5 * go);
      run(G.visz, dt, 0, acc.x * 0.2 * go);
      run(G.rim, dt, 0);
      G.swing.forEach((s, i) => run(s, dt, 0, -acc.z * 0.5 * go * P['h' + i]));
      if (keyBy >= 1) {
        turned += (floor(keyBy) * PI) / 4;
        keyBy = 0;
      } else keyBy += S.phase === 'idle' ? dt * 0.8 : 0;
      run(G.key, dt, turned);
      if (P.burst < 0) {
        wave(dt, P.dome);
        dance(dt);
      } else {
        press.length = 0;
        wave(dt, 0);
      }
      drape();
      const b = floor(((S.time ?? 0) + 1.7) / 3.3);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face?.blink?.();
      }
      seam.free();
      apply();
      seam.mend(S.time ?? 0);
    }
    me.face?.tick?.(dt);
  }
  pose(S);
  drape();
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 3 * z * power;
      G.rz.v -= 3 * x * power;
      G.vis.v += 4 * power;
      G.visz.v += 2 * power;
      for (let i = 0; i < N * N; i++) if (IN[i]) W[i] += 4 * power;
    },
  };
}
