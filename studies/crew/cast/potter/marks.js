// All his work goes through his hands and over the wheel. How bare each edge is worn, by where it is on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  finger: (x, y) => (y < -0.45 ? 1.14 : 0.96), thumb: (x, y) => (y < -0.3 || Math.abs(x) > 0.35 ? 1.12 : 0.96), hand: 1.04, wheel: (x, y, z) => (Math.hypot(x, z) > 1.35 ? 1.06 : 0.82), body: (x, y, z) => (y > 2.4 ? 1.0 : z > 1 ? 0.92 : 0.85),
  forearm: (x, y) => (y < -1 ? 0.98 : 0.82), elbow: 0.86, 'upper arm': 0.8, hips: 0.84, shoe: (x, y, z) => (z > 0.6 ? 0.96 : 0.8), shin: 0.8, sleeve: 0.78, 'key plate': 0.84, 'face plate': 0.9,
};
export function rub(parts) {
  for (const p of parts) { const e = p.geometry?.attributes.edge, f = RUB[p.name], q = p.geometry?.attributes.position; if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue; for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node))); }
}
