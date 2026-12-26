// How the boxer moves. Everything he does goes through one spring: `H` is its length, `bx, bz` how far it is bent (radians, towards x and z),
// `tw` how far it is twisted. `aim()` turns a state into plain numbers, `apply()` solves coil, cable and arms from them, `tick()` runs what is loose.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { FLOOR, PAD, SEAT, REST, COIL, SHOULDER, UPPER, FORE, FIST, WHEEL, PLATE } from './model.js';
import { weld } from '../../kit/weld.js';
import { springOf as spring, run } from '../../kit/springs.js';
const { exp, floor, round, hypot, atan2, acos, sqrt } = Math,
  U = 1 / SCALE,
  TAU = 2 * PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k;
export const CARD = {
  name: 'Champ',
  line: 'A washed-up champion on a spring who still boxes for a crowd that went home.',
  weapon: 'Winds himself down with his own handwheel, then lets go into a one-two',
  tool: 'Dodge: the whip-round makes him punch himself and bow. Hit the big nut and the handwheel spins off; his coil goes slack',
  helps: 'Spars with the little ones: holds up his gloves as pads, and falls over on purpose',
  size: [1.7, 3.5, 11],
};
const act = (what, time, o) => [['act', time, { ...o, extra: { act: what } }]];
const MISS = 3.4,
  KO = 1.56,
  RISES = 2.9; // seconds: the whole of the missed blow, when he is on his nose, and when he gets up: that long his wheel can be hit
export const REEL = {
  'One-two!': [
    ['notice', 0.55],
    ['wind', 1.9],
    ['strike', 0.95],
    ['recover', MISS, { mode: 'miss' }],
  ],
  'Rope-a-dope': [
    ['notice', 0.42],
    ['wind', 1.7, { mode: 'rope' }],
    ['strike', 0.75, { mode: 'rope' }],
    ['recover', 1.1],
  ],
  Walk: [['idle', 2.6, { move: 1 }]],
  Fidget: [['idle', 8.8, { calm: true }]],
  Laugh: [['laugh', 1.9]],
  Gasp: [['gasp', 0.7]],
  Panic: [['panic', 1.4]],
  Fume: [['fume', 0.95]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 1.9, { hit: 1 }]],
  Disarmed: [...act('disarmed', 4.6), ...act('surrender', 4)],
  Surrender: act('surrender', 4),
  Helps: [...act('helps', 4), ...act('helps', 4)],
  'Knocked out': [['die', 2.6]],
};
const HOP = 0.62,
  STAND = 0.5,
  WALK = 1.25 * U,
  LOW = 1.2,
  TURN = 0.485,
  REACH = UPPER + FORE - 0.02,
  SLACK = 1.7,
  BURST = 0.655;

// The bend that carries the top of a coil `x` lengths to the side: (1 - cos b) / b = x.
const bendFor = (x) => {
  const s = Math.sign(x),
    a = min(0.7, abs(x));
  let b = 2 * a;
  for (let i = 0; i < 4; i++) b = (a * b * b) / max(1e-6, 1 - cos(b)) || 0;
  return s * min(1.9, b);
};
// He never reaches below this: corners of the box and the rim of the wheel, in the body's space.
const BOX = [-1, 1]
    .flatMap((i) =>
      [-1, 1].flatMap((k) => [
        [i * 1.65, 0.2, k * 1.25],
        [i * 1.62, 3.0, k * 1.25],
        [i * 1.5, 3.15, k * 1.1],
        [i * 2.16, 1.78, 0.2 + k * 0.36],
      ]),
    )
    .map((p) => V(...p)),
  RIM = Array.from({ length: 8 }, (_, i) => V(sin((i * PI) / 4) * 1.4, WHEEL.y, cos((i * PI) / 4) * 1.4));
