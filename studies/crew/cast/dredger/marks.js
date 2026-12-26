// His history: a careful man to whom things happen.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
export function marks(nodes, parts) {
  const m = (kind, node, ...a) => mark(kind, nodes, node, ...a), l = [
    // The face: his own hook came back once.
    m('crush', 'body', [0.62, 0.62, 1.24], null, 0.13, 0.9), m('scrape', 'body', [-0.85, 0.2, 1.24], [-0.5, 0.55, 1.24], 0.07, 0.8), m('cut', 'body', [-0.75, -0.6, 1.24], [-0.4, -0.76, 1.24], 0.012, 0.8), m('chip', 'body', [0.1, -0.81, 1.24], [0.4, -0.8, 1.24], 0.045, 1), m('bleed', 'body', [-0.82, 0.62, 1.24], [-0.81, 0.3, 1.24], 0.06, 0.9),
    // Slime over the rim ate the paint off his side, the jib scraped his lid.
    m('drip', 'body', [1.3, 0.3, 0.3], [1.3, -0.4, 0.3], 0.035, 0.9), m('drip', 'body', [1.3, 0.25, 0.05], [1.3, -0.1, 0.05], 0.03, 0.8), m('dent', 'body', [-1.3, 0.1, -0.2], null, 0.32, 0.9), m('scrape', 'body', [-0.9, -0.3, -1.08], [-0.6, -0.65, -1.08], 0.08, 0.8), m('scuff', 'body', [-1.3, -0.5, 0.5], [-1.3, 0.2, 0.6], 0.12, 0.8),
    // Knees knock together, the pail knocks at the shins.
    ...[0, 1, 2].flatMap((i) => [m('scrape', 'shin' + i, [0.05, -1.0, 0.15], [0.05, -1.5, 0.15], 0.06, 0.9), m('scuff', 'thigh' + i, [0, -1.0, 0.17], [0, -1.6, 0.17], 0.08, 0.8), m('knock', 'foot' + i, [0.4, -0.2, 0.42], [-0.4, -0.2, 0.42], 0.12, 0.8)]),
    m('knock', 'tub', [0.6, 0.2, 0.8], [-0.7, 0.2, 0.7], 0.16, 1, [0.5, 0.2, -0.85]), m('scrape', 'tub', [-0.2, -0.05, 1.0], [0.3, 0.02, 1.0], 0.08, 0.9),
  ];
  return [...l, ...wearOf(nodes, parts, { room: 96 - l.length, amount: 0.6 })];
}
