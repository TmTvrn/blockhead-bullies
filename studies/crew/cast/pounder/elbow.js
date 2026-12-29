// Where the elbow of the little arm goes: round the line from shoulder to hand there is a whole circle of places for it.
// All points of the arm go in circles, so shoulder, hand, centre and both radii are turned once into the space of barrel, head and sleeve (`circle`);
// then one angle costs a sine, a cosine and at most eight points, and it stops as soon as it is worse than the best one known. The last answer is asked first, so nearly all others stop at once.
import * as T from 'three';
import { lean, reach } from './bend.js';
import { THIN } from './model.js';
import { UP, V } from './numbers.js';
import { ROUND, SOLID, turnBack } from './shapes.js';
const { PI, abs, atan2, ceil, cos, max, min, sin, sqrt } = Math;
const ARMAT = [0.35, 0.3, 0.55, 0.36, 0.78, 0.4, 1, 0.42], // points on the upper arm and how thick it is there
  TIP = [0.25, 0.5, 0.75, 1], // and on the forearm
  RING = Array.from({ length: 36 }, (_, k) => (k % 2 ? -1 : 1) * ceil(k / 2) * (PI / 18));
// Only for the length of one call.
const line = V(),
  want = V(),
  e1 = V(),
  e2 = V(),
  at0 = V(),
  mid0 = V(),
  m4 = new T.Matrix4(),
  M3 = new Float64Array(9),
  at = new Float64Array(3),
  floorY = new Float64Array(5),
  circle = SOLID.map(() => new Float64Array(15)),
  now = { was: 0, known: false, solids: 3, open: false, at: 0, best: 0 }; // the angle of the last picture and whether there was one, what is in the way, may he see past the arm, the best angle so far and what it costs
// The matrix M3 on a point, into o from i on.
function into(o, i, x, y, z) {
  o[i] = M3[0] * x + M3[1] * y + M3[2] * z;
  o[i + 1] = M3[3] * x + M3[4] * y + M3[5] * z;
  o[i + 2] = M3[6] * x + M3[7] * y + M3[8] * z;
}
// How bad an angle is: turned far, turned far from the last one, on the floor, inside something, before his face. No further than `limit`.
function cost(a, limit = Infinity) {
  let c = 0.05 * abs(a);
  if (now.known) c += 0.06 * abs(((a - now.was + 3 * PI) % (2 * PI)) - PI);
  if (c > limit) return c;
  const C = cos(a),
    D = sin(a),
    F = floorY,
    my = F[1] + C * F[2] + D * F[3];
  for (let i = 0; i < 4; i++) {
    const u = ARMAT[2 * i],
      g = ARMAT[2 * i + 1] - (F[0] + (my - F[0]) * u);
    if (g > 0) c += g;
    const t = 0.36 - (my + (F[4] - my) * TIP[i]);
    if (t > 0) c += t;
  }
  for (let n = 0; n < now.solids; n++) {
    const o = circle[n],
      f = ROUND[SOLID[n]],
      x = o[3] + C * o[6] + D * o[9],
      y = o[4] + C * o[7] + D * o[10],
      z = o[5] + C * o[8] + D * o[11],
      veil = n === 1 && now.open;
    for (let i = 0; i < 8; i++) {
      if (c > limit) return c;
      const first = i < 4,
        u = first ? ARMAT[2 * i] : TIP[i - 4],
        r = first ? ARMAT[2 * i + 1] : 0.36,
        X = first ? o[0] + (x - o[0]) * u : x + (o[12] - x) * u,
        Y = first ? o[1] + (y - o[1]) * u : y + (o[13] - y) * u,
        Z = first ? o[2] + (z - o[2]) * u : z + (o[14] - z) * u;
      at[0] = X;
      at[1] = Y;
      at[2] = Z;
      const g = r - f(at);
      if (g > 0) c += g;
      if (veil && Z > 1.1) c += 0.7 * max(0, min(1.35 - abs(X), Y + 1.05, 1.5 - Y));
    }
  }
  return c;
}
// The dearest place on the way there.
const bad = (o) =>
  max(cost(now.was + o * 0.2), cost(now.was + o * 0.4), cost(now.was + o * 0.6), cost(now.was + o * 0.8));
