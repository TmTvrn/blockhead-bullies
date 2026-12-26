// Their history: mostly each other.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
// Seam against seam, and the ball comes down on the inner shoulders. Outside they are nearly new. How bare each edge is worn, by where it is on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  'half block': (x, y, z, n) => ((n === 'halfL' ? -x : x) > 0.4 ? 1.12 : y > 1.1 || y < -1.1 ? 0.96 : 0.86), 'half plate': 0.9, knee: 1.04,
  boot: (x, y, z) => (z > 0.5 ? 1.0 : 0.82), shin: 0.84, thigh: 0.8, gate: 0.9,
};
export function rub(parts) {
  for (const p of parts) { const e = p.geometry?.attributes.edge, f = RUB[p.name], q = p.geometry?.attributes.position; if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue; for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node))); }
}
export function marks(nodes, parts) {
  const m = (kind, node, ...a) => mark(kind, nodes, node, ...a), l = [
    // The seam has been slammed ten thousand times.
    m('knock', 'halfL', [-0.72, 0.8, 1.27], [-0.72, -1.2, 1.27], 0.09, 0.7), m('knock', 'halfR', [0.72, 0.6, 1.27], [0.72, -1.2, 1.27], 0.09, 0.7),
    m('knock', 'halfL', [-0.7, 1.0, 1.05], [-0.7, 1.0, -1.05], 0.24, 0.95, [-0.7, -1.4, 1.05]), m('knock', 'halfR', [0.7, 1.0, 1.05], [0.7, 1.0, -1.05], 0.24, 0.95, [0.7, -1.4, 1.05]),
    m('crush', 'halfR', [0.25, 0.95, -1.1], null, 0.17, 0.9), m('cut', 'halfL', [0.05, -1.05, 1.27], [0.3, -0.8, 1.27], 0.013, 0.8), m('chip', 'halfL', [-0.4, 0.84, 1.27], [0.0, 0.85, 1.27], 0.05, 1),
    // The ball came down beside its seat.
    m('dent', 'halfL', [0.45, 1.5, 0.3], null, 0.2, 0.9), m('dent', 'halfR', [-0.735, 0.2, 0.1], null, 0.4, 0.9), m('scrape', 'halfL', [0.735, 0.5, -0.4], [0.735, -0.3, 0.2], 0.08, 0.8), m('scuff', 'halfR', [-0.735, -0.9, 0.4], [-0.735, -0.5, -0.5], 0.13, 0.7),
    ...['L', 'R'].map((n) => m('knock', 'foot' + n, [0.4, -0.35, 0.88], [-0.4, -0.35, 0.88], 0.11, 0.7)), m('scrape', 'ball', [0.3, 0.2, 0.7], [-0.3, 0.05, 0.72], 0.08, 0.7),
  ];
  return [...l, ...wearOf(nodes, parts, { room: 96 - l.length, amount: 0.4 })];
}
