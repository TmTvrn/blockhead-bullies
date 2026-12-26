// His history: a careful man to whom things happen.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
export function marks(nodes, parts) {
  const F = 1.75, m = (kind, node, ...a) => mark(kind, nodes, node, ...a), l = [
    // The face: his own hook came back once.
    m('crush', 'body', [0.95, 0.72, F], null, 0.17, 0.9), m('scrape', 'body', [-1.2, 0.3, F], [-0.85, 0.66, F], 0.08, 0.8), m('cut', 'body', [-1.1, -0.72, F], [-0.7, -0.96, F], 0.014, 0.8), m('chip', 'body', [0.1, -1.19, F], [0.5, -1.18, F], 0.05, 1), m('bleed', 'body', [-1.16, 0.92, F], [-1.15, 0.5, F], 0.07, 0.8),
    // Slime over the rim ate the paint off his side, the hook scraped his lid.
    m('drip', 'body', [1.95, 0.5, 0.5], [1.95, -0.5, 0.5], 0.04, 0.8), m('drip', 'body', [1.95, 0.4, 0.1], [1.95, -0.1, 0.1], 0.035, 0.7), m('dent', 'body', [-1.95, 0.1, -0.2], null, 0.42, 0.9), m('scrape', 'body', [-1.1, -0.5, -1.55], [-0.7, -0.95, -1.55], 0.09, 0.8), m('scuff', 'body', [-1.95, -0.7, 0.7], [-1.95, 0.2, 0.8], 0.14, 0.7),
    ...[0, 1, 2].flatMap((i) => [m('scrape', 'shin' + i, [0.1, -0.6, 0.38], [0.05, -0.95, 0.42], 0.07, 0.8), m('knock', 'foot' + i, [0.4, -0.4, 0.8], [-0.4, -0.4, 0.8], 0.12, 0.7)]),
    m('knock', 'tub', [0.7, 0.2, 0.98], [-0.8, 0.2, 0.9], 0.16, 0.9, [0.6, 0.2, -1.05]), m('scrape', 'tub', [-0.2, -0.1, 1.2], [0.35, 0.0, 1.2], 0.09, 0.8), m('scrape', 'jib', [0.42, 0.1, 1.0], [0.4, -0.1, 1.5], 0.08, 0.8),
  ];
  return [...l, ...wearOf(nodes, parts, { room: 96 - l.length, amount: 0.4 })];
}
