// How Charger moves. Two hops ahead, one aside, always, and every landing dead square. After the hop aside he has to
// show his better side.
// aim() turns a state into plain numbers; apply() turns numbers and springs into joints. One hop is one function of
// 0..1, so the column squashes, throws, pulls the foot up, stamps it down and squashes again in the walk, in the attack
// and in the helping alike.
import * as T from 'three';
import { ease, clamp01, mix } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { makeFrame } from '../../kit/acting/frame.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { ANKLE, FOOT, PLATES, REST, SEAT, STUMP } from './model.js';
const { exp, floor } = Math,
  H = PI / 2,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  FIVE = [0, 1, 2, 3, 4];
export const CARD = {
  name: 'Charger',
  line: 'The noblest knight on the board: two hops ahead, one aside, always, and then he has to show his better side.',
  weapon:
    'Stamps you flat with one round steel foot: two hops ahead, then a great leap aside, hanging in the air under his crest.',
  tool: 'While he poses, two brass lugs shine on the collar of his foot. Hit both, and he jumps out of his boot.',
  helps: 'Leads the little ones round the slime: only his squares are safe, and he waits on each one.',
  size: [1.6, 3.4, 26],
};
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'Two ahead, one aside': [
    ['notice', 0.8],
    ['wind', 1.3],
    ['strike', 2.9],
    ['recover', 6],
  ],
  Parade: act('parade', 3.2),
  Walk: [['idle', 3.6, { move: 1 }]],
  Fidget: [['idle', 8.4, { calm: true }]],
  Laugh: [['laugh', 2]],
  Gasp: [['gasp', 0.9]],
  Panic: [['panic', 1.6]],
  Fume: [['fume', 1.1]],
  Punched: [['ouch', 0.6, { hit: 1 }]],
  Dizzy: [['stun', 2.2, { hit: 1 }]],
  Disarmed: act('disarmed', 6.4),
  Surrender: act('surrender', 5),
  Helps: [...act('helps', 4.8), ...act('helps', 4.8)],
  'Knocked out': [['die', 2.1]],
};
const GO = 2.0,
  HOP = 0.6,
  WALK = 2.2,
  ASIDE = 0.8,
  LUGS = [0.1, 0.5],
  BURST = 0.36,
  SIDE = 2.7,
  YARD = 3.3,
  SHY = 2,
  FOLD = [2.8, 1.72, 1.52, 1.34, 1.16];
// Strike: hops [from, to, z0, z1, x0, x1, height]. The last is the great one: up, a long proud moment in the air, and
// down.
const OFF = 0.26,
  ON = 0.76,
  LEAP = [0.54, 1],
  UPTO = [0.64, 0.72, 0.885, 0.925];

