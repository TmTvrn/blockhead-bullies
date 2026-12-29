// The two little ones he shares with, one below each tray, and where the three fruits are (clips-helps.js).
import * as T from 'three';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop as arc } from '../../../../game/src/core/math.js';
import { blend } from '../../kit/little.js';
import { HALF } from './pose.js';
import { EAT, LAND, NEW, ROLL, TAKE, TOSS, TOTAL } from './times.js';
import { V } from './tools.js';
const { abs, floor, max, sin } = Math;

const SIZE = 1.7,
  ROUND = 1.35; // how big a fruit is

// ---- the little ones: 0 below his right tray, which has too little, 1 below his left
const PLACE = [
  { x: -2.95, z: 3.35, yaw: 0.25, size: SIZE },
  { x: 2.35, z: 3.45, yaw: 0.1, size: SIZE },
];
const SAD = { mood: 'open', look: [-0.6, 1], mouth: -1, arms: [0.2, 0.3, 0.2, 0.3], sq: 0.1 },
  PLEADS = { ...SAD, mood: 'wide', arms: [2.3, 0.6, 2.3, 0.6], sq: -0.05 },
  RICH = { mood: 'squeezed', look: [0.6, 0], mouth: 1, arms: [1.2, 0.5, 1.2, 0.5], sq: 0 },
  HOPES = { mood: 'wide', look: [0, 1], mouth: 0.5, arms: [0.8, 0.8, 0.8, 0.8], sq: 0 },
  GLAD = { mood: 'squeezed', look: [0, 0.5], mouth: 1, arms: [2.6, 0, 2.6, 0], sq: 0 },
  EATS = { mood: 'squeezed', look: [0, 0], mouth: 0.8, arms: [0.3, 1.75, 0.3, 1.75], sq: 0 },
  POINTS = { mood: 'open', look: [0, 1], mouth: 0.7, arms: [0.3, 0, 0.3, 0], sq: 0 };
// That one, up there on your head: the arm on his side goes up.
const inwards = (i) =>
  i
    ? { ...POINTS, arms: [0.3, 0, 2.35, 0.2], look: [-0.7, 1] }
    : { ...POINTS, arms: [2.35, 0.2, 0.3, 0], look: [0.7, 1] };
const FEELS = [0, 1].map((i) => [
  [0, i ? RICH : PLEADS],
  [0.45, i ? RICH : SAD],
  [0.8, i ? RICH : SAD],
  [1.1, i ? PLEADS : RICH],
  [1.45, i ? PLEADS : RICH],
  [1.75, i ? RICH : PLEADS],
  [TOSS - 0.05, i ? RICH : PLEADS],
  [TOSS + 0.1, HOPES],
  [LAND, HOPES],
  [LAND + 0.12, GLAD],
  [TAKE - 0.1, GLAD],
  [TAKE + 0.1, { ...GLAD, arms: [2.9, 0.4, 2.9, 0.4] }],
  [EAT[0], EATS],
  [EAT[1], EATS],
  [NEW - 0.1, { ...POINTS, arms: [0.5, -0.9, 0.5, -0.9] }],
  [NEW + 0.05, GLAD],
  [NEW + 0.28, inwards(i)],
  [ROLL[1], inwards(i)],
  [ROLL[1] + 0.2, i ? RICH : HOPES],
  [TOTAL.helps, i ? RICH : PLEADS],
]);
function feels(list, u) {
  let i = 0;
  while (i < list.length - 2 && u >= list[i + 1][0]) i++;
  const [a, A] = list[i],
    [b, B] = list[i + 1];
  return blend(A, B, ease((u - a) / (b - a)));
}
const leap = (u, from, long) => (u > from && u < from + long ? arc((u - from) / long) : 0);
function littleOne(i, u) {
  const o = { ...PLACE[i], ...feels(FEELS[i], u) },
    late = 0.07 * i;
  o.y =
    1.5 * leap(u, TAKE - 0.2 + late, 0.42) +
    0.5 * leap(u, LAND + 0.05 + late, 0.26) +
    0.8 * leap(u, NEW - 0.12 + late, 0.34);
  if (u > EAT[0] && u < EAT[1]) {
    // Three big bites.
    const bite = abs(sin(((u - EAT[0]) * 3 * Math.PI) / (EAT[1] - EAT[0])));
    o.sq = 0.14 * bite;
    o.mouth = 1 - bite;
    o.rx = 0.1 * bite;
  }
  const calls = beat(u, NEW + 0.28, NEW + 0.36, ROLL[0], ROLL[0] + 0.1);
  o.y += 0.18 * calls * abs(sin(u * 14 + i));
  // The one with too little stretches for it.
  if (!i) o.y += 0.22 * abs(sin(u * 11)) * beat(u, 0.02, 0.1, 0.3, 0.42);
  return o;
}

