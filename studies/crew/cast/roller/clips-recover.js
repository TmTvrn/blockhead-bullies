// The whole second half on one time line: back off, admire, one flaw. Fix it. Oh no.
import { abs, beat, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { FAR, SITZ, car, strip, wheels } from './drive.js';
import { WHEELX } from './model.js';
import { rnd } from './numbers.js';
import { cue, spill, splash } from './pose.js';
import { FLAW, HOMEWARD, OFF, SEAT, SLIDE, SPIN, THERE, UP, slowLook } from './times.js';
const { exp, floor } = Math;

const EYE = [1.02, 4.42, 0.2]; // the flaw
export function recover(P, s) {
  const u = slowLook(s);
  const [x, z, yaw] = car(u);
  P.x = x;
  P.z = z;
  P.ry = u > SEAT ? 0 : yaw;
  P.steer = u < SLIDE ? 1 : 0;
  P.drive = u < OFF ? z : u < SLIDE ? z + 0.25 * ease((u - OFF) / 0.8) : z;
  P.dr = 4.4 + 0.45;
  P.level = 0.38;
  P.wet = 0.6 - 0.25 * ease(u / 3);
  strip(P, FAR + 2.5);
  const { way } = P;
  way.flaw = u < 4.15 ? [EYE[0], EYE[1], EYE[2] * (1 - ease((u - 4.0) / 0.12))] : null;
  way.wide = 1;
  if (u > OFF) way.tr = wheels(u);
  if (u < OFF) admires(P, u);
  else if (u < SLIDE) mends(P, u);
  else slides(P, u);
}
function admires(P, u) {
  const { F } = P,
    stop = beat(u, 0, 0.1, 0.16, 0.44),
    up = ease((u - 0.3) / 0.25),
    look = ease((u - HOMEWARD + 0.05) / 0.25);
  P.rx = 0.12 * stop - 0.05 * up * (1 - look);
  P.dy = -0.16 * (1 - up) + 0.95 * up;
  P.dz = 0.1 * up;
  P.drip = up * (1 - look);
  P.y = -0.06 * stop;
  P.smoke = 0.3;
  P.side = u < 0.2 ? 0.6 : 0;
  F.mood = u < 0.5 ? 'grit' : 'smug';
  if (look > 0) sights(P, u, look);
  // For that look he goes down on his belly: wheels flat out, the fork stretched far before him, his nose on the drum, wagging his tail like a dog. Up again only with the shock.
  const low = ease((u - 1.12) / 0.32) * (1 - ease((u - FLAW) / 0.09));
  P.y -= 0.37 * low;
  P.rx -= 0.085 * low;
  P.by = 0.15 * sin(u * 8.5) * low * P.calm;
  P.rz *= 1 - 0.35 * low;
  P.dz += 1.1 * low;
  P.dy -= 0.2 * low;
  P.flop = 0.95 * low;
  P.lean = 0.16 * sin(u * 8.5 - 0.9) * low;
  P.pop = 0.1 * low * abs(sin(u * 8.5));
}
// Along the left edge, along the right edge, one eye shut, the brim pulled down against the sun.
function sights(P, u, look) {
  const { F, calm } = P,
    see = u - FLAW;
  const a = beat(u, 1.5, 1.66, 1.88, 1.98),
    b = beat(u, 1.94, 2.08, 2.34, 2.46);
  P.rx = 0.085 * look;
  P.dy = mix(0.95, 0.12, look);
  P.cap = 0.34 * look;
  P.rz = 0.1 * (b - a);
  P.y = 0.03 * look;
  F.mood = see < -0.02 ? 'wink' : 'shock';
  F.look = 0.9 * (a - b) * -1;
  F.up = -0.8;
  F.brow = -0.5;
  if (see > 0) {
    const j = snap(see, 0.05, 0.3),
      g = ease((see - 0.24) / 0.1);
    P.cap = mix(0.34, -0.05, min(1, j));
    P.rx = 0.085 - 0.14 * j + 0.17 * g;
    P.y = 0.12 * j - 0.1 * g;
    P.kick = 0.45 * beat(see, 0.02, 0.12, 0.15, 0.27);
    P.pop = 0.6 * beat(see, 0, 0.06, 0.1, 0.24);
    F.look = 0.9;
    F.brow = g > 0.5 ? -1 : 1;
    F.mood = g > 0.5 ? 'grit' : 'shock';
    P.shake = 0.7 * g * calm;
    P.smoke = 0.3 + 0.6 * g;
    cue(P, 'toot3', see > 0.02);
  }
}
// There. Dab. Dab. Gone. Now back ... back! ... why does it not go back?
function mends(P, u) {
  const { F, calm } = P,
    go = beat(u, OFF, OFF + 0.12, THERE - 0.2, THERE),
    d1 = beat(u, 3.86, 3.94, 3.97, 4.04),
    d2 = beat(u, 4.04, 4.12, 4.16, 4.26),
    ok = beat(u, 4.18, 4.26, 4.36, 4.42),
    sp = clamp01((u - SPIN) / 0.2),
    s = u - SPIN;
  P.dy = 0.5 - 0.56 * max(d1, d2) + 0.25 * ok + 0.3 * sp;
  P.dz = 0.1;
  P.rx = -0.05 * go + 0.06 * max(d1, d2) - 0.03 * ok + 0.05 * sp;
  P.tilt = -0.1 * max(d1, d2);
  P.rz = 0.03 * go;
  P.smoke = 0.4 + 0.5 * sp;
  P.pop = 0.3 * ok + 0.25 * sp * abs(sin(u * 40));
  P.cap = 0.18 * (1 - sp);
  F.mood = u < 4.02 ? 'grit' : u < 4.42 ? 'smug' : s < 0.2 ? 'stun' : 'shock';
  F.look = u < 4.2 ? 0.7 : 0;
  F.up = u < 4.42 ? -0.8 : -0.4;
  F.brow = u < 4.02 ? -1 : u > SPIN ? 1 : 0;
  cue(P, 'dab2', u > 3.94);
  cue(P, 'dab3', u > 4.12);
  // He straightens up out of his crouch while he sets off.
  const rest = 1 - ease((u - OFF) / 0.2);
  if (rest > 0) {
    P.rx += 0.115 * rest;
    P.y += 0.02 * rest;
    P.dy = mix(P.dy, 0.12, rest);
    P.cap = mix(P.cap, -0.05, rest);
  }
  if (sp > 0) {
    P.slL = P.slR = (-17 * s * s) / (s + 0.1);
    P.shake = 1.1 * sp * calm;
    P.y = -0.05 * sp;
    P.rz = 0.05 * sin(s * 30) * sp;
    spray(P, s);
    cue(P, 'skid' + floor(s * 9));
  }
}
// Round he goes on his own fresh paint, arms out, and lands on his own tray.
function slides(P, u) {
  const { F, calm } = P,
    s = u - SLIDE,
    k = clamp01(s / (SEAT - SLIDE)),
    l = u - SEAT;
  P.slL = -4.47 - 9 * (1 - (1 - k) ** 2);
  P.slR = -4.47 + 7 * (1 - (1 - k) ** 2);
  const slip = beat(s, 0, 0.1, 0.16, 0.34);
  const fly = ease((s - 0.13) / 0.22) * (1 - ease((l + 0.12) / 0.12));
  P.rz = (0.16 * slip - 0.13 * fly) * calm;
  P.turn = -0.2 * slip;
  P.lean = -0.3 * slip;
  P.rx = -0.08 * fly;
  P.dy = 0.55 * (1 - fly) * (1 - ease((l + 0.12) / 0.12)) + 1.15 * fly + 0.35 * fly * sin(s * 11);
  P.dz = 0.5 * fly;
  P.tilt = 0.26 * fly * sin(s * 9);
  P.cap = 0.3 * fly * abs(sin(s * 12));
  P.smoke = 0.7 * (1 - k);
  F.mood = k < 0.5 ? 'shock' : k < 0.92 ? 'dazed' : 'stun';
  F.brow = 1;
  F.look = sin(s * 9);
  if (k < 0.8) spray(P, 0.34 + s, 0.7);
  // Out of the straining he was in.
  const rest = 1 - ease(s / 0.12);
  if (rest > 0) {
    P.dy = mix(P.dy, 0.8, rest);
    P.dz = mix(P.dz, 0.1, rest);
    P.rx += 0.05 * rest;
    P.y -= 0.05 * rest;
    P.rz += 0.05 * sin((SLIDE - SPIN + s) * 30) * rest;
  }
  if (l > -0.05) sits(P, u, l);
}
function sits(P, u, l) {
  const sit = snap(u - SEAT + 0.05, 0.09, 0.14) * (1 - ease((u - UP + 0.1) / 0.26)),
    ring = exp(-max(0, l) * 5);
  P.flop = sit;
  P.dz += 0.75 * sit;
  P.turn += 0.16 * sit;
  P.y = -0.66 * sit;
  P.rx = -0.33 * sit + 0.05 * sin(l * 24) * ring * sit;
  P.rz = 0.05 * sin(l * 19) * ring * sit;
  P.dy = -0.1 * sit + 0.5 * beat(l, 0, 0.08, 0.1, 0.26);
  P.level = mix(0.38, 0.12, sit);
  P.way.splat = [0, SITZ - 0.75, 2.25 * ease((l + 0.02) / 0.12), 1];
  splash(P, l, SITZ - 0.4, 22, 0, 1.6, 12);
  cue(P, 'seat', l > 0);
  P.pop = 0.5 * beat(l, 0, 0.05, 0.08, 0.3);
  sees(P, u, l, sit);
}
// The cap falls over his eyes. He lifts it. He sees it.
function sees(P, u, l, sit) {
  const { F } = P,
    shut = snap(l - 0.03, 0.07, 0.1) * (1 - ease((l - 0.5) / 0.22)),
    h = l - 0.55,
    a = beat(h, 0.18, 0.28, 0.48, 0.58),
    b = beat(h, 0.5, 0.6, 0.84, 0.98),
    slump = ease((h - 0.92) / 0.16) * (1 - ease((u - UP + 0.05) / 0.2)),
    last = ease((h - 1.06) / 0.2);
  P.cap = shut * 0.95 - 0.07 * ease(h / 0.2) * sit;
  F.mood = h < 0 ? 'dazed' : h < 0.98 ? 'shock' : 'sleepy';
  F.look = a - b;
  P.by = (0.36 * a - 0.36 * b) * sit;
  P.rx += 0.09 * max(a, b) * sit + 0.04 * slump;
  P.y += (0.17 * ease((h - 0.08) / 0.14) * (1 - slump) - 0.02 * slump) * sit;
  F.up = h > 0 ? -0.9 : 0;
  F.brow = 1;
  P.rz += 0.09 * (b - a) * sit;
  P.lean =
    (0.12 * (b - a) + 0.05 * sin(h * 21) * exp(-max(0, h - 0.1) * 3) + 0.5 * last) * (1 - ease((u - UP - 0.3) / 0.3));
  P.smoke = 0.14 + 0.5 * beat(h, 1.2, 1.28, 1.36, 1.6);
  cue(P, 'sigh', h > 1.2);
  if (u > UP - 0.1) getsUp(P, u - UP);
}
function getsUp(P, v) {
  const { F } = P;
  P.y += 0.16 * beat(v, -0.05, 0.08, 0.12, 0.3);
  P.dy = 0.5 * beat(v, 0.02, 0.14, 0.7, 0.9);
  F.mood = 'sleepy';
  F.up = -0.6;
  P.way.dry = ease((v - 0.05) / 0.85);
  P.wet = mix(0.35, -0.72, ease(v / 0.9));
  P.level = mix(0.12, 0.72, ease(v / 0.9));
}
// What the tires throw up while they spin.
function spray(P, s, w = 1) {
  for (let i = 0; i < 12; i++) {
    const T0 = 0.5,
      a = s / T0 + i / 12,
      n = floor(a),
      q = (a - n) * T0,
      sd = i % 2 ? 1 : -1;
    if (s - q < 0.03) continue;
    const c = cos(P.ry),
      e = sin(P.ry),
      lx = sd * (WHEELX + 0.3 * (rnd(i + n) - 0.5)),
      lz = -0.5;
    spill(
      P,
      q,
      P.x + lx * c + lz * e,
      0.3,
      P.z - 1.5 - lx * e + lz * c,
      3.4 * (rnd(i * 3 + n) - 0.5) + 6 * e,
      7 + 5 * rnd(i + n * 7),
      9 * c * (0.6 + rnd(i + n * 5)),
      0.09 * w + 0.07 * rnd(i + n),
      0.3,
    );
  }
}
