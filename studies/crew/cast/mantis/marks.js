// He looks after himself: only the boots and the shoulders have seen life.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
export function marks(nodes, parts) {
  const m = (k, n, a, b, ...o) => mark(k, nodes, n, a, b, ...o), l = [
    m('cut', 'body', [0.55, 0.95, 1.02], [1.0, 0.55, 1.02], 0.016, 0.9), m('scrape', 'body', [-1.32, 1.1, 0.3], [-1.32, 0.7, 0.0], 0.08, 0.8), m('scrape', 'body', [-0.8, 0.7, 1.02], [-0.45, 0.5, 1.02], 0.07, 0.7), m('cut', 'body', [-0.9, 1.75, 1.2], [-0.66, 1.5, 1.2], 0.013, 0.8),
    m('knock', 'foot1', [-0.42, -0.1, 1.17], [0.42, -0.1, 1.17], 0.12, 0.8), m('scrape', 'foot0', [0.58, -0.1, -0.2], [0.58, -0.2, 0.3], 0.07, 0.8), m('chip', 'farm1', [0.2, -0.6, 0.4], [0.35, -0.6, 0.4], 0.04, 1),
  ];
  return [...l, ...wearOf(nodes, parts.filter((p) => !p.mesh && !/toe|knee/.test(p.name)), { room: 96 - l.length, amount: 0.45 })];
}
