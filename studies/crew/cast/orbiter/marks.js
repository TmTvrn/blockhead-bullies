// What happened to him: his own balls keep coming back, and not always where he expects them.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['gasket', 'sole', 'neck', 'neck ring', 'hip ring', 'hook']);
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c);
  const mine = [
    m('dent', 'plate', [0.62, 0.86, 0], null, 0.24, 0.9),
    m('knock', 'plate', [-1.05, -1.05, 0], [1.05, -1.05, 0], 0.12, 0.7),
    m('scrape', 'plate', [-0.95, 0.3, 0], [-0.8, 0.55, 0], 0.05, 0.8),
    m('cut', 'plate', [0.55, -0.98, 0], [0.85, -0.75, 0], 0.012, 0.8),
    m('bleed', 'plate', [0.92, 0.84, 0], [0.93, 0.55, 0], 0.04, 0.6),
    // The crown, where the big one lands; the back, where the others do.
    m('crush', 'head', [0.85, 2.68, 0.45], null, 0.26, 1),
    m('dent', 'head', [-0.85, 2.68, -0.4], null, 0.24, 0.9),
    m('crush', 'head', [-0.85, 2.1, -1.16], null, 0.22, 0.9),
    m('scrape', 'head', [0.75, 0.55, -1.17], [1.1, 0.8, -1.1], 0.09, 0.8),
    m('knock', 'head', [1.4, 2.5, 1.0], [1.4, 2.5, -1.0], 0.12, 0.75),
    m('drip', 'head', [-0.6, 0.78, -1.18], [-0.6, 0.42, -1.18], 0.03, 0.7),
    m('scuff', 'ring', [1.6, 0.31, 1.3], [1.9, 0.31, 0.85], 0.07, 0.8),
    m('scuff', 'ring', [-1.9, 0.31, -0.7], [-2.05, 0.31, -0.2], 0.07, 0.8),
    m('scrape', 'body', [0.5, -0.6, 1.0], [0.8, -0.5, 0.85], 0.07, 0.8),
    m('scrape', 'ball2', [0.3, -0.6, 0.65], [-0.3, -0.6, 0.6], 0.12, 0.9),
    m('dent', 'ball2', [0.55, 0.55, 0.52], null, 0.22, 1),
    m('chip', 'ball2', [-0.6, 0.4, -0.55], [-0.4, 0.62, -0.5], 0.05, 1),
    m('scrape', 'ball1', [0, -0.55, 0.55], [0.35, -0.5, 0.5], 0.1, 0.9),
    m('dent', 'ball1', [-0.5, 0.4, 0.45], null, 0.17, 1),
    m('scrape', 'ball0', [0.1, -0.5, 0.4], [0.35, -0.45, 0.3], 0.08, 0.9),
    ...['L', 'R'].flatMap((n) => [
      m('knock', 'boot' + n, [-0.4, 0.38, 1.05], [0.4, 0.38, 1.05], n === 'L' ? 0.1 : 0.14, 0.75),
    ]),
  ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !p.mesh && !KEPT.has(p.name) && !p.name.startsWith('ball')),
      { room: Math.min(24, 96 - mine.length), amount: 0.52 },
    ),
  ];
}
