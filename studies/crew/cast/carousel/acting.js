// How the carousel moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// Solved, not faked: the buckets rise exactly as far as the turning throws them out, chains always hang from where the roof is, boots stand where they stand,
// mittens find what they hold, and what the roof loses in weight it wins in speed.
import * as T from 'three';
import { ease, clamp01, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { weld } from '../../kit/weld.js';
import { clock } from '../../kit/stuff.js';
import { springOf as spring, run } from '../../kit/springs.js';
import { reach, where, toss, Floor } from '../../kit/acting/floor.js';
import { HIPS, HIP, ANKLE, ROOF, RIM, RING, SPOT, UPPER, FORE, HAND, CUP } from './model.js';
const { exp, hypot, floor, round, atan } = Math,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z)),
  TAU = 2 * PI,
  QUART = PI / 2;
export const CARD = {
  name: 'Carousel',
  line: 'He gives the best party in town. Nobody was invited, because nobody asked for one.',
  weapon: 'Turns his merry-go-round of a hat until the buckets fly, and then lets them go, one by one',
  tool: 'With the last bucket gone the roof spins him sick. While he sits there holding his mouth, knock the brass lever on his neck: the whole roof lifts off.',
  helps: 'Turns lunch round very slowly, a bucket for everybody. At last somebody came',
  size: [2.8, 2.9, 14],
};
const act = (what, time) => [['act', time, { extra: { act: what } }]],
  WIND = 3.4,
  STRIKE = 1.5,
  RECOVER = 5.6,
  T0 = WIND,
  LET = [0.15, 0.5, 0.85, 1.2].map((x) => WIND + x),
  LAST = LET[3],
  ORDER = [2, 3, 0, 1];
export const REEL = {
  'Grand opening!': [
    ['notice', 0.4],
    ['wind', WIND],
    ['strike', STRIKE],
    ['recover', RECOVER],
  ],
  'May I have this dance': [
    ['notice', 0.3],
    ['wind', 0.9, { mode: 'waltz' }],
    ['strike', 1.1, { mode: 'waltz' }],
    ['recover', 3.2, { mode: 'waltz' }],
  ],
  Walk: [['idle', 2.8, { move: 1 }]],
  Fidget: [['idle', 8, { calm: true }]],
  Laugh: [['laugh', 1.9]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.6]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: act('disarmed', 5.6),
  Surrender: act('surrender', 4.6),
  Helps: act('helps', 6.4),
  'Knocked out': [['die', 2.2]],
};
const SPEED = 1.25 / SCALE,
  STRIDE = 1.7,
  TILT = -0.2;
// A speed over time, added up once and stretched to whole turns.
const wheel = (speed, end, turns) => {
  const l = [0],
    h = 1 / 240;
  for (let i = 0; i < end * 240; i++) l.push(l[i] + speed(i * h) * h);
  const n = (turns * TAU) / l[l.length - 1];
  return {
    k: n,
    at: (s) => {
      const i = clamp01(s / end) * (l.length - 1),
        a = floor(i);
      return mix(l[a], l[min(l.length - 1, a + 1)], i - a) * n;
    },
  };
};
const STOP = LAST + 2.05,
  roofSpeed = (s) =>
    5.4 * ease((s - 1.7) / 1.5) * (1 - ease((s - LAST) / 0.25)) +
    15 * ease((s - LAST) / 0.25) * (1 - ease((s - LAST - 0.75) / 1.3)),
  bodySpeed = (s) => ease((s - LAST - 0.22) / 0.4) * (1 - ease((s - LAST - 1.0) / 1.05)),
  ROOFW = wheel(roofSpeed, STOP, 5),
  BODYW = wheel(bodySpeed, STOP, 2);
// How far out a bucket flies at a given speed.
const LEN = 3 * RING + 0.6,
  lift = (w) => {
    let a = 0;
    const q = (w * w) / 22.8;
    for (let i = 0; i < 9; i++) a = mix(a, atan(q * (RIM + LEN * sin(a))), 0.7);
    return a;
  };
