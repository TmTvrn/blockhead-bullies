// Sculpts one place as solids and writes it as a mesh: position, normal, paint, shade, glow.
import { writeFileSync } from 'node:fs';
const { min, max, abs, sqrt, hypot, sin, cos, floor, atan2, PI, exp } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const su = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; };
const sx = (a, b, k) => -su(-a, -b, k);
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const c = (a, b, d) => hash(i + a, j + b, k + d); return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v), mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1; };
const seg2 = (x, z, a, b) => { const vx = b[0] - a[0], vz = b[1] - a[1]; const t = clamp(((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz)); return hypot(x - a[0] - vx * t, z - a[1] - vz * t); };
const plan = (x, z, pts) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = su(d, seg2(x, z, pts[i], pts[i + 1]), 1.2); return d; };
const cone = (x, y, z, a, b, r0, r1) => { const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2]; const t = clamp(((x - a[0]) * vx + (y - a[1]) * vy + (z - a[2]) * vz) / (vx * vx + vy * vy + vz * vz)); return hypot(x - a[0] - vx * t, y - a[1] - vy * t, z - a[2] - vz * t) - mix(r0, r1, t); };
const ell = (x, y, z, c, r) => { const px = (x - c[0]) / r[0], py = (y - c[1]) / r[1], pz = (z - c[2]) / r[2]; const k = hypot(px, py, pz); return (k - 1) * min(r[0], r[1], r[2]) * (k < 1 ? 1 : 1) ; };
// Inside a parabola that stands on y0, half width w, height h.
const para = (u, y, w, h) => { const f = y - h * (1 - (u / w) ** 2); return f / sqrt(1 + (2 * h * u / (w * w)) ** 2); };

