// What comes off him or what he bursts into: how each piece flies and where it comes to lie. All are matrices in the space of `all`.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { Farthest, lowPoint, spiral } from '../../kit/hull.js';
import { R, WIDE } from './model.js';
import { OVER, RAD, TAU, rnd } from './numbers.js';
import { out } from './pose.js';
import { height, sink, thrown } from './rolling.js';
import { CHIN, EDGE, LEANS, TIP, TIPS } from './times.js';
const { PI, abs, atan2, cos, exp, max, sin } = Math;

const e = new T.Euler(),
  q = new T.Quaternion(),
  lie = new T.Quaternion(),
  ONE = new T.Vector3(1, 1, 1),
  w = new T.Vector3(),
  to = new T.Vector3(),
  end = new T.Quaternion(),
  spin = new T.Quaternion(),
  from = new T.Vector3(),
  turned = new T.Quaternion(),
  dump = new T.Vector3(),
  axis = new T.Vector3(); // only for the length of one call

// How far below its middle a piece reaches when it is turned so (the block: below its joint).
export const lowest = ({ hull }, n, turn) => lowPoint(hull[n], turn);
// Where each piece comes to lie when he bursts: x, z, turn, and how it lies (rx, rz). The block falls on an edge and settles against a piece of its own hoop.
const LIE = {
  ring0: [2.75, 0.1, 2.35, -PI / 2, 0],
  ring1: [0.9, -4.6, 0.2, -PI / 2, 0],
  hub: [0.1, 0.7, 0.1, -0.12, 0.42],
  cap: [4.7, 3.1, 0, -PI / 2, 0],
  pin: [-1.6, 3.6, 0, PI / 2, 0],
  thighL: [4.4, -2.9, 1.0, PI / 2, 0],
  thighR: [-2.7, 1.9, -0.7, PI / 2, 0],
  shinL: [2.7, 3.9, 1.6, PI / 2, 0],
  shinR: [-5.4, 2.2, 2.1, PI / 2, 0],
  footL: [4.6, 1.6, 0.7, 0, 0],
  footR: [-3.7, 2.7, 0.7, 0, 0],
  armL: [3.4, 5.2, 0.4, PI / 2, 0],
  armR: [-1.4, -3.9, 1.4, PI / 2, 0],
  forkL: [1.2, 5.0, 2.2, PI / 2, 0],
  forkR: [-3.4, -3.6, 0.3, PI / 2, 0],
  wheelL: [5.6, 0.3, 0, PI / 2, 0],
  wheelR: [-0.6, 5.4, 0, PI / 2, 0],
};
// A piece thrown from where it is now, t seconds ago.
export function toss(him, n, t, [X1, Z1, ry, rx, rz], vy, turns) {
  const { at, middle } = him;
  const c = middle[n];
  at[n].decompose(from, turned, dump);
  from.add(w.copy(c).applyQuaternion(turned));
  end.setFromEuler(e.set(rx, ry, rz, 'YXZ'));
  const ground = -lowest(him, n, end),
    [y, way] = thrown(t, from.y, vy, ground),
    [, all] = thrown(60, from.y, vy, ground),
    k = 1 - (1 - way / all) ** 1.5;
  axis.set(Z1 - from.z, 0, from.x - X1);
  if (axis.lengthSq() < 0.01) axis.set(1, 0, 0);
  spin.setFromAxisAngle(axis.normalize(), -turns * TAU * (1 - k));
  lie.copy(spin).multiply(end);
  lie.slerp(turned, 1 - ease(t / 0.22));
  at[n].compose(
    to.set(mix(from.x, X1, k), max(y, -lowest(him, n, lie)), mix(from.z, Z1, k)).sub(w.copy(c).applyQuaternion(lie)),
    lie,
    ONE,
  );
}

// The three pieces of the hoop. One slaps down flat beside him (and he will lean on it), one flies over and comes down late behind him: in one arc, then a short rattle.
function slap(him, n, t, T0, high, turns, [X1, Z1, ry, rx, rz]) {
  const { at, middle } = him;
  const c = middle[n],
    s = clamp01(t / T0),
    after = t - T0,
    k = 1 - (1 - s) ** 1.35,
    wob = 0.26 * (after > 0 ? exp(-after * 6) * abs(cos(after * 15)) : 1);
  at[n].decompose(from, turned, dump);
  from.add(w.copy(c).applyQuaternion(turned));
  end.setFromEuler(e.set(rx + wob, ry, rz + 0.3 * wob, 'YXZ'));
  spin.setFromAxisAngle(axis.set(1, 0, 0), -turns * TAU * (1 - s));
  lie.copy(spin).multiply(end);
  lie.slerp(turned, 1 - ease(s / (turns ? 0.35 : 1)));
  const ground = -lowest(him, n, lie);
  at[n].compose(
    to
      .set(
        mix(from.x, X1, k),
        after > 0 ? ground : max(ground, mix(from.y, ground, s) + 4 * high * s * (1 - s)),
        mix(from.z, Z1, k),
      )
      .sub(w.copy(c).applyQuaternion(lie)),
    lie,
    ONE,
  );
}

