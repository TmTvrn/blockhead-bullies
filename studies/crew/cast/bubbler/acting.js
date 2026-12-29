// How the bubbler moves. He breathes in, holds it as if it were his job (it is), and blows.
// aim(): state -> plain numbers (P), the bubble (B), lists of small bubbles and drops. apply(): numbers and springs -> every part, solved from
// positions: legs and arms by two bones, the hand's rod slides out when he reaches far, cheeks keep their air when they are pressed.
// tick(): springs, and the wobble of the bubble's skin, driven by how its middle really speeds up.
import * as T from 'three';
import { makeSeam } from '../gravitydrop/seam.js';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import {
  BODY,
  HOOD,
  CROWN,
  NOZZLE,
  MOUTH,
  HIP,
  ANKLE,
  THIGH,
  SHIN,
  SHOULDER,
  UPPER,
  FORE,
  ROD,
  PALM,
  CHEEK,
  SOLE,
  POST,
} from './model.js';
const { exp, floor, hypot, sqrt, round } = Math,
  U = 1 / SCALE,
  TAU = 2 * PI,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  frac = (x) => x - floor(x),
  rnd = (i, k = 0) => frac(sin(i * 127.1 + k * 311.7 + 7.7) * 43758.5453);
const STRIDE = 1.75,
  STAND = 0.56,
  WALK = 1.75 * U,
  G = 9.8 * U,
  BIG = 2.05,
  GULP = 3.72,
  TOP = BODY + HOOD + CROWN + NOZZLE + MOUTH;
