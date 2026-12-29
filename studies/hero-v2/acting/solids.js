// What of him is solid, so that nothing cuts into anything: his parts as eggs, drums, tubes and balls, and the push that makes them give way.
import * as T from 'three';
import { live } from '../horn.js';
import { long2, long3 } from '../long.js';
import { clamp } from './numbers.js';
const { PI, sin, cos, abs, min, max, sqrt } = Math;
// Every part as an egg [middle x y z, half sizes x y z, how square] or a drum [.., 0, how round its edge], in its own node.
export const ROUND = {
  bowl: [0, 0.02, 0, 0.56, 0.55, 0.56, 2.12],
  lid: [0, 0, 0, 0.56, 0.075, 0.56, 0, 0.06],
  skull: [0, 0, 0, 1.02, 0.94, 1.0, 2],
  ears: [0, -0.24, 0, 1.075, 0.26, 0.3, 3],
  neck: [0, -0.78, 0, 0.5, 0.16, 0.5, 0, 0.08],
  shoe: [0.01, 0.27, 0.07, 0.455, 0.245, 0.565, 2.2],
  sole: [0, 0.08, 0.05, 0.465, 0.085, 0.555, 0, 0.05],
  cuff: [0, 0.5, -0.1, 0.29, 0.175, 0.29, 0, 0.05],
};
// The glove as nine balls, open, half closed and shut (fitted to the mesh to about .03), and points on the rims of its cuff.
export const BALLS = [
  [
    -0.1, -0.14, 0.04, 0.23, -0.1, 0.08, 0.05, 0.31, 0.23, -0.11, 0.05, 0.24, 0.45, -0.46, -0.02, 0.2, 0.14, -0.64,
    -0.03, 0.18, -0.18, -0.62, -0.03, 0.17, 0.11, -0.43, 0.02, 0.16, -0.52, -0.2, -0.03, 0.22, -0.19, -0.42, 0.02, 0.16,
  ],
  [
    -0.12, 0, 0.04, 0.31, 0.18, -0.07, 0.06, 0.25, 0.34, -0.34, 0, 0.16, 0.35, -0.4, -0.2, 0.17, 0.07, -0.52, -0.2,
    0.18, -0.22, -0.53, -0.15, 0.18, 0.06, -0.41, 0.03, 0.18, -0.44, -0.26, -0.18, 0.22, -0.23, -0.37, 0.03, 0.17,
  ],
  [
    -0.17, -0.11, 0.17, 0.25, 0.02, 0.24, 0.01, 0.34, 0.24, -0.2, 0.14, 0.23, 0.27, -0.21, -0.17, 0.2, 0.01, -0.37,
    -0.13, 0.16, -0.34, -0.06, -0.18, 0.18, 0.01, -0.41, 0.08, 0.19, -0.14, -0.17, -0.33, 0.19, -0.29, -0.35, -0.03,
    0.19,
  ],
];
const RIMS = [
  [0.31, 0.29],
  [0.34, 0.12],
  [0.33, 0],
]; // half width and height of the cuff's rims and of the pink roll, along the wrist
// The boot: four balls, the edge of the sole, the rims of its cuff.
export const BOOT = [0, 0.28, 0.28, 0.32, 0.11, 0.27, 0.1, 0.33, -0.1, 0.27, 0.1, 0.32, -0.03, 0.28, -0.14, 0.33],
  TOP = 0.67,
  AIR = 0.06,
  DEEP = 0.535,
  SOFT = 0.16;
