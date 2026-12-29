// The middle line of the spring: where each of its rings is, which way it is wide and how thick it looks. lay() works it out.
// Measured along the band: s = 0 is the tip outside, s = LONG the end on the arbor. d = how far a spot is out of the slot (below 0: inside).
// Lines on the floor are lists of [z, y] every STEP, seen from the side.
import * as T from 'three';
import { ease, mix } from '../../../../game/src/core/math.js';
const { PI, abs, acos, atan2, cos, exp, floor, hypot, max, min, round, sin, sqrt, tan } = Math;
const V = () => new T.Vector3();
export const LONG = 21,
  BROAD = 1.1, // half width
  THICK = 0.22,
  FLOOR = THICK / 2 + 0.012,
  R0 = 0.4, // arbor and wall of the drum
  WALL = 1.36,
  RINGS = 340;
const STEP = 0.05,
  CORE = 0.17,
  LOOSE = 0.32,
  TIGHT = 0.265;
// How it lies when it has run out of him, from his end to the tip: [length, how much it bends, how far it falls over, when that begins, how long it takes].
// The first stay flat, the middle ones lean, the last one stands longest and sinks slowly.
const LOOPS = [
  [2.9, 0.32, 0, 0, 1],
  [2.7, 0.88, 1.12, 0.9, 0.5],
  [2.7, 0.94, 1.0, 1.1, 0.5],
  [3.6, 1, 0.85, 1.35, 0.6],
  [2.8, 0.98, 0.55, 1.5, 0.7],
  [3.7, 1, 0.72, 1.7, 0.8],
  [2.6, 0.98, 0.95, 2.3, 1.7],
];
const NEAR = 8.3,
  FIRST = 1.4,
  LAST = 7.05, // so much of it can stand up before his face; the pile begins and ends there (z)
  STILL = 4, // seconds, and nothing topples any more
  ALL = round(LONG / STEP);

// Turns of the spring when it leans against the wall and nobody winds it.
const run = (R) => {
  const far = hypot(2.0, 1.7);
  return sqrt(far * far - R * R);
};
export const loose = (out) => max(0, LONG - out - run(WALL)) / (PI * (WALL + R0));

const vectors = () => Array.from({ length: RINGS }, V),
  steps = () => new Float32Array(ALL + 8);
export const makeBand = () => ({
  mid: vectors(),
  side: vectors(),
  fat: new Float32Array(RINGS).fill(1),
  way: new Float32Array(2 * (ALL + 8)), // over the lip and along the floor, then the roll
  pile: new Float32Array(2 * (ALL + 8)), // all of it, when its end has left him
  lies: { fall: -1, last: 0, line: new Float32Array(2 * (ALL + 8)), slant: steps() }, // the heap as it was laid last, see settle()
  slant: steps(), // of a heap: how steep it is, how much it bends and how far it leans over
  turn: steps(),
  tilt: steps(),
  low: V(), // foot and top of the blanket
  high: V(),
  info: { out: 0, q: 0, flat: 0, heap: 0, roll: V(), r: 0 }, // what others ask: the middle of the roll and how thick it is (0: there is none)
});

// Only for the length of one call.
const p0 = V(),
  X = V(),
  v = V(),
  t = V(),
  u = V(),
  flip = V(),
  pt = [0, 0];

