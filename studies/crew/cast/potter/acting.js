// How the potter moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// Solved, not faked: a hand is a place, the way its fingers point and the way its palm looks, and the arm finds it; legs are pistons between hip and shoe;
// the rings hang in each other; the wheel stays level while he sways under it; what the wheel loses in spin, he gets.
import * as T from 'three';
import { ease, clamp01, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { springOf as spring, run } from '../../kit/springs.js';
import { reach, where, toss, Floor } from '../../kit/acting/floor.js';
import { HIPS, TURN, HIP, ANKLE, WHEEL, DISC, RISE, RINGS, UPPER, FORE } from './model.js';
import { weld } from '../../kit/weld.js';
const { exp, hypot, floor, round } = Math,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z)),
  TAU = 2 * PI;
export const CARD = {
  name: 'Potter',
  line: 'A sculptor who thinks everybody could do with a little improving, starting with you.',
  weapon:
    'Pulls his steel rings up into a tower, dislikes it, slaps it flat and throws it round the room like a discus',
  tool: 'After the throw he stands bent over sideways, admiring it: hit the steel cross pin under his wheel. The wheel drops off his head.',
  helps: 'Bends the crooked wheels of the town carts round again, and is terribly fussy about it',
  size: [1.9, 3.2, 11],
};
const act = (what, time) => [['act', time, { extra: { act: what } }]],
  WIND = 2.9,
  STRIKE = 1.1,
  RECOVER = 5.05,
  FLIGHT = 2.0,
  LET = 0.42,
  BRAKE = 0.56,
  HOME = FLIGHT - (1 - LET) * STRIKE;
export const REEL = {
  'Discus!': [
    ['notice', 0.42],
    ['wind', WIND],
    ['strike', STRIKE],
    ['recover', RECOVER],
  ],
  'Improve you!': [
    ['notice', 0.3],
    ['wind', 1.3, { mode: 'clap' }],
    ['strike', 0.5, { mode: 'clap' }],
    ['recover', 2.2, { mode: 'clap' }],
  ],
  Walk: [['idle', 2.8, { move: 1 }]],
  Fidget: [['idle', 8, { calm: true }]],
  Laugh: [['laugh', 1.9]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.6]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: act('disarmed', 5.4),
  Surrender: act('surrender', 4.6),
  Helps: [...act('helps', 4), ...act('helps', 4)],
  'Knocked out': [['die', 2.2]],
};
const SPEED = 1.3 / SCALE,
  STRIDE = 1.9,
  REST = 0.85;
// A hand: wrist, fingers' way, palm's way (all for the left; the right one is its mirror), curl, spread, thumb, and where the elbow goes.
const HAND = ['x', 'y', 'z', 'dx', 'dy', 'dz', 'nx', 'ny', 'nz', 'cu', 'sp', 'th', 'ox', 'oy', 'oz'],
  hand = (x, y, z, f, n, cu = 0.3, sp = 0.05, th = 0.2, o = [0.9, -0.1, -0.6]) => [
    x,
    y,
    z,
    ...f,
    ...n,
    cu,
    sp,
    th,
    ...o,
  ];
const HANG = hand(2.6, 2.6, 0.75, [0.05, -0.9, 0.4], [-1, 0, 0.25], 0.45),
  CUP = hand(1.84, 5.4, 0.15, [-0.08, 1, 0.05], [-1, -0.08, 0], 0.12, 0.12, 0.5),
  TOP = hand(1.84, 5.8, 0.15, [-0.06, 1, 0.05], [-1, -0.06, 0], 0.22, 0.12, 0.5),
  HIGH = hand(2.0, 6.2, 0.1, [-0.5, 0.86, 0], [-0.86, -0.5, 0], -0.1, 0.18, 0),
  FLAT = hand(1.95, 6.16, 0.1, [-1, -0.03, 0], [0, -1, 0], -0.05, 0.12, 0.1);
const OUT = hand(3.5, 3.7, 0.5, [0.9, 0.2, 0.4], [0, 1, 0.1], 0.1, 0.18, 0),
  BELLY = hand(1.8, 1.12, 1.75, [-1, 0.05, 0.1], [0, 0.1, -1], 0.35, 0.1, 0.2, [1, 0.1, -0.2]),
  CHEEK = hand(2.12, 2.4, 1.05, [-0.08, 1, 0.15], [-1, 0, 0.1], 0.0, 0.16, 0.2),
  HIDE = hand(1.0, 2.62, 2.12, [-0.2, 1, 0.0], [0, 0, -1], 0.06, 0.0, 0.0, [1, -0.3, 0.1]);
const FRAME = hand(2.05, 2.4, 2.4, [-0.1, 1, 0.1], [0, -0.05, 1], 0.0, 0.0, -0.1),
  WIDE = hand(3.7, 3.4, 1.4, [0.5, 0.25, 0.9], [-0.9, 0, 0.5], -0.1, 0.25, -0.1),
  CLAP = hand(0.3, 2.9, 2.55, [0, 0.1, 1], [-1, 0, 0], 0.0, 0.04, -0.2),
  KNIT = hand(0.62, 2.8, 2.4, [-0.35, 0.25, 0.9], [-0.9, 0, -0.35], 1.2, 0, 0.5),
  RIM = hand(2.06, 4.2, 0.35, [-0.05, 1, 0], [-1, -0.05, 0], 0.1, 0.1, 0.5, [1, -0.5, -0.3]),
  FLING = hand(4.6, 3.6, -0.3, [1, 0.05, -0.2], [0, 0.2, 1], 0.05, 0.22, 0),
  THUMB = hand(3.05, 3.2, 1.9, [-1, 0.05, 0.15], [0, 0, -1], 1.55, 0, -0.5),
  PALMS = hand(2.1, 2.1, 1.9, [0.2, 0.15, 1], [-0.1, 1, -0.1], 0.2, 0.12, 0),
  LOW = hand(2.35, 2.0, 1.3, [0.15, -0.55, 0.8], [-0.2, 0.75, 0.6], 0.3, 0.1, 0.1);
