// How the swingball moves. `aim()` turns a state into plain numbers (where the block is, where the ball is), `apply()` solves the chain, the legs and the arms between them,
// `tick()` lets the springs run. The chain is never longer than it is: what the ball does, the block has to follow.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { ANKLE, BALL, CHAIN, FOOT, HIP, HOOK, LINK, LINKS, RING, STAND, STUDS, TAUT } from './model.js';
import { free as spring, swing as run } from '../../kit/springs.js';
const { exp, floor, hypot, sqrt } = Math,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k;
export const CARD = {
  name: 'Swing Shift',
  line: 'A small pilot whose job is much too big, and he would never say so.',
  weapon: 'Lifts a ball he can hardly carry and swings it at you, until the ball swings him.',
  tool: 'The swing always ends with him on his back over his own ball: knock the cross pin out of the shackle under his belly.',
  helps: 'Flies little ones across a gap in a basket and looks down every second.',
  size: [1.7, 3.75, 11.5],
};
const TIME = {
  notice: 0.8,
  wind: 1.9,
  strike: 3.7,
  recover: 3.0,
  whirl: 5.2,
  disarmed: 6.4,
  surrender: 4.8,
  helps: 4.4,
  die: 3.4,
  stun: 2.4,
  laugh: 2,
  panic: 2.4,
  gasp: 1.0,
  ouch: 0.6,
};
const act = (what, more) => [['act', TIME[what], { extra: { act: what }, ...more }]];
export const REEL = {
  'Swing shift': [
    ['notice', TIME.notice],
    ['wind', TIME.wind],
    ['strike', TIME.strike],
    ['recover', TIME.recover],
  ],
  'Hammer throw': act('whirl'),
  Walk: [['idle', 4.5, { move: 1 }]],
  Fidget: [['idle', 8.8, { calm: true }]],
  Laugh: [['laugh', TIME.laugh]],
  Gasp: [['gasp', TIME.gasp]],
  Panic: [['panic', TIME.panic]],
  Punched: [['ouch', TIME.ouch, { hit: 1 }]],
  Dizzy: [['stun', TIME.stun, { hit: 1 }]],
  Disarmed: act('disarmed'),
  Surrender: act('surrender'),
  Helps: [...act('helps'), ...act('helps')],
  'Knocked out': [['die', TIME.die]],
};

const ring = (u, f = 11, d = 4) => (u < 0 ? 0 : exp(-d * u) * sin(f * u)),
  fall = (u, T0) => (u <= 0 ? 0 : u >= T0 ? 1 : (u / T0) ** 2);
const G = 23,
  REST = [-2.5, 0, 1.5],
  LIFT = 1;