const LIES = [-3.7, 0.16, 1.7]; // where the handwheel comes to rest

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 }),
    N = ['R', 'L'];
  me.tip = J.wheel;
  const fresh = () => ({
    H: REST,
    bx: 0,
    bz: 0,
    tw: 0,
    sq: 0.12,
    x: 0,
    y: 0,
    z: 0,
    pitch: 0,
    roll: 0,
    w: 0,
    wy: 0,
    off: 0,
    slack: 0.12,
    shake: 0,
    sway: 1,
    plate: 0,
    crack: 0,
    boom: -1,
    guest: 0,
    arm: [0, 1].map(() => ({
      c: V(),
      d: V(0, 1, 0),
      b: V(0, 0, 1),
      p: V(1, -0.8, -0.3),
      floor: 0,
      gc: V(),
      gd: V(0, 1, 0),
      gb: V(0, 0, 1),
    })),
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
    ripple = 0;
  const G = {
      H: spring(17, 0.13, 0.3, 0.55),
      bx: spring(8.5, 0.13, 0.35, 0.5),
      bz: spring(8.5, 0.13, 0.35, 0.5),
      tw: spring(12, 0.14, 0.3, 0.6),
      sq: spring(26, 0.3, 0.3, 0.3),
      w: spring(30, 0.16, 0.25, 0.4),
      tilt: spring(34, 0.12, 0, 0.09),
      plate: spring(70, 0.1, 0, 0.06),
      ring: spring(31, 0.045, 0, 0.2),
    },
    F3 = [0, 1].map(() => ['x', 'y', 'z'].map(() => spring(15, 0.3, 0, 0.3)));

  // ---- wishes for an arm: middle of the fist, where the knuckles point, where the back of the hand looks, where the elbow goes. x counts outwards.
  const t1 = V();
  function arm(i, c, d, b, k = 1, pole = [1, -0.8, -0.3], ground = 0) {
    const a = P.arm[i],
      s = sides[i];
    a.p.lerp(t1.set(pole[0] * s, pole[1], pole[2]), k);
    if (ground) {
      a.gc.set(c[0] * s, c[1], c[2]);
      a.gd.set(d[0] * s, d[1], d[2]).normalize();
      a.gb.set(b[0] * s, b[1], b[2]).normalize();
      a.floor = k;
      return;
    } // a wish in the space of the tray: a fist on the floor
    a.c.lerp(t1.set(c[0] * s, c[1], c[2]), k);
    a.d.lerp(t1.set(d[0] * s, d[1], d[2]).normalize(), k);
    a.b.lerp(t1.set(b[0] * s, b[1], b[2]).normalize(), k);
  }
  const guard = (i, k = 1, up = 0, t = 0) =>
    arm(
      i,
      [
        2.72 + 0.05 * sin(t * 5.6 + i * 2),
        2.62 + up + 0.09 * sin(t * 5.6 + i * PI),
        0.95 + 0.06 * cos(t * 5.6 + i * PI),
      ],
      [0.12, 1, 0.12],
      [0.75, 0, -0.65],
      k,
    );
  const cock = (i, k = 1) => arm(i, [2.5, 1.2, 0.15], [-0.1, 0.1, 1], [0.6, 0.8, 0], k, [1, 0.1, -1]);
  // Drawn: turned like a bow, both fists out wide of his red box, where you see them against the ground.
  const draw = (i, k = 1) =>
    arm(i, i ? [3.5, 2.6, -0.1] : [3.6, 2.9, -0.2], [0.35, 0.75, 0.5], [0.5, 0.3, -0.8], k, [0.7, -1, -0.3]);
  // A punch goes level at the hero, however far he leans over it.
  const punch = (i, k = 1, y = 1.7) => {
    const l = P.bz * 0.85,
      c = cos(l),
      h = sin(l),
      o = sides[i],
      X = 0.45 * o,
      Z = 4.2,
      x = X * cos(P.tw) - Z * sin(P.tw),
      z = X * sin(P.tw) + Z * cos(P.tw),
      dx = x - o * SHOULDER[0],
      dz = z - SHOULDER[2],
      n = hypot(dx, dz) / 2.95;
    arm(
      i,
      [SHOULDER[0] + (dx * o) / n, y + 2.6 * h, SHOULDER[2] + (dz / n) * c],
      [dx * o, h * n * 2.95, dz * c],
      [0.2, c, -h],
      k,
      [1, -0.3, -0.4],
    );
  };
  const cover = (i, k = 1, wide = 0) =>
    arm(
      i,
      [0.6 + 0.95 * wide, 1.78 - 0.15 * wide, 2.2 - 0.1 * wide],
      [-0.12, 1, -0.05],
      [0.1, 0, 1],
      k,
      [0.8, -1, 0.1],
    );
  // Arms that nobody holds hang straight down, however he leans.
  function dangle(i, k = 1, swing = 0) {
    const th = hypot(P.bx, P.bz) || 1e-6,
      ex = P.bx / th,
      ez = P.bz / th,
      nx = ex * cos(P.tw) - ez * sin(P.tw),
      nz = ex * sin(P.tw) + ez * cos(P.tw),
      s = sin(th),
      d = [s * nx, -cos(th), s * nz + swing * 0.3],
      o = sides[i];
    arm(
      i,
      [SHOULDER[0] + 0.45 + d[0] * o * 2.6, SHOULDER[1] + d[1] * 2.6, SHOULDER[2] + 0.35 + d[2] * 2.6],
      [d[0] * o, d[1], d[2] + 0.1],
      [1, 0.1, 0.2],
      k,
      [0.5, 0.1, -1],
    );
  }
  // Lying on his left side, the right arm rests along his flank.
  const rest0 = (k) => arm(0, [2.3, -1.2, 0.3], [-0.05, -1, 0.05], [1, 0, 0.1], k, [1, 0, -0.6]);
  // Four strokes at the pegs, left hand forward, right hand back. `u` counts strokes; a stroke moves the wheel only while a fist lies on a peg.
  const stroke = (s) => {
    const x = clamp01((s - 0.36) / 0.36);
    return x * x * (3 - 2 * x) * 0.55 + x * x * 0.45;
  };
  const wound = (u) => floor(u) + stroke(u - floor(u));
  function crank(i, u, k = 1) {
    const q = (((u - (i ? 0 : 1)) % 2) + 2) % 2,
      on = q < 0.72 && q > 0.36,
      back = q >= 0.72 ? (q - 0.72) / 1.64 : (q + 1.28) / 1.64,
      e = ease(back),
      a = on ? -0.75 + stroke(q) * (PI / 2) : mix(-0.75 + PI / 2, -0.75, e),
      out = on ? 0 : sin(PI * back),
      z = i ? 1 : -1;
    arm(
      i,
      [cos(a) * (1.2 + 0.9 * out) + 0.35 * out, 4.28 - 0.6 * out, sin(a) * z * 1.2],
      [-0.8, 0.65, 0.3 * z],
      [0.5, 0.75, -0.2 * z],
      k,
      [1, 0.0, -0.1],
    );
  }
  const lean = (dir, much) => {
    P.bx = sin(dir) * much;
    P.bz = cos(dir) * much;
  };

  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * WALK,
      k = min(1, m * 1.3),
      a = min(1.15, (v * HOP * STAND) / 2),
      u = (((t / HOP) % 1) + 1) % 1;
    let z,
      H,
      y = 0,
      sq = 0,
      pitch = 0;
    if (u < STAND) {
      const s = u / STAND,
        c = sin(PI * s) ** 0.8;
      z = a * (1 - 2 * s);
      H = REST + 0.12 - 0.98 * c * (1 - 0.35 * s) + 0.6 * ease((s - 0.75) / 0.25);
      sq = 0.85 * beat(s, 0, 0.22, 0.45, 1);
    } else {
      const s = (u - STAND) / (1 - STAND);
      z = -a * cos(PI * s);
      y = 0.95 * sin(PI * s) ** 0.9;
      H = REST + mix(0.72, 0.12, ease(s)) - 0.75 * sin(PI * s);
      pitch = 0.3 * sin(TAU * s) * (1 - 0.35 * s);
    }
    P.z = z * k;
    P.y = y * k;
    P.pitch = pitch * k;
    P.H = mix(P.H, H, k);
    P.sq = mix(P.sq, sq, k);
    P.bz = (bendFor((0.16 - z) / H) - 0.85 * pitch) * k;
    P.bx = 0.05 * sin((t * PI) / HOP) * k;
    P.tw = 0.16 * sin((t * PI) / HOP + 0.6) * k;
    P.sway = 1 - k;
    for (const i of [0, 1])
      arm(i, [2.55, 2.3 + 0.5 * y, 1.15 + 0.35 * sides[i] * sin((t * PI) / HOP)], [0.05, 1, 0.3], [0.75, 0, -0.65], k);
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
      F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0, flinch: 0 };
    P.F = F;
    P.t = t;
    P.calm = calm;
    P.dizzy = 0;
    // At rest he bounces on his toes that he has not got.
    P.H = REST + 0.1 * sin(t * 5.6) * calm;
    P.sq = 0.14 - 0.08 * sin(t * 5.6) * calm;
    P.bx = 0.07 * sin(t * 2.8) * calm;
    P.bz = 0.05 * cos(t * 2.8) * calm;
    P.tw = 0.09 * sin(t * 2.8 + 0.8) * calm;
    guard(0, 1, 0, t);
    guard(1, 1, 0, t);
    const f = feel(t, k, p, { extra, reduce, yaw }, 11);
    if (k === 'idle' || (k === 'wind' && m)) walk(t, k === 'wind' ? 0 : m);
    if (f.mood && !['held', 'thrown'].includes(k)) emote(t, k, p, f, F, calm);
    if (k === 'wind') (mode === 'rope' ? rope : load)(t, p, F, calm);
    else if (k === 'strike') (mode === 'rope' ? smash : oneTwo)(t, p, F, calm);
    else if (k === 'recover') (mode === 'miss' ? whip : settle)(t, p, F, calm);
    else if (k === 'stun') dizzy(t, p, F, calm);
    else if (k === 'act') (({ disarmed, surrender, helps })[extra.act] ?? shadow)(t, p, F, calm);
    else if (k === 'die') count(t, p, F, calm);
    else if (k === 'sleep') {
      const b = 0.5 + 0.5 * sin(t * 1.7);
      P.H = 1.55 + 0.16 * b;
      P.bz = 0.45;
      P.bx = 0.05 * sin(t * 0.85);
      P.sq = 0.3;
      dangle(0);
      dangle(1);
      F.mood = 'sleepy';
    } else if (k === 'held' || k === 'thrown') {
      const w = k === 'thrown' ? 22 : 13;
      F.mood = f.mood;
      P.H = REST + 0.5 + 0.3 * sin(t * w);
      lean(t * w * 0.6, 0.5 * calm);
      for (const i of [0, 1])
        arm(
          i,
          [3.1, 2.2 + 1.4 * sin(t * w + i * 2.4), 0.6 + 0.8 * cos(t * w + i)],
          [1, sin(t * w + i * 2.4), 0.3],
          [0, 0.3, -1],
        );
    } else if (k === 'idle' && extra.calm) fidget(t, F, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle' || k === 'recover') P.bz -= 0.4 * clamp01(flash);
  }

  // ---- the one-two. Tell: he taps his fists together. Load: four strokes at his own wheel wind him down. Hang. Let go.
  function load(t, p, F, calm) {
    const u = min(4, p / 0.195),
      w = wound(min(3.9999, u)) + (u >= 4 ? 1 - stroke(0.9999) : 0),
      hang = ease((p - 0.79) / 0.07),
      jolt = u < 4 ? beat(u % 1, 0.4, 0.62, 0.66, 1) : 0,
      on = ease(p / 0.05);
    P.w = (w * PI) / 2;
    P.H = mix(REST, LOW + 0.06, w / 4) - 0.16 * jolt;
    P.sq = 0.15 + 0.5 * (w / 4) + 0.3 * jolt;
    const hard = beat(u, 3.1, 3.3, 3.5, 3.7);
    P.slack = 0;
    P.sway = 0;
    P.tw = 0.42 * jolt * (floor(u) % 2 ? -1 : 1) * (1 - hang) + 0.45 * hang;
    P.bz = 0.06 - 0.42 * hang;
    P.bx = 0.26 * (floor(u) % 2 ? 1 : -1) * jolt * (1 - hang);
    P.shake = (0.15 * w) / 4 + 0.85 * hang + 1.6 * hard;
    for (const i of [0, 1]) {
      crank(i, min(u, 4), on);
      draw(i, hang);
    }
    F.mood = hang > 0.5 ? 'manic' : hard > 0.4 ? 'chatter' : jolt > 0.3 ? 'grit' : 'angry';
    F.up = 0.7 * (1 - hang) * on;
    F.glow = 0.12 * w + 0.5 * hang;
    F.brow = -0.7 * hang;
  }
  function oneTwo(t, p, F, calm) {
    const go = ease(p / 0.1),
      jab = beat(p, 0.05, 0.16, 0.27, 0.4),
      cross = ease((p - 0.4) / 0.13),
      out = beat(p, 0.4, 0.53, 0.8, 1.1);
    P.w = TAU * (1 - ease(p / 0.3) * 1.5);
    P.slack = 0.5 * go;
    P.sway = 0;
    P.sq = 0.65 * (1 - go) + 0.05;
    P.shake = 0.3 * (1 - go);
    P.H = mix(LOW + 0.06, REST, go) + 0.95 * jab + 1.35 * out - 0.35 * beat(p, 0.27, 0.38, 0.4, 0.5);
    P.bz = mix(-0.36, 0.08, go) + 0.24 * jab + 0.44 * out;
    P.bx = -0.12 * jab + 0.2 * out;
    P.tw = 0.45 - 1.1 * ease((p - 0.02) / 0.14) + 1.45 * cross;
    P.pitch = 0.05 * jab + 0.12 * out;
    for (const i of [0, 1]) {
      cock(i);
      draw(i, 1 - go);
    }
    draw(0, beat(p, 0.1, 0.22, 0.38, 0.46));
    punch(1, jab, 2.2);
    punch(0, out, 2.0);
    F.mood = p < 0.35 ? 'bellow' : 'rage';
    F.glow = 0.7 * (1 - p);
    F.brow = -1;
  }
  // He missed. The blow keeps going, the coil winds up behind it, thinks about it, and gives it back to him.
  function whip(t, p, F, calm) {
    // p from here on is the clock of the blow; while he lies on his nose it nearly stands still.
    const sec = p * MISS,
      down = sec - KO;
    p =
      sec < 1.75
        ? sec / 2.5
        : sec < RISES
          ? mix(0.7, 0.86, (sec - 1.75) / (RISES - 1.75))
          : mix(0.86, 1, (sec - RISES) / (MISS - RISES));
    const flat = ease((down - 0.12) / 0.2),
      lies = ease(down / 0.1) * (1 - ease((sec - RISES) / 0.12)),
      twitch =
        (beat(sec, 1.98, 2.02, 2.1, 2.16) +
          0.7 * beat(sec, 2.3, 2.34, 2.4, 2.46) +
          0.6 * beat(sec, 2.6, 2.64, 2.7, 2.76)) *
        sin(sec * 60);
    const round1 = 1 - (1 - clamp01(p / 0.27)) ** 2.2,
      back = clamp01((p - 0.35) / 0.115) ** 2,
      hit = max(0, p - 0.465),
      spun = 0.8 + round1 * 6.5,
      r = exp(-hit * 9),
      rise = ease((p - 0.88) / 0.12),
      fly = beat(p, 0, 0.05, 0.42, 0.47);
    P.sway = 0;
    P.slack = 0.5;
    P.tw = p < 0.465 ? mix(spun, -0.25, back) : -0.25 + 0.9 * r * sin(hit * 46) * calm;
    P.H =
      REST +
      0.55 * (1 - ease(p / 0.12)) -
      0.42 * (spun / 7.3) * (1 - back) -
      0.12 * ease((p - 0.27) / 0.06) * (1 - back);
    const swirl = 0.62 * (1 - ease(p / 0.24)) + 0.22;
    lean(P.tw * (1 - back) - 0.2, 0.85 * swirl * (1 - ease((p - 0.4) / 0.05)));
    // Arms fly out behind the turn, first one way, then the other.
    const lag = p < 0.35 ? -0.9 * (1 - ease((p - 0.2) / 0.1)) : 1.5 * back;
    for (const i of [0, 1])
      arm(
        i,
        [SHOULDER[0] + 2.45 * cos(lag * 0.6), 1.9 - 0.2 * swirl, 0.2 + 2.3 * sin(lag * 0.6) * sides[i]],
        [1, 0.05, lag * sides[i] * 0.7],
        [0, 1, 0],
        max(fly, p > 0.3 && p < 0.47 ? 1 : 0),
        [0.2, -1, 0],
      );
    // Bonk.
    const bonk = ease((p - 0.42) / 0.045),
      stay = 1 - ease((p - 0.56) / 0.1);
    arm(0, [0.78, 1.42, 1.98], [-0.55, 0.05, -0.85], [0.4, 0.9, 0], bonk * stay, [1, -0.1, 0.9]);
    if (p > 0.465) {
      const knocked = beat(p, 0.46, 0.5, 0.52, 0.64),
        bow = beat(p, 0.6, 0.7, 0.875, 0.965);
      P.bz = -0.95 * knocked + (1.12 + 0.36 * flat) * bow + 0.05 * sin(t * 6) * bow;
      P.bx = 0.35 * knocked * r + 0.14 * sin(t * 4.3) * bow;
      P.H +=
        0.5 * knocked -
        (0.1 + 0.3 * flat) * bow +
        (0.32 * sin(PI * clamp01((down - 0.12) / 0.24)) + 0.13 * sin(PI * clamp01((down - 0.36) / 0.16))) * lies +
        0.5 * beat(p, 0.86, 0.9, 0.93, 1);
      P.bz -=
        0.18 * (0.6 * sin(PI * clamp01((down - 0.12) / 0.24)) + 0.25 * sin(PI * clamp01((down - 0.36) / 0.16))) * lies +
        0.3 * beat(p, 0.93, 0.965, 0.975, 1);
      P.dizzy = ease((p - 0.5) / 0.05) * (1 - rise);
      dangle(1, 1 - rise, sin(t * 6));
      dangle(0, (1 - stay) * (1 - rise), sin(t * 6 + 1));
      for (const i of [0, 1]) {
        P.arm[i].c.x += 0.14 * twitch * sides[i];
        P.arm[i].c.y += 0.12 * twitch;
      }
      guard(0, rise);
      guard(1, rise);
      F.flinch = -1.2 * beat(p, 0.455, 0.475, 0.49, 0.56);
      if (rise > 0) P.tw += 0.35 * sin(p * 150) * beat(p, 0.88, 0.91, 0.95, 1); // shakes it off
    }
    F.mood =
      p < 0.06 ? 'rage' : p < 0.24 ? 'dazed' : p < 0.465 ? 'shock' : p < 0.57 ? 'stun' : p < 0.88 ? 'dazed' : 'angry';
    F.brow = p > 0.24 && p < 0.465 ? 1 : 0;
    F.look = p > 0.57 && p < 0.88 ? sin(t * 5) : p > 0.25 && p < 0.35 ? 0.8 : 0;
    F.glow = 0;
  }
  function settle(t, p, F, calm) {
    const r = exp(-p * 4);
    P.H += 0.4 * r * sin(p * 16) * calm;
    P.bz += 0.4 * r * cos(p * 13) * calm * (1 - ease((p - 0.6) / 0.4));
    P.slack = 0.3 * (1 - p);
    F.mood = p < 0.5 ? 'grit' : 'idle';
  }

  // ---- rope-a-dope: he lays himself back out of reach, waves "come on", and the bent coil throws him over the front, both fists first.
  function rope(t, p, F, calm) {
    const back = ease(p / 0.28),
      hang = ease((p - 0.8) / 0.12),
      come = 0.5 - 0.5 * cos(p * 32);
    P.sway = 0;
    P.bz = -0.92 * back - 0.28 * hang;
    P.bx = 0.13 * sin(t * 3.1) * back * calm;
    P.H = REST + 0.15 * back - 0.25 * hang;
    P.tw = 0.18 * sin(p * 12) * (1 - hang) * back;
    P.pitch = -0.1 * hang;
    P.shake = 0.6 * hang;
    P.slack = 0.35;
    arm(
      1,
      [1.9, 2.2 + 0.25 * come, 2.45 - 0.35 * come],
      [-0.2, 0.75 - 0.2 * come, 0.7 - 1.0 * come],
      [0.1, -0.5, 0.9],
      back * (1 - hang),
    );
    arm(0, [2.3, 0.9, 0.9], [-0.5, 0.3, -0.5], [1, 0, 0], back * (1 - hang), [1, 0, -0.6]);
    for (const i of [0, 1]) arm(i, [0.95, 4.35, -0.75], [-0.3, 0.5, -0.8], [0, 0.8, -0.4], hang, [1, 0.3, 0]);
    F.mood = hang > 0.5 ? 'manic' : p > 0.45 && p < 0.62 ? 'wink' : 'smug';
    F.glow = 0.7 * hang;
  }
  function smash(t, p, F, calm) {
    const u = clamp01(p / 0.26),
      over = u ** 2.4,
      land = max(0, p - 0.26),
      r = exp(-land * 9),
      up = ease((p - 0.66) / 0.34);
    P.sway = 0;
    P.slack = 0.4;
    P.bz = mix(mix(-1.2, 1.3, over) - 0.12 * r * abs(sin(land * 30)), 0.05, up);
    P.H = REST - 0.1 + 0.95 * sin(PI * min(1, u * 0.6)) * (1 - up);
    P.pitch = mix(-0.1, 0.16, over) * (1 - up);
    P.sq = 0.4 * r * ease(land * 30);
    P.shake = 0.7 * r * (land > 0 ? 1 : 0);
    for (const i of [0, 1]) {
      arm(i, [0.95, 4.35, -0.75], [-0.3, 0.5, -0.8], [0, 0.8, -0.4], 1, [1, 0.3, 0]);
      arm(i, [0.9, 3.2, 3.0], [-0.1, 0.4, 0.9], [0, 0.9, 0], ease((u - 0.45) / 0.55), [1, 0.4, 0]);
      guard(i, ease((p - 0.6) / 0.1));
      arm(
        i,
        [0.95, 0.95, 4.5],
        [-0.1, -0.85, 0.5],
        [0, 0.4, 0.9],
        p < 0.24 ? 0 : 1 - ease((p - 0.66) / 0.2),
        [1, 0.4, 0],
        1,
      );
    }
    F.mood = p < 0.26 ? 'bellow' : p < 0.55 ? 'grit' : 'smug';
    F.glow = 0.8 * (1 - p);
  }

  function emote(t, k, p, f, F, calm) {
    F.mood = f.mood;
    P.bz += f.lean * 2;
    P.bx -= f.roll * 2;
    P.tw += f.look;
    F.look = f.look;
    if (k === 'laugh') {
      // The laugh gets into the spring and he cannot stop it: one fist holds his own wheel, the other drums on his box.
      P.sway = 0;
      P.H = REST - 0.25 + 0.75 * f.ha;
      P.sq = 0.45 * (1 - f.ha);
      P.y = 0.3 * max(0, f.ha - 0.55) * calm;
      P.bz = -0.32 * f.back + 0.12;
      P.bx = 0.2 * sin(t * 3.7);
      P.tw = 0.12 * sin(t * 5.5);
      arm(1, [1.3, 3.75, 0.35], [-0.8, 0.6, 0], [0.4, 0.7, -0.4], 1, [1, 0, 0]);
      const drum = abs(sin(t * 11 + 1));
      arm(0, [2.45 + 0.4 * drum, 0.95, 0.75 + 0.2 * drum], [-0.9, 0.1, 0.1], [0.1, 0.1, 1], 1, [1, 0.3, -0.7]);
      F.up = 0.4 * f.back;
    } else if (k === 'notice') {
      // Knuckles together, twice: it is on.
      const near = beat(p, 0.05, 0.3, 0.86, 1),
        tap = near * abs(cos((p - 0.4) * TAU * 1.72)) ** 0.7;
      P.H += 0.3 * beat(p, 0, 0.12, 0.2, 0.5);
      for (const i of [0, 1])
        arm(i, [mix(1.75, 0.66, tap), 1.0, 2.35], [-1, 0.15, 0.1], [0, 0.35, 1], near, [1, -0.3, -0.2]);
      F.mood = p < 0.22 ? 'shock' : 'smug';
      F.brow = -0.4;
    } else if (k === 'gasp') {
      const up = beat(p, 0, 0.16, 0.6, 1);
      P.H += 1.15 * up;
      P.bz = -0.3 * up;
      P.slack = 0;
      for (const i of [0, 1]) arm(i, [2.0, 1.15, 1.45], [-0.45, 0.9, 0.1], [0.9, 0.2, 0.1], up);
      F.brow = 1;
    } else if (k === 'panic') {
      const on = beat(p, 0, 0.08, 0.9, 1);
      P.H = mix(P.H, 1.4 + 0.12 * sin(t * 31), on);
      P.sq = 0.6 * on;
      P.y = 0.12 * max(0, sin(t * 34)) * on * calm;
      P.shake = 0.7 * on;
      for (const i of [0, 1]) arm(i, [1.95, 1.75 + 0.1 * sin(t * 29 + i * 2), 1.75], [-0.1, 1, 0.1], [0.5, 0, 0.9], on);
    } else if (k === 'fume') {
      const up = f.hop * 3.6;
      P.y = up;
      P.H = REST - 0.25 * up - 0.7 * max(0, f.squash) * 4;
      P.sq = max(0, f.squash) * 4;
      P.roll = 0.12 * up * sin(p * 9.4);
      for (const i of [0, 1]) arm(i, [2.5, 0.95 + 0.3 * up, 0.6], [0.1, -0.9, 0.4], [0.9, 0.1, 0.2], 1, [1, 0.3, -0.5]);
      F.glow = 0.3;
      F.brow = -0.8;
    } else if (k === 'ouch') {
      const hit = beat(p, -0.02, 0.08, 0.2, 1);
      P.H += 0.25 * hit;
      for (const i of [0, 1]) arm(i, [3.1, 2.1, 1.3], [0.8, 0.4, 0.6], [0, 0.6, -0.8], hit);
      F.flinch = -hit;
    }
  }
  function dizzy(t, p, F, calm) {
    const on = ease(p / 0.08) * (1 - ease((p - 0.9) / 0.1)),
      a = t * 4.6;
    P.sway = 1 - on;
    lean(a, 0.62 * on * calm);
    P.tw = 0.3 * sin(a * 0.5) * on;
    P.H = REST - 0.02 * on + 0.1 * sin(a * 2);
    P.dizzy = on;
    dangle(0, on, sin(a));
    dangle(1, on, cos(a));
    F.mood = p < 0.2 ? 'stun' : 'dazed';
    F.look = sin(a) * on;
    F.up = cos(a) * on;
    P.pitch = 0.04 * cos(a) * on;
    P.roll = -0.04 * sin(a) * on;
  }
  function shadow(t, p, F) {
    const u = (p * 3) % 1,
      i = floor(p * 3) % 2;
    punch(1 - i, beat(u, 0.2, 0.42, 0.5, 0.85));
    P.tw = (i ? 0.6 : -0.6) * beat(u, 0.2, 0.42, 0.5, 0.9);
    P.bz = 0.4 * beat(u, 0.2, 0.42, 0.5, 0.9);
    F.mood = 'smug';
  }

  // Idle: he greets a crowd that is not there; later he flicks his wheel to look busy, and it winds him in.
  function fidget(t, F, calm) {
    const hail = now(t, 8.8, 3.2, 0.9),
      flick = now(t, 8.8, 2.7, 5.3);
    if (hail >= 0) {
      const up = beat(hail, 0.03, 0.14, 0.5, 0.62),
        wait = span(hail, 0.5, 0.76, 0.08),
        sad = beat(hail, 0.72, 0.84, 0.92, 1),
        pump = abs(sin(hail * 26)) * up;
      P.sway = 1 - max(up, sad);
      P.H += 0.45 * up + 0.18 * pump - 0.62 * sad;
      P.tw = 0.62 * sin(hail * 13) * up;
      P.bz = -0.18 * up + 0.4 * sad;
      P.sq = 0.3 * sad;
      for (const i of [0, 1]) {
        arm(i, [2.15, 4.15 + 0.3 * pump, 0.35], [-0.1, 1, 0.1], [0.4, 0, -1], up, [1, 0, 0]);
        dangle(i, sad);
      }
      F.mood = up > 0.5 ? 'haha' : sad > 0.3 ? 'sleepy' : wait > 0.4 ? 'chuckle' : 'idle';
      F.look = wait * sin(hail * 42);
      F.brow = 0.9 * max(wait, sad);
      F.up = -0.6 * sad;
    } else if (flick >= 0) {
      const go = ease((flick - 0.12) / 0.4),
        pop = max(0, flick - 0.62),
        free = flick > 0.62 ? 1 : 0,
        r = exp(-pop * 9),
        busy = beat(flick, 0.02, 0.1, 0.14, 0.26),
        hold = beat(flick, 0.5, 0.56, 0.62, 0.7);
      P.w = free ? TAU * 1.0 * (1 - ease(pop / 0.2)) : TAU * go;
      P.sway = 0.2;
      P.H = free ? REST + (LOW - 0.02 - REST) * r * cos(pop * 34) : mix(REST, LOW, go);
      P.sq = free ? 0.1 : 0.15 + 0.5 * go;
      P.y = free ? 0.7 * max(0, sin(clamp01((pop - 0.03) / 0.13) * PI)) * calm : 0;
      P.slack = 0;
      P.shake = 0.5 * hold;
      arm(
        1,
        [mix(1.75, 1.25, beat(flick, 0.05, 0.11, 0.13, 0.2)), 3.95, mix(-0.9, 0.9, ease((flick - 0.08) / 0.07))],
        [-0.8, 0.6, 0.3],
        [0.5, 0.7, -0.2],
        busy,
        [1, 0, 0],
      );
      for (const i of [0, 1]) arm(i, [3.0, 3.0, 0.8], [0.7, 0.8, 0.1], [0, 0.4, -0.9], free * r, [1, -0.3, 0]);
      F.mood = flick < 0.24 ? 'smug' : flick < 0.5 ? 'dazed' : flick < 0.72 ? 'shock' : 'wink';
      F.up = flick > 0.2 && flick < 0.62 ? 1 : 0;
      F.brow = flick > 0.24 && flick < 0.72 ? 1 : 0;
    }
  }

  // ---- the handwheel spins off its thread. He feels for it, tries to look tough without it, and his own spring lets him down.
  function loose(k = 1, t = 0) {
    P.H = mix(P.H, SLACK, k);
    P.sq = mix(P.sq, 0.3, k);
    P.slack = mix(P.slack, 1.0, k);
    P.sway = 1 - k;
    P.bz = mix(P.bz, 0.2, k);
    P.bx = mix(P.bx, 0.16 * sin(t * 2.2), k);
  }
  function disarmed(t, p, F, calm) {
    const unscrew = clamp01(p / 0.1),
      feelk = beat(p, 0.17, 0.23, 0.34, 0.4),
      tough = beat(p, 0.4, 0.46, 0.64, 0.69),
      swing = beat(p, 0.63, 0.67, 0.69, 0.76),
      fall = ease((p - 0.66) / 0.06),
      r = exp(-max(0, p - 0.72) * 26),
      get = beat(p, 0.84, 0.89, 0.9, 0.95);
    P.w = -26 * unscrew * unscrew - 60 * clamp01(p - 0.1);
    P.wy = 0.3 * unscrew ** 2;
    P.off = clamp01((p - 0.1) / 0.2) + (p > 0.1 ? 1e-4 : 0);
    loose(ease((p - 0.1) / 0.08), t);
    P.H += 0.3 * beat(p, 0.1, 0.12, 0.13, 0.2);
    P.shake = 0.5 * beat(p, 0, 0.03, 0.1, 0.12);
    for (const i of [0, 1]) {
      dangle(i, ease((p - 0.1) / 0.05), sin(t * 5 + i));
      arm(
        i,
        [0.55 + 0.25 * abs(sin(p * 60)), 4.0 - 0.25 * abs(sin(p * 60 + i)), 0.1 + sides[i] * 0.25],
        [-0.9, 0.3, 0],
        [0.3, 0.9, 0],
        feelk,
        [1, 0.2, 0],
      );
      guard(i, tough, 0, t);
    }
    P.H += 0.45 * tough;
    const wob = tough * (0.12 + 0.55 * ease((p - 0.46) / 0.18));
    P.bx = mix(P.bx, wob * sin(p * 62), tough);
    P.bz = mix(P.bz, 0.4 * wob * cos(p * 48), tough);
    // One proud swing, and over he goes: onto his side, face to you.
    punch(0, swing);
    P.tw = 0.7 * swing;
    if (fall > 0) {
      P.bx = mix(P.bx, 1.95 - 0.35 * r * abs(sin((p - 0.72) * 60)) - 0.4 * get, fall);
      P.bz = mix(P.bz, 0.12, fall);
      P.H = mix(P.H, 2.35, fall);
      rest0(fall * (1 - swing));
      arm(1, [2.9 + 0.3 * get, 0.62, 2.7], [0.2, -0.1, 1], [0, 1, 0], fall, [-1, 0.2, 0.7], 1);
    }
    F.mood =
      p < 0.1 ? 'stun' : p < 0.4 ? 'shock' : p < 0.64 ? 'grit' : p < 0.7 ? 'bellow' : p < 0.78 ? 'stun' : 'sleepy';
    F.up = feelk;
    F.brow = p < 0.4 ? 1 : p < 0.65 ? -1 : 1;
    F.look = p > 0.8 ? 0.6 * sin(t * 3) : p > 0.12 && p < 0.18 ? 1 : 0;
  }
  // Both fists in front of his face. Nobody hits him. One eye, then the other, then slowly down.
  function surrender(t, p, F, calm) {
    const down = ease(p / 0.05),
      peek = beat(p, 0.42, 0.5, 0.57, 0.6),
      look = ease((p - 0.68) / 0.09),
      lower = ease((p - 0.8) / 0.17),
      scared =
        down * (beat(p, 0.06, 0.08, 0.17, 0.2) + beat(p, 0.26, 0.28, 0.36, 0.39)) +
        0.8 * beat(p, 0.58, 0.6, 0.64, 0.68),
      wobbly = down * (1 - 0.6 * lower);
    P.off = 1;
    loose(1, t);
    P.sway = 0;
    P.H = mix(mix(P.H, 1.28, down), SLACK, 0.55 * look + 0.45 * lower) + 0.05 * sin(t * 2.4) * lower;
    P.sq = mix(0.55, 0.3, lower);
    P.bz = mix(mix(0.2, -0.32, down), 0.24, 0.6 * look + 0.4 * lower);
    P.bx = 0.05 * sin(t * 1.7) * look;
    P.tw = 0.22 * peek - 0.06 * look;
    P.shake = 1.1 * scared;
    P.bx += (0.075 * sin(t * 5.1) * wobbly + 0.035 * sin(t * 62) * scared) * calm;
    P.bz += 0.045 * cos(t * 4.3) * wobbly * calm;
    cover(0, down, 0.9 * peek * 0.45 + 0.85 * look);
    cover(1, down, 0.9 * peek + 0.85 * look);
    for (const i of [0, 1]) {
      P.arm[i].c.x += 0.05 * sin((t - 0.04) * 62 + i) * scared;
      P.arm[i].c.y += 0.06 * sin((t - 0.04) * 62 - 1) * scared;
    }
    for (const i of [0, 1]) {
      arm(i, [2.3, 0.35, 1.35], [-0.2, -0.75, 0.6], [0.8, 0.5, 0.2], lower, [1, 0.1, -0.7]);
    }
    F.mood = p < 0.41 || (p > 0.585 && p < 0.68) ? 'stun' : 'shock';
    F.k = p < 0.41 ? 1 : 0.85 - 0.25 * lower;
    F.brow = 1;
    F.up = 0.5 * look;
    F.look = 0.5 * peek - 0.3 * look * (1 - lower);
  }
  // Later: two little ones in red gloves train with him. He holds his fists low as pads; left, right, and then both at once on his nose.
  // He thinks about it. Then he falls, much too late and much too far, and winks.
  const POKE = [0.75, 1.35, 2.0],
    FALL = 2.42,
    UPAGAIN = 3.2;
  function helps(t, p, F, calm) {
    const s = p * 4,
      hit = (a, k = 11) => (s > a ? exp(-(s - a) * k) * min(1, (s - a) / 0.09) : 0),
      h0 = hit(POKE[0]),
      h1 = hit(POKE[1]),
      nose = hit(POKE[2], 7),
      think = beat(s, POKE[2], POKE[2] + 0.05, FALL, FALL + 0.1),
      fall = clamp01((s - FALL) / 0.3) ** 1.7 * (1 - ease((s - UPAGAIN) / 0.52)),
      land = max(0, s - FALL - 0.3),
      r = exp(-land * 7),
      low = 1 - fall,
      back = beat(s, UPAGAIN + 0.3, UPAGAIN + 0.48, UPAGAIN + 0.52, 3.95);
    P.sway = 0;
    P.guest = s + 1e-3;
    P.slack = 0.4 * fall;
    P.H = mix(1.62 + 0.07 * sin(p * TAU * 6), 2.35, fall) - 0.14 * (h0 + h1) + 0.3 * back;
    P.sq = 0.3 + 0.3 * (h0 + h1);
    P.bz = (0.42 - 0.12 * (h0 + h1) - 0.75 * nose) * low + 0.12 * fall - 0.15 * back;
    P.tw = (0.2 * h0 * sin((s - POKE[0]) * 22 + 1.2) - 0.2 * h1 * sin((s - POKE[1]) * 22 + 1.2)) * calm;
    P.bx =
      0.07 * sin(p * TAU * 3) * low +
      0.3 * think * sin((s - POKE[2]) * 13) * calm +
      (1.95 - 0.4 * r * abs(sin(land * 15)) * (land > 0 ? 1 : 0)) * fall;
    for (const i of [0, 1]) {
      const h = i ? h1 : h0,
        beckon = beat(s, 0.12, 0.2, 0.24, 0.34) + beat(s, 0.34, 0.42, 0.46, 0.56);
      arm(
        i,
        [1.35 + 0.3 * h, 0.95 + 0.25 * (i ? beckon : 0) + 0.1 * sin(s * 7 + i * 2), 2.45 - 0.75 * h],
        [-0.05, 1, 0.25 - 1.1 * h],
        [0.1, 0, -1],
        1,
        [1, -0.5, -0.2],
      );
      arm(i, [2.9, 2.3 + 0.7 * sin((s - POKE[2]) * 17 + i * 2), 0.9], [0.8, 0.6, 0.2], [0, 0.3, -1], think);
    }
    if (fall > 0) {
      rest0(fall);
      const flop = clamp01((s - FALL - 0.3) / 0.28) ** 1.6;
      arm(0, [0.5, -0.35, 2.25], [-1, -0.1, 0.35], [0.1, 0.2, 1], flop * fall, [1, -0.2, 0.6]);
      arm(1, [2.9, 0.62 + 0.25 * r * abs(sin(land * 15)), 2.7], [0.2, -0.1, 1], [0, 1, 0], fall, [-1, 0.2, 0.7], 1);
    }
    F.mood =
      s < POKE[0]
        ? 'chuckle'
        : s < 1.1
          ? 'haha'
          : s < POKE[1]
            ? 'smug'
            : s < 1.7
              ? 'haha'
              : s < POKE[2]
                ? 'smug'
                : s < FALL - 0.12
                  ? 'shock'
                  : s < 2.9
                    ? 'stun'
                    : s < UPAGAIN
                      ? 'wink'
                      : 'haha';
    F.flinch = -0.8 * nose;
    F.brow = 0.7;
    F.up = -0.6 * low;
    F.look = 0.6 * (beat(s, 1.0, 1.1, 1.4, 1.5) - beat(s, 0.4, 0.5, 0.8, 0.9));
  }
  // ---- counted out. He goes down, his own fist beats the count on the floor, and at "out" he comes apart.
  function count(t, p, F, calm) {
    const pop = beat(p, 0, 0.05, 0.07, 0.15),
      fall = ease((p - 0.08) / 0.1),
      r = exp(-max(0, p - 0.18) * 22),
      beatAt = (a) => beat(p, a - 0.1, a - 0.035, a - 0.03, a),
      up = max(beatAt(0.36), beatAt(0.49), beatAt(0.62));
    P.sway = 0;
    P.slack = 0.7;
    P.H = mix(REST + 1.1 * pop, 2.4, fall);
    P.bz = -0.55 * pop;
    P.bx = 1.95 * fall - 0.4 * r * abs(sin((p - 0.18) * 48)) * fall;
    P.tw = -0.12 * fall;
    P.crack = (p > 0.36) + (p > 0.49) + (p > 0.62);
    P.plate = 0.02 * P.crack;
    P.shake = 0.6 * ease((p - 0.575) / 0.05);
    rest0(fall);
    {
      const flop = clamp01((p - 0.27) / 0.12) ** 1.6,
        b = max(0, p - 0.39);
      arm(
        0,
        [0.5 + 0.35 * exp(-b * 24) * abs(sin(b * 40)) * (b > 0 ? 1 : 0), -0.35, 2.25],
        [-1, -0.1, 0.35],
        [0.1, 0.2, 1],
        flop,
        [1, -0.2, 0.6],
      );
    }
    P.H += 0.09 * ease((p - 0.42) / 0.03) + 0.1 * ease((p - 0.52) / 0.03) + 0.1 * ease((p - 0.6) / 0.04);
    P.y =
      0.05 * (beat(p, 0.42, 0.43, 0.435, 0.46) + beat(p, 0.52, 0.53, 0.535, 0.56) + beat(p, 0.6, 0.61, 0.615, 0.64));
    arm(1, [2.5, 0.62 + 1.1 * up, 2.75 - 0.2 * up], [-0.2, -0.15 + 0.9 * up, 1], [0, 1, 0.1], fall, [-1, 0.2, 0.7], 1);
    if (pop > 0) for (const i of [0, 1]) arm(i, [3, 3.4, 0.4], [0.5, 1, 0], [0, 0, -1], pop);
    F.mood = p < 0.18 ? 'stun' : p < 0.36 ? 'dazed' : 'ko';
    F.brow = 0.6;
    P.dizzy = p > 0.2 && p < BURST ? 1 : 0;
    P.boom = p > BURST ? (p - BURST) * 2.6 : -1;
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    qi = new T.Quaternion(),
    v = V(),
    w = V(),
    ax = V(),
    ay = V(),
    az = V(),
    M = new T.Matrix4(),
    UP = V(0, 1, 0),
    mid = V(),
    basis = (y, z, out) => {
      az.copy(z).addScaledVector(y, -z.dot(y));
      if (az.lengthSq() < 1e-5) az.set(y.y, y.z, y.x).addScaledVector(y, -(y.x * y.y + y.y * y.z + y.z * y.x));
      az.normalize();
      ax.crossVectors(y, az);
      return out.setFromRotationMatrix(M.makeBasis(ax, y, az));
    };
  // Where the middle line of the coil is at k of its length, and how it is turned there (without the twist).
  const line = { H: 1, th: 0, nx: 0, nz: 1, y: 0 },
    along = (k, o) => {
      const a = line.th * k,
        x = line.th < 1e-3 ? (line.H * k * a) / 2 : (line.H * (1 - cos(a))) / line.th,
        y = line.th < 1e-3 ? line.H * k : (line.H * sin(a)) / line.th;
      return o.set(line.nx * x, line.y + y, line.nz * x);
    },
    turnAt = (k, o) => o.setFromAxisAngle(v.set(line.nz, 0, -line.nx), line.th * k);
  const S0 = V(),
    Tg = V(),
    D = V(),
    Pl = V(),
    up = V(),
    fo = V(),
    qa = new T.Quaternion(),
    qb = new T.Quaternion(),
    qc = new T.Quaternion(),
    X = V();
  // The outermost corners of a joint's own meshes in 200 directions: enough to lay it on a floor exactly.
  const hulls = {},
    hullOf = (n) =>
      (hulls[n] ??= (() => {
        const pts = new Set(),
          c = V(),
          all = [];
        for (const o of J[n].children)
          if (o.isMesh && !me.guests.includes(o)) {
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
  function limb(i, lift = 0, n0 = 0) {
    const a = P.arm[i],
      n = N[i],
      s = sides[i],
      body = J.body;
    Tg.copy(a.c);
    D.copy(a.d);
    az.copy(a.b);
    const back = w.copy(a.b);
    Tg.add(v.set(F3[i][0].x, F3[i][1].x, F3[i][2].x));
    if (a.floor > 0) {
      qi.copy(body.quaternion).invert();
      Tg.lerp(v.copy(a.gc).sub(body.position).applyQuaternion(qi), a.floor);
      D.lerp(v.copy(a.gd).applyQuaternion(qi), a.floor);
      back.lerp(v.copy(a.gb).applyQuaternion(qi), a.floor);
    }
    D.normalize();
    S0.set(s * SHOULDER[0], SHOULDER[1], SHOULDER[2]);
    Tg.addScaledVector(D, -FIST);
    // No fist goes through the floor: a low one slides along it.
    v.copy(Tg).addScaledVector(D, FIST).applyQuaternion(body.quaternion).add(body.position);
    const under = 0.72 - v.y - J.tray.position.y;
    if (under > 0 || lift) {
      qi.copy(body.quaternion).invert();
      Tg.add(v.set(0, max(0, under) + lift, 0).applyQuaternion(qi));
    }
    // Shoulder to wrist: two bones, elbow towards the pole. Too far away, the fist comes back.
    v.subVectors(Tg, S0);
    let d = v.length();
    const far = max(0.55, min(REACH, d));
    v.multiplyScalar(far / d);
    d = far;
    fo.copy(v).divideScalar(d);
    Tg.copy(S0).add(v);
    Pl.copy(a.p);
    Pl.addScaledVector(fo, -Pl.dot(fo)).normalize();
    const c = max(-1, min(1, (UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d))),
      h = sqrt(1 - c * c);
    up.copy(fo).multiplyScalar(c).addScaledVector(Pl, h);
    X.crossVectors(Pl, fo).normalize();
    qa.setFromRotationMatrix(M.makeBasis(X, up, az.crossVectors(X, up)));
    const elbow = v.copy(S0).addScaledVector(up, UPPER);
    fo.subVectors(Tg, elbow).normalize();
    const bend = atan2(X.dot(az.crossVectors(up, fo)), up.dot(fo));
    J['upper' + n].quaternion.copy(qa);
    J['fore' + n].quaternion.setFromAxisAngle(UP.set(1, 0, 0), bend);
    UP.set(0, 1, 0);
    // The wrist gives up to a right angle, no more.
    const kink = fo.angleTo(D);
    if (kink > 1.25) D.lerp(fo, 1 - 1.25 / kink).normalize();
    basis(D, back, qc);
    J['fist' + n].quaternion.copy(
      qb
        .copy(qa)
        .multiply(J['fore' + n].quaternion)
        .invert()
        .multiply(qc),
    );
    // The wrist may have turned it down again: then the whole arm gives a little.
    if (n0 < 8) {
      qi.copy(J.tray.quaternion).multiply(body.quaternion);
      const y0 =
        v.copy(Tg).applyQuaternion(body.quaternion).add(body.position).applyQuaternion(J.tray.quaternion).y +
        J.tray.position.y;
      if (y0 < 1.6) {
        let y = 9;
        qi.multiply(qc);
        for (const p of hullOf('fist' + n)) y = min(y, v.copy(p).applyQuaternion(qi).y);
        y += y0;
        if (y < -0.004) limb(i, lift - y * 1.1 + 0.005, n0 + 1);
      }
    }
  }
  // The little ones dance before him; one leaps at each glove, both at his nose, and when he lies there they cheer, facing you.
  const c0 = V(),
    spot = V();
  function little(s) {
    me.guests.forEach((m, i) => {
      m.visible = s > 0;
      const j = J['little' + i],
        o = i ? 1 : -1;
      if (!m.visible) {
        j.position.set(0, 0, 4.7);
        return;
      }
      const home = c0.set(o * 1.55, 0, 4.75),
        dance = abs(sin(s * 9.4 + i * 1.6));
      let jump = -1,
        a = 0;
      for (const [at, who] of [
        [POKE[0], 0],
        [POKE[1], 1],
        [POKE[2], 2],
      ])
        if ((who === 2 || who === i) && abs(s - at) < 0.3) {
          jump = (s - at + 0.3) / 0.6;
          a = who;
        }
      const cheer = span(s, 2.86, 3.75, 0.08),
        load =
          beat(s, POKE[i] - 0.46, POKE[i] - 0.36, POKE[i] - 0.33, POKE[i] - 0.28) +
          beat(s, POKE[2] - 0.46, POKE[2] - 0.36, POKE[2] - 0.33, POKE[2] - 0.28),
        start = beat(s, FALL + 0.28, FALL + 0.33, FALL + 0.34, FALL + 0.46);
      let turn = PI + o * 0.3,
        poke = 0,
        y = 0.14 * dance * (1 - cheer);
      j.position.copy(home);
      if (jump >= 0) {
        const w = sin(PI * jump);
        if (a === 2)
          spot
            .set(-o * -0.42, 1.5, 2.35)
            .applyQuaternion(J.body.quaternion)
            .add(J.body.position);
        else
          spot
            .set(0, 0.7, 0)
            .applyQuaternion(
              qc
                .copy(J.body.quaternion)
                .multiply(J['upper' + N[i]].quaternion)
                .multiply(J['fore' + N[i]].quaternion)
                .multiply(J['fist' + N[i]].quaternion),
            )
            .add(J['fist' + N[i]].getWorldPosition(v).applyMatrix4(M.copy(J.tray.parent.matrixWorld).invert()));
        spot.z += 0.85;
        j.position.x = mix(home.x, spot.x, w);
        j.position.z = mix(home.z, spot.z, w);
        y = max(0, spot.y - 0.45) * (1 - (2 * jump - 1) ** 2);
        poke = beat(jump, 0.25, 0.48, 0.55, 0.8);
      }
      y += 0.95 * cheer * abs(sin(s * 7.6 + i * 1.1)) + 0.3 * start;
      turn = mix(turn, o * 0.45, cheer);
      const sq = 0.28 * load - 0.12 * poke + 0.1 * (1 - dance) * (jump < 0 ? 1 : 0);
      j.position.y = y;
      j.rotation.set(0, turn, 0.12 * sin(s * 9.4 + i) * (jump < 0 ? 1 : 0));
      j.scale.set(1 + 0.5 * sq, 1 - sq, 1 + 0.5 * sq);
      [-1, 1].forEach((h, k) =>
        m.userData.gloves.setMatrixAt(
          k,
          M.makeTranslation(
            h * (0.46 - 0.2 * poke + 0.05 * cheer),
            0.45 + 0.1 * sin(s * 9.4 + k * 2) + 0.55 * cheer + 0.1 * poke,
            0.42 + (k === i || a === 2 ? 0.45 : 0) * poke - 0.3 * cheer,
          ),
        ),
      );
      m.userData.gloves.instanceMatrix.needsUpdate = true;
    });
  }
  const PIECES = [
    ['tray', [-0.6, 3.5, -1.5], 0.1, [0.4, 0.2, 0.7]],
    ['body', [0.5, 5.2, -0.6], 1.35, [-2.4, 0.6, 1.2]],
    ['hips', [-2.0, 6.0, 0.8], 0.5, [3.1, 1, -2]],
    ['plate', [1.6, 6.4, 4.2], 0.15, [-6.0, 0.6, 0.8]],
    ['wheel', [3.6, 7.4, 1.2], 0.16, [1.2, 9, 0.4]],
    ['upperL', [4.4, 5.5, 1.8], 0.45, [2, 1, -4]],
    ['upperR', [-4.2, 6.4, 1.0], 0.45, [-2, 1, 5]],
    ['fistL', [3.0, 8.2, 3.2], 0.6, [5, 2, 1]],
    ['fistR', [-3.0, 8.0, 3.4], 0.6, [-4, 3, 2]],
  ];
  const corners = {},
    boxOf = (n) =>
      (corners[n] ??= (() => {
        const b = new T.Box3(),
          m = new T.Matrix4();
        for (const c of J[n].children)
          if (c.isMesh && !me.guests.includes(c) && c !== me.coil.mesh && c !== me.cable.mesh) {
            c.geometry.computeBoundingBox();
            c.updateMatrix();
            b.union(c.geometry.boundingBox.clone().applyMatrix4(m.copy(c.matrix)));
          }
        if (n.startsWith('upper')) b.expandByPoint(V(0.4, UPPER + FORE, 0.4)).expandByPoint(V(-0.4, 0, -0.4));
        return Array.from({ length: 8 }, (_, i) =>
          V(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z),
        );
      })());
  function burst(a) {
    // Every piece flies from where it was, turns, bounces once and lies.
    const root = J.tray.parent;
    me.root.updateWorldMatrix(true, true);
    const inv = new T.Matrix4().copy(root.matrixWorld).invert(),
      done = PIECES.map(([n]) => new T.Matrix4().multiplyMatrices(inv, J[n].matrixWorld));
    PIECES.forEach(([n, vel, low, om], i) => {
      const p0 = V(),
        r0 = new T.Quaternion(),
        s0 = V();
      done[i].decompose(p0, r0, s0);
      let y = p0.y,
        vy = vel[1],
        left = a,
        turned = 0;
      for (; left > 0; left -= 1 / 60) {
        const h = min(left, 1 / 60);
        vy -= 26 * h;
        y += vy * h;
        if (y < low) {
          y = low;
          vy = vy < -3 ? -0.36 * vy : 0;
        }
        turned += h * (y <= low + 0.01 && vy === 0 ? 0 : 1);
      }
      const slow = 1 - exp(-a * 2.2);
      p0.set(p0.x + (vel[0] * slow) / 1.5, y, p0.z + (vel[2] * slow) / 1.5);
      q.setFromEuler(e.set(om[0] * turned, om[1] * turned, om[2] * turned)).multiply(r0);
      let deep = 0;
      for (const c of boxOf(n)) deep = min(deep, p0.y + v.copy(c).applyQuaternion(q).y);
      p0.y -= deep;
      const M1 = new T.Matrix4().compose(p0, q, V(1, 1, 1)),
        j = J[n];
      j.parent.updateWorldMatrix(true, false);
      const L = new T.Matrix4().multiplyMatrices(inv, j.parent.matrixWorld).invert().multiply(M1);
      L.decompose(j.position, j.quaternion, s0);
      j.updateWorldMatrix(false, true);
    });
  }
  function apply() {
    const t = P.t,
      wob = P.shake * P.calm,
      tray = J.tray,
      body = J.body,
      boom = P.boom >= 0;
    UP.set(0, 1, 0);
    // The tray: on its lowest foot, wherever it tips.
    tray.rotation.set(P.pitch + 0.012 * wob * sin(t * 83), 0, P.roll + 0.012 * wob * sin(t * 97));
    let low = 9;
    for (const i of [-1, 1])
      for (const k of [-1, 1]) low = min(low, v.set(i * 1.55, 0, k * 1.47).applyQuaternion(tray.quaternion).y);
    tray.position.set(P.x, P.y - low, P.z);
    const sq = max(-0.12, min(1, P.sq + G.sq.x)),
      pad = 1 - 0.46 * sq;
    me.pad.scale.set(1 + 0.055 * sq, pad, 1 + 0.055 * sq);
    J.seat.position.set(0, FLOOR + PAD * pad + 0.01, 0);
    J.seat.rotation.set(0.05 * G.bz.x, 0, -0.05 * G.bx.x);
    // The coil as an arc. If the box would sink into the floor, it unbends.
    let bx = P.bx + (P.off || S.phase === 'die' ? 0.35 : 1) * G.bx.x + 0.012 * wob * sin(t * 71),
      bz = P.bz + (P.off || S.phase === 'die' ? 0.35 : 1) * G.bz.x + 0.012 * wob * sin(t * 61);
    const tw = P.tw + G.tw.x;
    line.H = max(1.08, P.H + G.H.x);
    line.y = J.seat.position.y + SEAT;
    J.hips.position.set(0, 0, 0);
    J.hips.rotation.set(0, 0, 0);
    body.scale.setScalar(1);
    for (let n = 0; n < 40; n++) {
      line.th = hypot(bx, bz);
      line.nx = line.th > 1e-6 ? bx / line.th : 0;
      line.nz = line.th > 1e-6 ? bz / line.th : 1;
      along(1, body.position);
      turnAt(1, body.quaternion);
      body.quaternion.multiply(q.setFromAxisAngle(UP, tw));
      let deep = 9;
      if (line.th > 0.9)
        for (const p of P.off ? BOX : [...BOX, ...RIM])
          deep = min(
            deep,
            v.copy(p).applyQuaternion(body.quaternion).add(body.position).applyQuaternion(tray.quaternion).y +
              tray.position.y,
          );
      if (deep >= 0.02) break;
      bx *= 0.975;
      bz *= 0.975;
    }
    // The wire: closed ends, a true twist (which draws it tighter), and the ring of a struck spring running through it.
    const R = (COIL.r * COIL.turns) / (COIL.turns + tw / TAU),
      r = COIL.wire,
      ring = G.ring.x,
      turns = COIL.turns;
    me.coil.set((u, o) => {
      const a = u * turns * TAU + u * tw,
        c = clamp01((u * turns - 0.7) / (turns - 1.4)),
        h = r + c * (line.H - 2 * r) + ring * sin(c * TAU) * line.H * 0.4,
        k = h / line.H;
      along(k, mid);
      turnAt(k, q);
      v.set(cos(a) * R, 0, sin(a) * R).applyQuaternion(q);
      o.copy(mid).add(v);
    });
    // The cable from the eye to the winch: straight when taut, a slack loop when not.
    const loop = max(0, P.slack * 0.34 - 0.25 * max(0, G.H.x)),
      buzz = P.slack < 0.02 ? 0.02 * wob * sin(t * 140) : 0;
    me.cable.set((u, o) => {
      const s = sin(PI * u) * loop,
        k = u * 1.04 - 0.02;
      along(k, o);
      o.x += s * cos(u * 7 + 1) + buzz * sin(PI * u);
      o.z += s * sin(u * 7 + 1);
    });
    me.cable.mesh.visible = !boom;
    for (const i of [0, 1]) {
      J['upper' + N[i]].position.set(sides[i] * SHOULDER[0], SHOULDER[1], SHOULDER[2]);
      J['fist' + N[i]].position.set(0, FORE, 0);
    } // burst() starts from here: without this each picture flies on from the last one
    limb(0);
    limb(1);
    // The face plate sits on four screws that can rattle; cracks open the seam of the belt.
    J.plate.position.set(PLATE[0], PLATE[1], PLATE[2] + max(0, G.plate.x) + P.plate);
    J.plate.rotation.set(-0.5 * G.plate.x + P.plate * 0.8, 0, P.plate * 1.5);
    J.hips.position.y = -0.03 * P.crack;
    J.hips.rotation.z = 0.025 * P.crack;
    // The handwheel: on its thread, in the air, or on the floor.
    const wheel = J.wheel;
    if (P.off > 0) {
      const a = clamp01(P.off),
        hop2 = a < 0.72 ? 4 * (a / 0.72) * (1 - a / 0.72) : 0.16 * sin(((a - 0.72) / 0.28) * PI),
        k = min(1, a / 0.72),
        b0 = body.position;
      wheel.parent.updateMatrix();
      body.updateMatrix();
      tray.updateMatrix();
      const s = V(0, WHEEL.y + 0.3, 0)
          .applyMatrix4(body.matrix)
          .applyMatrix4(tray.matrix),
        g = V(mix(s.x, LIES[0], k), mix(s.y, LIES[1], k) + 2.6 * hop2, mix(s.z, LIES[2], k));
      void b0;
      const flat = a >= 1 ? 0 : (1 - k) * 0.5 + 0.5 * max(0, sin(a * 40)) * (1 - a),
        M1 = new T.Matrix4().compose(g, q.setFromEuler(e.set(flat, P.w - TURN, 0.6 * flat)), V(1, 1, 1));
      M.multiplyMatrices(tray.matrix, body.matrix).invert().multiply(M1).decompose(wheel.position, wheel.quaternion, v);
    } else {
      wheel.position.set(0, WHEEL.y + P.wy, 0);
      wheel.rotation.set(G.tilt.x, -P.w - G.w.x - TURN, 0.6 * G.tilt.x, 'XYZ');
    }
    me.root.updateWorldMatrix(true, true);
    little(P.guest);
    me.coil.mesh.visible = true;
    if (boom) {
      const a = P.boom;
      burst(a);
      line.th = 0;
      line.y = 0;
      line.H = 2.3 + 1.1 * exp(-a * 2) * cos(a * 24);
      me.coil.set((u, o) => {
        const c = u * turns * TAU;
        o.set(cos(c) * COIL.r, r + u * line.H, sin(c) * COIL.r);
      });
      const y = max(1.08, 1.2 + 9 * a - 13 * a * a);
      q.setFromEuler(e.set(0.3 * exp(-a * 4), a * 2, min(PI / 2, a * 5)));
      J.tray.updateMatrix();
      M.copy(J.tray.matrix)
        .invert()
        .multiply(new T.Matrix4().compose(v.set(1.6 + 1.2 * a, y, -0.4 - 2.2 * a), q, w.set(1, 1, 1)))
        .decompose(me.coil.mesh.position, me.coil.mesh.quaternion, w);
    } else {
      me.coil.mesh.position.set(0, 0, 0);
      me.coil.mesh.rotation.set(0, 0, 0);
      for (const n of N) {
        const s = n === 'L' ? 1 : -1;
        J['upper' + n].position.set(s * SHOULDER[0], SHOULDER[1], SHOULDER[2]);
        J['fist' + n].position.set(0, FORE, 0);
      }
    }
    live.dizzy = P.dizzy ?? 0;
    const F = P.F,
      face = me.face;
    face.express(F.mood, F.k ?? 1);
    face.look(max(-1, min(1, F.look)), F.up);
    face.brow = F.brow;
    face.glow = F.glow;
    face.flinch = F.flinch;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }

  const KEEP = ['t', 'calm', 'off', 'boom', 'guest', 'crack'];
  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      key = k + (s.mode ?? '') + (s.extra?.act ?? ''),
      old = P;
    aim(s);
    if (key !== wasK || t < wasT) {
      from = k !== 'strike' && k !== 'die' && t >= wasT && t - wasT < 0.12 && old.boom < 0 ? old : null;
      start = t;
    }
    wasK = key;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.13) : 0;
    if (left > 0) {
      from.tw -= TAU * round((from.tw - P.tw) / TAU);
      from.w -= (PI / 2) * round((from.w - P.w) / (PI / 2));
      for (const n in P) if (typeof P[n] === 'number' && !KEEP.includes(n)) P[n] = mix(P[n], from[n] ?? P[n], left);
      P.arm.forEach((a, i) => {
        const b = from.arm[i];
        for (const n of ['c', 'd', 'b', 'p']) a[n].lerp(b[n], left);
        if (b.floor && !a.floor) for (const n of ['gc', 'gd', 'gb']) a[n].copy(b[n]);
        a.floor = mix(a.floor, b.floor, left);
      });
    }
    apply();
  }

  // ---- what happens once, on its moment: [phase or act, p, do]
  const puff = (n, r, o) => me.fx?.emit('puff', { on: me.root, x: P.x, y: 0.05, z: P.z, n, r, speed: 2, ...o }),
    wet = (n) =>
      me.fx?.emit('chips', {
        on: J.tray,
        x: 0,
        y: 0.75,
        z: 1.3,
        dir: [0, 0.8, 0.5],
        n,
        speed: 3,
        size: 0.045,
        colors: ['#7be314'],
      });
  const hitFist = (i, o) =>
      me.fx?.emit('clink', { on: J['fist' + N[i]], x: 0, y: 1.3, z: 0, dir: [0, 1, 0], r: 0.45, ...o }),
    jolt = (n) => {
      G.ring.v += 2.2 * n;
      G.plate.v += 1.2 * n;
      G.tilt.v += 1.6 * n;
    };
  const slash = (i) =>
    me.fx?.emit('slash', {
      on: J.body,
      x: 0,
      y: SHOULDER[1],
      z: 0.4,
      axis: [0, i ? -1 : 1, 0],
      dir: [i ? 0.3 : -0.3, 0, 1],
      r: 1.35,
      sweep: 1.9,
      wide: 0.13,
      color: 'cream',
    });
  const EVENTS = [
    ['notice', 0.4, () => (hitFist(0, { r: 0.3 }), jolt(1))],
    ['notice', 0.69, () => (hitFist(0, { r: 0.4 }), jolt(1.5))],
    ...[0, 1, 2, 3].map((i) => [
      'wind',
      (i + 0.45) * 0.195,
      () => {
        jolt(1);
        if (i > 1) wet(4);
        me.fx?.emit('sparks', { on: J.body, x: 0, y: 3.9, z: 0.2, n: 4, speed: 1.6 });
      },
    ]),
    ['strike', 0.03, () => (puff(7, 0.24), jolt(3))],
    ['strike', 0.1, () => slash(1)],
    ['strike', 0.45, () => slash(0)],
    [
      'recovermiss',
      0.075 / MISS,
      () =>
        me.fx?.emit('slash', {
          on: J.tray,
          x: 0,
          y: 3.6,
          z: 0,
          axis: [0, 1, 0],
          dir: [1, 0, 0],
          r: 1.6,
          sweep: 5,
          wide: 0.12,
          life: 0.4,
          color: 'cream',
        }),
    ],
    [
      'recovermiss',
      1.1625 / MISS,
      () => {
        hitFist(0, { r: 0.7 });
        jolt(4);
        me.fx?.emit('chips', {
          on: J.plate,
          x: -0.7,
          y: -0.3,
          z: 0.1,
          n: 6,
          colors: ['yellow', 'yellow', 'red'],
          dir: [-0.4, 0.4, 1],
        });
      },
    ],
    [
      'strikerope',
      0.26,
      () => {
        jolt(4);
        me.fx?.emit('slam', { on: me.root, x: 0, y: 0.03, z: 4.4, r: 1.15 });
        puff(8, 0.28, { z: 4.4 });
      },
    ],
    ['actdisarmed', 0.02, () => me.fx?.emit('sparks', { on: J.wheel, x: 0, y: 0.2, z: 0, n: 16, speed: 4 })],
    ['actdisarmed', 0.1, () => jolt(4)],
    ['actdisarmed', 0.245, () => puff(4, 0.16, { x: LIES[0], z: LIES[2] })],
    ['actdisarmed', 0.72, () => (jolt(3), puff(6, 0.24, { x: 3.6 }))],
    ['acthelps', POKE[0] / 4, () => (hitFist(0, { r: 0.35 }), jolt(1))],
    ['acthelps', POKE[1] / 4, () => (hitFist(1, { r: 0.35 }), jolt(1))],
    ['acthelps', POKE[2] / 4, () => (me.fx?.emit('clink', { on: J.plate, x: 0, y: 0, z: 0.3, r: 0.5 }), jolt(2))],
    ['acthelps', (FALL + 0.3) / 4, () => (jolt(3), puff(7, 0.26, { x: 3.4 }))],
    ['die', 0.17, () => (jolt(4), puff(7, 0.26, { x: 3.4 }))],
    ...[0.36, 0.49, 0.62].map((a, i) => [
      'die',
      a,
      () => {
        jolt(2 + i);
        puff(3, 0.18, { x: 2.9, z: 2.6 });
        me.fx?.emit('chips', {
          on: J.plate,
          x: 1 - i,
          y: 0.8 - i * 0.5,
          z: 0.1,
          n: 4 + 2 * i,
          colors: ['red', 'yellow'],
        });
      },
    ]),
    [
      'die',
      BURST,
      () => {
        const o = { on: J.body, x: 0, y: 1.6, z: 0 };
        me.fx?.emit('clink', { ...o, z: 2, r: 1.5 });
        me.fx?.emit('chips', {
          ...o,
          n: 34,
          speed: 6.5,
          size: 0.09,
          colors: ['red', 'red', 'blue', 'yellow', 'brass'],
        });
        me.fx?.emit('sparks', { ...o, n: 22, speed: 6, spread: 1 });
        me.fx?.emit('puff', { ...o, kind: 'dust', n: 7, r: 0.32, speed: 3 });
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
  let seen = 0,
    air = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        k = P.calm;
      J.tray.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.tray.matrixWorld).divideScalar(size);
      J.tray.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        acc.copy(top).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 260);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(top);
      acc.applyQuaternion(turned).multiplyScalar(k);
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      const boom = P.boom >= 0,
        still = S.phase === 'idle' && S.move > 0.01 ? 0.25 : 1; // hops are solved already: the springs only add a little
      if (S.phase === 'strike') {
        const k2 = S.mode === 'rope' ? 0.08 : 0.3;
        for (const n of ['H', 'bx', 'bz', 'tw']) if (G[n].was !== null) G[n].was = mix(P[n], G[n].was, k2);
      } // blows land on their frame
      run(G.H, dt, boom ? REST : P.H, -acc.y * 0.12 * still);
      run(G.bx, dt, P.bx, -acc.x * 0.05 * still);
      run(G.bz, dt, P.bz, -acc.z * 0.05 * still);
      run(G.tw, dt, abs(P.tw) > 1.4 ? (G.tw.was ?? 0) : P.tw);
      run(G.sq, dt, P.sq);
      run(G.w, dt, S.phase === 'wind' || P.off ? (G.w.was = P.w) : P.w);
      run(G.tilt, dt, 0, acc.y * 0.02);
      run(G.plate, dt, 0);
      run(G.ring, dt, 0, -G.H.v * 1.6);
      const loose3 = ['strike', 'wind', 'act', 'recover', 'die'].includes(S.phase) ? 0 : 1;
      F3.forEach((l) => {
        run(l[0], dt, 0, -G.bx.v * 9 * loose3);
        run(l[1], dt, 0, -(acc.y * 0.12 + G.H.v * 6) * loose3);
        run(l[2], dt, 0, -G.bz.v * 9 * loose3);
      });
      if (P.y > 0.12) air = 1;
      else if (air && P.y < 0.02) {
        air = 0;
        jolt(1);
        puff(4, 0.18);
        wet(3);
      }
      const key = S.phase + (S.mode ?? '') + (S.extra?.act ?? ''),
        p = S.p ?? 0,
        before = last.k === key && p >= last.p ? last.p : -1;
      for (const [n, a, f] of EVENTS) if (n === key && before < a && p >= a && p - a < 0.2) f();
      last = { k: key, p };
      const b = floor(((S.time ?? 0) + 1.7) / 3.1);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink();
      }
      apply();
    }
    me.face.tick(dt);
  }
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.bz.v += 5 * z * power;
      G.bx.v += 5 * x * power;
      jolt(3 * power);
    },
  };
}
