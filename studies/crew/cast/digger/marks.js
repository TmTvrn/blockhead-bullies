// His history: stone from below, stone from above.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['gasket', 'socket', 'gland', 'collar', 'rod', 'arm', 'knee']);
export function marks(nodes, parts) {
  const m = (kind, n, a, b, w, power, c) => mark(kind, nodes, n, a, b, w, power, c),
    mine = [
      m('scrape', 'body', [-0.7, 0.3, 1], [-0.2, 0.7, 1], 0.12, 1),
      m('scrape', 'body', [0.75, 0.2, 1], [0.9, 0.7, 1], 0.1, 1),
      m('dent', 'body', [-1.3, 1.6, -0.3], null, 0.32, 1),
      m('dent', 'body', [1.35, 2.2, 0], null, 0.3, 1),
      m('crush', 'body', [-0.75, 2.4, -1], null, 0.26, 0.9),
      m('scrape', 'body', [0.3, 0.6, -1], [0.7, 1.4, -1], 0.1, 0.9),
      m('knock', 'body', [-1.5, 3, 1], [1.5, 3, 1], 0.14, 0.9),
      m('scrape', 'front', [-0.6, -0.92, 0.25], [-0.1, -0.98, 0.25], 0.07, 0.9),
      m('dent', 'front', [0.5, 0.92, 0.25], null, 0.18, 0.8),
      m('cut', 'front', [0.96, -0.2, 0.25], [1.02, -0.5, 0.25], 0.012, 0.8),
      m('bleed', 'front', [-0.95, 0.76, 0.25], [-0.95, 0.4, 0.25], 0.045, 0.7),
      m('dent', 'pumpL', [0.44, 0.4, 0.1], null, 0.24, 0.9),
      m('scrape', 'pumpR', [-0.3, 0.0, 0.33], [-0.36, 0.7, 0.26], 0.08, 0.9),
    ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !KEPT.has(p.name)),
      { room: 96 - mine.length, amount: 0.45 },
    ),
  ];
}
