// What he does while nobody fights, and how he walks: standing, his walk, the fidget, a laugh, sleep, and how he takes notice.
import { PI, abs, beat, min, sides, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { TAU, THIRD, WALK } from './numbers.js';
import { cue, first, kick, put, tuck } from './pose.js';
import { TOTAL } from './times.js';
const { exp, floor } = Math;

const STAND = 0.56;
const PACE = 1.25;
export function walk(him, m) {
  const { P } = him,
    { t } = P;
  if (m < 0.01) return;
  const v = him.speed ?? m * WALK,
    a = min(0.75, (v * STAND) / PACE / 2),
    up = min(1, m * 1.4);
  // Down a stage. The toe goes first, reaches, points and takes the floor; then the hip drops over it, the cube leans the other way with its chin up, and the skirt swings on by one blade and too far.
  for (const i of [0, 1]) {
    const u = (((t * PACE + i / 2) % 1) + 1) % 1,
      x = -sides[i] * 0.42 * up,
      w = sides[i] * mix(0.5, 0.22, up);
    P['a' + i] = 0;
    if (u < STAND) {
      const s = u / STAND;
      put(P, i, x, a * (1 - 2 * s), 0, up * (0.78 * (1 - ease(s / 0.3)) + 0.12 + 0.62 * ease((s - 0.6) / 0.4)), w);
    } else {
      const s = (u - STAND) / (1 - STAND),
        k = ease(s / 0.72),
        out = 0.24 * up * sin(PI * clamp01((s - 0.3) / 0.7));
      put(
        P,
        i,
        x + sides[i] * 0.3 * up * sin(PI * s),
        mix(-a, a, k) + out,
        0.62 * up * sin(PI * s ** 0.8),
        up * mix(0.74, 0.78, s) - 0.5 * up * sin(PI * clamp01(s / 0.55)),
        w,
      );
    }
  }
  // q: 0 when the boot of side 0 lands, PI when the other does.
  const n = floor(t * PACE * 2),
    f = t * PACE * 2 - n,
    on = ((n % 2) + 2) % 2 ? 1 : 0,
    was = 1 - on,
    side = mix(sides[was], sides[on], ease(f / 0.4)),
    dip = beat(f, 0, 0.26, 0.4, 0.85);
  P.dy += up * (0.2 - 0.34 * dip);
  P.x += 0.2 * up * side;
  P.lx += 0.15 * up * side;
  P.lz += up * (-0.13 - 0.05 * dip + 0.09 * beat(f, 0.55, 0.85, 0.9, 1));
  P.tx -= 0.075 * up * side;
  P.hy = -0.16 * up * side;
  P.roll = 0.035 * up * side;
  P.key = 0.5 * up * side;
  const go = clamp01((f - 0.02) / 0.5),
    swing = go < 1 ? 1 - (1 - go) ** 3 : 1,
    past = 0.3 * sin(PI * clamp01((f - 0.1) / 0.62));
  P.spin = up * (((((n % 3) + 3) % 3) + swing) * THIRD + past);
  P.open = 1 - 0.55 * up * beat(f, 0.66, 0.9, 0.96, 1) - 0.55 * up * (1 - ease(f / 0.2));
  P.F.up = 0.3;
  P.F.brow = -0.2;
  if (up > 0.5) {
    P.F.mood = dip > 0.75 ? 'sleepy' : 'smug';
    cue(P, 'tap' + on, true);
  }
}

// ---- while nobody fights: a leg held too long, and a bow into silence
export function fidget({ P }, u) {
  first(P);
  P.lz = -0.05;
  P.open = 0.85;
  if (u < BOW) holdsALeg(P, u);
  else bows(P, u - BOW);
}
const BOW = 4.3;
function holdsALeg(P, u) {
  const { F } = P;
  // One boot out, the other boot out, and a small hop brings the heels together: click. The skirt nods after it.
  const w = [clamp01((u - 0.03) / 0.13), clamp01((u - 0.13) / 0.13)],
    h = clamp01((u - 0.34) / 0.13),
    sink = beat(u, 0.22, 0.31, 0.33, 0.38) + 0.7 * beat(u, 0.46, 0.51, 0.53, 0.64);
  for (const i of [0, 1]) {
    P['x' + i] = -sides[i] * 0.23 + sides[i] * 0.27 * (ease(w[i]) - ease(h));
    P['y' + i] = 0.2 * sin(PI * w[i]) + 0.26 * sin(PI * h);
  }
  P.dy = 0.16 * sin(PI * h) - 0.14 * sink;
  P.lx = 0.05 * (sin(PI * w[0]) - sin(PI * w[1]));
  P.spin = 0.12 * beat(u, 0.5, 0.56, 0.58, 0.72);
  cue(P, 'click', u > 0.47);
  // Out goes the left leg, higher, higher still. Eyes shut: art.
  const out = ease((u - 0.7) / 0.35),
    high = ease((u - 1.05) / 1.1),
    fall = clamp01((u - 2.25) / 0.62),
    save = u - 2.87,
    on = 1 - ease((u - 3.75) / 0.28),
    leg = out * on;
  kick(P, 1, leg, 1.25, 0.35 + 0.55 * high + 0.1 * fall, 1.55 + 0.25 * high, 1.0);
  P.x = -0.45 * leg * (save > 0 ? 0 : 1);
  P.lx += -0.12 * high * on - 0.32 * fall * fall * on;
  P.p0 = 0.35 * high * (1 - fall) * on;
  P.dy += 0.1 * high * on;
  P.open = mix(0.85, 1, high);
  P.spin += 0.5 * high * on;
  P.hy = 0.25 * high * (1 - fall);
  if (u > 0.6) {
    F.mood = u < 2.3 ? 'sleepy' : u < 3.05 ? 'shock' : u < 3.35 ? 'idle' : 'smug';
    F.brow = u < 2.3 ? 0.4 : u < 3.3 ? 1 : 0;
    F.look = fall > 0 && u < 3.05 ? -1 : 0;
  }
  if (fall > 0 && save < 0) {
    P.p0 = -0.35 * fall;
    P.spin += 0.6 * sin(u * 30) * fall;
    P.open = 0.5 + 0.5 * sin(u * 34);
  }
  if (save >= 0) {
    // The point shoots out and catches him. As planned. He crosses his legs on it.
    const k = ease(save / 0.06),
      r = exp(-save * 6),
      sit = ease((save - 0.3) / 0.25);
    P.ext = k * mix(0.6, 1, on) * (1 - ease((u - 4.03) / 0.2));
    P.tip = k * ease((3.98 - u) / 0.1);
    P.x = mix(-0.45, 0, ease(save / 0.05)) * on - 0.2 * on;
    P.lx = (-0.44 + 0.3 * ease(save / 0.3) + 0.12 * r * sin(save * 26)) * on;
    P.p0 = 0;
    cue(P, 'clack', true);
    P.spin = 0.5 * on;
    tuck(P, k * on, 0);
    if (sit > 0 && on > 0) {
      kick(P, 0, sit * on, 0.0, 0.75, 1.25, 0.3);
      kick(P, 1, sit * on, -0.5, 1.0, 1.35, 0.4);
    }
    P.hy = 0.3 * beat(save, 0.4, 0.5, 0.6, 0.75);
    P.y1 = 0.42 * sin(PI * clamp01((u - 3.82) / 0.33)); /* the left boot comes down where it will stand */
  }
}
function bows(P, s) {
  const { F } = P,
    bow = beat(s, 0.15, 0.5, 0.95, 1.3),
    l = beat(s, 1.45, 1.6, 1.95, 2.1),
    r = beat(s, 2.05, 2.2, 2.5, 2.65),
    ear = beat(s, 2.7, 2.88, 3.3, 3.42),
    huff = s - 3.42;
  P.lz = -0.05 + 0.5 * bow - 0.09 * (l + r);
  P.dy = -0.35 * bow + 0.1 * (l + r);
  P.z0 = -0.8 * bow;
  P.p0 = 0.6 * bow;
  P.y0 = 0.22 * (sin(PI * clamp01((s - 0.15) / 0.3)) + sin(PI * clamp01((s - 0.97) / 0.3)));
  P.x0 = mix(P.x0, 0, bow);
  P.open = 0.85 - 0.8 * bow + 0.15 * (l + r) - 0.5 * ear;
  P.spin = 0.35 * (l - r);
  P.hy = 0.6 * l - 0.6 * r + 0.85 * ear;
  P.lx = 0.04 * (l - r) - 0.24 * ear;
  P.key = 1.2 * ear;
  F.mood =
    s < 0.5
      ? 'smug'
      : s < 1.4
        ? 'sleepy'
        : s < 2.1
          ? 'chuckle'
          : s < 2.7
            ? 'idle'
            : s < 3.3
              ? 'sniff'
              : s < 3.45
                ? 'shock'
                : 'angry';
  P.sad = s > 2.2 && s < 2.75 ? 1 : 0;
  F.look = l - r - ear;
  F.brow = ear;
  if (huff > 0) {
    // Silence. Then not. The skirt flounces, the face turns its back on you; one eye comes round again.
    const peek = beat(huff, 0.62, 0.78, 0.9, 1.02),
      away = ease(huff / 0.16) * (1 - ease((huff - 0.82) / 0.24));
    P.hy = -1.9 * away + 0.75 * peek * away;
    P.spin = -TAU * snap(huff - 0.03, 0.34, 0.02);
    P.open = 0.4 + 0.6 * ease((huff - 0.03) / 0.1);
    P.lz = -0.05 - 0.1 * away;
    P.dy = 0.1 * beat(huff, 0, 0.1, 0.14, 0.24);
    P.y1 = 0.42 * sin(PI * clamp01((huff - 0.24) / 0.2));
    cue(P, 'stamp1', huff > 0.42);
    F.mood = huff < 0.6 ? 'angry' : 'smug';
    F.look = huff > 0.6 ? 1 : 0;
    F.brow = -0.5;
  }
}

// He slaps his thighs. He has three of them, and they are knives.
export function laugh({ P }, s) {
  const { F, calm } = P,
    on = ease(s / 0.12) * (1 - ease((s - 1.62) / 0.1)) + 0.8 * ease((s - 1.95) / 0.08) * (1 - ease((s - 2.25) / 0.12)),
    q = s * 6.2 * PI,
    c = abs(sin(q)),
    n = floor(s * 6.2),
    i = n % 2,
    w = on * calm,
    hold = beat(s, 1.66, 1.74, 1.88, 1.96);
  first(P);
  P.open = 1 - 0.95 * (1 - c) * on;
  P.spin = 0.34 * sin(q) * w;
  P.lz = -0.36 * on + 0.09 * c * on + 0.16 * hold;
  P.lx = 0.07 * sin(q) * w;
  P.dy = -0.22 * on + 0.24 * c * w;
  P.drop = 0.06 * (1 - c) * on;
  P.key = 0.9 * sin(q) * w + 0.4 * s;
  P.nod = -0.02 * on;
  if (on > 0.3) {
    P['y' + i] = 0.5 * c * w;
    P['p' + i] = -0.4 * c * w;
  }
  F.mood = s < 1.62 ? 'haha' : s < 1.94 ? 'grit' : 'chuckle';
  F.brow = 0.3;
  F.up = 0.3 * on;
  cue(P, 'clap' + n, on > 0.5 && c < 0.6);
}
// Chin high, heels together, the skirt breathing. w = how much he stands and does not walk.
export function stand(P, w) {
  const { t } = P;
  first(P);
  P.dy = 0.035 * sin(2.2 * t) * w;
  P.lz = -0.05 * w;
  P.lx = 0.035 * sin(1.1 * t) * w;
  P.spin = 0.16 * sin(1.1 * t + 0.6) * w;
  P.open = 1 - (0.12 + 0.12 * sin(2.2 * t + 1)) * w;
  P.tx = 0.03 * sin(1.1 * t + 2) * w;
  P.tz = 0.03 * w + 0.02 * sin(2.2 * t) * w;
  P.hy = 0.06 * sin(0.7 * t) * w;
}
export function notice({ P }, p) {
  const { F } = P;

  const s = p * TOTAL.notice,
    up = beat(s, 0.05, 0.2, 0.42, 0.62),
    c = beat(s, 0.36, 0.42, 0.44, 0.52);
  P.dy += 0.14 * up - 0.1 * c;
  P.lz -= 0.09 * up;
  P.hy = 0.5 * beat(s, 0, 0.12, 0.2, 0.34);
  for (const i of [0, 1]) {
    P['p' + i] = 0.4 * up;
  }
  P.open = mix(P.open, 0.2, up);
  F.mood = s < 0.26 ? 'smug' : 'angry';
  F.look = s < 0.24 ? 0.8 : 0;
  F.brow = -0.7 * p;
  cue(P, 'click', s > 0.46);
}
export function sleep({ P }) {
  const { t, F } = P;

  const b = 0.5 + 0.5 * sin(t * 1.6);
  first(P);
  P.dy = -0.8 - 0.1 * b;
  P.lz = 0.16 + 0.05 * b;
  P.open = 0.1 + 0.15 * b;
  P.nod = 0.03;
  F.mood = 'sleepy';
}
export function fume({ P }, p) {
  const { F } = P;

  const s = p * 3,
    i = floor(s),
    q = s - i;
  first(P);
  P.y = 0;
  if (p < 1) {
    P['y' + (i % 2)] = 0.5 * sin(PI * min(1, q * 1.3));
    P['p' + (i % 2)] = 0;
  }
  P.lx = 0.08 * (i % 2 ? 1 : -1) * sin(PI * q);
  P.spin = -THIRD * (min(i, 3) + (p < 1 ? ease(q * 2) : 0));
  P.open = 1 - 0.7 * sin(PI * q);
  P.lz = -0.12;
  F.mood = 'rage';
  cue(P, 'stamp' + i, q > 0.75);
}
