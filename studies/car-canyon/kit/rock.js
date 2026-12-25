// Cast toy blocks for cliffs, steps and buttes. A block is a set of cutting planes, so its faces stay flat however odd it is.
//   const q = quarry(kit), pile = new q.Pile();
//   pile.add(q.shape({ w, h, d, lean, cut, brow, roof }), q.stand(x, y, z, turn), { kind: 'teal', seed: 3, seam: .4, screws: [...], panels: [...] });
//   parts.push(...pile.take())
// shape(): stands on y 0. lean [left, right, front, back] per metre of height, cut [front left, front right, back right, back left] corners,
//   brow: the same four sides broken at the top, roof [x, z] slope of the top.
// add(): bevel  width of the worn edge        double  width of the broad chamfer behind it (0: none)     chips  broken corners   nicks  knocks per metre of edge
//   dents  soft hits in the faces   seam  height (0..1) of the casting seam   panels [{ toward, inset, sunk }]  a groove around a face, or a sunk field
//   screws [{ r, toward, u, v } or { r, from, dir }]   plain: true  few triangles, for far away
// any(pile, matrix, { w, h, d, seed, kind, lean }) makes a new block out of every seed, rubble(pile, matrix, { count, spread, size, seed }) small broken pieces.
// The materials look for an `edge` that climbs quickly: 1 on the middle line of a bevel, .25 beside it, 0 on the faces.
// pillar, slab, wedge, step, cluster (pile, matrix, { size, seed, kind }) are the finished single blocks: use them to build more canyon.
const { abs, atan2, cos, sin, max, min, PI, hypot, ceil } = Math;
export const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function quarry({ T, own }) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), plane = (n, p) => { n = n.clone().normalize(); return { n, d: n.dot(p) }; };
  const stand = (x, y, z, turn = 0, rx = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, turn, rz, 'YXZ')), V(1, 1, 1));
  function shape({ w, h, d, lean = [0.05, 0.05, 0.05, 0.05], cut = [0, 0, 0, 0], bias = 0, brow = [0, 0, 0, 0], browRise = 1, roof = [0, 0] }) {
    const planes = [], add = (x, y, z, px, py, pz) => planes.push(plane(V(x, y, z), V(px, py, pz))), a = w / 2, c = d / 2;
    add(0, -1, 0, 0, 0, 0); add(-roof[0], 1, -roof[1], 0, h, 0);
    [[-1, 0], [1, 0], [0, 1], [0, -1]].forEach(([x, z], i) => { add(x, lean[i], z, x * a, 0, z * c); if (brow[i]) { const top = h + x * roof[0] * a + z * roof[1] * c - brow[i] * browRise, inn = lean[i] * top; add(x * browRise, 1, z * browRise, x * (a - inn), top, z * (c - inn)); } });
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([x, z], i) => { if (!cut[i]) return; const t = PI / 4 + bias * (i % 2 ? 1 : -1), nx = x * cos(t), nz = z * sin(t), l = (lean[x < 0 ? 0 : 1] + lean[z > 0 ? 2 : 3]) * 0.6; add(nx, l, nz, x * a - nx * cut[i] * 0.707, 0, z * c - nz * cut[i] * 0.707); });
    return planes;
  }
  // Corners and faces that the planes leave over.
  function solid(planes) {
    const P = [], N = planes.length, ids = planes.map(() => []);
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const a = planes[i].n, b = planes[j].n, cx = a.y * b.z - a.z * b.y, cy = a.z * b.x - a.x * b.z, cz = a.x * b.y - a.y * b.x;
      for (let k = j + 1; k < N; k++) {
        const c = planes[k].n, det = cx * c.x + cy * c.y + cz * c.z; if (abs(det) < 1e-4) continue;
        const A = planes[i].d, B = planes[j].d, C = planes[k].d, p = V((A * (b.y * c.z - b.z * c.y) + B * (c.y * a.z - c.z * a.y) + C * cx) / det, (A * (b.z * c.x - b.x * c.z) + B * (c.z * a.x - c.x * a.z) + C * cy) / det, (A * (b.x * c.y - b.y * c.x) + B * (c.x * a.y - c.y * a.x) + C * cz) / det);
        let out = false; for (const q of planes) if (q.n.x * p.x + q.n.y * p.y + q.n.z * p.z > q.d + 1e-5) { out = true; break; } if (out) continue;
        let id = P.findIndex((q) => q.distanceToSquared(p) < 1e-6); if (id < 0) id = P.push(p) - 1; for (const f of [i, j, k]) if (!ids[f].includes(id)) ids[f].push(id);
      }
    }
    const faces = []; let short = 1e9; const w = V();
    planes.forEach(({ n }, i) => { const l = ids[i]; if (l.length < 3) return; const mid = l.reduce((s, q) => s.add(P[q]), V()).divideScalar(l.length), u = P[l[0]].clone().sub(mid).normalize(), v = V().crossVectors(n, u), turn = new Map(l.map((q) => [q, atan2(w.copy(P[q]).sub(mid).dot(v), w.dot(u))])); l.sort((x, y) => turn.get(x) - turn.get(y)); l.forEach((q, k) => (short = min(short, P[q].distanceTo(P[l[(k + 1) % l.length]])))); faces.push({ n: n.clone(), mid, ids: l }); });
    return { P, faces, short };
  }
  const edges = (s) => { const m = new Map(); s.faces.forEach((f) => f.ids.forEach((p, i) => { const q = f.ids[(i + 1) % f.ids.length], k = p < q ? `${p},${q}` : `${q},${p}`; m.has(k) ? m.get(k).push(f) : m.set(k, [f]); })); return [...m].map(([k, f]) => ({ ends: k.split(',').map(Number), f })); };
  // Adds planes one by one, and leaves out those that would make slivers.
  function worked(planes, { double, chips, bevel, seed }) {
    const r = dice(seed * 7919 + 13), tight = bevel * 2.4; let list = planes.slice(), s = solid(list); const tryit = (p) => { const l = [...list, p], n = solid(l); if (n.short > min(tight, s.short * 0.999) && n.faces.length === l.length) { list = l; s = n; return true; } return false; };
    if (double) for (const { ends: [p, q], f: [f, g] } of edges(s)) { if (!g || r() > 0.6) continue; const c = f.n.dot(g.n); if ( c > 0.62 || f.n.y < -0.7 || g.n.y < -0.7 || s.P[p].distanceTo(s.P[q]) < double * 3) continue; const m = f.n.clone().multiplyScalar(0.8 + 0.4 * r()).addScaledVector(g.n, 0.8 + 0.4 * r()), a = plane(m, s.P[p]); a.d -= double * (0.45 + 0.5 * r()); m.normalize(); if (s.P.filter((v) => a.n.dot(v) > a.d).length <= 2) tryit(a); }
    for (let i = 0, k = 0; i < chips * 5 && k < chips; i++) { const p = s.P[(r() * s.P.length) | 0], near = s.faces.filter((f) => f.ids.includes(s.P.indexOf(p))); if (near.some((f) => f.n.y < -0.7) || p.y < 0) continue; const n = near.reduce((a, f) => a.addScaledVector(f.n, 0.5 + r()), V()), a = plane(n, p); a.d -= bevel * (1.6 + 3 * r()) * (double ? 1.3 : 1); if (tryit(a)) k++; }
    return s;
  }
  const clip = (L, nx, ny, d) => { const o = []; L.forEach((p, i) => { const q = L[(i + 1) % L.length], a = p[0] * nx + p[1] * ny - d, b = q[0] * nx + q[1] * ny - d; if (a <= 0) o.push(p); if (a <= 0 !== b <= 0) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return o; };
  const inset = (L, a) => { let o = L; L.forEach((p, i) => { const q = L[(i + 1) % L.length], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l, ny = (p[0] - q[0]) / l; o = clip(o, nx, ny, nx * p[0] + ny * p[1] - a); }); return o.filter((p, i) => { const q = o[(i + 1) % o.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 0.004; }); };
  const soften = (L, r) => L.flatMap((p, i) => { const n = L.length, a = L[(i + n - 1) % n], b = L[(i + 1) % n], la = hypot(a[0] - p[0], a[1] - p[1]), lb = hypot(b[0] - p[0], b[1] - p[1]), k = min(r, la * 0.35, lb * 0.35), s = [p[0] + ((a[0] - p[0]) / la) * k, p[1] + ((a[1] - p[1]) / la) * k], e = [p[0] + ((b[0] - p[0]) / lb) * k, p[1] + ((b[1] - p[1]) / lb) * k]; return [s, [(s[0] + e[0]) * 0.25 + p[0] * 0.5, (s[1] + e[1]) * 0.25 + p[1] * 0.5], e]; });
  const ways = (L) => L.map((p, i) => { const n = L.length, a = L[(i + n - 1) % n], b = L[(i + 1) % n], f = (s, e) => { const l = hypot(e[0] - s[0], e[1] - s[1]) || 1; return [-(e[1] - s[1]) / l, (e[0] - s[0]) / l]; }, m = f(a, p), k = f(p, b), t = max(0.4, 1 + m[0] * k[0] + m[1] * k[1]); return [(m[0] + k[0]) / t, (m[1] + k[1]) / t]; });
  const inside = (L, x, y, room) => L.every((p, i) => { const q = L[(i + 1) % L.length], l = hypot(q[0] - p[0], q[1] - p[1]) || 1; return ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) / l > room; });
  class Pile {
    kinds = {}; extra = []; bodies = [];
    add(planes, at, { kind = 'rock', seed = 1, bevel = 0.03, double = 0.07, chips = 2, nicks = 0.7, dents = 2, seam = 0, panels = [], screws = [], plain = false, body = true } = {}) {
      const s = plain ? solid(planes) : worked(planes, { double, chips, bevel, seed }), { P, faces } = s, r = dice(seed * 104729 + 7), K = (this.kinds[kind] ??= { pos: [], nor: [], edge: [], index: [] }), turn = new T.Matrix3().getNormalMatrix(at);
      const put = (p, n, e) => { K.pos.push(p.x, p.y, p.z); K.nor.push(n.x, n.y, n.z); K.edge.push(e); return K.pos.length / 3 - 1; }, tri = (a, b, c) => K.index.push(a, b, c), quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
      for (const p of P) p.applyMatrix4(at); for (const f of faces) { f.n.applyMatrix3(turn).normalize(); f.mid.applyMatrix4(at); f.d = f.n.dot(f.mid); f.v = UP.clone().addScaledVector(f.n, -f.n.y); if (f.v.lengthSq() < 0.05) f.v.set(0, 0, -1).addScaledVector(f.n, f.n.z); f.v.normalize(); f.u = V().crossVectors(f.v, f.n); f.holes = []; f.flat = (p) => { const q = p.clone().sub(f.mid); return [q.dot(f.u), q.dot(f.v)]; }; f.at = (u, v, h = 0) => f.mid.clone().addScaledVector(f.u, u).addScaledVector(f.v, v).addScaledVector(f.n, h); f.line = f.ids.map((i) => f.flat(P[i])); }
      if (body) this.bodies.push({ box: new T.Box3().setFromPoints(P), faces });
      const best = (to) => { const t = V(...to).normalize(); return faces.reduce((a, f) => (f.n.dot(t) > a.n.dot(t) ? f : a)); };
      for (const q of screws) {
        let f, uv; if (q.dir) { let near = 0; const o = V(...q.from), d = V(...q.dir); for (const g of faces) { const k = g.n.dot(d), t = (g.d - g.n.dot(o)) / k; if (k < 0 && t > near) [near, f] = [t, g]; } if (!f) continue; uv = f.flat(o.addScaledVector(d, near)); } else { f = best(q.toward); const us = f.line.map((p) => p[0]), vs = f.line.map((p) => p[1]); uv = [min(...us) + (max(...us) - min(...us)) * q.u, min(...vs) + (max(...vs) - min(...vs)) * q.v]; }
        for (let i = 0; i < 30 && !inside(f.line, ...uv, q.r * 1.5 + bevel * 2); i++) uv = uv.map((x) => x * 0.95);
        const free = inside(f.line, ...uv, q.r * 1.42 + bevel * 1.5); if (free) f.holes.push({ type: 'bore', x: uv[0], y: uv[1], r: q.r * 1.3 });
        const up = new T.Quaternion().setFromUnitVectors(UP, f.n).multiply(new T.Quaternion().setFromAxisAngle(UP, seed * 9.1 + uv[0])); bolt(this.extra, new T.Matrix4().compose(f.at(...uv, free ? -q.r * 0.1 : 0), up, V(1, 1, 1)), q.r);
      }
      for (const q of panels) { const f = best(q.toward); let L = inset(f.line, q.inset ?? 0.14); const vs = f.line.map((p) => p[1]), lo = min(...vs), hi = max(...vs); if (q.span) { L = clip(L, 0, 1, lo + (hi - lo) * q.span[1]); L = clip(L, 0, -1, -(lo + (hi - lo) * q.span[0])); } if (L.length < 3 || min(...[0, 1].map((k) => max(...L.map((p) => p[k])) - min(...L.map((p) => p[k])))) < (q.wide ?? 0.028) * 6) continue; L = soften(L, 0.05); if (f.holes.some((h) => h.line || !(inside(L, h.x, h.y, h.r * 1.1) || !inside(L, h.x, h.y, -h.r * 1.1)))) continue; f.holes.push({ type: q.sunk ? 'sunk' : 'groove', line: L, deep: q.deep ?? 0.028, wide: q.wide ?? 0.028 }); }
      if (!plain) for (let i = 0, k = 0; i < dents * 6 && k < dents; i++) { const f = faces[(r() * faces.length) | 0], us = f.line.map((p) => p[0]), vs = f.line.map((p) => p[1]), R = bevel * (2.6 + 4 * r() * r()), x = min(...us) + (max(...us) - min(...us)) * r(), y = min(...vs) + (max(...vs) - min(...vs)) * r(); if (f.n.y < -0.5 || !inside(f.line, x, y, R * 1.3 + bevel * 3) || f.holes.some((h) => (h.line ? inside(h.line, x, y, -R * 1.5) && !inside(h.line, x, y, R * 1.3 + 0.08) : hypot(h.x - x, h.y - y) < (h.r + R) * 1.35))) continue; f.holes.push({ type: 'dent', x, y, r: R, a: r() * 6 }); k++; }
      if (seam) this.seam(K, faces, P, at, seam, bevel);
      // Every edge: where its bevel is knocked wider. The list runs from the smaller corner number to the larger one.
      const E = new Map(), side = (p, q) => { const key = p < q ? `${p},${q}` : `${q},${p}`; let e = E.get(key); if (!e) { const L = P[p].distanceTo(P[q]), t = []; if (!plain) { const gap = bevel * 4, n = L > gap * 3 ? ceil(L / 0.55) : 0; for (let i = 1; i < n; i++) t.push([(i + 0.5 * (r() - 0.5)) / n, 0.8 + 0.55 * r(), 0.35]); let many = L * nicks; for (; many > r(); many--) { const w = (bevel * (1.2 + 2.6 * r())) / L, m = r(), k = 1.7 + 1.5 * r(); if ((m - w) * L < gap || (1 - m - w) * L < gap || t.some((x) => abs(x[0] - m) < w * 1.7)) continue; t.push([m - w, 0.95, 0.35], [m - w * 0.45, k, 0.02], [m + w * 0.35, k * (0.75 + 0.3 * r()), 0.06], [m + w, 1, 0.35]); } t.sort((a, b) => a[0] - b[0]); for (let i = t.length - 1; i >= 0; i--) if (t[i][0] * L < gap || (1 - t[i][0]) * L < gap || (i && t[i][0] - t[i - 1][0] < 0.004 / L)) t.splice(i, 1); } E.set(key, (e = { t, sides: [] })); } return [e, p < q]; };
      const caps = P.map(() => []), a = V(), b = V();
      for (const f of faces) {
        if (f.n.y < -0.97) { f.gone = true; }
        const L = f.ids.length, way = f.ids.map((q, i) => P[f.ids[(i + 1) % L]].clone().sub(P[q]).normalize()), inn = way.map((d) => V().crossVectors(f.n, d)), room = min(...f.ids.map((q, i) => inn[i].dot(a.copy(f.mid).sub(P[q])))), b1 = min(bevel, room * 0.4), b2 = min(b1 + bevel * 1.3, room * 0.75), corner = (w, e) => f.ids.map((q, i) => { const m = inn[(i + L - 1) % L], k = inn[i]; return put(a.addVectors(m, k).multiplyScalar(w / max(0.25, 1 + m.dot(k))).add(P[q]), f.n, e); }), c1 = corner(b1, plain ? 0 : 0.25), c2 = plain ? c1 : corner(b2, 0), rim = [];
        for (let i = 0; i < L; i++) {
          const j = (i + 1) % L, p = f.ids[i], q = f.ids[j], [e, fwd] = side(p, q), ts = fwd ? e.t : e.t.map(([t, k, u]) => [1 - t, k, u]).reverse(), one = [c1[i]], two = [c2[i]];
          for (const [t, k] of ts) { a.copy(P[p]).lerp(P[q], t); one.push(put(b.copy(a).addScaledVector(inn[i], min(b1 * k, room * 0.55)), f.n, 0.25)); two.push(put(b.copy(a).addScaledVector(inn[i], min(b1 * k + b2 - b1, room * 0.75)), f.n, 0)); }
          one.push(c1[j]); two.push(c2[j]); if (!plain && !f.gone) for (let k = 1; k < one.length; k++) quad(one[k - 1], one[k], two[k], two[k - 1]); rim.push(...two.slice(0, -1)); e.sides.push({ row: fwd ? one : one.slice().reverse(), n: f.n, fwd, f }); caps[p].push({ v: c1[i], n: f.n, f });
        }
        if (!f.gone) this.fill(K, put, tri, f, rim, 0, f.holes);
      }
      const where = (i, v) => v.fromArray(K.pos, i * 3);
      for (const [key, { t, sides }] of E) { let [x, y] = sides;
        if (!y) continue; if (!x.fwd) [x, y] = [y, x]; const [p, q] = key.split(',').map(Number); if (x.f.gone || y.f.gone) continue;
        if (plain) { for (let k = 1; k < x.row.length; k++) quad(x.row[k], x.row[k - 1], y.row[k - 1], y.row[k]); continue; }
        const n = V().addVectors(x.n, y.n).normalize(), spots = [[0, 1, 0.35], ...t, [1, 1, 0.35]], mid = spots.map(([u, , lift], k) => { where(x.row[k], a); where(y.row[k], b); const m = a.clone().add(b).multiplyScalar(0.5), e = P[p].clone().lerp(P[q], u), along = P[q].clone().sub(P[p]).normalize(); e.addScaledVector(along, m.clone().sub(e).dot(along)); return put(m.lerp(e, lift), n, 1); });
        for (let k = 1; k < mid.length; k++) { quad(x.row[k], x.row[k - 1], mid[k - 1], mid[k]); quad(mid[k], mid[k - 1], y.row[k - 1], y.row[k]); }
        x.f.mids ??= new Map(); for (const [c, m] of [[p, mid[0]], [q, mid.at(-1)]]) for (const [g, h] of [[x.f, y.f], [y.f, x.f]]) { g.mids ??= new Map(); g.mids.set(c + ':' + faces.indexOf(h), m); }
      }
      caps.forEach((c, p) => {
        if (c.length < 3 || c.some((x) => x.f.gone)) return; const n = c.reduce((q, x) => q.add(x.n), V()).normalize(), u = c[0].n.clone().addScaledVector(n, -n.dot(c[0].n)).normalize(), v = V().crossVectors(n, u); c.sort((x, y) => atan2(x.n.dot(v), x.n.dot(u)) - atan2(y.n.dot(v), y.n.dot(u)));
        if (plain) { for (let i = 2; i < c.length; i++) tri(c[0].v, c[i - 1].v, c[i].v); return; }
        const m = c.reduce((q, x) => q.add(where(x.v, a)), V()).divideScalar(c.length).lerp(P[p], 0.22), o = put(m, n, 1); c.forEach((x, i) => { const y = c[(i + 1) % c.length], e = x.f.mids?.get(p + ':' + faces.indexOf(y.f)); if (e === undefined) return tri(o, x.v, y.v); tri(o, x.v, e); tri(o, e, y.v); });
      });
      return { P, faces };
    }
    // Fills a flat outline; holes in it become dents, grooves, sunk fields or the bore of a screw.
    fill(K, put, tri, f, rim, depth, holes) {
      const p3 = new T.Vector3(), flat = rim.map((i) => f.flat(p3.fromArray(K.pos, i * 3))).map(([x, y]) => new T.Vector2(x, y)), all = [...rim], H = []; const outer = holes.filter((h) => !holes.some((g) => g !== h && g.line && !h.line && inside(g.line, h.x, h.y, 0)));
      const row = (L, W, [i, h, t, e]) => L.map(([x, y], k) => { const w = W[k], l = hypot(...w) || 1, n = f.n.clone().multiplyScalar(Math.sqrt(1 - t * t)).addScaledVector(f.u, (w[0] / l) * t).addScaledVector(f.v, (w[1] / l) * t); return put(f.at(x + w[0] * i, y + w[1] * i, depth + h), n, e); }), strip = (A, B) => A.forEach((_, i) => { const j = (i + 1) % A.length; tri(A[i], A[j], B[j]); tri(A[i], B[j], B[i]); });
      const run = (L, profile, W = ways(L)) => { const rows = profile.map((q) => row(L, W, q)); for (let i = 1; i < rows.length; i++) strip(rows[i - 1], rows[i]); H.push(L.map(([x, y]) => new T.Vector2(x, y)).reverse()); all.push(...rows[0].slice().reverse()); return rows.at(-1); }, close = (A) => { for (let i = 2; i < A.length; i++) tri(A[0], A[i - 1], A[i]); };
      for (const h of outer) {
        if (h.type === 'bore') close(run(ring(h.x, h.y, h.r, 18), [[0, 0, 0, 0], [h.r * 0.02, 0, 0, 1], [h.r * 0.07, -h.r * 0.05, 0.75, 1], [h.r * 0.1, -h.r * 0.11, 0.3, 0], [h.r * 0.13, -h.r * 0.115, 0, 0]]));
        else if (h.type === 'dent') { const R = h.r, L = ring(h.x, h.y, R, 14).map(([x, y], i) => { const k = 1 + 0.13 * sin(i * 0.9 + h.a) + 0.07 * sin(i * 1.8 + h.a * 3); return [h.x + (x - h.x) * k, h.y + (y - h.y) * k]; }); close(run(L, [[0, 0, 0, 0], [R * 0.3, -R * 0.022, 0.14, 0.15], [R * 0.62, -R * 0.07, 0.12, 0], [R * 0.85, -R * 0.082, 0.03, 0]], L.map(([x, y]) => [(h.x - x) / R, (h.y - y) / R]))); }
        else { const { line: L, deep: d, wide: w } = h, down = [[-0.012, 0, 0, 0], [0, 0, 0.1, 1], [0.008, -0.008, 0.75, 1], [0.013, -d, 0.6, 0]], last = run(L, h.type === 'sunk' ? [...down, [0.03, -d, 0, 0]] : [...down, [0.013 + w, -d, -0.6, 0], [0.018 + w, -0.008, -0.75, 1], [0.026 + w, 0, -0.1, 1], [0.04 + w, 0, 0, 0]]); this.fill(K, put, tri, f, last, h.type === 'sunk' ? depth - d : depth, holes.filter((g) => !g.line && inside(L, g.x, g.y, 0))); }
      }
      const pts = [...flat, ...H.flat()]; for (const [a, b, c] of T.ShapeUtils.triangulateShape(flat, H)) { const A = pts[a], B = pts[b], C = pts[c], s = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x); if (abs(s) < 1e-10) continue; s > 0 ? tri(all[a], all[b], all[c]) : tri(all[a], all[c], all[b]); }
    }
    // The line where the two halves of the mould met: a low ridge around the block.
    seam(K, faces, P, at, share, bevel) {
      let lo = 1e9, hi = -1e9; for (const p of P) { lo = min(lo, p.y); hi = max(hi, p.y); } const y = lo + (hi - lo) * share, k = 0.008, h = 0.005;
      for (const f of faces) {
        if (abs(f.n.y) > 0.6) continue; const c = []; f.ids.forEach((q, i) => { const a = P[q], b = P[f.ids[(i + 1) % f.ids.length]]; if (a.y < y !== b.y < y) c.push(a.clone().lerp(b, (y - a.y) / (b.y - a.y))); }); if (c.length !== 2) continue; let [a, b] = c; if (b.clone().sub(a).dot(f.u) < 0) [a, b] = [b, a]; const L = a.distanceTo(b); if (L < bevel * 4) continue;
        const [ua, va] = f.flat(a), [ub, vb] = f.flat(b), s = bevel * 0.7, put = (u, v, hh, n, e) => { const p = f.at(u, v, hh); K.pos.push(p.x, p.y, p.z); K.nor.push(n.x, n.y, n.z); K.edge.push(e); return K.pos.length / 3 - 1; };
        if (f.holes.some((q) => (q.line ? q.line.some((p) => p[1] < va) && q.line.some((p) => p[1] > va) : abs(q.y - va) < q.r * 1.3))) continue;
        const R = [[-k, -0.003, -0.8, 0], [-k * 0.4, h, -0.3, 0.3], [k * 0.4, h, 0.3, 0.3], [k, -0.003, 0.8, 0]].map(([v, hh, t, e]) => { const n = f.n.clone().multiplyScalar(Math.sqrt(1 - t * t)).addScaledVector(f.v, t); return [put(ua + s, va + v, hh, n, e), put(ub - s, vb + v, hh, n, e)]; }); for (let i = 1; i < 4; i++) K.index.push(R[i - 1][0], R[i - 1][1], R[i][1], R[i - 1][0], R[i][1], R[i][0]);
      }
    }
    // Height of the highest block under or over (x, z), or -Infinity.
    height(x, z) { let y = -Infinity; for (const { box, faces } of this.bodies) { if (x < box.min.x || x > box.max.x || z < box.min.z || z > box.max.z) continue; let t = 1e9, ok = true; for (const { n, d } of faces) { const s = d - n.x * x - n.z * z; if (n.y > 1e-3) t = min(t, s / n.y); else if (abs(n.y) <= 1e-3 && s < 0) ok = false; } for (const { n, d } of faces) if (n.y < -1e-3 && (d - n.x * x - n.z * z) / n.y > t) ok = false; if (ok) y = max(y, t); } return y; }
    take(name = 'blocks') { const out = Object.entries(this.kinds).map(([kind, k]) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(k.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(k.nor, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(k.edge, 1)); g.setIndex(k.index); return own(kind, `${name} ${kind}`, g); }); out.push(...this.extra); this.kinds = {}; this.extra = []; return out; }
  }
  const ring = (x, y, r, n) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]);
  // A domed screw with a real cross cut into it. `m`: its foot, looking up (+y).
  function bolt(parts, m, r) {
    const N = 28, S = { pos: [], nor: [], edge: [], index: [] }, D = { pos: [], nor: [], edge: [], index: [] }, put = (o, p, n, e) => { const a = V(...p).applyMatrix4(m), b = V(...n).transformDirection(m); o.pos.push(a.x, a.y, a.z); o.nor.push(b.x, b.y, b.z); o.edge.push(e); return o.pos.length / 3 - 1; };
    const line = [[1, -0.1, 1, 0, 0], [1, 0.1, 0.95, 0.2, 0.3], [0.97, 0.2, 0.8, 0.6, 1], [0.86, 0.33, 0.6, 0.8, 0.5], [0.66, 0.46, 0.38, 0.92, 0]], rows = line.map(([q, y, a, b, e]) => ring(0, 0, 1, N).map(([x, z]) => put(S, [x * q * r, y * r, -z * r * q], [x * a, b, -z * a], e)));
    for (let k = 1; k < rows.length; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, A = rows[k - 1], B = rows[k]; S.index.push(A[i], A[j], B[j], A[i], B[j], B[i]); }
    const w = 0.12, l = 0.46, c = [[l, -w], [l, w], [w * 1.25, w * 1.25], [w, l], [-w, l], [-w * 1.25, w * 1.25], [-l, w], [-l, -w], [-w * 1.25, -w * 1.25], [-w, -l], [w, -l], [w * 1.25, -w * 1.25]], dome = (q) => 0.46 + 0.115 * (1 - (q / 0.66) ** 2);
    const lip = c.map(([x, y]) => put(S, [x * r, dome(hypot(x, y)) * r, -y * r], [x * 0.5, 1, -y * 0.5], 0.8)), all = [...rows.at(-1), ...lip.slice().reverse()], O = ring(0, 0, 0.66, N).map((p) => new T.Vector2(...p)), I = c.map((p) => new T.Vector2(...p)).reverse(), pts = [...O, ...I];
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(O, [I])) { const A = pts[a], B = pts[b], C = pts[d], s = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x); s > 0 ? S.index.push(all[a], all[b], all[d]) : S.index.push(all[a], all[d], all[b]); }
    c.forEach((p, i) => { const q = c[(i + 1) % 12], n = [-(q[1] - p[1]), 0, -(q[0] - p[0])], y = (o) => dome(hypot(...o)) * r, k = 0.72, a = put(D, [p[0] * r, y(p), -p[1] * r], n, 0), b = put(D, [q[0] * r, y(q), -q[1] * r], n, 0), d = put(D, [q[0] * k * r, 0.2 * r, -q[1] * k * r], n, 0), e = put(D, [p[0] * k * r, 0.2 * r, -p[1] * k * r], n, 0); D.index.push(a, b, d, a, d, e); const o = put(D, [0, 0.2 * r, 0], [0, 1, 0], 0), f = put(D, [p[0] * k * r, 0.2 * r, -p[1] * k * r], [0, 1, 0], 0), g = put(D, [q[0] * k * r, 0.2 * r, -q[1] * k * r], [0, 1, 0], 0); D.index.push(o, f, g); });
    for (const [o, kind, name] of [[S, 'steel', 'screw'], [D, 'dark', 'cross']]) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.nor, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(o.edge, 1)); g.setIndex(o.index); parts.push(own(kind, name, g)); }
  }
  // ---- finished single blocks. `m` puts the middle of the foot, `size` scales.
  const one = (pile, m, o, size, more) => pile.add(shape({ ...o, w: o.w * size, h: o.h * size, d: o.d * size, cut: o.cut?.map((x) => x * size), brow: o.brow?.map((x) => x * size) }), m, { bevel: 0.017 * size ** 0.5, double: 0.034 * size, ...more });
  const pillar = (pile, m, { size = 1, seed = 1, kind = 'teal' } = {}) => {
    one(pile, m, { w: 0.62, d: 0.6, h: 0.52, lean: [0.05, 0.06, 0.06, 0.04], cut: [0.06, 0.15, 0.08, 0.1], brow: [0.04, 0, 0.05, 0.05] }, size, { kind: kind === 'teal' ? 'rock' : 'teal', seed: seed + 1, seam: 0.45, dents: 3 });
    one(pile, m.clone().multiply(stand(0.01 * size, 0.505 * size, -0.01 * size, 0.07)), { w: 0.52, d: 0.5, h: 0.95, lean: [0.07, 0.05, 0.08, 0.05], cut: [0.04, 0.13, 0.1, 0.05], bias: 0.15, brow: [0, 0.1, 0.07, 0.04], roof: [-0.14, 0.03] }, size, { kind, seed, chips: 3, dents: 4, screws: [{ r: 0.045 * size, toward: [0, 0, 1], u: 0.3, v: 0.87 }], panels: [{ toward: [0, 0, 1], inset: 0.055 * size, span: [0.06, 0.56], deep: 0.014, wide: 0.012 }] });
  };
  const slab = (pile, m, { size = 1, seed = 2, kind = 'rock' } = {}) => one(pile, m, { w: 0.86, d: 0.72, h: 0.4, lean: [0.12, 0.2, 0.2, 0.1], cut: [0.06, 0.24, 0.1, 0.2], bias: -0.15, brow: [0, 0.07, 0.11, 0.05], roof: [0.05, -0.04] }, size, { kind, seed, chips: 4, dents: 5, seam: 0.36, screws: [{ r: 0.045 * size, toward: [0, 0, 1], u: 0.18, v: 0.66 }] });
  const wedge = (pile, m, { size = 1, seed = 3, kind = 'rock' } = {}) => one(pile, m, { w: 0.66, d: 0.6, h: 1.05, lean: [0.34, -0.1, 0.1, 0.06], cut: [0.05, 0.16, 0.12, 0.1], bias: 0.1, brow: [0.07, 0, 0.12, 0.05], roof: [-0.2, 0.05] }, size, { kind, seed, chips: 4, dents: 3, panels: [{ toward: [0, 0, 1], inset: 0.06 * size, span: [0.08, 0.7], sunk: true, deep: 0.016, wide: 0.012 }] });
  const step = (pile, m, { size = 1, seed = 4, kind = 'teal' } = {}) => { one(pile, m, { w: 0.7, d: 0.76, h: 0.2, lean: [0.1, 0.08, 0.14, 0.05], cut: [0.12, 0.08, 0.1, 0.12], brow: [0.03, 0.03, 0.045, 0.03] }, size, { kind, seed, chips: 3, dents: 3 }); one(pile, m.clone().multiply(stand(-0.03 * size, 0.19 * size, -0.14 * size, -0.05)), { w: 0.56, d: 0.42, h: 0.19, lean: [0.1, 0.14, 0.16, 0.05], cut: [0.09, 0.12, 0.05, 0.05], brow: [0.03, 0.04, 0.04, 0.03], roof: [0.03, 0] }, size, { kind: kind === 'teal' ? 'rock' : 'teal', seed: seed + 5, chips: 3, dents: 2, screws: [{ r: 0.034 * size, toward: [0, 0, 1], u: 0.8, v: 0.5 }] }); };
  const cluster = (pile, m, { size = 1, seed = 5, kind = 'rock' } = {}) => {
    const other = kind === 'teal' ? 'rock' : 'teal', put = (x, z, t, o, more) => one(pile, m.clone().multiply(stand(x * size, 0, z * size, t)), o, size, more);
    put(-0.1, -0.16, 0.12, { w: 0.42, d: 0.42, h: 0.86, lean: [0.05, 0.08, 0.06, 0.05], cut: [0.12, 0.08, 0.1, 0.07], brow: [0.05, 0.05, 0.07, 0.04], roof: [-0.15, 0] }, { kind: other, seed, chips: 3, screws: [{ r: 0.038 * size, toward: [0, 0, 1], u: 0.4, v: 0.86 }] });
    put(0.2, 0.02, -0.2, { w: 0.4, d: 0.46, h: 0.55, lean: [0.03, 0.14, 0.1, 0.05], cut: [0, 0.13, 0.08, 0.05], brow: [0.03, 0, 0.07, 0.04], roof: [-0.24, 0.04] }, { kind, seed: seed + 2, chips: 3 });
    put(-0.13, 0.22, 0.3, { w: 0.4, d: 0.3, h: 0.27, lean: [0.12, 0.1, 0.2, 0.05], cut: [0.09, 0, 0.04, 0.04], brow: [0, 0.03, 0.045, 0], roof: [0.08, 0] }, { kind, seed: seed + 3, chips: 3 });
  };
  // Any other block, by its size in metres: the seed decides about corners, slopes, seam and dents. `lean` 0..1: how strongly it leans.
  const any = (pile, m, { w = 0.7, h = 0.8, d = 0.6, seed = 1, kind = 'rock', lean = 0.5, ...more } = {}) => {
    const r = dice(seed * 6131 + 5), s = min(w, d), corner = (p) => (r() < p ? s * (0.07 + 0.22 * r()) : 0), top = (p) => (r() < p ? min(s, h) * (0.06 + 0.12 * r()) : 0), tilt = r() < 0.35 ? (r() - 0.5) * 0.45 * lean : 0, side = () => (0.02 + 0.13 * r()) * lean;
    return pile.add(shape({ w, h, d, lean: [side() + tilt, side() - tilt, side() * 1.3, side()], cut: [corner(0.6), corner(0.7), corner(0.45), corner(0.45)], bias: (r() - 0.5) * 0.4, brow: [top(0.5), top(0.5), top(0.75), top(0.4)], browRise: 0.8 + 0.6 * r(), roof: [(r() - 0.5) * 0.4, (r() - 0.6) * 0.16] }), m, { kind, seed, bevel: 0.02 * min(1.8, max(0.35, s)) ** 0.6, double: s * 0.05, chips: s < 0.2 ? 1 : 2 + ((r() * 3) | 0), dents: s < 0.2 ? 0 : 3, seam: s > 0.35 && r() < 0.4 ? 0.25 + 0.4 * r() : 0, ...more });
  };
  // A handful of broken pieces around the point `m`, within `spread` metres.
  const rubble = (pile, m, { count = 5, spread = 0.3, size = 0.12, seed = 1, kinds = ['rock', 'teal'] } = {}) => {
    const r = dice(seed * 3571 + 3); for (let i = 0; i < count; i++) { const a = i * 2.4 + r(), q = spread * Math.sqrt((i + 0.3) / count), s = size * (0.45 + 0.75 * r()); any(pile, m.clone().multiply(stand(cos(a) * q, -s * 0.1, sin(a) * q, r() * 6, (r() - 0.5) * 0.35, (r() - 0.5) * 0.35)), { w: s * (0.9 + 0.7 * r()), h: s * (0.6 + 0.5 * r()), d: s, seed: seed * 17 + i, kind: kinds[r() < 0.65 ? 0 : 1 % kinds.length], nicks: 0, body: false }); }
  };
  return { V, any, rubble, shape, solid, stand, Pile, bolt, dice, pillar, slab, wedge, step, cluster };
}
