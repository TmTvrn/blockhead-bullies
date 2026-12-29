// What comes off him: the ring that rolls away, the cheek that goes off like a balloon, and at last every part of him.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { Farthest, lowPoint, spiral } from '../../kit/hull.js';
import { shapeCheek } from './cheeks.js';
import { thrown } from './drops.js';
import { NOZZLE } from './model.js';
import { TAU, rnd } from './numbers.js';
import { inOf } from './places.js';
import { GO, LAND } from './times.js';
const { PI, cos, exp, max, round, sin, sqrt } = Math;

// What stays together when he bursts, and where it comes to lie: x, z, and how it lies.
const LIE = {
  nozzle: [6.0, 2.5, 0, 0.6, 0],
  crown: [-3.5, 1.6, PI, 0.5, 0.0],
  hood: [0.9, 2.3, 0, 0.3, 0],
  body: [2.8, -2.8, 0, 0.9, 0],
  cheekL: [4.6, 0.3, 0, 0.4, 0],
  cheekR: [-5.3, -0.7, 0, 0.4, 0],
  armL: [-0.4, -3.6, PI / 2, 0, 1.0],
  armR: [-3.4, -2.6, PI / 2, 0, -0.7],
  foreL: [0.6, -4.9, PI / 2, 0, 2.2],
  foreR: [-1.9, 4.5, PI / 2, 0, -1.2],
  handL: [4.0, 2.9, PI / 2, 0, 0.8],
  handR: [-4.2, 3.9, -PI / 2, 0, 0.5],
  thighL: [2.4, 5.2, PI / 2, 0, 0.3],
  thighR: [-6.0, 1.4, PI / 2, 0, 1.4],
  shinL: [4.2, 4.7, PI / 2, 0, -0.9],
  shinR: [0.2, 5.6, PI / 2, 0, 1.1],
  footL: [5.2, -1.6, 0, 1.9, 0],
  footR: [-2.4, -4.6, 0, 0.8, PI / 2],
};
// How: up with `v`, still after `T` seconds, `b` of its speed left after a bounce, whole turns. What is light comes down first, head and tub last and dead.
const FLY = {
  hood: { v: 11.8, T: 1.95, b: 0.2, turns: 1, shove: 1 },
  body: { v: 12.2, T: 1.9, b: 0.18, turns: 1, shove: 0.7 },
  crown: { v: 7.4, T: 1.75, b: 0.28, turns: 1, shove: 1.6 },
  nozzle: { v: 4.6, T: 1.62, b: 0.28, turns: 1, rattle: 1 },
  cheekL: { v: 6.2, T: 1.5, b: 0.4, turns: 2, shove: 1 },
  cheekR: { v: 6.8, T: 1.55, b: 0.4, turns: 2, shove: 1.2 },
};
const small = (i) => ({
  v: 3.6 + 3.4 * rnd(i, 4),
  T: 1.5 + 0.15 * rnd(i, 2),
  b: 0.34,
  turns: 1 + round(rnd(i)),
  shove: 0.4,
});
const PIECES = [
  ['nozzle'],
  ['crown'],
  ['hood'],
  ['body'],
  ...['L', 'R'].flatMap((n) => [
    ['cheek' + n, 'cap' + n],
    ['arm' + n],
    ['fore' + n, 'rod' + n],
    ['hand' + n, 'fA' + n, 'fB' + n],
    ['thigh' + n],
    ['foot' + n],
    ['shin' + n],
  ]),
].map((parts, i) => ({ parts, lie: LIE[parts[0]], how: FLY[parts[0]] ?? small(i) }));
const RING = { parts: ['nozzle'], lie: [2.75, 2.7, 0, 0.6, 0], how: { v: 5.6, T: 1.75, b: 0.28, rattle: 1 } };

// Of each piece its outermost points, so that any turn finds the floor. Asked for once, while he still stands as he was built.
const WAYS = spiral(420, 2.4),
  UNSEEN = new Set(['light in the gaps', 'face']);
export function hullsOf(J) {
  const restOf = (n) => {
    const own = new T.Matrix4().compose(J[n].position, J[n].quaternion, new T.Vector3(1, 1, 1));
    return n.startsWith('cap') ? own.premultiply(restOf(n.replace('cap', 'cheek'))) : own;
  };
  const hullOf = (parts) => {
    const back = restOf(parts[0]).invert(),
      far = new Farthest(WAYS);
    for (const n of parts) {
      const way = new T.Matrix4().multiplyMatrices(back, restOf(n));
      for (const c of J[n].children) if (c.isMesh && !c.isInstancedMesh && !UNSEEN.has(c.name)) far.addMesh(c, way);
    }
    return far.corners();
  };
  return Object.fromEntries(PIECES.map(({ parts }) => [parts[0], hullOf(parts)]));
}

// Only for the length of one call.
const V = () => new T.Vector3(),
  Q = () => new T.Quaternion(),
  from = new T.Matrix4(),
  back = new T.Matrix4(),
  place = V(),
  size = V(),
  turn = Q(),
  end = Q(),
  roll = Q(),
  now = Q(),
  e = new T.Euler(0, 0, 0, 'YXZ'),
  v = V(),
  w = V(),
  here = V(),
  before = V(),
  rel = [new T.Matrix4(), new T.Matrix4(), new T.Matrix4()];