// The third lands on its round edge, rolls on, rocks like a cradle, and tips over on its back.
function cradle(him, n, t) {
  const { at } = him;
  const s = clamp01(t / EDGE),
    after = max(0, t - EDGE),
    rocks = 0.55 * exp(-1.7 * after) * sin(7 * after) * out(t, TIP + 0.1, TIP + TIPS),
    later = t - TIP - TIPS,
    a =
      later < 0 ? (PI / 2) * clamp01((t - TIP) / TIPS) ** 2.3 : PI / 2 - 0.13 * exp(-7 * later) * abs(sin(15 * later)),
    wx = OVER[0] - R * rocks * cos(OVER[2]),
    wz = OVER[1] + R * rocks * sin(OVER[2]),
    d = R * sin(a) - WIDE * Math.tanh(a * 8) * cos(a);
  at[n].decompose(from, turned, dump);
  to.set(wx - sin(OVER[2]) * d, height(a), wz - cos(OVER[2]) * d);
  lie
    .setFromEuler(e.set(-a, OVER[2], 0, 'YXZ'))
    .multiply(q.setFromAxisAngle(axis.set(0, 0, 1), -30 * RAD - 2 * TAU + rocks));
  if (s < 1) {
    to.set(mix(from.x, to.x, 1 - (1 - s) ** 1.3), mix(from.y, to.y, s) + 2.2 * s * (1 - s), mix(from.z, to.z, s));
    lie.slerp(turned, 1 - ease(s));
  }
  at[n].compose(to, lie, ONE);
}

// The block is heavy: straight down on its chin, and over against the piece of hoop beside it.
function drop(him, t) {
  const { at } = him;
  const [X1, Z1, ry, rx, rz] = LIE.hub,
    after = t - LEANS,
    k =
      t < CHIN
        ? 0.12 * (t / CHIN)
        : after < 0
          ? 0.12 + 0.88 * ((t - CHIN) / (LEANS - CHIN)) ** 2
          : 1 - 0.3 * exp(-5 * after) * abs(sin(12 * after));
  at.hub.decompose(from, turned, dump);
  end.setFromEuler(e.set(rx, ry, rz, 'YXZ'));
  lie.copy(turned).slerp(end, k);
  at.hub.compose(
    to.set(
      mix(from.x, X1, ease(t / LEANS)),
      max(from.y - 40 * t * t, -lowest(him, 'hub', lie)),
      mix(from.z, Z1, ease(t / LEANS)),
    ),
    lie,
    ONE,
  );
}

// The pinion's own end: it lands on its edge, runs a curve in front of him, rings down like the hoop did, and falls over last of all.
const PR = 0.572;
function lastOne(him, t) {
  const { at } = him;
  const T1 = 0.5,
    T2 = 1.6,
    T3 = 2.55,
    C = [-0.6, 3.4],
    r = 1.75,
    on = clamp01((t - T1) / (T2 - T1)),
    g = 2.9 - 2.75 * (1 - (1 - on) ** 1.7),
    px = C[0] + r * cos(g) * 1.3,
    pz = C[1] + r * sin(g) * 0.75,
    k = clamp01((t - T2) / (T3 - T2)),
    a = 0.32 * tween(on, 0.2, 1) + (PI / 2 - 0.32) * (k > 0 ? 1 - sink(k) : 0),
    head = atan2(-cos(g), -sin(g)) + 9 * k + 10 * k ** 4;
  if (t < T1) {
    at.pin.decompose(from, turned, dump);
    const s = t / T1;
    to.set(
      mix(from.x, C[0] + r * cos(2.9) * 1.3, s),
      mix(from.y, PR, s) + 4 * 2.6 * s * (1 - s),
      mix(from.z, C[1] + r * sin(2.9) * 0.75, s),
    );
    lie.setFromEuler(e.set(0, head, 9 * (s - 1), 'YXZ'));
    turned.slerp(lie, ease(s / 0.6));
    at.pin.compose(to, turned, ONE);
    return;
  }
  const y = PR * cos(a) + 0.31 * sin(a) + 0.35 * abs(sin((t - T1) * 14)) * exp(-(t - T1) * 7);
  at.pin.compose(
    to.set(px, y, pz),
    q.setFromEuler(e.set(-a, head, (2.75 * (1 - (1 - on) ** 1.7) * r * 1.05) / PR, 'YXZ')),
    ONE,
  );
}

// t seconds after he went to pieces.
export function burst(him, t) {
  him.names.forEach((n, i) => {
    if (n === 'pin') lastOne(him, t);
    else if (n === 'hub') drop(him, t);
    else if (n === 'ring0') slap(him, n, t, 0.3, 0.9, 0, LIE[n]);
    else if (n === 'ring1') slap(him, n, t, 0.82, 4.2, 1, LIE[n]);
    else if (n === 'ring2') cradle(him, n, t);
    else toss(him, n, t, LIE[n], 7 + 5 * rnd(i + 1, 4), 2);
  });
}
// The outermost points of each piece from its middle, so that anything finds the floor, and where that middle is. The block's from its joint.
export function hullsOf(J, names) {
  const ways = spiral(420, 2.4),
    hull = {},
    middle = {};
  for (const n of names) {
    const far = new Farthest(ways),
      box = new T.Box3();
    for (const mesh of J[n].children)
      if (mesh.isMesh && !mesh.isInstancedMesh && mesh.name !== 'face') {
        const corners = mesh.geometry.attributes.position;
        far.addMesh(mesh);
        for (let i = 0; i < corners.count; i++) box.expandByPoint(w.fromBufferAttribute(corners, i));
      }
    hull[n] = far.corners();
    middle[n] = box.getCenter(new T.Vector3());
    if (n !== 'hub') for (const p of hull[n]) p.sub(middle[n]);
  }
  return { hull, middle };
}