// How long each piece of his acting takes, in seconds.
const D = {
  wind: 2.1,
  strike: 2.0,
  rec: 8.9,
  spitWind: 0.75,
  spit: 3.0,
  spitRec: 2.9,
  laugh: 2.1,
  panic: 1.6,
  gasp: 0.7,
  ouch: 0.45,
  stun: 2.3,
  off: 6.5,
  give: 4.6,
  help: 5.3,
  die: 3.1,
};
export const SOLES = ['footL', 'footR'];
export const CARD = {
  name: 'Bubbler',
  line: 'He holds his breath for a living, and he is very proud of his record.',
  weapon:
    'Pumps his cheeks, blows a slime bubble as big as himself out of the ring on his head and conducts it onto you. Up close he bows and pops a row of small ones at you.',
  tool: 'Punch the collar under the brass ring: it unscrews and rolls away, and all he can do is pfft. Then a cheek slips off its flange.',
  helps: 'Blows gentle bubbles that lift plants up to a high shelf in the sun.',
  size: [1.55, 4.3, 12.8],
};
export const REEL = {
  'Big one!': [
    ['notice', 0.5],
    ['wind', D.wind],
    ['strike', D.strike],
    ['recover', D.rec],
  ],
  'Pop pop pop': [
    ['wind', D.spitWind, { mode: 'spit' }],
    ['strike', D.spit, { mode: 'spit' }],
    ['recover', D.spitRec, { mode: 'spit' }],
  ],
  Walk: [['idle', 2.4, { move: 1 }]],
  Fidget: [['idle', 9, { calm: true }]],
  Laugh: [['laugh', D.laugh]],
  Gasp: [['gasp', D.gasp]],
  Panic: [['panic', D.panic]],
  Punched: [['ouch', D.ouch, { hit: 1 }]],
  Dizzy: [['stun', D.stun, { hit: 1 }]],
  Disarmed: [['act', D.off, { hit: 1, extra: { act: 'disarmed' } }]],
  Surrender: [['act', D.give, { extra: { act: 'surrender' } }]],
  Helps: [
    ['act', D.help, { extra: { act: 'helps' } }],
    ['act', D.help, { extra: { act: 'helps' } }],
  ],
  'Knocked out': [['die', D.die]],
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
// Something thrown: how high it is and how much of its way it has gone after `t` seconds. It bounces off `floor`, slides and stops.
function thrown(t, y, vy, floor, bounce = 0.36) {
  let way = 0,
    k = 1,
    left = t;
  for (let i = 0; i < 5; i++) {
    const T0 = (vy + sqrt(max(0, vy * vy + 2 * G * (y - floor)))) / G;
    if (left < T0) return [y + vy * left - (G / 2) * left * left, way + k * left, i];
    left -= T0;
    way += k * T0;
    vy = (G * T0 - vy) * bounce;
    y = floor;
    k *= 0.6;
    if (vy < 2.2) break;
  }
  return [floor, way + (k * (1 - exp(-4 * left))) / 4, 9];
}
// Where slime sticks to him: part, place on its skin, width, and how that skin leans (about x, about z).
const SPOTS = [
  ['crown', -0.55, 0.3, 1.0, 0.27, -0.62, 0],
  ['crown', 0.74, 0.31, 1.0, 0.2, -0.62, 0],
  ['crown', 1.29, 0.31, 0.3, 0.24, 0, 0.97],
  ['hood', 1.42, 1.82, 1.03, 0.2, 0, 0],
  ['hood', -1.34, 1.84, 1.1, 0.24, 0, 0],
  ['hood', -1.64, 1.82, 0.45, 0.2, 0, 0],
  ['hood', 0.3, 2.1, 1.5, 0.12, 0, 0],
  ['body', 0.95, 0.52, 1.24, 0.16, 0, 0],
];

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0, steam: 0, leak: 0 }),
    F0 = { mood: 'idle', k: 1, look: 0, up: 0, brow: 0, glow: 0 },
    names = Object.keys(J).filter((n) => !['all', 'slime', 'box', 'post'].includes(n) && !n.startsWith('spare'));
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    lift: 0,
    sit: 0,
    s1: 0,
    s2: 0,
    c0: 0,
    c1: 0,
    q0: 0,
    q1: 0,
    g0: 0,
    g1: 0,
    spin: 0,
    rise: 0,
    tip: 0,
    shake: 0,
    light: 0,
    goo: 0.16,
    dome: 1,
    nod: 0,
    flip: 0,
    elbow: 0,
    wing: 0,
    coat: 0,
    wet: 0,
    puff: 0,
    ...Object.fromEntries(
      [0, 1].flatMap((i) =>
        [
          ['fx', sides[i] * 0.92],
          ['fy', 0],
          ['fz', 0],
          ['fp', 0],
          ['fw', sides[i] * 0.14],
          ['fr', 0],
          ['hx', 2.55],
          ['hy', -0.34],
          ['hz', 0.72],
          ['ax', -0.1],
          ['ay', -0.35],
          ['az', 0.9],
          ['bx', -1],
          ['by', 0],
          ['bz', 0],
          ['cu', 0.95],
          ['sp', 0],
        ].map(([k, v]) => [k + i, v]),
      ),
    ),
  });
  let P = fresh(),
    B = null,
    dots = [],
    blobs = [],
    off = NONE,
    box = null,
    burst = -1,
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    wasP = 0,
    S = { time: 0, phase: 'idle', p: 0 },
    speed = null,
    winks = 0,
    cueKey = '',
    cueAt = 0,
    rested = 0,
    resting = false,
    wasIdle = -9,
    lost = null;
  const N = {
      rx: spring(9, 0.24, 0.3, 0.25),
      rz: spring(9, 0.24, 0.3, 0.25),
      y: spring(17, 0.3, 0.2, 0.12),
      s1: spring(23, 0.2, 0.45, 0.22),
      s2: spring(28, 0.17, 0.55, 0.16),
      c0: spring(20, 0.13, 0.5, 0.5),
      c1: spring(18, 0.13, 0.5, 0.5),
      g0: spring(15, 0.14, 0.4, 0.5),
      g1: spring(14, 0.14, 0.4, 0.5),
      goo: spring(17, 0.1, 0.6, 0.4),
      tip: spring(31, 0.13, 0.6, 0.14),
      hx0: spring(15, 0.3, 0.2, 0.4),
      hy0: spring(15, 0.3, 0.2, 0.4),
      hx1: spring(14, 0.3, 0.2, 0.4),
      hy1: spring(14, 0.3, 0.2, 0.4),
      hz0: spring(15, 0.3, 0.2, 0.4),
      hz1: spring(14, 0.3, 0.2, 0.4),
    },
    W = {
      a: spring(10.5, 0.085, 0, 0.24),
      b: spring(12, 0.07, 0, 0.2),
      c: spring(8.5, 0.09, 0, 0.34),
      s: spring(8.1, 0.09, 0, 0.34),
      e: spring(16, 0.08, 0, 0.16),
    };

  // ---- words for the poses. i = 0 his right, 1 his left; x is always outwards.
  const put = (i, x, z, y = 0, pitch = 0, yaw = 0.14, roll = 0) => {
    P['fx' + i] = sides[i] * (0.92 + x);
    P['fy' + i] = max(0, y);
    P['fz' + i] = z;
    P['fp' + i] = pitch;
    P['fw' + i] = sides[i] * yaw;
    P['fr' + i] = sides[i] * roll;
  };
  const KEY = ['hx', 'hy', 'hz', 'ax', 'ay', 'az', 'bx', 'by', 'bz', 'cu', 'sp'],
    hand = (i, w, [x, y, z], [a, b, c], [d, e, f], curl = 0.3, spread = 0) => {
      const v = [x, y, z, a, b, c, d, e, f, curl, spread];
      KEY.forEach((k, j) => {
        P[k + i] = mix(P[k + i], v[j], w);
      });
    },
    both = (w, ...v) => {
      hand(0, w, ...v);
      hand(1, w, ...v);
    };
  const cheeks = (a, b = a) => {
      P.c0 = a;
      P.c1 = b;
    },
    tw = (u, a, b) => ease((u - a) / (b - a));
  const dot = (x, y, z, r, on = null) => {
      if (r > 0.012 && dots.length < 24) dots.push([x, y, z, r, on]);
    },
    blob = (x, y, z, sx, sy = sx, sz = sx, on = null) => {
      if (sx > 0.01 && blobs.length < 46) blobs.push([x, y, z, sx, sy, sz, on]);
    };
  // A foot that goes from place to place: [from, to, x, z] in seconds and units; it lifts while it goes.
  const step = (i, u, x, z, list, up = 0.3, pitch = 0, yaw = 0.14) => {
    let y = 0,
      p = pitch;
    for (const [a, b, X, Z] of list) {
      if (u >= b) {
        x = X;
        z = Z;
      } else if (u > a) {
        const k = (u - a) / (b - a);
        x = mix(x, X, ease(k));
        z = mix(z, Z, ease(k));
        y = up * sin(PI * k);
        p += 0.35 * sin(PI * 2 * k) * up;
        break;
      } else break;
    }
    put(i, x * sides[i], z, y, p, yaw);
  };
  // A burst: drops fly out from the skin, fall, and lie flat for a while.
  const FARTHEST = 7.4;
  function splash(u, x, y, z, r, n = 24, gone = 2.6, wide = 1) {
    if (u < 0 || u > gone) return;
    for (let i = 0; i < n; i++) {
      const h = 1 - (2 * (i + 0.5)) / n,
        k = sqrt(1 - h * h),
        a = i * 2.4,
        v = 2.6 + 3.6 * rnd(i),
        px = x + cos(a) * k * r,
        py = max(0.1, y + h * r),
        pz = z + sin(a) * k * r,
        vy = h * v + 3.4,
        size = (0.07 + 0.12 * rnd(i, 2)) * (r / 2.4) ** 0.5,
        land = (vy + sqrt(vy * vy + 2 * G * py)) / G,
        t = min(u, land),
        far = hypot(x, z) < 1 ? min(v, (FARTHEST / k - r) / land) : v * wide,
        X = px + cos(a) * k * far * t,
        Z = pz + sin(a) * k * far * t,
        end = 1 - ease((u - gone + 0.7) / 0.7);
      if (u < land) {
        const f = min(1.9, 1 + abs(vy - G * u) * 0.05);
        blob(X, py + vy * u - (G / 2) * u * u, Z, size / sqrt(f), size * f, size / sqrt(f));
      } else {
        const w = 1 + 1.1 * ease((u - land) / 0.12);
        blob(X, 0.0, Z, size * w * end, size * 0.17 * end, size * w * end);
      }
    }
  }
  // A single tiny one that comes out of his ring. k 0..1: out, up, over the edge and down onto his own nose, where it goes `pop`.
  const hiccup = (k, r = 0.2) => {
    if (k > 0 && k < 1)
      dot(
        0.22 * sin(k * 5),
        1.42 + 0.95 * sin(PI * min(1, k * 1.25)) - 2.05 * max(0, k - 0.35) ** 1.5 * 2,
        1.98 * ease((k - 0.3) / 0.7),
        r * ease(k * 5),
        'crown',
      );
  };

  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * WALK,
      a = min(0.86, (v * STAND) / STRIDE / 2),
      up = min(1, m * 1.4),
      q = (t * STRIDE - STAND / 2) * TAU;
    for (let i = 0; i < 2; i++) {
      const u = frac(t * STRIDE + i / 2);
      if (u < STAND) put(i, -0.1, a * (1 - (2 * u) / STAND));
      else {
        const s = (u - STAND) / (1 - STAND);
        put(i, -0.1 + 0.12 * sin(PI * s), -a * cos(PI * s), 0.42 * up * sin(PI * s), 0.5 * up * sin(TAU * s));
      }
    }
    // A waddle; the arms swing against the feet.
    P.x = -0.26 * up * cos(q);
    P.rz = 0.13 * up * cos(q - 0.3);
    P.ry = 0.14 * up * sin(q);
    P.y += -0.08 * up + 0.13 * up * abs(cos(q));
    P.rx = 0.1 * up;
    P.s1 = 0.1 * up * (0.5 + 0.5 * cos(2 * q + 0.8));
    P.s2 = 0.05 * up * (0.5 + 0.5 * cos(2 * q));
    for (let i = 0; i < 2; i++)
      hand(i, up, [2.55, -0.3, 0.45 + sides[i] * 0.75 * sin(q)], [0.1, -0.5, 0.8], [-1, 0, 0.1], 1.0);
    P.wing = up;
    P.goo = 0.16 + 0.22 * max(0, cos(2 * q));
  }

  function aim({
    time: t = 0,
    phase: k = 'idle',
    p = 0,
    move: m = 0,
    flash = 0,
    mode = '',
    reduce = false,
    extra = NONE,
  }) {
    P = fresh();
    extra = extra ?? NONE;
    B = null;
    dots = [];
    blobs = [];
    off = NONE;
    box = null;
    burst = -1;
    P.dizzy = P.steam = P.leak = 0;
    P.calm = reduce ? 0.35 : 1;
    P.t = t;
    const F = { ...F0 },
      c = P.calm;
    p = clamp01(p);
    const b = sin(1.9 * t);
    P.y = -0.05 + 0.03 * b * c;
    P.s1 = (0.035 + 0.035 * b) * c;
    P.s2 = 0.02 + 0.02 * sin(1.9 * t - 0.6);
    P.rz = 0.03 * sin(1.1 * t) * c;
    P.x = -0.08 * sin(1.1 * t) * c;
    P.hy0 += 0.05 * b;
    P.hy1 += 0.05 * b;
    walk(t, k === 'idle' || k === 'wind' ? m : 0);
    const spit = mode === 'spit';
    if (k === 'idle') {
      if (extra.calm && m < 0.01) fidget(t - rested, F);
      if (flash > 0.42) F.mood = 'stun';
      P.rx -= 0.2 * clamp01(flash);
    } else if (k === 'notice') {
      const u = p * 0.5,
        j = beat(u, 0, 0.12, 0.2, 0.42);
      P.s1 = 0.3 * j;
      P.s2 = 0.18 * j;
      P.y += 0.2 * j;
      both(j, [2.4, 0.2, 1.0], [0.3, 0.6, 0.6], [-0.2, 0.2, 1], 0.1, 0.3);
      F.mood = u < 0.26 ? 'shock' : 'angry';
    } else if (k === 'wind') spit ? load(p * D.spitWind, F) : (blow(p * D.wind, F, t), fist(p * D.wind));
    else if (k === 'strike')
      spit ? pops(p * D.spit, F) : ringless() ? pfft(p * D.strike, F, t) : conduct(p * D.strike, F, t);
    else if (k === 'recover')
      spit ? empty(p * D.spitRec, F) : ringless() ? pfft(D.strike + p * D.rec, F, t) : home(p * D.rec, F, t);
    else if (k === 'laugh') laugh(p * D.laugh, F);
    else if (k === 'panic') panic(p * D.panic, F, t);
    else if (k === 'gasp') gasp(p * D.gasp, F);
    else if (k === 'ouch') ouch(p, F, extra.from || 0);
    else if (k === 'stun') dizzy(p * D.stun, F, t);
    else if (k === 'act' && extra.act === 'disarmed') disarmed(p * D.off, F, t);
    else if (k === 'act' && extra.act === 'surrender') surrender(p * D.give, F, t);
    else if (k === 'act' && extra.act === 'helps') helps(p * D.help, F, t);
    else if (k === 'die') die(p * D.die, F, t);
    else if (k === 'sleep') {
      const w = 0.5 + 0.5 * sin(t * 1.5);
      F.mood = 'sleepy';
      P.y = -0.3;
      P.rx = 0.1;
      cheeks(0.8 * w - 0.3);
      P.s1 = 0.15 * w;
      B = { up: 1, r: 0.25 + 0.4 * w, d: 0.3 + 0.36 * w, re: 0.5 };
    }
    P.F = F;
    P.dots = dots.length;
    P.blobs = blobs.length;
  }

  // ---- "Big one!" Breathe in, hold, two blows with both hands on the cheeks, and off it goes.
  // A quick one, hands off and a fresh breath, then one from the knees. From the breath to the hit it takes 3.55 s, he allows no more than 3.6.
  // His right hand is always a little ahead of the left.
  const BLOWS = [0.62, 1.26],
    PRESS = [
      [0.1, 0.15, 0.32],
      [0.16, 0.36, 0.6],
    ],
    DEEP = [0.6, 1],
    SIP = [0.9, 1.1, 1.15, 1.3],
    FREE = [1.72, 2.06],
    LAG = [0, 0.05];
  function blow(u, F, t) {
    const at = (u) => BLOWS.map((a, i) => beat(u, a, a + PRESS[i][0], a + PRESS[i][1], a + PRESS[i][2]) * DEEP[i]),
      each = LAG.map((l) => max(...at(u - l))),
      k = at(u - 0.02),
      push = max(...k),
      deep = k[1],
      sip = beat(u, ...SIP),
      refill = tw(u, SIP[0] + 0.08, SIP[2] + 0.04);
    const inn = tw(u, 0.03, 0.48) ** 1.2,
      tense = clamp01((u - 0.44) / 0.2),
      swell = (i) => tw(u, BLOWS[i] + 0.03, BLOWS[i] + (i ? 0.36 : 0.2)),
      air = inn * (1 - 0.42 * swell(0) + 0.42 * refill - 0.87 * swell(1)),
      free = tw(u, ...FREE),
      hold = tw(u, 0.42, 0.5) * (1 - tw(u, 0.56, 0.64));
    P.s1 = 0.66 * air + 0.05 * push + 0.06 * sip;
    P.s2 = 0.36 * air;
    P.y =
      0.22 * air -
      0.05 -
      0.62 * push -
      0.42 * deep -
      0.16 * tw(u, 0.48, 0.6) * (1 - tw(u, 0.62, 0.67)) +
      0.1 * sip +
      0.16 * free;
    P.rx = -0.26 * inn * (1 - tw(u, 0.48, 0.62)) + 0.09 * push + 0.13 * deep - 0.2 * sip - 0.13 * free;
    P.rz = 0.05 * (each[0] - each[1]);
    P.x = 0;
    P.ry = 0;
    cheeks(1.15 * air * tw(u, 0.3, 0.48) * (0.85 + 0.15 * push) + 0.06 * tense * sin(t * 47) * hold);
    P.q0 = 0.95 * each[0];
    P.q1 = 0.95 * each[1];
    P.shake = 0.9 * tense * hold + 0.3 * push + 0.8 * deep * tw(u, BLOWS[1] + 0.12, BLOWS[1] + 0.2);
    P.spin = -2.5 * tw(u, 0, 0.5) - 0.5 * swell(0) - swell(1);
    P.goo = mix(0.16, -0.5, beat(u, 0.05, 0.24, 0.4, 0.58)) + 0.3 * hold;
    P.dome = (1 + 0.12 * beat(u, 0, 0.07, 0.08, 0.16)) * (1 - tw(u, 0.08, 0.4));
    // Up on his toes while the air goes in, and once more as it leaves.
    const toes = max(beat(u, 0.12, 0.38, 0.45, 0.58), free, 0.45 * sip);
    for (let i = 0; i < 2; i++) put(i, 0.12, 0, 0, 0.36 * toes);
    // Arms: they shovel the air in, and then work the bellows.
    const sweep = beat(u, 0.02, 0.22, 0.36, 0.58);
    both(sweep, [2.7, 1.9 + 0.5 * tw(u, 0.14, 0.4), 0.9], [0.5, 0.8, 0.3], [-0.5, 0.2, 0.8], 0.0, 0.35);
    for (let i = 0; i < 2; i++) {
      const l = LAG[i],
        on = tw(u - l, 0.4, 0.58) * (1 - tw(u, FREE[0] + 0.04, FREE[1] - 0.04)),
        off_ = beat(u - l, 0.9, 1.06, 1.12, 1.26);
      hand(
        i,
        on,
        [grip(i) + 0.42 * off_, CHEEK[1] + HOOD + P.s1 - 0.05 + 0.3 * off_, 0.1 + 0.35 * off_],
        [0.25 * off_, 0.85, 0.5],
        [-1, 0, 0],
        0.15,
        0.25 + 0.15 * off_,
      );
    }
    both(free, [1.9, 2.2, 1.2], [0.25, 0.85, 0.35], [-0.3, 0.6, 0.6], 0.05, 0.3);
    F.mood =
      u < 0.06
        ? 'angry'
        : u < 0.4
          ? 'shock'
          : u < BLOWS[0]
            ? 'grit'
            : u < SIP[0]
              ? 'chatter'
              : u < SIP[2]
                ? 'shock'
                : u < BLOWS[1]
                  ? 'grit'
                  : u < FREE[0]
                    ? 'bellow'
                    : 'manic';
    F.up = u < 0.45 ? 0.8 : u > 1.7 ? 1 : sip > 0.3 ? 0.8 : 0.1;
    F.brow = hold ? 0.6 * sin(t * 31) : 0;
    F.glow = 0.12 * tense;
    if (u > BLOWS[0]) {
      const grow = (i) => swell(i) * (1 + 0.1 * sin((u - BLOWS[i]) * 15) * exp(-(u - BLOWS[i]) * 5) * (i ? 1.5 : 0.5)),
        r = 0.62 + 0.55 * grow(0) + (BIG - 1.17) * grow(1) - 0.05 * sip,
        first = tw(u, BLOWS[0], BLOWS[0] + 0.14);
      B = {
        up: 1,
        r: r * mix(0.7, 1, first),
        d: r * mix(0.25, 0.97, first) + 0.04 + 0.85 * free ** 1.4,
        re: 0.7,
        pinch: tw(u, FREE[0], D.wind) ** 0.8 * 0.99,
      };
    }
  }
  // Where a palm lies on a cheek: on its cap, however far that stands out.
  // Air in a cheek: the first .15 do not show, so that it lies flat in its seat until he really holds his breath.
  const FLAT = 0.06,
    air = (c) => {
      const x = max(0, c - 0.15);
      return (1.288 * x * x) / (x + 0.12);
    },
    long = (c, q) => FLAT + 1.1 * air(c) * (1 - 0.5 * q),
    grip = (i) => CHEEK[0] + long(P['c' + i], P['q' + i]) + 0.36;

  // The bubble is off. He leads it like an orchestra, with one wide sweep and one puff from below.
  const PUFFS = [0.42],
    END = [-3.7, 0, 4.1],
    DIVE = 1.05,
    HIT = 1.45,
    LEAVE = HIT + 0.2,
    HOVER = 6.3,
    HANG = TOP + 0.2 + BIG + 0.95,
    RISE = 1.0;
  // Up, out to his right side while it is still high above him, over your head, and then it drops faster and faster, goes flat on the floor and is
  // thrown back up to him. `s` counts from the start of the strike and goes on in the recovery. It never passes before his face.
  function flight(s) {
    const back = ease((s - LEAVE) / 1.25) ** 0.85,
      k = clamp01((s - DIVE) / (HIT - DIVE)),
      x = 0.3 * beat(s, 0, 0.2, 0.22, 0.45) + END[0] * tw(s, 0.2, 0.98),
      z = END[2] * (0.86 * tw(s, 0.3, 1.08) + 0.14 * k);
    let a = 0.24 * k * k,
      y = mix(
        TOP +
          0.36 +
          0.85 +
          BIG +
          0.45 * tw(s, 0, 0.4) +
          (HOVER - TOP - BIG - 1.66) * tw(s, 0.45, 1.02) +
          PUFFS.reduce((n, q) => n + 0.42 * beat(s, q, q + 0.2, q + 0.25, q + 0.7), 0),
        BIG * 1.15,
        k * k,
      );
    if (s > HIT) {
      a =
        mix(0.24, -0.62, 1 - (1 - clamp01((s - HIT) / 0.075)) ** 2) -
        0.04 * sin(clamp01((s - HIT - 0.075) / 0.125) * PI);
      y = BIG * (1 + 0.6 * a);
    }
    if (s > LEAVE) {
      const u = s - LEAVE,
        up = 1 - (1 - clamp01(u / RISE)) ** 2;
      a = mix(-0.62, 0.3, ease(u / 0.09)) * (1 - tw(u, 0.12, 0.5));
      y = mix(BIG * 0.63, HANG, up);
    }
    return { x: x * (1 - back), y, z: z * (1 - back), a };
  }
  const slap = (s) => splash(s - HIT - 0.02, END[0], 0.2, END[2], 2.0, 20, 1.5, 0.42);
  function conduct(u, F, t) {
    const { x, y, z, a: flat } = flight(u),
      thud = beat(u, HIT, HIT + 0.05, HIT + 0.08, HIT + 0.28),
      tail = 0.85 * exp(-u * 9) * cos(u * 26),
      puff = max(...PUFFS.map((a) => beat(u, a - 0.24, a - 0.06, a + 0.06, a + 0.3))),
      kick = max(...PUFFS.map((a) => beat(u, a, a + 0.07, a + 0.1, a + 0.3))),
      sway = sin(u * 7.2),
      away = tw(u, 0.84, 1.04);
    slap(u);
    // He laughs from the belly while it falls, holds his breath just before it lands, is thrown up and back by it, and only then laughs on.
    const glee = away * (1 - tw(u, HIT - 0.13, HIT - 0.07)) + tw(u, HIT + 0.24, HIT + 0.32),
      ho = (l) => abs(sin((u - l - 0.9) * 13)) * glee,
      ha = ho(0),
      after = ho(0.05);
    // It starts from where it hung on the ring, behind him, for he leaned back (and lower, if the ring is gone).
    const hung = 1 - tw(u, 0, 0.5);
    B = {
      x,
      y: y - (0.23 + (J.nozzle.userData.off ? 0.95 : 0)) * hung,
      z: z - 0.88 * hung,
      a: flat,
      r: BIG,
      d: BIG * (1 + max(0, tail) * 0.4),
      re: 0,
    };
    P.dome = 0;
    step(1, u, 0.0, 0, [
      [0.12, 0.34, 0.05, 0.85],
      [HIT + 0.01, HIT + 0.13, 0.42, 0.4],
      [HIT + 0.24, HIT + 0.38, 0.05, 0.85],
    ]);
    put(0, 0.1, -0.1, 0.26 * thud, 0.3 * thud, 0.3);
    P.goo = 0.35 * exp(-u * 5) * cos(u * 24) + 0.4 * puff + 0.3 * thud;
    P.z = 0.34 * tw(u, 0.12, 0.36) - 0.22 * kick - 0.42 * thud;
    P.y = -0.16 + 0.12 * sway * (1 - away) - 0.26 * kick - 0.3 * away + 0.44 * ha + 0.62 * thud;
    P.shake = 0.8 * thud;
    P.rx =
      -0.16 +
      0.36 * tw(u, 0.15, 0.36) * (0.35 + 0.65 * puff) * (1 - away) +
      0.14 * away -
      0.1 * kick -
      0.28 * ha -
      0.36 * thud;
    P.rz = 0.21 * sway * (1 - away) - 0.2 * thud;
    P.ry = -0.2 * sway * (1 - away) - 0.22 * tw(u, 0.3, 0.75) * (1 - 0.4 * away);
    P.x = 0.24 * sway * (1 - away) + 0.26 * thud;
    P.s1 = 0.22 * exp(-u * 3) + 0.26 * puff * (1 - kick) + 0.05 + 0.42 * ha + 0.2 * thud;
    P.s2 = 0.12 * puff + 0.14 * after;
    cheeks((0.1 + 0.9 * puff) * (1 - max(...PUFFS.map((a) => beat(u, a - 0.02, a + 0.11, a + 0.13, a + 0.34)))));
    P.spin = -4 + 0.4 * sway;
    // Baton hands: high, wide, one after the other; then the big "there!".
    for (let i = 0; i < 2; i++) {
      const a = u * 7.2 + i * 1.3;
      hand(
        i,
        1,
        [2.3 + 0.55 * cos(a), 2.15 + 0.6 * sin(a), 1.1 + 0.2 * sin(a)],
        [0.15, 0.75, 0.55],
        [-0.2, 0.75, 0.4],
        i ? 0.1 : 0.5 + 0.4 * sin(a),
        0.2,
      );
    }
    hand(
      1,
      away,
      [1.85 + 0.3 * thud, 1.15 + 0.24 * after + 0.7 * thud, 2.35 - 0.5 * thud],
      [-0.25, 0.1 + 0.5 * thud, 1],
      [-0.2, -0.95, 0.1],
      0.0,
      0.1 + 0.3 * thud,
    );
    hand(
      0,
      away,
      [1.45 + 0.9 * thud, -0.1 + 0.3 * after + 0.8 * thud, 1.45],
      [-0.3, 0.55, 0.6],
      [-1, 0, -0.2],
      1.4 - 1.2 * thud,
      0.3 * thud,
    );
    F.mood = thud > 0.25 ? 'shock' : u < 0.2 ? 'manic' : kick > 0.3 ? 'bellow' : away > 0.3 ? 'haha' : 'smug';
    F.look = max(-1, min(1, x * 1.5));
    F.up = 1 - 1.4 * away;
  }

  // Aftermath. It comes back for him.
  const CLAPS = [0.46, 0.76, 1.06],
    REC = {
      plip: 1.42,
      up: 1.62,
      go: 2.05,
      stop: 3.02,
      plop: 3.42,
      boot: 3.92,
      burst: 6.0,
      land: 6.42,
      hic: 7.0,
      pop: 7.52,
      rise: 7.6,
    },
    SIDE = 1.75,
    HIGH = 1.4;
  const drift = (u) => {
    const x =
      u < REC.stop ? SIDE * tw(u, REC.go + 0.05, REC.stop) : SIDE * (1 - tw(u, REC.plop + 0.15, REC.burst - 0.1));
    return x;
  };
  // One story in four places: on his feet, in the bubble, in the air, on his seat. Each begins in the pose in which the one before ended.
  function home(u, F, t) {
    const [at, time] =
      [
        [REC.plop, 0.16],
        [REC.burst, 0.1],
        [REC.land, 0.13],
      ].find(([a, l]) => u >= a && u < a + l) ?? [];
    if (!at) return own(u, F, t);
    const rest = P;
    P = { ...rest };
    own(at - 1e-4, { ...F }, t);
    const before = P;
    P = rest;
    dots = [];
    blobs = [];
    own(u, F, t);
    const k = 1 - ease((u - at) / time);
    for (const n of BLEND) P[n] = mix(P[n], before[n], k);
  }
  function own(u, F, t) {
    P.dome = 0;
    const c = P.calm,
      x = drift(u),
      late = (u) => SIDE * (u < REC.stop + 0.3 ? tw(u, REC.go + 0.22, REC.stop + 0.24) : 1);
    if (u < REC.plop) {
      // Dusts off his hands, chin up: three claps, now one hand on top and now the other. Job done.
      const dust = span(u, 0.22, 1.3, 0.2),
        clap = max(...CLAPS.map((a) => beat(u, a - 0.08, a, a + 0.07, a + 0.18))),
        apart = 1 - clap,
        over = CLAPS.reduce((v, a, i) => mix(v, i % 2 ? -1 : 1, tw(u, a - 0.19, a - 0.08)), 0),
        seen = tw(u, REC.up, REC.up + 0.28),
        sneak = tw(u, REC.go - 0.1, REC.go + 0.1),
        caught = tw(u, REC.stop, REC.stop + 0.12);
      step(
        1,
        u,
        0.05,
        0.85,
        [
          [0.02, 0.26, 0, 0],
          [2.1, 2.32, 0.88, 0.1],
          [2.56, 2.78, SIDE, 0],
        ],
        0.34,
        0.3 * sneak,
      );
      step(
        0,
        u,
        -0.1,
        -0.1,
        [
          [2.33, 2.55, 0.88, 0],
          [2.79, 3.0, SIDE, 0],
        ].map(([a, b, X, Z]) => [a, b, X, Z]),
        0.34,
        0.3 * sneak,
      );
      P.ry = -0.12 * tw(u, 0.05, 0.3) * (1 - tw(u, REC.up, REC.up + 0.3)) + 0.42 * sneak * (1 - caught);
      P.rx =
        -0.13 * tw(u, 0.1, 0.35) * (1 - seen) -
        0.34 * seen * (1 - sneak) +
        0.1 * sneak -
        0.3 * beat(u, REC.plop - 0.22, REC.plop - 0.1, REC.plop, REC.plop + 0.1);
      P.x = x + 0.1 * sin(u * 14) * sneak * (1 - caught);
      const plip = beat(u, REC.plip, REC.plip + 0.05, REC.plip + 0.09, REC.plip + 0.3);
      P.y =
        -0.08 -
        0.17 * clap * dust -
        0.2 * plip -
        0.36 * sneak +
        0.12 * abs(sin((u - REC.go) * 13.6)) * sneak * (1 - caught) -
        0.15 * caught;
      P.s1 = 0.05 + 0.32 * seen * (1 - sneak) - 0.05 * plip;
      cheeks(0);
      P.rz = 0.09 * sin(u * 14) * sneak * (1 - caught);
      for (let i = 0; i < 2; i++)
        hand(
          i,
          dust,
          [0.17 + 1.15 * apart, 0.14 - sides[i] * over * (0.16 + 0.34 * apart), 2.15 - 0.25 * apart],
          [0.05, 0.6, 0.8],
          [-1, 0.1 * sides[i], 0],
          0.0,
          0.05 + 0.2 * apart,
        );
      both(tw(u, REC.up + 0.1, REC.up + 0.4), [1.75, 0.62, 1.6], [-0.3, 0.5, 0.8], [-0.1, -0.9, 0.35], 0.9, 0.05);
      both(
        beat(u, REC.plop - 0.25, REC.plop - 0.08, REC.plop, REC.plop + 0.1),
        [2.0, 2.3, 1.1],
        [0.2, 0.9, 0.1],
        [-0.2, 0.4, 0.8],
        0,
        0.4,
      );
      F.mood =
        u < 0.4
          ? 'haha'
          : u < REC.plip
            ? 'smug'
            : u < REC.up
              ? 'blink'
              : u < REC.go
                ? 'shock'
                : u < REC.stop
                  ? 'grit'
                  : u < REC.plop - 0.2
                    ? 'stun'
                    : 'shock';
      if (u > REC.plip && u < REC.up) F.mood = 'idle';
      F.up = u < REC.plip ? 0 : u < REC.stop ? 1 : u < REC.plop - 0.2 ? 0 : 1;
      F.look = u > REC.go && u < REC.stop ? 0.9 : 0;
      F.brow = u > REC.go ? 1 : 0;
      P.shake = 0.5 * caught;
      const ball = flight(D.strike + u),
        y = ball.y - 0.75 * tw(u, 1.35, 2.0) + 0.1 * sin(u * 5) - 0.35 * tw(u, REC.go + 0.2, REC.stop + 0.2),
        down = clamp01((u - REC.plop + 0.22) / 0.22) ** 2;
      slap(D.strike + u);
      B = {
        x: ball.x + late(u),
        y: mix(y, 6.0, down),
        z: ball.z,
        a: ball.a,
        r: BIG + 0.3 * down,
        d: (BIG + 0.3 * down) * (1 + 0.1 * tw(u, 1.0, 1.35) * (1 - tw(u, 1.38, 1.5))),
        re: 0,
        thin: 0.3 * down,
      };
      // A drop lets go of it and lands on his crown.
      const f = (u - 1.12) / (REC.plip - 1.12);
      if (f > 0 && f < 1) blob(0.5, mix(TOP + 0.95, 5.3, f * f), 0.75, 0.1, 0.17, 0.1);
      P.wet = u > REC.plip ? 0.35 : 0;
    } else if (u < REC.burst) {
      // Inside. He is sucked up like a ball, the last boot slips in after him. Then he hangs there with full cheeks, goes over once, holds
      // his breath upside down as long as he can (it is his job), comes round, and has to let go.
      const w = u - REC.plop,
        s = tw(w, 0.0, 0.24),
        up = HIGH * tw(w, 0.02, 0.4),
        late0 = tw(w, 0.4, 0.52),
        over = tw(w, 0.92, 1.24),
        round_ = tw(w, 1.92, 2.22),
        hold = over * (1 - round_),
        out = tw(w, 2.32, 2.5),
        a = w * 5;
      P.x = x;
      P.lift = up + 0.02;
      P.y = up;
      P.flip = PI * (over + round_) + 0.1 * sin(w * 9) * hold;
      P.rz = 0.14 * sin(w * 4) * s * (1 - hold);
      P.rx = -0.1 * s + 0.16 * hold;
      P.ry = 0.3 * sin(w * 2.6) * s * (1 - hold);
      cheeks(1.15 * s + 0.08 * sin(t * 40) * hold - 1.7 * out);
      P.s1 = 0;
      P.goo = 0.1;
      P.wet = 0.35;
      for (let i = 0; i < 2; i++) {
        const k = i ? tw(w, 0.1, 0.3) : late0,
          y = 0.8 * k;
        put(
          i,
          0.02,
          0.28 * k + 0.1 * sin(a + i * PI) * s,
          up + y + (i ? 0 : -0.3 * s * (1 - k)),
          (i ? 0 : 0.7 * s * (1 - k)) - 0.15 * k,
          0.2,
          0,
        );
        P['fx' + i] += x;
        hand(i, s, [1.62, 0.02 + 0.1 * sin(a + i * PI), 1.45], [-0.25, 0.75, 0.5], [-0.6, 0, -0.8], 1.25);
      }
      F.mood =
        w < 0.5
          ? 'shock'
          : w < 0.95
            ? 'grit'
            : w < 1.3
              ? 'shock'
              : w < 2.3
                ? w > 1.55 && w < 1.63
                  ? 'blink'
                  : hold > 0.5
                    ? 'stun'
                    : 'grit'
                : 'bellow';
      if (hold > 0.9 && w > 1.5) F.mood = 'shock';
      F.look = hold > 0.5 ? 0 : sin(w * 6);
      F.up = 0;
      F.brow = 1;
      B = {
        x: P.x,
        y: mix(6.0, BODY + 1.2 + up, tw(w, 0, 0.16)),
        z: 0,
        hug: tw(w, 0.05, 0.3),
        r: mix(BIG + 0.3, GULP, tw(w, 0, 0.2)) + 0.32 * out,
        re: 0,
        thin: mix(0.3, 0.92, tw(w, 0, 0.3)),
      };
      B.d = B.r;
      P.shake = 0.7 * tw(w, 1.6, 1.9) * hold + 0.9 * tw(w, 2.2, 2.4);
    } else {
      const w = u - REC.burst,
        fall = clamp01((w - 0.2) / (REC.land - REC.burst - 0.2)) ** 2,
        l = u - REC.land,
        n = u - REC.rise,
        upk = tw(n, 0.44, 1.04),
        sit = l < 0 ? 0 : 1 - upk,
        back = -1.1,
        up = HIGH + 0.02,
        hit = l >= 0 ? exp(-l * 6) : 0;
      splash(w, 0, BODY + 1.2 + up, 0.12, GULP, 20, 2.0);
      // He stays in the air for as long as it takes to look at you.
      if (l < 0) {
        P.y = mix(up, -1.66, fall);
        P.z = back * fall;
        P.lift = max(0, up * (1 - fall)) + 0.01;
        for (let i = 0; i < 2; i++)
          put(
            i,
            0.32 * fall,
            mix(0.2, 1.75 + back, fall),
            mix(up + 0.8 - 0.6 * tw(w, 0, 0.18), 0.08, fall),
            -0.9 * fall,
            0.2 + 0.14 * fall,
          );
        P.sit = tw(w, 0.06, REC.land - REC.burst);
        both(1, [2.5, mix(1.6, 2.5, fall), 0.9], [0.5, 0.8, 0.2], [-0.2, 0.2, 0.9], 0.0, 0.4);
        cheeks(-0.5);
        F.mood = w < 0.2 ? 'stun' : 'shock';
        F.up = 0;
        P.rx = 0.05;
      } else {
        // Up again: rock back, hands on the floor, one boot in, then the other, and push. The head comes last.
        const rock = beat(n, 0, 0.17, 0.22, 0.42),
          lean = beat(n, 0.24, 0.52, 0.72, 1.12),
          press = tw(n, 0.1, 0.28) * (1 - tw(n, 0.74, 1.0)),
          pull = [tw(n, 0.22, 0.44), tw(n, 0.4, 0.62)],
          settle = beat(n, 0.94, 1.06, 1.08, 1.26);
        P.z = back * (1 - tw(n, 0.4, 0.92));
        P.sit = sit;
        P.y = mix(-0.05, -1.66 + 0.32 * max(0, sin(l * 13)) * hit, sit) - 0.1 * settle;
        for (let i = 0; i < 2; i++) {
          const k = pull[i];
          put(
            i,
            0.32 * (1 - k),
            (1.75 + back) * (1 - k),
            0.02 * (1 - k) + 0.34 * sin(PI * k),
            -0.95 * (1 - k),
            0.14 + 0.2 * (1 - k),
          );
        }
        P.rx =
          (-0.16 + 0.12 * cos(l * 9) * hit) * (1 - tw(n, 0.2, 0.5)) +
          0.06 * tw(l, 0.3, 0.7) * sit -
          0.2 * rock +
          0.4 * lean -
          0.05 * settle;
        P.rz = 0.1 * sin(l * 11) * hit + 0.05 * (pull[0] - pull[1]);
        const hic = beat(u, REC.hic - 0.06, REC.hic, REC.hic + 0.03, REC.hic + 0.2);
        P.s1 = 0.36 * hit * max(0, cos(l * 16)) + 0.3 * hic;
        P.y += 0.12 * hic;
        cheeks(-0.75 + 0.6 * hic + 0.35 * press + 0.8 * tw(n, 0.7, 1.15));
        P.s1 += 0.1 * settle;
        both(1 - tw(n, 0.0, 0.2), [2.2, -0.95, 1.0], [0.25, -0.35, 0.9], [-0.2, -1, -0.1], 0.35, 0.2);
        both(press, [2.2, 0.4 - BODY - P.y, 0.25], [0.12, -0.55, 0.8], [-0.1, -0.9, -0.5], 0.1, 0.3);
        P.shake = 0.6 * press * (1 - upk);
        hiccup((u - REC.hic) / (REC.pop - REC.hic), 0.2);
        F.mood =
          l < 0.5
            ? 'dazed'
            : u < REC.hic - 0.08
              ? 'sleepy'
              : u < REC.pop - 0.04
                ? 'shock'
                : u < REC.pop + 0.2
                  ? 'stun'
                  : n < 1.05
                    ? 'grit'
                    : 'idle';
        F.up = u > REC.hic ? 1 - 1.6 * tw(u, REC.hic + 0.2, REC.pop) : -0.3;
        F.brow = 0.8;
      }
      P.dome = tw(u, REC.rise + 0.75, D.rec - 0.1);
      P.coat = w > 0.05 ? 1 - tw(u, REC.rise - 0.2, D.rec - 0.12) : 0;
      P.wet = P.coat > 0 || w < 0.05 ? w : 0;
    }
  }

  // ---- The ring is gone, and he blows all the same. What comes is as big as a fist; he conducts it grandly; it climbs down over his own forehead and
  // pops on his own nose. Then he bows his head, feels for the ring, tries once more from the bottom of his belly: pfft. `w` counts from the start of the strike.
  const ringless = () => !!J.nozzle.userData.off,
    NOSE = 1.05,
    FEEL = 4.7,
    AGAIN = 7.5;
  function fist(u) {
    if (!ringless() || !B) return;
    const k = clamp01((B.r - 0.62) / (BIG - 0.62));
    B.r = mix(0.16, 0.44, k) * (1 + 0.04 * sin(u * 37));
    B.d = B.r * 0.85;
    B.re = 0.3;
    B.pinch *= 0.9;
  }
  function pfft(w, F, t) {
    const lead = 1 - tw(w, 0.62, 0.86),
      pop_ = beat(w, NOSE, NOSE + 0.05, NOSE + 0.1, NOSE + 0.36),
      wet = tw(w, NOSE, NOSE + 0.03),
      low =
        tw(w, 1.5, 2.1) * (1 - tw(w, FEEL - 0.1, FEEL + 0.35)) +
        tw(w, AGAIN + 0.9, AGAIN + 1.5) * (1 - tw(w, 10.2, 10.75)),
      feel = tw(w, FEEL, FEEL + 0.4) * (1 - tw(w, AGAIN - 1.1, AGAIN - 0.75)),
      pat = [0.55, 0.85, 1.3].reduce(
        (n, a) => n + beat(w, FEEL + a, FEEL + a + 0.07, FEEL + a + 0.09, FEEL + a + 0.2),
        0,
      ),
      more = tw(w, AGAIN - 0.8, AGAIN - 0.1) * (1 - tw(w, AGAIN, AGAIN + 0.3)),
      out = beat(w, AGAIN, AGAIN + 0.12, AGAIN + 0.5, AGAIN + 0.95),
      gasp_ = sin(w * 5.4),
      a = w * 7.2;
    P.dome = 0;
    P.goo = 0.12 + 0.35 * more;
    P.wet = 0.35 * wet * (1 - tw(w, 9.6, 10.4));
    P.x = 0.2 * sin(a) * lead;
    P.rz = 0.14 * sin(a) * lead - 0.16 * feel;
    P.rx =
      -0.12 * lead +
      0.16 * tw(w, 0.5, 0.8) * (1 - wet) -
      0.34 * pop_ +
      (0.3 + 0.05 * gasp_) * low +
      0.1 * feel -
      0.12 * more +
      0.36 * out;
    P.y = -0.14 - 0.1 * pop_ - (0.36 - 0.05 * gasp_) * low - 0.3 * more - 0.12 * out;
    P.s1 = 0.12 * lead + 0.2 * pop_ + (0.1 + 0.08 * gasp_) * low + 0.5 * more;
    P.s2 = 0.05 * low + 0.28 * more;
    P.shake = 0.4 * pop_ + 0.8 * more;
    P.ry = 0.2 * feel;
    cheeks(1.2 * more + 0.35 * low * max(0, gasp_));
    P.c1 -= 0.5 * feel;
    for (let i = 0; i < 2; i++) {
      const q = a + i * 1.3;
      hand(i, lead, [2.3 + 0.5 * cos(q), 2.15 + 0.5 * sin(q), 1.1], [0.15, 0.75, 0.55], [-0.2, 0.75, 0.4], 0.3, 0.2);
    }
    both(pop_, [1.9, 1.3, 1.6], [0.1, 0.9, 0.3], [-0.2, 0.2, 1], 0, 0.4);
    both(low, [1.05, -0.62, 1.5], [-0.75, -0.35, 0.4], [-0.1, 0.2, -1], 0.5, 0.05);
    hand(
      1,
      feel,
      [1.25 + 0.14 * pat, 3.1, 0.69],
      [-0.88 + 0.36 * pat, 0.34 + 0.6 * pat, -0.34],
      [-0.3, -1, -0.1],
      0.1,
      0.2,
    );
    both(more, [grip(0) - 0.25, CHEEK[1] + HOOD + P.s1, 0.1], [0, 0.85, 0.5], [-1, 0, 0], 0.15, 0.2);
    hiccup((w - 0.02) / (NOSE - 0.02), 0.42);
    splash(w - NOSE, 0, 3.1, 2.1, 0.3, 8, 1.4);
    for (let i = 0; i < 4; i++) {
      const k = (w - AGAIN - i * 0.13) / 0.85;
      if (k > 0 && k < 1)
        dot(
          (i - 1.4) * 0.7 * k + 0.05 * sin(k * 20),
          1.15 + 0.7 * sin(PI * min(1, k * 1.5)) * (1 - 0.1 * i) - 4.6 * max(0, k - 0.45) ** 1.3,
          0.4 + 1.9 * ease(k * 1.4),
          (0.13 + 0.05 * (i % 2)) * ease(k * 6),
          'crown',
        );
    }
    F.mood =
      w < 0.45
        ? 'manic'
        : w < NOSE
          ? 'shock'
          : w < NOSE + 0.4
            ? 'stun'
            : low > 0.4
              ? w > AGAIN
                ? 'dazed'
                : 'sleepy'
              : feel > 0.4
                ? 'shock'
                : more > 0.2
                  ? 'grit'
                  : w < AGAIN + 0.5 && w > AGAIN - 0.1
                    ? 'bellow'
                    : 'dazed';
    F.up = w < NOSE ? 1 - 1.6 * tw(w, 0.5, NOSE) : feel > 0.4 ? 1 : low > 0.4 ? -0.6 : 0;
    F.look = 0.6 * feel;
    F.brow = w > NOSE ? 0.8 : 0;
  }

  // ---- "Pop pop pop": he tips the ring at you and becomes a cannon. Every shot: duck with full cheeks, kick up with flat ones. The fourth is not one.
  const SHOTS = [0.22, 0.78, 1.34],
    AIM = [0.32, -0.34, 0.0],
    FAIL = 1.95;
  function bow(k, kick = 0, duck = 0) {
    P.rx = 0.2 * k + 0.1 * duck - 0.36 * kick;
    P.z = -0.2 * k - 0.16 * kick;
    P.y = -0.22 * k - 0.42 * duck + 0.24 * kick;
    P.nod = 0.42 * k - 0.2 * kick;
    P.rise = 0.2 * k;
    P.spin = 2 * k;
    put(0, 0.16, -0.5, 0, 0, 0.3);
    put(1, 0.16, 0.45, 0, 0, 0.2);
    both(k, [1.75, -0.55, 1.35], [-0.35, -0.45, 0.8], [-0.3, -0.85, -0.4], 0.7);
    both(kick, [2.5, 0.45, 1.0], [0.4, 0.35, 0.8], [-0.2, -0.9, 0.3], 0.1, 0.35);
  }
  function load(u, F) {
    const back = beat(u, 0, 0.22, 0.3, 0.55),
      k = tw(u, 0.3, 0.6),
      duck = tw(u, 0.5, 0.75);
    bow(k, 0, duck);
    P.rx -= 0.34 * back;
    P.s1 = 0.4 * back + 0.06 * k;
    cheeks(1.1 * max(back * tw(u, 0.08, 0.2), k));
    P.y += 0.1 * back;
    F.mood = u < 0.13 ? 'shock' : u < 0.36 ? 'grit' : 'idle';
    F.brow = u < 0.3 ? 0 : -1;
    F.up = 0.4;
    P.goo = 0.16 + 0.4 * k;
    P.dome = 1 - 0.75 * back - 0.3 * k * (1 - back);
    P.shake = 0.4 * k;
  }
  function pops(u, F) {
    const kick = max(...SHOTS.map((a) => beat(u, a, a + 0.05, a + 0.12, a + 0.32))),
      n = SHOTS.findIndex((a) => u < a + 0.3),
      next = SHOTS[n],
      duck =
        n < 0
          ? 0
          : n === 0
            ? 1 - tw(u, next - 0.02, next + 0.05)
            : tw(u, next - 0.26, next - 0.06) * (1 - tw(u, next - 0.02, next + 0.05)),
      fail = u - FAIL,
      turn = AIM.reduce((a, b, i) => mix(a, b, i ? tw(u, SHOTS[i] - 0.28, SHOTS[i] - 0.1) : tw(u, 0, 0.12)), 0);
    bow(1, kick, duck);
    P.ry = turn;
    P.s1 = 0.02 + 0.42 * kick;
    P.s2 = 0.24 * kick;
    cheeks(n < 0 ? 0 : 1.25 * (n === 0 ? 1 : tw(u, next - 0.3, next - 0.06)) * (1 - tw(u, next - 0.02, next + 0.1)));
    P.goo = 0.2 + 0.4 * (1 - kick);
    F.mood = kick > 0.25 ? 'bellow' : 'idle';
    F.brow = kick > 0.25 ? 0 : -1;
    F.up = 0.3;
    P.shake = 0.4 * duck;
    // The slime on the ring swells as he ducks and is gone as he fires.
    P.dome =
      n < 0
        ? 0
        : 0.7 * (n === 0 ? 1 : tw(u, SHOTS[n - 1] + 0.3, next - 0.06)) * (1 - tw(u, next - 0.02, next + 0.03)) +
          0.25 * duck;
    // Lobbed: they go up, take their time, and burst where you stand.
    SHOTS.forEach((a, i) => {
      const s = u - a,
        bare_ = ringless(),
        life = bare_ ? 0.86 : 1.3;
      if (s < 0 || s > life + 0.9) return;
      const f = min(s, life),
        d = 1.35 + (bare_ ? 0.9 : 4.2) * f,
        r = (0.34 + 0.26 * ease(f / 0.25)) * (bare_ ? 0.5 : 1),
        x = sin(AIM[i]) * d,
        z = cos(AIM[i]) * d - 0.2,
        y = bare_ ? 4.9 + 1.4 * f - 8 * f * f : 5.9 + 3.2 * f - 5.5 * f * f;
      if (s < life) dot(x, y, z, r * (1 + 0.06 * sin(f * 30)));
      else splash(s - life, x, max(0.2, y), z, bare_ ? 0.2 : 0.45, bare_ ? 5 : 9, 0.9);
    });
    // The last one hangs on the ring, and lets itself down.
    if (fail > 0) dud(fail, F);
  }
  // The fourth one: it grows like a berry, climbs over the front lip in no hurry, and his head goes down after it. It lets go as one blob, slides over
  // his face, plop. `f` counts from the shot that is none and goes on in the recovery. Places are in the frame of his head.
  const DUD = { sag: 0.4, drop: 1.36, chin: 1.86, plop: 2.12, up: 3.36, end: 3.76 },
    FACEZ = 1.52;
  function dud(f, F) {
    const push = beat(f, 0, 0.1, 0.3, 0.45),
      k = 1 - tw(f, DUD.up, DUD.end - 0.05),
      s = clamp01((f - DUD.sag) / (DUD.drop - DUD.sag)),
      lean = ease(s) * k,
      shy = tw(f, DUD.plop + 0.08, DUD.plop + 0.22),
      slip = clamp01((f - DUD.drop) / (DUD.chin - DUD.drop)),
      jolt = beat(f, DUD.drop, DUD.drop + 0.06, DUD.drop + 0.1, DUD.drop + 0.3),
      plop = beat(f, DUD.plop, DUD.plop + 0.05, DUD.plop + 0.08, DUD.plop + 0.3);
    bow(k, 0, push);
    P.ry = AIM[2] + 0.1 * shy * k;
    P.rx += 0.24 * lean - 0.1 * jolt - 0.05 * plop + 0.1 * shy * k;
    P.nod += 0.1 * lean + 0.12 * shy * k;
    P.y -= 0.22 * shy * k;
    P.s1 += 0.05 * shy * k * sin(f * 8);
    P.rz = 0.1 * sin(s * PI) * k + 0.07 * shy * k;
    P.y += 0.05 * sin(f * 5) * lean + 0.1 * jolt + 0.1 * plop;
    P.s1 = 0.1 * push + 0.14 * jolt + 0.05 * plop;
    P.shake = push + 0.5 * tw(f, 1.1, 1.3) * (f < DUD.drop ? 1 : 0);
    cheeks(
      0.3 * (1 - tw(f, 0, 0.4)) - 0.5 * push - 0.35 * lean + 0.6 * shy * (1 - tw(f, DUD.up - 0.08, DUD.up + 0.12)),
    );
    P.dome = tw(f, DUD.up + 0.05, DUD.end);
    both(0.8 * tw(f, 0.5, 1.0) * k, [2.35, -0.35, 0.95], [0.25, -0.2, 0.95], [-0.3, -0.9, 0.2], 0.15, 0.3);
    both(shy * k, [1.0, -0.62, 1.6], [-0.7, -0.2, 0.55], [-0.1, 0.2, -1], 0.6, 0.05);
    F.brow = f < 0.45 ? 0 : 0.9 * k;
    F.mood =
      push > 0.2
        ? 'bellow'
        : f < 0.95
          ? 'dazed'
          : f < DUD.drop + 0.1
            ? 'shock'
            : f < DUD.chin
              ? 'blink'
              : f < DUD.plop + 0.14
                ? 'stun'
                : f < DUD.up + 0.16
                  ? 'grit'
                  : 'idle';
    F.up = f < 0.4 ? 0.5 : f < DUD.chin ? mix(1, -0.2, s) : -0.9 * k;
    F.look = shy * k * (f < DUD.plop + 0.3 ? 0.9 : 0.9 - 1.8 * tw(f, DUD.plop + 0.34, DUD.plop + 0.44));
    const fat = 0.2 + 0.32 * tw(f, 0.05, 0.4);
    if (f < DUD.drop) {
      const q = s * s * (3 - 2 * s) * 0.55 + 0.45 * s ** 3,
        over = tw(s, 0, 0.62),
        hang = tw(s, 0.5, 1) ** 1.3;
      B = {
        up: 1,
        on: [
          0,
          3.42 + 0.22 * tw(f, 0.05, 0.4) + 0.12 * sin(PI * over) - 0.25 * over - 0.95 * hang,
          0.42 + 0.95 * over + 0.48 * hang,
        ],
        r: fat - 0.03 * q,
        re: 0.42 - 0.17 * hang,
        pinch: 0.93 * tw(f, DUD.drop - 0.22, DUD.drop),
      };
    } else if (f < DUD.plop) {
      const g = max(0, f - DUD.chin);
      B = {
        on: [0, mix(2.44, -0.12, 0.35 * slip + 0.65 * slip * slip), mix(1.85, FACEZ + 0.26, tw(slip, 0, 0.3))],
        drop: 4.2 * g + 11.4 * g * g,
        tail: 1,
        r: 0.46,
        d: 0.46 + 0.42 * (1 - tw(slip, 0, 0.25)) + 0.16 * slip,
        re: 0,
        a: 0.1 + 0.12 * slip,
      };
    } else {
      const g = f - DUD.plop,
        e = 1 - tw(f, DUD.end - 0.5, DUD.end - 0.05),
        w = (0.3 + 0.34 * ease(g / 0.09)) * e;
      blob(0, 0, PLOP, w, 0.05 * e + 0.26 * max(0, 1 - g / 0.12), w * 0.8);
      for (let i = 0; i < 6; i++) {
        const A = i * 1.05 + 0.4,
          u = min(g, 0.3),
          q = (0.075 + 0.03 * (i % 2)) * e;
        blob(
          cos(A) * 2.2 * u,
          0.1 + 3.4 * u - 11.4 * u * u,
          PLOP + sin(A) * 2.0 * u,
          q * (g < 0.3 ? 1 : 1.5),
          g < 0.3 ? q : 0.02,
          q * (g < 0.3 ? 1 : 1.5),
        );
      }
    }
    if (f > DUD.chin - 0.1)
      for (const [x, y, l] of [
        [-0.18, 0.55, 0.3],
        [0.24, 0.15, 0.22],
      ]) {
        const e = tw(f, DUD.chin - 0.1, DUD.chin) * (1 - tw(f, DUD.up - 0.2, DUD.end - 0.1));
        blob(x, y - 0.5 * tw(f, DUD.chin, DUD.end), FACEZ, 0.07 * e, l * e, 0.05, 'hood');
      }
  }
  const PLOP = 1.9;
  function empty(u, F) {
    dud(u + D.spit - FAIL, F);
  }

  // ---- the small acts
  // Hiccups, and the cure, which makes it worse. Later a bubble on one finger, until he is too proud of it.
  function fidget(t, F) {
    const h = now(t, 9, 3.7, 0.5),
      j = now(t, 9, 3.9, 4.75);
    if (h >= 0) {
      const u = h * 3.7,
        list = [0.15, 0.85],
        k = max(...list.map((a) => beat(u, a, a + 0.06, a + 0.1, a + 0.34))),
        cure = span(u, 1.45, 2.75, 0.24),
        last = beat(u, 2.86, 2.93, 3.0, 3.4);
      P.y += 0.26 * k + 0.5 * last;
      P.s1 += 0.34 * k + 0.62 * last;
      P.s2 += 0.2 * k + 0.32 * last;
      P.rx -= 0.12 * k + 0.2 * last;
      P.dome = 1 + 0.16 * k - 0.35 * cure + 0.3 * last;
      const hop = 0.42 * beat(u, 2.88, 2.98, 3.0, 3.14);
      P.lift = hop;
      P.y += hop * 0.6;
      for (let i = 0; i < 2; i++) put(i, 0, 0, hop, 0.3 * hop);
      cheeks(0.1 + 1.15 * cure * (u < 2.86 ? 1 : 0) - 0.6 * last);
      both(k, [2.45, -0.1, 0.9], [0.4, 0.3, 0.8], [-0.4, -0.7, 0.2], 0, 0.35);
      hand(1, cure, [1.72, 0.55, 1.6], [-0.55, 0.75, 0.3], [-0.3, 0.1, -1], 0.35, 0.05);
      hand(0, cure, [2.0, -0.05, 1.05], [-0.4, 0.2, 0.7], [-0.9, 0, -0.4], 1.2);
      both(last, [2.6, 1.6, 0.8], [0.5, 0.8, 0.2], [-0.2, 0.1, 0.9], 0, 0.45);
      P.shake = 0.35 * cure * tw(u, 2.0, 2.7);
      F.mood =
        last > 0.05
          ? 'shock'
          : k > 0.15
            ? 'shock'
            : cure > 0.4
              ? u < 2.1
                ? 'grit'
                : 'smug'
              : u > 3.0
                ? 'stun'
                : 'idle';
      F.up = u > 3 ? 0.9 : k > 0.1 ? 0.7 : 0;
      for (const a of list) hiccup((u - a) / 0.62, 0.15);
      hiccup((u - 2.92) / 0.75, 0.42);
    } else if (j >= 0) {
      const u = j * 3.9,
        out = tw(u, 0.18, 0.55),
        pop = 3.02,
        on = tw(u, 0.35, 0.7) * (1 - tw(u, 3.45, 3.8)),
        proud = tw(u, 1.7, 1.95) * (1 - tw(u, pop, pop + 0.1)),
        oh = tw(u, pop, pop + 0.12) * (1 - tw(u, 3.55, 3.85));
      // The finger is his left one; the hand goes up and down with the ball.
      const hy = 1.35 + 0.22 * sin((u - 0.7) * 6) * (1 - proud) + 0.35 * proud,
        hx = 1.95 + 0.2 * proud - 0.3 * beat(u, 2.4, 2.98, 3.1, 3.5);
      hand(1, on, [hx, hy - 0.62, 2.0], [0, 1, 0.12], [-0.2, 0.1, 1], 0.0, 0);
      P.solo = on;
      P.rz += 0.1 * on - 0.2 * proud;
      P.rx -= 0.06 * on - 0.12 * proud;
      P.ry = 0.2 * on + 0.12 * proud;
      P.s1 += 0.16 * proud;
      cheeks(0.1 + 0.4 * beat(u, 0, 0.12, 0.2, 0.5));
      hand(0, proud, [1.75, -0.05, 1.3], [-0.6, 0.1, 0.6], [-0.8, 0, -0.5], 1.2);
      // So proud that he leans over to give it a kiss.
      const poke = beat(u, 2.4, 2.98, 3.1, 3.5);
      P.dome = 1 - tw(u, 0, 0.2) + tw(u, 3.15, 3.8);
      P.ry += 0.42 * poke;
      P.rz -= 0.12 * poke;
      P.y -= 0.1 * poke;
      const r = 0.52 * out,
        bounce = abs(sin((u - 0.75) * 5.2)) * 0.55 * (1 - tw(u, 1.5, 1.75)) * tw(u, 0.7, 0.76),
        k = tw(u, 0.12, 0.72);
      if (u > 0.2 && u < pop)
        B = {
          x: mix(0, 2.05, k),
          y: mix(TOP + 0.5, BODY + 1.18 + hy, k) + 1.0 * sin(PI * k) * 0.7 + bounce,
          z: mix(0, 2.05, tw(u, 0.12, 0.5)),
          r,
          d: r,
          re: 0,
          follow: on > 0.95 && u > 0.72 ? bounce : null,
        };
      splash(u - pop, 2.05, 4.7, 2.05, 0.5, 9, 0.8);
      F.mood =
        u < 0.6 ? 'idle' : u < 1.7 ? 'chuckle' : u < 2.55 ? 'smug' : u < pop ? 'shock' : u < 3.6 ? 'stun' : 'grit';
      F.look = 0.9 * on;
      F.up = 0.5 * on;
      F.brow = 0.9 * oh;
    }
  }
  function laugh(u, F) {
    // Tries to hold it, out it comes: head back, both hands on the belly, foam out of the top, one foot drums. Tries once more at the end.
    const HO = [0.18, 0.39, 0.59, 0.77],
      belly = (u) => HO.reduce((n, b, i) => n + (1 - 0.18 * i) * beat(u, b, b + 0.06, b + 0.08, b + 0.2), 0),
      ho = belly(u),
      after = belly(u - 0.05);
    const on = tw(u, 0, 0.18) * (1 - tw(u, D.laugh - 0.22, D.laugh)),
      ha = abs(sin(u * 12.5)),
      flip = sin(u * 12.5);
    const over = tw(u, 0.95, 1.2) * (1 - tw(u, 1.75, 2.0));
    P.rx = mix(-0.1 - 0.42 * ho, 0.4 + 0.12 * ha, over) * on;
    P.y = mix(-0.36 + 0.62 * ho, -0.32 + 0.14 * ha, over) * on;
    P.z = mix(0.22, -0.3, over) * on;
    P.rz = 0.07 * sin(u * 6.25) * on;
    P.s1 = mix(0.52 * ho, 0.3 * ha, over) * on;
    P.s2 = mix(0.26 * after, 0.16 * (1 - ha), over) * on;
    cheeks(1.0 * beat(u, 0, 0.1, 0.17, 0.27) + 0.9 * beat(u, 1.62, 1.8, 1.87, 2.06));
    P.goo = mix(0.6 * belly(u - 0.1), 0.5 * ha, over);
    P.dome = 1 - 0.3 * on + mix(0.35 * belly(u - 0.1), 0.15 * flip, over) * on;
    P.tip = 0.12 * belly(u - 0.1) * on;
    both(
      on,
      [0.72 + 0.34 * after * (1 - over), 0.1 + mix(0.55 * after, 0.08 * ha, over), 1.62 + 0.3 * after * (1 - over)],
      [-0.85, 0.1, 0.25],
      [0, 0, -1],
      0.35,
      0.15,
    );
    hand(1, over, [1.15, -0.7 + 0.65 * ha, 1.75], [-0.2, -0.35, 0.9], [0, -1, -0.3], 0.05, 0.25);
    put(0, 0.1, 0.5, 0, (-0.12 - 0.42 * abs(sin(u * 12.5 + 1.2))) * on * (1 - over), 0.3);
    put(1, 0.1, -0.15);
    F.mood = u < 0.18 || (u > 1.72 && u < 1.93) ? 'grit' : u < D.laugh - 0.17 ? 'haha' : 'chuckle';
    F.up = 0.5;
    for (let i = 0; i < 16; i++) {
      const born = 0.1 + i * 0.062,
        k = (u - born) / 1.0;
      if (k <= 0 || k >= 1) continue;
      const a = i * 2.4,
        w = 0.35 + 1.5 * k * (0.6 + 0.8 * rnd(i));
      dot(
        cos(a) * w * 0.9,
        1.35 + 3.1 * k - 0.9 * k * k + 0.1 * sin(u * 9 + i),
        sin(a) * w * 0.8,
        (0.13 + 0.24 * rnd(i, 1)) * ease(k * 6) * (k > 0.94 ? 1.25 : 1),
        'crown',
      );
    }
  }
  function panic(u, F, t) {
    const c = P.calm,
      a = u * 19,
      on = tw(u, 0, 0.1);
    for (let i = 0; i < 2; i++) {
      const up = max(0, cos(a + i * PI)) * c;
      put(i, 0.12 * up ** 3, 0.7 * up ** 3, 0.6 * up ** 0.6, -0.4 * up);
    }
    P.lift = 0.001;
    P.y = 0.06 * abs(sin(a));
    P.rz = 0.12 * sin(a * 0.75) * c;
    P.rx = -0.12;
    P.ry = 0.35 * sin(u * 7);
    // The ring is so frightened that it nearly unscrews itself.
    const out = beat(u, 0.05, 0.8, 0.85, 1.5);
    P.spin = 5 * TAU * out;
    P.rise = 0.3 * out;
    P.tip = 0.12 * out * sin(u * 31);
    P.s1 = 0.18 * abs(sin(a * 0.75));
    for (let i = 0; i < 2; i++) {
      const s = u * 21 + i * PI;
      hand(
        i,
        on,
        [2.35 + 0.35 * sin(s), 2.35 + 0.3 * cos(s), 0.9],
        [0.3 * sin(s), 0.95, 0.1],
        [-0.2, 0.1, 1],
        0.0,
        0.4,
      );
    }
    F.mood = u < 0.9 ? 'shock' : 'chatter';
    F.look = sin(u * 9);
    F.brow = 1;
    for (let i = 0; i < 7; i++) {
      const k = (u - 0.12 - i * 0.125) / 0.7;
      if (k > 0 && k < 1)
        dot(cos(i * 2.4) * (0.6 + 1.6 * k), 1.6 + 1.6 * k, sin(i * 2.4) * (0.6 + 1.2 * k), 0.13 * ease(k * 5), 'crown');
    }
  }
  function gasp(u, F) {
    const k = beat(u, 0, 0.1, 0.42, 0.7);
    P.s1 = 0.62 * k;
    P.s2 = 0.34 * k;
    P.rx = -0.2 * k;
    P.y = 0.2 * k;
    P.dome = 1 - 0.7 * k;
    both(k, [1.78, 0.95, 1.6], [-0.2, 0.9, 0.2], [-0.5, 0.1, -0.8], 0.1, 0.35);
    for (let i = 0; i < 2; i++) put(i, 0, 0, 0, 0.3 * k);
    F.mood = 'shock';
    F.up = 0.3;
    P.goo = -0.4 * k;
  }
  function ouch(p, F, a) {
    const k = beat(p, 0, 0.12, 0.25, 1),
      r = sin(p * 17) * (1 - p);
    P.rx = -0.42 * k * cos(a) + 0.1 * r;
    P.rz = 0.3 * k * sin(a) + 0.08 * r;
    P.z = -0.35 * k;
    P.y = -0.12 * k;
    P.s1 = 0.46 * beat(p, 0.05, 0.22, 0.3, 0.8);
    P.s2 = 0.26 * beat(p, 0.1, 0.3, 0.36, 0.85);
    cheeks(-0.8 * k);
    both(k, [2.6, 0.7, 0.7], [0.5, 0.4, 0.6], [-0.3, -0.5, 0.6], 0, 0.4);
    step(
      0,
      p,
      0,
      0,
      [
        [0.1, 0.4, 0, -0.35],
        [0.65, 0.95, 0, 0],
      ],
      0.25,
    );
    hiccup(p * 1.02, 0.26);
    F.mood = 'stun';
  }
  // The air inside him has lost its way: it rolls round in his chest, lifts the hood on its way and takes his head along.
  function dizzy(u, F, t) {
    const e = 1 - tw(u, D.stun - 0.35, D.stun),
      a = u * 4.6,
      c = P.calm * e,
      w = tw(u, 0, 0.2) * e;
    P.rx = (0.2 * cos(a) - 0.05) * c - 0.3 * beat(u, 0, 0.07, 0.1, 0.3);
    P.rz = -0.36 * sin(a) * c;
    P.x = 0.42 * sin(a) * c;
    P.z = 0.18 * cos(a) * c;
    P.y = -0.34 * w - 0.06 * cos(2 * a) * c;
    const roll = sin(a - 0.5);
    cheeks(-0.8 * w);
    P.s1 = 0.4 * w * roll * roll;
    P.s2 = 0.16 * w * (1 - roll * roll);
    P.goo = 0.16 + 0.4 * w * sin(2 * a - 1.6);
    P.dome = 1 + 0.22 * w * sin(2 * a - 1.6);
    P.spin = 1.3 * a * w;
    P.tip = 0.1 * w;
    for (let i = 0; i < 2; i++) put(i, 0.24, i ? 0.25 : -0.1, 0, 0, 0.32);
    for (let i = 0; i < 2; i++)
      hand(
        i,
        w,
        [2.2 + 0.25 * sin(a) * sides[i], -1.0 + 0.1 * cos(a), 0.55 + 0.4 * cos(a)],
        [0.1, -1, 0.15],
        [-0.6, 0, -0.8],
        0.35,
        0.1,
      );
    F.mood = u < 0.7 ? 'stun' : 'dazed';
    F.look = sin(a);
    F.up = cos(a);
    P.dizzy = w;
    for (let i = 0; i < 4; i++) {
      const k = (u - 0.35 - i * 0.36) / 0.8;
      if (k > 0 && k < 1)
        dot(0.4 * sin(k * 6 + i), 1.4 + 1.5 * k, 0.3 * cos(i * 2), 0.12 * ease(k * 5) * (1 + 0.5 * k), 'crown');
    }
  }

  // ---- break the tool
  const RINGOFF = 0.62,
    PFFT = 2.55,
    SLIP = 4.45;
  function disarmed(u, F, t) {
    const hit = beat(u, 0, 0.06, 0.1, 0.4),
      turn = tw(u, 0.02, RINGOFF);
    off = { nozzle: u - RINGOFF, cheek: u - SLIP };
    P.spin = -3 * TAU * turn;
    P.rise = 0.36 * turn;
    P.tip = 0.12 * turn * sin(u * 30);
    const feel_ = tw(u, 0.92, 1.18) * (1 - tw(u, 1.9, 2.12)),
      pat = beat(u, 1.18, 1.24, 1.25, 1.36) + beat(u, 1.4, 1.46, 1.47, 1.58),
      brave = tw(u, 1.98, 2.4),
      pf = u - PFFT,
      first = brave * (1 - tw(u, PFFT, PFFT + 0.35)),
      look = span(u, 3.15, 3.65, 0.16),
      more = tw(u, 3.7, 4.1) * (1 - tw(u, SLIP, SLIP + 0.15)),
      sad = tw(u, SLIP + GO + LAND, 5.95);
    // The cheek flies off: his eyes, head and shoulders go up with it and down again, a hand grabs for it, late, and gets air.
    const see = tw(u, SLIP + 0.06, SLIP + 0.3) * (1 - 0.35 * sad),
      fallen = tw(u, SLIP + 0.44, SLIP + GO + LAND),
      grab = beat(u, SLIP + 0.62, SLIP + 0.8, SLIP + 0.88, SLIP + GO + LAND + 0.1),
      snap = tw(u, SLIP + 0.78, SLIP + 0.84);
    P.rz = 0.24 * hit + (0.2 - 0.04 * pat) * -feel_;
    P.x = 0.25 * hit;
    P.rx =
      0.12 * feel_ -
      0.14 * tw(u, 0.2, 0.6) * (1 - brave) +
      0.34 * beat(u, PFFT, PFFT + 0.14, PFFT + 0.4, PFFT + 0.8) -
      0.12 * first +
      0.22 * more +
      0.13 * sad;
    P.s1 = 0.42 * first + 0.5 * more;
    P.s2 = 0.2 * first + 0.28 * more;
    P.y = -0.1 + 0.12 * first - 0.3 * more - 0.34 * sad - 0.12 * beat(u, PFFT, PFFT + 0.1, PFFT + 0.5, PFFT + 0.9);
    P.shake = 0.8 * more + 0.25 * first;
    cheeks(0.95 * first + 1.25 * more - 0.3 * look - 0.5 * sad - 0.3 * tw(u, PFFT + 0.2, PFFT + 0.5) * (1 - more));
    P.c1 -= 0.95 * feel_;
    // Pats the place where it was. Not there. Fists: who needs a ring?
    hand(1, tw(u, 0.1, 0.25) * (1 - tw(u, 0.7, 0.95)), [2.4, 0.9, 1.1], [0.4, 0.8, 0.3], [-0.3, 0.1, 0.9], 0, 0.35);
    hand(
      1,
      feel_,
      [1.25 + 0.14 * pat, 3.16, 0.69],
      [-0.88 + 0.36 * pat, 0.34 + 0.6 * pat, -0.34],
      [-0.3, -1, -0.1],
      0.1,
      0.2,
    );
    both(brave * (1 - tw(u, 5.6, 5.9)), [1.75, 0.45, 1.75], [-0.35, 0.75, 0.4], [-0.75, 0, -0.6], 1.45);
    P.dome = u < 0.06 ? 1 : 0;
    splash(u - 0.06, 0, TOP + 0.5, 0, 0.95, 14, 1.3);
    hand(1, look, [0.9, 0.3, 2.0], [-0.75, 0.6, 0.1], [-0.2, 0, -1], 0.4, 0.1);
    both(more, [grip(0) - 0.25, CHEEK[1] + HOOD + P.s1, 0.1], [0, 0.85, 0.5], [-1, 0, 0], 0.15, 0.2);
    const chase = tw(u, SLIP + 0.05, SLIP + 0.2) * (1 - tw(u, 5.5, 5.8));
    both(chase, [2.45 - 0.35 * fallen, 1.5 - 0.95 * fallen, 1.2], [0.4, 0.8, 0.3], [-0.3, 0.1, 0.9], 0, 0.4);
    both(sad, [1.05, -0.55, 1.45], [-0.75, -0.35, 0.4], [-0.1, 0.2, -1], 0.5, 0.05);
    step(0, u, 0, 0, [
      [0.05, 0.25, -0.25, -0.2],
      [1.95, 2.17, -0.15, -0.1],
    ]);
    step(1, u, 0, 0, [[2.05, 2.28, 0.2, 0.25]]);
    P.ry = 0.25 * look - 0.45 * chase * 0.7 - 0.38 * sad;
    // Pfft. Three sad ones that do not even fly.
    for (let i = 0; i < 4; i++) {
      const k = (pf - i * 0.13) / 0.85;
      if (k > 0 && k < 1)
        dot(
          (i - 1.4) * 0.35 * k * 2 + 0.05 * sin(k * 20),
          1.15 + 0.7 * sin(PI * min(1, k * 1.5)) * (1 - 0.1 * i) - 2.3 * max(0, k - 0.45) ** 1.3 * 2,
          0.4 + 1.9 * ease(k * 1.4),
          (0.13 + 0.05 * (i % 2)) * ease(k * 6),
          'crown',
        );
    }
    P.rx += see * (mix(-0.26, 0.2, fallen) * (1 - sad));
    P.rz += see * (0.16 * fallen + 0.12 * grab) * (1 - 0.7 * sad);
    P.ry -= see * (0.12 + 0.34 * fallen) * (1 - 0.6 * sad);
    P.x -= 0.22 * grab;
    P.y -= see * 0.16 * fallen * (1 - sad) - 0.2 * see * (1 - fallen);
    hand(
      0,
      grab,
      [2.75, 0.85 - 0.5 * snap, 1.35],
      [0.75, 0.1 - 0.4 * snap, 0.6],
      [-0.2, -0.9, 0.2],
      1.35 * snap,
      0.35 * (1 - snap),
    );
    P.goo = 0.1 + 0.42 * more;
    P.leak = u > SLIP && u < SLIP + 0.9 ? 0.8 : 0;
    F.mood =
      u < 0.5
        ? 'stun'
        : u < 1.95
          ? 'shock'
          : u < PFFT
            ? 'angry'
            : u < PFFT + 0.45
              ? 'bellow'
              : u < 3.65
                ? 'dazed'
                : u < 4.0
                  ? 'angry'
                  : u < SLIP
                    ? 'bellow'
                    : u < 5.4
                      ? 'shock'
                      : 'shock';
    F.k = u > 5.8 ? 0.55 : 1;
    F.up = u > 0.15 && u < 1.9 ? 1 : u > SLIP ? mix(0.8 * see, -0.9, fallen) : 0;
    F.look = look ? 0.9 * sin(u * 7) : u > SLIP ? -0.9 * see : u > RINGOFF && u < 1 ? 0.8 : feel_ > 0.5 ? 0.6 : 0;
    F.brow = u > SLIP ? 1 : 0;
  }
  // The quiet one. Both mitts over the eyes; a look past one of them; the second fright is worse than the first; then the breath he has held all his life.
  function surrender(u, F, t) {
    const c = P.calm,
      down = tw(u, 0, 0.2),
      sink = tw(u, 0.2, 1.2),
      peek = tw(u, 1.3, 1.55) * (1 - tw(u, 1.9, 1.98)),
      again = tw(u, 1.9, 2.0) * (1 - tw(u, 2.45, 2.85)),
      wait = tw(u, 2.5, 2.85),
      low = tw(u, 3.05, 3.65),
      sigh = tw(u, 3.3, 4.3),
      fear = down * (1 - 0.9 * low);
    off = { nozzle: 99, cheek: 99 };
    P.dome = 0;
    P.y = (-0.55 - 0.12 * sink) * fear + 0.16 * peek - 0.32 * again - 0.2 * sigh;
    P.rx = (0.2 + 0.05 * sink) * fear - 0.1 * peek + 0.15 * again + 0.06 * sigh;
    P.rz = -0.05 * fear + 0.07 * peek;
    P.ry = -0.1 * fear + 0.16 * peek - 0.1 * again;
    P.x = 0;
    P.s1 = 0.16 * low * (1 - sigh);
    P.s2 = 0;
    cheeks(-0.85);
    P.shake = (0.42 * fear * (1 - 0.6 * wait) * (1 - 0.6 * peek) + 0.5 * again) * c;
    for (let i = 0; i < 2; i++) put(i, -0.16, 0, 0, 0, -0.14);
    P.goo = 0.05;
    P.s1 += 0.09 * beat(u, 4.0, 4.3, 4.34, 4.6);
    for (let i = 0; i < 2; i++) {
      const cover = down * (1 - low),
        a = i ? 0 : peek;
      hand(
        i,
        cover,
        [0.72 + 0.58 * a - 0.08 * again + 0.12 * wait, 1.78 - 0.46 * a + 0.1 * again - 0.7 * wait, 1.9 + 0.05 * i],
        [-0.3 + 0.5 * a, 1, 0.0],
        [0, 0.05, -1],
        0.1,
        0.12 + 0.3 * a,
      );
      hand(
        i,
        low,
        [mix(1.1, 1.35, sigh), mix(0.0, -0.72, sigh), mix(1.75, 1.35, sigh)],
        [-0.5, mix(0.1, -0.6, sigh), 0.6],
        [-0.4, -0.2, -0.9],
        0.5,
        0.05,
      );
    }
    F.mood = u < 1.25 ? 'stun' : u < 1.9 ? 'shock' : u < 2.5 ? 'stun' : u < 3.4 ? 'shock' : 'soft';
    F.k = u > 3.4 ? 1 : u > 2.5 ? 0.6 : 1;
    F.look = peek > 0.2 ? 0.5 * sin(u * 8) : 0.3 * sin(u * 2.4) * wait * (1 - low);
    F.up = 0.4 * wait * (1 - sigh);
    F.brow = 1;
    P.steam = 0.5 * span(u, 3.4, 4.2, 0.2);
  }
  // Later. The ring sits a little crooked, one cheek is a bit slack. He sends plants up to a high shelf in the sun; the one from before goes on to somebody else.
  const SEND = 0.5;
  function helps(u0, F, t) {
    const u = u0 - SEND,
      blowing = beat(u0, 0.0, 0.14, 0.2, 0.32),
      sent = beat(u0, 0.2, 0.26, 0.3, 0.55),
      wave = beat(u0, 0.05, 0.3, 0.75, 1.1),
      out = tw(u, 0.3, 1.1),
      pinch = tw(u, 1.1, 1.38),
      over = tw(u, 1.38, 1.8),
      pop = 3.72,
      go = tw(u, 1.9, 3.15),
      set = tw(u, 3.15, 3.6),
      puffs = [1.95, 2.42, 2.9],
      puff = max(...puffs.map((a) => beat(u, a - 0.18, a - 0.02, a + 0.04, a + 0.3))),
      kick = max(...puffs.map((a) => beat(u, a, a + 0.06, a + 0.1, a + 0.3))),
      h = 1 - tw(u, 1.86, 2.1) + tw(u, 4.4, 4.66),
      fetch = beat(u, 4.08, 4.32, 4.36, 4.6),
      glad = tw(u, 3.6, 3.85) * (1 - tw(u, 4.15, 4.4)),
      R = 1.3,
      TURN = 0.34;
    P.tip = 0.13;
    const swell = beat(u, 0.0, 0.26, 0.36, 1.05),
      sway = sin((u - 1.9) * 4) * go * (1 - set);
    P.s1 = 0.05 + 0.34 * swell + 0.14 * puff + 0.16 * glad;
    P.s2 = 0.16 * swell;
    P.y = -0.12 + 0.1 * swell - 0.18 * out * (1 - pinch) - 0.14 * kick + 0.16 * glad;
    P.rx =
      -0.05 +
      0.02 * swell -
      0.13 * go * (1 - fetch) * (1 - tw(u, 4.36, 4.74)) +
      0.1 * puff -
      0.06 * glad +
      0.08 * fetch;
    P.rz = -0.08 * glad + 0.1 * fetch;
    P.x = 0;
    cheeks(0.05 + 0.75 * swell - 0.7 * kick, 0.05 + 0.95 * swell - 0.7 * kick);
    P.g0 = 0.28;
    P.ry = TURN + 0.12 * go * (1 - tw(u, 4.1, 4.5));
    P.dome = (1 + 0.25 * blowing) * (1 - tw(u0, 0.2, 0.27)) + tw(u, 3.95, 4.7);
    P.s1 += 0.16 * blowing - 0.03 * sent;
    P.y += 0.05 * blowing - 0.12 * sent;
    P.rx += 0.08 * sent - 0.06 * blowing;
    P.rz += -0.1 * sent;
    P.ry += 0.22 * wave;
    P.c0 += 0.7 * blowing - 0.5 * sent;
    P.c1 += 0.7 * blowing - 0.5 * sent;
    for (let i = 0; i < 2; i++) put(i, 0.05, i ? 0.15 : -0.1);
    const SX = 2.15;
    hand(1, h, [SX, 0.05, 1.6], [-0.1, 0.05, 0.95], [0, 1, 0], 0.12, 0.2);
    hand(0, h, [1.75, -0.2, 1.3], [-0.5, 0.3, 0.6], [-0.9, 0, -0.4], 1.0);
    hand(0, wave, [1.35, 1.0 + 0.25 * sent, 2.0], [0.1, 0.75, 0.6], [-0.6, 0.5, 0.5], 0.05, 0.3);
    hand(1, 1 - h, [2.75, 0.75 + 0.75 * go, 1.1], [0.15, 0.7, 0.55], [-0.1, 0.9, -0.4], 0.05, 0.3);
    hand(1, fetch, [2.3, -0.95, -0.9], [0.1, -0.6, -0.7], [-0.3, 0.7, -0.5], 0.2, 0.2);
    P.hx1 += 0.5 * (beat(u, 4.08, 4.2, 4.24, 4.36) + beat(u, 4.36, 4.49, 4.53, 4.72));
    P.elbow = tw(u, 4.02, 4.16) * (1 - tw(u, 4.6, 4.78));
    hand(0, 1 - h, [1.65, 0.0 + 0.35 * go, 1.7], [-0.4, 0.75, 0.4], [-0.2, 0.3, 0.8], 0.05, 0.25);
    both(glad, [2.5, 1.5, 0.9], [0.35, 0.9, 0.1], [-0.2, 0.2, 0.9], 0.0, 0.4);
    // Where the box is while he holds it, and its way up to the shelf.
    const hold = (x, y, z) => [x * cos(P.ry) + z * sin(P.ry), BODY + y + P.y, z * cos(P.ry) - x * sin(P.ry)],
      [hx, hy, hz] = hold(SX, 0.34, 1.8),
      [X, Y_, Z_] = POST,
      at = [mix(hx, X, go) + 0.4 * sin(PI * go) + 0.12 * sway, mix(hy, Y_ + 0.75, go) - 0.75 * set, mix(hz, Z_, go)];
    box = [{ x: at[0], y: at[1], z: at[2], rz: 0.1 * sway, ry: 0.5 + 1.07 * go }];
    // The one from before: he sends it a small bubble, that lies down on the plant and closes round it, and only then it lifts, slowly at first.
    if (u < 2.3) {
      const f = tw(u0, 0.92, 3.4) ** 1.5,
        y = Y_ + 12 * f,
        go_ = tw(u0, 0.22, 0.62),
        wrap = tw(u0, 0.58, 0.86),
        gone = 1 - tw(u, 1.9, 2.3),
        bx = X + 0.5 * sin(f * 7) * f;
      box.push({ x: bx, y, z: Z_, rz: 0.12 * sin(u0 * 5) * tw(u0, 0.9, 1.4), ry: 1.57 + f, k: gone });
      if (u0 > 0.2)
        dot(
          mix(0.15, bx, go_),
          mix(TOP + P.y + 0.45, Y_ + 1.62, go_) + 1.0 * sin(PI * go_) + (y - Y_) - 1.0 * wrap,
          mix(0.2, Z_, go_),
          (0.36 * tw(u0, 0.2, 0.3) +
            0.76 * wrap +
            0.05 * sin((u0 - 0.86) * 18) * exp(-max(0, u0 - 0.86) * 5) * (u0 > 0.86 ? 1 : 0)) *
            gone,
        );
    } else if (u > 4.34) {
      const k = tw(u, 4.34, 4.62),
        [fx, fy, fz] = hold(2.3, -0.75, -0.9);
      box.push({
        x: mix(fx, hx, k) + 0.7 * sin(PI * k),
        y: mix(fy, hy, k),
        z: mix(fz, hz, k),
        rz: 0,
        ry: 0.5,
        k: tw(u, 4.34, 4.42),
      });
    }
    if (u > 0.3 && u < pop) {
      if (u < 1.38) {
        const r = mix(0.6, R, out);
        B = { up: 1, r, d: r * mix(0.2, 0.97, tw(u, 0.3, 0.6)) + 0.45 * pinch ** 1.4, re: 0.7, pinch: pinch * 0.99 };
      } else
        B = {
          x: mix(0, at[0], over) + 0.9 * sin(PI * over),
          y: mix(TOP + P.y + 0.05 + P.s1 + P.s2 + 0.45 + R, at[1] + 0.62, over) + 0.7 * sin(PI * over),
          z: mix(0, at[2], over),
          r: R,
          d: R,
          re: 0,
          thin: 0.45 * over,
        };
    }
    splash(u - pop, X, Y_ + 0.6, Z_, 0.9, 9, 0.6);
    F.mood =
      u0 < 0.18
        ? 'grit'
        : u0 < 0.34
          ? 'shock'
          : u < 0.28
            ? 'chuckle'
            : u < 1.2
              ? 'grit'
              : puff > 0.35
                ? 'shock'
                : u < pop
                  ? 'chuckle'
                  : u < 4.35
                    ? 'haha'
                    : 'chuckle';
    F.look = 0.9 * (u < 0.45 ? 0.95 : out < 1 || over < 0.5 ? 0 : 1) * (1 - fetch);
    F.up = (u < 0.35 ? 0.6 : out * (1 - over) > 0.3 ? 0.7 : 0.9 * go) * (1 - tw(u, 4.1, 4.4));
    F.brow = 0.8;
  }
  const BANG = 1.0;
  function die(u, F, t) {
    const w = min(u, BANG),
      k = tw(w, 0, 0.85),
      jolt = beat(w, 0, 0.05, 0.1, 0.3);
    P.s1 = 0.72 * k;
    P.s2 = 0.4 * k;
    cheeks(1.35 * k + 0.12 * sin(w * 60) * k);
    P.y = 0.1 * k - 0.2 * jolt;
    P.rx = -0.1 * k - 0.3 * jolt;
    P.shake = 1.8 * k;
    P.light = k ** 1.5;
    P.goo = 0.7 * k;
    P.dome = 1 + 0.55 * k;
    P.rise = 0.3 * k;
    P.spin = -14 * k;
    P.tip = 0.1 * k * sin(w * 50);
    for (let i = 0; i < 2; i++) {
      put(i, 0.15, 0, 0, 0.34 * k);
      hand(i, k, [grip(i) - 0.05, CHEEK[1] + HOOD + P.s1, 0.15], [0, 0.85, 0.5], [-1, 0, 0], 0.1, 0.3);
    }
    F.mood = w < 0.12 ? 'stun' : u < BANG ? 'shock' : 'ko';
    F.brow = 1;
    F.glow = k * 0.4;
    P.puffed = 0.05 * k;
    if (u > BANG) {
      burst = u - BANG;
      splash(burst, 0, 3.4, 0, 1.9, 34, 9);
      P.light = 0;
      P.shake = 0;
      cheeks(1.35 - 1.9 * tw(burst, 0, 0.5));
    }
  }

  // ---- numbers into parts
  const M = Object.fromEntries(names.map((n) => [n, new T.Matrix4()])),
    e = new T.Euler(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    ONE = V(1, 1, 1),
    v = V(),
    w = V(),
    X = V(),
    Y = V(),
    Z = V(),
    a3 = V(),
    b3 = V(),
    m4 = new T.Matrix4(),
    tmp = new T.Matrix4(),
    bodyQ = new T.Quaternion(),
    middle = V(),
    mouth = V(),
    upAxis = V(),
    I4 = new T.Matrix4();
  const inOf = (out, base, x, y, z, rx = 0, ry = 0, rz = 0) =>
      out.multiplyMatrices(base, tmp.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), ONE)),
    show = (n) => M[n].decompose(J[n].position, J[n].quaternion, J[n].scale);
  // Bone of which y points from its far end back to its joint, x along the hinge.
  const bone = (m, a, b, hinge) => {
    Y.subVectors(a, b).normalize();
    X.copy(hinge).addScaledVector(Y, -hinge.dot(Y)).normalize();
    Z.crossVectors(X, Y);
    m.makeBasis(X, Y, Z).setPosition(a);
  };
  // Two bones between a and c; the joint between them goes towards `pole`. Returns it in `out`.
  function bend(out, a, c, l1, l2, pole) {
    const d = max(0.05, min(l1 + l2 - 0.001, a.distanceTo(c)));
    Y.subVectors(c, a).normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
      h = sqrt(max(0, l1 * l1 - x * x));
    Z.copy(pole).addScaledVector(Y, -pole.dot(Y));
    if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1).addScaledVector(Y, -Y.z);
    Z.normalize();
    return out.copy(a).addScaledVector(Y, x).addScaledVector(Z, h);
  }
  const UNDER = (([w, back, mid, tip]) => [
      [-w, back],
      [w, back],
      [w, mid],
      [-w, mid],
      [w * 0.8, tip],
      [-w * 0.8, tip],
    ])(SOLE).map(([x, z]) => V(x, 0, z)),
    KEEL = [
      [0.78, 0.8],
      [1.12, 0.46],
    ]
      .flatMap(([x, z]) => [
        [x, z],
        [-x, z],
        [x, -z],
        [-x, -z],
      ])
      .map(([x, z]) => V(x, -0.48, z))
      .concat(
        [
          [0.8, 0],
          [-0.8, 0],
        ].map(([x, z]) => V(x, -0.77, z)),
        [
          [1.17, 0.5],
          [-1.17, 0.5],
          [1.17, -0.5],
          [-1.17, -0.5],
        ].map(([x, z]) => V(x, -0.54, z)),
        [
          [1.2, 1.15],
          [-1.2, 1.15],
          [1.2, -1.15],
          [-1.2, -1.15],
        ].map(([x, z]) => V(x, 0.1, z)),
      );
  // For parts that lie on the floor: their outermost points, so that any turn finds the floor.
  const GROUPS = [
      ['nozzle'],
      ['crown'],
      ['hood'],
      ['body'],
      ...['L', 'R'].flatMap((n) => [
        ['cheek' + n, 'cap' + n],
        ['arm' + n],
        ['fore' + n, 'rod' + n],
        ['hand' + n, 'fA' + n, 'fB' + n],
        ['thigh' + n],
        ['foot' + n],
        ['shin' + n],
      ]),
    ],
    rest = Object.fromEntries(names.map((n) => [n, new T.Matrix4().compose(J[n].position, J[n].quaternion, ONE)]));
  for (const n of ['L', 'R']) rest['cap' + n].premultiply(rest['cheek' + n]);
  const hullOf = (list) => {
    const inv = rest[list[0]].clone().invert(),
      pts = [],
      out = new Set();
    for (const n of list)
      for (const c of J[n].children)
        if (c.isMesh && !c.isInstancedMesh && c.name !== 'light in the gaps' && c.name !== 'face') {
          const A = c.geometry.attributes.position;
          m4.multiplyMatrices(inv, rest[n]);
          for (let i = 0; i < A.count; i++) pts.push(V().fromBufferAttribute(A, i).applyMatrix4(m4));
        }
    for (let i = 0; i < 420; i++) {
      const h = 1 - (2 * (i + 0.5)) / 420,
        k = sqrt(1 - h * h),
        d = v.set(cos(i * 2.4) * k, h, sin(i * 2.4) * k);
      let best = -1e9,
        at = null;
      for (const p of pts) {
        const s = p.dot(d);
        if (s > best) {
          best = s;
          at = p;
        }
      }
      out.add(at);
    }
    return [...out].filter(Boolean);
  };
  const HULLS = Object.fromEntries(GROUPS.map((g) => [g[0], hullOf(g)])),
    lowest = (n, turn) => {
      let y = 1e9;
      for (const p of HULLS[n]) y = min(y, w.copy(p).applyQuaternion(turn).y);
      return y;
    };
  // Where each group comes to lie when he bursts: x, z, and how it lies.
  const LIE = {
    nozzle: [6.0, 2.5, 0, 0.6, 0],
    crown: [-3.5, 1.6, PI, 0.5, 0.0],
    hood: [0.9, 2.3, 0, 0.3, 0],
    body: [2.8, -2.8, 0, 0.9, 0],
    cheekL: [4.6, 0.3, 0, 0.4, 0],
    cheekR: [-5.3, -0.7, 0, 0.4, 0],
    armL: [-0.4, -3.6, PI / 2, 0, 1.0],
    armR: [-3.4, -2.6, PI / 2, 0, -0.7],
    foreL: [0.6, -4.9, PI / 2, 0, 2.2],
    foreR: [-1.9, 4.5, PI / 2, 0, -1.2],
    handL: [4.0, 2.9, PI / 2, 0, 0.8],
    handR: [-4.2, 3.9, -PI / 2, 0, 0.5],
    thighL: [2.4, 5.2, PI / 2, 0, 0.3],
    thighR: [-6.0, 1.4, PI / 2, 0, 1.4],
    shinL: [4.2, 4.7, PI / 2, 0, -0.9],
    shinR: [0.2, 5.6, PI / 2, 0, 1.1],
    footL: [5.2, -1.6, 0, 1.9, 0],
    footR: [-2.4, -4.6, 0, 0.8, PI / 2],
  };
  // How: up with `v`, still after `T` seconds, `b` of its speed left after a bounce, whole turns. What is light comes down first, head and tub last and dead.
  const THUD = [1.36, 1.42];
  const FLY = {
    hood: { v: 11.8, T: 1.95, b: 0.2, turns: 1, shove: 1 },
    body: { v: 12.2, T: 1.9, b: 0.18, turns: 1, shove: 0.7 },
    crown: { v: 7.4, T: 1.75, b: 0.28, turns: 1, shove: 1.6 },
    nozzle: { v: 4.6, T: 1.62, b: 0.28, turns: 1, rattle: 1 },
    cheekL: { v: 6.2, T: 1.5, b: 0.4, turns: 2, shove: 1 },
    cheekR: { v: 6.8, T: 1.55, b: 0.4, turns: 2, shove: 1.2 },
  };
  const f0 = new T.Matrix4(),
    p0 = V(),
    r0 = new T.Quaternion(),
    end = new T.Quaternion(),
    roll = new T.Quaternion(),
    rel = {},
    face3 = V();
  // Group `g`, thrown from where it is now, `t` seconds ago.
  function toss(g, t, [X1, Z1, rx, ry, rz], { v: vy, T, b = 0.36, turns = 1, rattle = 0, shove = 0 }) {
    const n = g[0],
      jump = 1 - (1 - clamp01(t / 0.08)) ** 2;
    f0.copy(M[n]);
    f0.decompose(p0, r0, face3);
    for (const k of g) (rel[k] ??= m4.clone()).multiplyMatrices(m4.copy(f0).invert(), M[k]);
    end.setFromEuler(e.set(rx, ry, rz, 'YXZ'));
    if (rx && n !== 'crown') end.setFromEuler(e.set(rx, rz, 0, 'YXZ'));
    // Most of the way at once, then slower and slower; the turns go with the way, whole ones, so it starts from just how it stood.
    const ground = -lowest(n, end),
      [y, , hops] = thrown(t, p0.y + shove * jump, vy, ground, b),
      left = (1 - clamp01(t / T)) ** 2.4,
      k = 1 - left,
      way = 1 - (1 - clamp01(t / T)) ** 3 * (1 - 0.16 * shove * jump);
    v.set(Z1 - p0.z, 0.0, -(X1 - p0.x));
    if (v.lengthSq() < 0.01) v.set(1, 0, 0);
    roll.setFromAxisAngle(v.normalize(), -turns * TAU * left);
    q2.copy(r0).slerp(end, ease(k)).premultiply(roll);
    // A ring that comes to rest: the tilt runs round it, quicker and flatter, until it lies.
    if (rattle && hops > 0) {
      const s = clamp01(1 - t / T),
        A = 0.95 * s,
        f = 26 * (1 - s) ** 1.5 * 1.6;
      q2.premultiply(roll.setFromAxisAngle(v.set(cos(f), 0, sin(f)), A * ease(hops > 1 ? 1 : (y - ground) * 4 + 0.35)));
    }
    const low = -lowest(n, q2) + (n.startsWith('fore') ? 0.14 * k : n.startsWith('cheek') ? 0.04 * k : 0);
    f0.compose(w.set(mix(p0.x, X1, way), max(y, low), mix(p0.z, Z1, way)), q2, ONE);
    for (const j of g) M[j].multiplyMatrices(f0, rel[j]);
  }
  const pivot = V(),
    FL = new T.Matrix4();
  let held = null;
  let soft = false; // 'soft': tired eyes over a small round mouth
  const lastB = { on: false, r: 1 },
    quat = (o, a, b) => o.setFromUnitVectors(a, b),
    DOWN = V(0, -1, 0);

  function apply(skinned = true) {
    const t = P.t,
      k = P.shake * P.calm,
      puffed = 1 + (P.puffed ?? 0),
      loose = (n) => (burst >= 0 ? 0 : N[n].x);
    clock.value = t;
    dots.length = min(dots.length, P.dots ?? 99);
    blobs.length = min(blobs.length, P.blobs ?? 99); // apply() runs twice a picture and adds its own to both lists

    e.set(
      P.rx + loose('rx') + 0.013 * k * sin(t * 97),
      P.ry + 0.012 * k * sin(t * 71),
      P.rz + loose('rz') + 0.016 * k * sin(t * 83),
      'YXZ',
    );
    bodyQ.setFromEuler(e);
    // Feet first, then as high as both legs allow, and never through the floor.
    const feet = [0, 1].map((i) => {
      const n = i ? 'L' : 'R',
        Q = new T.Quaternion().setFromEuler(e.set(P['fp' + i], P['fw' + i], P['fr' + i], 'YXZ'));
      let low = 9;
      for (const p of UNDER) low = min(low, w.copy(p).applyQuaternion(Q).y);
      const pos = V(P['fx' + i], P['fy' + i] - low, P['fz' + i]);
      M['foot' + n].compose(pos, Q, ONE);
      return pos;
    });
    let y = BODY + P.y + (P.sit ? 0 : loose('y'));
    const reach = THIGH + SHIN - 0.015;
    for (let i = 0; i < 2; i++) {
      const s = sides[i],
        n = i ? 'L' : 'R';
      a3.set(s * HIP[0], HIP[1], 0).applyQuaternion(bodyQ);
      w.set(0, ANKLE, 0).applyMatrix4(M['foot' + n]);
      const dx = P.x + a3.x - w.x,
        dz = P.z + a3.z - w.z,
        far = min(dx * dx + dz * dz, reach * reach - 0.04);
      y = min(y, w.y + sqrt(reach * reach - far) - a3.y);
    }
    let low = 0;
    for (const p of KEEL) low = min(low, w.copy(p).applyQuaternion(bodyQ).y);
    y = max(y, -low + 0.005);
    middle.set(P.x, y, P.z);
    M.body.compose(middle, bodyQ, ONE);
    for (let i = 0; i < 2; i++) {
      const s = sides[i],
        n = i ? 'L' : 'R';
      a3.set(s * HIP[0], HIP[1], 0).applyMatrix4(M.body);
      b3.set(0, ANKLE, 0).applyMatrix4(M['foot' + n]);
      // If he hangs in the air or is pulled away, the foot comes along.
      const d = a3.distanceTo(b3);
      if (d > reach) {
        w.subVectors(a3, b3).multiplyScalar((d - reach) / d);
        feet[i].add(w);
        feet[i].y = max(0, feet[i].y);
        M['foot' + n].setPosition(feet[i]);
        b3.set(0, ANKLE, 0).applyMatrix4(M['foot' + n]);
      }
      const pole = face3
          .set(s * mix(0.35, 0.25, P.sit), mix(0.05, 1, P.sit), mix(1, 0.1, P.sit))
          .applyQuaternion(bodyQ),
        knee = bend(V(), a3, b3, THIGH, SHIN, pole),
        side = V(1, 0, 0).applyQuaternion(bodyQ);
      w.subVectors(knee, a3);
      v.subVectors(b3, knee);
      side.crossVectors(v, w);
      if (side.lengthSq() < 1e-5) side.set(1, 0, 0).applyQuaternion(bodyQ);
      if (side.dot(X.set(1, 0, 0).applyQuaternion(bodyQ)) < 0) side.negate();
      bone(M['thigh' + n], a3, knee, side);
      bone(M['shin' + n], knee, b3, side);
    }
    // Up through the sliding plates.
    const s1 = max(-0.02, P.s1 + loose('s1')),
      s2 = max(-0.02, P.s2 + loose('s2'));
    inOf(M.hood, M.body, 0, HOOD + s1, 0, 0.012 * k * sin(t * 61), 0, 0.012 * k * sin(t * 77));
    inOf(M.crown, M.hood, 0, CROWN + s2, 0);
    inOf(
      M.nozzle,
      M.crown,
      0,
      NOZZLE + P.rise,
      0,
      P.nod + P.tip + 0.6 * loose('tip'),
      P.spin,
      P.tip * 0.6 + 0.5 * loose('tip'),
    );
    // Cheeks: length and girth from the air in them; a hand that presses makes them short and wide.
    for (let i = 0; i < 2; i++) {
      const s = sides[i],
        n = i ? 'L' : 'R',
        c = max(-1, min(1.6, P['c' + i] + loose('c' + i) * clamp01(P['c' + i] * 2.5))),
        press = P['q' + i],
        sag = (P['g' + i] + loose('g' + i) * 0.5) * clamp01(air(c) * 2);
      inOf(M['cheek' + n], M.hood, s * CHEEK[0], CHEEK[1], CHEEK[2], 0, 0, s * (-PI / 2 - sag));
      cheekShape(n, c, press, burst < 0 ? 0 : tw(burst, 0, 0.5));
    }
    // Arms: reach for the wish, slide the rod if it is far, and let the hand turn as it was told.
    for (let i = 0; i < 2; i++) {
      const s = sides[i],
        n = i ? 'L' : 'R',
        H = (h) => P[h + i],
        hang = burst >= 0 ? 0 : 1;
      a3.set(s * SHOULDER[0], SHOULDER[1], SHOULDER[2]).applyMatrix4(M.body);
      const f = V(s * H('ax'), H('ay'), H('az'))
          .normalize()
          .transformDirection(M.body),
        pal = V(s * H('bx'), H('by'), H('bz')).transformDirection(M.body);
      pal.addScaledVector(f, -pal.dot(f)).normalize();
      const want = V(
        s * H('hx') + hang * s * N['hx' + i].x,
        H('hy') + hang * N['hy' + i].x,
        H('hz') + hang * N['hz' + i].x,
      ).applyMatrix4(M.body);
      want.addScaledVector(f, -PALM);
      want.y = max(want.y, 0.47 - min(0, f.y) * 1.08);
      let d = want.distanceTo(a3);
      const least = FORE + 0.13,
        most = FORE + ROD - 0.1,
        L2 = max(least, min(most, d - UPPER + 0.03)),
        full = UPPER + L2 - 0.004;
      if (d > full)
        want
          .sub(a3)
          .multiplyScalar(full / d)
          .add(a3);
      const elbow = bend(
          V(),
          a3,
          want,
          UPPER,
          L2,
          face3
            .set(s * 0.95, -0.55, -0.35 + 1.1 * clamp01((H('hy') - 1.2) / 0.9) * clamp01((H('hz') - 0.3) / 0.8))
            .lerp(w.set(s * 0.2, -0.6, 0.8), i ? P.elbow : 0)
            .lerp(w.set(s * 0.75, 0.25, -0.85), P.wing)
            .transformDirection(M.body),
        ),
        side = V().crossVectors(w.subVectors(elbow, a3), v.subVectors(want, elbow));
      if (side.lengthSq() < 1e-5) side.set(1, 0, 0).transformDirection(M.body);
      side.normalize();
      bone(M['arm' + n], a3, elbow, side);
      bone(M['fore' + n], elbow, want, side);
      M['rod' + n].copy(M['fore' + n]).setPosition(want);
      X.crossVectors(f, pal);
      M['hand' + n].makeBasis(X, f, pal).setPosition(want);
      const curl = H('cu'),
        solo = i ? (P.solo ?? 0) : (P.solo0 ?? 0);
      for (const [g, o] of [
        ['A', -s],
        ['B', s],
      ])
        inOf(
          M['f' + g + n],
          M['hand' + n],
          o * 0.18,
          0.58,
          0,
          curl + (g === 'B' ? 1.3 * solo : 0),
          0,
          -o * (0.04 + H('sp') * 0.45),
        );
    }
    // Head over heels in the bubble: everything turns round the middle of it.
    if (P.flip) {
      pivot.set(0, 1.2, 0.1).applyMatrix4(M.body);
      FL.makeRotationZ(P.flip);
      w.copy(pivot).applyMatrix4(FL);
      FL.setPosition(v.copy(pivot).sub(w));
      for (const n of names) M[n].premultiply(FL);
    }
    // What has come off, and at last everything.
    mouth.set(0, MOUTH, 0).applyMatrix4(M.nozzle);
    upAxis.set(0, 1, 0).transformDirection(M.nozzle);
    const lost_ = !!J.nozzle.userData.off,
      bare = off.nozzle > 0;
    if (lost_ && !bare) mouth.set(0, 0.98, 0).applyMatrix4(M.crown); // a blow took the ring: he blows from the bare thread
    if (bare) {
      inOf(M.nozzle, M.crown, 0, NOZZLE + 0.36, 0, 0, -3 * TAU, 0);
      toss(['nozzle'], off.nozzle, [2.75, 2.7, 0, 0.6, 0], { v: 5.6, T: 1.75, b: 0.28, rattle: 1 });
    }
    if (off.cheek > 0) runaway(off.cheek);
    if (burst >= 0)
      for (const [i, g] of GROUPS.entries())
        toss(
          g,
          burst,
          LIE[g[0]],
          FLY[g[0]] ?? {
            v: 3.6 + 3.4 * rnd(i, 4),
            T: 1.5 + 0.15 * rnd(i, 2),
            b: 0.34,
            turns: 1 + round(rnd(i)),
            shove: 0.4,
          },
        );
    for (const n of names) if (!n.startsWith('cap')) show(n);
    if (puffed !== 1 && burst < 0) {
      J.body.scale.setScalar(puffed);
      J.hood.scale.setScalar(puffed);
    }
    // Slime in the throat: a skin that bulges and sinks.
    const blownUp = B?.up,
      lid = blownUp ? 0.02 : P.goo + loose('goo');
    const back = lost_ ? 1 : bare ? tw(off.nozzle, 0, 0.16) : 0;
    inOf(
      m4,
      bare || lost_ ? M.crown : M.nozzle,
      0,
      bare ? mix(NOZZLE + 0.36 + MOUTH - 0.16, 0.9, back) : lost_ ? 0.9 : MOUTH - 0.16,
      0,
    );
    m4.decompose(J.slime.position, J.slime.quaternion, J.slime.scale);
    const g = bare || lost_ ? mix(0.62, 0.455, back) : 0.7;
    J.slime.scale.set(g, max(0.03, abs(lid)) * (lid < 0 ? -1 : 1), g);
    me.slime.visible = burst < 0;
    if (lid < 0) (J.slime.scale.set(g, 0.05, g), J.slime.position.addScaledVector(upAxis, lid * 0.5));
    // Light behind the gaps.
    const L = P.light * (0.8 + 0.2 * sin(t * 53));
    for (const m of me.lights) {
      m.visible = L > 0.02;
      m.material.color.setRGB(0.35 * L, 2.2 * L, 0.06 * L);
    }
    boxes();
    bubble(t);
    small(t);
    Object.assign(live, { dizzy: P.dizzy ?? 0, steam: P.steam ?? 0, leak: P.leak ?? 0 });
    const F = P.F,
      face = me.face;
    if (F) {
      if (F.mood === 'soft') {
        if (!soft) face.express('shock');
        face.express('blink', F.k);
      } else face.express(F.mood, F.k);
      soft = F.mood === 'soft';
      face.look(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
      face.brow = F.brow;
      face.glow = F.glow;
      face.flash = clamp01(S.flash ?? 0);
      face.reduce = !!S.reduce;
    }
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
    void skinned;
  }
  // The box and its twin, which is made of the same meshes when it is first needed.
  let twin = null,
    other = false;
  function boxes() {
    J.post.visible = !!box;
    if (box && !twin) {
      twin = J.box.clone(true);
      for (const m of twin.children) {
        m.visible = true;
        m.castShadow = true;
      }
      J.all.add(twin);
    }
    if (!box || !twin) {
      J.box.visible = false;
      if (twin) twin.visible = false;
      return;
    }
    // Which of the two is which does not show, so they take turns: what stands on the shelf stays that very box.
    const pair = [J.box, twin];
    twin.children.forEach((m, i) => {
      m.material = J.box.children[i].material;
    });
    (other ? pair.reverse() : pair).forEach((g, i) => {
      const b = box[i];
      g.visible = !!b;
      if (b) {
        g.position.set(b.x, b.y, b.z);
        g.rotation.set(0, b.ry, b.rz);
        g.scale.setScalar(max(0.01, b.k ?? 1));
      }
    });
  }
  // `slack`: off its seat, an empty cheek is a floppy bag. One that a blow has torn off (kit/burst.js) keeps the shape it had.
  function cheekShape(n, c, press, slack = 0) {
    const full = air(c),
      l = mix(long(c, press), max(0.2, long(c, press)), slack),
      open = clamp01(full * 3);
    if (!J['cheek' + n].userData.off) {
      me.bellows[n].set(
        l,
        mix(mix(0.47, 0.7 + 0.4 * full, open) * (1 + 0.2 * press), 0.7 + 0.4 * full, slack),
        mix((0.13 + 0.08 * full) * open * (1 + 0.3 * press), 0.13 + 0.08 * full, slack),
      );
      J['cap' + n].position.set(0, l, 0);
    }
    inOf(M['cap' + n], M['cheek' + n], 0, l, 0);
  }
  // The cheek goes off like a balloon somebody let go of, and lies down flat.
  const GO = 0.82,
    LAND = 0.285,
    LIP = 0.8;
  function runaway(t) {
    const k = clamp01(t / GO),
      n = 'cheekR',
      s = 1 - (1 - clamp01(t / (GO + LAND + 0.25))) ** 1.6;
    let c = 1.2 * (1 - k) - 0.8 * k;
    f0.copy(M[n]);
    f0.decompose(p0, r0, face3);
    const path = (u, o) => {
      const a = u * 11,
        e = 1 - u;
      return o.set(
        mix(p0.x - 0.3, -3.3, u) - 0.9 * sin(a) * u * e * 3,
        mix(p0.y, 3.4, u) + 1.9 * sin(PI * u) + 0.75 * (cos(a) - 1) * e,
        mix(p0.z, 1.9, u) + 1.3 * sin(a * 0.8) * e * u * 3,
      );
    };
    // One turn that goes with the curls of its way (its mouth points -x at first, up at last) and slows down towards the floor.
    end
      .setFromAxisAngle(w.set(0, 0, 1), -PI / 2)
      .multiply(r0)
      .slerp(roll.setFromEuler(e.set(0, 0.5, 0)), ease(s));
    q2.setFromAxisAngle(w, PI / 2 + 3.5 * PI * s).multiply(end);
    if (t < GO) {
      path(k, a3);
      M[n].compose(a3, q2, ONE);
    } else {
      // Out of air. It drops at the speed it has, lands on its rim, hops once and flops over flat.
      const l = t - GO;
      path(1, a3);
      path(0.98, b3);
      w.subVectors(a3, b3).divideScalar(0.02 * GO);
      const [y, way] = thrown(l, a3.y, w.y, 0.05, 0.26),
        up = 1 - 2 * (q2.x * q2.x + q2.z * q2.z),
        low = sqrt(max(0, 1 - up * up)) * LIP + 0.05;
      M[n].compose(v.set(a3.x + 0.12 * w.x * way, max(y, low), a3.z + 0.12 * w.z * way), q2, ONE);
      c = -0.9;
    }
    cheekShape('R', c, t < GO + LAND ? 0 : 0.45 * exp(-(t - GO - LAND) * 6), ease(t / 0.15));
  }
  const loose_ = (n) => (burst >= 0 ? 0 : N[n].x);
  const inn = V(),
    bubbleQ = new T.Quaternion(),
    dirB = V();
  function bubble(t) {
    const m = me.skin.mesh,
      g = P.dome,
      puff_ = g * (1 + 0.45 * (P.goo + loose_('goo') - 0.16));
    if (!B && g > 0.04 && !(off.nozzle > 0))
      B = { up: 1, r: mix(0.52, 1.24, puff_), d: mix(-0.25, 0.86, puff_), re: 0.7, flat: -0.08 * min(1, g) };
    m.visible = !!B && burst < 0;
    if (!m.visible) {
      lastB.on = false;
      return;
    }
    let { r, d = r, re = 0, pinch = 0, thin = 0, up, sag = 0, flat = 0 } = B;
    if (J.nozzle.userData.off) re *= 0.66;
    if (up) {
      // Sitting on his ring: the neck hangs on the mouth, the rest stands up over it.
      dirB
        .copy(upAxis)
        .lerp(v.set(0, 1, 0), 0.35 * (1 - sag))
        .normalize();
      if (sag) {
        dirB.y -= 0.9 * sag;
        dirB.normalize();
      }
      if (B.on) {
        v.fromArray(B.on).applyMatrix4(M.hood).sub(mouth);
        d = v.length();
        dirB.copy(v).normalize();
      }
      inn.copy(mouth).addScaledVector(dirB, d);
      inn.addScaledVector(upAxis, -0.06);
      bubbleQ.setFromUnitVectors(DOWN, v.subVectors(mouth, inn).addScaledVector(upAxis, -0.06).normalize());
    } else if (B.on) {
      inn.fromArray(B.on).applyMatrix4(M.hood);
      inn.y = max(r * 1.25, inn.y - B.drop);
      bubbleQ.setFromUnitVectors(DOWN, v.set(0, 1, 0));
    } else {
      inn.set(B.x, B.y, B.z);
      if (B.hug) {
        inn.lerp(v.set(0, 1.2, 0.1).applyMatrix4(M.body), B.hug);
      }
      inn.y = max(
        inn.y,
        d *
          (B.a !== undefined
            ? 1 + 0.6 * (max(-0.75, B.a + W.a.x) + abs(W.e.x) + 0.03)
            : B.hug
              ? 1.02 + 1.25 * max(0, W.a.x) * (1 - 0.68 * B.hug) + 0.1 * (1 - B.hug)
              : 1.1) +
          0.02,
      );
      if (B.follow !== null && B.follow !== undefined) {
        inn.set(0, 0.98 + r + B.follow, 0.05);
        const h = v.set(-0.18, 1.04, 0.05).applyMatrix4(M.handL);
        inn.set(h.x, h.y + r + B.follow + 0.02, h.z);
      }
      bubbleQ.identity();
    }
    const o = 1 - 0.68 * (B.hug ?? 0);
    m.position.copy(inn);
    m.quaternion.copy(bubbleQ);
    const calm = P.calm,
      i = 0.022 * calm;
    me.skin.shape({
      r,
      d,
      re,
      pinch,
      thin,
      a: max(-0.75, flat + (B.a ?? 0) + o * W.a.x) + i * sin(t * 6.1),
      b: o * W.b.x + i * sin(t * 7.7 + 1),
      c: o * W.c.x + i * sin(t * 4.3),
      s: o * W.s.x + i * cos(t * 3.9),
      e: o * W.e.x + 0.5 * i * sin(t * 9.1),
    });
    lastB.on = true;
    lastB.r = r;
    // Little ones ride inside, up along the skin and down through the middle.
    if (r > 0.9)
      for (let j = 0; j < 7; j++) {
        const u = frac(t * (0.07 + 0.05 * rnd(j)) + rnd(j, 3)),
          a = j * 2.4 + t * 0.25,
          R = r * (0.35 + 0.5 * rnd(j, 5)),
          rr = r * (0.04 + 0.045 * rnd(j, 1));
        dot(
          inn.x + cos(a) * R * sin(PI * u),
          inn.y + (u * 1.6 - 0.8) * r * 0.95 * (1 + 0.7 * min(0, B.a ?? 0)),
          inn.z + sin(a) * R * sin(PI * u),
          rr * min(1, u * 8, (1 - u) * 8),
        );
      }
  }
  function small(t) {
    const s = me.small,
      d = me.drops;
    s.count = dots.length;
    s.visible = d.visible = true;
    dots.forEach(([x, y, z, r, on], i) => {
      w.set(x, y, z);
      if (on) w.applyMatrix4(M[on]);
      q.setFromEuler(e.set(0, i * 1.7, 0));
      const j = 0.07 * sin(t * 17 + i * 2.1) * P.calm;
      s.setMatrixAt(i, m4.compose(w, q, v.set(r * (1 - j), r * (1 + j), r * (1 - j))));
    });
    s.instanceMatrix.needsUpdate = true;
    if (!dots.length) s.visible = false;
    if (P.coat > 0 && burst < 0)
      SPOTS.forEach(([on, x, y, z, a, rx, rz], i) => {
        const r = a * P.coat,
          run_ = (0.1 + 0.3 * ease(P.wet * (0.35 + 0.5 * rnd(i)))) * P.coat;
        inOf(m4, M[on], x, y, z, rx, 0, rz);
        const side = rx || !rz ? (abs(x) > 1.6 ? 1 : 0) : 1;
        const S = (w, h) => (side ? [0.06, h, w] : [w, h, 0.06]);
        for (const [dx, dy, w, h] of [
          [0, 0, r, r * 0.42],
          [r * 0.25, -run_ * 0.75, r * 0.42, run_ * 0.95],
          [-r * 0.5, -run_ * 0.3, r * 0.3, run_ * 0.55],
        ]) {
          a3.set(side ? 0 : dx, dy - 0.5 * (1 - P.coat), side ? dx : 0).applyMatrix4(m4);
          if (blobs.length < 46)
            blobs.push([a3.x, a3.y, a3.z, ...S(w, h), null, new T.Quaternion().setFromRotationMatrix(m4)]);
        }
      });
    else if (P.wet > 0 && burst < 0) blob(0.5, 0.44, 0.75, 0.24, 0.09, 0.22, 'crown');
    d.count = blobs.length;
    blobs.forEach(([x, y, z, sx, sy, sz, on, turn], i) => {
      w.set(x, on || turn ? y : max(y, sy), z);
      q.identity();
      if (turn) q.copy(turn);
      if (on) {
        w.applyMatrix4(M[on]);
        q.setFromRotationMatrix(M[on]);
      }
      d.setMatrixAt(i, m4.compose(w, q, v.set(sx, sy, sz)));
    });
    d.instanceMatrix.needsUpdate = true;
    if (!blobs.length) d.visible = false;
  }

  // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows joint by joint (gravitydrop/seam.js), so his own fade is off then.
  let downed = false;
  const seam = makeSeam(
    me,
    'body>hood>crown>nozzle hood>cheek* hood>slime body>arm*>fore*>rod*>hand*>fA* hand*>fB* body>thigh*>shin*>foot*',
  );
  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      key = k + (s.mode ?? '') + (s.extra?.act ?? '') + (k === 'idle' && s.move > 0.01 ? 'go' : ''),
      still = k === 'idle' && !!s.extra?.calm && !(s.move > 0.01);
    if (!still && resting) wasIdle = t;
    if (still && (!resting || t < rested || t - wasT > 1)) rested = t;
    resting = still;
    aim(s);
    // The bubble on his finger does not vanish when somebody comes: it bursts.
    if (key !== wasK && wasK === 'idle' && held && !B && t - wasT < 0.12) lost = { t, at: held };
    if (lost && (t < lost.t || t - lost.t > 0.8)) lost = null;
    if (lost) {
      splash(t - lost.t, ...lost.at, 0.5, 9, 0.8);
      P.blobs = blobs.length;
    }
    held =
      B && !B.up && k === 'idle' ? [me.skin.mesh.position.x, me.skin.mesh.position.y, me.skin.mesh.position.z] : null;
    // What was cut short fades into what comes next; blows land on their first frame.
    other = key === 'acthelps' && key === wasK && t >= wasT && t - wasT < 0.12 && other !== (s.p ?? 0) < wasP - 0.5;
    wasP = s.p ?? 0;
    if (key !== wasK || t < wasT) {
      downed = seam.next(s, wasK, wasT);
      from = !downed && !['ouch', 'die'].includes(k) && t >= wasT && t - wasT < 0.12 && !old.over ? old : null;
      start = t;
    }
    wasK = key;
    wasT = t;
    if (burst >= 0) P.over = 1;
    const left = from ? 1 - ease((t - start) / 0.14) : 0,
      goal = left > 0 ? { ...P } : P;
    if (left > 0)
      for (const n of BLEND) {
        let f = from[n];
        if (n === 'spin') f -= TAU * round((f - P[n]) / TAU);
        P[n] = mix(P[n], f, left);
      }
    if (from && (k === 'idle' || abs(start - wasIdle) < 0.05))
      P.dome = mix(goal.dome, from.dome, 1 - ease((t - start) / 0.32));
    if (left > 0 && left < 1 && !P.lift && !from.lift)
      for (let i = 0; i < 2; i++) {
        const way =
          hypot(goal['fx' + i] - from['fx' + i], goal['fz' + i] - from['fz' + i]) +
          0.6 * abs(goal['fw' + i] - from['fw' + i]);
        if (way > 0.02) P['fy' + i] += min(0.34, 0.06 + way * 0.5) * sin(PI * left);
      }
    seam.free();
    apply();
    seam.mend(S.time ?? 0);
  }
  const BLEND = Object.keys(fresh()).filter((n) => !['wet', 'coat', 'light', 'flip'].includes(n));

  // ---- things that happen once: [second, what]
  const K = (n) => J[n],
    steam = (n = 4, r = 0.16, speed = 1.6, y = 1.5, dir = [0, 1, 0]) =>
      me.fx?.emit('puff', { on: J.crown, x: 0, y, z: 0, dir, kind: 'steam', n, r, speed }),
    dust = (x, z, n = 4, r = 0.2) => me.fx?.emit('puff', { on: me.root, x, y: 0.05, z, n, r }),
    kick = (n, a) => {
      W[n].v += a * P.calm;
    };
  const whirl = (r, y = 1.9) =>
      me.fx?.emit('slash', {
        on: J.crown,
        x: 0,
        y,
        z: 0,
        axis: [0.1, -1, 0.05],
        dir: [cos(y * 7), 0, sin(y * 7)],
        r,
        sweep: 4.2,
        wide: 0.05,
        life: 0.32,
        color: 'cream',
      }),
    ring = (x, y, z, r) =>
      me.fx?.emit('slash', {
        on: me.root,
        x,
        y,
        z,
        axis: [0.2, 1, 0.1],
        dir: [0, 0, 1],
        r,
        sweep: 5.6,
        wide: 0.05,
        life: 0.24,
        color: 'cream',
      });
  const CUES = {
    notice: [[0.02, () => steam(3, 0.1)]],
    wind: [
      [0.05, () => whirl(0.75, 2.6)],
      [0.16, () => whirl(0.62, 2.2)],
      [0.27, () => whirl(0.5, 1.9)],
      [0.52, () => steam(3, 0.09, 1, 0.3, [1, 0.3, 0])],
      ...BLOWS.flatMap((a) => [
        [
          a + 0.1,
          () => {
            kick('a', 1.8);
            kick('b', 1);
            dust(-1, 0, 2, 0.13);
            dust(1, 0, 2, 0.13);
          },
        ],
      ]),
    ],
    strike: [
      [
        HIT + 0.005,
        () => {
          me.fx?.emit('slam', { on: me.root, x: END[0], y: 0, z: END[2], r: 1.7, cracks: false });
          ring(END[0], 0.35, END[2], 2.3);
          dust(END[0] + 1.6, END[2] + 0.8, 4, 0.24);
          dust(END[0] - 1.6, END[2] + 0.8, 4, 0.24);
          W.b.v += 1.5;
          N.tip.v += 5;
          N.goo.v += 7;
          N.s2.v += 3;
        },
      ],
      [LEAVE + 0.02, () => ring(END[0], 0.6, END[2], 1.2)],
      [
        0.01,
        () => {
          kick('a', -4.5);
          kick('e', 3);
          steam(3, 0.12);
        },
      ],
      ...PUFFS.map((a) => [
        a,
        () => {
          steam(6, 0.2, 2.6, 1.6, [0, 1, 0.25]);
          kick('a', 2.6);
          kick('c', -1.6);
        },
      ]),
    ],
    strikebare: [
      [0.03, () => steam(3, 0.12, 1, 1.0)],
      [
        NOSE,
        () => {
          me.fx?.emit('slash', {
            on: J.hood,
            at: [0, 0.6, 1.9],
            axis: [0, 0, 1],
            dir: [0, 1, 0],
            r: 0.24,
            sweep: 5.8,
            wide: 0.03,
            life: 0.16,
            color: 'cream',
          });
          N.rx.v -= 2;
          N.s1.v += 3;
        },
      ],
    ],
    recoverbare: [
      ...[0, 0.13, 0.26, 0.39].map((a) => [AGAIN - D.strike + a, () => steam(2, 0.09, 1.0, 1.15, [0, 0.8, 0.6])]),
      ...[0.4, 1.56, 2.72].map((a) => [a, () => steam(2, 0.1, 0.8, 1.1, [0, 0.3, 1])]),
    ],
    recover: [
      ...CLAPS.map((a) => [a, () => me.fx?.emit('puff', { on: J.body, x: 0, y: 0.3, z: 2.3, n: 4, r: 0.13 })]),
      [0.78, () => kick('a', -1.6)],
      [
        REC.plop,
        () => {
          kick('a', 4);
          kick('b', 2.5);
          ring(SIDE, 2.4, 0, 1.4);
        },
      ],
      [REC.plop + 0.5, () => kick('c', 2)],
      [
        REC.boot,
        () => {
          kick('a', -4.5);
          kick('c', 2);
          ring(SIDE * 0.9, 1.3, 0.3, 0.7);
        },
      ],
      [REC.plop + 1.0, () => kick('s', 3)],
      [REC.plop + 2.0, () => kick('s', -3)],
      [
        REC.burst,
        () => {
          ring(0, 4.8, 0, 1.6);
          me.fx?.emit('puff', { on: me.root, x: 0, y: 4.8, z: 0.2, kind: 'steam', n: 6, r: 0.24, speed: 2.4 });
        },
      ],
      [
        REC.land,
        () => {
          dust(0, 0.3, 9, 0.3);
          N.s1.v += 5;
          N.s2.v += 4;
          N.hy0.v += 7;
          N.hy1.v += 7;
          N.c0.v += 5;
          N.c1.v -= 5;
        },
      ],
      [
        REC.hic,
        () => {
          N.s2.v += 3;
        },
      ],
      [REC.pop, () => pop('crown', [0.02, -0.55, 2.0], 0.14)],
    ],
    recoverspit: [
      [DUD.drop - D.spit + FAIL, () => steam(2, 0.09, 0.8, 1.4, [0, 0.4, 1])],
      [DUD.plop - D.spit + FAIL, () => ring(0, 0.12, PLOP, 0.5)],
    ],
    windspit: [[0.05, () => whirl(0.6, 2.2)]],
    strikespit: [
      ...SHOTS.map((a) => [a, () => steam(5, 0.18, 2.6, 1.45)]),
      [FAIL + 0.05, () => steam(3, 0.12, 0.8, 1.5)],
      ...SHOTS.map((a, i) => [a + 1.3, () => ring(sin(AIM[i]) * 6.8, 0.7, cos(AIM[i]) * 6.8 - 0.3, 0.35)]),
    ],
    panic: [0.2, 0.5, 0.8, 1.1, 1.35].map((a, i) => [
      a,
      () => {
        dust(i % 2 ? 1 : -1, 0, 2, 0.13);
        steam(2, 0.12, 1.6, 1.9);
      },
    ]),
    gasp: [[0.02, () => whirl(0.5, 2)]],
    ouch: [
      [
        0.0,
        () => {
          N.c0.v += 6;
          N.c1.v += 6;
        },
      ],
      [0.36, () => pop('crown', [0, -0.2, 1.6], 0.12)],
    ],
    laugh: [[1.9, () => steam(2, 0.1)]],
    actdisarmed: [
      [0.0, () => me.fx?.emit('clink', { on: J.crown, x: 0.9, y: 0.6, z: 0.4, dir: [0.7, 0.2, 0.6], r: 0.42 })],
      [0.07, () => ring(0, TOP + 0.5, 0, 0.7)],
      [0.06, () => me.fx?.emit('sparks', { on: J.crown, x: 0, y: 0.6, z: 0.8, dir: [0, 0.4, 1], n: 14 })],
      [
        RINGOFF,
        () => {
          steam(6, 0.2, 2.2, 1.0);
        },
      ],
      [RINGOFF + 1.03, () => dust(2.7, 2.5, 4, 0.16)],
      ...[0, 0.13, 0.26, 0.39].map((a) => [PFFT + a, () => steam(2, 0.09, 1.0, 1.15, [0, 0.8, 0.6])]),
      [
        SLIP,
        () => {
          me.fx?.emit('puff', {
            on: J.hood,
            x: -1.9,
            y: 1,
            z: 0,
            dir: [-1, 0.2, 0],
            kind: 'steam',
            n: 6,
            r: 0.2,
            speed: 2.2,
          });
          N.rz.v -= 2.5;
          N.c1.v += 5;
        },
      ],
      ...[0.12, 0.24, 0.36, 0.48, 0.6, 0.72].map((a) => [
        SLIP + a,
        () =>
          me.fx?.emit('puff', {
            on: J.cheekR,
            x: 0,
            y: -0.15,
            z: 0,
            dir: [0, -1, 0],
            kind: 'steam',
            n: 2,
            r: 0.1,
            speed: 1.2,
          }),
      ]),
      [SLIP + GO + LAND, () => dust(-3.4, 2.0, 5, 0.17)],
    ],
    acthelps: [
      [
        0.22,
        () => {
          steam(3, 0.1, 1.4, 1.6, [0.5, 0.6, 0]);
        },
      ],
      [0.86, () => ring(POST[0], POST[1] + 0.6, POST[2], 0.7)],
      [
        SEND + 1.38,
        () => {
          kick('a', -4);
        },
      ],
      ...[1.95, 2.42, 2.9].map((a) => [
        SEND + a,
        () => {
          steam(3, 0.13, 1.6, 1.6, [0, 1, 0.5]);
          kick('a', 1.8);
        },
      ]),
      [SEND + 3.72, () => ring(POST[0], POST[1] + 0.6, POST[2], 0.6)],
    ],
    die: [
      [
        0.0,
        () =>
          me.fx?.emit('chips', { on: J.hood, x: 0, y: 1, z: 1.6, dir: [0, 0.3, 1], n: 6, colors: ['red', 'yellow'] }),
      ],
      [0.45, () => steam(4, 0.16)],
      [0.75, () => steam(5, 0.2)],
      [
        BANG,
        () => {
          me.fx?.emit('slam', { on: me.root, x: 0, y: 0, z: 0, r: 1.9 });
          ring(0, 3.4, 0, 1.7);
          me.fx?.emit('puff', { on: me.root, x: 0, y: 3.2, z: 0, kind: 'steam', n: 12, r: 0.4, speed: 3 });
          me.fx?.emit('chips', {
            on: me.root,
            x: 0,
            y: 3.4,
            z: 0,
            n: 18,
            speed: 5,
            colors: ['red', 'yellow', '#6fd40c', 'blue'],
          });
        },
      ],
      [
        BANG + 0.95,
        () => {
          dust(4.6, 0.3, 2, 0.15);
          dust(-3.6, 3, 2, 0.15);
        },
      ],
      [BANG + 1.17, () => dust(-3.5, 1.6, 5, 0.22)],
      [
        BANG + THUD[0],
        () => {
          dust(2.0, -2.0, 7, 0.32);
          dust(3.6, -1.8, 4, 0.26);
        },
      ],
      [
        BANG + THUD[1],
        () => {
          dust(-0.6, 3.6, 7, 0.34);
          dust(2.6, 3.6, 7, 0.34);
        },
      ],
    ],
  };
  const pop = (n, at, r) =>
    me.fx?.emit('slash', {
      on: K(n),
      at,
      axis: [0, 0, 1],
      dir: [0, 1, 0],
      r,
      sweep: 5.8,
      wide: 0.02,
      life: 0.16,
      color: 'cream',
    });
  const LAST = {
    notice: 0.5,
    wind: D.wind,
    strike: D.strike,
    recover: D.rec,
    strikebare: D.strike,
    recoverbare: D.rec,
    recoverspit: D.spitRec,
    windspit: D.spitWind,
    strikespit: D.spit,
    panic: D.panic,
    gasp: D.gasp,
    ouch: 1,
    laugh: D.laugh,
    actdisarmed: D.off,
    acthelps: D.help,
    die: D.die,
  };
  function cues() {
    const key =
        S.phase +
        (S.mode === 'spit' ? 'spit' : ringless() && (S.phase === 'strike' || S.phase === 'recover') ? 'bare' : '') +
        (S.phase === 'act' ? (S.extra?.act ?? '') : ''),
      u = clamp01(S.p ?? 0) * (LAST[key] ?? 1);
    if (key !== cueKey || u < cueAt) {
      cueAt = -1e-6;
      cueKey = key;
    }
    for (const [at, what] of CUES[key] ?? []) if (at > cueAt && at <= u && u - at < 0.2) what();
    cueAt = u;
  }

  // ---- time passes
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    back = new T.Quaternion(),
    root = V(),
    rootWas = V(),
    bw = V(),
    bv = V(),
    ba = V();
  let seen = 0,
    bseen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1;
      cues();
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      // How his head is thrown about, in his own frame: everything loose lags behind it.
      top.set(0, 1.6, 0).applyMatrix4(M.body).add(root);
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        v.copy(top).sub(was).divideScalar(dt);
        acc
          .copy(v)
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 220);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(top);
      acc.applyQuaternion(back.copy(bodyQ).invert());
      const k = P.calm,
        a = acc.multiplyScalar(k);
      if (burst < 0) {
        run(N.rx, dt, P.rx, -a.z * 0.05);
        run(N.rz, dt, P.rz, a.x * 0.05);
        run(N.y, dt, P.sit ? 0 : P.y, 0);
        run(N.s1, dt, P.s1, -a.y * 0.1);
        run(N.s2, dt, P.s2, -a.y * 0.14);
        run(N.c0, dt, P.c0, a.x * 0.35);
        run(N.c1, dt, P.c1, -a.x * 0.35);
        run(N.g0, dt, P.g0, a.y * 0.25);
        run(N.g1, dt, P.g1, a.y * 0.25);
        run(N.goo, dt, P.goo, -a.y * 0.22);
        run(N.tip, dt, P.tip, a.x * 0.1 - a.z * 0.1);
        for (let i = 0; i < 2; i++) {
          run(N['hx' + i], dt, P['hx' + i], -a.x * sides[i] * 0.1);
          run(N['hy' + i], dt, P['hy' + i], -a.y * 0.12);
          run(N['hz' + i], dt, P['hz' + i], -a.z * 0.1);
        }
        if (P.s1 + N.s1.x < 0) {
          N.s1.x = -P.s1;
          if (N.s1.v < 0) {
            if (N.s1.v < -2.5) N.s2.v += 1.5;
            N.s1.v *= -0.3;
          }
        }
        if (P.s2 + N.s2.x < 0) {
          N.s2.x = -P.s2;
          if (N.s2.v < 0) N.s2.v *= -0.3;
        }
      }
      // The skin of the bubble.
      if (lastB.on) {
        bw.copy(me.skin.mesh.position).add(root);
        ba.set(0, 0, 0);
        if (bseen && bw.distanceTo(v.copy(top3)) < 30 * dt + 0.3) {
          v.copy(bw).sub(top3).divideScalar(dt);
          ba.copy(v)
            .sub(bv)
            .divideScalar(max(dt, 1 / 60))
            .clampLength(0, 120);
          if (bseen < 2) ba.set(0, 0, 0);
          bv.copy(v);
          bseen = 2;
        } else {
          bv.set(0, 0, 0);
          bseen = 1;
        }
        top3.copy(bw);
      } else {
        bseen = 0;
        ba.set(0, 0, 0);
        for (const n in W) {
          W[n].x *= 0.8;
          W[n].v *= 0.8;
        }
      }
      const o = 0.16 / max(0.5, lastB.r);
      run(W.a, dt, 0, -ba.y * o);
      run(W.b, dt, 0, (abs(ba.x) - abs(ba.z)) * o * 0.3);
      run(W.c, dt, 0, ba.z * o);
      run(W.s, dt, 0, ba.x * o);
      run(W.e, dt, 0, ba.y * o * 0.4);
      const n = floor(((S.time ?? 0) + 1.3) / 3.1);
      if (n !== winks) {
        winks = n;
        if (S.phase === 'idle') me.face?.blink?.();
      }
      seam.free();
      apply();
      seam.mend(S.time ?? 0);
    }
    me.face?.tick?.(dt);
  }
  const top3 = V();
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      N.rx.v += 3 * z * power;
      N.rz.v -= 3 * x * power;
      N.s1.v += 3 * power;
      N.s2.v += 3 * power;
      N.c0.v -= 6 * power;
      N.c1.v += 6 * power;
    },
  };
}
