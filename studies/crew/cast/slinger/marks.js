// His history: a man who stands behind his own catapult.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
// The arm slams against the frame at every shot, the bowl digs in the tray, and the tray is dragged through every door. How bare each edge is worn, by where it is on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  tray: (x, y, z) => (z < -1.6 ? 1.12 : 0.98), 'tray lip': 1.12, 'tray lugs': 0.98, 'A-frame': (x, y) => (y > 2.3 ? 1.12 : 0.94), box: (x, y, z) => (y > 0.8 ? 1.06 : z > 1 ? 0.95 : 0.87), bowl: (x, y) => (y > 0.1 ? 1.12 : 0.9),
  'arm hub': 1.02, lattice: 0.98, 'tip collar': 0.94, 'gear case': 0.84, 'key gear': 0.94, 'key plate': 0.84, drum: 0.9, foot: (x, y, z) => (z > 0.3 ? 1.0 : 0.84), shin: 0.86, thigh: 0.8, 'face plate': 0.9,
};
export function rub(parts) {
  for (const p of parts) { const e = p.geometry?.attributes.edge, f = RUB[p.name], q = p.geometry?.attributes.position; if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue; for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node))); }
}
export function marks(nodes, parts) {
  const m = (kind, node, ...a) => mark(kind, nodes, node, ...a), l = [
    // A scratch and a chipped rim.
    m('cut', 'body', [0.72, -0.62, 1.6], [1.02, -0.36, 1.6], 0.013, 0.8), m('chip', 'body', [-0.12, 0.93, 1.6], [0.2, 0.95, 1.6], 0.05, 1),
    // Where the arm came down on the lid, where the key rubs, where slime ate the back.
    m('crush', 'body', [-1.45, 0.62, 1.42], null, 0.2, 0.9), m('scrape', 'body', [-0.5, 1.2, 1.15], [0.55, 1.2, 1.2], 0.1, 0.9), m('scrape', 'body', [1.8, 0.5, 0.9], [1.8, -0.4, 0.95], 0.09, 0.8), m('dent', 'body', [-1.8, -0.1, 0.3], null, 0.4, 0.9),
    m('drip', 'body', [-0.7, -0.1, -1.42], [-0.72, -0.7, -1.42], 0.035, 0.8), m('scuff', 'body', [-1.8, 0.3, -0.6], [-1.8, -0.4, 0.1], 0.14, 0.8),
    // The arm: the rope saws at its belly.
    m('scrape', 'arm', [0.1, -0.24, -1.1], [0.1, -0.22, -1.7], 0.07, 1), m('knock', 'bowl', [0.7, 0.26, -1.5], [-0.7, 0.26, -1.5], 0.2, 1, [0, 0.26, -1.85]), m('scuff', 'bowl', [-0.6, -0.35, -1.3], [0.5, -0.4, -1.4], 0.14, 0.9),
    m('knock', 'body', [-1.6, 1.1, 1.3], [1.5, 1.1, 1.3], 0.24, 0.95, [0.1, 1.18, 1.32]), m('knock', 'tray', [-1.1, 0.05, -2.1], [1.1, 0.05, -2.1], 0.24, 0.9, [1.1, -0.6, -2.1]),
    // The right foot does the kicking.
    m('knock', 'toesR', [-0.45, -0.1, 0.7], [0.45, -0.1, 0.7], 0.15, 1, [0, -0.1, 0.8]), m('scrape', 'footR', [-0.66, -0.4, 0.3], [-0.66, -0.4, -0.4], 0.08, 0.9), m('scuff', 'shinR', [-0.2, -0.65, 0.38], [0.2, -0.8, 0.38], 0.1, 0.9),
  ];
  return [...l, ...wearOf(nodes, parts, { room: 96 - l.length, amount: 0.4 })];
}
