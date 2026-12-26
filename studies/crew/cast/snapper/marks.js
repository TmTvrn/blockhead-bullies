// Where he has bitten himself: both cheeks.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
export function marks(nodes, parts) {
  const m = (k, n, a, b, ...o) => mark(k, nodes, n, a, b, ...o), l = [
    m('scrape', 'head', [1.14, 1.5, 0.4], [1.14, 1.2, 0.1], 0.1, 0.9), m('scrape', 'head', [-1.14, 1.6, 0.2], [-1.14, 1.35, -0.2], 0.1, 0.9), m('chip', 'head', [0.3, 2.02, 1.1], [0.55, 2.02, 1.1], 0.04, 1), m('scrape', 'head', [-0.8, 0.5, 1.1], [-0.5, 0.32, 1.1], 0.07, 0.8), m('cut', 'head', [0.62, 0.4, 1.1], [0.88, 0.6, 1.1], 0.013, 0.8),
    m('dent', 'body', [-0.5, 0.6, 1.42], null, 0.2, 0.8), m('scrape', 'body', [0.1, 0.8, 1.42], [0.6, 0.72, 1.42], 0.06, 0.8), m('scrape', 'jaw0', [-0.8, 0.24, 0.3], [-1.3, 0.24, -0.1], 0.08, 0.8), m('scrape', 'jaw1', [0.7, 0.24, -0.4], [1.2, 0.24, 0.0], 0.08, 0.8), m('knock', 'foot1', [-0.48, -0.1, 1.1], [0.48, -0.1, 1.1], 0.12, 0.8),
  ];
  return [...l, ...wearOf(nodes, parts.filter((p) => !/toe|button/.test(p.name)), { room: 96 - l.length, amount: 0.5 })];
}