// Points on the rims of the glove's cuff.
export const HEMS = [];
for (const [q, y] of RIMS) for (let k = 0; k < 8; k++) HEMS.push(q * cos((k * PI) / 4), y, q * sin((k * PI) / 4));
for (let i = 0; i < 12; i++) {
  const c = cos((i * PI) / 6),
    n = sin((i * PI) / 6);
  BOOT.push(0.41 * n, 0.08, 0.05 + 0.5 * c, 0.05, 0.265 * n, 0.655, -0.1 + 0.265 * c, 0.02);
}
// Most of his parts are nowhere near each other, so each solid says first how near anything has to come to matter: from its middle
// (x y z, brought up to date by set()) beyond `wide + d * slope` every gap is d or more. Only what comes nearer is measured.
const SAFE = 1 + 1e-6; // so that the last digits never decide
export class Solid {
  constructor(shape, from) {
    const [cx, cy, cz, a, b, c, e, f] = shape;
    this.cx = cx;
    this.cy = cy;
    this.cz = cz;
    this.a = a;
    this.b = b;
    this.c = c;
    this.e = e;
    this.f = f;
    this.from = from;
    this.off = 0;
    this.x = this.y = this.z = 0;
    // An egg's gap grows at least as fast as its thinnest half size allows; a drum is measured in a space drawn out along z.
    this.thin = min(a, b, c);
    this.slope = e ? max(a, b, c) * 2 ** (0.5 - 1 / e) : max(1, c / a);
    this.wide = e ? this.slope : long2(a, b) * this.slope;
    if (e) this.slope /= this.thin;
  }
  set() {
    const at = this.from[0];
    MID.set(this.cx, this.cy, this.cz).applyQuaternion(this.from[1]);
    this.x = at.x + MID.x;
    this.y = at.y + MID.y;
    this.z = at.z + MID.z;
  }
  // How far the point is outside, and the way out into `n`. What is `enough` or more away may be told as 9, without a way out.
  gap(p, n, enough = Infinity) {
    const { cx, cy, cz, a, b, c, e, f } = this,
      at = this.from[0],
      rot = this.from[1];
    n.copy(p).sub(at).applyQuaternion(BACK.copy(rot).conjugate());
    if (!e) {
      const x = n.x - cx,
        y = n.y - cy,
        z = ((n.z - cz) * a) / c,
        w = abs(y) - b + f;
      if (w - f >= enough) return 9;
      const l = max(long2(x, z), 1e-5),
        u = l - a + f,
        up = Math.sign(y || 1);
      if (u > 0 && w > 0) {
        const d = long2(u, w);
        n.set(((x / l) * u) / d, (up * w) / d, ((z / l) * u) / d).applyQuaternion(rot);
        return d - f;
      }
      if (u > w) n.set(x / l, 0, z / l);
      else n.set(0, up, 0);
      n.applyQuaternion(rot);
      return max(u, w) - f;
    }
    const x = (n.x - cx) / a,
      y = (n.y - cy) / b,
      z = (n.z - cz) / c;
    if ((max(abs(x), abs(y), abs(z)) - 1) * this.thin > enough * SAFE) return 9;
    const q = max(x * x + z * z, 1e-8),
      h = max(abs(y), 1e-4),
      A = q ** (e / 2),
      H = h ** e,
      k = (A + H) ** (1 / e),
      u = k ** (1 - e),
      w = u * q ** (e / 2 - 1);
    n.set((w * x) / a, (u * h ** (e - 1) * Math.sign(y || 1)) / b, (w * z) / c);
    const g = max(n.length(), 1e-3);
    n.divideScalar(g).applyQuaternion(rot);
    return (k - 1) / g;
  }
}
const BACK = new T.Quaternion(),
  MID = new T.Vector3();
