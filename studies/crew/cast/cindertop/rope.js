// The rope of the little one, and the little one that feeds it.
import * as T from 'three';
import { PI, abs, beat, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { matrixIn } from '../../kit/joints.js';
import { lowOf } from './hulls.js';
import { CORD, KID_SIZE, ROPE, STEP } from './model.js';
import { HEAP, KA, KID, LAID, Q, TAU, V } from './numbers.js';
import { TUG } from './times.js';
const { acos, atan2, exp, hypot } = Math;

// Only for the length of one call.
const q = Q(),
  M = new T.Matrix4();

const REACHES = 34;
// One rope, ROPE pieces long. What is wound up lies on the skirt, then it goes straight to two small hands, over a shoulder and down to the heap: whatever comes out of the heap goes on the skirt.
const a0 = V();
const a1 = V();
const a2 = V();
const a3 = V();
const a4 = V();
const a2w = V();
const hands = V(0, 0.36, 0.72).multiplyScalar(KID_SIZE);
const B5 = new T.Matrix4();
const heapAt = (k, o) => {
  const u = 1 - k / ROPE,
    a = u * TAU * 8.3,
    r = 0.42 + 0.5 * abs(sin(u * 9.2 + 0.4)) + 0.13 * sin(a * 0.7);
  return o.set(
    HEAP.x + cos(a) * r * 1.15 + 0.1 * sin(a * 2.3),
    CORD + 0.62 * u * (1.25 - r) + 0.06 * sin(a * 1.7) ** 2,
    HEAP.z + sin(a) * r,
  );
};
// On the skirt, in the space of his body: piece k, when `laid` pieces are on it. `loose` = the coil springs open and comes off.
const onSkirt = ({ P, G }, k, laid, f, loose, o) => {
  const a = f + (laid - k) * STEP,
    b = a - P.spin - G.spin.x,
    side = (((b / (PI / 6) + 0.5) % 1) + 1) % 1,
    r = mix(LAID / cos((side - 0.5) * (PI / 6)), 3.05, loose);
  return o.set(sin(a) * r, -0.17 + (0.37 * k) / ROPE, cos(a) * r);
};
const hopTo = (u, a, b, h) => h * hop(clamp01((u - a) / (b - a)));
// How high the rope lifts the little one when it catches.
const liftAt = (u) => beat(u, 2.72, 2.92, 3.55, 3.98);
// The little one: feeds the rope hand over hand, hangs on it when it catches, hops with joy, fetches the ring and drags it home.
function kidWorks(him, u) {
  const { P, J } = him,
    kid = J.kid,
    { calm } = P,
    lift = liftAt(u),
    near = ease((u - 7.35) / 0.55) * (1 - ease((u - 8.32) / 0.3)),
    away = ease((u - 8.32) / 0.3) * (1 - ease((u - 9.5) / 0.45)),
    tug = beat(u, TUG - 0.12, TUG + 0.02, TUG + 0.2, TUG + 0.42),
    pull = u < 7.2 && !(u > 2.7 && u < 4.2) ? 1 : 0,
    throwing = beat(u, 9.92, 10.02, 10.06, 10.2);
  kid.position.copy(KID).multiplyScalar(1 - 0.09 * lift + 0.05 * near);
  kid.position.x += (-0.15 - 0.3 * tug) * away;
  kid.position.z += (1.75 + 0.55 * tug) * away;
  kid.position.y =
    1.15 * lift +
    0.07 * abs(sin(P.laid * 0.24)) * pull +
    hopTo(u, 7.35, 7.52, 0.5) +
    hopTo(u, 7.55, 7.72, 0.5) +
    hopTo(u, 7.75, 7.92, 0.4) +
    hopTo(u, 8.3, 8.46, 0.35) +
    hopTo(u, 9.12, 9.3, 0.4) +
    hopTo(u, 9.5, 9.7, 0.35) +
    hopTo(u, 9.72, 9.92, 0.3);
  const home = atan2(-kid.position.x, -kid.position.z),
    sway = lift * sin((u - 2.8) * 11) * exp(-(u - 2.8) * 1.4);
  kid.rotation.set(
    -0.1 * pull - 0.5 * lift + 0.25 * near - 0.62 * tug - 0.35 * throwing + 0.25 * beat(u, 9.2, 9.3, 9.4, 9.5),
    home - 0.85 * (1 - near) + 0.12 * sin(P.laid * 0.12) * pull,
    0.07 * sin(P.laid * 0.24) * pull + 0.35 * sway * calm,
    'YXZ',
  );
  const reach = 0.13 * sin(P.laid * 0.24) * pull;
  J.kidL.position.set(0, 0.1 * max(0, cos(P.laid * 0.24)) * pull + 0.5 * throwing, reach);
  J.kidR.position.set(0, 0.1 * max(0, -cos(P.laid * 0.24)) * pull + 0.5 * throwing, -reach);
  q.copy(kid.quaternion);
  const l = lowOf(him, 'kid', q) - 0.06;
  if (kid.position.y + l < 0) kid.position.y = -l;
  kid.updateMatrix();
}
// How the rope lies now, only for the length of one string(): `u` time, `laid` pieces on the skirt, `f` the angle where it runs in, l1..l4 the straight stretches between a0, a1, a3, a4 and a2.
const now = {
  u: 0,
  laid: 0,
  f: 0,
  taut: 0,
  l1: 0,
  l2: 0,
  l3: 0,
  l4: 0,
  all: 0,
  sag: 0,
  knotted: 0,
  pop: 0,
  slack: 0,
  again: 0,
  grip: 0,
};
function stretch({ P, J }, u) {
  a1.copy(hands).applyMatrix4(J.kid.matrix);
  const px = a1.x - J.body.position.x,
    pz = a1.z - J.body.position.z;
  now.u = u;
  now.f = atan2(px, pz) + acos(min(1, LAID / hypot(px, pz))); // the tangent from his hands to the skirt
  now.laid = u > 9.9 ? 0 : P.laid;
  now.taut = liftAt(u);
  now.again = clamp01((u - 9.95) / 0.3);
  now.grip = beat(u, 8.4, 8.5, TUG + 0.42, TUG + 0.55);
  now.slack = 0.16 * ease((u - 7.76) / 0.07) + 0.2 * ease((u - 7.9) / 0.07);
  now.knotted = beat(u, 2.75, 2.85, 3.55, 3.62);
  now.pop = hop(clamp01((u - 3.6) / 0.24));
}
// From the skirt to his hands, over a shoulder and down to the heap.
function between(him) {
  const { J } = him,
    { laid, f, taut, knotted } = now;
  onSkirt(him, laid, laid, f, 0, a0).applyMatrix4(B5);
  heapAt(min(ROPE, laid + REACHES), a2);
  a2.y += 0.5 * knotted;
  a3.set(0.62, 0.62, 0.05).multiplyScalar(KID_SIZE).applyMatrix4(J.kid.matrix);
  a4.set(0.3, 0.5, -0.62).multiplyScalar(KID_SIZE).applyMatrix4(J.kid.matrix);
  now.l1 = a0.distanceTo(a1);
  now.l2 = a1.distanceTo(a3);
  now.l3 = a3.distanceTo(a4);
  now.l4 = a4.distanceTo(a2);
  now.all = now.l1 + now.l2 + now.l3 + now.l4;
  now.sag = 0.4 * (1 - taut) * clamp01((ROPE - laid) / 30);
}
function inAir(k, o) {
  const { all, l1, l2, l3, l4, sag, taut } = now;
  let s = clamp01(k / REACHES) * all;
  if (s < l1) {
    const h = s / l1;
    o.lerpVectors(a0, a1, h);
    o.y -= sag * 4 * h * (1 - h);
  } else if ((s -= l1) < l2) {
    const h = s / l2;
    o.lerpVectors(a1, a3, h);
    o.y += 0.1 * sin(PI * h);
  } else if ((s -= l2) < l3) {
    o.lerpVectors(a3, a4, s / l3);
  } else {
    const h = min(1, (s - l3) / l4);
    o.lerpVectors(a4, a2, h);
    o.y -= 0.9 * (1 - 0.8 * taut) * h * (1 - h);
  }
  o.y = max(CORD, o.y);
  return o;
}
// Three ways a piece k of the rope can lie.
function wound(him, k, o) {
  const { laid, f, knotted, pop } = now,
    d = k - laid;
  if (d <= 0) onSkirt(him, k, laid, f, 0, o).applyMatrix4(B5);
  else if (d < REACHES) inAir(d, o);
  else {
    heapAt(k, o);
    o.y += (0.5 * knotted + 0.7 * pop) * max(0, 1 - (d - REACHES) / 40);
  }
}
// He shakes it loose, the low side goes first. It lies round him until the little one leans into it: that side stretches, the rest comes after, and it is a heap again.
function shaken(him, k, o) {
  const { u, laid, f, slack, grip } = now,
    rk = k / ROPE,
    lie = CORD + 2.57 * CORD * rk,
    side = 0.5 - 0.5 * cos(f + (laid - k) * STEP - KA),
    off = clamp01((u - 7.98 - 0.13 * side) / 0.19);
  onSkirt(him, k, laid, f, max(slack, ease(off / 0.4)), o);
  const bx = o.x,
    bz = o.z;
  o.y += 0.12 * slack * (1 - off) * (1 + sin(u * 48 + k * 0.05));
  o.applyMatrix4(B5);
  o.y = max(lie, mix(o.y, lie, off * off));
  const flat = ease((off - 0.5) / 0.5);
  if (flat > 0) {
    o.x = mix(o.x, bx, flat);
    o.z = mix(o.z, bz, flat);
    o.y = mix(o.y, lie, flat);
  }
  if (u > 8.36) {
    const d = ROPE - k,
      m = clamp01((u - TUG - 0.2 * side - 0.1 * (1 - rk)) / 0.27),
      e = m * m * (3 - 2 * m);
    heapAt(k, a2w);
    o.lerp(a2w, e);
    o.y += 0.45 * sin(PI * e) * (0.4 + 0.6 * rk);
    if (d < 26 && grip > 0) o.lerp(a1, grip * (1 - ease(d / 26)));
    o.y = max(CORD, o.y);
  }
}
function thrownOver(k, o) {
  heapAt(k, o);
  if (k < REACHES) {
    const m = ease(clamp01(now.again * 1.4 - 0.4 * (1 - k / REACHES) * 0.5));
    inAir(k, a2w);
    o.lerp(a2w, m);
    o.y += 1.1 * sin(PI * m) * (1 - k / REACHES);
  }
}
export function string(him) {
  const { P, J, me } = him,
    u = P.hu;
  kidWorks(him, u);
  matrixIn(J.all, J.skirt, B5).multiply(M.makeRotationY(-him.skirtTurn));
  stretch(him, u);
  between(him);
  me.rope.cord.set((_, o, k) => {
    if (u < 7.7 || now.again >= 1) wound(him, k, o);
    else if (u < 9.95) shaken(him, k, o);
    else thrownOver(k, o);
  });
}
