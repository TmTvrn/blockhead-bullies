// His history: a shell that has met every wall there is, and a cube that has hardly been touched.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['pan', 'knuckle', 'nape pin', 'key', 'lugs', 'lining']);
export function marks(nodes, parts) {
  const at = (n, p) =>
      p &&
      (n === 'body'
        ? [p[0] * 1.13, p[1] * 1.18, p[2] + 0.25]
        : n[0] === 'p' && n[1] > 0
          ? [p[0], p[1] * 0.79, p[2]]
          : p),
    m = (kind, n, a, b, w, power, c) => mark(kind, nodes, n, at(n, a), at(n, b), w, power, c),
    mine = [
      m('dent', 'p1', [0.5, 1.0, 0.45], null, 0.34, 1),
      m('scrape', 'p2', [-0.9, 0.6, 0.4], [0.2, 1.4, 0.44], 0.1, 1),
      m('crush', 'p3', [0.4, 1.1, 0.45], null, 0.3, 1),
      m('dent', 'p4', [-0.5, 0.9, 0.45], null, 0.34, 1),
      m('scrape', 'p5', [0.8, 0.5, 0.38], [-0.3, 1.5, 0.4], 0.1, 0.9),
      m('dent', 'p6', [0.2, 1.3, 0.44], null, 0.3, 0.9),
      m('dent', 'body', [1.2, 0.0, -0.7], null, 0.26, 0.8),
      m('scrape', 'body', [-1.2, -0.6, -0.9], [-1.2, -0.1, -0.4], 0.08, 0.8),
      m('scrape', 'body', [-0.6, -0.9, 0.24], [0, -0.96, 0.24], 0.06, 0.8),
      m('cut', 'body', [0.55, 0.62, 0.24], [0.78, 0.4, 0.24], 0.012, 0.8),
      m('bleed', 'body', [-0.75, 0.62, 0.24], [-0.75, 0.3, 0.24], 0.045, 0.7),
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
