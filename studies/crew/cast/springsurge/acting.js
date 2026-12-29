// How Springsurge moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// One spring, one length: the more ribbon lies outside, the fewer turns are left behind the glass, and key and arbor turn by exactly those turns (ribbon.js).
// He is wound by his own feet: one stamp, one click, an eighth of a turn. He can never leave it at that.
import { split } from '../gravitydrop/split.js';
import { makeSeam } from '../gravitydrop/seam.js';
import * as T from 'three';
import { ease, clamp01, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { spring, run, where, toss, Floor } from './moves.js';
import { AXLE, HIP, ANKLE, ROD, SLEEVE, SLOT, SOLE } from './model.js';
import { loose, LONG } from './ribbon.js';
const { exp, hypot, floor, atan2 } = Math,
  TAU = 2 * PI,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z));
export const CARD = {
  name: 'Springsurge',
  line: 'Wound far too tight, and he does the winding himself.',
  weapon: 'A roll of spring steel under his chin that shoots out along the floor like a carpet',
  tool: 'Jump the ribbon. While it lies there limp, knock the brass clamp off the left end of the slot: the whole spring runs out of him with a sigh.',
  helps:
    'Lets his ribbon out one click at a time and pushes a little cart out of the mud, holding his breath so that nothing jerks',
  size: [2.0, 2.5, 12],
};
export const SOLES = ['bootL', 'bootR'];
const QY = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
const act = (what, time) => [['act', time, { extra: { act: what } }]],
  WIND = 3.4,
  STRIKE = 0.8,
  RECOVER = 5.15,
  OFF = 5.6,
  SUR = 4.8,
  HELPS = 6,
  DIE = 2.6;
