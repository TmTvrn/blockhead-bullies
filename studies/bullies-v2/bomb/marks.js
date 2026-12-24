// His history. First what happened to him, one by one; the rest of the room goes to corners and screws (wearOf).
import { mark, wearOf } from '../skin/marks.js';
// Rubber and little iron parts keep their paint: they are hit less often than the plates.
const KEPT = new Set(['fuse', 'collar', 'arch', 'hinge', 'hinge leaf', 'gasket', 'powder drum', 'label', 'ribs', 'cuff', 'key mount', 'mount']);
export function marks(nodes, parts, { local, tips }) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, local(node, a), b && local(node, b), w, power, c && local(node, c)), t = tips;
  const mine = [
    // The points of the star go first.
    mark('knock', nodes, 'star', t[0], t[2], 0.13, 1, t[4]), mark('knock', nodes, 'star', t[1], t[3], 0.09, 0.8, t[5]),
    // The face plate: a fall on the lower left corner, a long scrape over the cheek, rust under the screws, hands.
    m('knock', 'petal0', [1.2, 2.0, 2.31], [1.25, 4.3, 2.31], 0.26, 1, [-1.22, 4.3, 2.31]), m('scrape', 'petal0', [-1.1, 2.75, 2.33], [-0.55, 2.35, 2.33], 0.09, 0.9), m('dent', 'petal0', [0.15, 3.95, 2.33], null, 0.3, 0.7), m('cut', 'petal0', [0.62, 2.5, 2.33], [1.02, 2.82, 2.33], 0.012, 0.8), m('chip', 'petal0', [-0.2, 4.36, 2.33], [0.25, 4.39, 2.33], 0.05, 1), m('print', 'petal0', [0.35, 2.25, 2.33], [0.42, 2.5, 2.33], 0.16, 0.7),
    m('bleed', 'petal0', [-0.98, 4.04, 2.33], [-0.96, 3.62, 2.33], 0.075, 0.9), m('bleed', 'petal0', [0.99, 2.14, 2.33], [0.99, 1.88, 2.33], 0.08, 0.8), m('bleed', 'petal0', [0.98, 4.04, 2.33], [0.99, 3.7, 2.33], 0.05, 0.6),
    // The ball: dents where he rolled into things, a graze along the belt, a deep blow at the back left.
    m('dent', 'petal2', [2.1, 3.3, 0.35], null, 0.34, 1), m('dent', 'petal6', [-2.05, 2.7, -0.3], null, 0.4, 1), m('scrape', 'petal1', [1.75, 3.55, 1.15], [1.2, 3.35, 1.72], 0.1, 0.9), m('crush', 'petal3', [1.62, 2.72, -1.45], null, 0.2, 0.9),
    m('dent', 'lid', [1.1, 4.5, 0.9], null, 0.3, 0.9), m('scuff', 'lid', [-1.2, 4.3, 0.9], [-0.5, 4.45, 1.3], 0.09, 0.8), m('cut', 'petal7', [-1.35, 2.5, 1.45], [-1.62, 2.95, 1.35], 0.013, 0.9), m('drip', 'petal5', [-1.45, 3.6, -1.42], [-1.5, 3.2, -1.48], 0.03, 0.8),
    m('bleed', 'petal4', [-0.59, 2.21, -2.31], [-0.6, 1.95, -2.31], 0.06, 0.8), m('bleed', 'petal4', [0, 2.35, -2.31], [0, 2.0, -2.31], 0.09, 0.7), m('scrape', 'petal4', [0.5, 3.25, -2.31], [0.75, 2.9, -2.31], 0.07, 0.8),
    // Boots: the toes.
    ...[[1, 'bootL'], [-1, 'bootR']].flatMap(([s, n]) => { const x = s * 1.15; return [m('knock', n, [x - 0.39, 0.46, 1.17], [x + 0.39, 0.46, 1.17], 0.15, 0.7, [x + 0.1 * s, 0.2, 1.21]), m('scrape', n, [x - 0.2, 0.62, 0.86], [x + 0.25, 0.7, 0.66], 0.08, 0.8), m('scuff', n, [x + 0.64 * s, 0.3, -0.3], [x + 0.62 * s, 0.4, 0.3], 0.09, 0.9)]; }),
  ];
  return [...mine, ...wearOf(nodes, parts.filter((p) => !KEPT.has(p.name)), { room: 96 - mine.length, amount: 0.85 })];
}
