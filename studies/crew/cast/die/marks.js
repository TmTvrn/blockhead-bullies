// What happened to him: every throw ends on an edge. All eight corners have been hit, and the lids are scraped by a
// thousand floors.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['works', 'sole', 'hip ring', 'hinge']);
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c);
  const mine = [
    ...[
      [1, 1, 0.2],
      [-1, 1, 0.13],
      [1, -1, 0.14],
      [-1, -1, 0.22],
    ].map(([x, y, w]) => m('knock', 'cube', [1.62 * x, 1.62 * y, 1.66], [1.62 * x, 1.62 * y, 1.3], w, 0.9)),
    ...[
      [1, 1, 0.15],
      [-1, 1, 0.22],
      [1, -1, 0.2],
      [-1, -1, 0.14],
    ].map(([x, y, w]) => m('knock', 'cube', [1.62 * x, 1.62 * y, -1.66], [1.62 * x, 1.62 * y, -1.3], w, 0.9)),
    m('dent', 'plate', [0.7, 0.72, 0], null, 0.2, 0.8),
    m('knock', 'plate', [-1.0, -1.0, 0], [-0.4, -1.03, 0], 0.1, 0.8),
    m('cut', 'plate', [-0.9, 0.3, 0], [-0.8, 0.62, 0], 0.012, 0.8),
    m('scrape', 'plate', [0.45, -0.92, 0], [0.7, -0.84, 0], 0.05, 0.8),
    m('crush', 'cube', [0.9, 0.95, -1.7], null, 0.24, 0.8),
    m('scrape', 'cube', [-1.2, 0.9, -1.7], [-0.8, 1.2, -1.7], 0.1, 0.8),
    m('scrape', 'side0', [-0.3, 0, 0.8], [0.5, 0, 0.95], 0.1, 0.8),
    m('scuff', 'side1', [-0.2, 0, -0.7], [0.4, 0, -0.9], 0.09, 0.8),
    m('scrape', 'side1', [-0.3, 0, 0.8], [0.3, 0, 0.7], 0.08, 0.8),
    m('scrape', 'side3', [-0.8, 0, 0.7], [0.1, 0, 0.3], 0.11, 0.8),
    m('dent', 'side3', [0.7, 0, -0.6], null, 0.24, 0.9),
    m('scuff', 'side2', [-0.3, 0, 0], [0.4, 0, 0.2], 0.12, 0.8),
    ...['L', 'R'].map((n) =>
      m('knock', 'boot' + n, [-0.35, 0.36, 0.92], [0.35, 0.36, 0.92], n === 'L' ? 0.12 : 0.09, 0.75),
    ),
  ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !p.mesh && !KEPT.has(p.name)),
      { room: Math.min(18, 96 - mine.length), amount: 0.45 },
    ),
  ];
}
