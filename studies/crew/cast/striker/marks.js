// What happened to him: the mallet and his own big toe have met every day for years.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['gasket', 'sole', 'cuff', 'sleeve', 'mast']);
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c);
  const mine = [
    m('crush', 'bootL', [2.3, 0.6, 1.75], null, 0.26, 0.9),
    m('knock', 'bootL', [0.6, 0.55, 2.1], [2.0, 0.55, 2.1], 0.14, 0.9),
    m('knock', 'bootL', [2.45, 0.5, 0.6], [2.45, 0.5, 1.6], 0.12, 0.8),
    m('scrape', 'bootL', [0.5, 0.62, 1.7], [0.9, 0.62, 1.4], 0.12, 0.8),
    m('scuff', 'bootL', [0.6, 0.62, 0.4], [1.3, 0.62, 0.2], 0.1, 0.8),
    m('dent', 'plate', [-0.7, 0.82, 0], null, 0.2, 0.8),
    m('knock', 'plate', [1.07, -1.07, 0], [0.4, -1.1, 0], 0.1, 0.8),
    m('scrape', 'plate', [0.5, -0.84, 0], [0.7, -0.74, 0], 0.05, 0.8),
    m('cut', 'plate', [1.0, 0.2, 0], [1.04, 0.5, 0], 0.012, 0.8),
    m('dent', 'bell', [1.65, -0.9, 0.4], null, 0.32, 0.9),
    m('scrape', 'bell', [-0.5, -1.38, 1.66], [0.2, -1.48, 1.66], 0.1, 0.8),
    m('scuff', 'bell', [0.5, -0.65, 1.65], [0.9, -0.85, 1.65], 0.1, 0.7),
    m('scrape', 'bell', [-1.66, -1.05, -0.5], [-1.66, -1.32, 0.3], 0.1, 0.8),
    // A round wall goes blotchy from edge wear, so the mallet is nearly whole there and chipped by hand under both
    // faces.
    m('chip', 'mallet', [0.35, 0.74, 1.78], [0.62, 0.73, 1.55], 0.07, 1),
    m('chip', 'mallet', [-0.3, 0.73, 1.82], [-0.05, 0.74, 1.88], 0.05, 1),
    m('chip', 'mallet', [-0.1, -0.73, 1.87], [0.3, -0.72, 1.82], 0.07, 1),
    m('scrape', 'mallet', [0.6, 0.3, 1.55], [0.4, -0.2, 1.75], 0.1, 0.8),
    m('dent', 'mallet', [-0.5, 0.2, 1.65], null, 0.24, 0.8),
    m('scrape', 'body', [-1.45, 1.4, -0.3], [-1.45, 1.9, 0.4], 0.1, 0.8),
    m('dent', 'body', [-0.6, 2.5, -1.15], null, 0.24, 0.8),
    m('drip', 'body', [0.65, 0.7, -1.15], [0.65, 0.3, -1.15], 0.03, 0.6),
    m('knock', 'bootR', [-0.35, 0.36, 0.95], [0.35, 0.36, 0.95], 0.1, 0.75),
  ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !p.mesh && !KEPT.has(p.name)),
      { room: Math.min(20, 96 - mine.length), amount: 0.75 },
    ),
  ];
}