// ---- the fruit: 0 belongs to the right one, 1 to the left one, 2 is the odd one
const ON = [V(0.05, 0.62, 0.12), V(-0.4, 0.62, 0.05), V(0.42, 0.62, 0.14)], // on the tray
  CROWN = V(0.1, 3.3, 0.55), // on his head
  EDGE = V(1.25, 3.25, 1.15), // and where it rolls off
  a = V(),
  b = V(),
  c = V(),
  up = V(0, 1, 0),
  slot = new T.Object3D(); // only for the length of one call
const onTray = ({ J }, i, n, out) => out.copy(ON[n]).applyMatrix4(J[HALF[i].tray].matrix),
  // It rolls a little to whatever side he tips.
  onHead = ({ J: { body }, P }, at, out) => {
    out.copy(at);
    out.x -= 1.6 * P.rz;
    return out.applyQuaternion(body.quaternion).add(body.position);
  };
// In front of its mouth, over its head, behind its back.
function byKid(o, high, ahead, out) {
  return out
    .set(0, high * SIZE * (1 - o.sq), ahead * SIZE)
    .applyAxisAngle(up, o.yaw)
    .add(c.set(o.x, o.y, o.z));
}
const way = (from, to, k, high, out) => {
  out.lerpVectors(from, to, k);
  out.y += high * arc(clamp01(k));
};
// Out of the tray, before the mouth, three bites and gone; a new one from behind the back, up onto the tray.
function share(him, i, u, kid, out) {
  onTray(him, i, i, a);
  if (u < TAKE || u > NEW + 0.3) {
    out.copy(a);
    return 1;
  }
  if (u < NEW - 0.1) {
    byKid(kid, 0.3, 0.42, b);
    way(a, b, ease((u - TAKE) / 0.2), 0.2, out);
    return 1 - floor(3 * clamp01((u - EAT[0]) / (EAT[1] - EAT[0]))) / 3;
  }
  byKid(kid, 0.6, -0.4, b);
  way(b, a, clamp01((u - NEW + 0.02) / 0.3), 1.1, out);
  return ease((u - NEW + 0.1) / 0.1);
}
function odd(him, u, out) {
  onTray(him, 1, 2, a);
  onHead(him, CROWN, b);
  if (u < TOSS || u >= ROLL[1]) out.copy(a);
  else if (u < LAND) way(a, b, (u - TOSS) / (LAND - TOSS), 3.2, out);
  else if (u < ROLL[0]) out.copy(b).setY(b.y + 0.35 * leap(u, LAND, 0.2));
  else {
    // Slowly to the edge, then down.
    const k = (u - ROLL[0]) / (ROLL[1] - ROLL[0]);
    onHead(him, EDGE, c);
    if (k < 0.5) out.lerpVectors(b, c, 4 * k * k);
    else way(c, a, 2 * k - 1, 0.7, out);
  }
  return 1;
}
// How far the odd one has turned: head over heels in the air, and rolling off his head.
const TURNS = (u) => 4 * Math.PI * (ease((u - TOSS) / (LAND - TOSS)) + ease((u - ROLL[0]) / (ROLL[1] - ROLL[0])));
function putFruit(him, u, kids) {
  const { fruit } = him.me.guests;
  for (let n = 0; n < 3; n++) {
    const at = slot.position,
      size = n < 2 ? share(him, n, u, kids[n], at) : odd(him, u, at);
    slot.scale.setScalar(max(1e-4, size * ROUND));
    slot.rotation.set(0.25 * n, n * 2, n < 2 ? 0.2 - 0.3 * n : -TURNS(u));
    slot.updateMatrix();
    fruit.setMatrixAt(n, slot.matrix);
  }
  fruit.instanceMatrix.needsUpdate = true;
}
export function helping(him) {
  const { P, me, lone, none } = him,
    { kids, fruit } = me.guests,
    u = P.S.helps,
    here = u !== undefined;
  fruit.visible = here && !lone && !none;
  if (!here) {
    kids.visible = false;
    return;
  }
  const two = [0, 1].map((i) => littleOne(i, u));
  kids.show(...two);
  if (fruit.visible) putFruit(him, u, two);
}
