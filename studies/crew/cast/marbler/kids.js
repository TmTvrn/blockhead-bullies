// The little ones on his slide. One round: on the hand, up, slide, jump, run round to the front, wait.
import * as T from 'three';
import { ease, hop } from '../../../../game/src/core/math.js';
import { brow, long } from './balls.js';
import { BALL, KIDS } from './model.js';
import { mod } from './numbers.js';
import { TOTAL } from './times.js';
const { PI, abs, atan2, min, sin, sqrt } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  WALKWAY = new T.CatmullRomCurve3([
    V(2.55, 0, -2.9),
    V(2.72, 0, -1.5),
    V(2.78, 0, 1.4),
    V(1.8, 0, 3.5),
    V(-1.0, 0, 3.9),
    V(-2.35, 0, 3.2),
  ]),
  FROM = WALKWAY.getPoint(0),
  TO = WALKWAY.getPoint(1);
// Only for the length of one call. `kid`: where one is, which way it looks, how far it leans, how squashed it is.
const kid = { at: V(), yaw: 0, lean: 0, sq: 1 },
  a = V(),
  b = V(),
  e = new T.Euler(),
  q = new T.Quaternion(),
  size = V(),
  M = new T.Matrix4();
const onPalm = ({ arm }, o) => o.set(0, 0.8, -0.28).applyQuaternion(arm.q).add(arm.at);

// Seconds of its round at which it is up, down, and on the floor.
const UP = 0.95,
  DOWN = 2.5,
  LANDED = 2.95;
function place(him, s) {
  const { at } = kid;
  kid.sq = 1;
  kid.lean = 0;
  if (s < 0.2) {
    at.lerpVectors(TO, onPalm(him, a), s / 0.2);
    at.y += 0.5 * hop(s / 0.2);
    kid.yaw = PI * 0.8;
  } else if (s < UP) {
    onPalm(him, at);
    kid.yaw = 0.2;
    kid.sq = 1 + 0.04 * sin(s * 30);
  } else if (s < DOWN) slide(him, s);
  else if (s < LANDED) {
    const k = (s - DOWN) / 0.45;
    brow(him, long, a);
    a.y -= BALL;
    at.lerpVectors(a, FROM, k);
    at.y = a.y * (1 - k * k) + 0.9 * hop(k);
    kid.yaw = PI / 2;
    kid.lean = -0.2;
    kid.sq = 1.08;
  } else runRound((s - LANDED) / (TOTAL.helps - LANDED));
}
function slide(him, s) {
  const { at } = kid,
    k = (s - UP) / 1.55,
    d = 1.95 + (long - 1.95) * (0.35 * k + 0.65 * k * k);
  brow(him, d, at);
  at.y -= BALL;
  brow(him, min(long, d + 0.15), a);
  brow(him, d - 0.15, b);
  a.sub(b);
  kid.yaw = atan2(a.x, a.z);
  kid.lean = -0.32;
  const l = 1 - ease((s - UP) / 0.13);
  if (l > 0) {
    at.lerp(onPalm(him, b), l);
    at.y += 0.15 * hop(l);
  }
}
function runRound(k) {
  const { at } = kid,
    h = abs(sin(k * PI * 9));
  WALKWAY.getPoint(min(1, k * 1.08), at);
  WALKWAY.getPoint(min(1, k * 1.08 + 0.02), a);
  kid.yaw = k < 0.92 ? atan2(a.x - at.x, a.z - at.z) : PI * 0.8;
  at.y = 0.32 * h * (k < 0.92 ? 1 : 0.4);
  kid.sq = k < 0.05 ? 0.7 : 0.86 + 0.2 * h;
}
export function placeKids(him) {
  const { P, me } = him,
    all = me.kids;
  all.visible = P.kids >= 0;
  if (!all.visible) return;
  for (let i = 0; i < KIDS; i++) {
    place(him, mod(P.kids + (i * TOTAL.helps) / KIDS, TOTAL.helps));
    const wide = 1.14 / sqrt(kid.sq);
    q.setFromEuler(e.set(kid.lean, kid.yaw, 0, 'YXZ'));
    all.setMatrixAt(i, M.compose(kid.at, q, size.set(wide, 1.14 * kid.sq, wide)));
  }
  all.instanceMatrix.needsUpdate = true;
}
