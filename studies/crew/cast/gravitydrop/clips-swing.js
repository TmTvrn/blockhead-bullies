import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop } from '../../../../game/src/core/math.js';
import { until } from '../../kit/cues.js';
import { keys } from './tools.js';
import { crest } from './clips-idle.js';
import { cue, jump, look, put } from './pose.js';
const { PI, exp, floor, max, sin } = Math;

// The trays take him along, and back, and along; every time he is torn off his feet: [from, to, how high].
const TORN = [
  [0.44, 0.7, 0.62],
  [0.76, 1.08, 0.5],
  [1.2, 1.44, 0.34],
  [1.52, 1.7, 0.2],
];
const TAKEN = [
  [0, 0],
  [0.44, 0],
  [0.7, 1.15],
  [0.76, 1.15],
  [1.08, -0.62],
  [1.2, -0.62],
  [1.44, 0.22],
  [1.52, 0.22],
  [1.7, 0],
];
// ---- Round you go! A whole turn and another on one stilt, the trays fly out flat. He stops. They do not.
export function swing(him, u) {
  if (him.none) return nothingPulls(him, u);
  const { P } = him,
    { F } = P;
  const A = 0.62,
    B = 2.0,
    E = 4 * PI,
    w = beat(u, 0.05, 0.4, 0.5, 0.66),
    x = clamp01((u - A) / (B - A)),
    s = u - B,
    spin = x < 1 ? (E * (x < 0.3 ? (x * x) / 0.6 : x - 0.15)) / 0.85 : E,
    out = ease((u - A) / 0.5) * (1 - ease((s - 0.05) / 0.9));
  P.turn = spin + (s > 0 ? keys(s, TAKEN) : 0);
  P.ry = -0.5 * w + (s > 0 ? 0.35 * sin(s * 5) * exp(-s * 1.4) : 0);
  P.y = -0.22 * w + 0.16 * out;
  P.a0 = P.a1 = 0.46 * out + 0.12 * w;
  P.d = 0.25 * sin(u * 9) * (1 - out) * (s > 0 ? 0 : 1);
  const lag = s > 0 ? sin(s * 6.2) * exp(-s * 0.95) : 0;
  P.f0 = 0.45 * w - 0.25 * out * (s < 0 ? 1 : 0) + 0.95 * lag;
  P.f1 = -0.45 * w + 0.25 * out * (s < 0 ? 1 : 0) - 0.95 * lag;
  // On one stilt, the other leg out to the side like a star of the ice.
  const leg = ease((u - A + 0.12) / 0.3) * (1 - ease((u - B + 0.12) / 0.2));
  P.x = -0.0;
  put(P, 0, 0.85 * leg, 0.3 * sin(PI * leg), 0);
  P.p0 = 0.32 * leg;
  P.S.tight = 1;
  put(P, 1, 1.25 * leg, 0.95 * leg, -0.2 * leg, 0.5 * leg, 0.25 * leg);
  P.rz = -0.12 * leg - 0.02 * sin(spin) * leg;
  if (s > 0)
    TORN.forEach(([a, b, h], n) => {
      const k = clamp01((s - a) / (b - a));
      jump(P, h * hop(k));
      cue(P, 'hop' + n, k >= 1);
    });
  const proud = beat(s, 0.02, 0.1, 0.28, 0.36),
    again = beat(s, 1.78, 1.94, 2.3, 2.5);
  P.rx = -0.16 * proud - 0.1 * again;
  P.y += 0.2 * proud + 0.14 * again;
  P.rz += 0.14 * lag * ease((s - 0.3) / 0.12);
  // The pull travels: chains, shoulders, hips, and the boots let go last, heels first.
  {
    const pull = beat(s, 0.29, 0.44, 0.45, 0.66),
      heel = beat(s, 0.34, 0.44, 0.46, 0.6);
    P.ry += 0.5 * pull;
    P.x += 0.22 * pull;
    P.p0 += 0.24 * heel;
    P.p1 += 0.3 * heel;
  }
  if (him.lone) oneSided(P, s, leg, out, lag);
  F.mood =
    s < 0 ? until(u, 'smug', 0.34, 'grit', A, 'manic') : until(s, 'smug', 0.33, 'shock', 1.65, 'dazed', 1.95, 'smug');
  look(P, s > 0.33 && s < 1.6 ? lag * 1.5 : 0, 0);
  F.brow = s > 0.33 && s < 1.7 ? 1 : -0.6;
  P.dizzy = beat(s, 1.3, 1.5, 1.8, 2.2);
  cue(P, 'whoosh' + floor(u * 9), s < 0 && u > A);
  cue(P, 'stop', s > 0);
}
// One tray (told for the right one): he leans away from it while it flies, and it alone drags him on, lopsided, on one boot.
function oneSided(P, s, leg, out, lag) {
  const drag = s > 0 ? max(0, sin(s * 6.2 - 1.2)) * exp(-max(0, s - 0.4) * 0.9) * ease((s - 0.3) / 0.15) : 0,
    on = s > 0 ? ease((s - 0.36) / 0.12) * (1 - ease((s - 1.5) / 0.22)) : 0;
  P.rz += -0.2 * leg + 0.3 * on * (0.55 + 0.45 * drag);
  P.x += 0.25 * leg - 0.35 * on;
  P.a0 += 0.3 * out + 0.3 * drag;
  P.a1 *= 0.7;
  P.f1 *= 0.25;
  P.whip1 = -0.35 * out + 0.6 * lag;
  P.x1 += 0.7 * on;
  P.y1 += 0.65 * on;
  P.r1 += 0.25 * on;
  P.p1 += 0.3 * on;
  P.d = -1.15 + 0.4 * P.d;
  P.rz -= 0.08 * (1 - leg) * (1 - on);
  P.x += 0.1 * (1 - leg);
  cue(P, 'plant1', s > 1.72);
}
// No tray: far too fast, and he stands at once. He braces himself for the pull. It does not come.
function nothingPulls(him, u) {
  const { P } = him,
    { F, calm } = P,
    x = clamp01((u - 0.55) / 0.85),
    s = u - 1.4,
    w = beat(u, 0.05, 0.36, 0.46, 0.6),
    out = ease((u - 0.55) / 0.25) * (1 - ease(s / 0.3)),
    leg = ease((u - 0.46) / 0.2) * (1 - ease((u - 1.26) / 0.14)),
    braced = beat(s, 0.02, 0.14, 1.0, 1.25),
    a = beat(s, 1.15, 1.3, 1.6, 1.75),
    b = beat(s, 1.68, 1.84, 2.15, 2.3),
    e = ease((s - 2.3) / 0.5);
  crest(him);
  for (const n of ['y', 'rx', 'rz', 'ry', 'd', 'a0', 'a1']) P[n] *= e;
  P.sad = e;
  P.turn = (8 * PI * (x < 0.2 ? (x * x) / 0.4 : x - 0.1)) / 0.9;
  P.ry += -0.5 * w + 0.4 * (b - a) + 0.1 * sin(s * 30) * exp(-max(0, s) * 9) * (s > 0 ? 1 : 0);
  P.y += -0.22 * w + 0.12 * out - 0.34 * braced;
  P.S.tight = 1;
  P.rz += -0.12 * leg + 0.05 * (a - b);
  P.rx += 0.12 * braced;
  P.shake = 0.5 * braced * calm;
  P.a0 += 1.15 * out;
  P.a1 += 1.15 * out;
  P.whip0 = P.whip1 = -0.5 * out + (s > 0 ? 0.9 * sin(s * 13) * exp(-s * 3.2) : 0);
  put(P, 0, 0.85 * leg - 0.35 * braced, 0.3 * sin(PI * leg), 0);
  put(
    P,
    1,
    1.25 * leg + 0.35 * braced,
    0.95 * leg + 0.2 * sin(PI * clamp01(s / 0.16)),
    -0.2 * leg,
    0.5 * leg,
    0.25 * leg,
  );
  if (e < 1) {
    F.mood = u < 0.34 ? 'smug' : u < 0.55 ? 'grit' : until(s, 'manic', 0, 'chatter', 1.05, 'shock', 2.3, 'sleepy');
    F.brow = s < 0 ? -0.6 : 0.8;
    look(P, b - a, s > 1.1 ? -0.5 : 0);
  }
  cue(P, 'whoosh' + floor(u * 9), s < 0 && u > 0.55);
  cue(P, 'stop', s > 0);
}
