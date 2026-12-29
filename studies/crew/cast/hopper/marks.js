// His history: a machine that lands on everything it has. Placed marks first, corners and screws after them.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set([
  'seam',
  'mount',
  'bearing',
  'hatch seat',
  'cuff',
  'post',
  'pip',
  'pip stick',
  'lamp',
  'hoops',
  'cylinder',
  'dented cylinder',
  'shoe gap',
  'pip face',
  'pip cuts',
  'pip limbs',
  'pip soles',
  'bent hoops',
]);
// How bare each edge is worn, by where it is on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
// He lands on his soles, sits down on his belly, stands on his lid, and his knees meet over his head. Round parts stay calm.
const RUB = {
  knuckle: 1.12,
  lid: (x, y) => (y > 1.2 ? 1.05 : 0.92),
  tub: (x, y) => (y < -1 ? 1.08 : 0.93),
  'face plate': 0.9,
  hatch: 0.8,
  cylinder: 0.88,
  'dented cylinder': 0.92,
  hoops: 0.94,
  'bent hoops': 1.0,
  boot: (x, y, z) => (z > 0.9 ? 1.02 : 0.86),
  thigh: 0.86,
  post: 0.4,
  pip: 0.3,
  'pip limbs': 0.3,
  'pip face': 0.3,
};
export function rub(parts) {
  for (const p of parts) {
    const e = p.geometry?.attributes.edge,
      f = RUB[p.name],
      q = p.geometry?.attributes.position;
    if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue;
    for (let i = 0; i < e.count; i++)
      e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node)));
  }
}
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c),
    Z = 0.27;
  const mine = [
    // The face plate has met the floor with one corner, and with a second one less hard.
    m('knock', 'plate', [-0.98, 0.98, 0.25], null, 0.15, 0.9),
    m('knock', 'plate', [0.95, -1.0, 0.25], null, 0.1, 0.7),
    m('cut', 'plate', [-0.9, -0.42, Z], [-0.7, -0.62, Z], 0.012, 0.8),
    m('bleed', 'plate', [0.85, 0.76, Z], [0.86, 0.5, Z], 0.05, 0.8),
    m('print', 'plate', [0.55, -0.92, Z], [0.62, -0.74, Z], 0.13, 0.6),
    // Lid: he comes down on it, always on the same corner. Belly: he sits down on it.
    m('knock', 'body', [1.16, 1.44, 0.74], null, 0.16, 0.9),
    m('dent', 'body', [-0.85, 1.1, 0.96], null, 0.24, 0.9),
    m('knock', 'body', [-1.5, 0.72, -1.22], null, 0.14, 0.8),
    m('scrape', 'body', [-0.7, -1.1, 0.98], [0.1, -1.2, 0.9], 0.1, 0.9),
    m('knock', 'body', [-1.16, -1.36, 0.74], null, 0.16, 0.8),
    m('crush', 'body', [0.98, -0.72, -1.22], null, 0.18, 0.9),
    m('drip', 'body', [-1.05, 0.6, -1.22], [-1.05, 0.2, -1.22], 0.03, 0.8),
    m('bleed', 'body', [0.32, -0.14, -1.33], [0.32, -0.36, -1.33], 0.05, 0.8),
    // Knees: they swing past the body, knock on walls, and rust under the pin.
    m('dent', 'thighL', [0.4, 3.05, 0.58], null, 0.2, 0.9),
    m('knock', 'thighR', [0.5, 3.4, 0.3], null, 0.15, 0.9),
    m('scrape', 'thighL', [0.19, 0.95, 0.4], [0.19, 1.7, 0.32], 0.06, 0.8),
    m('scrape', 'thighR', [-0.19, 0.6, -0.35], [-0.19, 1.3, -0.3], 0.06, 0.7),
    m('bleed', 'shinL', [0.36, -0.45, 0.1], [0.55, -0.85, 0.1], 0.06, 0.9),
    m('dent', 'shinL', [0.4, -1.6, 0.5], null, 0.22, 0.9),
    m('scrape', 'shinR', [-0.61, -1.3, 0.1], [-0.61, -1.9, 0.2], 0.08, 0.8),
    m('scuff', 'shinR', [-0.1, -1.4, 0.61], [0.15, -1.9, 0.61], 0.08, 0.8),
    m('crush', 'mend', [0.1, -1.62, 0.36], null, 0.26, 1),
    // Shoes: what they do for a living.
    m('scrape', 'footL', [0.76, 0.3, -0.7], [0.76, 0.4, 0.3], 0.08, 0.9),
    m('dent', 'footL', [-0.2, 0.4, 1.85], null, 0.18, 0.8),
    m('scrape', 'footR', [-0.76, 0.4, 0.3], [-0.76, 0.28, -0.6], 0.08, 0.8),
    m('dent', 'footR', [0.25, 0.5, 1.85], null, 0.14, 0.8),
  ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !p.mesh && !KEPT.has(p.name)),
      { room: 80 - mine.length, amount: 0.5 },
    ),
  ];
}
