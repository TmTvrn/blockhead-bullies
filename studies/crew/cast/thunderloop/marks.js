// His history: a life of falling over in rings. All places are in the space of the part itself.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['core', 'face mount', 'fork foot', 'hip block', 'hip cup', 'cuff', 'ankle', 'cradle', 'roller']);
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c), on = (deg, r = 2.86, z = 0.6) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r, z], mine = [
    // Face plate: corners and rim only, a hand on the cheek, rust under two screws.
    m('knock', 'hub', [1.25, -1.2, 1.02], [-1.25, 1.2, 1.02], 0.19, 0.9, [1.25, 1.2, 1.02]), m('bleed', 'hub', [-1.03, 0.92, 1.05], [-1.03, 0.62, 1.05], 0.06, 0.7), m('bleed', 'hub', [1.03, -1.04, 1.05], [1.03, -1.16, 1.05], 0.06, 0.6), m('print', 'hub', [0.95, 0.1, 1.05], [1.0, 0.32, 1.05], 0.14, 0.6),
    // The ring scrapes the floor whenever the coin runs out: long grazes along the back rim, a few in front, one block crushed for good.
    m('scrape', 'ring3', on(262, 3.02, -0.6), on(288, 3.02, -0.6), 0.09, 1), m('scrape', 'ring1', on(100, 3.04, -0.6), on(122, 3.04, -0.6), 0.08, 0.9), m('scrape', 'ring0', on(12, 3.04), on(30, 3.05), 0.07, 0.8), m('scuff', 'ring2', on(196), on(214), 0.12, 0.9), m('dent', 'ring1', on(112, 2.8), null, 0.22, 0.9), m('dent', 'ring3', on(292, 2.9), null, 0.2, 0.8), m('crush', 'ring2', on(203, 3.12, 0.56), null, 0.16, 0.8), m('cut', 'ring0', on(58, 2.7), on(64, 3.0), 0.014, 0.8), m('knock', 'ring3', on(269, 3.14, 0.58), on(247, 3.14, 0.58), 0.13, 0.9), m('knock', 'ring0', on(22, 3.14, -0.58), on(66, 3.14, 0.58), 0.13, 0.8),
    // Behind: the cover has been under him each time.
    m('scrape', 'hub', [-0.5, 0.5, -0.66], [0.1, 0.62, -0.66], 0.08, 0.8), m('drip', 'hub', [0.55, -0.35, -0.66], [0.57, -0.6, -0.66], 0.028, 0.7), m('dent', 'hub', [1.38, 0.3, 0], null, 0.2, 0.8),
    m('scuff', 'footR', [-0.35, 0.55, 0.62], [0.2, 0.6, 0.6], 0.09, 0.8), m('knock', 'footL', [0.55, 0.16, -0.46], [-0.5, 0.16, -0.46], 0.12, 0.8, [0.42, 0.7, -0.4]), m('scrape', 'footL', [0.56, 0.32, 0], [0.56, 0.3, 0.4], 0.07, 0.8),
  ];
  return [...mine, ...wearOf(nodes, parts.filter((p) => !KEPT.has(p.name)), { room: 92 - mine.length, amount: 0.65 })];
}
