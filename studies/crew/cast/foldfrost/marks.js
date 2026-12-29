// His history: a box that has landed on every one of its edges.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['pan', 'cups', 'hip', 'knee']);
export function marks(nodes, parts, loc) {
  const m = (kind, a, b, w, power, c) => mark(kind, nodes, 'body', loc(a), b && loc(b), w, power, c && loc(c)),
    n = (...a) => mark(a[0], nodes, ...a.slice(1)),
    mine = [
      m('knock', [1.3, 2.35, 0.9], [1.3, 4.5, 0.95], 0.16, 1),
      m('dent', [-1.3, 3.2, 0.3], null, 0.3, 1),
      m('scrape', [1.3, 2.8, -0.5], [1.3, 3.4, 0.2], 0.09, 0.9),
      m('crush', [0.5, 3.0, -1], null, 0.24, 0.9),
      m('scrape', [-0.9, 3.6, -1], [-0.2, 4.1, -1], 0.1, 0.9),
      m('dent', [0.2, 4.0, -1], null, 0.34, 0.8),
      m('cut', [-0.75, 2.75, 1.17], [-0.45, 2.55, 1.17], 0.012, 0.8),
      m('scrape', [0.7, 2.55, 1.17], [0.3, 2.45, 1.17], 0.07, 0.8),
      m('dent', [0.3, 4.35, 1.17], null, 0.2, 0.7),
      m('bleed', [-0.9, 4.3, 1.17], [-0.9, 3.95, 1.17], 0.05, 0.8),
      m('bleed', [0.9, 4.3, 1.17], [0.9, 4.05, 1.17], 0.05, 0.6),
      n('scrape', 'point', [0.6, 0.45, 0.6], [0.2, 0.7, 0.35], 0.1, 1),
      ...['wingL', 'wingR'].flatMap((w, i) => [
        n('dent', w, [(i ? -1 : 1) * 0.9, 0.17, 0.2], null, 0.26, 0.9),
        n('scrape', w, [(i ? -1 : 1) * 0.6, -0.17, -0.2], [(i ? -1 : 1) * 1.3, -0.17, 0.4], 0.08, 0.8),
      ]),
      ...['tipL', 'tipR'].map((w, i) =>
        n('scrape', w, [(i ? -1 : 1) * 1.2, 0.34, -0.2], [(i ? -1 : 1) * 0.6, 0.34, 0.3], 0.09, 0.9),
      ),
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
