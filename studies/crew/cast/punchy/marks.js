// What happened to him: he is dragged over every floor by his own fist, and his back shell knows every wall.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['gasket', 'sole', 'face mount', 'hip ring', 'ears']);
// Dragged on his belly behind his own fist; the back knows every wall, the grip every hand. How bare each edge is worn, by where it is on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  shell: (x, y) => (y < -0.7 ? 1.14 : y > 1.1 ? 0.96 : 0.88), 'back shell': (x, y, z) => (y < -0.7 ? 1.06 : z < -0.8 ? 1.0 : 0.86), grip: 1.14, lid: 0.92, ears: 0.96, boot: (x, y, z) => (z > 0.5 ? 1.0 : 0.84),
  bar: 0.8, drum: 0.86, 'key mount': 0.8, 'first frame': 0.8, 'last frame': 0.8, cuff: 0.85, 'face plate': 0.9,
};
export function rub(parts) {
  for (const p of parts) { const e = p.geometry?.attributes.edge, f = RUB[p.name], q = p.geometry?.attributes.position; if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue; for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node))); }
}
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c);
  const mine = [
    m('knock', 'plate', [-0.95, -0.95, 0], [0.95, 0.95, 0], 0.13, 0.85), m('cut', 'plate', [-0.8, -0.2, 0], [-0.62, 0.1, 0], 0.012, 0.8),
    // The shell: skids underneath in front, where he lands on his belly behind the fist; a torn hole at the back.
    m('scrape', 'body', [-1.1, -1.12, 0.95], [-0.5, -1.05, 1.05], 0.1, 0.9), m('scrape', 'body', [0.5, -1.1, 0.95], [1.15, -1.0, 1.0], 0.1, 0.9), m('knock', 'body', [-1.62, -0.8, 0.8], [1.62, -0.8, 0.8], 0.26, 0.95, [0, -1.2, 0.85]), m('dent', 'body', [-1.2, 0.5, 1.1], null, 0.25, 0.9), m('knock', 'body', [1.2, 1.22, 0.8], [1.62, 0.8, 0.8], 0.13, 0.8),
    m('crush', 'back', [-1.1, 0.1, -1.1], null, 0.18, 0.9), m('knock', 'back', [-1.62, 0.8, -0.8], [1.62, 0.8, -0.8], 0.16, 0.8, [-1.2, -1.2, -0.8]), m('scrape', 'back', [0.7, 0.95, -1.1], [1.1, 0.4, -1.1], 0.09, 0.9), m('drip', 'back', [0.95, -0.1, -1.12], [0.95, -0.5, -1.12], 0.03, 0.8),
    // The fist: worn through on the knuckles, dragged underneath, one old dent he is proud of.
    m('scrape', 'glove', [-0.5, 0.35, 2.78], [0.45, 0.45, 2.75], 0.13, 0.9), m('chip', 'glove', [-0.2, 0.62, 2.68], [0.3, 0.66, 2.66], 0.06, 1), m('chip', 'glove', [0.5, 0.2, 2.72], [0.75, 0.3, 2.6], 0.05, 1), m('dent', 'glove', [0.7, 0.7, 2.2], null, 0.32, 1), m('scuff', 'glove', [-0.4, 1.18, 1.4], [0.4, 1.18, 1.9], 0.12, 0.8), m('cut', 'glove', [0.95, 0.45, 1.3], [1.12, 0.35, 1.9], 0.014, 0.9), m('scrape', 'glove', [-0.5, -1.17, 1.4], [-0.4, -1.17, 2.3], 0.15, 1), m('scrape', 'glove', [0.4, -1.17, 1.3], [0.5, -1.17, 2.2], 0.15, 1), m('chip', 'glove', [-1.4, -0.2, 1.7], [-1.35, -0.3, 1.95], 0.05, 1),
    ...['L', 'R'].flatMap((n) => [m('knock', 'boot' + n, [-0.3, 0.35, 0.98], [0.3, 0.35, 0.98], n === 'L' ? 0.17 : 0.12, 0.85), m('scuff', 'boot' + n, [0.55, 0.35, -0.2], [0.55, 0.4, 0.3], 0.08, 0.8)]),
  ];
  return [...mine, ...wearOf(nodes, parts.filter((p) => !KEPT.has(p.name)), { room: Math.min(24, 96 - mine.length), amount: 0.52 })];
}
