// How the siphon moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into a hose, joints, slime and bubbles,
// `tick()` lets the springs run. Everything exact lives in the numbers, so pose() works for any time on its own.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { ANKLE, BUBBLES, CHEEK, DROPS, HEAD, NOSE, SHOULDER, WRIST } from './model.js';
import { ess, free, HEEL, LONG, M, TOP, WAIST } from './hose.js';
import { free as spring, swing as run } from '../../kit/springs.js';
const { exp, floor, hypot, sqrt, atan2 } = Math,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  UP = V(0, 1, 0);
export const CARD = {
  name: 'Siphon',
  line: 'Greedy. Has always just had one sip too many, and takes another.',
  weapon:
    'His strainer foot sucks up a puddle, the gulp climbs through the glass S, his cheeks fill, and the spout spits it at you.',
  tool: 'Knock the brass nut of his spout arm off its blue ball while his cheeks are full. Without it nothing can get out: his foot sticks and the gulp runs up and down in him.',
  helps: 'Drinks acid puddles off the path, and enjoys every drop.',
  needs: ['slime'],
  size: [2.0, 3.45, 9.5],
};
const TIME = {
  notice: 0.7,
  wind: 2.2,
  strike: 1.5,
  recover: 3.3,
  bubble: 7,
  disarmed: 6,
  surrender: 4.6,
  helps: 4.2,
  die: 3.6,
  stun: 2.4,
  laugh: 2,
  panic: 1.8,
  gasp: 0.9,
  ouch: 0.6,
};
const act = (what, more) => [['act', TIME[what], { extra: { act: what }, ...more }]];
export const REEL = {
  'Slurp and spit': [
    ['notice', TIME.notice],
    ['wind', TIME.wind],
    ['strike', TIME.strike],
    ['recover', TIME.recover],
  ],
  'The big bubble': act('bubble'),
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
const G = 23,
  FLIGHT = 0.5,
  AIM = 5.9; // slime: pull of the earth, seconds in the air, where it lands
const REST = 0.8; // how high the slime stands in the glass when he has had his usual
const FOOT = [-1.45, 0.3],
  BOOT = [0.62, -0.05],
  NECK = [0.02, 4.1, 0],
  STEP = 1.9,
  BEAT = 0.98; // how he stands; units and seconds of one step
export const pace = STEP / BEAT;

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 }),
    P0 = {
      fx: FOOT[0],
      fy: 0,
      fz: FOOT[1],
      fp: 0,
      fr: 0,
      bx: BOOT[0],
      by: 0,
      bz: BOOT[1],
      bp: 0,
      bw: 0.3,
      br: 0,
      hx: NECK[0],
      hy: NECK[1],
      hz: NECK[2],
      hp: 0,
      hw: 0,
      hr: 0,
      wag: 0,
      bow: 0,
      curl: 0,
      peek: 0,
      lv: REST,
      full: 1,
      cL: 0.1,
      cR: 0.1,
      quake: 0,
      shake: 0,
      aw: 0,
      ap: 0,
      ar: 0,
      np: 0.95,
      nw: 0,
      lid: 0,
      lidR: 0,
      pf: 0.5,
      pool: 0,
      look: 0,
      up: 0,
      brow: 0,
      glow: 0,
      dizzy: 0,
      walk: 0,
      slosh: 0,
    };
  const KEEP = new Set([
    't',
    'mood',
    'jet',
    'cut',
    'thin',
    'off',
    'burst',
    'drip',
    'gulps',
    'hic',
    'big',
    'pop',
    'calm',
    'bub',
    'spin',
  ]);
  let P = { ...P0 },
    from = null,
    begun = -9,
    wasK = '',
    wasT = -9,
    St = { time: 0 },
    speed = 1,
    winks = 0,
    lastBurst = -1;
  const K = {
    x: spring(9, 0.17, 0.5),
    z: spring(9, 0.17, 0.5),
    nod: spring(14, 0.18, 0.4),
    sx: spring(7, 0.07, 0.6),
    sz: spring(7, 0.07, 0.6),
    cheek: spring(30, 0.1, 0.25),
    arm: spring(16, 0.12, 0.6),
    armP: spring(15, 0.12, 0.6),
    lid: spring(28, 0.1, 0.4),
    wag: spring(12, 0.1, 0.3),
  };
  // A gulp is a bulge that climbs the hose: g = where it is, 0 the foot, 1 the neck; big = how fat.
  const gulp = (g, big = 1) => {
      if (g > -0.08 && g < 1.1) P.gulps.push([g, big]);
    },
    cheeks = (v) => {
      P.cL = P.cR = v;
    };
  // A hiccup at second u: head, lid and hose jump, one bubble leaves the valve. `n` tells the bubbles apart.
  function hic(u, n, k = 1) {
    if (u < 0) return;
    const h = beat(u, -0.01, 0.045, 0.07, 0.3) * k,
      r = ring(u - 0.06, 19, 6) * k;
    P.hy += (0.42 * h - 0.14 * r) * P.calm;
    P.hp += -0.16 * h + 0.07 * r;
    P.hr += 0.05 * r * (n % 2 ? 1 : -1);
    P.lid += 0.75 * h;
    P.lidR += 0.7 * h;
    P.cL += -0.12 * h;
    P.cR += -0.12 * h;
    P.ar += 0.3 * h;
    P.np -= 0.35 * h;
    P.wag += 0.1 * r;
    gulp(0.55 + 5 * u, 0.9 * k);
    if (u < 2.1) P.hic.push([u, n, k]);
    if (u < 0.3) P.mood = 'shock';
  }

  function aim(s) {
    const { time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, reduce = false } = s,
      x = s.extra ?? NONE,
      calm = reduce ? 0.35 : 1;
    P = {
      ...P0,
      mood: sin(t * 0.9) > -0.5 ? 'smug' : 'idle',
      jet: -1,
      cut: -1,
      thin: 0,
      off: x.bare ? 999 : -1,
      burst: -1,
      drip: -1,
      gulps: [],
      hic: [],
      big: 0,
      pop: -1,
      spin: 0,
      t,
      calm,
    };
    // At rest he digests: the belly of the S rolls, his cheeks work, the spout hangs and drips.
    const w = t * 1.7;
    P.wag = 0.07 * sin(w) * calm;
    P.hx += 0.1 * sin(w - 0.6) * calm;
    P.hy += 0.06 * sin(2 * w) * calm;
    P.hr = -0.04 * sin(w - 0.9) * calm;
    P.cL += 0.05 * sin(2 * w + 1);
    P.cR += 0.05 * sin(2 * w + 2);
    P.np += 0.06 * sin(w - 1.5);
    P.slosh = 0.04 * sin(w * 1.5);
    P.drip = m > 0.01 ? -1 : (t % 3.4) - 0.3;
    P.walk = m;
    const u = p * (TIME[k] ?? 1);
    if (m > 0.01) walk(t, m, calm);
    if (k === 'notice') notice(p, u);
    else if (k === 'wind') suck(p, u, t, calm);
    else if (k === 'strike') spit(p, u, t, calm);
    else if (k === 'recover') recover(p, u, t);
    else if (k === 'laugh') laugh(p, u, t, calm);
    else if (k === 'gasp') gasp(p, u);
    else if (k === 'panic') panic(p, u, t, calm);
    else if (k === 'ouch') {
      const a = x.from || 0,
        h = beat(p, -0.02, 0.05, 0.12, 0.5),
        r = ring(u - 0.12, 17, 5);
      P.hz -= cos(a) * (1.1 * h - 0.4 * r) * calm;
      P.hx -= sin(a) * (1.1 * h - 0.4 * r) * calm;
      P.hy -= 0.3 * h;
      P.hp = -0.4 * h * cos(a) + 0.18 * r;
      P.hr = 0.35 * h * sin(a);
      P.wag = 0.3 * r;
      cheeks(0.1 + 0.7 * h);
      P.quake = 0.7 * h;
      P.lid = 0.5 * h;
      P.ar = 0.7 * h;
      P.np = 0.95 - 0.8 * h;
      gulp(1 - 1.9 * u, 1.2);
      P.mood = 'stun';
      if (u > 0.02) {
        P.jet = u;
        P.cut = u - 0.1;
        P.thin = 1;
      }
    } else if (k === 'stun') dizzy(p, u, t, calm);
    else if (k === 'die') end(p, u, t, calm);
    else if (k === 'sleep') {
      const b = sin(t * 1.4);
      P.hy = 3.1 + 0.08 * b;
      P.hp = 0.2;
      P.hz = 0.3;
      cheeks(0.12 + 0.12 * b);
      P.np = 1.2;
      P.mood = 'sleepy';
      P.big = 0.22 + 0.2 * b;
    } else if (k === 'held' || k === 'thrown') {
      P.hy += 0.5;
      P.mood = 'shock';
      P.fy = 0.25 + 0.25 * sin(t * 13) * calm;
      P.fp = 0.3 * sin(t * 13);
      P.by = 0.25 - 0.25 * sin(t * 13) * calm;
      P.bp = -0.3 * sin(t * 13);
      P.wag = 0.25 * sin(t * 13 + 1) * calm;
      cheeks(0.4);
      P.shake = 0.4;
      P.ar = 0.8;
    } else if (k === 'act')
      (({ bubble, disarmed, surrender, helps })[x.act] ?? (() => {}))(p, u * (TIME[x.act] ?? 1), t, calm);
    else if (k === 'idle' && x.calm) fidget(t, calm);
    if (k === 'idle' && flash > 0.42) P.mood = 'stun';
  }
  // ---- like an inchworm: the strainer reaches out and bites the floor, the S pulls together, the boot hops up behind it.
  function walk(t, m, calm) {
    const q = t / BEAT,
      st = STEP * m * speed,
      foot = gait(q),
      boot = gait(q + 0.5),
      h = q * 2 * PI;
    P.fz += st * foot.z + 0.15;
    P.fy += 0.5 * foot.y * m;
    P.fp = (0.45 * foot.y * (1 - 2 * foot.k) - 0.12 * foot.y) * m;
    P.bz += st * boot.z - 0.1;
    P.by += 0.32 * boot.y * m;
    P.bp = 0.35 * boot.y * (1 - 2 * boot.k) * m;
    P.bw = 0.12;
    const wide = foot.z - boot.z;
    P.hy = mix(P.hy, 4.4 - 0.58 * sin(h + 0.5) * calm, m);
    P.hz = mix(P.hz, 0.12 + 0.34 * sin(h - 0.4), m);
    P.hx = mix(P.hx, -0.16 * sin(h + 0.4) * calm, m);
    P.hp = 0.1 * sin(h + 0.9) * m;
    P.hr = 0.05 * sin(h) * m;
    P.wag = 0.2 * sin(h + 2) * m;
    P.bow = 0.35 * cos(h) * m;
    cheeks(0.14 + 0.14 * sin(h * 2));
    P.aw = 0.25 * sin(h) * m;
    P.ar = 0.12 * sin(h * 2) * m;
    P.lid = 0.08 * max(0, sin(h * 2 - 1)) * m;
    gulp(((q + 0.55) % 1) * 1.15 - 0.05, 0.75 * m);
    {
      const f = q - floor(q),
        g2 = (f + 0.5) % 1,
        hit = beat(f, 0, 0.05, 0.07, 0.24) + 0.6 * beat(g2, 0, 0.05, 0.07, 0.24);
      P.hy -= 0.17 * hit * m;
      P.hp += 0.05 * hit * m;
      P.slosh += 0.12 * hit * m;
    }
    P.mood = 'smug';
    void wide;
  }
  // One foot: 58 % of the time it stands and goes back with the floor, then it swings through. z from +.29 to -.29 and back, in steps.
  const D = 0.58;
  function gait(q) {
    q -= floor(q);
    if (q < D) return { z: D / 2 - q, y: 0, k: 0 };
    const k = (q - D) / (1 - D),
      e = ease(k);
    return {
      z: mix(-D / 2, D / 2, e) - (1 - D) * 0.35 * sin(2 * PI * k) * 0.5,
      y: sin(PI * k) ** 1.0 * (1 - 0.25 * k),
      k,
    };
  }

  // ---- the main attack. Beat 1: he sees you, licks his lips, lifts his foot and claps it onto the puddle like a plunger.
  function notice(p, u) {
    const lift = beat(p, 0.1, 0.42, 0.55, 0.68),
      hit = ring(u - 0.68 * TIME.notice, 24, 7) * (p > 0.68 ? 1 : 0);
    P.fy = 0.85 * lift;
    P.fp = -0.5 * lift;
    P.fz += 0.5 * lift;
    P.hx += 0.3 * ease(p / 0.4);
    P.hz -= 0.1 * lift;
    P.hy += 0.25 * lift - 0.35 * beat(p, 0.62, 0.74, 0.8, 1);
    P.hr = -0.1 * lift;
    P.hp = 0.08 * lift;
    P.wag = 0.12 * lift - 0.1 * hit;
    P.pf = 0.5 + 0.55 * ease((p - 0.66) / 0.25);
    P.aw = -0.3 * lift;
    P.ar = 0.25 * lift;
    P.mood = p < 0.35 ? 'angry' : 'smug';
    P.up = -0.4 * lift;
    P.look = -0.6 * lift;
    P.slosh = 0.2 * hit;
  }
  // Beat 2: three gulps. Each one drags him down to the foot, runs up the S as a fat bulge, and lands in his cheeks. Beat 3: full. Everything shakes. He should not have had the third.
  const TALL = 0.85,
    SIPS = [0.12, 0.55, 0.98],
    RISE = 0.52;
  function suck(p, u, t, calm) {
    let load = 0,
      pull = 0,
      land = 0,
      neckUp = 0;
    for (const a of SIPS) {
      const g = (u - a) / RISE;
      gulp(g * 1.1 - 0.06, 1.3);
      load += ease((g - 0.92) / 0.25);
      pull += beat(u, a - 0.12, a, a + 0.08, a + 0.34);
      land += ring(u - a - RISE, 21, 7);
      neckUp += beat(g, 0.55, 0.95, 1, 1.5);
    }
    const hang = ease((u - 1.55) / 0.2),
      back = ease((u - 1.45) / 0.4);
    P.pf = 1.05 - 0.33 * SIPS.reduce((s, a) => s + ease((u - a) / 0.4), 0);
    P.hx += 0.3 - 0.62 * pull * (1 - hang) - 0.1 * back;
    P.hy += -1.0 * pull * (1 - 0.6 * hang) + 0.6 * neckUp * (1 - hang) + TALL * back - 0.1 * land;
    P.hz += 0.5 * pull - 1.15 * back;
    P.hp = 0.3 * pull - 0.24 * back + 0.1 * land;
    P.hr = 0.09 * pull * (1 - hang);
    P.wag = 0.1 * sin(u * 9) * (1 - hang) - 0.1 * pull;
    cheeks(0.1 + 0.3 * load + 0.1 * land + 0.06 * hang * sin(t * 60));
    P.quake = (0.15 * load + 0.7 * hang) * calm;
    P.shake = 0.9 * hang * calm;
    P.lid = 0.05 * load + 0.1 * hang * abs(sin(t * 41));
    P.lv = REST + 0.09 * load;
    P.full = 1 + 0.05 * load;
    P.aw = -0.42 * back;
    P.ar = 0.25 * pull + 0.5 * back;
    P.np = 0.95 + 0.35 * back;
    P.drip = hang > 0 ? u - 1.7 : -1;
    P.up = u < 1.1 ? -0.5 : 0;
    P.look = u < 1.1 ? -0.5 : 0;
    P.glow = 0.5 * hang;
    P.brow = -0.5 * back;
    P.mood = u < 0.5 ? 'smug' : u < 1.0 ? 'chuckle' : u < 1.5 ? 'sniff' : u < 1.75 ? 'shock' : 'grit';
  }
  // Beat 4: out with it. The spout whips to the front, the recoil presses him back, the cheeks sink in, the glass runs empty.
  function spit(p, u, t, calm) {
    const go = ease(u / 0.09),
      end = ease((u - 1.0) / 0.25),
      q = clamp01(u / 1.05),
      pulse = sin(u * 24) * go * (1 - end),
      kick = ring(u - 0.06, 20, 5);
    P.hx += -0.05 + 0.12 * sin(u * 6) * (1 - end);
    P.hy += mix(TALL, -0.25, go) - 0.25 * q + 0.08 * pulse;
    P.hz += mix(-1.15, 0.75, go) - 0.5 * kick - 0.35 * q;
    P.hp = mix(-0.24, 0.1, go) - 0.08 * kick + 0.12 * end;
    P.wag = 0.1 * pulse;
    P.bow = -0.25 * go * (1 - end);
    cheeks(mix(1.0, -0.25, ease(q)) + 0.12 * pulse);
    P.quake = 0.5 * go * (1 - end) * calm;
    P.shake = 0.35 * go * (1 - end) * calm;
    P.full = 1.08 - 0.16 * q;
    P.lv = mix(1, 0.26, ease(q));
    P.aw = -0.42 + 0.05 * sin(u * 6);
    P.ap = -0.12 * go;
    P.ar = 0.05 + 0.1 * kick;
    P.np = mix(1.3, 0.02, go) + 0.04 * pulse + 1.0 * end;
    P.nw = 0.05 * go;
    P.jet = u - 0.05;
    P.cut = u - 1.02;
    P.pool = ease((u - 0.45) / 0.8);
    P.pf = 0.06;
    P.bz -= 0.5 * beat(u, 0.05, 0.17, 1.05, 1.3);
    P.by = 0.34 * (beat(u, 0.04, 0.1, 0.12, 0.19) + beat(u, 1.04, 1.16, 1.2, 1.3));
    P.bp = -0.25 * beat(u, 0.04, 0.1, 0.12, 0.19);
    P.fp = -0.09 * go * (1 - end) * (0.5 + 0.5 * sin(u * 24));
    for (let i = 0; i < 4; i++) gulp((u - 0.05 - i * 0.22) * 3.2, 0.5);
    P.lid = 0.12 * abs(pulse);
    P.mood = u < 1.06 ? 'bellow' : 'shock';
    P.brow = -1 + 1.2 * end;
    P.glow = 0.7 * (1 - end);
  }
  // Beat 5, his alone: he sighs, pats himself with the spout, and then the hiccups come. One bubble at a time.
  function recover(p, u, t) {
    const w = u;
    u = max(0, u - 0.75);
    const up = ease(u / 0.6),
      sag = 1 - up,
      limp = ease(w / 0.28) * (1 - ease((w - 1.72) / 0.14));
    P.hy += -0.5 * sag * (1 - limp) - 1.6 * limp - 0.12 * ring(w - 0.28, 19, 6) + 0.07 * sin(w * 6) * limp;
    P.hz += 0.55 * limp;
    P.hp += 0.2 * limp;
    P.hw = 0.12 * limp;
    /* empty: the glass has nothing left to stand up with, and down goes his head; the first hiccup sets him up again */ P.hz +=
      -0.1 * sag;
    P.hp += 0.22 * sag * (1 - limp);
    P.hx += -0.05 * sag;
    cheeks(mix(-0.25, 0.1, up) + 0.16 * beat(u, 0.3, 0.55, 0.7, 0.9));
    P.full = mix(0.92, 1, ease(u / 1.8));
    P.lv = mix(0.26, REST, ease((u - 0.5) / 2));
    P.pf = mix(0.06, 0.5, ease((u - 1.1) / 1.3));
    P.aw = -0.42 * sag;
    P.ap = -0.12 * sag;
    P.np = mix(1.02, 0.95, up);
    P.nw = 0.05 * sag;
    P.pool = 1 - 0.85 * ease((u - 0.9) / 1.6);
    P.mood = w < 1.72 ? (w < 0.3 ? 'stun' : 'dazed') : 'idle';
    if (u > 1.3 && u < 1.55) P.mood = 'stun';
    if (u > 1.95) P.mood = 'chuckle';
    P.up = 0.8 * beat(u, 1.0, 1.15, 1.25, 1.45);
    P.brow = 0.5;
    {
      const pat = span(w, 0.75, 1.55, 0.1),
        tap = abs(sin((w - 0.75) * 12)) * pat;
      P.aw -= 0.35 * pat;
      P.ar -= 0.3 * tap;
      P.np += 0.35 * pat;
      P.cL += 0.2 * pat - 0.35 * tap;
      P.hr += 0.13 * pat + 0.04 * tap;
      P.by = 0.16 * tap;
      P.bp = -0.18 * tap;
    }
    hic(u - 0.95, 1, 0.9);
    hic(u - 1.6, 2, 1.2);
    void t;
    void p;
  }
  // ---- the trick: the finest bubble anybody has ever blown.
  function bubble(p, u, t, calm) {
    const puffs = [0.75, 1.45, 2.15],
      blown = puffs.reduce((s, a, i) => s + ease((u - a) / 0.42) * [0.34, 0.33, 0.33][i], 0),
      breath = puffs.reduce((s, a) => s + beat(u, a - 0.3, a - 0.04, a, a + 0.38), 0),
      up = ease(u / 0.5) * (1 - ease((u - 5.35) / 0.6)),
      proud = span(u, 2.75, 4.2, 0.2),
      hold = span(u, 4.05, 4.95, 0.12),
      T1 = 4.95,
      pop = u - T1 - 0.04,
      seen = pop > 0;
    P.aw = -0.5 * up;
    P.ap = -0.3 * up - 0.1 * proud * sin(u * 3);
    P.ar = 0.25 * up;
    P.np = mix(0.95, -0.35, up);
    P.nw = 0.45 * up;
    P.hy += 0.12 * up + 0.2 * breath - 0.35 * hold;
    P.hz += -0.3 * up - 0.35 * breath - 0.25 * hold;
    P.hp = -0.08 * up - 0.12 * breath + 0.05 * hold;
    P.hx += -0.25 * up;
    P.hr = 0.1 * proud * sin(u * 3);
    P.hw = 0.18 * up;
    cheeks(0.1 + 0.7 * breath + 0.85 * hold * (seen ? 0 : 1));
    P.quake = 0.6 * hold * calm;
    P.shake = 0.5 * ease((u - 4.4) / 0.4) * hold * calm;
    P.lv = REST - 0.2 * blown;
    for (const a of puffs) gulp((u - a + 0.55) * 2, 1.0);
    P.big = seen
      ? 0
      : 1.22 *
        blown *
        (1 +
          0.03 * sin(u * 14) * calm +
          0.24 * ease((u - 4.1) / 0.8) +
          0.05 * sin(t * 50) * hold * ease((u - 4.4) / 0.4) * calm);
    {
      const sw = proud * sin((u - 2.75) * 6.5);
      P.hx += 0.34 * sw;
      P.hr += 0.13 * sw;
      P.wag += 0.16 * sw;
      P.aw += 0.2 * sw;
      P.by = 0.3 * max(0, sw) + 0.14 * abs(sin(t * 25)) * hold * ease((u - 4.4) / 0.3);
      P.fy = 0.3 * max(0, -sw);
      P.fp = -0.25 * max(0, -sw);
      P.bp = -0.2 * max(0, sw);
      P.hz -= 0.45 * hold * ease((u - 4.4) / 0.5);
    }
    P.pop = pop;
    P.look = 0.55 * up;
    P.up = 0.15 * up;
    P.brow = 0.7 * proud - 0.6 * hold;
    P.lid = 0.06 * hold * abs(sin(t * 37));
    P.drip = -1;
    P.mood =
      breath > 0.3 && u < 2.4
        ? 'sniff'
        : u < 2.6
          ? 'idle'
          : u < 4.05
            ? 'smug'
            : u < 4.45
              ? 'shock'
              : u < T1
                ? 'grit'
                : u < 5.7
                  ? 'stun'
                  : u < 6.3
                    ? 'dazed'
                    : 'grit';
    if (seen) {
      const r = ring(pop, 17, 5);
      P.hz -= 0.5 * beat(pop, -0.02, 0.05, 0.1, 0.6);
      P.hr += 0.26 * sin((u - 5.75) * 22 - 0.7) * span(u, 5.75, 6.25, 0.1);
      {
        const st = beat(u, 6.35, 6.45, 6.47, 6.52) + beat(u, 6.6, 6.7, 6.72, 6.77),
          th = ring(u - 6.52, 22, 9) + ring(u - 6.77, 22, 9);
        P.fy = 0.6 * st;
        P.fp = -0.35 * st;
        P.hy += 0.15 * st - 0.16 * th;
        P.wag += 0.12 * th;
        P.slosh = 0.3 * th;
        P.hy -= 0.22 * beat(u, 5.25, 5.45, 5.6, 5.78);
      }
      P.hw = 0.18 * up + 0.5 * sin((u - 5.75) * 22) * span(u, 5.75, 6.25, 0.1);
      P.hp += 0.1 * r;
      cheeks(0.1 + 0.3 * r);
      P.brow = -0.8 * ease((u - 6.3) / 0.2);
      P.look = 0;
      P.up = 0;
    }
    hic(u - T1, 3, 1.3);
    if (u > T1 && u < T1 + 0.3) P.mood = 'stun';
  }
  // Laughing on a full stomach: it gurgles up and down the S, a bubble escapes with every second ha, the strainer slaps the floor.
  function laugh(p, u, t, calm) {
    const on = ease(p / 0.1) * (1 - ease((p - 0.88) / 0.12)),
      h = u * 4,
      ha = sin(h * PI) ** 2,
      slap = abs(sin(h * PI));
    P.hy += (0.12 + 0.24 * ha) * on * calm;
    P.hz -= 0.5 * on;
    P.hp = -0.24 * on + 0.1 * ha * on;
    P.hr = 0.12 * sin(u * 4) * on;
    P.hx += 0.2 * sin(u * 4) * on;
    P.wag = 0.2 * sin(h * 2 * PI) * on * calm;
    cheeks(0.1 + (0.2 + 0.5 * ha) * on);
    P.quake = 0.3 * on;
    P.fy = 0.42 * slap * on;
    P.fp = -0.35 * slap * on;
    P.ar = 0.3 * ha * on;
    P.aw = -0.15 * on;
    P.np = 0.95 - 0.5 * on * ha;
    P.lid = 0.3 * ha * on;
    P.lidR = 0.25 * ha * on;
    P.slosh = 0.2 * sin(h * 2 * PI) * on;
    P.lv = REST + 0.05 * ha;
    gulp(0.5 + 0.32 * sin(h * PI), 0.9 * on);
    for (const [i, a] of [0.3, 0.8, 1.3].entries()) if (u > a) P.hic.push([u - a, 4 + i, 0.7]);
    P.mood = sin(h * 2 * PI) > -0.4 ? 'haha' : 'chuckle';
    P.up = 0.3 * on;
    P.drip = -1;
    void t;
  }
  // Breath in, through the wrong end: everything in the glass shoots up into his head.
  function gasp(p, u) {
    const a = beat(p, 0, 0.12, 0.62, 1);
    P.hy += 1.05 * a;
    P.hz -= 0.35 * a;
    P.hp = -0.14 * a;
    P.full = 1 - 0.17 * a;
    P.lv = REST - 0.45 * a;
    cheeks(0.1 + 1.0 * beat(p, 0.02, 0.16, 0.6, 0.9));
    P.quake = 0.6 * a;
    P.shake = 0.9 * a;
    P.by = 0.3 * a;
    P.bp = 0.5 * a;
    P.lid = 0.55 * beat(p, 0.02, 0.1, 0.16, 0.36);
    P.ar = 1.0 * a;
    P.np = 0.95 - 0.95 * a;
    P.pf = 0.5 - 0.4 * a;
    P.mood = 'shock';
    P.brow = a;
    P.drip = -1;
    gulp(u * 7, 1.3 * a);
  }
  // The garden hose gets away from him: he hangs on to his own spout while it sprays in circles.
  function panic(p, u, t, calm) {
    const on = ease(p / 0.08) * (1 - ease((p - 0.9) / 0.1)),
      a = u * 12,
      run_ = u * 9;
    P.wag = 0.34 * sin(a) * on * calm;
    P.hx += 0.45 * sin(a + 0.8) * on * calm;
    P.hy += (0.1 + 0.3 * abs(sin(a))) * on;
    P.hz += 0.3 * cos(a) * on * calm;
    P.hr = 0.2 * sin(a + 0.4) * on;
    P.hw = 0.35 * sin(a * 0.5) * on;
    P.fy = 0.35 * max(0, sin(run_ * 2)) * on;
    P.by = 0.3 * max(0, -sin(run_ * 2)) * on;
    P.fp = -0.3 * max(0, sin(run_ * 2)) * on;
    P.bp = 0.3 * max(0, -sin(run_ * 2)) * on;
    P.aw = (0.05 + 0.5 * sin(a * 0.7)) * on;
    P.ar = (0.5 + 0.5 * cos(a * 0.7)) * on;
    P.np = 0.95 - 0.9 * on;
    cheeks(0.3 + 0.35 * sin(a * 2));
    P.quake = 0.5 * on;
    P.lid = 0.3 * abs(sin(a)) * on;
    P.jet = u - 0.08;
    P.cut = u - 1.55;
    P.thin = 1;
    P.lv = REST - 0.3 * p;
    P.slosh = 0.4 * sin(a) * on;
    P.drip = -1;
    P.mood = (u * 3) % 1 < 0.6 ? 'shock' : 'stun';
    P.brow = on;
    P.look = -sin(a * 0.5);
    P.pf = 0.5;
  }
  // Seasick on his own slime.
  function dizzy(p, u, t, calm) {
    const on = ease(p / 0.08) * (1 - ease((p - 0.86) / 0.14)),
      a = u * 5.4,
      r = on * calm;
    P.hx += 0.65 * r * sin(a);
    P.hz += 0.5 * r * cos(a) - 0.1 * on;
    P.hy += 0.2 * on + 0.15 * sin(2 * a) * on;
    P.hr = -0.26 * sin(a - 0.4) * on;
    P.hp = 0.2 * cos(a - 0.4) * on;
    P.wag = 0.25 * sin(a - 1.2) * on;
    P.slosh = 0.5 * sin(a - 1.6) * on;
    P.cL = 0.1 + 0.45 * on * (0.5 + 0.5 * sin(a));
    P.cR = 0.1 + 0.45 * on * (0.5 - 0.5 * sin(a));
    P.aw = -0.4 * on + 0.5 * sin(a) * on;
    P.ar = -0.3 * on + 0.3 * cos(a) * on;
    P.np = 1.1;
    gulp(0.5 + 0.4 * sin(a * 0.9 - 1), 1.1 * on);
    P.dizzy = on;
    P.mood = p < 0.2 ? 'stun' : 'dazed';
    P.look = sin(a);
    P.up = cos(a);
    P.lid = 0.05 * on;
    void t;
  }
  // ---- without his spout. It cracks off the ball. Never mind: he takes a gulp, twice as big. Now where is that supposed to go?
  function disarmed(p, u, t, calm) {
    P.off = u - 0.02;
    P.lv = mix(REST, 0.36, ease((u - 0.3) / 1.2));
    const h1 = ring(u, 16, 5),
      see = span(u, 0.5, 1.25, 0.14),
      brave = span(u, 1.3, 1.95, 0.12),
      stuck = ease((u - 1.6) / 0.1) * (1 - ease((u - 5.22) / 0.1)),
      trip = u - 1.7;
    // Up, down, up, down, up: the gulp finds both ends shut.
    const go = (a) => ease(trip / 0.55 - a),
      g = 0.02 + 0.96 * (go(0) - go(1.15) + go(2.2) - go(3.2) + go(4.1) - 0),
      at = trip > 0 && u < 5.0,
      top = max(0, g - 0.8) / 0.18,
      low = max(0, 0.2 - g) / 0.18;
    if (at) gulp(g, 1.55);
    const pull = [2.55, 3.65].reduce((s, a) => s + beat(u, a, a + 0.24, a + 0.36, a + 0.6), 0),
      free_ = u - 5.22,
      bang = beat(u, 5.2, 5.3, 5.36, 5.75),
      fill = trip > 0 && u < 5.2 ? min(1, top) : 0,
      limp = ease((u - 5.35) / 0.45);
    P.hx += -0.55 * h1 + 0.35 * see - 0.25 * brave + 0.45 * pull;
    P.hr = 0.32 * h1 - 0.14 * see + 0.16 * pull;
    P.hw = 0.35 * see;
    P.hp = 0.2 * see - 0.12 * brave + 0.12 * pull + 0.26 * limp - 0.15 * bang;
    P.hy +=
      0.4 * brave * ease((u - 1.3) / 0.2) -
      0.55 * beat(u, 1.45, 1.62, 1.72, 2.0) +
      0.55 * pull +
      fill * (0.18 + 0.2 * go(1.5) + 0.26 * go(3.6)) +
      0.5 * bang -
      0.55 * limp;
    P.hz += -0.3 * brave + 0.1 * pull;
    P.wag = 0.18 * sin(trip * 7) * stuck * (at ? 1 : 0) * calm;
    P.fy = 0.7 * beat(u, 1.3, 1.46, 1.5, 1.6) + 0.55 * beat(free_, 0, 0.1, 0.14, 0.34);
    P.fp = -0.3 * beat(u, 1.3, 1.46, 1.5, 1.6) - 0.5 * beat(free_, 0, 0.1, 0.14, 0.34);
    P.by = 0.35 * beat(u, 2.55, 2.65, 2.7, 2.85) + 0.35 * beat(u, 3.65, 3.75, 3.8, 3.95);
    cheeks(0.1 + 1.0 * fill + 0.15 * h1);
    {
      const last = span(u, 4.3, 5.18, 0.12),
        kick = last * abs(sin((u - 4.3) * (9 + 5 * (u - 4.3))));
      P.by += 0.42 * kick;
      P.bp = -0.35 * kick;
      P.hr += 0.12 * last * sin((u - 4.3) * (9 + 5 * (u - 4.3)));
      cheeks(P.cL + 0.35 * last * ease((u - 4.3) / 0.8));
      P.hx += 0.14 * last * sin((u - 4.3) * 9);
      P.hr += fill * (go(1.5) - go(3.6)) * -0.16;
    }
    P.quake = 0.9 * fill * calm;
    P.shake = (0.5 * fill + 0.35 * pull) * calm;
    P.lid = 0.08 * fill * abs(sin(t * 40));
    P.pf = 0.5 + 0.35 * ease((u - 1.55) / 0.1) - 0.8 * ease((u - 1.7) / 0.4) + 0.25 * ease((u - 5.3) / 0.4);
    P.glow = 0.35 * fill;
    P.brow = 0.9 * max(see, limp) - brave + 0.6 * pull;
    P.look = 0.8 * see - 0.7 * pull;
    P.up = 0.3 * see - 0.6 * pull;
    if (u > 4.98) {
      hic(u - 5.2, 7, 1.5);
    }
    P.mood =
      u < 0.45
        ? 'shock'
        : u < 1.25
          ? 'idle'
          : u < 1.95
            ? 'angry'
            : u < 2.3
              ? 'smug'
              : u < 2.55
                ? 'shock'
                : u < 3.1
                  ? 'grit'
                  : u < 3.6
                    ? 'stun'
                    : u < 4.2
                      ? 'grit'
                      : u < 5.2
                        ? 'shock'
                        : u < 5.45
                          ? 'stun'
                          : 'sniff';
    P.drip = -1;
  }
  // ---- he gives up. He pulls his own foot up in front of his face and hides behind it, the S curled round him. Then he looks over the rim.
  function surrender(p, u, t, calm) {
    P.off = 999;
    const shut = ease(u / 0.3),
      low = ease((u - 3.15) / 1.0),
      hide = shut * (1 - low),
      peek = span(u, 1.6, 2.35, 0.24) * 0.85 + span(u, 2.68, 3.4, 0.2) * 1.0,
      duck = beat(u, 2.33, 2.4, 2.48, 2.66),
      bout = (a, b) => beat(u, a, a + 0.07, b - 0.08, b),
      fear = (bout(0.34, 0.78) + 0.9 * bout(0.98, 1.4) + bout(2.42, 2.68)) * calm,
      q = sin(t * 62),
      breath = beat(u, 0.78, 0.86, 0.9, 0.98) + beat(u, 1.4, 1.48, 1.52, 1.62),
      sigh = beat(u, 3.95, 4.15, 4.2, 4.5);
    P.curl = hide;
    P.peek = min(1, peek) + 0.045 * sin(t * 62 - 2.4) * fear + 0.07 * breath - 0.05 * duck;
    P.lv = 0.5;
    P.pf = 0.5 * (1 - shut * (1 - low));
    P.pf = 0;
    P.hx = mix(P.hx, 0, shut);
    P.hy = mix(P.hy, 1.62 + 0.14 * P.peek - 0.12 * duck, hide) - 0.3 * low;
    P.hz = mix(P.hz, -0.95, hide);
    P.hp = 0.05 * hide + 0.14 * low - 0.05 * P.peek * hide;
    P.hw = 0;
    P.hr = 0.05 * hide * sin(u * 1.7) + 0.024 * q * fear - 0.07 * sigh;
    P.hx += 0.025 * q * fear;
    P.hy += 0.1 * breath * hide + 0.24 * sigh;
    P.hp -= 0.1 * sigh;
    P.wag = 0.09 * ring(u - 4.25, 9, 3);
    cheeks(-0.1 * shut);
    P.shake = 1.1 * fear * shut * calm;
    P.look = 0.7 * sin((u - 1.6) * 5) * span(u, 1.75, 2.3, 0.12);
    P.up = 0.1 * peek;
    P.brow = 1;
    P.drip = -1;
    P.mood = u < 0.12 ? 'shock' : u < 1.5 ? 'stun' : u < 3.2 ? 'shock' : 'sniff';
    P.lid = 0.04 * fear * abs(sin(t * 43));
    P.slosh = 0.12 * fear * sin(t * 31);
  }
  // ---- later: he cleans the path. The acid wells up, he puts his foot into it, and it is gone. He could do this all day.
  function helps(p, u) {
    P.off = 999;
    const lift = beat(u, 0.1, 0.5, 0.62, 0.92),
      down = beat(u, 0.8, 0.98, 1.1, 1.5),
      a = [1.0, 1.55, 2.1];
    P.pf = 1.25 * ease(u / 0.7) * (1 - a.reduce((s, x) => s + 0.34 * ease((u - x) / 0.5), 0));
    P.pf = max(0, P.pf);
    P.fy = 0.8 * lift;
    P.fp = -0.35 * lift;
    P.hp = 0.12 * span(u, 0.2, 1.2, 0.3);
    P.hx += -0.1 * span(u, 0.2, 2.4, 0.4);
    P.hy += 0.15 * lift - 0.3 * down;
    P.hr = 0.08 * span(u, 0.2, 2.4, 0.4);
    let full = 0;
    for (const x of a) {
      gulp(((u - x) / 0.6) * 1.1 - 0.05, 1.1);
      full += beat(u, x + 0.45, x + 0.62, x + 0.66, x + 1.1);
    }
    P.lv = 0.5 + 0.1 * span(u, 1.2, 3, 0.6);
    cheeks(0.1 + 0.4 * full);
    P.wag += 0.1 * sin((u * 2 * PI) / 1.05) * span(u, 1, 2.8, 0.3);
    P.look = -0.6 * span(u, 0.1, 2.2, 0.2);
    P.up = -0.6 * span(u, 0.1, 2.2, 0.2);
    P.brow = 0.5;
    P.drip = -1;
    P.mood = u < 1 ? 'idle' : u < 2.75 ? 'sniff' : 'chuckle';
    hic(u - 3.05, 8, 0.6);
    if (u > 3.05) P.mood = u < 3.2 ? 'shock' : 'chuckle';
    void p;
  }
  // ---- the last sip. It is one too many. The glass bursts, his feet drop, and the head whirls down on its spout into his own foot like an egg into its cup.
  const POP = 1.2;
  function end(p, u, t, calm) {
    const load = ease(u / 1.0),
      still = beat(u, 0.95, 1.02, 1.14, 1.2);
    P.burst = u - POP;
    gulp(u / 0.5 - 0.05, 1.5);
    gulp(u / 0.5 - 0.65, 1.7);
    gulp(u / 0.5 - 1.2, 1.8);
    P.full = 1 + 0.22 * load;
    P.lv = REST + (1 - REST) * load;
    cheeks(0.1 + 1.0 * load - 0.7 * ease((u - POP) / 0.2));
    P.quake = 1.1 * load * (1 - still) * calm;
    P.shake = 1.5 * load * (1 - still) * calm;
    P.hy += 0.5 * load - 0.25 * beat(u, 0, 0.2, 0.3, 0.6);
    P.hp = -0.12 * load;
    P.lid = 0.12 * load * abs(sin(t * 47));
    P.ar = 0.7 * load;
    P.np = 0.95 - 0.5 * load;
    P.pf = 0.5 * (1 - load);
    P.drip = -1;
    P.glow = 0.6 * load * (1 - ease((u - POP) / 0.1));
    P.brow = 0.6;
    P.pool = 0.8 * ease((u - POP - 0.25) / 0.5);
    P.mood = u < 0.12 ? 'stun' : u < 0.5 ? 'sniff' : u < 0.98 ? 'grit' : u < POP + 0.95 ? 'shock' : 'ko';
    if (P.burst > 0) {
      const g = P.burst;
      P.spin = 1;
      P.aw = -g * 0;
      P.ar = mix(0.7, 0.15, ease(g / 0.2));
      P.np = 0.4;
    }
  }
  // ---- between fights. A hiccup, breath held against it, and a much bigger hiccup; and the foot steals a sip while he looks the other way.
  function fidget(t, calm) {
    const a = now(t, 8.4, 3.7, 0.5),
      b = now(t, 8.4, 3.7, 4.5);
    if (a >= 0) {
      const u = a * 3.7,
        hold = span(u, 1.0, 2.55, 0.16) * (u < 2.62 ? 1 : 0);
      cheeks(P.cL + 0.75 * hold);
      P.cL += 0.28 * hold * sin(u * 11);
      P.cR -= 0.28 * hold * sin(u * 11);
      P.hr += 0.07 * hold * sin(u * 11);
      P.by = 0.2 * hold * max(0, sin(u * 11));
      P.quake = 0.7 * hold * ease((u - 1.3) / 1) * calm;
      P.shake = 0.9 * hold * ease((u - 1.5) / 0.8) * calm;
      P.hy += 0.15 * hold;
      P.hp = -0.08 * hold;
      P.up = 0.9 * beat(u, 0.5, 0.62, 0.8, 1.0);
      P.look = 0.8 * sin((u - 1.2) * 5) * hold;
      P.mood = u < 0.4 ? 'smug' : u < 0.95 ? 'idle' : u < 2.62 ? 'grit' : u < 3.0 ? 'dazed' : 'chuckle';
      P.brow = 0.6 * hold;
      hic(u - 0.4, 10, 0.8);
      hic(u - 2.62, 11, 1.7);
      if (u > 0.4 && u < 0.6) P.mood = 'shock';
    } else if (b >= 0) {
      const u = b * 3.7,
        look = beat(u, 0.1, 0.3, 0.75, 0.95),
        out = ease((u - 0.8) / 0.55) * (1 - ease((u - 2.25) / 0.25)),
        hop1 = beat(u, 0.8, 1.05, 1.1, 1.35) + beat(u, 2.22, 2.34, 2.38, 2.5),
        inno = span(u, 0.85, 3.1, 0.14);
      P.fx += -0.15 * out;
      P.fz += 1.15 * out;
      P.fy = 0.4 * hop1;
      P.fp = -0.3 * hop1;
      P.hw = -0.35 * look + 0.4 * inno;
      P.look = -0.9 * look + 0.9 * inno * (1 - beat(u, 1.6, 1.68, 1.95, 2.02) * 2);
      P.hx += 0.1 * inno;
      P.up = 0.6 * inno;
      P.pool = -(0.62 * ease((u - 0.3) / 0.6) * (1 - ease((u - 1.45) / 0.5)));
      gulp((u - 1.5) * 1.9, 1.35);
      cheeks(P.cL + 0.6 * beat(u, 2.0, 2.15, 2.5, 2.8));
      P.np += 0.35 * abs(sin(u * 8)) * inno;
      P.brow = 0.6 * inno;
      P.mood = u < 0.8 ? 'idle' : u < 2.0 ? 'sniff' : u < 2.9 ? 'smug' : 'wink';
    }
  }

  // ---- numbers into a hose and everything on it
  const C = me.hose.c,
    F = Array.from({ length: M + 1 }, () => V()),
    neck = V(),
    foot = V(),
    v = V(),
    w = V(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    e = new T.Euler(),
    m4 = new T.Matrix4(),
    inv = new T.Matrix4(),
    one = V(),
    mouth = V(),
    aimAt = V(),
    id = new T.Quaternion();
  const rnd = (i, k = 1) => {
      const x = sin(i * 127.1 + k * 311.7) * 43758.5453;
      return x - floor(x);
    },
    slow = (t) => (1 - exp(-1.5 * t)) / 1.5;
  // Thrown up at t = 0 from height y with speed u, bouncing on a floor at r: height at time t.
  const bounce = (y, u, r, t) => {
    for (let i = 0; i < 6; i++) {
      const land = (u + sqrt(max(0, u * u + 2 * G * (y - r)))) / G;
      if (t < land) return y + u * t - (G * t * t) / 2;
      t -= land;
      u = (G * land - u) * 0.36;
      y = r;
      if (u < 0.5) return r;
    }
    return r;
  };
  const shut = new T.Quaternion(),
    pts = Array.from({ length: 9 }, () => V());
  const onHose = (u, o) => {
      const x = max(0, min(M - 0.001, u * M)),
        i = floor(x);
      return o.lerpVectors(C[i], C[i + 1], x - i);
    },
    along = (u, o) => {
      const i = max(1, min(M - 1, Math.round(u * M)));
      return o.subVectors(C[i + 1], C[i - 1]).normalize();
    };
  function apply() {
    const t = P.t,
      calm = P.calm,
      shake = P.shake * calm,
      gone = P.burst,
      head = J.head,
      f = J.foot,
      boot = J.boot;
    neck.set(
      P.hx + K.x.x + 0.03 * shake * sin(t * 71),
      P.hy + 0.02 * shake * sin(t * 97),
      P.hz + K.z.x + 0.03 * shake * sin(t * 83),
    );
    e.set(P.hp + K.nod.x + 0.012 * shake * sin(t * 91), P.hw, P.hr - 0.22 * K.x.x + 0.014 * shake * sin(t * 77), 'YXZ');
    head.quaternion.setFromEuler(e);
    head.position.copy(neck);
    head.scale.setScalar(1);
    f.position.set(P.fx, P.fy, P.fz);
    f.quaternion.setFromEuler(e.set(P.fp, 0, P.fr, 'YXZ'));
    lift(f, 1.06);
    boot.position.set(P.bx, P.by + ANKLE, P.bz);
    boot.quaternion.setFromEuler(e.set(P.bp, P.bw, P.br, 'YXZ'));
    boot.position.y += 0.55 * abs(sin(P.bp)) * (P.bp > 0 ? 1 : 0.6);
    foot.set(0, TOP, 0).applyQuaternion(f.quaternion).add(f.position);
    if (P.curl < 0.999) {
      ess(foot, neck, { heel: P.bz, wag: P.wag + K.wag.x, bow: P.bow }, C);
    }
    if (P.curl > 0.001) {
      // Hidden: the foot is up before his face, mouth towards him, and the hose runs from it down to the floor and round his left side back to his neck.
      const k = P.peek,
        hy = neck.y,
        y = hy + 1.32 - 1.05 * k,
        z = neck.z + 1.42 + 0.12 * k,
        tip = 1.42 + 0.2 * k;
      shut.setFromEuler(e.set(tip, 0, 0));
      w.set(0, y, z);
      const top = v.set(0, TOP, 0).applyQuaternion(shut).add(w);
      const d = [0, cos(tip), sin(tip)];
      pts[0].copy(top);
      pts[1].set(top.x + 0.1, top.y + d[1] * 0.45, top.z + d[2] * 0.45);
      pts[2].set(0.55, max(0.62, y - 0.9), top.z + 0.85);
      pts[3].set(1.5, 0.56, top.z + 0.35);
      pts[4].set(2.35, 0.55, 0.6);
      pts[5].set(2.0, 0.55, -1.1);
      pts[6].set(0.9, 0.55, -1.75);
      pts[7].set(0.12, max(0.6, hy - 0.62), neck.z - 0.22);
      pts[8].copy(neck);
      free(pts, F);
      const c = P.curl;
      if (c > 0.999) C.forEach((a, i) => a.copy(F[i]));
      else C.forEach((a, i) => a.lerp(F[i], c));
      f.position.lerp(w, c);
      f.quaternion.slerp(shut, c);
      f.position.y += 0.6 * sin(PI * c);
      if (c < 0.999) {
        foot.set(0, TOP, 0).applyQuaternion(f.quaternion).add(f.position);
        v.subVectors(foot, C[0]);
        for (let i = 0; i < 14; i++) C[i].addScaledVector(v, (1 - i / 14) ** 2);
      }
      // The boot sits out to the side, on the floor.
      const cb = min(1, c / 0.8);
      boot.position.lerp(w.set(2.55, 0.7, 1.9), cb);
      boot.position.y += 0.75 * sin(PI * cb) + 0.75 * sin(PI * c);
      boot.quaternion.slerp(q.setFromEuler(e.set(-1.15, 0.75, 0, 'YXZ')), cb);
      C.forEach((a, i) => {
        const u = i / M;
        a.y = max(
          a.y,
          mix(a.y, 0.52 + 0.3 * exp(-(((u - HEEL) / 0.06) ** 2)) + 0.3 * exp(-(((u - WAIST) / 0.06) ** 2)), c),
        );
      });
    }
    // Collars sit on the hose; the shin joins the lower one to the boot.
    for (const [n, u] of [
      ['heel', HEEL],
      ['waist', WAIST],
    ]) {
      const j = J[n];
      onHose(u, j.position);
      j.quaternion.setFromUnitVectors(UP, along(u, v));
      let k = 0;
      for (const [g, big] of P.gulps) k += big * exp(-(((g - u) / 0.05) ** 2));
      j.scale.setScalar(1 + 0.045 * min(1.2, k));
    }
    {
      const s = J.shin,
        a = v.set(0, 0.1, 0).applyQuaternion(boot.quaternion).add(boot.position),
        h = J.heel.position;
      w.subVectors(h, a);
      const l = w.length();
      s.position.copy(a);
      s.quaternion.setFromUnitVectors(UP, w.multiplyScalar(1 / l));
      s.scale.set(1, max(0.05, l - 0.5), 1);
    }

    // Head, spout, cheeks, lid.
    for (const [s, k] of [
      [1, 'L'],
      [-1, 'R'],
    ]) {
      const c = P['c' + k] + K.cheek.x + 0.07 * P.quake * sin(t * 63 + s),
        j = J['cheek' + k];
      j.position.set(
        s * (CHEEK[0] + 0.42 * max(-0.35, min(1.25, c))),
        CHEEK[1] + (s > 0 ? 0 : 0.16) + 0.03 * P.quake * sin(t * 71 + s),
        CHEEK[2],
      );
      j.rotation.set(0.05 * P.quake * sin(t * 57), 0, 0);
    }
    J.lid.position.set(0, 0.16 + HEAD[1] + 0.18 + P.lid + max(0, K.lid.x), 0);
    J.lid.rotation.set(0, 0, P.lidR + 0.3 * K.lid.x);
    const arm = J.arm,
      nz = J.nozzle;
    arm.position.set(SHOULDER[0] + 0.12, SHOULDER[1], SHOULDER[2]);
    arm.rotation.set(P.ap + K.armP.x, P.aw, P.ar + K.arm.x, 'YXZ');
    nz.position.set(...WRIST);
    nz.rotation.set(P.np + 0.5 * K.armP.x, P.nw, 0, 'YXZ');
    arm.scale.setScalar(P.off > 500 ? 0 : 1);
    if (gone > 0) fly(gone, t);
    head.updateMatrix();
    arm.updateMatrix();
    nz.updateMatrix();
    m4.multiplyMatrices(head.matrix, arm.matrix);
    if (P.off > 0 && P.off < 500) {
      const g = min(P.off, 4),
        k = min(1, g / 0.8),
        a = v.setFromMatrixPosition(m4),
        y = bounce(a.y, 5, 0.71, g),
        x = mix(a.x, 4.3, k),
        z = mix(a.z, 2.6, k);
      m4.decompose(w, q2, one);
      q.setFromEuler(e.set(0.03 + (1 - k) * 8, 0.6 + 4 * (1 - k), 0.05, 'YXZ'));
      q.slerp(q2, 1 - ease(g / 0.16));
      m4.compose(w.set(x, y, z), q, one.set(1, 1, 1)).premultiply(inv.copy(head.matrix).invert());
      m4.decompose(arm.position, arm.quaternion, arm.scale);
      arm.scale.setScalar(1);
      nz.rotation.set(0.05 + 0.6 * ring(g - 0.75, 14, 4), 0.1, 0);
      arm.updateMatrix();
      nz.updateMatrix();
    }
    m4.multiplyMatrices(head.matrix, P.off > 0 ? inv.makeTranslation(...SHOULDER) : arm.matrix);
    if (P.off <= 0) m4.multiply(nz.matrix);
    mouth.set(P.off > 0 ? 0.55 : 0, 0, P.off > 0 ? 0 : NOSE).applyMatrix4(m4);
    hose(t, gone);
    slime(t, gone);
    bubbles(t);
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
  // A round foot that tips stands on its rim.
  const lift = (j, r) => {
    const s = hypot(j.quaternion.x, j.quaternion.z) * 2;
    if (P.fy < 0.4) j.position.y = max(j.position.y, r * min(1, s));
  };
  // Clear rubber: it swells over every gulp, and the collars pinch it.
  const PINCH = Float64Array.from({ length: M + 1 }, (_, i) => {
      const u = i / M;
      return max(
        0,
        1 -
          exp(-(((u - HEEL) / 0.032) ** 2)) -
          exp(-(((u - WAIST) / 0.028) ** 2)) -
          exp(-((u / 0.03) ** 2)) -
          exp(-(((1 - u) / 0.03) ** 2)),
      );
    }),
    R = new Float32Array(M + 1),
    FAR = new Float64Array(M + 1),
    onLine = (u, o, i) => o.copy(C[i]),
    wideAt = (u, i) => R[i];
  function hose(t, gone) {
    for (let i = 0; i <= M; i++) {
      const u = i / M,
        c = PINCH[i];
      let k = 0;
      for (const [g, big] of P.gulps) k += big * exp(-(((u - g) / 0.068) ** 2));
      FAR[i] = k;
      R[i] = P.full + c * 0.5 * min(1.5, k) + (1 - P.full) * (1 - c) + 0.012 * sin(u * 40 - t * 5) * c;
    }
    const on = !(gone > 0);
    me.hose.mesh.visible = me.slime.mesh.visible = on;
    if (!on) return;
    me.hose.set(onLine, wideAt);
    const y0 = min(C[0].y, C[M].y) - 0.3,
      y = mix(y0, C[M].y + 0.1, P.lv),
      sips = P.gulps.some(([a, big]) => big > 0.4 && a > 0 && a < 1);
    // Above the level there is only what is being swallowed: a fat slug of slime in empty glass.
    me.slime.set(onLine, (u, i) =>
      sips ? R[i] * max(0, ease((y + 0.12 - C[i].y) / 0.24 + 0.5), sqrt(ease(FAR[i] * 1.7 - 0.25))) : R[i],
    );
    const g = me.slime.g;
    const b = boxOf(g),
      lo = b.min.y,
      hi = b.max.y;
    let top = y;
    for (const [a, big] of P.gulps)
      if (a > 0 && a < 1 && big > 0.4) top = max(top, onHose(min(1, a + 0.06), v).y + 0.7);
    me.slime.mesh.set((top - lo) / max(0.1, hi - lo), P.slosh + K.sx.x, K.sz.x, 1 + 2 * min(1, P.gulps.length));
  }
  // The box round the slime, straight from its corners.
  function boxOf(g) {
    const b = (g.boundingBox ??= new T.Box3()),
      A = g.attributes.position.array;
    let x0 = Infinity,
      y0 = x0,
      z0 = x0,
      x1 = -x0,
      y1 = x1,
      z1 = x1;
    for (let i = 0; i < A.length; i += 3) {
      const x = A[i],
        y = A[i + 1],
        z = A[i + 2];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    b.min.set(x0, y0, z0);
    b.max.set(x1, y1, z1);
    return b;
  }
  // ---- he flies apart
  function fly(g, t) {
    const kick = (j, i, r, up, out, tip) => {
      const a = [2.6, 0.7, -0.6, 3.9][i],
        k = ease(g / 0.9);
      j.position.x += cos(a) * out * slow(g);
      j.position.z += sin(a) * out * slow(g);
      j.position.y = bounce(j.position.y, up, r, g);
      q.setFromEuler(e.set(tip, a, 0, 'YXZ'));
      j.quaternion.slerp(q, k);
      if (k < 1)
        j.quaternion.multiply(
          q2.setFromAxisAngle(v.set(rnd(i, 5) - 0.5, 0, rnd(i, 6) - 0.5).normalize(), (1 - k) * k * 12),
        );
      const s = abs(w.set(0, 1, 0).applyQuaternion(j.quaternion).y);
      return s;
    };
    for (const [n, i, up, out] of [
      ['heel', 1, 6, 5.0],
      ['waist', 2, 8, 6.4],
    ]) {
      const j = J[n];
      j.scale.setScalar(1);
      const s = kick(j, i, 0.36, up, out, 0);
      j.position.y = max(j.position.y, 0.34 * s + 0.7 * sqrt(max(0, 1 - s * s)));
    }
    {
      const j = J.boot;
      kick(j, 3, 0.5, 5, 3.2, 0);
      const y = j.position.y;
      j.position.y = max(y, ANKLE + 0.9 * hypot(j.quaternion.x, j.quaternion.z));
      j.quaternion.slerp(q.setFromEuler(e.set(0, 2.4, 0)), ease((g - 0.5) / 0.4));
      J.shin.scale.set(1, 0.25 + 0.12 * ring(g, 14, 4), 1);
      J.shin.position.set(0, 0.1, 0).applyQuaternion(j.quaternion).add(j.position);
      J.shin.quaternion.copy(j.quaternion);
    }
    // The foot hops to the middle and waits there. The head comes down on the turning spout, slower and slower, and sits in it.
    const f = J.foot,
      h = J.head,
      k = ease(g / 0.7),
      T1 = 1.55,
      z = clamp01(g / T1),
      up = 4 * z * (1 - z),
      sit = ease((g - T1) / 0.05);
    f.position.set(mix(P.fx, 0, k), 1.1 * 4 * clamp01(g / 0.7) * (1 - clamp01(g / 0.7)), mix(P.fz, 0.2, k));
    f.quaternion.identity();
    h.position.x = mix(h.position.x, 0, k);
    h.position.z = mix(h.position.z, 0.2, k);
    h.position.y = mix(h.position.y, 0.9, ease(z)) + 1.7 * up + 0.12 * abs(ring(g - T1, 18, 6));
    e.set(
      -0.12 * (1 - z) + 0.07 * sit + 0.12 * ring(g - T1, 13, 4),
      0.35 * sin(z * PI * 2) * (1 - z),
      0.12 * sin(z * 9) * (1 - z) - 0.1 * sit + 0.1 * ring(g - T1, 11, 3.5),
      'YXZ',
    );
    h.quaternion.setFromEuler(e);
    // The spout as a rotor: it whirls round its own ball.
    const a = J.arm,
      turns = 5,
      r = g < T1 ? turns * (1 - (1 - z) ** 1.6) : turns;
    a.rotation.set(-r * 2 * PI, 0, mix(0.5, -0.5 + 0.2 * ring(g - T1, 10, 3), ease((g - T1 + 0.2) / 0.3)), 'XYZ');
    J.nozzle.rotation.set(mix(0.4, 1.1, sit), 0, 0);
    const l = J.lid,
      c = clamp01(g / 0.95);
    l.position.y += 4.2 * 4 * c * (1 - c) + 0.0;
    l.rotation.set(g < 0.95 ? g * 13.2 : 0, 0, 0.16 * ease((g - 0.9) / 0.1) + 0.2 * ring(g - 0.95, 20, 6));
    void t;
  }

  // ---- slime: the stream, the puddle it makes, the puddle he stands in, drops
  const mm = new T.Matrix4(),
    Z = V(),
    sp = V(),
    land = V();
  function slime(t, gone) {
    const j = me.jet,
      on = P.jet > 0 && P.cut < FLIGHT + 0.12,
      head = min(FLIGHT, P.jet),
      back = max(0, P.cut),
      Dm = me.drops;
    let n = 0;
    if (P.thin) {
      m4.copy(J.head.matrix).multiply(J.arm.matrix).multiply(J.nozzle.matrix);
      w.set(0, 0, 1).transformDirection(m4);
      sp.copy(w).multiplyScalar(8);
      land.copy(mouth).addScaledVector(sp, FLIGHT);
      land.y = 0.05;
    } else {
      land.set(P.hx * 0.6 + 6 * sin(P.hw) * 0.6, 0.05, AIM);
      sp.subVectors(land, mouth).divideScalar(FLIGHT);
      sp.y += (G * FLIGHT) / 2;
    }
    j.mesh.visible = on && back < head;
    if (j.mesh.visible)
      j.set(
        (u, o) => {
          const g = back + (head - back) * u;
          o.copy(mouth).addScaledVector(sp, g);
          o.y = max(P.thin ? 0.15 : 0.4, o.y - (G * g * g) / 2);
        },
        (u) => {
          const g = back + (head - back) * u;
          return (
            (P.thin ? 0.4 : 1) *
            (0.85 + 0.3 * (g / FLIGHT)) *
            (1 + 0.2 * sin(g * 40 - t * 34)) *
            min(1, u * 7 + (back > 0 ? 0.05 : 0.85), (1 - u) * 7 + (head < FLIGHT ? 0.12 : 0.85))
          );
        },
      );
    const drop = (p, r, st = 1) => {
      if (n < DROPS && r > 0.004) Dm.setMatrixAt(n++, mm.compose(p, id, one.set(r, r * st, r)));
    };
    if (gone > 0)
      for (let i = 0; i < DROPS; i++) {
        // the glass is gone, and what was in it goes everywhere
        const a = rnd(i, 2) * 2 * PI,
          s = 2.5 + 4 * rnd(i, 3),
          y0 = 0.8 + 3.6 * rnd(i, 4),
          vy = 3 + 6 * rnd(i, 5),
          r = 0.1 + 0.15 * rnd(i, 6),
          tl = (vy + sqrt(vy * vy + 2 * G * y0)) / G;
        Z.set(
          0.9 * sin(y0 * 3) + cos(a) * s * min(gone, tl),
          y0 + vy * gone - (G * gone * gone) / 2,
          sin(a) * s * min(gone, tl),
        );
        if (gone < tl) {
          Z.y = max(Z.y, r * 1.3);
          drop(Z, r, 1.2);
        } else {
          const k = 1 - ease((gone - tl - 0.5) / 0.9);
          Z.y = 0.02 + r * 0.35;
          drop(Z, r * 1.7 * k, 0.24);
        }
      }
    if (P.jet > FLIGHT && P.cut < FLIGHT + 0.5 && !P.thin)
      for (let i = 0; i < 18; i++) {
        const life = 0.34 + 0.2 * rnd(i, 4),
          c = (P.jet - FLIGHT + rnd(i) * life) / life,
          g = (c - floor(c)) * life,
          born = P.jet - FLIGHT - g;
        if (born < 0 || born > P.jet - P.cut) continue;
        const a = rnd(i, 2) * 2 * PI + floor(c) * 2.4,
          r = 1.3 + 2.6 * rnd(i, 3),
          s = 0.13 * (1 - 0.6 * (g / life)) * (0.7 + 0.6 * rnd(i, 7));
        Z.copy(land);
        Z.x += cos(a) * r * g;
        Z.z += sin(a) * r * g;
        Z.y = max(s * 1.2, 0.2 + (5 + 2 * rnd(i, 5)) * g - (G * g * g) / 2);
        drop(Z, s, 1.15);
      }
    if (P.drip >= 0 && P.off < 0 && P.jet < 0) {
      const d = P.drip,
        grow = ease(d / 0.6),
        g = max(0, d - 0.75),
        hit = 0.75 + sqrt((2 * max(0.1, mouth.y - 0.2)) / G);
      if (d < hit) {
        Z.copy(mouth);
        Z.y -= 0.05 + 0.1 * grow + (G * g * g) / 2;
        if (Z.y > 0.2) drop(Z, 0.13 * grow, 1.3 + 0.5 * min(1, g * 5));
      } else if (d < hit + 0.28) {
        const s = d - hit;
        for (let i = 0; i < 4; i++) {
          Z.set(mouth.x + cos(i * 1.6) * s * 1.8, 0.07 + 2.6 * s - 11 * s * s, mouth.z + sin(i * 1.6) * s * 1.8);
          if (Z.y > 0.07) drop(Z, 0.06);
        }
      }
    }
    // The big bubble bursts all over him.
    if (P.pop > 0 && P.pop < 0.7)
      for (let i = 0; i < 20; i++) {
        const g = P.pop,
          a = i * 2.4,
          y = 1 - (2 * (i + 0.5)) / 20,
          r = sqrt(1 - y * y),
          k = 1.15 + 4.2 * g;
        Z.copy(big).add(w.set(cos(a) * r * k, y * k - (G * g * g) / 2, sin(a) * r * k));
        if (Z.y > 0.13) drop(Z, 0.1 * (1 - g));
      }
    Dm.count = n;
    Dm.instanceMatrix.needsUpdate = true;
    Dm.visible = n > 0;
    // Under the foot; and in front, or (in his idle theft) beside him.
    const [near, far] = me.pools,
      s = sqrt(max(0, P.pf)),
      ripple = 1 + 0.03 * sin(t * 9) * (P.gulps.length ? 1 : 0.3);
    near.visible = P.pf > 0.02 && !(gone > 0);
    near.position.set(FOOT[0], 0.012, FOOT[1] + 0.1);
    near.scale.set(2.0 * s * ripple, 0.09, 1.75 * s * (2 - ripple));
    if (P.walk > 0.01) {
      near.visible = P.walk < 0.99;
      near.scale.multiplyScalar(1 - P.walk);
    }
    const a = abs(P.pool),
      r = sqrt(a);
    far.visible = a > 0.02;
    if (gone > 0) {
      far.position.set(0, 0.012, 0.3);
      far.scale.set(3.3 * r, 0.1, 2.9 * r);
    } else if (P.pool < 0) {
      far.position.set(FOOT[0] - 0.15, 0.012, FOOT[1] + 1.25);
      far.scale.set(1.75 * r, 0.09, 1.5 * r);
    } else {
      far.position.set(0, 0.012, AIM);
      far.scale.set(2.0 * r, 0.14 * a + 0.02, 1.35 * r);
    }
  }
  // ---- bubbles: one per hiccup, straight up, wobbling, and pop; and the big one on the spout
  const big = V();
  function bubbles(t) {
    const B = me.bubbles;
    let n = 0;
    const put = (p, r, k) => {
      if (n < BUBBLES && r > 0.01)
        B.setMatrixAt(n++, mm.compose(p, id, one.set(r * (1 + k), r * (1 - k), r * (1 + k))));
    };
    for (const [u, i, k] of P.hic) {
      const life = 1.5,
        r = (0.2 + 0.1 * k) * ease(u / 0.12) * (1 + 0.1 * u);
      if (u > life + 0.07) continue;
      const pop = u > life ? 1 + (u - life) * 9 : 1;
      Z.set(0.25 * sin(u * 4 + i) * min(1, u) + 0.12 * sin(i * 5), 7.35 + 0.35 * k + 1.25 * u, 0.15 * cos(u * 3.3 + i));
      put(Z, r * pop, 0.09 * sin(u * 15) * exp(-u));
    }
    if (P.big > 0) {
      m4.copy(J.head.matrix).multiply(J.arm.matrix).multiply(J.nozzle.matrix);
      big.set(0, 0, NOSE + P.big * 0.93).applyMatrix4(m4);
      put(big, P.big, 0.03 * sin(t * 9));
    }
    B.count = n;
    B.instanceMatrix.needsUpdate = true;
    B.visible = n > 0;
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
    const wide = from && from.walk !== P.walk ? 0.4 : k === 'strike' || k === 'ouch' ? 0.05 : 0.2,
      left = from ? 1 - ease((t - begun) / wide) : 0;
    if (left > 0) for (const n in P0) if (!KEEP.has(n)) P[n] = mix(P[n], from[n] ?? P[n], left);
    apply();
  }
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    root = V(),
    rootWas = V();
  let seen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || SCALE;
      J.head.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.head.matrixWorld).divideScalar(size);
      top.x -= K.x.x;
      top.z -= K.z.x;
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        acc.copy(top).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 160);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(top);
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? min(1.35, go / pace) : 1;
      rootWas.copy(root);
      const k = P.calm;
      run(K.x, dt, -acc.x * 0.1 * k);
      run(K.z, dt, -acc.z * 0.09 * k);
      run(K.nod, dt, acc.z * 0.1 * k);
      run(K.sx, dt, -acc.x * 0.28 * k);
      run(K.sz, dt, -acc.z * 0.28 * k);
      run(K.cheek, dt, acc.y * 0.5 * k);
      run(K.arm, dt, -acc.y * 0.3 * k + acc.x * 0.12 * k);
      run(K.armP, dt, acc.z * 0.25 * k);
      run(K.lid, dt, -acc.y * 0.7 * k);
      run(K.wag, dt, acc.x * 0.06 * k);
      if (P.burst > 0 && lastBurst <= 0) {
        me.fx?.emit('chips', {
          on: me.root,
          x: 0,
          y: 3,
          z: 0,
          n: 22,
          speed: 6,
          dir: [0, 1, 0],
          colors: ['blue', 'red', 'brass', 'yellow'],
        });
        me.fx?.emit('puff', { on: me.root, x: 0, y: 2.4, z: 0, n: 9, r: 0.4, speed: 3 });
      }
      lastBurst = P.burst;
      const b = floor(((St.time ?? 0) + 1.3) / 3.1);
      if (b !== winks) {
        winks = b;
        if (St.phase === 'idle') me.face?.blink?.();
      }
      apply();
    }
    me.face?.tick?.(dt);
  }
  void LONG;
  void aimAt;
  pose(St);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      K.x.v += 4 * x * power;
      K.z.v += 4 * z * power;
      K.sx.v += 5 * x * power;
      K.sz.v += 5 * z * power;
      K.cheek.v += 6 * power;
      K.arm.v += 4 * power;
      K.lid.v += 6 * power;
      K.wag.v += 2 * power;
    },
  };
}
