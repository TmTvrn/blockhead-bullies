// Pirouette! A curtsy, up on the point, four clicks backwards, and one long breath. Then the dance, until he lies there and gets up as if nothing had been.
import { PI, abs, beat, cos, max, min, sides, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { FALL, FULL, LOOP, STILL, TOPPLE, look as danceAt } from './dance.js';
import { TAU } from './numbers.js';
import { cue, first, kick, lame, rise, tuck } from './pose.js';
import { NOTCH, UP } from './times.js';
const { atan2, exp, floor } = Math;

const CREEP = 0.34;
const BACKWARD = -0.62 * NOTCH.length - CREEP;
export function wind(him, u) {
  const { P } = him,
    { F, calm } = P;
  const down = beat(u, 0, 0.26, 0.46, 0.64),
    up = clamp01((u - 0.56) / 0.4),
    hang = ease((u - 1.5) / 0.12),
    full = clamp01((u - 1.5) / 0.6),
    gone = ease((u - 0.5) / 0.14);
  let a = 0,
    jolt = 0;
  NOTCH.forEach((at, i) => {
    a += snap(u - at, 0.07, 0.2);
    jolt += beat(u, at - 0.05, at + 0.02, at + 0.05, at + 0.15) * (i % 2 ? 1 : -1);
    cue(P, 'notch' + i, u > at);
  });
  first(P);
  P.x += 0.34 * down;
  // The left boot stands still, he goes over it.
  P.x0 = mix(P.x0, 0.1, down);
  P.z0 = -0.85 * down;
  P.p0 = 0.6 * down;
  P.y0 = 0.25 * sin(PI * clamp01(u / 0.26)) + 0.28 * sin(PI * clamp01((u - 0.45) / 0.36));
  P.dy = -0.62 * down;
  P.lz = 0.3 * down * (1 - gone * 0.4);
  P.lx = 0.12 * down;
  P.open = mix(1, 0.25, beat(u, 0, 0.12, 0.14, 0.44));
  P.spin = 0.5 * down;
  F.up = 0.8 * down;
  rise(P, up);
  cue(P, 'clack', up > 0.35);
  P.spin += -0.62 * a;
  P.open = min(P.open, 1 - 0.95 * ease((u - 0.82) / 0.5));
  P.hy = 0.1 * abs(jolt) + ((0.13 * a) / 4) * (1 - hang) + 0.0;
  P.lx += 0.075 * jolt;
  P.lz += -0.05 * abs(jolt) + 0.07 * hang;
  P.key = 1.5 * a;
  P.shake = hang * calm * (0.7 + 4 * full * full);
  P.spin -= CREEP * (full - 0.05 * hang * sin(u * 38) * full);
  P.key -= 0.8 * full + 0.25 * sin(u * 70) * full * calm;
  P.drop = 0.08 * full;
  P.nod = 0.03 * full;
  lame(him, up);
  P.gap = 0.3 * ease((u - 0.5) / 0.9) + 0.35 * abs(jolt) + 0.06 * hang * sin(u * 70); // without its buckle the seam rattles at every notch
  P.ext -= 0.34 * full ** 1.4; // he presses down on his point: the load before the leap
  F.mood = u < 0.6 ? 'smug' : u < 0.95 ? 'idle' : hang < 0.5 ? 'grit' : u < 1.86 ? 'angry' : 'manic';
  F.brow = hang > 0.5 ? -1 : -0.3;
  F.glow = 0.7 * hang;
}

const D = {}; // the dance at this moment
// The dance itself comes from dance.js. Here is what he makes of it.
export function pirouette(him, s) {
  const { P } = him;
  danceAt(s, D);
  P.ext = mix(0.66, 1, ease(s / 0.08));
  P.tip = 1;
  P.y = 0.5 * hop(clamp01(s / 0.2));
  P.x = D.x;
  P.z = D.z;
  P.lx = D.lx;
  P.lz = D.lz;
  P.w = D.w;
  P.spin = BACKWARD * (1 - ease(s / 0.3)) + D.a;
  P.open = mix(0.05, 1, ease((s - 0.04) / 0.1)) * (1 - 0.55 * ease((s - 2.3) / 1.1));
  P.open = mix(P.open, -0.35, ease((s - FALL + 0.12) / 0.26));
  // The blades fold, so that the rim takes the floor.
  P.key = -0.5 * D.a * (s < TOPPLE ? 1 : 1) + 6 * (1 - ease(s / 0.3));
  tuck(P, 1);
  P.hy = 0;
  unbalanced(him, s);
  if (s < LOOP) whirls(P, s);
  else if (s < TOPPLE + 0.12) slowsDown(P, s);
  if (s < TOPPLE) return;
  rolls(P, s);
  splits(P, s);
  if (s < UP) lies(P, s);
  else getsUp(P, s);
}
function unbalanced(him, s) {
  const { P } = him,
    { calm } = P;
  // Blades lost: the heavy side pulls his axis round with it, and once he slows down it thumps once a turn. Buckle lost: the wind drives the seam open, the clang claps it shut.
  const till = 1 - ease((s - FALL + 0.1) / 0.3),
    slowly = ease((s - 1.5) / 0.4) * till,
    turn = D.a / TAU;
  const heavy = till > 0 ? lame(him, till) : 0;
  if (heavy && slowly > 0) {
    P.y += (heavy > 0.05 ? 0.24 : 0.15) * hop(turn - floor(turn)) * slowly * calm;
    cue(P, 'lump' + floor(turn), true);
  }
  const h = s - TOPPLE;
  P.gap =
    h < 0
      ? 0.3 + (0.7 * D.w) / FULL + 0.08 * sin(s * 40) * clamp01(D.w / 12)
      : 0.5 * (1 - ease(h / 0.04)) + 0.4 * beat(h, 0.05, 0.11, 0.13, 0.2) + 0.15 * beat(h, 0.22, 0.27, 0.28, 0.34);
  if (h > 0.03) cue(P, 'seam', true);
}
function whirls(P, s) {
  const { F, calm } = P;
  cue(P, 'go', true);
  cue(P, 'hop', s > 0.2);
  F.mood = s < 0.3 ? 'bellow' : s < 1.35 ? 'manic' : 'smug';
  F.brow = s < 1.35 ? -0.7 : 0;
  if (s > 0.25) cue(P, 'trail' + floor(s * 14), true);
  P.shake = 0.3 * calm;
}
function slowsDown(P, s) {
  const { F } = P,
    slow = clamp01((s - LOOP) / (TOPPLE - LOOP));
  // Slower. The lean grows. He calls it dancing: always the leg opposite to where he is falling goes out.
  const way = atan2(D.lx, D.lz),
    k = ease((slow - 0.12) / 0.25);
  for (const i of [0, 1]) {
    const o = max(0, -sin(way) * sides[i]) ** 0.7,
      f = max(0, -cos(way));
    kick(P, i, k * max(o, f * 0.7), mix(0.15, PI / 2, o), 0.75, 1.62, 0.9);
  }
  P.hy = -0.35 * k * sin(way + 0.6) * slow;
  F.mood = slow < 0.34 ? 'smug' : slow < 0.62 ? 'idle' : slow < 0.8 ? 'grit' : 'shock';
  F.look = -sin(way) * k;
  F.up = slow > 0.6 ? 0.6 * cos(way) : 0;
  F.brow = slow;
  cue(P, 'wob' + floor(D.f / TAU + 40), slow > 0.2 && s < TOPPLE);
}
function rolls(P, s) {
  const { t, calm } = P;
  cue(P, 'clang', true);
  if (s < STILL - 0.35) cue(P, 'grind' + floor(s * 11), true);
  // The clang: the cube comes down after the skirt and stays there for a breath, one small bounce, and only then the roll.
  const h = s - TOPPLE,
    late = beat(h, 0.03, 0.09, 0.17, 0.34);
  P.roll = 0.1 * late * sin(D.f);
  P.nod = 0.1 * late * cos(D.f);
  P.bx = 0.16 * late * sin(D.f);
  P.bz = 0.16 * late * cos(D.f);
  // Round he goes on the rim, legs in the air.
  const roll = rolling(s);
  for (const i of [0, 1]) {
    const q = t * 13 + i * PI,
      under = max(sides[i] * sin(D.f), cos(D.f)),
      free = 1 - ease((under + 0.35) / 0.6);
    tuck(P, ease((s - TOPPLE) / 0.12) * roll, i);
    // The boot on the low side stays in.
    kick(P, i, free * roll * ease((s - TOPPLE) / 0.25), 0.3 + 0.2 * sin(q), 0.6 + 0.42 * sin(q) * calm, 1.4, 0.2);
  }
}
const rolling = (s) => 1 - ease((s - STILL + 0.5) / 0.4);
// How much his legs shake in the split.
const strainAt = (s, calm) =>
  calm * (beat(s, 5.72, 5.8, 5.96, 6.0) * 0.6 + beat(s, 6.2, 6.28, 6.42, 6.46) * 0.8 + beat(s, 6.62, 6.7, 6.84, 6.88));
// How much it jolts him when a leg slips.
const joltAt = (s) =>
  beat(s, 5.98, 6.04, 6.06, 6.3) - beat(s, 6.44, 6.5, 6.52, 6.78) + 0.8 * beat(s, 6.86, 6.94, 6.98, 7.25);
// The pose: that was the finale. A split, toes pointed, and it is heavy: the legs shake, slip a bit, are hurried up again, each time not quite as high. Nobody claps, so in the end it wilts.
function splits(P, s) {
  const end = ease((s - UP) / 0.3),
    pose = ease((s - STILL + 0.15) / 0.3) * (1 - end),
    jolt = joltAt(s),
    strain = strainAt(s, P.calm);
  const st = (at, deep, back) => deep * ease((s - at) / 0.07) - back * ease((s - at - 0.17) / 0.13),
    jit = sin(s * 62) * strain,
    slipA = st(5.98, 0.6, 0.5) + st(6.86, 0.75, 0.1),
    slipB = st(6.44, 0.75, 0.6) + st(6.93, 0.7, 0.05);
  kick(P, 1, pose, 1.3, 1.2 - 0.75 * slipA + 0.08 * jit, 1.86 - 0.3 * slipA, 1.1 - 0.9 * slipA);
  kick(P, 0, pose, 1.3, 1.2 - 0.7 * slipB + 0.08 * sin(s * 62 - 2.1) * strain, 1.86 - 0.36 * slipB, 1.1 - 0.8 * slipB);
  P.oC = -0.7 * ease((s - 5.0) / 0.4) * (1 - end);
  P.lx += pose * (0.13 * jolt + 0.02 * jit);
  P.oA =
    pose *
    (-0.32 * ease((s - 6.0) / 0.12) -
      0.3 * ease((s - 6.88) / 0.14) +
      0.12 * sin(max(0, s - 6.0) * 17) * exp(-max(0, s - 6.0) * 3.5));
  P.oB = pose * (0.1 * jit - 0.35 * ease((s - 6.96) / 0.12));
  P.key +=
    pose *
    0.55 *
    (snap(s - 5.75, 0.05, 0.3) + snap(s - 6.15, 0.05, 0.3) + snap(s - 6.55, 0.05, 0.3) + snap(s - 6.95, 0.05, 0.3));
  cue(P, 'slip0', s > 6.0);
  cue(P, 'slip1', s > 6.46);
  cue(P, 'slip2', s > 6.88);
}
function lies(P, s) {
  const { F } = P;
  P.hy = rolling(s) * 0.5 * sin(D.f * 1.0 + 1) * ease((s - TOPPLE) / 0.12);
  const l = beat(s, 6.0, 6.12, 6.32, 6.42),
    r = beat(s, 6.42, 6.54, 6.76, 6.9);
  P.hy += 0.5 * l - 0.5 * r;
  P.nod += 0.03 * (l + r) + 0.02 * joltAt(s);
  F.mood =
    s < STILL - 0.2
      ? s < TOPPLE + 0.5
        ? 'shock'
        : 'dazed'
      : s < 6.02
        ? 'sleepy'
        : s < 6.8
          ? 'wink'
          : s < 7.02
            ? 'idle'
            : 'angry';
  F.look = s > 6 ? l - r : 0;
  F.brow = s > 6.8 ? -0.6 : 0.4 + 0.5 * strainAt(s, P.calm);
  F.up = 0.1;
  P.open = mix(P.open, 1.0, ease((s - STILL + 0.1) / 0.25));
  P.sad = s > 6.74 ? 1 : 0;
  cue(P, 'there', s > STILL + 0.05);
}
function getsUp(P, s) {
  const { F } = P;
  // Knees to the chest, a kick, and he stands as if nothing had been.
  // One arc: from lying back over the top into a crouch that leans forward. The change from point to boots runs along the whole hop.
  const q = s - UP,
    h = clamp01((q - 0.13) / 0.41),
    arc = h * h * (3 - 2 * h),
    land = ease((q - 0.36) / 0.17),
    done = max(0, q - 0.54);
  P.lx *= 1 - ease(q / 0.12);
  P.lz = mix(-0.47, 0.25, arc) * (1 - ease((q - 0.56) / 0.24)) - 0.06 * ease((q - 0.7) / 0.2);
  P.tip = 1 - ease((q - 0.17) / 0.34);
  P.ext = 1 - ease((q - 0.26) / 0.24);
  P.y = 0.85 * hop(h);
  kick(P, 0, beat(q, 0.08, 0.2, 0.26, 0.4), 0, 0.9, 1.7, 0);
  kick(P, 1, beat(q, 0.08, 0.2, 0.26, 0.4), 0, 0.9, 1.7, 0);
  for (const i of [0, 1]) P['a' + i] *= 1 - land;
  first(P, land);
  P.dy = -0.5 * beat(done, -0.03, 0.06, 0.1, 0.3);
  P.open = mix(1, 0.15, ease((q - 0.1) / 0.15));
  P.spin = D.a + TAU * ease((q - 0.56) / 0.45);
  P.open = mix(P.open, 1, ease((q - 0.58) / 0.2));
  P.hy = 0;
  cue(P, 'land', q > 0.53);
  F.mood = q < 0.55 ? 'grit' : 'smug';
  F.brow = q < 0.5 ? -0.5 : 0;
  F.up = 0.2;
}
