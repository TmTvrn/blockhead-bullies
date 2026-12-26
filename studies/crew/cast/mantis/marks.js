// He looks after himself: only the boots and the shoulders have seen life.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
// He polishes the coat; but the blades drag on the forearms, he lunges onto his knees and lands on his toes. How bare each edge is worn, by where it is on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  coat: (x, y, z) => (y > 3.1 ? 0.95 : y < 0.4 ? 1.04 : z > 0.8 ? 0.92 : 0.85), forearm: (x, y) => (y < -0.7 ? 1.14 : 0.94), 'knee cap': 1.1, 'toe cap': 1.08, boot: (x, y, z) => (z > 0.6 ? 1.0 : 0.82),
  hips: 0.84, shin: 0.86, thigh: 0.8, 'upper arm': 0.8, 'face plate': 0.9,
};
export function rub(parts) {
  for (const p of parts) { const e = p.geometry?.attributes.edge, f = RUB[p.name], q = p.geometry?.attributes.position; if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue; for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node))); }
}
export function marks(nodes, parts) {
  const m = (k, n, a, b, ...o) => mark(k, nodes, n, a, b, ...o), l = [
    m('cut', 'body', [0.55, 0.95, 1.02], [1.0, 0.55, 1.02], 0.016, 0.9), m('scrape', 'body', [-1.32, 1.1, 0.3], [-1.32, 0.7, 0.0], 0.08, 0.8), m('scrape', 'body', [-0.8, 0.7, 1.02], [-0.45, 0.5, 1.02], 0.07, 0.7), m('cut', 'body', [-0.9, 1.75, 1.2], [-0.66, 1.5, 1.2], 0.013, 0.8),
    m('dent', 'body', [1.32, 1.0, -0.3], null, 0.34, 0.9), m('knock', 'body', [-1.05, 0.05, 0.95], [1.05, 0.05, 0.95], 0.24, 0.9, [1.25, 3.4, 0.7]),
    m('knock', 'foot1', [-0.42, -0.1, 1.17], [0.42, -0.1, 1.17], 0.18, 0.9), m('scrape', 'foot0', [0.58, -0.1, -0.2], [0.58, -0.2, 0.3], 0.07, 0.8), m('chip', 'farm1', [0.2, -0.6, 0.4], [0.35, -0.6, 0.4], 0.04, 1),
  ];
  return [...l, ...wearOf(nodes, parts.filter((p) => !p.mesh && !/toe|knee/.test(p.name)), { room: 96 - l.length, amount: 0.45 })];
}
