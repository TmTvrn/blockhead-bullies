// What hangs on him: arms and wheels, and for each side the way of the chain (a strand, see chain.js), the tray at its end, the crystal on it and the brass hook.
import * as T from 'three';
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { lowPoint } from '../../kit/hull.js';
import { HEAP, turnOf, wrapOf } from './chain.js';
import { DROP, HANG, PIN, R, WAIST, WHEEL } from './model.js';
import { SPOT, TAU } from './numbers.js';
import { HALF, hooked } from './pose.js';
import { Q, V, thrown } from './tools.js';
const { PI, atan2, cos, exp, max, min, round, sin, sqrt } = Math;

const PIVOT = 1.67, // the bail's pin above the sole of a tray
  DOWN_FROM = HANG + (PI / 2) * R, // the chain from the top of a wheel to a level tray
  UP = V(0, 1, 0),
  FRONT = V(0, 0, 1);

export const makeStrand = () => ({
  top: V(), // where the chain leaves the wheel
  dir: V(), // and which way it goes
  out: V(), // away from him
  eye: V(), // the eye of the hook
  to: null, // the same, or null when nothing holds the end
  long: 1, // the free length
  wrap: 1, // how much of it lies on the wheel
  whip: 0,
  free: false, // the end may lie down on the heap
  down: false, // the tray is on the floor
});

// Only for the length of one hangUp(): the block's axes over the floor, and what a strand works out for its tray.
const back = Q(),
  X = V(),
  FWD = V(),
  OUT = V(),
  plumb = V(), // the way down before it swings forwards
  pos = V(),
  turn = Q(),
  flat = Q(),
  q = Q(),
  v = V(),
  w = V(),
  Z = V(),
  e = new T.Euler(0, 0, 0, 'YXZ'),
  M = new T.Matrix4();

