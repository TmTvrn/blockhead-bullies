// What happened to him: he keeps bending down to look for a marble, and he meets everything on his left side with the tube first.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
// How bare each edge is worn, by part: steel balls run through the gutter and hammer the collar all day, the hand turns the crank. Over 1 broad bare metal, .9 a chipped line, .8 nearly whole. The rest: `keep` in model.js.
const RUB = {
  gutter: 1.08,
  'spout and inlet': 1.1,
  collar: 1.02,
  lid: 1.0,
  'lid plate': 1.06,
  hopper: (x, y) => (y > 0.8 ? 1.04 : 0.88),
  frame: 0.9,
  'foot and clamp': 0.98,
  flight: 1.0,
  'tread frame': 0.92,
  palm: 1.0,
  finger: 1.0,
  thumb: 1.0,
  'face plate': 0.88,
  forearm: 0.88,
  'upper arm': 0.84,
  'crank grip': 0.92,
  'gear case': 0.88,
  'shaft bearing': 0.88,
  'gutter brackets': 0.84,
  'service plate': 0.84,
  'latch block': 0.94,
  shank: 0.88,
  sleeve: 0.88,
  'hip block': 0.84,
};
export const rub = (part, at, i) => {
  const f = RUB[part.name];
  return typeof f === 'function' ? f(at.getX(i), at.getY(i), at.getZ(i)) : f;
};
const KEPT = new Set([
  'belly pan',
  'service plate',
  'gutter brackets',
  'gutter',
  'collar',
  'hip block',
  'sleeve',
  'shank',
  'upper arm',
  'forearm',
  'spout and inlet',
  'wheel',
  'mount',
  'ball rest',
  'rivet',
  'bolt',
  'latch pin',
  'latch block',
  'finger',
  'thumb',
  'flight',
  'crank grip',
  'foot bore',
  'holes',
  'lid plate',
  'frame',
  'face plate',
  'tie rods',
  'spring',
  'shoulder boss',
  'crank boss',
  'trunnion boss',
  'gear case',
  'shaft bearing',
]);
export function marks(nodes, parts, { local }) {
  const m = (kind, node, a, b, w, power, c) =>
      mark(kind, nodes, node, local(node, a), b && local(node, b), w, power, c && local(node, c)),
    Z = 1.61;
  const mine = [
    // Face plate: a fallen corner, one long scrape on the cheek where the gold one always rolls down, rust under two screws, his own thumb.
    m('knock', 'body', [-1.34, 2.55, Z], [-1.16, 2.48, Z], 0.13, 0.9),
    m('scrape', 'body', [-0.14, 5.24, Z], [-0.24, 4.94, Z], 0.05, 0.6),
    m('bleed', 'body', [1.14, 4.95, Z], [1.15, 4.65, Z], 0.05, 0.6),
    m('bleed', 'body', [-1.14, 2.7, Z], [-1.14, 2.54, Z], 0.05, 0.6),
    m('print', 'body', [-1.2, 3.3, Z], [-1.08, 3.42, Z], 0.12, 0.6),
    // Hopper: the low corners where he bumps his own treads, a dent from the clamp of the tube, a graze from the crank.
    m('knock', 'body', [-1.4, 2.32, 1.33], [1.4, 2.32, 1.33], 0.14, 0.9, [-1.45, 5.42, 1.33]),
    m('dent', 'body', [1.66, 4.7, 1.15], null, 0.26, 0.8),
    m('scrape', 'body', [-1.62, 3.3, 1.15], [-1.63, 3.65, 1.05], 0.08, 0.8),
    m('crush', 'body', [1.36, 3.4, -0.6], null, 0.15, 0.7),
    m('scuff', 'body', [-0.5, 2.6, -1.2], [0.4, 2.62, -1.2], 0.08, 0.7),
    m('drip', 'body', [-1.7, 4.9, 1.2], [-1.68, 4.5, 1.2], 0.03, 0.7),
    m('dent', 'body', [-0.9, 4.0, -1.2], null, 0.22, 0.6),
    // Tube: what it stands on when it drinks, what it lands on when he forgets it.
    m('knock', 'cuff', [0.5, -1.58, 1.05], [-0.4, -1.58, 1.1], 0.12, 0.9),
    m('scrape', 'cuff', [0.95, -1.2, 0.72], [1.1, -1.3, 0.35], 0.08, 0.8),
    m('scuff', 'cuff', [0.3, 0.0, 1.11], [-0.3, 0.05, 1.11], 0.07, 0.7),
    m('knock', 'cap', [0.7, 0.11, 2.24], [-0.5, 0.11, 2.42], 0.12, 0.9),
    m('scrape', 'cap', [0.3, 0.17, 2.2], [-0.35, 0.18, 2.15], 0.07, 0.7),
    // Hand and treads.
    m('scuff', 'hand', [0.3, 0.3, 0.24], [-0.25, 0.42, 0.24], 0.09, 0.8),
    m('knock', 'hand', [0.62, 0.8, 0.26], [0.2, 0.84, 0.28], 0.13, 0.9),
    m('scrape', 'treadL', [2.2, 0.9, 0.3], [2.2, 0.75, -0.2], 0.07, 0.8),
    m('scuff', 'treadR', [-2.2, 0.8, -0.3], [-2.2, 0.95, 0.2], 0.08, 0.8),
  ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !p.mesh && !KEPT.has(p.name)),
      { room: 40 - mine.length, amount: 0.55, bleeds: false },
    ),
  ];
}
