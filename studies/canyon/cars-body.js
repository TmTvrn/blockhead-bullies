// The body of his race car: rounded volumes that melt into each other, then the wheel arches,
// the cockpit and the mouth cut out of them. One skin, so reflections run on without a break.
import * as T from 'three';
import { melt, skin } from '../lab/goo-mesh.js';

const { abs, hypot, max, min, pow, sin, cos, PI } = Math;
export const AXLE = 1.475, // front and back of the middle
  TIRE = 0.59, // radius of a front tire
  BACK = 0.655, // and of a rear one
  TRACK = 1.16; // middle of a tire, out from the middle
const high = (z) => (z > 0 ? TIRE : BACK),
  open = (z) => (z > 0 ? 0.635 : 0.72); // radius of the arch
// Front and rear wheels sit in the same kind of arch.
const carve = (a, b, k) => -melt(-a, b, k); // a without b, with a rounded lip
const egg = (x, y, z, cx, cy, cz, rx, ry, rz, n = 2.4, m = 2.4) => {
  const u = abs(x - cx) / rx,
    v = abs(y - cy) / ry,
    w = abs(z - cz) / rz,
    far = max(u, v, w);
  // Too far off to matter: save the powers.
  if (far > 2.2) return (far - 1) * min(rx, ry, rz);
  const c = pow(pow(u, n) + pow(v, n), m / n) + pow(w, m);
  return (pow(c, 1 / m) - 1) * min(rx, ry, rz);
};
const slab = (x, y, z, cx, cy, cz, hx, hy, hz, r) => {
  const a = abs(x - cx) - hx + r,
    b = abs(y - cy) - hy + r,
    c = abs(z - cz) - hz + r;
  return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r;
};
// The opening for the driver, seen from above. Below 0 inside.
export const PIT = { z: -0.2, x: 0.84, l: 1.16, n: 2.7, floor: 0.5 };
export const pit = (x, z) => (pow(pow(abs(x) / PIT.x, PIT.n) + pow(abs(z - PIT.z) / PIT.l, PIT.n), 1 / PIT.n) - 1) * PIT.x;
// The mouth: a flat floor and an arched roof.
export const MOUTH = { y: 0.52, x: 0.64, up: 0.245, down: 0.15, n: 2.4, m: 2.8 };
export const mouth = (x, y) => {
  const v = y - MOUTH.y,
    n = v > 0 ? MOUTH.n : MOUTH.m;
  return (pow(pow(abs(x) / MOUTH.x, n) + pow(abs(v) / (v > 0 ? MOUTH.up : MOUTH.down), n), 1 / n) - 1) * 0.2;
};
export const LAMP = { x: 0.905, y: 0.825, z: 2.34, r: 0.185, out: 0.13 };

