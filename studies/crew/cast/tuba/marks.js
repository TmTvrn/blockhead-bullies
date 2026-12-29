// What happened to him: after every note he sits down hard, and the bell comes down behind him.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['gasket', 'sole', 'hip ring', 'throat', 'fork']);
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c);
  const mine = [
    m('dent', 'plate', [-0.75, 0.82, 0], null, 0.22, 0.9),
    m('knock', 'plate', [-1.1, -1.1, 0], [1.1, -1.1, 0], 0.12, 0.7),
    m('scrape', 'plate', [0.55, -0.98, 0], [0.8, -0.86, 0], 0.05, 0.8),
    m('cut', 'plate', [0.9, 0.25, 0], [1.02, 0.6, 0], 0.012, 0.8),
    m('bleed', 'plate', [-0.96, 0.88, 0], [-0.97, 0.56, 0], 0.04, 0.6),
    m('scrape', 'body', [-1.0, -1.25, -0.9], [-0.4, -1.25, -1.0], 0.12, 0.9),
    m('scrape', 'body', [0.4, -1.25, -0.95], [1.1, -1.2, -0.9], 0.12, 0.9),
    m('knock', 'body', [1.5, 1.2, 0.8], [1.5, 1.2, -0.8], 0.12, 0.7),
    m('dent', 'body', [-0.9, 0.75, -1.08], null, 0.24, 0.9),
    m('drip', 'body', [0.35, -0.7, -1.1], [0.35, -1.05, -1.1], 0.03, 0.6),
    m('knock', 'plate', [1.12, 1.0, 0], null, 0.16, 0.9),
    m('knock', 'body', [1.4, 1.2, 1.0], null, 0.2, 1),
    m('knock', 'body', [-1.4, -1.0, 1.0], null, 0.2, 0.9),
    m('scuff', 'body', [1.5, 0.2, 0.6], [1.5, 0.7, -0.5], 0.12, 0.8),
    m('scrape', 'body', [-1.5, 0.5, 0.7], [-1.5, 0.1, -0.4], 0.1, 0.9),
    m('dent', 'body', [1.5, -0.4, -0.2], null, 0.26, 0.9),
    // The lip and the top of the funnel, where it meets the floor.
    m('dent', 'bell', [0.5, 2.75, 2.3], null, 0.3, 1),
    m('scrape', 'bell', [-0.35, 2.85, 2.35], [0.2, 2.6, 2.1], 0.1, 0.9),
    m('crush', 'bell', [-1.0, 2.0, 2.3], null, 0.2, 0.8),
    m('scuff', 'bell', [0.75, 1.7, 1.3], [0.85, 1.5, 1.8], 0.08, 0.8),
    m('scrape', 'bell', [0.7, 0.75, 2.5], [1.0, 1.0, 2.6], 0.08, 0.7),
    m('scuff', 'body', [0.3, 0.9, -2.05], [0.3, 0.3, -2.1], 0.08, 0.7),
    ...['L', 'R'].flatMap((n) => [
      m('knock', 'boot' + n, [-0.4, 0.38, 1.15], [0.4, 0.38, 1.15], n === 'L' ? 0.14 : 0.1, 0.75),
      m('scrape', 'boot' + n, [-0.3, 0.3, -0.75], [0.3, 0.3, -0.75], 0.1, 0.8),
    ]),
  ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !p.mesh && !KEPT.has(p.name)),
      { room: Math.min(44, 96 - mine.length), amount: 0.8 },
    ),
  ];
}
