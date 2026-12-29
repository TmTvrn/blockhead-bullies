// What happened to him: he drops on things that are harder than he is. The tips and the belly rim have paid for it, the roof was hit by his own blades.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
// How bare each edge is worn, by where it is on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole. Bare where he lands and where the blades meet walls and his own roof.
const RUB = {
  blades: (x, y, z) => (Math.hypot(x, z) > 1.7 ? 1.12 : 0.86),
  hub: 0.88,
  shank: (x, y) => (y < -1.5 ? 1.08 : 0.86),
  bone: 0.84,
  post: 0.84,
  box: (x, y) => (y < -0.9 ? 1.02 : y > 1.35 ? 0.96 : 0.86),
  'back door': 0.86,
  'face plate': 0.88,
  belt: 0.8,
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
const KEPT = new Set([
  'gasket',
  'mast fork',
  'mount',
  'pad',
  'ball',
  'belt',
  'little one',
  'little eyes',
  'key',
  'key stem',
  'key flange',
  'finger pins',
  'collar nut',
  'mast',
  'grip pin',
  'grip cross',
  'hub cap',
  'face plate',
  'hook',
]);
export function marks(nodes, parts, { local, on }) {
  const m = (kind, node, a, b, w, power, c) =>
      mark(kind, nodes, node, local(node, a), b && local(node, b), w, power, c && local(node, c)),
    f = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c);
  const mine = [
    // Face plate: two chipped corners, one scrape under the rim, a bleeding screw, one greedy fingerprint.
    m('knock', 'body', on(1.23, 1.17, 0.24), on(1.08, 1.24, 0.23), 0.11, 0.9),
    m('knock', 'body', on(-1.19, -1.19, 0.24), on(-1.24, -1.05, 0.22), 0.09, 0.8),
    m('cut', 'body', on(0.2, 1.14, 0.25), on(0.6, 1.08, 0.25), 0.012, 0.7),
    m('bleed', 'body', on(0.99, 0.9, 0.25), on(1.0, 0.6, 0.25), 0.05, 0.5),
    m('print', 'body', on(-0.68, -1.1, 0.25), on(-0.52, -1.07, 0.25), 0.12, 0.6),
    // Roof: his own rotor hit it when the mast nodded too far, once on each side.
    m('cut', 'body', [1.62, 5.75, -0.5], [1.68, 5.69, 0.35], 0.03, 1),
    m('scrape', 'body', [-1.56, 5.79, -0.2], [-1.7, 5.66, 0.4], 0.07, 0.8),
    m('knock', 'body', [1.93, 5.42, 0.9], [1.93, 5.42, 0.4], 0.1, 0.9),
    // Tray: it lands on things. Sides: a dent from a wall, a scuff where a finger rubs.
    m('knock', 'body', [-0.9, 3.0, 1.57], [-0.2, 3.0, 1.57], 0.12, 1, [0.3, 3.0, 1.57]),
    m('dent', 'body', [-1.95, 4.3, -0.3], null, 0.3, 0.8),
    m('scuff', 'body', [1.95, 3.9, 0.45], [1.95, 4.4, 0.7], 0.1, 0.7),
    m('dent', 'body', [1.15, 4.75, -1.72], null, 0.22, 0.7),
    // Blades: nicks at two ends.
    m('knock', 'rotor', [2.26, 6.7, 0.2], [2.26, 6.79, -0.2], 0.1, 1),
    m('scrape', 'rotor', [0.1, 6.84, 1.9], [-0.1, 6.84, 1.5], 0.07, 0.8),
    m('knock', 'bent', [0.2, 6.74, -2.26], [-0.2, 6.79, -2.26], 0.1, 1),
    // Knuckles and tips: worn where he drums and digs. One finger was once shut in something.
    f('scrape', 'bone1', [0.42, -0.6, 0.1], [0.42, -0.95, -0.1], 0.07, 0.8),
    f('crush', 'shank0', [0.1, -0.85, 0.4], null, 0.15, 0.8),
    f('scuff', 'shank1', [-0.1, -0.7, 0.4], [0.15, -1.0, 0.39], 0.09, 0.8),
    f('dent', 'bone2', [0, -0.8, 0.42], null, 0.2, 0.7),
  ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !p.mesh && !KEPT.has(p.name)),
      { room: 84 - mine.length, amount: 0.65 },
    ),
  ];
}
