// The garden while he helps: where the roots, the basket and the two little ones are, `u` seconds into the round. All of it follows from the time and from where his head is, so any moment can be asked for alone.
import * as T from 'three';
import { clamp01, ease, hop as arc, mix } from '../../../../game/src/core/math.js';
import { blend, hop, look } from '../../kit/little.js';
import { CAUGHT, NOD, TURN } from './clips-helps.js';
import { BASKET, BEDZ, BIG, LONG, ROW } from './garden.js';
import { HEAD, MID } from './model.js';
import { cue } from './pose.js';
import { D, KNOCK, PATS } from './times.js';
const { PI, abs, max, min, sin } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z);

const SIZE = 1.5,
  ALL = D.helps,
  GROUND = 0.2, // so high the soil lies round a root
  IN = [1.42, 2.62], // when the first lies in the basket and the second on the head
  BITES = [5.0, 5.3, 5.6],
  A = V(-5.25, 0, 3.2),
  B = V(4.2, 0, 3.45);
// Only for the length of one call.
const p = V(0, 0, 0),
  q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  s = V(1, 1, 1),
  at = V(0, 0, 0),
  M = new T.Matrix4(),
  X = V(1, 0, 0),
  Y = V(0, 1, 0),
  Z = V(0, 0, 1),
  onHead = V(0, 0, 0),
  headQ = new T.Quaternion();

// Everything that is not tied down hops when he knocks.
const jump = (u, high, late = 0) =>
  high * (arc(clamp01((u - KNOCK - late) / 0.44)) + 0.16 * arc(clamp01((u - KNOCK - late - 0.44) / 0.2)));

// ---- the roots
// Root i: tip at p, turned by q, so big, so much of it left. `show` writes both meshes.
function show({ roots, tops }, i, size, left = 1, green = size) {
  // What is still in the soil is not drawn below it.
  const tall = min(left, max(0.02, (p.y + LONG * size) / (LONG * size)));
  at.copy(p);
  if (p.y < 0) at.y = 0.004;
  roots.setMatrixAt(i, M.compose(at, q, s.set(size, size * tall, size)));
  at.copy(p).add(s.set(0, (LONG - 0.06) * size * left, 0).applyQuaternion(q));
  at.y = max(at.y, 0.03);
  tops.setMatrixAt(i, M.compose(at, q, s.setScalar(max(1e-3, green))));
}
// In the bed: only the shoulder looks out. New ones come up at the end of the round.
function planted(i, u, pat) {
  const size = BIG[i],
    k = u > pat ? ease((u - ALL + 0.95 - 0.12 * i) / 0.3) : 1,
    wag = 0.1 * (u < pat ? sin((u - i) * 5) : k * sin((u - ALL - i) * 5)); // the new one wags on into the next round
  p.set(ROW[i], GROUND - LONG * size * 0.86 - (1 - k) * 0.35 * size, BEDZ);
  q.setFromAxisAngle(Z, wag);
  return size * k;
}
// From one place to another in a high bow, over itself once.
function flies(from, to, k, high, turns, late = 1) {
  p.lerpVectors(from, to, k);
  p.x = mix(from.x, to.x, k ** late);
  p.z = mix(from.z, to.z, k ** late);
  p.y += high * arc(k);
  q.setFromAxisAngle(Z, turns * 2 * PI * k);
}
const START = ROW.map((x, i) => V(x, GROUND - LONG * BIG[i] * 0.86, BEDZ)),
  LAND = V(BASKET[0], 0.25, BASKET[1]),
  HAT = V(0, 0, 0);