export function makeActing(me) {
  const J = me.joints,
    live = (me.live = { dizzy: 0 }),
    G = {
      L: spring(24, 0.2, 0.25, 0.4),
      px: spring(15, 0.14, 0.2, 0.2),
      pz: spring(15, 0.14, 0.2, 0.2),
      bx: spring(17, 0.2, 0.25, 0.2),
      c: PLATES.map((_, i) => spring(19 - i * 1.4, 0.13, 0.4, 0.5)),
    };
  const fresh = () => ({
    gx: 0,
    gz: 0,
    fy: 0,
    hop: 0,
    fp: 0,
    fr: 0,
    L: REST,
    px: 0,
    pz: 0,
    bx: 0.1,
    by: 0,
    bz: 0,
    ...Object.fromEntries(FIVE.map((i) => ['c' + i, PLATES[i][3]])),
    shake: 0,
    dizzy: 0,
    lug0: -1,
    lug1: -1,
    off: -1,
    burst: -1,
    sx: 0,
    sy: 0,
    sz: 0,
    air: 0,
    gy: 0,
    help: 0,
    w0: 0,
    ux: 0,
    uy: 0,
    uz: 0,
    ur: 0,
    ua: 0,
  });
  const NAMES = ['foot', 'post', 'mast', 'body', 'lug0', 'lug1', ...FIVE.map((i) => 'crest' + i)];
  let P;
  const crest = (f) => FIVE.forEach((i) => (P['c' + i] = f(i, P['c' + i])));
  const fan = (k) => crest((i, c) => mix(c, 0.62 - i * 0.62, k)),
    droop = (k) => crest((i, c) => mix(c, -1.35 - 0.05 * i, k)),
    ripple = (u, k = 0.4) =>
      // a hand nobody has goes through his hair
      crest((i, c) => c + k * beat(u, i * 0.12, i * 0.12 + 0.14, i * 0.12 + 0.16, i * 0.12 + 0.42));
  // One hop, u = 0..1. Returns how much of the way is done; the foot moves only while it is off the floor.
  const hop = (u, high = 0.8) => {
    if (u <= 0 || u >= 1) return u >= 1 ? 1 : 0;
    const w = clamp01((u - OFF) / (ON - OFF)),
      up = 4 * w * (1 - w);
    P.hop = high * up;
    P.air = w > 0 && w < 1 ? 1 : 0;
    P.L +=
      -0.62 * beat(u, 0, 0.14, 0.17, 0.25) +
      0.7 * beat(u, 0.18, 0.26, 0.3, 0.42) -
      0.5 * beat(u, 0.34, 0.5, 0.54, 0.68) +
      0.55 * beat(u, 0.6, 0.72, 0.74, 0.8) -
      0.68 * beat(u, 0.76, 0.84, 0.86, 1);
    P.fp += 0.16 * beat(u, 0.26, 0.38, 0.44, 0.58) - 0.12 * beat(u, 0.5, 0.62, 0.66, 0.75);
    P.px += 0.12 * beat(u, 0.04, 0.24, 0.3, 0.5) - 0.1 * beat(u, 0.55, 0.7, 0.76, 0.98);
    P.bx += 0.08 * beat(u, 0.74, 0.82, 0.86, 1);
    return ease(w) * 0.35 + w * 0.65;
  };

  function aim({ time: t, phase: k, p, move: m, flash, mode, yaw, reduce, extra }, Q, F) {
    P = Q;
    const { calm } = P,
      f = feel(t, k, p, { extra, reduce, yaw, mode }, 13),
      a = extra.act;
    P.L += 0.06 * sin(t * 1.9) * calm;
    P.bx += 0.025 * sin(t * 1.9 - 0.8) * calm - 0.06;
    P.px = 0.018 * sin(t * 1.3) * calm;
    P.pz = 0.022 * sin(t * 0.95) * calm;
    crest((i, c) => c + 0.03 * sin(t * 1.9 - i * 0.5) * calm);
    if (m > 0) walk(t, m, F);
    if (k === 'wind') wind(t, p, F);
    else if (k === 'strike') strike(t, p, F);
    else if (k === 'recover') recover(t, p, F);
    else if (k === 'die') die(t, p, F);
    else if (k === 'act' && { parade, disarmed, surrender, helps }[a])
      ({ parade, disarmed, surrender, helps })[a](t, p, F);
    else if (k === 'notice') {
      const up = beat(p, 0.02, 0.2, 0.5, 0.75),
        bow = beat(p, 0.5, 0.72, 0.82, 1);
      P.L += 0.7 * up;
      P.bx += -0.12 * up + 0.42 * bow;
      P.px += 0.12 * bow;
      crest((i, c) => c - 0.25 * up + 0.3 * bow);
      F.mood = p < 0.4 ? 'shock' : 'smug';
      F.look = f.look;
      F.brow = up;
    } // a noble bow before he flattens you
    else if (k === 'laugh') {
      const ha = f.ha,
        fade = 1 - ease((p - 0.88) / 0.12);
      P.bx += (-0.3 * f.back + 0.06 * ha) * fade;
      P.L += (0.35 * ha - 0.2) * fade;
      P.pz += 0.05 * sin(t * 4) * fade;
      crest((i, c) => c + (0.28 * ha * (1 - 0.1 * i) - 0.1) * fade);
      F.mood = f.mood;
      F.up = 0.3 * f.back;
    } else if (k === 'gasp') {
      const up = beat(p, 0, 0.1, 0.62, 1);
      P.L += 1.15 * up;
      P.bx -= 0.16 * up;
      fan(up * 0.9);
      P.pz += 0.03 * sin(t * 40) * up;
      F.mood = 'shock';
      F.brow = up;
      F.look = f.look;
    } else if (k === 'panic') {
      const s = p * 3,
        i = floor(s);
      hop(s - i, 0.4);
      P.by = 0.8 * sin(s * PI);
      P.pz += 0.1 * sin(t * 17);
      crest((i, c) => c + 0.5 * sin(t * 21 - i * 1.25));
      F.mood = f.mood;
      F.look = f.look;
      F.brow = 1;
    } else if (k === 'fume') {
      const up = f.hop / 0.26,
        down = max(0, f.squash * 5.5);
      P.hop = 0.3 * up;
      P.air = up > 0.02 ? 1 : 0;
      P.L += 0.4 * up - 0.45 * down;
      P.bx += 0.12;
      crest((i, c) => c + 0.35 * up * (1 - 0.35 * i));
      F.mood = f.mood;
      F.brow = -0.8;
    } else if (k === 'ouch') {
      const e = extra.from || 0,
        hit = beat(p, -0.02, 0.09, 0.2, 0.55),
        swing = p > 0.4 ? exp(-(p - 0.4) * 6) * sin((p - 0.4) * 14) : 0;
      P.px = (-0.34 * hit + 0.14 * swing) * cos(e);
      P.pz = (0.34 * hit - 0.14 * swing) * sin(e);
      P.bx -= 0.16 * hit * cos(e);
      P.L -= 0.4 * hit;
      crest((i, c) => c + 0.8 * hit * cos(e) - 0.3 * swing);
      F.mood = p < 0.75 ? 'stun' : 'angry';
    } else if (k === 'stun') {
      const w = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.15)),
        u = t * 4.6;
      P.px = 0.24 * cos(u) * w;
      P.pz = -0.24 * sin(u) * w;
      P.bx -= 0.2 * cos(u - 0.9) * w;
      P.bz = 0.2 * sin(u - 0.9) * w;
      P.L += (-0.25 + 0.2 * sin(u * 2)) * w;
      droop(0.55 * w);
      crest((i, c) => c + 0.22 * sin(u * 1.5 - i) * w);
      P.dizzy = w;
      F.mood = p < 0.28 ? 'stun' : 'dazed';
      F.look = sin(u) * w;
      F.up = cos(u) * w;
    } else if (k === 'sleep') {
      P.L -= 0.6;
      P.bx += 0.2 + 0.05 * sin(t * 1.4);
      droop(0.7);
      F.mood = 'sleepy';
    } else if (k === 'held' || k === 'thrown') {
      P.air = 1;
      P.fp = 0.3 * sin(t * 9);
      P.fr = 0.3 * cos(t * 9);
      P.L += 0.8 + 0.2 * sin(t * 11);
      fan(0.7);
      F.mood = f.mood;
    } else if (k === 'idle' && extra.calm && !m) fidget(t, F);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
  }
  // Two ahead, one aside, two ahead, one aside back. The game moves him evenly; the foot stands still on its square and
  // he catches up in the air.
  function walk(t, m, F) {
    const v = frame?.go ?? m * WALK,
      s = t / HOP,
      i = floor(s),
      u = s - i,
      n = ((i % 6) + 6) % 6,
      L = 1.5 * v * HOP,
      d0 = [0, 1, 2, 2, 3, 4],
      ahead = n % 3 < 2,
      up = min(1, m * 1.4),
      w = hop(u, 0.75 * up),
      x = n < 2 ? -1 : n === 2 ? mix(-1, 1, w) : n < 5 ? 1 : mix(1, -1, w);
    P.gz = (d0[n] + (ahead ? w : 0)) * L - (n + u) * v * HOP - 0.35 * L;
    P.gx = ASIDE * x * up;
    const turn = n === 2 ? w : n === 3 ? 1 - w : n === 5 ? -w : n === 0 ? -(1 - w) : 0;
    P.fy = H * turn * up;
    P.by = -0.8 * P.fy;
    crest((i, c) => c - 0.12 * up);
    P.bx -= 0.06 * up;
    F.mood = 'smug';
    F.look = -0.5 * turn;
  }

  function wind(t, p, F) {
    // One hop on the spot, like a horse that stamps. Then he draws himself back and down against the way he will go: a
    // column that leans is a column that is about to jump.
    const h = hop(p / 0.42, 0.75),
      up = beat(p, 0, 0.1, 0.2, 0.4) + 0 * h,
      load = ease((p - 0.4) / 0.28),
      hang = ease((p - 0.78) / 0.05),
      pull = load * (0.8 + 0.2 * ease((p - 0.6) / 0.4));
    P.L += 0.3 * up - 0.85 * load;
    P.bx += -0.22 * up + 0.42 * pull;
    P.px += -0.06 * up - 0.36 * pull;
    P.pz += -0.34 * pull + 0.02 * sin(t * 60) * hang * P.calm;
    P.bz += 0.2 * pull;
    crest((i, c) => mix(c, -1.0 - 0.1 * i, load));
    if (p > 0.05 && p < 0.55) ripple((p - 0.05) / 0.4, 0.45);
    P.shake = 0.5 * hang;
    F.mood = p < 0.42 ? 'smug' : hang > 0.5 ? 'manic' : 'grit';
    F.brow = -0.8 * load;
    F.glow = 0.4 * load;
  }
  function strike(t, p, F) {
    // Ahead. Ahead. And then the great one, aside: he stops at the top, spreads his crest, and lets you look at him.
    // Then he remembers.
    const a = hop(p / 0.27, 0.9),
      b = p > 0.27 ? hop((p - 0.27) / 0.27, 0.9) : 0;
    if (p < 0.08) {
      const w = 1 - ease(p / 0.06);
      P.px -= 0.36 * w;
      P.pz -= 0.34 * w;
      P.bx += 0.42 * w;
      P.bz += 0.2 * w;
      P.L -= 0.85 * (1 - ease(p / 0.05));
      crest((i, c) => mix(-1.0 - 0.1 * i, c, ease(p / 0.05)));
    }
    P.gz = GO * (a + b);
    F.mood = 'manic';
    F.brow = -1;
    F.glow = 0.4;
    if (p > LEAP[0]) {
      const [r1, top, go, land] = UPTO,
        rise = clamp01((p - r1) / (top - r1)),
        fall = clamp01((p - go) / (land - go)),
        hang = span(p, 0.7, go, 0.025),
        side = ease((p - r1) / (0.76 - r1)),
        after = max(0, p - land),
        sq = beat(p, LEAP[0], 0.6, 0.62, r1 + 0.01),
        hit = p > land ? exp(-after * 38) : 0;
      P.air = rise > 0 && fall < 1 ? 1 : 0;
      P.hop = 4.2 * (1 - (1 - rise) ** 2) * (1 - fall ** 2) + 0.12 * sin((p - top) * 70) * hang;
      P.gx = GO * side;
      P.fy = H * side;
      P.by = -1.0 * side;
      P.L +=
        -0.7 * sq +
        0.9 * beat(p, r1 - 0.01, r1 + 0.02, r1 + 0.03, 0.72) -
        0.55 * hang +
        1.15 * beat(p, go - 0.01, land - 0.008, land, land + 0.012) -
        0.75 * hit;
      fan(hang);
      P.fp = 0.1 * hang * sin((p - top) * 45);
      P.pz += 0.1 * hang * sin((p - top) * 32);
      P.bx += -0.14 * hang + 0.12 * hit;
      if (fall > 0 && fall < 1) crest((i, c) => c + 0.35);
      if (hit) crest((i, c) => c + 0.6 * hit);
      F.mood =
        p < r1 ? 'grit' : hang > 0.4 ? (p < 0.8 ? 'smug' : p < 0.85 ? 'wink' : 'shock') : p < land ? 'bellow' : 'haha';
      F.brow = hang > 0.4 ? 0.4 : -1;
      F.up = hang > 0.4 && p > 0.85 ? -1 : 0;
      F.glow = hang > 0.4 ? 0 : 0.5;
    }
  }
  function recover(t, p, F) {
    // His better side. Taller. Taller still. And then one plate falls in front of his eyes.
    const pose = ease((p - 0.03) / 0.07) * (1 - ease((p - 0.56) / 0.05)),
      f1 = beat(p, 0.2, 0.222, 0.275, 0.295),
      f2 = beat(p, 0.34, 0.362, 0.43, 0.45),
      toss = beat(p, 0.44, 0.46, 0.47, 0.51),
      huff = beat(p, 0.25, 0.27, 0.275, 0.3),
      h = [
        [0.6, 0.72],
        [0.725, 0.845],
        [0.85, 0.97],
      ].map(([a, b]) => hop((p - a) / (b - a), 0.8));
    P.gx = GO * (1 - h[0]);
    P.gz = GO * (2 - h[1] - h[2]);
    P.fy = H * (1 - h[1]);
    P.by = mix(-1.0, -0.8 * P.fy, ease((p - 0.56) / 0.1));
    P.L += 1.05 * pose;
    P.bx += -0.18 * pose + 0.2 * f1 * 0.4 - 0.3 * toss - 0.12 * huff;
    P.bz = 0.1 * pose;
    P.by += 0.25 * pose * sin(p * 14);
    if (p > 0.1 && p < 0.22) ripple((p - 0.1) / 0.12, 0.4);
    P.c0 = mix(P.c0, FOLD[0], max(f1, f2));
    P.c0 += 0.12 * f2 * sin(p * 260) * ease((p - 0.39) / 0.02);
    crest((i, c) => c - 0.5 * toss * (i ? 1 : 0.4));
    if (p > 0.5 && p < 0.58) ripple((p - 0.5) / 0.08, 0.3);
    F.mood =
      p < 0.03
        ? 'haha'
        : p < 0.2
          ? 'smug'
          : f1 > 0.4
            ? p < 0.25
              ? 'shock'
              : 'bellow'
            : p < 0.34
              ? 'wink'
              : f2 > 0.4
                ? 'angry'
                : p < 0.47
                  ? 'grit'
                  : 'smug';
    F.up = f1 > 0.4 || f2 > 0.4 ? 0.9 : 0.1;
    F.brow = f1 > 0.4 ? 1 : 0;
    F.look = 0.4 * pose * sin(p * 25);
  }
  // Second trick: four stamps on one square, a quarter turn each, and the crest beats time.
  function parade(t, p, F) {
    const s = clamp01((p - 0.06) / 0.8) * 4,
      i = min(3, floor(s)),
      u = s - i,
      w = hop(u, 0.95);
    P.fy = H * (i + (s >= 4 ? 1 : w));
    P.by = -0.5 * sin(w * PI) * (s < 4 ? 1 : 0);
    crest((n, c) => c + 0.55 * beat(u, 0.72 + n * 0.02, 0.8 + n * 0.02, 0.82 + n * 0.02, 1.02) * (s < 4 ? 1 : 0));
    fan(0.6 * beat(u, 0.26, 0.45, 0.6, 0.76) * (s < 4 ? 1 : 0));
    const end = ease((p - 0.88) / 0.04) * (1 - ease((p - 0.96) / 0.04));
    P.bx -= 0.2 * end;
    P.L += 0.3 * end;
    F.mood = p > 0.87 ? 'smug' : u > 0.74 ? 'bellow' : 'manic';
    F.brow = -0.8 * (1 - end);
    F.glow = 0.3 * beat(u, 0.7, 0.76, 0.8, 1);
  }
  // One lug: he hangs crooked in his boot and pretends that it is a pose. Two: out he pops, and has to learn to stand
  // on a stump.
  function disarmed(t, p, F) {
    const [A, B] = LUGS,
      one = p >= A,
      two = p >= B,
      h1 = one ? exp(-(p - A) * 30) * min(1, (p - A) * 70) : 0,
      tilt = one ? 0.24 * (1 - exp(-(p - A) * 40) * cos((p - A) * 90)) : 0,
      tough = span(p, 0.26, 0.44, 0.03),
      slip = beat(p, 0.4, 0.425, 0.44, 0.47),
      pose = 1 - ease(p / 0.1);
    P.lug0 = one ? (p - A) * 6.4 : -1;
    P.lug1 = two ? (p - B) * 6.4 : -1;
    P.L += 1.0 * pose;
    P.bx -= 0.12 * pose;
    P.pz = 0.9 * tilt * (two ? 0 : 1) + 0.09 * slip;
    P.bz = -0.75 * P.pz * tough;
    P.bx -= 0.2 * tough;
    P.L += 0.55 * tough - 0.4 * h1;
    if (p > 0.3 && p < 0.42) ripple((p - 0.3) / 0.12, 0.35);
    crest((i, c) => c + 0.8 * h1 - 0.25 * slip);
    F.mood = p < A ? 'smug' : p < 0.16 ? 'stun' : p < 0.25 ? 'shock' : p < 0.4 ? 'smug' : p < B ? 'chatter' : 'shock';
    F.look = -0.9 * span(p, 0.16, 0.26, 0.02);
    F.up = -0.8 * span(p, 0.16, 0.26, 0.02);
    F.brow = p < 0.26 ? 0.8 : 0;
    if (two) stump(t, (p - B) * 6.4, F);
  }
  // On the bare column, x seconds after it came out of the foot: up, down beside it, and a wobble that takes a while to
  // calm down.
  function stump(t, x, F) {
    const T1 = 0.62,
      u = clamp01(x / T1),
      y = max(0, x - T1),
      w = y > 0 ? exp(-max(0, y - 0.95) * 1.7) * exp(-y * 0.45) : 0,
      hop2 = clamp01((y - 0.85) / 0.3),
      hit2 = y > 1.15 ? exp(-(y - 1.15) * 8) : 0,
      hit = y > 0 ? exp(-y * 7) : 0,
      low = ease((y - 1.75) / 0.6);
    P.off = x;
    P.sx = SIDE * u;
    P.sz = 0.5 * u;
    P.sy = 4 * 3.2 * u * (1 - u) + ANKLE * (1 - u) + 1.7 * hop2 * (1 - hop2);
    P.L += -0.3 * beat(y, 0.62, 0.78, 0.82, 0.9) + 0.4 * sin(PI * hop2) - 0.6 * hit2;
    P.L += (u < 1 ? 0.9 * sin(PI * u) : 0) - 0.65 * hit - 0.3 * low;
    if (u < 1) fan(sin(PI * u));
    droop(0.92 * low);
    crest((i, c) => c + 0.6 * (hit + hit2));
    if (y > 0.4 && y < 1.15) fan(0.7 * span(y, 0.62, 1.15, 0.1));
    P.pz = (0.25 + 0.12 * hit2) * w * sin(y * 7.5) * min(1, y * 5);
    P.px = 0.2 * w * sin(y * 6 + 1) * min(1, y * 5);
    P.bz = -0.8 * P.pz;
    P.bx += -0.7 * P.px + 0.16 * low;
    F.mood =
      u < 1 ? 'shock' : hit > 0.3 || hit2 > 0.3 ? 'stun' : y > 0.55 && y < 0.9 ? 'smug' : w > 0.2 ? 'chatter' : 'dazed';
    F.brow = 1;
    F.look = -0.9 * low;
    F.up = -0.7 * low;
    F.glow = 0;
  }
  // His boot serves him once more: he jumps on the rim, it flips up like a coin and stands on its edge, and he crouches
  // behind it as behind a shield.
  // One look over the rim. Then the shield rolls away. He hops after it. It falls over, and there he stands.
  function surrender(t, p, F) {
    stump(t, 9, F);
    P.lug0 = P.lug1 = 9;
    const s = p * 5,
      { calm } = P,
      j = clamp01((s - 0.12) / 0.4),
      f = clamp01((s - 0.52) / 0.5),
      stood = s - 1.02,
      hid = ease((s - 0.72) / 0.22),
      peek = span(s, 2.2, 3.15, 0.14) * (1 - 0.95 * beat(s, 2.62, 2.67, 2.76, 2.84)),
      shiver = beat(s, 1.12, 1.18, 1.5, 1.6) + beat(s, 1.78, 1.84, 2.08, 2.18) + 0.8 * beat(s, 2.64, 2.68, 2.76, 2.86),
      roll = clamp01((s - 3.1) / 0.8) ** 1.7 * 1.7,
      h1 = clamp01((s - 3.3) / 0.28),
      h2 = clamp01((s - 3.64) / 0.28),
      drop = clamp01((s - 4.05) / 0.35) ** 1.8,
      down = s - 4.4,
      bare = ease((s - 4.32) / 0.3);
    P.w0 = 1;
    P.ur =
      -1.5 * PI * f +
      H * drop +
      (stood > 0 ? 0.09 * exp(-stood * 5) * sin(stood * 22) * (1 - drop) : 0) +
      (down > 0 ? 0.1 * exp(-down * 9) * abs(sin(down * 20)) : 0) * -1;
    P.ua = 2.2 * f - roll / FOOT;
    P.ux = roll + 0.03 * sin(t * 62) * shiver * calm;
    P.uz = mix(0, 0.55, f) + 1.5 * sin(PI * f) + 2.0 * sin(H * drop);
    P.uy =
      (stood > 0 ? 0.05 * exp(-stood * 5) * abs(sin(stood * 22)) * (1 - drop) : 0) +
      (f < 1
        ? FOOT * f + 8.8 * f * (1 - f)
        : FOOT * cos(H * drop) + 1.23 * sin(H * drop) + (down > 0 ? 0.16 * exp(-down * 9) * abs(sin(down * 20)) : 0));
    P.sx = SIDE * (1 - j) + 1.7 * (0.55 * ease(h1) + 0.45 * ease(h2));
    P.sz = mix(0.5, -1.5, j) - 0.45 * ease(f * 4);
    P.sy = 6 * j * (1 - j) + 0.42 * j * (1 - ease(f * 5)) + 2 * (h1 * (1 - h1) + h2 * (1 - h2));
    P.px = P.pz = P.bz = 0;
    P.by = 0.55 * bare;
    P.L =
      1.4 +
      0.7 * sin(PI * j) -
      0.4 * beat(s, 0.5, 0.58, 0.6, 0.74) -
      0.45 * hid * (1 - bare) +
      1.15 * peek +
      0.25 * (sin(PI * h1) + sin(PI * h2)) -
      0.35 * bare;
    P.bx = 0.05 + 0.52 * hid * (1 - 0.85 * peek) * (1 - bare) + 0.2 * bare;
    P.pz = 0.02 * sin((t - 0.04) * 62) * shiver * calm;
    P.shake = 0.8 * shiver;
    crest(
      (i) =>
        mix(mix(PLATES[i][3], -1.3 - 0.04 * i, hid), -0.95 - 0.08 * i, peek) +
        0.1 * sin(t * 62 - i) * shiver * calm -
        0.1 * bare,
    );
    F.look =
      0.9 * (span(s, 2.3, 2.6, 0.06) - span(s, 2.86, 3.08, 0.06)) + 0.7 * beat(s, 3.12, 3.25, 3.7, 3.9) - 0.9 * bare;
    F.up = -0.7 * beat(s, 4.05, 4.2, 4.45, 4.6);
    F.brow = 1.2;
    F.glow = 0;
    F.mood =
      s < 1.0 ? 'shock' : s < 2.2 ? 'stun' : s < 2.62 ? 'dazed' : s < 2.84 ? 'stun' : s < 4.62 ? 'shock' : 'sleepy';
  }
  // Later: round the slime, where only his plates are safe, with two little ones one plate behind him. A hop, dead
  // square; he looks back until both are over, and nods.
  // The last one dares not, on the third plate. He taps his foot, very gently, and it is across.
  const X = [0, 0, 1, 1, 0],
    Z = [0, 1, 1, 0, 0];
  function helps(t, p, F) {
    const s = clamp01(p) * 4,
      i = min(3, floor(s)),
      u = s - i,
      w = hop(u / 0.5, 0.95),
      wait = span(u, 0.5, 0.97, 0.06),
      shy = i === SHY,
      tap = shy ? clamp01((u - 0.6) / 0.12) : 0,
      nod = shy ? beat(u, 0.9, 0.93, 0.94, 0.99) : beat(u, 0.78, 0.84, 0.86, 0.94);
    P.help = s + 1e-3;
    P.gy = 0.07;
    P.gx = YARD * mix(X[i], X[i + 1], w);
    P.gz = YARD * mix(Z[i], Z[i + 1], w);
    P.fy = H * (i + w - (i === 3 ? 4 : 0));
    P.by = 1.3 * wait;
    P.bx += 0.1 * wait + 0.2 * nod;
    P.L -= 0.15 * wait;
    if (tap > 0 && tap < 1) {
      P.hop = 1.6 * tap * (1 - tap);
      P.air = 1;
      P.L += 0.4 * sin(PI * tap);
    }
    if (shy) P.L -= 0.5 * beat(u, 0.7, 0.73, 0.74, 0.82);
    crest((n, k) => k + 0.3 * nod + (shy ? 0.4 * beat(u, 0.71, 0.74, 0.75, 0.86) : 0));
    F.mood =
      shy && u > 0.52 && u < 0.6
        ? 'stun'
        : shy && u > 0.74
          ? 'chuckle'
          : wait > 0.4
            ? nod > 0.3
              ? 'chuckle'
              : 'smug'
            : 'idle';
    F.up = -0.6 * wait;
    F.brow = 0.9;
  }
  // The two sponges and their yard: s = 0..4 plates, 0 = away.
  function little(s) {
    me.yard.forEach((m) => (m.visible = s > 0));
    me.guests.forEach((m, k) => {
      m.visible = s > 0;
      const g = J['little' + k];
      if (!(s > 0)) return void (g.position.set(0, 0, 0), g.rotation.set(0, 0, 0), g.scale.set(1, 1, 1));
      const i = min(3, floor(s)),
        u = s - i,
        late = k === 1 && i === SHY,
        a0 = late ? 0.72 : 0.5 + 0.13 * k,
        w = clamp01((u - a0) / (late ? 0.2 : 0.2)),
        a = (i + 3) % 4,
        side = (k ? 1 : -1) * 0.62,
        dir = (q) => H * (q % 4),
        dx = X[i] - X[a],
        dz = Z[i] - Z[a];
      const load = late ? 0 : beat(u, a0 - 0.09, a0 - 0.03, a0 - 0.02, a0 + 0.02),
        land = u > a0 + 0.2 ? exp(-(u - a0 - 0.2) * 22) : 0,
        joy = k === 1 && late && w >= 1 ? 1 : 0,
        fear = late ? span(u, 0.5, 0.72, 0.04) : 0,
        turn = dir(a) + H * ease(w * 1.0),
        e0 = [cos(dir(a)), -sin(dir(a))],
        e1 = [cos(dir(a + 1)), -sin(dir(a + 1))];
      g.position.set(
        YARD * mix(X[a], X[i], w) + side * mix(e0[0], e1[0], w),
        0.07 +
          (late ? 11 : 4.4) * w * (1 - w) +
          (0.1 * abs(sin(s * 11 + k * 1.4)) * (1 - fear) + 0.3 * joy * abs(sin((u - 0.92) * 40))) *
            (w > 0 && w < 1 ? 0 : 1),
        YARD * mix(Z[a], Z[i], w) + side * mix(e0[1], e1[1], w),
      );
      g.position.x += 0.04 * sin(u * 150) * fear - 0.35 * fear * dx;
      g.position.z -= 0.35 * fear * dz;
      g.rotation.set(late ? 2 * PI * w : 0, turn, 0, 'YXZ');
      const sq = 0.3 * load + 0.35 * land + 0.18 * fear - 0.2 * sin(PI * w);
      g.scale.set(1 + 0.4 * sq, 1 - sq, 1 + 0.4 * sq);
    });
  }
  function die(t, p, F) {
    const q = min(p, BURST),
      jerk = [0.08, 0.17, 0.26].reduce((s, a) => s + (q > a ? exp(-(q - a) * 26) * sin((q - a) * 70) : 0), 0),
      w = ease(q / BURST);
    P.burst = p > BURST ? (p - BURST) * 2.1 : -1;
    P.L += -0.6 * abs(jerk) + 0.9 * w ** 3;
    P.pz = 0.16 * jerk;
    P.bz = -0.2 * jerk;
    crest((i, c) => c + 0.7 * jerk * (i % 2 ? 1 : -1));
    P.shake = w * w;
    F.mood = p < 0.08 ? 'stun' : p < BURST ? 'shock' : 'ko';
    F.brow = 1;
    F.glow = p > BURST ? 0 : w;
  }
  function fidget(t, F) {
    const side = now(t, 8.4, 3.0, 0.4),
      odd = now(t, 8.4, 3.4, 4.3);
    if (side >= 0) {
      // The left side? The right side. Yes, the right side.
      const a = span(side, 0.06, 0.4, 0.07),
        b = span(side, 0.5, 0.94, 0.07);
      P.by = -0.75 * a + 0.75 * b;
      P.bx -= 0.12 * (a + b);
      P.L += 0.3 * b;
      P.bz = 0.07 * (a - b);
      if (side > 0.58 && side < 0.86) ripple((side - 0.58) / 0.28, 0.45);
      F.mood = a > 0.5 ? (side > 0.3 ? 'sniff' : 'smug') : side > 0.8 ? 'wink' : 'smug';
      F.look = 0.6 * a - 0.6 * b;
    } else if (odd >= 0) {
      // The last plate does not lie right. He throws his head; now it does, and another one stands up.
      const bad = ease((odd - 0.05) / 0.05) * (1 - ease((odd - 0.42) / 0.02)),
        other = ease((odd - 0.45) / 0.03) * (1 - ease((odd - 0.8) / 0.03)),
        throw1 = beat(odd, 0.3, 0.36, 0.38, 0.46),
        nudge = beat(odd, 0.7, 0.76, 0.78, 0.84),
        eye = span(odd, 0.12, 0.3, 0.04),
        eye2 = span(odd, 0.52, 0.68, 0.04);
      P.c4 +=
        0.65 * bad -
        0.85 * abs(sin(odd * 95)) * (beat(odd, 0.11, 0.125, 0.15, 0.17) + beat(odd, 0.2, 0.215, 0.24, 0.26)) * bad;
      P.c0 += 0.3 * abs(sin(odd * 95)) * (beat(odd, 0.11, 0.125, 0.15, 0.17) + beat(odd, 0.2, 0.215, 0.24, 0.26));
      // it rattles at him, and the front one chatters along
      P.c0 += 0.75 * other;
      P.bx += 0.2 * throw1 - 0.22 * nudge;
      P.L -= 0.25 * (throw1 + nudge);
      F.up = 0.95 * (eye + eye2);
      F.look = -0.3 * eye + 0.3 * eye2;
      F.mood =
        eye > 0.4
          ? 'sniff'
          : throw1 > 0.4
            ? 'grit'
            : eye2 > 0.4
              ? 'shock'
              : nudge > 0.4
                ? 'grit'
                : odd > 0.84
                  ? 'smug'
                  : 'idle';
    }
  }

  // ---- numbers into joints
  const v = V();
  function apply(P, s) {
    const { t, calm } = P,
      sh = P.shake * calm * 0.05;
    for (const n of NAMES) J[n].scale.setScalar(1);
    J.all.position.set(P.gx, P.gy, P.gz);
    little(P.help);
    J.all.rotation.set(0, P.fy, 0);
    // The foot: flat on the floor, or its lowest point as high as the hop says.
    const { foot, post, mast, body } = J,
      off = P.off >= 0;
    if (!off) {
      const tip = FOOT * sin(min(0.5, Math.hypot(P.fp, P.fr)));
      foot.rotation.set(P.fp, 0, P.fr);
      foot.position.set(0, P.hop + (P.air ? tip * min(1, P.hop * 4) : 0), 0);
      if (!P.air) foot.rotation.set(0, 0, 0);
    } else {
      const w = exp(-P.off * 1.7) * 0.24 * min(1, P.off * 12),
        u = P.off * 10;
      foot.rotation.set(w * cos(u), 0, w * sin(u), 'YXZ');
      foot.position.set(0, FOOT * sin(w), 0);
      if (P.w0) {
        foot.rotation.set(P.ur, P.ua, 0, 'XYZ');
        foot.position.set(P.ux, P.uy, P.uz);
      }
    }
    const px = P.px + s * G.px.x + sh * 0.3 * sin(t * 83),
      pz = P.pz + s * G.pz.x + sh * 0.3 * sin(t * 71),
      L = max(1.0, min(3.0, P.L + s * G.L.x));
    if (off) {
      const lean = min(0.6, Math.hypot(px, pz));
      post.position.set(P.sx, P.sy + STUMP * cos(lean) + 0.72 * sin(lean), P.sz);
    } else post.position.set(0, foot.position.y + ANKLE, 0);
    post.rotation.set(px, 0, pz);
    mast.rotation.set(0, 0, 0);
    mast.position.set(0, max(off ? -0.28 : -0.8, min(0.72, L - 2.3)), 0);
    body.position.set(sh * sin(t * 97), SEAT + L, 0);
    body.rotation.set(P.bx + s * G.bx.x, P.by + sh * 0.4 * sin(t * 67), P.bz, 'YXZ');
    // A plate never goes through the brow, and never through the one before it.
    let before = 9;
    FIVE.forEach((i) => {
      let c = min(FOLD[i], P['c' + i] + s * G.c[i].x * (P['c' + i] > 1 ? 0.25 : 1));
      c = max(-1.5, min(c, before - (before > 1 ? 0.12 : 0.03)));
      before = c;
      J['crest' + i].rotation.set(c, 0, 0);
      const k = i ? 0 : ease((c - 1.1) / 1.2);
      J['crest' + i].position.set(0, 2.86 - 0.5 * k, PLATES[i][0] + 0.44 * k);
    }); // the front one slides over the brow, so that it reaches his eyes
    sides.forEach((x, i) => {
      J['lug' + i].position.set(x * 1.02, 1.08, 0);
      J['lug' + i].rotation.set(0, 0, 0);
    });
    if (!frame || frame.plain) return;
    pieces(P);
    live.dizzy = P.dizzy;
  }
  const THROW = {
    foot: [0, 3, -1.5],
    post: [-3, 8, 1.5],
    mast: [3.4, 10, -1],
    body: [0.4, 11, 2.4],
    lug0: [-6, 6, 3],
    lug1: [6, 7, 2],
    crest0: [-1.5, 15, 5],
    crest1: [3, 16, 3],
    crest2: [-4.5, 14, 0],
    crest3: [5, 13, -1.5],
    crest4: [-2, 17, -4],
  };
  function pieces(P) {
    sides.forEach((x, i) => {
      const n = 'lug' + i;
      if (P[n] >= 0)
        frame.loose.fly(
          n,
          frame.leaving(n, { phase: 'act', p: LUGS[i] - 1e-4, extra: { act: 'disarmed' } }, [n])[n],
          { v: i ? [2.4, 9, 4.6] : [-4.4, 8, 2.6], spin: [3, 2, 9 * x] },
          P[n],
        );
    });
    if (P.burst >= 0) {
      const f = frame.leaving('burst', { phase: 'die', p: BURST - 1e-4 }, NAMES);
      NAMES.forEach((n, i) =>
        frame.loose.fly(
          n,
          f[n],
          {
            v: THROW[n],
            spin: [4 * sin(i * 2.3 + 1), 3 * sin(i * 4.1), 6 * cos(i * 1.7)].map(
              (x) => x * (n === 'foot' ? 0.15 : n === 'body' ? 0.4 : 1),
            ),
          },
          P.burst,
        ),
      );
    }
  }

  let frame = null;
  frame = makeFrame(me, { fresh, aim, apply, names: NAMES, keep: /^(t|p|off|lug.|burst|m|help|w0|u[xyzra])$/ });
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
      v.set(J.all.position.x, J.post.position.y, J.all.position.z).sub(was).divideScalar(dt);
      was.set(J.all.position.x, J.post.position.y, J.all.position.z);
      acc
        .subVectors(v, vel)
        .divideScalar(max(dt, 1 / 60))
        .clampLength(0, 130)
        .multiplyScalar(k);
      vel.copy(v);
      if (seen++ < 2 || P.burst >= 0) acc.set(0, 0, 0);
      const c = cos(P.fy),
        n = sin(P.fy),
        az = acc.x * n + acc.z * c,
        ax = acc.x * c - acc.z * n;
      run(G.L, dt, P.L, -acc.y * 0.12);
      run(G.px, dt, P.px, -az * 0.03);
      run(G.pz, dt, P.pz, ax * 0.03);
      run(G.bx, dt, P.bx, -az * 0.03);
      G.c.forEach((g, i) => run(g, dt, P['c' + i], -az * 0.08 + acc.y * 0.03 * (i - 1.5)));
      events();
      const b = floor(((frame.S.time ?? 0) + 1.7) / 3.7);
      if (b !== winks) {
        winks = b;
        if (frame.S.phase === 'idle') me.face.blink();
      }
    }
    me.face.tick(dt);
  }
  const events = () =>
    frame.moments((k, a, over) => {
      const dust = (x, z, n = 6, r = 0.26) => emit('puff', null, { x, y: 0.05, z, n, r, speed: 1.8 }),
        stamp = (x, z, r = 1.9, cracks = false) => {
          emit('slam', null, { x, y: 0, z, r, cracks, star: cracks });
          dust(x + 1.5, z);
          dust(x - 1.5, z);
        },
        land = (p0, p1) => p0 + (p1 - p0) * ON;
      if (k === 'wind' && over(0.42 * ON)) stamp(0, 0, 1.5);
      if (k === 'strike') {
        if (over(land(0, 0.27))) stamp(0, GO);
        if (over(land(0.27, 0.54))) stamp(0, GO * 2);
        if (over(UPTO[3])) stamp(GO, GO * 2, 2.5, true);
        if (over(0.75)) emit('clink', 'body', { at: [0, 4.2, 0.6], dir: [0, 0.4, 1], r: 0.7 });
      }
      if (k === 'recover') {
        if (over(land(0.6, 0.72))) dust(0, GO * 2);
        if (over(land(0.725, 0.845))) dust(0, GO);
        if (over(land(0.85, 0.97))) dust(0, 0);
        if (over(0.222) || over(0.362)) emit('clink', 'body', { at: [0, 1.7, 1.9], dir: [0, 0, 1], r: 0.45 });
        if (over(0.275)) emit('puff', 'body', { at: [0, 0.8, 1.6], dir: [0, 1, 0.5], n: 5, r: 0.2, speed: 2.4 });
      }
      if (a === 'parade') for (let i = 0; i < 4; i++) if (over(0.06 + 0.2 * (i + ON))) stamp(0, 0, 1.8);
      if (a === 'helps') {
        [
          [0, 1],
          [1, 1],
          [1, 0],
          [0, 0],
        ].forEach(([x, z], i) => {
          if (over((i + 0.5 * ON) / 4)) emit('clink', null, { x: YARD * x, y: 0.2, z: YARD * z + 1.5, r: 0.35 });
        });
        if (over((SHY + 0.72) / 4)) {
          dust(YARD + 1.4, 0, 3, 0.18);
          dust(YARD - 1.4, 0, 3, 0.18);
        }
      }
      if (a === 'surrender') {
        if (over(0.104)) emit('clink', null, { x: 0, y: 0.6, z: -1.3, r: 0.6 });
        if (over(0.21)) dust(0, 0.7, 6);
        if (over(0.88)) {
          dust(1.5, 2.6, 8);
          emit('clink', null, { x: 1.5, y: 0.6, z: 3.4, r: 0.6 });
        }
        if (over(0.67) || over(0.74)) dust(1.0, -1.9, 3, 0.2);
      }
      if (a === 'disarmed') {
        LUGS.forEach((s, i) => {
          if (over(s)) {
            const x = sides[i] * 1.2;
            emit('clink', null, { x, y: 1.1, z: 0.3, dir: [sides[i], 0.2, 1], r: 0.7 });
            emit('chips', null, { x, y: 1.1, z: 0.3, n: 6, colors: ['brass', 'steel'] });
          }
        });
        if (over(LUGS[1] + 0.097)) dust(SIDE, 0.5, 8);
      }
      if (k === 'die') {
        [0.08, 0.17, 0.26].forEach(
          (s, i) =>
            over(s) &&
            emit('sparks', 'body', {
              at: [
                [1.4, 1.5, 0.5],
                [-1.4, 1, 0.5],
                [0, 2.7, 0.8],
              ][i],
              n: 14,
              speed: 5,
            }),
        );
        if (over(BURST))
          emit('blast', null, { x: 0, y: 3.4, z: 0, r: 1.7, colors: ['red', 'blue', 'yellow', 'brass'] });
      }
    });
  frame.pose(frame.S);
  return {
    pose: frame.pose,
    tick,
    punch([x, , z], power = 1) {
      G.px.v += 2.6 * z * power;
      G.pz.v -= 2.6 * x * power;
      G.L.v -= 4 * power;
      G.c.forEach((g, i) => (g.v += (3 + i) * power));
    },
  };
}
