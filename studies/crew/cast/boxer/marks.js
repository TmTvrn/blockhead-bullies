// What the champion has been through: old title fights at the corners, his own right glove on his own cheek.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['gasket', 'socket', 'sole', 'face mount', 'collar']);
// Knuckles, the tray that hops, the roof under the ropes. How bare each edge is worn, by where it is on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  fist: (x, y, z) => (y > 0.85 ? 1.14 : 0.9), tray: (x, y) => (y < 0.4 ? 1.06 : 0.94), box: (x, y, z) => (y > 2.85 ? 1.02 : z > 1 ? 0.94 : 0.86), 'lower shell': 0.96,
  cheeks: 0.86, 'winch lid': 0.82, 'upper arm': 0.78, forearm: 0.84, socket: 0.76, collar: 0.8, 'face plate': 0.88, star: 0.8,
};
export function rub(parts) {
  for (const p of parts) { const e = p.geometry?.attributes.edge, f = RUB[p.name], q = p.geometry?.attributes.position; if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue; for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node))); }
}
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c);
  const mine = [
    // The brow the last champion opened.
    m('cut', 'plate', [0.52, 0.84, 0], [0.92, 0.64, 0], 0.013, 0.9), m('knock', 'plate', [1.06, -1.06, 0], [-1.06, 1.04, 0], 0.13, 0.8),
    // The box: a torn crater high on the back, dents on both sides, a long scrape from the ropes.
    m('crush', 'body', [1.05, 2.8, -1.3], null, 0.2, 0.9), m('dent', 'body', [-1.65, 2.75, 0.85], null, 0.3, 1), m('scrape', 'body', [1.65, 2.85, 0.6], [1.65, 2.7, -0.5], 0.08, 0.9), m('scrape', 'body', [-0.95, 3.15, 0.5], [-0.3, 3.15, 0.85], 0.08, 0.8), m('drip', 'body', [-1.2, 1.3, -1.3], [-1.2, 1.0, -1.3], 0.03, 0.8),
    m('scrape', 'hips', [-1.3, 0.7, 1.3], [-0.7, 0.62, 1.3], 0.08, 0.9), m('dent', 'hips', [1.65, 0.68, -0.5], null, 0.24, 0.9),
    // Corners that meet the floor when he goes down.
    m('knock', 'body', [1.6, 3.0, 1.2], [-1.6, 3.0, -1.2], 0.2, 0.9, [-1.6, 3.0, 1.2]), m('knock', 'body', [1.6, 3.0, -1.2], [1.65, 0.93, 1.05], 0.14, 0.8), m('knock', 'hips', [-1.4, 0.45, 1.25], [1.4, 0.45, -1.25], 0.15, 0.8),
    m('knock', 'tray', [1.6, 0.3, 1.5], [-1.6, 0.3, 1.5], 0.26, 0.95, [1.55, 0.3, -1.5]), m('knock', 'tray', [-1.55, 0.6, -1.5], [0.4, 0.66, 1.6], 0.12, 0.8),
    // Knuckles that never missed a wall.
    ...['L', 'R'].flatMap((n) => [m('knock', 'fist' + n, [-0.45, 1.3, 0.1], [0.45, 1.3, 0.1], n === 'R' ? 0.26 : 0.18, 0.95, [0.1, 1.3, 0.1]), m('knock', 'fist' + n, [-0.4, 1.0, 0.5], [0.4, 1.0, 0.5], 0.2, 0.9), m('scrape', 'fist' + n, [-0.35, 0.95, 0.56], [0.3, 1.1, 0.5], 0.08, 0.8), m('scuff', 'fore' + n, [0.3, 0.5, 0.1], [0.3, 0.7, 0], 0.07, 0.8)]),
    m('scrape', 'tray', [-1.2, 0.3, 1.7], [-0.6, 0.25, 1.7], 0.07, 0.9), m('scrape', 'tray', [0.6, 0.36, 1.7], [1.0, 0.3, 1.7], 0.06, 0.8), m('scuff', 'tray', [-1.78, 0.3, -0.8], [-1.78, 0.35, 0.5], 0.09, 0.9),
  ];
  return [...mine, ...wearOf(nodes, parts.filter((p) => !KEPT.has(p.name)), { room: Math.min(22, 96 - mine.length), amount: 0.52 })];
}
