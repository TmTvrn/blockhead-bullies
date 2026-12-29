// How Pounder moves. Every clip is a track of poses; a pose is a list of plain numbers (`BASE`), so any moment can be drawn alone.
// apply() reaches: legs, big arm and small arm are two-bone chains, the piston rod slides out when the big arm needs it, the crank turns with the rod.
// tick() only adds springs and asks for effects. All places in his own units, `all` space: soles on y 0, front +z, his left +x.
import { split } from '../gravitydrop/split.js';
import { makeSeam } from '../gravitydrop/seam.js';
import * as T from 'three';
import { ease, clamp01, mix } from '../../../../game/src/core/math.js';
import { weld } from '../../kit/weld.js';
import {
  HIP,
  THIGH,
  SHIN,
  ANKLE,
  WAIST,
  NECK,
  BIG,
  SMALL,
  UPPER as UPPER0,
  SLEEVE,
  FIST as FIST0,
  K,
  HEAD,
  THIN,
  OUT,
  PINION,
  GRIP,
  CRANK,
  THUMB,
  PEG,
  MITT,
  BARE,
} from './model.js';
const { sin, cos, abs, max, min, exp, floor, sqrt, PI, hypot } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion(),
  UP = V(0, 1, 0);
export const CARD = {
  name: 'Pounder',
  line: 'So proud of his big arm that the little one has to do all the work.',
  weapon: 'Cranks up his piston fist, hauls it overhead and lets it fall: rings run out over the floor',
  tool: 'After the slam the fist sticks in the floor. Punch the brass latch at the elbow and the arm comes off; then the padded glove of the little one',
  helps:
    'Builds steps for small neighbours: the little hand holds the step still, the big dented fist taps it in very, very gently',
  size: [1.9, 3.0, 10.5],
  digs: ['finger tip', 'finger pin', 'finger', 'knuckle plate'],
}; // Meteor!: stuck in the hole he has made (joint `hole`)
export const SOLES = ['footL', 'footR'];
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'Meteor!': [
    ['notice', 0.5],
    ['wind', 3.3],
    ['strike', 0.5],
    ['recover', 7.1],
  ],
  'Long shot!': [
    ['notice', 0.4, { mode: 'shot' }],
    ['wind', 1.9, { mode: 'shot' }],
    ['strike', 0.42, { mode: 'shot' }],
    ['recover', 3.2, { mode: 'shot' }],
  ],
  Walk: [['idle', 2.4, { move: 1 }]],
  Fidget: [['idle', 10, { calm: true }]],
  Laugh: [['laugh', 3]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.8]],
  Punched: [['ouch', 0.55, { hit: 1 }]],
  Dizzy: [['stun', 2.6, { hit: 1 }]],
  Disarmed: act('disarmed', 6.4),
  Surrender: act('surrender', 4),
  Helps: [...act('helps', 4.6), ...act('helps', 4.6)],
  'Knocked out': [['die', 2.8]],
};
const UPPER = UPPER0 * K,
  FIST = FIST0 * K;
const TIME = {};
for (const c of Object.values(REEL)) for (const [k, s, o] of c) TIME[k + (o?.mode ?? '') + (o?.extra?.act ?? '')] = s;

// ---- one pose
export const BASE = {
  bx: 0.12,
  by: 1.84,
  bz: -0.72,
  brx: 0.12,
  bry: 0,
  brz: 0,
  crx: 0.26,
  cry: 0,
  crz: 0,
  ch: 0, // pelvis, chest on it, ch = how far the barrel sinks
  hx: 0.02,
  hy: 0,
  hz: 0, // where the face points (not on top of the chest's own)
  x0: 1.02,
  y0: 0,
  z0: -0.62,
  p0: 0,
  w0: 0.3,
  r0: 0,
  x1: -0.92,
  y1: 0,
  z1: -0.86,
  p1: 0,
  w1: -0.26,
  r1: 0, // 0 = left foot
  aw: 1,
  wx: -3.15,
  wy: 0,
  wz: 0.85,
  kx: -2.7,
  ky: 1,
  kz: 2,
  nx: -0.25,
  ny: 0,
  nz: 1,
  e: OUT[0], // big wrist in the world (over the floor by a fist) or on the chest; hinge line; piston
  fl: 1,
  fy: 0.12,
  fd: 0,
  fp: 0,
  ft: 0,
  fr: 0,
  c0: 1,
  c1: 1,
  c2: 1,
  c3: 1,
  th: 0, // fist level with the floor, turned; fingers shut; thumb up
  sx: 1.85,
  sy: 0.2,
  sz: 0.62,
  mx: -0.55,
  my: 0,
  mz: -0.85,
  gp: 0.2,
  gy: 0,
  gr: 0,
  gc: 0.9, // little palm on the chest; hinge line; hand turned; mitt shut
  su: 0,
  ux: 0,
  uy: 0,
  uz: 0,
  so: 0,
  ox: -1.1,
  oy: 1.4,
  oz: 0,
  sf: 0,
  qx: 0,
  qy: 1.6,
  qz: 0,
  sk: 0,
  hs: 0,
  px: 0,
  py: 0,
  pz: 1.2, // ... in the world, on the forearm, on the fist, on the crank, on his own face
  tx: 0,
  ty: 0,
  tz: 0,
  sad: 0, // the head pulled in behind something; the mouth turned down
  mood: 'idle',
  look: 0,
  up: 0,
  brow: 0,
  glow: 0,
  shake: 0,
  dizzy: 0,
  ca: 0,
  d: 0,
  dx: -2.6,
  dy: 0,
  dz: 1,
  da: 0,
  db: 0,
  dc: 0,
  vx: -0.35,
  vy: -1,
  vz: 0.1, // ca: the crank hangs down, out of the way of his face; d: the forearm is off and lies there (da.. turned); v: where the stump points
  g: 0,
  lx: 0,
  ly: 0,
  lz: 0,
  la: 0,
  lb: 0,
  lc: 0,
  dg: 0,
  bench: 0,
  peg: 0,
  jx: 0,
  jy: 0,
  jz: 0,
  ja: 0,
  br: -1,
  spin: 0,
  sp: 0, // g: the glove is off; bench; how deep the peg is; where the bench is carried (j..); seconds since the burst
};
const NUM = Object.keys(BASE).filter((k) => typeof BASE[k] === 'number'),
  KEYS = Object.keys(BASE),
  SOFT = NUM.filter((k) => !['d', 'g', 'bench', 'br'].includes(k)); // SOFT: all that may lie between two keys
