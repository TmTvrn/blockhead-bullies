// His history: a champion who bows until his horns scrape the floor and who has been on his back more often than he says.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['neck', 'bulkhead', 'deck', 'hub', 'fan mount', 'fan ring', 'knuckles', 'ankle', 'belly']);
export function marks(nodes, parts, { local, dome, horn }) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, local(node, a), b && local(node, b), w, power, c && local(node, c));
  const mine = [
    // The crown of the dome, where he rocks: long scrapes across, dents where he came down.
    m('scrape', 'caseL', dome(-0.4, 0.3, 1), dome(-1.0, 0.5, 1), 0.14, 0.9), m('scuff', 'caseR', dome(-0.9, 0.25, -1), dome(-0.5, 0.5, -1), 0.14, 0.9), m('dent', 'caseR', dome(-1.2, 0.6, -1), null, 0.36, 1), m('dent', 'caseL', dome(-2.0, 0.5, 1), null, 0.3, 0.8),
    m('crush', 'caseL', dome(-1.0, 0.72, 1), null, 0.2, 0.9), m('cut', 'caseR', dome(-0.2, 0.75, -1), dome(-0.9, 0.86, -1), 0.014, 0.9), m('drip', 'caseL', dome(-2.5, 0.7, 1), dome(-2.55, 0.86, 1), 0.03, 0.8),
    m('scuff', 'hood', [-0.9, 5.24, 2.5], [0.5, 5.24, 2.4], 0.13, 0.8), m('knock', 'hood', [1.78, 4.6, 3.55], [-1.78, 4.6, 3.55], 0.17, 0.9, [-1.73, 4.6, 0.9]),
    // The horns: the outer bend scrapes the floor at every bow.
    ...[[1, 'hornL'], [-1, 'hornR']].flatMap(([s, h]) => [m('scrape', h, horn(0.62, 1, s), horn(0.72, 1, s), 0.12, s > 0 ? 1 : 0.7), m('scuff', h, horn(0.3, 0.3, s), horn(0.42, 0.5, s), 0.12, 0.8), m('knock', h, horn(0.8, 1, s), horn(0.5, 1, s), 0.16, 0.8, horn(0.83, -0.9, s))]),
    m('dent', 'hornR', horn(0.5, 0.5, -1), null, 0.26, 0.9), m('cut', 'hornL', horn(0.56, 0.75, 1), horn(0.63, -0.3, 1), 0.015, 0.9), m('chip', 'hornL', horn(0.36, 0.95, 1), horn(0.4, 0.95, 1), 0.07, 1),
    // The face: one hard corner, a scrape on the cheek, a fingerprint, rust under two screws.
    m('knock', 'head', [1.46, 1.376, 3.44], [1.46, 1.376, 3.44], 0.24, 1, [-1.46, 4.304, 3.44]), m('scrape', 'head', [-1.3, 2.48, 3.46], [-1.37, 2.036, 3.46], 0.07, 0.8), m('dent', 'head', [0, 4.172, 3.46], null, 0.2, 0.7), m('print', 'head', [0.36, 1.52, 3.46], [0.5, 1.736, 3.46], 0.15, 0.7), m('chip', 'head', [-0.36, 4.328, 3.46], [0.12, 4.334, 3.46], 0.05, 1), m('bleed', 'head', [-1.16, 3.968, 3.46], [-1.15, 3.536, 3.46], 0.07, 0.8), m('bleed', 'head', [1.16, 1.688, 3.46], [1.16, 1.4, 3.46], 0.07, 0.8),
    // The belt rubs on everything he shoves past.
    m('scrape', 'body', [3.02, 1.7, 0.2], [3.02, 1.62, -0.6], 0.09, 0.9), m('scuff', 'body', [-3.02, 1.7, 0.1], [-3.02, 1.66, -0.6], 0.1, 0.9),
  ];
  return [...mine, ...wearOf(nodes, parts.filter((p) => !KEPT.has(p.name)), { room: 96 - mine.length, amount: 0.7, bleeds: false })];
}
