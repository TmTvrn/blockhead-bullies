// How Die moves. A gambler who has never won: he leaves everything to chance and helps chance a little.
// `A` is how far the cube has rolled on its axle (0 upright, + to the left as you see him from behind), `fa` the face against it: it clicks back upright by quarters.
// `f` folds the fork with the boots flat on his back; `h` lets the boots hang on it. s0..s3: how far the pips of a lid stick out (0 flush, .4 at rest, 1.05 all the way);
// F.pip adds to a single one. o0..o3: the lid itself stands out. Nothing goes into the floor: whatever sticks out lifts him.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { E, STAND, ANKLE, ROD, FEET, HIP, HINGE, LOW, HIGH, REACH, LID, DEEP, PIPS, PR, CAP } from './model.js';
import { soleOf, track, spring, run, hulls, lowest, burst } from './feet.js';
const { floor, round, hypot, exp } = Math,
  U = 1 / SCALE,
  TAU = 2 * PI,
  Q = PI / 2,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  OUT = 0.4,
  DOWN = E - STAND;
export const CARD = {
  name: 'Die',
  line: 'A gambler who has never won, because he has no six.',
  weapon: 'Throws himself. The number on top is how often he stomps',
  tool: 'After the last stomp two of his lids stand jammed. Hit the brass latch on the edge of a lid: it flies off, pips and all',
  helps: 'Decides for the little ones who goes first, and cheats so that the smallest wins',
  size: [1.95, 2.2, 13],
};
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'Come on, six!': [
    ['notice', 0.7],
    ['wind', 2.4],
    ['strike', 3.8],
    ['recover', 3.6],
  ],
  'Spin the corner': [
    ['notice', 0.5],
    ['wind', 1.2, { mode: 'spin' }],
    ['strike', 2.2, { mode: 'spin' }],
    ['recover', 3.2, { mode: 'spin' }],
  ],
  Walk: [['idle', 3, { move: 1 }]],
  Fidget: [['idle', 9, { calm: true }]],
  Laugh: [['laugh', 2]],
  Gasp: [['gasp', 0.75]],
  Panic: [['panic', 1.8]],
  Fume: [['fume', 0.95]],
  Punched: [['ouch', 0.5, { hit: 1 }]],
  Dizzy: [['stun', 1.9, { hit: 1 }]],
  Disarmed: [...act('disarmed', 5.8), ...act('surrender', 5)],
  Surrender: act('surrender', 5),
  Helps: [...act('helps', 4), ...act('helps', 4)],
  'Knocked out': [['die', 3.2]],
};
const CYCLE = 0.62,
  STANDS = 0.56,
  WALK = 0.75 * U,
  FLY = 0.2,
  FELL = 0.4,
  CLICK = 0.43,
  STOMP = 0.5,
  BEAT = 0.092,
  BURST = 0.61,
  LAND = 0.12,
  FAR = 4.0,
  LEFT = V(-2.7, 0, 3.0),
  AFTER = 0.42,
  BEHIND = V(LEFT.x - 2.55 * Math.sin(0.42), 0, LEFT.z - 2.55 * Math.cos(0.42)),
  shotAt = (i) => 0.17 + i * 0.026;
const SOLE = soleOf(FEET),
  CORNERS = [-1, 1].flatMap((x) =>
    [-1, 1].flatMap((y) =>
      [-1, 1].flatMap((z) => [V(x * E, y * (E - 0.11), z * (E - 0.04)), V(x * (E - 0.11), y * E, z * (E - 0.04))]),
    ),
  );