function at(A, d, q) {
  d = max(0, d) / STEP;
  const i = min(floor(d), ALL),
    k = d - i;
  q[0] = mix(A[i * 2], A[i * 2 + 2], k);
  q[1] = mix(A[i * 2 + 1], A[i * 2 + 3], k);
}
// The way it would lie if it never curled: over the lip, down, and along the floor. As far as `need`.
function unroll(O, o, Y, need) {
  const { zf, air } = o,
    [amp, ph] = o.wave,
    [bump, bz] = o.hump;
  let len = 0,
    k = 1,
    lz = 0,
    ly = Y;
  for (let i = 1; len < need && i < 4000; i++) {
    const g = i * 0.02;
    let z, y;
    if (g <= 1) {
      const a = 1 - g;
      z = 3 * a * a * g * min(0.42, zf * 0.4) + 3 * a * g * g * zf * 0.52 + g * g * g * zf;
      y = a * a * a * Y + 3 * a * a * g * Y + 3 * a * g * g * FLOOR + g * g * g * FLOOR;
    } else {
      z = zf + (g - 1) * 2.4;
      y = FLOOR;
    }
    if (amp > 0) y += amp * ease((z - 0.7) / 1.4) * (0.5 - 0.5 * cos(z * 2.3 - ph));
    if (bump > 0) y += bump * ease((z - 0.7) / 1.4) * exp(-(((z - bz) / 0.85) ** 2));
    if (air > 0) {
      const s = i * 0.045;
      z = mix(z, s, air);
      y = mix(y, Y + o.up * s - 0.012 * s * s, air);
    }
    y = max(y, FLOOR);
    const dl = hypot(z - lz, y - ly);
    while (len + dl >= k * STEP && k * STEP <= need + STEP) {
      const f = (k * STEP - len) / dl;
      O[k * 2] = mix(lz, z, f);
      O[k * 2 + 1] = mix(ly, y, f);
      k++;
    }
    len += dl;
    lz = z;
    ly = y;
  }
  O[0] = 0;
  O[1] = Y;
}
const pitchOf = (o) => mix(LOOSE, TIGHT, o.tight),
  sizeOf = (long, pitch) => sqrt(CORE * CORE + (long * pitch) / PI),
  headingAt = (A, i) => atan2(A[i * 2 + 1] - A[i * 2 - 1], A[i * 2] - A[i * 2 - 2]);
