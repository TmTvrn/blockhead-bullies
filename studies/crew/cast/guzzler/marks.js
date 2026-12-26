// His history: a mouth that has bitten everything once. Then corners and screws (wearOf).
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['upper arm', 'shoulder cup', 'palate', 'gum', 'cavity', 'cap', 'stub', 'collar', 'sole', 'den']);
export function marks(nodes, parts) {
  const m = (...a) => mark(a[0], nodes, ...a.slice(1)),
    mine = [
      m('knock', 'jawU', [1.34, 0.64, 2.44], [1.34, 0.64, 2.34], 0.2, 1),
      m('scrape', 'jawU', [-0.95, 1.1, 2.4], [-0.45, 0.75, 2.45], 0.08, 0.9),
      m('dent', 'jawU', [0.3, 2.5, 2.2], null, 0.28, 0.7),
      m('cut', 'jawU', [0.55, 0.85, 2.42], [0.92, 1.12, 2.39], 0.012, 0.8),
      m('print', 'jawU', [-0.2, 2.3, 2.23], [-0.12, 2.52, 2.2], 0.15, 0.7),
      m('bleed', 'jawU', [-1.1, 2.95, 2.2], [-1.1, 2.6, 2.24], 0.06, 0.8),
      m('bleed', 'jawU', [1.1, 2.95, 2.2], [1.1, 2.68, 2.24], 0.05, 0.6),
      m('dent', 'cheekL', [1.6, 1.4, 1.5], null, 0.36, 1),
      m('scrape', 'cheekR', [-1.7, 1.2, 1.55], [-1.3, 1.7, 1.45], 0.1, 0.9),
      m('crush', 'sideL', [2.0, -0.6, -1.15], null, 0.2, 0.9),
      m('dent', 'sideR', [-1.5, 1.2, -1.5], null, 0.4, 1),
      m('scuff', 'back0', [0.6, 2.1, -0.9], [-0.1, 2.0, -1.0], 0.12, 0.9),
      m('drip', 'sideR', [-1.95, 0.9, -1.1], [-1.95, 0.45, -1.2], 0.03, 0.8),
      m('scrape', 'back1', [0.5, 0.5, -2.2], [-0.3, 0.3, -2.25], 0.1, 0.9),
      m('dent', 'jawD', [0.5, -1.0, 1.72], null, 0.3, 0.9),
      m('cut', 'jawD', [-0.8, -0.7, 1.85], [-0.4, -1.1, 1.66], 0.013, 0.9),
      ...['finL', 'finR'].flatMap((n, i) => [
        m('scuff', n, [0.2, -1.6, -0.5], [0.2, -1.66, 0.5], 0.14, 0.9),
        m('knock', n, [0, -1.4, 0.84 - 1.68 * i], [0, -1.7, 0.84 - 1.68 * i], 0.18, 0.8),
      ]),
    ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !KEPT.has(p.name)),
      { room: 96 - mine.length, amount: 0.53 },
    ),
  ];
}
