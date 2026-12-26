// His history. He is a tidy fellow: the face is wiped every evening. But a road roller backs into things.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['mount', 'back door', 'chimney foot', 'axle box', 'peg plate', 'shoulder plate', 'grille', 'collar', 'rails', 'kid', 'kid feet', 'kid face', 'kid eyes', 'smoke hole', 'dark hub', 'face plate', 'tray']);
export function marks(nodes, parts, { local, on }) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, local(node, a), b && local(node, b), w, power, c && local(node, c));
  const mine = [
    // Face: one corner and one rust tear under a screw. Nothing more, he would not stand for it.
    m('knock', 'body', on(-1.0, -1.0, 0.22), on(-0.88, -1.04, 0.2), 0.1, 0.8), m('bleed', 'body', on(0.83, -0.86, 0.24), on(0.83, -1.02, 0.24), 0.045, 0.6), m('print', 'body', on(0.6, 0.94, 0.24), on(0.45, 0.96, 0.24), 0.1, 0.5),
    // Cab: a graze from a gate post on his right, a dent on the left, drips of old paint from the cap.
    m('scrape', 'body', [-1.42, 2.5, -0.4], [-1.42, 2.66, 0.2], 0.09, 0.9), m('dent', 'body', [1.42, 3.05, -0.75], null, 0.26, 0.8), m('scuff', 'body', [-1.42, 4.3, 0.6], [-1.42, 4.05, 0.1], 0.1, 0.7), m('drip', 'body', [1.42, 4.6, 0.5], [1.42, 4.2, 0.5], 0.03, 0.7),
    // Cap: the brim has met every low branch.
    m('knock', 'cap', [-1.0, 5.0, 1.3], [0.2, 5.0, 1.3], 0.13, 1), m('knock', 'cap', [1.6, 5.02, 1.28], null, 0.15, 0.9), m('dent', 'cap', [0.5, 5.4, 0.6], null, 0.3, 0.7), m('scrape', 'cap', [-0.9, 5.5, 0.2], [-0.5, 5.45, 0.55], 0.08, 0.8),
    // Tail: he reverses without looking. That is where the one torn crater sits.
    m('crush', 'body', [-0.8, 2.0, -2.55], null, 0.18, 0.9), m('knock', 'body', [1.25, 3.4, -2.5], [1.25, 2.6, -2.55], 0.13, 0.9), m('scrape', 'body', [0.6, 1.75, -2.55], [1.0, 1.95, -2.55], 0.08, 0.9),
    // Fork: the outer cheeks scrape along walls, the drum side stays clean.
    m('scrape', 'armL', [2.13, 2.5, 0.9], [2.13, 2.62, 1.5], 0.08, 0.9), m('scuff', 'armR', [-2.13, 2.45, 0.7], [-2.13, 2.5, 1.4], 0.09, 0.9), m('dent', 'armR', [-1.93, 2.78, 1.2], null, 0.18, 0.7), m('knock', 'armL', [2.1, 2.28, 1.72], null, 0.12, 0.8),
    m('knock', 'body', [1.25, 1.2, 1.1], [0.4, 1.2, 1.12], 0.12, 0.8), m('knock', 'body', [-1.25, 1.2, 1.1], null, 0.12, 0.8),
  ];
  return [...mine, ...wearOf(nodes, parts.filter((p) => !p.mesh && !KEPT.has(p.name)), { room: 80 - mine.length, amount: 0.55 })];
}
