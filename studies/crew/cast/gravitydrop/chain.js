// The chain: one row of links with a place along ONE way: up from the right tray, over both wheels, down to the left tray. Everything follows
// from `d`, how far it has been pulled to the left. A free end hangs, whips or runs off into a heap on the floor.
import * as T from 'three';
import { ease } from '../../../../game/src/core/math.js';
import { R, LINKS, PITCH, LEN, WHEEL, WAIST } from './model.js';
import { Q, V } from './tools.js';
const { PI, sin, cos, exp, min, max, abs, floor, sqrt } = Math;

export const wrapOf = (a, whirl) => R * (PI / 2 - (whirl ? min(PI / 2, abs(a)) : min(PI / 2, a)));
// Where a wheel turns to when the chain has moved by d.
export const turnOf = (side, d) => -(0.5 * PITCH - LEN / 2 + d - side * WHEEL[0]) / R;
export const HEAP = [-3.3, 3.9];

// Only for the length of one layChain().
const p = V(), // a link: its place, the way it goes, across it
  t = V(),
  n = V(),
  y = V(),
  z = V(),
  forward = V(), // of the red block
  e = V(),
  q = Q(),
  q2 = Q(),
  M = new T.Matrix4(),
  ONE = V(1, 1, 1),
  UP = V(0, 1, 0),
  RIGHT = V(1, 0, 0);

// ---- A slack stretch from the wheel (A) to the hook (B) that is `long`: it falls straight down beside the tray and comes up again to the hook in a narrow loop, as low as its
// weight takes it. What the floor stops lies on the floor, further out.
const STEPS = 26, // of these the first FALLS go down
  FALLS = 11,
  LOOP = Array.from({ length: STEPS + 1 }, (_, k) => {
    const a = (PI * (k - FALLS)) / (STEPS - FALLS);
    return [1 + cos(a), sin(a)];
  }),
  // One for each side: the corners of the stretch, how far each is along it, and how long it was meant to be.
  SLACK = [0, 1].map(() => ({ at: new Float64Array(3 * STEPS + 3), way: new Float32Array(STEPS + 1), long: 0 }));
// Lays it so deep; the answer is how long it is then.
function lay({ at, way }, A, B, out, deep) {
  const over = max(0, deep - max(0.1, B.y - 0.12)),
    wide = 1.02 * (1 - exp(-deep * 2.2)) + 0.9 * over;
  let s = 0,
    x0 = 0,
    y0 = 0,
    z0 = 0;
  for (let k = 0; k <= STEPS; k++) {
    let x1 = B.x,
      y1 = B.y,
      z1 = B.z,
      aside;
    if (k <= FALLS) {
      const u = k / FALLS;
      x1 = A.x + (B.x - A.x) * u;
      y1 = A.y + (B.y - A.y) * u;
      z1 = A.z + (B.z - A.z) * u;
      aside = (wide * k) / FALLS;
    } else aside = (wide * LOOP[k][0]) / 2;
    x1 += out.x * aside;
    y1 += out.y * aside;
    z1 += out.z * aside;
    if (k > FALLS) y1 -= deep * LOOP[k][1];
    y1 = max(0.12, y1);
    if (k) s += sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0) + (z1 - z0) * (z1 - z0));
    at[3 * k] = x0 = x1;
    at[3 * k + 1] = y0 = y1;
    at[3 * k + 2] = z0 = z1;
    way[k] = s;
  }
  return s;
}
function sag(slack, A, B, long, out) {
  slack.long = long;
  if (!(lay(slack, A, B, out, 0) < long)) return;
  let low = 0,
    high = long;
  for (let i = 0; i < 12; i++) {
    const deep = (low + high) / 2;
    if (lay(slack, A, B, out, deep) < long) low = deep;
    else high = deep;
  }
  lay(slack, A, B, out, low);
}
// The place v along a slack stretch into p, its way into t.
function along({ at, way, long }, v) {
  const s = min(1, v / max(1e-6, long)) * way[STEPS];
  let k = 1;
  while (k < STEPS && way[k] < s) k++;
  const u = (s - way[k - 1]) / max(1e-6, way[k] - way[k - 1]),
    i = 3 * k;
  t.set(at[i] - at[i - 3], at[i + 1] - at[i - 2], at[i + 2] - at[i - 1]);
  p.set(at[i - 3] + t.x * u, at[i - 2] + t.y * u, at[i - 1] + t.z * u);
  t.normalize();
}

