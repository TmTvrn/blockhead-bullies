// His history: everything he ever grabbed has knocked at him. Dings where loot lands, scraped ribs, a hard corner on each pole's sleeve.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['knuckle', 'gasket', 'ankle guard', 'rubber feet', 'cheeks', 'crate', 'posts']);
// Steel slams against his poles all day, so the lower rims of sleeves and arms are bare. He is thrown on his face and claps his own block: its front rim is worn, its back is not.
// How bare each edge is, by where it is on the part: over 1 broad bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  sleeve: (x, y) => (y < -1.9 ? 1.1 : 0.9),
  segment: (x, y, z, node) => (y < -1.1 && node.startsWith('lower') ? 1.04 : 0.92),
  rib: 1.04,
  grip: 1.1,
  casting: (x, y, z) => (z > 0.5 ? 0.98 : 0.88),
  housing: 0.9,
  saddle: 0.94,
  bow: 0.84,
  'key plate': 0.86,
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
export function marks(nodes, parts, local) {
  const m = (kind, node, a, b, w, power, c) =>
    mark(kind, nodes, node, local(node, a), b && local(node, b), w, power, c && local(node, c));
  const mine = [
    // The face plate: he fell on the lower left corner; rust under two screws; a thumb on the cheek; the wandering screw has scratched its way in and out.
    m('knock', 'block', [1.2, 1.46, 0.98], [1.22, 3.9, 0.98], 0.2, 1, [-1.2, 3.88, 0.98]),
    m('cut', 'block', [1.02, 3.52, 1.0], [1.14, 3.36, 1.0], 0.014, 0.8),
    m('bleed', 'block', [-0.96, 3.55, 1.0], [-0.95, 3.24, 1.0], 0.06, 0.8),
    m('bleed', 'block', [0.97, 1.63, 1.0], [0.97, 1.46, 1.0], 0.06, 0.7),
    m('print', 'block', [-0.98, 2.2, 1.0], [-0.92, 2.42, 1.0], 0.13, 0.7),
    m('chip', 'block', [-0.35, 3.89, 1.0], [0.1, 3.9, 1.0], 0.04, 0.9),
    // The block: the clapper has two worn cheeks, and the top is dented by a certain nut.
    m('dent', 'block', [0.35, 3.98, 0.35], null, 0.26, 1),
    m('scrape', 'block', [1.3, 2.2, -0.5], [1.3, 2.0, 0.3], 0.1, 0.9),
    m('scrape', 'block', [-1.3, 3.3, 0.4], [-1.3, 3.0, -0.3], 0.09, 0.8),
    m('drip', 'block', [-0.6, 3.2, -0.83], [-0.61, 2.95, -0.83], 0.03, 0.7),
    // The yoke, where it knocks at the arch when he laughs.
    m('scuff', 'yoke', [1.75, 3.4, 0.28], [1.6, 3.8, 0.28], 0.08, 0.8),
    m('chip', 'yoke', [-1.92, 3.0, 0.15], [-1.9, 3.25, 0.1], 0.05, 0.9),
    // The arms: loot has landed here; one torn crater on the left shoulder where the pin was hit before.
    m('crush', 'upperL', [1.42, 4.92, 0.56], null, 0.15, 0.85),
    m('dent', 'upperR', [-1.75, 4.55, 0.56], null, 0.24, 0.9),
    m('scrape', 'upperR', [-2.2, 5.1, 0.35], [-1.7, 5.35, 0.3], 0.09, 0.9),
    m('scuff', 'upperL', [2.1, 5.12, -0.3], [2.6, 4.6, -0.3], 0.09, 0.8),
    m('dent', 'lowerL', [2.95, 2.75, 0.56], null, 0.2, 0.8),
    m('scrape', 'lowerR', [-3.36, 3.0, 0.2], [-3.38, 2.6, -0.1], 0.08, 0.8),
    m('cut', 'lowerR', [-2.65, 2.9, 0.56], [-2.95, 3.15, 0.56], 0.013, 0.7),
    // The sleeves: rings of old catches, rust from the screws.
    m('knock', 'lowerL', [3.42, 2.48, 0.6], [2.28, 1.55, 0.62], 0.13, 0.8, [3.42, 1.55, 0.62]),
    m('scrape', 'lowerL', [3.46, 1.75, -0.2], [3.46, 2.1, 0.35], 0.09, 0.9),
    m('dent', 'lowerR', [-2.85, 1.8, 0.65], null, 0.17, 0.8),
    m('bleed', 'lowerR', [-3.15, 1.94, 0.65], [-3.15, 1.66, 0.65], 0.05, 0.8),
    m('bleed', 'lowerL', [2.55, 1.94, 0.65], [2.55, 1.72, 0.65], 0.045, 0.7),
    m('scuff', 'hub', [-0.2, 5.65, 0.4], [0.25, 5.62, 0.45], 0.08, 0.8),
    m('scuff', 'lever', [-0.2, 6.65, 0.16], [0.25, 6.65, 0.16], 0.07, 1),
  ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !KEPT.has(p.name)),
      { room: 92 - mine.length, amount: 0.45 },
    ),
  ];
}
