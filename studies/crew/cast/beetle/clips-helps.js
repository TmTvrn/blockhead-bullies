// He helps: a beam in two saddles, and a small friend on it.
import { PI, abs, beat, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { CARRY, GRIP } from './model.js';
import { horns } from './pose.js';
import { TOTAL } from './times.js';
const { exp } = Math;

// With his horns back on, one strapped, one patched, he carries: a beam in two saddles and a small friend who walks along it; so he leans, very gently, the other way.
// Down, brace, push; halfway it sticks and his knees tremble; up, a proud moment; then he lets them down as if they were eggs, and the friend goes for a walk just now.
// Hops of the friend: from, to, where to, how high. Over there in five careful ones; back in two great leaps.
const EDGE = 1.2;
const HOPS = [
  [2.62, 2.78, -0.72, 0.3],
  [2.84, 2.99, -0.25, 0.26],
  [3.06, 3.21, 0.22, 0.3],
  [3.27, 3.42, 0.7, 0.26],
  [3.48, 3.63, EDGE, 0.3],
  [3.98, 4.2, 0.05, 0.75],
  [4.28, 4.5, -EDGE, 0.75],
];
export function helps({ P }, t) {
  const { t: now, F, calm } = P,
    walker = (t) => {
      let x = -EDGE,
        y = 0,
        n = 0,
        dip = 0;
      t = ((t % TOTAL.helps) + TOTAL.helps) % TOTAL.helps;
      for (const [a, b, to, hi] of HOPS) {
        if (t <= a) break;
        const k = clamp01((t - a) / (b - a));
        x = mix(x, to, k);
        y = hi * hop(k);
        n += ease(k);
        if (t > b) dip += hi * exp(-(t - b) * 11) * sin(min(PI, (t - b) * 20));
      }
      return [x, y, n, dip];
    };
  const [x, y, n, dip] = walker(t),
    was = walker(t - 0.1)[0],
    stall = beat(t, 0.66, 0.74, 1.22, 1.3),
    tip = beat(t, 0.72, 0.84, 1.1, 1.3),
    late = beat(t, 0.82, 0.96, 1.2, 1.4),
    top = beat(t, 1.58, 1.66, 2.3, 2.42);
  const up =
      -0.17 * beat(t, 0, 0.26, 0.4, 0.52) +
      0.52 * tween(t, 0.42, 0.68) -
      0.09 * tween(t, 0.74, 1.22) +
      0.67 * tween(t, 1.26, 1.52) -
      0.1 * tween(t, 1.52, 1.7) -
      1.0 * tween(t, 2.5, 4.4),
    knees = stall * calm;
  P.fork = 1;
  P.y = -0.62 + 1.1 * up + 0.045 * sin(now * 57) * knees - 0.22 * dip + 0.03 * sin(t * 9) * top;
  P.rx = 0.05 - 0.1 * up + 0.04 * stall;
  P.x = -0.22 * (was / EDGE) - 0.2 * late + 0.05 * sin(now * 43) * knees;
  P.rz = ((0.055 * was) / EDGE + 0.09 * late + 0.012 * sin(now * 43 + 1) * knees) * calm - 0.03 * dip * x;
  P.k = CARRY - P.rx + 0.05 * dip;
  horns(P, GRIP);
  P.hrz = -P.rz;
  P.hrx = -0.14 - 0.06 * up + 0.1 * stall;
  P.hood = 0.1 * knees * abs(sin(now * 29));
  // The friend: tips when it sticks, cheers at the top, and moves along the beam only while he is in the air.
  P.slide = x;
  P.palHop = (y + top * abs(sin((t - 1.58) * 11)) * 0.55 * calm) / 0.7;
  const out = tween(t, 2.62, 2.78) - tween(t, 3.98, 4.2),
    back = tween(t, 3.98, 4.2) - tween(t, 4.5, 4.66),
    rock = cos(n * PI) * (t < 4.5 ? 1 : 1 - tween(t, 4.5, 4.66)) * tween(t, 2.62, 2.78);
  P.palTurn = 0.7 * out - 0.7 * back;
  P.palLean = (0.26 * tip * (1 + 0.3 * sin(now * 14)) - 0.1 * rock) * calm;
  const cheer = max(top, y > 0.4 ? 1 : 0),
    flap = 0.13 * sin(now * 6) + 0.55 * tip * sin(now * 17) + 0.3 * rock;
  P.palL = mix(0.15 + flap, 1.15 + 0.25 * sin(now * 22), cheer);
  P.palR = mix(0.15 - flap, 1.15 - 0.25 * sin(now * 22), cheer);
  F.up = 0.9;
  F.look = (0.75 * x) / EDGE;
  F.brow = 0.5;
  F.mood =
    t < 1.5 ? (t > 0.8 && t < 1.2 ? 'shock' : 'grit') : t < 2.5 ? 'haha' : t > 3.98 && t < 4.5 ? 'shock' : 'smug';
}
