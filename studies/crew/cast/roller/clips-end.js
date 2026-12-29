// How it ends: he hides under his cap, he comes apart.
import { PI, abs, beat, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { ARM } from './model.js';
import { ARM_R, PIECES, keys } from './numbers.js';
import { cue, fling, lose, roll, splash } from './pose.js';

const SLIT = 0.31,
  CHINK = 0.74,
  PEEK = 0.37,
  SHIVERS = 2 * PI * 10,
  LAST = 0.95; // so long he holds out
// Shut and shaking; he holds his breath and listens; opens a finger wide and stops, a little more, looks left, right; then slowly up. A shiver, a last flinch, and he waits for the answer.
const lid = (x) =>
  keys(x, [
    [0.3, 0],
    [0.5, 1],
    [1.4, 1],
    [1.64, CHINK],
    [1.78, CHINK],
    [2.06, PEEK],
    [2.5, PEEK],
    [2.72, SLIT],
    [3.02, SLIT],
    [3.09, SLIT + 0.13],
    [3.16, SLIT + 0.13],
    [3.36, SLIT],
    [3.55, SLIT],
    [4.15, 0.03],
  ]);
// The ring at the end of his last arm goes over the stud on his cap, and he pulls the cap down and holds it shut. Behind it he shakes.
export function surrender(P, u) {
  const { F, calm } = P;
  lose(P);
  fling(P, 'armR', 9, ...ARM_R);
  P.offR = 1;
  P.offA = -0.18 * (1 - ease(u / 0.4));
  P.aL = -0.58;
  P.lL = ARM;
  const hide = ease(u / 0.35) * (1 - ease((u - 3.5) / 0.7)),
    up = ease((u - 3.5) / 0.65),
    slit = beat(u, 1.4, 1.76, 3.5, 3.9),
    look = beat(u, 2.02, 2.08, 2.2, 2.28) - beat(u, 2.24, 2.32, 2.46, 2.56),
    wince = beat(u, 3.02, 3.08, 3.16, 3.36),
    breath = 0.5 + 0.5 * sin(u * 11);
  const fear = (x) =>
      (beat(x, 0.5, 0.58, 0.78, 1.02) + 0.5 * beat(x, 2.72, 2.78, 2.88, 3.02) + 0.6 * beat(x, 3.1, 3.14, 3.18, 3.34)) *
      calm,
    shiver = (x) => sin(x * SHIVERS) * fear(x);
  P.grip = ease(u / 0.28) * (1 - ease((u - 4.05) / 0.33));
  P.cap = lid(u) + 0.022 * shiver(u - 0.04);
  P.lead = u > 1.3 ? max(0, min(0.05, lid(u) - lid(u + 0.05))) : 0;
  roll(P, -0.95 * ease(u / 0.4));
  P.splay = 0.24 * hide;
  P.y =
    -0.3 * hide - 0.05 * beat(u, 1.0, 1.15, 1.4, 1.7) - 0.06 * wince - 0.03 * up + 0.05 * beat(u, 2.3, 2.7, 2.8, 3.02);
  P.rx = -0.15 * hide - 0.03 * slit - 0.05 * wince;
  P.rz = 0.026 * shiver(u) + 0.05 * hide * (1 - 0.6 * slit) - 0.045 * look;
  P.by = 0.13 * look;
  P.dy = 0;
  P.shake = 0;
  P.lean =
    0.26 -
    0.12 * up +
    0.07 * shiver(u - 0.06) +
    0.05 * sin(u * 3.1) * slit +
    0.08 * wince +
    0.1 * beat(u, 0.98, 1.26, 1.34, 1.5);
  P.nodd = -0.1 * hide + 0.05 * shiver(u - 0.03);
  P.smoke = 0;
  P.pop = 0.07 * breath * beat(u, 0.5, 0.6, 0.95, 1.05) + 0.12 * wince;
  for (let i = 0; i < 2; i++) cue(P, 'breath' + i, u > 0.62 + i * 0.3);
  cue(P, 'breath2', u > 3.4);
  F.mood = 'shock';
  F.k = mix(1, 0.6, up);
  F.sad = slit > 0.1 || up > 0 ? 1 : 0;
  F.brow = 1;
  F.up = u < 2.55 ? -1 : slit > 0.3 ? -0.8 : 0;
  F.look = look + (up > 0.8 ? 0.35 * sin((u - 4) * 5) : 0);
}
// Blocked chimney, shut cap, and still he will not let go of one drop. Three jerks, each one bigger, one wheel after the other off the floor. Then he holds his breath, as big as he gets.
export function die(P, u) {
  const { F, calm } = P,
    s = u - LAST,
    J3 = [0.17, 0.4, 0.6],
    j = J3.map((x) => snap(u - x, 0.06, 0.18)),
    K = 0.26 * j[0] + 0.32 * j[1] + 0.42 * j[2],
    full = snap(u - 0.82, 0.05, 0.06),
    rattle = (1 - ease((u - 0.81) / 0.03)) * calm,
    blow = snap(u, 0.05, 0) * (1 - ease((u - 0.1) / 0.2));
  P.shake = (0.3 + 3.2 * K) * rattle;
  P.swell = 0.1 * j[0] + 0.12 * j[1] + 0.14 * j[2] + 0.16 * full;
  P.wet = mix(-0.72, 1.3, clamp01(K * 0.95));
  P.tip =
    0.05 * beat(u, 0.17, 0.23, 0.28, 0.4) - 0.1 * beat(u, 0.4, 0.46, 0.51, 0.6) + 0.16 * beat(u, 0.6, 0.66, 0.72, 0.82);
  P.y = 0.3 * K + 0.22 * full;
  P.dy = 0.45 * K + 0.3 * full;
  P.dz = 0.18 * K + 0.12 * full;
  P.rx = -0.18 * blow - 0.08 * K - 0.1 * full;
  P.rz = 0.07 * K * sin(u * 57) * rattle + 0.6 * P.tip;
  P.tilt = 0.12 * K * sin(u * 49) * rattle;
  P.turn = 0.08 * K * sin(u * 43) * rattle;
  P.cap = 0.06 + 0.42 * K * abs(sin(u * 36)) * rattle - 0.17 * full;
  P.pop = 1.1 * K * abs(sin(u * 40)) * rattle + 1.25 * full;
  P.lean = 0.42 * K * sin(u * 34) * rattle;
  P.side = K;
  P.smoke = 0;
  P.crack = K + 0.25 * full;
  P.splay = 0;
  P.drip = K;
  F.glow = K;
  F.mood = u < 0.2 ? 'stun' : u < 0.62 ? 'grit' : 'shock';
  F.brow = u < 0.2 || u > 0.62 ? 1 : -0.6;
  for (let i = 0; i < 3; i++) cue(P, 'jerk' + i, u > J3[i]);
  if (s > 0) bursts(P, s);
}
function bursts(P, s) {
  const { F } = P;
  cue(P, 'burst');
  P.crack = P.side = P.shake = P.swell = P.drip = P.pop = 0;
  P.y = P.rx = P.rz = P.lean = P.cap = P.tip = P.tilt = P.turn = P.dy = P.dz = 0;
  P.wet = 1.3;
  F.glow = 0;
  F.mood = 'ko';
  P.dead = 1;
  P.offR = P.offL = 1;
  P.free = 1;
  for (const f of PIECES) P.fl.push({ ...f, t: s });
  splash(P, s, 1.8, 26, 0, 1.2, 15);
  P.way.splat = [0, 1.4, 2.6 * ease((s - 0.12) / 0.2), 1];
  for (let i = 1; i < 4; i++) cue(P, 'rain' + i, s > 0.42 + 0.17 * i);
}
