// The good end and the bad one: he plays the boards for the little ones, or goes to pieces.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { R } from './model.js';
import { moodAt, out, put, putAt, tuck } from './pose.js';
import { X0, X1, alongX, boards } from './ride.js';
import { BURST, HOMEW, KNOCKS, PLOP, PUSH, SET, SLAM } from './times.js';
const { PI, abs, cos, exp, max, min, sin } = Math;

const HELP_MOODS = [
  [0.3, 'smug'],
  [0.62, 'grit'],
  [SLAM, 'haha'],
  [2.14, 'smug'],
  [PLOP, 'shock'],
  [PLOP + 0.12, 'stun'],
  [3.0, 'shock'],
  [SET, 'chuckle'],
];
// Later. The hoop is back on. Four springy boards lie in a row, a little one on the end of each: he rolls over the other ends and they hop up one after the other. That is a thing only a wheel can play.
// For the last board he adds a hop of his own, naturally. That one flies too far. Where is it? On top of his hoop. So he rolls back, softly, and the turning hoop carries it down and sets it on the floor.
export function helps(him, u) {
  const { P } = him;
  P.help = u;
  const x = alongX(u),
    swagger = clamp01((u - SLAM + 0.26) / 0.26),
    up = 0.75 * 4 * swagger * (1 - swagger),
    back1 = beat(u, 0.08, 0.4, 0.44, 0.56),
    shove = beat(u, PUSH - 0.03, 0.6, 0.66, 1.1),
    v = u - SLAM,
    slam = v > 0 ? exp(-v * 7) : 0,
    w = u - PLOP,
    plop = w > 0 ? exp(-w * 8) * cos(w * 22) : 0,
    homing = tween(u, HOMEW, HOMEW + 0.3) * out(u, SET - 0.5, SET),
    get = beat(u, 3.02, 3.34, 3.38, 3.52),
    brake = beat(u, SET - 0.25, SET - 0.02, SET, SET + 0.35);
  P.x = x;
  P.f = -x / R;
  P.lift = boards(x) + up + 0.16 * abs(sin(v * 14)) * slam * (v > 0 ? 1 : 0);
  P.a = -0.07 * shove - 0.04 * homing + 0.05 * slam + 0.05 * w * (w > 0 ? exp(-w * 6) * 3 : 0);
  // His weight does it: back into the springs, then forward over the boot that pushes.
  P.r =
    0.3 * back1 -
    0.42 * shove -
    0.1 * tween(u, 0.7, 1) * out(u, SLAM - 0.1, SLAM) +
    0.35 * up +
    (v > 0 ? 0.3 * exp(-v * 4.5) * sin(v * 13) : 0) -
    0.24 * get +
    0.3 * beat(u, HOMEW, HOMEW + 0.14, HOMEW + 0.2, HOMEW + 0.6) +
    0.07 * homing -
    0.2 * brake;
  P.sag =
    0.13 * back1 +
    0.16 * slam * cos(v * 16) +
    0.17 * plop +
    0.12 * get +
    0.1 * brake +
    (u > SET ? 0.07 * (beat(u, 5.98, 6.06, 6.08, 6.2) + beat(u, 6.22, 6.3, 6.32, 6.46)) : 0);
  P.shake = 0.8 * slam;
  putAt(P, 0, X0 - 1.95, 0, -1.1, 0, -PI / 2);
  putAt(P, 1, X1 + 1.95, 0, 1.1, 0, PI / 2);
  const kick = 0.35 * (beat(u, PUSH + 0.1, 0.7, 0.75, 1.0) + up) + 0.2 * back1;
  tuck(
    P,
    1,
    max(out(u, SLAM - 0.1, SLAM + 0.05), tween(u, HOMEW + 0.05, HOMEW + 0.22)),
    2.25 + 0.3 * kick,
    -2.05 + 0.5 * kick + 0.06 * sin(u * 5),
    1.15,
    -0.3 - 0.8 * kick + 0.12 * sin(u * 5 + 1),
  );
  tuck(
    P,
    0,
    min(tween(u, PUSH + 0.06, PUSH + 0.24), out(u, SET - 0.3, SET - 0.12)),
    2.25 + 0.3 * kick,
    -2.05 + 0.5 * kick,
    1.15,
    -0.3 - 0.8 * kick,
  );
  P.fp0 = 0.5 * tween(u, PUSH - 0.02, PUSH + 0.12) * out(u, 1, 1.2);
  P.fp1 = u > 3 ? 0.5 * tween(u, HOMEW, HOMEW + 0.14) : 0;
  helpFace(him, u, x);
}

function helpFace(him, u, x) {
  const { F } = him.P;
  const A = PI / 2 + (X1 + 0.3 - x) / R;
  F.mood = moodAt(u, HELP_MOODS, 'smug');
  F.brow = u > 2.14 && u < 3 ? 1 : 0.3;
  if (u < 2.14) {
    F.look = 0.3 * sin(u * 3);
    F.up = -0.75;
  } else if (u < PLOP) {
    F.look = u < 2.4 ? 0.1 : -0.9;
    F.up = u < 2.4 ? -1 : -0.2;
  } else if (u < 3) F.up = 1;
  else {
    F.look = cos(A) * out(u, 6.2, 6.5);
    F.up = mix(sin(A), -0.75, tween(u, 6.1, 6.5));
  }
}

const THROWS = [
  [0.13, 0.36, 0.2],
  [0.39, 0.6, 0.42],
  [0.62, 0.81, 0.62],
  [0.83, 1.13, 0.95],
];
export function die(him, u) {
  const { P } = him,
    { F } = P;
  const w = min(u, BURST),
    k = tween(w, 0.05, BURST),
    jolt = beat(w, 0, 0.05, 0.1, 0.3);
  P.f = -4.5 * PI * k * k * (w / BURST);
  P.r = 0.3 * jolt;
  P.a = 0.12 * jolt;
  P.gape = 0;
  P.shake = 0.6 + 2.4 * k;
  P.slide = -0.3 * jolt + 0.2 * k;
  let kick = 0;
  THROWS.forEach(([a, b, h], i) => {
    const q = clamp01((w - a) / (b - a)),
      s = i % 2 ? 1 : -1;
    P.lift += 4 * h * q * (1 - q);
    if (q > 0 && q < 1) P.a += 0.1 * s * sin(PI * q);
    P.sag += 0.12 * beat(w, a - 0.05, a, a + 0.01, a + 0.06);
  });
  KNOCKS.forEach((a, i) => {
    const s = i % 2 ? 1 : -1,
      v = w - a;
    if (v < 0) return;
    const dying = exp(-v * 9);
    P.r += s * (0.3 + 0.08 * i) * dying * sin(min(PI, v * 22));
    P.sag += 0.17 * dying;
    P.gape += 0.24 * tween(v, 0, 0.03);
    kick += dying;
  });
  P.gape += 0.28 * tween(w, 0.9, BURST);
  for (const i of [0, 1]) {
    tuck(
      P,
      i,
      tween(w, 0.05, 0.2),
      2.4 + 0.2 * k,
      -1.95 + 0.25 * sin(w * 40 + i * PI) + 0.4 * P.lift,
      1.2,
      -0.5 + 0.4 * sin(w * 40 + i * PI + 1) - 0.3 * kick,
    );
    put(P, i, 0.05, 0, 0.2);
  }
  F.mood = w < 0.12 ? 'stun' : u < BURST ? 'shock' : 'ko';
  F.brow = 1;
  F.glow = 0.5 * k;
  if (u > BURST) {
    P.burst = u - BURST;
    P.shake = 0;
  }
}