const EASE = {
  io: ease,
  in: (u) => u * u,
  in3: (u) => u * u * u,
  out: (u) => 1 - (1 - u) ** 2,
  lin: (u) => u,
  back: (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2,
  tug: (u) => EASE.back(ease(u)),
  hold: () => 0,
  boing: (u) => 1 - cos(u * PI * 3.5) * exp(-u * 4.5) * (1 - u),
};
// Keys: [second, what changes, how]. What a key does not say stays as it was.
function track(...keys) {
  let was = { ...BASE };
  return keys.map(([t, o, e = 'io', flag = '']) => {
    was = { ...was, ...o };
    return { t, p: was, e: EASE[e], flag };
  });
}
const X0 = { x: 'x0', y: 'y0', z: 'z0', p: 'p0', w: 'w0', r: 'r0' },
  X1 = { x: 'x1', y: 'y1', z: 'z1', p: 'p1', w: 'w1', r: 'r1' }; // the numbers of a foot
const stride = (a, b, F) =>
  a[F.y] < 0.01 && b[F.y] < 0.01 ? hypot(b[F.x] - a[F.x], b[F.z] - a[F.z]) + 0.4 * abs(b[F.w] - a[F.w]) : 0;
const fill = (P, a) => {
  for (let i = 0; i < KEYS.length; i++) P[KEYS[i]] = a[KEYS[i]];
  P.off = 0;
  P.s = undefined;
  return P;
};
function play(P, l, t) {
  // into P
  let i = 0;
  while (i < l.length - 1 && t >= l[i + 1].t) i++;
  const A = l[i],
    B = l[Math.min(i + 1, l.length - 1)],
    a = A.p,
    b = B.p;
  fill(P, a);
  if (A === B) return P;
  const u = clamp01((t - A.t) / (B.t - A.t)),
    k = B.e(u);
  P.mood = b.mood;
  for (let i = 0; i < SOFT.length; i++) {
    const n = SOFT[i],
      x = a[n],
      y = b[n];
    if (x !== y) P[n] = x + (y - x) * k;
  }
  P.sad = b.sad;
  // Whoever has to be somewhere else picks up his foot, one after the other; the same for the fist.
  const near0 = stride(a, b, X0),
    near1 = stride(a, b, X1),
    both = near0 > 0.02 && near1 > 0.02 && B.flag !== 'jump';
  for (let f = 0; f < 2; f++) {
    const go = f ? near1 : near0,
      F = f ? X1 : X0;
    if (go > 0.02) {
      const s = both ? clamp01(u * 2.1 - f * 1.05) : clamp01(u * 1.15 - 0.08),
        g = ease(s);
      P[F.x] = mix(a[F.x], b[F.x], g);
      P[F.z] = mix(a[F.z], b[F.z], g);
      P[F.w] = mix(a[F.w], b[F.w], g);
      P[F.y] = (0.12 + min(0.4, go * 0.25)) * sin(PI * s);
      P[F.p] = 0.25 * sin(2 * PI * s);
    }
    // Taking off or landing on the way somewhere: up at once, down at the last moment, so that no sole scrapes.
    if (a[F.y] < 0.01 !== b[F.y] < 0.01 && hypot(b[F.x] - a[F.x], b[F.z] - a[F.z]) > 0.04)
      P[F.y] += 0.12 * min(1, u * 20, (1 - u) * 20);
  }
  if (a.aw > 0.99 && b.aw > 0.99 && abs(a.wy) < 0.01 && abs(b.wy) < 0.01 && B.flag !== 'drag') {
    const m = hypot(b.wx - a.wx, b.wz - a.wz);
    if (m > 0.02) P.wy = min(0.7, 0.12 + m * 0.3) * sqrt(max(0, sin(PI * k)));
  }
  return P;
}
const bump = (t, a, b, c = b, d = b + (b - a)) =>
  t < a || t > d ? 0 : t < b ? ease((t - a) / (b - a)) : t <= c ? 1 : 1 - ease((t - c) / (d - c));
const during = (t, a, b, f = 0.08) => ease((t - a) / f) * ease((b - t) / f); // fades in and out: no shaking may start or stop in one picture
const hit = (t, at, fall) => (t < at ? 0 : exp(-(t - at) / fall));

// ---- the clips
const ONHIP = {
  sx: BASE.sx,
  sy: BASE.sy,
  sz: BASE.sz,
  mx: BASE.mx,
  mz: BASE.mz,
  my: 0,
  gp: 0.2,
  gy: 0,
  gr: 0,
  su: 0,
  so: 0,
  sf: 0,
  sk: 0,
  hs: 0,
  gc: 0.9,
};
const FLEX = { aw: 0, kx: -4.1, ky: 3.3, kz: 0.75, nx: 0, ny: 0, nz: -1, fl: 0, ft: 1.35 };
const AIM = { aw: 0, kx: -1.8, ky: -0.4, kz: 2.83, nx: -1, ny: 0.15, nz: -0.19, fl: 0, ft: 0.3 };
const HIDE = {
  by: 0.7,
  bz: -0.9,
  brx: -0.05,
  bry: 0.5,
  crx: 0.3,
  cry: 1.01,
  crz: 0.55,
  x0: 0.62,
  z0: 0.8,
  w0: 0.12,
  x1: -0.62,
  z1: 0.8,
  w1: -0.12,
  tx: -1.03,
  ty: -0.1,
  tz: -0.5,
  hx: 0.8,
  hy: 0.3,
  hz: 0.05,
  hs: 1,
  px: 0.7,
  py: 1.8,
  pz: -0.1,
  gp: 0.9,
  dg: 0.3,
  mx: 0.87,
  my: 0.48,
  mz: -1,
  vx: 1,
  vy: -0.2,
  vz: 0,
  shake: 1,
  mood: 'shock',
  sad: 0,
  brow: 1,
  look: 0,
  up: 0,
};
const PEEK = {
  px: 0.55,
  py: 1.66,
  pz: 0.1,
  gp: 0.6,
  ty: 0.75,
  tx: -1.0,
  hx: 0.12,
  hz: 0.12,
  crz: 0.4,
  shake: 0.12,
  look: 0.6,
  up: 0,
};
const TOP = 1.25; // of the peg before the first tap
const CLICK = [3.26, 3.64, 4.02],
  THUMP = 5.24,
  OVER = 6.3; // when the rod clicks, when the fist comes down beside him, when it has pulled him over
// The big wind-up. thin: the glove is gone, bare fingers slip off the crank once; then he hooks them in and turns with all of himself.
const WIND = (thin) => {
  const press = [1.27, 1.44, 1.61],
    pop = [1.35, 1.52, 1.71];
  return track(
    [0, { by: 1.95, crx: -0.06, brx: 0.02, sx: 1.5, sy: 1.5, sz: 2.4, mx: -0.8, mz: -0.6, mood: 'smug' }],
    // Look at it! The biggest arm in the world; the little one presents it.
    // He goes down to it, gets his hip under it and leans away; the fist comes up last, too far, and sags. One proud look, and down.
    [
      0.18,
      { by: 1.36, bx: -0.12, brz: 0.1, crz: 0.14, crx: 0.32, hy: -0.2, hz: 0.1, look: -0.6, up: -0.4, mood: 'grit' },
      'out',
    ],
    [0.34, { by: 1.72, bx: -0.38, brz: -0.1, crz: 0.02, crx: 0.12, e: 0.4, shake: 0.4 }],
    [
      0.66,
      {
        ...FLEX,
        ky: 3.5,
        by: 1.92,
        bx: -0.12,
        brz: -0.13,
        crz: -0.05,
        crx: -0.1,
        cry: 0.18,
        e: OUT[0],
        shake: 0,
        hy: -0.35,
        hz: 0.12,
        look: -0.8,
        up: 0.5,
        mood: 'manic',
        sx: 0.95,
        sy: 1.1,
        sz: 2.55,
        gp: -0.6,
        gc: 0.1,
        mx: -0.6,
        my: 0.5,
        mz: -0.6,
      },
    ],
    [0.77, { ky: 3.05, by: 1.78, crz: 0.05 }],
    [
      0.93,
      {
        ky: 3.45,
        kx: -3.95,
        by: 1.88,
        bx: 0.1,
        brz: -0.02,
        crz: 0.1,
        ft: 1.75,
        hy: 0.1,
        hz: 0.2,
        look: 0,
        up: 0,
        mood: 'smug',
      },
    ],
    // The little hand cranks, the forearm grows in clicks.
    [
      1.18,
      {
        ...AIM,
        by: 1.85,
        bx: 0.15,
        brz: 0.04,
        crz: 0.1,
        crx: 0.12,
        brx: 0.02,
        cry: -0.25,
        hy: -0.12,
        hx: 0.0,
        hz: 0.12,
        look: -0.8,
        up: -0.2,
        sk: 1,
        gp: 0.3,
        gc: 1,
        mx: -0.37,
        my: -0.4,
        mz: -0.9,
        mood: 'grit',
        brow: -0.5,
      },
    ],
    ...[0, 1, 2].flatMap((i) => {
      const n = thin && i > 0 ? i - 1 : i,
        last = i > 1;
      if (thin && i === 1)
        return [
          [press[1], { by: 1.76, crz: 0.18 }],
          [
            pop[1],
            {
              sk: 0,
              sx: 2.3,
              sy: 2.7,
              sz: 2.2,
              dg: 0,
              by: 1.98,
              crz: -0.1,
              brz: -0.06,
              hx: -0.12,
              mood: 'shock',
              brow: 1,
            },
            'out',
          ],
        ];
      return [
        [
          press[i],
          {
            sk: 1,
            e: 0.2 + 0.3 * n,
            by: last ? 1.6 : 1.78,
            crz: last ? 0.24 : 0.16,
            brz: thin && last ? 0.12 : 0.04,
            mood: 'grit',
            brow: -0.6,
          },
        ],
        [
          pop[i],
          {
            e: last ? 1.25 : 0.5 + 0.3 * n,
            by: last ? 2.04 : 1.95,
            crz: last ? -0.06 : 0.04,
            brz: thin && last ? -0.1 : 0.02,
            kx: -1.84 - 0.07 * i,
            ky: -0.4 + 0.12 * i,
            kz: 2.9 + 0.32 * i,
            hx: 0.02 - 0.06 * i,
            glow: 0.16 * (i + 1),
            mood: last ? 'manic' : 'grit',
          },
          'back',
        ],
      ];
    }),
    // It lies there. Hips down, hips up; the sleeve follows, the rod comes out, and the fist leaves the floor last. Then it goes over the top and takes him along.
    [
      1.92,
      {
        sk: 0,
        su: 0,
        sx: 0.4,
        sy: 0.6,
        sz: 2.3,
        by: 1.2,
        bz: -0.6,
        brz: 0.02,
        crx: 0.45,
        cry: -0.1,
        aw: 1,
        wx: -2.9,
        wy: 0,
        wz: 2.3,
        fl: 1,
        e: 0.9,
        hy: 0.05,
        hx: 0.05,
        look: -0.4,
        up: -0.4,
        mood: 'angry',
        gc: 0.9,
      },
      'in',
    ],
    [2.1, { by: 1.95, bz: -0.95, brx: -0.16, crx: 0.08, e: 1.3, shake: 0.5, sx: 1.6, sy: 1.0, sz: 2.0 }],
    [
      2.29,
      {
        by: 1.62,
        brx: -0.2,
        crx: 0.05,
        crz: 0.06,
        wy: 1.7,
        wz: 2.5,
        wx: -3.0,
        fl: 0.6,
        hx: -0.05,
        up: 0,
        look: -0.6,
        shake: 1.2,
        mood: 'grit',
      },
      'out',
    ],
    [
      2.5,
      {
        by: 2.0,
        bx: 0,
        bz: -0.72,
        crx: -0.12,
        brx: -0.1,
        cry: 0,
        fl: 0,
        wx: -3.1,
        wy: 5.3,
        wz: 0.2,
        nx: -1,
        ny: 0,
        nz: 0.1,
        e: 1.2,
        shake: 0,
        hx: -0.2,
        hy: 0.22,
        look: 0,
        up: 0.7,
        mood: 'bellow',
        sx: 1.9,
        sy: 3.4,
        sz: 1.4,
        x0: 0.75,
        w0: 0.2,
      },
      'in',
    ],
    // The fist sinks behind his head, he stands on one heel, paddles once with all he has, nearly falls, and tips forward.
    [
      2.71,
      {
        bz: -0.98,
        brx: -0.45,
        crx: -0.2,
        brz: 0.05,
        wy: 4.2,
        wz: -2.5,
        wx: -3.0,
        hx: -0.02,
        look: 0,
        up: 0.3,
        mood: 'shock',
        brow: 1,
        sx: 2.6,
        sy: 2.3,
        sz: 1.6,
        mx: 0.2,
        mz: -1,
        x1: -0.7,
        y1: 1.05,
        z1: 0.95,
        p1: -0.65,
        shake: 0.4,
        gc: 0.1,
        p0: -0.16,
      },
      'out',
    ],
    [
      3.05,
      {
        brx: -0.78,
        crx: -0.26,
        wy: 2.8,
        wz: -3.1,
        bz: -1.25,
        y1: 1.9,
        z1: 1.35,
        p1: -1.0,
        p0: -0.4,
        hx: 0.05,
        shake: 1,
      },
    ],
    [
      3.3,
      {
        bz: -0.75,
        brx: -0.34,
        crx: -0.15,
        by: 2.05,
        wy: 4.6,
        wz: -1.9,
        p0: 0,
        y1: 1.2,
        z1: 0.9,
        p1: -0.6,
        hx: -0.1,
        mood: 'manic',
        brow: 0,
      },
      'in',
    ],
  );
};
const HOLE = 3.36,
  FX = -1.8; // where the meteor comes down
const C = {
  notice: track(
    [0, {}],
    [0.16, { by: 1.45, crx: 0.42, hx: -0.12, mood: 'shock', brow: 0.6, sx: 2.2, sy: 0.7, sz: 1.2 }, 'out'],
    [
      0.36,
      {
        by: 1.95,
        crx: -0.06,
        brx: 0.02,
        hx: -0.05,
        mood: 'smug',
        brow: -0.4,
        sx: 1.5,
        sy: 1.5,
        sz: 2.4,
        mx: -0.8,
        mz: -0.6,
      },
      'back',
    ],
    [0.5, {}],
  ),
  wind: WIND(false),
  windthin: WIND(true),
  strike: track(
    [
      0,
      {
        bz: -0.75,
        by: 2.05,
        bx: 0,
        brx: -0.34,
        crx: -0.15,
        brz: 0.05,
        wx: -3.0,
        wy: 4.6,
        wz: -1.9,
        nx: -1,
        ny: 0,
        nz: 0.1,
        fl: 0,
        e: 1.2,
        x0: 0.75,
        w0: 0.2,
        x1: -0.7,
        y1: 1.2,
        z1: 0.9,
        p1: -0.6,
        ft: 0.3,
        gc: 0.1,
        sx: 2.6,
        sy: 2.3,
        sz: 1.6,
        mx: 0.2,
        mz: -1,
        mood: 'bellow',
        glow: 0.8,
        hx: -0.1,
        hy: 0.22,
        brow: -1,
      },
    ],
    [
      0.13,
      {
        by: 2.55,
        bz: -0.3,
        brx: 0.0,
        crx: 0.05,
        ft: 0,
        wy: 5.8,
        wz: 1.0,
        wx: -2.8,
        y0: 0.45,
        p0: 0.5,
        y1: 0.7,
        z1: -0.4,
        p1: 0.6,
        hx: -0.02,
      },
      'in',
    ],
    [
      0.24,
      {
        by: 2.3,
        bz: 0.35,
        brx: 0.36,
        crx: 0.32,
        cry: 0.18,
        wy: -0.45,
        wz: 3.5,
        wx: FX,
        fl: 1,
        fy: 0,
        e: 0.75,
        y0: 0.75,
        z0: -0.7,
        p0: 0.8,
        y1: 0.8,
        z1: -0.8,
        p1: 0.8,
        hx: -0.12,
        hy: 0.1,
        sx: 2.9,
        sy: 2.9,
        sz: 0.5,
        gc: 0.9,
        mood: 'rage',
      },
      'in3',
    ],
    [
      0.38,
      {
        by: 1.5,
        bz: 0.4,
        ch: 0.12,
        y0: 0,
        z0: 0.2,
        p0: 0,
        x0: 1.35,
        y1: 0,
        z1: -0.1,
        p1: 0,
        x1: -0.75,
        e: 0.45,
        hx: -0.2,
        sx: 2.2,
        sy: 0.8,
        sz: 1.6,
      },
      'in',
    ],
    [0.5, { by: 1.62, ch: 0 }],
  ),
  recover: track(
    [
      0,
      {
        by: 1.62,
        bz: 0.4,
        brx: 0.36,
        crx: 0.32,
        cry: 0.18,
        wx: FX,
        wy: -0.45,
        wz: 3.5,
        nx: -1,
        nz: 0.1,
        fy: 0,
        e: 0.45,
        x0: 1.35,
        z0: 0.2,
        w0: 0.2,
        x1: -0.75,
        z1: -0.1,
        hx: -0.18,
        hy: 0.1,
        sx: 2.2,
        sy: 0.8,
        sz: 1.6,
        mx: -0.6,
        mz: -0.8,
        mood: 'rage',
        glow: 0.6,
      },
    ],
    [0.4, { by: 1.8, brx: 0.22, crx: 0.25, hx: -0.05, mood: 'smug', glow: 0, ...ONHIP }, 'back'],
    [0.85, { hz: 0.12 }],
    // Now go. It does not come along.
    [1.02, { by: 1.5, bz: 0.4, hz: 0 }],
    [1.16, { by: 1.95, bz: -0.1, brx: -0.2, crx: -0.05, cry: 0, mood: 'stun', e: 0.6 }, 'back'],
    [1.4, { hx: 0.3, hy: -0.35, look: -0.4, up: -0.8, mood: 'shock', brow: 0.8 }],
    [1.62, {}],
    [
      1.75,
      {
        by: 1.4,
        bz: 0.4,
        brx: 0.3,
        crx: 0.35,
        cry: -0.47,
        so: 1,
        ox: -1.42,
        oy: 1.4,
        oz: 0.35,
        gc: 1,
        gp: 0.4,
        mood: 'grit',
        brow: -0.8,
      },
    ],
    [1.95, { by: 1.8, bz: -0.25, brx: -0.25, crx: -0.1, e: 0.75 }, 'tug'],
    [2.02, {}],
    // Once more, from right down at the fist, and as far as the rod goes. He hangs in it, and gives up.
    [2.2, { by: 1.42, bz: 0.62, brx: 0.5, crx: 0.45, e: 0.4, hx: 0.25, hy: -0.1, mood: 'angry' }],
    [2.26, {}],
    [
      2.5,
      { by: 1.95, bz: -1.1, brx: -0.55, crx: -0.22, cry: -0.2, e: 1.2, hx: -0.35, shake: 0.7, mood: 'rage' },
      'tug',
    ],
    [2.67, { shake: 1.2 }],
    [2.88, { by: 1.65, bz: -0.3, brx: 0.0, crx: 0.35, e: 0.9, hx: 0.4, shake: 0, mood: 'dazed', brow: 0.6 }],
    // Both feet against it, left and right of the rod. He curls up and kicks himself off, three times; the rod comes out, click by click, till he hangs there flat in the air.
    [
      3.04,
      {
        x1: FX - 1.5,
        y1: 0.95,
        z1: 2.3,
        p1: -1.3,
        w1: -0.1,
        by: 1.7,
        bz: 0.7,
        bx: FX * 0.45,
        brx: -0.1,
        crx: 0.1,
        hx: 0,
        mood: 'grit',
        brow: -0.8,
      },
      'in',
    ],
    [
      3.26,
      {
        x0: FX + 1.5,
        y0: 0.95,
        z0: 2.3,
        p0: -1.35,
        w0: 0.1,
        by: 1.5,
        bx: FX + 0.9,
        bz: 1.05,
        brx: -0.5,
        crx: 0.1,
        cry: 0,
        bry: 0.25,
        hx: -0.35,
        hy: 0.12,
        e: 0.5,
        so: 0,
        sx: 2.9,
        sy: 2.4,
        sz: 1.2,
        mx: 0,
        mz: -1,
        gc: 0.2,
        shake: 0.2,
      },
      'back',
    ],
    ...[0, 1, 2].flatMap((i) => [
      [
        CLICK[i] + 0.12,
        {
          by: 1.5,
          bx: FX + 0.9,
          bz: 1.3 - 0.1 * i,
          brx: -0.4 - 0.1 * i,
          crx: 0.45,
          bry: 0.2,
          hx: 0.2,
          sx: 2.2,
          sy: 1.5,
          sz: 1.9,
          shake: 0.5,
          mood: 'grit',
        },
      ],
      [
        CLICK[i] + 0.3,
        {
          e: 0.8 + 0.28 * i,
          by: 1.45 - 0.08 * i,
          bx: FX + 0.9 + 0.25 * i,
          bz: 0.7 - 0.28 * i,
          brx: -0.8 - 0.25 * i,
          crx: -0.05 - 0.05 * i,
          bry: 0.32 + 0.14 * i,
          hx: -0.5 - 0.22 * i,
          sx: 2.9,
          sy: 2.9 + 0.4 * i,
          sz: 0.6 - 0.4 * i,
          shake: 0.4 + 0.25 * i,
          mood: i > 0 ? 'rage' : 'grit',
        },
        'tug',
      ],
      [CLICK[i] + 0.38, {}],
    ]),
    [4.46, { shake: 0.5, mood: 'dazed', look: 0.6, hy: 0.45, up: 0.2, brow: 0.9 }],
    [4.62, {}],
    // Pop. The rubber band.
    [
      4.68,
      {
        fl: 0,
        wy: 0.6,
        wz: 2.6,
        mood: 'shock',
        y0: 0.9,
        y1: 0.9,
        p0: -1.0,
        p1: -1.0,
        x0: 0.4,
        x1: -2.4,
        bx: FX * 0.35,
        bz: 0.0,
        by: 1.6,
        so: 0,
        su: 0,
        shake: 0,
        sx: 2.4,
        sy: 3.0,
        sz: 1.2,
        hy: 0,
        look: 0,
        e: 0.9,
      },
      'in',
    ],
    [
      4.9,
      {
        bx: 0,
        by: 0.95,
        bz: -1.6,
        brx: -1.15,
        bry: 0.1,
        crx: -0.15,
        cry: 0,
        e: OUT[0],
        aw: 0,
        kx: -2.9,
        ky: 0.0,
        kz: 2.2,
        nx: -0.4,
        ny: -0.8,
        nz: 0.45,
        x0: 1.2,
        y0: 1.7,
        z0: 0.0,
        p0: -1.5,
        w0: 0.5,
        x1: -0.9,
        y1: 1.8,
        z1: 0.0,
        p1: -1.4,
        w1: -0.5,
        hx: -0.75,
        sx: 2.6,
        sy: 3.4,
        sz: 0.4,
        gc: 0,
        mood: 'stun',
      },
      'in',
    ],
    // He lies. The arm still stands. Then that comes down too, beside him, and the jolt goes through all of him.
    [5.02, { by: 0.72, ch: 0.14, kz: 1.95, y0: 1.2, z0: 0.15, y1: 1.2, z1: 0.15, hx: -0.5 }, 'out'],
    [5.07, { ch: 0 }],
    [THUMP, { aw: 1, wx: -3.7, wy: 0, wz: -1.5, fl: 1, fy: 0.1, nx: -1, ny: 0, nz: 0.2, mood: 'stun' }, 'in3'],
    [5.42, { mood: 'dazed', sad: 1, dizzy: 1 }],
    [5.8, { hx: -0.35, hz: 0.15 }],
    // Back once, legs forward, and the heavy fist goes ahead and pulls him over onto his feet: soles, hips, head.
    [
      5.98,
      {
        bz: -1.8,
        brx: -1.45,
        crx: -0.05,
        y0: 2.1,
        z0: -0.7,
        p0: -1.9,
        y1: 2.2,
        z1: -0.7,
        p1: -1.8,
        hx: -0.75,
        hz: 0,
        dizzy: 0,
        sad: 0,
        mood: 'grit',
        sx: 2.4,
        sy: 1.6,
        sz: 1.0,
      },
    ],
    [
      6.18,
      {
        wy: 1.3,
        wz: 0.2,
        wx: -3.4,
        bz: -1.5,
        brx: -0.95,
        by: 0.85,
        y0: 1.0,
        z0: 0.3,
        p0: -0.9,
        y1: 1.1,
        z1: 0.2,
        p1: -0.9,
      },
      'in',
    ],
    [
      OVER,
      {
        wy: 0,
        wz: 1.5,
        wx: -3.2,
        bz: -1.3,
        brx: -0.42,
        crx: 0.12,
        by: 0.98,
        bry: 0,
        y0: 0,
        z0: -0.1,
        p0: 0,
        x0: 1.1,
        y1: 0,
        z1: -0.2,
        p1: 0,
        x1: -1.0,
        w0: 0.4,
        w1: -0.4,
        hx: -0.2,
      },
      'lin',
    ],
    [
      6.6,
      {
        by: 1.5,
        bz: -1.0,
        brx: 0.1,
        crx: 0.35,
        hx: 0.42,
        sx: 0.5,
        sy: 0.9,
        sz: 1.75,
        gp: 0.3,
        mx: -0.55,
        my: 0,
        mz: -0.85,
        gc: 0.2,
        look: 0.1,
        up: -0.7,
        mood: 'sniff',
      },
    ],
    [6.68, { sx: 1.0, hx: 0.25 }],
    [6.76, { sx: 0.4 }],
    [6.84, { sx: 0.9, hx: 0.1 }],
    [7.1, { ...BASE, mood: 'smug' }, 'io', 'drag'],
  ),

  // The long shot: the little one aims him like a cannon and slaps the sleeve. The fist flies, and he is on the other end of it.
  noticeshot: track(
    [0, {}],
    [0.2, { by: 1.5, hx: 0.1, hy: 0.2, mood: 'grit', crx: 0.35 }, 'out'],
    [0.4, { by: 1.75, crx: 0.1, mood: 'smug', hy: 0 }],
  ),
  windshot: track(
    [0, { by: 1.75, crx: 0.1, mood: 'smug' }],
    [
      0.4,
      {
        by: 1.55,
        bx: 0.25,
        bz: -0.6,
        crx: 0.12,
        brx: 0.02,
        cry: -0.55,
        aw: 1,
        wx: -2.75,
        wy: 0.6,
        wz: 2.6,
        nx: -0.25,
        ny: 1,
        nz: 0,
        fl: 0,
        fp: 0,
        ft: 1.32,
        su: 1,
        ux: -1.07,
        uy: 1.9,
        uz: 2.57,
        gc: 0.1,
        gp: -0.4,
        mx: -0.37,
        my: -0.4,
        mz: -0.9,
        hy: -0.12,
        hz: -0.22,
        hx: 0.12,
        ca: 1,
        look: -0.2,
        mood: 'wink',
      },
    ],
    [0.65, { wy: 1.2, uy: 2.3, hx: 0.02, hz: -0.25 }],
    [0.9, { wy: 0.5, uy: 1.75, hx: 0.1 }],
    [1.1, { wy: 0.9, uy: 2.05, hx: 0.06 }],
    [1.3, { mood: 'manic', glow: 0.5, bz: -0.85, wz: 2.4, by: 1.45, shake: 0.4, su: 0.3, sx: 2.9, sy: 2.6, sz: 1.9 }],
    [1.6, { su: 0, sx: 3.0, sy: 3.7, sz: 0.7, shake: 0.7, gc: 0 }],
    [1.8, { sy: 3.9, sz: 0.5 }],
    [1.9, { su: 1, ux: -1.07, uy: 2.05, uz: 2.4, sy: 2.6, sz: 2.5, crz: -0.08 }, 'in3'],
  ),
  strikeshot: track(
    [
      0,
      {
        ca: 1,
        by: 1.45,
        bx: 0.25,
        bz: -0.85,
        crx: 0.12,
        brx: 0.02,
        cry: -0.55,
        wx: -2.75,
        wy: 0.9,
        wz: 2.4,
        nx: -0.25,
        ny: 1,
        nz: 0,
        ft: 1.32,
        fl: 0,
        su: 1,
        ux: -1.07,
        uy: 2.05,
        uz: 2.4,
        crz: -0.08,
        mx: -0.37,
        my: -0.4,
        mz: -0.9,
        hx: 0.08,
        hz: -0.3,
        mood: 'bellow',
        glow: 0.8,
      },
    ],
    [
      0.09,
      { ca: 0, e: OUT[1], wz: 4.5, bz: -0.8, brx: 0.1, crz: 0, hz: 0, su: 0, cry: -0.2, sx: 2.8, sy: 1.4, sz: 1.4 },
      'out',
    ],
    [
      0.2,
      {
        wz: 5.2,
        wy: 1.5,
        by: 2.55,
        bz: 0.8,
        cry: 0,
        brx: 0.75,
        crx: 0.25,
        y0: 0.9,
        z0: -1.2,
        p0: 1.1,
        y1: 1.0,
        z1: -1.3,
        p1: 1.2,
        hx: -0.05,
        mood: 'shock',
        brow: 1,
        sx: 3.0,
        sy: 1.2,
        sz: -1.6,
        mx: 0.8,
        mz: -0.4,
      },
      'lin',
    ],
    [
      0.42,
      {
        nx: -1,
        ny: 0,
        ft: 0,
        e: 0.5,
        wx: -2.0,
        wz: 5.0,
        wy: 0,
        fl: 1,
        fy: 0,
        by: 2.5,
        bz: 1.5,
        brx: 1.0,
        crx: 0.25,
        y0: 1.5,
        z0: -0.2,
        p0: 1.4,
        y1: 1.7,
        z1: -0.4,
        p1: 1.5,
        hx: -0.1,
      },
      'in',
    ],
  ),
  recovershot: track(
    [
      0,
      {
        wx: -2.0,
        wz: 5.0,
        wy: 0,
        fl: 1,
        fy: 0,
        nx: -1,
        nz: 0,
        e: 0.5,
        by: 2.5,
        bz: 1.5,
        bx: 0.25,
        brx: 1.0,
        crx: 0.25,
        y0: 1.5,
        z0: -0.2,
        p0: 1.4,
        y1: 1.7,
        z1: -0.4,
        p1: 1.5,
        hx: -0.1,
        sx: 3.0,
        sy: 1.2,
        sz: -1.6,
        mx: 0.8,
        mz: -0.4,
        mood: 'shock',
        brow: 1,
      },
    ],
    [
      0.24,
      {
        e: OUT[0],
        bz: 2.9,
        by: 1.5,
        brx: 0.55,
        crx: 0.35,
        y0: 0.5,
        z0: 2.4,
        p0: 0.7,
        y1: 0.6,
        z1: 2.1,
        p1: 0.8,
        mood: 'stun',
        sx: 2.2,
        sy: 2.4,
        sz: 1.6,
        mx: -0.6,
        mz: -0.7,
      },
      'in',
    ],
    [0.36, { by: 1.15, bz: 3.1, ch: 0.12, y0: 0, z0: 3.3, p0: 0, y1: 0, z1: 3.0, p1: 0, hx: 0.2 }, 'out'],
    [0.7, { ch: 0, by: 1.5, mood: 'dazed', sad: 1, dizzy: 1 }],
    [1.0, { sad: 0, brx: 0.15, crx: 0.25, by: 1.68, dizzy: 0, hx: 0, mood: 'chuckle', ...ONHIP }],
    [1.25, { bz: 3.0, mood: 'smug' }],
    // Home. The body goes first, the rod comes out, the fist scrapes after and stops with a bump. In between: has anybody seen that?
    [
      1.52,
      {
        aw: 1,
        by: 1.5,
        bz: 1.55,
        bx: 0.3,
        brx: -0.28,
        crx: 0.02,
        brz: -0.1,
        z0: 2.1,
        z1: 1.8,
        e: 0.7,
        hx: 0.12,
        mood: 'grit',
        brow: -0.6,
      },
    ],
    [1.6, { bz: 1.4 }],
    [1.78, { wz: 3.7, wx: -2.4, bz: 1.9, by: 1.72, brx: 0.12, brz: 0.05, crx: 0.25, e: OUT[0], hx: 0 }, 'in', 'drag'],
    [1.92, { hy: 0.75, hz: -0.08, look: 0.9, crx: 0.2, mood: 'shock', brow: 0.6 }, 'out'],
    [2.1, { look: 1 }],
    [2.2, { hy: -0.1, look: -0.6 }],
    [
      2.44,
      {
        by: 1.42,
        bz: 0.15,
        bx: -0.1,
        brx: -0.34,
        crx: 0.0,
        brz: 0.12,
        z0: 0.6,
        z1: 0.35,
        e: 0.8,
        hy: 0,
        hz: 0,
        look: 0,
        hx: 0.12,
        mood: 'grit',
        brow: -0.8,
      },
    ],
    [2.62, { wz: 2.2, wx: -2.8, bz: 0.5, by: 1.75, brx: 0.14, brz: -0.04, crx: 0.25, e: OUT[0], hx: 0 }, 'in', 'drag'],
    [
      2.82,
      {
        by: 1.5,
        bz: -1.0,
        bx: 0.3,
        brx: -0.25,
        crx: 0.05,
        brz: -0.08,
        x0: BASE.x0,
        z0: BASE.z0,
        w0: BASE.w0,
        x1: BASE.x1,
        z1: BASE.z1,
        w1: BASE.w1,
      },
    ],
    [2.97, { wz: BASE.wz, wx: BASE.wx, bz: -0.55, brx: 0.18, brz: 0.03, crx: 0.3, mood: 'smug' }, 'in', 'drag'],
    [3.2, { ...BASE, mood: 'smug' }],
  ),

  // Polishes a knuckle, breathes on it, admires himself. Later: arm-wrestling at home.
  fidget: track(
    [0, {}],
    [0.5, {}],
    [
      1.0,
      {
        by: 1.55,
        bx: 0.2,
        crx: 0.2,
        cry: -0.7,
        wx: -2.28,
        wy: 0.0,
        wz: 2.28,
        nx: -1,
        ny: 0,
        nz: 0.1,
        fl: 0,
        ft: 0.4,
        hy: -0.3,
        hx: 0.26,
        look: -0.4,
        up: -0.6,
        sf: 1,
        qx: -1.62,
        qy: 1.24,
        qz: 0.27,
        gp: 0.9,
        gc: 0.1,
        mx: -0.6,
        my: 0.6,
        mz: -0.5,
        mood: 'grit',
      },
    ],
    [1.95, { mood: 'grit' }],
    [2.2, { sf: 0, sx: 1.3, sy: 1.2, sz: 2.2, hx: 0.1, bz: -0.9, crx: -0.02, mood: 'yawn', up: -0.3 }],
    [2.42, { crx: 0.36, bz: -0.55, hx: 0.36, hy: -0.4, mood: 'shock' }, 'back'],
    [2.8, {}],
    [2.95, { sf: 1, crx: 0.2, hx: 0.26, mood: 'chuckle' }],
    [3.18, {}],
    [3.36, { sf: 0, by: 1.36, bx: -0.12, brz: 0.1, crz: 0.12, hz: 0.1, mood: 'grit' }],
    [3.5, { by: 1.66, bx: -0.34, brz: -0.08, crz: 0, e: 0.4, shake: 0.4 }],
    [
      3.86,
      {
        ...ONHIP,
        by: 1.9,
        bx: -0.05,
        brz: -0.13,
        crx: -0.08,
        crz: -0.02,
        cry: 0.1,
        wx: -4.1,
        wy: 3.1,
        wz: 1.7,
        nx: -0.8,
        nz: -0.6,
        ft: 1.2,
        e: OUT[0],
        shake: 0,
        hx: -0.12,
        hy: -0.35,
        hz: 0.18,
        look: -0.6,
        up: 0.4,
        mood: 'smug',
      },
    ],
    [3.98, { wy: 2.65, by: 1.76, crz: 0.08 }],
    [4.1, { wy: 2.9, by: 1.85, bx: 0.15, brz: -0.04, crz: 0.1 }],
    [4.28, { hz: -0.1, ft: 1.6 }],
    [4.5, { hz: 0.22, mood: 'wink' }],
    [4.62, {}],
    [5.0, { ...BASE, mood: 'smug' }],
    [5.4, { mood: 'idle' }],
    // Left against right.
    [
      5.9,
      {
        by: 1.5,
        bx: 0.1,
        crx: 0.22,
        cry: -0.59,
        wx: -2.5,
        wy: 0.0,
        wz: 2.46,
        nx: -1,
        ny: -0.2,
        nz: 0,
        fl: 0,
        ft: 0,
        sf: 1,
        qx: -1.84,
        qy: 0.91,
        qz: 0,
        gp: 0.5,
        gc: 0.7,
        mx: -0.2,
        my: 0.3,
        mz: -0.9,
        hx: 0.12,
        hy: -0.05,
        mood: 'grit',
        brow: -0.8,
        look: -0.3,
        up: -0.5,
      },
    ],
    [6.35, { wx: -2.8, crz: 0.08, shake: 0.5, brz: -0.04 }],
    [6.9, { wx: -1.85, nz: 0.4, brz: -0.08, crz: -0.1, look: 0.5, mood: 'manic', shake: 0.8 }],
    [7.1, { wx: -1.7 }],
    // The little one cheats.
    [
      7.36,
      {
        sf: 0,
        so: 1,
        ox: -1.4,
        oy: 1.06,
        oz: 0.37,
        gc: 0.3,
        shake: 0,
        mood: 'shock',
        brow: 0.8,
        c0: 0.6,
        c1: 0.5,
        c2: 0.6,
        c3: 0.5,
        th: 0.6,
      },
    ],
    [8.0, { mood: 'haha', brow: 0.3, wx: -2.7, wy: 0.35, crz: 0.05, brz: 0, hx: -0.15, up: 0, look: 0 }],
    [8.14, { so: 0, sx: 1.2, sy: 1.5, sz: 2.4 }],
    [
      8.28,
      {
        sx: 2.2,
        sy: 2.4,
        sz: 1.6,
        wx: -3.1,
        wy: 0,
        wz: 1.0,
        fl: 1,
        nx: -0.25,
        nz: 1,
        c0: 1,
        c1: 1,
        c2: 1,
        c3: 1,
        th: 0,
        crz: 0.05,
        by: 1.5,
        mood: 'stun',
      },
      'in',
    ],
    [
      8.6,
      {
        by: 1.75,
        sx: 2.5,
        sy: 4.4,
        sz: 0.6,
        mx: 0,
        mz: -1,
        gc: 1,
        gp: 0,
        hy: 0.5,
        hx: -0.15,
        hz: -0.1,
        look: 0.8,
        up: 0.8,
        mood: 'shock',
      },
      'back',
    ],
    [9.1, { hy: -0.4, hx: 0.25, look: -0.6, up: -0.6, mood: 'dazed' }],
    [9.45, { hy: 0.1, hx: 0, look: 0, up: 0, mood: 'smug' }],
    [10, { ...BASE }],
  ),

  laugh: track(
    [0, {}],
    [
      0.25,
      {
        by: 1.8,
        brx: -0.05,
        crx: -0.1,
        hx: -0.28,
        aw: 0,
        kx: -1.9,
        ky: 0.35,
        kz: 3.0,
        nx: -0.1,
        ny: 1,
        nz: 0.2,
        ft: PI,
        fl: 0,
        mood: 'haha',
        sx: 2.3,
        sy: 1.6,
        sz: 1.2,
      },
    ],
    ...[0, 1, 2].flatMap((i) => [
      [0.4 + i * 0.36, { kx: -1.4, ky: 0.05, kz: 2.05, crx: -0.02, ch: 0.05, mood: 'haha' }, 'in3'],
      [0.48 + i * 0.36, {}],
      [0.64 + i * 0.36, { kx: -2.0, ky: 0.35, kz: 3.05, crx: -0.18, ch: 0, hx: -0.32 }, 'out'],
    ]),
    // One more, a really good one.
    [1.52, { kx: -2.7, ky: 1.0, kz: 3.3, crx: -0.28, by: 1.9, mood: 'manic', x0: 1.02 }],
    [1.62, { kx: -1.4, ky: 0.05, kz: 2.05 }, 'in3'],
    [
      1.76,
      {
        by: 1.35,
        bz: -1.15,
        brx: -0.22,
        crx: 0.42,
        ch: 0.16,
        hx: 0.12,
        mood: 'shock',
        brow: 1,
        up: 0.5,
        y0: 0.35,
        p0: -0.4,
        sx: 2.6,
        sy: 2.7,
        sz: 0.8,
        gc: 0,
      },
      'out',
    ],
    [2.0, { y0: 0, p0: 0, z0: -0.62, by: 1.4 }, 'in'],
    [
      2.2,
      {
        ch: 0.13,
        mood: 'shock',
        aw: 1,
        wx: -3.15,
        wy: 0.4,
        wz: 0.85,
        fl: 1,
        ft: 0,
        nx: -0.25,
        ny: 0,
        nz: 1,
        sx: 0.35,
        sy: 0.85,
        sz: 1.75,
        gp: 0.3,
      },
    ],
    [2.32, { wy: 0, ch: 0.1 }, 'in'],
    [2.75, { mood: 'dazed', ch: 0 }],
    [3, { ...BASE, mood: 'chuckle' }],
  ),
  gasp: track(
    [0, {}],
    [
      0.14,
      {
        by: 1.95,
        brx: -0.12,
        crx: -0.05,
        hx: -0.12,
        mood: 'shock',
        brow: 1,
        sx: 2.5,
        sy: 3.0,
        sz: 1.2,
        gc: 0,
        y0: 0.3,
        y1: 0.3,
        p0: 0.3,
        p1: 0.3,
      },
      'back',
    ],
    [0.26, { by: 1.6, y0: 0, y1: 0, p0: 0, p1: 0 }, 'in'],
    [0.42, { hs: 1, px: 0.3, py: -0.55, pz: 1.25, gp: 0, gc: 0.3, hx: 0, hz: 0.1, mx: -0.2, mz: -1 }],
    [0.8, { crx: 0.05 }],
  ),
  ouch: track(
    [
      0,
      {
        by: 1.6,
        brx: -0.4,
        crx: -0.25,
        hx: -0.4,
        hz: 0.2,
        mood: 'stun',
        sx: 2.7,
        sy: 2.4,
        sz: 1.6,
        mz: -1,
        mx: 0,
        gc: 0,
        bz: -0.95,
        y0: 0.5,
        z0: -0.1,
        p0: -0.5,
        e: 0.45,
      },
    ],
    [0.2, { brx: -0.3, hz: -0.16, hx: -0.15 }, 'out'],
    [0.36, { y0: 0, z0: -0.62, p0: 0, brx: 0.1, crx: 0.35, hz: 0.05, hx: 0.12, mood: 'stun' }, 'in'],
    [0.42, {}],
    [0.55, { ...BASE, mood: 'angry' }],
  ),
  // The fist carries him, his legs do not.
  stun: track(
    [
      0,
      {
        by: 1.6,
        brx: -0.35,
        crx: -0.2,
        hx: -0.35,
        mood: 'stun',
        sx: 2.6,
        sy: 2.6,
        sz: 1.4,
        gc: 0,
        y0: 0.5,
        z0: -0.1,
        p0: -0.5,
      },
    ],
    [
      0.3,
      {
        by: 1.52,
        bx: -0.2,
        bz: -0.35,
        brx: 0.3,
        crx: 0.35,
        crz: 0.14,
        y0: 0,
        z0: -0.62,
        p0: 0,
        x0: 1.3,
        mood: 'dazed',
        sad: 1,
        brow: 1,
        dizzy: 1,
        hx: 0.12,
        hz: 0.2,
      },
      'in',
    ],
    [2.15, {}],
    [2.6, { ...BASE, mood: 'grit', dizzy: 0 }],
  ),

  disarmed: track(
    [0, { d: 0, by: 1.6, crx: 0.3, hy: -0.3, mood: 'stun', brz: 0.05 }],
    [0.12, { mood: 'shock' }],
    [0.13, { d: 1, dx: -2.95, dy: 0.5, dz: -0.2, da: PI, db: 0.1, dc: 0 }],
    // Two tons lighter on one side: over he goes to the other.
    [
      0.42,
      {
        brz: -0.55,
        crz: -0.35,
        bx: 0.7,
        by: 1.75,
        y1: 0.95,
        x1: -1.0,
        r1: -0.5,
        mood: 'shock',
        brow: 1,
        vx: -1,
        vy: 0.5,
        vz: 0.3,
        sx: 2.7,
        sy: 3.7,
        sz: 0.9,
        gc: 0,
        hz: -0.2,
        dx: -3.1,
        da: PI * 0.75,
        db: -0.25,
        dc: 0,
        dz: -0.35,
      },
    ],
    [0.72, { sy: 4.1, brz: -0.78, bx: 1.05, y1: 1.4, x1: -0.9, dx: -3.3, da: PI / 2, db: -0.55, dz: -0.5 }, 'out'],
    [
      0.95,
      {
        sad: 0,
        brz: -1.25,
        crz: -0.1,
        bx: 1.75,
        by: 0.98,
        y1: 1.6,
        x1: 0.2,
        y0: 0.5,
        x0: 1.5,
        z0: 0.2,
        r0: -0.3,
        hz: -0.8,
        sx: 1.6,
        sy: 3.4,
        sz: 1.2,
        mood: 'ko',
      },
      'in',
    ],
    [1.05, { ch: 0.1 }, 'out'],
    [1.4, { ch: 0, dizzy: 1, mood: 'dazed', sad: 1 }],
    // Up again. Something is missing.
    // The little hand goes to the floor and presses, one foot comes down, then the hips, then the other foot and the head.
    [1.56, { dizzy: 0, su: 1, ux: 4.2, uy: 0.5, uz: 3.0, gp: 0.2, gc: 0.1, mood: 'grit', hz: -0.6 }],
    [1.76, { brz: -0.98, bx: 1.5, by: 1.05, y0: 0, r0: 0, x0: 1.55, z0: 0.0, y1: 1.1, x1: -0.3, shake: 0.4 }],
    [
      1.98,
      { brz: -0.5, bx: 0.9, by: 1.35, crz: -0.15, y1: 0.4, x1: -0.8, z1: -0.5, r1: -0.2, vx: -0.6, vy: -0.1, vz: 1 },
    ],
    [
      2.14,
      {
        brz: -0.08,
        crz: 0,
        bx: 0.35,
        by: 1.5,
        brx: 0.12,
        crx: 0.32,
        y1: 0,
        x1: -0.85,
        z1: -0.75,
        r1: 0,
        shake: 0,
        hz: -0.25,
        hx: 0.3,
        su: 0,
        sx: 2.3,
        sy: 0.9,
        sz: 1.3,
      },
    ],
    [
      2.28,
      { x0: 1.2, z0: -0.6, hz: 0, hx: 0.05, hy: 0.1, ...ONHIP, vx: -0.4, vy: -1, vz: 0.5, crx: 0.2, mood: 'dazed' },
    ],
    [
      2.44,
      {
        hy: -0.75,
        hx: 0.12,
        look: -0.8,
        up: -0.3,
        vx: -1,
        vy: 0.15,
        vz: 0.8,
        mood: 'shock',
        sad: 0,
        by: 1.7,
        crx: 0.05,
      },
      'back',
    ],
    [2.92, {}],
    // Then with the other one! Here!
    [
      3.1,
      {
        hy: 0,
        hx: 0,
        look: 0,
        up: 0,
        vx: -0.7,
        vy: -0.8,
        vz: -0.3,
        mood: 'angry',
        brow: -1,
        by: 1.35,
        crx: 0.22,
        cry: 0.25,
        sx: 1.7,
        sy: 2.0,
        sz: 2.1,
        mx: -0.5,
        my: 0.1,
        mz: -0.8,
        gc: 1,
        gp: 0,
        x0: 0.95,
        z0: -0.1,
      },
      'back',
    ],
    [3.3, { by: 1.6 }],
    [3.38, { cry: -0.3, sx: 0.7, sy: 2.0, sz: 3.6, mood: 'rage' }, 'in'],
    [3.55, { cry: 0.25, sx: 1.7, sz: 2.1 }],
    [3.66, { cry: -0.3, sx: 0.9, sy: 2.4, sz: 3.6 }, 'in'],
    [3.86, { cry: 0.2, sx: 1.8, sy: 2.2, sz: 2.2, mood: 'manic' }],
    // And that was the glove.
    [4.0, { sx: 1.9, sy: 2.4, sz: 2.4 }],
    [4.01, { g: 1, lx: 2.6, ly: 3.4, lz: 1.8, la: 0, lb: 0, lc: 0, mood: 'stun' }],
    [4.12, { sx: 2.9, sy: 2.8, sz: 1.2, crz: -0.12, hy: 0.3, dg: 0.0 }, 'out'],
    [
      4.6,
      {
        sx: 1.0,
        sy: 1.75,
        sz: 3.0,
        crz: 0,
        cry: -0.15,
        hy: 0.12,
        hx: 0.12,
        look: 0.2,
        up: -0.4,
        mood: 'shock',
        brow: 1,
        by: 1.5,
      },
    ],
    [5.4, {}],
    [
      5.75,
      {
        by: 1.25,
        crx: 0.35,
        hx: 0.05,
        hy: 0,
        look: 0,
        up: 0.2,
        mood: 'shock',
        sx: 0.9,
        sy: 1.0,
        sz: 1.9,
        dg: 0.8,
        vx: -0.3,
        vy: -1,
        vz: 0.4,
      },
    ],
    [6.4, { mood: 'sleepy', sad: 1, brow: 1, crx: 0.42, hx: 0.12 }],
  ),
  // Behind the one big thing he still has: he turns the red shoulder to the front, pulls the head in behind it and lays the stump and the thin arm over the gap.
  surrender: track(
    [0, { ...LOST(), by: 1.25, crx: 0.35, mood: 'sleepy', sad: 1, brow: 1, sx: 0.9, sy: 1.0, sz: 1.9, dg: 0.8 }],
    [0.36, { ...HIDE }, 'out', 'jump'],
    [1.12, {}], // Is it over? One eye over the edge.
    [1.38, { ...PEEK }],
    [1.55, { look: -0.7 }],
    [1.76, { look: 0.5 }],
    [1.9, { ...HIDE }, 'out'],
    [2.25, { shake: 0.4 }],
    // Again, slower and less of him. Then he takes it down, one thing after the other: the stump, a stop, the thin arm, the shoulders. That is his face.
    [
      2.72,
      {
        ...PEEK,
        px: 0.62,
        py: 1.72,
        pz: 0.0,
        ty: 0.24,
        tx: -1.02,
        crz: 0.47,
        hx: 0.36,
        hz: 0.09,
        look: 0.2,
        shake: 0.12,
      },
    ],
    [2.9, { look: -0.3, sad: 1 }],
    [3.08, { vx: -0.25, vy: -1, vz: 0.45, shake: 0 }],
    [3.18, {}],
    [3.4, { hs: 0, sx: 0.75, sy: 0.5, sz: 2.2, ty: 0.3, tx: -0.6, tz: -0.25, hx: 0.2, cry: 0.6, look: 0, up: 0.2 }],
    [
      3.58,
      {
        by: 0.62,
        bry: 0.05,
        cry: 0.1,
        crz: 0,
        tx: 0,
        ty: 0,
        tz: 0,
        hy: 0,
        hz: 0.1,
        hx: 0.12,
        up: 0.5,
        mood: 'sleepy',
        sad: 1,
      },
    ],
    [4, { hx: 0.08 }],
  ),
  helps: track(
    [0, { ...WORK(), mood: 'shock' }],
    ...[
      [0.7, 1.0, 0.16],
      [1.45, 1.75, 0.32],
      [2.1, 2.4, 0.48],
    ].flatMap(([up, down, deep], i) => [
      [
        up,
        { wy: TOP - deep + 0.16 + 0.5 - 0.1 * i, shake: 0.1, mood: 'shock', brow: 0.2, crx: 0.24, hz: 0.1, up: -0.6 },
      ],
      [up + 0.16, {}],
      [down - 0.04, { wy: TOP - deep + 0.16, shake: 0, crx: 0.3, hz: 0, up: -0.9 }, 'in'],
      [down + 0.05, { peg: deep, wy: TOP - deep }, 'out'],
      [down + 0.26, { mood: i > 1 ? 'haha' : 'chuckle', brow: 0.5 }],
    ]),
    // Well done, both of us.
    // Well done, both of us. While the big one is still proud the little one has taken the step away behind him, and comes back with the next.
    [2.8, { fl: 0, wy: 1.6, wx: -3.3, wz: 3.0, ft: 0.8, th: 0.7, mood: 'haha' }, 'in'],
    [
      3.04,
      {
        wy: 1.95,
        wx: -3.3,
        wz: 3.45,
        ft: 2.1,
        cry: -0.2,
        by: 1.8,
        bx: 0.05,
        hx: -0.02,
        hy: 0.25,
        look: 0.5,
        up: 0.2,
        mood: 'haha',
        brow: 0.4,
        th: 1,
        crx: 0.1,
      },
      'back',
    ],
    [3.3, { mood: 'wink', cry: 0.35, hy: 0 }],
    [3.44, {}],
    [3.45, { peg: 0 }],
    [3.7, { cry: 0.3, hy: 0.3, look: 0.6 }],
    [3.84, { ft: 0.8, wy: 1.9, wz: 3.1, cry: 0.1 }, 'in'],
    [4.05, { ...WORK(), wy: TOP + 0.9, wx: -3.3, th: 0.5, hy: 0, look: 0, mood: 'chuckle' }],
    [4.3, { ...WORK(), wy: TOP + 0.4 }],
    [4.6, { ...WORK(), mood: 'shock' }],
  ),
  die: track(
    [0, { by: 1.6, brx: -0.3, crx: -0.2, mood: 'stun', hx: -0.3, sx: 2.6, sy: 2.6, sz: 1.2, gc: 0, shake: 0.6 }],
    [0.25, { by: 1.75, brx: 0, crx: 0.1, hx: 0, mood: 'shock', brow: 1, glow: 0.5, shake: 1 }],
    [0.6, { by: 1.95, ch: -0.12, hx: -0.15, mood: 'ko', glow: 1, shake: 2, sx: 2.7, sy: 3.2, sz: 0.9 }],
    [2.8, { mood: 'ko', glow: 0, shake: 0 }],
  ),
};
// Without the big forearm. The habit is still there, the arm is not. Same lengths, same second of the hit.
const PALM = { sx: 1.5, sy: 1.7, sz: 2.7, gp: 0.3, gc: 0.35, mx: -0.6, my: 0.2, mz: -0.7 }; // the sore hand before his mouth
const NOARM = {
  // Look at it! ... Look at what? Then with this one, of course, that was the plan.
  windbare: track(
    [0, { by: 1.95, crx: -0.06, brx: 0.02, sx: 1.5, sy: 1.5, sz: 2.4, mx: -0.8, mz: -0.6, mood: 'smug' }],
    [
      0.18,
      {
        by: 1.4,
        bx: -0.12,
        brz: 0.1,
        crz: 0.14,
        crx: 0.32,
        hy: -0.2,
        hz: 0.1,
        look: -0.4,
        mood: 'grit',
        vx: -0.6,
        vy: -1,
        vz: 0.3,
      },
      'out',
    ],
    [
      0.42,
      {
        by: 1.95,
        bx: 0.05,
        brz: -0.1,
        crz: -0.05,
        crx: -0.1,
        cry: 0.18,
        hy: 0.15,
        hz: 0.12,
        look: 0,
        up: 0,
        mood: 'manic',
        vx: -1,
        vy: 0.75,
        vz: 0.35,
        sx: 0.95,
        sy: 1.1,
        sz: 2.55,
        gp: -0.6,
        gc: 0.1,
        mx: -0.6,
        my: 0.5,
        mz: -0.6,
      },
      'back',
    ],
    [0.62, { mood: 'smug' }],
    [0.76, { hy: -0.62, hz: 0, look: -1, up: 0.3 }],
    [0.86, {}],
    [
      0.96,
      {
        by: 1.72,
        bx: 0.3,
        brz: -0.16,
        crz: 0.02,
        hx: -0.1,
        hy: -0.4,
        mood: 'shock',
        brow: 1,
        sx: 2.5,
        sy: 2.4,
        sz: 1.8,
        gc: 0,
        gp: 0.2,
        mz: -1,
      },
      'back',
    ],
    [1.22, {}],
    [1.36, { hy: 0.1, hx: 0, look: 0, up: 0, brz: 0, bx: 0.1, brow: 0.3, vx: -0.4, vy: -1, vz: -0.2 }],
    [
      1.5,
      { ...PALM, sx: 2.35, sy: 2.7, sz: 2.0, gc: 1, by: 1.9, crz: -0.04, cry: -0.12, mood: 'smug', brow: -0.5 },
      'back',
    ],
    [1.84, {}],
    // Far too big a swing for so small a hand (over.windbare draws the circles). It pulls him over backwards.
    [
      2.0,
      {
        by: 1.6,
        bz: -0.6,
        brx: 0.1,
        crx: 0.1,
        cry: 0.1,
        sx: 2.9,
        sy: 2.1,
        sz: 0.3,
        mx: 0,
        my: 0,
        mz: -1,
        mood: 'grit',
      },
    ],
    [2.45, { by: 1.95, bz: -0.75, brx: -0.12, x0: 0.75, w0: 0.2, mood: 'manic', glow: 0.4 }],
    [
      2.68,
      {
        bz: -0.98,
        brx: -0.42,
        crx: -0.2,
        brz: -0.05,
        hy: 0,
        up: 0.3,
        mood: 'shock',
        brow: 1,
        x1: -0.7,
        y1: 1.05,
        z1: 0.95,
        p1: -0.65,
        p0: -0.16,
        shake: 0.4,
        vx: -1,
        vy: 0.3,
        vz: 0.6,
      },
      'out',
    ],
    [
      3.02,
      { bz: -1.2, brx: -0.72, crx: -0.26, y1: 1.8, z1: 1.35, p1: -1, p0: -0.38, shake: 0.9, vx: -1, vy: 0.7, vz: 0.5 },
    ],
    [
      3.3,
      {
        bz: -0.75,
        brx: -0.34,
        crx: -0.15,
        by: 2.05,
        p0: 0,
        y1: 1.2,
        z1: 0.9,
        p1: -0.6,
        sx: 2.7,
        sy: 4.4,
        sz: -1.2,
        mood: 'manic',
        brow: 0,
        shake: 0,
      },
      'in',
    ],
  ),
  strikebare: track(
    [
      0,
      {
        bz: -0.75,
        by: 2.05,
        bx: 0,
        brx: -0.34,
        crx: -0.15,
        cry: 0.1,
        brz: -0.05,
        x0: 0.75,
        w0: 0.2,
        x1: -0.7,
        y1: 1.2,
        z1: 0.9,
        p1: -0.6,
        sx: 2.7,
        sy: 4.4,
        sz: -1.2,
        mx: -1,
        mz: 0,
        gc: 1,
        gp: 0.1,
        vx: -1,
        vy: 0.7,
        vz: 0.5,
        mood: 'bellow',
        glow: 0.6,
        hx: -0.1,
        brow: -1,
      },
    ],
    [
      0.13,
      {
        by: 2.5,
        bz: -0.2,
        brx: 0.05,
        crx: 0.05,
        y0: 0.5,
        p0: 0.5,
        y1: 0.7,
        z1: -0.4,
        p1: 0.6,
        sx: 2.6,
        sy: 4.6,
        sz: 1.6,
        vx: -1,
        vy: 0.2,
        vz: -0.6,
      },
      'in',
    ],
    [
      0.24,
      {
        by: 1.62,
        bz: 0.55,
        brx: 0.5,
        crx: 0.42,
        cry: -0.25,
        su: 1,
        ux: 1.35,
        uy: 0.36,
        uz: 4.35,
        y0: 0.35,
        z0: -0.5,
        p0: 0.7,
        y1: 0.45,
        z1: -0.7,
        p1: 0.8,
        hx: -0.12,
        mood: 'rage',
      },
      'in3',
    ],
    [0.36, { by: 1.4, ch: 0.08, y0: 0, z0: 0.3, p0: 0, x0: 1.25, y1: 0, z1: -0.1, p1: 0, x1: -0.75 }, 'in'],
    [0.5, { by: 1.5, ch: 0 }],
  ),
  recoverbare: track(
    [
      0,
      {
        by: 1.5,
        bz: 0.55,
        brx: 0.5,
        crx: 0.42,
        cry: -0.25,
        brz: -0.05,
        su: 1,
        ux: 1.35,
        uy: 0.36,
        uz: 4.35,
        x0: 1.25,
        z0: 0.3,
        w0: 0.2,
        x1: -0.75,
        z1: -0.1,
        hx: -0.12,
        mx: -1,
        mz: 0,
        gc: 1,
        gp: 0.1,
        vx: -1,
        vy: 0.2,
        vz: -0.6,
        mood: 'rage',
        glow: 0.4,
      },
    ],
    // Ha! ... and then it gets to him.
    [0.3, { hx: -0.3, mood: 'smug', glow: 0 }],
    [0.5, { hz: 0.1 }],
    [0.62, { hz: 0, mood: 'shock', brow: 1, up: 0, by: 1.56 }, 'back'],
    [0.8, { shake: 0.8 }],
    [
      1.08,
      {
        su: 0,
        sx: 2.6,
        sy: 2.8,
        sz: 1.9,
        gc: 0,
        by: 1.95,
        bz: -0.1,
        brx: -0.2,
        crx: -0.05,
        cry: 0,
        hx: -0.25,
        shake: 0,
        mood: 'bellow',
        vx: -1,
        vy: 0.4,
        vz: 0.5,
      },
    ],
    [1.9, { by: 1.8 }],
    // Blows on it, twice.
    [
      2.12,
      {
        ...PALM,
        by: 1.72,
        bz: -0.2,
        brx: 0,
        crx: 0.15,
        hx: 0.22,
        hy: 0.25,
        look: 0.4,
        up: -0.6,
        mood: 'dazed',
        sad: 1,
        brow: 1,
        vx: -0.4,
        vy: -1,
        vz: 0.3,
      },
    ],
    [2.4, { crx: -0.05, brx: -0.08, hx: 0.05, mood: 'yawn', sad: 0 }],
    [2.6, { crx: 0.34, hx: 0.36, mood: 'shock' }, 'back'],
    [2.9, { crx: 0.3 }],
    [3.12, { crx: -0.1, brx: -0.12, hx: 0, mood: 'yawn' }],
    [3.34, { crx: 0.4, hx: 0.4, brx: 0.04, mood: 'shock' }, 'back'],
    [3.7, { crx: 0.34 }],
    // The knees have had enough too. He sits, the hand in his lap.
    [3.86, { by: 1.75, crx: 0.1, brx: -0.1, hx: 0, hy: 0, look: 0, up: 0, mood: 'dazed', sad: 1 }],
    [
      4.1,
      {
        by: 0.62,
        bz: -0.9,
        brx: -0.12,
        crx: 0.12,
        x0: 0.75,
        y0: 0.35,
        z0: 0.95,
        p0: -0.5,
        x1: -0.7,
        y1: 0.4,
        z1: 0.95,
        p1: -0.55,
        sx: 1.9,
        sy: 2.0,
        sz: 2.3,
        mood: 'stun',
        sad: 0,
      },
      'in',
    ],
    [4.24, { by: 0.62, ch: 0.12, y0: 0, p0: 0, y1: 0, p1: 0, hx: 0.2 }, 'out'],
    [4.4, { ch: 0 }],
    [
      4.62,
      { ...PALM, sx: 1.35, sy: 1.3, sz: 2.5, crx: 0.3, hx: 0.3, hy: 0.2, look: 0.3, up: -0.7, mood: 'dazed', sad: 1 },
    ],
    [5.2, { hx: 0.24 }],
    [5.36, { hy: -0.12, hx: -0.02, look: -0.2, up: 0.2, mood: 'shock', sad: 0, brow: 0.6 }],
    [5.62, {}],
    // Has anybody seen that? Nothing happened. Feet under him, and up in one go.
    [
      5.8,
      {
        hy: 0,
        look: 0,
        up: 0,
        mood: 'grit',
        brow: -0.6,
        crx: 0.5,
        brx: 0.12,
        bz: -0.55,
        sx: 2.3,
        sy: 1.0,
        sz: 1.6,
        vx: -0.8,
        vy: -0.4,
        vz: 0.8,
      },
    ],
    [6.02, { z0: -0.1, z1: -0.25, x0: 0.98, x1: -0.88, by: 0.8, bz: -0.3 }],
    [6.32, { by: 1.95, bz: -0.65, brx: 0.02, crx: 0.02, vx: -0.7, vy: -0.7, vz: -0.4 }, 'back'],
    [6.5, { by: 1.8, sx: 2.6, sy: 1.6, sz: 1.4, gc: 0.4, mood: 'smug' }],
    [7.1, { ...BASE, mood: 'smug' }],
  ),

  // Ready, aim ... slap. Nothing. He looks down the hole. Then he goes himself.
  windshotbare: track(
    [0, { by: 1.75, crx: 0.1, mood: 'smug' }],
    [
      0.34,
      {
        by: 1.55,
        bx: 0.3,
        bz: -0.65,
        crx: 0.12,
        cry: -0.3,
        vx: 0.12,
        vy: 0.02,
        vz: 1,
        sx: 2.7,
        sy: 2.2,
        sz: 2.1,
        mx: -0.37,
        my: -0.4,
        mz: -0.9,
        gc: 0.1,
        hy: -0.2,
        hz: -0.2,
        hx: 0.08,
        look: -0.3,
        mood: 'wink',
      },
    ],
    [0.52, { vy: 0.3, by: 1.62 }],
    [0.68, { vy: -0.12, by: 1.5 }],
    [0.8, { vy: 0.1, mood: 'manic', glow: 0.4, sx: 3.0, sy: 3.7, sz: 0.9, gc: 0, shake: 0.5, by: 1.45 }],
    [0.98, { sy: 3.95, sz: 0.6, shake: 0.8 }],
    [1.06, { sx: 2.3, sy: 2.5, sz: 2.8, vx: 0.3, vy: -0.05 }, 'in'],
    [1.14, { sx: -0.3, sy: 1.0, sz: 2.2, gp: 0.5, shake: 0, crz: -0.1, mood: 'bellow', cry: -0.42 }, 'lin'],
    [1.24, { by: 1.36, crz: 0.04, brow: 1, mood: 'shock', glow: 0, vy: 0.3 }, 'out'],
    [1.34, {}],
    [1.46, { sx: 1.5, sy: 1.5, sz: 2.75, hy: -0.35 }],
    [
      1.58,
      {
        sx: 2.5,
        sy: 1.5,
        sz: 1.8,
        crz: 0,
        cry: -0.05,
        hy: -0.6,
        hx: 0.12,
        hz: -0.12,
        look: -0.9,
        up: -0.1,
        vx: 0.2,
        vy: 0.25,
        vz: 1,
        by: 1.6,
        mood: 'sniff',
        brow: 0.6,
        gp: 0,
      },
    ],
    [1.7, { hz: 0.1, sx: 2.7, sy: 1.8, sz: 1.2 }],
    [
      1.9,
      {
        by: 1.2,
        bx: 0.1,
        bz: -0.95,
        brx: 0.12,
        crx: 0.35,
        hy: 0,
        hx: -0.2,
        hz: 0,
        look: 0,
        up: 0,
        vx: -0.6,
        vy: -0.4,
        vz: -1,
        sx: 2.7,
        sy: 1.5,
        sz: -0.3,
        gc: 1,
        mood: 'angry',
        brow: -1,
      },
    ],
  ),
  strikeshotbare: track(
    [
      0,
      {
        by: 1.2,
        bx: 0.1,
        bz: -0.95,
        brx: 0.12,
        crx: 0.35,
        hx: -0.2,
        vx: -0.6,
        vy: -0.4,
        vz: -1,
        sx: 2.7,
        sy: 1.5,
        sz: -0.3,
        mx: -0.37,
        my: -0.4,
        mz: -0.9,
        gc: 1,
        mood: 'bellow',
        brow: -1,
      },
    ],
    [0.08, { by: 1.9, bz: -0.5, brx: 0.5, crx: 0.1, sx: 2.8, sy: 2.7, sz: 0.9, gc: 0.1, vx: -0.4, vy: 0.4, vz: 1 }],
    [
      0.24,
      {
        by: 2.35,
        bz: 0.7,
        brx: 0.95,
        crx: 0.1,
        hx: -0.2,
        y0: 1.2,
        z0: -1.0,
        p0: 1.2,
        y1: 1.4,
        z1: -1.2,
        p1: 1.3,
        sx: 2.5,
        sy: 4.6,
        sz: 1.2,
        mood: 'manic',
        brow: 0,
      },
      'lin',
    ],
    [
      0.4,
      {
        by: 0.5,
        bz: 1.75,
        brx: 0.92,
        crx: 0.08,
        hx: -0.2,
        ty: 0.3,
        tz: -0.4,
        y0: 1.2,
        z0: -0.15,
        p0: 1.5,
        y1: 1.4,
        z1: -0.25,
        p1: 1.6,
        mood: 'shock',
        brow: 1,
      },
      'in',
    ],
    [0.42, {}],
  ),
  recovershotbare: track(
    [
      0,
      {
        by: 0.5,
        bx: 0.1,
        bz: 1.75,
        brx: 0.92,
        crx: 0.08,
        hx: -0.2,
        ty: 0.3,
        tz: -0.4,
        y0: 1.2,
        z0: -0.15,
        p0: 1.5,
        y1: 1.4,
        z1: -0.25,
        p1: 1.6,
        sx: 2.5,
        sy: 4.6,
        sz: 1.2,
        mx: -0.37,
        my: -0.4,
        mz: -0.9,
        gc: 0.1,
        vx: -0.4,
        vy: 0.4,
        vz: 1,
        mood: 'shock',
        brow: 1,
      },
    ],
    [0.12, { bz: 2.1, ch: 0.1, mood: 'ko', y0: 1.15, y1: 1.3 }, 'out'],
    [0.3, { ch: 0, bz: 2.25, y0: 0.75, z0: 0.3, y1: 0.85, z1: 0.2, mood: 'dazed', sad: 1, dizzy: 1 }, 'in'],
    [0.55, { sx: 3.3, sy: 3.4, sz: 1.6 }],
    [0.72, { hz: 0.12, sx: 3.2, sy: 2.4, sz: 1.6 }],
    // Hand on the floor, knees under him, hips first, then the head.
    [
      0.95,
      {
        dizzy: 0,
        sad: 0,
        hz: 0,
        su: 1,
        ux: 2.9,
        uy: 0.4,
        uz: 3.9,
        gc: 0.2,
        mood: 'grit',
        brow: -0.6,
        by: 1.35,
        y0: 0.6,
        p0: 0.9,
        z0: 0.7,
        x0: 1.2,
        y1: 0.7,
        z1: 0.45,
        p1: 1.1,
        shake: 0.4,
      },
    ],
    [1.2, { ty: 0, tz: 0, by: 1.6, bz: 1.5, brx: 0.75, crx: 0.25, p0: 0, z0: 1.7, y1: 0, p1: 0, z1: 1.3, hx: 0.05 }],
    [
      1.46,
      {
        su: 0,
        by: 1.75,
        bz: 1.35,
        brx: 0.12,
        crx: 0.2,
        shake: 0,
        hx: 0,
        vx: -0.4,
        vy: -1,
        vz: 0.2,
        ...ONHIP,
        mood: 'chuckle',
        brow: 0,
      },
    ],
    [1.62, { hy: 0.75, hz: -0.08, look: 0.9, mood: 'shock', brow: 0.6 }, 'out'],
    [1.82, { look: 1 }],
    [1.94, { hy: -0.15, look: -0.6, mood: 'smug', brow: 0 }],
    // Home, three light steps back, nothing to pull.
    [2.3, { by: 1.72, bz: 0.55, bx: 0.15, brz: -0.05, crz: 0.04, z0: 0.85, z1: 0.5, hy: 0, look: 0 }],
    [2.66, { by: 1.78, bz: -0.2, bx: 0.05, brz: 0.04, crz: -0.04, z0: -0.1, z1: -0.35 }],
    [3.0, { ...BASE, by: 1.7, mood: 'smug' }],
    [3.2, { by: BASE.by }],
  ),

  // He laughs, and claps himself on the chest with what he has.
  laughbare: track(
    [0, {}],
    [
      0.25,
      {
        by: 1.8,
        brx: -0.05,
        crx: -0.1,
        hx: -0.28,
        vx: -0.7,
        vy: -0.2,
        vz: 0.9,
        mood: 'haha',
        sx: 2.3,
        sy: 1.6,
        sz: 1.2,
      },
    ],
    ...[0, 1, 2].flatMap((i) => [
      [0.4 + i * 0.36, { vx: 0.3, vy: -0.75, vz: 0.75, crx: 0.02, ch: 0.05 }, 'in3'],
      [0.48 + i * 0.36, {}],
      [0.64 + i * 0.36, { vx: -0.7, vy: -0.2, vz: 0.9, crx: -0.18, ch: 0, hx: -0.32 }, 'out'],
    ]),
    [
      1.52,
      { crx: -0.3, brx: -0.12, by: 1.92, hx: -0.4, mood: 'manic', vx: -1, vy: 0.4, vz: 0.4, sx: 2.6, sy: 2.4, sz: 1.2 },
    ],
    [
      1.76,
      {
        by: 1.4,
        crx: 0.42,
        brx: 0.12,
        hx: 0.12,
        mood: 'haha',
        vx: -0.3,
        vy: -0.9,
        vz: 0.5,
        sx: 1.5,
        sy: 0.6,
        sz: 2.1,
        gc: 0.4,
      },
    ],
    [2.3, { by: 1.45 }],
    [2.6, { by: 1.7, crx: 0.15, hx: 0, sx: 1.1, sy: 2.0, sz: 2.4 }],
    [3, { ...BASE, mood: 'chuckle' }],
  ),
  // Polishes what is left of it; then finds out that the little one has a muscle too.
  fidgetbare: track(
    [0, {}],
    [0.5, { hy: -0.3 }],
    [
      1.0,
      {
        by: 1.6,
        crx: 0.12,
        cry: -0.35,
        vx: 0.25,
        vy: -0.35,
        vz: 1,
        hy: -0.45,
        hx: 0.2,
        look: -0.5,
        up: -0.5,
        mood: 'grit',
        su: 1,
        ux: -1.25,
        uy: 2.95,
        uz: 1.6,
        gc: 0.2,
        gp: 0.5,
        mx: -0.37,
        my: -0.4,
        mz: -0.9,
      },
    ],
    [2.0, {}],
    [2.25, { su: 0, sx: 2.2, sy: 1.4, sz: 1.9, crx: -0.05, hx: 0.05, mood: 'yawn' }],
    [2.45, { crx: 0.32, hx: 0.3, mood: 'shock' }, 'back'],
    [2.85, {}],
    [3.1, { crx: 0.1, hy: -0.6, hx: 0, vx: -0.7, vy: 0.1, vz: 0.8, mood: 'dazed', sad: 1, brow: 1 }],
    [3.7, { hz: 0.12 }],
    [4.1, { sad: 0, hz: 0, hy: 0, vx: -0.35, vy: -1, vz: 0.1, mood: 'sleepy', ...ONHIP }],
    [5, { ...BASE }],
    [5.8, { hy: 0.35, look: 0.7 }],
    [
      6.3,
      {
        by: 1.95,
        crx: -0.08,
        brz: 0.08,
        cry: -0.1,
        sx: 3.4,
        sy: 3.7,
        sz: 0.5,
        mx: 0.2,
        my: 0,
        mz: -1,
        gc: 1,
        gp: 0,
        hy: 0.55,
        hz: 0.1,
        look: 0.9,
        up: 0.5,
        mood: 'manic',
      },
    ],
    [6.55, { sy: 3.2, by: 1.78 }],
    [6.8, { sy: 3.9, by: 1.95 }, 'back'],
    [7.2, { hy: 0, look: 0, up: 0, hz: -0.1, mood: 'smug' }],
    [7.8, { hz: 0.12, mood: 'wink' }],
    [8.4, { ...BASE, mood: 'smug' }],
    [10, { mood: 'idle' }],
  ),
};
Object.assign(C, NOARM);
const PANIC = track(
  [0, {}],
  [0.13, { by: 1.9, mood: 'shock', brow: 1, crx: 0, hx: -0.1 }],
  [
    0.36,
    {
      bx: 0.5,
      by: 1.62,
      bz: -1.0,
      brz: -0.1,
      crz: -0.05,
      cry: 0.1,
      brx: -0.1,
      crx: 0.15,
      nx: -0.6,
      nz: 0.8,
      hy: 0.3,
      mood: 'shock',
      sx: 2.7,
      sy: 3.7,
      sz: 1.0,
      mx: 0,
      mz: -1,
      gc: 0,
      x0: 1.5,
      x1: -0.3,
      z0: -1.0,
      z1: -1.1,
    },
  ],
  // Two short tugs, then all he has: he lies in it, the rod comes out, the feet slip. And back against his own fist.
  [0.46, { bx: 0.85, brz: -0.17, e: 0.3 }, 'back'],
  [0.6, { bx: 0.5, brz: -0.06, e: OUT[0] }],
  [0.7, { bx: 1.0, brz: -0.22, e: 0.45 }, 'back'],
  [0.84, { bx: 0.55, brz: -0.08, e: 0.2 }],
  [
    1.34,
    { bx: 1.65, by: 1.78, brz: -0.46, crz: -0.2, e: 1.3, x0: 2.0, x1: 0.35, hz: -0.1, shake: 0.8, sx: 3.2, sy: 3.0 },
  ],
  [1.46, { shake: 1.2 }],
  [
    1.6,
    {
      bx: -0.55,
      by: 1.55,
      brz: 0.24,
      crz: 0.16,
      e: OUT[0],
      x0: 0.9,
      x1: -1.1,
      hz: -0.3,
      hy: -0.1,
      shake: 0,
      mood: 'stun',
      sx: 3.0,
      sy: 2.4,
      sz: 1.4,
    },
    'in',
  ],
  [1.7, { bx: -0.1, brz: 0.0, crz: 0.02, hz: 0.12 }, 'out'],
  [1.8, { by: 1.7, hz: 0, mood: 'shock' }],
);
// No fist holds him, he could run; he only does not know where to.
const PANICBARE = track(
  [0, {}],
  [0.13, { by: 1.9, mood: 'shock', brow: 1, crx: 0, hx: -0.1, vx: -1, vy: 0.3, vz: 0.3 }],
  [
    0.36,
    {
      bx: 0.5,
      by: 1.65,
      brz: -0.1,
      crz: -0.05,
      cry: 0.15,
      hy: 0.35,
      sx: 2.7,
      sy: 3.7,
      sz: 1.0,
      mx: 0,
      mz: -1,
      gc: 0,
      x0: 1.4,
      x1: -0.4,
      vx: -1,
      vy: 0.7,
      vz: 0.2,
    },
  ],
  [0.84, { bx: -0.4, brz: 0.1, crz: 0.06, cry: -0.15, hy: -0.35, x0: 0.6, x1: -1.2 }],
  [1.34, { bx: 0.6, brz: -0.12, crz: -0.05, cry: 0.15, hy: 0.35, x0: 1.5, x1: -0.3 }],
  [1.5, { bx: 0.2, brz: 0, hy: 0 }],
  [1.8, { by: 1.7, vy: 0, bx: 0.12 }],
);
function LOST() {
  return {
    d: 1,
    dx: -3.3,
    dy: 0,
    dz: -0.5,
    da: PI / 2,
    db: -0.55,
    dc: 0,
    g: 1,
    lx: 3.4,
    ly: 0,
    lz: 1.6,
    la: 1.6,
    lb: 2.2,
    lc: 0,
    vx: -0.3,
    vy: -1,
    vz: 0.4,
  };
}
function WORK() {
  return {
    bench: 1,
    by: 1.6,
    bx: -0.09,
    bz: -0.06,
    brx: 0.14,
    crx: 0.3,
    cry: -0.42,
    aw: 1,
    fl: 1,
    fy: 0,
    fd: 0,
    ft: 0,
    wx: PEG[0],
    wy: TOP,
    wz: PEG[2],
    nx: -0.6,
    ny: 0,
    nz: 0.8,
    su: 1,
    ux: PEG[0] + 2.32,
    uy: 0.83,
    uz: PEG[2] + 0.09,
    sx: 1.4,
    sy: 1.2,
    sz: 2.3,
    gc: 0.7,
    gp: 0.3,
    gr: 0,
    mx: -0.5,
    my: 0.7,
    mz: -0.5,
    hx: 0.1,
    hy: -0.22,
    look: -0.9,
    up: -0.9,
    brow: 0.2,
    peg: 0,
    x0: 1.05,
    z0: -0.1,
    x1: -0.95,
    z1: -0.3,
    th: 0,
  };
}
const GRASP = [2.32, 0.83, 0.09]; // where the little hand has hold of the step
const WAY = [
  [0, PEG[0] + 2.32, 0.83, PEG[2] + 0.09, 0],
  [0.3, 1.3, 1.5, 3.3, 1.3],
  [0.6, 3.7, 2.1, 1.0, 3.3],
  [0.82, 3.6, 2.6, -1.1, 4.8],
  [1, 2.35, 2.7, -2.3, 2 * PI],
]; // how far, the hand, the step turned
const WALK = 2.9,
  BEAT = 1.15,
  DUTY = 0.58; // units per second, seconds per step, how much of it a sole stands

const spring = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
function run(s, dt, want, push = 0) {
  if (s.was !== null) s.x -= (want - s.was) * s.lag;
  s.was = want;
  for (let l = dt; l > 1e-6; l -= 1 / 240) {
    const h = min(l, 1 / 240);
    s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h;
    s.x += s.v * h;
  }
  if (!Number.isFinite(s.x + s.v)) {
    s.x = s.v = 0;
    s.was = null;
  }
  if (abs(s.x) > s.limit) {
    s.x = max(-s.limit, min(s.limit, s.x));
    s.v *= 0.4;
  }
}

export function makeActing(me) {
  weld(me);
  for (const n of ['finger1', 'tip1']) split(me, n, 2, (v) => (v.x > 0 ? 0 : 1)); // two fingers on one joint
  const J = me.joints,
    live = (me.live = { dizzy: 0 }),
    G = {
      cx: spring(11, 0.2, 0.3, 0.22),
      cz: spring(11, 0.2, 0.3, 0.22),
      by: spring(18, 0.28, 0.2, 0.16),
      hx: spring(15, 0.18, 0.35, 0.3),
      hy: spring(14, 0.22, 0.3, 0.3),
      hz: spring(15, 0.18, 0.35, 0.3),
      key: spring(42, 0.18, 1, 0.6),
      fan: spring(30, 0.14, 0, 0.3),
      vx: spring(12, 0.12, 0.6, 0.9),
      vz: spring(12, 0.12, 0.6, 0.9),
      sx: spring(20, 0.16, 0.25, 0.35),
      sy: spring(20, 0.16, 0.25, 0.35),
      ck: spring(40, 0.15, 0, 0.6),
    };
  const noArm = () => !!J.fore.userData.off,
    bareHand = () => !!J.glove.userData.off; // what a blow has really taken (kit/burst.js)
  const NONE = {},
    pages = [0, 1, 2].map(() => fill({ ...BASE }, BASE)); // the pose, the one before, and the one a clip starts from
  let P = pages[0],
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    clicks = 0,
    turn = 0,
    calmAt = 0,
    fade = 0.14,
    speed = null,
    seen = {},
    winks = 0;
  // The outermost points of each part, so that whatever lies about really lies on the floor.
  const HULL = {},
    DIRS = [];
  for (let x = -3; x < 4; x++)
    for (let y = -3; y < 4; y++)
      for (let z = -3; z < 4; z++) if (max(abs(x), abs(y), abs(z)) === 3) DIRS.push(V(x, y, z).normalize());
  for (const [n, j] of Object.entries(J)) {
    const best = DIRS.map(() => [-1e9, null]),
      got = new Set(),
      v = V();
    for (const m of j.children) {
      if (!m.isMesh || m.name === 'face') continue;
      const a = m.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) {
        v.fromBufferAttribute(a, i);
        DIRS.forEach((d, k) => {
          const s = d.dot(v);
          if (s > best[k][0]) best[k] = [s, v.clone()];
        });
      }
    }
    HULL[n] = best
      .filter((b) => b[1] && !got.has(b[1].toArray().join()) && got.add(b[1].toArray().join()))
      .flatMap((b) => b[1].toArray());
  }
  // Only the height counts, so only that row of the matrix is carried down to the children.
  const low4 = (j, a, b, c, d) => {
    let y = 1e9;
    const H = HULL[j.name];
    if (H)
      for (let i = 0; i < H.length; i += 3) {
        const h = a * H[i] + b * H[i + 1] + c * H[i + 2] + d;
        if (h < y) y = h;
      }
    const l = j.children;
    for (let i = 0; i < l.length; i++) {
      const o = l[i];
      if (!o.visible || !HULL[o.name]) continue;
      o.updateMatrix();
      const m = o.matrix.elements,
        h = low4(
          o,
          a * m[0] + b * m[1] + c * m[2],
          a * m[4] + b * m[5] + c * m[6],
          a * m[8] + b * m[9] + c * m[10],
          a * m[12] + b * m[13] + c * m[14] + d,
        );
      if (h < y) y = h;
    }
    return y;
  };
  const lowest = (j, { elements: m }) => low4(j, m[1], m[5], m[9], m[13]),
    hanging = (j) => {
      j.updateMatrix();
      const m = j.matrix.elements;
      return low4(j, m[1], m[5], m[9], 0);
    }; // hanging: as if its joint were at height 0
  const rest = (j, y) => {
    j.position.y = y - hanging(j);
  };

  function walk(t, m) {
    const v = speed ?? m * WALK,
      a = (v * BEAT * DUTY) / 2,
      up = min(1, m * 1.4),
      step = (from, lift, c) => {
        const u = (((t / BEAT + from) % 1) + 1) % 1;
        if (u < DUTY) return [c + a * (1 - (2 * u) / DUTY), 0, 0];
        const s = (u - DUTY) / (1 - DUTY);
        return [c - a * cos(PI * s), lift * up * sin(PI * s), sin(2 * PI * s) * 0.4 * up, s];
      };
    const F = step(0, 0.8, 1.5),
      carried = F[3];
    if (carried !== undefined)
      F[1] =
        0.8 *
        up *
        (carried < 0.55
          ? ease(carried / 0.55)
          : carried < 0.8
            ? 1 - 0.06 * sin(((carried - 0.55) / 0.25) * PI)
            : 1 - ((carried - 0.8) / 0.2) ** 2); // heaved up, carried, dropped
    const alone = noArm(),
      L = alone ? step(0, 0.42, -0.4) : step(0.44, 0.42, -0.35),
      R = alone ? step(0.5, 0.42, -0.4) : step(0.54, 0.42, -0.5); // fist first, then both feet swing through, one a little late
    [P.wz, P.wy] = F;
    [P.z0, P.y0, P.p0] = L;
    [P.z1, P.y1, P.p1] = R;
    const q = (t / BEAT) * 2 * PI,
      s = (x) => sin(q - x);
    P.by += up * (0.06 + 0.13 * s(0.2));
    P.bz += 0.12 * up * s(3.6);
    P.brx += up * (0.1 + 0.1 * s(0.4));
    P.crx += up * 0.16 * s(-0.6);
    P.brz += up * 0.09 * s(0.6);
    P.crz += up * 0.07 * s(0.2);
    P.cry += up * 0.26 * s(3.4);
    P.hz -= up * 0.05 * s(0.4);
    P.hx += up * 0.07 * s(-0.2);
    if (alone) {
      P.vx = -0.45;
      P.vy = -1;
      P.vz = 0.1 + 0.55 * up * s(0.3);
    } // no crutch: left, right, and the stump swings along
    // The little one marches along, very important.
    P.sx = mix(P.sx, 1.75, up);
    P.sy = mix(P.sy, 1.25 + 0.55 * s(3.4), up);
    P.sz = mix(P.sz, 1.35 + 0.95 * s(3.4), up);
    P.gc = 1;
    P.mood = 'smug';
    P.brow = -0.3;
  }
  // What a track cannot say: shaking, rubbing, tapping, all by the second.
  const over = {
    wind(t, s) {
      if (s > 2.6) {
        const g = min(1, (s - 2.6) / 0.42) * (1 - ease((s - 3.1) / 0.18)),
          a = (s - 2.6) * 13;
        P.sx += g * (0.5 + 0.3 * sin(a));
        P.sz += g * (0.5 + 1.0 * g) * sin(a);
        P.sy += g * (0.5 + 1.1 * g) * cos(a);
        P.brz += 0.09 * g * sin(s * 9);
        P.x1 += 0.2 * g * sin(s * 13);
        P.wx += 0.35 * g * sin(s * 9 - 0.8);
      }
    },
    windthin(t, s) {
      over.wind(t, s);
    },
    // Shock makes the stump wag; the mitt shakes; then two and a half circles from the shoulder, each wider.
    windbare(t, s) {
      const w = during(s, 0.93, 1.3);
      P.vy += 0.45 * w * sin(s * 24);
      P.vz += 0.2 * w * cos(s * 24);
      const m = during(s, 1.48, 1.84);
      P.sy += 0.32 * m * sin(s * 34);
      P.sz += 0.18 * m * cos(s * 34);
      P.by += 0.04 * m * sin(s * 34);
      const g = ease((s - 1.86) / 0.2) * (1 - ease((s - 3.04) / 0.2));
      if (g > 0) {
        const a = 11.5 * (s - 1.86) + 1.2 * (s - 1.86) ** 2,
          R = 1.1 + 1.5 * clamp01((s - 1.86) / 0.8);
        P.sx = mix(P.sx, 3.1, g);
        P.sy = mix(P.sy, 2.3 + R * cos(a), g);
        P.sz = mix(P.sz, 0.3 + R * sin(a), g);
        P.by += 0.07 * g * cos(a);
        P.bz += 0.07 * g * sin(a);
        P.crz -= 0.05 * g * cos(a);
      }
    },
    recoverbare(t, s) {
      const w = during(s, 0.98, 2.05, 0.12),
        a = s * 27;
      P.sy += 0.75 * w * sin(a);
      P.sx += 0.35 * w * cos(a);
      P.gp += 0.5 * w * sin(a - 0.8);
      P.hz += 0.12 * w * sin(s * 13.5);
      P.vy += 0.3 * w * sin(s * 27 + 2);
      for (const i of [0, 1]) P['y' + i] += 0.45 * w * max(0, sin(s * 13.5 + i * PI));
      P.brz += 0.07 * w * sin(s * 13.5);
      P.by += 0.08 * w * abs(sin(s * 13.5)); // from one foot to the other
      const c = during(s, 2.14, 3.8);
      P.sy += 0.05 * c * sin(s * 31);
      P.gp += 0.1 * c * sin(s * 31);
      const l = during(s, 4.5, 5.3);
      P.sy += 0.06 * l * sin(s * 29);
      P.crz += 0.02 * l * sin(s * 29);
      P.hz += 0.1 * l * sin(s * 8);
      if (s > 4.1) P.by += 0.18 * hit(s, 4.1, 0.1) * abs(sin((s - 4.1) * 20));
    },
    windshotbare(t, s) {
      const w = during(s, 1.18, 1.5);
      P.vy += 0.12 * w * sin(s * 30);
      const q = during(s, 1.5, 1.72);
      P.hx += 0.05 * q * sin(s * 26);
    },
    recovershotbare(t, s) {
      const w = during(s, 0.02, 1.0, 0.1),
        a = s * 14;
      P.y0 += 0.3 * w * max(0, sin(a));
      P.y1 += 0.3 * w * max(0, -sin(a));
      P.hz += 0.1 * during(s, 0.3, 0.95) * sin(s * 9);
      P.look = 0.7 * during(s, 0.3, 0.9) * sin(s * 9);
    },
    // The slap hurts: he shakes the bare hand while he is already flying.
    strikeshot(t, s) {
      if (bareHand()) sting(ease((s - 0.1) / 0.08), s);
    },
    recovershot(t, s) {
      if (bareHand()) sting(1 - ease((s - 0.3) / 0.35), s + 0.42);
    },
    laughbare(t, s) {
      const w = during(s, 0, 1.52);
      P.by += 0.05 * w * abs(sin(s * 17));
      P.sy += 0.3 * w * sin(s * 17);
      P.hz += 0.05 * w * sin(s * 8);
      const k = during(s, 1.8, 2.5);
      P.by += 0.07 * k * abs(sin(s * 15));
      P.sy += 0.5 * k * abs(sin(s * 15));
      P.hx += 0.05 * k * sin(s * 30);
    },
    fidgetbare(t, s) {
      const rub = during(s, 0.98, 2.04, 0.12);
      P.ux += 0.22 * rub * sin(s * 19);
      P.uy += 0.2 * rub * cos(s * 19);
      P.hz += 0.05 * rub * sin(s * 9.5);
      const w = during(s, 3.1, 4.0, 0.15);
      P.vy += 0.2 * w * sin(s * 12);
      P.vx += 0.15 * w * cos(s * 12);
      const f = during(s, 6.2, 7.2);
      P.sy += 0.05 * f * sin(s * 30);
    },
    recover(t, s) {
      if (s > 0) {
        const r = hit(s, 0, 0.12);
        P.by += 0.25 * r * abs(sin(s * 24));
      }
      if (s > 3.2 && s < 4.62) {
        const w = during(s, 3.2, 4.62),
          a = w * P.shake,
          b = w * min(1, P.shake * 2);
        P.bx += 0.03 * sin(s * 40) * a;
        P.crz += 0.05 * sin(s * 33) * a;
        P.sy += 0.5 * sin(s * 19) * b;
        P.sx += 0.4 * cos(s * 19) * b;
      }
      if (s > THUMP) {
        const u = s - THUMP;
        P.wy += 0.5 * abs(sin(u * 13)) * exp(-u * 9) * (u < 0.5);
        const j = hit(s, THUMP, 0.13);
        P.by += 0.3 * j * abs(sin(u * 15));
        P.y0 += 0.55 * j * abs(sin(u * 17));
        P.y1 += 0.4 * j * abs(sin(u * 14));
        P.hx += 0.3 * j * sin(u * 22);
        P.sy += 0.8 * j * abs(sin(u * 16));
      }
      if (s > OVER) P.by -= 0.12 * hit(s, OVER, 0.08);
      if (s > 5.3 && s < 5.95) {
        const w = during(s, 5.3, 5.95, 0.12);
        P.hz += 0.22 * w * sin(s * 7);
        P.look = 0.7 * w * sin(s * 7);
      }
      const round = bump(s, 6.3, 6.42, 6.44, 6.58);
      P.sx += 0.9 * round;
      P.sz += 0.9 * round;
    },
    windshot(t, s) {
      const low = bump(s, 1.81, 1.875, 1.88, 1.905);
      P.sy -= 1.6 * low;
      P.sz += 2.8 * low;
    },
    fidget(t, s) {
      const rub = during(s, 0.96, 2.04, 0.12) + during(s, 2.9, 3.26, 0.12);
      if (rub > 0) {
        P.qx += 0.42 * rub * sin(s * 19);
        P.qz += 0.3 * rub * cos(s * 19);
        P.crz += 0.025 * rub * sin(s * 19);
        P.hz += 0.05 * rub * sin(s * 9.5);
      }
      const g = bump(s, 7.22, 7.36, 8.0, 8.12);
      if (g > 0) {
        P.oy += 0.16 * g * sin(s * 37);
        P.oz += 0.1 * g * cos(s * 29);
        P.wx += 0.14 * g * sin(s * 26);
        P.crz += 0.05 * g * sin(s * 26);
        P.by += 0.07 * g * abs(sin(s * 18));
        for (let i = 0; i < 4; i++) P['c' + i] = mix(P['c' + i], 0.45 + 0.35 * sin(s * 23 + i * 1.3), g);
      }
      const away = bump(s, 3.2, 3.32, 3.38, 3.56);
      P.sx += 1.2 * away;
      P.sz += 1.6 * away;
      P.sy += 0.18 * during(s, 8.6, 9.4) * abs(sin(s * 12));
    },
    laugh(t, s) {
      if (s < 1.52) {
        const w = during(s, 0, 1.52);
        P.by += 0.05 * w * abs(sin(s * 17));
        P.sy += 0.3 * w * sin(s * 17);
        P.hz += 0.05 * w * sin(s * 8);
      }
      P.sz += 0.22 * during(s, 2.25, 2.8) * abs(sin(s * 15));
      if (s > 1.95) P.crx += 0.05 * sin(s * 26) * hit(s, 1.95, 0.5);
    },
    stun(t, s) {
      if (s > 0.3 && s < 2.15) {
        const w = bump(s, 0.3, 0.6, 1.8, 2.15),
          a = s * 5.2;
        const m = s * 4.1;
        P.hz += 0.24 * w * sin(m + 0.9);
        P.hx += 0.14 * w * cos(a);
        P.bx += 0.55 * w * sin(m);
        P.bz += 0.4 * w * cos(m);
        P.brz -= 0.2 * w * sin(m);
        P.brx += 0.12 * w * cos(m);
        P.crz -= 0.1 * w * sin(m - 0.5);
        P.by += w * (0.07 + 0.09 * sin(a));
        P.look = sin(a) * w;
        P.up = cos(a) * w; // He tries to catch one of the stars.
        const g = s * 2.6;
        P.sx = mix(P.sx, 2.2 + 0.4 * sin(g), w);
        P.sy = mix(P.sy, 3.9 + 0.25 * sin(s * 9), w);
        P.sz = mix(P.sz, 0.9 + 0.5 * cos(g), w);
        P.gc = mix(P.gc, clamp01(0.5 + 2.2 * sin(s * 9)), w);
        P.gp = mix(P.gp, 0, w);
      }
    },
    disarmed(t, s) {
      if (s > 0.13) {
        const u = s - 0.13,
          T1 = 0.42;
        P.dy =
          u < T1 ? 0.35 * (1 - (u / T1) ** 2) + 0.5 * (1 - u / T1) : 0.35 * abs(sin((u - T1) * 9)) * exp(-(u - T1) * 5);
        P.dc = 0.5 * exp(-u * 2.2) * sin(u * 7);
        const o = clamp01((s - 0.7) / 0.5);
        P.off = o;
      }
      if (s > 0.35 && s < 0.9) {
        const w = during(s, 0.35, 0.9, 0.12);
        P.sx += 0.6 * w * sin(s * 26);
        P.sy += 0.6 * w * cos(s * 26);
        P.brz += 0.04 * w * sin(s * 30);
      }
      if (s > 2.44 && s < 2.95) {
        const w = during(s, 2.44, 2.95);
        P.vy += 0.5 * w * sin(s * 22);
        P.vz += 0.2 * w * cos(s * 22);
      }
      if (s > 3.05 && s < 4) {
        const w = during(s, 3.05, 4);
        P.by += 0.1 * w * abs(sin(s * 12));
        P.brz += 0.04 * w * sin(s * 12);
      }
      if (s > 4.01) {
        const u = s - 4.01;
        P.lx = 2.9 + 1.5 * (1 - exp(-u * 2.2));
        P.lz = 1.8 - 0.4 * (1 - exp(-u * 2.2));
        P.ly = max(0, 3.2 + 3.4 * u - 13 * u * u);
        if (u > 0.65) P.ly = 0.7 * abs(sin((u - 0.65) * 7)) * exp(-(u - 0.65) * 4);
        const k = 1 - exp(-u * 3);
        P.la = 1.6 + 4.5 * (1 - k);
        P.lb = 2.2;
        P.lc = 3.2 * (1 - k);
      }
      if (s > 4.6 && s < 5.5) P.dg = mix(P.dg, 0.35 + 0.35 * sin(s * 16), during(s, 4.6, 5.5));
    },
    surrender(t, s) {
      P.off = 1;
      const a = P.shake;
      P.hx += 0.02 * a * sin(t * 47);
      P.crz += 0.03 * a * sin(t * 41);
      P.px += 0.05 * a * sin(t * 53);
      P.shake = 0;
      P.by += 0.02 * sin(t * 4);
    },
    helps(t, s) {
      // The step goes round his left side, always on the outside, till it is behind his barrel, and the next one comes the same way. The hand has hold of it all the time.
      const u = ease((s - 2.72) / 0.66) - ease((s - 3.52) / 0.72);
      if (u <= 0) return;
      let i = 0;
      while (i < WAY.length - 2 && u > WAY[i + 1][0]) i++;
      const [a, A] = [WAY[i], WAY[i + 1]],
        [b, B] = [WAY[max(0, i - 1)], WAY[min(WAY.length - 1, i + 2)]],
        k = clamp01((u - a[0]) / (A[0] - a[0])),
        at = (n) => {
          const m0 = (A[n] - b[n]) / 2,
            m1 = (B[n] - a[n]) / 2,
            k2 = k * k,
            k3 = k2 * k;
          return a[n] * (2 * k3 - 3 * k2 + 1) + A[n] * (3 * k2 - 2 * k3) + m0 * (k3 - 2 * k2 + k) + m1 * (k3 - k2);
        };
      P.ux = at(1);
      P.uy = at(2);
      P.uz = at(3);
      P.ja = at(4);
      const c = cos(P.ja),
        d = sin(P.ja);
      P.jx = P.ux - (GRASP[0] * c + GRASP[2] * d) - PEG[0];
      P.jz = P.uz - (GRASP[2] * c - GRASP[0] * d) - PEG[2];
      P.jy = max(0, P.uy - GRASP[1]);
    },
    die(t, s) {
      P.br = s > 0.6 ? s - 0.6 : -1;
      P.off = 1;
      if (s > 2.3) P.th = EASE.back(clamp01((s - 2.3) / 0.25));
    },
  };

  const sting = (k, s) => {
    P.sy += 0.55 * k * sin(s * 44);
    P.sx += 0.3 * k * cos(s * 44);
    P.gp += 0.6 * k * sin(s * 44 - 0.8);
    P.gc *= 1 - k;
  };
  function aim({ time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, mode = '', reduce = false, extra }) {
    extra ??= NONE;
    P = pages.find((x) => x !== P && x !== from);
    const what = k === 'act' ? extra.act : k,
      own = C[what + mode] ? what + mode : what,
      name = noArm() && C[own + 'bare'] ? own + 'bare' : bareHand() && C[own + 'thin'] ? own + 'thin' : own,
      calm = reduce ? 0.35 : 1;
    if (C[name]) {
      const s = clamp01(p) * (TIME[k + mode + (extra.act ?? '')] ?? TIME[k] ?? 1);
      play(P, C[name], s);
      over[name]?.(t, s);
      P.s = s;
    } else if (k === 'panic') panic(t, p);
    else if (k === 'idle' && extra.calm && m < 0.01) {
      if (p > 0) calmAt = t;
      const s = p > 0 ? p * 10 : (t - calmAt + 13) % 17;
      const f = noArm() ? 'fidgetbare' : 'fidget';
      play(P, C[f], min(10, s));
      over[f](t, s);
      P.s = s;
    } else fill(P, BASE);
    P.name = k === 'idle' && noArm() ? 'idle' : name;
    P.t = t;
    P.calm = calm;
    if (k === 'idle' && m >= 0.01) walk(t, m);
    // He breathes: the barrel rises and sinks between the braces of his arms.
    if (what !== 'die' && what !== 'surrender') {
      const b = sin(t * 2.6) * calm * (k === 'idle' ? 1 : 0.4);
      P.ch -= 0.025 * b;
      P.crx -= 0.018 * b;
      P.hx += 0.012 * b;
      if (k === 'idle' && !m) {
        P.brz += 0.018 * sin(t * 1.3) * calm;
        P.sy += 0.02 * b;
      }
    }
    if ((k === 'idle' || k === 'recover') && flash > 0.02) {
      P.crx -= 0.25 * clamp01(flash);
      if (flash > 0.42) P.mood = 'stun';
    }
    P.shake *= calm;
    // Knocked off in a fight: whatever the clip says, the stump hangs free and the bare hand shows.
    if (noArm()) P.d = 1;
    if (bareHand() && !P.g) {
      P.g = 1;
      P.dg = clamp01(P.gc);
      P.lx = P.sx;
      P.ly = 0;
      P.lz = P.sz;
    }
  }
  // He wants to run. The fist does not come along; the little arm waves for help, and the feet run on the spot.
  function panic(t, p) {
    const s = p * 1.8;
    play(P, noArm() ? PANICBARE : PANIC, s);
    const on = ease((s - 0.25) / 0.12) * (1 - ease((s - 1.44) / 0.08));
    P.look = sin(s * 11) * 0.8 * on;
    P.hy += 0.35 * sin(s * 5.5) * on;
    P.sx += 0.6 * sin(s * 17) * on;
    P.sy += 0.25 * cos(s * 34) * on;
    for (const i of [0, 1])
      if (on > 0) {
        const a = s * 26 + i * PI;
        P['y' + i] += (0.06 + 0.34 * max(0, sin(a))) * on;
        P['z' + i] += 0.42 * cos(a) * on;
        P['p' + i] = 0.5 * cos(a) * on;
      }
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    q = Q(),
    q2 = Q(),
    m4 = new T.Matrix4(),
    v = V(),
    w = V(),
    d = V(),
    n = V(),
    E = V(),
    X = V(),
    Z = V(),
    hip = [V(), V()],
    ankle = V(),
    knee = V(),
    sh = V(),
    wr = V(),
    el = V(),
    cp = V(),
    cq = Q(),
    pq = Q(),
    pp = V(),
    up = V(),
    thumbs = ['shut', 'up'].map((k) => THUMB[k].map((l) => V(...l).normalize()));
  // Bone along y, hinge line as near to N as it can be.
  const along = (out, dir, N) => {
    X.copy(N).addScaledVector(dir, -N.dot(dir));
    if (X.lengthSq() < 1e-6)
      X.set(dir.y, dir.z, dir.x).addScaledVector(dir, -(dir.x * dir.y + dir.y * dir.z + dir.z * dir.x));
    X.normalize();
    Z.crossVectors(X, dir);
    return out.setFromRotationMatrix(m4.makeBasis(X, dir, Z));
  };
  // Two bones from `a` towards `b` (b is moved if it is out of reach). Returns the middle joint in `mid`.
  function reach(a, b, l1, l2, N, mid, qa, qb) {
    d.subVectors(b, a);
    let L = d.length();
    d.divideScalar(L || 1);
    L = min(l1 + l2 - 0.004, max(abs(l1 - l2) + 0.03, L));
    b.copy(a).addScaledVector(d, L);
    const s = (l1 * l1 - l2 * l2 + L * L) / (2 * L),
      h = sqrt(max(0, l1 * l1 - s * s));
    n.copy(N).addScaledVector(d, -N.dot(d)).normalize();
    E.crossVectors(d, n);
    mid.copy(a).addScaledVector(d, s).addScaledVector(E, h);
    along(qa, v.subVectors(mid, a).normalize(), N);
    along(qb, v.subVectors(b, mid).normalize(), N);
  }
  const N = V(),
    N0 = V(),
    lev = Q(),
    HAND = V(),
    wrWas = V(),
    under = [0, 0];
  const bent = {},
    line = V(),
    want = V(),
    held = V(),
    N1 = V();
  let cut = true,
    past = 0;
  // An elbow or a knee that wants to bend the other way swings there, it does not flip: it gathers speed and slows down again. After a cut it is there at once.
  // `want` is where the middle joint should lie, w how eager it is, way = 1 or -1 makes it go round that side. The hinge line for reach() comes in N1.
  function lean(key, a, b, want, w, way = 0) {
    line.subVectors(b, a).normalize();
    want.addScaledVector(line, -want.dot(line));
    const h = (bent[key] ??= { now: V(), next: V(), v: 0, nv: 0 });
    held.copy(h.now);
    held.addScaledVector(line, -held.dot(line));
    if (want.lengthSq() < 1e-6) want.copy(held);
    if (want.lengthSq() < 1e-6) want.set(0, -1, 0).addScaledVector(line, line.y);
    want.normalize();
    if (cut || !(held.lengthSq() >= 1e-4)) {
      h.next.copy(want);
      h.nv = 0;
    } else {
      held.normalize();
      let x = held.angleTo(want) * (N1.crossVectors(held, want).dot(line) < 0 ? -1 : 1),
        v = h.v;
      if (way && x * way < 0) x += way * 2 * PI;
      const x0 = x;
      for (let l = past; l > 1e-6; l -= 1 / 240) {
        const d = min(l, 1 / 240);
        v += (w * w * x - 2 * w * v) * d;
        v = max(-26, min(26, v));
        x -= v * d;
      }
      h.next.copy(held).applyAxisAngle(line, x0 - x);
      h.nv = v;
    }
    return N1.crossVectors(h.next, line);
  }
  // What the small arm goes round, not through: barrel with its key plate, head with its axles, the big sleeve. Each says how far a point of its own space is away, less than 0 = inside.
  const TUB = [
      [-0.12, 0.95, 0.8, 0.34],
      [0.5, 1.6, 1.29, 0.5],
      [1.7, 1.74, 1.34, 0.58],
      [2.2, 1.62, 1.24, 0.56],
      [2.78, 1, 0.8, 0.36],
    ],
    hyp = (x, y) => sqrt(x * x + y * y),
    out2 = (x, y) => (x > 0 && y > 0 ? sqrt(x * x + y * y) : x > y ? x : y);
  const ROUND = {
    chest(X, Y, Z) {
      const x = abs(X),
        z = abs(Z),
        y = max(-0.12, min(2.78, Y));
      let i = 0;
      while (i < 3 && y > TUB[i + 1][0]) i++;
      const A = TUB[i],
        B = TUB[i + 1],
        u = (y - A[0]) / (B[0] - A[0]),
        wide = A[1] + (B[1] - A[1]) * u,
        deep = A[2] + (B[2] - A[2]) * u;
      return min(
        out2(
          max(out2(x - wide, z - deep), (x + z - wide - deep + A[3] + (B[3] - A[3]) * u) * 0.707),
          max(-0.12 - Y, Y - 2.78),
        ),
        max(hyp(X, Y - 1.5) - 0.97, Z, -1.5 - Z),
      );
    },
    head(X, Y, Z) {
      const x = abs(X) / HEAD,
        y = Y / HEAD,
        z = Z / HEAD;
      return (
        HEAD *
        min(
          out2(out2(x - 1.06, abs(z - 0.31) - 0.67), abs(y - 0.29) - 1.3),
          out2(x - 1.23, hyp(y - 0.3, z - 0.12) - 0.34),
        )
      );
    },
    fore(X, Y, Z) {
      return K * out2(hyp(X, Z) / K - 1.08, abs(Y / K - 0.9) - 1.05);
    },
  };
  const SOLID = ['chest', 'head', 'fore'],
    turnBack = { chest: Q(), head: Q(), fore: Q() },
    near = (n, p) => {
      pt.copy(p).sub(J[n].position).applyQuaternion(turnBack[n]);
      return ROUND[n](pt.x, pt.y, pt.z);
    },
    pt = V(),
    spotted = V(),
    slope = V(),
    shove = { now: V(), next: V() };
  // Pushes a round thing of radius r out of barrel and head.
  function clear(p, r) {
    for (let k = 0; k < 4; k++) {
      let any = false;
      for (let i = 0; i < 2; i++) {
        const n = SOLID[i],
          d = near(n, p);
        if (d >= r - 0.005) continue;
        any = true;
        spotted.copy(p).x += 0.02;
        slope.x = near(n, spotted) - d;
        spotted.copy(p).y += 0.02;
        slope.y = near(n, spotted) - d;
        spotted.copy(p).z += 0.02;
        slope.z = near(n, spotted) - d;
        if (slope.lengthSq() < 1e-9) slope.set(0, 0, 1);
        slope.setLength(r - d);
        p.add(slope);
      }
      if (!any) break;
    }
  }
  // The angle of the elbow round the line shoulder to hand. All points of the arm go in circles, so shoulder, hand, centre and both radii are turned once into the space of barrel, head and sleeve (`circle`);
  // then one angle costs a sine, a cosine and at most eight points, and it stops as soon as it is worse than the best one known. The last answer is asked first, so nearly all others stop at once.
  const e1 = V(),
    e2 = V(),
    at0 = V(),
    mid0 = V(),
    circle = SOLID.map(() => new Float64Array(15)),
    M3 = new Float64Array(9),
    ARMAT = [0.35, 0.3, 0.55, 0.36, 0.78, 0.4, 1, 0.42],
    TIP = [0.25, 0.5, 0.75, 1],
    RING = Array.from({ length: 36 }, (_, k) => (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (PI / 18));
  let solids = 3,
    was = 0,
    open = false,
    asked = 0,
    bestAt = 0,
    best = 0;
  const floorY = new Float64Array(5);
  const into = (o, i, x, y, z) => {
    o[i] = M3[0] * x + M3[1] * y + M3[2] * z;
    o[i + 1] = M3[3] * x + M3[4] * y + M3[5] * z;
    o[i + 2] = M3[6] * x + M3[7] * y + M3[8] * z;
  };
  function cost(a, limit = Infinity) {
    let c = 0.05 * abs(a);
    if (!cut) c += 0.06 * abs(((a - was + 3 * PI) % (2 * PI)) - PI);
    if (c > limit) return c;
    const C = cos(a),
      D = sin(a),
      F = floorY,
      my = F[1] + C * F[2] + D * F[3];
    for (let i = 0; i < 4; i++) {
      const u = ARMAT[2 * i],
        g = ARMAT[2 * i + 1] - (F[0] + (my - F[0]) * u);
      if (g > 0) c += g;
      const t = 0.36 - (my + (F[4] - my) * TIP[i]);
      if (t > 0) c += t;
    }
    for (let n = 0; n < solids; n++) {
      const o = circle[n],
        f = ROUND[SOLID[n]],
        x = o[3] + C * o[6] + D * o[9],
        y = o[4] + C * o[7] + D * o[10],
        z = o[5] + C * o[8] + D * o[11],
        veil = n === 1 && open;
      for (let i = 0; i < 8; i++) {
        if (c > limit) return c;
        const first = i < 4,
          u = first ? ARMAT[2 * i] : TIP[i - 4],
          r = first ? ARMAT[2 * i + 1] : 0.36,
          X = first ? o[0] + (x - o[0]) * u : x + (o[12] - x) * u,
          Y = first ? o[1] + (y - o[1]) * u : y + (o[13] - y) * u,
          Z = first ? o[2] + (z - o[2]) * u : z + (o[14] - z) * u;
        const g = r - f(X, Y, Z);
        if (g > 0) c += g;
        if (veil && Z > 1.1) c += 0.7 * max(0, min(1.35 - abs(X), Y + 1.05, 1.5 - Y));
      }
    }
    return c;
  }
  const bad = (o) => max(cost(was + o * 0.2), cost(was + o * 0.4), cost(was + o * 0.6), cost(was + o * 0.8)),
    ask = (a) => {
      const c = cost(a, best);
      if (c < best) {
        best = c;
        bestAt = a;
      }
    };
  function around(s, b, N, mid) {
    const l1 = THIN[0],
      l2 = THIN[1],
      old = bent.thin?.now ?? UP;
    line.subVectors(b, s);
    const L = min(l1 + l2 - 0.004, max(abs(l1 - l2) + 0.03, line.length()));
    line.normalize();
    at0.copy(s).addScaledVector(line, L);
    const u0 = (l1 * l1 - l2 * l2 + L * L) / (2 * L),
      h = sqrt(max(0, l1 * l1 - u0 * u0));
    e1.crossVectors(line, N);
    if (e1.lengthSq() < 1e-6) e1.copy(old).addScaledVector(line, -line.dot(old));
    e1.normalize();
    e2.crossVectors(line, e1);
    const known = !cut && bent.thin;
    was = known ? Math.atan2(old.dot(e2), old.dot(e1)) : 0;
    solids = P.d || P.so + P.sf + P.sk + P.su > 0.05 ? 2 : 3;
    open = P.hs < 0.1;
    mid0.copy(s).addScaledVector(line, u0);
    floorY[0] = s.y;
    floorY[1] = mid0.y;
    floorY[2] = h * e1.y;
    floorY[3] = h * e2.y;
    floorY[4] = at0.y;
    for (let n = 0; n < solids; n++) {
      const o = circle[n],
        j = J[SOLID[n]],
        c = j.position,
        m = m4.makeRotationFromQuaternion(turnBack[SOLID[n]]).elements;
      M3[0] = m[0];
      M3[1] = m[4];
      M3[2] = m[8];
      M3[3] = m[1];
      M3[4] = m[5];
      M3[5] = m[9];
      M3[6] = m[2];
      M3[7] = m[6];
      M3[8] = m[10];
      into(o, 0, s.x - c.x, s.y - c.y, s.z - c.z);
      into(o, 3, mid0.x - c.x, mid0.y - c.y, mid0.z - c.z);
      into(o, 6, h * e1.x, h * e1.y, h * e1.z);
      into(o, 9, h * e2.x, h * e2.y, h * e2.z);
      into(o, 12, at0.x - c.x, at0.y - c.y, at0.z - c.z);
    }
    best = cost(0);
    bestAt = 0;
    if (best >= 1e-3) {
      let k = 0;
      if (asked) {
        const c = cost(RING[asked], best);
        if (c < best) {
          best = c;
          k = asked;
        }
      }
      for (let i = 1; i < 36; i++) {
        const a = RING[i];
        if (0.05 * abs(a) > best) break;
        if (i === asked) continue;
        const c = cost(a, best);
        if (c < best || (c === best && i < k)) {
          best = c;
          k = i;
        }
      }
      asked = k;
      bestAt = RING[k];
    }
    for (let d = PI / 36; d > 0.008; d /= 2) {
      const a = bestAt;
      ask(a - d);
      ask(a + d);
    }
    const by = bestAt;
    want.copy(e1).multiplyScalar(cos(by)).addScaledVector(e2, sin(by));
    // In a hurry when he is about to cut into himself, and the long way round when the short one leads through the barrel.
    let way = 0,
      hurry = 0;
    if (known) {
      hurry = min(1, 2 * max(0, cost(was) - 0.25));
      const x = by - was - 2 * PI * Math.round((by - was) / (2 * PI)),
        y = x - 2 * PI * Math.sign(x);
      if (abs(x) > 0.9 && bad(y) + 0.4 < bad(x)) way = Math.sign(y);
    }
    lean('thin', s, b, want, 24 + 22 * hurry, way);
    reach(s, b, l1, l2, N1, mid, J.arm.quaternion, J.wrist.quaternion);
    me.cuts = best;
  }
  function fingers() {
    const relax = P.off * (P.name === 'die' ? 0 : 0.42);
    for (let i = 0; i < 3; i++) {
      const c = P['c' + (i > 1 ? 3 : i)] * (1 - relax * (0.8 + 0.15 * i)) - G.fan.x * (0.5 + 0.25 * i);
      J['finger' + i].rotation.x = 0.2 - 0.2 * min(1.02, c);
      J['tip' + i].rotation.x = (-min(1.0, c) * PI) / 2;
    }
    q.setFromUnitVectors(UP, thumbs[0][0]);
    q2.setFromUnitVectors(UP, thumbs[1][0]);
    J.thumb0.quaternion.copy(q).slerp(q2, P.th);
    q.invert().multiply(cq.setFromUnitVectors(UP, thumbs[0][1]));
    J.thumb1.quaternion.copy(q).slerp(cq.identity(), P.th);
  }
  // From a to b, always the same way round: slerp() takes the shorter one, and that changes while the glove tumbles.
  const turned = (a, b, k) => {
    const dot = max(-0.999, min(0.999, a.dot(b))),
      o = Math.acos(dot),
      x = sin((1 - k) * o) / sin(o),
      y = sin(k * o) / sin(o);
    return a.set(a.x * x + b.x * y, a.y * x + b.y * y, a.z * x + b.z * y, a.w * x + b.w * y).normalize();
  };
  const gripped = Q(),
    grip = { up: Q(), fore: Q(), fist: Q(), at: V() },
    BOT = V(),
    SHOULDER = V(),
    GOAL = V(),
    SOLE = [
      [-0.56, -0.7],
      [0.56, -0.7],
      [-0.56, 1.08],
      [0.56, 1.08],
    ];
  function apply(dt = 0) {
    past = dt;
    J.key.rotation.z = turn + G.key.x;
    const t = P.t,
      sk = P.shake,
      jit = (f, a) => a * sk * sin(t * f),
      bot = BOT.set(P.bx + jit(71, 0.02), P.by + G.by.x + jit(83, 0.015), P.bz),
      ch = J.chest,
      pel = J.pelvis,
      head = J.head;
    // Feet first: turned, and with the lowest corner where it should be.
    for (const i of [0, 1]) {
      const f = J[i ? 'footR' : 'footL'];
      f.rotation.set(P['p' + i], P['w' + i], P['r' + i], 'YXZ');
      let low = 0;
      if (P['p' + i] || P['r' + i])
        for (const [x, z] of SOLE) low = min(low, v.set(x, 0, z).applyQuaternion(f.quaternion).y);
      under[i] = -low;
      f.position.set(P['x' + i], max(P['y' + i] - low * (1 - ease((P['y' + i] - 0.2) / 0.8)), -low), P['z' + i]);
    }
    pel.rotation.set(P.brx, P.bry, P.brz + jit(61, 0.012), 'YXZ');
    // The saddle goes down until both standing legs reach; a foot in the air comes after him.
    const LONG = THIGH + SHIN - 0.012,
      stuck = P.name === 'recover' && P.s < 4.63,
      FAR = UPPER + (SLEEVE + OUT[1]) * K - 0.02;
    e.set(P.crx + G.cx.x, P.cry, P.crz + G.cz.x, 'YXZ');
    q2.copy(pel.quaternion).multiply(q.setFromEuler(e));
    for (let k = 0; k < 4; k++) {
      // A stuck fist does not give way: when the arm is at its end, it is he who is held.
      if (stuck) {
        v.set(0, WAIST - P.ch, 0)
          .applyQuaternion(pel.quaternion)
          .add(bot)
          .add(w.set(...BIG).applyQuaternion(q2));
        w.set(P.wx, P.wy + FIST, P.wz).sub(v);
        const L = w.length();
        if (L > FAR) bot.addScaledVector(w, (L - FAR) / L);
      }
      for (const i of [0, 1]) {
        const f = J[i ? 'footR' : 'footL'];
        ankle.set(0, ANKLE, 0).applyQuaternion(f.quaternion).add(f.position);
        v.set(i ? -HIP : HIP, -0.08, 0)
          .applyQuaternion(pel.quaternion)
          .add(bot);
        w.subVectors(ankle, v);
        const L = w.length();
        if (L > LONG) {
          w.multiplyScalar((L - LONG) / L);
          const hold = P.name === 'recover' ? 1 : 1 - ease(P['y' + i] / 0.3);
          bot.addScaledVector(w, hold);
          if (hold < 1) {
            f.position.addScaledVector(w, hold - 1);
            f.position.y = max(f.position.y, under[i]);
          }
        }
      }
    }
    // The barrel, never lower than what it lies on: tank, key, shoulder, saddle.
    e.set(P.crx + G.cx.x, P.cry, P.crz + G.cz.x, 'YXZ');
    ch.quaternion.copy(pel.quaternion).multiply(q.setFromEuler(e));
    J.arm.position.set(0, 0, 0);
    let sunk = 0;
    if (P.br < 0)
      for (let k = 0; k < 2; k++) {
        ch.position
          .set(0, WAIST - P.ch, 0)
          .applyQuaternion(pel.quaternion)
          .add(bot);
        pel.position.copy(bot);
        ch.updateMatrix();
        pel.updateMatrix();
        sunk = min(lowest(ch, ch.matrix), lowest(pel, pel.matrix), v.set(...SMALL).applyMatrix4(ch.matrix).y - 0.48);
        if (sunk < 0) bot.y -= sunk;
        else break;
      }
    pel.position.copy(bot);
    ch.position
      .set(0, WAIST - P.ch, 0)
      .applyQuaternion(pel.quaternion)
      .add(bot);
    const onChest = (o) => o.applyQuaternion(ch.quaternion).add(ch.position);
    // Legs. The knees go out over the toes.
    for (const i of [0, 1]) {
      const f = J[i ? 'footR' : 'footL'],
        s = i ? 'R' : 'L';
      hip[i]
        .set(i ? -HIP : HIP, -0.08, 0)
        .applyQuaternion(pel.quaternion)
        .add(bot);
      ankle.set(0, ANKLE, 0).applyQuaternion(f.quaternion).add(f.position);
      N.set(1, 0, i ? 0.35 : -0.35)
        .applyQuaternion(pel.quaternion)
        .add(v.set(1, 0, 0).applyQuaternion(f.quaternion));
      reach(hip[i], ankle, THIGH, SHIN, N, knee, J['thigh' + s].quaternion, J['shin' + s].quaternion);
      reach(
        hip[i],
        ankle,
        THIGH,
        SHIN,
        lean(s, hip[i], ankle, want.subVectors(knee, hip[i]), 30),
        knee,
        J['thigh' + s].quaternion,
        J['shin' + s].quaternion,
      );
      J['thigh' + s].position.copy(hip[i]);
      J['shin' + s].position.copy(knee);
    }
    // The head turns by itself; the neck only gives so much.
    head.position.copy(onChest(v.set(...NECK).add(w.set(P.tx, P.ty, P.tz))));
    e.set(P.hx + G.hx.x + jit(77, 0.012), P.hy + G.hy.x, P.hz + G.hz.x, 'YXZ');
    q.setFromEuler(e);
    const far = ch.quaternion.angleTo(q);
    if (far > 1.05) q.copy(cq.copy(ch.quaternion)).slerp(q2.setFromEuler(e), 1.05 / far);
    head.quaternion.copy(q);

    // ---- the big arm
    const up = J.upper,
      fore = J.fore,
      fist = J.fist;
    onChest(sh.set(...BIG));
    up.position.copy(sh);
    let ext = P.e;
    // The moment the latch opens the arm is still where he held it: it leaves from there. The same for the glove, further down.
    const lent = !P.d ? 1 : P.name === 'disarmed' ? 1 - ease((P.s - 0.13) / 0.26) : 0;
    if (lent > 0) {
      wr.set(P.kx, P.ky, P.kz);
      onChest(wr);
      wr.lerp(v.set(P.wx, P.wy + FIST, P.wz), P.aw);
      wr.x += jit(67, 0.03) * (1 - P.fl);
      N.set(P.nx, P.ny, P.nz);
      if (P.aw < 0.99) N.lerp(v.copy(N).applyQuaternion(ch.quaternion), 1 - P.aw);
      // Too far away: the piston lets some rod go. Too near is no trouble, the elbow bends.
      const far = wr.distanceTo(sh),
        need = (far - UPPER) / K - SLEEVE + 0.03;
      ext = min(OUT[1], max(ext, need));
      N0.copy(N);
      for (let k = 0; k < 6; k++) {
        N.copy(N0);
        reach(
          sh,
          wr,
          UPPER,
          (SLEEVE + ext) * K,
          lean('big', sh, wr, want.subVectors(wr, sh).cross(N), 20),
          el,
          up.quaternion,
          fore.quaternion,
        );
        fore.position.copy(el);
        fingers();
        along(lev, v.set(0, -1, 0), w.set(-1, 0, 0));
        lev.premultiply(q.setFromAxisAngle(v.set(1, 0, 0), P.fd)).premultiply(q.setFromAxisAngle(UP, P.fy));
        lev.premultiply(q2.copy(fore.quaternion).invert());
        e.set(P.fp, P.ft, P.fr);
        fist.quaternion.setFromEuler(e).slerp(lev, P.fl);
        // It is stuck in the floor only when it is meant to be.
        if (P.wy * P.aw < -0.02 && !P.bench) break;
        J.rod.position.y = SLEEVE + ext;
        fore.updateMatrix();
        const low = lowest(fore, fore.matrix);
        if (low > -0.004) break;
        wr.y -= low;
      }
    }
    if (P.d) {
      grip.up.copy(up.quaternion);
      grip.fore.copy(fore.quaternion);
      grip.fist.copy(fist.quaternion);
      grip.at.copy(fore.position);
      N.set(-1, 0, 0.2).applyQuaternion(ch.quaternion);
      v.set(P.vx + G.vx.x, P.vy, P.vz + G.vz.x).normalize();
      along(up.quaternion, d.copy(v), N);
      if (noArm()) {
        w.set(-0.35, -1, 0.1).normalize().applyQuaternion(ch.quaternion);
        along(up.quaternion, d.copy(w), N);
        up.quaternion.premultiply(q.setFromUnitVectors(w, v));
      } // never rolls over, wherever it points
      e.set(P.da, P.db, P.dc, 'YXZ');
      fore.quaternion.setFromEuler(e);
      fist.rotation.set(0.35 * P.off, 0, 0);
      fore.position.set(P.dx, 0, P.dz);
      ext = mix(OUT[0], ext, lent);
    }
    J.rod.position.y = SLEEVE + ext;
    J.crank.rotation.x = -(ext - OUT[0]) / PINION + G.ck.x + 0.6;
    if (P.ca) {
      const c = J.crank.rotation,
        x = -1.7 + 0.5 * G.ck.x - c.x;
      c.x += P.ca * (x - 2 * PI * Math.round(x / (2 * PI)));
    }
    fingers();
    if (P.br > 0) fist.quaternion.slerp(cq.identity(), ease(P.br / 0.6));
    if (P.d) {
      rest(fore, P.dy);
      if (lent > 0) {
        up.quaternion.slerp(grip.up, lent);
        fore.quaternion.slerp(grip.fore, lent);
        fist.quaternion.slerp(grip.fist, lent);
        fore.position.lerp(grip.at, lent);
        fore.position.y += 0.3 * sin(PI * lent);
        fore.updateMatrix();
        fore.position.y -= min(0, lowest(fore, fore.matrix));
      }
    }

    // ---- the little arm
    const s = onChest(SHOULDER.set(...SMALL));
    J.arm.position.copy(s);
    const hand = P.g ? J.hand : J.glove,
      palm = P.g ? 0.24 * BARE : 0.42 * MITT,
      goal = onChest(GOAL.set(P.sx + G.sx.x, P.sy + G.sy.x, P.sz));
    goal.lerp(v.set(P.ux, P.uy, P.uz), P.su);
    const inFore = (o) => o.multiplyScalar(K).applyQuaternion(fore.quaternion).add(fore.position);
    if (P.so > 0) goal.lerp(inFore(v.set(P.ox, P.oy, P.oz)), P.so);
    if (P.sf > 0) {
      v.set(P.qx, P.qy, P.qz).applyQuaternion(fist.quaternion);
      v.y += SLEEVE + ext;
      goal.lerp(inFore(v), P.sf);
    }
    if (P.sk > 0) {
      v.set(...GRIP)
        .applyQuaternion(J.crank.quaternion)
        .add(w.set(...CRANK));
      goal.lerp(inFore(v), P.sk);
    }
    if (P.hs > 0)
      goal.lerp(v.set(P.px, P.py, P.pz).multiplyScalar(HEAD).applyQuaternion(head.quaternion).add(head.position), P.hs);
    N.set(P.mx, P.my, P.mz).applyQuaternion(ch.quaternion);
    e.set(P.gp, P.gy, P.gr);
    q2.setFromEuler(e);
    HAND.copy(goal);
    if (!cut) HAND.add(shove.now);
    for (const n of SOLID) turnBack[n].copy(J[n].quaternion).invert();
    const thick = P.g ? 0.24 : 0.48;
    let deep = 0;
    for (let k = 0; k < 4 || (k < 12 && deep < -0.03); k++) {
      HAND.y = max(HAND.y, 0.36);
      if (k > 1 && wrWas.distanceToSquared(HAND) < 1e-9) break;
      wrWas.copy(HAND);
      wr.copy(HAND);
      around(s, wr, N, el);
      hand.quaternion.copy(J.wrist.quaternion).multiply(q2);
      HAND.copy(goal).sub(v.set(0, palm, 0).applyQuaternion(hand.quaternion));
      // Neither glove nor wrist goes through him on the way. What lies between goal and wrist changes softly, so the hand never leaps.
      w.copy(HAND);
      clear(w, 0.36);
      d.set(0, palm, 0).applyQuaternion(hand.quaternion);
      w.add(d);
      clear(w, thick);
      w.sub(d).sub(goal);
      if (cut) shove.next.copy(w);
      else shove.next.lerpVectors(shove.now, w, 1 - exp(-past * 26));
      HAND.copy(goal).add(shove.next);
      if (k) {
        hand.position.copy(HAND);
        hand.updateMatrix();
        deep = lowest(hand, hand.matrix);
        HAND.y -= min(0, deep - 0.02);
      }
    }
    J.wrist.position.copy(el);
    hand.position.copy(wr);
    me.miss = hypot(wr.x - HAND.x, wr.y - HAND.y, wr.z - HAND.z);
    J.hand.visible = !!P.g;
    J.glove.visible = true;
    J.mitt.rotation.x = -P.gc * 1.75 + 0.1;
    J.digits.rotation.x = -P.dg * 1.7;
    if (P.g) {
      e.set(P.la, P.lb, P.lc, 'YXZ');
      J.glove.quaternion.setFromEuler(e);
      J.glove.position.set(P.lx, 0, P.lz);
      rest(J.glove, P.ly);
      const on = P.name === 'disarmed' ? 1 - ease((P.s - 4.01) / 0.2) : 0;
      if (on > 0) {
        if (gripped.dot(hand.quaternion) < 0)
          gripped.set(-hand.quaternion.x, -hand.quaternion.y, -hand.quaternion.z, -hand.quaternion.w);
        else gripped.copy(hand.quaternion);
        J.glove.quaternion.copy(turned(J.glove.quaternion, gripped, on));
        J.glove.position.lerp(wr, on);
      }
    }
    J.bench.visible = J.peg.visible = !!P.bench;
    J.bench.position.set(PEG[0] + P.jx, P.jy, PEG[2] + P.jz);
    J.bench.rotation.set(0, P.ja, 0);
    J.peg.position.set(PEG[0] + P.jx, 1.1 - P.peg + P.jy, PEG[2] + P.jz);
    J.peg.rotation.set(0, P.ja, 0);
    if (P.br >= 0) burst(P.br);
    // The hole he has made: broken floor stands up round the fist as long as it is stuck, and settles when it is out.
    const h = P.name === 'strike' ? ease((P.s - 0.23) / 0.07) : P.name === 'recover' ? 1 - ease((P.s - 5.28) / 1.1) : 0;
    J.hole.visible = h > 0.01;
    J.hole.position.set(FX, 0, HOLE);
    J.hole.scale.set(0.75 + 0.25 * h, max(0.01, h), 0.75 + 0.25 * h);
    J.hole.rotation.set(0, 0, 0);
    J.all.rotation.set(0, 0, 0);
    J.all.position.set(0, 0, 0);
    live.dizzy = P.dizzy;
    const F = me.face;
    if (F) {
      F.express(P.mood);
      F.look?.(max(-1, min(1, P.look)), max(-1, min(1, P.up)));
      F.brow = P.brow;
      F.glow = P.glow;
      F.flash = clamp01(S.flash ?? 0);
      F.reduce = !!S.reduce;
    }
    for (const h of Object.values(bent)) {
      h.now.copy(h.next);
      h.v = h.nv;
    }
    shove.now.copy(shove.next);
    if (!Number.isFinite(shove.now.lengthSq())) shove.now.set(0, 0, 0);
    cut = false;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }

  // Into toy parts. Each flies, bounces, and lies as it would lie; the great fist comes down last and stands on its knuckles.
  const FLY = {
    // part: [x, z where it comes to rest, upward speed, turns, axis, how it lies]
    chest: [0.4, -1.5, 6, 1, [1, 0, 0.3], [-1.45, 0.3, 0]],
    head: [1.7, 1.9, 9, 1, [1, 0.2, 0], [-0.25, 0.25, 0.0]],
    pelvis: [-0.7, -3.4, 7, 2, [0, 0.3, 1], [0.4, 0.5, 1.5]],
    upper: [-3.9, -1.6, 8, 1, [0.4, 0, 1], [1.4, 0.8, 0]],
    fore: [-2.3, 1.4, 15, 1, [1, 0, 0.1], [PI, 0.25, 0]],
    thighL: [3.3, -1.2, 9, 2, [1, 0, 1], [1.5, 1.2, 0]],
    shinL: [4.0, 0.4, 7, 2, [0, 0, 1], [1.5, 2.2, 0]],
    footL: [2.6, 3.4, 10, 1, [1, 0, 0], [0, 0.7, 0]],
    thighR: [-2.6, -3.0, 8, 2, [1, 0, 0], [1.5, -0.7, 0]],
    shinR: [-4.4, 0.6, 10, 1, [0, 1, 1], [1.5, 0.3, 0]],
    footR: [-0.2, 3.6, 8, 1, [1, 0.3, 0], [0, -0.6, 3.1]],
    arm: [3.2, -2.8, 10, 2, [0, 0.3, 1], [1.5, -0.6, 0]],
    wrist: [4.3, 2.3, 9, 2, [1, 0, 0.3], [1.5, 1.9, 0]],
    glove: [0.6, 2.9, 12, 2, [1, 0, 0.5], [-1.5, 0.4, 0]],
  };
  // When the fist is down, everything near it hops: [how fast up]. `down` is worked out from its own flight.
  const HOP = { head: 4.4, glove: 3.6, footR: 2.8, shinR: 3.2, footL: 2.2, upper: 2.4, thighR: 1.8, chest: 1.6 };
  let down = 1.25;
  const ax = V();
  function burst(t) {
    for (const [name, [x, z, vy, turns, axis, lie]] of Object.entries(FLY)) {
      const j = J[name],
        heavy = name === 'fore',
        g = 24,
        k = 1 - exp(-t * (heavy ? 1.9 : 3.2)),
        done = heavy ? ease(t / 1.32) : ease(t / ((2 * vy) / g + 0.45));
      q.copy(j.quaternion);
      e.set(...lie, 'YXZ');
      q2.setFromEuler(e);
      w.copy(j.position);
      j.updateMatrix();
      m4.copy(j.matrix).setPosition(0, 0, 0);
      const low0 = lowest(j, m4),
        h0 = max(0, j.position.y + low0);
      j.quaternion
        .copy(q)
        .slerp(q2, done)
        .premultiply(cq.setFromAxisAngle(ax.set(...axis).normalize(), 2 * PI * turns * (1 - (1 - done) ** 1.4)));
      let u = t,
        v0 = vy,
        h = h0,
        T1 = (v0 + sqrt(v0 * v0 + 2 * g * h0)) / g;
      if (heavy) down = T1;
      if (u < T1) h = h0 + v0 * u - (g * u * u) / 2;
      else {
        u -= T1;
        v0 = (g * T1 - vy) * (heavy ? 0.14 : 0.36);
        h = 0;
        for (let b = 0; b < 4; b++) {
          const T2 = (2 * v0) / g;
          if (u < T2) {
            h = v0 * u - (g * u * u) / 2;
            break;
          }
          u -= T2;
          v0 *= 0.36;
        }
      }
      j.position.x = mix(w.x, x, k / (1 - exp(-2.2 * (heavy ? 1.9 : 3.2))));
      j.position.z = mix(w.z, z, k / (1 - exp(-2.2 * (heavy ? 1.9 : 3.2))));
      if (t > 2.2) {
        j.position.x = x;
        j.position.z = z;
      }
      const hop = HOP[name],
        a = t - down;
      if (hop && !noArm() && a > 0 && a < (2 * hop) / g) {
        h = max(h, hop * a - (g * a * a) / 2);
        j.quaternion.premultiply(
          cq.setFromAxisAngle(ax.set(1, 0, 0.6).normalize(), 0.05 * hop * sin((PI * a * g) / (2 * hop))),
        );
      }
      rest(j, max(0, h));
    }
  }

  // His clock was set back: a new life. Springs, key and face stand as on the first day, or he would never look quite the same again.
  const SPRINGS = Object.values(G);
  function again() {
    for (const s of SPRINGS) {
      s.x = s.v = 0;
      s.was = null;
    }
    clicks = turn = winks = 0;
    speed = null;
    stepOf.fill(0);
    frown = P.sad;
    mine.length = 0;
    const F = me.face;
    if (F?.settle) {
      F.express(P.mood, 1, true);
      F.look?.(max(-1, min(1, P.look)), max(-1, min(1, P.up)));
      F.brow = P.brow;
      F.glow = P.glow;
      F.flash = 0;
      F.settle();
    }
  }
  // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows joint by joint (gravitydrop/seam.js), so his own fade is off then.
  let downed = false;
  const seam = makeSeam(
    me,
    'chest>head chest>pelvis>thigh*>shin*>foot* chest>upper>fore chest>arm>wrist>hand wrist>glove',
  );
  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle', mode = '', extra } = s,
      tag =
        k + mode + (extra?.act ?? '') + (k !== 'idle' ? '' : (s.move ?? 0) >= 0.01 ? 'go' : extra?.calm ? 'calm' : ''),
      old = P,
      anew = t < wasT,
      fresh = tag !== wasK || anew;
    cut ||= anew || t - wasT > 0.12;
    if (fresh) calmAt = t;
    aim(s); // he stands four seconds before he plays about
    if (fresh) {
      fade = wasK === 'idlego' ? 0.3 : 0.14;
      downed = seam.next(s, wasK, wasT);
      from =
        !downed &&
        t >= wasT &&
        t - wasT < 0.12 &&
        k !== 'strike' &&
        old.br < 0 &&
        old.d === P.d &&
        old.g === P.g &&
        old.bench === P.bench
          ? old
          : null;
      start = t;
      seen = {};
    }
    if (anew) again();
    wasK = tag;
    wasT = t;
    const left = from ? 1 - ease((t - start) / fade) : 0;
    if (left > 0) {
      const goal = P,
        step = (x, z, y) =>
          goal[y] < 0.01 && hypot(goal[x] - from[x], goal[z] - from[z]) > 0.04 ? 0.2 * sin(PI * left) : 0,
        up = [step('x0', 'z0', 'y0'), step('x1', 'z1', 'y1')];
      for (const f of SOFT) P[f] = mix(P[f], from[f], left);
      P.y0 += up[0];
      P.y1 += up[1];
    }
    seam.free();
    apply();
    seam.mend(S.time ?? 0);
  }

  // ---- time passes
  const puff = (o) => me.fx?.emit('puff', { on: me.root, x: 0, y: 0.1, z: 0, ...o }),
    slam = (o) => me.fx?.emit('slam', { on: me.root, x: 0, y: 0.02, z: 0, ...o }),
    once = (id, when, f) => {
      if (when && !seen[id]) {
        seen[id] = 1;
        f();
      }
    };
  const rattle = (k) => {
    G.key.v += 6 * k;
    G.fan.v += 1.2 * k;
    G.ck.v += 5 * k;
    G.hx.v += 1.4 * k;
  };
  const EVENTS = {
    strike: (s) =>
      once('hit', s >= 0.24, () => {
        slam({ x: FX, z: 3.5, r: 2.1 });
        slam({ x: FX, z: 3.5, r: 1.1, star: false });
        puff({ x: FX, y: 0, z: 4.0, n: 9, r: 0.22, speed: 3.6 });
        rattle(2.4);
      }),
    wind: (s) => {
      for (let i = 0; i < 3; i++)
        if (i !== 1 || !bareHand())
          once('c' + i, s > 1.31 + i * 0.17, () => {
            rattle(i > 1 ? 1.5 : 0.9);
            G.ck.v += 6;
            me.fx?.emit('sparks', { on: J.fore, x: -1.1, y: 1.3, z: 0.3, n: i > 1 ? 9 : 5, speed: 2.5 });
          });
      once('low', s > 1.91, () => {
        puff({ x: -2.9, z: 2.6, n: 6, r: 0.2 });
        rattle(1);
      });
      once('free', s > 2.13, () => puff({ x: -2.9, z: 2.6, n: 5, r: 0.18 }));
      once('up', s > 2.46, () => me.fx?.emit('puff', { on: J.fore, x: 0, y: 2.2, z: 0, kind: 'steam', n: 5, r: 0.2 }));
    },
    windthin: (s) => EVENTS.wind(s),
    windbare: (s) => {
      once('oh', s > 0.9, () => {
        rattle(1.2);
        G.vx.v -= 5;
      });
      once('back', s > 2.5, () => rattle(1));
    },
    strikebare: (s) =>
      once('hit', s >= 0.24, () => {
        slam({ x: 1.35, z: 4.4, r: 0.6, cracks: false, star: false });
        puff({ x: 1.35, z: 4.4, n: 5, r: 0.14, speed: 1.6 });
        rattle(1.2);
      }),
    recoverbare: (s) => {
      once('ow', s > 0.84, () => rattle(1.4));
      for (const [i, at] of [2.5, 3.24].entries())
        once('b' + i, s > at, () =>
          me.fx?.emit('puff', {
            on: J.head,
            x: 0.2,
            y: -0.25,
            z: 1.0,
            kind: 'steam',
            n: 5,
            r: 0.13,
            dir: [0.2, -0.3, 1],
          }),
        );
      once('sit', s >= 4.1, () => {
        puff({ z: -1.0, n: 10, r: 0.26, speed: 2 });
        rattle(2.2);
      });
      once('up', s > 6.3, () => rattle(1));
    },
    windshotbare: (s) =>
      once('slap', s > 1.13, () => {
        me.fx?.emit('clink', { on: J.chest, x: -0.4, y: 1.2, z: 1.6, r: 0.4 });
        rattle(1.6);
        G.cx.v += 1;
      }),
    strikeshotbare: (s) => {
      once('go', s > 0.05, () => {
        puff({ z: -0.8, n: 6, r: 0.18 });
        rattle(1);
      });
      once('hit', s >= 0.4, () => {
        slam({ x: 0.1, z: 3.0, r: 1.0, cracks: false, star: false });
        puff({ x: 0.1, z: 3.2, n: 12, r: 0.28, speed: 2.4 });
        rattle(2.6);
      });
    },
    laughbare: (s) => {
      for (const [i, at] of [0.4, 0.76, 1.12].entries())
        once('b' + i, s >= at, () => {
          rattle(0.8);
          me.fx?.emit('clink', { on: J.chest, x: -1.1, y: 1.2, z: 1.4, r: 0.3 });
        });
    },
    recover: (s) => {
      once('ring2', s > 0.1, () => slam({ x: FX, z: 3.5, r: 3.0, cracks: false, star: false }));
      for (const [i, at] of [1.1, 1.88, 2.4].entries())
        once('t' + i, s > at, () => {
          rattle(1);
          puff({ x: FX, z: 3.0, n: 3, r: 0.16 });
        });
      for (let i = 0; i < 3; i++)
        once('r' + i, s > CLICK[i] + 0.19, () => {
          rattle(0.9 + 0.5 * i);
          me.fx?.emit('sparks', { on: J.fore, x: 0, y: 2.3, z: 0, n: 5, speed: 2 });
        });
      once('pop', s > 4.63, () => {
        me.fx?.emit('chips', { on: me.root, x: FX, y: 0.2, z: 3.5, n: 12, colors: ['black', 'steel'], speed: 4.5 });
        puff({ x: FX, z: 3.5, n: 8, r: 0.3 });
        rattle(2);
      });
      once('land', s > 4.9, () => {
        puff({ z: -2.4, n: 12, r: 0.32, speed: 2.6 });
        rattle(2.5);
      });
      once('thump', s >= THUMP, () => {
        slam({ x: -3.7, z: -1.5, r: 1.2, cracks: false });
        puff({ x: -3.7, z: -1.3, n: 12, r: 0.3, speed: 2.8 });
        rattle(2.4);
      });
      once('over', s >= OVER, () => {
        puff({ x: -3.2, z: 1.7, n: 8, r: 0.24 });
        puff({ z: 0, n: 5, r: 0.18 });
        rattle(1.6);
      });
      once('steam', s > 4.98, () =>
        me.fx?.emit('puff', { on: J.head, x: 0, y: -0.2, z: 1, kind: 'steam', n: 4, r: 0.16 }),
      );
    },
    strikeshot: (s) => {
      once('go', s > 0.01, () => {
        me.fx?.emit('puff', { on: J.fore, x: 0, y: 2.3, z: 0, kind: 'steam', n: 8, r: 0.24 });
        me.fx?.emit('sparks', { on: J.fore, x: 0, y: 2.3, z: 0, n: 14, speed: 5 });
        rattle(2);
      });
      once('hit', s > 0.4, () => {
        slam({ x: -2.0, z: 5.0, r: 1.3 });
        puff({ x: -2.0, z: 5.0, n: 8 });
      });
    },
    recovershot: (s) => {
      once('bonk', s > 0.23, () => {
        me.fx?.emit('clink', { on: J.fore, x: 0, y: 2.2, z: 0.6, r: 0.5 });
        puff({ x: 0.4, z: 3.2, n: 8 });
        rattle(2.4);
      });
      for (const [i, [at, x, z]] of [
        [1.78, -2.4, 3.2],
        [2.62, -2.8, 1.7],
        [2.97, -3.1, 0.4],
      ].entries()) {
        once('s' + i, s > at - 0.12, () => puff({ x, z: z + 1.4, n: 4, r: 0.15 }));
        once('d' + i, s >= at, () => {
          puff({ x, z, n: 6, r: 0.2 });
          rattle(1.2);
          G.by.v -= 0.8;
        });
      }
    },
    fidget: (s) => {
      once('breath', s > 2.42 && s < 3, () =>
        me.fx?.emit('puff', { on: J.head, x: 0, y: -0.25, z: 1.0, kind: 'steam', n: 5, r: 0.13, dir: [0, -0.2, 1] }),
      );
      once('glint', s > 4.5 && s < 4.7, () =>
        me.fx?.emit('sparks', { on: J.fist, x: 0, y: 1.6, z: 0.3, n: 6, speed: 1.4, life: 0.4 }),
      );
      once('drop', s > 8.27 && s < 8.6, () => {
        puff({ x: -2.7, z: 1.4, n: 7 });
        rattle(1.8);
      });
      if (s < 0.4) seen = {};
    },
    laugh: (s) => {
      for (const [i, at] of [0.4, 0.76, 1.12, 1.6].entries())
        once('b' + i, s >= at, () => {
          rattle(i > 2 ? 2.6 : 1);
          if (i > 2) {
            me.fx?.emit('puff', { on: J.head, x: 0, y: -0.3, z: 1.1, kind: 'steam', n: 9, r: 0.2, dir: [0, 0.2, 1] });
            me.fx?.emit('clink', { on: J.chest, x: -0.3, y: 0.5, z: 1.7, r: 0.5 });
          }
        });
      once('down', s > 1.94, () => puff({ x: 1, z: -0.4, n: 4 }));
    },
    panic: (s) => {
      for (const [i, at] of [0.42, 0.66].entries()) once('t' + i, s > at, () => rattle(1));
      if (!noArm())
        once('back', s >= 1.58, () => {
          me.fx?.emit('clink', { on: J.fore, x: 0.9, y: 0.6, z: 0.4, r: 0.45 });
          puff({ x: 0, z: -0.6, n: 7 });
          rattle(2.4);
        });
    },
    gasp: (s) => once('l', s > 0.26, () => puff({ n: 5, z: -0.7 })),
    stun: (s) =>
      once('l', s > 0.3, () => {
        puff({ n: 6, z: -0.6 });
        rattle(1.5);
      }),
    disarmed: (s) => {
      once('off', s > 0.13, () => {
        me.fx?.emit('sparks', { on: J.upper, x: 0, y: UPPER0, z: 0, n: 16, speed: 4 });
        me.fx?.emit('chips', { on: J.upper, x: 0, y: UPPER0, z: 0, n: 8, colors: ['brass', 'red'] });
        G.vx.v -= 8;
      });
      if (!noArm())
        once('thud', s > 0.55, () => {
          puff({ x: -3.8, z: 0.8, n: 12, r: 0.32, speed: 2.4 });
          slam({ x: -4, z: 1.2, r: 0.9, cracks: false });
        });
      once('fall', s > 0.95, () => {
        puff({ x: 2.6, z: -0.2, n: 12, r: 0.32, speed: 2.4 });
        rattle(2.4);
      });
      once('glove', s > 4.01, () => {
        me.fx?.emit('clink', { on: J.hand, x: 0, y: 0.3, z: 0.3, r: 0.45 });
        me.fx?.emit('chips', { on: J.hand, n: 5, colors: ['blue'] });
        G.sx.v += 4;
      });
      once('gl', s > 4.66, () => puff({ x: 4.2, z: 1.4, n: 3, r: 0.14 }));
    },
    helps: (s) => {
      for (const [i, at] of [1.0, 1.75, 2.4].entries())
        once('t' + i, s >= at, () => {
          me.fx?.emit('sparks', { on: J.peg, y: 0.15, n: 3, speed: 1.3, life: 0.3 });
          G.key.v += 2;
        });
    },
    surrender: (s) => once('sit', s > 0.32, () => puff({ z: -0.8, n: 5, r: 0.2 })),
    die: (s) => {
      once('crack', s > 0.02, () => me.fx?.emit('chips', { on: J.chest, y: 1.4, z: 1.4, n: 8 }));
      for (let i = 0; i < 4; i++)
        once('s' + i, s > 0.15 + i * 0.12, () =>
          me.fx?.emit('sparks', {
            on: J.chest,
            x: [1.5, -1.4, 0.4, 0][i],
            y: [1, 1.6, 2.4, 0.6][i],
            z: [0.6, 0.8, 0.9, 1.3][i],
            n: 9,
            speed: 3,
          }),
        );
      once('boom', s >= 0.6, () => {
        puff({ y: 2.6, z: -0.3, n: 16, r: 0.42, speed: 4, kind: 'steam' });
        me.fx?.emit('chips', { on: me.root, y: 2.6, n: 18, speed: 6, colors: ['red', 'blue', 'yellow'] });
        me.fx?.emit('sparks', { on: me.root, y: 2.8, n: 24, speed: 7 });
      });
      if (!noArm())
        once('fist', s >= 0.6 + down - 0.009, () => {
          const { x, z } = J.fore.position;
          slam({ x, z, r: 1.5 });
          puff({ x, z, n: 11, r: 0.26 });
        });
    },
  };
  // No mood of the kit has a mouth turned down: the same mouth, upside down. The outline is written only when it changes, so the last one we read is kept.
  const MOUTH = [68, 108],
    mine = [],
    raw = [];
  let frown = 0;
  function mouth(dt) {
    const u = me.face?.uniforms,
      L = u?.uP?.value;
    if (!L) return;
    frown += (P.sad - frown) * (1 - exp(-dt * 30));
    if (abs(P.sad - frown) < 0.01) frown = P.sad;
    const n = u.uL.value[2].y,
      B = u.uB.value[2];
    let lo = 1e9,
      hi = -1e9;
    if (mine.n !== n || mine.some((y, i) => y !== L[MOUTH[0] + i].y)) {
      raw.length = 0;
      for (let i = 0; i < n; i++) raw.push(L[MOUTH[0] + i].y);
    }
    for (const y of raw) {
      lo = min(lo, y);
      hi = max(hi, y);
    }
    mine.length = 0;
    mine.n = n;
    raw.forEach((y, i) => mine.push((L[MOUTH[0] + i].y = mix(y, lo + hi - y, frown))));
    if (frown) {
      B.y = lo;
      B.w = hi;
    }
  }
  const root = V(),
    rootWas = V();
  const stepOf = [0, 0, 0];
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const k = P.calm;
      root.copy(me.root.position).divideScalar(me.root.scale.x || 1);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 12 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      run(G.cx, dt, P.crx + P.brx);
      run(G.cz, dt, P.crz + P.brz);
      run(G.by, dt, 0);
      run(G.hx, dt, P.hx + 0.5 * P.brx);
      run(G.hy, dt, P.hy);
      run(G.hz, dt, P.hz + 0.4 * P.brz);
      run(G.fan, dt, 0);
      run(G.ck, dt, 0);
      run(G.sx, dt, P.sx);
      run(G.sy, dt, P.sy);
      run(G.vx, dt, P.bx + P.brz * -2);
      run(G.vz, dt, P.bz + P.brx);
      clicks += dt * k * ({ wind: 3.2, strike: 4, panic: 5 }[S.phase] ?? 1.3);
      if (!Number.isFinite(clicks)) clicks = 0;
      const want = floor(clicks) * (PI / 4);
      turn = want;
      run(G.key, dt, want);
      EVENTS[P.name]?.(P.s ?? 0);
      if (S.move > 0.1 && S.phase === 'idle')
        [P.wy, P.y0, P.y1].forEach((y, i) => {
          if (!i && noArm()) return;
          const down = y < 0.005;
          if (down && !stepOf[i]) {
            puff(i ? { x: i > 1 ? -0.9 : 1, z: 0.3, n: 3, r: 0.14 } : { x: -2.7, z: 2.4, n: 6, r: 0.22 });
            if (!i) rattle(0.9);
            G.by.v -= i ? 0.4 : 0.9;
          }
          stepOf[i] = down ? 1 : 0;
        });
      const b = floor(((S.time ?? 0) + 0.7) / 3.1);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face?.blink?.();
      }
      seam.free();
      apply(dt);
      seam.mend(S.time ?? 0);
    }
    me.face?.tick?.(dt);
    mouth(dt);
  }
  J.upper.scale.setScalar(K);
  J.head.scale.setScalar(HEAD);
  J.fore.scale.setScalar(K);
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.cx.v += 2.5 * z * power;
      G.cz.v -= 2.5 * x * power;
      G.hx.v += 3 * z * power;
      G.hz.v -= 3 * x * power;
      rattle(1.5 * power);
    },
  };
}
