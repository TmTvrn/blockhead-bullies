// He has burst: each joint is thrown out, falls, bounces and lies still.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { PIVOT, SHOULDER, SKIN, TREAD } from './model.js';
import { GRAV, TAU } from './numbers.js';
import { bounce } from './pose.js';
import { rollTread } from './treads.js';
const { PI, cos, exp, floor, max, min, sin, sqrt } = Math,
  V = () => new T.Vector3();
// Only for the length of one call.
const e = new T.Euler(),
  q = new T.Quaternion(),
  rest = new T.Quaternion(),
  spin = new T.Quaternion(),
  v = V(),
  w = V();

// The corners of a joint's parts in its own space, taken when he bursts for the first time (at most about 1500 of each part).
function cornersOf({ me, J }, n) {
  const corners = [],
    joint = J[n];
  J.all.parent.updateMatrixWorld(true);
  const inv = joint.matrixWorld.clone().invert(),
    add = (p, m) => corners.push(p.applyMatrix4(m.matrixWorld).applyMatrix4(inv));
  joint.traverse((m) => {
    if (!m.isMesh || m === me.glow) return;
    if (m.isInstancedMesh) {
      m.geometry.computeBoundingBox();
      const { min: a, max: b } = m.geometry.boundingBox,
        one = new T.Matrix4();
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, one);
        for (let c = 0; c < 8; c++)
          add(
            V()
              .set(c & 1 ? a.x : b.x, c & 2 ? a.y : b.y, c & 4 ? a.z : b.z)
              .applyMatrix4(one),
            m,
          );
      }
      return;
    }
    const a = m.geometry.attributes.position,
      k = max(1, floor(a.count / 1500));
    for (let i = 0; i < a.count; i += k) add(V().fromBufferAttribute(a, i), m);
  });
  return corners;
}
// How far the lowest corner lies under the joint when it is turned: so that nothing lies in the floor.
function under(him, n, c) {
  let y = 0;
  for (const p of (him.corners[n] ??= cornersOf(him, n))) {
    const ix = c.w * p.x + c.y * p.z - c.z * p.y,
      iy = c.w * p.y + c.z * p.x - c.x * p.z,
      iz = c.w * p.z + c.x * p.y - c.y * p.x,
      iw = -c.x * p.x - c.y * p.y - c.z * p.z;
    y = min(y, iy * c.w + iw * -c.y + iz * -c.x - ix * -c.z);
  }
  return y;
}
// Throws one joint out of the burst. origin = where it hangs, home = where it starts, to = [x, z] and lie = angles in the end, up = speed, `turns` about `axis`, e = how much it bounces.
function toss(him, n, u, { origin, home = origin, to: [x, z], lie, up, axis, turns, e: bouncy }) {
  const joint = him.J[n];
  rest.setFromEuler(e.set(...lie, 'YXZ'));
  const [y, k0] = bounce(u, home[1], up, -under(him, n, rest), bouncy),
    k = ease(k0 * 1.05),
    s = 1 - (1 - min(1, k0 * 1.02)) ** 1.7;
  q.identity().slerp(rest, k);
  q.premultiply(spin.setFromAxisAngle(v.set(...axis).normalize(), turns * TAU * k));
  joint.quaternion.copy(q);
  joint.position
    .set(mix(home[0], x, s), max(y, -under(him, n, q) + (n === 'back' ? 0.09 * (1 - k) : 0)), mix(home[2], z, s))
    .sub(w.set(...origin));
}
// The hood: all its turning is done when it lands, tilted; one low hop, a rock on the rim, still.
const HOOD = { home: [0, SHOULDER[1], 0], to: [-3.5, 2.3], lie: [0, 0.9, 0], up: 10, turns: 2, hop: 0.4 };
function tossHood(him, u) {
  const { home, to, lie, up, turns, hop } = HOOD,
    lands = (up + sqrt(up * up + 2 * GRAV * (home[1] - 0.5))) / GRAV,
    fly = min(1, u / lands),
    a = u - lands,
    b = a - hop,
    tilt = a < hop ? mix(0.4, -0.22, a / hop) : -0.22 * exp(-b * 6) * cos(b * 15),
    s = 1 - (1 - min(1, u / (lands + hop + 0.15))) ** 1.5;
  rest.setFromEuler(e.set(...lie, 'YXZ'));
  q.identity()
    .slerp(rest, ease(fly))
    .premultiply(spin.setFromAxisAngle(v.set(0, 0, 1), a < 0 ? (turns * TAU + 0.4) * fly : tilt));
  him.J.visor.quaternion.copy(q);
  const low = -under(him, 'visor', q),
    y = home[1] + up * u - (GRAV * u * u) / 2;
  him.J.visor.position
    .set(
      mix(home[0], to[0], s),
      a < 0 ? max(low, y + (low - 0.5) * fly ** 6) : low + (a < hop ? (GRAV * a * (hop - a)) / 2 : 0),
      mix(home[2], to[1], s),
    )
    .sub(w.set(...PIVOT));
}
// The head hoop comes down on its edge and spins like a coin, lower and faster, until it hums flat.
function spinHoop(him, u) {
  const [y] = bounce(u, SKIN, 8, 0.32, 0.3),
    s = 1 - (1 - min(1, u / 1.5)) ** 2,
    left = clamp01((2.35 - u) / 1.5),
    tilt = 1.15 * ease(u / 0.5) * left ** 0.7,
    round = u < 0.5 ? u * 4 : 2 + 5 * (u - 0.5) + 9 * max(0, u - 0.8) ** 2 * (u < 2.35 ? 1 : 0),
    { hoop } = him.J;
  q.setFromAxisAngle(v.set(cos(round), 0, sin(round)), tilt);
  hoop.quaternion.copy(q);
  hoop.position.set(3.9 * s, max(y, -under(him, 'hoop', q)), 1.7 * s).sub(w.set(...PIVOT));
}
const TOSSED = {
  low: { origin: PIVOT, to: [0.2, -1.1], up: 3, axis: [0, 0, 1], turns: 0, lie: [0.0, 0.5, 0.04], e: 0.4 },
  front: { origin: PIVOT, to: [-0.35, 1.7], up: 6.5, axis: [1, 0, 0], turns: -1, lie: [-0.34, 0.25, 0.05], e: 0.3 },
  back: { origin: PIVOT, to: [-2.7, -2.5], up: 9.5, axis: [1, 0, 0.3], turns: -1, lie: [PI / 2, 0.5, 0], e: 0.35 },
};
const TREADS = {
  treadL: {
    origin: [0, 0, 0],
    home: [TREAD, 0, 0],
    to: [3.3, -2.6],
    up: 5,
    axis: [0, 0, 1],
    turns: 0,
    lie: [0, 0.9, 0],
    e: 0.35,
  },
  treadR: {
    origin: [0, 0, 0],
    home: [-TREAD, 0, 0],
    to: [-3.4, -0.1],
    up: 6,
    axis: [0, 0, 1],
    turns: 1,
    lie: [0, -0.5, PI / 2],
    e: 0.3,
  },
};
export function shatter(him, u) {
  for (const n in TOSSED) toss(him, n, u, TOSSED[n]);
  tossHood(him, u);
  for (const n in TREADS) toss(him, n, u, TREADS[n]);
  for (const i of [1, 0]) rollTread(him, i, him.rolled + 9 * (1 - exp(-u * 1.6)));
  spinHoop(him, u);
}
