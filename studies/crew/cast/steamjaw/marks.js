// What happened to him: he bites first and looks later. Tusks, chin and cap have paid for it; the face has not.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set([
  'gasket',
  'palate',
  'neck',
  'mount',
  'hip socket',
  'mouth floor',
  'sockets',
  'rod bracket',
  'peg plate',
  'gland',
  'gum',
  'knee fork',
  'cuff',
  'sole',
  'ankle ball',
  'closed eyes',
  'little one',
  'little feet and ears',
  'pillow',
  'valve',
  'valve lid',
  'hinge cap',
  'key boss',
  'face plate',
  'skid',
  'race',
  'bore',
  'ear bore',
  'peg',
  'peg head',
  'rod eye',
  'rod stud',
  'leg pins',
  'key',
]);
// He bites on steel, rim against rim, and ploughs the floor with his keel. How bare each edge is worn, by place on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  jaw: (x, y) => (y > -0.6 ? 1.08 : y < -1.2 ? 1.02 : 0.86),
  'jaw floor': 1.0,
  ear: 1.0,
  'roof cap': (x, y, z) => (z > 1.2 ? 0.9 : 0.86),
  head: (x, y) => (y > 2.3 ? 0.94 : 0.84),
  'back door': 0.86,
  cylinder: 0.86,
  boot: (x, y, z) => (z > 0.6 ? 0.96 : 0.84),
  thigh: 0.82,
  shin: 0.84,
  'face plate': 0.88,
  'little one': 0.8,
  'little feet and ears': 0.8,
  pillow: 0.8,
};
export function rub(parts) {
  for (const p of parts) {
    const e = p.geometry?.attributes.edge,
      f = RUB[p.name],
      q = p.geometry?.attributes.position;
    if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue;
    for (let i = 0; i < e.count; i++)
      e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i))));
  }
}
export function marks(nodes, parts, { local, on }) {
  const m = (kind, node, a, b, w, power, c) =>
    mark(kind, nodes, node, local(node, a), b && local(node, b), w, power, c && local(node, c));
  const mine = [
    // Face plate: two chipped corners, a scrape on its upper edge, rust under one screw, a hand.
    m('knock', 'upper', on(1.03, -1.0, 0.24), on(0.88, -1.05, 0.22), 0.12, 0.9),
    m('knock', 'upper', on(-1.0, 1.0, 0.24), on(-1.05, 0.88, 0.22), 0.09, 0.8),
    m('cut', 'upper', on(-0.55, 0.9, 0.25), on(-0.2, 0.97, 0.25), 0.012, 0.7),
    m('bleed', 'upper', on(-0.83, 0.75, 0.25), on(-0.82, 0.45, 0.25), 0.05, 0.5),
    m('print', 'upper', on(0.62, -0.94, 0.25), on(0.45, -0.9, 0.25), 0.12, 0.6),
    // Brick: the front edge above the teeth hits his own jaw, a graze by the hip, a dent behind.
    m('knock', 'upper', [-1.3, 1.86, 1.53], [-0.6, 1.84, 1.55], 0.13, 0.9),
    m('crush', 'upper', [-1.7, 2.75, 1.0], null, 0.17, 0.7),
    m('scrape', 'upper', [1.7, 3.3, -0.5], [1.7, 3.05, -0.72], 0.08, 0.7),
    m('dent', 'upper', [-0.9, 2.2, -1.85], null, 0.3, 0.8),
    m('scuff', 'upper', [1.2, 4.2, -1.85], [1.3, 3.6, -1.85], 0.1, 0.7),
    // Cap: the bolt comes down on it, always on the same spot.
    m('dent', 'roof', [0.1, 5.08, 0.7], null, 0.32, 1),
    m('scrape', 'roof', [0.3, 5.08, 0.9], [0.6, 5.08, 0.6], 0.07, 0.8),
    m('knock', 'roof', [1.68, 4.95, 1.1], [1.66, 4.95, 0.7], 0.1, 0.9),
    // Jaw: chin and front corners plough the floor, an old bite of his own.
    m('knock', 'lower', [-1.2, 0.95, 2.26], [0.1, 0.92, 2.27], 0.16, 1, [1.1, 0.95, 2.26]),
    m('scrape', 'lower', [-0.4, 1.2, 2.32], [0.3, 1.05, 2.29], 0.1, 0.8),
    m('dent', 'lower', [0.1, 1.55, 2.42], null, 0.26, 0.8),
    m('knock', 'lower', [2.1, 1.93, 1.8], [2.1, 1.93, 1.4], 0.09, 0.9),
    m('scuff', 'lower', [-2.04, 1.3, 0.2], [-2.04, 1.45, 0.8], 0.1, 0.7),
    m('bleed', 'lower', [1.35, 1.32, 2.36], [1.35, 1.08, 2.31], 0.06, 0.6),
    // Boots: he stamps when he is stuck.
    m('scrape', 'footR', [-3.31, 0.3, -1.2], [-3.3, 0.42, -1.7], 0.08, 0.8),
    m('scuff', 'footL', [2.5, 0.45, -0.6], [2.9, 0.4, -0.55], 0.09, 0.9),
  ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !p.mesh && !KEPT.has(p.name)),
      { room: 80 - mine.length, amount: 0.4 },
    ),
  ];
}
