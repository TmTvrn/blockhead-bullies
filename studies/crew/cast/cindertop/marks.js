// What happened to him: he falls over at the end of every dance, and always on the same side of the skirt. The face never touched the floor.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set([
  'gasket',
  'mount',
  'door gap',
  'core',
  'gland',
  'bearing collar',
  'sole',
  'ankle ball',
  'shaft',
  'little one',
  'little face',
  'little feet',
  'little hand',
  'little eyes',
  'point hole',
  'hip pins',
  'ankle pin',
  'spring',
  'hinges and latch',
  'hip block',
  'hip lugs',
  'face plate',
  'blade',
  'point',
  'blade pin',
  'buckle',
  'hook',
  'eye',
  'stud',
  'key flange',
  'key',
  'key stem',
]);
// How bare the edges are, by what they do for a living: the skirt's rim is what hits, the lid takes the falls, the lower corners of the cube scrape when he lies there. Over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const far = (a, b) => (x, y, z) => (Math.hypot(x, z) > 2 ? a : b);
const RUB = {
  deck: far(0.98, 0.86),
  rim: far(1.0, 0.86),
  'blade root': 1.0,
  ear: 1.0,
  lid: 0.97,
  cube: (x, y) => (y < 0.3 ? 0.95 : 0.84),
  door: 0.86,
  'window frame': 0.84,
  'knee guard': 0.96,
  leg: 0.84,
  'hip block': 0.84,
  'hip lugs': 0.84,
  boot: (x, y, z) => (z > 0.5 ? 0.95 : 0.82),
  'ankle fork': 0.84,
  'face plate': 0.88,
  'little one': 0.8,
  'little face': 0.8,
  'little feet': 0.8,
  'little hand': 0.8,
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
      mark(kind, nodes, node, local(node, a), b && local(node, b), w, power, c && local(node, c)),
    R = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  const mine = [
    // Face plate: two chipped corners, a short scratch, a little rust under one screw, a thumb.
    m('knock', 'head', on(-1.03, -1.0, 0.24), on(-0.88, -1.05, 0.22), 0.11, 0.9),
    m('knock', 'head', on(1.0, 1.0, 0.24), on(1.05, 0.88, 0.22), 0.08, 0.8),
    m('cut', 'head', on(0.5, 0.93, 0.25), on(0.2, 0.98, 0.25), 0.012, 0.7),
    m('bleed', 'head', on(0.83, -0.9, 0.25), on(0.83, -1.02, 0.25), 0.04, 0.5),
    m('print', 'head', on(-0.6, -0.95, 0.25), on(-0.42, -0.9, 0.25), 0.12, 0.6),
    // Cube: back edge and one shoulder that have met the floor, a dent in the lid beside the handle, rust from a door screw.
    m('knock', 'head', [1.5, 5.14, -1.1], [1.5, 4.6, -1.25], 0.12, 0.9),
    m('knock', 'head', [-1.3, 5.36, -1.38], [-0.7, 5.36, -1.4], 0.12, 1),
    m('crush', 'head', [-1.5, 2.98, 0.75], null, 0.14, 0.8),
    m('dent', 'head', [0.55, 5.52, 0.75], null, 0.24, 0.9),
    m('scrape', 'head', [1.63, 4.6, 0.3], [1.63, 4.3, -0.1], 0.07, 0.8),
    m('bleed', 'head', [-0.82, 4.62, -1.53], [-0.82, 4.3, -1.53], 0.045, 0.6),
    m('scuff', 'head', [0.2, 3.5, -1.53], [0.6, 3.75, -1.53], 0.1, 0.7),
    // Skirt: the rim is a wheel once per dance.
    m('knock', 'halfL', R(2.7, 2.44, 1.98), R(2.2, 2.44, 1.98), 0.12, 1, R(2.45, 2.44, 1.98)),
    m('knock', 'halfR', R(-2.7, 2.44, 1.98), R(-2.3, 2.44, 1.98), 0.12, 1),
    m('scrape', 'halfL', R(0.48, 2.42, 2.2), R(0.75, 2.42, 2.3), 0.08, 0.9),
    m('scrape', 'halfR', R(-0.4, 2.42, 2.35), R(-0.62, 2.42, 2.2), 0.08, 0.8),
    m('dent', 'halfR', R(-1.6, 2.42, 2.25), null, 0.2, 0.9),
    m('knock', 'halfR', R(-0.52, 2.44, 2.55), R(-0.3, 2.44, 2.55), 0.08, 0.9),
    m('scuff', 'halfL', R(1.5, 1.8, 2.54), R(1.75, 1.8, 2.54), 0.09, 0.7),
    // Boots: he clicks his heels.
    m('scrape', 'footL', [0.5, 0.25, -0.3], [0.5, 0.3, 0.1], 0.07, 0.8),
    m('scrape', 'footR', [-0.5, 0.25, -0.3], [-0.5, 0.3, 0.05], 0.07, 0.8),
    m('scuff', 'footR', [-1.2, 0.32, 0.65], [-0.85, 0.32, 0.68], 0.08, 0.9),
  ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !p.mesh && !KEPT.has(p.name)),
      { room: 76 - mine.length, amount: 0.7 },
    ),
  ];
}
