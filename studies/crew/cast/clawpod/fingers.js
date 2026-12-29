// Four fingers are his legs and his hands. A standing finger is solved from the floor up (hand.js), a free one is posed by angles; P.u0..3 glides between the two.
// joints.js calls these in order: wishes, placeTips, pullOf, placeFinger.
import * as T from 'three';
import { ease } from '../../../../game/src/core/math.js';
import { FOOT, L1, L2, OFF, OUT, ROOT, SX, SZ, TIP, solve } from './hand.js';
import { BODY } from './model.js';
import { ALL, INNER, OUTER } from './numbers.js';
import { lowTip } from './seat.js';
const { cos, hypot, max, min, sin } = Math;
const UP = new T.Vector3(0, 1, 0),
  ACROSS = new T.Vector3(1, 0, 0),
  LONGEST = L1 + L2 - 0.03,
  // where each finger hangs on the box
  roots = ALL.map((i) => new T.Vector3(SX[i] * ROOT[0], ROOT[1], SZ[i] * ROOT[2]).sub(new T.Vector3(...BODY)));
// Only for the length of one apply().
const wish = ALL.map(() => [0, 0, 0, 0]), // the free shape of each finger, with what the ride does to it
  wrist = ALL.map(() => new T.Vector3()), // where the wrist of a standing one is, and how its pad lies
  pad = ALL.map(() => new T.Quaternion()),
  shape = [0, 0, 0, 0], // the one in hand
  q = new T.Quaternion(),
  v = new T.Vector3(),
  w = new T.Vector3(),
  M = new T.Matrix4();

export function wishes({ P, G }) {
  const ride = P.air;
  for (const i of ALL) {
    const l = wish[i],
      out = G.sx.x * SX[i] * 0.7 + G.sz.x * SZ[i] * 0.7 + G.sy.x;
    l[0] = P['q' + i] + ride * 0.4 * (G.sx.x * SZ[i] - G.sz.x * SX[i]);
    l[1] = P['a' + i] + ride * out;
    l[2] = P['b' + i] + ride * 1.5 * out;
    l[3] = P['c' + i] + ride * 1.9 * out;
  }
}
export function bones(J, i, l = wish[i]) {
  J['post' + i].rotation.set(0, OUT[i] + l[0], 0);
  J['bone' + i].rotation.set(-l[1], 0, 0);
  J['shank' + i].rotation.set(l[1] - l[2], 0, 0);
  J['tip' + i].rotation.set(l[2] - l[3], 0, 0);
}
// Lowest point of a finger in the space of `all`, with the box where `toRoom` says.
export function under({ J, corners }, i, toRoom) {
  let y = 1e9;
  M.copy(toRoom);
  for (const n of ['post', 'bone', 'shank', 'tip']) {
    const j = J[n + i];
    j.updateMatrix();
    M.multiply(j.matrix);
    if (n === 'post') continue;
    const m = M.elements;
    for (const p of corners[n + i]) y = min(y, m[1] * p.x + m[5] * p.y + m[9] * p.z + m[13]);
  }
  return y;
}
// Standing tips: exactly where they stand, whatever the body does.
export function placeTips(him) {
  const { P } = him;
  for (const i of ALL) {
    const p = P['p' + i],
      z0 = p > 0 ? INNER : OUTER,
      o = z0 - (TIP * sin(p) + z0 * cos(p));
    pad[i].setFromAxisAngle(UP, OUT[i]).multiply(q.setFromAxisAngle(ACROSS, -p));
    wrist[i].set(
      SX[i] * FOOT[0] + P['x' + i] + o * sin(OUT[i]),
      P['y' + i] - lowTip(him, p),
      SZ[i] * FOOT[1] + P['z' + i] + o * cos(OUT[i]),
    );
  }
}
// Too far away? Then the finger pulls him.
export function pullOf(P, i, lean, box) {
  const u = P['u' + i];
  if (u >= 0.4 || P['y' + i] >= 0.01) return;
  v.copy(roots[i]).applyQuaternion(lean).add(box);
  w.subVectors(wrist[i], v);
  const d = hypot(max(0, hypot(w.x, w.z) - OFF), w.y);
  if (d > LONGEST) box.addScaledVector(w, ((d - LONGEST) / d) * (1 - ease(u / 0.4)));
}
// One finger between standing (u = 0) and free (1); a standing one stands `more` higher than it wants.
function put({ J, P }, i, u, more, lean, toBox) {
  const free = wish[i];
  for (let n = 0; n < 4; n++) shape[n] = free[n];
  if (u < 1) {
    w.copy(wrist[i]);
    w.y += more;
    w.applyMatrix4(toBox).sub(roots[i]);
    const s = solve(i, w.x, w.y, w.z);
    s[3] = P['p' + i];
    for (let n = 0; n < 4; n++) shape[n] = u > 0 ? s[n] + (free[n] - s[n]) * u : s[n];
  }
  bones(J, i, shape);
  if (u >= 1) return;
  q.copy(lean)
    .multiply(J['post' + i].quaternion)
    .multiply(J['bone' + i].quaternion)
    .multiply(J['shank' + i].quaternion)
    .invert()
    .multiply(pad[i]);
  J['tip' + i].quaternion.slerp(q, 1 - u);
}
// On the way from the floor to a free pose the hook may dip in: then the whole wish goes up a little. A free finger is turned up at its root.
export function placeFinger(him, i, lean, toRoom, toBox) {
  const { P } = him,
    u = ease(P['u' + i]);
  put(him, i, u, 0, lean, toBox);
  if (P.dead) return;
  if (u > 0 && u < 0.6)
    for (let n = 0, more = 0, y; n < 5 && (y = under(him, i, toRoom)) < 0; n++) {
      more -= (y - 0.003) / (1 - u);
      put(him, i, u, more, lean, toBox);
    }
  if (u > 0.3 && under(him, i, toRoom) < -0.004) turnUp(him, i, u, toRoom);
}
// Up and out, or a little inward if that is nearer: in steps until it is off the floor, then back to just above it.
function turnUp(him, i, u, toRoom) {
  const bone = him.J['bone' + i],
    lowest = (d) => {
      bone.rotation.x = -shape[1] - d;
      return under(him, i, toRoom);
    },
    isOff = (d) => lowest(d) >= 0.002;
  let a,
    b = 0,
    way;
  do {
    a = b;
    b += 0.14;
    way = isOff(b) ? 1 : u < 1 && b < 0.6 && isOff(-b) ? -1 : 0;
  } while (b < 3 && !way);
  a *= way || 1;
  b *= way || 1;
  for (let n = 0; n < 6; n++) {
    const c = (a + b) / 2;
    if (lowest(c) < 0.002) a = c;
    else b = c;
  }
  bone.rotation.x = -shape[1] - b;
}
