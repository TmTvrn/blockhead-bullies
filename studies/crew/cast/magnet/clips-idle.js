// Standing about and walking: a screw that wants to be with the pole, the best nut he ever found, and how he laughs.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { HUB, SIT } from './model.js';
import { SPEED, STAND, sides, up } from './numbers.js';
import { squat, tell, to } from './pose.js';
import { BEAT, CUES, D } from './times.js';
const { PI, abs, cos, floor, max, min, sin } = Math;

// The arch strides like a pair of compasses: over the standing pole, the other one swings through; the face stays to the front and dangles behind.
export function walk(him, t, m, calm) {
  const { P } = him,
    { F } = P;
  if (m < 0.01) return;
  const v = him.speed ?? m * SPEED,
    half = 1.45 * min(1, v / SPEED),
    f = (v * STAND) / (2 * max(0.2, half)),
    k = min(1, m * 1.3),
    w = 2.15;
  for (let i = 0; i < 2; i++) {
    const u = (((t * f + i / 2) % 1) + 1) % 1;
    if (u < STAND) to(P, i, k, w, 0, half * (1 - (2 * u) / STAND));
    else {
      const s = (u - STAND) / (1 - STAND);
      to(P, i, k, w + 0.35 * sin(PI * s), 0.85 * sin(PI * s) ** 1.2, -half * cos(PI * s), 0.5 * sin(2 * PI * s));
    }
  }
  const q = (t * f - STAND / 2) * 2 * PI,
    c = cos(q); // pole R stands in the middle of its step at q = 0
  P.hx = mix(P.hx, -0.8 * c, k);
  P.hy = mix(P.hy, HUB - 0.3 + 0.22 * abs(c), k);
  P.rz = mix(P.rz, 0.13 * cos(q - 0.3), k);
  P.ry = -0.3 * sin(q) * k;
  P.sy = 0.24 * sin(q) * k;
  P.hz = 0.25 * k;
  P.rx = 0.05 * k;
  P.sz = mix(P.sz, 0.13 * cos(q - 1.3) * calm, k);
  P.sx = (0.1 + 0.1 * sin(2 * q)) * k * calm;
  P.bp = -0.05 * sin(2 * q - 0.6) * k;
  F.mood = 'smug';
  F.x = 0.3 * sin(q * 0.5) * k;
}

// ---- idle gags
export function fidget(him, c, t) {
  if (c > 1.1 && c < 4.8) return lost(him, c - 1.1, t);
  if (c > 5.0 && c < 8.9) return polish(him, c - 5.0, t);
}

// A screw of his own wants to be with the pole as well. Has anybody seen that?
function lost(him, u) {
  const { P } = him,
    { F } = P;
  const near = beat(u, 0.0, 0.4, 3.1, 3.6),
    out = up(u, 0.45, 0.5),
    jump = clamp01((u - 0.95) / 0.2),
    home = up(u, 2.15, 0.35),
    push = beat(u, 2.45, 2.55, 2.6, 2.7) + 0.7 * beat(u, 2.75, 2.85, 2.9, 3.05),
    away = beat(u, 1.0, 1.25, 2.1, 2.4),
    look = u > 1.45 && u < 2.1 ? sin((u - 1.45) * 14.5) : 0;
  P.hx = mix(P.hx, -1.6, near);
  P.hy -= 0.15 * near;
  P.rz += 0.1 * near;
  P.sz = 0;
  P.sx = 0;
  P.bp = 0.05 * push;
  // Close beside the hole; then away with the catch, out of sight; then back, and two pats.
  const over = 1 - up(u, 1.3, 0.4);
  to(
    P,
    1,
    near,
    mix(mix(2.62 - 0.36 * push * home, 1.75, over), 3.5, away),
    mix(mix(3.0, 3.85, over), 2.5, away),
    mix(mix(1.95 - 0.25 * push * home, 1.75, over), 1.9, away),
    mix(mix(1.5, 0.35, over), 1.1, away),
    mix(1.06, 1.2, away),
    0,
    0,
  );
  P.air1 = 1;
  P.screw = u < 0.45 || u > 2.62 ? null : { out, jump, home, u, push: up(u, 2.45, 0.12) };
  P.hum = 0.35 * beat(u, 0.3, 0.5, 0.9, 1.1);
  P.only = 1;
  F.mood = u < 0.5 ? 'smug' : u < 1.1 ? 'sniff' : u < 1.45 ? 'shock' : u < 2.15 ? 'grit' : u < 2.9 ? 'blink' : 'wink';
  F.x = u < 0.45 ? 0 : u < 1.45 ? 0.9 : look;
  F.y = u < 1.1 ? 0.7 : 0;
  P.sy = 0.3 * look;
  F.brow = 0.9 * beat(u, 1.1, 1.3, 2.2, 2.6);
  tell(P, u, CUES.lost);
}

