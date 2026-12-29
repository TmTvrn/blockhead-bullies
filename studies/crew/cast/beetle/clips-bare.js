// Without his horns: how he loses them, and how he hides behind his shell.
import { PI, abs, beat, max, sin } from '../../../../game/src/actors/kit/curves.js';
import { mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { Q } from './numbers.js';
import { cases, fall, off, ring, step } from './pose.js';
import { HORN_L, HORN_R, HORN_R_LIES, LEAD } from './times.js';
const { exp } = Math;

const REST = {
  hornL: [[5.3, 1.2], Q(-PI / 2, 0, 0).premultiply(Q(0, -0.5, 0))],
  hornR: [[-5.4, 1.3], Q(-PI / 2, 0, 0).premultiply(Q(0, 0.6, 0))],
};
const DEEP = 0.14; // how far he sinks
export function disarmed(him, t) {
  const { P } = him,
    { F } = P;
  // The first horn bursts off with the hit. The second hangs on by a thread: it creaks down in two jerks, stops, and drops like a stone.
  const off1 = HORN_L + 0.05,
    off2 = HORN_R + 0.62,
    s2 = t - HORN_R,
    bare = off(him, 'L');
  if (t > HORN_L) P.qL = 0.02 + 0.2 * fall(t, HORN_L, off1);
  if (bare || t > off1)
    (P.loose ??= {}).hornL = { s: bare ? 9 + t : t - off1, v: 9, spin: [1.4, 0.6, -4.2], to: REST.hornL };
  if (t > off2) (P.loose ??= {}).hornR = { s: t - off2, v: 0.3, spin: [0.2, 0, 0.3], to: REST.hornR, dull: 0.4 };
  const n1 = bare || t > off1 ? 1 : 0,
    n2 = t > off2 ? 1 : 0;
  P.gone = n1 + n2;
  const hit = t > HORN_L && !bare ? exp(-(t - HORN_L) * 6) * tween(t, HORN_L, HORN_L + 0.06) : 0;
  P.rx -= 0.25 * hit;
  P.rz += -0.16 * hit;
  P.y += 0.18 * hit;
  P.k -= 0.2 * hit;
  // He looks where it went, looks at the camera, at the empty place, blinks and ducks; and pretends. In a fight the horn is in the air already: he follows it down and has 1.5 s for all of it.
  const T0 = bare ? 1.0 : 2.15;
  const e = t - HORN_R_LIES - 0.16,
    dropped = fall(e, 0.42, 0.62),
    see = bare ? beat(t, 0, 0.14, 0.42, 0.56) : beat(t, 0.7, 0.95, 1.4, 1.6),
    think = beat(t, T0 - 0.5, T0 - 0.38, T0 - 0.24, T0 - 0.12),
    duck = beat(t, T0 - 0.2, T0 - 0.06, T0 - 0.02, T0 + 0.12),
    show = tween(t, T0, T0 + 0.22) * (1 - dropped),
    pump = t > T0 + 0.2 && t < HORN_R ? sin((t - T0 - 0.2) * 10.5) : 0;
  P.hry += 0.34 * see;
  P.ry += 0.2 * see;
  P.rz -= 0.09 * see;
  P.y -= 0.15 * see;
  P.hry += 0.24 * think;
  P.hrz -= 0.16 * think;
  P.rz -= 0.06 * think;
  P.k += 0.14 * think;
  P.y -= 0.3 * duck;
  P.rx += 0.07 * duck;
  P.hood += 0.2 * duck;
  P.k += 0.2 * duck;
  if (t < HORN_L + 0.2 && !bare) F.mood = 'stun';
  else if (t < T0) {
    F.mood = duck > 0.3 ? 'blink' : 'shock';
    F.look = 0.95 * max(see, think);
    F.up = (bare ? mix(0.7, -0.6, tween(t, 0.06, 0.34)) : -0.6) * see + 0.85 * think;
    F.brow = 0.7;
  }
  P.y += 0.48 * show;
  P.rx -= 0.2 * show;
  P.rz += 0.1 * show;
  P.ry += 0.42 * show;
  cases(P, 0.22 * show);
  P.hood -= 0.18 * show;
  P.k += show * (-0.1 + 0.16 * pump);
  if (t > T0 - 0.15) P.qR = 0.02 + show * (0.12 + 0.2 * pump);
  P.hry -= 0.25 * show;
  if (show > 0.2) {
    F.mood = t < T0 + 0.75 ? 'rage' : 'smug';
    F.look = -0.5;
    F.up = 0.4;
  }
  if (s2 > 0) {
    const j1 = fall(s2, 0, 0.09),
      j2 = fall(s2, 0.32, 0.41);
    P.qR += 0.24 * j1 + 0.36 * j2 + 0.05 * (ring(s2, 0.09, 48, 11) + ring(s2, 0.41, 48, 11));
    const tug = beat(s2, 0, 0.05, 0.07, 0.24) + 0.6 * beat(s2, 0.32, 0.39, 0.41, 0.56);
    P.rz += 0.05 * tug;
    P.y -= 0.07 * tug;
  }
  if (e > 0) understands(P, e, dropped);
}
// He holds the pose until it has hit the floor, and a moment longer. The eyes go first, then the head, then all of him.
function understands(P, e, dropped) {
  const { F } = P,
    eye = beat(e, 0, 0.07, 0.5, 0.75),
    lk = beat(e, 0.14, 0.27, 0.56, 0.8),
    l = max(0, e - 0.62);
  F.look = mix(F.look, -0.95, eye);
  F.up = mix(F.up, -0.6, eye);
  F.brow = 1;
  P.hry -= 0.4 * lk;
  P.ry -= 0.2 * lk * dropped;
  if (e > 0.17) F.mood = 'shock';
  sagged(P, dropped);
  P.y -= 0.16 * ring(l, 0, 21, 8);
  // He thinks. This stump, that stump; one thrust with the horns he has not got; nothing. He sinks deeper, and the hood comes last.
  const left = beat(e, 0.88, 1.0, 1.2, 1.3),
    right = beat(e, 1.24, 1.36, 1.47, 1.58),
    wind = beat(e, 1.56, 1.76, 1.8, 1.86),
    jab = beat(e, 1.8, 1.87, 2.06, 2.24),
    sink = tween(e, 2.12, 2.4);
  const way = left - right;
  P.hry += 0.42 * way;
  P.hrz -= 0.2 * way;
  P.rz -= 0.05 * way;
  if (e > 0.85) {
    F.look = 0.95 * way;
    F.up = 0.75 * max(abs(way), jab) - 0.3 * sink;
  }
  P.k += 0.12 * abs(way) + 0.45 * wind - 1.5 * jab;
  P.y += -0.16 * wind + 0.62 * jab - DEEP * sink;
  P.rx += 0.12 * wind - 0.2 * jab;
  P.hx += 0.3 * jab;
  P.hood += 0.22 * tween(e, 2.24, 2.42) - 0.2 * jab;
  if (e > 1.58 && e < 1.93) F.mood = 'grit';
  if (e > 2.34 && e < 2.45) F.mood = 'blink';
}
// The end of `disarmed` and the beginning of `surrender`: sunk on his knees, hood down, stumps hanging.
const sagged = (P, k) => {
  P.y -= 0.42 * k;
  P.rx += 0.07 * k;
  P.hood += 0.24 * k;
  P.k += 0.75 * k;
  P.hx -= 0.3 * k;
};
const lying = (P) => {
  P.gone = 2;
  P.loose = { hornL: { s: 9, to: REST.hornL }, hornR: { s: 9, to: REST.hornR } };
};
// He has no hands. He has a shell: both halves swing round to the front on their arms and shut before his face like two doors. One opens a crack:
// he looks one way, then the other, it slams once more at nothing; and only then does he put the shell back and let you see him.
const CRACK = 0.17;
export function surrender(him, t0) {
  const { P } = him,
    { t: now, F, calm } = P;
  const t = t0 - LEAD,
    fight = off(him, 'L') && off(him, 'R'),
    sag = fight ? tween(t0, 0.14, 0.42) : 1;
  lying(P);
  const shut = (a) => tween(t, 0.04 + a, 0.72 + a) * (1 - tween(t, 3.2 + a, 4.05 + a)),
    peek = tween(t, 1.7, 1.98) * (1 - fall(t, 2.84, 2.93)),
    inn = tween(t, 0.05, 0.5),
    out = tween(t, 3.25, 4.1),
    fl = beat(t, 4.22, 4.28, 4.34, 4.6),
    l = max(0, t - 0.74),
    th = exp(-l * 9) * (t > 0.74 ? 1 : 0),
    l2 = max(0, t - 2.93),
    th2 = exp(-l2 * 9) * (t > 2.93 ? 1 : 0),
    s0 = (1 - inn) * sag,
    bout = (t) =>
      (beat(t, 0.84, 0.9, 1.05, 1.13) * sin((t - 0.84) * 57) +
        0.8 * beat(t, 1.36, 1.41, 1.53, 1.6) * sin((t - 1.36) * 68) +
        0.5 * beat(t, 3.02, 3.05, 3.14, 3.22) * sin((t - 3.02) * 82)) *
      calm,
    sh = bout(t) + 0.22 * sin(now * 47) * peek * calm,
    late = bout(t - 0.04); // two short bouts of shivers, he holds his breath between them; the doors follow and knock against each other
  P.dL = shut(0) - CRACK * peek - 0.014 * max(0, late);
  P.dR = shut(0.06) - 0.014 * max(0, -late);
  const low = inn * (1 - 0.75 * out) + 0.3 * fl;
  P.y -= 0.57 * low + (0.42 + DEEP) * s0 + 0.08 * tween(t, 0.8, 1.66) * (1 - tween(t, 1.7, 1.95));
  P.y += 0.1 * th * abs(sin(l * 20)) + 0.07 * th2 * abs(sin(l2 * 20));
  P.x += 0.05 * sh;
  P.rz += 0.024 * sh;
  P.ry += 0.012 * sh;
  P.k = 0.85 * s0;
  P.cL = P.cR = 0;
  P.rx = 0.05 * inn * (1 - out) + 0.07 * s0;
  P.hood = 0.05 + 0.44 * s0 + 0.25 * inn * (1 - 0.5 * out) - 0.14 * peek + 0.4 * fl + 0.05 * abs(late);
  P.hx = -0.3 * s0 - 0.75 * inn * (1 - out) + 0.95 * peek - 0.6 * fl;
  P.hrx = -0.08 * max(peek, out);
  for (let i = 0; i < 4; i++)
    step(
      P,
      i,
      tween(t, 0.05 + 0.1 * i, 0.25 + 0.1 * i) - tween(t, 3.5 + 0.17 * (i ^ 1), 3.75 + 0.17 * (i ^ 1)),
      0.15,
      i < 2 ? -0.3 : 0.25,
    );
  const lk = beat(t, 2.05, 2.15, 2.38, 2.48) - beat(t, 2.48, 2.58, 2.76, 2.84);
  F.look = 0.95 * lk;
  F.up = 0.5 * peek * (1 - abs(lk));
  P.hry = 0.28 * peek + 0.12 * lk;
  F.mood = (t > 3.86 && t < 3.96) || (t > 4.23 && t < 4.36) ? 'blink' : 'shock';
  F.brow = 1;
  P.hrz = 0.09 * out;
  const w = fight ? him.lastOff : -1,
    g = fight ? beat(t0, 0, 0.09, 0.34, 0.5) : beat(t0, 0.03, 0.14, 0.32, 0.46);
  if (g > 0) {
    F.look = 0.95 * w * g;
    F.up = (fight ? mix(0.6, -0.8, tween(t0, 0.04, 0.3)) : 0.75) * g;
    P.hry += 0.36 * w * g;
    P.hrz += (fight ? -0.08 : -0.16) * w * g;
    P.rz -= 0.05 * w * g;
    P.k += (fight ? 0 : 0.14) * g;
  }
}