const ONE = new T.Vector3(1, 1, 1);

// A piece that was thrown from where it is now, `t` seconds ago.
function toss({ at, hulls }, { parts, lie, how }, t) {
  const { v: up, T: lasts, b, turns = 1, rattle = 0, shove = 0 } = how,
    [x, z, rx, ry, rz] = lie,
    [n] = parts,
    hull = hulls[n],
    jump = 1 - (1 - clamp01(t / 0.08)) ** 2;
  from.copy(at[n]).decompose(place, turn, size);
  back.copy(from).invert();
  parts.forEach((k, i) => rel[i].multiplyMatrices(back, at[k]));
  end.setFromEuler(rx && n !== 'crown' ? e.set(rx, rz, 0) : e.set(rx, ry, rz));
  // Most of the way at once, then slower and slower; the turns go with the way, whole ones, so it starts from just how it stood.
  const ground = lowPoint(hull, end),
    [y, , hops] = thrown(t, place.y + shove * jump, up, -ground, b),
    left = (1 - clamp01(t / lasts)) ** 2.4,
    k = 1 - left,
    way = 1 - (1 - clamp01(t / lasts)) ** 3 * (1 - 0.16 * shove * jump);
  v.set(z - place.z, 0, -(x - place.x));
  if (v.lengthSq() < 0.01) v.set(1, 0, 0);
  roll.setFromAxisAngle(v.normalize(), -turns * TAU * left);
  now.copy(turn).slerp(end, ease(k)).premultiply(roll);
  // A ring that comes to rest: the tilt runs round it, quicker and flatter, until it lies.
  if (rattle && hops > 0) {
    const s = clamp01(1 - t / lasts),
      f = 26 * (1 - s) ** 1.5 * 1.6,
      tilt = 0.95 * s * ease(hops > 1 ? 1 : (y + ground) * 4 + 0.35);
    now.premultiply(roll.setFromAxisAngle(v.set(cos(f), 0, sin(f)), tilt));
  }
  const above = n.startsWith('fore') ? 0.14 * k : n.startsWith('cheek') ? 0.04 * k : 0,
    low = -lowPoint(hull, now) + above;
  from.compose(w.set(mix(place.x, x, way), max(y, low), mix(place.z, z, way)), now, ONE);
  parts.forEach((j, i) => at[j].multiplyMatrices(from, rel[i]));
}
export function ringRolls(him) {
  const { at, P } = him;
  inOf(at.nozzle, at.crown, 0, NOZZLE + 0.36, 0, 0, -3 * TAU, 0);
  toss(him, RING, P.ringOff);
}
export function fallsApart(him) {
  for (const piece of PIECES) toss(him, piece, him.P.burst);
}

// The cheek goes off like a balloon somebody let go of, and lies down flat.
const LIP = 0.8;
function curls(out, u) {
  const a = u * 11,
    left = 1 - u;
  return out.set(
    mix(place.x - 0.3, -3.3, u) - 0.9 * sin(a) * u * left * 3,
    mix(place.y, 3.4, u) + 1.9 * sin(PI * u) + 0.75 * (cos(a) - 1) * left,
    mix(place.z, 1.9, u) + 1.3 * sin(a * 0.8) * left * u * 3,
  );
}
export function runaway(him) {
  const t = him.P.cheekOff,
    { cheekR } = him.at,
    k = clamp01(t / GO),
    s = 1 - (1 - clamp01(t / (GO + LAND + 0.25))) ** 1.6;
  let c = 1.2 * (1 - k) - 0.8 * k;
  from.copy(cheekR).decompose(place, turn, size);
  // One turn that goes with the curls of its way (its mouth points -x at first, up at last) and slows down towards the floor.
  end
    .setFromAxisAngle(w.set(0, 0, 1), -PI / 2)
    .multiply(turn)
    .slerp(roll.setFromEuler(e.set(0, 0.5, 0)), ease(s));
  now.setFromAxisAngle(w, PI / 2 + 3.5 * PI * s).multiply(end);
  if (t < GO) cheekR.compose(curls(here, k), now, ONE);
  else {
    // Out of air. It drops at the speed it has, lands on its rim, hops once and flops over flat.
    curls(here, 1);
    w.subVectors(here, curls(before, 0.98)).divideScalar(0.02 * GO);
    const [y, way] = thrown(t - GO, here.y, w.y, 0.05, 0.26),
      up = 1 - 2 * (now.x * now.x + now.z * now.z),
      low = sqrt(max(0, 1 - up * up)) * LIP + 0.05;
    cheekR.compose(v.set(here.x + 0.12 * w.x * way, max(y, low), here.z + 0.12 * w.z * way), now, ONE);
    c = -0.9;
  }
  shapeCheek(him, 0, c, t < GO + LAND ? 0 : 0.45 * exp(-(t - GO - LAND) * 6), ease(t / 0.15));
}