// The spring: a tube from the bowl's collar to the head's.
export class Tube {
  constructor(body, head) {
    this.body = body;
    this.head = head;
    this.a = new T.Vector3();
    this.b = new T.Vector3();
    this.l = 1;
    this.r = 0;
    this.off = 0;
    this.x = this.y = this.z = 0;
    this.wide = 0;
    this.slope = 1;
  }
  set() {
    const { a, b } = this;
    a.set(0, 0.06, 0).applyQuaternion(this.body[1]).add(this.body[0]);
    b.set(0, -0.86, 0).applyQuaternion(this.head[1]).add(this.head[0]);
    b.sub(a);
    this.l = max(b.lengthSq(), 1e-6);
    this.r = 0.4 + 0.12 * max(0, 1 - sqrt(this.l) / 0.6);
    this.x = a.x + b.x / 2;
    this.y = a.y + b.y / 2;
    this.z = a.z + b.z / 2;
    this.wide = sqrt(this.l) / 2 + this.r;
  }
  gap(p, n) {
    n.copy(p).sub(this.a);
    n.addScaledVector(this.b, -clamp(n.dot(this.b) / this.l));
    const d = max(n.length(), 1e-4);
    n.divideScalar(d);
    return d - this.r;
  }
}
// The horn: balls along its middle line, where it was in the last frame.
const FIRST = 8; // the balls before it stand in the head
export class Flame {
  constructor(head) {
    this.head = head;
    this.off = 0;
    this.p = new T.Vector3();
    this.x = this.y = this.z = 0;
    this.wide = 0;
    this.slope = 1;
  }
  // One ball around all of them.
  set() {
    const s = live.spine,
      at = this.head[0];
    if (!s) return;
    const m = s[(FIRST + s.length) >> 1];
    let wide = 0;
    for (let j = FIRST; j < s.length; j += 2) {
      const c = s[j],
        x = c.x - m.x,
        y = c.y - m.y,
        z = c.z - m.z;
      wide = max(wide, sqrt(x * x + y * y + z * z) + 0.95 * c.w);
    }
    this.wide = wide;
    MID.set(m.x, m.y, m.z).applyQuaternion(this.head[1]);
    this.x = at.x + MID.x;
    this.y = at.y + MID.y;
    this.z = at.z + MID.z;
  }
  // As the gap of Solid. Only a ball that beats the best so far is measured exactly; for the others squares will do.
  gap(p, n, enough = 9) {
    const s = live.spine;
    if (!s) return 9;
    const { x, y, z } = this.p.copy(p).sub(this.head[0]).applyQuaternion(BACK.copy(this.head[1]).conjugate());
    let best = min(9, enough),
      near = null;
    for (let j = FIRST; j < s.length; j += 2) {
      const c = s[j],
        r = 0.95 * c.w,
        most = best + r;
      if (most <= 0) continue;
      const dx = x - c.x,
        dy = y - c.y,
        dz = z - c.z;
      if (dx * dx + dy * dy + dz * dz > most * most * SAFE) continue;
      const d = long3(dx, dy, dz) - r;
      if (d < best) {
        best = d;
        near = c;
      }
    }
    if (!near) return 9;
    n.set(x - near.x, y - near.y, z - near.z)
      .normalize()
      .applyQuaternion(this.head[1]);
    return best;
  }
}
export const sp = new T.Vector3(),
  sn = new T.Vector3(),
  sm = new T.Vector3();
// Move `p`, which carries the balls `S` (x y z r, already turned), out of the solids. Soft: it starts a little before they touch,
// and the deepest points speak loudest, so the way it is moved changes smoothly.
// Whoever has moved a solid calls its set() before.
export function shove(p, S, n, solids, w = 1, ease_ = 0.05) {
  if (w <= 0) return 0;
  let moved = 0,
    all = 0, // one ball around all the balls, from `p`
    fat = 0;
  for (let i = 0; i < n; i += 4) {
    all = max(all, S[i] * S[i] + S[i + 1] * S[i + 1] + S[i + 2] * S[i + 2]);
    fat = max(fat, S[i + 3]);
  }
  all = sqrt(all);
  for (let it = 0; it < 7; it++) {
    let still = true;
    for (let j = 0; j < solids.length; j++) {
      const o = solids[j];
      if (o.off >= 1) continue;
      const X = p.x - o.x,
        Y = p.y - o.y,
        Z = p.z - o.z,
        far = all + o.wide + o.slope * (fat + ease_);
      if (X * X + Y * Y + Z * Z > far * far * SAFE) continue;
      let s2 = 0,
        s3 = 0;
      sm.set(0, 0, 0);
      for (let i = 0; i < n; i += 4) {
        const r = S[i + 3],
          enough = ease_ + r + 1e-9,
          x = X + S[i],
          y = Y + S[i + 1],
          z = Z + S[i + 2],
          reach = o.wide + o.slope * enough;
        if (x * x + y * y + z * z > reach * reach * SAFE) continue;
        const d = o.gap(sp.set(p.x + S[i], p.y + S[i + 1], p.z + S[i + 2]), sn, enough) - r;
        if (d >= ease_) continue;
        const s = d > -ease_ ? (ease_ - d) ** 2 / (4 * ease_) : -d;
        s2 += s * s;
        s3 += s * s * s;
        sm.addScaledVector(sn, s * s);
      }
      if (s2 < 1e-12) continue;
      const l = sm.length();
      if (l < 1e-9) continue;
      const by = (s3 / s2) * w * (1 - o.off);
      p.addScaledVector(sm, by / l);
      moved += by;
      if (by > 0.002) still = false;
    }
    if (still) break;
  }
  return moved;
}
