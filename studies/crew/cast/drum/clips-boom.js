// Attack, one big BOOM: one note, but what a note. With two arms or with one; with none see clips-bare.js.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { bareRain, bareSlam } from './clips-bare.js';
import { DIP, GRAV, REST, TAU, side } from './numbers.js';
import { NONE, lame, put, tell, to } from './pose.js';
import { AIR, BLOW, CUES, DROP2, TOKS, TOTAL } from './times.js';
const { cos, exp, max, sin } = Math;

// How the sticks stand behind him: as they get there, and at the very top.
const OVER = [0.35, 2.15, -0.75, 1.05, -0.35],
  TOP = { y: 0.6, rx: -0.34, tl: 0.46, tr: 0.42, q: [0.3, 1.95, -1.25, 0.72, -0.6] };
// Down into the springs, up on the toes of his treads, and there he hangs.
export function load(him, u) {
  const { P } = him,
    { F } = P,
    down = beat(u, 0.02, 0.3, 0.42, 0.66),
    up = ease((u - 0.42) / 0.26),
    w = ease((u - 0.55) / 0.68),
    dip = ease((u - 1.23) / 0.1);
  for (const i of [0, 1]) {
    P['sw' + i] -= 0.75 * down;
    to(P, i, OVER, ease((u - 0.38) / 0.34));
    to(P, i, TOP.q, w);
    to(P, i, DIP.q, dip);
  }
  // It grows until it goes off: sticks further back, higher on his toes, everything trembles harder and faster; a last small dip backwards.
  const q = u * (48 + 26 * w),
    r = w * w * P.calm,
    hold = mix(0.28, TOP.y, w);
  P.y += -0.75 * down;
  P.y = mix(P.y, mix(hold, DIP.y, dip), up);
  P.rx = 0.09 + 0.2 * down;
  P.rx = mix(P.rx, mix(mix(-0.17, TOP.rx, w), DIP.rx, dip), up);
  P.rz += 0.018 * r * sin(q * 0.7);
  P.vis = 0.55 * down - 0.4 * up + 0.2 * r * sin(q + 1);
  P.tl = mix(mix(0.2, TOP.tl, w), DIP.tl, dip) * up + 0.05 * r * sin(q);
  P.tr = mix(mix(0.17, TOP.tr, w), DIP.tr, dip) * up - 0.05 * r * sin(q);
  P.shake = 0.3 + w * w * 2.2;
  const gap = lame(him);
  P.dome = gap > 1 ? 0 : 0.5 * up;
  if (gap === 0 || gap === 1) {
    // One heavy mallet pulls him over to its side.
    const s = side[1 - gap];
    P.rz -= s * 0.2 * w;
    P.ry -= s * 0.16 * w;
    P.heel = -s * 0.1 * w;
  }
  F.mood = u < 0.45 ? 'grit' : u < 0.75 ? 'manic' : 'rage';
  F.glow = w * w;
  F.brow = -0.9;
  F.up = -0.3 * down + 0.6 * up;
  tell(him, 'load', u, NONE, gap > 1 ? CUES.none : CUES.load);
}

const HIT = [[BLOW, 2, 1.5, 0, 1.15]],
  HIGH = (GRAV * AIR * AIR) / 8;
// How the arms hang about while he waits for his nuts: half down.
const WAIT = [1.75, 0.55, 0.45, 0.6, 0.3];
// Three rings, one behind the other: [when, power].
const WAVES = [
  [0, 1.5],
  [0.11, 1.1],
  [0.22, 0.8],
];
export function slam(him, u) {
  const { P } = him,
    { F } = P,
    gap = lame(him);
  if (gap > 1) return bareSlam(him, u);
  const a = u - BLOW,
    fall = clamp01(u / BLOW) ** 2;
  for (const i of [0, 1]) {
    put(P, i, ...DIP.q);
    to(P, i, [gap < 0 ? 0.5 : 1.15, -0.42, 0.3, -0.42, 0.1], fall);
    if (a > 0) to(P, i, [1.5, 1.6, -0.1, 0.95, 0], ease(a / 0.28));
    if (a > AIR) {
      const l = a - AIR;
      to(P, i, WAIT, ease(l / 0.24));
      P['y' + i] -= 0.55 * exp(-l * 8) * sin(l * 13 - i * 0.3 * ease(l / 0.1));
    }
  }
  P.y = mix(DIP.y, -0.6, fall);
  P.rx = mix(DIP.rx, 0.28, fall);
  P.vis = 0.2;
  P.tl = DIP.tl * (1 - fall);
  P.tr = DIP.tr * (1 - fall);
  if (a > 0) {
    P.fly = [a, a];
    const s = clamp01(a / AIR),
      land = a - AIR;
    P.hop = 4 * HIGH * s * (1 - s);
    P.y = mix(-0.55, 0.3, ease(a / 0.12));
    if (land > 0) P.y = -0.62 * exp(-land * 8) * cos(land * 17);
    P.rx = 0.24 - 0.5 * beat(a, 0, 0.2, 0.5, AIR);
    P.rz = 0.16 * sin(s * TAU) * P.calm;
    P.yaw = P.calm < 1 ? 0 : TAU * ease(s * 1.02);
    P.vis = -0.9 * beat(a, 0, 0.15, 0.55, AIR) + 0.8 * exp(-max(0, land) * 7) * (land > 0 ? 1 : 0);
    P.drive = 1.6 * sin(s * 9) * (1 - s);
    if (gap >= 0) crooked(P, a, gap);
    P.rings = WAVES.map(([w, k]) => [(a - w) / 0.95, k]).filter(([x]) => x > 0 && x < 1);
  }
  F.mood = a < 0.12 ? 'bellow' : a < AIR ? 'haha' : 'grit';
  F.glow = a < 0.3 ? 1 : 0;
  tell(him, 'slam', u, HIT, gap < 0 ? CUES.slam : CUES.slamOne);
}

