// The pose: a list of plain numbers (`BASE`). Every clip is a track of poses, so any moment can be drawn alone; play() mixes the one between two keys.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { OUT } from './model.js';
const { PI, abs, exp, hypot, max, min, sin, sqrt } = Math;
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
const KEYS = Object.keys(BASE),
  WHOLE = new Set(['d', 'g', 'bench', 'br']); // there or not, never halfway
export const SOFT = KEYS.filter((k) => typeof BASE[k] === 'number' && !WHOLE.has(k)); // all that may lie between two keys
export const EASE = {
  io: ease,
  in: (u) => u * u,
  in3: (u) => u * u * u,
  out: (u) => 1 - (1 - u) ** 2,
  lin: (u) => u,
  back: (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2,
  tug: (u) => EASE.back(ease(u)),
  hold: () => 0,
};
// Keys: [second, what changes, how]. What a key does not say stays as it was.
export function track(...keys) {
  let was = { ...BASE };
  return keys.map(([t, o, e = 'io', flag = '']) => {
    was = { ...was, ...o };
    return { t, p: was, e: EASE[e], flag };
  });
}
// The numbers of his left foot and his right one.
export const FOOT = [
  { x: 'x0', y: 'y0', z: 'z0', p: 'p0', w: 'w0', r: 'r0' },
  { x: 'x1', y: 'y1', z: 'z1', p: 'p1', w: 'w1', r: 'r1' },
];
const stride = (a, b, F) =>
  a[F.y] < 0.01 && b[F.y] < 0.01 ? hypot(b[F.x] - a[F.x], b[F.z] - a[F.z]) + 0.4 * abs(b[F.w] - a[F.w]) : 0;
export function fill(P, a) {
  for (let i = 0; i < KEYS.length; i++) P[KEYS[i]] = a[KEYS[i]];
  P.off = 0;
  P.s = undefined;
  return P;
}
// The moment t of a track, into P.
export function play(P, l, t) {
  let i = 0;
  while (i < l.length - 1 && t >= l[i + 1].t) i++;
  const A = l[i],
    B = l[min(i + 1, l.length - 1)],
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
  steps(P, a, b, u, B.flag);
  if (B.flag !== 'drag') liftFist(P, a, b, k);
  return P;
}
// Whoever has to be somewhere else picks up his foot, one after the other; the same for the fist.
function steps(P, a, b, u, flag) {
  const near0 = stride(a, b, FOOT[0]),
    near1 = stride(a, b, FOOT[1]),
    both = near0 > 0.02 && near1 > 0.02 && flag !== 'jump';
  for (let f = 0; f < 2; f++) {
    const go = f ? near1 : near0,
      F = FOOT[f];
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
}
function liftFist(P, a, b, k) {
  if (a.aw > 0.99 && b.aw > 0.99 && abs(a.wy) < 0.01 && abs(b.wy) < 0.01) {
    const m = hypot(b.wx - a.wx, b.wz - a.wz);
    if (m > 0.02) P.wy = min(0.7, 0.12 + m * 0.3) * sqrt(max(0, sin(PI * k)));
  }
}

// ---- for what a track cannot say
export const bump = (t, a, b, c = b, d = b + (b - a)) =>
  t < a || t > d ? 0 : t < b ? ease((t - a) / (b - a)) : t <= c ? 1 : 1 - ease((t - c) / (d - c));
export const during = (t, a, b, f = 0.08) => ease((t - a) / f) * ease((b - t) / f); // fades in and out: no shaking may start or stop in one picture
export const hit = (t, at, fall) => (t < at ? 0 : exp(-(t - at) / fall));

// The little hand back on his hip.
export const ONHIP = {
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
