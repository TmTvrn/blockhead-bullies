// What his chin has done to him. Then corners and screws by themselves (wearOf).
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set([
  'turntable seat',
  'mount',
  'cuff',
  'ankle',
  'groove',
  'bearing',
  'thigh',
  'shin',
  'axle fork',
  'wrist ears',
]);
// How bare the edges are, by part, in the part's own space: he lands on the iron under his chin, and the blow goes up into the block. Called after marks(): wearOf looks for fresh edges.
const RUB = {
  'head block': (x, y, z) => (y < -0.9 ? 1.1 : z > 3.2 ? 1.0 : 0.9),
  'face plate': 0.92,
  'elbow caps': 1.02,
  'wrist ears': 0.92,
  'lower arm': 0.86,
  'upper arm': 0.82,
  'axle fork': 0.84,
  'hip block': 0.88,
  thigh: 0.8,
  shin: 0.82,
  boot: (x, y, z) => (z > 0.8 ? 1.0 : 0.84),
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
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c);
  const mine = [
    // Face: one old scrape in the corner, a chip on top, rust under a screw.
    m('scrape', 'head', [-1.04, 0.66, 3.74], [-0.72, 0.98, 3.74], 0.07, 0.7),
    m('chip', 'head', [0.3, 1.1, 3.74], [0.62, 1.11, 3.74], 0.05, 1),
    m('bleed', 'head', [0.9, 0.78, 3.74], [0.9, 0.62, 3.74], 0.05, 0.6),
    // Block: the edges over the slab take the splinters, the roof corners the falls, the sides what stood in the way.
    m('knock', 'head', [1.68, -1.12, 3.2], [1.68, -1.12, 2.7], 0.14, 1),
    m('knock', 'head', [-1.68, -1.12, 1.4], [-1.68, -1.12, 1.8], 0.13, 0.9),
    m('knock', 'head', [-1.66, 1.1, 3.4], [-1.3, 1.1, 3.55], 0.15, 1),
    m('knock', 'head', [1.6, 1.12, 0.9], [1.3, 1.12, 0.78], 0.14, 0.9),
    m('dent', 'head', [1.7, 0.45, 2.9], null, 0.26, 0.8),
    m('scrape', 'head', [1.7, 0.6, 1.5], [1.7, 0.25, 2.3], 0.08, 0.8),
    m('scrape', 'head', [-1.7, 0.3, 2.7], [-1.7, -0.1, 1.7], 0.1, 0.8),
    m('dent', 'head', [-1.7, 0.7, 1.6], null, 0.2, 0.7),
    m('scuff', 'head', [0.3, 1.3, 3.1], [-0.6, 1.3, 3.2], 0.08, 0.6),
    // The iron: round prints of everything he ever ran it into, and drag marks along the front.
    m('dent', 'slab', [0.62, -0.45, 0.4], null, 0.3, 0.8),
    m('dent', 'slab', [-0.55, -0.45, -0.2], null, 0.36, 0.9),
    m('dent', 'slab', [-0.1, -0.45, 0.8], null, 0.2, 0.7),
    m('scrape', 'slab', [-1.2, -0.45, -0.8], [0.3, -0.45, -1.05], 0.1, 0.8),
    m('dent', 'slab', [-0.75, 0.0, 1.5], null, 0.17, 0.9),
    m('scrape', 'slab', [0.3, -0.1, 1.5], [1.2, 0.08, 1.5], 0.08, 0.9),
    m('dent', 'slab', [2.1, -0.02, 0.6], null, 0.15, 0.8),
    m('scrape', 'slab', [-2.1, 0.05, 0.7], [-2.1, -0.1, -0.5], 0.08, 0.8),
    // Where the back of his head rubs on his own arm.
    m('scrape', 'arm2', [0.3, -0.9, 0.5], [-0.2, -1.15, 0.5], 0.1, 0.9),
    m('dent', 'arm1', [0.55, -1.0, 0.1], null, 0.18, 0.7),
    m('scrape', 'arm1', [-0.55, -0.7, -0.2], [-0.55, -1.2, 0.1], 0.08, 0.7),
    m('scuff', 'arm1', [0.86, -2.6, 0.3], [0.86, -2.8, -0.1], 0.08, 0.7),
    // Hips and boots.
    m('scrape', 'body', [0.3, -0.62, 0.7], [-0.25, -0.7, 0.7], 0.07, 0.7),
    m('dent', 'body', [-1.3, -0.62, 0.1], null, 0.15, 0.7),
    m('scuff', 'footL', [0.72, 0.35, -0.4], [0.7, 0.4, 0.3], 0.1, 0.9),
    m('scrape', 'footR', [-0.72, 0.3, 0.2], [-0.69, 0.48, -0.4], 0.08, 0.8),
    m('scrape', 'footL', [-0.1, 0.62, 0.75], [0.3, 0.6, 0.85], 0.07, 0.7),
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
