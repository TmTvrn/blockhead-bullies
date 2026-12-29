// While nobody fights: he tacks nearer like a sailing boat, looks up, laughs, sleeps.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { R } from './model.js';
import { REACH, TACK, WALK } from './numbers.js';
import { both, hops, out, put, spotOf, tuck } from './pose.js';
import { TOTAL } from './times.js';
const { PI, abs, atan2, cos, floor, max, min, sin } = Math;

// Tacking: he rolls across, hops, rolls back, and gets nearer all the time.
export function walk(him, t, m) {
  const { P } = him;
  if (m < 0.01) return;
  const v = him.speed ?? m * WALK,
    up = min(1, m * 1.4),
    q = t / TACK,
    i = floor(q),
    u = q - i,
    s = i % 2 ? 1 : -1,
    HOP = 0.19,
    e = u > 0.5 ? u - 1 : u,
    k = clamp01((u - HOP) / (1 - HOP)),
    x = -REACH * cos(PI * k),
    vx = (REACH * PI * sin(PI * k)) / ((1 - HOP) * TACK),
    skew = min(0.52, atan2(v, max(0.01, vx))),
    turn = -s * mix(skew, 0.52, 1 - tween(vx, 0.5, 2)),
    old = ease(u / HOP);
  P.x = s * x * up;
  P.w = mix(s * 0.52, turn, old) * up;
  P.f = (-s * x * 1.1 * up) / R;
  P.lift = 0.4 * up * sin(PI * clamp01(u / HOP));
  // The change: he brakes and sinks into his springs, throws the hoop round, it lands, and the block comes down in it a moment later.
  P.sag =
    up *
    (0.17 * beat(e, -0.13, -0.02, 0.01, 0.09) -
      0.07 * beat(e, 0.05, 0.12, 0.14, 0.21) +
      0.2 * beat(e, HOP, HOP + 0.07, HOP + 0.09, HOP + 0.24) -
      0.05 * beat(e, HOP + 0.17, HOP + 0.27, HOP + 0.28, HOP + 0.4));
  P.a = -0.1 * up - 0.1 * up * sin(PI * k);
  P.r = -0.26 * up * s * cos(PI * k) * (1 - 0.7 * beat(u, 0, 0.07, 0.09, 0.26));
  both(P, up);
  // The boot on the outer side kicks out for each turn, the other one pulls in.
  const kick = beat(u, 0, 0.06, 0.1, 0.3) + beat(u, 0.82, 0.92, 0.94, 1),
    o = s > 0 ? 0 : 1,
    j = u > 0.5 ? 1 - o : o;
  tuck(P, j, up, 2.2 + 0.4 * kick, -2.1 + 0.15 * kick, 1.15, -0.25 - 0.35 * kick);
  tuck(P, 1 - j, up, 2.2 - 0.15 * kick, -2.1 - 0.2 * kick, 1.15, -0.25 + 0.4 * kick);
}

export function notice(him, u) {
  const { P } = him,
    { F } = P;
  const j = beat(u, 0, 0.1, 0.16, 0.34);
  hops(P, u, 0.05, 0.3, 0.45);
  F.mood = u < 0.22 ? 'shock' : 'angry';
  P.r = 0.15 * j;
  P.slide = 0.3 * j;
}

export function sleep(him) {
  const { P } = him,
    { t, F } = P;
  const w = 0.5 + 0.5 * sin(t * 1.4);
  F.mood = 'sleepy';
  P.r = 0.25;
  P.a = 0.03 * w;
}

// Rocks to and fro on his pads: the first rock is the biggest, at each end he hangs a moment and his boots drum in the air; each one is smaller, and when it is over there is one more hiccup.
const ROCKS = [
  [0.04, 0.26, 1.5],
  [0.4, 0.28, -1.3],
  [0.79, 0.26, 1.0],
  [1.15, 0.23, -0.7],
  [1.46, 0.2, 0.36],
  [1.7, 0.2, 0],
];
function rock(u) {
  let x = 0;
  for (const [a, l, to] of ROCKS) x = mix(x, to * (1 + 0.5 * max(0, min(0.14, u - a - l))), ease((u - a) / l));
  return x;
}

export function laugh(him, u) {
  const { P } = him,
    { F } = P;
  const on = tween(u, 0, 0.2) * out(u, TOTAL.laugh - 0.22, TOTAL.laugh),
    ha = abs(sin(u * 12.8)),
    hangs = ROCKS.slice(0, 5).reduce((s, [a, l]) => s + beat(u, a + l - 0.07, a + l, a + l + 0.08, a + l + 0.16), 0),
    hic = beat(u, 1.76, 1.82, 1.84, 2.0),
    big = clamp01(1.25 - u / 2.4);
  P.x = P.x * (1 - on) + rock(u);
  P.f = -P.x / R;
  P.r = -0.33 * rock(u + 0.06) * on + 0.1 * hic;
  P.a = (0.16 + 0.07 * ha) * on * big + 0.08 * hic;
  const [, z] = spotOf(P.a);
  P.z = z;
  P.shake = 0.3 * on;
  P.slide = 0.22 * ha * on * big + 0.38 * hic;
  P.sag = -0.1 * hic;
  for (const i of [0, 1]) {
    const k = max(0, sin(u * 34 + i * PI)) * (0.35 + 0.85 * hangs);
    tuck(P, i, on, 2.3 + 0.15 * k, -2.05 + 0.6 * k + 0.3 * hic, 1.2, -0.3 - 0.5 * k);
    put(P, i, 0.05, 0, 0.25 * sin(PI * on));
  }
  F.mood = u < 0.14 ? 'chuckle' : u < 1.6 ? 'haha' : u < 1.76 ? 'chuckle' : u < 1.92 ? 'shock' : 'chuckle';
  F.up = 0.4;
}