export const pace = 1.9; // units a second
// Through these points, smoothly: keys [[time, x, y, z], ...]
const along = (keys, t) => {
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++)
    if (t < keys[i][0]) {
      const a = keys[i - 1],
        b = keys[i],
        k = ease((t - a[0]) / (b[0] - a[0]));
      return [1, 2, 3].map((j) => mix(a[j], b[j], k));
    }
  return keys[keys.length - 1].slice(1);
};

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 }),
    P0 = {
      x: 0,
      y: STAND,
      z: 0,
      rp: 0,
      rw: 0,
      rr: 0,
      bx: REST[0],
      bh: 0,
      bz: REST[2],
      yL: 0,
      yR: 0,
      tL: 0,
      tR: 0,
      fL: 0,
      fR: 0,
      sL: 0,
      sR: 0,
      air: 0,
      kick: 0,
      mL: 0,
      mR: 0,
      uL: 0,
      uR: 0,
      pL: 0,
      pR: 0,
      key: 0,
      shake: 0,
      knee: 0,
      look: 0,
      up: 0,
      brow: 0,
      glow: 0,
      dizzy: 0,
      slack: 0,
    };
  const KEEP = new Set(['t', 'mood', 'off', 'burst', 'carry', 'calm', 'sL', 'sR', 'fx', 'cx', 'hw']);
  let P = { ...P0 },
    from = null,
    begun = -9,
    wasK = '',
    wasT = -9,
    St = { time: 0 },
    winks = 0,
    went = 0,
    lastFx = '',
    still = true,
    wide = 0.2;
  const K = {
    p: spring(15, 0.16, 0.3),
    r: spring(15, 0.16, 0.3),
    aL: spring(17, 0.12, 0.35),
    aR: spring(16, 0.12, 0.35),
    leg: spring(9, 0.12, 0.7),
    side: spring(9, 0.12, 0.7),
  };
  // At rest: one elbow on the ball, as if it were nothing. His knees know better.
  function lean(t, k = 1) {
    P.rr = 0.1 * k;
    P.x = -0.08 * k;
    P.y = STAND - 0.03 + 0.03 * sin(t * 1.9);
    P.rw = -0.12 * k;
    P.yR = 0.86 * k + 0.02 * sin(t * 1.9);
    P.tR = 0;
    P.yL = -0.12 + 0.05 * sin(t * 1.3);
    P.knee = k * (0.35 + 0.65 * max(0, sin(t * 0.9)) ** 3);
    P.sL = 0.7 * t;
    P.sR = 0.4 * t;
    P.key = 0.6 * t;
  }
  const lift = (k) => {
    P.tL = P.tR = k * LIFT;
  };
  const hang = (x, y, z) => {
    P.x = x;
    P.y = y;
    P.z = z;
    P.air = 1;
  }; // the block flies at this place
  // The ball on the taut chain under the shackle: th = forward, ps = to his left.
  const swing = (th, ps = 0, long = TAUT) => {
    P.bx = P.x + long * sin(ps);
    P.bz = P.z + HOOK[2] + long * sin(th) * cos(ps);
    P.bh = P.y + HOOK[1] - long * cos(th) * cos(ps) - BALL.r;
  };
  const HIGH = BALL.r + TAUT - HOOK[1]; // his middle, when the ball just leaves the floor

  function aim(s) {
    const { time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, reduce = false } = s,
      x = s.extra ?? NONE,
      calm = reduce ? 0.35 : 1;
    P = { ...P0, mood: 'idle', off: x.bare ? 999 : -1, burst: -1, hw: 0, carry: 0, cx: 0, fx: '', t, calm };
    wide = 0.2;
    lean(t);
    const u = p * (TIME[k] ?? 1);
    if (m > 0.01) walk(t, m);
    if (k === 'notice') {
      // Beat 1: up from the elbow, and at once very busy. The fans turn up like two ears.
      const a = ease(p / 0.25),
        h = beat(p, 0.1, 0.25, 0.3, 0.5);
      P.rr *= 1 - a;
      P.x *= 1 - a;
      P.rw *= 1 - a;
      P.yR *= 1 - a;
      P.y += 0.16 * h;
      P.rp = -0.1 * h + 0.1 * ease((p - 0.5) / 0.3);
      P.yL = P.yR = mix(P.yR, 0.25 * beat(p, 0.1, 0.25, 0.4, 0.7), a);
      P.sL = 0.7 * t + 22 * u * u;
      P.sR = 0.4 * t + 22 * u * u;
      P.knee *= 1 - a;
      P.mood = p < 0.3 ? 'shock' : 'angry';
      P.brow = -0.8 * a;
      P.look = -0.8 * beat(p, 0.45, 0.55, 0.7, 0.8);
      P.up = -0.5 * beat(p, 0.45, 0.55, 0.7, 0.8);
    } else if (k === 'wind') heave(u, t);
    else if (k === 'strike') strike(u, t);
    else if (k === 'recover') recover(u, t);
    else if (k === 'laugh') {
      // Every ha lifts him a hand's width: the fans laugh too.
      const on = ease(p / 0.1) * (1 - ease((p - 0.88) / 0.12)),
        h = u * 4.4,
        ha = abs(sin(h * PI));
      P.y += 0.42 * ha * on * calm;
      P.air = clamp01(ha * on * 1.6 - 0.25) * 0.75;
      lift(on);
      P.yR *= 1 - on;
      P.rr = 0.1 * (1 - on) + 0.08 * sin(h * PI) * on;
      P.rp = -0.18 * on;
      P.sL += 9 * u + 1.6 * ha;
      P.sR += 9 * u + 1.6 * ha;
      P.kick = 0.25 * ha * on;
      P.mood = u < 0.3 ? 'chuckle' : sin(h * 2 * PI) > -0.4 ? 'haha' : 'chuckle';
      P.knee = 0;
    } else if (k === 'gasp') {
      // Straight up, as far as the chain goes. Clank.
      const a = beat(p, 0, 0.16, 0.3, 0.52),
        b = max(0, u - 0.17);
      wide = 0.05;
      hang(-0.5 * a, STAND + 2.35 * a + 0.12 * ring(b, 34, 9), 0.4 * a);
      P.air = clamp01(a * 3);
      lift(1 - ease((p - 0.6) / 0.3));
      P.yR = 0.86 * ease((p - 0.65) / 0.3);
      P.rr = 0.1 * ease((p - 0.65) / 0.3) - 0.16 * a;
      P.kick = 0.5 * ring(b, 20, 6);
      P.sL += 40 * u;
      P.sR += 40 * u;
      P.shake = 0.6 * a;
      P.mood = p < 0.75 ? 'shock' : 'stun';
      P.brow = a;
      P.fx = p > 0.17 ? 'clank' : '';
    } else if (k === 'panic') panic(p, u, calm);
    else if (k === 'ouch') {
      const a = x.from || 0,
        h = beat(p, -0.02, 0.05, 0.12, 0.5),
        r = ring(u - 0.12, 17, 5);
      P.rp = (-0.32 * h + 0.12 * r) * cos(a);
      P.rr = 0.1 * p + (0.3 * h - 0.12 * r) * sin(a);
      P.z = -0.35 * h * cos(a);
      P.x = -0.3 * h * sin(a);
      P.y -= 0.12 * h;
      P.yL = 0.5 * h;
      P.yR = 0.86 * p + 0.5 * h;
      P.uL = 0.25 * h;
      P.pL = -0.5 * h;
      P.mood = 'stun';
      wide = 0.05;
    } else if (k === 'stun') {
      const on = ease(p / 0.08) * (1 - ease((p - 0.86) / 0.14)),
        a = u * 4.4;
      P.rr = 0.1 + 0.16 * sin(a) * on;
      P.rp = 0.15 * cos(a) * on;
      P.x = -0.08 + 0.2 * sin(a) * on * -1;
      P.z = 0.15 * cos(a) * on;
      P.y -= 0.12 * on;
      P.yL = 0.5 * on * (1 + sin(a * 1.5)) * 0.6;
      P.tL = 0.5 * sin(a * 0.8) * on;
      P.yR = 0.86 + 0.15 * sin(a) * on;
      P.knee = on;
      P.dizzy = on;
      P.mood = p < 0.2 ? 'stun' : 'dazed';
      P.look = sin(a);
      P.up = cos(a);
    } else if (k === 'die') end(u, t, calm);
    else if (k === 'sleep') {
      const b = sin(t * 1.4);
      P.y = STAND - 0.14 + 0.04 * b;
      P.rr = 0.17;
      P.rp = 0.12;
      P.knee = 0;
      P.sL = P.sR = 0;
      P.mood = 'sleepy';
    } else if (k === 'held' || k === 'thrown') {
      P.air = 1;
      P.y = STAND + 0.4;
      lift(0.5);
      P.yL = 0.5 * sin(t * 16) * calm;
      P.yR = -0.5 * sin(t * 16) * calm;
      P.kick = sin(t * 14) * calm;
      P.sL = P.sR = 20 * t;
      P.shake = 0.4;
      P.mood = 'shock';
      P.bx = 0;
      P.bz = 0.2;
      P.bh = -3.9;
    } else if (k === 'act')
      (({ whirl, disarmed, surrender, helps })[x.act] ?? (() => {}))(u * (TIME[x.act] ?? 1), t, calm);
    else if (k === 'idle' && x.calm) fidget(t);
    if (k === 'idle' && flash > 0.42) P.mood = 'stun';
  }
  // He leans into the chain like a barge man. The ball lies still until it has had enough of that, and then it comes, all at once.
  const TUG = 0.95,
    STEP = (pace * TUG) / 2;
  function walk(t, m) {
    const d = still ? pace * m * t : went,
      u = (d / (pace * TUG)) % 1,
      v = u < 0 ? u + 1 : u,
      slip = ease((v - 0.68) / 0.28),
      T1 = pace * TUG,
      pull = clamp01(v / 0.65) * (1 - slip);
    wide = 0.4;
    P.bz = mix(P.bz, -3.15 - T1 * v + T1 * slip, m);
    P.bx = mix(P.bx, -0.25 + 0.12 * sin((d / T1) * 2 * PI), m);
    P.rp = mix(0, 0.2 + 0.2 * pull, m);
    P.rr = mix(0.1, 0.06 * sin((d / T1) * 2 * PI), m);
    P.rw *= 1 - m;
    P.x = 0;
    P.z = m * (0.25 - 0.22 * pull + 0.12 * slip * (1 - slip) * 4);
    P.y = STAND - m * (0.1 * pull + 0.06);
    P.yL = P.yR = mix(P.yR, -0.35 - 0.12 * pull, m);
    P.tL = P.tR = 0.12 * m;
    P.sL = P.sR = 13 * d;
    P.knee = 0;
    P.mood = v < 0.72 ? 'grit' : 'stun';
    P.brow = -0.7 * (1 - slip);
    P.shake = 0.35 * pull * m;
    P.up = -0.2;
    P.fx = m > 0.5 && v > 0.7 ? 'tug' : '';
    P.key = 1.5 * t;
    for (const [k, h] of [
      ['L', 0],
      ['R', 0.5],
    ]) {
      const q = (((d / (2 * STEP) + h) % 1) + 1) % 1,
        st = 0.62;
      P['m' + k] = m * (q < st ? STEP * st - 2 * STEP * q : mix(-STEP * st, STEP * st, ease((q - st) / (1 - st))));
      P['u' + k] = q < st ? 0 : m * 0.42 * sin((PI * (q - st)) / (1 - st));
      P['p' + k] = q < st ? 0 : m * 0.4 * sin((2 * PI * (q - st)) / (1 - st));
    }
  }
  // Beat 2: full power. Up he goes, until the chain says no. Beat 3: he hangs there and pulls; the ball thinks about it, comes, and swings back behind him.
  function heave(u, t) {
    const up = ease((u - 0.12) / 0.34),
      c = u - 0.46,
      snap = ring(c, 21, 6),
      on = clamp01(c / 0.45),
      take = ease((u - 0.98) / 0.42),
      back = ease((u - 1.4) / 0.42),
      over = ease((u - 0.75) / 0.5);
    wide = 0.12;
    lift(ease(u / 0.2));
    P.knee = 0;
    P.yL = P.yR = 0.12 * snap - 0.18 * back;
    P.sL = P.sR = 60 * u + 12 * u * u;
    P.rr = 0;
    const X = mix(-1.0 * up, 0, take),
      Y =
        STAND +
        (HIGH - 1.28 - STAND) * up +
        1.08 * over +
        0.2 * ease((u - 0.98) / 0.25) -
        0.25 * abs(snap) * (c > 0 ? 1 : 0);
    hang(X, Y, 0.45 * up * (1 - take));
    P.air = ease((u - 0.1) / 0.1);
    P.kick = 0.55 * snap + 0.3 * sin(u * 18) * on * (1 - take);
    P.shake = 0.9 * on * (1 - take * 0.6);
    if (u < 1.0) {
      P.bx = REST[0];
      P.bz = REST[2];
      P.bh = 0;
    } else {
      swing(-0.98 * back, 0, TAUT);
      const j = ease((u - 1.0) / 0.32);
      P.bx = mix(REST[0], P.bx, j);
      P.bz = mix(REST[2], P.bz, j);
      P.bh = mix(0.0, max(0.05, P.bh), ease((u - 1.0) / 0.2)) + 0.12 * sin(PI * j);
    }
    P.z += 0.55 * back;
    P.rp = 0.12 * on * (1 - back) + 0.3 * back;
    P.mood = u < 0.46 ? 'angry' : c < 0.22 ? 'shock' : 'grit';
    P.brow = -1;
    P.up = c > 0.2 && u < 1.4 ? -0.9 : 0;
    P.look = c > 0.2 && u < 1.2 ? -0.5 : 0;
    P.glow = 0.4 * back;
    P.fx = c > 0 ? 'clank' : up > 0.05 ? 'start' : '';
    void t;
  }
  // Beat 4: forward over the floor, back, and once more with everything. The ball likes it. He has been in charge until here.
  const SLAM = 1.36,
    DOWN = 1.74,
    LAND = [0, 0, 1.5]; // the ball strikes, he lands on it
  const flat = [0, 2.86, 3.45, -1.16]; // how he lies: x, y, z, pitch
  function strike(u, t) {
    const th = u < 0.5 ? mix(-0.98, 0.95, ease(u / 0.5)) : mix(0.95, -1.22, ease((u - 0.5) / 0.46)),
      go = ease(((u - 0.96) / (SLAM - 0.96)) * 0.92);
    wide = 0.06;
    lift(1);
    P.sL = P.sR = 60 * u;
    P.knee = 0;
    P.rr = 0;
    hang(0, HIGH + 0.12, 0.55 * sin(-th) - 0.0);
    P.rp = -0.3 * th * -1;
    P.rp = -0.26 * sin(th);
    P.kick = -0.7 * sin(th);
    P.yL = P.yR = 0.2 * sin(th);
    swing(th);
    P.glow = 0.5;
    P.brow = -1;
    P.mood = u < 0.45 ? 'bellow' : u < 0.96 ? 'grit' : 'bellow';
    if (u >= 0.96 && u < SLAM) {
      const a = (u - 0.96) / (SLAM - 0.96),
        b = mix(-1.22, 2.0, a ** 1.6);
      P.z = 0.55 * sin(1.22) * (1 - go) + 1.1 * a * a;
      P.y = HIGH + 0.12 - 0.3 * a * a;
      P.rp = mix(0.24, -0.55, a);
      swing(b);
      const j = ease((a - 0.6) / 0.4);
      P.bx = 0;
      P.bh = mix(P.bh, 0, j);
      P.bz = mix(P.bz, LAND[2], j);
      P.kick = mix(0.66, 1.1, a);
      P.glow = 0.9;
    }
    if (u >= SLAM) {
      // Beat 5: the ball has landed. He has not. Then he has.
      const a = clamp01((u - SLAM) / (DOWN - SLAM)),
        v = u - DOWN,
        y0 = HIGH - 0.18,
        legs = v > 0.45 ? 0.5 * sin((v - 0.45) * 15) * exp(-1.1 * (v - 0.45)) + 0.0 : 0;
      P.bx = LAND[0];
      P.bh = 0.12 * abs(ring(u - SLAM, 13, 6));
      P.bz = LAND[2];
      P.x = 0;
      P.z = mix(1.1, flat[2], a);
      P.y = mix(y0, flat[1], a * a) + 0.5 * sin(PI * a) + (v > 0 ? 0.22 * abs(ring(v, 13, 5)) : 0);
      P.rp = mix(-0.55, flat[3], a) + 0.09 * ring(v, 16, 5);
      const limp = ease(v / 0.25);
      P.tL = mix(1, 0.35, limp);
      P.tR = mix(1, 0.5, limp);
      P.yL = -0.75 * limp + 0.2 * ring(v, 14, 4);
      P.yR = -0.65 * limp - 0.2 * ring(v, 13, 4);
      P.sL = P.sR = 60 * min(u, DOWN) + 25 * (1 - exp(-3 * max(0, v)));
      P.kick = 1.1 * (1 - a) + 0.15 + legs + 0.6 * ring(v, 12, 4);
      P.glow = 0.9 * (1 - a);
      P.shake = 0;
      P.mood = a < 1 ? 'shock' : v < 0.3 ? 'stun' : v < 1.15 ? 'dazed' : 'grit';
      P.brow = 0.6;
      P.look = v > 0.3 && v < 1.15 ? sin(v * 8) : 0;
      P.up = 0;
      P.rr = 0.07 * ring(v - 0.4, 9, 1.4);
      const try1 = beat(v, 0.55, 0.72, 0.8, 0.9),
        try2 = beat(v, 1.12, 1.32, 1.46, 1.56),
        up2 = try1 + 1.35 * try2,
        pedal = span(v, 0.5, 0.9, 0.06) + span(v, 1.06, 1.56, 0.06),
        drop2 = ring(v - 0.9, 24, 9) + 1.3 * ring(v - 1.56, 24, 9);
      P.rp += 0.26 * up2 - 0.09 * drop2;
      P.y += 0.16 * up2 + 0.08 * abs(drop2);
      P.yL += 0.55 * up2 + 0.12 * drop2;
      P.yR += 0.5 * up2 - 0.12 * drop2;
      P.kick += 0.35 * up2 + 0.45 * sin(v * 26) * pedal;
      P.sL += 9 * ease((v - 0.55) / 0.3) + 14 * ease((v - 1.12) / 0.4);
      P.sR = P.sL;
      P.shake = 0.7 * up2;
      if (a >= 1 && v > 0.5) P.mood = up2 > 0.35 ? 'grit' : drop2 && v < 1.75 && abs(drop2) > 0.25 ? 'stun' : 'dazed';
      P.fx = v > 0 ? 'thud' : 'slam';
    }
    void t;
  }
  // Beat 6: up by himself, never mind. Three tugs, heave, and the ball stands where it stood. The elbow: past it. The elbow.
  function recover(u, t) {
    const off = ease((u - 0.25) / 0.75),
      arc = sin(PI * clamp01((u - 0.25) / 0.75)),
      gone = ease((u - 0.2) / 0.3),
      stand = ease((u - 0.95) / 0.18),
      tugs = [1.2, 1.55, 1.9].reduce((s, a) => s + ease((u - a - 0.1) / 0.16) / 3, 0),
      pull = [1.2, 1.55, 1.9].reduce((s, a) => s + beat(u, a - 0.08, a + 0.06, a + 0.12, a + 0.28), 0),
      slip = beat(u, 2.3, 2.42, 2.46, 2.66),
      put = ease((u - 2.62) / 0.26);
    const x0 = P.x,
      y0 = P.y,
      yR = P.yR,
      rr = P.rr,
      rw = P.rw;
    P.x = mix(0, x0, put) - 0.35 * slip;
    P.y =
      mix(mix(flat[1], STAND, off) + 1.7 * arc, y0, put) -
      0.1 * pull -
      0.16 * slip -
      0.14 * beat(u, 0.98, 1.05, 1.08, 1.25);
    P.z = mix(flat[2], 0, off) - 0.0 * pull;
    P.rp = mix(flat[3], 0, ease((u - 0.2) / 0.5)) + 0.18 * arc * (off > 0.5 ? 1 : 0) - 0.2 * pull;
    P.rw = mix(-0.5 * span(u, 1.1, 2.2, 0.15), rw, put);
    P.rr = rr * put - 0.1 * pull + 0.3 * slip;
    P.air = 1 - stand;
    P.kick = 0.9 * beat(u, 0, 0.12, 0.2, 0.5) - 0.4 * arc;
    P.tL = mix(0.35, 1, gone) * (1 - stand);
    P.tR = mix(0.5, 1, gone) * (1 - stand);
    P.yL = mix(-0.75, 0, gone) + 0.25 * pull;
    P.yR = mix(mix(-0.65, 0, gone), yR, max(put, 0)) + 0.25 * pull + 0.75 * slip;
    P.sL = 0.7 * t + 26 * u;
    P.sR = 0.4 * t + 26 * u;
    P.bx = mix(LAND[0], REST[0], tugs);
    P.bz = mix(LAND[2], REST[2], tugs) - 0.45 * sin(PI * tugs);
    P.bh = 0.05 * pull;
    P.knee = put;
    P.uL = 0.12 * pull;
    P.mood = u < 0.3 ? 'grit' : u < 1.1 ? 'shock' : u < 2.25 ? 'grit' : u < 2.6 ? 'shock' : 'smug';
    P.brow = u < 2.25 ? -0.5 : 0.4;
    P.look = u > 2.65 ? 0.8 : u > 1.1 && u < 2.2 ? -0.6 : 0;
    P.up = u > 1.1 && u < 2.2 ? -0.4 : 0;
    P.fx = u > 1.95 ? 'tug3' : u > 1.6 ? 'tug2' : u > 1.25 ? 'tug' : u > 0.95 ? 'land' : '';
    if (u < 0.05) wide = 0.05;
  }
  // ---- the trick. Boots down, and round, and round. He lets go of nothing, so when he stops, the ball does not; and then it is he who goes round.
  function whirl(u, t, calm) {
    const x0 = { ...P },
      wind = ease(u / 0.6),
      spinUp = clamp01((u - 0.6) / 1.5),
      turns = u < 0.6 ? 0 : u < 2.1 ? (7.6 * (u - 0.6) ** 2) / 3 : 5.7 + 7.6 * min(u - 2.1, 1.55),
      home = ease((u - 4.45) / 0.55),
      swap = ease((u - 2.55) / 0.5),
      S = 4.55,
      A = 0.55 * -1 + turns + (u > 3.65 ? 0.5 * (1 - exp(-6 * (u - 3.65))) : 0),
      dx = sin(A),
      dz = cos(A),
      hi = ease((u - 0.95) / 0.8) * (1 - ease((u - 2.6) / 0.28));
    wide = 0.2;
    // Two weights on one chain: first he is the middle, then the ball is.
    const cx = 0,
      cz = 0,
      rb = S * (1 - swap) * mix(0.64, 1, ease((u - 0.5) / 0.6)),
      rm = S * 0.92 * swap;
    P.bx = mix(REST[0], cx + dx * rb, wind);
    P.bz = mix(REST[2], cz + dz * rb, wind);
    P.bh = 1.25 * hi + 0.12 * abs(ring(u - 2.9, 14, 6));
    P.x = cx - dx * rm;
    P.z = cz - dz * rm;
    const f = u - 3.65,
      fly_ = ease((u - 2.5) / 0.3) * (1 - fall(f + 0.12, 0.3));
    P.rw = mix(x0.rw, A, wind);
    P.y =
      STAND -
      0.12 * spinUp * (1 - swap) +
      1.5 * fly_ -
      0.95 * fall(f + 0.12, 0.3) +
      (f > 0.18 ? 0.25 * abs(ring(f - 0.18, 12, 5)) : 0);
    P.air = max(ease((u - 2.45) / 0.15), 0);
    P.rp = -0.32 * spinUp * (1 - swap) - 1.05 * fly_ + 0.0;
    P.rr = 0;
    P.knee = 0;
    lift(0.0);
    P.yL = mix(x0.yL, -0.2, wind);
    P.yR = mix(x0.yR, -0.2, wind);
    P.fL = 0.7 * wind * (1 - swap);
    P.fR = -0.7 * wind * (1 - swap);
    P.sL = 26 * u;
    P.sR = 26 * u;
    P.kick = 1.2 * fly_ + 0.95 * ease((f - 0.02) / 0.12);
    if (u < 2.5) {
      const q = turns / 0.9;
      for (const [k, h] of [
        ['L', 0],
        ['R', 0.5],
      ]) {
        const w = (q + h) % 1;
        P['u' + k] = 0.3 * max(0, sin(w * 2 * PI)) * ease((u - 0.6) / 0.2);
      }
    }
    P.hw = u < 2.7 ? P.rw * wind : 0;
    if (home > 0) {
      const lx = P.x,
        lz = P.z,
        up_ = sin(PI * home),
        da = Math.atan2(sin(P.rw), cos(P.rw));
      P.x = mix(lx, x0.x, home);
      P.z = mix(lz, 0, home);
      P.y = mix(P.y, x0.y, home) + 0.8 * up_;
      P.rw = mix(da, x0.rw, home);
      P.air = 1 - ease((home - 0.75) / 0.25);
      P.kick *= 1 - home;
      P.bx = mix(P.bx, REST[0], home);
      P.bz = mix(P.bz, REST[2], home);
      P.yR = mix(P.yR, x0.yR, home);
      P.rr = 0.1 * home;
    }
    P.dizzy = span(u, 3.75, 4.75, 0.2);
    P.mood =
      u < 0.5 ? 'angry' : u < 2.4 ? (u < 1.4 ? 'grit' : 'bellow') : u < 3.6 ? 'shock' : u < 4.6 ? 'dazed' : 'grit';
    P.glow = 0.5 * span(u, 1.2, 2.4, 0.3);
    P.brow = u < 2.4 ? -1 : 0.6;
    P.look = u > 3.7 && u < 4.6 ? sin(u * 9) : 0;
    P.fx = u > 4.4 ? 'up' : f > 0.18 ? 'sit' : u > 2.86 ? 'slam2' : u > 2.45 ? 'jerk' : '';
    void t;
    void calm;
  }
  // Away! Away! As far as the chain goes, in every direction there is.
  function panic(p, u, calm) {
    const on = ease(p / 0.09) * (1 - ease((p - 0.88) / 0.12)),
      a = u * 5.4,
      x0 = P.x,
      y0 = P.y;
    lift(ease(p / 0.07) * (1 - ease((p - 0.9) / 0.1)));
    P.x = mix(x0, REST[0] + 1.35 * cos(a) + 1.1, on);
    P.z = mix(0, 1.2 + 1.5 * sin(a), on);
    P.y = mix(y0, 5.5 + 0.35 * sin(u * 11), on);
    P.air = clamp01(on * 5);
    P.rr = mix(0.1, 0.3 * cos(a), on);
    P.rp = 0.25 * sin(a) * on;
    P.rw = 0.5 * sin(a * 0.5) * on;
    P.yR *= 1 - on;
    P.kick = 0.8 * sin(u * 21) * on * calm;
    P.sL = 60 * u;
    P.sR = 60 * u;
    P.shake = 0.7 * on;
    P.mood = (u * 2.6) % 1 < 0.65 ? 'shock' : 'stun';
    P.brow = on;
    P.look = sin(a);
    P.knee = 0;
    P.fx = on > 0.2 ? 'start' : '';
  }
  // ---- the pin is out. For the first time in his life he weighs nothing: up, out of the picture, a bump; down like a leaf. Then he stands as he always stands, one elbow on the ball.
  function disarmed(u, t, calm) {
    P.off = u;
    const x0 = { ...P },
      go = u - 0.1,
      up = clamp01(go / 0.5),
      hit = u - 0.78,
      down = clamp01((u - 1.05) / 1.35),
      sway = sin(down * 4 * PI) * (1 - down * 0.5),
      l = u - 2.4,
      tough = span(u, 2.75, 3.75, 0.15),
      el = ease((u - 3.95) / 0.3),
      tip = fall(u - 4.35, 0.42),
      lie = u - 4.77;
    wide = 0.05;
    const yy =
      u < 1.05
        ? STAND -
          0.15 * beat(u, 0, 0.06, 0.08, 0.14) +
          9.2 * (1 - (1 - up) ** 2.2) -
          0.7 * beat(hit, 0, 0.04, 0.06, 0.3)
        : mix(STAND + 9.2, STAND, 1 - (1 - down) ** 1.0);
    P.y = yy + (l > 0 ? -0.2 * beat(l, 0, 0.05, 0.08, 0.3) : 0);
    P.air = l > 0 ? 1 - ease(l / 0.06) : ease(go / 0.05);
    P.knee = 0;
    lift(l < 0 ? 1 : 1 - ease(l / 0.25));
    P.yL = 0.3 * sway - 0.5 * ease(hit / 0.1) * (1 - down) - 0.1;
    P.yR = -0.3 * sway - 0.5 * ease(hit / 0.1) * (1 - down) - 0.1;
    P.rr = 0.38 * sway;
    P.x = 0.95 * sin(down * 4 * PI + 0.5) * (1 - down) * down * 3 * 0.8;
    P.kick = 0.5 * sway + 0.8 * beat(hit, 0, 0.05, 0.1, 0.4);
    P.rp = 0;
    P.rw = 0;
    P.sL = P.sR = 50 * min(u, 0.8) + 9 * u;
    P.mood =
      u < 0.15
        ? 'shock'
        : u < 0.75
          ? 'haha'
          : u < 1.2
            ? 'ko'
            : u < 2.4
              ? 'shock'
              : u < 2.7
                ? 'stun'
                : u < 3.8
                  ? 'angry'
                  : u < 4.35
                    ? 'smug'
                    : 'shock';
    P.brow = tough > 0.3 ? -1 : 0.5;
    if (l > 0.25) {
      // Tough: both fans up like fists; that alone nearly lifts him off again.
      const hop = span(u, 3.05, 3.45, 0.1);
      P.yL = P.yR = 0.9 * tough - 0.1 * (1 - tough);
      P.fL = -0.9 * tough;
      P.fR = 0.9 * tough;
      P.y += 0.38 * hop;
      P.air = hop;
      P.rp = 0.16 * tough;
      P.kick = 0.3 * sin(u * 24) * hop;
      P.sL = P.sR = 47 + 9 * u + 14 * tough;
      if (u > 3.8) {
        P.rr = mix(0, 0.12, el);
        P.x = -0.1 * el;
        P.yR = mix(0.0, x0.yR, el);
        P.yL = x0.yL * el;
        P.fL = P.fR = 0;
      }
      if (tip > 0) {
        P.rr = 0.12 + 1.42 * tip - 0.08 * abs(ring(lie, 14, 5)) * (lie > 0 ? 1 : 0);
        P.x = -0.1 - 1.75 * tip;
        P.y = mix(STAND, 1.98, tip ** 1.3) + (lie > 0 ? 0.1 * abs(ring(lie, 14, 5)) : 0);
        P.air = ease(tip / 0.3);
        const race = span(lie, 0.42, 1.12, 0.1),
          lift1 = beat(lie, 0.6, 0.85, 1.0, 1.12),
          thump = ring(lie - 1.12, 22, 9);
        P.kick = 0.25 * ring(lie, 10, 3) + 0.8 * sin(lie * 21) * race;
        P.rr -= 0.2 * lift1 + 0.05 * thump;
        P.y += 0.2 * lift1 + 0.1 * abs(thump);
        P.yL = 0.4 * lift1 + 0.2 * thump;
        P.sL += 34 * ease((lie - 0.4) / 0.75);
        P.shake = 0.8 * race;
        P.yR = mix(x0.yR, 1.8, tip);
        P.look = lie > 0.35 ? -0.8 * sin((lie - 0.35) * 5) : 0;
        P.mood = lie < 0.1 ? 'shock' : lie < 0.4 ? 'stun' : lie < 1.12 ? 'grit' : lie < 1.3 ? 'stun' : 'sniff';
        P.brow = 1;
      }
    }
    P.fx = lie > 0 ? 'side' : l > 0 ? 'land' : hit > 0 ? 'bump' : u > 0.1 ? 'free' : '';
    void calm;
    void t;
  }
  // ---- he gives up: two round shields before his face. One blade moves aside, and there is an eye.
  function surrender(u, t, calm) {
    P.off = 999;
    const shut = ease(u / 0.22),
      openR = ease((u - 3.35) / 0.4),
      openL = ease((u - 3.95) / 0.45),
      fear = beat(u, 0.3, 0.36, 0.72, 0.84) + beat(u, 1.06, 1.12, 1.4, 1.5) + 0.8 * beat(u, 2.46, 2.52, 2.72, 2.86),
      peek = ease((u - 1.5) / 0.4) - beat(u, 2.42, 2.48, 2.62, 2.9),
      cL = shut * (1 - openL),
      cR = shut * (1 - openR);
    wide = 0.12;
    P.x = 0;
    P.rr = 0.06 * peek * (1 - openR);
    P.rw = 0;
    P.rp = 0.1 * shut - 0.08 * openL;
    P.y = STAND - 0.14 * shut + 0.12 * openL;
    P.knee = 1.5 * shut * (1 - openL) * (0.5 + fear) * calm;
    P.shake = 1.1 * fear * shut * calm;
    P.rr += 0.02 * sin(t * 62) * fear * shut * calm;
    P.look = 0;
    const rattle = 0.035 * sin((t - 0.04) * 62) * fear * shut * calm;
    P.yL = 1.79 * cL - 0.1 + rattle;
    P.yR = 1.79 * cR - 0.1 - 0.42 * peek * (1 - openR) - rattle;
    P.fL = -1.69 * cL;
    P.fR = 1.69 * cR;
    P.sL = 0.06 * sin(t * 57) * fear;
    P.sR = 0.785 * peek + 0.06 * sin(t * 57 + 1) * fear;
    P.mood = u < 0.1 ? 'shock' : u < 1.4 ? 'stun' : u < 3.2 ? 'shock' : 'sniff';
    P.brow = 1;
    P.look = 0.8 * sin((u - 1.6) * 5) * span(u, 1.9, 2.4, 0.1) + 0.0;
    P.up = 0.3;
    P.key = 0;
    void t;
  }
  // ---- later. A basket hangs where the ball was. Over he goes, and looks down; over he goes, and looks down.
  function helps(u) {
    P.off = 999;
    P.off = -1;
    P.carry = 1;
    const X = 2.7,
      a = (u - 0.75) / 1.45,
      b = (u - 2.95) / 1.45,
      k = u < 2.2 ? ease(a) : 1 - ease(b),
      arc = sin(PI * clamp01(u < 2.2 ? a : b)),
      dir = u < 2.2 ? 1 : -1,
      w = clamp01(u < 2.2 ? a : b),
      sw = sin(2 * PI * w) * (w > 0 && w < 1 ? 1 : 0);
    hang(mix(-X, X, k), 0.1 + 3.6 - HOOK[1] + 0.28 + 1.0 * arc, 0);
    P.cx = -0.16 * sw * dir;
    lift(1);
    P.rr = -0.14 * sw * dir;
    P.rp = 0.14 + 0.1 * arc;
    P.yL = P.yR = 0.05 * sin(u * 6);
    P.sL = P.sR = 14 * PI * u;
    P.kick = 0.3 + 0.25 * sw;
    P.up = -1;
    P.look = -0.3 * dir * arc;
    P.mood = arc > 0.05 ? 'sniff' : 'chuckle';
    P.brow = 0.8 * arc + 0.2;
    P.rp += 0.12 * (beat(u, 0.15, 0.3, 0.4, 0.6) + beat(u, 2.35, 2.5, 2.6, 2.8));
    P.knee = 0;
    P.fx = '';
  }
  // ---- both fans go home without him. And then the ball, which had stopped long ago, comes rolling.
  const POP = 0.95,
    ROLL = 2.25;
  function end(u, t, calm) {
    const jerks = [
        [0.12, 0.15],
        [0.38, 0.22],
        [0.64, 0.34],
      ].reduce((s, [a, h]) => s + h * ease((u - a) / 0.07) + 0.45 * h * beat(u, a, a + 0.07, a + 0.08, a + 0.22), 0),
      top = STAND + 0.71,
      hold = ease(u / 0.3) * (1 - ease((u - POP) / 0.1)),
      g = u - POP,
      r = u - ROLL,
      sit = fall(g, 0.3),
      back = fall(r, 0.36);
    P.burst = g;
    P.shake = 1.3 * hold * ease(u / 0.8) * calm;
    P.rr = 0;
    P.x = 0;
    P.rw = 0;
    P.y = STAND + jerks;
    P.air = ease((jerks - 0.02) / 0.12);
    P.kick = 0.45 * sin(u * 19) * P.air;
    P.rr = 0.05 * jerks * sin(u * 27);
    lift(0.75 * ease(u / 0.12) * (1 - ease(g / 0.15)));
    P.yL = P.yR = (0.06 + 0.2 * jerks) * hold * sin(t * 40);
    P.sL = P.sR = 40 * u * u;
    P.knee = 0;
    P.glow = 0.5 * hold;
    P.mood =
      u < 0.12 ? 'stun' : u < 0.64 ? 'grit' : u < POP + 0.3 ? 'shock' : r < -0.35 ? 'dazed' : r < 0 ? 'shock' : 'ko';
    P.brow = 0.6;
    if (g > 0) {
      P.y = mix(top, 1.97, sit) + (g > 0.3 ? 0.2 * abs(ring(g - 0.3, 13, 5)) : 0);
      P.air = 1;
      P.kick = 1.1;
      P.dizzy = r < -0.35 ? 1 : 0;
      const k = clamp01((g - 0.45) / (ROLL - POP - 0.45)),
        m = k * k;
      P.bx = mix(REST[0], -0.35, m);
      P.bz = mix(REST[2], 4.0, sin(PI * k * 0.5) ** 1.3) - 1.0 * m;
      P.look = -0.8 * span(u, 1.7, ROLL, 0.15);
      if (r > 0) {
        P.rp = -1.45 * back + 0.1 * abs(ring(r - 0.36, 12, 5));
        P.z = -0.9 * back;
        P.y = mix(1.97, 1.68, back) + 0.55 * sin(PI * back) * 0.6 + (r > 0.36 ? 0.12 * abs(ring(r - 0.36, 12, 5)) : 0);
        P.kick = 1.1 - 0.5 * ring(r, 9, 3);
        P.bz = 3.0 + 0.25 * ease(r / 0.6);
      }
    }
    P.fx = r > 0.36 ? 'fell' : r > 0 ? 'bonk' : g > 0.3 ? 'sat' : g > 0 ? 'pop' : '';
  }
  // ---- between fights. The elbow slips; nobody saw it. Then a little air, a little more, too much.
  function fidget(t) {
    const a = now(t, 8.8, 1.9, 0.9),
      c = now(t, 8.8, 4.0, 4.2);
    if (a >= 0) {
      const u = a * 1.9,
        sl = beat(u, 0.1, 0.24, 0.34, 0.75),
        ok = span(u, 0.75, 1.7, 0.15);
      P.rr += 0.3 * sl;
      P.x -= 0.32 * sl;
      P.y -= 0.18 * sl;
      P.yR += 0.65 * sl;
      P.yL -= 0.5 * sl;
      P.uL = 0.45 * sl;
      P.pL = 0.3 * sl;
      P.knee = 0;
      P.mood = u < 0.1 ? 'idle' : u < 0.7 ? 'shock' : 'smug';
      P.look = ok * sin((u - 0.75) * 9);
      P.up = 0.4 * ok;
      P.brow = 0.4 * ok;
      P.key += 0.5 * ok;
    } else if (c >= 0) {
      const u = c * 4.0,
        on = ease(u / 0.4) * (1 - ease((u - 3.15) / 0.3)),
        more = ease((u - 1.5) / 0.5) * (1 - ease((u - 2.75) / 0.08)),
        oops = beat(u, 2.62, 2.8, 2.95, 3.4),
        s0 = 0.7 * t;
      P.yL = mix(P.yL, 1.05, on);
      P.fL = -2.35 * on;
      P.rw += 0.1 * on;
      P.sL = s0 + 6 * u * on + 20 * max(0, min(u, 2.8) - 1.5) ** 2 * (u < 3.4 ? 1 : 1 - ease((u - 3.4) / 0.5));
      P.rp = -0.05 * on - 0.12 * more - 0.3 * oops;
      P.z = -0.12 * more - 0.35 * oops;
      P.uL = 0.4 * oops;
      P.uR = 0.0;
      P.pL = -0.5 * oops;
      P.y -= 0.06 * oops;
      P.shake = 0.35 * more;
      P.mood = u < 0.3 ? 'idle' : u < 1.6 ? 'sleepy' : u < 2.6 ? 'sniff' : u < 3.2 ? 'shock' : 'smug';
      P.look = 0.5 * on;
      P.brow = 0.4 * on;
      P.knee = 0;
    }
  }

  // ---- numbers into joints
  const keyAt = J.key.position.clone(),
    keyQ = J.key.quaternion.clone(),
    v = V(),
    w = V(),
    d = V(),
    n = V(),
    A = V(),
    B = V(),
    C = V(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    e = new T.Euler(),
    UP = V(0, 1, 0),
    pts = Array.from({ length: 25 }, () => V()),
    hot = V();
  const aimY = (j, dir, twist = 0) => {
    q.setFromUnitVectors(UP, n.copy(dir).normalize());
    if (twist) q.multiply(q2.setFromAxisAngle(UP, twist));
    j.quaternion.copy(q);
  };
  // How far below its middle the ball reaches, with its studs, for the way its eye looks.
  const under = (Q) => {
    let l = BALL.r;
    for (const s of STUDS) {
      v.set(...s).applyQuaternion(Q);
      l = max(l, -v.y * BALL.stud + 0.22 * sqrt(max(0, 1 - v.y * v.y)));
    }
    return l;
  };
  function apply() {
    const t = P.t,
      sh = P.shake * P.calm,
      body = J.body,
      foot = P.air < 1;
    body.position.set(
      P.x + 0.025 * sh * sin(t * 71) + 0.02 * P.knee * sin(t * 33),
      max(P.y, 0.4) + 0.02 * sh * sin(t * 97),
      P.z,
    );
    body.rotation.set(
      P.rp + K.p.x * 0.7 + 0.012 * sh * sin(t * 88),
      P.rw,
      P.rr + K.r.x * 0.7 + 0.015 * sh * sin(t * 77) + 0.008 * P.knee * sin(t * 33 + 1),
      'YXZ',
    );
    body.updateMatrix();
    J.all.position.set(0, 0, 0);
    J.key.position.copy(keyAt);
    J.key.quaternion.copy(keyQ);
    J.key.rotateZ(P.key);
    for (const [s, k, jig] of [
      [1, 'L', K.aL],
      [-1, 'R', K.aR],
    ]) {
      J['arm' + k].rotation.set(0, -s * (P['y' + k] + 0.6 * jig.x * (P.air > 0.5 ? 1 : 0.25)), 0);
      J['twist' + k].rotation.set((-PI / 2) * P['t' + k], 0, 0);
      J['fan' + k].rotation.set(0, s * -P['f' + k] * -1 * s, 0);
      J['fan' + k].position.copy(fanAt[k]);
      J['rotor' + k].position.copy(rotAt);
      J['rotor' + k].rotation.set(0, 0, -s * P['s' + k]);
      // The leg: from its ball hip to the ankle, wherever that is. In the air the boots dangle, always a moment late.
      const leg = J['leg' + k],
        boot = J['boot' + k],
        g = P.kick + K.leg.x * P.air + 0.12 * s * sin(t * 3.1),
        hip = v
          .set(s * HIP[0], HIP[1], HIP[2])
          .applyMatrix4(body.matrix)
          .clone(),
        hung = w
          .set(s * 0.1 - K.side.x * P.air * 0.6, -cos(min(1.4, abs(g))), sin(g))
          .normalize()
          .multiplyScalar(1.28);
      const down = V(0, 1, 0).applyQuaternion(body.quaternion);
      if (down.y < 0.75) {
        const tilt = clamp01((0.75 - down.y) / 0.5);
        hung.applyQuaternion(
          q.setFromEuler(e.set(0.75 * tilt * body.rotation.x, 0, 0.75 * tilt * body.rotation.z, 'YXZ')),
        );
      }
      hung.applyAxisAngle(UP, P.rw); // lying on his back his legs follow him
      const shake = 0.05 * P.knee * sin(t * 33 + s);
      A.copy(hip).add(hung);
      A.y = max(A.y, ANKLE);
      B.set(s * FOOT[0], ANKLE + P['u' + k], FOOT[1] + P['m' + k]);
      if (P.hw) {
        v.set(s * FOOT[0], 0, FOOT[1]).applyAxisAngle(UP, P.hw);
        B.x = v.x;
        B.z = v.z;
      }
      B.lerp(A, foot ? P.air : 1);
      d.copy(B).sub(hip);
      const L = d.length();
      if (L > 1.75 || L < 0.62) {
        d.multiplyScalar(min(1.75, max(0.62, L)) / L);
        if (P.air > 0.02 || L > 1.75) B.copy(hip).add(d);
      }
      B.y = max(B.y, ANKLE);
      boot.position.copy(B);
      d.copy(B).sub(hip);
      d.x += shake;
      q2.copy(body.quaternion).invert();
      leg.position.set(s * HIP[0], HIP[1], HIP[2]);
      aimY(leg, d.applyQuaternion(q2));
      // The boot: flat on the floor; in the air square to the leg.
      e.set(P['p' + k], (P.hw || P.rw * P.air) + 0.1 * s, 0, 'YXZ');
      q.setFromEuler(e);
      if (P.air > 0) {
        d.copy(B).sub(hip).negate().normalize();
        const Q = new T.Quaternion().copy(body.quaternion),
          upNow = V(0, 1, 0).applyQuaternion(Q);
        Q.premultiply(q2.setFromUnitVectors(upNow, d));
        q.slerp(Q, P.air * 0.92);
      }
      boot.quaternion.copy(q);
      const lowest = min(
        ...[
          [0.5, 0.98],
          [-0.5, 0.98],
          [0.5, -0.52],
          [-0.5, -0.52],
        ].map(([a, c]) => v.set(a, -ANKLE, c).applyQuaternion(q).y),
      );
      boot.position.y = max(boot.position.y, -lowest);
    }
    chain();
    if (P.burst > 0) fly(P.burst);
    const bk = J.basket;
    bk.scale.setScalar(P.carry ? 1 : 0);
    if (P.carry) {
      hot.set(...HOOK).applyMatrix4(body.matrix);
      bk.rotation.set(0, 0, P.cx);
      v.set(0, 3.6 + 0.28, 0).applyEuler(bk.rotation);
      bk.position.copy(hot).sub(v);
      J.shackle.quaternion
        .copy(body.quaternion)
        .invert()
        .multiply(q.setFromEuler(e.set(PI, 0, P.cx)));
    }
    live.dizzy = P.dizzy;
    const face = me.face;
    face.express(P.mood);
    face.look(max(-1, min(1, P.look)), max(-1, min(1, P.up)));
    face.brow = P.brow;
    face.glow = clamp01(P.glow);
    face.flash = clamp01(St.flash ?? 0);
    face.reduce = !!St.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(St.flash ?? 0) * (St.reduce ? 0.02 : 0.1);
  }
  const fanAt = { L: J.fanL.position.clone(), R: J.fanR.position.clone() },
    rotAt = J.rotorL.position.clone();
  // The chain from the shackle to the ball's eye: straight when taut, else a slack line of the right length that may lie on the floor.
  function chain() {
    const body = J.body,
      off = P.off > 500 || P.carry,
      cut = P.off >= 0 && !off ? P.off : -1;
    J.weight.scale.setScalar(off ? 0 : 1);
    J.weight.position.set(0, 0, 0);
    hot.set(...HOOK).applyMatrix4(body.matrix);
    if (cut >= 0) {
      hot.set(P0.x - 0.08, 1.7, 0.12);
      hot.x += 0;
    } // where the shackle was when the pin came out
    let bx = P.bx,
      bz = P.bz,
      spin = 0;
    if (cut > 0) {
      const r = 2.6 * (1 - exp(-1.1 * max(0, cut - 0.9)));
      bx -= 0.55 * r;
      bz += 0.6 * r;
      spin = r / BALL.r;
    }
    if (P.burst > 0.45) {
      const k = clamp01((P.burst - 0.45) / (ROLL - POP - 0.45));
      spin = 4.4 * k * k + 0.25 * ease((P.burst - ROLL + POP) / 0.6);
    }
    const ball = J.ball,
      c = C.set(bx, P.bh + BALL.r, bz);
    d.copy(hot).sub(c);
    if (d.length() < 0.01) d.set(0, 1, 0);
    const reach = d.length(),
      slackK = clamp01((TAUT - reach) / 1.6);
    d.normalize();
    if (P.bh < 0.3 && d.y < 0.12) {
      d.y = 0.12;
      d.normalize();
    }
    if (cut >= 0) d.lerp(n.set(-0.35, 0.2, 0.9), ease(cut / 0.3)).normalize();
    aimY(ball, d, spin); // it rolls round its own eye, so the chain stays on
    const h = under(ball.quaternion);
    c.y = max(P.bh, 0) + mix(h, BALL.r, clamp01(P.bh / 0.5));
    if (P.bh < 0) c.y = P.bh + BALL.r;
    ball.position.copy(c);
    d.set(0, 1, 0).applyQuaternion(ball.quaternion);
    B.copy(c).addScaledVector(d, BALL.eye);
    // The shackle looks along the chain; slack, it hangs. It can not turn into his belly.
    n.copy(B).sub(hot).normalize();
    w.set(0, -1, 0).applyQuaternion(q.copy(body.quaternion));
    n.lerp(v.set(0, -1, 0), 0.55 * slackK).normalize();
    const o = n.dot(w);
    if (o < 0.25) n.addScaledVector(w, 0.25 - o).normalize();
    q2.copy(body.quaternion).invert();
    A.copy(hot).addScaledVector(n, RING);
    if (P.carry) return;
    J.shackle.position.set(...HOOK);
    {
      const dir = n.clone().applyQuaternion(q2);
      aimY(J.shackle, dir, 0.5);
    }
    if (off) return;
    if (cut >= 0) {
      A.set(
        mix(A.x, B.x - 0.5, ease(cut / 0.35)),
        mix(A.y, 0.32, fall(cut, 0.28)),
        mix(A.z, B.z + 1.9, ease(cut / 0.35)),
      );
    }
    // Sag: down, and a little to the front, so that it falls before his toes.
    d.copy(B).sub(A);
    const D = d.length(),
      tan = d.clone().divideScalar(max(D, 1e-5)),
      sag = v.set(0.7 * P.air, -1, 0.75);
    sag.addScaledVector(tan, -sag.dot(tan));
    if (sag.lengthSq() < 0.05) sag.set(0.3, 0, 1).addScaledVector(tan, -tan.z);
    sag.normalize();
    const S = sag.clone(),
      low = 0.3;
    const lay = (k) => {
      let l = 0;
      for (let i = 0; i <= 24; i++) {
        const u = i / 24,
          f = 4 * u * (1 - u) * k;
        pts[i].copy(A).addScaledVector(d, u).addScaledVector(S, f);
        if (pts[i].y < low) {
          const deep = low - pts[i].y;
          pts[i].y = low;
          pts[i].z += 0.5 * min(deep, 1.2);
        }
        if (i) l += pts[i].distanceTo(pts[i - 1]);
      }
      return l;
    };
    let len = D;
    if (D < CHAIN - 0.01) {
      let a = 0,
        b = 3.2;
      for (let i = 0; i < 16; i++) {
        const m = (a + b) / 2;
        if (lay(m) < CHAIN) a = m;
        else b = m;
      }
      len = lay(a);
    } else lay(0);
    let i = 0,
      run_ = 0;
    const point = (s, out) => {
      while (i < 24 && run_ + pts[i].distanceTo(pts[i + 1]) < s) {
        run_ += pts[i].distanceTo(pts[i + 1]);
        i++;
      }
      if (i >= 24) return out.copy(pts[24]);
      const g = pts[i].distanceTo(pts[i + 1]);
      return out.copy(pts[i]).lerp(pts[i + 1], g > 0 ? (s - run_) / g : 0);
    };
    const step = len / LINKS;
    let a = point(0, V());
    for (let k = 0; k < LINKS; k++) {
      const b = point((k + 1) * step, V()),
        L = J['link' + k];
      L.position.copy(a).add(b).multiplyScalar(0.5);
      aimY(L, w.copy(b).sub(a).lengthSq() > 1e-8 ? w : UP, 0.4);
      a = b;
    }
    void LINK;
  }
  // The burst: the fans screw themselves out of their rings and come down like maple seeds.
  const slow = (g) => (1 - exp(-1.3 * g)) / 1.3,
    m4 = new T.Matrix4(),
    inv = new T.Matrix4(),
    one = V();
  function fly(g) {
    for (const [s, k] of [
      [1, 'L'],
      [-1, 'R'],
    ]) {
      const j = J['rotor' + k],
        chainOf = ['body', 'arm' + k, 'twist' + k, 'fan' + k];
      inv.identity();
      for (const x of chainOf) {
        J[x].updateMatrix();
        inv.multiply(J[x].matrix);
      }
      j.updateMatrix();
      m4.multiplyMatrices(inv, j.matrix);
      m4.decompose(v, q, one);
      const up = 6.5 * g - 4.6 * g * g,
        dn = g > 1.0 ? 1 : 0,
        y = max(0.2, g < 1.0 ? STAND + 0.45 + up * 1.15 : STAND + 0.45 + 2.19 - 4.7 * (g - 1.0)),
        land = y <= 0.2;
      w.set(
        v.x + s * (1.7 * slow(g) + 0.35 * sin(g * 5) * (land ? 0 : 1) * clamp01(g)),
        mix(v.y, y, ease(g / 0.12)),
        v.z - 0.9 * slow(g),
      );
      const st = land ? 1.0 + (2.64 + STAND - 0.2) / 4.7 : g;
      q2.setFromEuler(e.set(-PI / 2 + 0.25 * sin(5 * min(g, st)) * clamp01((y - 0.2) / 0.9), 0, 0));
      q2.multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -s * 30 * min(g, st + 0.0)));
      q.slerp(q2, ease(g / 0.15));
      m4.compose(w, q, one.set(1, 1, 1)).premultiply(inv.invert());
      m4.decompose(j.position, j.quaternion, one);
      void dn;
    }
  }

  function pose(s) {
    St = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      key = k + (s.extra?.act ?? '') + (s.move > 0.5 ? 'm' : '');
    aim(s);
    if (key !== wasK || t < wasT) {
      from =
        t >= wasT && t - wasT < 0.12 && old.burst < 0 && old.carry === P.carry && old.off > 500 === P.off > 500
          ? old
          : null;
      begun = t;
    }
    wasK = key;
    wasT = t;
    const left = from ? 1 - ease((t - begun) / wide) : 0;
    if (left > 0) for (const x in P0) if (!KEEP.has(x)) P[x] = mix(P[x], from[x] ?? P[x], left);
    apply();
  }
  const root = V(),
    rootWas = V(),
    acc = V(),
    vel = V(),
    was = V(),
    top = V();
  let seen = 0,
    stopped = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || SCALE;
      J.body.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.body.matrixWorld).divideScalar(size);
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
      root.copy(me.root.position).divideScalar(size);
      const dx = root.x - rootWas.x,
        dz = root.z - rootWas.z,
        go = hypot(dx, dz);
      if (seen === 2 && go < 40 * dt) {
        me.root.getWorldQuaternion(q);
        w.set(0, 0, 1).applyQuaternion(q);
        const f = dx * w.x + dz * w.z;
        if (abs(f) > 1e-5) {
          still = false;
          stopped = 0;
          went += f;
        } else if ((stopped += dt) > 0.3) still = true;
      }
      rootWas.copy(root);
      const k = P.calm;
      run(K.p, dt, acc.z * 0.05 * k);
      run(K.r, dt, -acc.x * 0.05 * k);
      run(K.aL, dt, (acc.y * 0.12 - acc.z * 0.1) * k);
      run(K.aR, dt, (acc.y * 0.11 - acc.z * 0.1) * k);
      run(K.leg, dt, -acc.z * 0.3 * k);
      run(K.side, dt, acc.x * 0.3 * k);
      if (P.fx !== lastFx) {
        const f = P.fx;
        lastFx = f;
        const on = me.root,
          b = J.ball.position,
          m = J.body.position,
          puff = (o) => me.fx?.emit('puff', { on, ...o }),
          chips = (o) => me.fx?.emit('chips', { on, dir: [0, 1, 0], colors: ['steel', 'blue'], ...o });
        if (f === 'slam' || f === 'slam2') {
          puff({ x: b.x, y: 0.2, z: b.z, n: 14, r: 0.42, speed: 3.4 });
          chips({ x: b.x, y: 0.3, z: b.z, n: 14, speed: 4.5 });
        } else if (f === 'thud' || f === 'fell' || f === 'side' || f === 'sit')
          puff({ x: m.x, y: 0.2, z: m.z, n: 8, r: 0.3, speed: 2 });
        else if (f === 'start' || f === 'free' || f === 'up') puff({ x: m.x, y: 0.15, z: m.z, n: 8, r: 0.3, speed: 3 });
        else if (f === 'clank' || f === 'jerk')
          me.fx?.emit('sparks', { on, x: m.x, y: m.y + HOOK[1] - 0.4, z: m.z + 0.1, n: 12, dir: [0, 1, 0.3] });
        else if (f.startsWith('tug')) puff({ x: b.x, y: 0.15, z: b.z, n: 4, r: 0.22, speed: 1.4 });
        else if (f === 'land' || f === 'sat') puff({ x: m.x, y: 0.15, z: m.z, n: 6, r: 0.25, speed: 1.8 });
        else if (f === 'bump') chips({ x: m.x, y: m.y + 1.5, z: m.z, n: 8, speed: 2, dir: [0, -1, 0] });
        else if (f === 'pop') {
          chips({ x: 0, y: 3.4, z: 0.6, n: 20, speed: 6, colors: ['blue', 'red', 'brass', 'yellow'] });
          puff({ x: 0, y: 2.4, z: 0, n: 9, r: 0.35, speed: 2 });
        } else if (f === 'bonk') me.fx?.emit('clink', { on, x: m.x, y: 2, z: 1.4 });
      }
      const b = floor(((St.time ?? 0) + 0.4) / 3.3);
      if (b !== winks) {
        winks = b;
        if (St.phase === 'idle') me.face?.blink?.();
      }
      apply();
    }
    me.face?.tick?.(dt);
  }
  pose(St);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      K.p.v += 1.8 * z * power;
      K.r.v -= 1.8 * x * power;
      K.aL.v += 4 * power;
      K.aR.v += 3.4 * power;
      K.leg.v += 3 * power;
    },
  };
}
