// The far hill that carries the high road and Walker, with the niche of the fourth gear, and the smaller hills between.
import { GEARS, HEIGHT, HILLS, NICHE, headroom } from '../../layout.js';
export const info = { id: 'walker-hill', size: [36, 5.5, 20], triangles: 26000 };
const { sin, cos, PI, sqrt, max, min, hypot } = Math, BASE = HEIGHT.ground;
export function make({ T, Board, own }) {
  const gear = GEARS[3], hole = gear.radius * NICHE.wider, deep = gear.radius * 0.24,
    frame = new T.Matrix4().compose(new T.Vector3(...gear.at), new T.Quaternion().setFromEuler(new T.Euler(gear.lean, gear.turn, 0, 'YXZ')), new T.Vector3(1, 1, 1)), back = frame.clone().invert(), v = new T.Vector3();
  const egg = (h, x, z) => { const u = (x - h.at[0]) / h.wide, w = (z - h.at[2]) / h.deep, r2 = u * u + w * w; return r2 >= 1 ? BASE : min(BASE + (h.at[1] - BASE) * sqrt(1 - r2), headroom(x, z)); };
  const ground = (x, z) => max(...HILLS.walker.map((h) => egg(h, x, z)));
  const P = [], N = [], I = [];
  // In front of the niche's back wall there is no hill inside the circle: every triangle is cut along it.
  const inside = (p) => { v.set(p[0], p[1], p[2]).applyMatrix4(back); return v.z < -deep || v.z > 2.2 ? -1 : hole - hypot(v.x, v.y); };
  const add = (p) => { P.push(p[0], p[1], p[2]); N.push(p[3], p[4], p[5]); return P.length / 3 - 1; };
  HILLS.walker.forEach((h, k) => {
    const seg = k ? 64 : 112, rows = k ? 16 : 34, g = new T.BufferGeometry(), pos = [], idx = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) { const a = (i / seg) * 2 * PI, r = sin((j / rows) * PI / 2), x = h.at[0] + sin(a) * r * h.wide, z = h.at[2] + cos(a) * r * h.deep; pos.push(x, j === rows ? BASE : egg(h, x, z), z); if (j < rows && i < seg) { const o = j * (seg + 1) + i; if (j) idx.push(o, o + seg + 1, o + 1); idx.push(o + 1, o + seg + 1, o + seg + 2); } }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal;
    for (let j = 0; j <= rows; j++) { const a = j * (seg + 1), b = a + seg, m = v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize().toArray(); if (!j) for (let i = 0; i <= seg; i++) n.setXYZ(i, 0, 1, 0); else { n.setXYZ(a, ...m); n.setXYZ(b, ...m); } }
    const at = (i) => [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2], n.getX(i), n.getY(i), n.getZ(i)], one = new Map(), put = (i) => { if (!one.has(i)) one.set(i, add(at(i))); return one.get(i); };
    for (let t = 0; t < idx.length; t += 3) {
      const id = [idx[t], idx[t + 1], idx[t + 2]], q = id.map(at), d = q.map(inside);
      if (d.every((x) => x <= 0)) { I.push(...id.map(put)); continue; } if (d.every((x) => x > 0)) continue;
      const poly = []; for (let e = 0; e < 3; e++) { const f = (e + 1) % 3; if (d[e] <= 0) poly.push(q[e]); if ((d[e] <= 0) !== (d[f] <= 0)) { let lo = 0, hi = 1; const p = (u) => q[e].map((x, c) => x + (q[f][c] - x) * u); for (let s = 0; s < 14; s++) { const m = (lo + hi) / 2; (inside(p(m)) <= 0) === (d[e] <= 0) ? (lo = m) : (hi = m); } poly.push(p(lo)); } }
      const c = poly.map(add); for (let e = 2; e < c.length; e++) I.push(c[0], c[e - 1], c[e]);
    }
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const parts = [own('meadow', 'hills', g)];
  // The niche: a dark back wall, a wall of raw wood out to wherever the hill's skin is, and a rounded lip that hides the cut.
  const M = 96, wall = [], windex = [], lip = [], lipE = [], lindex = [], K = 8, rl = 0.055;
  const reach = Array.from({ length: M }, (_, i) => { const a = (i / M) * 2 * PI; let z = -deep; for (let s = -deep; s < 2.2; s += 0.02) { v.set(cos(a) * hole, sin(a) * hole, s).applyMatrix4(frame); if (v.y < ground(v.x, v.z)) z = s; } return z; });
  const calm = reach.map((_, i) => { let s = 0; for (let k = -3; k <= 3; k++) s += reach[(i + k + M) % M]; return s / 7; });
  for (let i = 0; i <= M; i++) {
    const a = (i / M) * 2 * PI, z = calm[i % M]; for (const [r, h] of [[hole, -deep], [hole, z]]) wall.push(cos(a) * r, sin(a) * r, h);
    for (let k = 0; k <= K; k++) { const b = (k / K) * 2 * PI; lip.push(cos(a) * (hole + 0.02 + cos(b) * rl), sin(a) * (hole + 0.02 + cos(b) * rl), z + sin(b) * rl); lipE.push(sin(b) > 0.6 ? 0.5 : 0); }
    if (i < M) { const o = 2 * i; windex.push(o, o + 1, o + 3, o, o + 3, o + 2); for (let k = 0; k < K; k++) { const p = i * (K + 1) + k, q = p + K + 1; lindex.push(p, q, q + 1, p, q + 1, p + 1); } }
  }
  const shape = (pos, idx, edge) => { const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); if (edge) s.setAttribute('edge', new T.Float32BufferAttribute(edge, 1)); s.setIndex(idx); s.applyMatrix4(frame); s.computeVertexNormals(); return s; };
  parts.push(own('trunk', 'niche wall', shape(wall, windex)), own('meadow', 'niche lip', shape(lip, lindex, lipE)));
  const disc = new T.CircleGeometry(hole * 1.01, 64); disc.translate(0, 0, -deep); disc.applyMatrix4(frame); parts.push(own('dark', 'niche back', disc));
  const b = new Board(); b.turned([[0.09, -deep], [0.09, 0.02], [0, 0.02]], 24, { at: frame.clone().multiply(new T.Matrix4().makeRotationX(PI / 2)) }); parts.push(b.take('steel', 'axle'));
  return { parts };
}