const COVER = hand(0.72, 2.62, 2.12, [-0.2, 1, 0.0], [0, 0, -1], 0.06, 0.06, 0.0, [1, -0.3, 0.1]),
  STOP = hand(2.5, 2.8, 2.6, [0.1, 1, 0.02], [0, 0, 1], -0.06, 0.16, -0.1, [1, -0.5, -0.2]),
  HOLD = hand(3.7, 3.5, -0.2, [1, 0.04, 0.0], [0, 1, 0], 0.06, 0.12, 0.1),
  PINCH = hand(2.75, 2.5, 2.0, [-0.05, 0.95, 0.4], [-0.6, -0.2, 0.7], 0.5, 0.1, 0.5),
  AIR = hand(1.15, 2.95, 2.7, [-0.05, -0.55, 0.85], [-1, 0, 0], 0.35, 0.12, 0.3),
  FISTS = hand(1.9, 3.0, 1.9, [-0.2, 0.9, 0.3], [-0.5, 0, -0.8], 1.5, 0, 0.8);

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    floorOf = new Floor(me),
    live = (me.live = { dizzy: 0, smoke: 0 }),
    F0 = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0, k: 1 };
  const fresh = () => {
    const o = {
      y: 0,
      z: 0,
      ry: 0,
      rx: 0,
      rz: 0,
      hx: 0,
      hrz: 0,
      fy0: 0,
      fz0: 0,
      fy1: 0,
      fz1: 0,
      fp0: 0,
      fp1: 0,
      wv: 0,
      up: REST,
      dj: 0,
      dk: 0,
      fly: -1,
      tip: 0,
      level: 1,
      shake: 0,
      dizzy: 0,
      smoke: 0,
      lost: 0,
      gone: 0,
      helps: 0,
      u: 0,
      bent: 0,
      die: 0,
      jolt: 0,
      r1: 1,
      r2: 1,
      r3: 1,
      p1: 0,
      p2: 0,
      p3: 0,
    };
    HAND.forEach((n, i) => {
      o[n + 0] = o[n + 1] = HANG[i];
    });
    return o;
  };
  let P = fresh(),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    way = 0,
    winks = 0,
    spin = 0;
  const three = () => ({
      x: spring(17, 0.17, 0.08, 0.35),
      y: spring(17, 0.17, 0.08, 0.35),
      z: spring(17, 0.17, 0.08, 0.35),
    }),
    G = {
      rx: spring(15, 0.12, 0.12, 0.12),
      rz: spring(15, 0.12, 0.12, 0.12),
      y: spring(22, 0.16, 0.1, 0.16),
      tip: spring(17, 0.08, 0, 0.12),
      tz: spring(17, 0.08, 0, 0.12),
      key: spring(20, 0.1, 0, 0.5),
      r: RINGS.map((_, i) => spring(30 - i * 4, 0.12, 0.3, 0.3)),
      h: [three(), three()],
    };
  const put = (i, h, k = 1) => {
      k = clamp01(k);
      if (k > 0)
        HAND.forEach((n, j) => {
          P[n + i] = mix(P[n + i], h[j], k);
        });
    },
    both = (h, k) => {
      put(0, h, k);
      put(1, h, k);
    },
    move = (i, x, y = 0, z = 0) => {
      P['x' + i] += x;
      P['y' + i] += y;
      P['z' + i] += z;
    };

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
    // A critic at work: one hand steadies the wheel, thumb and finger of the other measure you.
    P = fresh();
    extra = extra ?? NONE;
    const F = { ...F0 },
      calm = reduce ? 0.35 : 1,
      b = sin(t * 2);
    P.y = 0.025 * b;
    P.rx = 0.01 * b;
    P.rz = 0.05 + 0.02 * sin(t * 0.9);
    P.wv = 1.1;
    const gone = extra.act === 'surrender' || extra.act === 'disarmed';
    if (!gone) {
      put(1, RIM);
      put(0, PINCH);
      move(0, 0, 0.05 * sin(t * 2 - 0.5), 0.05 * sin(t * 1.1));
      P.cu0 += 0.22 * max(0, sin(t * 1.7));
      P.th0 += 0.2 * max(0, sin(t * 1.7));
    }
    if (m > 0.01) stroll(t, m, F, calm);
    const f = feel(t, k, p, { extra, reduce }, 12);
    if (f.mood) {
      F.mood = f.mood;
      F.look = f.look;
    }
    if (k !== 'idle') {
      P.rz = 0;
      P.ry = 0;
    }
    if (k === 'wind') mode === 'clap' ? size_(t, p * 1.3, F, calm) : build(t, p * WIND, F, calm);
    else if (k === 'strike') mode === 'clap' ? clap(t, p, F, calm) : hurl(t, p, F, calm);
    else if (k === 'recover') mode === 'clap' ? stuck(t, p * 2.2, F, calm) : home(t, p * RECOVER, F, calm);
    else if (k === 'laugh') {
      both(BELLY);
      P.y = 0.1 * f.ha - 0.05;
      P.rx = -0.16 * f.back + 0.05;
      P.rz = 0.7 * f.roll;
      P.jolt = f.ha;
      P.up = 0.6;
      F.up = 0.4 * f.back;
      P.hx = 0.05 * f.roll;
    } else if (k === 'notice') {
      const u = beat(p, 0.02, 0.2, 0.5, 0.95);
      P.y = 0.12 * u;
      P.rx = -0.08 * u;
      put(0, PALMS, u * 0.8);
      P.ry = 0.12 * u;
    } else if (k === 'gasp') {
      const u = beat(p, 0, 0.14, 0.55, 1);
      P.y = 0.14 * u;
      both(CHEEK, u);
      P.up = REST + 0.2 * u;
      P.dj = 0.5 * beat(p, 0.02, 0.14, 0.15, 0.36);
      F.brow = u;
      P.rx = -0.08 * u;
    } else if (k === 'panic') {
      const on = ease(p / 0.08) * (1 - ease((p - 0.9) / 0.1)),
        s = sin(t * 11),
        c = cos(t * 11);
      P.ry = 0.5 * sin(t * 5.5) * on * calm;
      both(hand(2.5, 5.0, 0.9, [0.2, 1, 0.2], [-0.3, 0, 1], 0.1, 0.25, 0), on);
      move(0, -0.25 * s * on, 0.3 * c * on);
      move(1, 0.25 * c * on, 0.3 * s * on);
      P.fy0 = 0.28 * max(0, s) * on;
      P.fy1 = 0.28 * max(0, -s) * on;
      P.hrz = 0.05 * s * on;
      P.hx = -0.08 * s * on;
      P.up = mix(REST, 0.5 + 0.45 * s, on);
      P.wv = 20 * on;
      F.look = c * on;
      F.brow = 1;
    } else if (k === 'ouch') {
      const hit = beat(p, -0.02, 0.06, 0.24, 1),
        a = extra.from || 0;
      P.rx = -0.22 * hit * cos(a);
      P.rz = 0.2 * hit * sin(a);
      P.ry = 0.5 * hit * (a ? sin(a) : 0.5);
      P.y = -0.1 * hit;
      both(OUT, hit * 0.7);
      P.z = -0.2 * hit;
      P.level = 1 - 0.6 * hit;
    } else if (k === 'stun') {
      const w = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.14));
      P.dizzy = w;
      P.rx = 0.09 * cos(t * 3.4) * w;
      P.rz = 0.1 * sin(t * 3.4) * w;
      P.ry = 0.35 * sin(t * 1.7) * w;
      P.hx = 0.1 * sin(t * 3.4 - 0.6) * w;
      P.wv = mix(P.wv, -9, w);
      P.level = 1 - 1.4 * w;
      both(LOW, w * 0.9);
      move(0, -0.2 * sin(t * 3.4) * w, 0, 0.3 * cos(t * 3.4) * w);
      move(1, 0.2 * sin(t * 3.4) * w, 0, 0.3 * cos(t * 3.4) * w);
      P.y = -0.08 * w;
      F.mood = p < 0.3 ? 'stun' : 'dazed';
      F.look = sin(t * 3.4) * w;
    } else if (k === 'act') (({ disarmed, surrender, helps })[extra.act] ?? nod)(t, p, F, calm);
    else if (k === 'die') {
      const on = ease(p / 0.28);
      P.die = p;
      P.wv = 40 * on;
      P.up = mix(REST, abs(sin(t * 20)), on);
      P.shake = 1.5 * on;
      P.smoke = on;
      both(CHEEK, on);
      P.ry = 0.2 * sin(t * 30) * on;
      P.y = 0.1 * on;
      F.mood = p < 0.3 ? 'shock' : 'ko';
      F.brow = 1;
      F.glow = on;
    } else if (k === 'sleep') {
      P.rx = 0.12 + 0.03 * sin(t * 1.6);
      P.y = -0.12;
      both(BELLY, 0.9);
      P.wv = 0;
      P.up = 0.2;
      F.mood = 'sleepy';
    } else if (k === 'idle' && extra.calm) fidget(t, F, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    P.F = F;
    P.t = t;
    P.calm = calm;
    P.k = k;
  }
  const nod = (t, p) => {
    P.rx = 0.15 * hop(p);
  };
  // Stance half of the way on the floor, swing half in the air.
  function stroll(t, m, F, calm) {
    const c = way / STRIDE;
    for (const i of [0, 1]) {
      const u = (((c + i * 0.5) % 1) + 1) % 1;
      P['fz' + i] = STRIDE * (u < 0.5 ? 0.25 - u : mix(-0.25, 0.25, ease((u - 0.5) * 2))) * m;
      P['fy' + i] = 0.3 * hop(clamp01((u - 0.5) * 2)) * m;
      P['fp' + i] = u > 0.5 ? 0.22 * -sin((u - 0.5) * 2 * TAU) * m : 0;
    }
    const s = sin(c * TAU),
      a = cos(c * TAU);
    P.hx = 0.15 * s * m;
    P.hrz = -0.05 * s * m;
    P.rz = mix(P.rz, 0.09 * s * calm, m);
    P.ry = 0.13 * a * m;
    P.y += (0.05 * abs(a) - 0.08) * m;
    P.rx = 0.05 * m;
    const late = cos(c * TAU - 0.8),
      slow = sin(c * TAU - 0.8);
    move(0, (-0.1 + 0.12 * slow) * m, 0.16 * abs(late) * m, 0.62 * late * m);
    move(1, 0.05 * slow * m, 0.14 * slow * m, -0.3 * late * m);
    P.cu0 += 0.25 * slow * m;
    P.wv = mix(1.1, 4, m);
    F.mood = 'smug';
  }

  const heave = (s, a) => {
    const u = clamp01((s - a) / 0.14);
    return ease(u) + 0.18 * sin(PI * clamp01((s - a - 0.08) / 0.12));
  }; // one pull: up, a little too far, and it sits
  // Tell: he flicks the wheel. Load: he presses, then pulls the tower up. Hang: thumb, one eye, no. Slap. The flat thing hops off the wheel into his hand, and he winds himself up.
  function build(t, s, F, calm) {
    const flick = 1 - ease((s - 0.2) / 0.12),
      grip = ease((s - 0.2) / 0.2),
      pull = (heave(s, 0.56) + heave(s, 0.79) + heave(s, 1.02)) / 3,
      press = beat(s, 0.56, 0.61, 0.66, 0.76) + beat(s, 0.79, 0.84, 0.89, 0.99) + beat(s, 1.02, 1.07, 1.12, 1.22),
      look = span(s, 1.28, 1.8, 0.14),
      lift = ease((s - 1.76) / 0.16),
      slap = clamp01((s - 1.98) / 0.07),
      snatch = ease((s - 2.07) / 0.34),
      back = ease((s - 2.24) / 0.5);
    P.wv = 16 * ease(s / 0.3) * (1 - ease((s - 1.98) / 0.1));
    move(1, 0, 0, 0.7 * sin(clamp01(s / 0.22) * TAU) * flick);
    both(CUP, grip);
    both(TOP, pull);
    const wob = sin(t * 16) * grip * (1 - look);
    for (const i of [0, 1])
      move(
        i,
        0.03 * wob - 0.2 * press - 0.12 * pull * (1 - look) * (1 - ease((s - 1.7) / 0.1)),
        0.2 * press - 0.12 * grip * (1 - lift),
        0.04 * wob,
      );
    P.up = (REST - 0.6 * ease((s - 0.3) / 0.25) + 0.75 * pull) * (1 - slap);
    P.rx = -0.05 * pull + 0.05 * press;
    P.y = 0.06 * pull - 0.1 * grip * (1 - pull) + 0.07 * press;
    put(1, THUMB, look);
    P.rz = 0.13 * look;
    P.rx = mix(P.rx, -0.1, look);
    P.hx = -0.1 * look;
    F.mood =
      s < 0.4 ? 'smug' : s < 1.2 ? 'chuckle' : s < 1.62 ? 'wink' : s < 1.85 ? 'sniff' : s < 2.1 ? 'bellow' : 'manic';
    F.up = s < 1.9 ? 0.9 * grip : 0;
    F.brow = look;
    both(HIGH, lift);
    P.y += 0.07 * lift * (1 - slap);
    both(FLAT, slap);
    P.y -= 0.2 * beat(s, 1.98, 2.06, 2.08, 2.3);
    P.dj = s > 2.05 ? 0.8 * hop(clamp01((s - 2.05) / 0.36)) : 0;
    P.dk = ease((s - 2.16) / 0.14);
    put(1, OUT, snatch);
    put(0, HOLD, snatch);
    if (snatch > 0) {
      const e = 1 - ease((s - 2.2) / 0.3);
      P.y0 += 1.6 * e;
      P.x0 -= 0.9 * e;
    }
    P.ry = -1.3 * back;
    P.rx = mix(P.rx, 0.1, back);
    P.rz = mix(P.rz, 0.07, back);
    P.y -= 0.12 * back;
    P.shake = 0.4 * back;
    if (back > 0) {
      P.z1 += 0.6 * back;
      P.fp1 = -0.1 * back;
    }
    F.look = 0.7 * back;
  }
  // Once and a quarter round, and off it goes: along the floor in front, round his side and home from behind.
  const PATH = new T.CatmullRomCurve3(
    [
      V(-0.2, 3.7, 5.2),
      V(-1.4, 1.7, 6.3),
      V(-4.6, 1.5, 4.4),
      V(-6.4, 3.0, 0.4),
      V(-5.0, 6.0, -2.8),
      V(-1.7, 8.6, -2.4),
      V(0, DISC[1] + 0.02, 0),
    ],
    false,
    'centripetal',
  );
  // Fast away, slow where it is farthest, fast home. He is bent over all that time and nothing of him is still: a hand over his eyes, the other waves the disc on, one shoe lifts for balance.
  const along = (k) => k + 0.12 * sin(TAU * k),
    SHADE = hand(1.5, 3.95, 1.95, [-0.95, 0.12, 0.2], [0, -1, 0.1], 0.1, 0.0, 0.1, [1, 0.1, -0.2]),
    eye = V();
  const admire = (tt, k, F, calm) => {
    if (k < 0.01) return;
    const sway = sin(tt * 5.2 - 0.6),
      lift = beat(tt, 0.5, 0.72, 0.95, 1.2);
    put(1, SHADE, k * ease((tt - 0.22) / 0.2));
    P.rz += (0.05 * sway + 0.05 * lift) * k * calm;
    P.rx += 0.035 * cos(tt * 5.2) * k * calm;
    P.hx += 0.05 * sin(tt * 5.2 - 1.1) * k;
    P.fy1 = max(P.fy1, 0.34 * lift * k);
    P.fp1 = -0.15 * lift * k;
    move(0, 0.12 * sin(tt * 9) * k, 0.22 * cos(tt * 9) * k, 0.1 * sin(tt * 9 + 1) * k);
    P.cu0 += 0.3 * max(0, sin(tt * 9 + 0.8)) * k;
    PATH.getPointAt(clamp01(along(clamp01(tt / FLIGHT))), eye);
    F.look = max(-1, min(1, eye.x / 4));
    F.up = max(-0.6, min(1, (eye.y - 3) / 3));
    P.ry += (-0.3 * ease(tt / 0.4) - 0.15 * ease((tt - 0.6) / 0.5)) * k;
  };
  const bend = (k) => {
    P.rz = mix(P.rz, 0.56, k);
    P.rx = mix(P.rx, 0.1, k);
    P.hx = mix(P.hx, 0.32, k);
    P.hrz = mix(P.hrz, -0.05, k);
    P.level = 1 - k;
    P.y = mix(P.y, -0.1, k);
    put(0, hand(3.6, 4.6, 0.4, [0.7, 0.7, 0.2], [0, 0, 1], -0.05, 0.25, 0), k);
    put(1, hand(2.9, 2.2, 1.2, [0.4, -0.7, 0.5], [0, 0.6, 0.8], 0.2, 0.2, 0), k);
  }; // the follow-through of a discus thrower: the pin comes down to where you can reach it
  function hurl(t, p, F, calm) {
    const u = clamp01(p / LET),
      after = clamp01((p - LET) / (1 - LET));
    P.ry = u < 1 ? mix(-1.3, TAU + PI / 2, u ** 2.1) : TAU + PI / 2 - (PI / 2 - 0.25) * ease(after / 0.8);
    put(0, HOLD);
    put(1, OUT);
    P.y0 -= 0.3 * hop(u);
    P.wv = 0;
    P.up = 0;
    P.y = -0.12 + 0.16 * ease(p / LET);
    P.rx = 0.08;
    P.dk = 1;
    P.fly = p > LET ? (p - LET) * STRIKE : -1;
    P.fy1 = 0.16 * hop(u);
    P.fp0 = 0.1 * hop(u);
    if (after > 0) {
      P.x0 += 0;
      bend(ease(after / 0.4));
    }
    F.mood = u < 1 ? 'bellow' : after < 0.7 ? 'haha' : 'smug';
    F.look = after > 0 ? -0.8 : 0.4;
    if (after > 0) admire(P.fly, ease(after / 0.4), F, calm);
  }
  // It comes home. The wheel spins like mad, he grabs it with both hands. The wheel stops.
  function home(t, s, F, calm) {
    P.fly = s < HOME ? (1 - LET) * STRIKE + s : -1;
    P.up = 0;
    const proud = 1 - ease((s - HOME + 0.56) / 0.22),
      hit = beat(s, HOME, HOME + 0.04, HOME + 0.17, HOME + 0.36),
      G0 = HOME + BRAKE,
      grab = ease((s - HOME - 0.26) / 0.2),
      under = ease((s - HOME + 0.42) / 0.1) * (1 - ease((s - HOME + 0.03) / 0.1)),
      u = clamp01((s - G0) / 1.15),
      D = G0 + 0.98,
      sit = ease((s - D) / 0.2) * (1 - ease((s - D - 1.62) / 0.24)),
      plop = beat(s, D + 0.1, D + 0.18, D + 0.2, D + 0.42),
      whirl = s > G0 ? 1 - ease((u - 0.72) / 0.28) : 0,
      dz = span(s, D + 0.05, D + 1.75, 0.2),
      end = ease((s - G0 - 2.62) / 0.16);
    P.ry = TAU + 0.25 * proud;
    if (s > G0) P.ry = TAU + 3 * TAU * (1 - (1 - u) ** 2.3);
    both(OUT, 0.5 * proud);
    bend(proud);
    P.rx += 0.1 * hit;
    P.y += -0.34 * hit + 0.05 * whirl + 0.06 * under;
    P.rx -= 0.13 * under;
    admire((1 - LET) * STRIKE + s, proud, F, calm);
    const eyes = [F.look, F.up];
    P.wv = s > HOME && s < G0 ? 30 : 0;
    P.tip = 0.1 * hit;
    if (s >= HOME - 0.56) {
      both(PALMS, (1 - proud) * (1 - grab));
      both(RIM, grab);
      if (s > G0) both(FLING, ease((s - G0) / 0.14) * whirl);
    }
    if (whirl > 0) for (const i of [0, 1]) P['y' + i] += 0.25 * sin(t * 9 + i * 3) * whirl * calm;
    P.hx += 0.07 * sin(t * 13) * whirl * calm;
    P.hrz += 0.04 * cos(t * 13) * whirl * calm;
    P.dizzy = dz;
    P.rz += 0.13 * sin(s * 7) * dz;
    P.rx += 0.09 * cos(s * 7) * dz;
    P.hx += 0.1 * sin(s * 7 - 0.5) * dz;
    P.y -= 0.95 * sit + 0.12 * plop;
    for (const i of [0, 1]) {
      P['fz' + i] += 1.05 * sit;
      P['fp' + i] -= 0.75 * sit;
      P['fy' + i] += 0.3 * 4 * sit * (1 - sit) * (i ? 1 : 0.6);
    }
    P.hx += 0.05 * sin(s * 7 - 1) * sit; /* down on his seat, legs out, and everything goes on turning */
    if (s > G0 + 0.8) {
      both(LOW, 0.8 * dz);
      for (const i of [0, 1]) move(i, 0.5 * sit, 0.15 * sit, 0.1 * sit);
      const pull = ease((s - G0 - 2.72) / 0.3);
      both(CUP, end);
      both(TOP, end * pull);
      P.up = REST * pull;
    }
    P.shake = s > HOME && s < G0 ? 0.8 : 0;
    P.smoke = s > G0 - 0.1 && s < G0 + 0.3 ? 1 : 0;
    F.mood =
      s < HOME - 0.42
        ? 'smug'
        : s < G0
          ? 'shock'
          : whirl > 0.2
            ? s < G0 + 0.5
              ? 'shock'
              : 'chatter'
            : s < G0 + 2.66
              ? plop > 0.4
                ? 'stun'
                : 'dazed'
              : 'smug';
    F.brow = s > HOME && whirl > 0.2 ? 1 : 0;
    F.up = s > HOME - 0.42 && s < G0 ? 1 : 0;
    F.look = sin(s * 7) * dz;
    if (proud > 0.4) [F.look, F.up] = eyes;
    if (under > 0.5) {
      move(0, 0.4, 0.5, 0);
      move(1, 0.4, 0.5, 0);
    }
  }

  // Second trick: he frames you, sees what is wrong with you, and claps you into shape.
  function size_(t, s, F, calm) {
    const fr = ease(s / 0.25) * (1 - ease((s - 0.84) / 0.2)),
      sw = sin(s * 8) * fr,
      wide = ease((s - 0.88) / 0.26);
    both(FRAME, fr);
    move(0, -0.15 * sw, 0.05 * sw);
    move(1, 0.15 * sw, 0.05 * sw);
    P.rz = 0.1 * sw;
    both(WIDE, wide);
    P.rx = -0.12 * wide;
    P.y = -0.08 * wide;
    P.hx = 0.08 * sw;
    P.z = -0.15 * wide;
    F.mood = s < 0.45 ? 'wink' : s < 0.84 ? 'sniff' : 'manic';
    F.look = 0.6 * sw;
    P.wv = 2 + 6 * wide;
    P.shake = 0.3 * wide;
  }
  function clap(t, p, F, calm) {
    const step = ease(p / 0.34),
      hit = clamp01((p - 0.16) / 0.24) ** 2;
    both(WIDE);
    both(CLAP, hit);
    P.rx = mix(-0.12, 0.16, step);
    P.z = mix(-0.15, 0.6, step);
    P.fz1 = 0.95 * step;
    P.fy1 = 0.3 * hop(step);
    P.fz0 = 0.15 * step;
    P.y = -0.08 - 0.05 * step;
    F.mood = p < 0.45 ? 'bellow' : 'haha';
    P.wv = 8;
    P.shake = 1.2 * beat(p, 0.38, 0.42, 0.44, 0.8);
  }
  // Nobody in there. And now the fingers will not let go of each other.
  function stuck(t, s, F, calm) {
    const back = ease((s - 1.5) / 0.4),
      look = span(s, 0.12, 0.62, 0.16),
      knit = ease((s - 0.55) / 0.12) * (1 - ease((s - 1.42) / 0.06)),
      T1 = beat(s, 0.7, 0.78, 0.82, 0.92),
      T2 = beat(s, 0.96, 1.04, 1.08, 1.18),
      tug = T1 + T2 + 1.3 * beat(s, 1.2, 1.36, 1.42, 1.46),
      pop = ease((s - 1.42) / 0.07) * (1 - ease((s - 1.7) / 0.25));
    both(CLAP, 1 - back);
    both(KNIT, knit);
    if (look > 0) put(1, hand(0.95, 2.9, 2.55, [0, 0.35, 1], [-0.8, 0.5, 0], 0, 0.1, 0), look * 0.9);
    for (const i of [0, 1]) move(i, 0.12 * tug, 0.1 * tug, -0.15 * tug);
    both(FLING, pop);
    P.rz = 0.1 * (T1 - T2);
    P.z = 0.6 * (1 - back);
    P.fz1 = 0.95 * (1 - ease((s - 1.5) / 0.28));
    P.fy1 = 0.25 * hop(clamp01((s - 1.5) / 0.28));
    P.fz0 = 0.15 * (1 - ease((s - 1.78) / 0.24));
    P.fy0 = 0.15 * hop(clamp01((s - 1.78) / 0.24));
    P.rx = 0.16 * (1 - back) - 0.1 * tug - 0.2 * pop;
    P.y = -0.13 * (1 - back) + 0.08 * tug * (1 - back);
    P.wv = 3;
    F.mood = s < 0.14 ? 'haha' : s < 0.6 ? 'shock' : s < 1.42 ? 'grit' : s < 1.75 ? 'stun' : 'smug';
    F.up = -0.8 * max(look, knit);
    F.brow = look;
    P.shake = 0.6 * tug;
  }

  // The pin breaks, the wheel drops at his feet and goes on turning. He puts up his fists. Then he bends down and shapes a tower that is not there.
  function disarmed(t, p, F, calm) {
    const s = p * 5.4;
    P.lost = 1;
    P.gone = s;
    P.up = REST * (1 - ease((s - 1.12) / 0.12));
    P.wv = s < 0.35 ? 22 : 0;
    P.shake = s < 0.4 ? 1.2 : 0;
    const feelTop = span(s, 0.8, 1.45, 0.2),
      show = span(s, 1.6, 2.6, 0.26),
      shape = span(s, 2.75, 4.45, 0.4),
      sad = ease((s - 4.35) / 0.4),
      grow = ease((s - 3.0) / 0.9);
    both(RIM, 1 - ease((s - 0.35) / 0.15));
    both(PALMS, ease((s - 0.35) / 0.15) * (1 - ease((s - 0.7) / 0.2)));
    both(hand(1.75, 4.95, 0.2, [-1, 0.1, 0.1], [0, -1, 0], 0.05, 0.12, 0), feelTop);
    for (const i of [0, 1]) move(i, 0, 0.16 * abs(sin(s * 14 + i * 1.57)) * feelTop);
    both(FISTS, show);
    if (show > 0) {
      move(0, 0.12 * sin(s * 12) * show, 0.12 * cos(s * 12) * show, 0.3 * sin(s * 6) * show);
      move(1, 0.12 * sin(s * 12) * show, 0.12 * cos(s * 12) * show, -0.3 * sin(s * 6) * show);
      P.hx = 0.09 * sin(s * 12) * show;
      P.y = 0.04 * abs(sin(s * 12)) * show;
    }
    both(AIR, shape);
    for (const i of [0, 1])
      move(i, 0.08 * sin(s * 9 + i * PI) * shape - 0.25 * grow * shape, 0.9 * grow * shape, 0.08 * cos(s * 9) * shape);
    P.rx = 0.3 * shape + 0.08 * sad;
    P.y = P.y - 0.2 * shape - 0.08 * sad;
    P.z = -0.12 * shape;
    both(LOW, sad);
    P.rz = 0.07 * feelTop + 0.04 * shape * sin(s * 3);
    F.mood =
      s < 0.35
        ? 'grit'
        : s < 0.8
          ? 'shock'
          : s < 1.5
            ? 'chatter'
            : s < 2.65
              ? 'angry'
              : s < 3.9
                ? 'chuckle'
                : s < 4.8
                  ? 'shock'
                  : 'blink';
    F.up = s < 0.4 ? 0.9 : feelTop > 0.1 ? 1 : shape > 0.3 ? mix(-1, 0.1, grow) : -0.8 * sad;
    F.brow = s > 3.9 || feelTop > 0.3 ? 1 : 0;
    F.look = s > 3.9 && s < 4.5 ? 0.35 * sin(s * 10) : 0;
  }
  // Stop, not my face! One big hand before it, the other held out flat. A finger lifts, then the next, and he looks through; then the flat one sinks too.
  function surrender(t, p, F, calm) {
    P.lost = 1;
    P.gone = 99;
    P.up = 0;
    P.wv = 0;
    const s = p * 4.6,
      hide = ease(s / 0.2),
      one = span(s, 1.4, 2.2, 0.16),
      two = span(s, 1.62, 2.24, 0.16),
      all = span(s, 2.6, 3.4, 0.24),
      low = ease((s - 3.05) / 1.05),
      tr =
        (beat(s, 0.24, 0.32, 0.62, 0.74) + beat(s, 0.98, 1.06, 1.3, 1.4) + 0.8 * beat(s, 2.28, 2.36, 2.5, 2.6)) * calm;
    both(LOW);
    put(0, COVER, hide);
    put(1, STOP, ease(s / 0.26));
    move(
      1,
      0.28 * sin((s - 0.74) * 26) * span(s, 0.74, 0.98, 0.05),
      0,
      0.3 * beat(s, 0.1, 0.24, 0.27, 0.5) + 0.3 * beat(s, 2.24, 2.32, 2.4, 2.7),
    );
    for (const i of [0, 1]) move(i, 0.05 * sin((t - 0.04) * 62) * tr * (i ? 1 : -1), 0.03 * sin(t * 57 + i) * tr);
    P.rz = 0.022 * sin(t * 62) * tr;
    P.p3 = 1.25 * max(one, all);
    P.p2 = 1.25 * max(two, all);
    both(hand(1.25, 0.95, 2.0, [-0.5, 0.75, 0.2], [0, -0.2, -1], 0.35, 0.1, 0.2), low);
    {
      const kn = ease((s - 3.9) / 0.15);
      for (const i of [0, 1])
        move(i, -0.09 * kn * (0.5 + 0.5 * sin(s * 15 + i * PI)), 0.12 * kn * sin(s * 15 + i * PI));
    }
    /* his hands knead each other: they have no clay */ P.p2 *= 1 - low;
    P.p3 *= 1 - low;
    P.rx = 0.12 * hide * (1 - 0.6 * max(one, all)) - 0.02 * low;
    P.y = -0.16 * hide + 0.05 * low;
    P.ry = -0.1 * one;
    P.shake = 0.5 * tr;
    F.mood = s < 0.25 ? 'shock' : s < 1.45 || (s > 2.24 && s < 2.6) || s > 4.42 ? 'blink' : 'shock';
    F.brow = 1;
    F.k = 0.9;
    F.look = 0.4 * two * sin((s - 1.4) * 8);
    F.up = -0.3 * low;
  }
  // How far out the crooked wheel stands where his hands hold it, now that it has turned so far.
  const CART = 1.25,
    rimAt = (b, turn) => (0.95 * CART) / hypot(cos(turn) / (1 + b), sin(turn) / (1 - b));
  // Later: crooked wheels in, round wheels out.
  function helps(t, p, F, calm) {
    P.helps = 1;
    P.u = p;
    const pick = ease(p / 0.05) * (1 - ease((p - 0.07) / 0.1)),
      lift = ease((p - 0.06) / 0.08) * (1 - ease((p - 0.18) / 0.06)),
      on = ease((p - 0.18) / 0.06) * (1 - ease((p - 0.68) / 0.06)),
      eye = span(p, 0.68, 0.8, 0.05),
      off = span(p, 0.8, 0.93, 0.05),
      push = beat(p, 0.27, 0.29, 0.32, 0.36) + beat(p, 0.4, 0.42, 0.45, 0.49) + beat(p, 0.53, 0.55, 0.58, 0.62);
    P.wv = 9 * on * (1 - 0.45 * push);
    P.bent =
      0.34 * (1 - 0.34 * ease((p - 0.27) / 0.04) - 0.33 * ease((p - 0.4) / 0.04) - 0.33 * ease((p - 0.53) / 0.04)) +
      0.012 * push;
    put(1, hand(3.2, 2.3, 1.7, [0.2, -0.8, 0.5], [0, 0.5, 0.9], 0.3, 0.1, 0), pick);
    put(1, hand(2.7, 5.2, 0.6, [-0.3, 0.8, 0.3], [-0.6, 0.6, 0], 0.2, 0.1, 0), lift);
    const rim = rimAt(P.bent, spin);
    both(hand(1.3, 6.05, 0.12, [-0.92, -0.36, 0], [0.36, -0.92, 0], 0.12, 0.08, 0.3, [1, -0.3, -0.5]), on);
    for (const i of [0, 1]) move(i, (rim - 0.05 * push) * on, -0.1 * push * on);
    P.hx = ((0.12 * P.bent) / 0.34) * (rim - 1.2) * on;
    P.y = (0.25 * (rim - 1.2) - 0.09 * push) * on;
    P.rx = 0.05 * push;
    P.shake = 0.8 * push;
    put(1, THUMB, eye);
    put(0, hand(2.5, 5.5, 0.4, [-0.5, 0.7, 0], [-0.7, 0.6, 0], 0.2, 0.1, 0), span(p, 0.76, 0.86, 0.04));
    put(0, FLING, off * 0.6);
    P.rz = 0.12 * eye - 0.1 * off;
    P.ry = 0.35 * pick - 0.35 * off;
    P.rx += 0.08 * lift;
    F.mood = push > 0.3 ? 'grit' : p < 0.2 ? 'smug' : p < 0.6 ? 'stun' : p < 0.66 ? 'smug' : p < 0.79 ? 'wink' : 'haha';
    F.up = on * 0.8 + eye * 0.7;
    F.look = 0.7 * lift - 0.8 * off;
    F.brow = 0.6;
  }

  // One: he adores his tower. It sits down, ring by ring. Two: he shows you what a statue looks like.
  function fidget(t, F, calm) {
    const a = now(t, 8, 3.6, 0.3),
      c = now(t, 8, 3.2, 4.4);
    if (a >= 0) {
      const g = ease(a / 0.08) * (1 - ease((a - 0.24) / 0.06)),
        ad = span(a, 0.28, 0.5, 0.06),
        sh = span(a, 0.62, 0.72, 0.06),
        g2 = ease((a - 0.72) / 0.07) * (1 - ease((a - 0.93) / 0.07)),
        pull = ease((a - 0.78) / 0.14);
      both(TOP, g);
      P.up = REST + 0.15 * g;
      for (const i of [1, 2, 3]) P['r' + i] = max(pull, 1 - ease((a - 0.44 - (3 - i) * 0.055) / 0.02));
      P.wv = 2 + 7 * max(g, g2);
      both(CHEEK, ad);
      P.rz = mix(P.rz, 0.1 * sin(a * 34), ad);
      P.y += 0.05 * ad;
      both(PALMS, sh);
      both(CUP, g2);
      both(TOP, g2 * pull);
      F.mood = a < 0.24 ? 'chuckle' : a < 0.45 ? 'haha' : a < 0.62 ? 'shock' : a < 0.74 ? 'sniff' : 'grit';
      F.up = 0.9 * ease(a / 0.1) * (1 - ease((a - 0.95) / 0.05)) * (1 - sh);
      F.brow = a > 0.45 && a < 0.75 ? 1 : 0;
    } else if (c >= 0) {
      const on = span(c, 0.07, 0.86, 0.08),
        wob = span(c, 0.6, 0.84, 0.06),
        w = sin(c * 95) * wob * calm;
      put(0, hand(1.0, 1.1, 2.15, [-0.25, 0.9, -0.1], [0.1, 0.2, -1], 1.4, 0, 0.3, [0.9, -0.5, 0.3]), on);
      put(1, hand(2.45, 1.7, 0.9, [-0.7, -0.6, 0.2], [-0.5, 0.4, -0.6], 1.2, 0, 0.3, [1, 0.1, -0.7]), on);
      P.ry = 0.35 * on;
      P.rx = mix(P.rx, 0.1, on);
      P.y = mix(P.y, -0.05, on);
      P.fy1 = 0.3 * on;
      P.fp1 = -0.25 * on;
      P.hx = -0.42 * on;
      P.rz = mix(P.rz, -0.04, on) + 0.09 * w;
      P.hrz = 0.03 * on + 0.06 * w;
      P.wv = 1.1 * (1 - on);
      {
        /* a statue does not mind that its tower sits down: plop, plop. One eye does */ for (const [i, at] of [
          [3, 0.25],
          [2, 0.4],
        ])
          P['r' + i] = min(P['r' + i], 1 - 0.85 * ease((c - at) / 0.022) * (1 - ease((c - 0.88) / 0.08)));
        P.hrz += 0.05 * beat(c, 0.25, 0.27, 0.28, 0.33) - 0.05 * beat(c, 0.4, 0.42, 0.43, 0.48);
      }
      F.mood =
        c < 0.12 ? 'smug' : c < 0.4 ? 'blink' : c < 0.52 ? 'wink' : c < 0.6 ? 'blink' : c < 0.86 ? 'chatter' : 'smug';
      F.look = c > 0.4 && c < 0.52 ? -0.8 : 0;
    }
  }

  // ---- numbers into joints
  const v = V(),
    w = V(),
    u = V(),
    q = new T.Quaternion(),
    q1 = new T.Quaternion(),
    q2 = new T.Quaternion(),
    qb = new T.Quaternion(),
    M = new T.Matrix4(),
    UP = V(0, 1, 0),
    X = V(),
    Y = V(),
    Z = V(),
    pole = V(),
    eu = new T.Euler(),
    rest = Object.fromEntries(Object.keys(J).map((n) => [n, J[n].position.clone()]));
  const PIECES = [
      ['hips', [0, 0.3, -1.4], [0, 0.3, 0], 0.8],
      ['footL', [1.9, 0.05, 0.2], [0, 0.5, 0], 0.8],
      ['footR', [-1.8, 0.05, -0.8], [0, -0.7, 0], 0.7],
      ['shinL', [2.8, 0.2, -2.4], [1.57, 0, 0.4], 2.2],
      ['shinR', [-3.4, 0.2, -2.2], [1.57, 0, 0.9], 2],
      ['body', [0.3, 0.3, 3.4], [-1.5, 0, 0.12], 2.0],
      ['wheel', [-4.3, 0.1, 0.9], [0, 0, 0], 5],
      ['disc', [-4.3, 0.4, 0.9], [0, 0, 0.12], 5.6],
      ['armL', [3.9, 0.2, 0.8], [1.5, 0, 0.5], 3.6],
      ['armR', [-3.4, 0.2, 4.1], [1.5, 0, -0.8], 3.8],
      ['latch', [2.4, 0.05, 5.4], [0, 0.5, 0], 4.6],
      ['key', [-1.8, 0.05, 6.0], [1.57, 0, 0], 4.4],
    ],
    HOMES = PIECES.map(([, to]) => V(...to)),
    flying = new Set(PIECES.map((x) => x[0]));
  function basis(out, f, n) {
    Y.copy(f).normalize().negate();
    Z.copy(n).addScaledVector(Y, -Y.dot(n)).normalize();
    X.crossVectors(Y, Z);
    return out.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  }
  function apply() {
    const t = P.t,
      sh = P.shake * P.calm;
    J.all.position.set(0, 0, 0);
    J.hips.position.set(HIPS[0] + P.hx, HIPS[1] + max(-0.24, P.y + G.y.x), HIPS[2] + P.z);
    J.hips.rotation.set(0, 0, P.hrz);
    J.hips.updateMatrix();
    // Legs: shoes stand where they stand, pistons find the hips.
    for (const [n, s, i] of [
      ['L', 1, 1],
      ['R', -1, 0],
    ]) {
      const foot = J['foot' + n],
        shin = J['shin' + n],
        sl = J['sleeve' + n],
        tilt = P['fp' + i];
      foot.position.set(s * HIP[0], P['fy' + i], HIP[2] + P['fz' + i]);
      foot.rotation.set(tilt, 0, 0);
      if (tilt) foot.position.y += tilt > 0 ? 1.12 * sin(tilt) : 0.72 * sin(-tilt);
      v.set(0, ANKLE, 0).applyQuaternion(foot.quaternion).add(foot.position);
      shin.position.copy(v);
      w.set(s * HIP[0], HIP[1] - HIPS[1], HIP[2])
        .applyMatrix4(J.hips.matrix)
        .sub(v)
        .normalize();
      shin.quaternion.setFromUnitVectors(UP, w);
      sl.position.copy(rest['sleeve' + n]);
      sl.quaternion.copy(J.hips.quaternion).invert().multiply(shin.quaternion);
    }
    J.body.position.copy(rest.body);
    q.setFromEuler(eu.set(P.rx + G.rx.x + 0.006 * sh * sin(t * 83), 0, P.rz + G.rz.x + 0.008 * sh * sin(t * 71)));
    qb.copy(q);
    J.body.quaternion.setFromAxisAngle(UP, P.ry).multiply(q);
    // Arms and hands, in the space of the body.
    for (const [n, s, i] of [
      ['L', 1, 1],
      ['R', -1, 0],
    ]) {
      const L = G.h[i],
        g = (k) => P[k + i];
      v.set(s * g('x') + L.x.x, g('y') - TURN[1] + L.y.x + 0.02 * sh * sin(t * 90 + i), g('z') + L.z.x);
      pole.set(s * g('ox'), g('oy'), g('oz'));
      const arm = J['arm' + n],
        fore = J['fore' + n],
        h = J['hand' + n];
      arm.position.copy(rest['arm' + n]);
      reach(arm, fore, UPPER, FORE, v, pole);
      basis(q, u.set(s * g('dx'), g('dy'), g('dz')), w.set(s * g('nx'), g('ny'), g('nz')));
      h.quaternion.copy(q1.copy(arm.quaternion).multiply(fore.quaternion).invert()).multiply(q);
      for (let k = 0; k < 3; k++)
        J['abc'[k] + n].rotation.set(
          -g('cu') * (1 + 0.08 * (k - 1)) + (i ? P['p' + (k + 1)] : k === 0 ? P.p3 * 0 : 0),
          0,
          (k - 1) * g('sp'),
        );
      J['t' + n].rotation.set(0, -s * g('th'), 0);
    }
    // On his head: level, whatever he does below it.
    J.wheel.visible = J.disc.visible = J.latch.visible = true;
    J.latch.position.copy(rest.latch);
    J.latch.rotation.set(0, 0, 0);
    J.wheel.position.copy(rest.wheel);
    J.wheel.quaternion
      .identity()
      .slerp(qb.invert(), clamp01(P.level) * 0.9)
      .multiply(q1.setFromEuler(eu.set(P.tip + G.tip.x + (P.level < 0 ? P.rz : 0), 0, G.tz.x)));
    J.wheel.rotateY(spin);
    J.disc.position.copy(rest.disc);
    J.disc.position.y += P.dj;
    J.disc.rotation.set(0.5 * sin(P.dj * 3) * min(1, P.dj), 0, 0);
    for (let i = 0; i < 4; i++) {
      const r = J['ring' + i];
      r.position.set(0, i < 3 ? high(i) + G.r[i].x : 0, 0);
      r.quaternion.identity();
    }
    J.key.position.copy(rest.key);
    J.key.rotation.copy(keyRot);
    J.key.rotation.z = keyZ + spin * 0.5 + G.key.x;
    if (P.dk > 0 || P.fly >= 0) fly();
    if (P.lost) lose();
    // The crooked wheel.
    me.hoop.visible = me.rim.visible = !!P.helps;
    J.disc.visible = !P.helps;
    if (P.helps) cart(J.cart);
    if (P.die > 0.3) burst((P.die - 0.3) * 2.2);
    const F = P.F,
      face = me.face;
    face.express(F.mood, F.k);
    face.look?.(max(-1, min(1, F.look)), F.up);
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
    live.dizzy = P.dizzy;
    live.smoke = P.smoke;
  }
  // Each ring stands a step higher than the one inside it.
  const high = (i) => {
    let y = 0;
    for (let k = i + 1; k <= 3; k++) y += RISE * P.up * P['r' + k];
    return y;
  };
  const keyRot = J.key.rotation.clone(),
    keyZ = keyRot.z,
    a0 = V(),
    a1 = V(),
    qh = new T.Quaternion(),
    qd = new T.Quaternion(),
    HANDY = Q(PI / 2, 0, 0),
    junk = V();
  const inHand = (out, turn, name, x, y, z) => {
    where(me.root, J[name], out, turn);
    out.add(junk.set(x, y, z).applyQuaternion(turn));
    turn.multiply(HANDY);
  };
  function fly() {
    where(me.root, J.disc, a0, q2);
    inHand(a1, qh, 'handR', 0, -2.15, 0.22);
    if (P.fly < 0) {
      a0.lerp(a1, P.dk);
      q2.slerp(qh, P.dk);
    } else {
      const k = clamp01(P.fly / FLIGHT),
        out = ease(P.fly / 0.12),
        near = ease((k - 0.86) / 0.14);
      PATH.getPointAt(clamp01(along(k)), v);
      w.copy(a0);
      a0.copy(a1).lerp(v, out).lerp(w, near);
      qd.setFromEuler(eu.set(0.12 * sin(P.fly * 9), 0, 0.32 * sin(k * PI)));
      q2.copy(qh).slerp(qd, out);
    }
    floorOf.place('disc', a0, q2);
  }
  // Pin, wheel, rings: where they come to lie. The wheel goes on turning for a while.
  const LIE = {
    wheel: [V(0, 0.1, 4.2), Q(0, 0, 0)],
    disc: [V(-3.9, 0.02, 3.0), Q(0, 0, 0)],
    latch: [V(2.6, 0.02, 3.4), Q(0, 0.6, 0)],
  };
  function lose() {
    const s = P.gone;
    for (const [n, at, time, tall] of [
      ['latch', 0.35, 0.6, 1.4],
      ['wheel', 0.42, 0.66, 0.7],
      ['disc', 0.42, 0.72, 1.6],
    ]) {
      if (s < at) continue;
      where(me.root, J[n], a0, q);
      const k = toss(v, a0, LIE[n][0], time, tall, s - at);
      q1.setFromAxisAngle(
        u.set(1, 0, n === 'disc' ? 0.6 : 0).normalize(),
        n === 'latch' ? (1 - k) * TAU : 0.7 * sin(k * PI),
      );
      q2.copy(LIE[n][1]);
      if (n === 'wheel') q2.setFromAxisAngle(UP, spin + 9 * (1 - exp(-(s - at) * 0.7)));
      floorOf.place(n, v, q.slerp(q2, k).premultiply(q1), flying);
    }
  }
  function cart(c) {
    const p = P.u,
      L = V(3.7, 0.3, 1.9),
      up = ease((p - 0.07) / 0.12),
      off = clamp01((p - 0.84) / 0.14),
      bent = P.bent,
      seat = V(0, WHEEL[1] + 0.46, 0);
    v.copy(L).lerp(seat, up);
    v.y += 1.3 * hop(up) + 0.08 * bent * abs(sin(spin * 2));
    if (off > 0) {
      v.lerpVectors(seat, u.set(-6.4, 1.19, 1.6), off);
      v.y = mix(seat.y, 1.19, off * off) + 1.5 * hop(off);
    }
    c.position.copy(v);
    q.setFromAxisAngle(UP, up > 0.95 ? spin : 0);
    q1.setFromEuler(eu.set(0, 0, 0.7 * hop(up) + 1.57 * ease(off / 0.5)));
    c.quaternion.copy(q1).multiply(q);
    c.scale
      .set(1 + bent, 1, 1 - bent)
      .multiplyScalar(CART * max(0.001, ease(p / 0.03) * (1 - ease((p - 0.975) / 0.02))));
  }
  const bv = V(),
    bq = new T.Quaternion(),
    p0 = PIECES.map(() => [V(), new T.Quaternion()]);
  function burst(s) {
    PIECES.forEach(([n], i) => where(me.root, J[n], ...p0[i]));
    PIECES.forEach(([n, , turn, tall], i) => {
      const [at, tq] = p0[i],
        k = toss(bv, at, HOMES[i], 0.6 + (i % 4) * 0.1, tall, s);
      bq.setFromAxisAngle(
        w.set(sin(i * 2.4), 0.3, cos(i * 2.4)).normalize(),
        (1 - k) * TAU * (i > 2 && n !== 'disc' && n !== 'wheel' ? 1 : 0),
      );
      floorOf.place(n, bv, tq.slerp(Q(...turn), k).premultiply(bq), flying);
    });
  }

  const KEEP = new Set(['t', 'calm', 'lost', 'gone', 'helps', 'die', 'u', 'fly', 'dk', 'dj', 'wv', 'jolt']);
  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      id = k + (s.extra?.act ?? '') + (s.mode ?? '');
    aim(s);
    if (id !== wasK || t < wasT) {
      from =
        k !== 'strike' &&
        k !== 'die' &&
        t >= wasT &&
        t - wasT < 0.12 &&
        !old.die &&
        old.lost === P.lost &&
        old.fly < 0 &&
        P.fly < 0
          ? old
          : null;
      if (from) from.ry -= round((from.ry - P.ry) / TAU) * TAU;
      start = t;
    }
    wasK = id;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.18) : 0;
    if (left > 0)
      for (const n in P) if (typeof P[n] === 'number' && !KEEP.has(n)) P[n] = mix(P[n], from[n] ?? P[n], left);
    apply();
  }

  // ---- time passes
  const cues = {},
    cue = (n, c) => {
      const r = c && !cues[n];
      cues[n] = c;
      return r;
    },
    was = V(),
    vel = V(),
    acc = V(),
    top = V(),
    rootWas = V(),
    turned = new T.Quaternion();
  let seen = 0,
    stood = [0, 0];
  function tick(dt, camera) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        k = P.calm,
        fx = me.fx;
      spin = (spin + P.wv * dt) % (TAU * 100);
      v.copy(me.root.position).divideScalar(size);
      if (seen) {
        const dx = v.x - rootWas.x,
          dz = v.z - rootWas.z,
          go = hypot(dx, dz);
        if (go > 1e-4 && go < 2) way += dx * sin(me.root.rotation.y) + dz * cos(me.root.rotation.y);
        else way += SPEED * (S.move ?? 0) * dt;
      }
      rootWas.copy(v);
      if (!Number.isFinite(spin + way)) spin = way = 0;
      J.hips.updateWorldMatrix(true, false);
      top.set(0, 3, 0).applyMatrix4(J.hips.matrixWorld).divideScalar(size);
      J.hips.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        acc.copy(top).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 120);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(top);
      const a = acc.applyQuaternion(turned).multiplyScalar(k);
      run(G.rx, dt, P.rx, -a.z * 0.05);
      run(G.rz, dt, P.rz, a.x * 0.05);
      run(G.y, dt, P.y);
      run(G.tip, dt, 0, -a.z * 0.06);
      run(G.tz, dt, 0, a.x * 0.06);
      run(G.key, dt, P.wv * 0.02);
      for (let i = 0; i < 2; i++) {
        const L = G.h[i];
        run(L.x, dt, P['x' + i] * (i ? 1 : -1));
        run(L.y, dt, P['y' + i]);
        run(L.z, dt, P['z' + i]);
      }
      for (let i = 0; i < 3; i++) {
        const g = G.r[i],
          want = high(i);
        run(g, dt, want, -a.y * 0.3 * (P.dk ? 0 : 1) + (P.jolt ? 70 * P.jolt * (1.3 - 0.3 * i) - 24 : 0));
        if (want + g.x < 0) {
          g.x = -want;
          g.v *= -0.35;
        }
      }
      // Sounds you can see.
      const mode = S.mode,
        ph = S.phase,
        s = (S.p ?? 0) * (ph === 'wind' ? WIND : ph === 'recover' ? RECOVER : 1),
        big = mode !== 'clap';
      if (cue('slap', ph === 'wind' && big && s > 2.04)) {
        fx?.emit('clink', { on: J.body, at: [0, 4.3, 1.2], dir: [0, 0.4, 1], r: 0.9 });
        fx?.emit('sparks', { on: J.body, at: [0, 4.3, 0], n: 16, speed: 5 });
        G.y.v -= 1.5;
        G.key.v += 6;
      }
      if (cue('go', ph === 'strike' && big && S.p > LET))
        fx?.emit('slash', {
          on: J.all,
          at: [0, 3.6, 0],
          axis: [0, 1, 0],
          dir: [-0.5, 0, 1],
          r: 2.0,
          sweep: 2.6,
          wide: 0.16,
        });
      if (cue('home', ph === 'recover' && big && s > HOME)) {
        fx?.emit('sparks', { on: J.body, at: [0, 3.9, 0], n: 22, speed: 5 });
        fx?.emit('clink', { on: J.body, at: [0, 4.2, 1.4], r: 0.8 });
        G.y.v -= 3;
        G.tip.v += 2.2;
      }
      if (cue('brake', ph === 'recover' && big && s > HOME + BRAKE))
        for (const x of [-1.7, 1.7])
          fx?.emit('sparks', { on: J.body, at: [x, 3.5, 0.3], n: 14, speed: 5, dir: [0, 0.2, 1] });
      if (cue('clap', ph === 'strike' && !big && S.p > 0.4)) {
        fx?.emit('clink', { on: J.body, at: [0, 1.6, 4.3], r: 1.1 });
        fx?.emit('puff', { on: J.body, at: [0, 1.5, 4], n: 8, r: 0.24, speed: 2.4 });
        for (const L of G.h) L.y.v += 2;
      }
      if (cue('pop', ph === 'recover' && !big && (S.p ?? 0) * 2.2 > 1.42))
        fx?.emit('clink', { on: J.body, at: [0, 1.6, 2.9], r: 0.7 });
      if (P.k === 'act' && P.lost && P.gone < 9) {
        const g = P.gone;
        if (cue('latch', g > 0.35)) {
          fx?.emit('clink', { on: J.body, at: [0, 3.2, 1.3], r: 0.8 });
          fx?.emit('sparks', { on: J.body, at: [0, 3.2, 1.2], n: 12, speed: 4 });
        }
        if (cue('land', g > 1.08)) fx?.emit('puff', { on: J.ground, at: [0, 0.05, 4.2], n: 10, r: 0.32, speed: 2.4 });
        if (cue('land2', g > 1.14)) fx?.emit('puff', { on: J.ground, at: [-3.9, 0.05, 3], n: 6, r: 0.28, speed: 2 });
      } else for (const c of ['latch', 'land', 'land2']) cues[c] = false;
      for (const i of [0, 1]) {
        const on = P['fy' + i] < 0.02;
        if (on && !stood[i] && (S.move > 0.3 || ph === 'strike' || ph === 'panic')) {
          fx?.emit('puff', {
            on: J.all,
            at: [(i ? 1 : -1) * HIP[0], 0.05, 0.6 + P['fz' + i]],
            n: 3,
            r: 0.16,
            speed: 1,
          });
          G.rx.v += 0.25;
        }
        stood[i] = on;
      }
      const ft = ph === 'idle' && S.extra?.calm ? now(S.time ?? 0, 8, 3.6, 0.3) : -1;
      for (const i of [0, 1, 2])
        if (cue('ring' + i, ft > 0.457 + i * 0.055 && ft < 0.6)) {
          fx?.emit('sparks', { on: J.wheel, at: [0, 0.9, 1.2], n: 4, speed: 2, life: 0.3 });
          G.y.v -= 0.8;
        }
      if (cue('die', P.die > 0.3))
        fx?.emit('blast', { on: J.all, at: [0, 3.2, 0], r: 1.7, colors: ['red', 'yellow', 'blue', 'steel'] });
      const b = floor(((S.time ?? 0) + 1.3) / 3.4);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink?.();
      }
      apply();
    }
    me.face?.tick?.(dt);
  }
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 1.5 * z * power;
      G.rz.v -= 1.5 * x * power;
      G.y.v -= 1.5 * power;
      G.tip.v += 2 * z * power;
      G.r[0].v += 3 * power;
      G.r[1].v += 2 * power;
      for (const L of G.h) {
        L.x.v += 2 * x * power;
        L.z.v += 2 * z * power;
      }
    },
  };
}
