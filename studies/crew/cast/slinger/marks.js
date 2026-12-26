// His history: a man who stands behind his own catapult.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
export function marks(nodes, parts) {
  const m = (kind, node, ...a) => mark(kind, nodes, node, ...a), l = [
    // The face: sponges that came back, a bolt that did not hold.
    m('dent', 'body', [0.7, 0.72, 1.6], null, 0.26, 0.8), m('scrape', 'body', [-1.0, -0.55, 1.6], [-0.55, -0.86, 1.6], 0.08, 0.9), m('cut', 'body', [0.72, -0.62, 1.6], [1.02, -0.36, 1.6], 0.013, 0.8), m('chip', 'body', [-0.12, 0.93, 1.6], [0.2, 0.95, 1.6], 0.05, 1),
    m('bleed', 'body', [-0.96, 0.74, 1.6], [-0.95, 0.4, 1.6], 0.07, 0.9), m('bleed', 'body', [0.96, -0.88, 1.6], [0.96, -1.0, 1.6], 0.07, 0.8),
    // Where the arm came down on the lid, where the key rubs, where slime ate the back.
    m('crush', 'body', [-1.45, 0.62, 1.42], null, 0.2, 0.9), m('scrape', 'body', [-0.5, 1.2, 1.15], [0.55, 1.2, 1.2], 0.1, 0.9), m('scrape', 'body', [1.8, 0.5, 0.9], [1.8, -0.4, 0.95], 0.09, 0.8), m('dent', 'body', [-1.8, -0.1, 0.3], null, 0.4, 0.9),
    m('drip', 'body', [-0.7, -0.1, -1.42], [-0.72, -0.7, -1.42], 0.035, 0.8), m('scuff', 'body', [-1.8, 0.3, -0.6], [-1.8, -0.4, 0.1], 0.14, 0.8),
    // The arm: the rope saws at its belly.
    m('scrape', 'arm', [0.1, -0.24, -1.1], [0.1, -0.22, -1.7], 0.07, 1), m('knock', 'bowl', [0.7, 0.26, -1.5], [-0.7, 0.26, -1.5], 0.2, 1, [0, 0.26, -1.85]), m('scuff', 'bowl', [-0.6, -0.35, -1.3], [0.5, -0.4, -1.4], 0.14, 0.9),
    // The right foot does the kicking.
    m('knock', 'toesR', [-0.45, -0.1, 0.7], [0.45, -0.1, 0.7], 0.15, 1, [0, -0.1, 0.8]), m('scrape', 'footR', [-0.66, -0.4, 0.3], [-0.66, -0.4, -0.4], 0.08, 0.9), m('scuff', 'shinR', [-0.2, -0.65, 0.38], [0.2, -0.8, 0.38], 0.1, 0.9),
  ];
  return [...l, ...wearOf(nodes, parts, { room: 96 - l.length, amount: 0.4 })];
}