function first(g, u) {
  const k = (u - PATS[0]) / (IN[0] - PATS[0]);
  if (k < 0 || u > ALL - 1) return show(g, 0, 1, 1, planted(0, u, PATS[0]));
  if (k < 1) flies(START[0], LAND, k, 3.1, 1);
  else {
    // It settles in the basket, and after the knock it lies at the bottom.
    p.copy(LAND);
    p.y += jump(u, 0.75) + 0.16 * arc(clamp01((u - IN[0]) / 0.2));
    q.setFromAxisAngle(Z, 0.22);
  }
  const deep = 1 - 0.99 * ease((u - KNOCK - 0.1) / 0.3);
  show(g, 0, deep);
}
function second(g, u, b) {
  const k = (u - PATS[1]) / (IN[1] - PATS[1]);
  if (k < 0 || u > ALL - 0.85) return show(g, 1, 1, 1, planted(1, u, PATS[1]));
  const top = 0.86 * SIZE * (1 - (b.sq ?? 0));
  HAT.set(B.x, b.y + top, B.z);
  if (k < 1) flies(START[1], HAT, k, 2.6, -1);
  else {
    // A hat; then down to the mouth, and three bites.
    const eat = ease((u - KNOCK - 0.25) / 0.25),
      n = BITES.filter((t) => u > t).length;
    p.copy(HAT);
    if (eat > 0) p.lerp(at.set(B.x - 0.25, b.y + 0.62 * SIZE, B.z + 0.72), eat);
    q.setFromAxisAngle(Z, 0.12 * sin(u * 14) * max(0, 1 - (u - IN[1]) * 1.5)).multiply(
      q2.setFromAxisAngle(X, -1.9 * eat),
    );
    return show(g, 1, n > 2 ? 0.001 : 0.9, 1 - 0.3 * n);
  }
  show(g, 1, 1);
}
function third(g, u) {
  const size = BIG[2],
    top = CAUGHT - KNOCK;
  if (u < 0.75) {
    // The one of the round before: the little one pushes it down into the basket.
    p.copy(LAND);
    q.setFromAxisAngle(Z, 0.1);
    if (u < 0.6) {
      show(g, 2, max(0.01, size * (1 - ease((u - 0.25) / 0.3))));
      return;
    }
  }
  const k = (u - KNOCK) / top;
  if (k < 0 || (u >= 0.6 && u < KNOCK)) {
    const up = ease((u - 0.6) / 0.3),
      tug = 0.12 * sin(u * 50) * (abs(u - PATS[2] - 0.08) < 0.08 || abs(u - PATS[3] - 0.08) < 0.08 ? 1 : 0);
    planted(2, 1, 9);
    p.y -= (1 - up) * 0.4;
    q.setFromAxisAngle(Z, tug);
    show(g, 2, size, 1, size * up);
    return;
  }
  if (k < 1) flies(START[2], onHead, k, 5.2, 1, 2.2);
  else if (u < NOD + 0.02) {
    p.copy(onHead);
    q.copy(headQ);
  } else flies(onHead, LAND, clamp01((u - NOD - 0.02) / (ALL - NOD - 0.08)), 1.6, 1 + 0.1 / (2 * PI)); // it lies a little askew
  show(g, 2, size);
}

