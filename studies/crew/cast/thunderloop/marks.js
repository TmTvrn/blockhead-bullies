// His history: a life of falling over in rings. All places are in the space of the part itself.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set([
  'hoop',
  'core',
  'face mount',
  'waist',
  'cross',
  'hip collar',
  'spring',
  'axle',
  'cuff',
  'ankle',
  'cradle',
  'roller',
]);
// How bare the edges of each part are (a number, or a function of the place in the part's own space). He rolls on the hoop, stands on his boots, ends every loop flat on his back, and people hit him under the chin.
// The hoop is round: it stays out of wearOf, its worn places are the marks below.
const RUB = {
  hoop: 1.0,
  chin: 1.06,
  'front half': (x, y, z) => (z > 1 ? 0.98 : 0.88),
  'back half': (x, y, z) => (z < -0.9 ? 0.96 : 0.88),
  cover: (x, y, z) => (Math.hypot(x, y) > 0.8 ? 0.97 : 0.84),
  'face plate': 0.9,
  bracket: 0.88,
  fork: 0.9,
  arm: 0.82,
  thigh: 0.82,
  shin: 0.82,
  boot: (x, y, z) => (y > 0.2 && y < 0.5 ? 0.6 : z > 0.3 ? 1.0 : 0.9),
  teeth: 0.6,
  pads: 0.6,
  pinion: 0.6,
  shaft: 0.6,
  toe: 0.6,
  'hip ball': 0.6,
};
export function rub(parts) {
  for (const p of parts) {
    const e = p.geometry?.attributes.edge,
      f = RUB[p.name],
      q = p.geometry?.attributes.position;
    if (!e || !f) continue;
    for (let i = 0; i < e.count; i++)
      e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node)));
  }
}
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c),
    on = (deg, r = 2.65, z = 0.55) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r, z],
    mine = [
      // Face plate: corners and rim only, a hand on the cheek, rust under two screws.
      m('knock', 'hub', [1.05, -1.05, 1.34], [-1.05, 1.05, 1.34], 0.17, 0.9, [1.05, 1.05, 1.34]),
      m('bleed', 'hub', [-0.86, 0.76, 1.37], [-0.86, 0.5, 1.37], 0.055, 0.7),
      m('bleed', 'hub', [0.86, -0.88, 1.37], [0.86, -1.0, 1.37], 0.055, 0.6),
      m('print', 'hub', [0.84, 0.05, 1.37], [0.88, 0.24, 1.37], 0.12, 0.6),
      // The hoop scrapes the floor whenever the coin runs out: long grazes along the back rim, a few in front, one block crushed for good.
      m('scrape', 'ring2', on(262, 2.78, -0.55), on(288, 2.78, -0.55), 0.09, 1),
      m('scrape', 'ring0', on(80, 2.78, -0.55), on(102, 2.78, -0.55), 0.08, 0.9),
      m('scrape', 'ring0', on(12, 2.78), on(30, 2.78), 0.07, 0.7),
      m('scuff', 'ring1', on(196), on(214), 0.11, 0.8),
      m('dent', 'ring0', on(98, 2.62), null, 0.2, 0.8),
      m('dent', 'ring2', on(320, 2.66), null, 0.2, 0.8),
      m('crush', 'ring1', on(203, 2.86, 0.5), null, 0.15, 0.8),
      m('cut', 'ring0', on(44, 2.52), on(49, 2.78), 0.014, 0.8),
      m('knock', 'ring2', on(288, 2.88, 0.5), on(252, 2.88, 0.5), 0.12, 0.8),
      // Behind: the cover has been under him each time. Before: where hands that did not know better have hit beside the cap.
      m('scrape', 'hub', [-0.5, 0.5, -1.2], [0.1, 0.62, -1.2], 0.08, 0.8),
      m('drip', 'hub', [0.55, -0.35, -1.2], [0.57, -0.6, -1.2], 0.028, 0.7),
      m('dent', 'hub', [1.45, -0.3, 0.75], null, 0.2, 0.8),
      m('scuff', 'hub', [-0.7, -1.28, 1.2], [-0.4, -1.24, 1.2], 0.07, 0.7),
      m('knock', 'hub', [1.45, 1.05, 1.1], [-1.05, 1.45, 1.1], 0.13, 0.8, [-1.45, -1.05, 1.1]),
      m('scuff', 'footR', [-0.3, 0.45, 0.5], [0.18, 0.5, 0.48], 0.08, 0.8),
      m('knock', 'footL', [0.47, 0.14, -0.5], [-0.45, 0.14, -0.5], 0.11, 0.8, [0.38, 0.6, -0.42]),
      m('scrape', 'footL', [0.49, 0.28, 0], [0.49, 0.26, 0.35], 0.06, 0.8),
    ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !KEPT.has(p.name)),
      { room: 92 - mine.length, amount: 0.65 },
    ),
  ];
}