function hangArm({ P, J }, i, block, turning) {
  const n = HALF[i],
    g = sides[i],
    arm = J[n.arm],
    wheel = J[n.wheel];
  arm.position.set(g * (PIN[0] - 0.28 * P[n.in]), PIN[1] - WAIST, PIN[2]).applyMatrix4(block);
  arm.quaternion
    .copy(J.body.quaternion)
    .multiply(q.setFromAxisAngle(FRONT, g * (0.08 + 0.3 * P.low) * P[n.in]))
    .multiply(q.setFromAxisAngle(UP, -g * PI * P[n.fold]));
  wheel.position
    .set(g * (WHEEL[0] - PIN[0]), 0, WHEEL[2] - PIN[2])
    .applyQuaternion(arm.quaternion)
    .add(arm.position);
  wheel.quaternion
    .copy(arm.quaternion)
    .multiply(q.setFromAxisAngle(FRONT, (P.S.bare ? 0 : turnOf(g, turning)) + P[n.wr]));
}
// Down the chain: an angle outwards (a), an angle forwards (f).
function aimStrand(him, i, block, turning, a, f) {
  const { P, J, springs } = him,
    n = HALF[i],
    g = sides[i],
    o = him.strands[i],
    off = P.S[n.off],
    whirl = i === 0 && P.S.whirl;
  OUT.copy(X).multiplyScalar(g);
  plumb.copy(OUT).multiplyScalar(sin(a)).addScaledVector(UP, -cos(a));
  o.dir.copy(plumb).multiplyScalar(cos(f)).addScaledVector(FWD, sin(f)).normalize();
  if (off && P.S.off1 && i === 0 && P.d < -0.6) {
    // runs off to its heap
    const wheel = J[n.wheel].position,
      k = ease((-0.6 - P.d) / 2);
    o.dir.set((HEAP[0] - (wheel.x + g * R)) * k, -wheel.y, (HEAP[1] - wheel.z) * k).normalize();
  }
  v.copy(o.dir).applyQuaternion(back);
  let around = atan2(g * v.x, -v.y);
  around += TAU * round((a - around) / TAU);
  if (whirl || off) around = ((((around + PI / 2) % TAU) + TAU) % TAU) - PI / 2;
  o.wrap = wrapOf(around, whirl);
  const at = PI / 2 - o.wrap / R;
  o.top.set(g * (WHEEL[0] + R * cos(at)), WHEEL[1] + R * sin(at) - WAIST, WHEEL[2]).applyMatrix4(block);
  o.long = DOWN_FROM + g * turning - o.wrap;
  o.free = off;
  o.whip = P[n.whip] + (off || hooked(him, i) ? 0 : max(-0.8, min(0.8, 0.22 * springs[n.a].v)));
  o.out.copy(OUT).addScaledVector(FWD, 0.2).normalize();
}
// The right tray leaves from where it hung when the clip began (`hung`, see acting.js) and falls; if it lay on the floor already it is only knocked aside.
const jumps = ({ hung }) => (hung.p.y < 0.4 ? 9 : 0);
export const lands = (him) => (jumps(him) + sqrt(jumps(him) ** 2 + 124 * max(0, him.hung.p.y))) / 62;
function fallRight(him) {
  const { hung, corners, P } = him,
    t = max(0, P.S.drop0),
    [h, k] = thrown(t, hung.p.y, jumps(him)),
    after = t - lands(him),
    tilt = after > 0 ? 0.2 * sin(after * 21) * exp(-after * 7) : 0;
  turn
    .copy(hung.q)
    .slerp(flat.setFromAxisAngle(UP, 0), ease(t / max(0.12, lands(him))))
    .multiply(q.setFromAxisAngle(FRONT, tilt));
  pos.set(mix(hung.p.x, SPOT[0][0], k), h - lowPoint(corners.trayR, turn), mix(hung.p.z, SPOT[0][1], k));
}
// Hangs in line with its chain, or stands on the floor. Leaves its place in `pos` and `turn`.
function hangTray(him, i, yaw, a, f) {
  const { P, J } = him,
    n = HALF[i],
    g = sides[i],
    o = him.strands[i],
    tray = J[n.tray],
    points = him.corners[n.tray],
    held = P[n.hold];
  v.copy(plumb).negate();
  w.copy(OUT)
    .multiplyScalar(g * cos(a))
    .addScaledVector(UP, g * sin(a));
  turn.setFromRotationMatrix(M.makeBasis(w, v, Z.crossVectors(w, v)));
  turn.premultiply(q.setFromAxisAngle(w, -f)); // lean forward about its own cross axis
  pos.copy(o.top).addScaledVector(o.dir, max(0, o.long - P[n.up]) + DROP);
  flat.setFromAxisAngle(UP, mix(yaw, P[n.hw], held));
  if (held > 0) {
    pos.lerp(v.set(P[n.hx], 0, P[n.hz]), held);
    turn.slerp(flat, held);
  }
  if (P.S[n.off] && i === 1 && P.S.drop1 !== undefined) {
    const t = P.S.drop1;
    v.copy(o.top).addScaledVector(o.dir, DOWN_FROM - 0.55 - o.wrap + DROP);
    pos.lerpVectors(v, pos, ease(t / 0.25));
    pos.y = max(0, v.y - 34 * t * t);
  }
  if (i === 0 && P.S.drop0 !== undefined) fallRight(him);
  let low = pos.y + lowPoint(points, turn);
  o.down = low < 0.004;
  if (low < 0) {
    turn.slerp(flat, min(1, -low / 0.22));
    low = pos.y + lowPoint(points, turn);
    if (low < 0) pos.y -= low;
  }
  tray.position.copy(pos);
  tray.quaternion.copy(turn);
  tray.updateMatrix();
}
function putGem({ P, J, springs }, i) {
  const n = HALF[i],
    gem = J[n.gem],
    high = max(0, P[n.g] + springs[n.g].x);
  gem.position
    .set(0, 0.3 + min(high, 0.62), 0)
    .applyQuaternion(turn)
    .add(pos);
  gem.quaternion
    .copy(turn)
    .multiply(q.setFromEuler(e.set(0.12 * high * sin(high * 9), P[n.q] + 0.3 * high, 0.25 * high * sin(high * 7 + i))));
  gem.visible = !P.S.bareGems;
}
// The hook leans over when its chain is slack. Once it is off it only goes along; what flies is done in burst.js.
function putHook(him, i) {
  const { P, J, hung } = him,
    n = HALF[i],
    o = him.strands[i],
    hook = J[n.hook];
  o.to = null;
  if (hooked(him, i) && !P.S[n.off]) {
    o.eye.set(0, DROP, 0).applyQuaternion(turn).add(pos);
    const slack = max(0, o.long - o.eye.distanceTo(o.top)),
      lean = min(1.15, max(0, slack - 0.12) * 1.1);
    hook.quaternion.copy(turn).multiply(q.setFromAxisAngle(FRONT, -sides[i] * lean));
    hook.position.set(0, PIVOT, 0).applyQuaternion(turn).add(pos);
    o.eye
      .set(0, DROP - PIVOT, 0)
      .applyQuaternion(hook.quaternion)
      .add(hook.position);
    hook.position.copy(o.eye);
    o.to = o.eye;
    return;
  }
  const still = i === 0 && P.S.drop0 !== undefined,
    way = still ? hung.q : turn;
  hook.quaternion.copy(way);
  hook.position
    .set(0, DROP, 0)
    .applyQuaternion(way)
    .add(still ? hung.p : pos);
}
// `block`: the matrix of the red block; `turning`: how far the chain really is.
export function hangUp(him, block, turning) {
  const { P, J, springs } = him;
  back.copy(J.body.quaternion).invert();
  X.set(1, 0, 0).applyQuaternion(J.body.quaternion);
  X.y = 0;
  X.normalize();
  FWD.crossVectors(X, UP);
  const yaw = atan2(FWD.x, FWD.z);
  for (const i of [0, 1]) {
    const n = HALF[i],
      a = P[n.a] + springs[n.a].x,
      f = P[n.f] + springs[n.f].x;
    hangArm(him, i, block, turning);
    aimStrand(him, i, block, turning, a, f);
    hangTray(him, i, yaw, a, f);
    putGem(him, i);
    putHook(him, i);
  }
}
