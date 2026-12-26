// The foot has stamped on everything; the head is polished every day.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
// Step and crest do the hitting, the sleeve lets the mast through all day. How bare each edge is worn, by where it is on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  step: 1.12, 'crest plate': (x, y) => (y > 0.6 ? 0.92 : 0.86), head: (x, y, z) => (y < 0.4 ? 1.04 : y > 2.3 && z > 0 ? 1.02 : z > 0.8 ? 0.95 : 0.87), sleeve: (x, y) => (y > 0.8 ? 0.9 : 0.84), mast: 0.94, 'face plate': 0.9,
};
export function rub(parts) {
  for (const p of parts) { const e = p.geometry?.attributes.edge, f = RUB[p.name], q = p.geometry?.attributes.position; if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue; for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node))); }
}
export function marks(nodes, parts) {
  const m = (k, n, a, b, ...o) => mark(k, nodes, n, a, b, ...o), rim = (a, y = 0.28) => [1.6 * Math.sin(a), y, 1.6 * Math.cos(a)], l = [
    ...[0.5, 1.3, 2.4, 3.6, 4.7, 5.6].map((a, i) => m('dent', 'foot', rim(a), null, 0.16 + 0.03 * (i % 3), 1)), ...[0.9, 2.9, 5.1].map((a) => m('scrape', 'foot', rim(a, 0.4), rim(a + 0.25, 0.22), 0.08, 1)), m('chip', 'foot', [0.78, 0.9, 1.05], [1.0, 0.9, 0.85], 0.05, 1),
    m('knock', 'body', [-1.1, 0.05, 1.0], [1.1, 0.05, 1.0], 0.24, 0.9, [1.25, 0.1, -0.9]), m('dent', 'body', [-1.35, 1.2, 0.2], null, 0.36, 0.9), m('scrape', 'body', [1.35, 1.7, 0.5], [1.35, 1.3, 0.1], 0.08, 0.8), m('cut', 'body', [-0.95, 0.7, 1.27], [-0.75, 0.42, 1.27], 0.013, 0.8), m('chip', 'crest1', [0.3, 1.58, 0.1], [0.5, 1.55, 0.1], 0.04, 1),
  ];
  return [...l, ...wearOf(nodes, parts.filter((p) => !/sleeve|mast/.test(p.name)), { room: 96 - l.length, amount: 0.3 })];
}
