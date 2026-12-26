// The head is the press: its lower rim has met the block a thousand times. The bow of the chassis goes first through every wall. How bare each edge is worn, by where it is on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  head: (x, y) => (y < 0.2 ? 1.14 : y > 2.2 ? 1.0 : 0.9), frame: (x, y, z) => (z > 1 ? 1.12 : z < -1.4 ? 0.98 : 0.9), chassis: (x, y, z) => (z > 1.1 ? 1.14 : 0.96), ribs: 0.92,
  fist: (x, y, z) => (z < -0.2 ? 1.06 : 0.88), cuff: 0.9, deck: 0.86, forearm: 0.82, 'upper arm': 0.8, barrel: 0.82, 'tank rings': 0.84, cap: 0.8, pin: 0.8, 'face plate': 0.9,
};
export function rub(parts) {
  for (const p of parts) { const e = p.geometry?.attributes.edge, f = RUB[p.name], q = p.geometry?.attributes.position; if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue; for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node))); }
}