// Rolls up what is left of the band, from step i on, tight around itself.
function curl({ info }, A, i, end, pitch) {
  let z = A[i * 2],
    y = A[i * 2 + 1],
    a = headingAt(A, i);
  const R = sizeOf((end - i) * STEP, pitch);
  info.r = R;
  info.roll.set(0, y + cos(a) * R, z - sin(a) * R);
  for (let k = i + 1; k <= end; k++) {
    const half = (STEP / sizeOf((end - k) * STEP, pitch)) * 0.5;
    a += half;
    z += cos(a) * STEP;
    y += sin(a) * STEP;
    a += half;
    A[k * 2] = z;
    A[k * 2 + 1] = max(FLOOR, y);
  }
}
// Lays the band in loops from step i on, between its place there and z = to. `fall`: seconds since it began to topple, `ring`: the last loop swings.
function heap({ turn, slant, tilt }, A, i, end, to, fall, ring) {
  const z0 = A[i * 2],
    y0 = A[i * 2 + 1];
  let c = 0,
    from = 0;
  const off = LONG - end * STEP,
    feet = [];
  for (let j = i + 1; j <= end; j++) {
    const d = (j - 0.5) * STEP + off;
    while (c < LOOPS.length - 1 && d >= from + LOOPS[c][0]) {
      from += LOOPS[c][0];
      c++;
      feet.push(j - 1);
    }
    const [len, bend, lean, when, long] = LOOPS[c],
      x = (2 * PI * (d - from)) / len,
      s = sin(x);
    turn[j] = s * bend;
    tilt[j] = (lean * ease((fall - when) / long) + (c === LOOPS.length - 1 ? ring : 0)) * abs(s) ** 0.6;
  }
  feet.push(end);
  let lo = 0,
    hi = 2.35;
  for (let k = 0; k < 11; k++) {
    const a = (lo + hi) / 2;
    let z = z0;
    for (let j = i + 1; j <= end; j++) z += cos(a * turn[j] - tilt[j]) * STEP;
    if (z > to) lo = a;
    else hi = a;
  }
  const a = lo ? hi : 0;
  let z = z0,
    y = y0;
  for (let j = i + 1; j <= end; j++) {
    const q = (slant[j] = a * turn[j] - tilt[j]);
    z += cos(q) * STEP;
    y += sin(q) * STEP;
    A[j * 2] = z;
    A[j * 2 + 1] = y;
  }
  // Every loop has its foot on the floor.
  let b = i,
    drop = 0;
  for (const f of feet) {
    if (f <= b) continue;
    const want = A[f * 2 + 1] - FLOOR,
      start = drop;
    for (let j = b + 1; j <= f; j++) A[j * 2 + 1] = max(FLOOR, A[j * 2 + 1] - mix(start, want, (j - b) / (f - b)));
    drop = want;
    b = f;
  }
}
// The roll springs open into loops: from the bends of the one to the bends of the other. g = how far, 0..1.
function spring({ slant }, O, i, end, pitch, g) {
  const all = (end - i) * STEP,
    f = ease((g - 0.6) / 0.4);
  let z = O[i * 2],
    y = O[i * 2 + 1],
    a = headingAt(O, i);
  for (let j = i + 1; j <= end; j++) {
    const dA = STEP / sizeOf(all - (j - i - 0.5) * STEP, pitch);
    a += dA;
    const q = mix(a - dA / 2, slant[j], g);
    z += cos(q) * STEP;
    y += sin(q) * STEP;
    O[j * 2] = mix(z, O[j * 2], f);
    O[j * 2 + 1] = max(FLOOR, mix(y, O[j * 2 + 1], f));
  }
}
// Out for good: the whole of it in loops on the floor. It is only laid anew when something of it still moves.
function settle(b, o) {
  const { pile, slant, lies } = b,
    fall = min(o.fall, STILL),
    last = LOOPS.at(-1)[2] + o.ring; // the last loop leans this much, swinging or not
  if (fall === STILL && lies.fall === fall && lies.last === last) {
    pile.set(lies.line);
    slant.set(lies.slant);
    return;
  }
  pile[0] = FIRST;
  pile[1] = FLOOR;
  heap(b, pile, 0, ALL, LAST, o.fall, o.ring);
  pile[ALL * 2 + 2] = pile[ALL * 2];
  pile[ALL * 2 + 3] = pile[ALL * 2 + 1];
  lies.fall = fall;
  lies.last = last;
  lies.line.set(pile);
  lies.slant.set(slant);
}
// The end nearest to him stands up like a blanket, close before his face plate.
function standUp({ pile: H, slant, low, high }, o, body, slotZ) {
  const g0 = round(NEAR / STEP),
    gz = H[g0 * 2],
    gy = H[g0 * 2 + 1],
    r1 = 0.62,
    front = slotZ + 0.19 + 0.03 + THICK / 2;
  low.set(0, -0.9, front).applyMatrix4(body);
  high.set(0, 1.93 - o.drop, front).applyMatrix4(body);
  u.set(0, 1.93, front).applyMatrix4(body);
  const lean = atan2(u.z - low.z, u.y - low.y),
    th = PI / 2 + lean,
    F0 = max(0.1, gz - r1 * sin(th) - (low.z + (r1 * (1 - cos(th)) + FLOOR - low.y) * tan(lean))),
    e1 = F0 + r1 * th,
    UP = max(0.5, (high.y - FLOOR - r1 * (1 - cos(th))) / cos(lean)),
    e2 = e1 + UP,
    rest = NEAR - e2,
    k = o.raise,
    sure = ease(k * 6) * (1 - o.melt);
  let z = gz,
    y = gy,
    turn = 0;
  for (let j = g0 - 1; j >= 0; j--) {
    const d = (g0 - j - 0.5) * STEP;
    if (d <= e2) turn = min(th, max(0, d - F0) / r1);
    else if (d > e2) turn += STEP / sqrt(0.05 + (max(0, rest - (d - e2)) * 0.34) / PI);
    const a = mix(PI + slant[j + 1], PI - turn, k);
    z += cos(a) * STEP;
    y += sin(a) * STEP;
    const f = ease((y - 0.5) / 0.8),
      wall = low.z + (y - low.y) * tan(lean);
    H[j * 2] = mix(H[j * 2], mix(z, max(z, wall), f), sure);
    H[j * 2 + 1] = max(FLOOR, mix(H[j * 2 + 1], y, sure));
  }
}

