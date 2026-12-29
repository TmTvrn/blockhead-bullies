// What happened to him: he falls over his own plunger. Hood and chin know every floor in the valley.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set([
  'mount',
  'hatch seat',
  'chin beam',
  'hip block',
  'tail jaw',
  'tail ball',
  'swivel',
  'seam',
  'waist',
  'cuff',
  'little one',
  'little hat and feet',
  'little eyes',
  'well',
  'face plate',
  'boot',
  'tail bracket',
]);
// How bare each edge is worn: brim under every low door, chin plates by the cable, the weight on everything.
const RUB = {
  thigh: 0.88,
  shin: 0.88,
  hood: (x, y) => (y > 2.5 ? 1.08 : 0.94),
  brim: (x, y, z) => (z > 1.8 ? 1.14 : 0.98),
  'chin plate': 1.08,
  'chin trough': 1.04,
  weight: 1.14,
  chest: (x, y, z) => (z > 0.6 ? 1.02 : 0.9),
  head: 0.92,
  belly: 0.92,
  boot: (x, y, z) => (z > 0.7 ? 1.03 : 0.85),
  hatch: 0.88,
  'face plate': 0.92,
};
export function rub(parts) {
  for (const p of parts) {
    const e = p.geometry?.attributes.edge,
      f = RUB[p.name],
      q = p.geometry?.attributes.position;
    if (!e || !f) continue;
    for (let i = 0; i < e.count; i++)
      e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i))));
  }
}
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c),
    Z = 1.56,
    mine = [
      // Face plate: two corners, a hair cut on the brow, half a ring from the lip of his own plunger, rust under a screw.
      m('knock', 'head', [1.08, 0.32, Z], [0.94, 0.12, Z], 0.11, 0.9),
      m('knock', 'head', [-1.08, 2.1, Z], [-0.96, 2.28, Z], 0.09, 0.8),
      m('scuff', 'head', [-0.75, 1.75, Z], [-0.45, 2.1, Z], 0.05, 0.8),
      m('scuff', 'head', [-0.45, 2.1, Z], [0.0, 2.2, Z], 0.05, 0.7),
      m('bleed', 'head', [0.87, 0.26, Z], [0.87, 0.12, Z], 0.045, 0.6),
      m('print', 'head', [0.6, 0.24, Z], [0.42, 0.28, Z], 0.12, 0.6),
      // Hood: the lip meets the floor first when the cable pulls him in.
      m('knock', 'head', [-0.7, 2.2, 2.62], [0.3, 2.2, 2.62], 0.14, 1, [-0.2, 2.22, 2.62]),
      m('scrape', 'head', [0.45, 2.3, 2.3], [0.85, 2.37, 1.95], 0.09, 0.8),
      m('dent', 'head', [-0.4, 2.86, 0.2], null, 0.3, 0.7),
      m('scuff', 'head', [0.3, 2.86, 0.2], [0.6, 2.86, -0.5], 0.1, 0.7),
      // Cheeks: one long graze from a door frame he did not see while looking behind him.
      m('scrape', 'head', [1.42, 1.1, 0.95], [1.42, 1.0, 0.1], 0.09, 0.9),
      m('cut', 'head', [1.42, 0.8, 0.7], [1.42, 0.7, 0.1], 0.015, 0.8),
      m('crush', 'head', [-1.42, 0.8, -0.2], null, 0.16, 0.8),
      m('drip', 'head', [-1.42, 1.5, 0.8], [-1.42, 1.1, 0.8], 0.03, 0.6),
      // Where the tail taps him on the back of the head and hits the hatch.
      m('dent', 'head', [0.15, 0.7, -1.36], null, 0.16, 0.7),
      m('knock', 'tip', [-0.3, 0.6, 0.18], [0.3, 0.6, 0.18], 0.12, 0.9),
      m('scrape', 'body', [0.5, 0.3, 0.86], [0.1, 0.45, 0.87], 0.08, 0.7),
      m('dent', 'body', [-1.08, 0.3, -0.3], null, 0.2, 0.7),
      m('scuff', 'footL', [0.6, 0.3, -0.24], [0.6, 0.48, 0.36], 0.11, 0.9),
      m('scrape', 'footR', [-0.6, 0.36, 0.36], [-0.6, 0.54, -0.24], 0.1, 0.8),
      m('scuff', 'footL', [-0.36, 0.36, 1.18], [0.36, 0.36, 1.18], 0.11, 0.9),
      m('scuff', 'footR', [-0.36, 0.36, 1.18], [0.36, 0.36, 1.18], 0.11, 0.9),
    ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !p.mesh && !KEPT.has(p.name)),
      { room: 80 - mine.length, amount: 0.42 },
    ),
  ];
}
