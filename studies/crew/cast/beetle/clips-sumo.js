// Sumo! The ceremony, the run, and the greatest throw anyone has ever seen.
import { PI, abs, beat, cos, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { FOOT, cases, fall, foot, hang, heavy, horns, ring, step, travel } from './pose.js';
import { BACKSTEPS, BOWED, RUNSTEPS, SCRAPES, STAMPS } from './times.js';
const { exp } = Math;

// Ceremony: a bow so polite that the horns touch the floor; left stamp, right stamp; back to the rope; then the horns scrape the floor. Each begins while the one before still rings.
// up, lean: from, to; go: the foot starts to fall; land: it is down. back: the swing the other way before it; lost: he nearly loses it while it hangs.
const START = -3.2; // where he starts his run
const BOW = 1.74;
const SHIKO = [
  {
    lean: [0, 0.16],
    up: [0.04, 0.2],
    go: 0.27,
    land: 0.35,
    tip: 0.34,
    high: 2.7,
    tremble: 0.015,
    hard: 0.7,
    back: 0,
    lost: 0,
  },
  {
    lean: [0.1, 0.43],
    up: [0.15, 0.45],
    go: 0.75,
    land: 0.83,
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
  backsUp(P, t);
  scrapes(P, t);
}
// The bow: the body first, the heavy horns after it; they touch down softly.
function bows(P, t) {
  const { F } = P,
    bow = tween(t, 0, 0.24) * (1 - tween(t, 0.4, 0.6)),
    bend = tween(t, 0, 0.3) * (1 - tween(t, 0.42, 0.68));
  P.rx += 0.3 * bow;
  P.y -= 0.35 * bow;
  P.z -= 0.25 * bow;
  P.y -= 0.07 * ring(t, BOWED - 0.02, 19, 9);
  P.k = mix(P.k, BOW, bend);
  horns(P, mix(0.02, 0.1, bend));
  P.hrx += 0.14 * bow + 0.05 * ring(t, BOWED, 19, 9);
  P.hood += 0.12 * bow;
  F.mood = bow > 0.5 ? 'blink' : t < 0.27 ? 'smug' : 'grit';
}
// Shiko: lean over three feet, throw the fourth to the sky, and down like a hammer. The first is a short one. The second starts from a swing the other way,
// goes higher, hangs too long, nearly tips him over, and lands twice as hard.
function stamps(P, t) {
  const { t: now, F, calm } = P;
  for (const i of [0, 1]) {
    const L = SHIKO[i],
      sd = i ? -1 : 1,
      l = t - STAMPS[i],
      s = l + L.land;
    if (s < 0) continue;
    const lean = tween(s, L.lean[0], L.lean[1]) * (1 - fall(s, L.go, L.land + 0.02)),
      up = tween(s, L.up[0], L.up[1]) * (1 - fall(s, L.go, L.land)),
      hang = clamp01((s - L.up[1]) / (L.go - L.up[1])),
      sh = mix(0.015, L.tremble, hang) * sin(now * 26) * up * calm,
      big = L.tip / 0.5;
    const back = L.back * beat(s, 0, 0.11, 0.13, 0.27),
      lost = L.lost * beat(s, 0.52, 0.61, 0.65, 0.74);
    P.rz += sd * (L.tip * lean + sh + 0.19 * lost - 0.2 * back);
    P.x -= sd * (0.95 * big * lean - 0.45 * back);
    P.y += 0.3 * big * lean - 0.25 * back + 0.16 * lost;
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
    go = tween(t, 0.48, 0.6) - tween(t, STAMPS[1], STAMPS[1] + 0.1);
  P.rz -= 0.13 * h * beat(t, 0.38, 0.52, 0.56, 0.7);
  P.x += 0.35 * h * beat(t, 0.38, 0.53, 0.57, 0.74);
  if (go > 0) step(P, i, go, 0.5, -0.2);
}
// The big one still rings in him, and he is already backing up to the rope with small quick steps.
const OFF = 1.86; // the first foot leaves
function backsUp(P, t) {
  const { F, calm } = P;
  if (t <= OFF - 0.02) return;
  travel(
    P,
    t,
    0,
    [
      [0, OFF, BACKSTEPS[0], -1.4],
      [1, 1.95, BACKSTEPS[1], -2.7],
      [0, 2.05, BACKSTEPS[2], START],
      [1, 2.15, BACKSTEPS[3], START],
    ],
    0.6,
  );
  P.z += START * ease((t - OFF) / 0.44);
  P.rx -= 0.1 * beat(t, OFF, 1.94, 2.14, 2.28);
  P.rz += 0.07 * sin((t - OFF) * 30) * beat(t, OFF, 1.92, 2.22, 2.3) * calm;
  if (t > 1.98 && t < 2.24) {
    F.mood = 'smug';
    F.look = 0.5;
  }
}
// Then down into the crouch: the horns come down, open, and scrape the floor out, a short one, in again, and a long one, trembling.
function scrapes(P, t) {
  const { t: now, F, calm } = P,
    c = tween(t, 2.2, 2.42),
    u = clamp01((t - 2.28) / 0.62),
    low = tween(t, 2.18, 2.41);
  if (!(c > 0)) return;
  const first = tween(t, SCRAPES[0], SCRAPES[0] + 0.14),
    home = tween(t, SCRAPES[1], SCRAPES[1] + 0.11),
    last = tween(t, SCRAPES[2], SCRAPES[2] + 0.2),
    out = 0.45 * first - 0.3 * home + 0.7 * last,
    tr = (0.012 + 0.035 * u) * calm * low;
  P.y -= 0.6 * c;
  P.z -= 0.55 * c;
  P.rx += 0.08 * c;
  P.k = mix(P.k, 2.4, low);
  horns(P, mix(P.qL, out, c));
  P.qL += tr * sin(now * 61);
  P.qR += tr * sin(now * 67 + 1);
  P.shake = 0.5 * u * u + 0.1;
  P.hrx += 0.07 * sin((t - SCRAPES[0]) * 15) * low * (1 - tween(t, 2.78, 2.9));
  P.rz += 0.05 * (first - 2 * home + last) * calm;
  F.mood = t < SCRAPES[1] ? 'angry' : 'rage';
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
