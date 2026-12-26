// His history: singed pipes, kicked shins, a race he lost.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
// The caps slam at every shot, the toes and knees kick what is left. How bare each edge is worn, by where it is on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  cap: 0.88, collar: 0.92, crankcase: (x, y, z) => (y > 1.9 ? 1.02 : z > 1 ? 0.95 : 0.87), 'toe cap': 1.06, boot: (x, y, z) => (z > 0.6 ? 1.0 : 0.8), 'knee cap': 1.08,
  exhaust: (x, y) => (y > 0.55 ? 1.04 : 0.82), shoe: 0.86, thigh: 0.8, shin: 0.84, 'face plate': 0.9,
};
export function rub(parts) {
  for (const p of parts) { const e = p.geometry?.attributes.edge, f = RUB[p.name], q = p.geometry?.attributes.position; if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue; for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node))); }
}
export function marks(nodes, parts) {
  const m = (k, n, a, b, ...o) => mark(k, nodes, n, a, b, ...o), l = [
    m('crush', 'body', [2.0, 1.95, 1.25], null, 0.2, 0.7), m('chip', 'body', [0.3, 2.0, 1.62], [0.62, 2.01, 1.62], 0.045, 1), m('cut', 'body', [0.7, 0.42, 1.62], [1.05, 0.66, 1.62], 0.013, 0.8),
    m('dent', 'body', [-1.5, 1.0, -1.22], null, 0.28, 0.9), m('scrape', 'body', [1.3, 0.9, -1.22], [1.7, 1.4, -1.22], 0.1, 0.8), m('scrape', 'body', [-2.2, 1.3, 0.3], [-2.2, 1.6, -0.4], 0.1, 0.8),
    m('knock', 'head0', [-0.4, 1.5, 0.82], [0.4, 1.5, 0.82], 0.12, 0.9), m('scrape', 'head1', [-0.3, 1.35, 0.84], [0.3, 1.45, 0.84], 0.07, 0.8),
    m('knock', 'foot0', [-0.45, -0.1, 1.28], [0.45, -0.1, 1.28], 0.14, 0.9), m('scrape', 'foot0', [-0.3, 0.02, 0.95], [0.2, 0.05, 0.86], 0.08, 0.9), m('scuff', 'foot1', [0.69, -0.25, -0.3], [0.69, -0.2, 0.3], 0.08, 0.9), m('scrape', 'shin1', [-0.2, -0.45, 0.46], [0.2, -0.7, 0.51], 0.07, 0.8),
  ];
  return [...l, ...wearOf(nodes, parts.filter((p) => !/collar|knee|toe|cap/.test(p.name)), { room: 96 - l.length, amount: 0.55 })];
}
