// Where his paint has gone, and why.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
// How bare his edges are, part by part, in the part's own space. The lip drags spring steel all day, he falls on the top corner and on his round back, strangers wind him and scrape round the boss.
const RUB = {
  front: (x, y) => (y < -1.6 ? 1.12 : y > 1.7 ? (x < -1.2 ? 1.1 : 1.0) : 0.88),
  'service cover': 1.0,
  boss: 0.92,
  shell: (x, y, z) => (z < -1.7 ? 0.98 : 0.9),
  'window plate': 0.9,
  hip: 0.84,
  boot: (x, y, z) => (z > 0.6 ? 1.0 : 0.84),
  leg: 0.82,
  'face plate': 0.9,
};
export function rub(parts) {
  for (const p of parts) {
    const e = p.geometry?.attributes.edge,
      f = RUB[p.name],
      q = p.geometry?.attributes.position;
    if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue;
    for (let i = 0; i < e.count; i++)
      e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i))));
  }
}
export function marks(nodes, parts, { local }) {
  const m = (kind, n, a, b, w, power = 1, c) =>
    mark(kind, nodes, n, local(n, a), b && local(n, b), w, power, c && local(n, c));
  const mine = [
    // The roll comes home and hits his chin, every time.
    m('scrape', 'front', [-0.8, 2.22, 2.0], [-0.1, 2.16, 2.0], 0.07, 0.8),
    m('scrape', 'front', [0.2, 2.24, 2.0], [0.85, 2.18, 2.0], 0.06, 0.7),
    m('dent', 'front', [-0.35, 2.25, 2.0], null, 0.2, 0.7),
    m('scrape', 'front', [-0.9, 1.34, 2.0], [0.5, 1.33, 2.0], 0.05, 0.8),
    // He has fallen forward over his own ribbon, on the same corner.
    m('knock', 'front', [-1.5, 5.3, 2.0], [-1.72, 5.05, 2.0], 0.24, 0.9, [-1.6, 5.2, 1.9]),
    m('cut', 'front', [1.36, 4.3, 2.0], [1.62, 3.7, 2.0], 0.018, 0.9),
    m('chip', 'front', [0.92, 2.53, 2.25], [1.08, 2.62, 2.25], 0.04, 0.8),
    m('dent', 'front', [0.62, 4.75, 2.25], null, 0.16, 0.6),
    // The key's loops swing round and brush the boss and the cheek.
    m('scrape', 'body', [1.7, 4.45, -0.5], [1.7, 4.5, 0.45], 0.06, 0.8),
    m('scrape', 'body', [1.7, 2.15, 0.4], [1.7, 2.1, -0.4], 0.05, 0.7),
    m('print', 'body', [1.7, 4.2, 0.95], [1.7, 4.36, 0.88], 0.15, 0.7),
    // Rolled onto his round back more than once.
    m('scrape', 'body', [-0.5, 3.6, -1.9], [0.2, 3.72, -1.9], 0.06, 0.8),
    m('dent', 'body', [0.55, 3.2, -1.92], null, 0.3, 0.9),
    m('knock', 'body', [1.65, 3.9, -1.95], [1.65, 3.3, -2.03], 0.13, 0.8),
    m('knock', 'body', [-1.65, 3.5, -2.03], [-1.65, 2.9, -1.98], 0.12, 0.8),
    m('dent', 'body', [-0.4, 5.24, 0.4], null, 0.24, 0.7),
    m('scuff', 'body', [0.7, 5.24, 0.9], [0.1, 5.24, 0.2], 0.1, 0.8),
    // Stamping: heels and toes.
    m('scuff', 'bootL', [0.7, 0.55, 0.85], [1.4, 0.5, 0.9], 0.1, 0.9),
    m('scuff', 'bootR', [-1.4, 0.55, 0.85], [-0.8, 0.5, 0.9], 0.09, 0.9),
    m('knock', 'bootL', [1.6, 0.3, 0.9], [1.2, 0.3, 1.08], 0.1, 0.8),
    m('knock', 'bootR', [-0.5, 0.3, 0.9], [-0.8, 0.3, 1.08], 0.1, 0.8),
  ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => ['shell', 'front', 'face plate', 'boot', 'service cover', 'screw'].includes(p.name)),
      { room: 96 - mine.length, amount: 0.55 },
    ),
  ];
}