// Around the axis of a headlight, which looks a little outward: how far from it, and how far along.
const lamp = (x, y, z) => {
  const c = cos(LAMP.out),
    s = sin(LAMP.out),
    u = x - LAMP.x,
    v = z - LAMP.z;
  return [hypot(u * c - v * s, y - LAMP.y), v * c + u * s];
};
// How far a point is outside a wheel arch, seen from the side. Below the axle the arch opens straight down, a little wider to the front.
export const arch = (y, z) => {
  const w = abs(z) - AXLE;
  const h = y - high(z);
  return (h > 0 ? hypot(h, w) : abs(w) + h * (z > AXLE ? 0.28 : 0.12)) - open(z);
};
// The full shape, before anything is cut.
export function solid(X, y, z) {
  const x = abs(X);
  let d = egg(x, y, z, 0, 0.58, 0.92, 0.98, 0.79, 1.3, 2.1, 2.5); // hood
  d = melt(d, slab(x, y, z, 0, 0.67, -0.4, 1.17, 0.43, 1.75, 0.26), 0.24); // flanks and doors
  d = melt(d, egg(x, y, z, 0, 0.72, -1.4, 0.98, 0.64, 1.1, 2.2, 2.4), 0.3); // tail
  d = melt(d, egg(x, y, z, 0, 0.44, 1.5, 1.12, 0.34, 0.58, 3, 3), 0.3); // nose
  d = melt(d, egg(x, y, z, 1.0, 0.6, 1.3, 0.37, 0.57, 0.83, 2.2, 2.6), 0.4); // front fender
  d = melt(d, egg(x, y, z, 1.04, 0.84, -1.5, 0.35, 0.71, 1.0, 2.2, 2.2), 0.45); // rear fender
  d = melt(d, egg(x, y, z, 0, 1.08, -1.3, 0.72, 0.61, 0.7, 2.3, 2.2), 0.28); // the hood behind his back
  // The pod that carries the headlight.
  const [r, a] = lamp(x, y, z);
  d = melt(d, max(r - LAMP.r - 0.012, a + 0.08, -0.75 - a), 0.24);
  // A rounded sheet over each wheel, thick enough that the arch never breaks through.
  const w = arch(y, z);
  if (y > 0.3) d = melt(d, hypot(max(0, abs(w - 0.06) - 0.024), max(0, abs(x - 1.09) - 0.2)) - 0.03, 0.19);
  return d;
}
export function shape(X, y, z) {
  const x = abs(X);
  let d = solid(X, y, z);
  d = -melt(-d, y - 0.24 - max(0, x - 0.86) * (z > AXLE ? 0.85 : 0.3), 0.08); // flat below
  const w = arch(y, z);
  d = carve(d, max(w, 0.855 - x), 0.04);
  // A flat seat for the headlight.
  const [r, a] = lamp(x, y, z);
  d = carve(d, max(r - LAMP.r - 0.025, -0.05 - a), 0.02);
  d = carve(d, max(pit(x, z), PIT.floor - y), 0.05);
  d = carve(d, max(mouth(x, y), 1.72 - z), 0.04);
  return d;
}
// From `p` along `way` to the skin of the uncut shape; `n` is the way it faces there.
export function onto(p, way, f = solid) {
  const q = p.clone();
  for (let i = 0; i < 90; i++) {
    const d = f(q.x, q.y, q.z);
    if (abs(d) < 1e-4) break;
    q.addScaledVector(way, d * 0.6);
  }
  const e = 0.01,
    n = new T.Vector3(f(q.x + e, q.y, q.z) - f(q.x - e, q.y, q.z), f(q.x, q.y + e, q.z) - f(q.x, q.y - e, q.z), f(q.x, q.y, q.z + e) - f(q.x, q.y, q.z - e)).normalize();
  return { p: q, n };
}
const LO = [-1.56, 0.16, -2.7],
  HI = [1.56, 1.84, 2.6];
