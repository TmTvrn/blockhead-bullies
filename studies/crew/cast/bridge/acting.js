// How the bridge moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// Everything exact lives in the numbers, so pose() works for any time on its own.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { DOWN, FLOOR, LEAN, PIN, PLANK, RAM, SHUT, TRACK } from './model.js';
import { free as spring, swing as run } from '../../kit/springs.js';
const { exp, floor, hypot, sqrt, atan2 } = Math,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k;
export const CARD = {
  name: 'Sir Bridge',
  line: 'A doorman without a door who is very strict about who may pass.',
  weapon: 'Shoulders his two planks, and slams them down where you stand, left, right.',
  tool: 'A slammed plank stays on the floor for a moment: knock the pin with the brass ring out of its hinge, from the side.',
  helps: 'Lays his planks down as a ramp and nods the little carts through.',
  size: [2.45, 3.7, 11.5],
};
const TIME = {
  notice: 0.8,
  wind: 1.3,
  strike: 2.8,
  recover: 2.8,
  clap: 4.4,
  disarmed: 6.4,
  surrender: 4.6,
  helps: 4.4,
  die: 3.2,
  stun: 2.4,
  laugh: 2,
  panic: 1.8,
  gasp: 0.9,
  ouch: 0.6,
};
const act = (what, more) => [['act', TIME[what], { extra: { act: what }, ...more }]];
export const REEL = {
  'No entry!': [
    ['notice', TIME.notice],
    ['wind', TIME.wind],
    ['strike', TIME.strike],
    ['recover', TIME.recover],
  ],
  'Mind the gap': act('clap'),
  Walk: [['idle', 4, { move: 1 }]],
  Fidget: [['idle', 8.4, { calm: true }]],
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

const ring = (u, f = 11, d = 4) => (u < 0 ? 0 : exp(-d * u) * sin(f * u)); // rings out after a blow, u in seconds
// Falls like a plank: slow at first, then all at once, and two small jumps. 0..1, u in seconds, T = until it lands.
const drop = (u, T0 = 0.2, hop = 0.045) =>
  u <= 0 ? 0 : u < T0 ? (u / T0) ** 2.4 : 1 - hop * abs(sin((u - T0) * 17)) * exp(-7 * (u - T0));
const G = 23;
export const pace = 2.7; // units a second

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 }),
    P0 = {
      roll: 0,
      tipX: 0,
      y: 0,
      z: 0,
      turn: 0,
      treadL: 0,
      treadR: 0,
      by: 0,
      bz: 0,
      bp: 0,
      bw: 0,
      br: 0,
      aL: 0,
      aR: 0,
      yL: 0,
      yR: 0,
      gate: 0,
      key: 0,
      shake: 0,
      look: 0,
      up: 0,
      brow: 0,
      glow: 0,
      dizzy: 0,
    };
  const KEEP = new Set(['t', 'mood', 'offL', 'offR', 'burst', 'cart', 'calm', 'treadL', 'treadR', 'dust']);
  let P = { ...P0 },
    from = null,
    begun = -9,
    wasK = '',
    wasT = -9,
    St = { time: 0 },
    winks = 0,
    rolled = 0,
    lastSlam = '',
    still = true;
  const K = {
    a: spring(17, 0.1, 0.4),
    b: spring(16, 0.11, 0.4),
    p: spring(20, 0.2, 0.2),
    r: spring(18, 0.2, 0.2),
    gate: spring(30, 0.12, 0.25),
  };
  const both = (k, v) => {
    P[k + 'L'] = P[k + 'R'] = v;
  };

  function aim(s) {
    const { time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, reduce = false } = s,
      x = s.extra ?? NONE,
      calm = reduce ? 0.35 : 1;
    P = {
      ...P0,
      mood: 'idle',
      offL: x.bare ? 999 : -1,
      offR: x.bare ? 999 : -1,
      burst: -1,
      cart: -1,
      dust: '',
      t,
      calm,
    };
    // At rest: a guard. Bolt upright; only his breath, and his eyes, high over your head.
    P.by = 0.035 * sin(t * 1.6);
    P.bp = -0.035;
    P.up = 0.55;
    P.aL = 0.012 * sin(t * 1.6 + 1);
    P.aR = 0.012 * sin(t * 1.6 + 1.4);
    P.key = 0.5 * t;
    const u = p * (TIME[k] ?? 1);
    if (m > 0.01) {
      P.bp = 0.05 * m;
      P.by += 0.03 * sin(t * 19) * m;
      both('a', -0.05 * m);
      P.aL += 0.03 * sin(t * 9.5) * m;
      P.aR += 0.03 * sin(t * 9.5 + 2) * m;
      {
        const w = t * 2 * PI,
          q = w - 0.9;
        P.by += (0.07 * abs(sin(w)) - 0.03) * m * calm;
        P.br = 0.038 * sin(w) * m * calm;
        P.aL += (0.05 * abs(sin(q)) + 0.05 * sin(q)) * m * calm;
        P.aR += (0.05 * abs(sin(q)) - 0.05 * sin(q)) * m * calm;
        P.gate = 0.05 * max(0, cos(2 * w)) ** 4 * m;
      }
      P.up = 0.4;
      P.key = 1.6 * t;
      if (still) P.treadL = P.treadR = pace * m * t;
    }
    if (k === 'notice') {
      // Beat 1: he sees somebody without a pass. Heels together, planks clap to the shoulder, the door knocks once.
      const a = ease(p / 0.25),
        h = beat(p, 0.42, 0.52, 0.6, 0.8);
      P.by += 0.28 * a;
      P.bp = -0.1 * a;
      {
        const shut = drop(u - 0.18, 0.24, 0.1);
        both('a', -0.12 * beat(p, 0, 0.16, 0.2, 0.3) + LEVEL * shut);
        both('y', 0.3 * shut);
      }
      /* the barrier is down: no pass, no entry */ P.gate = 0.16 * h;
      P.mood = p < 0.28 ? 'idle' : 'angry';
      P.up = 0.55 - 1.0 * ease((p - 0.2) / 0.15);
      P.brow = -0.7 * a;
      P.dust = p > 0.52 ? 'clap' : '';
    } else if (k === 'wind') load(p, u, t, calm);
    else if (k === 'strike') slam(p, u, t, calm);
    else if (k === 'recover') recover(p, u, t);
    else if (k === 'laugh') {
      // His door laughs for him: clack, clack, clack. He himself tries to keep a straight face.
      const on = ease(p / 0.1) * (1 - ease((p - 0.88) / 0.12)),
        h = u * 4.2,
        ha = abs(sin(h * PI));
      P.gate = 0.24 * ha * on;
      P.by += 0.16 * ha * on * calm;
      P.bp = (-0.16 + 0.06 * ha) * on;
      P.br = 0.05 * sin(u * 5) * on;
      P.aL = 0.28 * on * (0.5 + 0.5 * sin(h * PI));
      P.aR = 0.28 * on * (0.5 - 0.5 * sin(h * PI));
      both('y', -0.12 * on);
      P.mood = u < 0.35 ? 'chuckle' : sin(h * 2 * PI) > -0.4 ? 'haha' : 'chuckle';
      P.up = 0.3;
      P.key = 0.5 * t + 1.2 * ha;
    } else if (k === 'gasp') {
      const a = beat(p, 0, 0.1, 0.62, 1);
      P.by += 0.42 * a;
      P.bp = -0.14 * a;
      both('a', -0.24 * a);
      both('y', -0.4 * a);
      P.gate = 0.32 * beat(p, 0.02, 0.1, 0.14, 0.3) - 0.0;
      P.mood = 'shock';
      P.brow = a;
      P.up = 0;
      P.shake = 0.5 * a;
    } else if (k === 'panic') {
      // He would like to close early today: up with the door, down with the door, and which way is out?
      const on = ease(p / 0.08) * (1 - ease((p - 0.9) / 0.1)),
        f = u * 8.5;
      P.turn = 0.42 * sin(u * 7) * on * calm;
      P.gate = 0.55 * abs(sin(u * 6)) * on;
      P.aL = (0.5 + 0.45 * sin(f * 1.6)) * on;
      P.aR = (0.5 - 0.45 * sin(f * 1.6)) * on;
      both('y', -0.25 * on);
      P.by += 0.14 * abs(sin(f * 1.6)) * on;
      P.br = 0.08 * sin(f * 1.6) * on;
      P.mood = (u * 3) % 1 < 0.6 ? 'shock' : 'stun';
      P.look = sin(u * 7);
      P.up = 0;
      P.brow = on;
      P.shake = 0.3 * on;
      P.key = -5 * u;
    } else if (k === 'ouch') {
      const a = x.from || 0,
        h = beat(p, -0.02, 0.05, 0.12, 0.5),
        r = ring(u - 0.12, 17, 5);
      P.bp = (-0.28 * h + 0.1 * r) * cos(a);
      P.br = (0.26 * h - 0.1 * r) * sin(a);
      P.by -= 0.12 * h;
      P.z = -0.35 * h * cos(a);
      both('a', 0.3 * h - 0.12 * r);
      both('y', -0.15 * h);
      P.gate = 0.3 * h;
      P.mood = 'stun';
      P.up = 0;
    } else if (k === 'stun') {
      const on = ease(p / 0.08) * (1 - ease((p - 0.86) / 0.14)),
        a = u * 4.6;
      P.br = 0.12 * sin(a) * on;
      P.bp = 0.1 * cos(a) * on;
      P.bw = 0.35 * sin(a * 0.5) * on;
      P.aL = (0.35 + 0.3 * sin(a)) * on;
      P.aR = (0.35 - 0.3 * sin(a)) * on;
      both('y', -0.2 * on);
      P.gate = 0.12 * on * (1 + sin(a * 2));
      P.by -= 0.05 * on;
      P.dizzy = on;
      P.mood = p < 0.2 ? 'stun' : 'dazed';
      P.look = sin(a);
      P.up = cos(a);
    } else if (k === 'die') end(p, u, t, calm);
    else if (k === 'sleep') {
      const b = sin(t * 1.4);
      P.by = -0.04 + 0.03 * b;
      P.bp = 0.12;
      P.gate = 0.1 + 0.05 * b;
      both('a', 0.1 + 0.03 * b);
      P.mood = 'sleepy';
      P.up = 0;
    } else if (k === 'held' || k === 'thrown') {
      P.mood = 'shock';
      P.aL = 0.6 + 0.5 * sin(t * 15) * calm;
      P.aR = 0.6 - 0.5 * sin(t * 15) * calm;
      both('y', -0.3);
      P.gate = 0.2 * abs(sin(t * 12));
      P.shake = 0.4;
      P.treadL = P.treadR = 9 * t;
    } else if (k === 'act')
      (({ clap, disarmed, surrender, helps })[x.act] ?? (() => {}))(p, max(0, u) * (TIME[x.act] ?? 1), t, calm);
    else if (k === 'idle' && x.calm) fidget(t, calm);
    if (k === 'idle' && flash > 0.42) P.mood = 'stun';
  }
  // Beat 2: both planks go back, the rams hiss together, he rises on his turntable. Beat 3: there he stops. Everything hums.
  function load(p, u, t, calm) {
    const grow = ease((p - 0.5) / 0.5),
      back = ease((p - 0.2) / 0.32),
      hang = ease((p - 0.55) / 0.15),
      no = beat(p, 0, 0.05, 0.16, 0.24),
      backR = ease((p - 0.28) / 0.32);
    P.by += 0.28 + 0.5 * back;
    P.bp = -0.1 - 0.16 * back;
    P.bw = 0.2 * sin(u * 26) * no;
    P.aL = LEVEL * (1 - back) - 0.4 * back - 0.13 * grow + 0.02 * sin(t * 62) * grow * calm;
    P.aR = LEVEL * (1 - backR) - 0.4 * backR - 0.13 * grow - 0.02 * sin(t * 62 - 1) * grow * calm;
    P.yL = mix(0.3, 0.1, back);
    P.yR = mix(0.3, 0.1, backR);
    P.gate = (0.03 + 0.09 * grow) * hang * abs(sin(12 * u + 14 * u * u));
    P.shake = (0.3 + 1.1 * grow) * hang * calm;
    P.treadL = 0.05 * sin(t * 50) * grow * calm;
    P.treadR = -P.treadL;
    P.mood = p < 0.5 ? 'angry' : 'grit';
    P.brow = -1;
    P.up = -0.5;
    P.glow = 0.5 * hang;
    void u;
  }
  // Beat 4: left. Then right. They lie there for a second and a half, and his pins with them.
  const FALL = 0.2,
    SECOND = 0.42,
    HOLD = 2.25,
    LEVEL = 1.3;
  function slam(p, u, t, calm) {
    const a = drop(u, FALL),
      c = drop(u - SECOND, FALL),
      s1 = u - FALL,
      s2 = u - SECOND - FALL,
      h1 = s1 > 0 ? ring(s1, 20, 6) : 0,
      h2 = s2 > 0 ? ring(s2, 20, 6) : 0,
      tug = u > HOLD ? 1 : 0,
      pull =
        beat(u, HOLD, HOLD + 0.08, HOLD + 0.17, HOLD + 0.22) +
        1.2 * beat(u, HOLD + 0.27, HOLD + 0.36, HOLD + 0.46, HOLD + 0.55),
      peer = span(u, 0.95, 2.0, 0.13),
      knock = beat(u, 2.0, 2.05, 2.06, 2.11) + beat(u, 2.12, 2.16, 2.17, 2.22),
      fold = ease((u - 0.7) / 0.28) * (1 - ease((u - HOLD) / 0.12)); // doubled up over his own planks: is there anybody under there?
    P.aL = mix(-0.52, DOWN, a);
    P.aR = mix(-0.52, DOWN, c);
    both('y', 0.1);
    P.by += 0.78 * (1 - ease(u / 0.6)) - 0.3 * fold - 0.12 * (abs(h1) + abs(h2));
    P.bp = mix(-0.26, 0.1, ease(u / 0.55)) + 0.26 * fold + 0.08 * (h1 + h2) - 0.13 * pull + 0.15 * peer;
    P.by += 0.12 * pull;
    P.treadL = P.treadR = -1.6 * (ease((u - HOLD) / 0.2) + 1.2 * ease((u - HOLD - 0.27) / 0.25));
    P.br =
      -0.08 * beat(u, 0.05, FALL, 0.3, SECOND + 0.1) +
      0.08 * beat(u, SECOND + 0.05, SECOND + FALL, 0.75, 1.1) +
      0.03 * (h1 - h2);
    P.br += 0.09 * peer * sin((u - 0.95) * 6);
    P.bw = 0.3 * peer * sin((u - 0.95) * 6);
    P.gate = 0.14 * (abs(h1) + abs(h2)) + 0.13 * knock + 0.09 * peer + 0.34 * fold;
    P.shake = 1.1 * pull * calm;
    P.dust = s2 > 0 ? 'R' : s1 > 0 ? 'L' : '';
    // The planks are heavy; the body bends with them, their lips stay where they are.
    if (s2 > 0) {
      const lift = P.by + 0;
      P.aL += lipFix(lift, P.bp, 1) * 1;
      P.aR += lipFix(lift, P.bp, 1);
    }
    P.mood = u < 0.75 ? 'bellow' : u < 1.35 ? 'smug' : u < HOLD ? 'idle' : 'grit';
    P.glow = 0.7 * (1 - ease((u - 0.6) / 0.3));
    P.brow = u < 0.75 ? -1 : 0.4;
    P.up = -0.8 * peer;
    P.look = peer * sin((u - 0.95) * 6);
    void tug;
    void t;
  }
  // Beat 5: up they come, he claps the dust off, clap, clap, shoulders them, and salutes. So smartly that it hits him on the roof.
  function recover(p, u, t) {
    const up = ease(u / 0.6),
      clap_ = u - 0.7,
      on = span(u, 0.65, 1.35, 0.12),
      c = on * max(0, sin((u - 0.72) * 16)),
      home = ease((u - 1.3) / 0.35),
      sal = beat(u, 1.72, 1.92, 2.3, 2.6),
      bonk = u - 1.92;
    both('a', mix(DOWN, 1.25, up) * (1 - home) + 0.05 * ring(u - 1.62, 24, 8));
    both('y', mix(0.1, 0.12, up) * (1 - home) + 0.24 * c);
    P.aR = mix(P.aR, 0.34, sal);
    P.yR = mix(P.yR, 1.42, sal);
    P.by += -0.05 + 0.05 * up;
    P.bp = 0.1 * (1 - up) - 0.04;
    P.br = 0;
    P.gate = 0.1 * abs(ring(u - 1.62, 22, 7)) + 0.16 * abs(ring(bonk, 20, 6));
    P.dust = clap_ > 0.12 && clap_ < 0.7 ? 'dust' + floor(((u - 0.72) * 16) / (2 * PI)) : '';
    P.mood = u < 0.6 ? 'grit' : u < 1.3 ? 'smug' : u < 1.92 ? 'idle' : u < 2.25 ? 'stun' : 'grit';
    if (bonk > 0) {
      P.by -= 0.2 * beat(bonk, -0.01, 0.05, 0.1, 0.5);
      P.bp += 0.08 * ring(bonk, 18, 6);
      P.br += -0.06 * ring(bonk, 15, 5);
    }
    P.up = u > 1.3 && u < 1.92 ? 0.6 : 0;
    P.look = u > 2.25 ? -0.7 : 0;
    void p;
    void t;
  }
  // How much further a plank has to come down when the gatehouse stands higher by `y` and leans by `p`.
  const lipFix = (y, p, k) => k * (y * 0.2 - p);
  // ---- the trick: a friendly wave through. Planks down, a small nod, please, after you. Then both planks close like a book, once, twice; on nobody. Where did he go?
  function clap(p, u, t, calm) {
    const low = ease((u - 0.2) / 0.6) * (1 - ease((u - 1.95) / 0.16)),
      nod = beat(u, 0.95, 1.1, 1.2, 1.4) + beat(u, 1.35, 1.5, 1.6, 1.8),
      open = ease((u - 1.95) / 0.2) * (1 - ease((u - 3.55) / 0.4)),
      c1 = beat(u, 2.22, 2.34, 2.42, 2.62),
      c2 = beat(u, 2.66, 2.77, 3.3, 3.6),
      hit = ring(u - 2.34, 24, 8) + ring(u - 2.77, 24, 8),
      look = span(u, 3.0, 3.75, 0.2);
    both('a', (DOWN - 0.06) * low + 1.34 * open);
    both('y', 0.05 * low - 0.42 * open * (1 - c1 - c2) + 0.42 * (c1 + c2) - 0.05 * hit);
    P.bp = -0.04 + 0.2 * nod + 0.1 * (c1 + c2);
    P.by += 0.1 * open - 0.05 * hit;
    P.br = 0.07 * look * sin(u * 6);
    P.gate = 0.1 * abs(hit);
    P.bw = 0.25 * look * sin((u - 3) * 6);
    P.shake = 0.3 * c2 * (1 - look) * calm;
    P.dust = u > 2.77 ? 'c2' : u > 2.34 ? 'c1' : '';
    P.mood = u < 0.8 ? 'idle' : u < 1.9 ? 'chuckle' : u < 2.95 ? 'bellow' : u < 3.8 ? 'shock' : 'grit';
    P.glow = 0.5 * span(u, 1.95, 2.95, 0.1);
    P.brow = u < 1.9 ? 0.6 : u < 2.95 ? -1 : 0.5;
    P.up = look > 0.2 ? -0.7 : u < 0.9 ? 0.5 : 0;
    P.look = look * sin((u - 3) * 6);
    void t;
    void p;
  }
  // ---- one pin out: a guard salutes also with one plank. Then it is only that he weighs more on one side.
  function disarmed(p, u, t, calm) {
    P.offR = u - 0.02;
    P.offL = u - 4.1;
    const h1 = ring(u, 16, 5),
      see = span(u, 0.55, 1.3, 0.14),
      sal = beat(u, 1.5, 1.72, 2.2, 2.35),
      tilt = ease((u - 2.2) / 0.55) * (1 - ease((u - 3.35) / 0.35)),
      wob = tilt * sin((u - 2.4) * 10) * exp(-1.4 * max(0, u - 2.4)),
      h2 = ring(u - 4.1, 16, 5),
      last = beat(u, 5.3, 5.5, 5.78, 5.92),
      limp = ease((u - 5.0) / 0.25) * (1 - ease((u - 5.15) / 0.24)) + ease((u - 5.95) / 0.08);
    P.br = 0.16 * h1 - 0.16 * h2;
    P.bp = -0.05 + 0.1 * see + 0.14 * limp;
    P.bw = -0.35 * see - 0.0 * sal;
    P.by += 0.15 * sal - 0.1 * limp;
    P.aL = 0.3 * sal - 0.25 * tilt + 0.5 * beat(u, 3.35, 3.5, 3.55, 3.95) + 0.08 * h1;
    P.yL = 1.4 * sal - 0.5 * tilt;
    P.tipX = 1;
    P.roll = -(0.3 * tilt + 0.07 * wob);
    P.shake = 0.35 * tilt * calm;
    P.gate = 0.14 * abs(h1) + 0.14 * abs(ring(u - 3.7, 20, 6)) + 0.14 * abs(h2) + 0.45 * limp;
    P.brow = 0.8 * max(see, limp) + tilt;
    P.look = -0.9 * see + 0.9 * span(u, 4.4, 4.95, 0.12) - 0.8 * span(u, 4.95, 5.4, 0.12);
    P.up = sal > 0.3 ? 0.6 : see > 0.3 || u > 4.3 ? -0.4 : 0;
    P.yR = 1.4 * last;
    P.by += 0.16 * last;
    if (u > 5.4) {
      P.gate = 0.08 * ease((u - 5.95) / 0.06) + 0.12 * abs(ring(u - 6.0, 24, 7));
      P.look = -0.9 * span(u, 5.6, 5.95, 0.08);
      P.up = u < 5.6 ? 0.6 : -0.5;
      P.brow = 0.7;
    }
    P.treadL = -0.6 * tilt * sin(u * 9);
    P.mood =
      u < 0.5
        ? 'shock'
        : u < 1.3
          ? 'idle'
          : u < 2.3
            ? 'angry'
            : u < 3.4
              ? 'shock'
              : u < 4.1
                ? 'grit'
                : u < 4.95
                  ? 'shock'
                  : u < 5.25
                    ? 'stun'
                    : u < 5.6
                      ? 'angry'
                      : u < 5.95
                        ? 'shock'
                        : 'sleepy';
    P.dust = u > 4.9 ? 'fell2' : u > 3.68 ? 'back' : u > 0.8 ? 'fell' : '';
    void p;
    void t;
  }
  // ---- he gives up: the doorman shuts his own door.
  function surrender(p, u, t, calm) {
    P.offL = P.offR = St.extra?.bare ? 999 : 99;
    const shut = ease(u / 0.16),
      peek = 0.36 * ease((u - 1.55) / 0.35) - 0.3 * beat(u, 2.3, 2.36, 2.46, 2.75),
      steps = [3.05, 3.3, 3.55, 3.8].reduce((s, a) => s + 0.16 * ease((u - a) / 0.09), 0),
      fear = beat(u, 0.24, 0.3, 0.66, 0.78) + beat(u, 1.0, 1.06, 1.36, 1.46) + 0.8 * beat(u, 2.34, 2.4, 2.56, 2.7),
      low = ease((u - 3.0) / 0.9);
    P.gate = max(0, shut - peek - steps - 0.03 * (1 + sin((t - 0.04) * 62)) * fear * shut * calm);
    P.gate += 0.15 * beat(u, 4.08, 4.14, 4.17, 4.32);
    /* clack: it slips down a little once more */ P.br = 0.02 * sin(t * 62) * fear * shut * calm;
    P.by = -0.06 * shut + 0.04 * low;
    P.bp = 0.06 * shut - 0.04 * (peek > 0.2 ? 1 : 0) + 0.05 * low;
    P.shake = 1.1 * fear * shut * calm;
    P.brow = 1;
    P.up = 0.25 * (1 - low);
    P.look = 0.7 * sin((u - 1.6) * 5) * span(u, 1.85, 2.3, 0.1);
    P.z = -0.35 * shut * (1 - low);
    P.treadL = P.treadR = P.z;
    P.mood = u < 0.1 ? 'shock' : u < 1.5 ? 'stun' : u < 3.2 ? 'shock' : 'sniff';
    P.key = 0;
    void p;
    void t;
  }
  // ---- later. Please; mind the step. The cart stops halfway. He looks away; nobody has seen him lift that plank a little, twice. There it goes.
  function helps(p, u, t, calm) {
    P.offL = P.offR = -1;
    const low = ease((u - 0.1) / 0.55) * (1 - ease((u - 3.62) / 0.55)),
      l1 = beat(u, 1.78, 1.88, 1.92, 2.0),
      l2 = beat(u, 2.12, 2.24, 2.28, 2.38),
      away = span(u, 1.62, 2.4, 0.12),
      nod = beat(u, 0.75, 0.9, 1.0, 1.2) + beat(u, 3.1, 3.24, 3.3, 3.5),
      stuck = span(u, 1.3, 1.66, 0.08),
      go =
        u < 2.28
          ? 0.3 * (1 - (1 - clamp01((u - 0.7) / 0.6)) ** 2) + 0.012 * (l1 + l2)
          : mix(0.3, 1, clamp01((u - 2.28) / 0.95));
    both('a', DOWN * low - 0.08 * beat(u, 3.62, 3.7, 3.74, 3.9));
    P.aL -= 0.13 * l1 + 0.17 * l2;
    both('y', 0);
    P.by = 0.05 * sin(PI * clamp01((u - 0.1) / 0.55)) + 0.05 * (l1 + l2) - 0.08 * beat(u, 4.1, 4.16, 4.2, 4.35);
    P.bp = 0.13 * nod - 0.05 * away;
    P.br = -0.04 * (l1 + l2);
    P.cart = u < 0.7 ? -1 : go;
    P.look = 0.8 * span(u, 0.7, 1.55, 0.1) - 0.8 * away + 0.7 * span(u, 2.5, 3.1, 0.1);
    P.up = -0.5 * span(u, 0.7, 1.55, 0.1) + 0.7 * away - 0.8 * span(u, 2.5, 3.5, 0.1);
    P.mood =
      u < 0.7
        ? 'grit'
        : u < 1.3
          ? 'idle'
          : stuck > 0.4 && away < 0.4
            ? 'shock'
            : u < 2.42
              ? 'smug'
              : u < 3.6
                ? 'chuckle'
                : 'idle';
    P.brow = 0.5 + 0.4 * nod;
    P.gate = 0.1 * nod + 0.06 * (l1 + l2);
    P.shake = 0.4 * sin(PI * low) ** 2 * calm;
    P.dust = u > 3.23 ? 'gone' : u > 0.7 ? 'guest' : '';
    void p;
    void t;
  }
  // ---- closing time. The planks drop off and lean on him like two tired guards, and his door falls out last.
  const POP = 0.95;
  function end(p, u, t, calm) {
    const hold = ease(u / 0.3) * (1 - ease((u - POP) / 0.1)),
      g = u - POP;
    P.burst = g;
    P.shake = 1.3 * hold * ease(u / 0.8) * calm;
    P.by += 0.25 * hold;
    P.bp = -0.1 * hold;
    both('a', -0.1 * hold);
    {
      const wild = clamp01(u / POP) ** 1.5,
        w = 10 * u + 15 * u * u;
      P.gate = (0.08 + 0.5 * wild) * hold * abs(sin(w));
      P.aL = hold * (-0.1 + (0.05 + 0.32 * wild) * sin(w));
      P.aR = hold * (-0.1 - (0.05 + 0.32 * wild) * sin(w));
      P.br = 0.07 * wild * hold * sin(w) * calm;
      P.by += 0.2 * wild * hold * abs(cos(w));
    }
    P.mood = u < 0.12 ? 'stun' : u < 0.6 ? 'grit' : u < POP + 0.25 ? 'shock' : 'ko';
    P.up = 0;
    P.brow = 0.6;
    P.glow = 0.5 * hold;
    P.dust = g > 1.53 ? 'door' : g > 0.42 ? 'crash' : g > 0 ? 'pop' : '';
    void p;
  }
  // ---- between fights. Checks the clock on nobody's wall, stamps his feet, clap; then lets something very small through under one plank.
  function fidget(t, calm) {
    const a = now(t, 8.4, 2.9, 0.6),
      c = now(t, 8.4, 3.6, 4.4);
    if (a >= 0) {
      const u = a * 2.9,
        mar = span(u, 0.25, 2.1, 0.15),
        q = floor(u / 0.46),
        f = (u / 0.46) % 1,
        st = abs(sin(f * PI)),
        side = q % 2 ? 1 : -1;
      P.roll = 0.15 * side * st * mar;
      P.tipX = side > 0 ? -1 : 1;
      P.by += 0.05 * st * mar;
      P.aL += 0.16 * mar * (side > 0 ? st : 0);
      P.aR += 0.16 * mar * (side < 0 ? st : 0);
      P.gate = 0.05 * mar * (1 - st);
      P.mood = u > 2.2 ? 'smug' : 'idle';
      both('a', P.aL * 0 + 0.0);
      P.aL = 0.17 * mar * (side > 0 ? st : 0) - 0.06 * ring(u - 2.3, 25, 8);
      P.aR = 0.17 * mar * (side < 0 ? st : 0) - 0.06 * ring(u - 2.3, 25, 8);
      P.up = 0.7;
      void calm;
    } else if (c >= 0) {
      // something tiny wants through: a look left, a look right, one plank up by a hand, and he has seen nothing
      const u = c * 3.6,
        spot = ease((u - 0.1) / 0.25) * (1 - ease((u - 2.6) / 0.3)),
        sly = span(u, 0.55, 1.25, 0.12),
        wave = beat(u, 1.3, 1.55, 2.0, 2.3);
      P.up = mix(0.55, -0.9, spot * (1 - sly));
      P.look = 0.6 * spot * (1 - sly) + sly * sin((u - 0.55) * 9);
      P.bw = 0.18 * sly * sin((u - 0.55) * 9);
      P.bp = 0.1 * spot;
      P.yL = -0.5 * wave;
      P.aL = 0.35 * wave;
      P.br = 0.05 * wave;
      P.gate = 0.1 * wave;
      P.mood = u < 0.5 ? 'idle' : u < 1.3 ? 'sniff' : u < 2.4 ? 'wink' : 'smug';
      P.brow = 0.5 * wave;
    }
  }

  // ---- numbers into joints
  const keyAt = J.key.position.clone(),
    keyQ = J.key.quaternion.clone(),
    v = V(),
    w = V(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    e = new T.Euler(),
    m4 = new T.Matrix4(),
    inv = new T.Matrix4(),
    one = V(),
    UP = V(0, 1, 0),
    slow = (t) => (1 - exp(-1.5 * t)) / 1.5;
  const bounce = (y, u, r, t) => {
    for (let i = 0; i < 6; i++) {
      const land = (u + sqrt(max(0, u * u + 2 * G * (y - r)))) / G;
      if (t < land) return y + u * t - (G * t * t) / 2;
      t -= land;
      u = (G * land - u) * 0.3;
      y = r;
      if (u < 0.5) return r;
    }
    return r;
  };
  // Where the rod's lug is, seen from the ram's foot, in the yoke.
  const lug = (a, o) => {
    const y = RAM.lug[0] * cos(o),
      z = RAM.lug[1];
    return [y * cos(a) - z * sin(a) - RAM.base[0], y * sin(a) + z * cos(a) - RAM.base[1]];
  };
  function apply() {
    const t = P.t,
      sh = P.shake * P.calm,
      all = J.all,
      tip = P.tipX * (TRACK.x + TRACK.w / 2);
    all.rotation.set(0, P.turn, P.roll, 'YXZ');
    v.set(tip, 0, 0);
    w.copy(v).applyEuler(e.set(0, 0, P.roll));
    all.position.set(0, 0, P.z);
    if (P.roll) {
      v.sub(w).applyEuler(e.set(0, P.turn, 0));
      all.position.add(v);
    }
    const body = J.body;
    body.position.set(0.02 * sh * sin(t * 71), FLOOR + max(-0.12, P.by) + 0.015 * sh * sin(t * 97), 0);
    body.rotation.set(P.bp + K.p.x + 0.01 * sh * sin(t * 88), P.bw, P.br + K.r.x + 0.012 * sh * sin(t * 77), 'YXZ');
    J.gate.position.set(0, SHUT * clamp01(P.gate + abs(K.gate.x)), 0);
    J.key.position.copy(keyAt);
    J.key.quaternion.copy(keyQ);
    J.key.rotateZ(P.key);
    J.gate.rotation.set(0, 0, 0);
    J.cart.scale.setScalar(P.cart > 0 ? 1 : 0);
    const turnBy = P.turn * TRACK.x,
      dl = P.treadL + rolled - turnBy,
      dr = P.treadR + rolled + turnBy;
    me.treads[0].roll(dl);
    me.treads[1].roll(dr);
    for (const i of [0, 1]) {
      J['wheelL' + i].rotation.x = dl / (TRACK.r + TRACK.thick / 2);
      J['wheelR' + i].rotation.x = dr / (TRACK.r + TRACK.thick / 2);
    }
    for (const [s, k] of [
      [1, 'L'],
      [-1, 'R'],
    ]) {
      const off = P['off' + k],
        plank = J['plank' + k],
        jig = (k === 'L' ? K.a : K.b).x;
      let a = P['a' + k];
      const lies = a > 1.6;
      a += lies ? 0 : jig * (1 - 0.4 * abs(P['y' + k]));
      if (a > 1.3) a = down(a, s);
      J['yoke' + k].rotation.set(0, -s * P['y' + k], 0);
      plank.position.set(s * PIN, 0, 0);
      const o = LEAN * (1 - ease(a / 0.9)) * (1 - ease(abs(P['y' + k]) / 0.8)) * (off > 0 ? 1 - ease(off / 0.25) : 1);
      plank.rotation.set(max(-0.62, a), 0, -s * o);
      /* the salute, the clap and the slam are straight */ plank.scale.setScalar(off > 500 ? 0 : 1);
      const free = off > 0 || P.burst > 0,
        g = max(off, P.burst),
        ra = plank.rotation.x,
        [ly, lz] = lug(ra, o),
        out = RAM.lug[0] * sin(o),
        len = free ? mix(hypot(ly, lz, out), 1.6, ease(g / 0.25)) + 0.06 * ring(g - 0.2, 20, 5) : hypot(ly, lz, out),
        side = -s * Math.asin(out / hypot(ly, lz, out)),
        an = atan2(lz, ly),
        at_ = (n, d) => {
          const j = J[n + k];
          j.rotation.set(an, 0, side);
          j.position.set(
            s * PIN - sin(side) * d,
            RAM.base[0] + cos(an) * cos(side) * d,
            RAM.base[1] + sin(an) * cos(side) * d,
          );
        };
      const rest = max(0, len - RAM.barrel - 0.12);
      at_('ram', 0);
      at_('mid', min(RAM.barrel - 0.08, max(0.02, RAM.barrel - RAM.mid + rest * 0.55 + 0.02)));
      at_('rod', len);
      if (off > 0 && off < 500) toss(plank, s, off);
    }
    if (P.burst > 0) fly(P.burst);
    if (P.cart > 0) {
      // rolls down the left plank, along the floor, and is gone
      const p0 = J.plankL,
        u = P.cart,
        long = PLANK.long + PLANK.lip,
        d = u < 0.62 ? 0.75 + (long - 0.95) * (u / 0.62) ** 1.5 : long - 0.2;
      m4.copy(J.yokeL.matrix.compose(J.yokeL.position, J.yokeL.quaternion, J.yokeL.scale));
      p0.updateMatrix();
      m4.premultiply(J.body.matrix.compose(J.body.position, J.body.quaternion, J.body.scale)).multiply(p0.matrix);
      v.set(0, d, -0.29).applyMatrix4(m4);
      const tilt = DOWN - PI / 2,
        run_ = u < 0.62 ? 0 : (u - 0.62) / 0.38;
      J.cart.position.copy(v);
      if (run_ > 0) {
        J.cart.position.z += 1.95 * run_;
        J.cart.position.y = max(0.0, v.y * (1 - ease(run_ / 0.35)));
      }
      J.cart.rotation.set(tilt * (1 - ease((run_ - 0.02) / 0.3)), 0, 0);
      J.cart.scale.setScalar(u < 0.97 ? 1 : 0);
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
  // The angle at which the lip of a plank just touches the floor, for the gatehouse as it stands now; never deeper.
  function down(a, s) {
    const b = J.body,
      y = b.position.y + (2.6 - FLOOR) * cos(b.rotation.x) + s * 2.6 * sin(b.rotation.z) - abs(0.8 * sin(b.rotation.z)),
      p = b.rotation.x,
      L = PLANK.long + PLANK.lip;
    let lo = 1.3,
      hi = 2.6;
    for (let i = 0; i < 24; i++) {
      const m = (lo + hi) / 2;
      if (y + L * cos(m) - 0.17 * sin(m) > 0.03) lo = m;
      else hi = m;
    }
    return min(a, lo - p);
  }
  const place = (j, pos, quat) => {
      m4.compose(pos, quat, one.set(1, 1, 1));
      inv.identity();
      const up = [];
      for (let o = j.parent; o && o !== me.root; o = o.parent) up.push(o);
      for (const o of up.reverse()) {
        o.updateMatrix();
        inv.multiply(o.matrix);
      }
      m4.premultiply(inv.invert());
      m4.decompose(j.position, j.quaternion, one);
    },
    where = (j) => {
      j.updateMatrix();
      m4.copy(j.matrix);
      for (let o = j.parent; o && o !== me.root; o = o.parent) {
        o.updateMatrix();
        m4.premultiply(o.matrix);
      }
      m4.decompose(v, q, one);
    };
  // A plank off its pin: the hub drops to the floor, it stands there for a moment, then it goes over backwards and lies flat.
  function toss(j, s, g) {
    where(j);
    const k = ease(g / 0.3),
      fall = drop(g - 0.22, 0.6, 0.025);
    q2.setFromEuler(e.set(-(PI / 2 + 0.03) * fall, -s * 0.42 * k, 0, 'YXZ'));
    q.slerp(q2, k);
    w.set(v.x + s * 0.62 * k, mix(v.y, 0.45, min(1, (g / 0.3) ** 2)), v.z + 0.25 * k);
    place(j, w, q);
  }
  // He bursts: the planks come off and lean on him like two tired guards.
  function fly(g) {
    const body = J.body,
      k = ease(g / 0.4),
      sit = bounce(FLOOR, 3.2, 1.62, g);
    body.position.set(0, sit, 0.1 * k);
    body.rotation.set(0.05 * ring(g - 0.3, 14, 4) + 0.05 * k, 0.12 * k, 0.05 * ring(g - 0.3, 11, 4) - 0.04 * k, 'YXZ');
    {
      const f = drop(g - 1.15, 0.38, 0.05),
        a = (PI / 2) * f,
        h = J.gate;
      h.rotation.set(a, 0, 0.14 * k * (1 - f) + 0.08 * ring(g - 0.2, 12, 3), 'XYZ');
      h.position.set(
        0,
        -1.28 + 0.11 * f + 1.28 * cos(a) + 1.58 * sin(a),
        1.58 + 0.25 * f + 1.28 * sin(a) - 1.58 * cos(a),
      );
    } // at last his door falls out too
    for (const [s, n] of [
      [1, 'L'],
      [-1, 'R'],
    ]) {
      const j = J['plank' + n],
        y = J['yoke' + n];
      y.rotation.set(0, 0, 0);
      where(j);
      const f = drop(g - 0.1, 0.4, 0.03),
        lean = 0.315;
      q2.setFromEuler(e.set(0, 0, s * lean * f, 'XYZ'));
      q.slerp(q2, ease(g / 0.2));
      w.set(mix(v.x, s * 3.32, ease(g / 0.35)), mix(v.y, 0.74, clamp01(g / 0.4) ** 2), mix(v.z, 0.15 * s, k));
      place(j, w, q);
    }
    {
      const j = J.key;
      where(j);
      const u = g;
      w.set(v.x + 0.9 * slow(u), bounce(v.y, 6, 0.2, u), v.z - 3.2 * slow(u));
      q2.setFromEuler(e.set(-PI / 2 + (1 - ease(u / 0.9)) * 7, 0.6, 0));
      q.slerp(q2, ease(u / 0.2));
      place(j, w, q);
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
      from = t >= wasT && t - wasT < 0.12 && old.burst < 0 ? old : null;
      begun = t;
    }
    wasK = key;
    wasT = t;
    const wide = k === 'strike' || k === 'ouch' ? 0.05 : 0.2,
      left = from ? 1 - ease((t - begun) / wide) : 0;
    if (left > 0) for (const n in P0) if (!KEEP.has(n)) P[n] = mix(P[n], from[n] ?? P[n], left);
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
          rolled += f;
        } else if ((stopped += dt) > 0.3) still = true;
      }
      rootWas.copy(root);
      const k = P.calm;
      run(K.a, dt, (-acc.z * 0.25 + acc.y * 0.1) * k);
      run(K.b, dt, (-acc.z * 0.22 + acc.y * 0.12) * k);
      run(K.p, dt, acc.z * 0.05 * k);
      run(K.r, dt, -acc.x * 0.05 * k);
      run(K.gate, dt, acc.y * 0.5 * k);
      if (P.dust !== lastSlam) {
        const d = P.dust;
        lastSlam = d;
        const puff = (o) => me.fx?.emit('puff', { on: me.root, ...o });
        if (d === 'L' || d === 'R') {
          const s = d === 'L' ? 1 : -1;
          puff({ x: s * 2.2, y: 0.2, z: 5, n: 8, r: 0.32, speed: 2.4 });
          me.fx?.emit('chips', {
            on: me.root,
            x: s * 2.2,
            y: 0.3,
            z: 5,
            n: 8,
            speed: 3,
            dir: [0, 1, 0.3],
            colors: ['steel', 'red'],
          });
        } else if (d.startsWith('dust')) puff({ x: 0, y: 3, z: 4.4, n: 4, r: 0.2, speed: 1 });
        else if (d === 'guest') puff({ x: 2.6, y: 2.9, z: 0.6, n: 7, r: 0.3, speed: 1.4 });
        else if (d === 'gone') puff({ x: 2.6, y: 0.4, z: 7.0, n: 7, r: 0.3, speed: 1.4 });
        else if (d === 'c1' || d === 'c2')
          me.fx?.emit('sparks', { on: me.root, x: 0, y: 2.6, z: 5, n: 14, dir: [0, 1, 0.4] });
        else if (d.startsWith('fell') || d === 'back')
          puff({ x: d === 'fell' ? -4.5 : d === 'fell2' ? 4.5 : 1.8, y: 0.2, z: 0.4, n: 7, r: 0.3, speed: 1.8 });
        else if (d === 'pop') {
          me.fx?.emit('chips', {
            on: me.root,
            x: 0,
            y: 3,
            z: 1,
            n: 20,
            speed: 6,
            dir: [0, 1, 0.2],
            colors: ['blue', 'red', 'brass', 'yellow'],
          });
          puff({ x: 0, y: 1.6, z: 0, n: 9, r: 0.35, speed: 2 });
        } else if (d === 'door') puff({ x: 0, y: 0.2, z: 3.2, n: 8, r: 0.3, speed: 1.8 });
        else if (d === 'crash') puff({ x: 0, y: 6.4, z: 0.2, n: 6, r: 0.25, speed: 1.2 });
      }
      const b = floor(((St.time ?? 0) + 0.4) / 3.7);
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
      K.p.v += 1.4 * z * power;
      K.r.v -= 1.4 * x * power;
      K.a.v += 4 * power;
      K.b.v += 3.4 * power;
      K.gate.v += 5 * power;
    },
  };
}
