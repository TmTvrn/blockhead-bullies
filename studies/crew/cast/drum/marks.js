// His history: years of beating on himself, and of missing.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['pan', 'beam', 'shutter']);
export function marks(nodes, parts, { local }) {
  const m = (kind, node, a, b, w, power, c) =>
      mark(kind, nodes, node, local(node, a), b && local(node, b), w, power, c && local(node, c)),
    on = (q, y) => {
      const r = 2 / Math.cos(((q + 8 * Math.PI + Math.PI / 8) % (Math.PI / 4)) - Math.PI / 8);
      return [Math.sin(q) * r, 2.1 + (y - 2.1) * 1.4, Math.cos(q) * r];
    },
    onFace = (x, y) => [x * 1.27, 3.53 + (y - 3.09) * 1.27, 2.42];
  const mine = [
    // Face plate: a fall on the lower right corner, a stick that came down too low, rust, a hand.
    m('knock', 'front', onFace(0.86, 2.2), onFace(-0.9, 3.96), 0.2, 1, onFace(0.92, 2.5)),
    m('scrape', 'front', onFace(-0.82, 2.62), onFace(-0.5, 2.36), 0.06, 0.8),
    m('chip', 'front', onFace(-0.15, 4.02), onFace(0.2, 4.03), 0.04, 1),
    m('print', 'front', onFace(0.3, 2.3), onFace(0.36, 2.5), 0.13, 0.6),
    m('bleed', 'front', onFace(-0.75, 2.28), onFace(-0.75, 2.13), 0.055, 0.8),
    m('bleed', 'front', onFace(0.75, 3.8), onFace(0.76, 3.55), 0.045, 0.7),
    // The belt of the shell under the head hoop: beaters that missed, on both sides where they come down.
    m('dent', 'front', on(1.12, 3.75), null, 0.24, 0.9),
    m('dent', 'front', on(-1.2, 3.7), null, 0.28, 1),
    m('scrape', 'front', on(0.98, 3.9), on(1.2, 3.55), 0.07, 0.8),
    m('cut', 'front', on(-0.6, 2.75), on(-0.42 - 0.12, 3.15), 0.014, 0.8),
    m('scuff', 'front', on(-0.95, 2.9), on(-0.75, 3.0), 0.08, 0.7),
    m('crush', 'back', on(2.0, 2.95), null, 0.17, 0.9),
    m('scrape', 'back', on(-2.1, 3.2), on(-1.85, 2.9), 0.08, 0.9),
    m('dent', 'back', on(-2.7, 3.6), null, 0.26, 0.8),
    m('drip', 'back', on(2.72, 3.9), on(2.73, 3.5), 0.03, 0.8),
    m('bleed', 'back', on(2.36, 2.95), on(2.36, 2.62), 0.06, 0.8),
    // Keel: things he drove over.
    m('scrape', 'low', [-0.3, 1.25, 1.1], [0.25, 1.35, 1.17], 0.09, 1),
    // Saddles: his own sticks fall there; lips rub on walls.
    m('chip', 'treadL', [2.28, 1.5, -0.3], [2.28, 1.5, 0.35], 0.05, 0.9),
    m('scrape', 'treadL', [2.28, 1.42, 0.5], [2.28, 1.36, 0.8], 0.05, 0.9),
    m('chip', 'treadR', [-2.28, 1.45, 0.2], [-2.28, 1.5, 0.75], 0.05, 1),
    m('dent', 'treadR', [-1.6, 1.67, 0], null, 0.18, 0.8),
    // Elbows swing out and hit door frames.
    mark('scrape', nodes, 'upperL', [0.32, 0.55, 0.05], [0.3, 0.9, -0.05], 0.06, 0.8),
    mark('scrape', nodes, 'foreR', [-0.3, 0.55, 0.05], [-0.28, 0.85, 0], 0.06, 0.9),
    mark('cut', nodes, 'foreL', [0.1, 0.55, 0.3], [-0.1, 0.8, 0.28], 0.012, 0.8),
  ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !p.mesh && !KEPT.has(p.name)),
      { room: 96 - mine.length, amount: 0.75 },
    ),
  ];
}