// What one mallet does: it lands beside the middle, he goes up crooked, turns too far, and comes down on one tread; the other one follows.
const FAR = 0.95;
function crooked(P, a, i) {
  const s = side[1 - i],
    land = a - AIR,
    sp = clamp01(a / AIR),
    back = ease((land - DROP2 + 0.05) / 0.3),
    fall = clamp01(land / DROP2) ** 2;
  P.yaw = P.calm < 1 ? 0 : s * (TAU * ease(sp * 1.02) + FAR * ease(sp) * (1 - back));
  P.heel =
    -s * 0.34 * (land < 0 ? ease(a / 0.4) : 1 - fall) -
    s * 0.05 * max(0, sin((land - DROP2) * 17)) * exp(-max(0, land - DROP2) * 9) * (land > DROP2 ? 1 : 0);
  P.rz =
    -s *
    (mix(0.2, 0.06, ease((a - 0.45) / 0.3)) * ease(a / 0.2) * (1 - back) -
      0.14 * exp(-max(0, land - DROP2) * 7) * sin(max(0, land - DROP2) * 15));
  if (land > DROP2) {
    const e = exp(-(land - DROP2) * 9);
    P.y -= 0.35 * e * cos((land - DROP2) * 19);
    P.vis += 0.5 * e;
  }
}

// Two of the nuts went up higher than the third. He knows, looks up and waits for them. Tok. ... Tok.
export function rain(him, u) {
  const { P } = him,
    { F } = P;
  if (lame(him) > 1) return bareRain(him, u);
  const [A, B] = TOKS,
    up = u + TOTAL.bstrike - BLOW,
    look = 1 - ease((u - A + 0.02) / 0.05) + ease((u - A - 0.17) / 0.12) * (1 - ease((u - B + 0.02) / 0.05));
  P.fly = [up, up];
  for (const [x, k, s] of [
    [A, 0.5, -1],
    [B, 0.4, 1],
  ]) {
    const d = u - x;
    if (d > 0) {
      const e = k * exp(-d * 6);
      P.vis += 1.1 * e;
      P.y -= 0.6 * k * exp(-d * 9) * cos(d * 18);
      P.rx += 0.22 * e;
      P.rz += 0.16 * s * e;
    }
  }
  P.y -= 0.1 * exp(-u * 5) * cos(u * 17);
  P.rx -= 0.2 * look * ease(u / 0.2);
  P.vis -= 0.45 * look * ease(u / 0.2);
  // The arms stay up all the time: they wait, jump at each nut, open into the wink and come down once, at the end.
  const jump = [beat(u, A - 0.01, A + 0.05, A + 0.08, A + 0.3), beat(u, B - 0.01, B + 0.05, B + 0.1, B + 0.3)];
  for (const i of [0, 1]) {
    put(P, i, ...WAIT);
    P['y' + i] += 0.05 * sin(u * 9 + i * 2) + 0.25 * ease(u / 0.3);
    to(P, i, [1.45, 1.05, 0.9, 0.95, 0.5], 0.55 * jump[0] + 0.9 * jump[1]);
    to(P, i, [1.75, 1.35, 0.15, 1.2, 0], ease((u - B - 0.13 - 0.03 * i) / 0.26));
    to(P, i, REST, ease((u - 1.4 - 0.04 * i) / 0.26));
  }
  P.ry = 0.08 * sin(u * 9) * look;
  F.up = look > 0.3 ? 1 : 0;
  F.look = look > 0.3 ? (u < A ? -0.35 : 0.35) : 0;
  F.mood = moodOfRain(u, A, B);
  if (F.mood === 'shock') F.k = 0.7;
  P.rz += 0.14 * beat(u, 1.05, 1.25, 1.5, 1.7);
  tell(him, 'rain', u, NONE, CUES.rain);
}
function moodOfRain(u, A, B) {
  if (u < A) return u < 0.12 ? 'grit' : 'shock';
  if (u < A + 0.2) return 'stun';
  if (u < B) return 'shock';
  if (u < B + 0.24) return 'dazed';
  return u < 1.1 ? 'stun' : 'wink';
}
