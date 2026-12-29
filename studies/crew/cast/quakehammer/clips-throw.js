// Hammer throw: he swings himself round by his own head, and cannot stop where he wants to.
import { PI, abs, beat, cos, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { cue, put, toWrist } from './pose.js';
import { D } from './times.js';
const { exp } = Math;

const GO = 1.25, // off he goes, the boots bite, he turns to where you really are
  STOP = 3.0,
  TURN = 1.53;
export function whirl(him, u) {
  const { P } = him,
    { F } = P;
  const set = ease(u / 0.35),
    k = clamp01((u - GO) / (STOP - GO - 0.03)),
    spin = k * k * (1.9 - 0.9 * k),
    e = u - STOP,
    out = set * (1 - ease((e - 0.15) / 0.35)),
    rev = ease((u - GO) / 0.3) * (1 - ease((e + 0.28) / 0.28));
  // Twice to and fro for swing, then five half turns: he ends with his back to you. Boots and hip go first, the heavy head trails until about 1.6 and stays a little behind.
  const swing = -0.75 * beat(u, 0.3, 0.52, 0.56, 0.78) + 0.55 * beat(u, 0.56, 0.78, 0.82, 1.02),
    hip = swing - 1.05 * beat(u, 0.82, 1.08, 1.16, GO + 0.06),
    pump = swing - 1.05 * beat(u, 0.82, 1.08, GO, 1.75);
  P.turn = 5 * PI * spin;
  P.ry = 0.35 * hip;
  P.hy = 0.35 * pump;
  // The boots bite, the head flies on, comes back past the middle and settles.
  const over =
    e > 0
      ? (1.5 * sin(8 * e) * exp(-4.5 * e) - 0.16 * exp(-20 * e)) * (1 - ease((e - 0.5) / 0.15))
      : -0.16 * rev - (k > 0.5 ? 0.16 * (1 - rev) : 0);
  toWrist(P, 1.5 * pump, mix(3.35, 3.2, rev), mix(1.25, 3.0, rev), out);
  turnWrist(P, over);
  P.hy += over;
  if (e > 0) P.ry += 0.5 * (over + 0.16 * exp(-20 * e));
  P.tw = (PI / 2) * out;
  P.hp = 0.05;
  P.rx = 0.16 * out - 0.45 * rev;
  P.z = -0.35 * rev;
  P.y = -0.12 * out + 0.12 * rev;
  P.rz = 0.12 * pump;
  if (rev > 0.01)
    for (const i of [0, 1])
      put(P, i, 0.3 * rev, 0.08 * ease(rev * 8) + 0.42 * rev * abs(sin(u * 15 + i * 1.2)), -0.3 * rev, 0);
  F.mood = u < GO ? 'grit' : u < STOP ? 'bellow' : 'dazed';
  F.brow = -1;
  F.glow = rev;
  for (let i = 1; i < 6; i++) cue(P, 'swing' + i, spin * 5 > i - 0.6);
  cue(P, 'scrape', u > 0.3);
  cue(P, 'heave', u > GO);
  cue(P, 'halt', u > STOP);
  if (e <= 0) return;
  halt(P, e, over);
  search(P, e);
  if (e > TURN) follow(P, e - TURN, u >= D.throw);
}
// The wrist turned about the middle of his body.
function turnWrist(P, a) {
  const c = cos(a),
    n = sin(a),
    x = P.wx,
    z = P.wz + 0.9;
  P.wx = x * c + z * n;
  P.wz = z * c - x * n - 0.9;
}
function halt(P, e, over) {
  const jerk = beat(e, 0, 0.1, 0.16, 0.45);
  P.rx += 0.3 * jerk;
  P.hp += 0.15 * jerk;
  P.rz = -0.2 * over;
  // One boot is pulled along and has to go back.
  const f = clamp01((e - 0.03) / 0.14),
    g = clamp01((e - 0.3) / 0.16);
  put(
    P,
    0,
    0.6 * (ease(f) - ease(g)),
    0.22 * hop(f) + 0.26 * hop(g),
    0.2 * hop(g),
    0.15 * (ease(f) - ease(g)),
    -0.16 + 0.35 * (ease(f) - ease(g)),
  );
  cue(P, 'stamp0', g >= 1);
}
// Got him! ... Where is he? Left. Right. And then far round over his own shoulder: oh. There.
function search(P, e) {
  const { F } = P;
  const a = beat(e, 0.55, 0.65, 0.82, 0.9),
    b = beat(e, 0.88, 0.96, 1.05, 1.12),
    c = ease((e - 1.12) / 0.14);
  P.hy += 0.5 * a - 0.5 * b + (PI - 0.7) * c;
  P.wx += 0.8 * a - 0.8 * b + 2.3 * c;
  P.wz -= 0.7 * c;
  P.wy += 0.6 * c;
  P.ry += 0.7 * c;
  cue(P, 'click1', a > 0.5);
  cue(P, 'click2', b > 0.5);
  cue(P, 'click3', c > 0.5);
  F.mood = e < 0.4 ? 'dazed' : e < 0.88 ? 'smug' : e < 1.15 ? 'idle' : e < 1.5 ? 'shock' : 'chuckle';
  F.brow = e > 0.9 ? 0.9 : 0;
  F.look = a - b;
  F.glow = 0;
}
// Now the face stays on you, and boots and hips catch up under it in three hops, the last one small: [which, when, how long, how far he turns, how high].
const HOPS = [
  [0, 0, 0.2, 1.3, 1],
  [1, 0.2, 0.19, 1.2, 0.85],
  [2, 0.39, 0.14, PI - 2.5, 0.5],
];
function follow(P, h, home) {
  let dt = 0,
    up = 0,
    lean = 0;
  for (const [n, from, long, angle, high] of HOPS) {
    const q = clamp01((h - from) / long);
    dt += angle * ease((q - 0.08) / 0.84);
    up += high * hop(q);
    lean += (n % 2 ? -1 : 1) * hop(q);
    cue(P, 'hop' + n, q >= 1);
  }
  const s = ease(h / 0.53),
    far = 0.7 * (1 - s),
    here = P.ry,
    x = P.wx * cos(here) + P.wz * sin(here),
    z = P.wz * cos(here) - P.wx * sin(here),
    X = -x * (1 - s),
    Z = -z * (1 - s); // where the wrist is for you
  P.turn = 5 * PI + dt;
  P.ry = far;
  P.hy = PI - dt - far;
  const w = P.turn + far;
  P.wx = X * cos(w) - Z * sin(w);
  P.wz = X * sin(w) + Z * cos(w);
  P.wy += -0.6 * s;
  P.y += 0.25 * up;
  P.rz += 0.06 * lean;
  for (const i of [0, 1]) put(P, i, 0, 0.36 * up * (i ? 1 : 0.85), 0, 0);
  const g = ease((h - 0.53) / 0.08) * (1 - ease((h - 0.8) / 0.07));
  P.wy += 0.08 * g * sin(h * 34);
  P.hp += 0.06 * g;
  if (home) P.turn = 0;
}
