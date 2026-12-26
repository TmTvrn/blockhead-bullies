// Their history: mostly each other.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
export function marks(nodes, parts) {
  const m = (kind, node, ...a) => mark(kind, nodes, node, ...a), l = [
    // The seam has been slammed ten thousand times.
    m('knock', 'halfL', [-0.72, 0.8, 1.27], [-0.72, -1.2, 1.27], 0.05, 0.6), m('knock', 'halfR', [0.72, 0.6, 1.27], [0.72, -1.2, 1.27], 0.05, 0.6),
    m('crush', 'halfR', [-0.1, 0.62, 1.27], null, 0.15, 0.9), m('scrape', 'halfL', [0.05, -1.05, 1.27], [0.3, -0.75, 1.27], 0.07, 0.8), m('chip', 'halfL', [-0.4, 0.84, 1.27], [0.0, 0.85, 1.27], 0.05, 1),
    // The ball came down beside its seat.
    m('dent', 'halfL', [0.45, 1.5, 0.3], null, 0.2, 0.9), m('dent', 'halfR', [-0.735, 0.2, 0.1], null, 0.4, 0.9), m('scrape', 'halfL', [0.735, 0.5, -0.4], [0.735, -0.3, 0.2], 0.08, 0.8), m('scuff', 'halfR', [-0.735, -0.9, 0.4], [-0.735, -0.5, -0.5], 0.13, 0.7),
    ...['L', 'R'].map((n) => m('knock', 'foot' + n, [0.4, -0.35, 0.88], [-0.4, -0.35, 0.88], 0.11, 0.7)), m('scrape', 'ball', [0.3, 0.2, 0.7], [-0.3, 0.05, 0.72], 0.08, 0.7),
  ];
  return [...l, ...wearOf(nodes, parts, { room: 96 - l.length, amount: 0.4 })];
}
