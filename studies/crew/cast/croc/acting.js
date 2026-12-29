// How the croc moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// Solved, not faked: boots stand where they stand and pegs find the hips; pistons point at the jaw they push; ramp and tail stop at the floor;
// every tail block hangs on the one before it on a loose spring, so a whip runs down it all by itself.
import * as T from 'three';
import { ease, clamp01, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { weld } from '../../kit/weld.js';
import { clock } from '../../kit/stuff.js';
import { springOf as spring, run } from '../../kit/springs.js';
import { where, toss, Floor } from '../../kit/acting/floor.js';
import { BODY, LINK, PADDLE, LEGS, HIPX, HIPY, FOOTX, ANKLE } from './model.js';
const { exp, hypot, floor, round, asin } = Math,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z)),
  TAU = 2 * PI;
export const CARD = {
  name: 'Croc',
  line: 'A patient liar. He is not a croc, he is a bridge. Do step on.',
  weapon: 'Lies down as a bridge, whistles, and snaps the ramp shut on whoever believes him',
  tool: 'The recoil whips his tail round into his own mouth, and he will not let go. Punch the big brass pins out of his jaw while he chews on himself.',
  helps: 'He lies down and really is the bridge he always said he was',
  size: [2.4, 2.2, 14],
};
const act = (what, time) => [['act', time, { extra: { act: what } }]],
  WIND = 3.1,
  STRIKE = 0.5,
  RECOVER = 4.6;
