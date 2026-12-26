// Cuts what stands still into pieces the camera can skip. In: one long geometry of one material. Out: [{ geometry, coarse, tier, sphere }]; coarse = the same with corners snapped to a 14 cm grid, for far away (or null).
// It finds what hangs together (a screw, a rail, a deck), sorts it by size into tiers and by place into cells. Small things are only drawn when near.
import { BufferAttribute, BufferGeometry } from 'three';
// up to this radius (m), size of a cell (m), throws a shadow
export const TIERS = [[0.07, 14, false], [0.16, 16, true], [0.35, 24, true], [0.9, 32, true], [Infinity, 34, true]];
// How far something of this radius is drawn: always about the same size on the screen when it goes. From 1.3 m on: always.
export const reachOf = (r) => (r > 1.3 ? Infinity : 7 + r * 85);
const { floor, hypot, imul, max, min, round } = Math;
export function chunks(g) {
  const P = g.attributes.position.array, A = g.attributes.normal.array, E = g.attributes.edge.array, I = g.index.array, n = P.length / 3, up = new Int32Array(n); let bits = 4; while (1 << bits < n * 2) bits++;
  // Corners at the same place belong together, also where a hard edge doubled them.
  const table = new Int32Array(1 << bits).fill(-1), mask = (1 << bits) - 1, K = 2000;
  for (let i = 0; i < n; i++) { const a = round(P[i * 3] * K), b = round(P[i * 3 + 1] * K), c = round(P[i * 3 + 2] * K); let h = (imul(a, 73856093) ^ imul(b, 19349663) ^ imul(c, 83492791)); h = (h ^ (h >>> 15)) & mask; for (;;) { const j = table[h]; if (j < 0) { table[h] = i; up[i] = i; break; } if (round(P[j * 3] * K) === a && round(P[j * 3 + 1] * K) === b && round(P[j * 3 + 2] * K) === c) { up[i] = j; break; } h = (h + 1) & mask; } }
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a, b) => { a = root(a); b = root(b); if (a !== b) up[max(a, b)] = min(a, b); };
  for (let t = 0; t < I.length; t += 3) { join(I[t], I[t + 1]); join(I[t], I[t + 2]); }
  const box = new Map(); for (let i = 0; i < n; i++) { const r = root(i); let b = box.get(r); if (!b) box.set(r, (b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity, null])); for (let k = 0; k < 3; k++) { const v = P[i * 3 + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; } }
  const cells = new Map(); for (const b of box.values()) { const r = hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2, tier = TIERS.findIndex((t) => r <= t[0]), c = TIERS[tier][1], at = r > c ? 'whole' : [0, 1, 2].map((k) => floor((b[k] + b[k + 3]) / 2 / c)).join(), key = tier + '|' + at; b[6] = cells.get(key); if (!b[6]) cells.set(key, (b[6] = { tier, tris: [] })); }
  for (let t = 0; t < I.length; t += 3) box.get(root(I[t]))[6].tris.push(t);
  const now = new Int32Array(n).fill(-1), out = [];
  for (const { tier, tris } of cells.values()) {
    const used = [], index = new Uint32Array(tris.length * 3); let w = 0; for (const t of tris) for (let k = 0; k < 3; k++) { const v = I[t + k]; if (now[v] < 0) { now[v] = used.length; used.push(v); } index[w++] = now[v]; }
    const p = new Float32Array(used.length * 3), a = new Float32Array(used.length * 3), e = new Float32Array(used.length); used.forEach((v, i) => { for (let k = 0; k < 3; k++) { p[i * 3 + k] = P[v * 3 + k]; a[i * 3 + k] = A[v * 3 + k]; } e[i] = E[v]; now[v] = -1; });
    if (!tris.length) continue; const o = new BufferGeometry(); o.setAttribute('position', new BufferAttribute(p, 3)); o.setAttribute('normal', new BufferAttribute(a, 3)); o.setAttribute('edge', new BufferAttribute(e, 1)); o.setIndex(new BufferAttribute(used.length < 65536 ? new Uint16Array(index) : index, 1)); o.computeBoundingSphere(); out.push({ geometry: o, coarse: tier > 2 && tris.length > 150 ? coarser(o, 0.14) : null, tier, sphere: o.boundingSphere, tris: tris.length });
  }
  return out;
}
// Corners in the same little cube that look the same way become one; triangles that lost a corner go.
export function coarser(g, grid) {
  const P = g.attributes.position.array, A = g.attributes.normal.array, E = g.attributes.edge.array, I = g.index.array, n = P.length / 3, to = new Int32Array(n), seen = new Map(), p = [], a = [], e = [], k = [];
  for (let i = 0; i < n; i++) { const x = round(P[i * 3] / grid) + 2048, y = round(P[i * 3 + 1] / grid) + 2048, z = round(P[i * 3 + 2] / grid) + 2048, key = ((x * 4096 + y) * 4096 + z) * 27 + (round(A[i * 3]) + 1) * 9 + (round(A[i * 3 + 1]) + 1) * 3 + round(A[i * 3 + 2]) + 1; let v = seen.get(key); if (v === undefined) { seen.set(key, (v = e.length)); p.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); a.push(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]); e.push(E[i]); } to[i] = v; }
  const cube = (v) => (round(p[v * 3] / grid) * 4096 + round(p[v * 3 + 1] / grid)) * 4096 + round(p[v * 3 + 2] / grid);
  for (let t = 0; t < I.length; t += 3) { const u = to[I[t]], v = to[I[t + 1]], w = to[I[t + 2]], cu = cube(u), cv = cube(v), cw = cube(w); if (cu !== cv && cv !== cw && cu !== cw) k.push(u, v, w); }
  if (k.length > I.length * 0.75) return null; const o = new BufferGeometry(); o.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); o.setAttribute('normal', new BufferAttribute(new Float32Array(a), 3)); o.setAttribute('edge', new BufferAttribute(new Float32Array(e), 1)); o.setIndex(k); o.boundingSphere = g.boundingSphere; return o;
}
