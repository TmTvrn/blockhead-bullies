// How Scissor moves. Everything follows from where his two points stand: how far apart they are opens the shear, and that lifts or sinks
// the rivet, the head on it, the levers and the piston. When the rivet works loose, the two points stop asking him.
// aim() turns a state into plain numbers (points on the floor, head, visor); apply() builds the letter A over them.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { makeFrame } from '../../kit/acting/frame.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { ANKLE, BEND, LATCH, LAYER, LEN, LEVER, MIDZ, REST, UPV } from './model.js';
const { exp, floor, asin, atan2 } = Math,
  TAU = 2 * PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k;
export const CARD = {
  name: 'Scissor',
  line: 'A perfectionist tailor who has never yet found anybody whose size is right.',
  weapon: 'Measures you with one eye, then comes snipping: one cut, two cuts, and a great leap with both legs.',
  tool: 'After the big cut he is stuck shut, and the two brass latches of his cutting bars look out to the sides.',
  helps: 'Cuts blankets for the little ones, and the smallest one twice, because the edge was not straight.',
  size: [2.1, 2.75, 8],
};
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'Made to measure': [
    ['notice', 0.8],
    ['wind', 1.95],
    ['strike', 2.0],
    ['recover', 7],
  ],
  Pirouette: act('pirouette', 3),
  Walk: [['idle', 2.85, { move: 1 }]],
  Fidget: [['idle', 8.4, { calm: true }]],
  Laugh: [['laugh', 2]],
  Gasp: [['gasp', 0.9]],
  Panic: [['panic', 1.6]],
  Fume: [['fume', 1.1]],
  Punched: [['ouch', 0.6, { hit: 1 }]],
  Dizzy: [['stun', 2.2, { hit: 1 }]],
  Disarmed: act('disarmed', 7),
  Surrender: act('surrender', 5),
  Helps: [...act('helps', 5), ...act('helps', 5)],
  'Knocked out': [['die', 2.1]],
};
const X0 = LEN * sin(REST),
  SHUT = 0.53,
  WALK = 2.3,
  T1 = 0.95,
  STAND = 0.56,
  LOST = [0.09, 0.47],
  BURST = 0.36,
  LANDS = [0.2, 0.44, 0.8],
  CUTZ = [1.4, 2.7, 4.2],
  POP = 0.26,
  KICKS = [0.34, 0.425, 0.495, 0.55, 0.59, 0.62],
  CLAP = 0.68,
  FULL = 2.92;