export const REEL = {
  'Just a bridge': [
    ['notice', 0.4],
    ['wind', WIND],
    ['strike', STRIKE],
    ['recover', RECOVER],
  ],
  'Tail!': [
    ['notice', 0.3],
    ['wind', 0.9, { mode: 'whip' }],
    ['strike', 0.7, { mode: 'whip' }],
    ['recover', 3.0, { mode: 'whip' }],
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
const BIG = 1.15,
  SPEED = 1.2 / SCALE / BIG,
  STRIDE = 1.7,
  PAIR = [0, 1, 1, 0];
// Tail shapes: per block how far it turns to his left (+) and how far it lifts.
const HOOK = [
    [0, 0, 0, 0, 0],
    [0.12, 0.42, 0.55, 0.62, 0.7],
  ],
  LAZY = [
    [0.5, 0.55, 0.5, 0.4, 0.2],
    [-0.7, 0.42, 0.33, 0.25, 0.5],
  ],
  BITE = [
    [1.48, 0.87, 0.79, 0.35, 0.42],
    [-0.02, -0.02, -0.02, -0.02, 0.0],
  ],
  STRAIGHT = [
    [0, 0, 0, 0, 0],
    [-0.42, 0.06, 0.08, 0.1, 0.1],
  ],
  WHIP = [
    [0.42, 0.46, 0.46, 0.46, 0.46],
    [-0.2, 0, 0.05, 0.05, 0.05],
  ],
  COVER = [
    [1.37, 0.96, 0.75, 0.71, 0.77],
    [0.14, 0.17, 0.14, 0.28, 0.13],
  ],
  DROOP = [
    [0.3, 0.45, 0.5, 0.5, 0.45],
    [-0.95, 0.35, 0.35, 0.2, 0.05],
  ];

export function makeActing(me) {
  weld(me);
  me.joints.size.scale.setScalar(BIG);
  const J = me.joints,
    floorOf = new Floor({ ...me, root: me.joints.size }),
    live = (me.live = { dizzy: 0, smoke: 0 }),
    F0 = { mood: 'smug', look: 0, up: 0, brow: 0, glow: 0, k: 1 };
  const fresh = () => {
    const o = {
      ax: 0,
      ay: 0,
      az: 0,
      turn: 0,
      x: 0,
      y: -0.02,
      z: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      up: 0.05,
      lo: 0.0,
      lr: 0,
      shake: 0,
      dizzy: 0,
      smoke: 0,
      lost: 0,
      goneL: -1,
      goneR: -1,
      helps: 0,
      u: 0,
      die: 0,
    };
    for (let i = 0; i < 5; i++) {
      o['ty' + i] = HOOK[0][i];
      o['tx' + i] = HOOK[1][i];
    }
    for (let i = 0; i < 8; i++) o['f' + i] = 0;
    for (let i = 0; i < 4; i++) {
      o['fx' + i] = 0;
      o['fy' + i] = 0;
      o['fz' + i] = 0;
      o['fw' + i] = 0.12;
    }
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
    rx: spring(16, 0.15, 0.1, 0.1),
    rz: spring(16, 0.15, 0.1, 0.1),
    y: spring(20, 0.18, 0.1, 0.16),
    up: spring(24, 0.12, 0.05, 0.25),
    lo: spring(24, 0.14, 0.05, 0.2),
    key: spring(20, 0.1, 0, 0.6),
    ty: [0, 1, 2, 3, 4].map((i) => spring(19 - i * 2.2, 0.13, 0.16, 0.5)),
    tx: [0, 1, 2, 3, 4].map((i) => spring(19 - i * 2.2, 0.13, 0.1, 0.4)),
  };
  const tail = (s, k = 1, side = 1) => {
      k = clamp01(k);
      if (k > 0)
        for (let i = 0; i < 5; i++) {
          P['ty' + i] = mix(P['ty' + i], s[0][i] * side, k);
          P['tx' + i] = mix(P['tx' + i], s[1][i], k);
        }
    },
    roll = (s, at, time, side = 1) => {
      for (let i = 0; i < 5; i++) {
        const k = ease((at - i * 0.035) / time);
        P['ty' + i] = mix(P['ty' + i], s[0][i] * side, k);
        P['tx' + i] = mix(P['tx' + i], s[1][i], k);
      }
    },
    sway = (a, b = 0) => {
      for (let i = 0; i < 5; i++) {
        P['ty' + i] += a * (0.5 + 0.2 * i);
        P['tx' + i] += b * (0.5 + 0.2 * i);
      }
    },
    fold = (k) => {
      for (let i = 0; i < 8; i++) P['f' + i] = max(P['f' + i], k);
    },
    spread = (k) => {
      for (let i = 0; i < 4; i++) {
        P['fx' + i] = mix(P['fx' + i], 0.42, k);
        P['fw' + i] = mix(P['fw' + i], 0.5, k);
      }
    },
    get = (k, n, v) => {
      P[n] = mix(P[n], v, clamp01(k));
    };
  // Flat on his belly: nobody here but us bridges.
  const flat = (k) => {
    get(k, 'y', -0.56);
    get(k, 'lo', 0.05);
    get(k, 'up', 0.02);
    spread(k);
    tail(LAZY, k);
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
    P = fresh();
    extra = extra ?? NONE;
    const F = { ...F0 },
      calm = reduce ? 0.35 : 1,
      b = sin(t * 1.8),
      tap = (at, w = 1) => {
        const c = (t * w + at) % 2.6;
        return c < 0.8 ? abs(sin((c / 0.8) * TAU)) : 0;
      };
    // At rest he lies low and looks the other way. The tip of his tail cannot keep still.
    P.y = -0.34 + 0.025 * b;
    spread(0.6);
    P.lo = 0.14 + 0.012 * b;
    P.up = 0.06;
    P.tx3 += 0.12 * b;
    P.tx4 += 0.5 * tap(0);
    P.ry = 0.05;
    F.look = -0.7 * ease(sin(t * 0.8) * 3);
    F.up = 0.4;
    if (m > 0.01) crawl(m, F, calm);
    const f = feel(t, k, p, { extra, reduce }, 12);
    if (f.mood && k !== 'idle') {
      F.mood = f.mood;
      F.look = f.look;
      F.up = 0;
    }
    if (k === 'wind') mode === 'whip' ? wind(t, p * 0.9, F, calm) : bridge(t, p * WIND, F, calm);
    else if (k === 'strike') mode === 'whip' ? whip(t, p, F, calm) : snap(t, p, F, calm);
    else if (k === 'recover') mode === 'whip' ? who(t, p * 3.0, F, calm) : bitten(t, p * RECOVER, F, calm);
    else if (k === 'laugh') {
      const r = f.ha;
      P.y = -0.1 + 0.05 * r;
      P.rx = -0.16 * f.back;
      P.up = 0.05 + 0.17 * r * f.back;
      P.lo = 0.12 + 0.12 * r;
      P.rz = 0.5 * f.roll;
      for (let i = 0; i < 8; i++) P['f' + i] = 0.35 * abs(sin(t * 16 + i * 1.3)) * f.back;
      sway(0.12 * f.roll, 0.08 * r);
      P.tx4 += 0.4 * r;
    } else if (k === 'notice') {
      const u = beat(p, 0.02, 0.2, 0.5, 0.95);
      P.y = mix(P.y, 0.06, u);
      P.rx = -0.12 * u;
      P.up = 0.06 + 0.2 * u;
      P.tx2 += 0.25 * u;
      F.up = 0;
    } else if (k === 'gasp') {
      const u = beat(p, 0, 0.14, 0.55, 1),
        j = hop(clamp01((p - 0.02) / 0.34));
      P.ay = 0.42 * j;
      P.y = mix(P.y, 0.08, u);
      P.rx = -0.14 * u;
      P.up = mix(P.up, 0.2, u);
      P.lo = mix(P.lo, 0.26, u);
      for (let i = 0; i < 4; i++) {
        P['fx' + i] = mix(P['fx' + i], 0.1, u);
        P['fw' + i] = mix(P['fw' + i], -0.2, u);
      }
      for (let i = 1; i < 5; i++) {
        P['tx' + i] = mix(P['tx' + i], 0.02, u);
      }
      P.tx0 = mix(P.tx0, 1.25, u);
      F.brow = u;
    }
    // Four legs, four directions; the tail goes round like a propeller.
    else if (k === 'panic') {
      const on = ease(p / 0.08) * (1 - ease((p - 0.9) / 0.1)),
        a = t * 17;
      P.y = mix(P.y, 0.05, on);
      for (let i = 0; i < 4; i++) {
        const s = sin(a + i * 1.7),
          c = cos(a + i * 1.7);
        P['fz' + i] = 0.34 * s * on;
        P['fy' + i] = 0.26 * max(0, c) * on;
        P['fx' + i] = mix(P['fx' + i], 0.15, on);
      }
      P.turn = 0.28 * sin(t * 6) * on * calm;
      P.rz = 0.05 * cos(a) * on;
      P.up = 0.1 + 0.16 * abs(sin(t * 13)) * on;
      P.lo = 0.12 + 0.12 * abs(sin(t * 13)) * on;
      tail(HOOK, on);
      for (let i = 0; i < 5; i++) {
        P['tx' + i] = mix(P['tx' + i], [0.45, 0.35, 0.35, 0.35, 0.35][i] + 0.22 * cos(t * 14 - i * 0.7), on);
        P['ty' + i] = 0.36 * sin(t * 14 - i * 0.7) * on;
      }
      F.brow = 1;
    } else if (k === 'ouch') {
      const hit = beat(p, -0.02, 0.06, 0.24, 1),
        a = extra.from || 0;
      P.rx = -0.2 * hit * cos(a);
      P.rz = 0.2 * hit * sin(a);
      P.az = -0.45 * hit * cos(a);
      P.ax = -0.45 * hit * sin(a);
      P.up = 0.06 + 0.3 * hit;
      P.lr = 0.1 * hit;
      sway(0.3 * hit * (a ? sin(a) : 0.6), 0.1 * hit);
      for (let i = 0; i < 8; i++) P['f' + i] = 0.5 * hit * (i % 2);
    } else if (k === 'stun') {
      const w = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.14));
      wobble(t, w, F);
      F.mood = p < 0.3 ? 'stun' : 'dazed';
    } else if (k === 'act') (({ disarmed, surrender, helps })[extra.act] ?? nod)(t, p, F, calm);
    else if (k === 'die') {
      const on = ease(p / 0.28);
      P.die = p;
      P.y = mix(P.y, 0.1, on);
      P.shake = 1.5 * on;
      P.smoke = on;
      P.up = 0.1 + 0.3 * abs(sin(t * 24)) * on;
      P.lo = 0.1 + 0.2 * abs(sin(t * 24)) * on;
      for (let i = 0; i < 8; i++) P['f' + i] = abs(sin(t * 20 + i)) * on;
      sway(0.3 * sin(t * 22) * on);
      F.mood = p < 0.3 ? 'shock' : 'ko';
      F.brow = 1;
      F.glow = on;
    } else if (k === 'sleep') {
      flat(1);
      P.y = -0.58 + 0.03 * sin(t * 1.6);
      P.up = 0.05 + 0.05 * max(0, sin(t * 1.6));
      tail(DROOP, 1);
      F.mood = 'sleepy';
      F.look = 0;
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
  function wobble(t, w, F) {
    const s = sin(t * 3.8),
      c = cos(t * 3.8);
    P.dizzy = w;
    P.y = mix(P.y, -0.1, w);
    P.x = 0.14 * s * w;
    P.rx = 0.05 * c * w;
    P.rz = 0.1 * s * w;
    P.ry = 0.14 * sin(t * 1.9) * w;
    P.up = mix(P.up, 0.14 + 0.05 * c, w);
    P.lo = mix(P.lo, 0.22, w);
    P.lr = 0.09 * sin(t * 3.8 - 0.8) * w;
    sway(0.3 * sin(t * 3.8 - 1) * w, 0.1 * c * w);
    for (let i = 0; i < 8; i++) P['f' + i] = max(P['f' + i], 0.55 * (0.5 + 0.5 * sin(t * 6 + i * 0.8)) * w);
    F.look = s * w;
    F.up = 0;
  }
  // Opposite legs together, belly a hand above the floor, and the whole of him swings in a slow S.
  function crawl(m, F, calm) {
    const c = way / STRIDE;
    P.y = mix(P.y, -0.06, m);
    for (let i = 0; i < 4; i++) {
      const u = (((c + PAIR[i] * 0.5) % 1) + 1) % 1;
      P['fz' + i] = STRIDE * (u < 0.5 ? 0.25 - u : mix(-0.25, 0.25, ease((u - 0.5) * 2))) * m;
      P['fy' + i] = 0.26 * hop(clamp01((u - 0.5) * 2)) * m;
      P['fx' + i] = mix(P['fx' + i], 0.12, m);
    }
    const s = sin(c * TAU),
      a = cos(c * TAU);
    P.ry = mix(P.ry, 0.15 * a, m);
    P.rz = 0.05 * s * calm * m;
    P.x = 0.1 * s * m;
    P.y += 0.06 * cos(c * 2 * TAU) * m;
    P.up += 0.03 * max(0, cos(c * 2 * TAU + 0.9)) * m;
    P.lo = mix(P.lo, 0.05 + 0.03 * s, m);
    tail(HOOK, m);
    for (let i = 0; i < 5; i++) P['ty' + i] += 0.2 * cos(c * TAU - 0.6 - i * 0.7) * m;
    F.mood = 'smug';
    F.up = 0;
    F.look = -0.5 * a * m;
  }

  // Tell: he lets himself down, plank by plank, and looks at the sky. Load: the tail gives him away, drumming. Hang: he cannot stand it any more.
  const SIDE = -0.95; // he opens up side-on, so that you see how far; the bite swings round to the front
  function bridge(t, s, F, calm) {
    const down = ease(s / 0.45),
      wait = span(s, 0.6, 2.5, 0.25),
      peek = span(s, 1.45, 1.85, 0.1),
      load = ease((s - 2.5) / 0.3);
    flat(down);
    P.y -= 0.02 * wait * sin(s * 5);
    P.ry *= 1 - down;
    P.tx4 += 0.7 * abs(sin(s * 11)) * wait * (1 - peek);
    P.tx3 += 0.18 * abs(sin(s * 11)) * wait * (1 - peek);
    P.up += 0.03 * abs(sin(s * 6.2)) * wait;
    for (let i = 0; i < 8; i++) P['f' + i] = 0.4 * max(0, sin(s * 6.2 - i * 0.8)) ** 3 * wait * (1 - peek);
    P.up += 0.09 * beat(s, 1.95, 2.08, 2.12, 2.17) + 0.17 * beat(s, 2.26, 2.42, 2.46, 2.51);
    P.rz = 0.02 * sin(s * 6.2) * wait;
    P.shake = 0.6 * load;
    P.turn = SIDE * load;
    P.rx = -0.3 * load - 0.05 * ease((s - 2.75) / 0.35);
    P.y += 0.42 * load;
    P.rz += 0.018 * load * sin(s * 58) * calm;
    P.lr = 0.02 * load * sin(s * 58 - 1);
    P.up += 0.52 * load;
    P.lo += 0.12 * load;
    P.az = -0.45 * load;
    for (let i = 1; i < 5; i++) P['tx' + i] += 0.3 * hop(load);
    tail(
      [
        [-0.35, -0.3, -0.25, -0.2, -0.2],
        [-0.05, 0.3, 0.4, 0.4, 0.4],
      ],
      load,
    );
    for (let i = 0; i < 4; i++) P['fz' + i] = 0.3 * load;
    F.mood = s < 0.5 ? 'smug' : s < 1.45 ? 'sniff' : s < 1.85 ? 'wink' : s < 2.5 ? 'blink' : 'manic';
    F.up = s < 2.5 ? 0.9 * wait * (1 - peek) : 0;
    F.look = (s < 1.45 ? -0.8 : 0.8) * wait * (1 - peek);
    F.brow = 0.6 * wait;
  }
  function snap(t, p, F, calm) {
    const go = ease(p / 0.3),
      shut = clamp01((p - 0.12) / 0.2) ** 2,
      c = beat(p, 0.32, 0.4, 0.44, 0.8);
    flat(1);
    P.turn = SIDE * (1 - ease((p - 0.04) / 0.26));
    P.y = mix(-0.14, 0.02, go) + 0.12 * c;
    P.rx = mix(-0.35, 0.07, go) - 0.06 * c;
    P.az = mix(-0.45, 0.85, go);
    P.up = mix(0.56, -0.02, shut);
    P.lo = mix(0.17, -0.16, shut);
    spread(-0.4 * go);
    for (let i = 0; i < 4; i++) P['fz' + i] = mix(0.3, -0.25, go);
    tail(
      [
        [-0.35, -0.3, -0.25, -0.2, -0.2],
        [-0.05, 0.3, 0.4, 0.4, 0.4],
      ],
      1,
    );
    tail(WHIP, ease((p - 0.45) / 0.55), -1);
    P.shake = 1.4 * c;
    F.mood = p < 0.35 ? 'bellow' : 'grit';
    F.up = 0;
  }
  // The recoil runs down his tail, the tail comes round his side, and there is something in his mouth. So he bites.
  function bitten(t, s, F, calm) {
    const round_ = ease((s - 0.05) / 0.38),
      gape = beat(s, 0.02, 0.2, 0.36, 0.47),
      chomp = clamp01((s - 0.4) / 0.07),
      OFF = 2.95,
      hold = 1 - ease((s - OFF) / 0.09),
      T1 = beat(s, 0.95, 1.15, 1.25, 1.42),
      T2 = beat(s, 1.5, 1.7, 1.8, 1.98),
      T3 = beat(s, 2.25, 2.7, 2.86, OFF),
      tug = (T1 + T2 + 1.5 * T3) * hold,
      back = ease((s - 3.5) / 0.7),
      free = s > OFF ? exp(-(s - OFF) * 2.6) : 0,
      blow = span(s, 3.48, 4.3, 0.3);
    P.az = mix(0.85, 0, ease((s - 3.55) / 0.8));
    for (let i = 0; i < 4; i++) {
      P['fz' + i] = -0.25 * (1 - ease(s / 0.3));
      P['fy' + i] = 0.16 * hop(clamp01((s - 3.55 - 0.18 * PAIR[i]) / 0.5));
    }
    P.y = mix(0.02, -0.12, ease(s / 0.3)) - 0.08 * tug;
    P.up = mix(-0.02, 0.44, gape);
    P.lo = -0.1 + 0.22 * gape;
    P.rz = 0.02;
    tail(WHIP, 1, -1);
    tail(BITE, round_);
    for (let i = 0; i < 5; i++) P['tx' + i] += [0.5, 0.35, 0.4, 0.4, 0.4][i] * hop(round_);
    P.ry = -0.1 * chomp * hold - 0.14 * tug * sin(s * 3);
    P.rx = -0.06 * chomp * hold - 0.1 * tug;
    P.rz = 0.05 * sin(s * 30) * tug * calm;
    P.x = -0.14 * tug;
    for (let i = 0; i < 5; i++) P['tx' + i] += 0.03 * sin(s * 26 + i) * tug;
    P.up = mix(P.up, 0.27 + 0.05 * tug, hold * chomp);
    P.lo = mix(P.lo, 0.03 + 0.09 * abs(sin(s * 9)) * (1 - min(1, tug)), hold * chomp);
    P.tx4 += 0.16 * sin(s * 18) * hold * chomp;
    P.ty3 += 0.08 * sin(s * 18 - 1) * hold * chomp;
    P.shake = 0.8 * tug;
    if (s > OFF) {
      roll(HOOK, s - OFF, 0.4);
      P.tx4 += 0.35 * sin(s * 24) * free;
      for (let i = 0; i < 5; i++) P['ty' + i] += 0.35 * sin((s - OFF) * 13 - i * 0.6) * free;
      P.up = 0.05 + 0.26 * free;
      P.lo = 0.1 * (1 - free) + 0.1;
      tail(
        [
          [1.2, 0.95, 0.7, 0.5, 0.5],
          [0.1, 0.05, 0, 0, 0.35],
        ],
        blow * 0.86,
      );
      P.ry += 0.3 * blow;
      P.up = mix(P.up, 0.02 + 0.05 * abs(sin(s * 14)), blow);
    }
    P.y = mix(P.y, -0.34, back);
    spread(0.6 * back);
    F.mood =
      s < 0.1
        ? 'grit'
        : s < 0.47
          ? 'haha'
          : s < 0.75
            ? 'grit'
            : s < 0.98
              ? 'shock'
              : s < 1.5
                ? 'grit'
                : s < 2.2
                  ? 'chatter'
                  : s < OFF
                    ? 'rage'
                    : s < OFF + 0.4
                      ? 'shock'
                      : s < 4.2
                        ? 'sniff'
                        : 'smug';
    F.look = chomp * hold > 0.5 ? 0.85 : 0.7 * blow;
    F.brow = (s > 0.75 && s < 0.98) || (s > OFF && s < 3.4) ? 1 : 0;
    F.up = chomp * hold > 0.5 ? -0.5 : 0;
  }

  // Second trick: a whole turn with the tail stretched out. The tip comes last, and it knocks on his own head.
  function wind(t, s, F, calm) {
    const u = ease(s / 0.45);
    P.y = mix(P.y, -0.16, u);
    const more = ease((s - 0.4) / 0.42);
    P.turn = 0.7 * u + 0.16 * more;
    P.ry = 0.2 * u;
    tail(WHIP, u, -1);
    P.rz = 0.07 * more;
    P.tx4 += 0.3 * more * abs(sin(s * 19));
    P.ty4 += 0.16 * more * sin(s * 38);
    P.rx = -0.05 * u;
    P.shake = 0.4 * u;
    P.up = 0.06 + 0.12 * u;
    F.mood = s < 0.35 ? 'smug' : 'manic';
    F.look = -0.8 * u;
    F.up = 0;
  }
  function whip(t, p, F, calm) {
    const u = ease(p / 0.92);
    wind(t, 0.9, F, calm);
    P.turn = mix(0.86, -TAU, u);
    P.ry = 0.2 * (1 - u);
    tail(
      [
        [0.6, 0.62, 0.6, 0.56, 0.5],
        [-0.12, 0, 0.02, 0.02, 0.02],
      ],
      ease(p / 0.2),
    );
    for (let i = 0; i < 5; i++) P['tx' + i] += [0.1, 0.4, 0.42, 0.42, 0.42][i] * hop(clamp01(p / 0.4));
    P.rz = -0.1 * hop(u) * calm;
    for (let i = 0; i < 4; i++) {
      P['fy' + i] = 0.2 * abs(sin(u * PI * 4 + (PAIR[i] * PI) / 2));
      P['fx' + i] = 0.2;
    }
    P.shake = 0;
    F.mood = 'bellow';
    F.look = 0.6;
  }
  // Who was that?
  function who(t, s, F, calm) {
    const up = ease(s / 0.26),
      knock = beat(s, 0.24, 0.32, 0.4, 0.7),
      k2 = beat(s, 1.52, 1.6, 1.66, 1.86),
      turnL = span(s, 0.62, 1.05, 0.14),
      turnR = span(s, 1.1, 1.48, 0.14),
      gotcha = span(s, 1.95, 2.55, 0.14);
    P.turn = 0;
    P.y = -0.14;
    tail(WHIP, 1 - up);
    const over = [
      [0, 0, 0, 0, 0],
      [0.55, 0.55, 0.62, 0.66, 0.62],
    ];
    tail(over, span(s, 0.1, 0.42, 0.14));
    tail(over, span(s, 1.44, 1.66, 0.1));
    const hide = max(turnL, turnR, gotcha);
    tail(
      [
        [0.25, 0.4, 0.5, 0.45, 0.4],
        [-0.7, 0.3, 0.3, 0.12, 0.05],
      ],
      hide,
    );
    P.rx = 0.16 * (knock + k2);
    P.y -= 0.14 * (knock + k2);
    P.ry = 0.55 * turnL - 0.55 * turnR + 0.8 * gotcha;
    P.up = 0.06 + 0.1 * knock + 0.2 * gotcha;
    P.lo = 0.12;
    if (gotcha > 0) {
      const bark = abs(sin((s - 1.95) * 15.7));
      P.up += 0.2 * bark * gotcha;
      P.y += 0.1 * bark * gotcha;
      P.rx -= 0.09 * bark * gotcha;
      P.az = 0.35 * gotcha * bark;
    }
    {
      const sniff = max(turnL, turnR) * (1 - gotcha);
      P.up += 0.04 * abs(sin(s * 13)) * sniff;
      P.rz += 0.03 * sin(s * 13) * sniff;
      P.tx4 += 0.4 * abs(sin(s * 11)) * sniff;
    }
    F.mood = s < 0.26 ? 'haha' : s < 0.6 ? 'stun' : s < 1.5 ? 'angry' : s < 1.9 ? 'stun' : s < 2.6 ? 'rage' : 'smug';
    F.look = 0.9 * turnL - 0.9 * turnR + 0.9 * gotcha;
    F.up = 0.3 * (turnL + turnR);
    if (s > 2.55) P.tx4 += 0.5 * abs(sin(s * 12));
  }

  // One pin gone: he shuts crookedly. Both gone: the ramp lies there, and his teeth go down one after the other.
  const domino = (s) => {
    for (let i = 0; i < 8; i++) {
      const u = clamp01((s - i * 0.13) / 0.2);
      P['f' + i] = 1.42 * u * u + 0.12 * hop(clamp01((s - i * 0.13 - 0.2) / 0.16));
    }
  };
  function disarmed(t, p, F, calm) {
    const s = p * 5.4,
      both = ease((s - 1.95) / 0.14),
      try1 = span(s, 0.8, 1.6, 0.2),
      flap = span(s, 3.6, 4.4, 0.12),
      sad = ease((s - 4.45) / 0.4);
    P.lost = 1;
    P.goneL = s - 0.22;
    P.goneR = s - 1.85;
    P.y = mix(-0.2, -0.56, both);
    spread(0.6 + 0.4 * both);
    P.lo = mix(mix(0.2, -0.08 - 0.05 * sin(s * 9), try1), 0.4, both);
    P.lr = 0.17 * ease((s - 0.3) / 0.3) * (1 - both) * (0.6 + 0.4 * try1);
    {
      const heave = try1 * abs(sin((s - 0.8) * 11.8));
      P.y += 0.1 * heave;
      P.rx -= 0.05 * heave;
      P.lo -= 0.08 * heave;
    }
    P.rz = 0.06 * try1;
    P.up = 0.08 + 0.3 * beat(s, 1.9, 2.02, 2.3, 2.7) + 0.34 * abs(sin(s * 11)) * flap;
    P.rx = -0.06 * both - 0.05 * flap;
    P.shake = 0.6 * try1 + beat(s, 0.2, 0.25, 0.3, 0.5);
    domino(s - 2.35);
    tail(HOOK, 1 - sad);
    P.tx4 += 0.5 * beat(s, 1.9, 2.1, 2.4, 2.8);
    tail(DROOP, sad);
    {
      const sigh = beat(s, 4.6, 4.85, 4.92, 5.35);
      P.y += 0.12 * sigh;
      P.rx -= 0.05 * sigh;
      P.up += 0.08 * sigh + 0.02 * sad * abs(sin(s * 14)) * (s > 4.95 ? 1 : 0);
      P.tx4 += 0.35 * sad * abs(sin(s * 7)) * (s > 5 ? 1 : 0);
    }
    F.mood = s < 0.7 ? 'shock' : s < 1.65 ? 'grit' : s < 3.55 ? 'shock' : s < 4.4 ? 'angry' : 'blink';
    F.brow = s < 0.7 || (s > 1.7 && s < 3.5) || s > 4.5 ? 1 : 0;
    F.up = s > 2 && s < 3.5 ? -0.8 : 0;
    F.look = s < 0.7 ? 0.8 : s > 2.35 && s < 3.5 ? mix(0.9, -0.9, (s - 2.35) / 1.1) : 0;
  }
  // The tail comes round and lies over his eyes. A look under it. Slap, shut again. Then it slides down, and he lies there, flat and quiet, and really is a bridge.
  function surrender(t, p, F, calm) {
    P.lost = 1;
    P.goneL = P.goneR = 99;
    const s = p * 4.6,
      peek = span(s, 1.35, 2.0, 0.13),
      down = s - 2.75,
      off = ease(down / 0.7),
      hid = ease((s - 0.42) / 0.06) * (1 - ease(down / 0.1)),
      fear =
        (beat(s, 0.5, 0.55, 0.85, 0.95) + 0.8 * beat(s, 1.08, 1.12, 1.26, 1.32) + beat(s, 2.14, 2.18, 2.46, 2.56)) *
        calm,
      q = sin(t * 62),
      slap = beat(s, 0.36, 0.42, 0.44, 0.58) + 0.7 * beat(s, 2.0, 2.05, 2.07, 2.18),
      sigh = beat(s, 3.5, 3.8, 3.86, 4.35);
    P.y = -0.56 + 0.03 * abs(q) * fear + 0.13 * sigh;
    spread(1);
    P.lo = 0.4;
    P.up = 0.05 + 0.05 * abs(sin(t * 31)) * fear + 0.09 * sigh;
    P.rx = -0.05 * slap;
    P.rz = 0.022 * q * fear;
    P.ry = -0.03 * slap;
    for (let i = 0; i < 8; i++) P['f' + i] = 1.42 - 0.22 * abs(sin(t * 31 + i * 1.7)) * fear;
    tail(HOOK, 1);
    roll(COVER, s - 0.06, 0.22);
    for (let i = 0; i < 5; i++) P['ty' + i] += 0.02 * sin(t * 62 - 2.4) * fear;
    P.tx3 += 0.12 * peek;
    P.tx4 += (0.62 - 0) * peek * hid;
    P.ty4 -= 0.3 * peek;
    for (let i = 0; i < 5; i++) {
      const k = ease((down - (4 - i) * 0.08) / 0.55);
      P['ty' + i] = mix(P['ty' + i], DROOP[0][i], k);
      P['tx' + i] = mix(P['tx' + i], DROOP[1][i], k);
    }
    if (s > 3.9) P.tx4 += 0.3 * abs(sin((s - 3.9) * 9)) * (1 - ease((s - 4.4) / 0.15));
    F.mood = s < 0.3 ? 'shock' : peek > 0.3 ? 'shock' : s < 2.8 ? 'stun' : s < 3.6 ? 'shock' : 'blink';
    F.brow = 1;
    F.k = 0.9;
    F.look = peek > 0.3 ? 0.7 * sin((s - 1.35) * 9) : 0;
    F.up = 0.3 * peek - 0.2 * off;
  }
  // Later: tail out behind, ramp out in front, teeth folded. Everybody across, please. Only the tip of the tail is proud of it.
  function helps(t, p, F, calm) {
    P.helps = 1;
    P.u = p;
    flat(1);
    tail(STRAIGHT, 1);
    fold(1.42);
    P.lo = 0.4;
    P.y = -0.56;
    P.tx4 += 0.0;
    for (const o of [0, 0.5]) {
      const q = (p + o) % 1;
      P.up -= 0.1 * beat(q, 0.655, 0.69, 0.7, 0.78);
      P.y -= 0.03 * beat(q, 0.44, 0.47, 0.48, 0.56);
      F.up += 0.9 * beat(q, 0.4, 0.46, 0.56, 0.62);
      F.up -= 0.7 * beat(q, 0.64, 0.7, 0.82, 0.9);
    }
    P.up += 0.05;
    P.ty4 = 0.3 * sin(p * TAU * 3);
    F.mood = p % 0.5 < 0.16 ? 'chuckle' : p % 0.5 < 0.2 ? 'shock' : 'smug';
    F.look = 0;
    F.brow = 0.6;
  }

  // One: he plays his teeth like a piano. Two: his tail taps, he looks, it stops; he looks away, it taps. He snaps at it.
  function fidget(t, F, calm) {
    const a = now(t, 8, 2.8, 0.3),
      c = now(t, 8, 4.4, 3.3);
    if (a >= 0) {
      const s = a * 2.8,
        up = span(s, 0.1, 2.5, 0.25),
        run_ = (s0, dir) => {
          for (let i = 0; i < 8; i++) {
            const j = dir > 0 ? i : 7 - i;
            P['f' + i] = max(
              P['f' + i],
              1.0 * beat(s, s0 + j * 0.08, s0 + j * 0.08 + 0.05, s0 + j * 0.08 + 0.08, s0 + j * 0.08 + 0.2),
            );
          }
        };
      run_(0.4, 1);
      run_(1.2, -1);
      if (s > 1.95) for (const i of [0, 2, 4, 6]) P['f' + i] = max(P['f' + i], beat(s, 2.05, 2.1, 2.16, 2.36));
      P.lo += 0.05 * up;
      P.up += 0.12 * up;
      P.rx = -0.05 * up;
      P.rz = 0.05 * sin(s * 5) * up;
      F.mood = s < 2.0 ? 'chuckle' : s < 2.5 ? 'haha' : 'smug';
      F.up = -0.8 * up;
      F.look = s < 1.1 ? mix(0.9, -0.9, clamp01((s - 0.4) / 0.7)) : mix(-0.9, 0.9, clamp01((s - 1.2) / 0.7));
    } else if (c >= 0) {
      const s = c * 4.4,
        l1 = span(s, 0.75, 1.35, 0.14),
        l2 = span(s, 2.05, 2.5, 0.12),
        go = span(s, 2.72, 3.0, 0.08),
        grin = span(s, 3.1, 4.1, 0.2),
        tp = (span(s, 0.1, 0.8, 0.08) + span(s, 1.45, 2.05, 0.08) + 0.9 * grin) * abs(sin(s * 13));
      tail(
        [
          [0.75, 0.5, 0.35, 0.3, 0.3],
          [-0.42, 0.25, 0.25, 0.2, 0.3],
        ],
        ease(s / 0.3) * (1 - ease((s - 4.0) / 0.3)),
      );
      P.tx4 += 0.65 * tp;
      P.ry = mix(P.ry, 0.5, max(l1, l2, go));
      P.y += 0.1 * max(l1, l2);
      if (s > 2.6) {
        sway(-0.35 * go, 0.35 * go);
        P.turn = 0.5 * go;
        P.up += 0.3 * beat(s, 2.66, 2.76, 2.8, 2.88);
        P.lo -= 0.18 * go;
        P.shake = go;
      }
      F.mood = go > 0.3 ? 'rage' : l1 > 0.4 ? 'sniff' : l2 > 0.4 ? 'angry' : grin > 0.4 ? 'sniff' : 'smug';
      F.look = 0.95 * max(l1, l2, go) - 0.8 * (1 - max(l1, l2, go)) * ease(s / 0.3);
      F.up = 0.5 * (1 - max(l1, l2, go));
      F.brow = l1;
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
    M = new T.Matrix4(),
    rest = Object.fromEntries(Object.keys(J).map((n) => [n, J[n].position.clone()])),
    keyRot = J.key.rotation.clone(),
    TIP = [V(0.98, -0.28, 3.05), V(-0.98, -0.28, 3.05), V(1.3, -0.26, 2.5), V(-1.3, -0.26, 2.5)];
  const PIECES = [
      ['body', [0, 0.9, -0.9], [0.0, 0.25, 0], 0.9],
      ['lower', [0.3, 0.2, 1.2], [0, 0.15, 0], 1.4],
      ['upper', [-0.8, 0.3, 2.6], [0.05, -0.3, 0], 3.2],
      ['tail0', [-2.0, 0.5, -2.6], [0, 0.9, 0.2], 2],
      ['tail2', [3.3, 0.4, -2.0], [0, -0.7, 1.5], 3],
      ['tail4', [3.6, 0.3, 2.2], [0, 2.4, 0.1], 4.2],
      ['cylL', [2.6, 0.3, 0.4], [1.57, 0, 0.6], 2.6],
      ['cylR', [-2.7, 0.3, 0.6], [1.57, 0, -0.8], 2.8],
      ['pinL', [1.9, 0.2, 6.0], [0, 0, 1.57], 4],
      ['pinR', [-2.4, 0.2, 5.4], [0, 0.5, 1.57], 4.4],
      ['footFL', [2.9, 0.05, 3.2], [0, 0.6, 0], 2],
      ['footFR', [-2.9, 0.05, 3.0], [0, -0.7, 0], 1.8],
      ['footBL', [1.9, 0.05, -3.4], [0, 2.4, 0], 1.6],
      ['footBR', [-3.4, 0.05, -0.8], [0, -1.4, 0], 1.6],
      ...LEGS.map(([n, s, z], i) => [
        'shin' + n,
        [s * (3.6 - 0.3 * i), 0.3, z * 1.8 + (i % 2) - 0.6],
        [1.57, 0, i],
        2.4,
      ]),
    ],
    HOMES = PIECES.map(([, to]) => V(...to)),
    flying = new Set(PIECES.map((x) => x[0]));
  function apply() {
    const t = P.t,
      sh = P.shake * P.calm;
    J.all.position.set(P.ax, P.ay, P.az);
    J.all.rotation.set(0, P.turn, 0);
    J.body.position.set(P.x, BODY[1] + max(-0.62, P.y + G.y.x), P.z);
    J.body.rotation.set(
      P.rx + G.rx.x + 0.006 * sh * sin(t * 83),
      P.ry,
      P.rz + G.rz.x + 0.008 * sh * sin(t * 71),
      'YXZ',
    );
    J.body.updateMatrix();
    LEGS.forEach(([n, s], i) => {
      const f = J['foot' + n],
        shin = J['shin' + n],
        sl = J['sleeve' + n];
      f.position.set(s * (FOOTX + P['fx' + i]), P['fy' + i], rest['foot' + n].z + P['fz' + i]);
      f.rotation.set(0, s * P['fw' + i], 0);
      shin.position.set(f.position.x, f.position.y + ANKLE, f.position.z);
      w.copy(rest['sleeve' + n])
        .applyMatrix4(J.body.matrix)
        .sub(shin.position);
      const l = w.length();
      shin.quaternion.setFromUnitVectors(YUP, w.divideScalar(l));
      if (l < 0.62) shin.position.addScaledVector(w, l - 0.62).setY(max(0.42, shin.position.y));
      sl.position.copy(rest['sleeve' + n]);
      sl.quaternion.copy(J.body.quaternion).invert().multiply(shin.quaternion);
    });
    J.upper.position.copy(rest.upper);
    J.upper.rotation.set(-(P.up + G.up.x * (P.up > 1 ? 0.3 : 1)), 0, 0);
    J.lower.position.copy(rest.lower);
    let lo = P.lo + G.lo.x;
    for (let n = 0; n < 3; n++) {
      J.lower.rotation.set(lo, 0, P.lr);
      J.lower.updateMatrix();
      M.multiplyMatrices(J.body.matrix, J.lower.matrix);
      let y = 0;
      for (const c of TIP) y = min(y, v.copy(c).applyMatrix4(M).y + P.ay - 0.01);
      if (y >= 0) break;
      lo += y / 2.9;
    }
    for (let i = 0; i < 8; i++) {
      const j = J['t' + i],
        f = P['f' + i];
      j.position.copy(rest['t' + i]);
      j.rotation.set(i === 3 || i === 4 ? -f : 0, 0, i < 3 ? f : i > 4 ? -f : 0);
    }
    for (const [n, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const c = J['cyl' + n],
        r = J['rod' + n],
        pn = J['pin' + n],
        g = P['gone' + n];
      pn.position.copy(rest['pin' + n]);
      pn.quaternion.identity();
      c.position.copy(rest['cyl' + n]);
      v.copy(rest['pin' + n])
        .applyMatrix4(J.lower.matrix)
        .sub(c.position);
      const l = v.length(),
        off = g > 0 ? ease(g / 0.22) : 0;
      q.setFromUnitVectors(DOWN, v.divideScalar(l));
      q1.setFromEuler(eu.set(-0.1 - J.body.rotation.x + 0.5 * exp(-max(0, g) * 2.5) * sin(g * 9), 0, s * 0.05));
      c.quaternion.copy(q).slerp(q1, off);
      r.position.set(0, -mix(l, 1.18, off), 0);
      r.quaternion.identity();
    }
    J.key.position.copy(rest.key);
    J.key.rotation.copy(keyRot);
    J.key.rotateZ(t * 0.7 + G.key.x);
    // The tail, block by block; none of them goes through the floor.
    M.copy(J.body.matrix);
    for (let i = 0; i < 5; i++) {
      const j = J['tail' + i],
        r = 0.74 - 0.06 * i;
      j.position.copy(rest['tail' + i]);
      let x = P['tx' + i] + G.tx[i].x;
      const y = -(P['ty' + i] + G.ty[i].x);
      for (let n = 0; n < 3; n++) {
        j.rotation.set(x, y, 0.006 * sh * sin(t * 90 + i), 'YXZ');
        j.updateMatrix();
        q2;
        const h =
          v.set(0, 0, -LINK - (i === 4 ? PADDLE - 0.05 : 0)).applyMatrix4(A.multiplyMatrices(M, j.matrix)).y + P.ay - r;
        if (h >= -0.001) break;
        x += asin(min(0.9, -h / LINK)) * 1.05;
      }
      M.multiply(j.matrix);
    }
    if (P.lost) {
      drop('pinL', P.goneL, 0);
      drop('pinR', P.goneR, 1);
    }
    me.carts[0].visible = me.carts[1].visible = !!P.helps;
    if (P.helps) {
      ride(J.cartA, P.u);
      ride(J.cartB, (P.u + 0.5) % 1);
    }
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
  const A = new T.Matrix4(),
    a0 = V(),
    LIE = [
      [V(3.0, 0.1, 3.6), Q(0, 0.4, 1.57)],
      [V(-3.0, 0.1, 3.9), Q(0, -0.5, -1.57)],
    ],
    AX = [V(0.3, 0.2, -1).normalize(), V(0.3, -0.2, 1).normalize()];
  function drop(n, s, i) {
    if (s <= 0) return;
    where(J.size, J[n], a0, q);
    const k = toss(v, a0, LIE[i][0], 0.6, 1.5, s);
    q1.setFromAxisAngle(AX[i], (1 - k) * TAU);
    floorOf.place(n, v, q.slerp(LIE[i][1], k).premultiply(q1), flying);
  }
  // A cart on its way over him: up the tail, hop, along his head, hop, down the deck, down the ramp.
  const on = (n, x, y, z) => {
      J[n].updateWorldMatrix(true, false);
      return V(x, y, z).applyMatrix4(A.copy(J.size.matrixWorld).invert().multiply(J[n].matrixWorld));
    },
    WAY = [
      [0, 0],
      [0.07, 1],
      [0.4, 2],
      [0.455, 3],
      [0.6, 4],
      [0.68, 5],
      [0.79, 6],
      [0.9, 7],
      [1, 8],
    ];
  function ride(c, p) {
    const pts = [
      V(0, 0, -9.4),
      on('tail4', 0, 0.24, -LINK - PADDLE * 0.8),
      on('tail0', 0, 0.7, -0.9),
      on('body', 0, 2.4, -0.8),
      on('body', 0, 2.4, 0.55),
      on('upper', 0, 0.2, 0.35),
      on('upper', 0, 0.2, 2.15),
      on('lower', 0, 0.26, 3.0),
      V(0, 0, 5.9),
    ];
    let i = 0;
    while (i < 7 && p > WAY[i + 1][0]) i++;
    const k = clamp01((p - WAY[i][0]) / (WAY[i + 1][0] - WAY[i][0])),
      jump = i === 2 || i === 4;
    v.lerpVectors(pts[i], pts[i + 1], k);
    if (jump) v.y += (i === 2 ? 0.8 : 0.35) * hop(k);
    if (i === 1) v.y = on_tail(v.z) ?? v.y;
    c.position.copy(v);
    u.subVectors(pts[i + 1], pts[i]).normalize();
    const pitch = jump ? 0 : -asin(max(-1, min(1, u.y)));
    c.rotation.set(jump ? 0.25 * sin(k * TAU) : pitch, 0, 0);
    c.scale.setScalar(max(0.001, ease(p / 0.03) * (1 - ease((p - 0.97) / 0.03))));
  }
  const on_tail = (z) => {
    for (let i = 0; i < 5; i++) {
      const a = on('tail' + i, 0, 0.7 - 0.081 * i, 0),
        b = on('tail' + i, 0, 0.65 - 0.081 * i, -LINK);
      if (z <= a.z && z >= b.z) return mix(a.y, b.y, (z - a.z) / (b.z - a.z));
    }
    return null;
  };
  const bv = V(),
    bq = new T.Quaternion(),
    p0 = PIECES.map(() => [V(), new T.Quaternion()]);
  function burst(s) {
    PIECES.forEach(([n], i) => where(J.size, J[n], ...p0[i]));
    PIECES.forEach(([n, , turn, tall], i) => {
      const [at, tq] = p0[i],
        k = toss(bv, at, HOMES[i], 0.6 + (i % 4) * 0.1, tall, s);
      bq.setFromAxisAngle(w.set(sin(i * 2.4), 0.3, cos(i * 2.4)).normalize(), (1 - k) * TAU * (i > 2 ? 1 : 0));
      floorOf.place(n, bv, tq.slerp(Q(...turn), k).premultiply(bq), flying);
    });
  }

  const KEEP = new Set(['t', 'calm', 'lost', 'goneL', 'goneR', 'helps', 'die', 'u']);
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
        old.helps === P.helps
          ? old
          : null;
      if (from) from.turn -= round((from.turn - P.turn) / TAU) * TAU;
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
    stood = [1, 1, 1, 1];
  function tick(dt, camera) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = (me.root.scale.x || 1) * BIG,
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
      top.setFromMatrixPosition(J.body.matrixWorld).divideScalar(size);
      J.body.getWorldQuaternion(turned).invert();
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
      const a = acc.applyQuaternion(turned).multiplyScalar(k),
        held = P.k === 'recover' && P.F.up < -0.3 ? 0.3 : 1;
      run(G.rx, dt, P.rx, -a.z * 0.03);
      run(G.rz, dt, P.rz, a.x * 0.03);
      run(G.y, dt, P.y);
      run(G.up, dt, P.up, a.y * -0.04);
      run(G.lo, dt, P.lo, a.y * 0.03);
      run(G.key, dt, 0, a.z * 0.2);
      for (let i = 0; i < 5; i++) {
        run(G.ty[i], dt, P['ty' + i], a.x * 0.05 * held);
        run(G.tx[i], dt, P['tx' + i], (a.z * 0.03 - a.y * 0.05) * held);
        if (held < 1) G.ty[i].x *= 0.9;
      }
      // Sounds you can see.
      const ph = S.phase,
        big = S.mode !== 'whip',
        p = S.p ?? 0,
        bite = (r, y = 1.1) => fx?.emit('clink', { on: J.upper, at: [0, -0.3, 2.4], r });
      if (cue('snap', big && ph === 'strike' && p > 0.32)) {
        bite(1.2);
        fx?.emit('sparks', { on: J.lower, at: [0, 0.4, 2.8], n: 16, speed: 5 });
        fx?.emit('puff', { on: J.all, at: [0, 0.05, 2.6], n: 10, r: 0.3, speed: 2.6 });
        G.up.v += 5;
      }
      const s = p * RECOVER;
      if (cue('chomp', big && ph === 'recover' && s > 0.46)) {
        fx?.emit('clink', { on: J.lower, at: [1.2, 0.5, 1.6], r: 0.8 });
        G.up.v += 3;
        G.y.v -= 1;
      }
      if (cue('pop', big && ph === 'recover' && s > 2.95)) {
        fx?.emit('puff', { on: J.lower, at: [1.2, 0.5, 1.8], n: 6, r: 0.2, speed: 2 });
        G.rx.v -= 1.5;
      }
      if (cue('whip', !big && ph === 'strike' && p > 0.2))
        fx?.emit('slash', {
          on: J.all,
          at: [0, 1.0, 0],
          axis: [0, 1, 0],
          dir: [0, 0, 1],
          r: 5.2,
          sweep: 3.4,
          wide: 0.2,
        });
      for (const [n, at] of [
        ['toc', 0.3],
        ['toc2', 1.58],
      ])
        if (cue(n, !big && ph === 'recover' && p * 3 > at)) {
          fx?.emit('clink', { on: J.body, at: [0, 2.5, -0.4], r: 0.6 });
          G.y.v -= 1.6;
        }
      if (P.lost) {
        for (const [n, g] of [
          ['pinL', P.goneL],
          ['pinR', P.goneR],
        ]) {
          if (cue('off' + n, g > 0 && g < 9)) {
            fx?.emit('clink', { on: J.lower, at: [n === 'pinL' ? 1.5 : -1.5, 0.1, 1], r: 0.7 });
            G.lo.v += 2;
          }
          if (cue('land' + n, g > 0.6 && g < 9))
            fx?.emit('puff', { on: J.ground, at: LIE[n === 'pinL' ? 0 : 1][0].toArray(), n: 5, r: 0.2, speed: 1.6 });
        }
        if (cue('flop', P.goneR > 0.2 && P.goneR < 9))
          fx?.emit('puff', { on: J.all, at: [0, 0.05, 3], n: 14, r: 0.34, speed: 3 });
        for (let i = 0; i < 8; i++)
          if (cue('tooth' + i, P['f' + i] > 1.35 && P.goneR < 9))
            fx?.emit('sparks', { on: J['t' + i], at: [0, 0.1, 0], n: 3, speed: 1.8, life: 0.25 });
      }
      if (cue('gate', P.k === 'act' && P.up > 1.4))
        fx?.emit('puff', { on: J.body, at: [0, 0.4, 1.2], n: 6, r: 0.22, speed: 2 });
      if (P.k === 'idle' || P.k === 'strike' || P.k === 'panic')
        LEGS.forEach(([, s_], i) => {
          const o = P['fy' + i] < 0.02;
          if (o && !stood[i]) {
            fx?.emit('puff', {
              on: J.all,
              at: [s_ * 2.0, 0.05, rest['foot' + LEGS[i][0]].z + P['fz' + i]],
              n: 2,
              r: 0.14,
              speed: 1,
            });
            G.rz.v -= 0.12 * s_;
          }
          stood[i] = o;
        });
      if (cue('die', P.die > 0.3))
        fx?.emit('blast', { on: J.all, at: [0, 2, 0], r: 1.8, colors: ['red', 'yellow', 'blue', 'steel'] });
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
      G.rx.v += 1.2 * z * power;
      G.rz.v -= 1.2 * x * power;
      G.y.v -= 1.5 * power;
      G.up.v += 3 * power;
      G.lo.v += 1.5 * power;
      G.ty.forEach((g, i) => (g.v += x * power * (1 + i * 0.4)));
      G.tx.forEach((g, i) => (g.v += 0.6 * power * (1 + i * 0.3)));
    },
  };
}