// o: out (length outside), q (of it lies unrolled), wind (turns more than loose), zf (where it meets the floor), air 0..1 (straight ahead instead), up (slope in the air),
//    wave [height, phase], hump [height, where]: one bump under the band, pile 0..1 (falls in loops), fall (seconds it has had to topple), ring, free 0..1 (its end has left him), tight 0..1 (the roll),
//    raise 0..1 (his end stands up before his face), drop (that much lower), melt 0..1 (from there it falls into its loops), tip (so far out of level), shiver, wild 0..1 (the whole spring jumps loose), at: [x, y, z, r] of it then.
//    left [x, z, yaw]: the heap stays where it fell while he walks on.
//    b: from makeBand(), `body`: his matrix, `slot`: the slot in his space.
export function lay(b, o, body, slot, yaw) {
  const { way, info } = b,
    out = min(LONG, o.out),
    q = min(o.q, out),
    end = round(out / STEP),
    i = min(end, max(1, round(q / STEP)));
  p0.copy(slot).applyMatrix4(body);
  X.set(1, 0, 0).transformDirection(body);
  info.out = out;
  info.q = q;
  info.heap = max(o.pile, o.free, o.wild);
  unroll(way, o, max(p0.y, FLOOR), q + STEP * 2);
  if (o.pile <= 0) curl(b, way, i, end, pitchOf(o));
  else {
    info.r = 0;
    heap(b, way, i, end, LAST - p0.z, o.fall, o.ring);
    if (o.pile < 1) spring(b, way, i, end, pitchOf(o), o.pile);
  }
  way[end * 2 + 2] = 2 * way[end * 2] - way[end * 2 - 2];
  way[end * 2 + 3] = max(FLOOR, 2 * way[end * 2 + 1] - way[end * 2 - 1]);
  if (o.free > 0) {
    settle(b, o);
    if (o.raise > 0.001) standUp(b, o, body, slot.z);
  }
  const first = outside(b, o, out, yaw);
  if (o.free > 0) moveOver(b, o, out, first);
  if (first < RINGS) inside(b, o, body, slot, out, first);
  if (o.wild > 0) jump(b, o);
  for (const w of b.side) w.normalize();
  if (info.r > 0) info.roll.set(p0.x + sin(yaw) * info.roll.z, info.roll.y, p0.z + cos(yaw) * info.roll.z);
}
const alongAt = (i) => (i / (RINGS - 1)) * LONG;
// What has come out of the slot. The answer is the first ring that is still inside.
function outside({ mid, side, fat, way }, o, out, yaw) {
  const fx = sin(yaw),
    fz = cos(yaw);
  for (let i = 0; i < RINGS; i++) {
    const d = out - alongAt(i);
    if (!(d >= 0)) return i;
    at(way, d, pt);
    mid[i].set(p0.x + fx * pt[0], pt[1], p0.z + fz * pt[0]);
    const k = ease(d / 0.9);
    side[i].set(mix(X.x, fz, k), mix(X.y, 0, k), mix(X.z, -fx, k));
    fat[i] = 1;
  }
  return RINGS;
}
// What of it belongs to the heap on the floor.
function moveOver({ mid, side, pile, low, high }, o, out, first) {
  const [lx, lz, a] = o.left ?? NOWHERE,
    away = lx || lz || a,
    co = cos(a),
    si = sin(a);
  if (o.raise > 0) flip.copy(high).sub(low).normalize().cross(X);
  for (let i = 0; i < first; i++) {
    const d = out - alongAt(i);
    at(pile, d, pt);
    u.set(0, pt[1], pt[0]);
    v.set(1, 0, 0);
    if (o.raise > 0) {
      const g = o.raise * (1 - o.melt) * ease((pt[1] - 0.4) / 1.6) * ease((NEAR - d) / 1.5),
        f = (pt[1] - low.y) / max(0.5, high.y - low.y);
      u.x += g * (mix(low.x, high.x, f) + o.shiver);
      if (g) v.lerp(t.copy(X).applyAxisAngle(flip, -o.tip), g).normalize();
    }
    if (away) {
      u.set(u.x * co + u.z * si + lx, u.y, u.z * co - u.x * si + lz);
      v.set(v.x * co + v.z * si, v.y, v.z * co - v.x * si);
    }
    mid[i].lerp(u, o.free);
    side[i].lerp(v, o.free);
  }
}
const NOWHERE = [0, 0, 0];
// Inside: from the slot straight to the coil, then round and round to the arbor.
function inside({ mid, side, fat, info }, o, body, slot, out, first) {
  const left = LONG - out,
    { y: sy, z: sz } = slot,
    far = hypot(sz, sy);
  let R = WALL,
    r = R0,
    L = 0,
    T0 = 0,
    turns;
  for (let i = 0; i < 4; i++) {
    T0 = sqrt(max(0.01, far * far - R * R));
    L = max(0, left - T0);
    turns = max(0.02, L / (PI * (WALL + R0)) + o.wind);
    R = L / (PI * turns) - R0;
    if (R > WALL) {
      R = WALL;
      r = min(WALL - 0.1, max(R0, L / (PI * turns) - WALL));
    }
    R = max(R, R0 + 0.3);
  }
  turns = L / (PI * (R + r));
  info.flat = T0;
  const a1 = atan2(sy, sz) - acos(min(1, R / far)),
    thin = min(1, (0.82 * (R - r)) / max(0.5, turns) / THICK);
  for (let i = first; i < RINGS; i++) {
    const m = -(out - alongAt(i)),
      c = mid[i];
    if (m < T0) {
      const k = m / T0;
      c.set(0, mix(sy, sin(a1) * R, k), mix(sz, cos(a1) * R, k));
    } else {
      const l = min(L, m - T0),
        rr = sqrt(max(r * r, R * R - ((R * R - r * r) * l) / max(1e-3, L))),
        a = a1 - ((R - rr) * 2 * PI * turns) / max(1e-3, R - r);
      c.set(0, sin(a) * rr, cos(a) * rr);
    }
    c.applyMatrix4(body);
    side[i].copy(X);
    fat[i] = mix(1, thin, ease((m - 0.6) / 1.2));
  }
}
// He bursts, and the whole spring jumps loose.
function jump({ mid, side, fat }, o) {
  const [x, y, z, big, spin, flat] = o.at;
  for (let i = 0; i < RINGS; i++) {
    const k = i / (RINGS - 1),
      r = mix(big, 0.35, 1 - (1 - k) ** 1.15),
      a = spin + k * 3.4 * 2 * PI;
    u.set(x + 0.55 * (k - 0.5), max(FLOOR, y + sin(-a) * r * flat), z + cos(-a) * r);
    mid[i].lerp(u, o.wild);
    side[i].lerp(v.set(1, 0.12, 0), o.wild);
    fat[i] = mix(fat[i], 1, o.wild);
  }
}
// How much must lie unrolled so that the middle of the roll (or its front) stands at z = goal? The way along the floor is always the same, only the roll begins earlier or later on it: so it is laid once for ten tries.
export function reach({ way }, o, body, slot, yaw, goal, front) {
  const end = round(min(LONG, o.out) / STEP),
    pitch = pitchOf(o);
  let a = 0.3,
    b = min(7.9, o.out - 0.5);
  p0.copy(slot).applyMatrix4(body);
  unroll(way, o, max(p0.y, FLOOR), b + STEP * 2);
  let q = b;
  for (let n = 0; n < 10; n++) {
    q = (a + b) / 2;
    const i = min(end, max(1, round(q / STEP))),
      R = sizeOf((end - i) * STEP, pitch),
      z = p0.z + cos(yaw) * (way[i * 2] - sin(headingAt(way, i)) * R);
    if (z + (front ? R : 0) < goal) a = q;
    else b = q;
  }
  return q;
}
