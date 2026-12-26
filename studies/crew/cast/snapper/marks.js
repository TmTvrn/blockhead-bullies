// Where he has bitten himself: both cheeks.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
// The jaws are his trade: rims and dish have met ten thousand times. The button is pressed all day. How bare each edge is worn, by where it is on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  jaw: (x, y, z) => (Math.abs(x) > 0.5 ? 1.12 : 0.88), dish: (x, y) => (y > 0.75 ? 1.1 : 0.88), head: (x, y) => (Math.abs(x) > 0.8 && y < 1.7 ? 1.0 : 0.9), button: 1.06,
  boot: (x, y, z) => (z > 0.6 ? 0.98 : 0.8), 'toe cap': 1.04, sleeve: 0.8, 'face plate': 0.9,
};
export function rub(parts) {
  for (const p of parts) { const e = p.geometry?.attributes.edge, f = RUB[p.name], q = p.geometry?.attributes.position; if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue; for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node))); }
}
export function marks(nodes, parts) {
  const m = (k, n, a, b, ...o) => mark(k, nodes, n, a, b, ...o), l = [
    m('scrape', 'head', [1.14, 1.5, 0.4], [1.14, 1.2, 0.1], 0.14, 1), m('dent', 'head', [1.14, 0.9, -0.3], null, 0.3, 0.9), m('scrape', 'head', [-1.14, 1.6, 0.2], [-1.14, 1.35, -0.2], 0.1, 0.9), m('chip', 'head', [0.3, 2.02, 1.1], [0.55, 2.02, 1.1], 0.04, 1), m('cut', 'head', [0.62, 0.4, 1.1], [0.88, 0.6, 1.1], 0.013, 0.8),
    m('dent', 'body', [-0.5, 0.6, 1.42], null, 0.2, 0.8), m('scrape', 'body', [0.1, 0.8, 1.42], [0.6, 0.72, 1.42], 0.06, 0.8), m('scrape', 'jaw0', [-0.8, 0.24, 0.3], [-1.3, 0.24, -0.1], 0.08, 0.8), m('scrape', 'jaw1', [0.7, 0.24, -0.4], [1.2, 0.24, 0.0], 0.08, 0.8), m('knock', 'foot1', [-0.48, -0.1, 1.1], [0.48, -0.1, 1.1], 0.12, 0.8),
  ];
  return [...l, ...wearOf(nodes, parts.filter((p) => !/toe|button/.test(p.name)), { room: 96 - l.length, amount: 0.5 })];
}