// The best nut he ever found: he breathes on it, twice, spins it bright on his pole, and holds it to his cheek.
function polish(him, u, t) {
  const { P } = him,
    { F } = P;
  const sit = up(u, 0, 0.45) * (1 - up(u, 3.4, 0.45)),
    hold = beat(u, 0.3, 0.65, 3.05, 3.4),
    hug = beat(u, 2.45, 2.75, 3.05, 3.3),
    huff = beat(u, 0.75, 0.9, 0.95, 1.08) + beat(u, 1.15, 1.3, 1.36, 1.5),
    whirl = beat(u, 1.4, 1.7, 2.1, 2.45),
    show = beat(u, 1.9, 2.15, 2.4, 2.6),
    turn = 26 * (u < 1.4 ? 0 : u < 2.45 ? ((u - 1.4) ** 2 / 1.05) * 0.8 : 0.84);
  P.hy = mix(P.hy, SIT, sit);
  P.hx *= 1 - sit;
  P.rz *= 1 - sit;
  P.sx *= 1 - sit;
  P.sz *= 1 - sit;
  for (const i of [0, 1]) to(P, i, sit, 3.2, 0, 1.4, 0, sides[i] * 0.3);
  // The sole looks at him, the nut lies on it.
  to(
    P,
    0,
    hold,
    mix(mix(2.75, 3.1, show), 2.55, hug),
    mix(mix(1.1, 2.4, show), 1.05, hug),
    mix(mix(2.3, 1.9, show), 1.25, hug),
    mix(1.35, 1.5, hug),
    mix(-0.75, -1.25, hug),
  );
  P.air0 = hold > 0 ? 1 : 0;
  P.sy = -0.4 * hold * (1 - 0.5 * hug);
  P.sz = 0.1 * hug + 0.025 * sin(t * 9) * hug;
  P.bp = 0.2 * huff - 0.12 * show;
  P.sx = -0.13 * huff;
  P.rz = 0.04 * hug * sin(t * 4.5);
  P.loot[0] = {
    kind: 'held',
    on: ['footR', [0, 0, 0], [0, -1, 0], 0.4 + turn],
    size: up(u, 0.4, 0.15) * (1 - up(u, 3.2, 0.15)),
  };
  P.hum = 0.5 * whirl;
  P.only = 0;
  P.buzz = 0.2 * whirl;
  F.mood =
    u < 0.6
      ? 'smug'
      : huff > 0.3
        ? 'shock'
        : u < 1.4
          ? 'chuckle'
          : hug > 0.4
            ? 'haha'
            : show > 0.3
              ? 'manic'
              : u < 3.2
                ? 'grit'
                : 'smug';
  F.x = hug > 0.4 ? 0 : -0.9 * hold;
  F.y = mix(-0.2 * hold, 0.7, show);
  F.brow = 0.6 * show;
  tell(P, u, CUES.polish);
}

// ---- reactions
// He laughs like a bell: the block swings and knocks at both sides of the arch.
export function laugh(him, u) {
  const { P } = him,
    { F } = P;
  const on = up(u, 0, 0.2) * (1 - up(u, D.laugh - 0.25, 0.25)),
    w = 2 * PI * BEAT,
    s = sin(w * u),
    ha = abs(s) ** 0.6;
  P.hx = -0.35 * s * on;
  P.rz = 0.1 * s * on;
  P.sz = 0.25 * s * on;
  P.sx = -0.2 * on;
  P.bp = -0.25 * on * (0.5 + 0.5 * ha);
  P.rx = -0.13 * on;
  P.hy = HUB - 0.45 * on + 0.2 * on * ha;
  const n = floor(u * BEAT),
    v = (u * BEAT) % 1,
    foot = n % 2,
    st = sin(PI * clamp01(v * 1.5));
  for (const i of [0, 1])
    to(P, i, on, 2.95, i === foot ? 0.7 * st * on : 0, 0.2, i === foot ? -0.35 * st : 0, sides[i] * 0.2);
  P.hx += (foot ? -0.5 : 0.5) * st * on;
  F.mood = u < 1.5 ? 'haha' : 'chuckle';
  F.y = 0.3 * on;
  tell(P, u, CUES.laugh);
}
export function sleep({ P }, _, t) {
  squat(P, 1, 3.6);
  P.hy += 0.04 * sin(t * 1.6);
  P.bp = 0.12;
  P.F.mood = 'sleepy';
}
