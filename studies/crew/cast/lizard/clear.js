// The tail never goes through his own head. A curl that swings over is moved out the shortest way as a whole; the scarf, while it closes, is laid on the nearest side.
// Which way out is remembered: a new way fades in over a tenth of a second, or the curl would be on the other side of his head from one picture to the next.
// The push itself comes at once and goes slowly.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { RINGS, thick } from './tail.js';
const { abs, exp, max, min } = Math,
  V = () => new T.Vector3(),
  rings = () => Array.from({ length: RINGS }, V),
  LAST = RINGS - 1;

/** What one tail remembers of it. */
export const noPush = () => ({
  way: -1, // the way out that counts now, -1: none
  ways: [0, 0, 0, 0], // how much each of the four counts
  given: rings(), // the push in the last picture
  held: rings(), // the push at the last tick
  hold: 0, // how much of `held` is left
  gives: false, // is there anything in `given`, in `held`?
  holds: false,
});
export function forget(push) {
  push.way = -1;
  push.hold = 0;
  for (const g of [...push.held, ...push.given]) g.set(0, 0, 0);
  push.gives = push.holds = false;
}
export function settle({ push }, dt) {
  if (dt <= 0) return;
  push.hold = exp(-dt * 13);
  if (push.gives || push.holds) for (let i = 0; i < RINGS; i++) push.held[i].copy(push.given[i]);
  push.holds = push.gives;
  if (push.way < 0) return;
  const f = 1 - exp(-dt * 16);
  for (let k = 0; k < 4; k++) push.ways[k] += ((k === push.way ? 1 : 0) - push.ways[k]) * f;
}

// ---- how deep a point is in his head when it has to leave by way k: right, left, over the top, behind, in front. The hood falls away towards its brim.
const AXIS = ['x', 'x', 'y', 'z', 'z'],
  SIGN = [1, -1, 1, -1, 1];
const side = (q) => (q.y > 2.12 ? 1.53 - (q.y - 2.12) * 0.75 : q.y > 1.25 ? 1.53 : 1.43),
  behind = (q) => (q.y > 1.15 ? -1.34 - 0.6 * ease((q.y - 1.15) / 0.8) * (1 - ease(abs(q.x) / 1.2)) : -1.3),
  before = (q, scarf) => (scarf ? (q.y > 2.05 ? 2.62 : 1.56) : mix(1.56, 2.62, ease((q.y - 0.9) / 1.15))),
  top = (q) => 2.88 - 0.6 * clamp01((q.z - 0.7) / 1.9);
function deep(q, k, room, scarf) {
  if (k === 0) return side(q) - q.x + room;
  if (k === 1) return side(q) + q.x + room;
  if (k === 2) return top(q) - q.y + room;
  if (k === 3) return q.z - behind(q) + room;
  return before(q, scarf) - q.z + room;
}
// Further behind his head than this no ring can touch it.
const BEHIND = -2.6;

// Only for the length of one call.
const need = new Float32Array(RINGS), // the room a ring needs, 0: it is not in his head
  into = new Float32Array(RINGS), // how deep it is by the shortest way
  outs = [0, 0, 0, 0], // how far the deepest ring has to go by each way
  spot = rings(),
  shove = rings(),
  back = new T.Quaternion(),
  nose = V(),
  v = V();
const FALL = (reach) => Float64Array.from({ length: reach + 1 }, (_, n) => 1 - ease(n / reach)),
  WIDE = FALL(34),
  NEAR = FALL(7);

