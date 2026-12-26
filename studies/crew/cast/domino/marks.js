// His history: a door that has fallen on its face very often, always the same way.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['groove', 'cups', 'sprung floor', 'back']);
export function marks(nodes, parts, loc) {
  const m = (kind, n, a, b, w, power, c) => mark(kind, nodes, n, loc(a, n), b && loc(b, n), w, power, c && loc(c, n)),
    mine = [
      m('knock', 'top', [-1.2, 6, 0.78], [1.1, 6, 0.8], 0.17, 1),
      m('knock', 'top', [1.5, 4.9, 0.8], [1.5, 5.9, 0.8], 0.14, 1),
      m('dent', 'top', [-1.5, 5.3, -0.1], null, 0.32, 1),
      m('dent', 'top', [0.3, 5.0, -0.8], null, 0.34, 1),
      m('scrape', 'top', [-0.8, 4.2, -0.8], [0.4, 4.6, -0.8], 0.1, 0.9),
      m('crush', 'low', [1.5, 1.6, 0.4], null, 0.24, 0.9),
      m('scrape', 'low', [-1.5, 1.4, 0.3], [-1.5, 2.3, 0.5], 0.09, 0.9),
      m('dent', 'door', [0.2, 2.6, 1.0], null, 0.3, 0.9),
      m('scrape', 'door', [-0.6, 1.7, 1.0], [0.3, 1.9, 1.0], 0.09, 1),
      m('cut', 'door', [0.4, 3.0, 1.0], [0.7, 2.75, 1.0], 0.012, 0.8),
      m('scrape', 'top', [0.3, 3.85, 1.0], [0.8, 3.78, 1.0], 0.07, 0.8),
      m('dent', 'top', [-0.4, 5.7, 1.0], null, 0.2, 0.8),
      m('cut', 'top', [-0.8, 4.0, 1.0], [-0.55, 3.8, 1.0], 0.012, 0.8),
      m('bleed', 'top', [-0.9, 5.64, 1.0], [-0.9, 5.3, 1.0], 0.05, 0.8),
      m('bleed', 'top', [0.9, 5.64, 1.0], [0.9, 5.4, 1.0], 0.05, 0.6),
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
