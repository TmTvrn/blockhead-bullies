// What the pincers do. aim() turns a state into plain numbers (P), apply() into joints: a barrel, two legs on planted
// feet, two arms that reach for the wrists. A hand is given by its wrist (hx, hy, hz, x counted outward) and by how it
// is turned: ha tips the fingers from up to forward, hb turns the palm from the middle to the front, hc tips the
// fingers inward, hd turns the palm up; hg curls them.
// The gauntlets are heavy: what the pose wants from them they do a moment later (springs, tick()).
import * as T from 'three';
import { ease, clamp01, mix } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { namer } from '../../kit/cues.js';
import { weld } from '../../kit/weld.js';
import { V, keys, ring, leg, rehang } from '../../kit/acting/limbs.js';
import { springOf as spring, settle as run } from '../../kit/springs.js';
import { MID, HIPS, THIGH, SHIN, ANKLE, FEET, SHOULDER, UPPER, FORE } from './model.js';
const { floor, hypot } = Math,
  NONE = Object.freeze({}),
  TAU = 2 * PI,
  TWO = ['L', 'R'],
  SIGN = { L: 1, R: -1 },
  REACH = UPPER + FORE - 0.02;
export const CARD = {
  name: 'Pincers',
  line: 'He only wants a hug. Everything he hugs is flat afterwards.',
  weapon:
    'Comes up on tiptoe with open arms and claps his steel palms together. When he misses, his fingers lock and he shakes hands with himself.',
  tool: 'Punch the bayonet pin on the outer side of a wrist ring while he shakes hands with himself: the gauntlet falls off, and the hand in it is very small.',
  helps: 'He holds the two halves of a hut wall together while the little ones put in the screws.',
  pace: 1.25,
  size: [3.4, 2.4, 18],
};
const WIND = 2.7,
  CLAP = 1.3,
  LOCKED = 4.4,
  SCOOP = [1.2, 1.3],
  GONE = 6.4;
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'Hug!': [
    ['notice', 0.6],
    ['wind', WIND],
    ['strike', CLAP],
    ['recover', LOCKED],
  ],
  'Caught you': [
    ['wind', SCOOP[0], { mode: 'scoop' }],
    ['strike', SCOOP[1], { mode: 'scoop' }],
    ['recover', 2.4, { mode: 'scoop' }],
  ],
  Walk: [['idle', 3, { move: 1 }]],
  Fidget: [['idle', 8.8, { calm: true }]],
  Laugh: [['laugh', 2]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.5]],
  Fume: [['fume', 1]],
  Punched: [['ouch', 0.45, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: act('disarmed', GONE),
  Surrender: act('surrender', 4),
  Helps: [...act('helps', 5), ...act('helps', 5)],
  'Knocked out': [['die', 2.8]],
};
const nameOf = namer(REEL);
const CYCLE = 0.56,
  DUTY = 0.56,
  PACE = 1.25 / SCALE,
  HAND = { hx: 3.75, hy: 1.75, hz: 1.05, ha: 0.85, hb: -1.2, hc: 0.12, hg: 0.3, hd: 0 },
  LIE = { L: [4.2, 1.2, 2.2] };

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 });
  const fresh = () => {
    const o = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, tuck: 0, loose: 1, mesh: 0 };
    for (const n of TWO) {
      for (const k in HAND) o[k + n] = HAND[k];
      for (const k of ['fx', 'fy', 'fz', 'fp', 'fr', 'kn', 'pole', 'low']) o[k + n] = 0;
    }
    return o;
  };
  let P = fresh(),
    F = {},
    K = { L: 0, R: 0, help: -1 },
    from = null,
    start = -9,
    since = 0,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    prev = { what: '', p: 0 },
    speed = null,
    winks = 0,
    slack = 0;
  const G = {
    rx: spring(10, 0.2, 0.3, 0.14),
    rz: spring(10, 0.2, 0.3, 0.14),
    y: spring(16, 0.2, 0, 0.18),
    key: spring(40, 0.16, 0.6, 0.5),
    sx: spring(10, 0.22, 0.25, 0.5),
    sy: spring(12, 0.2, 0.25, 0.4),
    sz: spring(10, 0.22, 0.25, 0.5),
    buzz: spring(70, 0.05, 0, 0.1),
  };
  const both = (f) => TWO.forEach((n) => f(n, SIGN[n])),
    hands = (o, k = 1) =>
      both((n) => {
        for (const q in o) P[q + n] = mix(P[q + n], o[q], k);
      }),
    one = (n, o, k = 1) => {
      for (const q in o) P[q + n] = mix(P[q + n], o[q], k);
    },
    toes = (k) =>
      both((n) => {
        P['fp' + n] = 0.5 * k;
      });
  // Travels in quick little steps from z0 to z1 between the times a and b; the body goes evenly, the feet take turns.
  function trot(q, a, b, z0, z1, n = 4) {
    const u = clamp01((q - a) / (b - a));
    P.z += mix(z0, z1, u);
    both((m, s) => {
      const w = u * n + (s > 0 ? 0.5 : 0),
        i = floor(w),
        f = clamp01((w - i - 0.35) / 0.65),
        at = clamp01((i + ease(f) - (s > 0 ? 0.5 : 0) * 1) / n);
      P['fz' + m] = mix(z0, z1, u <= 0 ? 0 : u >= 1 ? 1 : at);
      if (u > 0 && u < 1) {
        P['fy' + m] = max(P['fy' + m], 0.34 * sin(PI * f));
        P.rz += s * 0.05 * sin(PI * f);
      }
    });
    return u;
  }
  const hop = (q, a, d, dz, high) => {
    const u = clamp01((q - a) / d),
      y = 4 * u * (1 - u) * high;
    P.z += dz * u;
    P.y += y;
    both((n) => {
      P['fz' + n] += dz * u;
      P['fy' + n] += y;
    });
    return u;
  };

  // On tiptoe, arms wide, hands always a little late.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * PACE,
      up = min(1, m * 1.3),
      r = min(0.75, (v * DUTY * CYCLE) / 2),
      c = t / CYCLE;
    both((n, s) => {
      const u = (((c + (s > 0 ? 0 : 0.5)) % 1) + 1) % 1;
      if (u < DUTY) {
        P['fz' + n] = r * (1 - (2 * u) / DUTY);
        P['fp' + n] = up * 0.42;
      } else {
        const w = (u - DUTY) / (1 - DUTY);
        P['fz' + n] = r * (-1 + 2 * ease(w));
        P['fy' + n] = 0.42 * up * sin(PI * w);
        P['fp' + n] = up * (0.42 + 0.2 * sin(PI * w));
      }
    });
    const q = c * TAU;
    P.y += (0.1 + 0.09 * abs(cos(q))) * up;
    P.rz = 0.085 * up * sin(q + 0.9);
    P.x = 0.1 * up * sin(q + 0.9);
    P.rx += 0.1 * up;
    both((n, s) => {
      one(n, { hx: 3.8, hy: 2.15, hz: 1.35, ha: 0.75, hb: -1.05 }, up);
      P['hx' + n] -= s * 0.28 * up * sin(q - 0.4);
      P['hy' + n] += 0.16 * up * sin(2 * q + 0.6) + s * 0.18 * up * sin(q - 0.4);
      P['hg' + n] = mix(P['hg' + n], 0.3 + 0.35 * sin(q * 1 + s), up);
    });
    F.mood = m > 0.4 ? 'chuckle' : 'idle';
    F.brow = 0.6 * up;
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
    extra = NONE,
  }) {
    P = fresh();
    extra = extra ?? NONE;
    F = { mood: 'idle', look: 0, up: 0, brow: 0.2, glow: 0 };
    K = { L: 0, R: 0, help: -1 };
    live.dizzy = 0;
    const calm = reduce ? 0.35 : 1,
      b = sin(t * 2.0) * calm;
    P.y = 0.05 * b;
    P.rx = 0.02 * sin(t * 2 - 0.6) * calm;
    P.rz = 0.012 * sin(t * 1.0) * calm;
    both((n, s) => {
      P['hy' + n] += 0.07 * sin(t * 2 - 0.9) * calm;
      P['hg' + n] += 0.1 * sin(t * 1.4 + s * 0.8) * calm;
    });
    if (extra.broken) bare();
    walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 8),
      scoop = mode === 'scoop';
    if (k === 'wind') scoop ? crouch(p * SCOOP[0], t, calm) : ask(p * WIND, t, calm);
    else if (k === 'strike') scoop ? grab(p * SCOOP[1], t, calm) : clap(p * CLAP, t, calm);
    else if (k === 'recover') scoop ? peep(p * 2.4, t, calm) : locked(p * LOCKED, t, calm);
    else if (k === 'act')
      (extra.act === 'surrender'
        ? surrender
        : extra.act === 'helps'
          ? helps
          : extra.act === 'disarmed'
            ? disarmed
            : strut)(p, t, calm);
    else if (k === 'die') roll(p * 2.8, t, calm);
    else if (k === 'stun') dizzy(p, t, calm);
    else if (f.mood) emote(k, p, t, f, calm);
    else if (k === 'idle' && extra.calm && !extra.broken && m < 0.05) fidget(t, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle' || k === 'recover') P.rx -= 0.14 * clamp01(flash);
    P.t = t;
    P.calm = calm;
  }
  // Both gauntlets gone: arms close to him, small hands together.
  const bare = () => {
    K.L = K.R = 9;
    hands({ hx: 1.5, hy: 1.95, hz: 1.75, ha: 1.0, hb: 0.0, hc: 0.5, hg: 0 });
  };

  // ---- a hug?
  const STEP1 = 0.8,
    STEP2 = 1.7; // how far he has come after asking, and where the clap ends
  function ask(q, t, calm) {
    const open = keys(q, [
        [0, 0],
        [0.32, 1, 'o'],
        [1.35, 1],
        [1.62, 0],
      ]),
      hurt = beat(q, 1.36, 1.55, 1.86, 2.05),
      back = ease((q - 1.98) / 0.34),
      hold = ease((q - 2.3) / 0.12),
      come = open * sin(q * 13);
    trot(q, 0.35, 1.3, 0, STEP1, 4);
    toes(0.85 * open * calm + 0.3 * back);
    P.y += 0.1 * open - 0.2 * hurt - 0.34 * back;
    P.rx += 0.1 * open - 0.05 * hurt - 0.2 * back;
    P.rz += 0.06 * open * sin(q * 7);
    hands({ hx: 4.05, hy: 2.45, hz: 1.45, ha: 0.8, hb: -1.0, hc: 0.0, hg: 0.3 }, open);
    both((n) => {
      P['hg' + n] += 0.35 * come * calm;
      P['hy' + n] += 0.1 * come;
    });
    hands({ hx: 3.0, hy: 1.75, hz: 1.35, ha: 1.15, hb: -0.1, hc: 0.1, hg: 0.6 }, hurt);
    hands({ hx: 4.25, hy: 3.05, hz: -0.55, ha: 0.95, hb: 0.75, hc: -0.1, hg: -0.12 }, back);
    both((n, s) => {
      P['hx' + n] += 0.03 * hold * sin(t * 46 + s) * calm;
    });
    P.z -= 0.35 * back;
    F.mood =
      q < 0.12
        ? 'idle'
        : q < 1.38
          ? sin(q * 13) > 0
            ? 'haha'
            : 'chuckle'
          : q < 1.8
            ? 'shock'
            : q < 2.05
              ? 'dazed'
              : q < 2.35
                ? 'angry'
                : 'rage';
    F.brow = open > 0.2 && q < 1.4 ? 0.7 : hurt > 0.2 ? 1 : -1;
    F.up = 0.2 * open - 0.6 * hurt;
    F.glow = 0.6 * back;
    F.look = 0.5 * hurt * sin(q * 9);
  }
  // What is left between his hands: a noise. It goes up his arms and through him.
  const HIT = 0.24,
    SHUT = { hx: 0.67, hy: 1.36, hz: 1.75, ha: 1.45, hb: 0.0, hc: 0.0, hg: 0.0 };
  function clap(q, t, calm) {
    const go = clamp01(q / HIT),
      k = go * go,
      w = q - HIT,
      buzz = w > 0 ? Math.exp(-w * 4.5) : 0,
      lock = ease((q - 0.62) / 0.14),
      pull = beat(q, 0.9, 1.0, 1.08, 1.2);
    P.z = STEP1 - 0.35 * (1 - k);
    both((n) => {
      P['fz' + n] = STEP1;
    });
    hop(q, 0.02, HIT - 0.02, STEP2 - STEP1, 0.45);
    P.y += -0.34 * (1 - k) - 0.34 * beat(w, -0.01, 0.05, 0.1, 0.4);
    P.rx += -0.2 * (1 - k) + 0.17 * k * (1 - 0.4 * ease(w / 0.5));
    toes(0.6 * go * (1 - ease(w / 0.1)));
    hands({ hx: 4.25, hy: 3.05, hz: -0.55, ha: 0.95, hb: 0.75, hc: -0.1, hg: -0.12 });
    both((n) => {
      const o = {};
      for (const i in SHUT) o[i] = mix(P[i + n], SHUT[i], k);
      o.hx += 0.9 * sin(PI * k) * 0.4;
      one(n, o);
      P['hy' + n] += 0.1 * buzz * sin(w * 95 + 0.5) * calm;
      P['hg' + n] = mix(P['hg' + n], 1.15, lock);
    });
    P.mesh = lock;
    P.x += 0.05 * buzz * sin(w * 88) * calm;
    P.rz += 0.06 * buzz * sin(w * 88 + 1) * calm;
    both((n) => {
      P['hx' + n] += 0.14 * pull * 0;
      P['hz' + n] -= 0.25 * pull;
    });
    P.rx -= 0.1 * pull;
    P.z -= 0.15 * pull;
    F.mood = w < 0.05 ? 'rage' : w < 0.42 ? 'chatter' : q < 0.95 ? 'dazed' : 'shock';
    F.up = w > 0.4 ? -0.8 : 0;
    F.brow = w < 0.05 ? -1 : 0.6;
    F.glow = 0.6 * (1 - ease(q / 0.5));
    F.look = 0.1 * sin(w * 60) * buzz;
  }
  // His fingers have locked. Well then: how do you do. Pleased to meet you. 1.8 seconds, and both pins stand beside him
  // at the height of a fist.
  function locked(q) {
    const free = clamp01((q - 2.62) / 0.2),
      tug = beat(q, 0.05, 0.14, 0.2, 0.32) + beat(q, 0.36, 0.45, 0.5, 0.62),
      polite = ease((q - 0.72) / 0.18) * (1 - ease((q - 2.25) / 0.15)),
      shake = sin((q - 0.72) * TAU * 2.2) * polite,
      plant = ease((q - 2.3) / 0.2) * (1 - free),
      home = ease((q - 3.5) / 0.6),
      reel = q - 2.72;
    P.z = STEP2 * 1;
    both((n) => {
      P['fz' + n] = STEP2;
    });
    hands(SHUT);
    hands({ hy: 1.4, hz: 1.75, ha: 1.42 });
    both((n, s) => {
      P['hg' + n] = 1.15;
      P['hy' + n] += 0.36 * shake;
      P['ha' + n] -= 0.12 * shake;
      P['fy' + n] += 0.3 * max(0, s * sin((q - 0.72) * TAU * 1.1)) * polite;
      P['hz' + n] += -0.3 * tug - 0.25 * plant;
    });
    P.mesh = 1 - free;
    P.y += 0.12 * (1 - free);
    toes(0.35 * (1 - free));
    P.rx += -0.09 - 0.12 * tug - 0.13 * shake + 0.05 * polite - 0.2 * plant;
    P.z -= 0.15 * tug + 0.2 * plant;
    P.y += 0.13 * shake - 0.08 * polite - 0.25 * plant;
    P.rz += 0.09 * sin((q - 0.72) * TAU * 1.1) * polite;
    // Off they come, and he with them, the other way.
    if (free > 0) {
      const wide = ease((q - 2.62) / 0.16),
        sway = ring(reel, 1.2, 1.9);
      hands({ hx: 4.2, hy: 3.3, hz: 0.3, ha: 0.5, hb: 0.7, hc: -0.35, hg: -0.1 }, wide * (1 - home));
      if (home)
        both((n) => {
          for (const i in HAND) P[i + n] = mix(P[i + n], HAND[i], home);
          P['fr' + n] = 0;
        });
      P.rx = -0.26 * wide * (1 - ease(reel / 0.5)) + 0.16 * sway;
      P.z += -0.25 * wide * (1 - home);
      both((n, s) => {
        P['hy' + n] += 0.35 * sin(reel * 13 + s) * beat(reel, 0, 0.15, 0.5, 0.85);
        P['fp' + n] = -0.35 * beat(reel, 0, 0.12, 0.3, 0.55);
      });
      const u = clamp01((q - 3.45) / 0.8);
      if (u > 0) {
        P.z = 0;
        trot(q, 3.45, 4.25, STEP2, 0, 4);
        P.rx = 0.03;
      }
    }
    F.mood =
      q < 0.62
        ? 'grit'
        : q < 0.86
          ? 'shock'
          : q < 2.3
            ? q < 1.35
              ? 'dazed'
              : sin(q * 14) > 0
                ? 'chuckle'
                : 'smug'
            : q < 2.62
              ? 'grit'
              : q < 3.3
                ? 'shock'
                : q < 3.75
                  ? 'dazed'
                  : 'idle';
    F.up = q < 2.6 ? -0.7 + 0.5 * polite * (q > 1.4) : 0;
    F.look = 0.35 * sin(q * 6) * polite;
    F.brow = q < 0.6 ? -0.8 : 0.7;
  }
  // ---- like a cat with a mouse, only that the cat has never caught one
  function crouch(q, t, calm) {
    const low = ease(q / 0.4),
      wag = beat(q, 0.45, 0.6, 0.9, 1.1);
    P.y -= 0.42 * low;
    P.rx += 0.14 * low;
    P.rz += 0.07 * sin(q * 22) * wag * calm;
    P.x += 0.1 * sin(q * 22) * wag * calm;
    hands({ hx: 3.5, hy: 1.35, hz: 1.2, ha: 1.42, hb: 0.25, hc: -0.05, hg: 0.55 }, low);
    both((n, s) => {
      P['hg' + n] += 0.3 * sin(q * 20 + s) * wag;
      P['hz' + n] -= 0.45 * ease((q - 0.8) / 0.3);
      P['hx' + n] += 0.2 * ease((q - 0.8) / 0.3);
    });
    F.mood = q < 0.35 ? 'idle' : q < 0.95 ? 'smug' : 'manic';
    F.up = -0.5 * low;
    F.brow = -0.7 * low;
    F.glow = 0.5 * low;
    F.look = 0.4 * sin(q * 11) * wag;
  }
  const CAGE = { hx: 1.12, hy: 1.36, hz: 2.0, ha: 1.5, hb: 0.1, hc: 0.0, hg: 1.15 },
    GOT = 0.3;
  function grab(q, t, calm) {
    const go = clamp01(q / GOT),
      k = go * go,
      w = q - GOT,
      up = ease((w - 0.18) / 0.35),
      wob = beat(w, 0.45, 0.55, 0.85, 0.95);
    hands({ hx: 3.7, hy: 1.35, hz: 0.75, ha: 1.42, hb: 0.25, hc: -0.05, hg: 0.55 });
    both((n) => {
      const o = {};
      for (const i in CAGE) o[i] = mix(P[i + n], CAGE[i], k);
      o.hz += 0.5 * sin(PI * k);
      one(n, o);
      P['hy' + n] += 0.1 * up;
      P['hy' + n] += 0.06 * sin(q * 40) * wob * calm;
    });
    P.y -= 0.42 * (1 - 0.7 * up) + 0.16 * beat(w, -0.02, 0.03, 0.08, 0.3);
    P.rx += 0.14 + 0.1 * k - 0.14 * up;
    hop(q, 0.03, GOT - 0.03, STEP1, 0.3);
    F.mood = w < 0.05 ? 'manic' : w < 0.5 ? 'haha' : 'smug';
    F.up = -0.9 * up;
    F.glow = 0.4 * (1 - up);
    F.brow = -0.4 + 0.8 * up;
  }
  // Is it in there? He opens them a crack. Then he opens them.
  function peep(q) {
    const crack = beat(q, 0.15, 0.35, 0.75, 0.95),
      open = ease((q - 0.95) / 0.3),
      hx = ease((q - 1.65) / 0.4);
    P.z += STEP1;
    both((n) => {
      P['fz' + n] = STEP1;
    });
    hands(CAGE);
    hands({ hy: 1.35 });
    both((n) => {
      P['hx' + n] += 0.28 * crack;
      P['hg' + n] -= 0.4 * crack;
    });
    hands({ hx: 1.35, hy: 1.15, hz: 1.95, ha: 1.42, hb: 0.1, hc: 0, hg: 0.3, hd: 1.35 }, open);
    P.y -= 0.12;
    P.rx += 0.1 + 0.08 * crack;
    P.rz += 0.06 * crack;
    const shrug = beat(q, 1.35, 1.5, 1.62, 1.8);
    both((n) => {
      P['hy' + n] += 0.3 * shrug;
      P['hx' + n] += 0.4 * shrug;
    });
    P.y -= 0.12 * shrug;
    if (hx > 0) {
      hands(HAND, hx);
      P.rx *= 1 - hx;
      P.y *= 1 - hx;
    }
    if (q > 1.7) {
      P.z = 0;
      trot(q, 1.7, 2.35, STEP1, 0, 3);
    }
    F.mood = q < 0.4 ? 'smug' : q < 0.95 ? 'dazed' : q < 1.4 ? 'shock' : 'dazed';
    F.up = -0.9 * (1 - hx);
    F.look = 0.5 * crack - 0.7 * open * sin((q - 1) * 9) * (q < 1.7);
    F.brow = 0.9;
  }

  // ---- feelings, with hands that are too big for them
  function emote(k, p, t, f, calm) {
    F.mood = f.mood;
    P.rx += f.lean * 0.6;
    P.rz += f.roll * 0.6;
    P.ry += f.look * 0.5;
    F.look = f.look;
    P.y -= f.squash * 1.2;
    if (k === 'laugh') {
      // He would clap his hands with joy. Each time he remembers just in time.
      const on = ease(p / 0.1) * (1 - ease((p - 0.9) / 0.1)),
        u = p * 3.4,
        c = ((u % 1) + 1) % 1,
        near = beat(c, 0.25, 0.45, 0.62, 0.95);
      hands({ hx: mix(3.5, 1.75, near), hy: 1.9, hz: 1.9, ha: 1.15, hb: 0.0, hc: 0.05, hg: 0.1 }, on);
      const catchd = near > 0.8;
      P.y += 0.12 * abs(sin(t * 8)) * on * (catchd ? 0.2 : 1);
      F.mood = catchd ? 'shock' : sin(t * 16) > -0.2 ? 'haha' : 'chuckle';
      F.up = catchd ? -0.6 : 0.3 * f.back;
      F.brow = 0.7;
      P.rx = (catchd ? -0.1 : 0.05) * on;
      both((n, s) => {
        P['hx' + n] += 0.04 * sin(t * 60 + s) * (catchd ? 1 : 0) * calm;
      });
    } else if (k === 'notice') {
      const up = beat(p, 0.05, 0.25, 0.7, 1);
      toes(up * 0.8);
      P.y += 0.12 * up;
      hands({ hx: 3.9, hy: 2.9, hz: 1.3, ha: 0.7, hb: -1.1, hg: -0.1 }, up);
      F.mood = p < 0.4 ? 'shock' : 'haha';
      F.brow = 0.8;
    } else if (k === 'gasp') {
      // Hands to the cheeks. It rings.
      const u = clamp01((p - 0.02) / 0.2),
        on = u * u * (1 - ease((p - 0.72) / 0.26)),
        w = p - 0.22;
      hands({ hx: 2.72, hy: 2.1, hz: 1.35, ha: 0.12, hb: 0.0, hc: 0.05, hg: 0.12 }, on);
      toes(0.7 * on);
      P.y += 0.1 * on;
      P.x += 0.05 * ring(w, 9, 5);
      P.rz += 0.05 * ring(w, 9, 5);
      F.mood = w > 0 && w < 0.12 ? 'stun' : 'shock';
      F.brow = 1;
      F.look = 0;
    } else if (k === 'panic') {
      const on = beat(p, 0, 0.08, 0.9, 1);
      both((n, s) => {
        const a = t * 17 + (s > 0 ? 0 : PI);
        one(
          n,
          {
            hx: 3.7,
            hy: 3.1 + 0.55 * sin(a),
            hz: 0.9 + 0.3 * cos(a),
            ha: 0.5 + 0.4 * sin(a + 0.8),
            hb: 0.2,
            hg: 0.5 + 0.5 * sin(a),
          },
          on * calm,
        );
        P['fy' + n] = 0.3 * max(0, sin(t * 26 + (s > 0 ? 0 : PI))) * on;
      });
      P.x += 0.12 * sin(t * 13) * on;
      P.rz += 0.07 * sin(t * 13) * on;
      F.brow = 1;
    } else if (k === 'fume') {
      const up = max(0, f.hop) * 1.8;
      both((n) => {
        one(n, { hx: 3.5, hy: 2.1, hz: 1.2, ha: 0.9, hb: -0.1, hg: 1.5 }, beat(p, 0, 0.12, 0.86, 1));
        P['hy' + n] += up * 1.2;
      });
      P.fyR = up * 1.1;
      P.fpR = 0.2 * up;
      P.y += up * 0.3;
      P.rx += 0.06;
      F.brow = -1;
      F.glow = 0.3;
    } else if (k === 'ouch') {
      const o = beat(p, 0, 0.12, 0.25, 0.8),
        s0 = f.roll > 0 ? 1 : -1;
      P.x -= f.roll * 1.2;
      P.z += f.lean * 0.6;
      both((n, s) => {
        one(n, { hx: 4.0, hy: 3.0, hz: 0.9, ha: 0.3, hb: 0.4, hc: -0.3, hg: 0.0 }, o);
        if (s === s0) P['fy' + n] = 0.35 * o;
      });
    } else
      both((n) => {
        P['hy' + n] += 0.1 * f.on;
      });
  }
  // The big hands go first, and he goes round after them.
  function dizzy(p, t, calm) {
    const on = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.15)),
      a = p * 11,
      hit = beat(p, 0, 0.03, 0.05, 0.2);
    P.x = 0.42 * sin(a) * on;
    P.z = 0.28 * cos(a) * on;
    P.y += (-0.16 + 0.06 * sin(2 * a)) * on;
    P.rz = -0.17 * sin(a + 0.5) * on * calm;
    P.rx = 0.12 * cos(a + 0.5) * on * calm - 0.2 * hit;
    both((n, s) => {
      one(
        n,
        {
          hx: 3.8 - s * 0.45 * sin(a - 0.9),
          hy: 1.75 + 0.55 * s * sin(a - 0.9) + 0.2,
          hz: 1.0 + 0.6 * cos(a - 0.9),
          ha: 1.3,
          hb: 0.1,
          hg: 0.7,
        },
        on,
      );
      P['fy' + n] = 0.26 * max(0, s * sin(a + 0.6)) * on;
      P['fx' + n] = 0.1 * s * on;
    });
    F.mood = p < 0.32 ? 'stun' : 'dazed';
    F.look = sin(a) * on;
    F.up = cos(a) * on;
    live.dizzy = on;
  }
  function fidget(t) {
    const own = t - since,
      wave = now(own, 8.8, 3.4, 0.5),
      pat = now(own, 8.8, 3.6, 4.7);
    if (wave >= 0) {
      // He waves. Nobody waves back. He looks behind him: perhaps they meant somebody else.
      const q = wave * 3.4,
        on = span(clamp01(wave), 0.04, 0.52, 0.08),
        sad = beat(q, 1.75, 2.0, 3.0, 3.35),
        w = sin(q * 11) * on;
      one('L', { hx: 3.35, hy: 3.6, hz: 1.0, ha: 0.05, hb: 1.15, hc: 0.0, hg: 0.0 }, on);
      P.hgL += 0.3 * (0.5 + 0.5 * w) * on;
      P.hcL += 0.26 * w;
      P.hxL += -0.12 * w;
      P.rz += -0.05 * on + 0.02 * w;
      toes(0.5 * on);
      P.y += 0.05 * on - 0.1 * sad;
      hands({ hx: 3.2, hy: 1.7, hz: 1.0, ha: 1.2, hb: 0.0, hg: 0.6 }, sad);
      P.ry += 0.42 * beat(q, 2.05, 2.25, 2.55, 2.8);
      F.look = beat(q, 2.0, 2.15, 2.55, 2.8) - 0.3 * on;
      F.mood = q < 1.75 ? (q < 0.25 ? 'idle' : 'haha') : q < 2.9 ? 'dazed' : 'idle';
      F.brow = 0.8;
      F.up = 0.3 * on - 0.5 * beat(q, 2.7, 2.9, 3.1, 3.3);
      P.rx += 0.05 * sad;
    } else if (pat >= 0) {
      // Well done, he tells himself, and pats his own head. A little harder than he meant to.
      const q = pat * 3.6,
        on = span(clamp01(pat), 0.06, 0.62, 0.09),
        tap = beat(q, 0.62, 0.74, 0.76, 0.98) + beat(q, 1.06, 1.18, 1.2, 1.42),
        bang = beat(q, 1.72, 1.8, 1.86, 2.3),
        lift = beat(q, 1.42, 1.62, 1.66, 1.76);
      one('R', { hx: 1.75, hy: 5.32, hz: 0.1, ha: 0.0, hb: 0.0, hc: 1.42, hg: 0.2 }, on);
      P.hyR += (0.22 - 0.3 * tap + 0.65 * lift - 0.3 * bang) * on;
      P.hcR += (-0.1 + 0.14 * tap - 0.25 * lift + 0.14 * bang) * on;
      P.poleR = on;
      P.y += -0.05 * tap - 0.55 * bang;
      P.rx += 0.03 * tap;
      both((n) => {
        P['kn' + n] = 0.6 * bang;
      });
      P.rz += 0.03 * on + 0.05 * ring(q - 1.8, 4, 3);
      live.dizzy = 0.8 * beat(q, 1.85, 2.0, 2.6, 2.9);
      F.mood =
        q < 0.3
          ? 'idle'
          : q < 1.45
            ? tap > 0.3
              ? 'blink'
              : 'smug'
            : q < 1.74
              ? 'haha'
              : q < 2.15
                ? 'stun'
                : q < 2.9
                  ? 'dazed'
                  : 'smug';
      F.up = 0.5 * on * (q < 1.7);
      F.look = -0.4 * on;
      F.brow = 0.5;
    }
  }
  function strut(p) {
    const s = sin(p * TAU);
    P.rz = 0.07 * s;
    both((n, k) => {
      P['hy' + n] += 0.4 * k * s;
    });
    F.mood = 'smug';
  }

  // ---- first one falls off, and what comes out is small. He shows you the other one instead. That was the other one.
  const OFF2 = 3.72;
  function disarmed(p) {
    const q = p * GONE,
      jolt = beat(q, 0, 0.06, 0.1, 0.5),
      stare = beat(q, 0.7, 0.95, 1.75, 1.95),
      shake = beat(q, 1.95, 2.1, 2.55, 2.7),
      wind = beat(q, 2.7, 3.15, 3.42, 3.58),
      swing = ease((q - 3.45) / 0.22),
      late = ease((q - 4.35) / 0.3),
      end = ease((q - 5.35) / 0.4);
    K.L = max(1e-3, q);
    K.R = q > OFF2 ? q - OFF2 : 0;
    P.y += 0.1 * jolt - 0.06 * stare;
    P.rz += -0.12 * jolt;
    P.rx += 0.06 * stare;
    one('L', { hx: 2.75, hy: 2.7, hz: 1.35, ha: 0.1, hb: 0.6, hc: 0.1 }, ease(q / 0.25));
    one('L', { hx: 1.75, hy: 2.15, hz: 2.0, ha: 0.35, hb: -0.5, hc: 0.15 }, stare);
    one('L', { hx: 2.1, hy: 2.95, hz: 1.95, ha: 0.35 + 0.35 * sin(q * 30) * shake, hb: 0.2, hc: 0.1 }, shake);
    P.hyL += 0.14 * sin(q * 30) * shake;
    one('L', { hx: 2.5, hy: 2.0, hz: 1.2, ha: 0.7, hb: 0 }, ease((q - 2.7) / 0.3));
    // The other gauntlet: far back, all his weight, and round. It keeps going.
    one(
      'R',
      { hx: 4.1, hy: 3.35, hz: -0.9, ha: 0.9, hb: 0.2, hc: -0.2, hg: 1.5 },
      max(wind, ease((q - 2.75) / 0.35) * (1 - swing)),
    );
    one('R', { hx: 1.7, hy: 2.45, hz: 2.05, ha: 1.45, hb: 0.0, hc: 0, hg: 1.5 }, swing);
    P.ry += -0.42 * ease((q - 2.75) / 0.35) * (1 - swing) + 0.35 * swing * (1 - ease((q - 3.95) / 0.3));
    P.rx += -0.06 * wind + 0.14 * swing * (1 - ease((q - 3.95) / 0.3));
    P.fyR = 0.35 * beat(q, 3.45, 3.56, 3.6, 3.74);
    P.y -= 0.16 * wind;
    // Both of them, side by side, before his face. They were bigger this morning.
    const show = late * (1 - end);
    one('L', { hx: 0.95, hy: 1.8, hz: 1.95, ha: 0.35, hb: -0.5, hc: 0.1 }, show);
    one('R', { hx: 0.95, hy: 1.8, hz: 1.95, ha: 0.35, hb: -0.5, hc: 0.1, hg: 0 }, show);
    both((n, s) => {
      P['hy' + n] += 0.1 * show * sin((q - 4.4) * 9 + (s > 0 ? 0 : PI));
    });
    if (end) {
      const k = K.L,
        r = K.R;
      const old = {};
      both((n) => {
        for (const i in HAND) old[i + n] = P[i + n];
      });
      bare();
      K.L = k;
      K.R = r;
      for (const i in old) P[i] = mix(old[i], P[i], end);
    }
    P.rx += 0.05 * show;
    P.y -= 0.14 * end;
    {
      const u = beat(q, 5.95, 6.0, 6.02, 6.08) + beat(q, 6.12, 6.17, 6.19, 6.26);
      P.haL += 0.4 * u;
      P.haR += 0.4 * u;
    } // click, click: what is left of them still works
    F.mood =
      q < 0.3
        ? 'stun'
        : q < 1.2
          ? 'shock'
          : q < 1.95
            ? 'dazed'
            : q < 2.7
              ? 'angry'
              : q < 3.45
                ? 'manic'
                : q < 3.8
                  ? 'rage'
                  : q < 4.4
                    ? 'dazed'
                    : 'shock';
    F.up = -0.7 * stare - 0.8 * show;
    F.look = 0.6 * stare - 0.5 * wind + 0.8 * show * sin((q - 4.4) * 4.5) + (q > 3.85 && q < 4.35 ? -0.7 : 0);
    F.brow = q > 1.95 && q < 3.8 ? -1 : 0.9;
    F.glow = 0.4 * wind;
  }
  // One for each eye. Only then does he feel the draught on his teeth, and from there on he has a hand too few. They
  // were made for smaller faces.
  function surrender(p, t, calm) {
    const q = p * 4;
    bare();
    const up = ease(q / 0.22) * (1 - ease((q - 3.0) / 0.55)),
      hide = 1 - ease((q - 1.5) / 0.16),
      side = keys(q, [
        [1.95, 0],
        [2.08, 1],
        [2.32, 1],
        [2.45, 0],
        [2.6, 0],
        [2.7, 1],
        [3.0, 1],
      ]),
      bouts = (x) => (beat(x, 0.36, 0.42, 0.7, 0.78) + beat(x, 0.98, 1.04, 1.24, 1.32)) * calm,
      freeze = beat(q, 2.7, 2.78, 2.95, 3.1),
      x = mix(0.42, -0.42, side); // his left eye, his right eye
    both((n, s) => {
      const over = s > 0 ? side : 1 - side; // the hand that has to cross over does not get up there
      one(
        n,
        {
          hx: 0.3 * over + s * (x + 0.1 * Math.sign(x)) + 0.13,
          hy: 3.42 - 0.66 * over,
          hz: 1.98 + (s > 0 ? 0.34 : 0),
          ha: 0.05,
          hb: 0.0,
          hc: 0.45 * over,
        },
        up,
      );
      one(n, { hx: 0.5, hy: 3.3, hz: 1.98, hc: 0 }, up * hide);
      P['low' + n] = up;
      P['hb' + n] = mix(P['hb' + n], (-PI / 2) * 0.92, up);
      P['hy' + n] += 0.035 * sin(t * 63 + s) * bouts(q - 0.04);
    });
    P.y += -0.22 * up;
    P.rx += -0.04 * up;
    P.rz += 0.024 * sin(t * 63) * bouts(q);
    both((n) => {
      P['kn' + n] = -0.3 * up;
    });
    P.rz += 0.09 * (0.5 - side) * up * (1 - hide);
    F.mood = q < 0.18 ? 'shock' : q < 1.44 ? 'blink' : q < 3.05 ? 'shock' : 'dazed';
    F.look = q < 3 ? (freeze > 0.3 ? 0 : (side - 0.5) * -1.2) : 0.4 * sin(q * 5);
    F.up = q > 3.1 ? -0.7 : 0;
    F.brow = 1;
  }
  // Two halves, one wall. He holds still as he has never held still before.
  const WALL = 3.15;
  function helps(p, t, calm) {
    const q = p * 5,
      shut = keys(q, [
        [0, 0],
        [0.8, 1],
        [3.2, 1],
        [3.3, 1],
        [4.3, 1],
        [5, 0],
      ]),
      gape = [0.98, 1.53, 2.08, 2.63].reduce(
        (s, x, j) => s + (0.34 - 0.07 * j) * beat(q, x - 0.12, x, x + 0.03, x + 0.14),
        0,
      ),
      press = [0.98, 1.53, 2.08, 2.63].reduce((s, x) => s + beat(q, x, x + 0.13, x + 0.36, x + 0.46), 0),
      glad = beat(q, 3.2, 3.4, 4.1, 4.5),
      tense = shut * (1 - glad);
    K.help =
      keys(q, [
        [0, 0],
        [0.8, 1],
      ]) - gape;
    K.turn = q;
    P.y += -0.3 + 0.1 * glad;
    P.rx += 0.1 - 0.06 * glad;
    hands({ hx: mix(2.85, 2.05, shut), hy: 1.2, hz: 1.62, ha: 1.42, hb: 0.05, hc: 0.0, hg: 0.25 });
    hands({ hx: 3.0, hy: 1.75, hz: 1.35, ha: 0.9, hb: 0.5, hg: 0.0 }, glad);
    both((n, s) => {
      P['hx' + n] += 0.62 * gape + 0.012 * sin(t * 57 + s) * press * tense * calm;
      P['fp' + n] += 0.28 * press * (1 - glad);
      P['hg' + n] += glad * 0.35 * sin(q * 14 + s);
    });
    P.rz += 0.06 * glad * sin(q * 9);
    toes(0.5 * glad);
    P.y -= 0.2 * press;
    both((n) => {
      P['hy' + n] += 0.13 * press * (1 - glad);
    });
    P.rx += 0.1 * press;
    P.rz += 0.035 * gape * sin(q * 40);
    const i = floor((q - 0.95) / 0.55);
    F.look = q < 0.9 ? 0 : i < 4 ? [0.35, -0.35, 0.35, -0.35][max(0, i)] : 0;
    F.up = -0.7 * (1 - glad);
    F.mood =
      glad > 0.3
        ? sin(q * 14) > 0
          ? 'haha'
          : 'chuckle'
        : q < 0.8
          ? 'idle'
          : gape > 0.1
            ? 'shock'
            : press > 0.4
              ? 'grit'
              : 'smug';
    F.brow = press > 0.4 && glad < 0.3 ? -0.4 : 0.8;
  }
  // One clap too many. The barrel rolls, and he with it, right over and back on his seat; then the gauntlets come down.
  const LAND = [1.62, 1.98];
  function roll(q) {
    const c = clamp01((q - 0.12) / 0.14),
      wide = beat(q, 0, 0.1, 0.12, 0.26),
      go = clamp01((q - 0.3) / 1.05),
      turn = TAU * (go * go * (3 - 2 * go)),
      sit = ease((q - 1.2) / 0.25);
    hands({ hx: 4.0, hy: 3.0, hz: 0.8, ha: 0.9, hb: 0.5, hg: 0 }, wide);
    if (q > 0.12) {
      hands({ ...SHUT, hz: 1.95 }, c);
    }
    if (q > 0.27) {
      K.L = K.R = q - 0.27;
      hands({ hx: 2.9, hy: 2.6, hz: 1.4, ha: 0.9, hb: 0.3 }, 1);
    }
    P.tuck = ease((q - 0.28) / 0.16);
    P.roll = -turn - 0.16 * sit + 0.12 * ring(q - 1.35, 1.6, 2.6);
    P.y = mix(0, 1.62 - MID, P.tuck) + 0.35 * sin(PI * go) ** 2;
    P.z = -2.6 * go * 1;
    P.rx = 0;
    P.rz = 0;
    both((n) => {
      P['hz' + n] += P.z;
    });
    P.droop = ease((q - 1.2) / 0.4);
    F.mood = q < 0.26 ? 'manic' : q < 0.6 ? 'stun' : 'ko';
    F.brow = 0.6;
  }

  // ---- numbers into joints
  const v = V(),
    hipAt = V(),
    pole = V(),
    wrist = V(),
    sh = V(),
    UPV = V(0, 1, 0),
    RIGHT = V(1, 0, 0),
    e = new T.Euler(),
    q = new T.Quaternion(),
    turned = new T.Quaternion(),
    hand = new T.Quaternion(),
    wristAt = { L: V(), R: V() },
    handAt = { L: new T.Quaternion(), R: new T.Quaternion() };
  function apply() {
    const c = (P.calm ?? 1) * P.loose,
      b = J.body;
    rehang(J, me.nodes);
    slack = 0;
    b.position.set(P.x, MID + P.y + G.y.x * c, P.z);
    b.quaternion.setFromEuler(e.set(P.rx + G.rx.x * c, P.ry, P.rz + G.rz.x * c, 'YXZ'));
    if (P.roll) {
      b.quaternion.setFromAxisAngle(RIGHT, P.roll);
      let low = 0;
      for (const [y, z] of ROUND) low = min(low, v.set(0, y, z).applyQuaternion(b.quaternion).y);
      b.position.y = max(b.position.y, mix(b.position.y, 0.03 - low, P.tuck));
    }
    const feet = {};
    both((n, s) => {
      const f = P['fp' + n],
        back = f >= 0 ? 0.98 : -0.8;
      q.setFromEuler(e.set(f, s * 0.16 + P['fr' + n], 0, 'YXZ'));
      feet[n] = { a: V(0, ANKLE, -back).applyQuaternion(q), r: q.clone() };
      v.set(0, 0, back).applyQuaternion(q.setFromAxisAngle(UPV, s * 0.16 + P['fr' + n]));
      feet[n].a.add(v).add(v.set(s * FEET[0] + P['fx' + n], P['fy' + n], FEET[1] + P['fz' + n]));
    });
    if (P.tuck < 0.5)
      for (let i = 0; i < 6; i++) {
        let over = 0;
        both((n, s) => {
          hipAt
            .set(s * HIPS[0], HIPS[1], HIPS[2])
            .applyQuaternion(b.quaternion)
            .add(b.position);
          over = max(over, hipAt.distanceTo(feet[n].a) - (THIGH + SHIN - 0.015));
        });
        if (over <= 0) break;
        b.position.y -= over * 1.1;
      }
    both((n, s) => {
      // Tucked: knees at his belly, soles forward.
      const F0 = feet[n];
      if (P.tuck) {
        v.set(s * 1.02, -1.02, 1.62)
          .applyQuaternion(b.quaternion)
          .add(b.position);
        F0.a.lerp(v, P.tuck);
        F0.r.slerp(q.copy(b.quaternion).multiply(turned.setFromAxisAngle(RIGHT, -1.45)), P.tuck);
      }
      hipAt
        .set(s * HIPS[0], HIPS[1], HIPS[2])
        .applyQuaternion(b.quaternion)
        .add(b.position);
      pole.set(s * (0.45 + P['kn' + n]), 0, 1);
      if (P.tuck) pole.set(s * 0.5, 1, 0.4).applyQuaternion(b.quaternion);
      slack = max(slack, leg(J['thigh' + n], J['shin' + n], J['foot' + n], b, hipAt, F0.a, pole, F0.r, THIGH, SHIN));
      // The arm: wrists never farther than it is long.
      wrist.set(
        s * (P['hx' + n] + G.sx.x * s * c) + P.x * 0.6,
        P['hy' + n] + P.y * 0.5 + (G.sy.x + 0) * c,
        P['hz' + n] + P.z + G.sz.x * c + (P.mesh ? s * 0.135 * P.mesh : 0),
      );
      wrist.sub(b.position).applyAxisAngle(UPV, P.ry).add(b.position);
      if (P.roll) {
        v.set(s * 2.75, -0.75 - 0.3 * P.droop, 0.85)
          .applyQuaternion(b.quaternion)
          .add(b.position);
        v.y = max(0.95, v.y);
        wrist.lerp(v, P.tuck);
      }
      sh.set(s * SHOULDER[0], SHOULDER[1], SHOULDER[2])
        .applyQuaternion(b.quaternion)
        .add(b.position);
      v.subVectors(wrist, sh);
      if (v.length() > REACH) wrist.copy(sh).addScaledVector(v, REACH / v.length());
      hand
        .setFromEuler(e.set(0, P.ry - s * P['hb' + n], 0))
        .multiply(q.setFromAxisAngle(RIGHT, P['ha' + n]))
        .multiply(q.setFromAxisAngle(ZED, s * P['hc' + n]));
      if (P['hd' + n]) hand.multiply(q.setFromAxisAngle(UPV, -s * P['hd' + n]));
      if (P.roll) hand.slerp(q.copy(b.quaternion).multiply(turned.setFromAxisAngle(RIGHT, 1.9)), P.tuck);
      pole.set(s * 0.75, -1, -0.55);
      if (P['pole' + n]) pole.lerp(v.set(s * 1.2, 0.5, -0.2), P['pole' + n]);
      if (P['low' + n]) pole.lerp(v.set(s * 0.1, -1, 0.15), P['low' + n]);
      if (P.roll) pole.applyQuaternion(b.quaternion);
      leg(J['arm' + n], J['fore' + n], J['mitt' + n], b, sh, wrist, pole, hand, UPPER, FORE);
      wristAt[n].copy(wrist);
      handAt[n].copy(hand);
      const g = J['glove' + n],
        gone = K[n];
      g.visible = true;
      J['mitt' + n].visible = !!gone;
      if (!gone) {
        g.position.copy(wrist);
        g.quaternion.copy(hand);
      } else drop(n, s, gone);
      J['fingers' + n].rotation.z =
        s *
        (gone
          ? S.phase === 'die'
            ? 0.2
            : n === 'R'
              ? mix(1.5, 0.45, ease(gone / 0.5))
              : 0.4
          : P['hg' + n] + G.buzz.x);
      J['thumb' + n].rotation.z = s * (gone ? 0.1 : 0.35 * P['hg' + n]);
    });
    J.key.rotation.z = -0.7 * floor((P.t ?? 0) / 0.8) + G.key.x * c;
    wall();
    const f = me.face;
    f.express(F.mood);
    f.look(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
    f.brow = F.brow;
    f.glow = max(F.glow, S.enraged ? 0.35 : 0);
    f.flash = clamp01(S.flash ?? 0) * 0.6;
    f.reduce = !!S.reduce;
    if (me.paint) me.paint.shared.uFlash.value = clamp01(S.flash ?? 0) * 0.12;
  }
  // A gauntlet that came off: from where it was to the floor, on its back, propped on its own pin; the one he swung
  // goes farther.
  const flat = {
    L: new T.Quaternion()
      .setFromEuler(new T.Euler(PI / 2 + 0.5, 0.5, 0, 'YXZ'))
      .multiply(new T.Quaternion().setFromAxisAngle(UPV2, -PI / 2)),
    R: new T.Quaternion()
      .setFromEuler(new T.Euler(PI / 2 + 0.5, -0.7, 0, 'YXZ'))
      .multiply(new T.Quaternion().setFromAxisAngle(UPV2, PI / 2)),
  };
  function drop(n, s, t) {
    const g = J['glove' + n];
    if (S.phase === 'die') {
      // Straight up, and down again: one beside him, one on his head.
      const i = s > 0 ? 0 : 1,
        T0 = LAND[i] - 0.27,
        u = clamp01(t / T0),
        a = [s * 0.67, 2.0, 2.0],
        b0 = i ? [-0.15, 3.86, -2.75] : [3.5, 1.2, -0.9],
        over = max(0, t - T0),
        y =
          mix(a[1], b0[1], u) +
          4 * u * (1 - u) * (i ? 5.2 : 4.5) +
          0.35 * abs(sin(over * 10)) * max(0, 1 - over * 3.2) * (i ? 0.6 : 1);
      g.position.set(mix(a[0], b0[0], u), y, mix(a[2], b0[2], u));
      if (i)
        q.setFromEuler(e.set(1.42, 0, 0))
          .premultiply(turned.setFromAxisAngle(UPV, 0.25))
          .multiply(turned.setFromAxisAngle(UPV2, PI / 2));
      else q.copy(flat.L);
      g.quaternion.setFromEuler(e.set(1.45 - 6.28 * (1 - u), 0.6 * u, 3 * (1 - u))).slerp(q, ease(u));
      return;
    }
    if (S.phase !== 'act' || S.extra?.act !== 'disarmed') {
      g.visible = false;
      return;
    }
    const T0 = n === 'L' ? 0.42 : 0.5,
      u = clamp01(t / T0),
      a = wristAt[n].toArray(),
      end = n === 'L' ? LIE.L : [-1.4, 1.2, 4.4],
      over = max(0, t - T0),
      hopY = 0.5 * abs(sin(over * 9)) * max(0, 1 - over * 2.9);
    g.position.set(
      mix(a[0], end[0], u),
      mix(a[1], end[1], u * u) + hopY + (n === 'R' ? 0.7 * sin(PI * u) : 0),
      mix(a[2], end[2], u),
    );
    g.quaternion.copy(handAt[n]).slerp(flat[n], ease(u));
    if (n === 'R' && u < 1) g.quaternion.premultiply(q.setFromAxisAngle(RIGHT, TAU * u));
  }
  // The wall between his palms.
  function wall() {
    const on = K.help >= 0;
    for (const m of [...me.helps, ...me.bolts]) m.visible = on;
    if (!on) return;
    const x = mix(0.62, 0, K.help),
      q0 = K.turn,
      z = WALL;
    J.wallL.position.set(x, 0.02, z);
    J.wallR.position.set(-x, 0.02, z);
    const lay = ease((q0 - 0.72) / 0.12);
    J.strap.position.set(0, 0.02, z + 0.5 * (1 - lay));
    me.helps[2].visible = lay > 0.05;
    me.bolts.forEach((m, i) => {
      const w = clamp01((q0 - 0.95 - i * 0.55) / 0.5),
        b = J['bolt' + i];
      m.visible = w > 0;
      b.position.set([0.3, -0.3, 0.3, -0.3][i], [1.32, 1.32, 0.47, 0.47][i], z + 0.19 + 0.45 * (1 - ease(w / 0.95)));
      b.rotation.z = -w * 9;
    });
    // Up to the screw, round with it, and on to the next. In the end he stands before the wall and hops.
    const c = J.chum,
      i = max(0, min(3, floor((q0 - 0.95) / 0.55))),
      w = clamp01((q0 - 0.95 - i * 0.55) / 0.55),
      to = (n) =>
        n < 0 || n > 3 ? [n < 0 ? -1.5 : 0, 0.44] : [[0.3, -0.3, 0.3, -0.3][n], [1.32, 1.32, 0.52, 0.52][n]],
      done = q0 > 3.15,
      go = done ? clamp01((q0 - 3.15) / 0.3) : q0 < 0.95 ? clamp01((q0 - 0.6) / 0.35) : ease((w - 0.78) / 0.22),
      a = to(done ? 3 : q0 < 0.95 ? -1 : i),
      b = to(done ? 9 : q0 < 0.95 ? 0 : min(3, i + 1)),
      spin = q0 > 0.95 && !done ? ease(w / 0.75) : 0,
      late = q0 - 3.5,
      leap = late > 0 ? 0.55 * abs(sin(late * 6.5)) * (late < 1.45) : 0;
    c.position.set(
      mix(a[0], b[0], go),
      mix(a[1], b[1], go) + 0.4 * sin(PI * go) + leap + 0.04,
      z + 0.78 + 0.35 * (1 - ease(w / 0.7)) * (q0 > 0.95 && !done) + (q0 < 0.95 ? 0.35 : 0) + (done ? 0.5 * go : 0),
    );
    c.rotation.set(0, 0, -TAU * spin + (late > 0 ? 0.12 * sin(late * 6.5) : 0));
  }

  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      name = k + (s.extra?.act ?? '') + (s.mode ?? '') + (k === 'idle' && s.move > 0.05 ? 'walk' : ''),
      old = P;
    if (name !== wasK || t < wasT) since = t;
    aim(s);
    if (name !== wasK || t < wasT) {
      from = k !== 'strike' && k !== 'recover' && t >= wasT && t - wasT < 0.12 ? old : null;
      start = t;
    }
    wasK = name;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.2) : 0;
    if (left > 0) {
      const go = {};
      both((n) => {
        go[n] = min(0.4, 0.8 * hypot(P['fx' + n] - from['fx' + n], P['fz' + n] - from['fz' + n])) * sin(PI * left);
      });
      for (const n in P)
        if (typeof P[n] === 'number' && !['t', 'calm', 'roll'].includes(n)) P[n] = mix(P[n], from[n] ?? P[n], left);
      both((n) => {
        P['fy' + n] += go[n];
      });
    }
    apply();
  }
  // ---- time passes
  const rootWas = V(),
    mem = {},
    air = { L: false, R: false };
  let was = null;
  const emit = (n, on, o) => me.fx?.emit?.(n, { on: J[on], ...o });
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      v.copy(me.root.position).divideScalar(me.root.scale.x || 1);
      const go = hypot(v.x - rootWas.x, v.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 12 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(v);
      if ((S.flash ?? 0) > 0.7 && (prev.flash ?? 0) < 0.5) {
        const a = S.extra?.from ?? 0;
        G.rx.v += 1.5 * cos(a);
        G.rz.v -= 1.5 * sin(a);
        G.y.v -= 2;
        G.sx.v += 3 * sin(a);
        G.sz.v += 3 * cos(a);
      }
      for (const n of TWO) {
        const up = P['fy' + n] > 0.1;
        if (air[n] && !up && S.phase !== 'die') {
          emit('puff', 'foot' + n, { at: [0, -ANKLE, 0.3], n: 3, r: 0.18 });
          G.y.v -= 0.5;
          G.sy.v -= 0.7;
        }
        air[n] = up;
      }
      const at = [P.x, P.y, P.z],
        a = was ? at.map((x, i) => max(-9, min(9, (x - was[i]) / dt))) : [0, 0, 0];
      was = at;
      const quiet = P.mesh > 0.05 || S.phase === 'die' || K.help >= 0 || S.extra?.act === 'surrender' ? 0 : 1;
      run(G.sx, dt, 0, -a[0] * 5 * quiet);
      run(G.sy, dt, 0, -a[1] * 7 * quiet);
      run(G.sz, dt, 0, -a[2] * 3 * quiet);
      if (!quiet)
        for (const k of ['sx', 'sy', 'sz']) {
          G[k].x *= 0.8;
          G[k].v *= 0.8;
        }
      run(G.rx, dt);
      run(G.rz, dt);
      run(G.y, dt);
      run(G.buzz, dt);
      run(G.key, dt, floor((P.t ?? 0) / 0.8) * 0.7);
      const b = floor(((S.time ?? 0) + 0.9) / 2.5);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink?.();
      }
      events();
      apply();
    }
    me.face.tick?.(dt);
  }
  function events() {
    const k = S.phase,
      p = S.p ?? 0,
      what = nameOf(S),
      old = prev.what === what && p >= prev.p ? prev.p : 0,
      over = (x) => p >= x && old < x;
    prev = { what, p, flash: S.flash ?? 0 };
    // One short crack between the palms, at the moment they meet.
    const crack = (z, y = 1.6) => {
      emit('clink', 'all', { at: [0, y, z], dir: [0, 0, 1], r: 1.7 });
      emit('sparks', 'all', { at: [0, y, z], n: 34, speed: 8, spread: 1 });
      emit('slash', 'all', {
        at: [0, y, z],
        axis: [0, 0, 1],
        dir: [0, 1, 0],
        r: 2.0,
        sweep: 6,
        color: 'cream',
        wide: 0.16,
      });
      G.buzz.v += 5;
    };
    if (what === 'wind') {
      if (over(1.98 / WIND)) emit('puff', 'all', { at: [0, 0.05, 0.4], n: 5 });
      if (over(2.3 / WIND)) for (const n of TWO) emit('sparks', 'glove' + n, { at: [0, 0.9, 0], n: 3, speed: 1.5 });
    } else if (what === 'strike') {
      if (over(0.1 / CLAP))
        for (const s of [1, -1])
          emit('slash', 'all', {
            at: [0, 2.4, 1.9],
            axis: [0, 1, 0],
            dir: [s * 0.7, 0, 0.7],
            r: 3.4,
            sweep: s * -1.5,
            color: 'cream',
            wide: 0.2,
          });
      if (over(HIT / CLAP)) {
        crack(STEP2 + 3.0);
        emit('puff', 'all', { at: [0, 0.1, STEP2 + 3], n: 10, r: 0.4, speed: 3 });
      }
      if (over(0.74 / CLAP)) emit('clink', 'all', { at: [0, 1.7, STEP2 + 3.6], dir: [0, 0, 1], r: 0.5 });
    } else if (what === 'recover') {
      if (over(2.64 / LOCKED)) {
        emit('sparks', 'all', { at: [0, 1.6, STEP2 + 3.2], n: 14, speed: 5 });
        emit('puff', 'all', { at: [0, 0.1, STEP2], n: 6 });
      }
    } else if (what === 'strikescoop' && over(GOT / SCOOP[1])) {
      emit('puff', 'all', { at: [0, 0.1, STEP1 + 3], n: 14, r: 0.42, speed: 3 });
      emit('clink', 'all', { at: [0, 1.2, STEP1 + 3.9], dir: [0, 0, 1], r: 0.7 });
    } else if (k === 'gasp' && over(0.22)) {
      for (const s of [1, -1]) emit('clink', 'body', { at: [s * 2.1, -0.1, 1.2], dir: [s, 0, 0.4], r: 0.5 });
      G.buzz.v += 3;
    } else if (k === 'idle') {
      const own = (S.time ?? 0) - since,
        q = own < 4.7 ? own - 4.7 : (own - 4.7) % 8.8; // as in fidget(): he pats himself again and again
      if (mem.pat < 1.8 && q >= 1.8 && S.extra?.calm && !(S.move > 0.05)) {
        emit('clink', 'body', { at: [-0.2, 1.6, 0.2], dir: [0, 1, 0], r: 0.8 });
        emit('puff', 'all', { at: [0, 0.05, 0.2], n: 6 });
        G.buzz.v += 4;
      }
      mem.pat = q;
    } else if (k === 'fume')
      [0.31, 0.61, 0.89].forEach((x) => over(x) && emit('puff', 'footR', { at: [0, -ANKLE, 0], n: 5 }));
    else if (k === 'die') {
      const g = (x) => over(x / 2.8);
      if (g(0.26)) crack(3.0);
      if (g(0.62) || g(1.2)) emit('puff', 'all', { at: [0, 0.1, P.z], n: 9, r: 0.36, speed: 2.5 });
      if (g(LAND[0])) {
        emit('puff', 'gloveL', { at: [0, 0, 0], n: 8, speed: 2.5 });
        emit('chips', 'gloveL', { at: [0, 0, 0], n: 12, speed: 4, colors: ['red', 'steel'], size: 0.08 });
      }
      if (g(LAND[1])) {
        emit('clink', 'body', { at: [0, 1.6, 0.4], dir: [0, 1, 0], r: 0.8 });
        G.y.v -= 2;
      }
    } else if (what === 'actdisarmed') {
      const g = (x) => over(x / GONE);
      if (g(0.01)) {
        emit('clink', 'gloveL', { at: [0.9, 0.05, 0], dir: [1, 0, 0], r: 0.6 });
        emit('sparks', 'gloveL', { at: [0.9, 0.05, 0], n: 16 });
      }
      if (g(0.42)) emit('puff', 'gloveL', { at: [0, 0, 0], n: 8 });
      if (g(3.55))
        emit('slash', 'all', {
          at: [0, 2.6, 0.8],
          axis: [0, 1, 0],
          dir: [-0.5, 0, 1],
          r: 3.0,
          sweep: 1.8,
          color: 'cream',
          wide: 0.16,
        });
      if (g(OFF2 + 0.5)) {
        emit('puff', 'gloveR', { at: [0, 0, 0], n: 10, speed: 3 });
        emit('clink', 'gloveR', { at: [0, 0.6, 0], dir: [0, 1, 0], r: 0.6 });
      }
    } else if (what === 'acthelps') {
      for (let i = 0; i < 4; i++)
        if (over((1.42 + i * 0.55) / 5)) emit('sparks', 'bolt' + i, { at: [0, 0, 0.1], n: 5, speed: 2 });
      if (over(0.8 / 5)) emit('puff', 'all', { at: [0, 0.05, WALL], n: 3, r: 0.16, speed: 0.8 });
    }
  }
  pose(S);
  const mouth = (me.mouth = (target = new T.Vector3()) => {
    J.gloveL.updateWorldMatrix(true, false);
    J.gloveR.updateWorldMatrix(true, false);
    return target
      .set(-0.5, 0.9, 0)
      .applyMatrix4(J.gloveL.matrixWorld)
      .add(v.set(0.5, 0.9, 0).applyMatrix4(J.gloveR.matrixWorld))
      .multiplyScalar(0.5);
  });
  return {
    pose,
    tick,
    mouth,
    springs: G,
    reel: REEL,
    get slack() {
      return slack;
    },
  };
}
// What he rolls over: barrel, key, boots.
const ROUND = [
  [-0.98, 1.5],
  [-1.5, 0.98],
  [-1.5, -0.98],
  [-0.98, -1.5],
  [0.98, -1.5],
  [1.5, -0.98],
  [1.5, 0.98],
  [0.98, 1.5],
  [0.7, -2.2],
  [-0.5, -2.2],
  [1.1, 1.74],
  [-1.1, 1.74],
  [-2.05, 2.05],
  [0.05, 2.25],
];
const ZED = new T.Vector3(0, 0, 1),
  UPV2 = new T.Vector3(0, 1, 0);