// Finds the rings that are in his head.
function touching({ headQ, headAt, bar: { p, d } }, scarf) {
  const gap = scarf ? 0.03 : 0.15;
  let any = false;
  outs.fill(0);
  back.copy(headQ).invert();
  nose.set(0, 0, 1).applyQuaternion(headQ);
  for (let i = 6; i < RINGS; i++) {
    const q = spot[i].copy(p[i]);
    need[i] = 0;
    if (i === LAST) q.addScaledVector(d[i], 0.3);
    q.sub(headAt);
    if (q.dot(nose) < BEHIND) continue;
    q.applyQuaternion(back);
    const room = (i === LAST ? (scarf ? 0.22 : 0.36) : thick(i / LAST) / 2) + gap;
    if (q.y + room < -0.1) continue;
    let m = 9;
    for (let k = 0; k < 5; k++) m = min(m, deep(q, k, room, scarf));
    if (!(m > 0)) continue;
    any = true;
    need[i] = room;
    into[i] = m;
    for (let k = 0; k < 4; k++) outs[k] = max(outs[k], deep(q, k, room, scarf));
  }
  return any;
}
function chooseWay(push) {
  const best = outs.indexOf(min(outs[0], outs[1], outs[2], outs[3]));
  if (push.way < 0) {
    push.way = best;
    for (let k = 0; k < 4; k++) push.ways[k] = k === best ? 1 : 0;
  } else if (outs[best] < outs[push.way] - 0.12) push.way = best;
}
// Pushes ring i out by way k, its neighbours along with it, further off less.
function shoveOut(i, k, far, fall) {
  const axis = AXIS[k],
    sign = SIGN[k],
    reach = fall.length - 1;
  for (let j = max(1, i - reach); j <= min(LAST, i + reach); j++) {
    const f = far * fall[abs(i - j)],
      have = sign * shove[j][axis];
    if (f > have) shove[j][axis] += sign * (f - have);
  }
}
function pushRings(ways, scarf) {
  for (const g of shove) g.set(0, 0, 0);
  for (let i = 6; i < RINGS; i++) {
    if (!need[i]) continue;
    if (scarf) {
      const k = nearest(spot[i], need[i]),
        far = max(0, deep(spot[i], k, need[i], true));
      if (far >= 1e-4) shoveOut(i, k, far, NEAR);
    } else
      for (let k = 0; k < 4; k++) {
        const e = max(0, deep(spot[i], k, need[i], false)),
          far = e * (ways[k] * mix(1, ease(into[i] / 0.25), clamp01((e - into[i]) / 0.2))); // one that only touches, but has to leave by another way, is pushed gently at first
        if (far >= 1e-4) shoveOut(i, k, far, WIDE);
      }
  }
}
// The scarf goes out to the nearest side, but not over the top.
function nearest(q, room) {
  let m = 9,
    best = 0;
  for (let k = 0; k < 5; k++) {
    if (k === 2) continue;
    const e = deep(q, k, room, true);
    if (e < m) {
      m = e;
      best = k;
    }
  }
  return best;
}

export function clear(him) {
  const {
      P,
      headQ,
      push,
      bar: { p, d, w },
    } = him,
    scarf = P.wrap > 0.001,
    any = touching(him, scarf);
  if (any) chooseWay(push);
  else push.way = -1;
  if (!any && !push.holds) {
    if (push.gives) for (const g of push.given) g.set(0, 0, 0);
    push.gives = false;
    return;
  }
  pushRings(push.ways, scarf);
  push.gives = true;
  let most = 0;
  for (let i = 1; i < RINGS; i++) {
    const g = shove[i],
      was = push.held[i],
      a0 = was.length(),
      a1 = g.length();
    if (!scarf && a0 > 1e-3 && a0 > a1) g.lerp(was, push.hold * min(1, (a0 - a1) / (0.3 * a0)));
    push.given[i].copy(g);
    most = max(most, a0, a1);
  }
  if (most < 1e-3) return;
  for (let i = 1; i < RINGS; i++) p[i].add(shove[i].applyQuaternion(headQ));
  for (let i = 1; i < RINGS; i++) {
    v.subVectors(p[min(LAST, i + 1)], p[i - 1]);
    if (v.lengthSq() > 1e-5) d[i].copy(v).normalize();
    w[i].addScaledVector(d[i], -w[i].dot(d[i]));
    if (w[i].lengthSq() < 0.01) w[i].copy(w[i - 1]);
    w[i].normalize();
  }
}
