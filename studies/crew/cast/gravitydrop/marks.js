// What happened to him: his own trays have hit him for years, always on the same corners. The face has been spared.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set([
  'gasket',
  'waist',
  'mount',
  'hip socket',
  'hip ball',
  'gland',
  'cuff',
  'sole',
  'face plate',
  'hinge pin',
  'axle cap',
  'bail pins',
  'hook',
  'nut',
  'wheel',
  'little one',
  'little feet and hands',
  'little eyes and mouth',
  'key',
  'key boss',
]);
// Trays and chain bang against his sides, his stilts and the brackets for a living. How bare each edge is worn: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  bracket: 1.12,
  head: (x, y, z) => (Math.abs(x) > 1.5 ? (z > 0 ? 1.0 : 0.94) : 0.87),
  'top plate': 0.98,
  'back door': 0.88,
  'hip block': 1.02,
  arm: 0.9,
  stilt: (x) => (Math.abs(x) > 0.4 ? 1.0 : 0.84),
  boot: (x, y, z) => (z > 0.7 ? 1.0 : 0.84),
  'face plate': 0.9,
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
export function marks(nodes, parts, { local, on }) {
  const m = (kind, node, a, b, w, power, c) =>
    mark(kind, nodes, node, local(node, a), b && local(node, b), w, power, c && local(node, c));
  const mine = [
    // Face plate: two chipped corners, a thin cut under the chain, a thumb.
    m('knock', 'body', on(1.17, 0.95, 0.24), on(1.0, 1.17, 0.24), 0.11, 0.9),
    m('knock', 'body', on(-1.17, -0.97, 0.24), on(-1.0, -1.17, 0.24), 0.09, 0.8),
    m('cut', 'body', on(-0.5, 1.06, 0.25), on(0.05, 1.1, 0.25), 0.013, 0.7),
    m('bleed', 'body', on(0.95, 0.84, 0.25), on(0.96, 0.5, 0.25), 0.05, 0.45),
    m('print', 'body', on(-0.55, -1.02, 0.25), on(-0.35, -0.98, 0.25), 0.12, 0.5),
    // Crown: here the tray comes down after every drop.
    m('dent', 'body', [0.85, 6.63, 0.35], null, 0.34, 1),
    m('scrape', 'body', [0.5, 6.63, 0.5], [1.05, 6.63, 0.15], 0.1, 0.9),
    m('knock', 'body', [1.75, 6.3, 0.75], [1.75, 6.35, 0.2], 0.12, 0.9),
    m('crush', 'body', [1.8, 5.75, 0.45], null, 0.17, 0.7),
    // Flanks: swinging trays; the back meets walls.
    m('scrape', 'body', [-1.8, 4.6, 0.8], [-1.8, 4.75, 0.15], 0.1, 0.8),
    m('dent', 'body', [-1.8, 5.1, -0.75], null, 0.28, 0.7),
    m('scuff', 'body', [1.25, 5.9, -1.3], [1.3, 5.2, -1.3], 0.1, 0.7),
    m('bleed', 'body', [-0.68, 4.4, -1.42], [-0.67, 4.22, -1.42], 0.05, 0.5),
    // Stilts and boots: they knock against each other, and they have done the splits.
    m('scrape', 'legL', [0.4, 1.9, 0.1], [0.4, 2.3, 0.0], 0.1, 0.8),
    m('scrape', 'legR', [-0.4, 1.75, 0.0], [-0.4, 2.2, 0.15], 0.1, 0.8),
    m('scuff', 'bootL', [1.52, 0.3, 0.4], [1.5, 0.3, -0.4], 0.1, 0.9),
    m('scuff', 'bootR', [-1.52, 0.3, 0.3], [-1.5, 0.3, -0.5], 0.1, 0.9),
    m('knock', 'bootL', [0.35, 0.3, 1.15], [1.3, 0.3, 1.15], 0.09, 0.8),
    m('knock', 'bootR', [-0.4, 0.3, 1.15], [-0.9, 0.3, 1.17], 0.09, 0.8),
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