function ask(a) {
  const c = cost(a, now.best);
  if (c < now.best) {
    now.best = c;
    now.at = a;
  }
}
// The circle seen from everything it could cut into. h = how far the elbow is from the line.
function measure({ J }, s, h) {
  floorY[0] = s.y;
  floorY[1] = mid0.y;
  floorY[2] = h * e1.y;
  floorY[3] = h * e2.y;
  floorY[4] = at0.y;
  for (let n = 0; n < now.solids; n++) {
    const o = circle[n],
      j = J[SOLID[n]],
      c = j.position,
      m = m4.makeRotationFromQuaternion(turnBack[SOLID[n]]).elements;
    M3[0] = m[0];
    M3[1] = m[4];
    M3[2] = m[8];
    M3[3] = m[1];
    M3[4] = m[5];
    M3[5] = m[9];
    M3[6] = m[2];
    M3[7] = m[6];
    M3[8] = m[10];
    into(o, 0, s.x - c.x, s.y - c.y, s.z - c.z);
    into(o, 3, mid0.x - c.x, mid0.y - c.y, mid0.z - c.z);
    into(o, 6, h * e1.x, h * e1.y, h * e1.z);
    into(o, 9, h * e2.x, h * e2.y, h * e2.z);
    into(o, 12, at0.x - c.x, at0.y - c.y, at0.z - c.z);
  }
}
// The cheapest angle: ten degrees apart all round, then finer and finer. him.ring = the answer of the last picture.
function search(him) {
  now.best = cost(0);
  now.at = 0;
  if (now.best >= 1e-3) {
    let k = 0;
    if (him.ring) {
      const c = cost(RING[him.ring], now.best);
      if (c < now.best) {
        now.best = c;
        k = him.ring;
      }
    }
    for (let i = 1; i < 36; i++) {
      const a = RING[i];
      if (0.05 * abs(a) > now.best) break;
      if (i === him.ring) continue;
      const c = cost(a, now.best);
      if (c < now.best || (c === now.best && i < k)) {
        now.best = c;
        k = i;
      }
    }
    him.ring = k;
    now.at = RING[k];
  }
  for (let d = PI / 36; d > 0.008; d /= 2) {
    const a = now.at;
    ask(a - d);
    ask(a + d);
  }
}

// From shoulder s to hand b, hinge line N if nothing is in the way. The elbow comes in `mid`.
export function around(him, s, b, N, mid) {
  const { me, J, P, bent } = him,
    [l1, l2] = THIN,
    old = bent.thin.now.lengthSq() ? bent.thin.now : UP;
  line.subVectors(b, s);
  const L = min(l1 + l2 - 0.004, max(abs(l1 - l2) + 0.03, line.length()));
  line.normalize();
  at0.copy(s).addScaledVector(line, L);
  const u0 = (l1 * l1 - l2 * l2 + L * L) / (2 * L),
    h = sqrt(max(0, l1 * l1 - u0 * u0));
  e1.crossVectors(line, N);
  if (e1.lengthSq() < 1e-6) e1.copy(old).addScaledVector(line, -line.dot(old));
  e1.normalize();
  e2.crossVectors(line, e1);
  now.known = !him.cut;
  now.was = now.known ? atan2(old.dot(e2), old.dot(e1)) : 0;
  now.solids = P.d || P.so + P.sf + P.sk + P.su > 0.05 ? 2 : 3;
  now.open = P.hs < 0.1;
  mid0.copy(s).addScaledVector(line, u0);
  measure(him, s, h);
  search(him);
  const by = now.at;
  want.copy(e1).multiplyScalar(cos(by)).addScaledVector(e2, sin(by));
  // In a hurry when he is about to cut into himself, and the long way round when the short one leads through the barrel.
  let way = 0,
    hurry = 0;
  if (now.known) {
    hurry = min(1, 2 * max(0, cost(now.was) - 0.25));
    const x = by - now.was - 2 * PI * Math.round((by - now.was) / (2 * PI)),
      y = x - 2 * PI * Math.sign(x);
    if (abs(x) > 0.9 && bad(y) + 0.4 < bad(x)) way = Math.sign(y);
  }
  reach(s, b, l1, l2, lean(him, 'thin', s, b, want, 24 + 22 * hurry, way), mid, J.arm.quaternion, J.wrist.quaternion);
  me.cuts = now.best;
}
