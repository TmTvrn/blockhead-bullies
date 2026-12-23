// Outlines, and a sheet of painted triangles to cut them from. Outlines are
// convex, run clockwise seen from above, and are lists of [x, z].
import * as T from 'three';
import { onTile, plain } from './print.js';

const { hypot, sin, cos, floor, max, PI, atan2 } = Math;
const store = new Map();
// Paint as linear light, so mixing and shading stay honest.
export const paint = (hex) => {
  if (Array.isArray(hex)) return hex;
  if (!store.has(hex)) store.set(hex, new T.Color(hex).toArray());
  return store.get(hex);
};
export const blend = (a, b, t) => {
  const p = paint(a);
  const q = paint(b);
  return p.map((v, i) => v + (q[i] - v) * t);
};
export const shade = (a, k) => paint(a).map((v) => v * k);

export const dice = (seed) => {
  let s = (seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
};

export class Sheet {
  constructor() {
    this.at = [];
    this.normal = [];
    this.uv = [];
    this.color = [];
  }

  get triangles() {
    return this.at.length / 9;
  }

  // k and t may be one for all or one per corner. n is given for round things.
  tri(a, b, c, k, t = plain, n = null) {
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];
    let x = uy * vz - uz * vy;
    let y = uz * vx - ux * vz;
    let z = ux * vy - uy * vx;
    const l = hypot(x, y, z);
    if (l < 1e-7) return;
    x /= l;
    y /= l;
    z /= l;
    const many = Array.isArray(k[0]);
    const tiled = Array.isArray(t[0]);
    [a, b, c].forEach((p, i) => {
      this.at.push(p[0], p[1], p[2]);
      if (n) this.normal.push(...n[i]);
      else this.normal.push(x, y, z);
      const q = many ? k[i] : k;
      this.color.push(q[0], q[1], q[2]);
      const w = tiled ? t[i] : t;
      this.uv.push(w[0], w[1]);
    });
  }

  // Corners run clockwise as you look at the face.
  quad(a, b, c, d, k, t = plain, n = null) {
    const many = Array.isArray(k[0]);
    const tiled = Array.isArray(t[0]);
    const pick = (list, on, i, j, m) => (on ? [list[i], list[j], list[m]] : list);
    this.tri(a, c, b, pick(k, many, 0, 2, 1), pick(t, tiled, 0, 2, 1), n && pick(n, true, 0, 2, 1));
    this.tri(a, d, c, pick(k, many, 0, 3, 2), pick(t, tiled, 0, 3, 2), n && pick(n, true, 0, 3, 2));
  }

  // A flat piece, seen from above. y is a height or a function of x and z.
  flat(poly, y, k, uv = null) {
    const h = typeof y === 'function' ? y : () => y;
    const p = poly.map(([x, z]) => [x, h(x, z), z]);
    const w = uv && poly.map(([x, z]) => uv(x, z));
    for (let i = 1; i < p.length - 1; i++) this.tri(p[0], p[i + 1], p[i], k, w ? [w[0], w[i + 1], w[i]] : plain);
  }

  // The same piece cut into tiles, so a print can repeat inside one picture.
  tiled(poly, y, k, print, size, { turn = 0, x = 0, z = 0 } = {}) {
    const s = sin(turn);
    const c = cos(turn);
    const into = ([px, pz]) => [((px - x) * c + (pz - z) * s) / size, ((pz - z) * c - (px - x) * s) / size];
    const back = ([u, v]) => [x + (u * c - v * s) * size, z + (v * c + u * s) * size];
    const p = poly.map(into);
    const lo = [0, 1].map((i) => floor(Math.min(...p.map((q) => q[i])) + 1e-6));
    const hi = [0, 1].map((i) => max(...p.map((q) => q[i])) - 1e-6);
    for (let j = lo[1]; j < hi[1]; j++) for (let i = lo[0]; i < hi[0]; i++) {
      const piece = clip(p, [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]);
      if (piece.length < 3) continue;
      const list = piece.map((q) => onTile(print, q[0] - i, q[1] - j));
      let n = 0;
      const world = piece.map(back);
      this.flat(world, y, k, () => list[n++]);
    }
  }

  mesh(material) {
    const g = new T.BufferGeometry();
    const put = (name, list, n) => g.setAttribute(name, new T.Float32BufferAttribute(list, n));
    put('position', this.at, 3);
    put('normal', this.normal, 3);
    put('uv', this.uv, 2);
    put('color', this.color, 3);
    g.computeBoundingSphere();
    return new T.Mesh(g, material);
  }
}