const TILES = [0, 1, 2, 3].map((k) => new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -Q * k)),
  out = (k, x, y, z, o = V()) => o.set(x, E + y, z).applyQuaternion(TILES[k]);

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 });
  me.tip = J.body;
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    A: 0,
    fa: 0,
    lift: 0,
    f: 0,
    h: 0,
    s0: OUT,
    s1: OUT,
    s2: 0,
    s3: OUT,
    o0: 0,
    o1: 0,
    o2: 0,
    o3: 0,
    fx: null,
    fz: null,
    key: 0,
    shake: 0,
    off: 0,
    pals: 0,
    boom: -1,
    plate: 0,
    crack: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    p0: 0,
    w0: 0.18,
    x1: 0,
    y1: 0,
    z1: 0,
    p1: 0,
    w1: 0.18,
  });
  let P = fresh(),
    F = { pip: [] },
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    speed = null,
    winks = 0,
    last = { k: '', p: 0 },
    wound = 0;
  const G = {
    rx: spring(13, 0.2, 0.25, 0.25),
    rz: spring(13, 0.2, 0.25, 0.25),
    y: spring(18, 0.24, 0.2, 0.25),
    key: spring(40, 0.16, 0.8, 0.8),
    plate: spring(70, 0.1, 0, 0.06),
    pip: spring(46, 0.12, 0, 0.16),
  };
  const go = (p, list) => track(P, p, list),
    put = (i, o) => {
      for (const n in o) P[n + i] = o[n];
    },
    both = (o) => (put(0, o), put(1, o)),
    pips = (s, k = 1) => {
      for (const i of [0, 1, 3]) P['s' + i] = mix(P['s' + i], s, k);
    },
    one = (i, d) => {
      F.pip[i] = (F.pip[i] ?? 0) + d;
    },
    arc = (u) => 4 * u * (1 - u),
    hopTo = (p, a, b, y = 0.25) => {
      if (p > a && p < b) both({ y: y * sin((PI * (p - a)) / (b - a)) });
    },
    part = (p, a, b) => clamp01((p - a) / (b - a));
  const FREE = {}; // pips that are on their own: { at, q }

  // Tiny careful steps: a crack would be bad luck. Every fourth step he checks.
  function walk(t, m) {
    if (m < 0.01) return;
    P.fx = P.fz = 0;
    const v = speed ?? m * WALK,
      k = min(1, m * 1.4),
      a = min(0.6, (v * CYCLE * STANDS) / 2),
      u = (((t / CYCLE) % 1) + 1) % 1,
      slow = (((t / CYCLE / 4) % 1) + 1) % 1,
      look = beat(slow, 0.5, 0.58, 0.8, 0.9) * k;
    for (let i = 0; i < 2; i++) {
      const w = (u + i / 2) % 1;
      if (w < STANDS) put(i, { z: a * (1 - (2 * w) / STANDS) * k, p: 0.0 });
      else {
        const s = (w - STANDS) / (1 - STANDS);
        put(i, { z: -a * cos(PI * s) * k, y: 0.4 * k * sin(PI * s), p: 0.3 * k * sin(TAU * s) });
      }
    }
    const q = (u - STANDS / 2) * TAU;
    P.x = -0.15 * k * cos(q);
    P.rz = 0.12 * k * cos(q - 0.2);
    P.y = 0.1 * k * abs(cos(q));
    P.rx = 0.03 * k + 0.13 * look;
    P.ry = 0.07 * k * sin(q);
    one(1, 0.34 * k * (0.5 + 0.5 * sin(q * 2)));
    one(0, 0.12 * k * sin(q * 2 + 2));
    one(2, 0.12 * k * sin(q * 2 + 4));
    F.up = -1 * look;
    if (look > 0.4) F.mood = 'grit';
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
    const calm = reduce ? 0.35 : 1;
    F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0, flinch: 0, k: 1, pip: [], free: {}, lid: null, pals: null };
    P.t = t;
    P.calm = calm;
    P.dizzy = 0;
    // At rest he rocks from edge to edge and works his lucky pip.
    P.rz = 0.07 * sin(t * 1.7) * calm;
    P.y = 0.04 * sin(t * 3.4) * calm;
    one(1, 0.26 * max(0, sin(t * 1.7 + 0.6)) ** 3 * abs(sin(t * 7)) * calm);
    if (k === 'idle') walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 11);
    if (f.mood && !['held', 'thrown'].includes(k)) emote(t, k, p, f, calm);
    const spin = mode === 'spin';
    if (k === 'wind') (spin ? tilt : luck)(t, p, calm);
    else if (k === 'strike') (spin ? whirl : thrown)(t, p, calm);
    else if (k === 'recover') (spin ? zero : jammed)(t, p, calm);
    else if (k === 'stun') dizzy(t, p, calm);
    else if (k === 'act') (({ disarmed, surrender, helps })[extra.act] ?? nod)(t, p, calm);
    else if (k === 'die') empty(t, p, calm);
    else if (k === 'sleep') {
      const b = 0.5 + 0.5 * sin(t * 1.7);
      P.f = P.h = 1;
      P.y = DOWN;
      pips(0.1 + 0.25 * b);
      F.mood = 'sleepy';
    } else if (k === 'held') {
      P.y = 1.1;
      P.rz = 0.2 * sin(t * 5);
      P.h = 1;
      for (const i of [0, 1]) P['p' + i] = 0.8 * sin(t * 15 + i * PI);
      pips(0.5 + 0.4 * sin(t * 19));
      F.mood = f.mood;
    } else if (k === 'thrown') {
      P.y = 1.4;
      P.f = P.h = 1;
      P.A = t * 9;
      pips(0);
      F.mood = 'shock';
    } else if (k === 'idle' && extra.calm) fidget(t, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle') P.rx -= 0.16 * clamp01(flash);
  }

  // ---- the throw. A kiss for luck on the lucky pip, a good shake; the pips go flush, one click after the other, and he makes himself small.
  function luck(t, p, calm) {
    const shake = beat(p, 0.27, 0.32, 0.6, 0.68),
      a = t * 34;
    one(1, 0.62 * beat(p, 0.02, 0.06, 0.08, 0.11) + 0.62 * beat(p, 0.12, 0.16, 0.18, 0.23));
    const w = t * 19;
    /* shaken like a die in a hand that is not there: high up, to and fro */ P.ry = 0.3 * sin(w * 0.5) * shake;
    P.rz = 0.42 * sin(w) * shake * calm;
    P.x = 0.75 * sin(w - 0.5) * shake * calm;
    P.y = 1.15 * shake + 0.55 * shake * abs(cos(w));
    P.h = shake;
    for (const i of [0, 1]) P['p' + i] = 0.5 * sin(a + i * PI) * shake;
    for (let i = 0; i < 14; i++) if (PIPS[i][0] !== 2) one(i, 0.3 * sin(a * 1.3 + i * 2.1) * shake);
    const sink = ease((p - 0.7) / 0.1);
    PIPS.forEach(([k], i) => {
      if (k !== 2) one(i, -OUT * ease((p - 0.69 - 0.008 * i) / 0.03));
    });
    void sink;
    go(p, [
      [0.02, { rx: 0 }],
      [0.18, { rx: -0.1 }],
      [0.24, { rx: 0 }],
      [0.68, { rx: -0.05 }],
    ]);
    const f = ease((p - 0.82) / 0.08);
    P.f = f;
    P.h = max(P.h, f);
    P.y = mix(P.y, DOWN, f * f) + 1.1 * beat(p, 0.77, 0.83, 0.845, 0.9);
    P.rz *= 1 - f;
    P.shake = 0.6 * ease((p - 0.9) / 0.08);
    F.mood = p < 0.25 ? 'smug' : p < 0.68 ? 'manic' : p < 0.84 ? 'grit' : 'angry';
    F.up = p < 0.25 ? 1 : 0;
    F.glow = 0.5 * f;
    if (p < 0.25 && beat(p, 0.02, 0.06, 0.17, 0.22) > 0.5) F.mood = 'sniff';
  }
  // He leaps, tumbles, and stands on his edge: five? two? He would so much like a six. Then he falls, and it is five. It is always five.
  function thrown(t, p, calm) {
    P.f = P.h = 1;
    pips(0);
    P.fx = P.fz = 0;
    const u = part(p, 0, FLY),
      edge = TAU + PI / 4;
    P.z = FAR * u;
    if (p < FLY) {
      P.A = edge * u;
      P.y = DOWN + 0.7 * u + 4.2 * arc(u);
      P.x = 1.7 * u;
      F.mood = 'shock';
      P.ry = 0.5 * sin(PI * u);
      return;
    }
    const hang = part(p, FLY, 0.36),
      fall = part(p, 0.36, FELL),
      rock = mix(sin(hang * 15) * 0.55, -1.25, beat(hang, 0.6, 0.76, 0.86, 1));
    P.z = FAR;
    P.A = edge + 0.24 * rock + (PI / 4) * fall ** 2;
    P.x = 1.7 - E * Math.SQRT2 * sin(P.A - edge);
    P.y = DOWN - 0.4;
    P.shake = 0.5 * hang * (1 - fall);
    if (fall >= 1) P.x = 0;
    F.mood = hang < 0.95 ? 'shock' : 'stun';
    F.look = rock;
    F.up = 0.6;
    F.brow = 1;
    if (p >= FELL) {
      const c = ease((p - CLICK) / 0.035),
        out5 = ease((p - 0.46) / 0.03);
      P.A = TAU + Q;
      P.fa = -(TAU + Q) * c + TAU * c;
      P.lift = 0.2 * beat(p, FELL + 0.01, CLICK, CLICK + 0.03, CLICK + 0.05);
      P.s1 = OUT * 1.6 * out5;
      P.y = DOWN - 0.4;
      const n = floor((p - STOMP) / BEAT),
        v = p >= STOMP && n < 5 ? (p - STOMP) / BEAT - n : -1;
      for (let i = 0; i < 5; i++) one(3 + i, -P.s1 * ease((p - STOMP - i * BEAT) / 0.02)); // the five pips on top count down
      if (v >= 0) {
        const kick = beat(v, 0, 0.2, 0.32, 0.62);
        P.s3 = 1.05 * kick;
        const up = part(v, 0.08, 0.95);
        P.y = DOWN + [1.7, 2.0, 2.3, 2.7, 3.5][min(4, n)] * arc(up) * (v > 0.08 ? 1 : 0);
        P.rz = 0.13 * sin(PI * up) * (n % 2 ? -1 : 1);
        P.z = FAR + 0.0 * n;
        for (const i of [0, 1]) P['p' + i] = 0.6 * sin(PI * up);
      }
      F.mood = p < CLICK ? 'stun' : p < STOMP ? 'manic' : v >= 0 && v < 0.55 ? 'angry' : v >= 0 ? 'bellow' : 'haha';
      F.brow = p > STOMP ? -0.5 : 0;
      F.glow = p > STOMP ? 0.5 : 0;
      F.look = F.up = 0;
    }
  }
  // Now both side lids stand out and stay out. He notices the left one. Then the right one.
  function jammed(t, p, calm) {
    Object.assign(P, { f: 1, h: 1, A: Q, fa: -Q, z: FAR, y: DOWN - 0.4, s1: 0, s0: 0, s3: 0 });
    P.fx = P.fz = 0;
    const pull = p > 0.3 && p < 0.44 ? abs(sin((p - 0.3) * 67)) * (0.6 + 3 * (p - 0.3)) : 0,
      j = ease(p / 0.012) * (1 - ease((p - 0.45) / 0.02));
    P.o0 = P.o2 = (0.95 + 0.12 * exp(-p * 40) * sin(p * 300) - 0.26 * pull) * j;
    {
      const a = beat(p, 0.13, 0.155, 0.185, 0.2),
        b = beat(p, 0.215, 0.24, 0.27, 0.285);
      P.o2 += (0.36 * b - 0.5 * a) * j;
      P.o0 += (0.36 * a - 0.6 * b) * j;
      P.x += 0.22 * (a - b);
      P.ry = 0.12 * (a - b);
      const kick = beat(p, 0.28, 0.31, 0.42, 0.45) + 0.4 * (a + b);
      for (const i of [0, 1]) P['p' + i] = 0.7 * sin(t * 24 + i * PI) * kick;
    }
    P.s0 = P.s2 = 0.25 * j;
    P.rz = 0.09 * pull * sin(t * 40);
    P.shake = 0.6 * pull;
    const u = part(p, 0.54, 0.74),
      s = ease(u);
    if (p > 0.5) {
      P.y = DOWN - 0.6 * beat(p, 0.5, 0.53, 0.535, 0.55) * 0;
      P.A = Q + (TAU - Q) * ease(u / 0.6);
      P.z = FAR * (1 - s);
      P.y = mix(DOWN, 0, s) + 3.4 * arc(u);
      P.f = 1 - ease((u - 0.55) / 0.3);
      P.h = 1 - ease((p - 0.72) / 0.03);
      pips(OUT, ease((u - 0.7) / 0.3));
      const c = ease((p - 0.79) / 0.03);
      P.fa = -Q + (Q - TAU) * 1 * c;
      P.lift = 0.2 * beat(p, 0.77, 0.79, 0.82, 0.85);
      P.y -= 0.35 * beat(p, 0.735, 0.76, 0.77, 0.84);
    }
    F.mood =
      p < 0.03
        ? 'shock'
        : p < 0.1
          ? 'smug'
          : p < 0.13
            ? 'shock'
            : p < 0.19
              ? 'grit'
              : p < 0.215
                ? 'shock'
                : p < 0.275
                  ? 'grit'
                  : p < 0.3
                    ? 'shock'
                    : p < 0.45
                      ? 'stun'
                      : p < 0.54
                        ? 'dazed'
                        : p < 0.74
                          ? 'shock'
                          : p < 0.83
                            ? 'stun'
                            : 'smug';
    F.look = p > 0.08 && p < 0.185 ? 1 : p >= 0.185 && p < 0.27 ? -1 : p >= 0.27 && p < 0.3 ? 1 : 0;
  }

  // ---- on one corner, like a top. And then he lies on his face, and what is on top now is his back: no pips. Zero.
  const TIP = 0.6155; // a cube stands on its corner
  function tilt(t, p, calm) {
    const f = ease((p - 0.12) / 0.16),
      up = ease((p - 0.45) / 0.3);
    P.f = f;
    P.h = f;
    P.y = mix(0, DOWN - 0.4, f * f) + 0.5 * beat(p, 0.08, 0.17, 0.18, 0.27);
    P.rz = 0;
    P.fx = P.fz = 0;
    P.A = (PI / 4) * up;
    P.rx = TIP * up;
    P.ry = -1.5 * ease((p - 0.55) / 0.4);
    pips(OUT * (1 - f));
    P.shake = 0.5 * up;
    F.mood = p < 0.3 ? 'smug' : p < 0.6 ? 'grit' : 'manic';
    F.glow = 0.4 * up;
  }
  function whirl(t, p, calm) {
    const s = 1 - max(0, 1 - p) ** 1.8,
      turns = TAU * 7,
      w = ease((p - 0.68) / 0.32),
      on = beat(p, 0.02, 0.1, 0.72, 0.9),
      a = TAU * ease(p / 0.86);
    P.f = P.h = 1;
    P.A = PI / 4;
    P.ry = -1.5 + (turns + 1.5) * s;
    P.rx = TIP + 0.2 * w * sin(p * 60);
    P.rz = 0.2 * w * cos(p * 60);
    P.y = DOWN - 1;
    P.fx = P.fz = 0;
    P.x = 2.0 * sin(a);
    P.z = 2.2 * (1 - cos(a)) * 0.9;
    pips(0.95 * on);
    P.s2 = 0.95 * on;
    F.mood = p < 0.68 ? 'rage' : 'dazed';
    F.glow = 0.5 * (1 - w);
    F.look = w * sin(p * 60);
  }
  function zero(t, p, calm) {
    const d = part(p, 0, 0.055),
      u = part(p, 0.68, 0.86),
      s = ease(u),
      flop = beat(p, 0.055, 0.08, 0.085, 0.13),
      kick = beat(p, 0.24, 0.27, 0.58, 0.64);
    P.f = 1 - ease((u - 0.4) / 0.35);
    P.h = 1 - ease((p - 0.84) / 0.03);
    P.A = PI / 4 - (PI / 4) * d;
    P.rx = mix(TIP, Q, d * d);
    P.y = DOWN - 1;
    pips(0);
    P.fx = P.fz = 0;
    P.rx -= 0.12 * flop;
    for (const i of [0, 1]) P['p' + i] = 0.75 * sin(t * 13 + i * PI) * kick + 0.25 * beat(p, 0.13, 0.16, 0.2, 0.24);
    P.key = 9 * ease((p - 0.1) / 0.5);
    P.rz = 0.05 * sin(t * 13) * kick;
    P.rx -=
      0.05 * beat(p, 0.32, 0.36, 0.365, 0.39) +
      0.1 * beat(p, 0.42, 0.465, 0.47, 0.5) +
      0.17 * beat(p, 0.52, 0.57, 0.575, 0.6);
    if (p > 0.6) {
      P.rx -= 0.1 * beat(p, 0.6, 0.66, 0.665, 0.69);
      if (p > 0.68) {
        P.rx = Q * (1 - s) - 0.25 * sin(PI * s);
        P.y = mix(DOWN, 0, s) + 2.6 * arc(u);
        pips(OUT, s);
      }
    }
    P.y -= 0.3 * beat(p, 0.855, 0.88, 0.885, 0.95);
    F.mood = p < 0.68 ? 'stun' : p < 0.86 ? 'shock' : 'sniff';
    F.look = p > 0.88 ? sin((p - 0.88) * 50) : 0;
  }

  function emote(t, k, p, f, calm) {
    F.mood = f.mood;
    P.rx += f.lean * 0.6;
    P.rz += f.roll;
    P.ry += f.look;
    F.look = f.look;
    const rattle = (a, w = 23) =>
      PIPS.forEach(([s], i) => {
        if (s !== 2) one(i, a * sin(t * w + i * 2.3));
      });
    if (k === 'laugh') {
      const s = sin(t * 9.5);
      P.rz = 0.17 * s;
      P.y = 0.22 * abs(s);
      P.fx = P.fz = 0;
      P.x = -0.15 * s;
      put(0, { y: 0.3 * max(0, -s) });
      put(1, { y: 0.3 * max(0, s) });
      rattle(0.28, 31);
      P.rx -= 0.1 * f.back;
    } else if (k === 'notice') {
      go(p, [
        [0.12, { y: 0.45, rx: -0.1 }, 'out'],
        [0.26, { y: -0.1, rx: 0 }],
        [0.4, { y: 0 }],
      ]);
      hopTo(p, 0.02, 0.24, 0.35);
      pips(0.85, beat(p, 0.0, 0.08, 0.3, 0.42));
      F.mood = p < 0.32 ? 'shock' : 'smug';
      P.rz = 0.1 * ease((p - 0.4) / 0.15);
      one(1, 0.5 * beat(p, 0.6, 0.66, 0.7, 0.78));
    } else if (k === 'gasp') {
      const up = beat(p, 0.02, 0.14, 0.5, 0.95);
      pips(1.0, up);
      P.y = 0.7 * up;
      hopTo(p, 0.02, 0.6, 0.55);
      P.rx = -0.12 * up;
      P.lift = 0.12 * up;
    } else if (k === 'panic') {
      // Which side is up?
      const on = beat(p, 0.02, 0.1, 0.84, 0.94),
        a = TAU * 2 * clamp01(p / 0.9);
      P.x = 1.3 * sin(a) * on;
      P.z = 1.0 * (1 - cos(a)) * on;
      P.ry = 0.5 * cos(a) * on;
      P.y = 0.5 * abs(sin(t * 13)) * on;
      for (const i of [0, 1])
        put(i, { y: 0.5 * max(0, sin(t * 26 + i * PI)) * on, p: 0.4 * sin(t * 26 + i * PI) * on });
      rattle(0.4 * on, 37);
      P.fa = -TAU * ease(p / 0.9) * 2;
      P.lift = 0.14 * on;
      P.rz = 0.2 * sin(t * 13) * on;
      F.mood = 'shock';
      F.look = sin(t * 9);
    } else if (k === 'fume') {
      const up = f.hop * 4;
      P.y = up * 0.45 - 0.9 * max(0, f.squash) * 0.3;
      both({ y: up * 0.45 });
      pips(0.15 + 0.7 * up);
      F.glow = 0.3;
      F.brow = -0.8;
      P.rx = 0.08;
    } else if (k === 'ouch') {
      const hit = beat(p, -0.02, 0.06, 0.15, 1);
      P.z += 0.35 * f.lean;
      P.fx = P.fz = 0;
      P.s3 = OUT - 0.4 * beat(p, 0, 0.03, 0.06, 0.4);
      P.s1 = OUT + 0.65 * beat(p, 0.02, 0.09, 0.13, 0.6);
      P.s0 = OUT + 0.35 * beat(p, 0.1, 0.2, 0.24, 0.7);
      P.lift = 0.15 * hit;
      P.fa = 0.35 * beat(p, 0.02, 0.1, 0.12, 0.5);
      F.flinch = -hit;
    } // in on the one side, out on the other
  }
  function dizzy(t, p, calm) {
    const on = ease(p / 0.1) * (1 - ease((p - 0.86) / 0.12)),
      a = t * 4.4;
    P.fa = -TAU * 2 * ease((p - 0.02) / 0.84);
    P.lift = 0.13 * on;
    P.x = 0.3 * sin(a) * on * calm;
    P.fx = P.fz = 0;
    P.rz = -0.17 * sin(a) * on;
    P.rx = 0.1 * cos(a) * on;
    for (const i of [0, 1]) {
      put(i, { x: 0.2 * on });
    }
    PIPS.forEach(([s], i) => {
      if (s !== 2) one(i, 0.25 * sin(a * 1.5 + i) * on);
    });
    P.dizzy = on;
    F.mood = p < 0.15 ? 'stun' : 'dazed';
    F.look = sin(a) * on;
    F.up = cos(a) * on;
  }
  function nod(t, p) {
    P.rx = 0.12 * abs(sin(p * PI * 4));
    F.mood = 'smug';
  }

  // Idle: one pip pops out; he presses it in with a jerk, and another pops. Later a little throw, just for himself; it is a two; he makes sure nobody saw.
  function fidget(t, calm) {
    const pop = now(t, 9, 3.9, 0.4),
      toss = now(t, 9, 3.8, 4.8);
    if (pop >= 0) {
      const on = beat(pop, 0, 0.04, 0.95, 1),
        order = [1, 5, 13, 2, 6];
      P.rz *= 1 - on;
      P.y *= 1 - on;
      order.forEach((i, n) => {
        const a = 0.05 + n * 0.12;
        one(i, 0.65 * beat(pop, a, a + 0.018, a + 0.1, a + 0.12));
        const jerk = beat(pop, a + 0.08, a + 0.11, a + 0.115, a + 0.15),
          side = PIPS[i][0];
        P.y -= 0.28 * jerk;
        P.rz +=
          (side === 1 ? -0.14 : side === 3 ? 0.14 : 0) *
          (beat(pop, a + 0.01, a + 0.04, a + 0.07, a + 0.1) - 1.2 * jerk);
        if (pop > a + 0.02 && pop < a + 0.12) {
          F.look = side === 1 ? 1 : side === 3 ? -1 : 0;
          F.up = side === 0 ? 1 : 0;
          F.mood = 'shock';
          F.k = 0.7;
        }
        if (jerk > 0.3) {
          F.mood = 'stun';
          F.k = 1;
        }
      });
      const all = beat(pop, 0.74, 0.76, 0.86, 0.95);
      pips(1.0, all);
      P.y += 0.35 * beat(pop, 0.73, 0.77, 0.78, 0.83);
      hopTo(pop, 0.74, 0.82, 0.3);
      if (pop > 0.68 && pop < 0.74) F.mood = 'smug';
      if (pop >= 0.74) F.mood = pop < 0.9 ? 'shock' : 'sniff';
    } else if (toss >= 0) {
      const u1 = part(toss, 0.12, 0.26),
        u2 = part(toss, 0.68, 0.82),
        s1 = ease(u1),
        s2 = ease(u2),
        sit = u1 >= 1 && u2 <= 0;
      P.rz *= 0;
      P.y = 0;
      P.A = -Q * ease((u1 - 0.3) / 0.7) - 1.5 * PI * ease(u2 / 0.6);
      P.fa = Q * ease((toss - 0.31) / 0.02) + 1.5 * PI * ease((toss - 0.86) / 0.025);
      P.lift = 0.18 * (beat(toss, 0.29, 0.31, 0.33, 0.35) + beat(toss, 0.84, 0.86, 0.88, 0.9));
      P.f = u2 > 0 ? 1 - ease((u2 - 0.55) / 0.3) : ease(u1 / 0.35);
      P.h = u2 > 0 ? 1 - ease((toss - 0.8) / 0.03) : ease(u1 / 0.15);
      P.fx = P.fz = 0;
      P.y =
        (u2 > 0 ? DOWN * (1 - s2) : DOWN * s1) + 2.0 * (arc(u1) + arc(u2)) - 0.35 * beat(toss, 0.02, 0.09, 0.1, 0.13);
      const air = beat(toss, 0.1, 0.13, 0.8, 0.84);
      pips(0, air);
      P.s3 = max(P.s3, OUT * beat(toss, 0.3, 0.34, 0.62, 0.68));
      if (sit) P.y = DOWN - 0.3;
      const hush = beat(toss, 0.44, 0.47, 0.62, 0.66);
      F.look = hush * sin((toss - 0.44) * 34);
      F.mood =
        toss < 0.12
          ? 'smug'
          : toss < 0.31
            ? 'shock'
            : toss < 0.44
              ? 'angry'
              : toss < 0.68
                ? 'sniff'
                : toss < 0.84
                  ? 'shock'
                  : 'smug';
      F.up = toss > 0.31 && toss < 0.44 ? 1 : 0;
      if (toss > 0.36 && toss < 0.44) F.mood = 'dazed';
    }
  }

  // ---- a lid is off, the one with the five. It lands on its edge like a coin on its rim, and its pips drop out. He throws himself once more: nothing on top. Really nothing.
  const lidQ = (yaw, lean = 0, o = new T.Quaternion()) =>
    o
      .setFromEuler(new T.Euler(0, yaw, 0))
      .multiply(new T.Quaternion().setFromEuler(new T.Euler(lean, 0, 0)))
      .multiply(
        new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0))),
      );
  const REST = lidQ(AFTER);
  function fallen(lean = 0) {
    const q = lidQ(AFTER, lean);
    const at = V(0, LID, 0)
      .applyAxisAngle(V(1, 0, 0), lean)
      .applyAxisAngle(V(0, 1, 0), AFTER)
      .add(LEFT);
    at.y += 0.5 * 0;
    return { at, q };
  }
  const LIES = [
    [0.5, 2.5, 0.4],
    [1.3, 1.6, 1.2],
    [-0.4, 3.0, 2.1],
    [-1.5, 1.9, 0.9],
    [2.2, 2.7, 2.7],
  ];
  function litter(p) {
    // the five pips on their way out of the lid
    LIES.forEach(([x, z, w], n) => {
      const i = 3 + n,
        a = LAND + 0.02 + n * 0.028,
        u = part(p, a, a + 0.12);
      if (u <= 0) return;
      const [, lx, lz] = PIPS[i],
        s = V(lx, 0.1, lz).applyQuaternion(REST).add(fallen().at),
        at = s.clone().lerp(V(LEFT.x + x, PR, LEFT.z + z), 1 - (1 - u) ** 1.6);
      at.y = max(PR, s.y - (s.y + 2.2) * u * u * 1.6);
      if (u > 0.55) at.y = PR + 0.35 * arc(part(u, 0.55, 0.85));
      F.free[i] = {
        at,
        q: new T.Quaternion()
          .setFromEuler(new T.Euler(0, w + 2 * u, 0))
          .multiply(new T.Quaternion().setFromEuler(new T.Euler(Q, 0, 0)))
          .multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 9 * u, 0))),
      };
    });
  }
  function disarmed(t, p, calm) {
    P.off = 1;
    P.s1 = 0;
    const fly = part(p, 0, LAND),
      s0 = V(E + 0.4, STAND, 0),
      end = fallen();
    const at = s0.lerp(end.at, fly);
    at.y += 3.6 * arc(fly);
    at.z += 2.0 * arc(fly);
    F.lid = {
      at,
      q: new T.Quaternion()
        .setFromEuler(new T.Euler(0, 0, -Q))
        .slerp(REST, ease(fly * 1.2))
        .multiply(new T.Quaternion().setFromEuler(new T.Euler(TAU * fly, 0, 0))),
    };
    if (fly >= 1) {
      const w = 0.16 * exp(-(p - LAND) * 45) * cos((p - LAND) * 130);
      F.lid = fallen(w);
      F.lid.at.y += abs(w) * 0.3;
    }
    litter(p);
    const jerk = beat(p, 0, 0.015, 0.03, 0.09),
      see = beat(p, 0.13, 0.17, 0.27, 0.31),
      feelIt = beat(p, 0.31, 0.35, 0.42, 0.46),
      shake = beat(p, 0.47, 0.5, 0.55, 0.58),
      a = t * 34;
    P.rz = -0.2 * jerk - 0.12 * feelIt;
    P.ry = -0.45 * see - 0.35 * feelIt;
    P.rz += 0.05 * feelIt * sin(p * 180);
    one(3, 0);
    P.r1 = 0.55 * feelIt * abs(sin(p * 90));
    P.fx = P.fz = 0;
    P.x = 0.2 * sin(a) * shake;
    P.rz += 0.17 * sin(a) * shake;
    P.y = -0.3 * beat(p, 0.555, 0.58, 0.585, 0.6);
    hopTo(p, 0, 0.05, 0.2);
    const u = part(p, 0.59, 0.72),
      s = ease(u);
    P.A = (TAU + Q) * ease((u - 0.25) / 0.75);
    P.f = ease(u / 0.3);
    P.h = ease(u / 0.12);
    P.y += DOWN * s + 3.6 * arc(u);
    pips(0, ease(u / 0.2));
    P.s1 = 0;
    if (u >= 1) P.y = DOWN - 0.4;
    P.fa = -(TAU + Q) * ease((p - 0.755) / 0.02) + TAU * ease((p - 0.755) / 0.02);
    P.lift = 0.2 * beat(p, 0.735, 0.755, 0.775, 0.79);
    const poke =
      0.8 * beat(p, 0.835, 0.845, 0.855, 0.87) +
      1.0 * beat(p, 0.88, 0.89, 0.9, 0.915) +
      1.3 * beat(p, 0.93, 0.94, 0.965, 0.985);
    P.r1 += poke;
    P.rz += 0.05 * poke * sin(t * 50);
    P.y += 0.25 * poke;
    F.mood =
      p < 0.05
        ? 'stun'
        : p < 0.31
          ? 'shock'
          : p < 0.46
            ? 'stun'
            : p < 0.58
              ? 'manic'
              : p < 0.74
                ? 'shock'
                : p < 0.79
                  ? 'manic'
                  : p < 0.84
                    ? 'smug'
                    : 'shock';
    F.k = p > 0.31 && p < 0.46 ? 0.6 : 1;
    F.look = -0.8 * see + 1 * feelIt;
    F.up = p > 0.79 ? 1 : 0;
    F.brow = p > 0.84 ? 1 : 0;
  }
  // He hides behind his own five. One eye finds a hole, then the other eye another hole, then he looks over the top; and then it falls over.
  function surrender(t, p, calm) {
    P.off = 1;
    P.s1 = P.s0 = P.s3 = 0;
    P.f = P.h = 1;
    P.A = Q;
    P.fa = -Q;
    P.fx = P.fz = 0;
    litter(1);
    const u = part(p, 0.02, 0.09),
      drop = part(p, 0.74, 0.8),
      lean = Q * drop ** 2.4;
    F.lid = fallen(lean);
    if (drop >= 1) F.lid.at.y = 0.06 + 0.12 * abs(sin((p - 0.8) * 90)) * exp(-(p - 0.8) * 60);
    P.x = BEHIND.x * ease(u);
    P.z = BEHIND.z * ease(u);
    P.y = DOWN - 0.4 + 1.3 * arc(u);
    const one1 = beat(p, 0.24, 0.28, 0.4, 0.43),
      two = beat(p, 0.44, 0.48, 0.57, 0.6),
      over = beat(p, 0.63, 0.7, 0.86, 0.95);
    P.s3 = 0.38 * (one1 + two) + 1.05 * over;
    P.ry = AFTER * ease(u) * (1 - ease((p - 0.86) / 0.1));
    {
      const d = 0.12 * one1 - 0.34 * two;
      P.x += cos(AFTER) * d;
      P.z -= sin(AFTER) * d;
    }
    {
      const fear =
          beat(p, 0.09, 0.11, 0.17, 0.19) +
          0.7 * beat(p, 0.29, 0.31, 0.36, 0.38) +
          beat(p, 0.41, 0.42, 0.44, 0.45) +
          0.7 * beat(p, 0.5, 0.52, 0.55, 0.57) +
          beat(p, 0.6, 0.61, 0.64, 0.66),
        q = fear * calm;
      P.rz += 0.024 * q * sin(t * 63);
      P.y += 0.04 * q * abs(sin(t * 63));
      P.r1 = 0.3 * q * abs(sin(t * 40));
      P.key += 0.5 * q * sin(t * 40);
      for (const i of [0, 1]) P['p' + i] = 0.25 * q * sin(t * 63 + i * PI);
      if (drop <= 0) {
        const was = F.lid;
        F.lid = fallen(0.03 * q * sin(t * 63 - 2.4));
        void was;
      }
    }
    const bow = ease((p - 0.9) / 0.08);
    P.rx = 0;
    F.mood = p < 0.2 ? 'stun' : 'shock';
    if (one1 < 0.4 && two < 0.4 && over < 0.4 && p > 0.2 && p < 0.8) F.mood = p < 0.27 ? 'stun' : 'shock';
    F.k = p > 0.84 ? 0.8 : 0.9;
    F.brow = 1;
    F.look = 0.7 * (one1 + two) * sin(p * 75) + (p > 0.68 && p < 0.75 ? sin(p * 90) : 0);
    F.up = -0.9 * beat(p, 0.79, 0.82, 0.88, 0.92) - 0.6 * bow;
  }
  // Later: which of the two may go first? He tips towards the big one, and hangs, and hangs; then a pip at the back of him gives a little push. The small one!
  function helps(t, p, calm) {
    P.pals = 1;
    P.f = P.h = 1;
    pips(0);
    P.s0 = OUT;
    P.rz = 0;
    P.fx = P.fz = 0;
    const up = ease((p - 0.06) / 0.16),
      hang = part(p, 0.2, 0.5),
      back = part(p, 0.5, 0.58),
      a = (PI / 4 + 0.08 + (0.03 + 0.1 * hang) * sin(hang * 17)) * up * (1 - back ** 2);
    P.A = -a;
    P.x = E - E * Math.SQRT2 * sin(PI / 4 - a);
    if (a <= 0) P.x = 0;
    P.y = DOWN - 0.4;
    P.fa = 0;
    one(6, 0.42 * beat(p, 0.46, 0.5, 0.52, 0.57));
    for (const i of [0, 1]) P['p' + i] = 0.5 * sin(t * 15 + i * PI) * beat(p, 0.2, 0.26, 0.5, 0.56);
    const joy = beat(p, 0.6, 0.64, 0.9, 0.96),
      h = joy * abs(sin((p - 0.6) * 32));
    one(1, 0.35 * joy * abs(sin((p - 0.6) * 32)));
    F.pals = [
      { x: 4.9, z: 0.5, y: 0.35 * beat(p, 0.1, 0.16, 0.17, 0.22) + 0.2 * h, r: -0.12 * (up - back) },
      { x: -3.0 - 0.0 * p, z: 0.9, y: 1.1 * h, r: 0.12 * sin(p * 60) * joy },
    ];
    F.mood = p < 0.14 ? 'chuckle' : p < 0.42 ? 'shock' : p < 0.5 ? 'smug' : p < 0.62 ? 'wink' : 'haha';
    F.k = p < 0.42 && p > 0.14 ? 0.55 : 1;
    F.look = p < 0.4 ? 0.8 * up : -0.9 * ease((p - 0.4) / 0.04) * (1 - ease((p - 0.92) / 0.06));
    F.up = -0.4;
    F.brow = 0.3;
  }
  // ---- knocked out: he pays. Pip after pip shoots out of him, all fourteen, and when he has nothing left he goes pop.
  function empty(t, p, calm) {
    const u = clamp01(p / BURST);
    go(p, [
      [0.04, { rx: -0.22, y: 0.2 }, 'out'],
      [0.12, { rx: 0, y: 0 }],
    ]);
    hopTo(p, 0, 0.1, 0.3);
    let kick = 0,
      side = 0;
    PIPS.forEach(([s, x, z], i) => {
      const a = (p - shotAt(i)) * 3.2;
      if (s === 2) one(i, 0);
      if (a <= 0) {
        if (s !== 2) one(i, 0.3 * ease(p / 0.15) * abs(sin(t * 30 + i)));
        return;
      }
      const hit = exp(-a * 9);
      kick += hit;
      side += (s === 1 ? -1 : s === 3 ? 1 : 0) * hit;
      const o = out(s, x, 0.4, z, V()),
        d = V(0, 1, 0).applyQuaternion(TILES[s]),
        up = s === 2 ? 4 : s === 0 ? 11 : 6,
        spread = 4.5 + (i % 3);
      let y = o.y + STAND + 0.3,
        vy = up,
        left = a;
      while (left > 0) {
        const h = min(left, 1 / 60);
        vy -= 24 * h;
        y += vy * h;
        if (y < PR) {
          y = PR;
          vy = abs(vy) > 3 ? abs(vy) * 0.4 : 0;
        }
        left -= h;
      }
      const run1 = (1 - exp(-a * 1.8)) / 1.8,
        sx = s === 0 || s === 2 ? sin(i * 2.4) * 0.8 : d.x;
      F.free[i] = {
        at: V(o.x + sx * spread * run1, y, o.z + (1.2 * cos(i * 1.9) + 0.6) * spread * 0.7 * run1),
        q: new T.Quaternion().setFromEuler(new T.Euler(Q + (y > PR + 0.02 ? 9 * a : 0), i, 0, 'YXZ')),
      };
    });
    P.rz = 0.22 * side * calm;
    P.y += 0.35 * kick;
    P.shake = 0.3 + 0.7 * u;
    P.fa = -TAU * 3 * ease((p - 0.13) / 0.42);
    P.lift = 0.12 * ease((p - 0.15) / 0.1);
    P.crack = (p > 0.26) + (p > 0.37) + (p > 0.47);
    P.plate = 0.025 * P.crack;
    P.key = -10 * u;
    P.h = 0;
    F.mood = p < 0.1 ? 'stun' : p < 0.54 ? 'chatter' : 'shock';
    if (p > 0.54) {
      const b = part(p, 0.54, BURST);
      P.y -= 0.35 * (1 - b);
      P.shake = 1;
      P.o0 = P.o1 = P.o2 = P.o3 = (0.06 * abs(sin(t * 40)) + 0.3 * b * b) * calm;
      P.plate += 0.25 * b * b;
    }
    F.glow = 0.4 * u;
    P.boom = p > BURST ? (p - BURST) * 3.2 : -1;
    if (P.boom >= 0) F.mood = 'ko';
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    v = V(),
    w = V(),
    A = V(),
    B = V(),
    D = V(),
    M = new T.Matrix4(),
    M2 = new T.Matrix4(),
    ONE = V(1, 1, 1),
    hull = hulls(J),
    keyAt = J.key.position.clone(),
    keyTurn = J.key.rotation.clone(),
    Z = V(0, 0, 1),
    rims = [0, 1, 2, 3].map((i) => [PR * 0.95 * cos(i * Q), PR * 0.95 * sin(i * Q)]);
  const free = (f) => {
    const ay = v.set(0, 1, 0).applyQuaternion(f.q).y;
    w.copy(f.at);
    w.y = max(w.y, 0.01 - min(0, -CAP * ay) + PR * Math.sqrt(max(0, 1 - ay * ay)));
    return w;
  };
  function legs() {
    const body = J.body,
      fork = J.fork,
      f = clamp01(P.f),
      hang = max(clamp01(P.h), f);
    M.multiplyMatrices(body.matrix, fork.matrix);
    q2.setFromRotationMatrix(M);
    for (const [i, s, n] of [
      [0, -1, 'R'],
      [1, 1, 'L'],
    ]) {
      const boot = J['boot' + n],
        leg = J['leg' + n];
      q.setFromEuler(e.set(P['p' + i], s * P['w' + i], 0, 'YXZ'));
      let low = 9;
      for (const c of SOLE) low = min(low, w.copy(c).applyQuaternion(q).y);
      boot.position.set((P.fx ?? P.x) + s * (HIP + P['x' + i]), P['y' + i] - low, (P.fz ?? P.z) + P['z' + i]);
      boot.quaternion.copy(q);
      if (hang > 0) {
        q.setFromEuler(e.set(P['p' + i], s * P['w' + i], 0, 'YXZ')).premultiply(q2);
        v.set(s * HIP, -0.32, REACH).applyMatrix4(M);
        v.sub(w.set(0, ANKLE, 0).applyQuaternion(q));
        boot.position.lerp(v, hang);
        boot.quaternion.slerp(q, hang);
      }
      B.set(s * HIP, 0.05, REACH).applyMatrix4(M);
      A.set(0, ANKLE, 0).applyQuaternion(boot.quaternion).add(boot.position);
      D.subVectors(B, A);
      const far = D.length();
      if (far > ROD - 0.02) {
        v.copy(D).multiplyScalar((far - ROD + 0.02) / far);
        boot.position.add(v);
        A.add(v);
        D.subVectors(B, A);
      }
      let under = lowest(hull('boot' + n), boot.quaternion, w) + boot.position.y;
      if (under < 0) {
        boot.position.y -= under;
        A.y -= under;
        D.subVectors(B, A);
      }
      leg.position.copy(A);
      {
        v.set(0, 1, 0).applyQuaternion(boot.quaternion);
        const d = D.dot(v),
          side = Math.sqrt(max(0, D.lengthSq() - d * d)),
          need = 0.05 + 0.7 * side;
        if (d < need) D.addScaledVector(v, need - d);
      }
      leg.quaternion.setFromUnitVectors(v.set(0, 1, 0), D.lengthSq() > 1e-6 ? D.normalize() : v);
    }
  }
  function apply() {
    const t = P.t,
      wob = P.shake * P.calm,
      body = J.body,
      cube = J.cube,
      boom = P.boom >= 0;
    body.rotation.set(
      P.rx + G.rx.x + 0.012 * wob * sin(t * 97),
      P.ry + 0.012 * wob * sin(t * 71),
      P.rz + G.rz.x + 0.014 * wob * sin(t * 83),
      'YXZ',
    );
    cube.position.set(0, 0, 0);
    cube.rotation.set(0, 0, P.A);
    cube.updateMatrix();
    const s = [0, 1, 2, 3].map((k) => P['s' + k]),
      stick = PIPS.map(([k], i) => clampS(s[k] + (F.pip[i] ?? 0) + (s[k] > 0.05 && k !== 2 ? G.pip.x : 0)));
    q.copy(body.quaternion).multiply(cube.quaternion);
    let deep = 9;
    const low = (a) => {
      deep = min(deep, a.applyQuaternion(q).y);
    };
    for (const c of CORNERS) low(v.copy(c));
    PIPS.forEach(([k, x, z], i) => {
      if (F.free[i] || (P.off && k === 1)) return;
      const y = stick[i] + P['o' + k];
      if (y > 0) for (const [a, b] of rims) low(out(k, x + a, y, z + b, v));
    });
    for (const k of [0, 1, 2, 3])
      if (P['o' + k] > 0) for (const x of [-LID, LID]) for (const z of [-DEEP, DEEP]) low(out(k, x, P['o' + k], z, v));
    for (const x of [-0.95, 0.95]) for (const y of [-0.95, 0.95]) low(v.set(x, y, 1.74 + P.lift));
    for (const k of [0, 1, 2, 3])
      if (!(P.off && k === 1)) for (const x of [-0.25, 0.25]) low(out(k, x, -0.05 + P['o' + k], 1.9, v));
    {
      const f = clamp01(P.f),
        fork = J.fork;
      fork.position.set(0, mix(LOW, HIGH, f), HINGE - 0.06 * f);
      fork.rotation.set(Q * f, 0, 0);
      fork.updateMatrix();
      q.copy(body.quaternion).multiply(fork.quaternion);
      deep = min(deep, v.copy(fork.position).applyQuaternion(body.quaternion).y + lowest(hull('fork'), q, w));
    }
    body.position.set(P.x, max(STAND + P.y + G.y.x, 0.01 - deep), P.z);
    body.updateMatrix();
    legs();
    J.plate.position.set(0, 0, 1.72 + P.lift + max(0, G.plate.x) + P.plate);
    J.plate.rotation.set(-0.5 * G.plate.x, 0, P.fa + 0.6 * P.plate);
    J.key.position.copy(keyAt);
    J.key.rotation.set(keyTurn.x, keyTurn.y, P.key + wound + G.key.x);
    for (const k of [0, 1, 2, 3]) {
      const side = J['side' + k],
        ram = J['ram' + k];
      out(k, 0, P['o' + k], 0, side.position);
      side.quaternion.copy(TILES[k]);
      out(k, 0, P.off && k === 1 ? -0.55 + (P.r1 ?? 0) : s[k] + P['o' + k] - 0.42, 0, ram.position);
    }
    if (F.lid) {
      body.updateMatrix();
      M.multiplyMatrices(body.matrix, cube.matrix)
        .invert()
        .multiply(M2.compose(F.lid.at, F.lid.q, ONE))
        .decompose(J.side1.position, J.side1.quaternion, v);
    }
    me.pals.forEach((mesh, i) => {
      const g = F.pals?.[i];
      mesh.visible = !!g && !boom;
      if (g) {
        J['pal' + i].position.set(g.x, g.y, g.z);
        J['pal' + i].rotation.set(0, i ? 0.9 : -0.8, g.r);
      }
    });
    if (boom) burst(J, PIECES, P.boom, hull);
    cube.updateMatrix();
    PIPS.forEach(([k, x, z], i) => {
      const j = J['pip' + i];
      j.position.set(x, stick[i], z);
      j.quaternion.identity();
      const fr = F.free[i];
      if (fr) {
        const side = J['side' + k];
        side.updateMatrix();
        M.multiplyMatrices(body.matrix, cube.matrix)
          .multiply(side.matrix)
          .invert()
          .multiply(M2.compose(free(fr), fr.q, ONE))
          .decompose(j.position, j.quaternion, v);
      }
    });
    live.dizzy = P.dizzy ?? 0;
    const face = me.face;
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
  const clampS = (x) => max(0, min(1.06, x)),
    PIECES = {
      cube: [0.4, 4, -1.5, 3],
      plate: [-0.6, 6, 7, 6],
      side0: [-3.5, 7.5, 5.5, 5],
      side1: [5, 6, -1.5, 6],
      side2: [4, 3, 5, 5],
      side3: [-5.5, 7, -2, 6],
      key: [-3, 7, -4, 8],
      fork: [1, 6, -4, 4],
      bootL: [5.5, 5, 1.4, 6],
      bootR: [-3.6, 6, 3.8, 6],
      legL: [2, 8, -2, 7],
      legR: [-2.5, 8, -2, 7],
    };

  const KEEP = ['t', 'calm', 'off', 'boom', 'pals', 'crack', 'dizzy'];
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
      for (const n of ['rx', 'ry', 'rz', 'A', 'fa', 'key']) from[n] -= TAU * round((from[n] - P[n]) / TAU);
      P.fx ??= P.x;
      P.fz ??= P.z;
      const f = { ...from, fx: from.fx ?? from.x, fz: from.fz ?? from.z };
      for (const n in P) if (typeof P[n] === 'number' && !KEEP.includes(n)) P[n] = mix(P[n], f[n] ?? P[n], left);
    }
    apply();
  }

  // ---- what happens once, on its moment
  const puff = (n, r, o) => me.fx?.emit('puff', { on: me.root, x: P.x, y: 0.05, z: P.z, n, r, speed: 2, ...o }),
    jolt = (n) => {
      G.plate.v += 1.1 * n;
      G.key.v += 3 * n;
      G.pip.v += 1.6 * n;
    },
    clink = (on, r, o) => me.fx?.emit('clink', { on, x: 0, y: 0, z: 0, dir: [0, 0, 1], r, ...o }),
    sparks = (on, n = 10, o) => me.fx?.emit('sparks', { on, x: 0, y: 0, z: 0, n, speed: 3.5, ...o });
  const thud = (r, n = 6) => {
    jolt(2 * r);
    puff(n, 0.24);
    me.fx?.emit('slam', { on: me.root, x: P.x, y: 0.03, z: P.z, r });
  };
  const EVENTS = [
    ['wind', 0.77, () => jolt(0.6)],
    ['wind', 0.9, () => puff(5, 0.2)],
    ['strike', FLY, () => thud(0.9)],
    ['strike', FELL, () => thud(1.1, 8)],
    ['strike', CLICK, () => (jolt(0.7), clink(J.plate, 0.4))],
    ...[1, 2, 3, 4, 5].map((n) => ['strike', STOMP + n * BEAT - 0.004, () => thud(1.25, 7)]),
    [
      'recover',
      0.012,
      () => {
        jolt(3);
        for (const k of [0, 2]) clink(J['side' + k], 0.7, { y: 0.3 });
      },
    ],
    ['recover', 0.47, () => jolt(2)],
    ['recover', 0.74, () => puff(6, 0.22)],
    ['strikespin', 0.01, () => puff(5, 0.2)],
    ...[0.2, 0.4, 0.6].map((a) => ['strikespin', a, () => sparks(me.root, 8, { x: P.x, y: 0.1, z: P.z })]),
    ['recoverspin', 0.055, () => thud(1.3, 9)],
    ...[0.39, 0.5, 0.6].map((a, i) => ['recoverspin', a, () => thud(0.4 + 0.25 * i, 3)]),
    ['recoverspin', 0.86, () => puff(5, 0.2)],
    ...[0.31, 0.61, 0.89].map((a) => ['fume', a, () => puff(4, 0.18)]),
    [
      'actdisarmed',
      0.004,
      () => {
        jolt(3);
        sparks(J.cube, 20, { x: 1.6, z: 1.8 });
        clink(J.cube, 0.8, { x: 1.7, z: 1.9 });
      },
    ],
    ['actdisarmed', LAND, () => puff(5, 0.2, { x: LEFT.x, z: LEFT.z })],
    ['actdisarmed', 0.72, () => thud(1.1, 8)],
    ['actdisarmed', 0.86, () => clink(J.cube, 0.3, { x: 1.7 })],
    ['actsurrender', 0.09, () => puff(5, 0.2)],
    [
      'actsurrender',
      0.8,
      () => {
        jolt(2);
        puff(8, 0.24, { x: LEFT.x, z: LEFT.z + 1.6 });
      },
    ],
    ...PIPS.map((_, i) => [
      'die',
      shotAt(i),
      () => {
        jolt(1);
        sparks(J.cube, 3, { y: 1 });
      },
    ]),
    ...[0.26, 0.37, 0.47].map((a, i) => [
      'die',
      a,
      () =>
        me.fx?.emit('chips', {
          on: J.plate,
          x: 0.7 - 0.6 * i,
          y: 0.6 - 0.5 * i,
          z: 0.1,
          n: 5 + i,
          colors: ['red', 'yellow'],
        }),
    ]),
    [
      'die',
      BURST,
      () => {
        const o = { on: me.root, x: 0, y: 3, z: 0 };
        clink(me.root, 1.7, { y: 3, z: 1.5 });
        me.fx?.emit('chips', {
          ...o,
          n: 34,
          speed: 6.5,
          size: 0.09,
          colors: ['red', 'red', 'cream', 'blue', 'yellow'],
        });
        me.fx?.emit('sparks', { ...o, n: 22, speed: 6, spread: 1 });
        puff(9, 0.34, { y: 3, speed: 4 });
      },
    ],
  ];
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    turned = new T.Quaternion(),
    root = V(),
    rootWas = V();
  let seen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        k = P.calm;
      J.body.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.body.matrixWorld).divideScalar(size);
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 60 * dt + 0.3) {
        acc.copy(top).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 300);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
      } else vel.set(0, 0, 0);
      was.copy(top);
      seen = min(2, seen + 1);
      J.body.getWorldQuaternion(turned).invert();
      acc.applyQuaternion(turned).multiplyScalar(k);
      root.copy(me.root.position).divideScalar(size);
      const g = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = g > 0.4 && g < 14 ? mix(speed ?? g, g, 0.35) : null;
      rootWas.copy(root);
      if (S.phase === 'strike' || S.phase === 'die')
        for (const n of ['rx', 'rz', 'y']) if (G[n].was !== null) G[n].was = mix(P[n], G[n].was, 0.25);
      const az = max(-60, min(60, -acc.z)),
        ax = max(-60, min(60, acc.x));
      run(G.rx, dt, P.rx, az * 0.05);
      run(G.rz, dt, P.rz, ax * 0.05);
      run(G.pip, dt, 0, acc.y * 0.15);
      run(G.y, dt, P.y);
      run(G.key, dt, P.key);
      run(G.plate, dt, 0);
      wound += dt * (S.phase === 'idle' ? 0.5 : 0) * k;
      const key = S.phase + (S.mode ?? '') + (S.extra?.act ?? ''),
        p = S.p ?? 0,
        before = last.k === key && p >= last.p ? last.p : -1;
      for (const [n, a, f] of EVENTS) if (n === key && before < a && p >= a && p - a < 0.2) f();
      last = { k: key, p };
      const b = floor(((S.time ?? 0) + 0.4) / 2.9);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink();
      }
      apply();
    }
    me.face.tick(dt);
  }
  void exp;
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 5 * z * power;
      G.rz.v -= 4 * x * power;
      jolt(2 * power);
    },
  };
}
