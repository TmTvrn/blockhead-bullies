// His history: a careful man to whom things happen.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
// The tub hits every rim there is, the rope runs over the boom, the hook swings against the front of the lid. How bare each edge is worn, by where it is on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  tub: (x, y) => (y > 0 ? 1.14 : 1.0), straps: 1.06, 'hook block': 1.14, boom: (x, y) => (y > 0.1 ? 1.1 : 0.9), 'boom head': (x, y, z) => (z > 2.4 ? 1.06 : 0.86), 'boom hub': 0.84, cheeks: 0.86,
  box: (x, y, z) => (y > 1.1 ? (z > 0 ? 1.06 : 0.94) : z > 1 && y < 0 ? 0.98 : 0.86), knee: 1.02, boot: (x, y, z) => (z > 0.4 ? 1.0 : 0.82), shin: 0.84, thigh: 0.8, 'face plate': 0.9,
};
export function rub(parts) {
  for (const p of parts) { const e = p.geometry?.attributes.edge, f = RUB[p.name], q = p.geometry?.attributes.position; if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue; for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node))); }
}
export function marks(nodes, parts) {
  const F = 1.75, m = (kind, node, ...a) => mark(kind, nodes, node, ...a), l = [
    // A scratch and a chipped rim. His own hook came back once, beside the face.
    m('crush', 'body', [1.95, 0.85, 0.75], null, 0.19, 0.9), m('knock', 'body', [1.75, 1.35, 1.4], [0.9, 1.4, 1.42], 0.24, 0.9, [1.85, 0.7, 1.4]), m('cut', 'body', [-1.1, -0.72, F], [-0.7, -0.96, F], 0.014, 0.8), m('chip', 'body', [0.1, -1.19, F], [0.5, -1.18, F], 0.05, 1),
    // Slime over the rim ate the paint off his side, the hook scraped his lid.
    m('drip', 'body', [1.95, 0.5, 0.5], [1.95, -0.5, 0.5], 0.04, 0.8), m('drip', 'body', [1.95, 0.4, 0.1], [1.95, -0.1, 0.1], 0.035, 0.7), m('dent', 'body', [-1.95, 0.1, -0.2], null, 0.42, 0.9), m('scrape', 'body', [-1.1, -0.5, -1.55], [-0.7, -0.95, -1.55], 0.09, 0.8), m('scuff', 'body', [-1.95, -0.7, 0.7], [-1.95, 0.2, 0.8], 0.14, 0.7),
    ...[0, 1, 2].flatMap((i) => [m('scrape', 'shin' + i, [0.1, -0.6, 0.38], [0.05, -0.95, 0.42], 0.07, 0.8), m('knock', 'foot' + i, [0.4, -0.4, 0.8], [-0.4, -0.4, 0.8], 0.12, 0.7)]),
    m('knock', 'tub', [0.7, 0.2, 0.98], [-0.8, 0.2, 0.9], 0.16, 0.9, [0.6, 0.2, -1.05]), m('scrape', 'tub', [-0.2, -0.1, 1.2], [0.35, 0.0, 1.2], 0.09, 0.8), m('scrape', 'jib', [0.42, 0.1, 1.0], [0.4, -0.1, 1.5], 0.08, 0.8),
  ];
  return [...l, ...wearOf(nodes, parts, { room: 96 - l.length, amount: 0.4 })];
}
