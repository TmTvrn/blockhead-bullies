// Standing about, walking, laughing, sleeping, fuming, and two gags of his own: a tune with his chin, and the itch he cannot reach.
import { PI, abs, beat, cos, max, min, sin, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { HOME } from './clips-attack.js';
import { BOTTOM } from './model.js';
import { PACE, STAND, WALK } from './numbers.js';
import { cue, go, put, toWrist, wrist } from './pose.js';
import { D } from './times.js';
const { exp, floor } = Math;

// He throws his head, it lands, it drags him along, both boots land together behind it.
export function walk(him, t, m) {
  const { P } = him;
  if (m < 0.01) return;
  const v = him.speed ?? m * WALK,
    up = min(1, m * 1.4),
    a = min(0.95, (v * STAND) / PACE / 2),
    u = (((t * PACE + 0.3) % 1) + 1) % 1,
    s = (u - STAND) / (1 - STAND),
    air = u > STAND ? hop(s) : 0;
  for (const i of [0, 1])
    if (u < STAND) put(P, i, a * (1 - (2 * u) / STAND));
    else
      put(
        P,
        i,
        -a * cos(PI * ease(s * 0.5 + 0.25 * s + 0.25 * s * s)),
        0.62 * up * air * (i ? 1 : 0.88),
        up * (0.55 * sin(PI * min(1, s * 1.5)) * (1 - s) - 0.3 * sin(PI * s) * s),
      );
  const LAND = 0.44,
    OFF = 0.8,
    far = 2.75,
    back = (v / PACE) * (OFF - LAND),
    squash = beat(u, 0, 0.05, 0.08, 0.26),
    hang = beat(u, 0.08, 0.24, 0.3, 0.42),
    thump = beat(u, LAND, LAND + 0.03, LAND + 0.05, LAND + 0.2);
  let y, z, p;
  if (u >= LAND && u < OFF) {
    y = BOTTOM;
    z = far - (v / PACE) * (u - LAND);
    p = 0;
  } else if (u >= OFF || u < 0.24) {
    const k = ease((u >= OFF ? u - OFF : u + 1 - OFF) / (1.24 - OFF));
    y = mix(BOTTOM, 5.5, k);
    z = mix(far - back, 0.1, k * k);
    p = -0.42 * k;
  } else {
    const k = clamp01((u - 0.24) / (LAND - 0.24)),
      w = k * k * k;
    y = mix(5.5, BOTTOM, w) + 0.45 * hop(k);
    z = mix(0.1, far, ease(k));
    p = -0.42 * (1 - w) - 0.35 * hop(k);
  }
  P.tie = 1 - up;
  toWrist(P, 0, y, z, up);
  P.hp = mix(P.hp, p, up);
  P.z = up * (0.3 * sin((u - 0.15) * 2 * PI) + 0.25 * air);
  P.y = up * (-0.26 * squash + 0.34 * air + 0.22 * hang - 0.05);
  P.rx = up * (0.12 - 0.3 * hang + 0.3 * span(u, LAND - 0.06, OFF, 0.1));
  P.hum = 0.5 * thump * up;
  P.hr = 0.05 * sin(t * PACE * PI) * up;
  cue(P, 'thud' + (floor(t * PACE + 0.3) % 2), u > LAND && u < OFF && up > 0.5);
  cue(P, 'tread' + (floor(t * PACE + 0.3) % 2), u < 0.4 && up > 0.5);
  return u;
}

// Bull-necked: the head hangs forward, sags, and the slab taps the floor. He has already decided. w = how much of that.
export function breathe(him, t, w) {
  const { P } = him,
    { F } = P;
  const b = sin(2.1 * t),
    n = ((t % 4.8) + 4.8) % 4.8;
  P.y = 0.05 * b * w;
  P.wy += 0.09 * sin(2.1 * t - 0.7) * w;
  P.wx = 0.12 * sin(1.05 * t) * w;
  P.x = -0.06 * sin(1.05 * t) * w;
  P.hr = -0.04 * sin(1.05 * t - 0.5) * w;
  P.hp = 0.05 + (0.03 + 0.03 * sin(2.1 * t - 1.2)) * w;
  P.rx = 0.04 * w;
  const dn = ease((n - 2.0) / 0.4) * (1 - ease((n - 3.35) / 0.55)) * w;
  if (dn > 0) {
    const gap = 0.34 * min(1, min(abs(n - 2.42), abs(n - 2.72), abs(n - 3.02)) / 0.14) ** 1.5;
    toWrist(P, 0, BOTTOM + gap, 1.55, dn);
    P.rx += 0.14 * dn;
    P.hp *= 1 - dn;
    P.y -= 0.08 * dn;
    for (const [i, q] of [
      [0, 2.42],
      [1, 2.72],
      [2, 3.02],
    ])
      cue(P, 'tap' + i, n > q && n < 4 && dn > 0.5);
    F.brow = -0.5 * dn;
  }
}

// Knock, knock on the floor right in front of you: here.
export function notice(him, s) {
  const { P } = him,
    { F } = P;
  const a = ease(s / 0.16) * (1 - ease((s - 0.62) / 0.22)),
    lift = min(1, min(abs(s - 0.18), abs(s - 0.47)) / 0.145) ** 1.3;
  toWrist(P, 0, BOTTOM + 1.2 * lift, 1.9, a);
  P.hp = mix(P.hp, -0.2 * lift, a);
  P.rx = 0.2 * a;
  P.y -= 0.06 * a;
  F.mood = s < 0.12 ? 'idle' : 'angry';
  F.up = 0.5 * a;
  F.brow = -0.8;
  cue(P, 'tap0', s > 0.18);
  cue(P, 'tap1', s > 0.47);
}
export function sleep(him, s, t) {
  const { P } = him,
    { F } = P;
  const b = 0.5 + 0.5 * sin(t * 1.6);
  wrist(P, 0.1, 2.25 + 0.05 * b, 1.6);
  P.rx = 0.25;
  P.y = -0.15 + 0.05 * b;
  P.hp = 0.02 * b;
  F.mood = 'sleepy';
}
export function fume(him, s, t) {
  const { P } = him,
    { F } = P;
  const i = floor(s),
    q = s - i;
  P.y = 0.1 * sin(PI * q);
  if (s < D.fume) put(P, i % 2, 0, 0.45 * sin(PI * min(1, q * 1.3)), -0.2 * sin(PI * q));
  P.wy -= 0.45 * abs(sin(t * 12));
  P.wz += 0.3;
  P.hp = 0.1 + 0.08 * abs(sin(t * 12));
  F.mood = 'rage';
  cue(P, 'stamp' + i, q > 0.75);
}

// ---- two gags of his own: a tune with his chin, and the itch he cannot reach
const ITCH = 4.24;
export function fidget(him, u) {
  if (u < ITCH) tune(him.P, u);
  else itches(him.P, u - ITCH);
}
const NOTES = [1.15, 1.75, 2.3, 2.5, 2.7, 3.25],
  NEARER = [0, 0.2, 0, 0.1];
function tune(P, u) {
  const { F } = P;
  const dn = ease((u - 0.25) / 0.5) * (1 - ease((u - 3.6) / 0.6));
  toWrist(P, 0, BOTTOM + 0.5, 2.0, dn);
  P.hp = 0.05 * (1 - dn);
  P.rx = 0.2 * dn;
  P.tie = 1 - dn;
  go(P, HOME, NEARER, u < 3.6 ? clamp01((u - 0.3) / 0.45) : 1 - clamp01((u - 3.65) / 0.45));
  if (dn > 0.95) {
    P.touch = 1;
    let gap = 0.5;
    NOTES.forEach((n, i) => {
      gap = min(gap, 0.5 * min(1, abs(u - n) / (i === 3 || i === 4 ? 0.09 : 0.16)) ** 1.5);
      const b = u - n;
      if (b > 0 && b < 0.5) {
        P.ring = max(P.ring, 0.14 * exp(-b * 9));
        P.hum = max(P.hum, exp(-b * 6));
        P.y += 0.07 * hop(clamp01(b / 0.15));
      }
      cue(P, 'note' + i, b >= 0);
    });
    P.gap = gap;
  }
  // Listens after the first one; then he knows how it goes.
  const listen = beat(u, 1.25, 1.35, 1.6, 1.7),
    sing = span(u, 2.2, 3.3, 0.1);
  P.hr = 0.13 * sin((u - 2.2) * 5.7) * sing + (0.12 - 0.26 * ease((u - 1.44) / 0.1)) * listen;
  P.x += 0.12 * sin((u - 2.2) * 5.7) * sing;
  P.gap += 0.25 * listen;
  F.mood = u < 1.15 ? 'idle' : u < 1.7 ? 'shock' : u < 3.3 ? 'chuckle' : u < 4.1 ? 'smug' : 'idle';
  F.look = listen;
  F.brow = 0.6;
}
// An itch at the back of the head: it stings! One boot goes up for it: a short hop ... stretch, streeetch ... one big hop, over he goes. Such short legs.
function itches(P, w) {
  const { F } = P;
  const itch = beat(w, 0, 0.05, 0.09, 0.24) + 0.7 * beat(w, 0.28, 0.33, 0.37, 0.52),
    on = ease((w - 0.55) / 0.16) * (1 - ease((w - 2.12) / 0.14)),
    A = beat(w, 0.72, 0.83, 0.86, 1.0),
    B = beat(w, 1.08, 1.26, 1.52, 1.63),
    C = beat(w, 1.74, 1.92, 1.96, 2.18),
    trip = beat(w, 2.02, 2.2, 2.3, 2.62),
    jar = B * sin(w * 55);
  cue(P, 'hop0', w > 0.98);
  cue(P, 'stamp1', w > 2.24);
  cue(P, 'stamp0', w > 2.2);
  const rub = beat(w, 2.86, 3.21, 4.26, 4.56);
  P.hp -= 0.34 * itch;
  P.hr = 0.2 * itch * (w < 0.26 ? 1 : -1);
  P.wy += 0.3 * itch;
  P.wz += 0.3 * itch;
  P.y += 0.14 * itch;
  F.mood =
    w < 0.56 ? 'shock' : w < 2.02 ? 'grit' : w < 2.4 ? 'shock' : w < 3.0 ? 'angry' : w < 4.3 ? 'sleepy' : 'chuckle';
  F.look = 0.8 * on;
  F.brow = w < 0.56 ? 0.9 : 0.5;
  if (on > 0) {
    const high = 0.55 * A + 2.3 * C,
      lift = 0.3 + 0.5 * A + 1.0 * B + 1.9 * C + 0.05 * jar;
    P.x = -0.6 * on;
    P.rz = (0.14 + 0.08 * A + 0.28 * B + 0.22 * C) * on + 0.015 * jar;
    P.y = 0.42 * high + 0.1 * B;
    P.wx = (0.7 + 0.35 * B) * on;
    P.wy -= (0.5 + 0.35 * B) * on;
    P.hp += (-0.2 - 0.06 * A - 0.16 * B - 0.12 * C) * on;
    P.hr += (-0.16 - 0.16 * A - 0.42 * B - 0.3 * C) * on;
    P.wz += 0.1 * on;
    put(
      P,
      1,
      (0.35 + 0.3 * B + 0.15 * C) * on,
      on * lift,
      (-0.4 - 0.4 * max(A, B, C)) * on,
      (0.75 - 0.25 * B) * on,
      0.16 + 0.5 * on,
    );
    put(P, 0, 0, 0.42 * high * on, 0.22 * B, 0);
  }
  // Too much: he tips over to the other side and catches himself.
  if (trip > 0) {
    P.rz -= 0.42 * trip;
    P.x += 0.7 * trip;
    P.wx += 1.5 * trip;
    P.wy -= 0.1 * trip;
    P.hr -= 0.36 * trip;
    P.y -= 0.25 * beat(w, 2.18, 2.25, 2.32, 2.62);
    P.rx += 0.12 * trip;
    P.w1 += 0.25 * trip;
  }
  if (rub > 0) scratch(P, w, rub);
}
// But there is an arm back there!
function scratch(P, w, rub) {
  const { F } = P;
  const q = sin((w - 0.26) * 13);
  toWrist(P, 0.12 * sin(w * 6.5), 3.7 + 0.16 * q, 0.55, rub);
  P.hp = mix(P.hp, -0.92 + 0.1 * q, rub);
  P.hr = 0.16 * sin(w * 6.5) * rub;
  P.rx = 0.12 * rub;
  P.y = -0.12 * rub;
  const f = max(0, sin(w * 34));
  put(P, 0, 0, 0.12 * f * rub, -0.25 * f * rub);
  F.up = 0.3;
  F.look = 0;
  cue(P, 'rub' + floor((w * 13) / (2 * PI)), rub > 0.8);
}

// His laugh: the chin slaps the floor, again and again, and every slap throws him in the air.
export function laugh(him, s) {
  const { P } = him,
    { F } = P;
  const HITS = [0.42, 0.74, 1.26],
    HIGH = [0.38, 1.05, 0.3],
    LONG = [0.22, 0.38, 0.15],
    GAP = [0.32, 0.52],
    on = ease(s / 0.24) * (1 - ease((s - 2.15) / 0.42));
  let up = 1 - ease((s - 0.26) / 0.16),
    jump = 0,
    last = 9;
  HITS.forEach((h, i) => {
    const d = s - h;
    if (d >= 0) {
      last = d;
      cue(P, 'slap' + i, true);
    }
    if (i < 2) up += (i ? 1.05 : 0.6) * beat(s, h + 0.02, h + GAP[i] * 0.45, h + GAP[i] * 0.66, h + GAP[i]);
    jump += HIGH[i] * hop(clamp01(d / LONG[i]));
  });
  up = min(1.05, max(0, up));
  const wheeze = beat(s, 1.36, 1.48, 2.1, 2.25),
    q = sin(s * 40) * wheeze,
    roll = sin((s - 1.36) * 15) * wheeze * P.calm, // out of breath he rolls over the slab from edge to edge
    sway = sin(s * 7.85 - 1.7);
  toWrist(P, 0.35 * sway * up, BOTTOM + 2.3 * up, mix(2.1, 1.3, up), on);
  P.touch = on > 0.98 ? 1 - ease(up * 9) : 0;
  P.gap = 0.05 * max(0, q);
  P.near = on;
  P.hp = -0.4 * up * on + 0.05 * (1 - on);
  P.hr = 0.2 * sway * up * on + 0.03 * q + 0.13 * roll;
  P.rx = 0.2 * on - 0.25 * up;
  P.rz = 0.05 * q - 0.09 * roll;
  P.y = -0.1 * on + jump + 0.05 * q + 0.14 * abs(roll);
  P.ring = last < 0.3 ? 0.18 * exp(-last * 10) : 0;
  P.hum = exp(-last * 4);
  for (const i of [0, 1]) put(P, i, -0.25 * jump, jump * (i ? 0.75 : 0.95), 0.5 * jump, 0);
  if (wheeze > 0.3) {
    const d = max(0, sin(s * 24));
    P.y1 += 0.55 * d * wheeze;
    P.p1 -= 0.4 * d * wheeze;
  }
  F.mood = s < 1.3 ? 'haha' : s < 2.2 ? 'chuckle' : 'smug';
  F.up = 0.3 * on;
}