// Sheets by place, so that whatever is behind the camera is never drawn.
export class Atlas {
  constructor(span) {
    this.span = span;
    this.sheets = new Map();
  }

  at(x, z) {
    const key = `${floor(x / this.span)},${floor(z / this.span)}`;
    if (!this.sheets.has(key)) this.sheets.set(key, new Sheet());
    return this.sheets.get(key);
  }

  meshes(material, name) {
    return [...this.sheets.values()].filter((s) => s.at.length).map((s) => Object.assign(s.mesh(material), { name }));
  }
}

// ---- Outlines ---------------------------------------------------------------

export const disc = (r, n = 24, x = 0, z = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i + 0.5) * 2 * PI / n;
  return [x + r * sin(a), z - r * cos(a)];
});
export const pebble = (r, seed, n = 20) => Array.from({ length: n }, (_, i) => {
  const a = i * 2 * PI / n;
  const k = 1 + 0.09 * sin(a * 2 + seed) + 0.045 * sin(a * 3 + seed * 2.3);
  return [r * k * sin(a), -r * k * cos(a) * 0.88];
});
export const moved = (poly, x, z) => poly.map((p) => [p[0] + x, p[1] + z]);
export const sized = (poly, k) => poly.map((p) => [p[0] * k, p[1] * k]);
// How far an outline reaches from its own centre.
export const reach = (poly) => max(...poly.map((p) => hypot(p[0], p[1])));
export const middle = (poly) => [0, 1].map((i) => poly.reduce((s, p) => s + p[i], 0) / poly.length);

// Keep the side where nx*x + nz*z <= d.
export function cut(poly, nx, nz, d) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const u = nx * a[0] + nz * a[1] - d;
    const v = nx * b[0] + nz * b[1] - d;
    if (u <= 0) out.push(a);
    if ((u < 0 && v > 0) || (u > 0 && v < 0)) {
      const t = u / (u - v);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}
export const sides = (poly) => poly.map((a, i) => {
  const b = poly[(i + 1) % poly.length];
  const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = (b[1] - a[1]) / l;
  const nz = -(b[0] - a[0]) / l;
  return [nx, nz, nx * a[0] + nz * a[1], l];
});
export function clip(poly, by) {
  let p = poly;
  for (const [nx, nz, d] of sides(by)) {
    p = cut(p, nx, nz, d);
    if (p.length < 3) return [];
  }
  return p;
}
// What is left of a piece once a hole has been punched through it.
export function without(poly, hole) {
  const out = [];
  let rest = poly;
  for (const [nx, nz, d] of sides(hole)) {
    const off = cut(rest, -nx, -nz, -d);
    if (off.length > 2) out.push(off);
    rest = cut(rest, nx, nz, d);
    if (rest.length < 3) return [poly];
  }
  return out;
}
export function inset(poly, d) {
  let p = poly;
  for (const [nx, nz, k] of sides(poly)) {
    p = cut(p, nx, nz, k - d);
    if (p.length < 3) return [];
  }
  return p;
}
// The same number of corners, each pushed out along its own mitre.
export function grown(poly, d) {
  const n = sides(poly);
  return poly.map((p, i) => {
    const a = n[(i + n.length - 1) % n.length];
    const b = n[i];
    const k = d / max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k];
  });
}
export const rounded = (poly, k = 0.27) => poly.flatMap((a, i) => {
  const b = poly[(i + 1) % poly.length];
  return [k, 1 - k].map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
});
// Three points for one, each pushed out by up to `most` metres towards the
// circle the outline stands for.
export const smooth = (poly, most = Infinity) => {
  const n = sides(poly);
  return poly.flatMap((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const [nx, nz, , l] = n[i];
    const d = Math.min(most, l * Math.tan(PI / poly.length / 2) / 2 * 0.89);
    return [a, ...[1 / 3, 2 / 3].map((t) => [a[0] + (b[0] - a[0]) * t + nx * d, a[1] + (b[1] - a[1]) * t + nz * d])];
  });
};
// How sharply the outline turns at each corner, in radians.
export const turns = (poly) => {
  const n = sides(poly);
  return n.map((b, i) => {
    const a = n[(i + n.length - 1) % n.length];
    return atan2(Math.abs(a[0] * b[1] - a[1] * b[0]), a[0] * b[0] + a[1] * b[1]);
  });
};
