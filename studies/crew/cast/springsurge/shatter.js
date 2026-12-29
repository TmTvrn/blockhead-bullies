// What comes off him: the clamp, and all of him when he bursts.
import * as T from 'three';
import { PI, cos, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { toss, where } from '../../kit/acting/floor.js';
import { Q, QY, TAU, V } from './numbers.js';
// Only for the length of one call.
const v = V(),
  w = V(),
  q1 = new T.Quaternion(),
  c0 = V(),
  cq = new T.Quaternion(),
  bv = V(),
  bq = new T.Quaternion();

// Where each part ends: [joint, place, turn, how high it flies].
const PIECES = [
    ['body', [-0.6, 0, -2.6], [-1.3, 0.55, 0], 1.2],
    ['front', [1.7, 0, 3.4], [-PI / 2, 0.32, 0], 2.6],
    ['window', [-4.6, 0, 0.6], [0, 0, -PI / 2], 2.4],
    ['key', [4.4, 0, -0.6], [0, 0.9, 0], 3.4],
    ['clamp', [4.2, 0, 3.2], [-PI / 2, 1, 0], 3.2],
    ['bootL', [3.9, 0, 1.4], [0, 0.7, 0], 1.6],
    ['bootR', [-3.4, 0, 3.0], [0, 0.4, PI / 2], 2],
    ['legL', [2.7, 0, -2.6], [PI / 2, 0.6, 0], 2.4],
    ['legR', [-4.6, 0, -1.8], [PI / 2, -1.1, 0], 2.6],
  ],
  HOMES = PIECES.map((x) => V(...x[1])),
  TURNS = PIECES.map((x) => QY(...x[2])),
  STARTS = PIECES.map(() => [V(), new T.Quaternion()]), // only for the length of one call
  flying = new Set(PIECES.map((x) => x[0]));

// The clamp flies off to his left and stays there.
const cAt = V(4.3, 0, 2.6),
  lieC = Q(-PI / 2, 0, 0.7),
  axC = V(0.4, 0.8, -0.5).normalize(),
  alone = new Set();
export function drop({ me, J, floor }, s) {
  if (s <= 0) return;
  where(me.root, J.clamp, c0, cq);
  const k = toss(v, c0, cAt, 0.6, 1.5, s);
  q1.setFromAxisAngle(axC, (1 - k) * TAU * 2);
  floor.place('clamp', v, cq.slerp(lieC, min(1, k * 1.2)).premultiply(q1), alone);
}
export function burst({ me, J, floor }, s) {
  PIECES.forEach(([n], i) => where(me.root, J[n], ...STARTS[i]));
  PIECES.forEach(([n, , , tall], i) => {
    const [at, tq] = STARTS[i],
      k = toss(bv, at, HOMES[i], 0.62 + (i % 4) * 0.09, tall, s);
    bq.setFromAxisAngle(w.set(sin(i * 2.4 + 1), 0.3, cos(i * 2.4)).normalize(), (1 - k) * TAU * (i > 1 ? 1 : 0));
    floor.place(n, bv, tq.slerp(TURNS[i], k).premultiply(bq), flying);
  });
}
