// ---- Heavy or not?  The trays quarrel, one is hauled up tooth by tooth, he turns it over you and holds it there, trembling. Then he lets go.
import { beat, sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { until } from '../../kit/cues.js';
import { PLAY } from './model.js';
import { keys, snap } from './tools.js';
import { pulled } from './clips-lone.js';
import { LAND, WIDE, YAW } from './numbers.js';
import { HALF, cue, hold, jump, look, put, step } from './pose.js';
import { GO, HIT, TOTAL } from './times.js';
const { PI, abs, atan2, cos, exp, floor, max, min, sin } = Math;

const PULL = [
    [0.06, 0.8],
    [0.36, -1.0],
    [0.64, 1.15],
    [0.9, -1.3],
  ], // the quarrel: when, how far
  TEETH = [1.16, 1.3, 1.44, 1.58, 1.7],
  MORE = 0.42; // the last two teeth
// Seconds after he let go: the fall, the other tray that comes up behind his back, the long way down, the long way up.
const BONK = 0.62,
  SPLIT = 1.92,
  DOWN = SPLIT + 1.05,
  OFF = SPLIT + 1.5,
  UP = SPLIT + 2.1,
  SPREAD = [0, 0.25, 0.47, 0.65, 0.81].map((s) => SPLIT + s);
// And after UP.
const DRAG = [0.42, 0.68, 0.94],
  HOPS = [1.2, 1.46, 1.7],
  TALL = 1.98;
// Mirrored, the tray would come down on his other side: while his boots step out he turns so far that it still lands where he aimed, and the hops at the end bring him back.
export function facingYou(phase, p) {
  const u = phase === 'wind' ? p * TOTAL.wind : 0,
    r = phase === 'recover' ? p * TOTAL.recover + TOTAL.strike - GO - UP : -9;
  let k = 0;
  if (phase === 'wind') k = ease((u - 1.1) / 0.58);
  else if (phase !== 'notice') k = 1 - ease((r - HOPS[0]) / (HOPS[2] + 0.2 - HOPS[0]));
  return -2 * atan2(-LAND[0], LAND[1]) * k;
}

// He hauls: tooth by tooth, and two more that cost him everything. `late`: the one with one tray is a little slower.
function hauls(P, u, d, late) {
  TEETH.forEach((at, i) => {
    d += ((PLAY + 1.3 - MORE) / 5) * snap(u - at - late, 0.07, 0.25);
    cue(P, 'tooth' + i, u > at + (0.04 + late));
  });
  cue(P, 'tooth5', u > 1.92);
  cue(P, 'tooth6', u > 2.18);
  return d + MORE * (0.5 * snap(u - 1.88, 0.06, 0.2) + 0.5 * snap(u - 2.14, 0.06, 0.2));
}
// How far the chain is (d), the jolt that goes through him, and which hand pulled last.
function quarrels(P, u) {
  let d = 0,
    jolt = 0,
    was = 0,
    last = 0;
  PULL.forEach(([at, to], i) => {
    d += (to - was) * snap(u - at, 0.12, 0.16);
    was = to;
    jolt += beat(u, at, at + 0.07, at + 0.1, at + 0.26) * (i % 2 ? 1 : -1);
    if (u > at) last = i + 1;
    cue(P, 'pull' + i, u > at + 0.09);
  });
  return { d: hauls(P, u, d, 0), jolt, last };
}
const HEAVES = [
  [0, -1.15],
  [0.36, -0.15],
  [0.42, -0.15],
  [0.53, -1.45, 'i'],
  [0.6, -1.25],
  [0.66, -1.3],
  [0.98, 0.2],
  [1.02, 0.2],
  [1.13, -1.42, 'i'],
  [1.18, -1.3],
];
// With one tray: he heaves the one he has, slowly, and it always drops back at once.
function heaves(P, u) {
  const d = keys(u, HEAVES),
    lift = clamp01((d + 1.2) / 1.4);
  cue(P, 'pull1', u > 0.52);
  cue(P, 'pull3', u > 1.12);
  return {
    d: hauls(P, u, d, 0.02),
    jolt: beat(u, 0.44, 0.52, 0.55, 0.68) + beat(u, 1.04, 1.12, 1.15, 1.3) - 0.9 * lift,
    last: (u > 0.42 && u < 0.7) || u > 1.02 ? 1 : 0,
  };
}
export function wind(him, u) {
  const { P } = him,
    { F, t, calm } = P;
  const { d, jolt, last } = him.lone ? heaves(P, u) : quarrels(P, u),
    haul = ease((u - 1.12) / 0.62),
    hang = ease((u - 1.76) / 0.12),
    load = ease((u - 2.02) / 0.24),
    still = ease((u - 2.25) / 0.05),
    strain = clamp01((u - 1.78) / 0.46),
    tr = hang * calm * (0.5 + 2.2 * strain ** 2) * (1 - still),
    give = beat(u, 1.97, 2.04, 2.05, 2.15),
    sway = hang * (1 - still) * sin((u - 1.78) * 15) * (0.4 + 0.6 * strain);
  P.d = d;
  P.rz = 0.17 * jolt * (1 - haul) - 0.24 * haul - 0.05 * load;
  P.x = -0.3 * jolt * (1 - haul) + 0.42 * haul;
  P.y = -0.12 * abs(jolt) + 0.1 * haul - 0.2 * load;
  P.ry = mix(0.12 * -jolt, YAW, haul) + 0.06 * load;
  P.rx = -0.06 * abs(jolt) - 0.12 * haul - 0.05 * load;
  P.shake = tr;
  for (const i of [0, 1]) {
    const at = [1.1, 1.42][i],
      k = clamp01((u - at) / 0.24);
    step(P, i, [0, 0], [sides[i] * WIDE, i ? -0.3 : 0.55], k, 0.36);
    P[HALF[i].w] = 0.12 + 0.3 * ease(k) * (i ? 0 : 1);
    cue(P, 'plant' + i, k >= 1);
  }
  P.y -= 0.42 * give;
  P.rz -= 0.1 * give;
  P.p1 = -0.16 * give;
  cue(P, 'plant3', u > 2.13); // the leg he leans on gives, and catches
  P.a0 = 0.18 * abs(jolt) + 0.17 * sway + 0.03 * sin(t * 31) * tr;
  P.a1 = 0.18 * abs(jolt);
  P.f0 = -0.1 * haul;
  P.g0 = (0.05 + 0.05 * strain) * abs(sin(t * 37)) * tr;
  F.mood = until(u, 'grit', 0.34, 'shock', 0.62, 'chatter', 1.1, 'angry', 1.76, 'manic', 2.02, 'rage');
  if (him.lone && u < 1.16) F.mood = last ? 'shock' : 'grit';
  look(P, haul > 0.4 ? -0.6 * (1 - hang) : last % 2 && !him.lone ? 1 : -1, haul > 0.4 ? 0.6 * (1 - hang) : -0.4);
  F.brow = u < 1.1 ? (last % 2 ? -0.8 : 0.6) : -1;
  F.glow = 0.7 * hang;
}

const SHOOTS_UP = [
  [0.1, 0],
  [0.24, 0.35, 'i'],
  [0.42, 2.6, 'l'],
  [BONK, 4.5, 'i'],
  [BONK + 0.1, 4.12, 'o'],
  [BONK + 0.2, 4.47, 'i'],
  [OFF - 0.1, 4.47],
  [OFF + 0.08, 4.0, 'i'],
  [OFF + 0.42, 0.2, 'l'],
  [OFF + 0.62, -0.32, 'o'],
  [OFF + 0.9, 0.14],
  [OFF + 1.2, 0],
];
const LEANS = [
  [0.24, 0],
  [BONK, 1],
  [OFF, 1],
  [OFF + 0.4, 0],
];
// He lets go. u = seconds since then.
export function after(him, u) {
  const { P } = him,
    { F } = P,
    fall = u < 0 ? 0 : min(1, (u / HIT) ** 2),
    hit = u - HIT,
    bonk = u - BONK,
    r = hit > 0 ? exp(-hit * 6) : 0,
    back = ease((u - 0.9) / 0.5);
  P.d = mix(PLAY, -PLAY, fall);
  P.ry = mix(YAW + 0.06, YAW, fall) * (1 - ease((u - 1.5) / 0.4));
  P.rz = mix(-0.29, 0.2, ease(u / 0.17)) * (1 - ease((u - 0.3) / 0.35));
  P.rx = mix(-0.17, 0.22, ease(u / 0.17)) * (1 - 0.75 * ease((u - 0.35) / 0.3));
  P.x = mix(0.42, -0.35, ease(u / 0.18)) * (1 - back);
  P.y =
    mix(-0.1, 0.18, ease((u + 0.055) / 0.055)) * (1 - fall) -
    0.5 * beat(u, HIT - 0.04, HIT + 0.05, HIT + 0.08, HIT + 0.32);
  for (const i of [0, 1]) {
    put(P, i, sides[i] * WIDE, 0, i ? -0.3 : 0.55);
    P[HALF[i].w] = i ? 0.12 : 0.42;
  }
  if (u < 0.12 && u > -0.02) P.p0 = 0;
  // The tray that fell lies still; its chain hangs slack.
  const pick = ease((u - UP - 1.05) / 0.4);
  if (hit > 0 && pick < 1) hold(P, 0, 1 - pick, LAND[0], LAND[1], YAW);
  P.g0 = hit > 0 ? 0.75 * hop(clamp01(hit / 0.3)) + 0.2 * hop(clamp01((hit - 0.3) / 0.16)) : 0;
  P.q0 = 0.5 * sin(min(1, max(0, hit) / 0.46) * PI);
  cue(P, 'go', u > 0);
  cue(P, 'crash', hit >= 0);
  F.mood = u < 0 ? 'rage' : hit < 0 ? 'bellow' : 'manic';
  F.brow = -1;
  F.glow = hit < 0 ? 0.8 : 0.5 * r;
  if (him.lone) return pulled(P, u);
  // The other one shoots up, over its own wheel, and comes down on his head.
  P.a1 = keys(u, SHOOTS_UP);
  P.f1 = -0.62 * keys(u, LEANS);
  if (hit > 0.05 && bonk < 0) {
    F.mood = hit < 0.3 ? 'haha' : 'shock';
    look(P, hit < 0.25 ? -0.6 : 0.8, hit < 0.25 ? -0.8 : 1);
    P.y += 0.05 * abs(sin(u * 40));
  }
  if (bonk >= 0) dazed(P, u, bonk);
  if (u > SPLIT - 0.12) slides(P, u);
}
// It has come down on his head.
function dazed(P, u, bonk) {
  const { F, calm } = P,
    low = ease((u - SPLIT) / 0.2) * (1 - ease((u - UP - 1.2) / 0.45));
  cue(P, 'bonk');
  const b = beat(bonk, 0, 0.05, 0.1, 0.34),
    w = ease((bonk - 0.3) / 0.2) * (1 - ease((u - 1.2) / 0.2)),
    q = bonk * 6.2;
  P.y -= 0.42 * b;
  P.rz += -0.2 * b + 0.09 * sin(q) * w * (1 - 0.6 * low);
  P.rx += 0.1 * b + 0.05 * cos(q) * w;
  P.x += 0.22 * sin(q) * w * (1 - low);
  P.dizzy = beat(bonk, 0.05, 0.25, 0.7, 1.0);
  F.mood = bonk < 0.42 ? 'stun' : u < 1.2 ? 'dazed' : 'idle';
  F.brow = 0.6;
  F.glow = 0;
  look(P, bonk < 0.42 ? 0 : 0.5 * sin(q), 0.4);
  if (u > 1.2) {
    // What is that up there? Shake it off: it slides. Do not move! And just that shift of weight sends his boots away.
    const tip = beat(u, 1.36, 1.5, 1.54, 1.68),
      slid = ease((u - 1.46) / 0.12) * (1 - ease((u - OFF) / 0.1)),
      keep = ease((u - 1.58) / 0.12) * (1 - ease((u - SPLIT) / 0.3));
    P.rz += -0.24 * tip + 0.12 * keep;
    P.x += -0.3 * tip + 0.42 * keep;
    P.y += 0.12 * beat(u, 1.2, 1.3, 1.34, 1.44) - 0.12 * keep;
    P.up1 = 0.42 * slid;
    P.shake = 0.6 * keep * calm;
    cue(P, 'scrape', u > 1.48);
    look(P, 0.7, 1);
    F.mood = u < 1.5 ? 'sniff' : 'shock';
    F.brow = 1;
  }
}
// Creak. The boots want to go home, each to its own side.
function slides(P, u) {
  const { F, calm } = P,
    up = ease((u - UP - 1.2) / 0.7);
  let wide = 0;
  SPREAD.forEach((at) => (wide += ease((u - at) / 0.13) / SPREAD.length));
  const k = wide * (1 - up),
    flop = clamp01((u - SPLIT - 0.83) / (DOWN - SPLIT - 0.83)) ** 2,
    lift = SPREAD.reduce((s, at) => s + beat(u, at - 0.02, at + 0.02, at + 0.1, at + 0.14), 0);
  SPREAD.forEach((at, i) => cue(P, 'creak' + i, u > at));
  for (const i of [0, 1]) {
    const o = sides[i];
    P[HALF[i].x] = o * (mix(WIDE, 3.2, k) + 0.42 * flop) * (1 - up);
    P[HALF[i].z] = mix(i ? -0.3 : 0.55, 0, wide) * (1 - up);
    P[HALF[i].w] = mix(mix(i ? 0.12 : 0.42, 1.2, k) * (1 - up) + 0.12 * up, 1.45, flop);
    P[HALF[i].r] = 0;
    P[HALF[i].p] = mix(-0.4 * k, -1.42, flop);
    P[HALF[i].y] = 0.05 * lift;
  }
  P.S.sit = flop;
  P.S.bump = 0.34 * hop(clamp01((u - DOWN) / 0.22)) + 0.1 * hop(clamp01((u - DOWN - 0.22) / 0.13)); // flat on the floor, heels down, toes up
  P.y = -0.42 * k + 0.05 * lift;
  P.x *= 1 - ease((u - SPLIT) / 0.5);
  P.rz *= 1 - 0.7 * wide;
  P.rx = 0.06 * wide * (1 - up);
  if (u > SPLIT) {
    F.mood = until(u, 'shock', DOWN, 'stun', DOWN + 0.26, 'grit', OFF, 'sleepy');
    look(P, u < DOWN ? 0.6 * (floor(u * 5) % 2 ? 1 : -1) : 0, u < DOWN ? -0.9 : 0);
    F.brow = 1;
  }
  if (u > DOWN && u < UP) {
    const s = u - DOWN;
    P.shake = 0.7 * (1 - ease(s / 0.6)) * calm;
    cue(P, 'floor');
    if (u > OFF + 0.36) {
      cue(P, 'slide');
      F.mood = u < UP - 0.06 ? 'blink' : 'grit';
    }
  }
  if (u > UP) getsUp(P, u - UP);
}

function getsUp(P, s) {
  // One heave: nothing. Then the heels bite and drag inwards, jerk by jerk, and only the last bit is hops.
  const { F, t, calm } = P,
    jerk = DRAG.map((at) => ease((s - at) / 0.17)),
    [j0, j1, j2] = jerk,
    h = HOPS.map((at) => clamp01((s - at) / 0.24)),
    heave = clamp01((s - 0.12) / 0.24),
    press = beat(s, 0, 0.1, 0.12, 0.18) + beat(s, 0.34, 0.4, 0.42, 0.48),
    sag = DRAG.reduce((n, at) => n + beat(s, at + 0.1, at + 0.17, at + 0.18, at + 0.27), 0),
    work = ease(s / 0.1) * (1 - ease((s - 1.1) / 0.1));
  const off = 3.62 - 0.36 * j0 - 0.5 * j1 - 0.71 * j2 - 0.8 * ease(h[0]) - 0.7 * ease(h[1]) - 0.55 * ease(h[2]),
    toes = -1.42 + 0.52 * j0 + 0.3 * j1 + 0.25 * j2 + 0.35 * ease(h[0]),
    turn = 1.45 - 0.35 * (j1 + j2) - 0.63 * ease(h[1]);
  for (const i of [0, 1]) {
    put(P, i, sides[i] * off, 0, 0, toes + 0.05 * sin(t * 58 + i * 2) * work * calm, 0, turn);
    if (h[2] >= 1) put(P, i);
  }
  P.S.sit = 1 - ease((s - DRAG[0]) / 0.17);
  P.S.bump = 0.36 * hop(heave);
  P.y = -0.16 * press - 0.17 * sag;
  P.rx = 0.2 * press + 0.24 * work * (1 - 0.6 * j2);
  P.rz = 0.09 * (j0 - 2 * j1 + j2) * (1 - h[1]);
  P.shake = 1.3 * work * calm;
  cue(P, 'flump', heave >= 1);
  DRAG.forEach((at, i) => cue(P, 'drag' + i, s > at + 0.02));
  HOPS.forEach((at, i) => {
    jump(P, [0.42, 0.34, 0.2][i] * hop(h[i]));
    cue(P, 'hop' + i, h[i] >= 1);
    P.y -= 0.2 * beat(s, at - 0.07, at, at + 0.01, at + 0.06);
  });
  F.mood = until(s, 'grit', 0.36, 'shock', 0.42, 'grit', 1.9, 'angry');
  F.brow = -1;
  look(P, 0, s < 0.36 ? 0 : -0.3);
  P.d = mix(-PLAY, 0, ease((s - 1.15) / 0.7));
  P.a0 = 0.16 * ease((s - 1.2) / 0.2) * (1 - ease((s - 1.8) / 0.3));

  if (s > TALL) looksRound(P, s - TALL);
}
// Straight again. A look to the right: nothing. A look to the left: that one hides behind his hip.
function looksRound(P, v) {
  const { F } = P,
    a = beat(v, 0.0, 0.1, 0.24, 0.32),
    b = beat(v, 0.3, 0.4, 0.72, 0.84);

  look(P, b - a, -0.5 * (a + b));
  P.rz = 0.09 * a - 0.16 * b;
  P.ry = 0.22 * (b - a);
  P.d = 0.75 * b;
  P.rx = 0.07 * b;
  P.y = 0.08 * b;
  P.f1 = -0.25 * b;
  F.mood = v < 0.3 ? 'sniff' : v < 0.8 ? 'angry' : 'idle';
  F.brow = b > 0.3 ? -1 : 0;
}