const A = [[-1.2, 11], [0, 2], [0.6, -6], [1.8, -11]], B = [[2, -21], [2.2, -31]], C = [[11.5, 8], [10.6, -4], [11.4, -14], [9, -23]];
// Land that is cut like cake: waves along the edge, ledges down the side, thinner below.
function mesa(x, y, z, pts, r, top) {
  const a = atan2(z - pts[0][1], x - pts[0][0]);
  const wave = 0.5 * sin(z * 0.8 + x * 0.3) + 0.28 * sin(z * 1.7 - x);
  const q = y - top;
  const ledge = 0.34 * sin(q * 1.25 + noise(x * 0.16, 0, z * 0.16) * 2);
  const R = r + wave - 1.9 * step(-0.5, -5, q) + 2.6 * step(-6, -14, q) + ledge * step(-0.4, -1.4, q);
  return sx((plan(x, z, pts) - R) * 0.85, q, 1.1);
}
const lampsOn = [];
export function world(x, y, z) {
  let tag = 0;
  const wob = 0.09 * noise(x * 0.8, y * 0.8, z * 0.8) + 0.04 * noise(x * 2.1, y * 2.1, z * 2.1);
  const flat = 0.03 * noise(x * 0.5, 3, z * 0.5);
  let d = mesa(x, y, z, A, 4.5, flat);
  d = min(d, mesa(x, y, z, B, 4.3, flat));
  // The hill, and a ledge that winds up around it.
  const H = su(ell(x, y, z, [4.4, -5, -39], [12.6, 18.5, 12]), ell(x, y, z, [15, -9, -40], [9, 17, 8]), 5) + 0.5 * noise(x * 0.17, y * 0.25, z * 0.17);
  const th = atan2(x - 4, z + 39);
  let hill = H + 0.3 * sin(y * 1.05 + noise(x * 0.1, 0, z * 0.1) * 3);
  for (const t of [th - 2 * PI, th, th + 2 * PI]) { const yh = 7.4 + t * 1.75; if (yh > 1.5 && yh < 14.8) hill = su(hill, sx(H - 1.5, abs(y - yh) - 0.42, 0.7), 1.1); }
  d = su(d, hill, 0.8);
  // The way in: a tall arch with a thick lip.
  const arch = para(x - 2.2, y, 3.1, 6.6);
  const lip = sx(abs(arch - 0.15) - 0.62, abs(z + 26.6 + 0.12 * (y - 3)) - 1.05, 0.5);
  d = su(d, sx(lip, -y - 0.6, 0.2), 0.5);
  const room = su(sx(arch, abs(z + 32) - 8, 0.4), ell(x, y, z, [2.2, 1.5, -40], [6.5, 7, 6]), 1.2);
  d = sx(d, -sx(room, -y, 0.12), 0.22);
  // The viaduct: a wavy road on arches that lean.
  {
    const road = plan(x, z, C);
    const deck = sx(road - 1.75 - 0.25 * sin(z * 1.1), abs(y - 4.55 - 0.02 * flat) - 0.62 - 0.12 * sin(z * 1.1), 0.4);
    const u = ((z + 100) % 5.6) - 2.8;
    const lean = road - (0.95 + 0.085 * max(0, 4.6 - y));
    const hole = para(u, y + 7.5, 2.05, 11.2);
    const legs = sx(sx(lean, y - 4.6, 0.3), -hole, 0.35);
    d = min(d, su(deck, legs, 0.7));
    const wall = sx(abs(road - 1.6 - 0.25 * sin(z * 1.1)) - 0.17, abs(y - 5.45 - 0.16 * sin(z * 2.2)) - 0.42, 0.2);
    d = su(d, sx(wall, -(x - 11), 0.1) , 0.2);
  }
  // A bridge from land to land.
  {
    const u = (z + 16.3) / 5.4, cx = mix(1.8, 2, (z + 11) / -10);
    const body = sx(sx(abs(x - cx) - 1.35 - 0.25 * u * u, y - 0.03 - 0.32 * (1 - u * u), 0.25), -(y + 3.4 - 2.9 * (1 - (u * 1.12) ** 2)), 0.25);
    d = su(d, sx(body, abs(z + 16.3) - 5.2, 0.2), 0.4);
  }
  // A tower that turns as it rises, with a cap.
  const tower = (cx, cz, y0, h, r, turns) => {
    const px = x - cx, pz = z - cz, a = atan2(pz, px), R = hypot(px, pz), q = (y - y0) / h;
    if (R > r * 3 + 3) return R - r * 2;
    const body = sx((R - r * (1.15 - 0.45 * clamp(q)) * (1 + 0.13 * cos(5 * (a + q * turns)))) * 0.7, y - y0 - h, 0.3);
    const cap = ell(x, y, z, [cx, y0 + h + r * 0.25, cz], [r * 1.35, r * 0.95, r * 1.35]);
    return su(su(body, cap, 0.25), hypot(px, y - y0 - h - r * 1.45, pz) - r * 0.32, 0.4);
  };
  d = su(d, tower(-14.6, -22, -16, 20.5, 2.2, 2.4), 0.5);
  d = min(d, tower(0.5, -39, 14.4, 3.6, 1.0, 2.2));
  d = min(d, tower(5.4, -42, 14.6, 5, 1.15, -2.4));
  d = min(d, tower(9.6, -38, 12.6, 3.2, 0.9, 2));
  for (const [wx, wy, wz] of WINDOWS) d = sx(d, -(ell(x, y, z, [wx, wy, wz], [0.62, 1.0, 0.8])), 0.15);
  // Bones close to the eye: they frame the picture and stay dark.
  d = min(d, su(cone(x, y, z, [-9.6, -9, 2.5], [-6.9, 3.5, 0.5], 1.5, 0.55), cone(x, y, z, [-6.9, 3.5, 0.5], [-8.6, 10, -1], 0.55, 1.5), 0.8));
  d = su(d, cone(x, y, z, [-6.9, 3.6, 0.5], [-3.4, 9.6, -0.6], 0.5, 1.2), 0.8);
  // Curled seats along the edge.
  const bench = (cx, cz, R, a0, a1) => { const a = atan2(z - cz, x - cx), r = hypot(x - cx, z - cz); let q = a; if (q < a0) q += 2 * PI; if (q > a1 + 0.1 || q < a0) return 9;
    return min(sx(abs(r - R - 0.1 * sin(a * 9)) - 0.2, abs(y - 0.45 - 0.1 * sin(a * 9)) - 0.5, 0.2), sx(abs(r - R + 0.4) - 0.35, abs(y - 0.2) - 0.24, 0.15)); };
  d = su(d, bench(-0.6, -7.4, 4.0, PI * 0.72, PI * 1.35), 0.12);
  return d + wob * mix(1, 0.2, step(-0.7, -0.05, y) * step(0.9, 0.2, y));
}
export const WINDOWS = [[-13.4, 0.2, -20.2], [-14.8, 2.4, -20], [-4.2, 5.6, -31.6], [-1.6, 9.2, -30.4], [10.2, 7.9, -28.6], [12.2, 5.0, -29.6]];
// Lamps shine on what is near them; what stands in between keeps it dark.
export const LAMPS = [[2.2, 3.2, -31.5, 13, 1.5], [2.2, 4, -39, 14, 1.3], ...WINDOWS.map(([x, y, z]) => [x, y, z + 0.35, 2.6, 1.3])];
// What the paint is. Bands of clay, never red, blue or yellow.
const C3 = (h) => [h >> 16, h >> 8 & 255, h & 255];
const BANDS = [0x8a3730, 0xd08a48, 0x74302f, 0xa34a38, 0x4f2229, 0xc27238, 0x84382f, 0x642a2c].map(C3);
const TOP = C3(0xd99a63), TOP2 = C3(0xc98554), MOSS = C3(0x5b7a66), BONE = C3(0xd8b48a), LIP = C3(0xf0c088), DARK = C3(0x4c2a26);
const lerp3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
function paint(x, y, z, n) {
  const w = y * 0.62 + 0.9 * noise(x * 0.11, y * 0.1, z * 0.11) + 0.18 * noise(x * 0.6, y * 0.6, z * 0.6);
  const i = floor(w), f = w - i; const at = (k) => BANDS[((k % 8) + 8) % 8];
  let c = lerp3(at(i), at(i + 1), step(0.9, 1, f));
  const bone = (hypot(x + 7.6, 0) < 3 && z > -3) ? 1 : 0;
  const via = x > 7.4 && z > -21 ? 1 : 0;
  if (via) c = lerp3(c, lerp3(BONE, C3(0x9a6a4c), step(3, -6, y)), 0.72);
  if (abs(x + 14.6) < 4.2 && abs(z + 22) < 4.2) c = lerp3(c, BONE, 0.5);
  if (bone) c = C3(0x5c302a);
  const a = para(x - 2.2, y, 3.1, 6.6);
  if (z < -25.2 && z > -28 && a > -0.8 && a < 1) c = LIP;
  if (z > -22 && z < -10.5 && abs(x - 1.9) < 1.9 && y > -4 && n[1] < 0.6) c = BONE;
  const up = step(0.62, 0.86, n[1]);
  if (up > 0) {
    let t = lerp3(TOP, TOP2, 0.5 + 0.5 * noise(x * 0.5, 1, z * 0.5));
    const m = step(0.18, 0.3, noise(x * 0.23 + 7, y * 0.2, z * 0.23));
    if (y > 0.6 && !via) t = lerp3(t, MOSS, 0.35 + 0.65 * m); else if (y > -0.5) t = lerp3(t, MOSS, m * 0.8 * step(2.2, 3.6, abs(x - 0.8)));
    if (bone) t = DARK;
    c = lerp3(c, t, up);
    if (!bone) c = lerp3(c, LIP, 0.75 * step(0.55, 0.7, n[1]) * step(0.97, 0.86, n[1]) * step(-1.2, -0.3, y));
  }
  const k = 1 + 0.06 * noise(x * 1.7, y * 1.7, z * 1.7);
  return c.map((v) => clamp(v * k, 0, 255));
}
// Surface nets over the blocks that hold some surface.
function mesh(f, lo, hi, s, coarse) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / s)), S = 8, pos = [], idx = [];
  const [nx, ny, nz] = n, val = new Map(), vert = new Map(), key = (i, j, k) => i + (nx + 1) * (j + (ny + 1) * k);
  const at = (i, j, k) => { const q = key(i, j, k); let v = val.get(q); if (v === undefined) val.set(q, v = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s)); return v; };
  const cells = [];
  for (let k = 0; k < nz; k += S) { for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) {
    const c = f(lo[0] + (i + S / 2) * s, lo[1] + (j + S / 2) * s, lo[2] + (k + S / 2) * s);
    if (abs(c) > S * s * 1.6) continue;
    for (let c2 = k; c2 < min(nz, k + S); c2++) for (let b = j; b < min(ny, j + S); b++) for (let a = i; a < min(nx, i + S); a++) {
      let m = 0; const e = []; for (let q = 0; q < 8; q++) { const v = at(a + (q & 1), b + (q >> 1 & 1), c2 + (q >> 2)); e.push(v); if (v < 0) m |= 1 << q; }
      if (m === 0 || m === 255) continue;
      let X = 0, Y = 0, Z = 0, N = 0;
      for (const [p, q] of EDGES) if ((e[p] < 0) !== (e[q] < 0)) { const t = e[p] / (e[p] - e[q]); X += mix(p & 1, q & 1, t); Y += mix(p >> 1 & 1, q >> 1 & 1, t); Z += mix(p >> 2, q >> 2, t); N++; }
      vert.set(key(a, b, c2), pos.length / 3); pos.push(lo[0] + (a + X / N) * s, lo[1] + (b + Y / N) * s, lo[2] + (c2 + Z / N) * s); cells.push([a, b, c2]);
    }
  } for (const q of val.keys()) if (q < key(0, 0, k)) val.delete(q); }
  const quad = (a, b, c, d, flip) => { if (a === undefined || b === undefined || c === undefined || d === undefined) return; if (flip) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (const [a, b, c] of cells) {
    const v0 = f(lo[0] + a * s, lo[1] + b * s, lo[2] + c * s);
    const q = (i, j, k) => vert.get(key(a + i, b + j, c + k));
    const t = (i, j, k) => f(lo[0] + (a + i) * s, lo[1] + (b + j) * s, lo[2] + (c + k) * s);
    if ((v0 < 0) !== (t(1, 0, 0) < 0)) quad(q(0, 0, 0), q(0, -1, 0), q(0, -1, -1), q(0, 0, -1), v0 < 0);
    if ((v0 < 0) !== (t(0, 1, 0) < 0)) quad(q(0, 0, 0), q(0, 0, -1), q(-1, 0, -1), q(-1, 0, 0), v0 < 0);
    if ((v0 < 0) !== (t(0, 0, 1) < 0)) quad(q(0, 0, 0), q(-1, 0, 0), q(-1, -1, 0), q(0, -1, 0), v0 < 0);
  }
  return { pos, idx };
}
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
function field(f, lo, hi, s) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / s) + 1), g = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0, q = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) g[q++] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  return (x, y, z) => { const u = clamp((x - lo[0]) / s, 0, n[0] - 1.001), v = clamp((y - lo[1]) / s, 0, n[1] - 1.001), w = clamp((z - lo[2]) / s, 0, n[2] - 1.001); const i = u | 0, j = v | 0, k = w | 0, a = u - i, b = v - j, c = w - k, o = i + n[0] * (j + n[1] * k), Y = n[0], Z = n[0] * n[1];
    return mix(mix(mix(g[o], g[o + 1], a), mix(g[o + Y], g[o + Y + 1], a), b), mix(mix(g[o + Z], g[o + Z + 1], a), mix(g[o + Y + Z], g[o + Y + Z + 1], a), b), c); };
}
function finish(name, f, lo, hi, s, coat, lamps, reach) {
  const t0 = Date.now(), g = field(f, lo, hi, s * 2), { pos, idx } = mesh(f, lo, hi, s), n = pos.length / 3;
  const nor = new Int8Array(n * 3), col = new Uint8Array(n * 3), glow = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], e = s * 0.6;
    let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    let sh = 0; for (const [d, w] of [[0.35, 0.5], [0.8, 0.36], [1.8, 0.2], [3.6, 0.1], [7, 0.05]]) { const r = d * reach; sh += w * max(0, r - g(x + a * r, y + b * r, z + c * r)) / r; }
    let open = 0; for (const r of [2, 4, 8, 14]) open += g(x + a * 0.6, y + b * 0.6 + r * reach, z + c * 0.6) > 0.2 ? 0.25 : 0;
    const ao = clamp(1 - 1.15 * sh, 0.1, 1) * mix(lamps === CLAMPS ? 0.92 : 0.5, 1, open);
    const p = coat(x, y, z, [a, b, c]);
    nor.set([a * 127, b * 127, c * 127], i * 3);
    // Shade is warm and rich, never soot.
    col.set([p[0] * mix(0.32, 1, ao), p[1] * mix(0.25, 1, ao), p[2] * mix(0.29, 1, ao)], i * 3);
    let G = 0;
    for (const [lx, ly, lz, R, I] of lamps) { const dx = lx - x, dy = ly - y, dz = lz - z, D = hypot(dx, dy, dz); if (D > R) continue; let v = 1; for (let q = 1; q < 9 && v > 0; q++) { const k = q / 9; v = min(v, clamp(0.5 + 1.2 * g(x + a * 0.3 + dx * k, y + b * 0.3 + dy * k, z + c * 0.3 + dz * k))); } G += I * v * (1 - D / R) ** 2 * max(0.12, (a * dx + b * dy + c * dz) / (D || 1)); }
    glow.set([min(255, 235 * G * p[0] / 150), min(255, 160 * G * p[1] / 130), min(255, 84 * G * p[2] / 110)], i * 3);
  }
  const out = Buffer.concat([Buffer.from(new Uint32Array([n, idx.length]).buffer), Buffer.from(new Float32Array(pos).buffer), Buffer.from(new Uint32Array(idx).buffer), Buffer.from(nor.buffer), Buffer.from(col.buffer), Buffer.from(glow.buffer)]);
  writeFileSync(name, out); console.log(name, n, 'points', idx.length / 3, 'triangles', ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
// Somebody enormous, asleep.
function giant(x, y, z) {
  let d = ell(x, y, z, [-34, -8, -118], [44, 36, 30]);
  d = su(d, ell(x, y, z, [-2, 0, -100], [21, 19, 18]), 7);
  d = su(d, ell(x, y, z, [6, -14, -84], [14, 7, 9]), 5);
  for (const s of [-1, 1]) {
    d = su(d, ell(x, y, z, [-2 + s * 13, 17, -103], [5, 7, 4]), 4);
    const lid = ell(x, y, z, [-2 + s * 8.2, 4.5, -84.6], [5.4, 4.6, 4]);
    d = su(d, lid, 1.2);
    d = sx(d, -(hypot(max(0, abs(x + 2 - s * 8.2) - 4.6), y - 2.4 - 0.05 * (x + 2 - s * 8.2) ** 2, z + 80.6) - 0.62), 0.6);
  }
  d = su(d, ell(x, y, z, [-2, -2.5, -82], [4, 3, 3]), 2);
  return d + 0.9 * noise(x * 0.08, y * 0.08, z * 0.08) + 0.35 * sin(y * 0.55 + noise(x * 0.05, 0, z * 0.05) * 3);
}
const HIDE = [0xb87a5e, 0xa56a54, 0xc48a68, 0x96604f].map(C3);
const hide = (x, y, z, n) => { const w = y * 0.14 + noise(x * 0.04, 0, z * 0.04), i = floor(w); let c = lerp3(HIDE[((i % 4) + 4) % 4], HIDE[(((i + 1) % 4) + 4) % 4], step(0.8, 1, w - i)); return lerp3(c, MOSS, 0.8 * step(0.55, 0.8, n[1]) * step(5, 14, y)); };

// Inside the rock. The way bends right; where it bends there is a gap, and somebody looks in.
const midX = (z) => 1.2 * sin(z * 0.14) + 0.055 * max(0, -z - 7) ** 1.75;
const EYE = [-4.3, 2.75, -14.2];
function cave(x, y, z) {
  const wb = 0.1 * noise(x * 0.9, y * 0.9, z * 0.9);
  const u = x - midX(z), w = 5.3 + 0.9 * noise(1, 5, z * 0.2) + 0.5 * sin(y * 1.5 + z * 0.3), h = 5.2 + 0.8 * noise(4, 2, z * 0.24);
  const tube = (hypot(u / w, (y - 0.6) / h) - 1) * 4.6 + 0.45 * noise(x * 0.3, y * 0.4, z * 0.3);
  const floor0 = 0.03 * noise(x * 0.5, 1, z * 0.5) + 0.9 * step(3.0, 4.4, abs(u)) ;
  let air = sx(tube, floor0 - y, 0.7);
  // A trench on the left, an alcove up on the right.
  air = su(air, ell(x, y, z, [-3.6, -1.2, -3], [1.6, 2.6, 5]), 0.5);
  air = su(air, ell(x, y, z, [6.2, 4.3, -8.5], [3.6, 1.7, 3.2]), 0.4);
  air = su(air, ell(x, y, z, [EYE[0], EYE[1], EYE[2]], [3.7, 2.55, 4.6]), 0.7);
  air = su(air, ell(x, y, z, [-4.2, 4.9, -15.5], [2.1, 1.7, 5]), 0.5);
  let d = -air;
  // It drips.
  for (let i = 0; i < 26; i++) { const px = (hash(i, 1, 0) - 0.5) * 8, pz = -1 - hash(i, 2, 0) * 17, L = 0.7 + hash(i, 3, 0) * 1.2, cx = midX(pz) + px, top = 0.6 + 5.4 * sqrt(max(0.1, 1 - (px / 5.6) ** 2)); d = su(d, cone(x, y, z, [cx, top + 0.6, pz], [cx + 0.1, top - L, pz], 0.42, 0.05), 0.45); }
  // Soft lumps right at the eye of the camera.
  d = su(d, ell(x, y, z, [-5.2, 0.4, 3.6], [2.0, 1.7, 1.6]), 0.5); d = su(d, ell(x, y, z, [6.0, 0.2, 2.8], [1.8, 1.5, 1.6]), 0.5);
  return d + wb;
}
const OX = C3(0xa3352b), OXD = C3(0x7c2527), OCH = C3(0xdf9238), OCL = C3(0xf0ba68), PLUM = C3(0x4c1c26);
function vein(x, y, z, n) {
  const w = 1.5 * noise(x * 0.16, y * 0.2, z * 0.16) + 0.42 * y + 0.5 * noise(x * 0.4, y * 0.5, z * 0.4), f = w - floor(w);
  let c = lerp3(OX, OXD, 0.5 + 0.5 * noise(x * 0.7, y * 0.7, z * 0.7));
  c = lerp3(c, OCH, step(0.0, 0.05, f) * step(0.3, 0.25, f)); c = lerp3(c, PLUM, 0.8 * step(0.3, 0.32, f) * step(0.4, 0.34, f));
  const lipE = hypot((x - EYE[0]) / 4.6, (y - EYE[1] - 0.6) / 3.6); if (z < -8 && z > -16) c = lerp3(c, OCH, step(1.02, 0.86, lipE));
  const up = step(0.55, 0.85, n[1]) * step(1.6, 1, y); c = lerp3(c, lerp3(OCH, OCL, 0.5 + 0.5 * noise(x * 0.6, 3, z * 0.6)), up * 0.95);
  const k = 1 + 0.08 * noise(x * 2, y * 2, z * 2); return c.map((v) => clamp(v * k, 0, 255));
}
const CLAMPS = [[-2.4, 5.0, -12.2, 10, 1.9], [0.7, 1.4, -6.8, 9, 1.2], [6.4, 4.6, -7.6, 5, 1.2], [9.5, 2.6, -18, 9, 1.2], [-2.6, 1.6, 3.2, 5, 0.6], [3.4, 1.6, 2.2, 5, 0.6]];
// The one who looks in: a great soft face with a lid, and room for the eyeball.
function peeker(x, y, z) { let d = ell(x, y, z, [-6.4, 1.2, -20.2], [7.4, 7.6, 4.6]); d = sx(d, -(hypot(x - EYE[0], y - EYE[1] + 0.1, z + 15.9) - 2.0), 0.25); const q = hypot(x - EYE[0], y - EYE[1] + 0.1, z + 15.9);
  d = su(d, sx(sx(abs(q - 2.12) - 0.2, -(y - EYE[1] - 0.72 + 0.12 * (x - EYE[0])), 0.12), -(z + 17.2), 0.2), 0.12); d = su(d, sx(sx(abs(q - 2.08) - 0.17, y - EYE[1] + 1.25, 0.12), -(z + 17.2), 0.2), 0.12);
  return d + 0.06 * noise(x, y, z); }
const what = process.argv[2] || 'all', s = +(process.argv[3] || 0.2);
if (what === 'near') finish('near.bin', world, [-19, -14, -50], [18, 23, 14], s, paint, LAMPS, 1);
if (what === 'giant') finish('giant.bin', giant, [-84, -40, -152], [30, 34, -70], 1, hide, [], 8);
if (what === 'cave') finish('cave.bin', cave, [-9.5, -4, -26], [17, 9, 10], s, vein, CLAMPS, 0.8);
if (what === 'peeker') finish('peeker.bin', peeker, [-14, -7, -25], [2, 9.5, -13], s, (x, y, z, n) => lerp3(C3(0x8a4a44), C3(0x6a3038), 0.5 + 0.5 * noise(x * 0.4, y * 0.6, z * 0.4)), [[-2.4, 6.4, -12, 8, 1.4]], 0.8);

// One of ours: a lump somebody pressed into shape with two thumbs.
function hum(x, y, z) {
  const ax = abs(x);
  let d = su(ell(x, y, z, [0, 0.46, 0], [0.56, 0.48, 0.5]), ell(x, y, z, [0.02, 0.86, 0.02], [0.4, 0.4, 0.37]), 0.3);
  d = su(d, ell(ax, y, z, [0.3, 0.07, 0.14], [0.2, 0.12, 0.26]), 0.1);
  d = su(d, cone(ax, y, z, [0.4, 0.62, 0.12], [0.34, 0.5, 0.52], 0.12, 0.1), 0.12);
  d = su(d, ell(ax, y, z, [0.33, 0.5, 0.56], [0.11, 0.12, 0.1]), 0.06);
  d = su(d, cone(ax, y, z, [0.2, 1.14, 0], [0.42, 1.42, -0.06], 0.1, 0.06), 0.12);
  d = su(d, ell(ax, y, z, [0.44, 1.46, -0.06], [0.13, 0.12, 0.12]), 0.05);
  d = sx(d, -ell(ax, y, z, [0.165, 0.95, 0.36], [0.135, 0.15, 0.12]), 0.05);
  d = su(d, cone(ax, y, z, [0.06, 1.16, 0.36], [0.27, 1.09, 0.32], 0.03, 0.035), 0.04);
  d = sx(d, -(hypot(max(0, ax - 0.07), y - 0.74 + 0.9 * x * x, z - 0.42) - 0.028), 0.03);
  return d + 0.012 * noise(x * 4, y * 4, z * 4) + 0.006 * noise(x * 11, y * 11, z * 11);
}
if (what === 'hum') finish('hum.bin', hum, [-0.9, -0.2, -0.8], [0.9, 1.8, 0.9], 0.03, (x, y, z) => lerp3(lerp3(C3(0xb9d8bd), C3(0x9fc6b0), 0.5 + 0.5 * noise(x * 3, y * 3, z * 3)), C3(0xf0dcb4), step(0.42, 0.3, hypot(x, (y - 0.42) * 0.9)) * step(0.2, 0.4, z)), [], 0.12);