// ---- the little ones
const LOOKS = [
  // until when the one at the basket looks where: at the tuft, up to the root, at him
  [0.7, [0.9, -0.2]],
  [1.4, [0.6, 0.9]],
  [2.6, [0.9, 0.3]],
  [KNOCK, [0.9, 0]],
  [ALL, [0.8, 0.9]],
];
const seen = (u) => LOOKS.find(([to]) => u < to)?.[1] ?? [0, 0];
// Pushes the last one down into the basket, holds it out for the next, is glad.
function atBasket(u) {
  const stand = { x: A.x, y: 0, z: A.z, yaw: 0.75, size: SIZE, look: seen(u), mood: 'open', mouth: 0.5 },
    shove = ease((u - 0.1) / 0.15) * (1 - ease((u - 0.6) / 0.12)),
    glad = (u - IN[0]) / 0.36,
    last = (u - CAUGHT - 0.1) / 0.36;
  let a = blend(stand, { ...stand, rx: 0.3, y: 0.35, arms: [0.5, 1.4, 0.5, 1.4], mood: 'squeezed' }, shove);
  if ((u > 0.8 && u < IN[0]) || u > NOD) a.arms = [2.4, 0.5, 2.4, 0.5];
  if (glad > 0 && glad < 2) a = { ...a, ...hop(glad, 0.6) };
  if (last > 0 && last < 1) a = { ...a, ...hop(last, 0.6) };
  return knocked(a, u, 0.03);
}
// Watches the first one enviously, gets the second on the head, eats it.
function atHead(u) {
  const near = u < IN[0],
    hit = arc(clamp01((u - IN[1]) / 0.2)),
    has = u > IN[1] && u < KNOCK,
    chew = u > BITES[0] ? 0.5 + 0.5 * sin((u - BITES[0]) * 21) : 0,
    glad = (u - ALL + 0.42) / 0.4;
  let b = {
    x: B.x,
    y: 0,
    z: B.z,
    yaw: -0.45,
    size: SIZE,
    sq: 0.3 * hit,
    look: near ? [-0.9, 0.4] : u < IN[1] ? [-0.6, 0.9] : has ? [0, 0.95] : [-0.2, 0.2],
    mood: (u > PATS[1] && u < IN[1]) || (has && u < IN[1] + 0.5) ? 'wide' : u > BITES[0] ? 'squeezed' : 'open',
    mouth: u > KNOCK + 0.5 && u < BITES[2] + 0.3 ? max(0.15, 1 - chew) : 0.7,
    arms: [0.25, 0, 0.25, 0],
  };
  if (u > PATS[1] && u < IN[1]) b.arms = [2.5, 0.3, 2.5, 0.3];
  if (has) b.arms = [1.5 + 0.2 * sin(u * 12), 0, 1.5 - 0.2 * sin(u * 12), 0];
  if (u > KNOCK + 0.4 && u < BITES[2]) b.arms = [0.35, 1.7, 0.35, 1.7];
  if (glad > 0 && glad < 1) b = { ...b, ...hop(glad, 0.5) };
  if (u < 0.7) b = { ...b, ...look(u * 0.5 + 0.5), yaw: -0.45 };
  return knocked(b, u, 0.05);
}
function knocked(k, u, late) {
  const y = jump(u, 0.85, late);
  if (y > 0.02) Object.assign(k, { y: k.y + y, arms: [1.9, 0, 1.9, 0], mood: 'wide', mouth: 1, look: [0, 0.2] });
  return k;
}

export function harvest(him) {
  const { me, J, P } = him,
    g = me.garden,
    on = !!P.props;
  for (const n of ['bed', 'roots', 'tops', 'basket', 'kids']) g[n].visible = on;
  if (!on) return;
  const u = P.round;
  J.garden.rotation.y = TURN;
  // The top of his head, seen from the garden.
  q2.setFromAxisAngle(Y, -TURN);
  headQ.copy(J.head.quaternion).premultiply(q2);
  onHead
    .set(0, HEAD[1] - 0.12, MID)
    .applyQuaternion(J.head.quaternion)
    .add(J.head.position)
    .applyQuaternion(q2);
  const b = atHead(u);
  g.basket.position.set(BASKET[0], jump(u, 0.7), BASKET[1]);
  g.basket.rotation.z = 0.12 * sin((u - KNOCK) * 14) * (u > KNOCK && u < KNOCK + 0.5 ? 1 : 0);
  first(g, u);
  second(g, u, b);
  third(g, u);
  g.roots.instanceMatrix.needsUpdate = g.tops.instanceMatrix.needsUpdate = true;
  g.kids.show(atBasket(u), b);
  hears(P, u);
}
function hears(P, u) {
  [PATS[0], PATS[1], KNOCK].forEach((t, i) => cue(P, 'pop' + i, u > t && u < t + 0.4));
  cue(P, 'plop0', u > IN[0] && u < 2);
  cue(P, 'plop1', u > ALL - 0.06);
  BITES.forEach((t, i) => cue(P, 'bite' + i, u > t && u < t + 0.25));
}
