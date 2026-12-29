// While nobody fights: he walks, chews, laughs, sleeps, and has trouble with his teeth.
import { beat, sides, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { thrown } from '../../kit/fall.js';
import { CRUMB, PACE, STAND, WALK } from './numbers.js';
import { both, chew, cue, put, seat, shift } from './pose.js';
const { PI, abs, cos, floor, max, min, sin } = Math;

export function walk(him, t, m) {
  const { P } = him;
  if (m < 0.01) return;
  const v = him.speed ?? m * WALK,
    a = min(0.82, (v * STAND) / PACE / 2),
    up = min(1, m * 1.4);
  for (const i of [0, 1]) {
    const u = (((t * PACE + i / 2) % 1) + 1) % 1;
    if (u < STAND) put(P, i, a * (1 - (2 * u) / STAND));
    else {
      const s = (u - STAND) / (1 - STAND);
      put(P, i, -a * cos(PI * s), 0.42 * up * sin(PI * s), 0.5 * up * sin(2 * PI * s));
    }
  }
  // A bulldog on patrol: chest out, all of the weight thrown over the standing boot, the jaw claps shut on every stamp.
  const q = (t * PACE - STAND / 2) * 2 * PI;
  P.x = sides[0] * 0.34 * up * cos(q);
  P.rz += -sides[0] * 0.15 * up * cos(q - 0.35);
  P.ry += 0.17 * up * sin(q);
  P.y += 0.02 * up + 0.13 * up * abs(cos(q));
  P.rx += -0.07 * up + 0.05 * up * cos(2 * q + 0.6);
  const c = (((q / PI + 0.62) % 1) + 1) % 1;
  P.gape = up * 0.3 * (c < 0.72 ? ease(c / 0.72) : 1 - ease((c - 0.72) / 0.14));
  P.share = 0.7;
  P.nod -= 0.04 * up * cos(2 * q);
  P.cx = 0.05 * up * sin(q);
  P.roll = 0.6 * sin(q);
  P.lid = 0.12 * up * (c > 0.8 ? 1 - (c - 0.8) / 0.2 : 0);
  cue(P, 'step' + (sin(q) > 0 ? 'a' : 'b'), up > 0.5);
}

export function notice(him, p) {
  const { P } = him,
    { F } = P;
  const s = p * 0.8,
    a = beat(s, 0.04, 0.13, 0.16, 0.26) + beat(s, 0.3, 0.38, 0.42, 0.52);
  P.nod = -0.16 * a;
  P.rx = 0.12 * ease(p * 2) - 0.1 * a;
  P.y += 0.12 * a;
  P.press = 0.15 + 0.2 * a;
  P.lid = 0.2 * a;
  F.mood = p < 0.68 ? 'sniff' : 'angry';
  F.look = 0.4 * sin(s * 9) * (1 - p);
  F.brow = p < 0.68 ? 0.3 : -0.8;
  cue(P, 'sniff', a > 0.4 && s < 0.28);
  cue(P, 'sniff2', a > 0.4 && s > 0.28);
}

// ---- two gags while nobody fights: the thing between his teeth, and the perfect ring
export function fidget(him, u) {
  const { P } = him,
    { t, F } = P;
  P.press = 0.14;
  const A = span(u, 0.3, 1.7, 0.2);
  chew(P, u, A, 1.6);
  P.rz += 0.07 * sin(u * 5) * A;
  if (A > 0.4) F.mood = 'sleepy';
  // The nut that has been stuck between two side teeth from the start: you see it before he feels it.
  if (u < 2.8) {
    P.stuck = 1;
    P.cy1 = 0;
    P.jr =
      0.1 * sin(u * 5) * A +
      (u > 1.9 ? 0.25 * sin(t * 50) * max(beat(u, 2.0, 2.04, 2.1, 2.2), beat(u, 2.36, 2.4, 2.46, 2.56)) : 0);
  }
  if (u > 1.6 && u < 4.2) pick(him, u);
  if (u > 4.3) hiccup(him, u);
}

// Hm. There is something. Pfft. Pfft. PFFFT.
function pick(him, u) {
  const { P } = him,
    { F } = P;
  const on = span(u, 1.75, 3.2, 0.12),
    jet = [2.0, 2.36, 2.8].map((at, i) => {
      const k = beat(u, at, at + 0.04, at + (i > 1 ? 0.2 : 0.09), at + (i > 1 ? 0.34 : 0.2));
      cue(P, 'jet' + i, u > at && u < at + 0.2);
      return k * (i > 1 ? 1 : 0.55);
    }),
    j = max(...jet),
    draw = beat(u, 2.5, 2.68, 2.76, 2.82);
  P.rz = -0.2 * on + 0.1 * j;
  P.x = 0.12 * on;
  P.ry = -0.24 * on + 0.1 * j;
  P.cr = -0.08 * on;
  P.cx = -0.14 * on;
  P.gape = 0.05 * on + 0.05 * j;
  P.shake = 0.5 * j;
  P.press = 0.14 + 0.7 * draw - 0.1 * j;
  P.y = -0.22 * draw + 0.14 * j;
  F.mood = u < 1.98 ? 'stun' : u < 2.98 ? 'grit' : u < 3.3 ? 'shock' : 'smug';
  F.look = u > 1.75 ? 1 : 0;
  F.up = u > 2.9 ? -0.7 : -0.2;
  P.lid = 0.3 * j;
  put(P, 1, 0, 0.28 * draw);
  const [h, k, n] = thrown(u - 2.8, 2.0, 13);
  if (u >= 2.8) {
    P.cx1 = mix(CRUMB[0], 3.7, k);
    P.cy1 = h;
    P.cz1 = mix(CRUMB[2], 3.0, k);
  }
  if (n) cue(P, 'tick' + n, u < 3.9);
  // He looks after it, all the way to the floor. Well.
  const see = beat(u, 2.86, 3.0, 3.5, 3.66),
    down = ease((u - 3.0) / 0.3),
    ok = beat(u, 3.52, 3.66, 3.8, 3.98);
  P.ry += 0.42 * see;
  P.rx = 0.2 * down * see - 0.14 * ok;
  P.rz += -0.08 * see;
  P.nod = 0.08 * down * see;
  P.y += 0.1 * ok;
  if (see > 0.4) {
    F.up = 0.6 - 1.6 * down;
    F.look = 1;
    F.mood = 'shock';
  }
}

// Hic. Hic. And out comes the perfect ring.
function hiccup(him, u) {
  const { P } = him,
    { F } = P;
  const jolt = beat(u, 4.5, 4.56, 4.6, 4.78) + 1.3 * beat(u, 5.0, 5.06, 5.1, 5.3),
    grow = ease((u - 4.3) / 1.1) * (1 - ease((u - 5.55) / 0.5)),
    o = beat(u, 5.42, 5.56, 5.9, 6.2),
    pr = beat(u, 6.5, 6.8, 7.7, 8.3);
  cue(P, 'hic0', u > 4.52 && u < 4.7);
  cue(P, 'hic1', u > 5.02 && u < 5.2);
  cue(P, 'burp', u > 5.5 && u < 5.7);
  P.press = 0.14 + 0.85 * grow;
  P.y = 0.24 * jolt - 0.15 * o + 0.1 * pr;
  P.lid = 0.5 * jolt;
  P.nod = 0.03 * jolt;
  P.gape = 0.42 * o;
  P.share = 0.45;
  P.rx = 0.07 * grow - 0.16 * jolt * 0.5 + 0.1 * o;
  for (const i of [0, 1]) P['p' + i] = 0.3 * min(1, jolt);
  const f = clamp01((u - 5.5) / 2.3);
  P.ring = f;
  const g = 1 - (1 - f) ** 2;
  P.ringR = mix(0.4, 1.35, g);
  P.ringZ = mix(2.9, 4.0, g);
  P.ringX = -3.5 * ease(f * 1.9) - 0.4 * f;
  P.ringY = mix(2.3, 6.4, f ** 1.2);
  cue(P, 'wisp', f > 0.62);
  cue(P, 'wisp2', f > 0.76);
  if (f > 0.03 && f < 0.95) F.look = -0.9 * ease(f * 4);
  F.mood = u < 4.5 ? 'idle' : u < 5.42 ? 'shock' : u < 6.0 ? 'yawn' : u < 6.6 ? 'manic' : u < 8.1 ? 'smug' : 'idle';
  F.up = u > 5.9 ? min(1, (u - 5.9) * 1.2) * (1 - ease((u - 7.8) / 0.3)) : u > 4.5 && u < 5.4 ? -0.6 : 0;
  F.brow = 0.6 * grow;
  // His whole head goes after it, round and up. Tap, tap: he did that.
  const go = ease((u - 5.85) / 1.3) * (1 - ease((u - 7.75) / 0.45)),
    high = ease((u - 6.2) / 1.4) * (1 - ease((u - 7.75) / 0.45)),
    q = max(0, sin((u - 6.7) * 11)) * pr;
  P.ry = -0.43 * go;
  P.x = -0.16 * go;
  P.rz = 0.11 * go + 0.03 * q;
  P.rx -= 0.27 * high;
  P.y += 0.1 * high + 0.04 * q;
  P.lid += 0.22 * q;
  if (pr > 0.1) put(P, 1, 0, 0.2 * q, -0.5 * q);
}

// His laugh is a wind-up set of teeth: it chatters off with him, he hops back after himself.
export function laugh(him, s) {
  const { P } = him,
    { F, calm } = P;
  const on = 1 - ease((s - 1.3) / 0.08) + ease((s - 1.92) / 0.08) * (1 - ease((s - 2.3) / 0.1)),
    q = s * 8.5 * PI,
    c = abs(sin(q)),
    i = floor(s * 8.5) % 2,
    far = ease(s / 1.3),
    back = clamp01((s - 1.56) / 0.32),
    x = 1.45 * far * (1 - ease(back));
  P.gape = 0.42 * c * on;
  P.share = 0.4;
  P.hop = 0.24 * c * on * calm + 0.7 * hop(back);
  P.rx = -0.12 + 0.1 * c * on;
  P.rz = 0.09 * sin(q) * on * calm - 0.16 * beat(s, 1.36, 1.44, 1.5, 1.6);
  P.ry = -0.3 * far * (1 - ease(back));
  P.lid = 0.25 * c * on;
  P.press = 0.3 + 0.3 * c * on;
  P.key = 2 * PI * (6 * min(1, s / 1.3) + 2 * ease((s - 1.92) / 0.38));
  P.nod = -0.05 * c * on;
  both(P, 0, 0, 0, 0);
  const z = 0.35 * far * (1 - ease(back));
  shift(P, x, z);
  for (const j of [0, 1]) {
    P['w' + j] -= 0.3 * far * (1 - ease(back));
    if (on > 0.5) P['p' + j] = -0.25 * c * (j === i ? 1 : 0.2);
  }
  F.mood = s < 1.3 ? 'haha' : s < 1.9 ? 'shock' : 'chuckle';
  F.up = s < 1.3 ? 0.3 : 0;
  F.look = s > 1.3 && s < 1.9 ? -1 : 0;
  cue(P, 'clack' + floor(s * 8.5), on > 0.5);
  cue(P, 'back', back >= 1);
}

export function sleep(him) {
  const { P } = him,
    { t, F } = P;
  const b = 0.5 + 0.5 * sin(t * 1.6);
  seat(P, 1);
  P.share = 0.1;
  P.rx = -0.2;
  P.gape = 0.1 + 0.3 * b;
  P.press = 0.6 * (1 - b);
  P.lid = 0.12 * (1 - b);
  P.rz = 0.05 * sin(t * 0.8);
  F.mood = 'sleepy';
}

export function fume(him, p) {
  const { P } = him,
    { t, F } = P;
  const s = p * 3,
    i = floor(s),
    q = s - i;
  P.y = 0.1 * sin(PI * q);
  if (p < 1) put(P, i % 2, 0, 0.5 * sin(PI * min(1, q * 1.3)), -0.2 * sin(PI * q));
  P.valve = 0.8;
  P.lid = 0.25 * abs(sin(t * 23));
  P.press = 0.7;
  P.gape = 0.08 * abs(sin(t * 30));
  F.mood = 'rage';
  cue(P, 'stamp' + i, q > 0.75);
}

export function held(him) {
  const { P } = him,
    { t, F } = P;
  P.y = 0.5;
  P.gape = 0.4 + 0.3 * sin(t * 9);
  for (const i of [0, 1]) {
    const q = sin(t * 15 + i * PI);
    put(P, i, 0.5 * q, 0.75 + 0.2 * q, -0.6 * q);
  }
  P.rx = -0.15;
  P.rz = 0.1 * sin(t * 7);
  F.mood = 'shock';
}

export function hurled(him, p) {
  held(him);
  him.P.turn = p * 6;
}
