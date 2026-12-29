// He gives up, he helps, he is knocked out.
import { PI, abs, beat, max, min, sides, sin, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { WL, WR, gone, wedgeOff } from './clips-disarmed.js';
import { BOTTOM, CELL, HEAP, PAVED } from './model.js';
import { V, lie } from './numbers.js';
import { bell, cue, fling, put, toWrist } from './pose.js';

// Face down on the floor in front of his boots, the arm over it like a roof. One corner tips up until an eye looks out. Down again, small. Then slowly all of him.
export function surrender(him, u) {
  const { P } = him,
    { F } = P;
  gone(him);
  wedgeOff(P, 0, 9);
  wedgeOff(P, 1, 9);
  const fold = ease(u / 0.34),
    peek = ease((u - 1.35) / 0.4) * (1 - ease((u - 2.3) / 0.13)),
    again = 0.2 * beat(u, 2.5, 2.62, 2.7, 2.85),
    up = ease((u - 2.85) / 0.95),
    w = fold * (1 - up),
    lid = peek + again,
    bout = (x) =>
      (span(x, 0.4, 0.7, 0.05) + 0.6 * span(x, 0.94, 1.28, 0.06) + 0.7 * span(x, 2.44, 2.7, 0.05)) * w * P.calm,
    hide = bout(u),
    after = bout(u - 0.04);
  P.tie = 0;
  P.near = 1;
  toWrist(P, 0, 3.8, 2.15, w);
  if (up > 0) toWrist(P, 0, 4.0, 0.2, up * ease(up * 1.2));
  P.hp = mix(0.05, PI / 2, w) + 0.12 * up;
  P.touch = fold > 0.96 && up <= 0 ? 1 : 0;
  P.y = -0.2 * w - 0.08 * up;
  P.rx = 0.28 * w;
  P.z = 0.1 * w;
  // Face first: thump, and once more, small.
  const thump = hop(clamp01((u - 0.34) / 0.2)) + 0.3 * hop(clamp01((u - 0.54) / 0.12));
  P.gap = 0.07 + 0.42 * thump;
  P.y += 0.16 * thump;
  const heavy = 1 - 0.09 * beat(u, 1.8, 1.96, 2.0, 2.16);
  P.tipx = -1.25 * lid * heavy;
  P.tipz = 0.26 * lid * heavy;
  P.tipz += 0.09 * sin(u * 61) * hide;
  P.tipx -= 0.015 * (1 + sin(u * 61)) * hide;
  P.wx = 0.17 * sin(u * 61) * hide;
  P.rz = 0.06 * sin(u * 61 - 2.4) * after;
  P.y += 0.03 * sin(u * 61 - 2.4) * after;
  P.ringArm = 0.5 * after;
  for (const i of [0, 1]) {
    const a = clamp01((u - 0.03 - 0.06 * i) / 0.22),
      b = clamp01((u - 3.1 - 0.25 * i) / 0.24),
      k = ease(a) * (1 - ease(b));
    put(P, i, -0.15 * k, 0.2 * sin(PI * a) + 0.18 * sin(PI * b), 0, sides[i] * 0.42 * k, sides[i] * mix(0.16, 0.3, k));
  }
  F.mood = lid > 0.3 ? 'shock' : 'blink';
  if (up > 0.25) {
    F.mood = 'sleepy';
    P.sad = 0.8;
  }
  F.brow = 1;
  F.up = lid > 0.3 ? 0.9 : 0.2 * up;
  F.look = peek > 0.9 ? 0.6 * sin((u - 1.6) * 8) : 0;
  cue(P, 'fold', u > 0.32);
}

// A new path. Three soft pats on the loose ground, a look back at the small one, one hop sideways by his own width (the ground comes to him while both boots are in the air), and the small one tries the finished piece.
export function helps(him, u) {
  const { P } = him,
    { F } = P;
  P.props = 1;
  const TAPS = [0.55, 1.1, 1.65],
    hopK = clamp01((u - 3.0) / 0.5),
    s = (P.sc = ease(hopK)),
    LEFT = [1, 0.7, 0.46, 0.2];
  let heap = LEFT[0],
    gap = 0.75;
  TAPS.forEach((n, i) => {
    heap = mix(heap, LEFT[i + 1], ease((u - n + 0.02) / 0.05));
    gap = min(gap, 0.75 * min(1, abs(u - n) / 0.24) ** 1.4);
    cue(P, 'pat' + i, u >= n && u < 3);
  });
  P.heap = heap;
  const work = 1 - ease((u - 1.95) / 0.35) + ease((u - 4.84) / 0.34),
    air = hop(hopK),
    nod = beat(u, 2.45, 2.55, 2.6, 2.75) + beat(u, 2.7, 2.8, 2.85, 2.98),
    low = max(PAVED, HEAP * heap);
  P.tie = 1 - work;
  P.rx = 0.14 * work;
  P.near = 1;
  toWrist(P, 0, BOTTOM + low + gap + 0.22 * beat(u, 0.02, 0.22, 0.26, 0.4), 1.75, work);
  P.hp = 0.05 * (1 - work);
  P.hum = 0;
  const back = 1 - work,
    seen = ease((u - 3.5) / 0.2) * (1 - ease((u - 4.84) / 0.34)),
    dips = beat(u, 4.13, 4.2, 4.22, 4.36) + 1.2 * beat(u, 4.53, 4.6, 4.62, 4.8);
  P.hy = -0.5 * back * (1 - s) - 0.68 * seen;
  P.wx -= 1.0 * seen;
  P.wy -= 0.26 * dips;
  P.hp += 0.2 * dips;
  P.wx += -0.9 * back * (1 - s) + 0.7 * back * air;
  P.wy += -0.25 * nod * back;
  P.hp += 0.24 * nod * back;
  P.y += 0.55 * air - 0.16 * beat(u, 2.85, 2.95, 3.0, 3.08) - 0.16 * beat(u, 3.46, 3.52, 3.56, 3.75);
  P.rz = -0.16 * air;
  for (const i of [0, 1]) put(P, i, 0, 0.7 * air * (i ? 1 : 0.85), 0, 0, sides[i] * 0.16, -0.2 * air);
  cue(P, 'hop0', hopK >= 1 && u < 4.5);
  F.mood = u < 1.9 || u > 4.95 ? (gap < 0.2 ? 'blink' : 'chuckle') : u < 3 || u > 4.13 ? 'chuckle' : 'smug';
  F.look = -0.9 * max(back * (1 - s), seen);
  F.up = -0.5 * back;
  let x = -CELL * (1 + s),
    y = 0;
  for (const n of TAPS) y += 0.35 * hop(clamp01((u - n - 0.03) / 0.26));
  for (const n of [2.1, 2.45, 2.8]) y += 0.5 * hop(clamp01((u - n) / 0.3));
  for (const n of [3.75, 4.15]) {
    const k = clamp01((u - n) / 0.36);
    x += (CELL / 2) * ease(k);
    y += 0.8 * hop(k);
  }
  y += 0.4 * hop(clamp01((u - 4.6) / 0.28));
  P.kx = x;
  P.ky = y;
}

// One blow too many on a bell.
export function die(him, u) {
  const { P } = him,
    { F } = P;
  // It grows in steps: wider and wider, the slab rattles loose, a wedge creeps out, the arm stretches. A tenth of a second of dead quiet. Then.
  const B = 0.95,
    HUSH = 0.84,
    k = clamp01(u / HUSH),
    s = u - B,
    live = 1 - ease((u - HUSH + 0.03) / 0.04),
    step = ease((u - 0.2) / 0.06) * 0.32 + ease((u - 0.42) / 0.06) * 0.28 + ease((u - 0.64) / 0.06) * 0.4,
    wag = sin((u - 0.2) * 36) * live * P.calm;
  bell(P, u + 0.6, 9, 0.5 + 0.5 * k);
  for (const n of ['ring', 'ringArm', 'ringBody', 'ringFeet']) P[n] *= live * (1 - 0.4 * step);
  P.wy += 0.35 * ease(u / 0.3) + 1.15 * step;
  P.es = 1 - 0.6 * step;
  P.wx += 1.05 * step * wag;
  P.hr = -0.34 * step * wag;
  P.hy = 0.2 * step * wag;
  P.rz = -0.12 * step * wag;
  P.hp = -0.3 * snap(u, 0.05, 0) * (1 - step);
  P.y = 0.12 * step;
  P.hum = (1 + 2 * step) * live;
  P.shake = 2.2 * step * live;
  P.skew = 0.16 * ease((step - 0.4) / 0.4) * abs(wag);
  P.creep = 0.34 * ease((step - 0.2) / 0.6);
  F.glow = k;
  F.mood = u < 0.24 ? 'stun' : u < HUSH - 0.02 ? 'grit' : 'shock';
  F.look = 0;
  F.brow = 1;
  for (const i of [0, 1]) {
    const q = max(0, sin(u * 34 + i * PI)) * ease(k * 3) * live * P.calm;
    put(P, i, 0, (0.08 + 0.26 * k) * q, 0.3 * k * q);
  }
  if (s <= 0) return;
  cue(P, 'burst', true);
  for (const n of ['ring', 'ringArm', 'ringBody', 'ringFeet', 'hum', 'shake']) P[n] = 0;
  F.glow = 0;
  F.mood = 'ko';
  P.bare = 1;
  P.dead = 1;
  const e = lie,
    v = (x, z) => V(x, 0, z);
  fling(P, 'slab', s, v(-3.7, 0.4), e(0, 0.7, 0), 23, [1, 0, 0.3], 1);
  fling(P, 'head', s, v(0.5, 2.6), e(0, 0.3, 0), 18, [1, 0, 0], 1);
  fling(P, 'body', s, v(0.6, -2.2), e(0, 0.4, 0), 11, [0, 0, 1], 1);
  fling(P, 'mast', s, v(3.6, -2.7), e(0, 0.8, 0), 18, [1, 0, 0], 1);
  fling(P, 'arm1', s, v(4.3, 0.2), e(PI / 2, 0.6, 0), 17, [0, 0, 1], 1);
  fling(P, 'arm2', s, v(-2.4, -3.3), e(PI / 2, -0.9, 0), 20, [1, 0, 0], 2);
  fling(P, 'neck', s, v(-0.9, 6.2), e(-PI / 2, 0, 0), 22, [1, 0, 0], 2);
  fling(P, 'wedgeL', s, v(5.0, 2.6), WL.lie, 24, [0, 0, 1], 2);
  fling(P, 'wedgeR', s, v(-3.4, 6.2), WR.lie, 26, [0, 0, 1], 2);
  fling(P, 'footL', s, v(3.9, 2.2), e(0, 0.7, 0), 15, [1, 0, 0], 2);
  fling(P, 'footR', s, v(-3.2, 4.2), e(0, -0.4, PI / 2), 18, [1, 0, 0], 1);
  fling(P, 'thighL', s, v(2.6, -1.2), e(PI / 2, 0.4, 0), 19, [1, 0, 0], 2);
  fling(P, 'thighR', s, v(-5.4, 2.6), e(PI / 2, 2, 0), 14, [1, 0, 0], 2);
  fling(P, 'shinL', s, v(5.6, -1.6), e(PI / 2, 2.2, 0), 16, [1, 0, 0], 2);
  fling(P, 'shinR', s, v(-5.2, -1.9), e(PI / 2, 1, 0), 20, [1, 0, 0], 2);
  cue(P, 'rain1', s > 0.55);
  cue(P, 'rain2', s > 0.78);
}
