// The foot has stamped on everything; the head is polished every day.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
export function marks(nodes, parts) {
  const m = (k, n, a, b, ...o) => mark(k, nodes, n, a, b, ...o), rim = (a, y = 0.28) => [1.6 * Math.sin(a), y, 1.6 * Math.cos(a)], l = [
    ...[0.5, 1.3, 2.4, 3.6, 4.7, 5.6].map((a, i) => m('dent', 'foot', rim(a), null, 0.16 + 0.03 * (i % 3), 1)), ...[0.9, 2.9, 5.1].map((a) => m('scrape', 'foot', rim(a, 0.4), rim(a + 0.25, 0.22), 0.08, 1)), m('chip', 'foot', [0.78, 0.9, 1.05], [1.0, 0.9, 0.85], 0.05, 1),
    m('scrape', 'body', [1.35, 1.7, 0.5], [1.35, 1.3, 0.1], 0.08, 0.8), m('scrape', 'body', [0.55, 0.45, 1.27], [0.85, 0.3, 1.27], 0.07, 0.8), m('cut', 'body', [-0.95, 0.7, 1.27], [-0.75, 0.42, 1.27], 0.013, 0.8), m('chip', 'crest1', [0.3, 1.58, 0.1], [0.5, 1.55, 0.1], 0.04, 1),
  ];
  return [...l, ...wearOf(nodes, parts, { room: 96 - l.length, amount: 0.45 })];
}