export function makeActing(me) {
  const J = me.joints,
    live = (me.live = { dizzy: 0 }),
    G = {
      hy: spring(19, 0.18, 0.25, 0.25),
      hx: spring(16, 0.16, 0.25, 0.25),
      hz: spring(16, 0.16, 0.25, 0.25),
      v: spring(24, 0.14, 0.3, 0.3),
      lean: spring(14, 0.15, 0.2, 0.15),
    };
  const fresh = () => ({
    x0: -X0,
    y0: 0,
    z0: 0,
    x1: X0,
    y1: 0,
    z1: 0,
    p0: 0,
    p1: 0,
    w0: 0,
    w1: 0,
    own: 0,
    lean: 0,
    hx: 0,
    hy: 0,
    hz: 0,
    up: 0,
    visor: UPV,
    slip: 0,
    shake: 0,
    dizzy: 0,
    gone0: -1,
    gone1: -1,
    burst: -1,
    air: 0,
  });
  const NAMES = ['head', 'visor', 'rivet', 'leg0', 'leg1', 'bar0', 'bar1', 'foot0', 'foot1', 'cyl', 'rod'];
  let P;
  const open = (half, x = 0, z = 0, y = 0) => {
    P.x0 = x - half;
    P.x1 = x + half;
    P.z0 = P.z1 = z;
    P.y0 = P.y1 = y;
  };
  // One point lifts, travels, and sets down.
  const step = (i, u, dx, dz, high = 0.45) => {
    u = clamp01(u);
    P['x' + i] += dx * ease(u);
    P['z' + i] += dz * ease(u);
    if (u > 0 && u < 1) {
      P['y' + i] += high * 4 * u * (1 - u);
      P['p' + i] += 0.35 * sin(PI * u);
    }
  };

  function aim({ time: t, phase: k, p, move: m, flash, mode, yaw, reduce, extra }, Q, F) {
    P = Q;
    const { calm } = P,
      f = feel(t, k, p, { extra, reduce, yaw, mode }, 13),
      a = extra.act;
    P.lean = 0.03 * sin(t * 1.35) * calm;
    P.hz = 0.035 * sin(t * 1.0 + 0.5) * calm;
    P.hx = 0.03 * sin(t * 1.7) * calm;
    P.x0 -= 0.04 * sin(t * 1.7) * calm;
    P.x1 += 0.04 * sin(t * 1.7) * calm; // on tiptoe, always finding his balance
    if (m > 0) walk(t, m, F);
    if (k === 'wind') wind(t, p, F);
    else if (k === 'strike') strike(t, p, F);
    else if (k === 'recover') recover(t, p, F);
    else if (k === 'die') die(t, p, F);
    else if (k === 'act' && { pirouette, disarmed, surrender, helps }[a])
      ({ pirouette, disarmed, surrender, helps })[a](t, p, F);
    else if (k === 'notice') {
      const up = beat(p, 0.02, 0.2, 0.45, 0.8),
        tut = beat(p, 0.5, 0.58, 0.6, 0.7) - beat(p, 0.62, 0.72, 0.74, 0.86);
      open(mix(X0, 0.9, up));
      P.hy = 0.25 * tut;
      P.hz += 0.12 * tut;
      F.mood = p < 0.4 ? 'shock' : 'sniff';
      F.look = f.look;
      F.brow = up;
    } // tut, tut: who made that?
    else if (k === 'laugh') {
      const ha = f.ha,
        fade = ease(p / 0.1) * (1 - ease((p - 0.88) / 0.12));
      open(mix(X0, 1.25 + 0.75 * ha, fade), 0, 0, 0.3 * 4 * ha * (1 - ha) * fade);
      P.hx -= 0.2 * f.back * fade;
      P.hz += 0.08 * sin(t * 3.7) * fade;
      F.mood = f.mood;
      F.up = 0.3 * f.back;
    } else if (k === 'gasp') {
      const up = beat(p, 0, 0.1, 0.62, 1);
      open(mix(X0, SHUT, up), 0, 0, 0.5 * beat(p, 0, 0.05, 0.06, 0.13));
      P.hx -= 0.16 * up;
      P.visor = mix(UPV, -1.4, up);
      P.lean += 0.03 * sin(t * 36) * up;
      F.mood = 'shock';
      F.brow = up;
      F.look = f.look;
    } // shoots up on closed legs like an exclamation mark
    else if (k === 'panic') {
      const w = ease(p / 0.08),
        s = sin(t * 17);
      open(mix(X0, 1.15, w));
      P.x0 -= 0.35 * max(0, s) * w;
      P.y0 = 0.45 * max(0, s) * w;
      P.x1 += 0.35 * max(0, -s) * w;
      P.y1 = 0.45 * max(0, -s) * w;
      P.hz += 0.06 * s * w;
      P.visor = UPV + 0.7 * w * max(0, sin(t * 8.5));
      P.shake = 0.3;
      F.mood = f.mood;
      F.look = f.look;
      F.brow = 1;
    } else if (k === 'fume') {
      const up = f.hop / 0.26,
        down = max(0, f.squash * 5.5);
      P.y1 = 0.7 * up;
      P.x1 += 0.25 * up;
      P.p1 = -0.2 * up;
      P.hx += 0.1 * down;
      P.lean += 0.05 * down;
      F.mood = f.mood;
      F.brow = -0.8;
    } // taps with one point
    else if (k === 'ouch') {
      const e = extra.from || 0,
        hit = beat(p, -0.02, 0.1, 0.24, 0.8);
      open(mix(X0, 2.4, hit));
      P.lean -= 0.15 * hit * cos(e);
      P.hx -= 0.2 * hit * cos(e);
      P.hz += 0.28 * hit * sin(e);
      P.visor = UPV + 0.6 * hit;
      F.mood = p < 0.75 ? 'stun' : 'angry';
    } else if (k === 'stun') {
      const w = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.15)),
        u = t * 4.6;
      open(X0 + (0.45 + 0.5 * sin(u * 0.5)) * w);
      P.lean += 0.12 * cos(u) * w;
      P.hz += 0.2 * sin(u) * w;
      P.hx += 0.16 * cos(u) * w;
      P.visor = UPV + 0.55 * w * (0.5 + 0.5 * sin(u * 1.5));
      P.dizzy = w;
      F.mood = p < 0.28 ? 'stun' : 'dazed';
      F.look = sin(u) * w;
      F.up = cos(u) * w;
    } else if (k === 'sleep') {
      open(2.3);
      P.hx += 0.18 + 0.05 * sin(t * 1.4);
      P.visor = -0.25;
      F.mood = 'sleepy';
    } else if (k === 'held' || k === 'thrown') {
      open(1.6 + 1.1 * sin(t * 11));
      P.air = 1;
      P.hz += 0.15 * sin(t * 7);
      F.mood = f.mood;
    } else if (k === 'idle' && extra.calm && !m) fidget(t, F);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
  }
  // Like a pair of dividers: one point stands, the other swings past it.
  function walk(t, m, F) {
    const v = frame?.go ?? m * WALK,
      a = (v * T1 * STAND) / 2,
      up = min(1, m * 1.4);
    P.own = 1;
    for (const i of [0, 1]) {
      const u = (((t / T1 + i / 2) % 1) + 1) % 1;
      if (u < STAND) P['z' + i] = a * (1 - (2 * u) / STAND);
      else {
        const w = (u - STAND) / (1 - STAND);
        P['z' + i] = -a * cos(PI * w);
        P['y' + i] = 0.5 * up * sin(PI * w);
        P['p' + i] = 0.4 * up * sin(PI * w) * (1 - 1.4 * w);
      }
    }
    const q = (t / T1) * TAU;
    P.hy -= 0.5 * atan2(P.z0 - P.z1, 2 * X0);
    P.lean += 0.06 * up;
    P.hz *= 0.5;
    P.hx += 0.05 * up * sin(q * 2);
    F.mood = 'smug';
    F.up = 0.2;
  }

  // Fear comes in bouts: .4 s of shivering, .22 s of holding his breath. Between -1 and 1.
  const bout = (u, a, b) => {
      const v = u - a;
      if (v <= 0 || u >= b) return 0;
      const x = v % 0.62;
      return x < 0.4 ? sin((PI * x) / 0.4) ** 2 * sin(TWO * 9.7 * u) : 0;
    },
    TWO = 2 * PI;
  function wind(t, p, F) {
    // One eye shut, visor down for a blink: about so wide. One point feels out to the side, tap, a fine line on the floor. Then he opens, wide, wider, and waits.
    const eye = span(p, 0.03, 0.2, 0.02),
      blink = beat(p, 0.08, 0.1, 0.13, 0.15),
      reach = ease((p - 0.2) / 0.09) * (1 - ease((p - 0.46) / 0.08)),
      taps = beat(p, 0.3, 0.33, 0.335, 0.37),
      draw = span(p, 0.38, 0.46, 0.02),
      no = span(p, 0.52, 0.62, 0.015),
      tall = ease((p - 0.5) / 0.05),
      wide = ease((p - 0.68) / 0.12),
      hang = ease((p - 0.88) / 0.04);
    P.visor = UPV + 0.95 * blink;
    P.x1 += 1.35 * reach - 0.3 * draw;
    P.y1 = 0.5 * 4 * reach * (1 - reach) + 0.28 * taps;
    P.z1 += 0.5 * reach;
    P.hz += -0.1 * eye - 0.14 * reach;
    P.y0 = 0.3 * 4 * wide * (1 - wide);
    P.y1 += 0.3 * 4 * wide * (1 - wide);
    P.hy += 0.1 * eye + 0.22 * reach + 0.2 * no * sin(p * 72);
    P.hx += 0.16 * reach;
    P.x0 = mix(P.x0, -SHUT, tall);
    P.x1 = mix(P.x1, SHUT, tall);
    P.x0 = mix(P.x0, -FULL, wide);
    P.x1 = mix(P.x1, FULL, wide);
    /* first shut and tall like a pin, then down, wide open */ P.hx -= 0.08 * wide;
    P.lean -= 0.09 * wide;
    P.shake = 0.4 * hang;
    {
      const g = ease((p - 0.78) / 0.22);
      P.hz += 0.055 * g * sin(t * 47);
      P.visor += 0.22 * g * abs(sin(t * 31));
    } // stretched to the last hair he trembles, more and more, and his visor chatters
    F.mood =
      p < 0.2 ? (p < 0.03 ? 'smug' : 'wink') : p < 0.5 ? 'sniff' : p < 0.64 ? 'angry' : hang > 0.5 ? 'manic' : 'grit';
    F.look = 0.95 * reach - 0.2 * eye;
    F.up = -0.7 * reach;
    F.brow = -0.6 * wide;
    F.glow = 0.4 * wide;
  }
  function strike(t, p, F) {
    // Snip. Snip. And with both legs flung out as wide as they go, over everything: SNIP.
    const T0 = [0, LANDS[0] + 0.05, LANDS[1] + 0.07],
      n = p < T0[1] ? 0 : p < T0[2] ? 1 : 2,
      big = n === 2,
      a = T0[n],
      b = LANDS[n],
      u = clamp01((p - a) / (b - a)),
      from = n ? CUTZ[n - 1] : 0,
      off = big ? 0.3 : n ? 0.28 : 0.12,
      w = clamp01((u - off) / (1 - off)),
      push = beat(u, 0, off * 0.6, off * 0.75, off + 0.08),
      close = clamp01((u - 0.86) / 0.14) ** 2,
      z = mix(from, CUTZ[n], w),
      start = n ? SHUT + 0.02 : FULL;
    const half = mix(mix(start, big ? 2.9 : 2.4, ease(u / (off + 0.2))), SHUT, close),
      air = u < 1 ? 4 * w * (1 - w) : 0;
    open(half, 0, z, (big ? 2.9 : 0.95) * air);
    P.air = air > 0.02 ? 1 : 0;
    P.lean += -0.12 * push + 0.16 * air - 0.1 * close * (u < 1 ? 1 : 0);
    P.hx += -0.2 * air + 0.3 * beat(u, 0.86, 1, 1, 1.01);
    P.p0 = P.p1 = -0.3 * air;
    const hit = p > b ? exp(-(p - b) * 30) : 0;
    P.hx += 0.28 * hit;
    P.hz = 0;
    if (n < 2 && p > b) open(SHUT, 0, CUTZ[n]);
    F.mood =
      p > LANDS[2]
        ? p < 0.9
          ? 'haha'
          : 'smug'
        : big
          ? w > 0.05 && u < 0.86
            ? 'manic'
            : 'bellow'
          : close > 0 || p > b
            ? 'grit'
            : 'bellow';
    F.glow = 0.5 * (1 - ease((p - LANDS[2]) / 0.08));
    F.brow = -1 * (1 - ease((p - LANDS[2]) / 0.05));
  }
  function recover(t, p, F) {
    // Shut, and shut he stays: the bars have bitten into each other. He pumps his levers. POP. And out jumps the rivet, too.
    const Z = CUTZ[2],
      bound = p < POP,
      tug = [0.07, 0.13, 0.18, 0.22].reduce((s, a) => s + beat(p, a, a + 0.012, a + 0.02, a + 0.036), 0),
      x = max(0, p - POP),
      pop = p > POP ? ease(x / 0.02) : 0,
      bounce = exp(-x * 30) * sin(x * 110) * pop;
    P.slip = pop * (1 - ease((p - CLAP + 0.01) / 0.012));
    open(bound ? SHUT + 0.05 * tug : mix(SHUT, X0, pop) + 0.6 * bounce, 0, Z);
    if (bound) {
      P.y0 = P.y1 = 0.3 * tug;
      P.air = tug > 0.05 ? 1 : 0;
      P.hz += 0.12 * tug * (p < 0.12 || (p > 0.17 && p < 0.21) ? 1 : -1);
      P.hx += 0.1 * tug;
      P.shake = 0.3 * ease(p / 0.05);
      const u = p * 7,
        on = ease((u - 0.05) / 0.22) * (1 - ease((p - 0.24) / 0.02));
      /* a pair of compasses that will not open: he hangs over his own knees and reels about on two points */ P.hx +=
        (0.55 - 0.12 * tug) * on;
      P.lean += (0.2 * sin(u * 4.4) + 0.06) * on;
      P.hz += 0.24 * sin(u * 4.4 - 0.9) * on;
      P.hy += 0.3 * sin(u * 2.2) * on;
      P.visor += 0.25 * abs(sin(u * 4.4 - 1.5)) * on;
    }
    // The right leg kicks the left one. The left one kicks back. He looks from one to the other like the judge at a tennis match.
    let head = 0;
    KICKS.forEach((s, n) => {
      const i = n % 2,
        o = sides[i],
        q = 0.4 + (0.6 * (KICKS[max(1, n)] - KICKS[max(1, n) - 1])) / 0.09,
        c = beat(p, s - 0.035 * q, s, s + 0.004, s + 0.03 * q),
        h = beat(p, s, s + 0.012 * q, s + 0.02 * q, s + 0.05 * q);
      P['x' + i] -= o * 1.95 * c;
      P['y' + i] += 0.45 * c;
      P['p' + i] -= 0.2 * c;
      P['x' + (1 - i)] -= o * 0.85 * h;
      P['y' + (1 - i)] += 0.35 * h;
      P.hz += o * 0.13 * h;
      head = mix(head, -o, ease((p - s + 0.03) / 0.02));
    });
    const quarrel = p > 0.31 && p < 0.645,
      enough = span(p, 0.645, 0.76, 0.01),
      clap = ease((p - CLAP + 0.008) / 0.008) * (1 - ease((p - 0.735) / 0.03)),
      gather = ease((p - 0.65) / 0.02) * (1 - ease((p - CLAP) / 0.004));
    if (p > 0.63) {
      P.x0 = mix(P.x0 - 0.9 * gather, -SHUT, clap);
      P.x1 = mix(P.x1 + 0.9 * gather, SHUT, clap);
    }
    P.hx += 0.24 * enough;
    if (p > 0.77)
      for (let n = 0; n < 6; n++) {
        const i = n % 2,
          half = n === 0 || n === 5 ? 0.5 : 1;
        step(i, (p - 0.775 - n * 0.034) / 0.045, 0, (-Z / 5) * half, 0.35);
      }
    F.look = quarrel ? 0.95 * head : 0;
    F.up = quarrel ? -0.75 : enough > 0.4 ? -0.8 : 0.15;
    P.hy += quarrel ? 0.14 * head : 0;
    F.brow = quarrel ? 0.8 : enough > 0.4 ? -1 : 0;
    F.mood = bound
      ? p < 0.04
        ? 'smug'
        : p < 0.07
          ? 'shock'
          : tug > 0.3
            ? 'grit'
            : 'chatter'
      : p < 0.32
        ? 'shock'
        : quarrel
          ? p < 0.5
            ? 'dazed'
            : 'shock'
          : enough > 0.4
            ? p < CLAP
              ? 'grit'
              : 'bellow'
            : p < 0.82
              ? 'angry'
              : 'smug';
    F.glow = enough > 0.4 ? 0.3 : 0;
  }
  // Second trick: up on one point, the other leg flung out, twice round, and shut.
  function pirouette(t, p, F) {
    const prep = beat(p, 0, 0.12, 0.17, 0.24),
      up = ease((p - 0.2) / 0.08) * (1 - ease((p - 0.76) / 0.04)),
      s = ease((p - 0.17) / 0.62),
      turn = TAU * 2 * (0.75 * s + 0.25 * clamp01((p - 0.17) / 0.62)),
      fin = ease((p - 0.77) / 0.02) * (1 - ease((p - 0.92) / 0.08)),
      a = 0.62 - 0.2 * beat(p, 0.42, 0.52, 0.58, 0.68),
      h = a * 0.8 * up,
      d = mix(2 * (X0 + 0.7 * prep), 2 * LEN * sin(a), up),
      cx = mix(X0 + 0.7 * prep, 0.35, up);
    const D = mix(d, SHUT * 2, fin),
      c = mix(cx, SHUT, fin),
      ox = D * cos(h);
    P.x1 = c * cos(turn);
    P.z1 = -c * sin(turn);
    P.x0 = (c - ox) * cos(turn);
    P.z0 = -(c - ox) * sin(turn);
    P.y0 = D * sin(h);
    P.y1 = 0;
    P.p0 = 0.6 * up;
    P.hz += 0.1 * up;
    P.lean *= 1 - up;
    {
      const x = p - 0.785,
        r = x > 0 ? exp(-16 * x) * sin(95 * x) : 0;
      P.hz += 0.16 * r;
      P.visor += 0.5 * abs(r);
    }
    F.mood = p < 0.2 ? 'smug' : p < 0.77 ? 'manic' : p < 0.86 ? 'bellow' : 'smug';
    F.brow = -0.6 * up;
    F.up = 0.3 * up;
  }
  // One bar gone: he can still pinch. Both gone: he measures, he snips, and nothing at all falls apart.
  function disarmed(t, p, F) {
    const [A, B] = LOST,
      one = p >= A,
      two = p >= B,
      h1 = one ? exp(-(p - A) * 34) * min(1, (p - A) * 80) : 0,
      h2 = two ? exp(-(p - B) * 34) * min(1, (p - B) * 80) : 0,
      look = span(p, 0.15, 0.24, 0.02),
      tough = span(p, 0.27, 0.45, 0.02),
      pinch = [0.32, 0.36, 0.4].reduce((s, a) => s + beat(p, a - 0.018, a, a + 0.003, a + 0.02), 0),
      eye = span(p, 0.58, 0.66, 0.015),
      blink = beat(p, 0.6, 0.615, 0.625, 0.64),
      wide = beat(p, 0.66, 0.7, 0.72, 0.735),
      snip = beat(p, 0.722, 0.738, 0.77, 0.81),
      snip2 = beat(p, 0.835, 0.845, 0.85, 0.87),
      see = span(p, 0.77, 0.83, 0.015),
      see2 = span(p, 0.87, 0.99, 0.02);
    P.gone0 = one ? (p - A) * 7 : -1;
    P.gone1 = two ? (p - B) * 7 : -1;
    const shut = 1 - ease((p - A) / 0.06);
    open(mix(X0, SHUT, max(0, shut)));
    P.x0 += -0.3 * tough + 0.62 * pinch - 1.0 * wide + (X0 - SHUT) * (snip + snip2) - 0.2 * h1;
    P.x1 -= -0.3 * tough + 0.62 * pinch - 1.0 * wide + (X0 - SHUT) * (snip + snip2) - 0.2 * h2;
    {
      const g = (x) => 4 * clamp01(x) * (1 - clamp01(x));
      P.y0 = P.y1 = 0.3 * g(pinch) + 0.45 * max(g(wide), g(snip), g(snip2)) + 0.3 * g((p - A) / 0.06) * (one ? 1 : 0);
    }
    P.hz += 0.24 * h1 - 0.24 * h2 - 0.1 * eye;
    P.hx += 0.14 * (look + see + see2) - 0.12 * tough;
    P.visor = UPV + 0.95 * blink + 0.4 * (h1 + h2);
    P.hy += -0.15 * look;
    {
      const sob = beat(p, 0.885, 0.895, 0.9, 0.925) + 0.7 * beat(p, 0.935, 0.945, 0.95, 0.975);
      P.hx += 0.16 * sob;
      P.hz += 0.05 * sob;
      P.visor += 0.45 * sob;
    } // two sobs, and each time the visor claps
    F.look = -0.9 * look + 0.6 * span(p, 0.5, 0.57, 0.015);
    F.up = -0.9 * (look + see + see2) - 0.6 * span(p, 0.5, 0.57, 0.015);
    F.mood =
      h1 > 0.35 || h2 > 0.35
        ? 'stun'
        : p < A
          ? 'grit'
          : p < 0.24
            ? 'shock'
            : p < 0.28
              ? 'dazed'
              : p < B
                ? pinch > 0.4
                  ? 'grit'
                  : 'smug'
                : p < 0.57
                  ? 'shock'
                  : p < 0.66
                    ? 'wink'
                    : p < 0.77
                      ? 'grit'
                      : p < 0.83
                        ? 'shock'
                        : p < 0.88
                          ? 'chatter'
                          : 'dazed';
    F.brow = p > 0.76 ? 1 : 0;
  }
  // The points slide apart until his chin is nearly on the floor, and the visor snaps down. It lifts a finger's width. Down again. Then, slowly, all of him.
  function surrender(t, p, F) {
    P.gone0 = P.gone1 = 9;
    const down = ease((p - 0.02) / 0.14) * (1 - ease((p - 0.72) / 0.24)),
      shut = ease((p - 0.11) / 0.03),
      lift = ease((p - 0.4) / 0.06) * (1 - beat(p, 0.56, 0.572, 0.6, 0.66)),
      up = ease((p - 0.7) / 0.16),
      shiver = down * (1 - ease((p - 0.3) / 0.1));
    open(mix(X0, 3.62, down));
    P.hx += 0.1 * down;
    P.visor = mix(mix(UPV, 0, shut), -0.3 - 0.02 * sin(t * 30) * lift, lift);
    P.visor = mix(P.visor, UPV, up);
    P.shake = 0.55 * shiver + 0.12 * lift * (1 - up);
    const u = p * 5,
      sh = bout(u, 0.8, 2.08) + 0.6 * bout(u, 2.3, 2.75),
      late = bout(u - 0.04, 0.8, 2.08) + 0.6 * bout(u - 0.04, 2.3, 2.75),
      nod = beat(p, 0.905, 0.925, 0.935, 0.965);
    P.hz += 0.035 * sh;
    P.lean += 0.012 * sh;
    P.visor -= 0.13 * abs(late);
    P.hx += 0.14 * nod;
    P.visor += 0.4 * nod; // the head shivers, the visor rattles after it
    F.look = lift > 0.4 && p < 0.7 ? 0.8 * (span(p, 0.45, 0.5, 0.015) - span(p, 0.5, 0.56, 0.015)) : 0;
    F.up = 0.4 * down;
    F.brow = 1.2;
    F.mood = p < 0.1 ? 'shock' : p < 0.4 ? 'stun' : p < 0.88 ? 'dazed' : 'sleepy';
  }
  // Later: one long straight cut, a snip for every step. He looks along the edge. No. The whole way back again, exactly.
  function helps(t, p, F) {
    const go = p < 0.5 ? 0 : 1,
      q = go ? (p - 0.5) * 2 : p * 2,
      u = clamp01(q / 0.72) * 3,
      n = min(2, floor(u)),
      w = u - n,
      dir = go ? -1 : 1,
      base = (go ? 1.5 : -1.5) + dir * n,
      wide = 1.45,
      at0 = q < 0.72,
      lead = ease(w / 0.4),
      follow = ease((w - 0.55) / 0.25);
    open(SHUT + 0.12, base);
    // The leading point steps out: open. The other one follows: snip.
    const l = go ? 0 : 1,
      o = 1 - l;
    if (at0) {
      P['x' + l] += dir * wide * lead - dir * (wide - 1) * follow;
      P['y' + l] = 0.3 * 4 * lead * (1 - lead);
      P['x' + o] += dir * follow;
      P['y' + o] = 0.22 * 4 * follow * (1 - follow);
    } else open(SHUT + 0.12, base + dir);
    const see = span(q, 0.74, 0.97, 0.05),
      tilt = span(q, 0.78, 0.92, 0.04);
    P.hx += 0.18 + 0.05 * see;
    P.hz += (go ? -1 : 1) * 0.12 * tilt;
    F.look = at0 ? 0.5 * dir : -0.9 * dir * see;
    F.up = -0.8;
    F.mood = at0 ? 'idle' : go ? 'sleepy' : tilt > 0.5 ? 'sniff' : 'idle';
    F.brow = go ? 0.8 : 0.2;
  }
  function die(t, p, F) {
    const q = min(p, BURST),
      jerk = [0.08, 0.17, 0.26].reduce((s, a) => s + (q > a ? exp(-(q - a) * 26) * sin((q - a) * 70) : 0), 0),
      w = ease(q / BURST);
    P.burst = p > BURST ? (p - BURST) * 2.1 : -1;
    open(X0 + 0.9 * jerk - 0.5 * w ** 3);
    P.hz += 0.24 * jerk;
    P.visor = UPV + 0.6 * abs(jerk);
    P.slip = w;
    P.shake = w * w;
    F.mood = p < 0.08 ? 'stun' : p < BURST ? 'shock' : 'ko';
    F.brow = 1;
    F.glow = p > BURST ? 0 : w;
  }
  function fidget(t, F) {
    const fix = now(t, 8.4, 1.1, 3.8),
      tap = now(t, 8.4, 0.8, 7.75);
    if (fix >= 0) {
      const f = beat(fix, 0.05, 0.3, 0.4, 0.55) + 0.5 * beat(fix, 0.6, 0.75, 0.8, 0.95);
      P.visor += 0.42 * f;
      P.hx -= 0.09 * f;
    }
    if (tap >= 0) {
      P.y1 = 0.16 * abs(sin(tap * PI * 3));
      P.p1 = -0.12 * abs(sin(tap * PI * 3));
    } // a nod to set the visor straight; three taps with one point
    const line = now(t, 8.4, 3.4, 0.4),
      sway = now(t, 8.4, 3.2, 4.7);
    if (line >= 0) {
      // A line on the floor with one point, very exact. He looks. Wrong. He wipes it out and draws it again a hair to the left.
      const on = ease((line - 0.04) / 0.08) * (1 - ease((line - 0.88) / 0.1)),
        d1 = ease((line - 0.14) / 0.2),
        wipe = span(line, 0.5, 0.62, 0.02),
        d2 = ease((line - 0.64) / 0.18),
        see = span(line, 0.36, 0.48, 0.03);
      P.x1 += (0.2 - 0.08 * d2) * on;
      P.z1 += (0.15 + 0.85 * (d1 - ease((line - 0.46) / 0.05) + d2)) * on;
      P.y1 =
        0.18 *
        (beat(line, 0.03, 0.07, 0.1, 0.14) + beat(line, 0.45, 0.48, 0.5, 0.53) + beat(line, 0.86, 0.9, 0.93, 0.98));
      P.x1 += 0.22 * wipe * sin(line * 150);
      P.hx += 0.16 * on + 0.06 * d1 * sin(line * 26) * on;
      P.hz += -0.1 * on + 0.14 * see;
      F.look = 0.7 * on;
      F.up = -0.8 * on;
      F.mood = see > 0.4 ? 'sniff' : wipe > 0.4 ? 'grit' : on > 0.5 ? 'idle' : 'smug';
    } else if (sway >= 0) {
      // On one point. Look at that. Look... at... oh.
      const up = ease((sway - 0.06) / 0.14) * (1 - ease((sway - 0.72) / 0.05)),
        w = up * ease((sway - 0.34) / 0.3),
        wob = sin(sway * 52) * w;
      P.x1 = mix(X0, 0.55, up) + 0.06 * wob;
      P.x0 = mix(-X0, -1.9, up);
      P.y0 = 1.25 * up + 0.45 * wob;
      P.p0 = 0.4 * up;
      P.hz += -0.1 * up - 0.12 * wob;
      P.lean += 0.07 * cos(sway * 44) * w;
      const land = beat(sway, 0.74, 0.77, 0.8, 0.9);
      P.x0 -= 0.5 * land;
      P.x1 += 0.5 * land;
      F.mood =
        up > 0.4
          ? w < 0.25
            ? 'smug'
            : w < 0.75
              ? 'chatter'
              : 'shock'
          : land > 0.3
            ? 'shock'
            : sway > 0.86
              ? 'smug'
              : 'idle';
      F.up = up > 0.4 && w < 0.3 ? 0.3 : 0;
      F.brow = w;
    }
  }

  // ---- the letter A
  const q = new T.Quaternion(),
    e = new T.Euler(),
    M = new T.Matrix4(),
    D = V(),
    X = V(),
    U = V(),
    Z = V(),
    R = V(),
    v = V(),
    w = V(),
    F0 = V(),
    F1 = V(),
    A = V(),
    B = V(),
    Q0 = new T.Quaternion(),
    ZAX = V(0, 0, 1);
  function apply(P, s) {
    const { t, calm } = P,
      sh = P.shake * calm * 0.05;
    for (const n of NAMES) J[n].scale.setScalar(1);
    F0.set(P.x0, ANKLE + max(0, P.y0), P.z0);
    F1.set(P.x1, ANKLE + max(0, P.y1), P.z1);
    D.subVectors(F1, F0);
    let d = D.length();
    const least = SHUT * 2 - 0.02,
      most = 2 * LEN * sin(1.08),
      fix = d < least ? least : d > most ? most : d;
    if (fix !== d) {
      const k = (fix - d) / 2;
      D.divideScalar(d || 1);
      F0.addScaledVector(D, -k);
      F1.addScaledVector(D, k);
      d = fix;
    } else D.divideScalar(d);
    F0.y = max(ANKLE, F0.y);
    F1.y = max(ANKLE, F1.y);
    const a = asin(d / 2 / LEN);
    X.copy(D);
    U.set(0, 1, 0).addScaledVector(X, -X.y).normalize();
    const lean = P.lean + s * G.lean.x;
    U.applyAxisAngle(X, lean);
    Z.crossVectors(X, U).normalize();
    Q0.setFromRotationMatrix(M.makeBasis(X, U, Z));
    R.addVectors(F0, F1)
      .multiplyScalar(0.5)
      .addScaledVector(U, LEN * cos(a));
    R.addScaledVector(Z, -MIDZ); // the points are the middles of the soles
    const roll = asin(clamp01(abs(X.y))) * (X.y > 0 ? 1 : -1);
    for (let i = 0; i < 2; i++) {
      const g = J['leg' + i],
        loose = P.slip * 0.05 * sin(t * 21 + i * 2);
      g.position.copy(R);
      g.quaternion.copy(Q0).multiply(q.setFromAxisAngle(ZAX, sides[i] * a + loose));
      const f = J['foot' + i],
        c = i ? F1 : F0,
        yaw = atan2(-X.z, X.x) * (1 - P.own) + P['w' + i];
      e.set(P['p' + i], yaw, 0, 'YXZ');
      f.quaternion.setFromEuler(e);
      f.position.copy(c).sub(w.set(0, 0, MIDZ).applyQuaternion(f.quaternion));
      f.position.y += max(0, abs(sin(P['p' + i])) * 1.0 - max(0, P['y' + i]));
    }
    J.head.position.copy(R).addScaledVector(U, 0.02 * sin(t * 31) * P.slip);
    J.head.position.x += sh * sin(t * 89);
    J.head.position.y += sh * 0.5 * sin(t * 71);
    e.set(
      P.hx + s * G.hx.x - lean * 0.6,
      P.hy + s * G.hy.x + sh * 0.3 * sin(t * 67),
      P.hz + s * G.hz.x - roll * 0.75,
      'YXZ',
    );
    J.head.quaternion.copy(Q0).multiply(q.setFromEuler(e));
    J.visor.position.set(0, 0.1, 0);
    J.visor.rotation.set(max(-1.45, min(0.02, P.visor + s * G.v.x)), 0, 0);
    J.rivet.position.copy(R).addScaledVector(Z, LAYER[1] - 0.25 - 0.34 * P.slip);
    J.rivet.quaternion.copy(Q0).multiply(q.setFromAxisAngle(ZAX, P.slip * (2.4 + 0.3 * sin(t * 13))));
    // The piston lies between the two lever pins.
    const L = LEVER,
      g = a + BEND,
      mz = (LAYER[0] + LAYER[1]) / 2,
      tip = (out, side) =>
        out
          .copy(R)
          .addScaledVector(X, side * L * sin(g))
          .addScaledVector(U, L * cos(g))
          .addScaledVector(Z, mz);
    tip(A, -1);
    tip(B, 1);
    J.cyl.position.copy(A);
    J.rod.position.copy(B);
    J.cyl.quaternion.copy(Q0);
    J.rod.quaternion.copy(Q0);
    sides.forEach((x, i) => {
      J['bar' + i].position.set(x * 0.62, -LATCH, LAYER[i]);
      J['bar' + i].rotation.set(0, 0, 0);
    });
    if (!frame || frame.plain) return;
    pieces(P);
    live.dizzy = P.dizzy;
  }
  const THROW = {
    head: [0.3, 10, 3],
    visor: [-1.5, 15, 4],
    rivet: [0.5, 9, -5],
    leg0: [3.4, 8, 0.5],
    leg1: [-3.4, 9, -1],
    bar0: [-5, 9, 2.5],
    bar1: [5, 10, 3],
    foot0: [-3, 6, 4.5],
    foot1: [3, 7, 5],
    cyl: [-4.5, 13, -2],
    rod: [4.5, 14, -1],
  };
  function pieces(P) {
    for (const i of [0, 1]) {
      const n = 'bar' + i;
      if (P['gone' + i] >= 0)
        frame.loose.fly(
          n,
          frame.leaving(n, { phase: 'act', p: LOST[i] - 1e-4, extra: { act: 'disarmed' } }, [n])[n],
          { v: i ? [3.0, 7, 2.6] : [-2.6, 7, 2.2], spin: [2, 1, i ? -5 : 5] },
          P['gone' + i],
        );
    }
    if (P.burst >= 0) {
      const f = frame.leaving('burst', { phase: 'die', p: BURST - 1e-4 }, NAMES);
      NAMES.forEach((n, i) =>
        frame.loose.fly(
          n,
          f[n],
          {
            v: THROW[n],
            spin: [4 * sin(i * 2.3 + 1), 3 * sin(i * 4.1), 6 * cos(i * 1.7)].map((x) => x * (n === 'head' ? 0.4 : 1)),
          },
          P.burst,
        ),
      );
    }
  }

  let frame = null;
  frame = makeFrame(me, { fresh, aim, apply, names: NAMES, keep: /^(t|p|gone.|burst|m|own)$/ });
  // ---- time passes
  const was = V(),
    vel = V(),
    acc = V();
  let seen = 0,
    winks = 0;
  const emit = (name, node, o) => me.fx?.emit?.(name, { on: node ? J[node] : me.root, ...o });
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const P = frame.P,
        k = P.calm;
      frame.travel(dt);
      v.copy(R).sub(was).divideScalar(dt);
      was.copy(R);
      acc
        .subVectors(v, vel)
        .divideScalar(max(dt, 1 / 60))
        .clampLength(0, 130)
        .multiplyScalar(k);
      vel.copy(v);
      if (seen++ < 2 || P.burst >= 0) acc.set(0, 0, 0);
      run(G.hx, dt, P.hx, -acc.z * 0.03 - acc.y * 0.02);
      run(G.hy, dt, P.hy);
      run(G.hz, dt, P.hz, acc.x * 0.035);
      run(G.v, dt, P.visor, acc.y * 0.05);
      run(G.lean, dt, P.lean, -acc.z * 0.01);
      events();
      const b = floor(((frame.S.time ?? 0) + 1.2) / 3.4);
      if (b !== winks) {
        winks = b;
        if (frame.S.phase === 'idle') me.face.blink();
      }
    }
    me.face.tick(dt);
  }
  const events = () =>
    frame.moments((k, a, over) => {
      const dust = (x, z, n = 5, r = 0.22) => emit('puff', null, { x, y: 0.05, z, n, r, speed: 1.7 }),
        snap = (z, r, x = 0) => {
          emit('clink', null, { x, y: 1.6, z: z + 0.6, dir: [0, 0.2, 1], r });
          emit('sparks', null, { x, y: 1.4, z: z + 0.4, dir: [0, 0.8, 1], n: 12, speed: 5 });
        };
      if (k === 'wind') {
        for (const s of [0.29, 0.37]) if (over(s)) dust(X0 + 1.35, 0.5, 2, 0.14);
        if (over(0.8)) {
          dust(-2.7, 0);
          dust(2.7, 0);
        }
      }
      if (k === 'strike') {
        if (over(LANDS[0])) {
          snap(CUTZ[0], 0.7);
          dust(0, CUTZ[0]);
        }
        if (over(LANDS[1])) {
          snap(CUTZ[1], 0.8);
          dust(0, CUTZ[1]);
        }
        if (over(LANDS[2])) {
          snap(CUTZ[2], 1.4);
          emit('slam', null, { x: 0, y: 0, z: CUTZ[2], r: 2.1, cracks: true, star: true });
          dust(1, CUTZ[2], 8, 0.3);
          dust(-1, CUTZ[2], 8, 0.3);
        }
      }
      if (k === 'recover') {
        if (over(POP)) {
          snap(CUTZ[2], 0.8);
          emit('chips', null, { x: 0, y: 4.2, z: CUTZ[2] - 1.5, n: 5, colors: ['brass', 'steel'] });
        }
        KICKS.forEach(
          (s, n) =>
            over(s) &&
            emit('clink', null, {
              x: n % 2 ? -1.1 : 1.1,
              y: 0.8,
              z: CUTZ[2] + 0.5,
              dir: [0, 0.3, 1],
              r: 0.5 + 0.05 * n,
            }),
        );
        if (over(CLAP)) {
          snap(CUTZ[2], 1.0);
          dust(0, CUTZ[2], 6);
        }
      }
      if (a === 'pirouette' && over(0.79)) {
        snap(0, 0.9);
        dust(0, 0, 7);
      }
      if (a === 'helps')
        for (const g of [0, 0.5])
          for (let n = 0; n < 3; n++)
            if (over(g + ((n + 0.8) / 3) * 0.36))
              emit('clink', null, { x: (g ? 1 : -1) * (1 - n), y: 0.9, z: 0.5, dir: [0, 0.3, 1], r: 0.3 });
      if (a === 'disarmed') {
        LOST.forEach((s, i) => {
          if (over(s)) {
            const x = sides[i] * 1.2;
            emit('clink', null, { x, y: 2.2, z: 0.2, dir: [sides[i], 0.2, 1], r: 0.7 });
            emit('chips', null, { x, y: 2.2, z: 0.2, n: 6, colors: ['brass', 'steel'] });
          }
        });
      }
      if (a === 'surrender' && over(0.14)) emit('clink', 'head', { at: [0, 0.5, 1.6], dir: [0, 0, 1], r: 0.35 });
      if (k === 'die') {
        [0.08, 0.17, 0.26].forEach(
          (s, i) =>
            over(s) &&
            emit('sparks', 'head', {
              at: [
                [1.4, 0.6, 0.5],
                [-1.4, -0.4, 0.5],
                [0, 1.3, 0.6],
              ][i],
              n: 14,
              speed: 5,
            }),
        );
        if (over(BURST))
          emit('blast', null, { x: 0, y: 3.8, z: 0, r: 1.7, colors: ['red', 'blue', 'yellow', 'steel'] });
      }
    });
  frame.pose(frame.S);
  return {
    pose: frame.pose,
    tick,
    punch([x, , z], power = 1) {
      G.hx.v += 2.6 * z * power;
      G.hz.v -= 2.6 * x * power;
      G.v.v += 5 * power;
    },
  };
}
