// The garden in Helps: where everything is in second `s` of the round.
//   placeGarden(him)   puts earth, shoots, seeds and little one there, or away       swingOf(s)   how far his log is turned out of the row
//   ground(x, z)       a place of the bed as a place of the room, for dust
// Everything here follows from the second alone, so any moment can be asked for, and nothing is left behind.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { snap, tween } from '../../kit/fall.js';
import { blend, hop, walk } from '../../kit/little.js';
import { moves, track } from './clockwork.js';
import { ELBOW, ROWS } from './model.js';
import { SOIL, SPOT, TALL, WAY } from './plot.js';
import { GARDEN } from './times.js';
const { PI, cos, exp, max, min, sin } = Math;

export const HOLE = ROWS.map((x) => ELBOW + x);
const { press, sow, land, ticks, joins, pop } = GARDEN,
  [INNER, MIDDLE, OUTER] = HOLE,
  END = 7.72, // there the little one stands, the last in the row
  ODD = 1, // the middle shoot
  ASIDE = [0.2, 1.0], // comes up so far out of its place, along the row and before it,
  ASKEW = 0.5, // and leans so far
  TOUCH = 0.8, // a stud of the log touches the shoot from so far
  SIZE = 1.5;
export const ground = (x, z) => [SPOT[0] + x * cos(WAY) - z * sin(WAY), SPOT[1] + x * sin(WAY) + z * cos(WAY)];

// ---- his log: 0 over the row, > 0 before it, < 0 behind it. Tick, tick, tick, like the hand of a clock.
const SWING = moves([
  [press + 0.42, { a: 0 }],
  [press + 0.75, { a: -0.42 }],
  [3.15, { a: -0.42 }],
  [3.65, { a: 0.62 }],
  [ticks[0], { a: 0.62 }],
  [ticks[0] + 0.08, { a: 0.46 }, 'out'],
  [ticks[1], { a: 0.46 }],
  [ticks[1] + 0.08, { a: 0.31 }, 'out'],
  [ticks[2], { a: 0.31 }],
  [ticks[2] + 0.1, { a: 0.145 }, 'out'],
  [5.1, { a: 0.145 }],
  [5.7, { a: -0.42 }],
  [6.65, { a: -0.42 }],
  [7.1, { a: 0 }],
]);
const S = { a: 0 };
export function swingOf(s) {
  S.a = 0;
  track(S, s, SWING);
  return S.a;
}

// ---- the shoots: [along the row, when it comes up]
const SHOOTS = [
  [OUTER, land[0] + 0.24],
  [MIDDLE, land[1] + 0.24],
  [INNER, land[2] + 0.24],
];
// How far a shoot stands out of the row.
function aside(i, s) {
  const pushed = s > 3.9 && s < 5.1 ? SHOOTS[i][0] * sin(swingOf(s)) - TOUCH : 9;
  if (i !== ODD) return min(0, pushed);
  if (s >= ticks[2] + 0.1) return 0;
  return min(ASIDE[1], pushed);
}
const at = new T.Vector3(),
  turn = new T.Quaternion(),
  size = new T.Vector3(),
  e = new T.Euler(),
  M = new T.Matrix4();
