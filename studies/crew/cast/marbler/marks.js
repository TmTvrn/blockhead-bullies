// What happened to him: he keeps bending down to look for a marble, and he meets everything on his left side with the tube first.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['belly pan', 'service plate', 'gutter brackets', 'gutter', 'collar', 'hip block', 'sleeve', 'shank', 'upper arm', 'forearm', 'spout and inlet', 'wheel', 'mount', 'ball rest', 'rivet', 'bolt', 'latch pin', 'latch block', 'finger', 'thumb', 'flight', 'crank grip', 'foot bore', 'holes', 'lid plate', 'face plate', 'tie rods', 'spring', 'shoulder boss', 'crank boss', 'trunnion boss', 'gear case', 'shaft bearing']);
export function marks(nodes, parts, { local }) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, local(node, a), b && local(node, b), w, power, c && local(node, c)), Z = 1.61;
  const mine = [
    // Face plate: a fallen corner, one long scrape on the cheek where the gold one always rolls down, rust under two screws, his own thumb.
    m('knock', 'body', [-1.1, 2.88, Z], [-0.95, 2.82, Z], 0.12, 0.9), m('scrape', 'body', [-0.12, 5.12, Z], [-0.2, 4.86, Z], 0.05, 0.6), m('bleed', 'body', [0.94, 4.86, Z], [0.95, 4.58, Z], 0.05, 0.6), m('bleed', 'body', [-0.94, 3.0, Z], [-0.94, 2.86, Z], 0.05, 0.6), m('print', 'body', [-0.98, 3.5, Z], [-0.86, 3.62, Z], 0.12, 0.6),
    // Hopper: the low corners where he bumps his own treads, a dent from the clamp of the tube, a graze from the crank.
    m('knock', 'body', [-0.75, 2.45, 1.33], [0.7, 2.45, 1.33], 0.13, 0.9, [0, 2.44, 1.34]), m('dent', 'body', [1.72, 4.9, 0.7], null, 0.26, 0.8), m('scrape', 'body', [-1.36, 3.5, 0.85], [-1.4, 3.8, 0.6], 0.08, 0.8), m('crush', 'body', [1.36, 3.4, -0.6], null, 0.15, 0.7), m('scuff', 'body', [-0.5, 2.6, -1.2], [0.4, 2.62, -1.2], 0.08, 0.7), m('drip', 'body', [-1.62, 4.9, 0.7], [-1.55, 4.5, 0.7], 0.03, 0.7), m('dent', 'body', [-0.9, 4.0, -1.2], null, 0.22, 0.6),
    // Tube: what it stands on when it drinks, what it lands on when he forgets it.
    m('knock', 'tube', [0.5, -1.58, 1.05], [-0.4, -1.58, 1.1], 0.12, 0.9), m('scrape', 'tube', [0.95, -1.2, 0.72], [1.1, -1.3, 0.35], 0.08, 0.8), m('scuff', 'tube', [0.3, 0.0, 1.11], [-0.3, 0.05, 1.11], 0.07, 0.7), m('knock', 'gate', [0.7, 0.14, 2.24], [-0.5, 0.14, 2.42], 0.12, 0.9), m('scrape', 'gate', [0.3, 0.16, 2.2], [-0.35, 0.16, 2.15], 0.07, 0.7),
    // Hand and treads.
    m('scuff', 'hand', [0.3, 0.3, 0.24], [-0.25, 0.42, 0.24], 0.09, 0.8), m('knock', 'hand', [0.62, 0.8, 0.26], [0.2, 0.84, 0.28], 0.13, 0.9), m('scrape', 'treadL', [2.2, 0.9, 0.3], [2.2, 0.75, -0.2], 0.07, 0.8), m('scuff', 'treadR', [-2.2, 0.8, -0.3], [-2.2, 0.95, 0.2], 0.08, 0.8),
  ];
  return [...mine, ...wearOf(nodes, parts.filter((p) => !p.mesh && !KEPT.has(p.name)), { room: 40 - mine.length, amount: 0.55, bleeds: false })];
}
