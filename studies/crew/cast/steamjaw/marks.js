// What happened to him: he bites first and looks later. Lips and chin have paid for it; the face has not.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['throat plate', 'hip', 'mouth floor', 'palate', 'back plate', 'mount', 'peg plate', 'rod bracket', 'knee fork', 'saddle', 'cuff', 'valve foot', 'gauge foot', 'dial marks', 'dial red', 'needle', 'closed eyes', 'little one', 'little feet and ears', 'gauge', 'valve', 'valve lid', 'rivet', 'collars', 'bushings', 'hatch boss', 'boss', 'face plate', 'toe cap', 'skid', 'race', 'sleeve', 'bore', 'ear bore']);
export function marks(nodes, parts, { local, on, f }) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, local(node, a), b && local(node, b), w, power, c && local(node, c)), front = (x, y) => [x, y, f(y)];
  const mine = [
    // Face plate: one fallen corner, a scrape along the cheek, rust under two screws, a hand.
    m('knock', 'upper', on(1.0, -0.98, 0.22), on(0.86, -1.02, 0.2), 0.12, 0.9), m('knock', 'upper', on(-0.98, 0.98, 0.22), on(-1.02, 0.86, 0.2), 0.09, 0.8), m('cut', 'upper', on(-0.55, 0.86, 0.24), on(-0.2, 0.93, 0.24), 0.012, 0.7), m('bleed', 'upper', on(-0.8, 0.72, 0.24), on(-0.79, 0.42, 0.24), 0.05, 0.6), m('bleed', 'upper', on(0.8, -0.86, 0.24), on(0.8, -1.0, 0.24), 0.05, 0.6), m('print', 'upper', on(0.62, -0.9, 0.24), on(0.45, -0.86, 0.24), 0.12, 0.6),
    // Head: the roof edge that meets every door frame, a dent where a cylinder peg was once pushed in, a graze on the right cheek.
    m('knock', 'upper', [-1.05, 6.1, 2.5], [-0.5, 6.12, 2.5], 0.15, 0.9, [-1.2, 5.8, 2.5]), m('dent', 'upper', [1.6, 4.35, 2.1], null, 0.32, 0.9), m('crush', 'upper', [-1.6, 4.5, 2.0], null, 0.17, 0.8), m('scrape', 'upper', [1.6, 3.95, 0.7], [1.6, 4.2, 0.35], 0.08, 0.8), m('scuff', 'upper', [0.4, 5.75, 1.1], [-0.2, 5.6, 0.7], 0.12, 0.7), m('drip', 'upper', [-1.38, 5.4, 1.3], [-1.55, 5.05, 1.3], 0.03, 0.7),
    // Lower jaw: chin and front corners plough the floor, an old bite of his own under the lip.
    m('knock', 'lower', [-1.1, 1.72, 2.9], [0.1, 1.72, 2.95], 0.17, 1, [1.0, 1.75, 2.9]), m('scrape', 'lower', [-0.35, 2.0, 3.0], [0.3, 1.86, 2.97], 0.1, 0.9), m('dent', 'lower', [0.05, 2.35, 3.08], null, 0.28, 0.8), m('scrape', 'lower', [1.45, 1.95, 2.0], [1.5, 2.1, 1.45], 0.08, 0.8), m('scuff', 'lower', [-1.5, 2.1, 1.2], [-1.5, 2.3, 2.1], 0.1, 0.8), m('bleed', 'lower', [0.75, 2.14, 3.05], [0.75, 1.9, 3.0], 0.06, 0.7),
    // Seat and back: where he lands after every pop.
    m('knock', 'cap', [-1.0, 2.1, -2.45], [1.0, 2.1, -2.45], 0.16, 1, [0, 2.08, -2.45]), m('scrape', 'cap', [0.4, 2.5, -2.58], [-0.2, 2.42, -2.58], 0.09, 0.8), m('dent', 'body', [0.94, 2.6, -0.95], null, 0.2, 0.7), m('scuff', 'body', [-1.42, 3.4, -1.2], [-1.42, 2.8, -1.2], 0.09, 0.7),
    // Boots: he stamps when he is stuck.
    m('scrape', 'footR', [-1.42, 0.3, 0.2], [-1.4, 0.45, -0.3], 0.08, 0.8), m('scuff', 'footL', [1.42, 0.25, -0.3], [1.42, 0.4, 0.3], 0.09, 0.9),
  ];
  return [...mine, ...wearOf(nodes, parts.filter((p) => !p.mesh && !KEPT.has(p.name) && !(p.name === 'boot' && p.node === 'footL')), { room: 90 - mine.length, amount: 0.6 })];
}
