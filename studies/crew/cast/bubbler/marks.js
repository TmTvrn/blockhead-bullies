// His history: a life of being the lowest thing under a wet bubble. All places are in the space of the part itself.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set([
  'gasket',
  'sleeve',
  'neck sleeve',
  'face mount',
  'cuff',
  'cup',
  'hip cup',
  'collar',
  'soil',
  'intake',
  'hip block',
  'shoulder flange',
  'ankle',
  'elbow pin',
  'knee pin',
  'bolt',
  'bolt face',
  'sleeve lip',
  'hatch seat',
  'cheek cap',
]);
// How bare the edges are: he squeezes his cheeks, holds the pipe and falls on his seat.
const RUB = {
    'cheek cap': 0.92,
    palm: 0.98,
    finger: 0.98,
    crown: 0.98,
    belt: 0.98,
    bowl: (x, y) => (y < -0.3 ? 1.0 : 0.88),
    'corner plates': 0.93,
    hood: 0.88,
    hatch: 0.88,
    boot: (x, y, z) => (z > 0.6 ? 1.0 : 0.82),
    'face plate': 0.9,
  },
  REST = { red: 0.88, blue: 0.82, yellow: 0.9 };
export function rub(parts) {
  for (const p of parts) {
    const e = p.geometry?.attributes.edge,
      f = RUB[p.name] ?? REST[p.kind],
      q = p.geometry?.attributes.position;
    if (!e || !REST[p.kind]) continue;
    for (let i = 0; i < e.count; i++)
      e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i))));
  }
}
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c),
    mine = [
      // Face plate: only its corners and its rim.
      m('knock', 'hood', [1.2, -0.08, 1.5], [1.24, 2.04, 1.5], 0.2, 0.9, [-1.2, -0.08, 1.5]),
      m('bleed', 'hood', [-1.06, 1.8, 1.52], [-1.06, 1.5, 1.52], 0.06, 0.7),
      m('bleed', 'hood', [1.06, -0.02, 1.52], [1.06, -0.12, 1.52], 0.06, 0.6),
      // Slime runs down his crown and dulls the lacquer; the ring was put back with a wrench more than once.
      m('scuff', 'crown', [0.7, 0.42, 0.75], [0.95, 0.12, 1.1], 0.16, 0.9),
      m('scuff', 'crown', [-0.9, 0.4, 0.5], [-1.4, 0.13, 0.7], 0.14, 0.8),
      m('scrape', 'crown', [0.98, 0.42, -0.35], [0.7, 0.44, -0.75], 0.08, 0.9),
      m('drip', 'crown', [-0.45, 0.4, 0.93], [-0.5, 0.06, 1.13], 0.03, 0.8),
      m('knock', 'crown', [1.5, 0.05, 0.7], [-1.1, 0.05, 1.12], 0.17, 0.9, [1.1, 0.1, -1.12]),
      // Lips of the hood: they knock together each time he lets go of his breath.
      m('knock', 'hood', [1.2, 0.02, 1.26], [-1.62, 0.03, 0.82], 0.15, 1, [-1.2, 0.02, -1.26]),
      m('knock', 'body', [1.2, 0.58, 1.24], [-1.2, 0.58, 1.24], 0.14, 0.9, [1.62, 0.58, -0.8]),
      m('scrape', 'body', [0.5, 0.36, 1.25], [0.8, 0.28, 1.25], 0.07, 0.8),
      // One good dent in the bowl, one behind, and the crushed corner where a bubble once dropped him.
      m('dent', 'body', [0.45, -0.12, 1.0], null, 0.3, 0.9),
      m('crush', 'hood', [-1.4, 1.62, -1.0], null, 0.17, 0.8),
      m('dent', 'hood', [1.15, 0.45, -1.17], null, 0.2, 0.9),
      m('cut', 'hood', [-1.2, 1.3, -1.17], [-0.92, 1.52, -1.17], 0.014, 0.8),
      m('bleed', 'hood', [-0.39, 0.53, -1.4], [-0.39, 0.36, -1.4], 0.06, 0.8),
      m('scrape', 'hood', [0.1, 1.45, -1.4], [0.4, 1.3, -1.4], 0.07, 0.8),
      m('drip', 'hood', [0.5, 0.45, -1.17], [0.52, 0.27, -1.17], 0.028, 0.7),
      // Hands and boots.
      m('scuff', 'handL', [-0.15, 0.4, 0.22], [0.2, 0.35, 0.22], 0.14, 0.9),
      m('scuff', 'handR', [-0.2, 0.35, 0.22], [0.15, 0.42, 0.22], 0.14, 0.9),
      m('knock', 'footR', [-0.45, 0.35, 0.97], [0.45, 0.38, 0.97], 0.14, 0.8, [0.1, 0.12, 0.99]),
      m('knock', 'footL', [0.55, 0.14, 0.7], [0.45, 0.14, 0.98], 0.12, 0.8, [0.56, 0.38, -0.58]),
      m('scrape', 'footL', [-0.2, 0.52, 0.72], [0.2, 0.58, 0.6], 0.07, 0.8),
    ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !KEPT.has(p.name)),
      { room: 94 - mine.length, amount: 0.5 },
    ),
  ];
}
