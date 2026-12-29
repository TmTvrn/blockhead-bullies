// Sumo! The ceremony, the run, and the greatest throw anyone has ever seen.
import { PI, abs, beat, cos, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { TOUCH } from './numbers.js';
import { FOOT, cases, fall, foot, hang, heavy, horns, ring, step, travel } from './pose.js';
import { BACKSTEPS, LATE, RUNSTEPS } from './times.js';
const { exp } = Math;

// Ceremony: a bow so polite that the horns touch the floor; left stamp, right stamp; a pinch of dust; then the horns scrape the floor.
// up, lean: from, to; go: the foot starts to fall; land: it is down. back: the swing the other way before it; lost: he nearly loses it while it hangs.
const START = -3.2; // where he starts his run
const BOW = 1.74;
const DIP = 1.9; // where the horns touch the floor
const SHIKO = [
  {
    lean: [0, 0.2],
    up: [0.06, 0.27],
    go: 0.42,
    land: 0.51,
    tip: 0.34,
    high: 2.7,
    tremble: 0.015,
    hard: 0.7,
    back: 0,
    lost: 0,
  },
  {
    lean: [0.17, 0.5],
    up: [0.24, 0.58],
    go: 1.02,
    land: 1.11,
    tip: 0.57,
    high: 4.5,
    tremble: 0.05,
    hard: 1.35,
    back: 1,
    lost: 1,
  },
];
export function ceremony(him, t) {
  const { P } = him;
  bows(P, t);
  stamps(P, t);
  catchesHimself(him, t);
  throwsDust(P, t);
  backsUp(P, t - LATE);
  scrapes(P, t - LATE);
}
// The bow: slowly, the body first, the heavy horns after it; they touch down softly.
function bows(P, t) {
  const { F } = P,
    bow = tween(t, 0, 0.36) * (1 - tween(t, 0.64, 0.95)),
    bend = tween(t, 0, 0.46) * (1 - tween(t, 0.66, 1.04));
  P.rx += 0.3 * bow;
  P.y -= 0.35 * bow;
  P.z -= 0.25 * bow;
  P.y -= 0.07 * ring(t, 0.4, 19, 9);
  P.k = mix(P.k, BOW, bend);
  horns(P, mix(0.02, 0.1, bend));
  P.hrx += 0.14 * bow + 0.05 * ring(t, 0.42, 19, 9);
  P.hood += 0.12 * bow;
  F.mood = bow > 0.5 ? 'blink' : t < 0.4 ? 'smug' : 'grit';
}
// Shiko: lean over three feet, throw the fourth to the sky, and down like a hammer. The first is a short one. The second starts from a swing the other way,
// goes higher, hangs too long, nearly tips him over, and lands twice as hard.
function stamps(P, t) {
  const { t: now, F, calm } = P;
  for (const [i, a, sd, L] of [
    [0, 1.0, 1, SHIKO[0]],
    [1, 1.52, -1, SHIKO[1]],
  ]) {
    const s = t - a,
      l = s - L.land;
    if (s < 0) continue;
    const lean = tween(s, L.lean[0], L.lean[1]) * (1 - fall(s, L.go, L.land + 0.02)),
      up = tween(s, L.up[0], L.up[1]) * (1 - fall(s, L.go, L.land)),
      hang = clamp01((s - L.up[1]) / (L.go - L.up[1])),
      sh = mix(0.015, L.tremble, hang) * sin(now * 26) * up * calm,
      big = L.tip / 0.5;
    const back = L.back * beat(s, 0, 0.15, 0.17, 0.36),
      lost = L.lost * beat(s, 0.76, 0.86, 0.9, 1.0);
    P.rz += sd * (L.tip * lean + sh + 0.19 * lost - 0.2 * back);
    P.x -= sd * (0.95 * big * lean - 0.45 * back);
    P.y += 0.3 * big * lean - 0.25 * back;
    foot(P, i, 0.45 * up, L.high * up, 0.5 * up, -0.5 * up + 0.35 * lost);
    P[FOOT[i].w] = 0;
    P.hrz -= sd * (0.3 * lean - 0.12 * lost);
    P.k -= 0.16 * lean;
    P[sd > 0 ? 'qL' : 'qR'] += 0.16 * lean + 0.3 * lost;
    P[sd > 0 ? 'qR' : 'qL'] += 0.3 * lean - 0.25 * lost;
    P.ry += sd * 0.1 * lean;
    if (l > 0) {
      const r = L.hard * exp(-l * (9 - 2 * L.hard));
      P.y -= 0.42 * r * cos(l * 22) + 0.34 * L.lost * beat(l, 0, 0.04, 0.11, 0.26);
      P.k += 0.22 * L.lost * r * cos(l * 17);
      P.hood += 0.18 * r * abs(sin(l * 24));
      cases(P, 0.14 * r * abs(sin(l * 26)));
    }
    if (lean > 0.3) {
      F.mood = lost > 0.3 ? 'shock' : up > 0.6 ? 'grit' : 'angry';
      F.look = -sd * 0.6;
      F.up = -0.3;
      F.brow = lost;
    }
    if (l > 0 && l < 0.3) F.mood = 'bellow';
  }
}
// With one horn the bow pulls him sideways, and a hind foot has to catch him.
function catchesHimself(him, t) {
  const { P } = him,
    h = heavy(him);
  if (!h) return;
  const i = h > 0 ? 2 : 3,
    go = tween(t, 0.78, 0.95) - tween(t, 2.68, 2.84);
  P.rz -= 0.13 * h * beat(t, 0.62, 0.84, 0.9, 1.1);
  P.x += 0.35 * h * beat(t, 0.62, 0.86, 0.92, 1.15);
  if (go > 0) step(P, i, go, 0.5, -0.2);
}
// He lets the big one ring. Then a pinch of dust, picked up from the floor and thrown high with the horns: he watches it fall.
function throwsDust(P, t) {
  const { F } = P,
    dip = beat(t, 2.88, 3.09, 3.25, 3.34),
    fling = beat(t, 3.26, 3.36, 3.52, 3.66),
    pinch = beat(t, 3.09, 3.17, 3.26, 3.36);
  P.k = mix(P.k, DIP, dip);
  horns(P, mix(P.qL, 0.42, dip * (1 - pinch)));
  horns(P, mix(P.qL, TOUCH, pinch));
  P.y += 0.05 * ring(t, 3.16, 40, 14);
  P.rx += 0.2 * dip - 0.24 * fling;
  P.k -= 0.5 * fling;
  horns(P, P.qL + 0.25 * fling);
  P.hrx -= 0.12 * fling;
  if (fling > 0.3) {
    F.mood = 'smug';
    F.up = 0.9;
  }
  if (dip > 0.3) F.mood = 'grit';
}
// He backs up to the rope with small quick steps.
function backsUp(P, t) {
  const { F, calm } = P;
  if (t <= 2.98) return;
  travel(
    P,
    t,
    0,
    [
      [0, 3.0, BACKSTEPS[0], -1.4],
      [1, 3.13, BACKSTEPS[1], -2.7],
      [0, 3.27, BACKSTEPS[2], START],
      [1, 3.41, BACKSTEPS[3], START],
    ],
    0.6,
  );
  P.z += START * ease((t - 3.0) / 0.58);
  P.rx -= 0.1 * beat(t, 3.0, 3.1, 3.4, 3.58);
  P.rz += 0.07 * sin((t - 3.0) * 23) * beat(t, 3.0, 3.08, 3.5, 3.6) * calm;
  if (t < 3.55) {
    F.mood = 'smug';
    F.look = 0.5;
  }
}
// Then down into the crouch: the horns come down, open, and scrape the floor out, in and out again, trembling.
function scrapes(P, t) {
  const { t: now, F, calm } = P,
    c = tween(t, 3.52, 3.75),
    u = clamp01((t - 3.62) / 1.0),
    low = tween(t, 3.5, 3.74);
  if (!(c > 0)) return;
  const out = 0.62 * tween(t, 3.76, 4.02) - 0.5 * tween(t, 4.08, 4.26) + 0.73 * tween(t, 4.32, 4.62),
    tr = (0.012 + 0.035 * u) * calm * low;
  P.y -= 0.6 * c;
  P.z -= 0.55 * c;
  P.rx += 0.08 * c;
  P.k = mix(P.k, 2.4, low);
  horns(P, mix(P.qL, out, c));
  P.qL += tr * sin(now * 61);
  P.qR += tr * sin(now * 67 + 1);
  P.shake = 0.5 * u * u + 0.1;
  P.hrx += 0.07 * sin((t - 3.76) * 12) * low * (1 - tween(t, 4.5, 4.7));
  P.rz += 0.05 * (tween(t, 3.76, 3.95) - 2 * tween(t, 4.08, 4.26) + tween(t, 4.32, 4.6)) * calm;
  F.mood = t < 4.1 ? 'angry' : 'rage';
  F.glow = u;
  F.brow = -1;
  F.look = 0;
  P.hx += 0.15 * c;
}

// Short fast steps, horns low. Then the greatest throw anyone has ever seen, and nobody to stop it.
export function charge(him, t) {
  const { P } = him,
    { t: now, F, calm } = P;
  const h = heavy(him),
    lean = beat(t, 0, 0.14, 0.17, 0.3),
    run = clamp01((t - 0.17) / 0.5),
    far = run ** 1.6,
    low = tween(t, 0.1, 0.24) * (1 - tween(t, 0.78, 0.86)),
    stop = t > 0.67 ? exp(-(t - 0.67) * 9) : 0,
    dip = beat(t, 0.6, 0.7, 0.73, 0.8),
    up = tween(t, 0.75, 0.86),
    tipp = tween(t, 0.88, 1.34);
  travel(
    P,
    t,
    START,
    [
      [0, 0.16, RUNSTEPS[0], -2.0, 0.65 * h],
      [1, 0.26, RUNSTEPS[1], -0.6, 0.45 * h],
      [0, 0.38, RUNSTEPS[2], 0],
      [1, 0.49, RUNSTEPS[3], 0],
    ],
    0.75,
  );
  P.x += 0.75 * h * sin(PI * far);
  P.ry += 0.3 * h * cos(PI * far) * beat(t, 0.1, 0.2, 0.58, 0.72);
  P.z = START - 0.55 - 0.5 * lean + (0.55 - START - 0.45) * far - 0.7 * tween(t, 0.75, 1.0);
  P.y += -0.6 - 0.12 * lean + 0.6 * up + 0.16 * abs(sin(run * 4 * PI)) * (run < 1 ? 1 : 0);
  P.rz *= 0.4;
  P.rz += 0.07 * sin(run * 4 * PI) * calm;
  P.rx = 0.08 - 0.12 * lean + 0.1 * low + 0.12 * stop + 0.1 * dip - 0.46 * up * (1 - 0.6 * tipp);
  P.hx = 0.15 + 0.1 * low - 0.15 * up;
  P.k = mix(mix(mix(2.4, 1.45, lean), 2.0, tween(t, 0.17, 0.36)), 2.3, dip);
  horns(P, mix(0.85, 0.62, run));
  P.k = mix(P.k, -0.42, up);
  horns(P, mix(P.qL, -0.05, up));
  F.mood = t < 0.6 ? 'rage' : 'bellow';
  F.glow = 0.8;
  F.brow = -1;
  P.hrx = -0.1 * low - 0.12 * up;
  P.hood += 0.1;
  if (up > 0) {
    cases(P, 0.35 * beat(t, 0.76, 0.86, 0.96, 1.2));
    teeter(P, tipp, now, up);
    if (t > 1.05) {
      F.mood = 'shock';
      F.glow = 0.2;
      F.brow = 0.6;
      F.look = -0.7;
    }
  }
}

// On two feet, over the edge of falling: k 0..1. They hop under him to catch the weight.
export function teeter(P, k, now, up = 1) {
  P.rz = 1.02 * k;
  P.x = -0.9 * k;
  P.y = mix(0.3 * up, 1.25, k);
  foot(P, 0, 0.2 * up * (1 - k), 0.9 * up * (1 - k), 0.5 * up, -0.4 * up);
  for (const i of [1, 3]) foot(P, i, -1.1 * k, 0.55 * hop(k), 0);
  hang(P, 0, k, 0.4, 0.9 + 0.2 * sin(now * 19), 0.4, -0.5);
  hang(P, 2, k, 0.3, 0.8 + 0.2 * sin(now * 19 + 2), -0.3, 0.5);
}
