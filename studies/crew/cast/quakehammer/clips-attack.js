// HEADSTRONG! He winds himself over backwards, whips the slab under his chin into the floor, and then he rings.
import { PI, beat, cos, max, min, sides, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { BOTTOM } from './model.js';
import { bell, cue, go, put, toWrist, wrist } from './pose.js';
import { BELL, D, HIT, KICK, UP } from './times.js';
const { exp } = Math;

// ---- HEADSTRONG!
// Up on a straight arm and over his own back. Now he looks at the sky: where are you? The head turns on its bearing, clack, clack, clack, and tips down to you upside down. Ah! There!
const SKY = [0.25, 4.45, -3.05],
  ASK = [0.85, 4.55, -3.3],
  COCK = [0, 4.2, -3.55],
  // Pulled back to the last notch: there the wind-up ends and the blow begins.
  DRAWN = { at: [0, 3.15, -3.45], hp: -2.2, rx: -0.76, y: -0.3, toes: -0.52 },
  CLICKS = [1.18, 1.34, 1.5],
  LEAP = 0.65,
  FRONT = 2.65,
  BACK = -1.75;
export function wind(him, u) {
  const { P } = him,
    { F } = P;
  const dip = beat(u, 0, 0.11, 0.14, 0.24),
    a = 1 - (1 - clamp01((u - 0.13) / 0.36)) ** 2.3,
    b = ease((u - 0.42) / 0.46),
    sag = snap(u - 0.84, 0.1, 0.5),
    turn = ease((u - 1.16) / 0.42),
    load = ease((u - 2.02) / 0.32),
    pull = clamp01((u - 2.14) / (D.wind - 2.14)) ** 2, // deeper and deeper, until it goes off
    tr = (load + pull) * P.calm;
  let tw = 0,
    jolt = 0;
  CLICKS.forEach((c, i) => {
    tw += (PI / 3) * snap(u - c, 0.07, 0.3);
    jolt += beat(u, c, c + 0.04, c + 0.06, c + 0.16);
    cue(P, 'ratchet' + i, u > c);
  });
  cue(P, 'whirr', load > 0.3);
  // Where are you? The whole head looks over one side, stops, then further over the other. Arm and body follow.
  const seek = (x) => 0.36 * ease((x - 0.82) / 0.09) - 0.9 * ease((x - 0.97) / 0.11) + 0.54 * ease((x - 1.14) / 0.12),
    sk = seek(u),
    late = seek(u - 0.06);
  toWrist(P, 0, 5.9, -0.7, a);
  toWrist(P, SKY[0], SKY[1] - 0.14 * min(1, sag) * b, SKY[2], b);
  toWrist(P, ...ASK, turn);
  P.wy += 0.12 * jolt;
  toWrist(P, ...COCK, load);
  toWrist(P, ...DRAWN.at, pull);
  P.es = 1;
  P.tie = 1 - b;
  P.hp = mix(mix(mix(mix(0.05, -0.35, a), BACK, b), 0.1, turn), -1.9, load);
  P.hp = mix(P.hp, DRAWN.hp, pull);
  P.tw = tw + PI * load;
  P.hy = 0.16 * turn * (1 - load);
  P.tipz = sk;
  P.hr = 0.5 * sk - 0.08 * turn * (1 - load);
  P.wx -= 0.7 * late;
  P.wy -= 0.38 * dip;
  P.rx = -0.14 * a - 0.42 * b - 0.05 * load;
  P.y = 0.14 * a - 0.1 * b - 0.12 * load - 0.35 * dip;
  P.rx += 0.1 * dip;
  P.rx = mix(P.rx, DRAWN.rx, pull);
  P.y = mix(P.y, DRAWN.y, pull);
  P.z = 0.25 * b + 0.15 * load;
  P.rz = 0.03 * sin(u * 40) * jolt + 0.2 * late;
  // On his heels, toes in the air.
  for (const i of [0, 1]) {
    const k = clamp01((u - 0.5 - 0.16 * i) / 0.22);
    put(
      P,
      i,
      0.3 * ease(k),
      0.2 * sin(PI * k),
      mix(-0.12 * ease(k) - 0.12 * b - 0.12 * load, DRAWN.toes, pull),
      0,
      sides[i] * mix(0.16, 0.3, ease(k)),
    );
    cue(P, 'stamp' + i, k >= 1);
  }
  P.shake = 1.2 * tr;
  F.mood = u < 0.4 ? 'grit' : u < 0.86 ? 'angry' : u < 1.6 ? 'shock' : u < 2.04 ? 'manic' : 'rage';
  F.up = u < 0.6 ? 0.8 : 0;
  F.look = u > 0.8 && u < 1.6 ? max(-1, min(1, -2.4 * sk)) : 0;
  F.brow = u > 0.86 && u < 1.6 ? 0.8 : -1;
  F.glow = load;
  cue(P, 'over', b > 0.9);
}

// The body once the slab stands on the floor: the swing lifts all of him off his boots, and drops him again.
function planted(P, s) {
  P.tie = 0;
  wrist(P, 0, BOTTOM, FRONT);
  P.touch = 1;
  P.hp = 0;
  P.near = 1;
  const f = clamp01(s / 0.52),
    g = clamp01((s - 0.52) / 0.2),
    h = hop(f) ** 0.8,
    r = exp(-s * 6);
  P.z = LEAP + 0.2 * h;
  P.y = 1.35 * h + 0.16 * hop(g) - 0.16 * beat(s, 0.5, 0.55, 0.58, 0.7);
  P.rx = 0.22 + 0.7 * h;
  P.rz = 0.07 * sin(s * 40) * r;
  for (const i of [0, 1])
    put(P, i, LEAP - 0.75 * h * (i ? 1 : 0.7), 1.3 * h * (i ? 1 : 0.86) + 0.12 * hop(g), 0.8 * h, sides[i] * 0.1);
  cue(P, 'drop', s > 0.52);
}
export function strike(him, u) {
  const { P } = him,
    { F } = P;
  const k = clamp01((u - 0.04) / (HIT - 0.04)),
    s = u - HIT;
  F.mood = 'bellow';
  F.glow = 1;
  F.brow = -1;
  cue(P, 'whip', k > 0.15);
  if (s <= 0) {
    const w = k * k * (1.5 - 0.5 * k),
      a = mix(-0.92, 1.54, w);
    P.tie = 0;
    P.near = 1;
    P.z = mix(0.4, LEAP, ease(k));
    const rr = mix(3.6, FRONT - P.z + 0.9, w) + 0.45 * hop(w);
    wrist(P, 0, 2.1 + rr * cos(a), P.z - 0.9 + rr * sin(a));
    toWrist(P, ...DRAWN.at, 1 - ease(k * 5));
    toWrist(P, 0, BOTTOM, FRONT, ease((k - 0.85) / 0.15));
    P.hp = mix(DRAWN.hp, 0, ease(w * 1.08));
    P.rx = mix(DRAWN.rx, 0.22, ease(k * 1.2));
    P.y = mix(-0.08, 0.3, hop(k)) + (DRAWN.y + 0.08) * (1 - ease(k * 2.5));
    for (const i of [0, 1])
      put(
        P,
        i,
        mix(0.3, LEAP, ease(k * 1.3)),
        0.5 * hop(clamp01(k * 1.15 - 0.1)),
        mix(DRAWN.toes, 0, ease(k * 3)),
        sides[i] * 0.1 * k,
      );
  } else {
    planted(P, s);
    cue(P, 'slam', true);
    P.ring = 0.5 * exp(-s * 3);
    P.hum = 1;
    F.mood = s < 0.14 ? 'bellow' : 'grit';
    F.glow = 1 - ease(s / 0.2);
  }
}

// The slab hums on the floor (that is the moment for its wedges). He lifts it, very pleased, and then he RINGS: two seconds, down to his boots, and off they walk with him the wrong way.
export const HOME = [0, 0, 0];
const OUT = [0, LEAP, 0, 0.1],
  AWRY = [0.7, 0.9, 0.45, 0.05],
  AWAY = [1.35, 0.8, 0.8];
export function recover(him, u) {
  const { P } = him;
  if (u < UP) {
    stuck(P, u);
    return;
  }
  if (u < 2.6) go(P, HOME, OUT, 1);
  else if (u < 3.25) go(P, OUT, AWRY, (u - 2.6) / 0.6, 1);
  else if (u < 6.1) go(P, AWRY, AWAY, (u - 3.3) / 0.6, 0);
  else if (u < 6.7) go(P, AWAY, AWRY, (u - 6.1) / 0.56, 1);
  else go(P, AWRY, HOME, (u - 6.75) / 0.6, 0);
  letGo(P, u);
  if (u <= BELL) return;
  rings(P, u);
  cure(P, u);
  if (u > KICK) quiet(P, u);
}
// Stuck: a short tug that drops back, a hop back, then a long one on his toes with the arm pulled straight; it only rattles, and he is jerked forward again. Then the eyes go to the slab. (It stays on the floor until UP.)
function stuck(P, u) {
  const { F } = P;
  planted(P, u + D.strike - HIT);
  P.hum = 1 - 0.45 * ease(u / UP);
  P.ring = 0.22 * exp(-u * 2);
  const one = beat(u, 0.4, 0.49, 0.52, 0.62),
    two = beat(u, 0.72, 0.9, 1.08, 1.17),
    jar = two * sin(u * 62),
    sag = beat(u, 0.6, 0.64, 0.66, 0.74) + beat(u, 1.15, 1.2, 1.23, 1.35);
  P.y += 0.3 * one + 0.62 * two - 0.14 * sag + 0.03 * jar;
  P.z -= 0.12 * one + 0.75 * two;
  P.rx -= 0.16 * one + 0.34 * two;
  P.rz += 0.02 * jar;
  P.hr += 0.014 * jar;
  P.hum += 0.9 * two;
  P.ringArm = 0.3 * two;
  const o1 = clamp01((u - 0.58) / 0.15),
    o2 = clamp01((u - 1.13) / 0.16),
    away = 0.9 * (ease(o1) - ease(o2));
  P.z -= away;
  for (const i of [0, 1]) {
    P['z' + i] -= away;
    P['y' + i] += (0.24 * hop(o1) + 0.2 * hop(o2)) * (i ? 1 : 0.8);
  }
  cue(P, 'stamp1', o1 >= 1);
  cue(P, 'stamp0', o2 >= 1);
  for (const i of [0, 1]) P['p' + i] = max(P['p' + i], 0.3 * one + (0.5 + 0.03 * jar * sides[i]) * two);
  F.mood = u < 0.3 ? 'grit' : u < 0.42 ? 'smug' : u < 1.16 ? 'grit' : 'dazed';
  F.brow = u > 1.16 ? 0.9 : -1;
  F.up = u > 1.13 ? -1 : 0;
  F.look = 0;
}
// He lifts it off the floor, very pleased.
function letGo(P, u) {
  const k = ease((u - UP) / 0.42);
  if (k >= 1) return;
  P.near = 1 - k;
  toWrist(P, 0, BOTTOM + 0.5 * hop(k), FRONT - LEAP, 1 - k);
  P.hp = 0.05 * k;
  P.rx = 0.22 * (1 - k);
  P.F.mood = 'smug';
  P.hum = 0.4 * (1 - k);
}
// And then he RINGS.
function rings(P, u) {
  const { F } = P,
    s = u - BELL;
  bell(P, s, KICK - BELL);
  const w = P.ring > 0.02 ? 1 : 0,
    sway = ease(s / 0.5) * (1 - ease((u - 3.95) / 0.3));
  F.mood = s < 0.16 ? 'shock' : 'dazed';
  F.look = 0.9 * sin(s * 5) * w;
  F.up = 0.7 * cos(s * 5) * w;
  F.brow = 0.8;
  P.hum = P.ring;
  P.wx = 0.65 * sin(s * 4.2) * sway;
  P.wy += 0.5 * beat(s, 0, 0.06, 0.14, 0.5) + 0.2 * sin(s * 8.4) * sway;
  P.hr = -0.3 * sin(s * 4.2 - 0.5) * sway;
  P.hp = 0.05 + 0.12 * cos(s * 4.2) * sway;
  P.rz = 0.1 * sin(s * 4.2 - 1) * sway;
  P.dizzy = w * ease(s / 0.4);
}
// The cure: hold it low and kick it from below.
function cure(P, u) {
  const { F } = P;
  const lay = ease((u - 3.9) / 0.4) * (1 - ease((u - 5.0) / 0.45)),
    cock = beat(u, 4.05, 4.35, 4.48, KICK),
    hit = beat(u, KICK - 0.08, KICK, KICK + 0.1, KICK + 0.5),
    bump = beat(u, KICK, KICK + 0.07, KICK + 0.14, KICK + 0.4),
    lift = max(cock, hit);
  if (lay > 0) {
    toWrist(P, 0.25, 3.75 + 0.75 * bump, 0.5, lay);
    P.near = 1;
    P.hr = mix(P.hr, -0.26 + 0.4 * bump, lay);
    P.hp = mix(P.hp, 0.12 - 0.3 * bump, lay);
    P.rz += 0.14 * lay;
    P.x -= 0.25 * lay * cos(P.ry);
    P.z += 0.25 * lay * sin(P.ry);
    if (u <= KICK) {
      F.mood = 'grit';
      F.look = 0.7;
      F.up = -0.8;
    }
  }
  if (lift > 0) {
    const c = cos(P.ry),
      n = sin(P.ry),
      fz = -0.55 * cock + 0.75 * hit;
    P.x1 += fz * n;
    P.z1 += fz * c;
    P.y1 += 0.5 * cock * (1 - hit) + 0.8 * hit;
    P.p1 = 0.55 * cock * (1 - hit) - 0.45 * hit;
  }
}
// Ah. Or is it? It twitches once more, and he waits for it.
function quiet(P, u) {
  const { F } = P;
  cue(P, 'tock', true);
  const d = beat(u, 5.55, 5.58, 5.7, 6.0);
  F.mood = u < 5.0 ? 'blink' : u < 5.55 ? 'smug' : u < 6.0 ? 'shock' : 'smug';
  F.up = 0;
  F.look = u > 5.55 && u < 6.0 ? 0.6 * sin(u * 30) : 0;
  P.dizzy = 0;
  P.wy += 0.3 * beat(u, 5.15, 5.35, 5.5, 5.58);
  P.ring = 0.45 * d;
  P.hum = d;
  P.ringBody = 0;
  if (u > 5.55) cue(P, 'ding', true);
  if (u > 7.3) F.mood = 'idle';
}