const TINY = 1e-4;
function placeShoots(mesh, s) {
  SHOOTS.forEach(([x, up], i) => {
    const gone = pop + 0.12 * i + 0.1,
      k = snap(s - up, 0.2, 0.22, 30, 7) * (1 - ease((s - gone) / 0.4)),
      z = aside(i, s),
      nudged = i === ODD ? 0.3 * beat(s, ticks[2], ticks[2] + 0.07, ticks[2] + 0.1, ticks[2] + 0.4) : 0,
      wind = 0.05 * sin(s * 5 + i * 2) + 0.12 * sin(s * 50 + i) * beat(s, gone - 0.35, gone - 0.2, gone - 0.05, gone);
    turn.setFromEuler(
      e.set(-nudged + wind, i === ODD ? 0 : 0.7 * i, 0.6 * wind - (i === ODD ? (ASKEW * z) / ASIDE[1] : 0)),
    );
    M.compose(
      at.set(i === ODD ? x + (ASIDE[0] * z) / ASIDE[1] : x, SOIL - 0.05, z),
      turn,
      size.set(0.55 + 0.45 * k, 1, 0.55 + 0.45 * k).multiplyScalar(TALL * max(TINY, k)),
    );
    mesh.setMatrixAt(i, M);
  });
  mesh.instanceMatrix.needsUpdate = true;
}
function placeHoles(mesh, s) {
  // The middle one stays open until the shoot is pushed into it.
  const shut = [land[2], ticks[2] + 0.02, land[0]];
  HOLE.forEach((x, i) => {
    const k = s > press + 0.12 ? 1 - ease((s - shut[i]) / 0.08) : 0;
    M.compose(at.set(x, SOIL + 0.02, 0), turn.identity(), size.setScalar(max(TINY, k)));
    mesh.setMatrixAt(i, M);
  });
  mesh.instanceMatrix.needsUpdate = true;
}

// ---- the little one: [from, to, x, z, how high it hops (0: it walks)]
const BEHIND = -0.85;
const PATH = [
  [sow[0], land[0], OUTER, 0, 0.75],
  [sow[1], land[1], MIDDLE + ASIDE[0], ASIDE[1], 0.75],
  [sow[2], land[2], INNER, 0, 0.75],
  [land[2] + 0.2, land[2] + 0.42, INNER + 0.35, BEHIND, 0.5],
  [land[2] + 0.5, 3.35, END, BEHIND, 0],
  [joins, joins + 0.3, END, 0, 0],
];
const spot = { x: 0, z: 0, up: 0, k: 0, far: 0, high: 0 };
function whereabouts(s) {
  let x = END,
    z = 0;
  Object.assign(spot, { up: 0, k: 0, far: 0, high: 0 });
  for (const [a, b, x1, z1, high] of PATH) {
    if (s < a) break;
    const k = clamp01((s - a) / (b - a)),
      way = high ? k : ease(k);
    spot.up = high * 4 * k * (1 - k);
    spot.k = k < 1 ? k : 0;
    spot.high = high;
    spot.far = high ? 0 : way * Math.hypot(x1 - x, z1 - z);
    x = mix(x, x1, way);
    z = mix(z, z1, way);
  }
  spot.x = x;
  spot.z = z;
  return spot;
}
// It looks at him or at us; yaw 0 is out of the bed to the front.
const HOLDS = { yaw: 0.35, look: [-0.6, 0.5], mood: 'open', mouth: 0.6, arms: [0.1, 1.45, 0.1, 1.45] },
  SOWS = { yaw: 0.2, look: [-0.3, -0.5], mood: 'open', mouth: 1, arms: [1.9, 0.2, 1.9, 0.2] },
  RUNS = { yaw: 1.3, look: [0, 0], mood: 'open', mouth: 1, arms: [0.9, 0.3, 0.9, 0.3] },
  WAITS = { yaw: 0.15, look: [-0.9, 0.2], mood: 'open', mouth: 0.5, arms: [0.25, 0, 0.25, 0] },
  STARES = { ...WAITS, look: [-0.9, -0.1], mood: 'wide', mouth: 0, arms: [0.5, 0.2, 0.5, 0.2] },
  OOPS = { yaw: 0.5, look: [0, -1], mood: 'wide', mouth: -0.8, arms: [0.8, 0, 0.8, 0] },
  STANDS = { yaw: 0.55, look: [0, 0.3], mood: 'open', mouth: 0.1, arms: [0, 0, 0, 0] },
  CATCHES = { yaw: 0.25, look: [-0.4, 0.9], mood: 'wide', mouth: 1, arms: [2.4, 0.5, 2.4, 0.5] },
  JOY = { yaw: 0.45, look: [0, 0.2], mood: 'squeezed', mouth: 1, arms: [0.1, 1.45, 0.1, 1.45] };
