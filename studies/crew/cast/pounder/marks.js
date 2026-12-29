// His history. The fist has hit everything there is; the little arm has hardly been outside. Then corners and screws (wearOf).
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set([
  'core',
  'throat',
  'big cup',
  'small cup',
  'waist ball',
  'pin hole',
  'bellows',
  'neck ball',
  'hip ball',
  'ankle ball',
  'cuff',
  'knee',
  'wrist',
  'knuckle bed',
  'thumb ball',
  'finger pin',
  'little eye',
  'glove cuff',
  'face bed',
  'key bed',
  'little upper arm',
  'little forearm',
  'little shoulder',
  'step',
  'step feet',
  'sole',
]);
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c);
  const mine = [
    // Face: a knock on the lower left corner, dust of rust under two screws, one scrape on the cheek, a print of his own little hand.
    m('knock', 'head', [0.97, -0.55, 0.84], null, 0.16, 0.9),
    m('knock', 'head', [-0.96, 1.0, 0.84], null, 0.1, 0.7),
    m('bleed', 'head', [-0.8, 0.9, 0.86], [-0.8, 0.66, 0.86], 0.05, 0.7),
    m('bleed', 'head', [0.8, -0.63, 0.86], [0.8, -0.74, 0.86], 0.05, 0.7),
    m('scrape', 'head', [-0.9, -0.2, 0.86], [-0.76, -0.38, 0.86], 0.05, 0.8),
    m('print', 'head', [0.75, -0.3, 0.86], [0.8, -0.16, 0.86], 0.12, 0.7),
    // The brow has met low beams.
    m('knock', 'head', [0.45, 1.36, 0.94], [1.05, 1.3, 0.9], 0.13, 0.9),
    // The spot he pounds when he laughs: one torn crater and the dents round it.
    m('crush', 'chest', [-0.72, 1.12, 1.29], null, 0.17, 0.9),
    m('dent', 'chest', [-1.05, 1.3, 1.3], null, 0.26, 0.9),
    m('dent', 'chest', [0.55, 0.2, 1.05], null, 0.24, 0.8),
    m('scrape', 'chest', [1.0, 1.05, 1.27], [1.35, 1.25, 1.08], 0.08, 0.9),
    m('drip', 'chest', [1.2, 1.64, 1.2], [1.22, 1.35, 1.18], 0.03, 0.8),
    m('scuff', 'chest', [1.72, 1.4, -0.3], [1.68, 1.1, 0.4], 0.1, 0.8),
    // Fell on his back more than once.
    m('knock', 'chest', [0.7, 2.35, -1.05], [-0.6, 2.35, -1.05], 0.12, 0.8),
    m('scrape', 'chest', [0.5, 2.0, -1.47], [0.72, 1.62, -1.47], 0.07, 0.8),
    m('bleed', 'chest', [0, 0.76, -1.45], [0, 0.6, -1.42], 0.07, 0.7),
    // The big arm: the corner of the shoulder, dents in the sleeve, the fist worn where it lands.
    m('knock', 'upper', [-0.4, -0.36, 0.96], [-0.96, -0.36, 0.4], 0.13, 0.9),
    m('dent', 'upper', [0.5, 0.0, 0.8], null, 0.24, 0.8),
    m('dent', 'fore', [0.12, 0.95, 0.84], null, 0.24, 1),
    m('scrape', 'fore', [-0.3, 1.36, 0.97], [0.25, 1.44, 1.0], 0.07, 0.9),
    m('knock', 'fore', [0.45, 1.74, 1.1], null, 0.12, 0.9),
    m('dent', 'fist', [0.3, 0.45, 0.66], null, 0.26, 1),
    m('knock', 'fist', [1.25, 0.46, 0.64], null, 0.16, 0.9),
    m('scrape', 'fist', [-0.6, 0.4, 0.66], [-0.2, 0.55, 0.66], 0.06, 0.8),
    m('knock', 'finger0', [-0.27, 0.62, 0.28], null, 0.13, 0.8),
    m('knock', 'finger1', [0.58, 0.62, 0.28], [0.06, 0.64, 0.3], 0.1, 0.8),
    m('knock', 'finger2', [0.27, 0.6, 0.28], null, 0.12, 0.8),
    m('knock', 'footL', [0.4, 0.3, 1.04], [-0.2, 0.3, 1.04], 0.13, 0.8),
    m('scrape', 'footR', [-0.3, 0.5, 0.7], [0.15, 0.55, 0.62], 0.07, 0.8),
    m('scuff', 'footR', [-0.55, 0.28, -0.3], [-0.55, 0.3, 0.3], 0.09, 0.9),
    // The glove is polished; only the finger tips of it are dull.
    m('scuff', 'mitt', [-0.19, 0.37, 0.15], [0.19, 0.37, 0.15], 0.1, 0.6),
  ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !KEPT.has(p.name)),
      { room: 30, amount: 0.7, bleeds: false },
    ),
  ];
}
