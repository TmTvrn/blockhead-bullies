// The river: clear resin with slow waves, a bed under it, and a thick clear lip along both banks.
import { HEIGHT, RIVER } from '../../layout.js';
import { beside, facing, strip } from '../../kit/banks.js';
export const info = { id: 'river', size: [7.6, 1.6, 23], triangles: 26000 };
const { sin, cos, PI, hypot, max, min } = Math, up = (x, y) => y;
export function make(kit) {
  // Far away the banks meet: the water ends where they are nearest to each other.
  const near = (i) => hypot(RIVER.shore[i][0] - RIVER.far[i][0], RIVER.shore[i][2] - RIVER.far[i][2]), last = RIVER.shore.reduce((m, _, i) => (i > 60 && near(i) < near(m) ? i : m), 61);
  const w = HEIGHT.water, K = 22, a = beside('shore', 0.03, w).slice(0, last + 1), b = beside('far', 0.03, w).slice(0, last + 1), row = (k, y) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * k, y, p[2] + (b[i][2] - p[2]) * k]);
  const top = facing(strip(kit, 'river', 'water', Array.from({ length: K + 1 }, (_, k) => row(k / K, w)), { edge: (k) => max(0, 1 - min(k, K - k) / 5) }), up), bed = facing(strip(kit, 'river', 'bed', [0, 0.25, 0.5, 0.75, 1].map((k) => row(k, w - 0.12 - 0.22 * sin(k * PI)))), up), parts = [bed];
  // The lip: a wall five centimetres thick with a rounded head, standing a hand high over the water.
  for (const [name, head] of [['shore', HEIGHT.shelf + 0.03], ['far', HEIGHT.far + 0.03]]) {
    const t = 0.05, rows = [[0.012, w - 0.1], [0.012, head - t / 2]]; for (let k = 1; k < 6; k++) rows.push([0.012 - t / 2 + (t / 2) * cos((k / 6) * PI), head - t / 2 + (t / 2) * sin((k / 6) * PI)]); rows.push([0.012 - t, head - t / 2], [0.012 - t, w + 0.03], [0.012 - t * 1.5, w + 0.006]);
    const s = strip(kit, 'rim', name + ' lip', rows.map(([k, h]) => beside(name, k, h)), { edge: (j) => (j > 1 && j < 7 ? 0.6 : 0) }); parts.push(facing(s, up));
  }
  const g = top.geometry, p = g.attributes.position, n = g.attributes.normal, N = p.count, C = a.length, calm = Float32Array.from({ length: N }, (_, i) => { const k = Math.floor(i / C) / K; return 0.25 + 0.75 * min(1, 6 * min(k, 1 - k)); });
  p.setUsage(kit.T.DynamicDrawUsage); n.setUsage(kit.T.DynamicDrawUsage);
  // Three slow swells; height and slope come from the same sum, so nothing has to be measured afterwards.
  const S = [[1.9, 2.6, 0.9, 0.011], [-3.4, 2.2, 1.2, 0.007], [2.2, -5.6, 1.5, 0.004]];
  const flow = (t) => { for (let i = 0; i < N; i++) { const x = p.getX(i), z = p.getZ(i), c = calm[i]; let y = 0, dx = 0, dz = 0; for (const [u, v, s, h] of S) { const f = u * x + v * z - s * t + 0.8 * sin(0.7 * z + u), e = h * c; y += e * sin(f); dx += e * u * cos(f); dz += e * v * cos(f); } const l = hypot(dx, 1, dz); p.setY(i, w + y); n.setXYZ(i, -dx / l, 1 / l, -dz / l); } p.needsUpdate = n.needsUpdate = true; };
  flow(0);
  return { parts, moving: [{ name: 'water', at: [0, 0, 0], parts: [top] }], tick(t, nodes) { const mesh = nodes.water.children[0]; if (!mesh) return; const q = mesh.geometry.attributes; flow(t); if (q.position !== p) { q.position.array.set(p.array); q.normal.array.set(n.array); q.position.needsUpdate = q.normal.needsUpdate = true; } } };
}