export function bodyGeometry(cell = 0.05) {
  const make = (s, hidden) => skin((x, z) => (y) => shape(x, y, z), [], LO, HI, s, hidden),
    // Nobody sees the floor pan or the back of the wheel arches.
    unseen = (P, i) => (P[i * 3 + 1] < 0.27 && abs(P[i * 3]) < 1.0) || (P[i * 3 + 1] < 0.56 && abs(P[i * 3]) < 0.7 && abs(P[i * 3 + 2] + 0.2) < 0.95),
    g = make(cell, unseen),
    low = make(0.2, () => false),
    n = g.attributes.position.count,
    P = g.attributes.position.array,
    N = g.attributes.normal.array,
    edge = new Float32Array(n + low.attributes.position.count),
    shade = new Float32Array(n + low.attributes.position.count),
    h = 0.045;
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]],
      at = (k, s) => shape(x + (k === 0) * s, y + (k === 1) * s, z + (k === 2) * s);
    let l = 0;
    for (let k = 0; k < 3; k++) l += at(k, h) + at(k, -h);
    // How much it curves: outward edges are positive, hollows negative.
    edge[i] = max(-1, min(1, (l / h - 0.28) * 1.5));
    // How closed in it is: look out along the normal.
    let a = 0;
    for (const s of [0.12, 0.3, 0.6]) a += max(0, 1 - shape(x + N[i * 3] * s, y + N[i * 3 + 1] * s, z + N[i * 3 + 2] * s) / s);
    shade[i] = min(1, a * 0.42);
  }
  // Take the last ripples out of the reflections, but leave the cut edges alone.
  const around = Array.from({ length: n }, () => []),
    I = g.index.array;
  for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) around[I[i + k]].push(I[i + ((k + 1) % 3)]);
  for (let it = 0; it < 7; it++) {
    const was = N.slice();
    for (let i = 0; i < n; i++) {
      if (!around[i].length) continue;
      const v = [0, 0, 0];
      let c = 0;
      for (const j of around[i]) {
        const dot = was[i * 3] * was[j * 3] + was[i * 3 + 1] * was[j * 3 + 1] + was[i * 3 + 2] * was[j * 3 + 2],
          w = max(0, dot - 0.7) * 3.3;
        c += w;
        for (let k = 0; k < 3; k++) v[k] += was[j * 3 + k] * w;
      }
      const l = hypot(...v.map((x, k) => (v[k] = x + was[i * 3 + k] * (1 + c * 0.3))));
      for (let k = 0; k < 3; k++) N[i * 3 + k] = v[k] / l;
    }
  }
  const out = new T.BufferGeometry(),
    join = (k) => {
      const a = new Float32Array((n + low.attributes.position.count) * 3);
      a.set(g.attributes[k].array);
      a.set(low.attributes[k].array, n * 3);
      return new T.BufferAttribute(a, 3);
    };
  out.setAttribute('position', join('position'));
  out.setAttribute('normal', join('normal'));
  out.setAttribute('edge', new T.BufferAttribute(edge, 1));
  out.setAttribute('shade', new T.BufferAttribute(shade, 1));
  out.setIndex([...g.index.array, ...Array.from(low.index.array, (i) => i + n)]);
  out.setDrawRange(0, g.index.count);
  out.userData = { full: g.index.count, coarse: low.index.count };
  return out;
}
// Evens out one coordinate along a line of points.
function even(line, axis, times, closed) {
  const n = line.length - 1;
  for (let t = 0; t < times; t++) {
    const was = line.map((p) => p[axis]);
    for (let i = closed ? 0 : 1; i < n; i++) line[i][axis] = (was[i] * 2 + was[(i + 1) % (n + 1)] + was[(i + n) % (n + 1) || (closed ? n - 1 : 0)]) / 4;
    if (closed) line[n][axis] = line[0][axis];
  }
  return line;
}
// Around the edge of the cockpit, on the skin.
export function rim(n = 72) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * 2 * PI,
      s = (v) => Math.sign(v) * pow(abs(v), 2 / PIT.n),
      x = PIT.x * s(sin(a)),
      z = PIT.z + PIT.l * s(cos(a));
    out.push(onto(new T.Vector3(x, 2.2, z), new T.Vector3(0, -1, 0)).p);
  }
  return out;
}
// Around the mouth.
export function lips(n = 80, grow = 0) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * 2 * PI,
      up = cos(a) > 0,
      s = (v) => Math.sign(v) * pow(abs(v), 2 / (up ? MOUTH.n : MOUTH.m));
    out.push(onto(new T.Vector3((MOUTH.x + grow) * s(sin(a)), MOUTH.y + ((up ? MOUTH.up : MOUTH.down) + grow) * s(cos(a)), 3), new T.Vector3(0, 0, -1)).p);
  }
  return even(out, 'z', 10, true);
}

// Along the edge of a wheel arch, from front bottom over the top to the back.
export function archLine(side, front, n = 30) {
  const out = [],
    f = front ? 1 : -1,
    R = open(f) + 0.004,
    H = high(f),
    low = front ? 0.5 : 0.38;
  const add = (y, z) => {
    const { p } = onto(new T.Vector3(side * 2, y, z), new T.Vector3(-side, 0, 0));
    p.x -= side * 0.012;
    out.push(p);
  };
  for (let i = 0; i < 5; i++) {
    const y = low + (i / 5) * (H - low);
    add(y, f * AXLE + R + (H - y) * (front ? 0.28 : 0.12));
  }
  for (let i = 0; i <= n; i++) add(H + sin((i / n) * PI) * R, f * AXLE + cos((i / n) * PI) * R);
  for (let i = 1; i <= 5; i++) {
    const y = H - (i / 5) * (H - 0.4);
    add(y, f * AXLE - R - (H - y) * 0.12);
  }
  return even(out, 'x', 6);
}
