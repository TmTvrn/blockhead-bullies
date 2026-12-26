// A clean worker: scratches where the two legs rub on each other, and scuffed points.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
// How bare each edge is worn: a tailor who measures with his own legs. The two blades meet on their inner edges, the toes trip over each other, the visor falls shut.
const RUB = {
  head: (x, y, z) => (z > 0.6 ? (y < 0 ? 0.98 : 0.92) : 0.84), 'face plate': 0.88, visor: (x, y, z) => (z > 1.1 ? 1.0 : 0.88), cylinder: 0.7,
  leg: (x, y, z, n) => (y < -2.6 ? 1.0 : y < 0.4 ? 0.94 : 0.87), 'foot block': 0.9, 'toe cap': (x, y, z) => (z > -0.1 ? 1.04 : 0.9),
};
export function rub(parts) {
  for (const p of parts) { const e = p.geometry?.attributes.edge, f = RUB[p.name], q = p.geometry?.attributes.position; if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue; for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node))); }
}
export function marks(nodes, parts) {
  const m = (k, n, a, b, ...o) => mark(k, nodes, n, a, b, ...o), l = [
    m('scrape', 'leg0', [-0.2, -1.2, -0.73], [0.2, -1.5, -0.73], 0.1, 0.9), m('scrape', 'leg1', [0.25, -3.1, -1.31], [-0.1, -3.3, -1.31], 0.09, 0.8), m('cut', 'head', [-0.95, 0.5, 1.2], [-0.72, 0.25, 1.2], 0.013, 0.8), m('scrape', 'head', [1.5, -0.4, 0.4], [1.5, -0.8, 0.1], 0.08, 0.8),
    m('knock', 'foot0', [-0.3, -0.12, 0.08], [0.3, -0.12, 0.08], 0.1, 0.8), m('knock', 'foot1', [-0.3, -0.12, 0.08], [0.3, -0.12, 0.08], 0.1, 0.8),
  ];
  return [...l, ...wearOf(nodes, parts.filter((p) => !['cylinder', 'face plate'].includes(p.name)), { room: 96 - l.length, amount: 0.52 })];
}
