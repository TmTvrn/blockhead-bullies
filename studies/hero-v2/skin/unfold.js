// Lays every painted part of him out flat in one square, so that one set of maps holds the whole toy.
// Each piece of skin is nearly flat, buried pieces get few texels, and the frame of the normal map is
// worked out in bake.js, so no seam can show between pieces.
import * as T from 'three';
const { max, min, ceil, abs, sin, cos, PI } = Math;
const V = () => new T.Vector3();

// `items` is a list of { geometry, dense } where dense is a weight for how closely he is looked at there.
export function unfold(items, size, pad = 4) {
  const charts = []; let mark = 0;
  items.forEach((item, which) => {
    const g = item.geometry, P = g.attributes.position, I = g.index.array, n = I.length / 3, mine = new Int32Array(n).fill(-1), nor = new Float32Array(n * 3), area = new Float32Array(n), D = g.attributes.shade;
    const a = V(), b = V(), c = V(), x = V(), edge = new Map(), near = new Int32Array(n * 3).fill(-1);
    for (let t = 0; t < n; t++) {
      a.fromBufferAttribute(P, I[t * 3]); b.fromBufferAttribute(P, I[t * 3 + 1]).sub(a); c.fromBufferAttribute(P, I[t * 3 + 2]).sub(a);
      x.crossVectors(b, c); area[t] = x.length() / 2; x.normalize().toArray(nor, t * 3);
      for (let e = 0; e < 3; e++) {
        const p = I[t * 3 + e], q = I[t * 3 + ((e + 1) % 3)], k = p < q ? p * 1048576 + q : q * 1048576 + p, o = edge.get(k);
        if (o === undefined) edge.set(k, t * 3 + e); else (near[t * 3 + e] = (o / 3) | 0), (near[o] = t);
      }
    }
    const lay = (l, u, v, level) => {
      const ids = [...new Set(l.flatMap((t) => [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]]))];
      let best = null;
      for (let k = 0; k < 16; k++) {
        const s = sin((k / 32) * PI), o = cos((k / 32) * PI), at = new Float32Array(ids.length * 2);
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        ids.forEach((i, j) => { a.fromBufferAttribute(P, i); const p = a.dot(u), q = a.dot(v), X = p * o - q * s, Y = p * s + q * o; at[j * 2] = X; at[j * 2 + 1] = Y; x0 = min(x0, X); x1 = max(x1, X); y0 = min(y0, Y); y1 = max(y1, Y); });
        if (!best || (x1 - x0) * (y1 - y0) < best.w * best.h) { for (let j = 0; j < at.length; j += 2) (at[j] -= x0), (at[j + 1] -= y0); best = { w: x1 - x0, h: y1 - y0, at }; }
      }
      if (best.h > best.w) { const { w, h, at } = best, r = new Float32Array(at.length); for (let j = 0; j < at.length; j += 2) (r[j] = at[j + 1]), (r[j + 1] = w - at[j]); best = { w: h, h: w, at: r }; }
      const full = l.reduce((s, t) => s + area[t], 0) / max(1e-9, best.w * best.h);
      // Rings and hooks leave their middle empty: cut them across, up to four times.
      if (full < 0.5 && l.length > 24 && level < 4) {
        const X = new Map(ids.map((i, j) => [i, best.at[j * 2]])), mid = (t) => X.get(I[t * 3]) + X.get(I[t * 3 + 1]) + X.get(I[t * 3 + 2]) < best.w * 1.5, p = l.filter(mid), q = l.filter((t) => !mid(t));
        if (p.length && q.length) { lay(p, u, v, level + 1); lay(q, u, v, level + 1); return; }
      }
      const deep = D ? ids.reduce((q, i) => q + D.getX(i), 0) / ids.length : 0;
      charts.push({ which, ids, list: l, ...best, k: (item.dense ?? 1) * (deep > 0.85 ? 0.3 : 1), area: l.reduce((s, t) => s + area[t], 0) });
    };
    for (const seed of [...area.keys()].sort((p, q) => area[q] - area[p])) {
      if (mine[seed] >= 0 || area[seed] < 1e-10) continue;
      const list = [seed], N = V().fromArray(nor, seed * 3), id = ++mark;
      mine[seed] = id;
      // Grow, then aim along the middle of what was found and grow once more from there.
      const grow = (lim) => { for (let i = 0; i < list.length; i++) for (let e = 0; e < 3; e++) { const t = near[list[i] * 3 + e]; if (t >= 0 && mine[t] < 0 && nor[t * 3] * N.x + nor[t * 3 + 1] * N.y + nor[t * 3 + 2] * N.z > lim) (mine[t] = id), list.push(t); } };
      grow(max(0.8, item.bend ?? 0));
      N.set(0, 0, 0); for (const t of list) N.addScaledVector(x.fromArray(nor, t * 3), area[t]); N.normalize();
      grow(item.bend ?? 0.55);
      const u = V().set(abs(N.x) < 0.9 ? 1 : 0, abs(N.x) < 0.9 ? 0 : 1, 0).cross(N).normalize();
      lay(list, u, V().crossVectors(N, u), 0);
    }
  });
  const order = [...charts].sort((p, q) => q.h * q.k - p.h * p.k);
  const pack = (s, put) => {
    let px = 0, py = 0, row = 0;
    for (const o of order) {
      const w = ceil(o.w * o.k * s) + 2 * pad, h = ceil(o.h * o.k * s) + 2 * pad;
      if (w > size) return false;
      if (px + w > size) (px = 0), (py += row), (row = 0);
      if (py + h > size) return false;
      if (put) (o.x = px + pad), (o.y = py + pad);
      px += w; row = max(row, h);
    }
    return true;
  };
  let lo = 1, hi = 4000;
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (pack(m)) lo = m; else hi = m; }
  pack(lo, true);
  const out = items.map((item, which) => {
    const g = item.geometry, I = g.index.array, from = [], uv = [], index = [];
    for (const o of charts) {
      if (o.which !== which) continue;
      const at = new Map();
      o.ids.forEach((id, j) => { at.set(id, from.length); from.push(id); uv.push((o.x + o.at[j * 2] * o.k * lo) / size, (o.y + o.at[j * 2 + 1] * o.k * lo) / size); });
      for (const t of o.list) index.push(at.get(I[t * 3]), at.get(I[t * 3 + 1]), at.get(I[t * 3 + 2]));
    }
    const pick = (q) => { const k = q.itemSize, d = new q.array.constructor(from.length * k); from.forEach((id, i) => { for (let j = 0; j < k; j++) d[i * k + j] = q.array[id * k + j]; }); return new T.BufferAttribute(d, k, q.normalized); };
    const r = new T.BufferGeometry();
    for (const [name, q] of Object.entries(g.attributes)) r.setAttribute(name, pick(q));
    for (const [name, qs] of Object.entries(g.morphAttributes)) r.morphAttributes[name] = qs.map(pick);
    r.morphTargetsRelative = g.morphTargetsRelative;
    r.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    r.setIndex(index);
    r.userData.from = from;
    return r;
  });
  const used = charts.reduce((s, o) => s + o.area * (o.k * lo) ** 2, 0) / size ** 2;
  const per = items.map((_, i) => { const c = charts.filter((o) => o.which === i); return [c.length, +(c.reduce((q, o) => q + (o.w * o.k * lo + 2 * pad) * (o.h * o.k * lo + 2 * pad), 0) / size ** 2).toFixed(4)]; });
  return { geometries: out, texels: lo, pieces: charts.length, used, per };
}
