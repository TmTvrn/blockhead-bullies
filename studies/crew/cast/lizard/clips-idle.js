// Nobody fights: he stands, sneaks, dozes, laughs and tells himself secrets.
import { beat, sides, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { WALK } from './numbers.js';
import { both, cue, dangle, put, seat } from './pose.js';
const { PI, abs, cos, floor, max, min, sign, sin } = Math;

const STAND = 0.68,
  PACE = 1.55;
// Tiptoe: high knees, toes first, the head floats level and the tail beats time.
export function walk(him, m) {
  const { P } = him,
    { t } = P;
  if (m < 0.01) return;
  const v = him.speed ?? m * WALK,
    a = min(0.85, (v * STAND) / PACE / 2),
    up = min(1, m * 1.4);
  // Step, dead stop, step, dead stop: with both boots down (first HOLD of every half round) the whole of him stands still over them, then one quick swing.
  const half = t * PACE * 2,
    n = floor(half),
    h = half - n,
    HOLD = 0.36,
    go = ease((h - HOLD) / (1 - HOLD)),
    gait = (n + go) / 2;
  for (const i of [0, 1]) {
    const u = (((t * PACE + i / 2) % 1) + 1) % 1;
    if (u < STAND) {
      const q = u / STAND;
      put(P, i, a * (1 - 2 * q), 0, up * (0.3 * (1 - ease(q * 3)) + 0.5 * ease((q - 0.7) / 0.3)));
    } else {
      const q = (u - STAND) / (1 - STAND),
        s = ease(q);
      put(P, i, mix(-a, a, s), 0.95 * up * sin(PI * q) ** 0.8, up * mix(0.5, 0.3, s) + 0.35 * up * sin(PI * q));
    }
  }
  P.z += (v / PACE / 2) * (0.5 * HOLD - min(h, HOLD) + HOLD * go);
  const q = (gait - 0.25) * 2 * PI;
  P.x = sides[0] * 0.17 * up * cos(q);
  P.rz += -sides[0] * 0.09 * up * cos(q - 0.35);
  P.y += up * (0.04 + 0.2 * abs(cos(q)));
  P.rx += 0.16 * up;
  P.hx += -0.14 * up + 0.05 * up * cos(2 * q);
  P.hz = sides[0] * 0.08 * up * cos(q);
  P.hy = 0.22 * up * sin(q / 2);
  P.loose = 1 - 0.8 * up;
  P.wind += up * (0.2 + 0.05 * sin(2 * q));
  P.wag = 0.05 * up;
  P.wagf = PACE * 2 * PI;
  P.poke = 0.05 * up * abs(cos(q));
  cue(P, 'step' + (((n % 2) + 2) % 2 ? 'b' : 'a'), up > 0.5);
}
export function rest(him, m) {
  const { P } = him,
    { t, F } = P;
  const w = 1 - min(1, m * 2);
  P.y = 0.03 * sin(2.2 * t) * w;
  P.x = -0.09 * sin(1.1 * t) * w;
  P.rz = 0.045 * sin(1.1 * t) * w;
  P.hz = -0.05 * sin(1.1 * t - 0.4) * w;
  P.wind = 0.1 * sin(2.2 * t) * w;
  P.wag = 0.5 * w;
  P.wagf = 2.2;
  const g = sin(1.3 * t) + 0.6 * sin(2.9 * t + 1);
  F.look = (abs(g) > 0.75 ? 0.85 * sign(g) : 0) * w;
  P.hy = 0.1 * F.look;
}
export function notice(him, s) {
  const { P } = him,
    { F } = P;
  const a = beat(s, 0.03, 0.12, 0.3, 0.45),
    b = ease((s - 0.42) / 0.2);
  P.wind = -0.5 * a + 0.12 * b;
  P.y += 0.25 * a - 0.22 * b;
  P.rx = 0.06 - 0.1 * a + 0.2 * b;
  P.hx = -0.06 - 0.1 * a - 0.12 * b;
  F.look = 0;
  F.mood = s < 0.42 ? 'shock' : 'smug';
  F.brow = s < 0.42 ? 0.6 : -0.7;
  both(P, 0, 0, 0.35 * a + 0.3 * b);
  cue(P, 'ping', s > 0.03);
}
export function sleep(him) {
  const { P } = him,
    { t, F } = P;
  const b = 0.5 + 0.5 * sin(t * 1.6);
  seat(P, 1);
  P.rx = 0.12;
  P.hx = 0.25 + 0.06 * b;
  P.wind = 0.4 + 0.3 * b;
  P.poke = 0.18 * b;
  F.mood = 'sleepy';
}
export function fume(him, s) {
  const { P } = him,
    { t, F } = P;
  const i = floor(s),
    q = s - i;
  P.y = 0.1 * sin(PI * q);
  if (s < 3) put(P, i % 2, 0, 0.55 * sin(PI * min(1, q * 1.3)), 0.2 * sin(PI * q));
  P.wind = 0.6 + 0.3 * sin(t * 25);
  F.mood = 'rage';
  cue(P, 'stamp' + i, q > 0.75);
}
export function held(him, u) {
  const { P, asked } = him,
    { t, F } = P;
  P.y = 0.5;
  P.air = 1;
  for (const i of [0, 1]) {
    const q = sin(t * 15 + i * PI);
    dangle(P, i, 0, -1.5, 0.6 * q, 0.5 * q);
  }
  P.wind = 0.4 * sin(t * 13);
  P.wag = 1.2;
  P.hang = 1;
  P.hangL = 0.6;
  if (asked.phase === 'thrown') P.turn = u;
  F.mood = 'shock';
}
// ---- two gags while nobody fights: who tapped me? And: he knows something.
export function fidget({ P }, u) {
  if (u < 3.85) tapped(P, u);
  else whisper(P, u);
}
// He knows something. It wants out. He holds it in, the spring winds itself tighter and tighter; a look right, a look left ... psst.
function whisper(P, u) {
  const { F } = P,
    c = u - 3.85,
    s = c - 0.75,
    CL = [0.3, 0.72, 1.14],
    out_ = 1 - ease((s - 2.0) / 0.3),
    hold = (CL.reduce((g, a) => g + snap(c - a, 0.07, 0.3), 0) / 3) * out_,
    loose = ease(c / 0.24) * (1 - ease((c - 0.3) / 0.9)),
    jolt = CL.reduce((g, a) => g + beat(c, a, a + 0.05, a + 0.07, a + 0.2), 0),
    lr = beat(s, 1.0, 1.1, 1.3, 1.42) - beat(s, 1.42, 1.54, 1.72, 1.86),
    hand = clamp01((s - 1.76) / 0.46) * (1 - clamp01((s - 3.5) / 0.46)),
    say = span(s, 2.25, 3.2, 0.1),
    hee = beat(s, 3.2, 3.3, 3.8, 4.2),
    q = s * 38;
  P.wind = 1.0 * hold - 0.5 * loose + 0.35 * hee * abs(sin(s * 14));
  P.ta = 0.3 + 0.25 * hold;
  P.knees = -0.5 * hold;
  P.shake = 1.1 * max(0, hold) ** 2;
  P.y = 0.42 * hold - 0.34 * loose - 0.16 * jolt - 0.12 * say + 0.05 * hee * abs(sin(s * 14));
  both(P, 0, 0, 0.6 * hold, -0.06 * hold, 0.18 - 0.2 * hold);
  P.poke = 0.3 * hold ** 2 * (0.7 + 0.3 * sin(q));
  P.sq = -0.3 * hold;
  P.hy = 0.8 * lr - 0.22 * say;
  P.hand = hand;
  P.ty = 0.1 * sin(s * 5) * say;
  P.tx = 0.05 * sin(s * 7) * say;
  P.rx = 0.06 + 0.26 * say - 0.1 * hee;
  P.hx = -0.06 - 0.12 * jolt - 0.12 * say + 0.04 * sin(s * 25) * say;
  P.z = 0.25 * say;
  P.hz = -0.18 * say + 0.05 * sin(s * 28) * hee;
  P.x = 0.2 * say;
  P.rz = -0.05 * say;
  F.mood =
    c < 0.3
      ? 'smug'
      : s < 1.85
        ? 'grit'
        : say > 0.2
          ? floor(s * 9) % 2
            ? 'chuckle'
            : 'idle'
          : hee > 0.2
            ? 'chuckle'
            : 'idle';
  F.look = abs(lr) > 0.2 ? sign(lr) : say > 0.2 ? 0.3 : 0;
  F.brow = s < 1.85 ? 0.7 * hold : 0;
  F.glow = 0.4 * hold;
  CL.forEach((a, i) => cue(P, 'click' + i, c > a));
}
// Who tapped me?
function tapped(P, u) {
  const { F } = P,
    tapping = (at) => beat(u, at, at + 0.06, at + 0.07, at + 0.14),
    taps = [0.62, 0.8].reduce((s, a) => s + tapping(a), 0) + [1.72, 1.88].reduce((s, a) => s + tapping(a), 0),
    on = clamp01((u - 0.1) / 0.44) * (1 - clamp01((u - 3.1) / 0.44)),
    front = ease((u - 2.55) / 0.3) * (1 - ease((u - 2.96) / 0.16)),
    clearing = beat(u, 0.1, 0.4, 0.48, 0.6) + beat(u, 2.94, 3.12, 3.4, 3.54);
  P.tap = on;
  P.ty = 1.3 * clearing + (0.55 - 0.97 * min(1, taps)) * (1 - front) - 1.25 * front;
  P.tx = 0.35 * front;
  P.tz = -0.3 * (1 - min(1, taps)) + 2.9 * front;
  P.tx += 0.3 * sin(u * 17) * ease((front - 0.6) / 0.4);
  const a = beat(u, 0.95, 1.08, 1.42, 1.56),
    b = beat(u, 1.98, 2.08, 2.34, 2.46),
    look = beat(u, 2.56, 2.72, 3.1, 3.3),
    sad = beat(u, 3.45, 3.56, 3.68, 3.82);
  P.hy = 0.85 * a + 0.95 * b - 0.3 * look;
  P.ry = 0.2 * (a + b) - 0.1 * look;
  P.hx = -0.06 + 0.1 * min(1, taps) - 0.12 * look + 0.1 * sad;
  P.rz = 0.06 * (a + b);
  P.y = 0.1 * b - 0.1 * look;
  P.hz = 0.1 * look - 0.2 * sad;
  P.y += 0.16 * sad;
  P.x = 0.1 * (a + b);
  P.wind = 0.3 * sad;
  F.mood =
    u < 0.66
      ? 'idle'
      : u < 0.95
        ? 'sniff'
        : u < 1.72
          ? 'idle'
          : u < 2.55
            ? 'angry'
            : u < 3.2
              ? 'shock'
              : u < 3.8
                ? 'sniff'
                : 'idle';
  F.look = u < 0.95 ? 0 : a > 0.3 || b > 0.3 ? 1 : look > 0.3 ? -0.8 : 0;
  F.up = look > 0.3 ? 0.7 : 0;
  F.brow = look > 0.3 ? 1 : u > 1.7 && u < 2.5 ? -0.8 : 0;
  [0.62, 0.8, 1.72, 1.88].forEach((a, i) => cue(P, 'tap' + i, u > a + 0.06));
  if (b > 0.1) put(P, 1, 0, 0.2 * b, 0.3 * b);
}
// Not a sound: shoulders, spring, plunger. Every fourth one gets out.
export function laugh(him, s) {
  const { P } = him,
    { F, calm } = P;
  const on = ease(s / 0.15) * (1 - ease((s - 2.35) / 0.25)),
    q = s * 8.2,
    c = abs(sin((q * PI) / 2)),
    slip = beat(s, 0.92, 0.97, 1.02, 1.14) + beat(s, 1.86, 1.91, 1.98, 2.12),
    look = beat(s, 1.1, 1.18, 1.4, 1.5);
  P.y = (-0.26 + 0.16 * c) * on + 0.16 * slip;
  P.rx = 0.06 + (0.2 + 0.05 * c) * on - 0.2 * slip;
  P.hx = -0.06 + (0.2 - 0.12 * c) * on - 0.45 * slip - 0.12 * look;
  P.hz = 0.11 * sin((q * PI) / 2) * on * calm;
  P.rz = -0.05 * sin((q * PI) / 2) * on;
  P.wind = (0.75 - 0.75 * c) * on - 0.9 * slip;
  P.ta = 0.3 + 0.12 * on;
  P.poke = 0.75 * slip + 0.06 * c * on;
  P.sq = 0.2 * slip - 0.1 * c * on;
  P.hy = 0.3 * on * sin(s * 2.2) - 0.6 * look;
  P.knees = 0.3 * on;
  F.mood = slip > 0.2 ? 'haha' : look > 0.3 ? 'shock' : 'chuckle';
  F.up = slip > 0.2 ? 0.5 : -0.5 * on * (look > 0.3 ? 0 : 1);
  F.look = look > 0.3 ? -1 : 0;
  cue(P, 'slip1', s > 0.94);
  cue(P, 'slip2', s > 1.88);
  const i = floor(s * 8.2) % 2;
  put(P, i, 0, 0, 0.18 * c * on);
}