// Arms: a place for the mitten (left; the right is its mirror) and where the elbow goes.
const HOST = [2.75, 3.0, 1.25, 0.6, -0.8, -0.5],
  WELCOME = [3.4, 4.0, 0.8, 0.4, -1, -0.3],
  SINK = [2.15, 1.6, 0.5, 0.8, 0.1, -0.8],
  BELLY = [1.0, 1.5, 1.75, 1, -0.2, 0],
  RIMUP = [2.55, 4.75, 0.7, 1, -0.4, -0.2],
  MOUTH = [0.62, 2.05, 1.95, 1, -0.4, 0.1],
  HOLD = [0.98, 2.4, 2.1, 1, -0.6, 0],
  OUT = [3.5, 3.2, 0.1, 0, -0.6, -1],
  CHEEK = [1.85, 2.9, 1.1, 1, -0.6, -0.3],
  HIGHF = [2.6, 4.4, 1.0, 0.6, -0.8, 0],
  WAIST = [1.2, 2.3, 2.2, 1, -0.3, 0.2],
  BACK = [2.6, 2.2, -1.1, 1, 0.2, -0.4];

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    floorOf = new Floor(me),
    live = (me.live = { dizzy: 0, smoke: 0 }),
    F0 = { mood: 'smug', look: 0, up: 0, brow: 0, glow: 0, k: 1 },
    ARM = ['x', 'y', 'z', 'ox', 'oy', 'oz'];
  const fresh = () => {
    const o = {
      ax: 0,
      ay: 0,
      az: 0,
      turn: 0,
      x: 0,
      y: 0,
      z: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      cx: TILT,
      cz: 0,
      cy: 0,
      spin: 0,
      w: 0,
      slack: 0,
      shake: 0,
      dizzy: 0,
      smoke: 0,
      lost: 0,
      gone: 0,
      hold: 0,
      bx: 0,
      by: 0,
      bz: 0,
      helps: 0,
      u: 0,
      die: 0,
      away: 0,
      sit: 0,
      s: 0,
      fy0: 0,
      fy1: 0,
      fz0: 0,
      fz1: 0,
      fx0: 0,
      fx1: 0,
      fp0: 0,
      fp1: 0,
    };
    for (const i of [0, 1])
      ARM.forEach((n, j) => {
        o[n + i] = HOST[j];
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
    winks = 0;
  const G = {
    rx: spring(15, 0.13, 0.12, 0.14),
    rz: spring(15, 0.13, 0.12, 0.14),
    y: spring(20, 0.17, 0.1, 0.16),
    cx: spring(17, 0.1, 0.05, 0.2),
    cz: spring(17, 0.1, 0.05, 0.2),
    cy: spring(26, 0.14, 0, 0.2),
    key: spring(20, 0.1, 0, 0.6),
    h: [0, 1].map(() => [0, 1, 2].map(() => spring(17, 0.17, 0.08, 0.3))),
    out: [0, 1, 2, 3].map((i) => spring(5.4 + 0.2 * i, 0.07, 0.3, 0.7)),
    side: [0, 1, 2, 3].map((i) => spring(5.6 - 0.15 * i, 0.07, 0, 0.7)),
  };
  const put = (i, h, k = 1) => {
      k = clamp01(k);
      if (k > 0)
        ARM.forEach((n, j) => {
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
    },
    tock = (t, every) => {
      const n = floor(t / every),
        u = t / every - n;
      return QUART * (n + ease((u - 0.72) / 0.14) + 0.06 * beat(u, 0.84, 0.88, 0.89, 1));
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
    // The smile a little too big, arms wide: welcome, welcome! Then, slowly, the arms sink.
    P = fresh();
    extra = extra ?? NONE;
    const F = { ...F0 },
      calm = reduce ? 0.35 : 1,
      b = sin(t * 2.1);
    P.y = 0.025 * b;
    P.rz = 0.02 * sin(t * 1.05);
    P.spin = tock(t, 1.6);
    const wait = ease(sin(t * 0.7 + 0.9) * 3 - 0.6);
    both(SINK, 0.75 * wait * (extra.calm ? 0 : 1));
    for (const i of [0, 1]) move(i, 0, 0.07 * sin(t * 2.1 - 0.5 + i * 0.4));
    F.mood = wait > 0.5 ? 'smug' : 'chuckle';
    if (m > 0.01) waltz(m, F, calm);
    const f = feel(t, k, p, { extra, reduce }, 12);
    if (f.mood && k !== 'idle') {
      F.mood = f.mood;
      F.look = f.look;
    }
    if (k !== 'idle') {
      P.rz = 0;
      both(HOST);
    }
    if (k === 'wind') mode === 'waltz' ? ask(t, p * 0.9, F, calm) : show(t, p * WIND, F, calm);
    else if (k === 'strike') mode === 'waltz' ? dance(t, p, F, calm) : show(t, WIND + p * STRIKE, F, calm);
    else if (k === 'recover')
      mode === 'waltz' ? bonk(t, p * 3.2, F, calm) : show(t, WIND + STRIKE + p * RECOVER, F, calm);
    else if (k === 'laugh') {
      both(BELLY);
      P.y = 0.09 * f.ha - 0.04;
      P.rx = -0.16 * f.back;
      P.rz = 0.6 * f.roll;
      P.cx = TILT - 0.12 * f.ha * f.back;
      P.cy = 0.06 * f.ha;
      P.cz = -0.5 * f.roll;
    } else if (k === 'notice') {
      const u = beat(p, 0.02, 0.2, 0.5, 0.95);
      P.y = 0.12 * u;
      P.rx = -0.07 * u;
      both(WELCOME, u);
      P.cy = 0.1 * u;
    } else if (k === 'gasp') {
      const u = beat(p, 0, 0.14, 0.55, 1);
      P.y = 0.14 * u;
      P.rx = -0.08 * u;
      both(CHEEK, u);
      P.cy = 0.55 * beat(p, 0.02, 0.16, 0.18, 0.4);
      P.cx = TILT - 0.1 * u;
      F.brow = u;
    }
    // He holds on to his hat with both hands, and still it turns.
    else if (k === 'panic') {
      const on = ease(p / 0.08) * (1 - ease((p - 0.9) / 0.1)),
        a = t * 13,
        s = sin(a),
        c = cos(a);
      both(RIMUP, on);
      P.cx = mix(TILT, 0.1 * c - 0.1, on);
      P.cz = 0.12 * s * on;
      for (const i of [0, 1]) {
        move(i, 0, (i ? 0.25 : -0.25) * s * on);
        P['fy' + i] = 0.26 * max(0, i ? s : -s) * on;
      }
      P.spin = -t * 5 * on;
      P.w = 2.4 * on;
      P.turn = 0.35 * sin(t * 5) * on * calm;
      P.rz = 0.07 * s * on;
      P.x = 0.07 * s * on;
      F.look = sin(t * 5) * on;
      F.brow = 1;
    } else if (k === 'ouch') {
      const hit = beat(p, -0.02, 0.06, 0.24, 1),
        a = extra.from || 0;
      P.rx = -0.2 * hit * cos(a);
      P.rz = 0.2 * hit * sin(a);
      P.az = -0.3 * hit * cos(a);
      P.ax = -0.3 * hit * sin(a);
      both(OUT, 0.6 * hit);
      P.cx = TILT + 0.3 * hit;
      P.spin = 0.5 * hit;
    } else if (k === 'stun') {
      const w = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.14));
      reel(t, w, F);
      F.mood = p < 0.3 ? 'stun' : 'dazed';
    } else if (k === 'act') (({ disarmed, surrender, helps })[extra.act] ?? nod)(t, p, F, calm);
    else if (k === 'die') {
      const on = ease(p / 0.28);
      P.die = p;
      P.spin = -p * 14 * on;
      P.w = 5 * on;
      P.shake = 1.5 * on;
      P.smoke = on;
      both(RIMUP, on);
      P.y = 0.1 * on;
      P.turn = p * 4 * on;
      F.mood = p < 0.3 ? 'shock' : 'ko';
      F.brow = 1;
      F.glow = on;
    } else if (k === 'sleep') {
      P.rx = 0.12 + 0.03 * sin(t * 1.6);
      both(BELLY, 0.9);
      P.cx = 0.2;
      P.spin = 0;
      F.mood = 'sleepy';
    } else if (k === 'idle' && extra.calm) fidget(t, F, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    P.F = F;
    P.t = t;
    P.calm = calm;
    P.k = k;
  }
  const nod = (t, p) => {
    P.rx = 0.12 * hop(p);
  };
  // His hat wobbles like a plate on a stick, he goes after it with his whole body.
  function reel(t, w, F) {
    const s = sin(t * 3.6),
      c = cos(t * 3.6);
    P.dizzy = w;
    P.x = 0.12 * s * w;
    P.rx += 0.08 * c * w;
    P.rz += 0.09 * s * w;
    P.cx = mix(P.cx, 0.26 * cos(t * 3.6 - 1), w);
    P.cz += 0.26 * -sin(t * 3.6 - 1) * w;
    both(OUT, 0.8 * w);
    move(0, 0, 0.4 * s * w);
    move(1, 0, -0.4 * s * w);
    F.look = s * w;
  }
  // One long, two short, with a partner made of air.
  function waltz(m, F, calm) {
    const c = way / STRIDE;
    for (const i of [0, 1]) {
      const u = (((c + i * 0.5) % 1) + 1) % 1;
      P['fz' + i] = STRIDE * (u < 0.5 ? 0.25 - u : mix(-0.25, 0.25, ease((u - 0.5) * 2))) * m;
      P['fy' + i] = 0.28 * hop(clamp01((u - 0.5) * 2)) * m;
      P['fp' + i] = u > 0.5 ? -0.2 * sin((u - 0.5) * 2 * TAU) * m : 0;
    }
    const s = sin(c * TAU),
      a = cos(c * TAU),
      b3 = c * 1.5,
      one = b3 - floor(b3);
    P.x = 0.12 * s * m;
    P.rz = mix(P.rz, 0.1 * s * calm, m);
    P.ry = 0.1 * sin(c * PI) * m;
    P.y += (0.12 * (ease(one / 0.4) - ease((one - 0.7) / 0.3)) - 0.06) * m;
    put(0, WAIST, m);
    put(1, HIGHF, m);
    P.cz = -0.07 * s * m;
    F.mood = 'smug';
    F.look = 0.5 * m;
    F.up = 0.4 * m;
    P.spin = mix(P.spin, P.spin, m);
  }

  // Tell: a grand welcome; he looks for the guests; nobody. Load: well then! Round it goes, and the buckets climb. Strike: one, two, three, four.
  // Surprise: the roof is suddenly light, runs much too fast and takes him along. Then he is sick.
  const gulpAt = (s) => -beat(s, STOP + 1.2, STOP + 1.32, STOP + 1.4, STOP + 1.7),
    LIE = [V(3.6, 0, 6.0), V(-3.9, 0, 5.6), V(0.4, 0, 7.0), V(-5.6, 0, 3.2)],
    relAt = ORDER.map((_, k) => {
      const n = ORDER.indexOf(k),
        w = roofSpeed(LET[n]) * ROOFW.k,
        a = SPOT[k] + ROOFW.at(LET[n]),
        o = lift(w),
        r = RIM + LEN * sin(o);
      return V(r * sin(a), ROOF[1] - 0.1 - LEN * cos(o) + 0.6, r * cos(a));
    });
  function show(t, s, F, calm) {
    const wel = ease(s / 0.25) * (1 - ease((s - 1.0) / 0.35)),
      lookL = span(s, 0.45, 0.8, 0.1),
      lookR = span(s, 0.85, 1.2, 0.1),
      droop = span(s, 1.1, 1.62, 0.2),
      go = ease((s - 1.62) / 0.25),
      after = s - LAST,
      drag = ease((after - 0.15) / 0.25) * (1 - ease((after - 1.7) / 0.35)),
      sick = ease((s - STOP + 0.15) / 0.45) * (1 - ease((s - STOP - 2.35) / 0.35)),
      clapT = STOP + 2.6,
      call = span(s, clapT - 0.1, clapT + 0.5, 0.12),
      done = ease((s - clapT - 0.75) / 0.3);
    P.s = s;
    P.away = 1;
    P.spin = ROOFW.at(s);
    P.w = after < 0.1 ? roofSpeed(s) * ROOFW.k : 0;
    P.turn = BODYW.at(s);
    both(WELCOME, wel);
    P.ry = 0.45 * lookL - 0.22 * lookR + 0.2 * droop;
    both(SINK, droop);
    P.rx = -0.06 * wel + 0.08 * droop;
    P.y += 0.08 * wel - 0.06 * droop;
    if (s < 1) P.cy = 0.08 * wel;
    if (go > 0 && after < 0.2) {
      const u = ease((s - 1.7) / 1.5),
        a = P.spin;
      both(OUT, go * 0.9);
      P.x = 0.07 * u * sin(a);
      P.z = 0.07 * u * cos(a);
      P.rx = 0.05 * u * cos(a);
      P.rz = -0.05 * u * sin(a);
      P.cx = mix(TILT, -0.05, u);
      P.shake = 0.5 * u;
      P.fx0 = P.fx1 = 0.22 * go;
    }
    for (const at of LET) {
      const j = beat(s, at - 0.02, at + 0.03, at + 0.05, at + 0.24);
      P.rx -= 0.08 * j;
      P.y += 0.05 * j;
    }
    if (after > 0) {
      P.fx0 = P.fx1 = 0.22 * (1 - drag);
      const a = t * 19;
      both(OUT, drag);
      for (const i of [0, 1]) {
        move(i, 0, 0.55 * drag + 0.2 * sin(a + i * 2) * drag, 0);
        P['fy' + i] = (0.35 + 0.2 * sin(a + i * PI)) * drag;
        P['fz' + i] = 0.35 * sin(a * 0.8 + i * PI) * drag;
        P['fp' + i] = 0.4 * drag;
      }
      P.ay = 0.3 * drag;
      P.rx = -0.06 * drag;
      P.rz = 0.12 * sin(P.turn * 2) * drag;
      P.cx = mix(TILT, 0.0, max(drag, sick));
      P.cy = 0.14 * drag;
    }
    if (sick > 0) {
      const g = sin(s * 4.6);
      P.dizzy = sick;
      P.rx = 0.34 * sick + 0.05 * g * sick;
      P.sit = sick;
      P.rz = 0.09 * cos(s * 2.3) * sick;
      P.z = -0.3 * sick;
      P.y = -0.7 * sick + 0.05 * gulpAt(s);
      P.cx = (-0.36 + 0.12 * g) * sick;
      P.cz = 0.12 * cos(s * 4.6) * sick;
      put(1, [0.75, 2.42, 1.95, 1, -0.1, 0.1], sick);
      put(0, [1.15, 2.32, 1.75, 1, 0.1, 0], sick);
      move(0, 0, 0.06 * g * sick);
      const gulp = beat(s, STOP + 1.2, STOP + 1.32, STOP + 1.4, STOP + 1.7);
      P.rx += 0.16 * gulp;
      both([0.8, 2.4, 1.95, 1, -0.1, 0], gulp * 0.7);
      for (const i of [0, 1]) {
        P['fx' + i] = 0.35 * sick;
        P['fz' + i] = 1.5 * sick;
        P['fp' + i] = mix(P['fp' + i], -0.5, sick);
      }
    }
    if (call > 0) {
      put(1, HIGHF, call);
      P.rx -= 0.05 * call;
    }
    both(HOST, done);
    F.mood =
      s < 0.45
        ? 'haha'
        : s < 1.1
          ? 'chuckle'
          : s < 1.6
            ? 'sleepy'
            : s < 2.1
              ? 'angry'
              : s < WIND
                ? 'manic'
                : after < 0.1
                  ? 'bellow'
                  : after < 0.45
                    ? 'haha'
                    : after < 1.95
                      ? 'shock'
                      : s < STOP + 1.15
                        ? 'dazed'
                        : s < STOP + 1.7
                          ? 'shock'
                          : s < STOP + 2.4
                            ? 'dazed'
                            : 'smug';
    F.look = 0.8 * lookL - 0.8 * lookR;
    F.brow = after > 0.45 && after < 1.95 ? 1 : 0;
    F.up = -0.3 * droop;
  }

  // Second trick: he asks you to dance. Three turns across the floor with the buckets flying. He stops; his hat does not, and every bucket comes by to say good evening.
  function ask(t, s, F, calm) {
    const bow = span(s, 0.02, 0.5, 0.18),
      up = ease((s - 0.5) / 0.25);
    P.rx = 0.38 * bow;
    P.cx = TILT + 0.1 * bow;
    put(1, OUT, bow);
    put(0, BELLY, bow);
    P.spin = 0;
    put(0, WAIST, up);
    put(1, HIGHF, up);
    P.turn = 0.5 * up;
    P.y -= 0.12 * up;
    P.shake = 0.3 * up;
    F.mood = s < 0.5 ? 'wink' : 'manic';
  }
  const FAR = 2.5;
  function dance(t, p, F, calm) {
    const u = ease(p / 0.96),
      k = ease(p / 0.15),
      q = u * 3;
    put(0, WAIST);
    put(1, HIGHF);
    P.az = FAR * u;
    P.ax = 0.9 * sin(u * TAU) * calm;
    P.turn = 0.5 + (-3 * TAU - 0.5) * u;
    P.spin = -u * 1.5 * PI;
    P.w = 4.6 * k;
    P.cx = mix(TILT, 0, k);
    for (const i of [0, 1]) {
      P['fy' + i] = 0.34 * max(0, (i ? 1 : -1) * sin(q * TAU));
      P['fp' + i] = 0.2 * k;
    }
    P.y = 0.12 * abs(sin(q * PI)) - 0.08;
    {
      const end = hop(clamp01((p - 0.66) / 0.33));
      P.y += 0.4 * end;
      for (const i of [0, 1]) {
        P['fy' + i] = max(P['fy' + i], 0.62 * end);
        P['fp' + i] *= 1 - end;
      }
    }
    P.rz = 0.14 * k * calm * (1 - ease((p - 0.85) / 0.15));
    F.mood = p < 0.5 ? 'haha' : 'manic';
    F.look = -0.5;
  }
  function bonk(t, s, F, calm) {
    const at = [0.34, 0.74, 1.18, 1.68],
      hs = (s - 2.3) / 0.8,
      home = ease(hs),
      wh = clamp01(s / 1.9);
    P.az = FAR * (1 - home);
    P.turn = 0;
    P.spin = -1.5 * PI - TAU * (1 - (1 - wh) ** 1.7) * 1.0;
    P.w = 4.6 * (1 - ease(s / 0.35)) + 1.6 * (1 - ease((s - 1.4) / 0.6));
    P.cx = mix(0, 0.12, ease(s / 0.3)) * (1 - ease((s - 1.9) / 0.4)) + TILT * ease((s - 1.9) / 0.4);
    both(WELCOME, 1 - ease((s - 0.3) / 0.1));
    both(SINK, ease((s - 0.3) / 0.1) * (1 - ease((s - 2.0) / 0.3)));
    let hit = 0,
      side = 0;
    at.forEach((a, i) => {
      const h = beat(s, a, a + 0.04, a + 0.07, a + 0.34);
      hit += h;
      side += h * (i % 2 ? 1 : 1);
    });
    P.rx = -0.2 * hit;
    P.ry = 0.35 * side;
    P.z = -0.12 * hit;
    P.y = -0.05 * hit;
    const catch_ = span(s, 1.95, 2.35, 0.12);
    both(RIMUP, catch_);
    const a = clamp01((hs - 0.08) / 0.3),
      b = clamp01((hs - 0.36) / 0.32),
      c = clamp01((hs - 0.66) / 0.3),
      body = 1 - home;
    P.fy0 = 0.26 * (hop(a) + hop(c));
    P.fy1 = 0.26 * hop(b);
    P.fz0 = FAR * (1 - 0.6 * ease(a) - 0.4 * ease(c) - body);
    P.fz1 = FAR * (1 - ease(b) - body);
    F.mood =
      s < 0.32 ? 'haha' : hit > 0.15 ? 'stun' : s < 1.95 ? (s > 1.3 ? 'grit' : 'dazed') : s < 2.4 ? 'angry' : 'smug';
    F.brow = 0;
  }

  // The lever is gone. The roof lifts off, floats down and stands beside him on its own four buckets: a party without him. He takes one bucket and offers it to everybody.
  const FAIR = V(-4.6, 0, 1.0),
    SAT = 0.66;
  function disarmed(t, p, F, calm) {
    const s = p * 5.6;
    P.lost = 1;
    P.gone = s - 0.2;
    P.w = 0;
    P.spin = 0;
    const wave = span(s, 0.45, 1.15, 0.16),
      pat = span(s, 1.5, 2.15, 0.16),
      take = ease((s - 2.35) / 0.22),
      got = ease((s - 2.55) / 0.35),
      o1 = span(s, 3.1, 3.65, 0.16),
      o2 = span(s, 3.75, 4.3, 0.16),
      sad = ease((s - 4.5) / 0.5);
    both(OUT, 0.8 * (1 - ease((s - 0.4) / 0.2)) * ease(s / 0.1));
    put(0, [2.6, 4.7, 0.5, 1, -0.4, 0], wave);
    put(1, CHEEK, wave);
    both([0.7, 5.0, 0.1, 1, 0.3, -0.2], pat);
    for (const i of [0, 1]) move(i, 0, 0.16 * abs(sin(s * 13 + i * 1.6)) * pat);
    P.hold = got;
    both(HOLD, take);
    P.by = -0.35 * got;
    const z = 0.35 * max(o1, o2);
    P.ry = 0.5 * o1 - 0.5 * o2 - 0.35 * wave;
    P.bz = z;
    for (const i of [0, 1]) move(i, 0, -0.35 * got, z);
    {
      const sigh = sin((s - 4.7) * 6.6) * sad;
      P.y += 0.07 * sigh;
      P.by += 0.12 * sigh;
      for (const i of [0, 1]) move(i, 0, 0.12 * sigh);
    }
    P.rx = 0.12 * max(o1, o2) + 0.14 * sad;
    P.y -= 0.08 * sad;
    P.by -= 0.3 * sad;
    for (const i of [0, 1]) move(i, 0, -0.3 * sad);
    P.rz = 0.05 * sin(s * 5) * max(o1, o2);
    F.mood = s < 1.2 ? 'shock' : s < 2.2 ? 'chatter' : s < 2.9 ? 'sniff' : s < 4.45 ? 'chuckle' : 'blink';
    F.brow = s < 1.4 || s > 4.4 ? 1 : 0;
    F.look = -0.8 * wave + 0.6 * o1 - 0.6 * o2;
    F.up = s < 1.2 ? 0.7 : pat > 0.3 ? 0.9 : -0.7 * sad;
  }
  // The last bucket before his eyes. It sinks a little; he looks left and right. Then he puts it down between you and him.
  function surrender(t, p, F, calm) {
    P.lost = 1;
    P.gone = 99;
    P.w = 0;
    P.spin = 0;
    const bare = !!J.collar.userData.off /* in a fight the bucket has gone with the roof: a mitten before each eye */,
      s = p * 4.6,
      up = ease(s / 0.24),
      peek = span(s, 1.48, 2.2, 0.17),
      down = ease((s - 2.75) / 0.9),
      back = ease((s - 3.75) / 0.4),
      bout = (beat(s, 0.24, 0.3, 0.68, 0.8) + beat(s, 0.94, 1.0, 1.34, 1.46) + beat(s, 2.26, 2.32, 2.58, 2.72)) * calm,
      hide = up * (1 - peek) * (1 - down);
    P.hold = 1;
    const by = mix(mix(-0.65, 1.02 - 1.01 * peek + 0.035 * sin((t - 0.04) * 62) * bout, up), -2.0, down),
      bz = mix(-0.05 * up, 0.9, down),
      rx = 0.05 * up + 0.17 * hide + 0.54 * down * (1 - back);
    P.by = by;
    P.bz = bz;
    both(HOLD);
    for (const i of [0, 1]) move(i, (bare ? -0.4 : -0.05) * hide, max(by, -1.05), bz - 0.28 * hide);
    P.rz = 0.022 * sin(t * 62) * bout;
    P.rx = rx;
    P.y = -0.14 * up - 0.02 * down * (1 - back);
    P.s = s;
    both(SINK, back);
    P.away = back > 0 || down >= 1 ? 2 : 0;
    F.mood = s < 0.25 ? 'shock' : s < 1.5 || (s > 2.2 && s < 2.75) || s > 4.4 ? 'blink' : 'shock';
    F.brow = 1;
    F.k = 0.9;
    F.look = peek * sin((s - 1.5) * 9);
    F.up = 0.2 * peek - 0.5 * down * (1 - back);
  }
  // Later: lunch, and he is the motor. The right mitten takes a chain and shoves, the left one stops the next; an apple hops out. Help yourself!
  function helps(t, p, F, calm) {
    const n = min(3, floor(clamp01(p) * 4)),
      v = (clamp01(p) * 4 - n) * 1.6,
      side = n % 2 ? -1 : 1,
      grab = span(v, 0.02, 0.66, 0.14),
      back = beat(v, 0.04, 0.24, 0.32, 0.46),
      push = ease((v - 0.32) / 0.24) * (1 - ease((v - 0.7) / 0.25)),
      stop = span(v, 0.72, 1.14, 0.12),
      jolt = beat(v, 0.98, 1.03, 1.06, 1.2),
      show = span(v, 1.12, 1.58, 0.13);
    P.helps = 1;
    P.u = clamp01(p);
    P.spin = QUART * (n - 0.06 * back + ease((v - 0.32) / 0.72));
    P.w = 1.5 * hop(clamp01((v - 0.34) / 0.7));
    P.cx = mix(TILT, -0.06, 0.6);
    P.cz = 0.05 * back - 0.05 * jolt;
    put(0, [2.35, 4.5, 1.0, 1, -0.4, -0.2], grab);
    move(0, 0.12 * back - 0.75 * push * grab, 0, (-0.35 * back + 0.75 * push) * grab);
    put(1, [2.1, 4.45, 1.45, 1, -0.4, 0], stop);
    move(1, 0.2 * jolt, 0, -0.15 * jolt);
    put(side > 0 ? 1 : 0, [2.6, 2.5, 1.9, 0.6, -0.8, 0], show);
    P.ry = -0.1 * back + 0.24 * push + 0.12 * jolt + 0.2 * side * show;
    P.rz = 0.09 * back - 0.08 * push - 0.05 * jolt;
    P.rx = 0.06 * back + 0.08 * push + 0.12 * show;
    P.y += -0.12 * back + 0.07 * push + 0.05 * show;
    P['fp1'] = -0.18 * push;
    void t;
    void calm;
    F.mood = v < 0.32 ? 'grit' : v < 1.1 ? 'chuckle' : n === 3 ? 'wink' : n === 1 ? 'haha' : 'chuckle';
    F.look = 0.8 * side * show - 0.7 * grab;
    F.up = 0.7 * grab - 0.3 * show;
  }

  // One: he lifts his hat to somebody. It comes down askew and the buckets clatter. Two: he waits. Left, right, a tapping boot. Then he looks into a bucket: nobody.
  function fidget(t, F, calm) {
    const a = now(t, 8, 2.9, 0.3),
      c = now(t, 8, 4.4, 3.4);
    both(HOST);
    if (a >= 0) {
      const s = a * 2.9,
        up = span(s, 0.4, 1.35, 0.2),
        grab = span(s, 0.1, 1.7, 0.22),
        plonk = beat(s, 1.36, 1.44, 1.5, 1.9),
        fix = span(s, 1.9, 2.6, 0.16);
      P.spin = 0;
      put(1, RIMUP, grab);
      move(1, 0, 0.75 * up, 0);
      P.cy = 0.8 * up;
      P.cz = -0.18 * up + 0.2 * (1 - ease((s - 2.3) / 0.2)) * ease((s - 1.36) / 0.1);
      P.rx = 0.2 * span(s, 0.65, 1.2, 0.16);
      P.y -= 0.12 * plonk;
      put(0, WAIST, up);
      both(RIMUP, fix);
      F.mood = s < 1.36 ? 'wink' : s < 1.8 ? 'stun' : s < 2.5 ? 'sniff' : 'smug';
    } else if (c >= 0) {
      const s = c * 4.4,
        l = span(s, 0.2, 0.85, 0.14),
        r = span(s, 1.0, 1.65, 0.14),
        tap = span(s, 0.5, 2.3, 0.16),
        look = span(s, 2.45, 3.5, 0.2),
        sigh = span(s, 3.4, 4.2, 0.2);
      P.spin = 0;
      both([1.75, 1.75, 0.9, 1.2, 0.1, -0.6], tap);
      P.ry = 0.45 * l - 0.45 * r + 0.55 * look;
      P.fp1 = -0.25 * abs(sin(s * 9)) * tap;
      P.rx = 0.16 * look + 0.08 * sigh;
      P.rz = 0.1 * look;
      put(1, [2.3, 3.2, 1.6, 0.8, -0.8, 0], look);
      P.cx = mix(TILT, 0.02, look);
      P.y -= 0.1 * sigh;
      both(SINK, sigh);
      F.mood = s < 1.7 ? 'chuckle' : s < 2.4 ? 'sniff' : s < 3.4 ? 'shock' : s < 4.15 ? 'sleepy' : 'chuckle';
      F.look = 0.9 * l - 0.9 * r + 0.7 * look;
      F.up = -0.2 * look - 0.5 * sigh;
      F.brow = look + sigh;
    }
  }

  // ---- numbers into joints
  const v = V(),
    w = V(),
    u = V(),
    q = new T.Quaternion(),
    q1 = new T.Quaternion(),
    q2 = new T.Quaternion(),
    eu = new T.Euler(),
    YUP = V(0, 1, 0),
    DOWN = V(0, -1, 0),
    pole = V(),
    M = new T.Matrix4(),
    M2 = new T.Matrix4(),
    rest = Object.fromEntries(Object.keys(J).map((n) => [n, J[n].position.clone()])),
    keyRot = J.key.rotation.clone();
  const PIECES = [
      ['body', [0.2, 0.9, -0.6], [-1.45, 0, 0.08], 1.0],
      ['roof', [-3.6, 0.9, 1.7], [0, 0.3, 0], 5.4],
      ['collar', [2.4, 0.2, 4.6], [0.2, 0.5, 0], 3.8],
      ['armL', [3.4, 0.3, 0.6], [1.5, 0, 0.5], 2.6],
      ['armR', [1.8, 0.3, 3.6], [1.5, 0, -0.9], 3],
      ['footL', [2.6, 0.05, -1.8], [0, 0.7, 0], 1.4],
      ['footR', [-1.6, 0.05, -2.9], [0, -0.7, 0], 1.6],
      ['shinL', [3.9, 0.3, -0.9], [1.57, 0, 0.4], 2.2],
      ['shinR', [0.6, 0.3, -3.6], [1.57, 0, 0.9], 2.4],
      ['key', [0.6, 0.05, 5.4], [1.57, 0, 0], 4.2],
    ],
    HOMES = PIECES.map(([, to]) => V(...to)),
    flying = new Set([...PIECES.map((x) => x[0]), 'b0', 'b1', 'b2', 'b3']);
  const attach = V(),
    outw = V(),
    side = V(),
    dir = V(),
    qp = new T.Quaternion();
  function apply() {
    const t = P.t,
      sh = P.shake * P.calm;
    J.all.position.set(P.ax, P.ay, P.az);
    J.all.rotation.set(0, P.turn, 0);
    J.body.position.set(P.x, HIPS[1] + max(P.sit > 0 ? -0.95 : -0.26, P.y + G.y.x), P.z);
    J.body.rotation.set(
      P.rx + G.rx.x + 0.006 * sh * sin(t * 83),
      P.ry,
      P.rz + G.rz.x + 0.008 * sh * sin(t * 71),
      'YXZ',
    );
    J.body.updateMatrix();
    for (const [n, s, i] of [
      ['L', 1, 1],
      ['R', -1, 0],
    ]) {
      const f = J['foot' + n],
        shin = J['shin' + n],
        sl = J['sleeve' + n],
        fp = P['fp' + i];
      f.position.set(s * (HIP[0] + P['fx' + i]), P['fy' + i] + (fp > 0 ? 1.0 * sin(fp) : 0.66 * sin(-fp)), P['fz' + i]);
      f.rotation.set(fp, s * 0.08, 0);
      v.set(0, ANKLE, 0).applyQuaternion(f.quaternion).add(f.position);
      shin.position.copy(v);
      w.copy(rest['sleeve' + n])
        .applyMatrix4(J.body.matrix)
        .sub(v);
      shin.quaternion.setFromUnitVectors(YUP, w.normalize());
      sl.position.copy(rest['sleeve' + n]);
      sl.quaternion.copy(J.body.quaternion).invert().multiply(shin.quaternion);
      const L = G.h[i],
        g = (k) => P[k + i];
      v.set(s * g('x') + L[0].x, g('y') - HIPS[1] + L[1].x + 0.02 * sh * sin(t * 90 + i), g('z') + L[2].x);
      pole.set(s * g('ox'), g('oy'), g('oz'));
      J['arm' + n].position.copy(rest['arm' + n]);
      J['fore' + n].position.copy(rest['fore' + n]);
      reach(J['arm' + n], J['fore' + n], UPPER, FORE + HAND, v, pole);
    }
    J.key.position.copy(rest.key);
    J.key.rotation.copy(keyRot);
    J.key.rotateZ(P.spin * 0.7 + G.key.x);
    J.collar.position.copy(rest.collar);
    J.collar.quaternion.identity();
    if (!P.lost) J.collar.rotation.set(P.cx + G.cx.x, 0, P.cz + G.cz.x);
    J.roof.position.copy(rest.roof);
    J.roof.position.y += max(0, P.cy + G.cy.x);
    J.roof.rotation.set(0, P.spin, 0);
    if (P.lost) lose();
    chains();
    me.fruit.forEach((m) => {
      m.visible = !!P.helps;
    });
    me.apple.visible = !!P.helps;
    if (P.helps) lunch();
    else ((me.apple.visible = false), J.apple.scale.setScalar(1));
    if (P.die > 0.3) burst((P.die - 0.3) * 2.2);
    const F = P.F,
      face = me.face;
    face.express(F.mood, F.k);
    face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
    live.dizzy = P.dizzy;
    live.smoke = P.smoke;
  }
  // Chains hang from the roof, wherever it is: down, and outward as far as the turning throws them.
  const sat = () => (P.lost ? ease((P.gone - 0.72) / 0.2) : 0);
  function chains() {
    me.root.updateWorldMatrix(true, true);
    M.copy(me.root.matrixWorld).invert().multiply(J.roof.matrixWorld);
    M.decompose(u, qp, w);
    qp.invert();
    const fold = sat();
    for (let k = 0; k < 4; k++) {
      attach.copy(rest['c' + k + 0]).applyMatrix4(M);
      outw
        .copy(rest['c' + k + 0])
        .setY(0)
        .normalize()
        .transformDirection(M)
        .setY(0)
        .normalize();
      side.set(outw.z, 0, -outw.x);
      const o = G.out[k].x + lift(P.w),
        sd = G.side[k].x,
        empty = away(k) >= 0;
      for (let j = 0; j < 3; j++) {
        const n = J['c' + k + j];
        n.position.copy(rest['c' + k + j]);
        const f = 1 + 0.1 * (j - 1),
          wob = empty ? 0.3 * sin(P.t * 17 + j * 2 + k) * min(1, abs(roofV()) / 6) : 0,
          ang = o * f + wob;
        dir
          .set(0, -cos(ang), 0)
          .addScaledVector(outw, sin(ang))
          .addScaledVector(side, sd * f);
        if (fold > 0) {
          v.copy(outw)
            .multiplyScalar(j === 1 ? 1 : -1)
            .multiplyScalar(j === 0 ? 0.5 : 1)
            .setY(-0.18)
            .normalize();
          dir.lerp(v, fold);
        }
        dir.normalize().applyQuaternion(qp);
        q.setFromUnitVectors(DOWN, dir);
        if (j === 0) {
          n.quaternion.copy(q);
          q1.copy(q);
        } else {
          n.quaternion.copy(q1.invert()).multiply(q);
          q1.copy(q);
        }
      }
      const bk = J['b' + k];
      bk.position.copy(rest['b' + k]);
      const ang = o * 1.12;
      dir
        .set(0, -cos(ang), 0)
        .addScaledVector(outw, sin(ang))
        .addScaledVector(side, sd * 1.15)
        .normalize();
      if (fold > 0) dir.lerp(DOWN, fold);
      dir.applyQuaternion(qp);
      q.setFromUnitVectors(DOWN, dir);
      bk.quaternion.copy(q1.invert()).multiply(q);
      bucket(k);
    }
  }
  const roofV = () => (P.away === 1 ? roofSpeed(P.s) * ROOFW.k : P.w);
  // -1: on its chain; else seconds since it left.
  const away = (k) => {
      if (P.lost) return k === 0 && P.hold > 0 ? 0 : -1;
      if (P.away !== 1) return -1;
      const s = P.s - LET[ORDER.indexOf(k)];
      return s > 0 && P.s < STOP + 3.55 + 0.12 * k ? s : -1;
    },
    a0 = V(),
    b0 = V(),
    upright = new T.Quaternion();
  function bucket(k) {
    const n = 'b' + k,
      s = away(k);
    if (P.lost) {
      if (k === 0 && P.hold > 0) {
        where(me.root, J[n], a0, q);
        b0.set(P.bx, 2.4 + 0.55 + P.by, 2.12 + P.bz).applyMatrix4(M2.copy(J.body.matrix));
        v.set(P.bx, 2.4 + 0.55 + P.by - HIPS[1], 2.12 + P.bz).applyMatrix4(
          M2.multiplyMatrices(J.all.matrix, J.body.matrix),
        );
        b0.copy(v);
        if (P.away === 2) b0.set(0, CUP + 0.0, 3.6);
        else if (P.s > 2.75 && P.gone > 9) b0.lerp(w.set(0, CUP, 3.6), ease((P.s - 2.75) / 0.9));
        v.lerpVectors(a0, b0, P.hold);
        v.y += 1.1 * hop(P.hold);
        q.slerp(q2.copy(J.body.quaternion), P.hold);
        if (P.gone > 9 && P.s > 2.75) q.slerp(upright, ease((P.s - 2.75) / 0.9));
        floorOf.place(n, v, q);
      }
      return;
    }
    if (s < 0) return;
    const i = ORDER.indexOf(k),
      back = P.s - (STOP + 2.72 + 0.12 * k),
      land = b0.copy(LIE[i]).setY(CUP + 0.02);
    toss(v, relAt[k], land, 0.62, 0.55, s);
    q1.setFromAxisAngle(
      w.set(cos(i), 0, sin(i)),
      TAU * 1.0 * (1 - ease(s / 0.8)) + 0.18 * exp(-max(0, s - 0.62) * 4) * sin(s * 22),
    );
    q2.setFromAxisAngle(YUP, i * 1.3);
    q2.premultiply(q1);
    if (back > 0) {
      const g = clamp01(back / 0.8);
      where(me.root, J[n], a0, q);
      w.copy(v);
      v.lerp(a0, ease(g));
      v.y += 2.6 * hop(g) + (g < 0.98 ? 0 : 0);
      q2.slerp(q, ease(g));
    }
    floorOf.place(n, v, q2);
  }
  // The roof leaves his neck, sails to one side and stands there on its buckets.
  function lose() {
    const s = P.gone;
    if (s <= 0) return;
    where(me.root, J.roof, a0, q);
    const k = clamp01(s / 0.95),
      e = ease(k);
    b0.set(FAIR.x, CUP + SAT, FAIR.z);
    v.lerpVectors(a0, b0, e);
    v.y += 1.7 * hop(k) + 0.06 * exp(-max(0, s - 0.95) * 6) * abs(sin((s - 0.95) * 16)) * (s > 0.95 ? 1 : 0);
    q1.setFromEuler(eu.set(0.25 * sin(k * PI), -3 * PI * e, 0.35 * sin(k * PI)));
    q.slerp(upright, e).premultiply(q1);
    place_(J.roof, v, q);
    where(me.root, J.collar, a0, q);
    const g = toss(v, a0, b0.set(3.0, 0.02, 3.4), 0.6, 1.0, s);
    q1.setFromAxisAngle(w.set(0.4, 0.2, -1).normalize(), (1 - g) * TAU);
    M2.copy(J.roof.matrixWorld);
    floorOf.place('collar', v, q.slerp(q2.setFromEuler(eu.set(0, 0.6, 0)), g).premultiply(q1), ROOFY);
    where(me.root, J.collar, a0, q);
    lift_(M2);
  }
  const ROOFY = new Set(['roof']),
    Mi = new T.Matrix4(),
    junk = V();
  const place_ = (j, at, turn) => {
    me.root.updateWorldMatrix(true, false);
    j.parent.updateWorldMatrix(true, false);
    Mi.copy(j.parent.matrixWorld)
      .invert()
      .multiply(me.root.matrixWorld)
      .multiply(new T.Matrix4().compose(at, turn, V(1, 1, 1)));
    Mi.decompose(j.position, j.quaternion, junk);
    j.updateMatrix();
    j.updateWorldMatrix(false, false);
  };
  const lift_ = (world) => {
    J.collar.updateWorldMatrix(true, false);
    Mi.copy(J.collar.matrixWorld).invert().multiply(world).decompose(J.roof.position, J.roof.quaternion, junk);
  };
  // An apple hops out of the bucket nearest to you, as soon as the roof stands still.
  function lunch() {
    const n = P.u * 4 - 0.67,
      uu = n - floor(n),
      g = clamp01((uu - 0.04) / 0.26),
      s = floor(n) % 2 ? -1 : 1,
      seen = n < 0 ? 0 : ease((uu - 0.01) / 0.05) * (1 - ease((uu - 0.86) / 0.1)) * (1 - ease((P.u - 0.985) / 0.014));
    J.apple.position.set(mix(s * 1.75, s * 2.6, g), mix(3.4, 0.27, g * g) + 0.96 * hop(g), mix(1.75, 4.6, g));
    J.apple.rotation.set(g * 7, 0, 0);
    J.apple.scale.setScalar(max(0.001, seen * 1.5));
  }
  const bv = V(),
    bq = new T.Quaternion(),
    p0 = PIECES.map(() => [V(), new T.Quaternion()]);
  function burst(s) {
    PIECES.forEach(([n], i) => where(me.root, J[n], ...p0[i]));
    const br = [0, 1, 2, 3].map((k) => {
      const a = V(),
        r = new T.Quaternion();
      where(me.root, J['b' + k], a, r);
      return [a, r];
    });
    PIECES.forEach(([n, , turn, tall], i) => {
      const [at, tq] = p0[i],
        k = toss(bv, at, HOMES[i], 0.6 + (i % 4) * 0.1, tall, s);
      bq.setFromAxisAngle(w.set(sin(i * 2.4), 0.3, cos(i * 2.4)).normalize(), (1 - k) * TAU * (i > 1 ? 1 : 0));
      if (n === 'collar') {
        J.roof.updateWorldMatrix(true, false);
        M2.copy(J.roof.matrixWorld);
      }
      floorOf.place(n, bv, tq.slerp(Q(...turn), k).premultiply(bq), flying);
      if (n === 'collar') lift_(M2);
    });
    // chains fall in a heap under the roof; the buckets go their own way
    const g = ease(s / 0.7);
    for (let k = 0; k < 4; k++)
      for (let j = 0; j < 3; j++) {
        const c = J['c' + k + j];
        if (j === 0) {
          outw
            .copy(rest['c' + k + 0])
            .setY(0)
            .normalize();
          q.setFromUnitVectors(DOWN, dir.copy(outw).multiplyScalar(-1).setY(-0.12).normalize());
          c.quaternion.slerp(q, g);
        } else c.quaternion.slerp(upright, g);
      }
    br.forEach(([a, r], k) => {
      const to = b0.set([4.6, -1.2, -5.2, 5.2][k], 0.6, [3.2, 5.6, -1.6, -1.2][k]),
        g2 = toss(bv, a, to, 0.62 + 0.07 * k, 3 + k * 0.5, s);
      bq.setFromAxisAngle(w.set(cos(k * 1.7), 0, sin(k * 1.7)), (1 - g2) * TAU);
      floorOf.place('b' + k, bv, r.slerp(Q(k % 2 ? 0 : 1.52, k, 0), g2).premultiply(bq));
    });
  }

  const KEEP = new Set(['t', 'calm', 'lost', 'gone', 'hold', 'helps', 'die', 'u', 'away', 's', 'w']);
  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      id = k + (s.extra?.act ?? '') + (s.mode ?? '');
    aim(s);
    if (id !== wasK || t < wasT) {
      const same = old.away === 1 && P.away === 1;
      from =
        !same &&
        k !== 'strike' &&
        k !== 'die' &&
        t >= wasT &&
        t - wasT < 0.12 &&
        !old.die &&
        old.lost === P.lost &&
        old.helps === P.helps
          ? old
          : null;
      if (from) {
        from.turn -= round((from.turn - P.turn) / TAU) * TAU;
        from.spin -= round((from.spin - P.spin) / QUART) * QUART;
      }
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
    stood = [1, 1];
  function tick(dt, camera) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        k = P.calm,
        fx = me.fx;
      v.copy(me.root.position).divideScalar(size);
      if (seen) {
        const dx = v.x - rootWas.x,
          dz = v.z - rootWas.z,
          go = hypot(dx, dz);
        if (go > 1e-4 && go < 2) way += dx * sin(me.root.rotation.y) + dz * cos(me.root.rotation.y);
        else way += SPEED * (S.move ?? 0) * dt;
      }
      rootWas.copy(v);
      J.body.updateWorldMatrix(true, false);
      top.set(0, 3.5, 0).applyMatrix4(J.body.matrixWorld).divideScalar(size);
      J.all.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        acc.copy(top).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 90);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(top);
      const a = acc.applyQuaternion(turned).multiplyScalar(k),
        soft = P.lost ? 0 : 1;
      run(G.rx, dt, P.rx, -a.z * 0.04);
      run(G.rz, dt, P.rz, a.x * 0.04);
      run(G.y, dt, P.y);
      run(G.cx, dt, P.cx, -a.z * 0.05 * soft);
      run(G.cz, dt, P.cz, a.x * 0.05 * soft);
      run(G.cy, dt, P.cy);
      run(G.key, dt, 0, a.z * 0.2);
      for (const i of [0, 1])
        ['x', 'y', 'z'].forEach((n, j) => run(G.h[i][j], dt, P[n + i] * (j === 0 && !i ? -1 : 1)));
      for (let i = 0; i < 4; i++) {
        const an = SPOT[i] + P.spin,
          ox = sin(an),
          oz = cos(an);
        run(G.out[i], dt, lift(P.w), (-(a.x * ox + a.z * oz) * 0.22 + a.y * 0.03 * (i % 2 ? 1 : -1)) * soft);
        run(G.side[i], dt, 0, -(a.x * oz - a.z * ox) * 0.22 * soft);
        if (!soft) {
          G.out[i].x *= 0.8;
          G.side[i].x *= 0.8;
        }
      }
      // Sounds you can see.
      const ph = S.phase,
        big = S.mode !== 'waltz',
        s = P.away === 1 ? P.s : -1;
      if (big && s > 0) {
        LET.forEach((at, i) => {
          if (cue('let' + i, s > at)) {
            fx?.emit('clink', { on: J.all, at: relAt[ORDER[i]].toArray(), r: 0.6 });
            G.cx.v += 1.2;
          }
          if (cue('land' + i, s > at + 0.62)) {
            fx?.emit('puff', { on: J.ground, at: LIE[i].toArray(), n: 8, r: 0.28, speed: 2.4 });
            fx?.emit('clink', { on: J.ground, at: [LIE[i].x, 0.6, LIE[i].z], r: 0.7 });
          }
          if (cue('home' + i, s > STOP + 3.55 + 0.12 * i)) {
            fx?.emit('clink', { on: J['c' + i + 2], at: [0, -0.3, 0], r: 0.4 });
            G.side[i].v += 1.6;
          }
        });
        if (cue('round', s > LAST + 0.3))
          fx?.emit('slash', {
            on: J.all,
            at: [0, 5.2, 0],
            axis: [0, 1, 0],
            dir: [0, 0, 1],
            r: 3.0,
            sweep: 3.6,
            wide: 0.14,
          });
        if (cue('sick', s > STOP + 0.1)) fx?.emit('puff', { on: J.all, at: [0, 0.05, 0.6], n: 8, r: 0.26, speed: 2 });
        if (cue('call', s > STOP + 2.6))
          fx?.emit('sparks', { on: J.foreL, at: [0, -1.5, 0], n: 5, speed: 2, life: 0.3 });
      }
      if (!big && ph === 'recover')
        [0.34, 0.74, 1.18, 1.68].forEach((at, i) => {
          if (cue('bonk' + i, (S.p ?? 0) * 3.2 > at)) {
            fx?.emit('clink', { on: J.body, at: [-0.7, 2.0, 1.5], r: 0.7 });
            G.y.v -= 0.8;
          }
        });
      if (cue('swish', !big && ph === 'strike' && S.p > 0.12))
        fx?.emit('slash', {
          on: J.all,
          at: [0, 3.6, 0],
          axis: [0, 1, 0],
          dir: [0, 0, 1],
          r: 4.0,
          sweep: 3.8,
          wide: 0.16,
        });
      if (P.lost) {
        if (cue('lever', P.gone > 0 && P.gone < 9)) {
          fx?.emit('clink', { on: J.body, at: [1.2, 3.4, 0], r: 0.9 });
          fx?.emit('sparks', { on: J.body, at: [0.8, 3.4, 0], n: 12, speed: 4 });
        }
        if (cue('fair', P.gone > 0.93 && P.gone < 9)) {
          fx?.emit('puff', { on: J.ground, at: FAIR.toArray(), n: 14, r: 0.34, speed: 3 });
        }
        if (cue('down', P.gone > 9 && P.s > 3.62))
          fx?.emit('puff', { on: J.ground, at: [0, 0.05, 3.6], n: 4, r: 0.18, speed: 1.2 });
      } else for (const c of ['lever', 'fair', 'down']) cues[c] = false;
      const ft = ph === 'idle' && S.extra?.calm ? now(S.time ?? 0, 8, 2.9, 0.3) * 2.9 : -1;
      if (cue('plonk', ft > 1.37 && ft < 2)) {
        fx?.emit('clink', { on: J.collar, at: [0, 0, 0.9], r: 0.7 });
        G.out.forEach((g, i) => (g.v += 2 + 0.4 * i));
      }
      for (const i of [0, 1]) {
        const o = P['fy' + i] < 0.02;
        if (o && !stood[i] && P.k !== 'act') {
          fx?.emit('puff', {
            on: J.all,
            at: [(i ? 1 : -1) * HIP[0], 0.05, 0.5 + P['fz' + i]],
            n: 3,
            r: 0.16,
            speed: 1,
          });
        }
        stood[i] = o;
      }
      if (cue('die', P.die > 0.3))
        fx?.emit('blast', { on: J.all, at: [0, 3, 0], r: 1.8, colors: ['red', 'yellow', 'blue', 'steel'] });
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
      G.rx.v += 1.4 * z * power;
      G.rz.v -= 1.4 * x * power;
      G.y.v -= 1.5 * power;
      G.cx.v += 2 * z * power;
      G.cz.v -= 2 * x * power;
      G.out.forEach((g) => (g.v += 1.5 * power));
    },
  };
}