// A free end: straight, or bent back by its own speed; below the floor it goes on the heap. The answer: how far it is there.
function looseEnd(strand, side, v) {
  t.copy(strand.dir);
  p.copy(strand.top).addScaledVector(t, v);
  if (strand.whip) {
    const bent = -side * strand.whip * (v / max(1, strand.long));
    t.applyQuaternion(q.setFromAxisAngle(forward, bent));
    p.copy(strand.top).addScaledVector(e.copy(strand.dir).applyQuaternion(q.setFromAxisAngle(forward, bent * 0.5)), v);
  }
  const deep = 0.14 - p.y;
  p.y = max(p.y, 0.4);
  return strand.free && deep > 0 ? ease(deep / 0.5) : 0;
}
// Link j into p and t: over the wheels, round one, or down one side.
function follow(j, block, d, strands) {
  const s = (j + 0.5) * PITCH - LEN / 2 + d,
    i = s > 0 ? 1 : 0,
    side = i ? 1 : -1,
    strand = strands[i],
    past = abs(s) - WHEEL[0];
  if (past <= 0) {
    p.set(s, WHEEL[1] + R - WAIST, WHEEL[2]).applyMatrix4(block);
    t.set(1, 0, 0).transformDirection(block);
    return 0;
  }
  if (past < strand.wrap) {
    const a = PI / 2 - past / R;
    p.set(side * (WHEEL[0] + R * cos(a)), WHEEL[1] + R * sin(a) - WAIST, WHEEL[2]).applyMatrix4(block);
    t.set(side * sin(a), -cos(a), 0).transformDirection(block);
    t.multiplyScalar(side);
    return 0;
  }
  let heap = 0;
  if (strand.to) along(SLACK[i], past - strand.wrap);
  else heap = looseEnd(strand, side, past - strand.wrap);
  t.multiplyScalar(side);
  return heap;
}
// Flat on the floor, each link turned its own way.
const flat = (j) => q2.setFromAxisAngle(RIGHT, PI / 2).premultiply(spun.setFromAxisAngle(UP, j * 1.7)),
  spun = Q();
function ontoHeap(j, heap) {
  const a = j * 2.4,
    r = 0.2 + 0.62 * sqrt(((j * 7) % 12) / 12);
  e.set(HEAP[0] + r * cos(a), 0.1 + 0.12 * floor(j / 12) + 0.03 * (j % 3), HEAP[1] + r * sin(a) * 0.85);
  p.lerp(e, heap);
  p.y += 0.3 * sin(PI * heap);
  q.slerp(flat(j), heap);
}
// `s` seconds after he burst, every link for itself: out, two hops, flat on the floor.
function scattered(j, s) {
  const a = j * 2.4 + 0.5,
    far = 2.4 + 3.6 * (((j * 37) % 35) / 35),
    up = 9 + 11 * (((j * 13) % 17) / 17),
    g = 46,
    first = (up + sqrt(up * up + 2 * g * p.y)) / g,
    next = (g * first - up) * 0.3,
    second = (2 * next) / g,
    k = s < first ? (0.85 * s) / first : min(1, 0.85 + (0.15 * (s - first)) / second),
    lying = ease(k / 0.95);
  let h = 0;
  if (s < first) h = p.y + up * s - (g * s * s) / 2;
  else if (s < first + second) h = next * (s - first) - (g * (s - first) ** 2) / 2;
  p.x += (cos(a) * far - p.x) * k;
  p.z += (sin(a) * far * 0.9 + 0.6 - p.z) * k;
  p.y = max(0.1, h + 0.1 + 0.45 * min(1, 6 * (1 - lying)));
  q.slerp(flat(j), lying);
  q.premultiply(q2.setFromAxisAngle(e.set(sin(j), 0.3, cos(j)).normalize(), (1 - lying) * 9 * ease(s * 8)));
}

// `block`: the matrix of the red block; `strands`: what hangs right and left (trays.js); `burst`: seconds since he burst, or 0.
export function layChain(mesh, block, d, strands, burst) {
  forward.set(0, 0, 1).transformDirection(block);
  strands.forEach(({ to, top, long, out }, i) => {
    if (to) sag(SLACK[i], top, to, long, out);
  });
  for (let j = 0; j < LINKS; j++) {
    const heap = follow(j, block, d, strands);
    n.crossVectors(forward, t);
    if (n.lengthSq() < 1e-6) n.set(0, 1, 0);
    n.normalize();
    z.copy(j % 2 ? forward : n); // every other link stands on edge
    y.crossVectors(z, t).normalize();
    z.crossVectors(t, y).normalize();
    q.setFromRotationMatrix(M.makeBasis(t, y, z));
    if (heap) ontoHeap(j, heap);
    if (burst > 0) scattered(j, burst);
    mesh.setMatrixAt(j, M.compose(p, q, ONE));
  }
  mesh.instanceMatrix.needsUpdate = true;
}