export const REEL = {
  'Overwound!': [
    ['notice', 0.5],
    ['wind', WIND],
    ['strike', STRIKE],
    ['recover', RECOVER],
  ],
  'Blow-out': [
    ['notice', 0.4],
    ['wind', 0.8, { mode: 'toot' }],
    ['strike', 1.0, { mode: 'toot' }],
    ['recover', 2.6, { mode: 'toot' }],
  ],
  Walk: [['idle', 2.6, { move: 1 }]],
  Fidget: [['act', 8, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', 1.9]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.7]],
  Punched: [['ouch', 0.45, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: act('disarmed', OFF),
  Surrender: act('surrender', SUR),
  Helps: act('helps', HELPS),
  'Knocked out': [['die', DIE]],
};
// He stands this much higher than he is drawn, so that one sees his legs. Longest leg. `far`: from the length outside as the poses say it to steel that is out: a fat roll is always left at the end.
const LIFT = 0.2,
  REACH = SLEEVE + ROD - 0.1,
  far = (x) =>
    x < 3.8
      ? 7.0 + (x - 3.8) * 0.9
      : x < 7.1
        ? 7.0 + (x - 3.8) * 0.68
        : 9.24 + ((x - 7.1) * (LONG - 9.24)) / (LONG - 7.1);
const STEP = 1.05,
  SPEED = 2.7,
  FOOT = ['x', 'y', 'z', 'p', 'w', 'd'],
  OUT = 3.8,
  IN = 0.62;
// The stamps of the wind-up. The last click has no stamp under it: nobody asked for that one.
const STAMPS = [0.3, 0.76, 1.17, 1.53, 1.84, 2.1, 2.32];
// Numbers by the clock: [[second, value], ...], soft from one to the next.
const keys = (s, K) => {
  let i = 0;
  while (i < K.length - 2 && s > K[i + 1][0]) i++;
  return mix(K[i][1], K[i + 1][1], ease((s - K[i][0]) / (K[i + 1][0] - K[i][0])));
};
const snap = (s, at) => {
  const u = s - at;
  return u <= 0 ? 0 : ease(u / 0.07) + 0.16 * sin(u * 46) * exp(-u * 13) * ease(u / 0.07);
};

export function makeActing(me) {
  weld(me);
  split(me, me.ribbon.mesh, 6, null, me.ribbon.breaks); // he bursts: the band breaks in front of its roll and in front of its coil
  const J = me.joints,
    R = me.ribbon,
    hulls = new Floor(me),
    live = (me.live = { dizzy: 0, sigh: 0 });
  const fresh = () => {
    const o = {
      x: 0,
      y: 0,
      z: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      h: 0,
      turn: 0,
      fr: 0,
      shake: 0,
      wind: 0,
      spin: 0,
      out: OUT,
      q: IN,
      zf: 1.0,
      air: 0,
      up: 0,
      wa: 0,
      wp: 0,
      ha: 0,
      hz: 0,
      want: 0,
      hold: 0,
      sad: 0,
      melt: 0,
      pile: 0,
      fall: 9,
      ring: 0,
      free: 0,
      raise: 0,
      drop: 0,
      tip: 0,
      shiver: 0,
      tight: 0,
      sit: 0,
      off: -1,
      dizzy: 0,
      sigh: 0,
      cart: 0,
      cu: 0,
      die: 0,
    };
    for (const i of [0, 1])
      FOOT.forEach((n) => {
        o['f' + n + i] = 0;
      });
    return o;
  };
  let P = fresh(),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    lost = false,
    age = -1,
    ageT = 0,
    lostIn = 99,
    S = { time: 0, phase: 'idle', p: 0 },
    way = 0,
    winks = 0;
  const G = {
    y: spring(17, 0.15, 0.1, 0.22),
    rx: spring(13, 0.13, 0.12, 0.13),
    rz: spring(13, 0.13, 0.12, 0.13),
    fr: spring(30, 0.12, 0, 0.07),
    key: spring(22, 0.09, 0, 0.5),
    q: spring(15, 0.11, 0.1, 0.35),
    wave: spring(9, 0.16, 0.5, 0.5),
  };
  // The clamp is gone (knocked off in a fight): `age` = seconds since. The spring runs out of him and stays a heap on the floor, `left` = how far he has gone from it: [x, z, yaw] in his own space.
  const left_ = [0, 0, 0],
    leftIn = [0, 0, 0],
    STEEL = ['twang', 'reach', 'knock1', 'knock2', 'slap', 'nose', 'toot1', 'toot2', 'toot3', 'sproing', 'gulp'];
  function spill(s) {
    const k = ease(s / 0.2),
      q = ease((s - 0.05) / 0.3),
      run_ = clamp01((s - 0.12) / 1.6);
    P.out = mix(P.out, mix(OUT, LONG, 0.25 * run_ + 0.75 * ease(run_)), k);
    P.q = mix(P.q, 2.5, q);
    P.zf = mix(P.zf, 1.75, q);
    P.pile = ease(s / 0.36);
    P.fall = s;
    P.free = ease((s - 1.75) / 0.35);
    P.ring = 0.2 * sin((s - 2.3) * 8.5) * exp(-max(0, s - 2.3) * 1.1) * ease((s - 2.1) / 0.3) + 0.07 * G.wave.x;
    P.spin -= 4 * (1 - (1 - clamp01((s - 0.12) / 2.5)) ** 2);
    P.tight *= 1 - k;
    P.air = P.up = P.wa = P.ha = P.hold = P.raise = 0;
  }
  // Whatever he does without his spring: no steel in the slot, and a key that holds nothing and swings with him.
  function bare() {
    spill(age);
    const k = ease(age / 0.3);
    P.wind = mix(P.wind, 0.04 * sin(P.t * 2.6) + 0.5 * P.rz, k);
    P.shake *= 1 - 0.7 * k;
    P.sigh = max(P.sigh, span(age, 0.2, 1.5, 0.2));
    for (const n of STEEL) delete P.on[n];
    cue('flop', age > 1.95 && age < 2.3);
  }
  // One whole empty turn of the key for every stamp: it runs on by itself and catches nothing.
  const whirl = (s, ats, T = 0.6) => ats.reduce((n, at) => n + 1 - (1 - clamp01((s - at) / T)) ** 2.4, 0);
  const foot = (i, o, k = 1) => {
      k = clamp01(k);
      if (k > 0) for (const n in o) P['f' + n + i] = mix(P['f' + n + i], o[n], k);
    },
    feet = (o, k) => {
      foot(0, o, k);
      foot(1, o, k);
    },
    cue = (n, c = true) => {
      if (c) P.on[n] = true;
    };
  // One stamp with foot i (1 = left) that comes down at `at`: he leans off it, lifts it, drops everything on it.
  const stamp = (s, at, i, size = 1, lead = 0.26) => {
    const up = beat(s, at - lead, at - 0.07, at - 0.05, at),
      hit = beat(s, at - 0.01, at + 0.03, at + 0.05, at + 0.2),
      d = i ? 1 : -1;
    P.rz += d * 0.19 * up * size - d * 0.05 * hit;
    P.y += 0.16 * up * size - 0.13 * hit * size;
    P.x -= d * 0.2 * up * size;
    foot(i, { y: 0.44 * size, p: -0.16 }, up);
    cue('stamp' + i + '-' + at, s > at && s < at + 0.5);
    return hit;
  };

  // One small step of foot i from where it is to `o`: first the weight goes over to the other leg, then it lifts, moves and lands.
  const step = (s, at, i, o, T = 0.12, lift = 0.2, lean = 1) => {
    const n = clamp01((s - at) / T),
      d = i ? 1 : -1,
      w = beat(s, at - 0.1, at + 0.02, at + T, at + T + 0.16) * lean;
    foot(i, o, ease(n));
    P['fy' + i] += lift * hop(n);
    P.x -= 0.17 * d * w;
    P.rz += 0.1 * d * w;
  };
  // His legs give way one after the other and come home the same way. Returns how much he may sag: only after the second one has landed.
  const WIDE_ = { x: 0.36, w: 0.55 },
    HOME = { x: -0.1, w: -0.1 };
  const sprawl = (s, a, b) => {
    step(s, a, 0, WIDE_);
    step(s, a + 0.22, 1, WIDE_);
    step(s, b, 1, HOME);
    step(s, b + 0.2, 0, HOME);
    return ease((s - a - 0.32) / 0.22) * (1 - ease((s - b + 0.05) / 0.35));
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
    // At rest he is overwound and acts relaxed: shoulders up, knees together, a hum in the metal. The key creeps on by a click when nobody looks.
    P = fresh();
    P.on = {};
    P.t = t;
    extra = extra ?? NONE;
    const F = { mood: 'smug', look: 0, up: 0, brow: 0, glow: 0, k: 1 },
      calm = reduce ? 0.35 : 1,
      b = sin(t * 2.1);
    P.y = 0.07 + 0.025 * b;
    P.rx = -0.03;
    P.shake = 0.22;
    feet({ x: -0.1, w: -0.1 });
    P.wind = 0.1;
    if (k === 'idle' && m < 0.5) {
      const u = ((t % 5.2) + 5.2) % 5.2;
      P.wind += 0.125 * (snap(u, 2.9) - ease((u - 4.6) / 0.25));
      const eye = span(u, 3.1, 4.4, 0.12);
      F.look = 0.9 * eye;
      F.brow = 0.6 * eye;
      P.y += 0.07 * beat(u, 2.9, 2.96, 3.2, 4.6);
      P.ry = 0.05 * sin(t * 0.8) + 0.1 * eye;
      F.mood = eye > 0.4 ? 'grit' : 'smug';
    }
    if (m > 0.01) waddle(m, F, calm);
    const f = feel(t, k, p, { extra, reduce }, 9.4);
    if (f.mood && k !== 'idle') {
      F.mood = f.mood;
      F.look = f.look;
    }
    if (k === 'wind') mode === 'toot' ? inhale(p * 0.8, F, 1) : windUp(t, p * WIND, F, calm);
    else if (k === 'strike') mode === 'toot' ? toots(p, F) : letGo(t, p * STRIKE, F, calm);
    else if (k === 'recover') mode === 'toot' ? slap(t, p * 2.6, F, calm) : letGo(t, STRIKE + p * RECOVER, F, calm);
    // Hiccups: with every ha he slips a click and his tongue of steel wags.
    else if (k === 'laugh') {
      const on = ease(p / 0.1) * (1 - ease((p - 0.9) / 0.1)),
        n = p * 1.9 * 3.1,
        i = floor(n),
        r = n - i,
        ha = hop(clamp01(r / 0.72));
      P.rx = (-0.2 + 0.1 * ha) * on;
      P.y += (0.16 * ha - 0.1) * on;
      P.q = IN + 1.15 * ha * on;
      P.out = OUT + 0.9 * ha * on;
      P.zf = 1 + 0.6 * ha * on;
      P.rz = 0.1 * (i % 2 ? 1 : -1) * ha * on * calm;
      foot(i % 2, { y: 0.26 * ha, p: -0.2 * ha }, on);
      P.wind = 0.1 + 0.125 * (i % 2 ? 1 - ease(r / 0.12) : ease(r / 0.12)) * on;
      F.mood = r < 0.62 ? 'haha' : 'chuckle';
      cue('ha' + (i % 2), r > 0.7 && on > 0.5);
    } else if (k === 'notice') {
      const u = beat(p, 0.04, 0.2, 0.55, 0.95);
      P.y += 0.16 * u;
      P.rx = 0.12 * u;
      P.wind = 0.1 + 0.125 * snap(p * 0.5, 0.06) * (1 - ease((p - 0.75) / 0.25));
      P.q = IN - 0.2 * u;
      F.mood = p < 0.5 ? 'shock' : 'angry';
      F.brow = -0.5;
    } else if (k === 'gasp') {
      const u = beat(p, 0, 0.1, 0.6, 1),
        j = hop(clamp01(p / 0.34)),
        s = p * 0.8,
        tight = ease(p / 0.1),
        NEAR_ = { x: -0.24, w: -0.3 };
      P.h = 0.4 * j;
      P.y += 0.16 * u;
      P.rx = -0.2 * u;
      P.q = IN - 0.35 * u;
      P.out = OUT - 0.5 * u;
      P.tight = u;
      P.fr = -0.05 * u;
      P.wind = 0.1 + 0.375 * u;
      feet(NEAR_, tight);
      feet({ p: 0.3 * j }, tight);
      step(s, 0.44, 0, HOME, 0.11, 0.13, 0.5);
      step(s, 0.61, 1, HOME, 0.11, 0.13, 0.5);
      P.shake = 1.3 * u;
      F.mood = 'shock';
      F.brow = u;
    }
    // The key races off without him.
    else if (k === 'panic') {
      const on = ease(p / 0.08) * (1 - ease((p - 0.88) / 0.12)),
        a = t * 21;
      P.spin = -5 * ease(p);
      for (const i of [0, 1]) {
        const s = sin(a + i * PI);
        foot(i, { y: 0.34 * max(0, s), z: 0.34 * cos(a + i * PI), p: 0.16 * cos(a + i * PI), x: 0 }, on);
      }
      P.ry = 0.5 * sin(t * 5.3) * on;
      P.rz = 0.1 * sin(a) * on * calm;
      P.y += 0.14 * abs(cos(a)) * on;
      P.q = IN + (0.65 + 0.65 * sin(t * 17)) * on;
      P.out = OUT + 0.8 * on;
      P.zf = 1 + 0.7 * on;
      P.shake = 0.8 * on;
      F.mood = 'shock';
      F.look = 0.9 * on * (sin(t * 5.3) > 0 ? 1 : -0.6);
      F.brow = 1;
    }
    // All of the blow in three hundredths of a second, held for two pictures; a boot steps back and catches him, he swings home and a little past it. The roll is always late.
    else if (k === 'ouch') {
      const s = p * 0.45,
        a = extra.from || 0,
        hit = keys(s, [
          [-0.01, 0],
          [0.05, 1],
          [0.15, 0.94],
          [0.32, -0.3],
          [0.45, 0],
        ]),
        late = keys(s, [
          [0.04, 0],
          [0.11, 1],
          [0.2, 0.9],
          [0.36, -0.14],
          [0.45, 0],
        ]);
      P.rx = -0.4 * hit * cos(a);
      P.rz = 0.24 * hit * sin(a);
      P.y -= 0.14 * max(0, hit);
      P.z = -0.34 * hit;
      P.x = -0.14 * hit * sin(a);
      P.q = IN + 1.6 * late;
      P.out = OUT + 1.2 * max(0, late);
      P.zf = 1 + 0.8 * max(0, late);
      P.wind = 0.1 - 0.3 * hit;
      foot(1, { p: -0.28, y: 0.14 }, max(0, hit));
      step(s, 0.05, 0, { z: -0.5, w: 0.2 }, 0.1, 0.24, 0);
      step(s, 0.27, 0, { z: 0, w: -0.1 }, 0.13, 0.16, 0);
      cue('step0', s > 0.15 && s < 0.25);
    } else if (k === 'stun') {
      const w = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.14));
      const u = p * 2;
      step(u, 0.03, 0, WIDE_);
      step(u, 0.22, 1, WIDE_);
      limp(t, w * ease((u - 0.3) / 0.24), F, w);
      const late = sin((t - 0.55) * 2.6),
        catch_ = beat(u, 0.86, 1.02, 1.04, 1.18),
        wide = ease((u - 0.9) / 0.2);
      // The key swings like the pendulum of a clock that runs down, the roll sags and curls in half a beat behind him; once a boot has to catch him.
      P.q = mix(IN, 1.9 + 0.75 * late, w);
      P.out = mix(OUT, 4.6, w);
      P.zf = mix(1, 1.6 + 0.25 * late, w);
      P.spin = 0.2 * sin(t * 4.4 - 0.6) * w;
      P.rz += 0.1 * catch_;
      foot(1, { x: 0.62, z: 0.2, w: 0.5 }, wide);
      P.fy1 += 0.34 * catch_;
      step(u, 1.58, 1, { ...HOME, z: 0 }, 0.15);
      step(u, 1.8, 0, HOME);
      cue('step1', u > 1.16 && u < 1.4);
      P.dizzy = w;
      F.mood = p < 0.3 ? 'stun' : 'dazed';
    } else if (k === 'act') (({ disarmed, surrender, helps, fidget })[extra.act] ?? nod)(t, p, F, calm);
    // The spring swells him: three jerks, each one bigger and higher on his toes. Then nothing moves at all for two pictures. Then all of it.
    else if (k === 'die') {
      const s = p * DIE,
        J3 = [0.08, 0.29, 0.47],
        quiet = ease((s - 0.63) / 0.04);
      let big = 0,
        toe = 0,
        jump = 0;
      J3.forEach((at, i) => {
        const n = (i + 1) / 3;
        big += snap(s, at) / 3;
        toe += n * beat(s, at, at + 0.05, at + 0.09, at + 0.19 + (i === 2 ? 9 : 0));
        jump += n * beat(s, at, at + 0.05, at + 0.07, at + 0.17);
        cue('jerk' + i, s > at && s < at + 0.1);
      });
      P.die = max(0, s - 0.8);
      P.shake = (0.5 + 2.4 * big) * (1 - quiet);
      P.fr = 0.42 * big + 0.05 * jump;
      P.y += 0.42 * toe - 0.1 * big * (1 - toe);
      P.rx = -0.14 * jump - 0.05 * big;
      feet({ p: 0.44, x: -0.16 }, toe);
      P.rz = 0.1 * jump * sin(s * 15 + 1) * calm;
      P.q = IN + 1.3 * jump + 0.25 * big;
      P.out = OUT + 1.2 * jump;
      P.zf = 1.1 + 0.4 * big;
      P.spin = -4 * clamp01(s / 0.66) ** 2.4;
      P.wind = 0.1 - 0.4 * big;
      F.mood = s < 0.7 ? 'shock' : 'ko';
      F.glow = 0.8 * big + 0.2 * ease((s - 0.66) / 0.1);
      F.brow = 1;
    } else if (k === 'sleep') {
      feet(WIDE_, 0.7);
      limp(t * 0.4, 0.7, F);
      F.mood = 'sleepy';
    } else if (k === 'idle' && extra.calm && m < 0.01) fidget(t, (((t % 8) + 8) % 8) / 8, F, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    P.F = F;
    P.t = t;
    P.calm = calm;
    P.k = k;
  }
  const nod = (t, p) => {
    P.rx = 0.14 * hop(p);
  };
  // All tension gone: he hangs on his own legs like washing.
  function limp(t, w, F, w0 = w) {
    const s = sin(t * 2.6),
      c = cos(t * 2.6);
    P.shake *= 1 - w0;
    P.y = mix(P.y, -0.3 + 0.04 * c, w);
    P.rx = mix(P.rx, 0.19 + 0.06 * c, w);
    P.rz += 0.17 * s * w;
    P.x += 0.16 * s * w;
    P.fr = 0.1 * w;
    P.wind = mix(P.wind, 0, w0);
    F.look = 0.4 * s * w;
  }

  // A waddle that runs down, step by step, till a double stamp winds him up again.
  const RUN = [1.15, 1, 0.82, 0.62, 0.42, 1.3];
  function waddle(m, F, calm) {
    const c = way / STEP,
      n = ((floor(c) % 6) + 6) % 6,
      r = c - floor(c),
      A = mix(RUN[n], RUN[(n + 1) % 6], ease((r - 0.6) / 0.4));
    P.shake = 0;
    let w = 0;
    for (const i of [0, 1]) {
      const u = (((c / 2 + i * 0.5) % 1) + 1) % 1,
        st = 0.58,
        reach = STEP * st,
        g = clamp01((u - st) / (1 - st));
      foot(
        i,
        u < st
          ? { z: reach - 2 * reach * (u / st), y: 0, p: 0, x: 0, w: 0.05 }
          : {
              z: -reach + 2 * reach * ease(g),
              y: 0.3 * A * hop(g),
              p: 0.3 * sin(g * TAU) * (1 - g) * A,
              x: 0,
              w: 0.05,
            },
        m,
      );
      w += (i ? 1 : -1) * (u >= st ? hop(g) : 0);
      cue('step' + i, u < 0.12 && A > 0.55);
    }
    P.rz = 0.2 * w * A * calm * m;
    P.x = -0.2 * w * A * m;
    P.y = mix(P.y, (0.17 * abs(w) - 0.05) * A, m);
    P.ry = -0.13 * w * A * m;
    P.rx = 0.07 * m;
    const tired = (n + r) / 6;
    P.wind = mix(P.wind, 0.35 - 0.3 * ease(tired * 1.15), m);
    P.q = IN + 0.12 * abs(w);
    if (n === 5) {
      P.wind = mix(0.05, 0.35, (snap(r, 0.2) + snap(r, 0.62)) / 2);
      P.y += 0.1 * (beat(r, 0.05, 0.16, 0.18, 0.24) + beat(r, 0.46, 0.57, 0.6, 0.66));
    }
    F.mood = n < 3 ? 'smug' : n < 5 ? 'sleepy' : 'grit';
  }

  // Tick. Tick. Tick... He gets smaller and stiffer. One click too many, and he hangs there on his toes and wishes he had not.
  function windUp(t, s, F, calm) {
    let n = 0,
      c = 0;
    P.wind = 0.1;
    STAMPS.forEach((at, i) => {
      const lead = i > 3 ? 0.2 : 0.28,
        d = i % 2 ? -1 : 1,
        up = beat(s, at - lead, at - 0.07, at - 0.05, at);
      stamp(s, at, (i + 1) % 2, i > 3 ? 0.8 : 1, lead);
      P.rz += d * 0.09 * up * calm;
      P.ry += d * 0.2 * up * calm;
      P.rx -= 0.1 * up;
      c += snap(s, at) / 7;
      if (s > at) n = i + 1;
    });
    P.wind += 0.875 * c;
    const hang = ease((s - 2.5) / 0.22),
      tn = n / 7;
    P.y -= 0.36 * c;
    P.rx += 0.03 + mix(-0.03, 0.2, c) - 0.46 * hang;
    P.shake = 0.2 + 1.1 * c + 0.9 * hang;
    P.fr = -0.06 * c;
    P.tight = c;
    P.out = mix(OUT, 3.2, c);
    P.q = mix(IN, 0.4, c);
    P.zf = mix(1, 0.85, c);
    for (const i of [0, 1]) {
      let k = 0;
      STAMPS.forEach((at, j) => {
        if ((j + 1) % 2 === i) k += ease((s - at + 0.2) / 0.15) / (i ? 4 : 3);
      });
      foot(i, { x: -0.28, w: -0.16 }, k);
    }
    // Up on his toes, and it still climbs: the shaking grows, plate and roll creep out, the key strains back tooth by tooth. Then not a sound. Then he ducks.
    const plea = s - 2.5,
      grow = clamp01((s - 2.6) / 0.52) ** 1.6,
      still = ease((s - 3.12) / 0.03),
      duck = ease((s - 3.29) / 0.09);
    let teeth = 0;
    [2.74, 2.88, 2.99, 3.08].forEach((at, i) => {
      teeth += snap(s, at);
      cue('tooth' + i, s > at && s < at + 0.06);
    });
    P.y += (0.68 + 0.1 * grow) * hang * (1 - duck) - 0.1 * duck;
    feet({ p: 0.34 + 0.14 * grow }, hang * (1 - duck));
    P.shake = (0.2 + 1.1 * c * (1 - 0.75 * hang) + 3.2 * grow) * (1 - still);
    P.fr = mix(-0.06 * c, 0.24, grow) - 0.2 * duck;
    P.wind -= 0.05 * teeth * hang;
    P.q += (0.05 * teeth + 0.12 * grow) * (1 - duck);
    P.rx += 0.07 * grow * (1 - duck) + 0.34 * duck;
    P.rz += 0.055 * sin(s * 9) * hang * (1 - still) * calm;
    P.x += 0.07 * sin(s * 9) * hang * (1 - still);
    P.ry = 0.16 * beat(plea, 0.1, 0.2, 0.34, 0.44) * hang;
    F.mood =
      s < 0.7 ? 'smug' : s < 1.5 ? 'angry' : s < 2.3 ? 'grit' : plea < 0.15 ? 'shock' : plea < 0.45 ? 'grit' : 'shock';
    F.brow = hang > 0.3 ? 1 : -0.4 * tn;
    F.look = 0.95 * beat(plea, 0.1, 0.18, 0.36, 0.44);
    F.up = plea > 0.45 ? 0.35 : 0;
    F.glow = 0.7 * c * c;
    if (lost) P.spin = whirl(s, STAMPS);
  }
  // All of it, at once. Then nothing hurts any more. Then: where is everything?
  function letGo(t, s, F, calm) {
    const go = 1 - (1 - clamp01(s / 0.3)) ** 2,
      kick = beat(s, 0, 0.07, 0.14, 0.5),
      up = beat(s, 2.72, 2.84, 2.96, 3.08),
      t1 = s - 3.4,
      roll = clamp01(t1 / 1.05),
      tugs = min(3, floor(roll * 3)) / 3 + ease(((roll * 3) % 1) * 1.25) / 3,
      home = roll >= 1 ? 1 : tugs,
      slap = t1 - 1.05,
      late = s - 4.45;
    P.wind = 0.775 * (1 - go);
    P.spin = -4 * (1 - (1 - clamp01(s / 1.7)) ** 2.6);
    P.out = mix(3.2, 7.1, go);
    P.q = mix(0.4, 5.0, go);
    P.zf = mix(0.85, 2.1, go);
    P.tight = 1 - go; // The roll skims along the floor and bangs down at full length. It lies there for two pictures; only then the jerk arrives: a hump runs down the ribbon, throws the roll up and it knocks down, once, and once more softly.
    const w1_ = (s - 0.48) / 0.42,
      w2_ = (s - 0.86) / 0.4;
    if (s < 0.3) {
      P.ha = 0.5 * hop(clamp01((s - 0.14) / 0.16));
      P.hz = 5.6;
    } else if (w1_ > 0 && w1_ < 1) {
      P.ha = 1.05 * ease(w1_ / 0.2) * (1 - ease((w1_ - 0.86) / 0.14));
      P.hz = 1.4 + 4.6 * w1_;
    } else if (w2_ > 0 && w2_ < 1) {
      P.ha = 0.45 * ease(w2_ / 0.3) * (1 - ease((w2_ - 0.82) / 0.18));
      P.hz = 2.6 + 3.4 * w2_;
    }
    P.h = 0.34 * hop(clamp01(s / 0.34));
    P.rx = -0.3 * kick;
    P.z = -0.18 * kick;
    P.shake = 1.4 * kick;
    P.fr = 0.16 * kick;
    feet({ x: -0.28, w: -0.16 }, 1 - ease(s / 0.2));
    feet({ p: -0.2 }, beat(s, 0, 0.07, 0.14, 0.34));
    P.y = 0.1;
    P.rx += 0.09 * (1 - ease(s / 0.04));
    if (lost) {
      P.rx = 0.34 * (1 - ease(s / 0.05));
      P.z = 0.3 * beat(s, 0, 0.09, 0.42, 0.66);
      P.h = 0;
      P.shake = 0;
      P.fr = 0.1 * beat(s, 0, 0.06, 0.3, 0.45);
      feet({ p: 0.3 }, beat(s, 0, 0.08, 0.36, 0.52));
      P.spin = -3 * (1 - (1 - clamp01(s / 1.7)) ** 2.6);
    }
    P.hold = ease(s / 0.07) * (1 - ease((s - 3.0) / 0.38));
    const run_ = clamp01(s / 0.3);
    P.want = 3.2 + 3.5 * run_ * (1.3 - 0.3 * run_);
    tumble(s, t);
    P.sigh = span(s, 1.0, 2.1, 0.2);
    if (t1 > 0 && !lost) {
      P.q = mix(5.0, IN, home);
      P.out = mix(7.1, OUT, ease((home - 0.45) / 0.55));
      P.zf = mix(2.1, 1, ease((home - 0.5) / 0.5));
      const pull = roll < 1 ? sin(((roll * 3) % 1) * PI) : 0;
      P.rx = -0.2 * pull;
      P.y += 0.12 * pull;
      foot(floor(roll * 3) % 2, { p: -0.22, x: 0.1, y: 0.12 }, pull);
      P.wa = 0.12 * pull;
      P.wp = -s * 16;
    }
    const bump = beat(slap, -0.02, 0.05, 0.08, 0.4);
    P.rx -= 0.24 * bump;
    P.y += 0.1 * bump;
    P.q -= 0.15 * bump;
    if (lost) {
      P.rx += 0.24 * bump;
      P.y -= 0.1 * bump;
    }
    const w1 = late - 0.5,
      w2 = late - 0.85;
    if (late > 0) {
      stamp(s, 4.95, 1, 0.9);
      stamp(s, 5.3, 0, 0.9);
      P.wind = 0.05 * (snap(s, 4.95) + snap(s, 5.3));
    }
    feet({ x: -0.1, w: -0.1 }, ease(w1 / 0.3));
    P.shake += 0.5 * ease(w2 / 0.1) * (1 - 0.6 * ease((w2 - 0.3) / 0.3));
    cue('twang', s < 0.5);
    cue('reach', s >= 0.295 && s < 0.45);
    cue('knock1', w1_ > 0.97 && w1_ < 1.3);
    cue('knock2', w2_ > 0.97 && w2_ < 1.3);
    cue('slap', slap > 0 && slap < 0.6);
    cue('thud', s > 0.78 && s < 1.1);
    cue('back', s > 3.24 && s < 3.5);
    F.look = 0.35 * sin(s * 2.6) * span(s, 1.0, 2.6, 0.3);
    F.mood =
      s < 0.3
        ? 'bellow'
        : s < 0.5
          ? 'manic'
          : s < 0.8
            ? 'shock'
            : s < 1.05
              ? 'stun'
              : s < 1.85
                ? 'yawn'
                : s < 2.72
                  ? 'sleepy'
                  : s < 3.02
                    ? 'shock'
                    : slap < 0
                      ? 'grit'
                      : slap < 0.4
                        ? 'stun'
                        : s < 5.35
                          ? 'angry'
                          : 'smug';
    F.up = -0.8 * up - 0.3 * (slap < 0 && t1 > 0 ? 1 : 0);
    F.brow = (s > 2.7 && s < 3.02) || (s > 0.5 && s < 0.8) ? 1 : 0;
    F.glow = 0.7 * (1 - go);
    if (lost) empty(s, F);
    void t;
    void calm;
  }
  // Nothing came. He stares down into the slot, and falls over all the same; up again he bends down and looks once more, for a long time, asks the hero with his eyes, and stamps for nothing.
  function empty(s, F) {
    const bow = ease((s - 3.52) / 0.26) * (1 - ease((s - 4.3) / 0.24)),
      ask = span(s, 4.42, 4.86, 0.1),
      shy = beat(s, 5.42, 5.56, 5.7, 5.94);
    P.rx += 0.3 * bow + 0.05 * bow * sin((s - 3.7) * 9) + 0.08 * shy;
    P.y -= 0.16 * bow + 0.12 * shy;
    P.ry += 0.14 * bow * sin((s - 3.6) * 5.2) + 0.14 * ask;
    P.spin += whirl(s, [4.95, 5.3]);
    P.shake = 0;
    F.glow = 0;
    F.up = -1 * max(span(s, 0.14, 0.6, 0.06), bow) - 0.7 * shy;
    F.look = s < 1 ? 0 : s < 3 ? F.look : 0.6 * bow * sin((s - 3.6) * 5.2) + 0.9 * ask;
    F.brow = s < 0.9 || bow > 0.3 || ask > 0.3 ? 1 : 0;
    F.mood =
      s < 0.12
        ? 'bellow'
        : s < 0.86
          ? 'shock'
          : s < 3.4
            ? F.mood
            : s < 4.4
              ? 'sniff'
              : s < 4.8
                ? 'shock'
                : s < 5.42
                  ? 'grit'
                  : 'dazed';
    cue('dud', s > 0.05 && s < 0.4);
    cue('knee', bow > 0.9);
  }

  // The gun kicks. He teeters on his heels, goes over and lies on his round back like a beetle, key ticking, boots in the air, and rocks there for two seconds and is happy.
  // Then a look down along the ribbon; he swings back for it, and the swing puts him on his feet. A round back rolls: where he lies and how high his axle is follow from how far he is tipped.
  // How he goes over: from the shot, or from his own swing when nothing is shot. Then the lazy kicks: [when, boot, how much], each one rocks him.
  const SHOT = [
      [0.3, 0],
      [0.42, -0.24],
      [0.52, -0.3],
    ],
    DUD = [
      [0, 0],
      [0.1, 0.4],
      [0.2, 0.34],
      [0.38, 0.42],
      [0.5, 0.2],
    ],
    KICKS = [
      [1.26, 1, 1],
      [1.67, 0, 0.8],
      [2.04, 1, 0.55],
    ];
  const FLAIL = { x: 0.84, y: 0, z: 1.42, p: -1.1, w: 0.4 };
  function tumble(s, t) {
    const a = keys(s, [
        ...(lost ? DUD : SHOT),
        [0.8, -1.3],
        [1.06, -0.96],
        [1.27, -1.08],
        [1.47, -1.32],
        [1.7, -1.0],
        [1.88, -1.25],
        [2.08, -1.02],
        [2.25, -1.18],
        [2.33, -1.1],
        [2.44, -1.23],
        [2.6, -1.06],
        [2.76, -1.1],
        [2.98, -1.32],
        [3.26, 0.16],
        [3.42, 0],
      ]),
      w = ease(-a / 0.95);
    if (s < 0.3 && !lost) return;
    P.rx += a;
    P.y = mix(P.y, 0.6 - 2 * cos(a), w);
    P.z += (2.05 * a - 2 * sin(a)) * w;
    P.sit = w;
    P.shake *= 1 - w;
    P.rz += 0.035 * sin(s * 5.2) * w;
    const tick_ = 0.1 * w * snap(s, 2.3);
    P.wind += tick_;
    if (lost) P.spin += tick_;
    P.rz -= 0.07 * w * beat(s, 2.3, 2.38, 2.42, 2.64);
    cue('tick', s > 2.3 && s < 2.5);
    // The boots come up one after the other and paddle, slower and slower; on the way home they are down before he is.
    for (const i of [0, 1]) {
      const k = ease((s - 0.5 - 0.07 * i - (lost ? 0.05 : 0)) / 0.26) * (1 - ease((s - 3.0 - 0.05 * i) / 0.22)),
        pad = sin(s * 6 + i * PI) * exp(-max(0, s - 0.9) * 0.55);
      foot(i, FLAIL, k);
      P['fy' + i] += (0.16 + 0.16 * pad) * k;
      P['fp' + i] += 0.16 * pad * k;
    }
    for (const [at, i, much] of KICKS) {
      const u = beat(s, at, at + 0.15, at + 0.2, at + 0.46) * much * w,
        d = i ? 1 : -1;
      P['fy' + i] += 1.15 * u;
      P['fp' + i] -= 0.62 * u;
      P['fz' + i] += 0.3 * u;
      P['fx' + i] += 0.14 * u;
      P['fy' + (1 - i)] -= 0.14 * u;
      P.rz += 0.07 * d * beat(s, at + 0.06, at + 0.24, at + 0.27, at + 0.55) * much * w;
    }
    void t;
  }

  // Second trick: he blows his ribbon like a party whistle. Toot. Toot. The third one comes back.
  function inhale(s, F, grow = 0) {
    const x = clamp01(s / 0.8),
      u = 0.45 * ease(x) + 0.55 * x,
      more = grow * x ** 3,
      dip = grow * ease((s - 0.72) / 0.07);
    P.rx = -0.2 * u;
    P.y += 0.16 * u;
    P.fr = 0.14 * u;
    P.q = mix(IN, 0.35, u);
    P.out = mix(OUT, 3.3, u);
    P.air = u;
    P.up = -1.1 * u;
    P.tight = u;
    P.wind = 0.1 + 0.25 * u;
    P.shake = 0.8 * u + 1.5 * more * (1 - dip);
    P.fr += 0.13 * more - 0.16 * dip;
    P.y += 0.16 * more - 0.2 * dip;
    P.rx -= 0.07 * more - 0.13 * dip;
    P.wind += 0.1 * more;
    feet({ p: 0.24 }, more * (1 - dip));
    F.mood = s < 0.3 ? 'chuckle' : 'grit';
    F.brow = -0.6;
  }
  const toot = (s, a, long, stay) => clamp01((s - a) / 0.12) ** 0.6 * (1 - ease((s - a - stay) / 0.16)) * long;
  // The first is short and cheeky. The second is long and proud, up on his toes, and wobbles at its end.
  function toots(p, F) {
    const s = p;
    inhale(0.8, F);
    const a = toot(s, 0.02, 2.2, 0.12),
      b = toot(s, 0.37, 4.5, 0.36),
      q = a + b,
      k = min(1, q / 4),
      kb = min(1, b / 4.5),
      wob = kb * ease((s - 0.52) / 0.1) * sin((s - 0.5) * 34);
    P.q = 0.35 + q + 0.14 * wob;
    P.out = 3.3 + q * 0.92;
    P.up = mix(-1.1, 0.05, min(1, k * 1.6)) + 0.12 * kb + 0.1 * wob;
    P.rx = mix(-0.2, 0.16, k) - 0.1 * kb;
    P.z = 0.24 * k;
    P.y = mix(P.y, 0.02, k) + 0.36 * kb;
    P.fr = 0.14 - 0.2 * k;
    P.wind = 0.35 * (1 - k);
    P.rz = 0.13 * min(1, a / 2.2) + 0.03 * wob;
    foot(1, { p: -0.2 }, min(1, a / 2.2));
    feet({ p: 0.42 }, kb);
    cue('toot1', s < 0.3);
    cue('toot2', s > 0.37);
    F.mood = k > 0.3 ? (b > a ? 'bellow' : 'chuckle') : 'grit';
    F.brow = -0.6;
    if (lost) {
      const gap = span(s, 0.18, 0.36, 0.05) + span(s, 0.8, 1.04, 0.06);
      if (gap > 0.4) F.mood = 'shock';
      F.up = -0.9 * gap;
      F.brow = mix(-0.6, 1, gap);
      P.rx += 0.12 * gap;
      cue('puff1', s < 0.3);
      cue('puff2', s > 0.37);
    }
  }
  // Now the big one: a breath down to the soles, a glance at the hero ("watch this"), and off it goes. It comes back.
  const GULP = 0.36;
  function slap(t, r, F, calm) {
    const s = r - GULP,
      big = ease(r / 0.26) * (1 - ease(s / 0.06));
    inhale(0.8, F);
    const go = clamp01(s / 0.16) ** 0.7,
      back = ease((s - 0.3) / 0.16),
      hit = s - 0.44,
      o = clamp01(hit / 0.09),
      daze = ease(hit / 0.2) * (1 - ease((s - 1.55) / 0.35)),
      fall = ease((s - 0.62) / 0.4);
    P.up = mix(mix(-1.1, -0.6, big), 1.7, go);
    P.q = 0.35 + 3.6 * go * (1 - back) + 0.75 * back - 0.1 * big;
    P.out = 3.3 + 3.2 * go * (1 - back) + 0.5 * back - 0.2 * big;
    P.air = 1 - fall;
    P.rx = mix(-0.2 - 0.13 * big, 0.06, go) - 0.34 * beat(hit, 0, 0.06, 0.12, 0.6);
    P.y = mix(0.1 + 0.36 * big, -0.05, o);
    feet({ p: 0.4 }, big);
    P.shake = 1 - go;
    P.fr = (0.14 + 0.16 * big) * (1 - o);
    P.q = mix(P.q, 1.7, fall);
    P.out = mix(P.out, 4.4, fall);
    P.zf = mix(1, 1.6, fall);
    limp(s * 1.4, sprawl(s, 0.5, 1.5), F, daze);
    P.dizzy = daze * ease((hit - 0.1) / 0.2);
    const end = ease((s - 1.68) / 0.3);
    P.q = mix(P.q, IN, end);
    P.out = mix(P.out, OUT, end);
    P.zf = mix(P.zf, 1, end);
    P.wind = 0.1 * end + (0.35 + 0.25 * big) * (1 - go);
    P.y += 0.1 * beat(s, 1.84, 1.96, 2.0, 2.14);
    cue('toot3', s > 0 && s < 0.3);
    cue('nose', hit > 0 && hit < 0.5);
    F.mood =
      s < -0.02
        ? r < 0.1
          ? 'chuckle'
          : 'wink'
        : s < 0.2
          ? 'bellow'
          : s < 0.44
            ? 'shock'
            : s < 0.8
              ? 'stun'
              : s < 1.65
                ? 'dazed'
                : s < 1.98
                  ? 'sniff'
                  : 'smug';
    F.up = s < 0.44 && s > 0.15 ? 0.9 : 0;
    if (s < 0) F.brow = 0.8;
    if (lost) {
      const blow = beat(s, 0, 0.1, 0.34, 0.56);
      P.rx += 0.34 * beat(hit, 0, 0.06, 0.12, 0.6) + 0.2 * blow;
      P.y -= 0.1 * blow;
      P.shake += 1.2 * blow;
      P.rz += 0.09 * blow * sin(s * 22);
      F.up = 0;
      if (s >= 0.2 && s < 0.5) F.mood = 'grit';
      cue('puff3', s > 0 && s < 0.5);
    }
    void calm;
    void t;
  }

  // The clamp goes, and with it all of him that was ever tense. Seconds of bliss; then he stamps to wind up nothing.
  function disarmed(t, p, F, calm) {
    const s = p * OFF,
      flow = ease((s - 0.3) / 1.6),
      run = clamp01((s - 0.3) / 1.6),
      gone = ease((s - 1.85) / 0.35);
    P.off = s;
    P.out = mix(OUT, LONG, 0.25 * run + 0.75 * flow);
    P.q = mix(IN, 2.5, ease((s - 0.25) / 0.3));
    P.zf = mix(1, 1.75, ease((s - 0.25) / 0.3));
    P.pile = ease(s / 0.36);
    P.fall = s;
    P.ring = 0.2 * sin((s - 2.3) * 8.5) * exp(-max(0, s - 2.3) * 1.1) * ease((s - 2.1) / 0.3) + 0.07 * G.wave.x;
    P.free = gone;
    P.wind = 0.1 * (1 - ease(s / 0.3));
    P.spin = -4 * (1 - (1 - clamp01((s - 0.3) / 2.5)) ** 2);
    const hit = beat(s, 0, 0.06, 0.12, 0.5),
      bliss = ease((s - 0.6) / 0.5) * (1 - ease((s - 2.5) / 0.3));
    P.rz = 0.16 * hit;
    P.x = -0.15 * hit;
    P.y += 0.1 * hit;
    limp(s * 1.2, sprawl(s, 0.6, 2.42), F, bliss);
    P.sigh = span(s, 0.7, 1.8, 0.2);
    const try_ = ease((s - 2.75) / 0.25),
      sad = ease((s - 4.75) / 0.4);
    P.shake = 0;
    P.rx = mix(P.rx, 0.08, try_);
    [
      [3.1, 1],
      [3.45, 0],
      [3.75, 1],
      [4.45, 0],
    ].forEach(([at, i], n) => {
      stamp(s, at, i, n === 3 ? 1.25 : 1);
      P.spin += 0.125 * snap(s, at);
      cue('empty' + n, s > at && s < at + 0.3);
    });
    const fall = ease((s - 4.72) / 0.34);
    P.spin -= 0.5 * fall;
    const see = span(s, 3.95, 4.24, 0.12),
      look = span(s, 2.2, 2.7, 0.14);
    P.ry = 0.16 * see + 0.12 * beat(s, 4.75, 4.9, 5.1, 5.3);
    const s0 = ease((s - 4.86) / 0.14),
      s1 = ease((s - 5.12) / 0.16);
    step(s, 4.76, 0, { x: 0.14, w: 0.2, z: 0.1 }, 0.13, 0.16);
    step(s, 5.02, 1, { x: 0.12, w: 0.3 }, 0.13, 0.13);
    P.y -= 0.14 * s0 + 0.16 * s1;
    P.rx += 0.07 * s0 + 0.11 * s1;
    P.rz += 0.05 * s0 * (1 - s1);
    cue('step0', s > 4.89 && s < 5);
    cue('step1', s > 5.15 && s < 5.3);
    P.fr = 0.1 * max(bliss, sad);
    F.mood =
      s < 0.3
        ? 'shock'
        : s < 0.75
          ? 'stun'
          : s < 1.7
            ? 'yawn'
            : s < 2.2
              ? 'sleepy'
              : s < 2.8
                ? 'shock'
                : s < 3.8
                  ? 'angry'
                  : s < 4.2
                    ? 'grit'
                    : s < 4.5
                      ? 'rage'
                      : s < 5.1
                        ? 'shock'
                        : 'dazed';
    F.look = 0.95 * see + 0.9 * span(s, 4.7, 5.05, 0.1) + (bliss > 0.3 ? F.look : 0);
    F.up = -0.8 * look - 0.7 * sad;
    F.brow = s > 4.7 || look > 0.3 ? 1 : s > 2.8 ? -0.7 : 0;
    cue('clamp', s < 0.4);
    cue('flop', s > 1.95 && s < 2.4);
    void t;
    void calm;
  }
  // One last curl is left in it. He pulls it up before his eyes like a blanket.
  function surrender(t, p, F, calm) {
    // A start and a look at the hero, then he ducks and the ribbon snaps up behind him. He shivers in short bouts and holds his breath between them; the steel before his face follows a little later.
    const raw = p * SUR,
      late = lost ? 0.36 * max(clamp01(2.6 - lostIn), clamp01(hypot(leftIn[0], leftIn[1]))) : 0,
      s = raw - late * (1 - clamp01((raw - 4.1) / 0.7)),
      start_ = beat(s, 0, 0.05, 0.09, 0.2),
      duck = ease((s - 0.1) / 0.18),
      up = keys(s, [
        [0.15, 0],
        [0.34, 1],
      ]),
      over = beat(s, 0.24, 0.35, 0.36, 0.52),
      peek = span(s, 1.4, 2.05, 0.18),
      bout = (span(s, 0.5, 0.88, 0.08) + 0.7 * span(s, 1.06, 1.3, 0.08) + 0.8 * span(s, 2.2, 2.55, 0.08)) * calm,
      sh = (x) => sin(x * TAU * 10) * bout;
    // Down to his eyes, and there it waits while he looks over it. Then the steel sinks by its own weight, faster and faster, and knocks once.
    const peep = ease((s - 2.62) / 0.22),
      sink = clamp01((s - 3.14) / 0.36) ** 1.9,
      open = clamp01((s - 3.4) / 0.24) ** 1.5,
      knock = 0.07 * hop(clamp01((s - 3.64) / 0.2)),
      low = ease((s - 3.08) / 0.6),
      weak = beat(s, 4.0, 4.2, 4.24, 4.52) + 0.35 * beat(s, 4.24, 4.32, 4.34, 4.5),
      breath = beat(s, 3.86, 4.22, 4.3, 4.78),
      hide = up * (open < 1 ? 1 : 0);
    P.off = 99;
    P.out = LONG;
    P.q = 2.5;
    P.zf = 1.75;
    P.pile = 1;
    P.free = 1;
    P.wind = 0.012 * sin(s * 7);
    P.shake = 0;
    P.raise = max(hide, knock, 0.085 * weak);
    P.drop = 1.5 * peek + 1.62 * peep * (1 - peek) + 1.7 * sink - 0.2 * over;
    P.melt = s < 3.64 ? open : 0;
    P.tip = 0.66 * peek;
    P.ring = 0.05 * weak;
    P.shiver = 0.022 * sh(s - 0.04) + 0.03 * sin(s * 40) * over;
    P.y += 0.12 * start_;
    P.z = -0.3 * start_;
    P.y = mix(P.y, -0.3, duck) + 0.17 * low + 0.06 * peek + 0.04 * peep * (1 - low) + 0.12 * breath;
    P.rx = -0.17 * start_ + mix(P.rx, 0.18, duck) - 0.11 * low - 0.1 * breath;
    P.rz = 0.024 * sh(s) - 0.09 * peek;
    P.x = 0.1 * peek;
    feet({ p: -0.2 }, start_);
    step(s, 0.12, 0, { x: -0.14, w: -0.22 }, 0.1, 0.1, 0);
    step(s, 0.2, 1, { x: -0.14, w: -0.22 }, 0.1, 0.1, 0);
    P.ry = 0.07 * peek;
    F.mood =
      up < 0.5 ? 'shock' : hide > 0.6 && peek < 0.4 && peep < 0.4 ? 'blink' : s > 4.38 && s < 4.5 ? 'blink' : 'shock';
    F.brow = 1;
    F.k = 1;
    F.look = peek > 0.4 ? 0.7 * sin((s - 1.4) * 8) : 0;
    F.up = 0.3 * peep * (1 - low) - 0.8 * span(s, 3.3, 3.92, 0.2) + 0.45 * ease((s - 3.9) / 0.14);
    P.sad = ease((s - 2.7) / 0.15);
    cue('lie', s > 3.64 && s < 3.8);
    // Straight after the blow the spring is still on its way out: the rest of it goes in one gush while he stares down at it, and only then he hides.
    if (late > 0) {
      const g = clamp01(raw / (late + 0.06)),
        stare = 1 - ease((raw - late) / 0.1),
        home = 1 - ease(g);
      for (let i = 0; i < 3; i++) left_[i] = leftIn[i] * home;
      if (g < 1) {
        P.out = OUT;
        P.q = IN;
        P.zf = 1;
        spill(mix(min(lostIn, 2.7), 2.7, g));
        P.fall += 2 * g * g;
      }
      F.up -= 0.9 * stare;
      P.rx += 0.13 * stare * ease(raw / 0.12);
      P.sigh = stare;
      P.shake = 0.8 * stare;
      cue('flop', g > 0.8 && g < 1);
    }
  }
  // Mended, and careful. Two small clicks, a big one that slips away from him. He is frightened, sets his feet, holds his breath. Then the last one, with all of him.
  // Seconds: the clicks; where the thrust begins; when the cart goes off by itself.
  const CL = [1.05, 1.42, 1.9, 3.36],
    POP = 3.36,
    FREE = 3.5,
    BITE = [
      [0.94, 0],
      [1.1, 0.16],
      [1.25, 0.11],
      [1.4, 0.11],
      [1.5, 0.29],
      [1.64, 0.23],
      [1.86, 0.23],
      [2.0, 0.62],
      [2.14, 0.6],
      [2.24, 0],
      [3.34, 0],
      [3.66, 2],
    ];
  function helps(t, p, F, calm) {
    const s = p * HELPS,
      on = ease((s - 0.62) / 0.26),
      back = ease((s - 4.2) / 0.6),
      drop_ = ease((s - 3.84) / 0.09),
      c = clamp01(keys(s, BITE)),
      slip = beat(s, 2.13, 2.23, 2.27, 2.55),
      dip = beat(s, 3.16, 3.27, 3.33, 3.4),
      thrust = ease((s - 3.34) / 0.13),
      hold = on * (1 - drop_),
      puff = span(s, 3.98, 4.6, 0.2),
      breath = span(s, 2.72, 3.4, 0.2);
    let click = 0,
      n = 0;
    CL.forEach((at) => {
      click += snap(s, at) / 4;
      if (s > at) n++;
    });
    const brace = ease((s - 2.5) / 0.3) * (1 - thrust);
    // The steel stays on the cart for as long as it pushes, whatever his body does.
    P.cart = 1;
    P.cu = s;
    P.hold = ease((s - 0.72) / 0.2) * (1 - ease((s - 4.0) / 0.5));
    P.want = MUD + c * PUSH - TOUCH;
    const k = max(0.3 * c, thrust) * (1 - back);
    P.q = IN + 0.4 * on * (1 - back) + 2.2 * k;
    P.out = OUT + 0.5 * on * (1 - back) + 2.4 * k;
    P.zf = mix(1, 1.8, ease((s - 3.84) / 0.12) * (1 - back));
    P.wind = 0.1 + 0.125 * 4 * (on - click) * (1 - back);
    P.shake = 0.22 + (0.3 + 0.9 * c) * hold * (1 - slip) + 0.9 * breath * (s < 3.3 ? 1 : 0);
    // Further over with every click; at the slip he falls after it with a jolt, at the thrust all of him goes.
    const lean = keys(s, [
      [0.62, 0],
      [0.9, 0.1],
      [1.05, 0.12],
      [1.12, 0.2],
      [1.4, 0.18],
      [1.48, 0.27],
      [1.86, 0.25],
      [1.96, 0.36],
      [2.12, 0.35],
      [2.22, 0.1],
      [2.34, -0.1],
      [2.7, -0.02],
      [3.12, 0.1],
      [3.27, -0.04],
      [3.34, -0.04],
      [3.45, 0.38],
      [3.84, 0.36],
      [3.94, -0.05],
    ]);
    P.rx = lean - 0.1 * puff;
    P.z = 1.15 * lean + 0.24 * thrust * (1 - drop_) + 0.05 * on * (1 - drop_);
    P.y =
      0.05 +
      0.3 * hold * (1 - slip) -
      0.34 * dip -
      0.16 * brace +
      0.04 * breath * (1 - dip) -
      0.14 * beat(s, 3.86, 3.95, 3.98, 4.2) -
      0.16 * puff;
    P.fr = 0.14 * breath + 0.1 * thrust * (1 - drop_) - 0.06 * puff;
    P.rz = 0.03 * sin(s * 10) * hold * calm + 0.07 * slip;
    // On his toes for the clicks, flat on his heels at the slip, one boot forward and one back for the last.
    const toe = on * (1 - ease((s - 2.12) / 0.08));
    foot(0, { p: 0.4 }, toe);
    foot(1, { p: 0.4 }, toe);
    step(s, 2.62, 1, { z: 0.42, x: 0.04, w: 0.05 }, 0.14, 0.24, 0.6);
    step(s, 2.9, 0, { z: -0.3, x: 0.06, w: 0.15 }, 0.14, 0.24, 0.6);
    foot(0, { p: 0.62 }, thrust * (1 - drop_));
    foot(1, { p: 0.16 }, thrust * (1 - drop_));
    step(s, 4.62, 0, { z: 0, x: -0.1, w: -0.1 }, 0.14, 0.18, 0.7);
    step(s, 4.9, 1, { z: 0, x: -0.1, w: -0.1 }, 0.14, 0.18, 0.7);
    P.sigh = puff;
    const go = s > FREE ? (s - FREE) / RIDE : s < FREE + RIDE - HELPS ? (s + HELPS - FREE) / RIDE : -1,
      look = go >= 0.12 && go < 1 ? sin(((go - 0.12) / 0.88) * PI) : 0;
    F.look = 0.8 * look;
    P.ry = 0.26 * look;
    P.y += 0.06 * abs(sin(t * 9)) * (s > 5.1 && s < 5.9 ? 1 : 0) * calm;
    P.y += 0.14 * beat(s, 0.12, 0.2, 0.24, 0.42);
    P.rx += 0.13 * beat(s, 0.26, 0.44, 0.6, 0.8);
    F.up = -0.6 * hold * (1 - breath) - 0.7 * span(s, 0.3, 0.7, 0.1);
    F.mood =
      s < 0.12
        ? 'haha'
        : s < 0.56
          ? 'shock'
          : s < 0.86
            ? 'sniff'
            : s < 2.1
              ? CL.some((at) => s > at && s < at + 0.12)
                ? 'stun'
                : 'grit'
              : s < 2.72
                ? 'shock'
                : s < 3.32
                  ? 'grit'
                  : s < 3.5
                    ? 'rage'
                    : s < 3.9
                      ? 'manic'
                      : s < 4.7
                        ? 'yawn'
                        : s < 5.0
                          ? 'smug'
                          : 'haha';
    F.brow = s > 2.1 && s < 2.72 ? 1 : hold > 0.3 ? 0.7 : 0;
    cue('free', s > 3.46 && s < 3.7);
    cue('mud', s > 0.12 && s < 0.5);
    cue('slip', s > 2.2 && s < 2.4);
    cue('heels', s > 3.92 && s < 4.1);
    CL.forEach((at, i) => cue('tug' + i, s > at && s < at + 0.12));
  }
  // One: a coil jumps out. Nobody saw that; back in it goes, with the boot. Two: how far can he wind himself before he gets scared? Four clicks.
  function fidget(t, p, F, calm) {
    const s = p * 8;
    if (s > 0.4 && s < 3.9) {
      // It pops out: he freezes on his toes, leans over to look at it, checks left and right for witnesses, and gulps it down so hard that he lands on his heels.
      const pop = snap(s, 0.75),
        inn = ease((s - 2.86) / 0.09),
        o = pop * (1 - inn),
        toe = ease((s - 0.75) / 0.08) * (1 - ease((s - 2.84) / 0.06)),
        bow = ease((s - 1.12) / 0.5) * (1 - ease((s - 2.02) / 0.22)),
        left = span(s, 2.06, 2.36, 0.1),
        right = span(s, 2.4, 2.7, 0.1),
        load = beat(s, 2.66, 2.8, 2.83, 2.9),
        jerk = beat(s, 2.86, 2.95, 3.06, 3.42),
        wob = exp(-(s - 0.75) * 2) * sin((s - 0.75) * 19) * (s > 0.75 ? 1 : 0),
        vain = span(s, 3.4, 3.85, 0.12);
      const swell = ease((s - 0.42) / 0.3) * (1 - ease((s - 0.75) / 0.05));
      P.q = IN + 1.45 * o + 0.3 * wob * o - 0.2 * jerk + 0.22 * swell;
      P.y -= 0.1 * swell;
      P.out = OUT + 1.5 * o;
      P.zf = 1 + 0.75 * o;
      P.h = 0.2 * hop(clamp01((s - 0.75) / 0.24));
      P.wind = 0.1 - 0.05 * o;
      P.shake = 0.25 + 0.9 * swell + 0.6 * toe * (1 - bow) * (s < 1.2 ? 1 : 0.3);
      P.y += 0.32 * toe - 0.16 * load + 0.04 * jerk;
      feet({ p: 0.4, x: -0.16, w: -0.16 }, toe);
      P.rx += 0.3 * bow + 0.12 * load - 0.32 * jerk;
      P.z += 0.26 * bow - 0.24 * jerk;
      feet({ p: -0.3 }, jerk);
      P.ry = 0.34 * (left - right) + 0.16 * vain * sin((s - 3.4) * 9);
      P.rz += 0.06 * (right - left);
      F.mood =
        s < 0.75
          ? 'smug'
          : s < 1.2
            ? 'shock'
            : s < 2.0
              ? 'sniff'
              : s < 2.66
                ? 'shock'
                : s < 2.88
                  ? 'grit'
                  : s < 3.3
                    ? 'stun'
                    : 'smug';
      F.look = 0.95 * (left - right) + 0.9 * vain * sin((s - 3.4) * 9);
      F.up = -0.9 * bow + 0.4 * vain;
      F.brow = s > 0.75 && s < 2.66 ? 1 : 0;
      cue('sproing', s > 0.75 && s < 1);
      cue('gulp', s > 2.9 && s < 3.2);
    } else if (s >= 3.9 && s < 7.9) {
      const u = s - 4;
      let c = 0;
      [0.4, 0.95, 1.45, 1.85].forEach((at, i) => {
        stamp(u, at, i % 2, 0.85);
        c += snap(u, at) / 4;
      });
      const fear = ease((u - 1.95) / 0.12),
        let_ = ease((u - 2.75) / 0.9),
        k = c * (1 - let_);
      P.wind = 0.1 + 0.5 * k;
      P.shake = 0.2 + 1.7 * k * (0.4 + 0.6 * fear);
      P.tight = k;
      P.q = mix(IN, 0.42, k);
      P.out = mix(OUT, 3.4, k);
      const toe = fear * (1 - let_);
      P.y += 0.24 * toe - 0.05 * c - 0.14 * span(u, 3.0, 3.6, 0.2);
      P.rx -= 0.1 * toe - 0.1 * span(u, 3, 3.6, 0.2);
      feet({ x: -0.26, w: -0.2 }, k);
      feet({ p: 0.3 }, toe);
      P.sigh = span(u, 2.85, 3.5, 0.2);
      F.mood =
        u < 0.4 ? 'smug' : u < 1.5 ? 'chuckle' : u < 1.95 ? 'manic' : u < 2.75 ? 'shock' : u < 3.55 ? 'yawn' : 'smug';
      F.look = 0.95 * (span(u, 0.55, 0.9, 0.1) + span(u, 2.15, 2.55, 0.1));
      F.brow = fear * (1 - let_);
      if (lost) P.spin = whirl(u, [0.4, 0.95, 1.45, 1.85]);
      void calm;
    }
  }

  // ---- numbers into joints
  const v = V(),
    w = V(),
    u = V(),
    q1 = new T.Quaternion(),
    eu = new T.Euler(),
    UP = V(0, 1, 0),
    rest = Object.fromEntries(Object.keys(J).map((n) => [n, [J[n].position.clone(), J[n].quaternion.clone()]])),
    keyRot = J.key.rotation.clone(),
    slot = V(),
    EDGE = [
      [-SOLE[0], SOLE[1]],
      [SOLE[0], SOLE[1]],
      [SOLE[0], SOLE[2]],
      [-SOLE[0], SOLE[2]],
      [0.52, SOLE[3]],
      [-0.52, SOLE[3]],
    ],
    RIDGE = SLOT[1] - AXLE[1],
    HIPS = [HIP[1] - AXLE[1], 0.52],
    TOPS = [
      [0.52, 0.72, 0.29],
      [0.52, 0.9, 0.15],
      [0.52, 0.9, -0.15],
      [0.52, 0.72, -0.29],
      [0.55, 0.56, 0.34],
      [0.5, 0.56, 0.5],
      [0.55, 0.56, -0.66],
      [0.6, 0.36, 0.8],
      [0.5, 0.36, 1.04],
    ].flatMap(([x, y, z]) => [V(x, y, z), V(-x, y, z)]),
    M1 = new T.Matrix4(),
    CORNERS = [-1.72, 1.72].flatMap((x) => [V(x, -2.03, 2.0), V(x, -2.03, 1.0)]);
  const LEGS = [
      ['L', 1, 1],
      ['R', -1, 0],
    ],
    sunk = [0, 0];
  const PIECES = [
      ['body', [-0.6, 0, -2.6], [-1.3, 0.55, 0], 1.2],
      ['front', [1.7, 0, 3.4], [-PI / 2, 0.32, 0], 2.6],
      ['window', [-4.6, 0, 0.6], [0, 0, -PI / 2], 2.4],
      ['key', [4.4, 0, -0.6], [0, 0.9, 0], 3.4],
      ['clamp', [4.2, 0, 3.2], [-PI / 2, 1, 0], 3.2],
      ['bootL', [3.9, 0, 1.4], [0, 0.7, 0], 1.6],
      ['bootR', [-3.4, 0, 3.0], [0, 0.4, PI / 2], 2],
      ['legL', [2.7, 0, -2.6], [PI / 2, 0.6, 0], 2.4],
      ['legR', [-4.6, 0, -1.8], [PI / 2, -1.1, 0], 2.6],
    ],
    HOMES = PIECES.map((x) => V(...x[1])),
    flying = new Set(PIECES.map((x) => x[0]));
  const o = {
    out: 0,
    q: 0,
    wind: 0,
    zf: 1,
    air: 0,
    up: 0,
    wave: [0, 0],
    hump: [0, 0],
    pile: 0,
    fall: 9,
    ring: 0,
    free: 0,
    raise: 0,
    drop: 0,
    melt: 0,
    tip: 0,
    shiver: 0,
    tight: 0,
    wild: 0,
    at: [0, 0, 0, 1, 0, 1],
  };
  function apply() {
    const t = P.t,
      sh = P.shake * P.calm,
      buzz = (a, k) => k * sh * sin(t * a);
    for (const n of ['front', 'window', 'clamp', 'arbor', 'key', 'cart', 'axleA', 'axleB']) {
      J[n].position.copy(rest[n][0]);
      J[n].quaternion.copy(rest[n][1]);
    }
    J.all.position.set(0, 0, 0);
    J.all.rotation.set(0, P.turn, 0);
    const B = J.body;
    B.quaternion.setFromEuler(
      eu.set(P.rx + G.rx.x + buzz(83, 0.006), P.ry + buzz(59, 0.004), P.rz + G.rz.x + buzz(71, 0.009), 'YXZ'),
    );
    B.position
      .set(0, AXLE[1] - HIP[1], 0)
      .applyQuaternion(B.quaternion)
      .add(v.set(P.x + buzz(97, 0.012), HIP[1] + LIFT + min(P.y + G.y.x, 0.5) + P.h + buzz(89, 0.008), P.z));
    let low = 9;
    for (const c of CORNERS) low = min(low, v.copy(c).applyQuaternion(B.quaternion).y);
    v.set(1, 0, 0).applyQuaternion(B.quaternion);
    low = min(low, -2.05 * Math.sqrt(max(0, 1 - v.y * v.y)) - 1.7 * abs(v.y)) + B.position.y;
    if (low < 0.03) B.position.y += 0.03 - low;
    B.updateMatrix();
    J.front.position.z += P.fr + G.fr.x + buzz(103, 0.006);
    for (const [n, s, i] of LEGS) {
      const f = J['boot' + n],
        g = (k) => P['f' + k + i],
        pt = g('p');
      f.quaternion.setFromEuler(eu.set(pt, s * g('w'), 0, 'YXZ'));
      let y = 9;
      for (const [x, z] of EDGE) y = min(y, v.set(x, 0, z).applyQuaternion(f.quaternion).y);
      const tip = (pt > 0 ? SOLE[3] : SOLE[1]) * (1 - cos(pt));
      sunk[i] = y;
      f.position.set(s * (HIP[0] + g('x')), g('y') + P.h - y * (1 - ease(g('y') / 0.9) * (1 - P.sit)), g('z') + tip);
    }
    // He sits down ON his boots: nothing of them ever goes up into the housing.
    for (let k = 0; k < 2; k++) {
      let deep = 0;
      M1.copy(B.matrix).invert();
      for (const [n] of LEGS) {
        const f = J['boot' + n];
        for (const c of TOPS) {
          v.copy(c).applyQuaternion(f.quaternion).add(f.position).applyMatrix4(M1);
          const under =
            abs(v.z) < 0.64 && abs(abs(v.x) - HIP[0]) < 0.58
              ? -2.23
              : v.z < 2.1 && v.z > -1.2 && abs(v.x) < 1.76
                ? -2.06
                : 9;
          deep = max(deep, v.y - under);
        }
      }
      if (deep <= 0) break;
      if (P.sit > 0) for (const [n] of LEGS) J['boot' + n].position.z += deep * P.sit;
      B.position.y += deep * (1 - P.sit);
      B.updateMatrix();
    } // on his back the boots give way, not he
    for (const [n, s, i] of LEGS) {
      const f = J['boot' + n],
        leg = J['leg' + n],
        y = sunk[i];
      // Block and rod always point from the ankle to the hip. Out of rod, the boot comes along.
      const top = u.set(s * HIP[0], HIPS[0], 0).applyMatrix4(B.matrix),
        a = w.set(0, ANKLE, 0).applyQuaternion(f.quaternion).add(f.position);
      v.subVectors(top, a);
      let far_ = v.length();
      if (far_ > REACH) {
        v.multiplyScalar((far_ - REACH) / far_);
        f.position.add(v);
        a.add(v);
        v.subVectors(top, a);
        far_ = REACH;
      }
      const least = 0.2 - 2 * P.sit;
      if (v.y < least) {
        f.position.y = max(-y, f.position.y - (least - v.y));
        a.copy(w.set(0, ANKLE, 0).applyQuaternion(f.quaternion).add(f.position));
        v.subVectors(top, a);
        far_ = v.length();
      }
      leg.position.copy(a);
      leg.quaternion.setFromUnitVectors(UP, v.normalize());
      J['rod' + n].position.set(0, far_, 0);
      J['rod' + n].quaternion.identity();
    }
    // The ribbon, and with it key and arbor.
    slot.set(0, RIDGE, SLOT[2] + P.fr + G.fr.x);
    const boom = P.die > 0,
      D = P.die;
    Object.assign(o, {
      out: far(P.out),
      q: max(0.25, P.q + (P.free || P.pile ? 0 : G.q.x)),
      wind: P.wind,
      zf: P.zf,
      air: P.air,
      up: P.up,
      pile: P.pile,
      fall: P.fall,
      ring: P.ring,
      free: P.free,
      raise: P.raise,
      drop: P.drop,
      melt: P.melt,
      tip: P.tip,
      shiver: P.shiver,
      tight: P.tight,
      wild: boom && !lost ? ease(D / 0.16) : 0,
    });
    o.left = lost ? left_ : null;
    o.wave[0] = P.wa;
    o.wave[1] = P.wp;
    o.hump[0] = P.ha;
    o.hump[1] = P.hz;
    if (boom) {
      const k = clamp01(D / 1.35),
        h = D < 0.62 ? 2.4 * hop(D / 0.62) : D < 0.95 ? 0.55 * hop((D - 0.62) / 0.33) : 0,
        sq = 1 - 0.3 * exp(-(D - 0.62) * 5) * cos((D - 0.62) * 21) * ease((D - 0.62) / 0.05);
      o.at[0] = mix(0, -1.5, k);
      o.at[3] = 1.7;
      o.at[1] = 1.72 * sq + h;
      o.at[2] = mix(0, 0.9, 1 - (1 - k) ** 2);
      o.at[4] = 1.4 - 5.2 * (1 - (1 - k) ** 2);
      o.at[5] = sq;
    }
    // Key and arbor turn by exactly the turns that are left inside.
    const yaw = P.ry * (1 - P.free);
    if (P.hold > 0) meet(yaw);
    R.lay(o, B.matrix, slot, yaw);
    R.draw();
    const turn = TAU * (loose(far(P.out)) + P.wind + P.spin) + G.key.x;
    J.key.rotation.set(keyRot.x, keyRot.y, keyRot.z + turn);
    J.arbor.rotation.set(turn, 0, 0);
    if (P.off >= 0) drop(P.off);
    ride();
    if (boom) burst(D);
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
    live.sigh = P.sigh;
  }
  // Pushing: so much ribbon that the front of the roll stands exactly at the cart. Shot: its middle flies where the clock says, whatever the body does.
  function meet(yaw) {
    const goal = P.want,
      was_ = o.q;
    let a = 0.3,
      b = min(7.9, o.out - 0.5);
    for (let i = 0; i < 10; i++) {
      o.q = (a + b) / 2;
      const r = R.lay(o, J.body.matrix, slot, yaw);
      if (r.roll.z + (P.cart ? r.r : 0) < goal) a = o.q;
      else b = o.q;
    }
    o.q = mix(was_, o.q, P.hold);
  }
  // The clamp flies off to his left and stays there.
  const cAt = V(4.3, 0, 2.6),
    c0 = V(),
    cq = new T.Quaternion(),
    lieC = Q(-PI / 2, 0, 0.7),
    axC = V(0.4, 0.8, -0.5).normalize(),
    alone = new Set();
  function drop(s) {
    if (s <= 0) return;
    where(me.root, J.clamp, c0, cq);
    const k = toss(v, c0, cAt, 0.6, 1.5, s);
    q1.setFromAxisAngle(axC, (1 - k) * TAU * 2);
    hulls.place('clamp', v, cq.slerp(lieC, min(1, k * 1.2)).premultiply(q1), alone);
  }
  const bv = V(),
    bq = new T.Quaternion(),
    p0 = PIECES.map(() => [V(), new T.Quaternion()]);
  function burst(s) {
    PIECES.forEach(([n], i) => where(me.root, J[n], ...p0[i]));
    PIECES.forEach(([n, , turn, tall], i) => {
      const [at, tq] = p0[i],
        k = toss(bv, at, HOMES[i], 0.62 + (i % 4) * 0.09, tall, s);
      bq.setFromAxisAngle(w.set(sin(i * 2.4 + 1), 0.3, cos(i * 2.4)).normalize(), (1 - k) * TAU * (i > 1 ? 1 : 0));
      hulls.place(n, bv, tq.slerp(QY(...turn), k).premultiply(bq), flying);
    });
  }
  // The little cart: stuck, pushed, free, once round for joy, and into the mud again.
  // It leaves in the line of the push, turns right round and comes back into the hole from the side.
  const MUD = 5.55,
    TOUCH = 1.03,
    PUSH = 1.0,
    RIDE = 2.8,
    loop = new T.CatmullRomCurve3(
      [
        [0, MUD + PUSH],
        [0.1, 6.8],
        [0.5, 6.92],
        [1.25, 6.82],
        [2.1, 6.4],
        [2.55, 5.65],
        [2.0, 4.85],
        [0.95, 4.95],
        [0, MUD],
      ].map(([x, z]) => V(x, 0, z)),
      false,
      'centripetal',
    ),
    LEN = loop.getLength(),
    ROLLS = (Math.round((LEN + PUSH) / 0.36 / TAU) * TAU) / (LEN + PUSH); // whole turns: the wheels end as they began
  // How high a wheel stands: on the floor in the hole, over its soft rim, on the floor again.
  const rim = (x, z) => {
    const r = hypot(x / 1.18, z - MUD);
    return 0.17 * max(0, 1 - abs(r - 1.0) / 0.3);
  };
  function ride() {
    const on = !!P.cart;
    for (const m of me.cart) m.visible = on;
    if (!on) return;
    const s = P.cu;
    me.cart[3].position.set(0, 0, MUD);
    let yaw = 0,
      roll = 0,
      dist = 0,
      jump = 0,
      tip = 0;
    const g = s > FREE ? (s - FREE) / RIDE : s < FREE + RIDE - HELPS ? (s + HELPS - FREE) / RIDE : -1;
    // Off with the speed of the push, slower and slower, a turn on the last bit.
    if (g >= 0) {
      const d = 1 - (1 - min(1, g)) ** 1.7;
      loop.getPointAt(d, u);
      loop.getTangentAt(d, v);
      yaw = atan2(v.x, v.z);
      if (d > 0.35 && yaw < 0.5) yaw += TAU;
      if (d > 0.8) yaw = mix(yaw, TAU, ease((d - 0.8) / 0.2));
      dist = LEN * d + PUSH;
      roll = -0.09 * sin(d * PI) * ease((d - 0.1) / 0.1);
      jump = 0.3 * hop(clamp01((g * RIDE) / 0.26));
      tip = 0.16 * (1 - ease((g * RIDE) / 0.2));
    } else {
      const old = P.hold < 1 ? 0 : clamp01((P.want - MUD + TOUCH) / PUSH);
      u.set(0, 0, MUD + PUSH * old);
      dist = PUSH * old;
      tip = 0.16 * ease(old / 0.5);
    }
    const nose = rim(u.x + sin(yaw) * 0.5, u.z + cos(yaw) * 0.5),
      tail = rim(u.x - sin(yaw) * 0.5, u.z - cos(yaw) * 0.5),
      stuck = max(0, 1 - hypot(u.x, u.z - MUD) / 0.5) * (g > 0 && g < 0.5 ? 0 : 1),
      more = 0.13 * stuck * (1 - tip / 0.16) - tip,
      tilt = -(nose - tail) + more;
    J.cart.position.set(u.x, 0.36 + (nose + tail) / 2 + 0.5 * abs(sin(more)) + 0.7 * abs(sin(roll)) + jump, u.z);
    J.cart.rotation.set(tilt, yaw, roll, 'YXZ');
    for (const n of ['axleA', 'axleB']) J[n].rotation.set(dist * ROLLS, 0, 0);
  }

  const KEEP = new Set([
    't',
    'calm',
    'off',
    'cart',
    'cu',
    'die',
    'spin',
    'free',
    'pile',
    'fall',
    'wp',
    'hz',
    'want',
    'hold',
    'sad',
    'melt',
  ]);
  // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows (gravitydrop/seam.js): first the weight, a moment later boots and hands (names that end in a figure).
  let downed = false;
  const LIMB = /\d$/,
    seam = makeSeam(me, 'body>rod*>leg*>boot*');
  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      id = k + (s.extra?.act ?? '') + (s.mode ?? '') + ((s.move ?? 0) > 0.5 ? 'walk' : ''),
      act_ = k === 'act' ? s.extra?.act : '';
    const gone = !!J.clamp.userData.off;
    if (!gone) {
      age = -1;
      left_.fill(0);
    } else if (age < 0) age = 0;
    else age += max(0, min(0.25, t - ageT));
    lost = gone;
    ageT = t;
    if (act_ === 'surrender' && id !== wasK) {
      lostIn = lost ? age : 99;
      for (let i = 0; i < 3; i++) leftIn[i] = left_[i];
    }
    aim(s);
    if (id !== wasK || t < wasT) {
      downed = seam.next(s, wasK, wasT);
      from =
        k !== 'strike' &&
        (downed || k !== 'ouch') &&
        !(k === 'recover' && s.mode !== 'toot') &&
        t >= wasT &&
        t - wasT < 0.12 &&
        !old.die &&
        ((lost && act_ !== 'disarmed') || old.free === P.free) &&
        old.cart === P.cart
          ? old
          : null;
      start = t;
      if (k === 'act' && s.extra?.act === 'surrender' && !downed) from = null;
    }
    wasK = id;
    wasT = t;
    const left = from ? (downed ? seam.k(t) : 1 - ease((t - start) / (k === 'die' ? 0.09 : 0.2))) : 0,
      lag = from && downed ? seam.lag(t) : left;
    if (left > 0) {
      for (const n in P)
        if (typeof P[n] === 'number' && !KEEP.has(n)) P[n] = mix(P[n], from[n] ?? P[n], LIMB.test(n) ? lag : left);
      for (const i of [0, 1])
        if (
          abs(from['fx' + i] - P['fx' + i]) + abs(from['fw' + i] - P['fw' + i]) + abs(from['fz' + i] - P['fz' + i]) >
          0.02
        )
          P['fy' + i] += 0.12 * hop(left);
    }
    seam.free();
    if (lost && act_ !== 'surrender' && act_ !== 'disarmed' && act_ !== 'helps') bare();
    apply();
    seam.mend(S.time ?? 0);
  }

  // A small sad mouth: the open one of 'shock' upside down and pressed flat. The kit writes an outline only when it changes, so the last one read is kept.
  let raw = [],
    mine = [],
    sad = 0;
  function mouth(dt) {
    const f = me.face?.uniforms,
      L = f?.uP?.value;
    if (!L) return;
    const n = f.uL.value[2].y,
      A = 68;
    sad += (P.sad - sad) * (1 - exp(-dt * 25));
    if (abs(P.sad - sad) < 0.01) sad = P.sad;
    if (raw.length !== n || mine.some((y, i) => y !== L[A + i].y))
      raw = Array.from({ length: n }, (_, i) => L[A + i].y);
    const lo = min(...raw),
      hi = max(...raw),
      mid = (lo + hi) / 2;
    mine = raw.map((y, i) => (L[A + i].y = mix(y, mid - 0.5 * (y - mid), sad)));
    if (n && sad) {
      f.uB.value[2].y = lo;
      f.uB.value[2].w = hi;
    }
  }

  // ---- time passes
  const seenCues = {},
    was = V(),
    vel = V(),
    acc = V(),
    top = V(),
    rootWas = V(),
    turned = new T.Quaternion();
  let seen = 0;
  const dust = (fx, joint, at, n = 5, r = 0.24, speed = 1.6) => fx?.emit('puff', { on: joint, at, n, r, speed });
  function happen(name, fx) {
    const i = name.startsWith('stamp') ? +name[5] : 0,
      side = i ? 'bootL' : 'bootR';
    if (name.startsWith('stamp')) {
      dust(fx, J[side], [0, 0.05, 0.3], 5, 0.2, 1.9);
      G.key.v += 3;
      G.q.v += 1.6;
      G.fr.v += 0.8;
      if (P.k === 'wind') fx?.emit('slam', { on: J[side], at: [0, 0.03, 0.2], r: 0.7, cracks: false, star: false });
    } else if (name.startsWith('step')) dust(fx, J[name[4] === '1' ? 'bootL' : 'bootR'], [0, 0.05, 0.4], 2, 0.16, 1);
    else if (name === 'twang') {
      fx?.emit('sparks', { on: J.front, at: [0, -1.7, 1], dir: [0, 0.3, 1], n: 16, speed: 6 });
      fx?.emit('slash', {
        on: J.body,
        at: [3, 0, 0],
        axis: [1, 0, 0],
        dir: [0, 0.4, -1],
        r: 0.55,
        sweep: -3,
        wide: 0.07,
        life: 0.25,
        color: 'cream',
      });
      dust(fx, J.all, [0, 0.05, 2.4], 9, 0.3, 2.6);
      G.fr.v += 2;
      G.key.v -= 9;
    } else if (name === 'dud') {
      dust(fx, J.all, [0, 0.05, 1.5], 5, 0.22, 1.8);
      G.key.v -= 9;
      G.fr.v += 1.6;
    } else if (name === 'tick') {
      G.key.v += 3;
      G.rz.v -= 0.3;
    } else if (name.startsWith('puff')) {
      fx?.emit('puff', {
        on: J.front,
        kind: 'steam',
        at: [0, -1.65, 1.0],
        dir: [0, 0.35, 1],
        n: name[4] === '3' ? 4 : 3,
        r: 0.15,
        speed: 1.5,
      });
      G.fr.v += 0.8;
      G.key.v -= 5;
    } else if (name === 'reach') {
      const e = R.info.roll;
      fx?.emit('slam', { on: J.all, at: [e.x, 0.03, e.z], r: 1.0, cracks: false });
      dust(fx, J.all, [e.x, 0.05, e.z + 0.2], 8, 0.28, 2.4);
      G.rx.v += 0.6;
    } else if (name === 'thud') {
      fx?.emit('slam', { on: J.all, at: [0, 0.03, -2.4], r: 1.3, cracks: false });
      dust(fx, J.all, [0, 0.05, -2.6], 10, 0.3, 2.4);
      G.key.v -= 8;
      G.fr.v += 1.6;
    } else if (name === 'back') {
      dust(fx, J.bootL, [0, 0.05, 0.3], 5, 0.22, 1.9);
      dust(fx, J.bootR, [0, 0.05, 0.3], 5, 0.22, 1.9);
      G.key.v += 6;
      G.fr.v -= 1.2;
    } else if (name.startsWith('knock'))
      dust(fx, J.all, [R.info.roll.x, 0.05, R.info.roll.z], name[5] === '1' ? 6 : 3, 0.2, 1.8);
    else if (name.startsWith('tooth')) {
      G.key.v -= 5;
      G.fr.v += 0.6;
    } else if (name.startsWith('jerk')) {
      G.key.v -= 6;
      G.fr.v += 1;
      dust(fx, J.all, [0, 0.05, 0.6], 3, 0.18, 1.6);
      fx?.emit('sparks', { on: J.front, at: [0, 0.4 * (+name[4] - 1), 0.1], dir: [0, 0.4, 1], n: 5, speed: 4 });
    } else if (name === 'lie') {
      dust(fx, J.all, [0, 0.05, 3], 4, 0.2, 1.2);
      G.wave.v += 1;
    } else if (name === 'slip') {
      fx?.emit('oil', { on: J.ground, at: [0, 0.35, MUD], n: 8, dir: [0, 1, -0.3], size: 0.09 });
      G.key.v -= 9;
      G.fr.v += 1;
    } else if (name === 'heels') {
      dust(fx, J.all, [0, 0.05, 0.2], 6, 0.2, 1.8);
      G.key.v += 4;
    } else if (name === 'slap' || name === 'nose') {
      fx?.emit('clink', { on: J.front, at: name === 'nose' ? [0, 0.7, 1.2] : [0, -1.2, 1.2], r: 0.8 });
      G.rx.v -= 1.2;
      G.key.v += 6;
      G.q.v -= 3;
    } else if (name.startsWith('toot')) {
      fx?.emit('puff', { on: J.front, kind: 'steam', at: [0, -1.6, 1.2], dir: [0, 0.2, 1], n: 6, r: 0.22, speed: 3 });
      G.fr.v += 1.2;
      G.key.v -= 6;
    } else if (name === 'clamp') {
      fx?.emit('sparks', { on: J.front, at: [1.3, -1.7, 1], dir: [1, 0.6, 0.6], n: 16, speed: 5 });
      fx?.emit('clink', { on: J.front, at: [1.3, -1.7, 1.1], r: 0.8 });
      G.rz.v += 1.2;
    } else if (name === 'flop') {
      dust(fx, J.all, [0, 0.05, 3.2], 8, 0.28, 2);
      G.wave.v += 5;
    } else if (name.startsWith('empty')) {
      G.key.v += 7;
      G.wave.v += 2.4;
    } else if (name === 'gulp') {
      fx?.emit('clink', { on: J.front, at: [0, -1.7, 1.1], r: 0.6 });
      dust(fx, J.all, [0, 0.05, -0.8], 5, 0.2, 1.4);
      G.key.v += 9;
    } else if (name.startsWith('tug')) {
      fx?.emit('oil', { on: J.ground, at: [0, 0.35, MUD - 1], n: 3, dir: [0, 1, -0.5], size: 0.07 });
      G.key.v += 4;
    } else if (name === 'sproing') {
      fx?.emit('sparks', { on: J.front, at: [0, -1.7, 1], dir: [0, 0.6, 1], n: 6, speed: 3 });
      G.key.v -= 5;
    } else if (name === 'mud' || name === 'free')
      fx?.emit('oil', {
        on: J.ground,
        at: [0, 0.35, MUD + (name === 'mud' ? 0 : 0.9)],
        n: 10,
        dir: [0, 1, name === 'mud' ? -0.4 : 0.5],
        size: 0.1,
      });
    else if (name === 'boom')
      fx?.emit('blast', { on: J.all, at: [0, 3, 0], r: 1.8, colors: ['red', 'yellow', 'blue', 'steel'] });
    else if (name.startsWith('ha')) dust(fx, J.all, [name[2] === '1' ? 1 : -1, 0.05, 0.4], 2, 0.16, 1);
  }
  // The heap stays where it fell. If it lies in his way, his first step shoves it aside.
  let yawWas = 0;
  function leave(at, dt) {
    const a = me.root.rotation.y,
      dx = rootWas.x - at.x,
      dz = rootWas.z - at.z,
      [x, z, q] = left_,
      m = S.move ?? 0;
    let X = x * cos(yawWas) + z * sin(yawWas),
      Z = z * cos(yawWas) - x * sin(yawWas);
    if (seen) {
      X += dx;
      Z += dz;
    }
    left_[0] = X * cos(a) - Z * sin(a);
    left_[1] = Z * cos(a) + X * sin(a);
    left_[2] = q + yawWas - a;
    if (S.phase === 'act') return;
    if (hypot(dx, dz) < 1e-4) left_[1] -= SPEED * m * dt;
    if (m > 0.05) {
      const c = cos(left_[2]),
        s = sin(left_[2]);
      let near = 9;
      for (let d = 1.4; d < 7.2; d += 0.8) if (abs(left_[1] + d * c) < 3) near = min(near, abs(left_[0] + d * s));
      if (near < 3.2) left_[0] += min(3.2 - near, 13 * dt) * (left_[0] + 4 * s < 0 ? -1 : 1);
    }
  }
  function tick(dt, camera) {
    void camera;
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        k = P.calm;
      v.copy(me.root.position).divideScalar(size);
      if (seen) {
        const dx = v.x - rootWas.x,
          dz = v.z - rootWas.z,
          go = hypot(dx, dz);
        if (go > 1e-4 && go < 2) way += dx * sin(me.root.rotation.y) + dz * cos(me.root.rotation.y);
        else way += SPEED * (S.move ?? 0) * dt;
      }
      if (lost && P.free === 1) leave(v, dt);
      rootWas.copy(v);
      yawWas = me.root.rotation.y;
      J.body.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.body.matrixWorld).divideScalar(size);
      J.body.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0);
      if (seen && !P.die && top.distanceTo(was) < 40 * dt + 0.3) {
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
      run(G.y, dt, P.y);
      run(G.rx, dt, P.rx, -a.z * 0.04);
      run(G.rz, dt, P.rz, a.x * 0.04);
      run(G.fr, dt, 0, -a.z * 0.05);
      run(G.key, dt, 0, a.y * 0.12);
      run(G.q, dt, 0, -a.y * 0.16 - a.z * 0.08);
      run(G.wave, dt, 0);
      if (P.die > 0) P.on.boom = true;
      for (const n in P.on)
        if (!seenCues[n]) {
          seenCues[n] = true;
          happen(n, me.fx);
        }
      for (const n in seenCues) if (!P.on[n]) delete seenCues[n];
      const b = floor(((S.time ?? 0) + 1.3) / 3.4);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink?.();
      }
      seam.free();
      apply();
      seam.mend(S.time ?? 0);
    }
    me.face?.tick?.(dt);
    mouth(dt);
  }
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 1.6 * z * power;
      G.rz.v -= 1.6 * x * power;
      G.y.v -= 1.4 * power;
      G.q.v += 3 * power;
      G.key.v += 5 * x * power;
      G.fr.v -= 1.2 * power;
    },
  };
}
