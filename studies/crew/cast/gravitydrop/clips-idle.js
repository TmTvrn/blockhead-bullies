// Nobody fights: standing, walking, the scale that comes level when nobody looks, and his small moods.
import { beat, sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { until } from '../../kit/cues.js';
import { PLAY } from './model.js';
import { keys } from './tools.js';
import { PACE, STAND, WALK } from './numbers.js';
import { HALF, burden, cue, jump, look, put } from './pose.js';
const { PI, abs, cos, floor, max, min, sign, sin } = Math;

export function walk(him, m) {
  if (m < 0.01) return;
  const { P, lone } = him,
    { t } = P;
  const v = him.speed ?? m * WALK,
    up = min(1, m * 1.4),
    l = lone > 0 ? 1 : 0;
  // One tray left: he limps, long on the loaded side, a quick step on the other.
  for (const i of [0, 1]) {
    const own = lone ? (i === l ? 0.64 : 0.46) : STAND,
      a = min(1.0, (v * own) / PACE / 2),
      u = (((t * PACE + (lone ? l / 2 + (i === l ? 0 : 0.44) : i / 2)) % 1) + 1) % 1;
    if (u < own) put(P, i, 0, 0, a * (1 - (2 * u) / own));
    else {
      const s = (u - own) / (1 - own),
        h = sin(PI * s);
      put(
        P,
        i,
        sides[i] * 0.34 * up * h,
        0.3 * up * h,
        -a * cos(PI * s),
        0.2 * up * sin(2 * PI * s),
        sides[i] * 0.1 * h * up,
      );
    }
  }
  // A stilt walker: a tray sinks, he leans over it, the other straight leg swings through, the trays change places.
  const q = (t * PACE - STAND / 2) * 2 * PI,
    c = cos(q);
  P.x += sides[0] * 0.42 * up * c;
  P.rz += 0.2 * up * cos(q - 0.25);
  P.ry += 0.15 * up * sin(q);
  P.rx += 0.05 * up + 0.04 * up * cos(2 * q);
  P.d += -1.15 * up * cos(q + 0.5);
  P.a0 += 0.12 * up;
  P.a1 += 0.12 * up;
  P.f0 += 0.16 * up * sin(q);
  P.f1 -= 0.16 * up * sin(q);
  if (lone) {
    const c = cos(q + l * PI),
      hv = max(0, c);
    P.d = 1.15 * lone + 0.4 * (P.d - 1.15 * lone);
    P.y -= 0.2 * up * hv;
    P.rz += 0.05 * lone * up * (1 - hv);
    P.rx += 0.06 * up * hv;
  }
  look(P, -0.6 * cos(q + 0.3), -0.3);
  cue(P, sin(q) > 0 ? 'stepa' : 'stepb', up > 0.5);
}

const HEAVE = [
  [0.2, 0],
  [1.5, 0.85],
  [1.75, 0.8],
  [1.92, -0.2, 'i'],
  [2.08, 0.08],
  [2.25, 0],
];
// Standing with one tray: he heaves it up, slowly, and it drops back. w fades that out.
export function balance({ P, lone }, w) {
  const { F, t } = P,
    c = t % 3.4,
    h = keys(c, HEAVE) * w;
  P.d = lone * (1.15 - 0.7 * h);
  P.rz = lone * (0.08 + 0.1 * h);
  P.x = -lone * (0.1 + 0.16 * h);
  P.y = 0.03 * sin(2.3 * t) * w - 0.05 * max(0, h);
  F.look = 0.7 * lone * w;
  F.up = -0.5 * w;
  F.brow = -0.3;
  if (h > 0.35) F.mood = 'grit';
}

// Nothing left: he hangs his head, looks at one bare end, then at the other, and shivers.
export function crest({ P }) {
  const { F, t } = P,
    c = t % 5.6,
    a = beat(c, 0.5, 0.95, 1.7, 2.1),
    b = beat(c, 2.3, 2.75, 3.5, 3.9),
    sh = beat(c, 4.4, 4.45, 4.7, 4.8) * sin(t * 62);
  P.y = -0.26 + 0.05 * sin(1.9 * t);
  P.rx = 0.24 + 0.025 * sin(1.9 * t - 0.6) + 0.01 * sh;
  P.rz = 0.07 * (a - b) + 0.02 * sh;
  P.ry = 0.2 * (b - a);
  P.d = 0.35 * (b - a) + 0.1 * sin(1.3 * t);
  P.a0 = 0.16 * a;
  P.a1 = 0.16 * b;
  F.mood = 'sleepy';
  F.brow = 1;
  P.sad = 1;
  look(P, b - a, -0.9);
}

// His laugh sits in his shoulders: the trays go up and down with it, each crystal hops when its side is up.
export function laugh({ P }, s) {
  const { F } = P,
    on = ease(s / 0.15) * (1 - ease((s - 2.15) / 0.25)),
    q = s * 4.2 * PI,
    c = sin(q),
    w = 0.75 + 0.25 * ease(s);
  P.d = 1.05 * c * on * w;
  P.g0 = 0.42 * max(0, sin(q + 0.5)) * on;
  P.g1 = 0.42 * max(0, -sin(q + 0.5)) * on;
  P.rx = -0.2 * on + 0.07 * cos(2 * q) * on;
  P.rz = 0.13 * c * on;
  P.y = on * (-0.12 + 0.24 * abs(c));
  P.a0 = P.a1 = 0.14 * on * abs(c);
  P.x = -0.2 * c * on;
  const i = c > 0 ? 1 : 0;
  if (abs(c) > 0.3) {
    const l = ease((abs(c) - 0.3) / 0.7) * on;
    put(P, i, sides[i] * 0.25 * l, 0.36 * l, 0.25 * l, -0.4 * l);
  }
  P.f0 = P.f1 = 0.12 * on;
  F.mood = 'haha';
  F.up = 0.4 * on;
  cue(P, 'ha' + floor(s * 4.2), on > 0.4);
}

// ---- alone: level at last, until a nut falls; and a little dance nobody must see
const NUT = 2.55, // it lands on the crystal
  CRASH = 3.2, // and its tray on the floor
  JIG = 5.05;
export function fidget(him, u) {
  const { P, lone, none } = him;
  if (none) return crest(him);
  if (lone && u < JIG) return balance(him, 1 - ease((u - 4.6) / 0.4)); // no nut without both trays, only the jig
  P.y = 0.02 * sin(2.3 * P.t);
  if (u < JIG) return weighs(P, u);
  jig(P, u - JIG);
  burden(him);
}
const SINKS = [
  [NUT + 0.1, 0],
  [NUT + 0.36, 0.1],
  [CRASH, PLAY, 'i'],
  [4.08, PLAY],
  [4.36, -0.75],
  [4.62, 0.4],
  [4.86, -0.12],
  [5.05, 0],
];
const LEANS = [
  [NUT + 0.36, 0],
  [CRASH + 0.04, 1, 'i'],
  [4.04, 1],
  [4.34, -0.35],
  [4.7, 0],
];
function weighs(P, u) {
  const { F, calm } = P,
    still = ease((u - 0.9) / 1.1),
    arg = 0.6 * cos(u * 4.2) * (1 - still) * ease(u / 0.3);
  const sink = keys(u, SINKS),
    over = keys(u, LEANS);
  P.d = arg - sink;
  const tip = beat(u, 1.5, 1.9, NUT, NUT + 0.12);
  P.y += 0.2 * tip;
  for (const i of [0, 1]) P[HALF[i].p] = 0.3 * tip + 0.035 * sin(u * 52 + i * 2) * tip * calm;
  const slip = beat(u, 1.92, 2.04, 2.07, 2.17),
    other = beat(u, 2.15, 2.24, 2.26, 2.35),
    proud = beat(u, 2.33, 2.44, NUT, NUT + 0.1);
  P.d += 0.3 * slip - 0.16 * other;
  P.y += 0.12 * proud;
  P.rz = 0.12 * arg + 0.34 * over - 0.075 * slip + 0.055 * other;
  P.x = -0.4 * over + 0.12 * -arg + 0.16 * slip - 0.12 * other;
  P.rx = 0.06 * over - 0.05 * proud;
  if (over > 0) put(P, 1, 0.7 * over, 1.05 * over, 0, 0.2 * over, 0.3 * over);
  else if (over < 0) put(P, 0, 0.35 * over, -0.5 * over, 0); // hangs over his own tray, one stilt in the air
  // The nut: tick, on the crystal; later it slides off.
  P.S.nut = u > NUT - 0.42 && u < 5;
  if (P.S.nut) nutFalls(P, u - NUT, u - 3.95);
  cue(P, 'crash2', u > CRASH);
  P.g0 = 0.4 * hop(clamp01((u - CRASH) / 0.24));
  let eyes;
  if (u < 0.9) eyes = sign(arg);
  else if (u < NUT) eyes = 0.5 * (1 - still) + 0.9 * slip - 0.9 * other;
  else eyes = until(u, -1, CRASH + 0.1, -0.8, 4.0, 0);
  look(P, eyes, until(u, -0.3, NUT, 0.6, NUT + 0.2, -0.6));
  F.brow = u > NUT && u < 4.2 ? 1 : -0.3;
  F.mood =
    u < 0.9
      ? 'sniff'
      : until(u, 'grit', 1.5, 'smug', NUT, 'shock', CRASH + 0.55, 'dazed', 4.05, 'shock', 4.6, 'sleepy');
  cue(P, 'put', u > 4.36);
}
// The nut: tick, on the crystal; later it slides off.
function nutFalls(P, u, off) {
  const { S } = P;
  if (off > 0) {
    S.on = 2;
    S.no = off;
  } else S.on = u < 0 ? 0 : 1;
  S.ny =
    u < 0 ? 9 * (1 - ((u + 0.42) / 0.42) ** 2) : 0.5 * hop(clamp01(u / 0.2)) + 0.14 * hop(clamp01((u - 0.2) / 0.12));
  cue(P, 'tick', u > 0);
}
// Is anybody looking? Left, right. Then his boots cannot be held.
const START = 0.72,
  BEAT = 0.27;
function jig(P, s) {
  const { F } = P,
    a = beat(s, 0.02, 0.14, 0.28, 0.38),
    b = beat(s, 0.34, 0.46, 0.6, 0.72),
    n = floor((s - START) / BEAT),
    k = (s - START) / BEAT - n,
    on = s > START && n < 7;
  look(P, a - b, 0);
  P.ry = 0.3 * (a - b);
  F.mood = s < START ? 'sniff' : 'chuckle';
  F.brow = 0.3;
  if (on) {
    const g = n % 2 ? 1 : 0,
      h = hop(k),
      pair = n >> 1,
      cross = pair % 2;
    jump(P, 0.3 * h); // cross, kick, cross, kick
    P.x = 0.42 * mix(n ? sides[g] : 0, sides[1 - g], ease(k / 0.45));
    const f = sin(PI * clamp01(k * 1.06));
    put(
      P,
      g,
      cross ? -sides[g] * 1.25 * f : sides[g] * 1.2 * f,
      0.3 * h + 0.55 * f,
      cross ? 0.75 * f : 0.3 * f,
      -0.4 * f,
      sides[g] * (cross ? 0 : 0.3 * f),
    );
    P.rz = sides[g] * 0.17 * f;
    P.d = -sides[g] * cos(PI * k) * ease((s - START) / 0.22);
    P.a0 = P.a1 = 0.32 * h;
    P.rx = -0.08 * h;
    look(P, 0, 0.3);
    cue(P, 'jig' + n);
  } else if (s > START) caught(P, s - START - 7 * BEAT);
}
// Oh. You.
function caught(P, e) {
  const { F } = P,
    i0 = ease(e / 0.13),
    w = i0 * (1 - ease((e - 0.62) / 0.3));
  put(P, 1, 1.35 * w, 0.85 * w, 0.2 * w, -0.35 * w, 0.32 * w);
  P.x = e < 0.13 ? mix(0.42, -0.4, i0) : -0.4 * w;
  P.rz = 0.17 * w;
  P.d = e < 0.13 ? mix(-1, 1, i0) : w;
  P.a1 = 0.1 * w;
  F.mood = e < 0.62 ? 'shock' : 'idle';
  F.brow = e < 0.62 ? 1 : -0.5;
  look(P, e > 0.3 && e < 0.62 ? (floor(e * 12) % 2 ? 0.6 : -0.6) : 0, 0);
  cue(P, 'put2', e > 0.9);
}

// ---- the small ones
// The two trays go on arguing under their breath, and his head has to agree with both. w fades that out.
export function argue(P, w) {
  const { F, t } = P,
    s = sin(t * 1.15);
  P.d = 0.62 * (s + 0.25 * sin(3 * (t * 1.15))) * w;
  P.rz = -0.07 * s * w;
  P.x = 0.16 * s * w;
  P.y = 0.03 * sin(2.3 * t) * w;
  F.look = 0.75 * s * w;
  F.up = -0.35 * abs(s) * w;
  F.brow = -0.2;
}
export function notice({ P }, u) {
  const { F } = P,
    w = 1 - ease(u / 0.12),
    n = beat(u, 0.02, 0.1, 0.2, 0.3),
    o = beat(u, 0.28, 0.36, 0.46, 0.56);
  P.d = P.d * w + 0.45 * n - 0.45 * o;
  P.rz = P.rz * w - 0.1 * n + 0.1 * o;
  P.y += 0.16 * ease(u / 0.2) * (1 - 0.6 * ease((u - 0.45) / 0.15));
  P.rx = 0.05;
  look(P, n - o, -0.4);
  F.mood = u < 0.48 ? 'sniff' : 'angry';
  F.brow = -0.5;
}
export function sleep({ P }) {
  const b = sin(P.t * 1.5);
  P.d = 0.9 + 0.25 * b;
  P.rz = -0.16 - 0.03 * b;
  P.rx = 0.16;
  P.y = -0.2 + 0.05 * b;
  P.F.mood = 'sleepy';
}
export function fume({ P }, u) {
  const i = floor(u),
    h = sin(PI * min(1, (u - i) * 1.3));
  if (u < 3) put(P, i % 2, 0, 0.5 * h, 0.1 * h);
  P.d = 1.1 * sin(u * PI);
  P.rz = 0.09 * sin(u * PI);
  P.F.mood = 'rage';
  cue(P, 'stamp' + i, u - i > 0.75);
}