// From when on it does that, and how long the change takes.
const DOES = [
  [0, HOLDS, 0.1],
  [press, { ...HOLDS, mood: 'wide', mouth: 0.8 }, 0.06],
  [press + 0.35, HOLDS, 0.15],
  [sow[0], SOWS, 0.1],
  [land[2] + 0.5, RUNS, 0.12],
  [3.35, WAITS, 0.2],
  [ticks[1] - 0.1, STARES, 0.1],
  [joins - 0.34, OOPS, 0.12],
  [joins, STARES, 0.1],
  [joins + 0.3, STANDS, 0.08],
  [pop - 0.12, CATCHES, 0.15],
  [pop + 0.8, JOY, 0.12],
  [pop + 1.05, HOLDS, 0.2],
];
function doing(s) {
  let i = DOES.length - 1;
  while (i > 0 && DOES[i][0] > s) i--;
  const [from, now, long] = DOES[i];
  return i ? blend(DOES[i - 1][1], now, tween(s, from, from + long)) : now;
}
function placeKid(kid, s) {
  const w = whereabouts(s),
    o = doing(s),
    flies = w.high && w.k > 0,
    joy = (s - pop - 0.78) / 0.3,
    shock = beat(s, press + 0.1, press + 0.18, press + 0.2, press + 0.34),
    stamp = land.reduce((k, a) => k + (s > a ? 0.3 * exp(-(s - a) * 14) : 0), 0);
  let y = w.up + 0.3 * shock,
    steps = null;
  if (w.k > 0 && !w.high) steps = walk(w.far, SIZE);
  if (joy > 0 && joy < 1) y += hop(joy, 0.45).y;
  kid.show({
    ...o,
    ...steps,
    x: w.x,
    y: SOIL + y + (steps?.y ?? 0),
    z: w.z,
    size: SIZE,
    sq: (flies ? -0.1 * sin(PI * w.k) : 0) + stamp,
    mood: stamp > 0.12 ? 'squeezed' : o.mood,
  });
}

// ---- the seeds: in its arms, in the air, in the earth; and at the end the flowers throw new ones into its arms.
const HAND = [
  [-0.2, 0.46, 0.8],
  [0, 0.52, 0.86],
  [0.2, 0.46, 0.8],
];
function placeSeeds(mesh, s, kid) {
  const c = cos(kid.yaw),
    n = sin(kid.yaw);
  HAND.forEach(([hx, hy, hz], i) => {
    const thrown = clamp01((s - sow[i] - 0.02) / 0.17),
      back = clamp01((s - pop - 0.12 * i) / 0.42),
      off = i === ODD ? ASIDE : [0, 0];
    let k = 1;
    at.set(spot.x + hx * c + hz * n, SOIL + spot.up + hy, spot.z - hx * n + hz * c);
    if (s < pop) {
      at.lerp(size.set(SHOOTS[i][0] + off[0], SOIL, off[1]), thrown);
      at.y += 0.9 * 4 * thrown * (1 - thrown) * 0.6;
      if (thrown >= 1) k = 0;
    } else {
      at.lerp(size.set(SHOOTS[i][0], SOIL + TALL * 0.9, 0), 1 - back);
      at.y += 1.5 * 4 * back * (1 - back);
      if (back <= 0) k = 0;
    }
    M.compose(at, turn.setFromEuler(e.set(9 * (thrown + back), 0, 0.4 * i)), size.setScalar(max(TINY, k)));
    mesh.setMatrixAt(i, M);
  });
  mesh.instanceMatrix.needsUpdate = true;
}

export function placeGarden({ F, J, me: { garden } }) {
  const s = F.garden,
    here = s >= 0;
  J.bed.visible = here;
  if (!here) {
    garden.kid.visible = false;
    return;
  }
  placeShoots(garden.shoots, s);
  placeHoles(garden.holes, s);
  placeKid(garden.kid, s);
  placeSeeds(garden.seeds, s, doing(s));
}
