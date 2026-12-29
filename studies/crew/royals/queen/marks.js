// She is polished twice a day. What is left: the hem that drags over iron floors, the crown that has been dropped, and the fan's outer blade that has met a few heads.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['core', 'sole', 'collar', 'post', 'stick', 'grin', 'plan']);
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c),
    mine = [
      m('scrape', 'skirt', [-2.4, 0.2, 2.95], [-1.2, 0.16, 2.98], 0.1, 0.9),
      m('knock', 'skirt', [2.95, 0.55, 2.7], [2.4, 0.55, 2.7], 0.16, 0.9),
      m('knock', 'skirt', [-2.95, 0.55, -2.7], [-2.95, 0.55, -2.0], 0.14, 0.8),
      m('scuff', 'skirt', [1.7, 1.4, 2.3], [2.1, 1.1, 2.45], 0.12, 0.6),
      m('dent', 'skirt', [-2.2, 1.7, 0.6], null, 0.26, 0.6),
      m('scrape', 'tier2', [2.4, 0.9, 1.2], [2.45, 1.1, 0.5], 0.08, 0.7),
      m('knock', 'tier2', [-2.6, 1.3, 2.45], [-2.0, 1.3, 2.45], 0.1, 0.7),
      m('dent', 'tier1', [-1.2, 0.7, 2.0], null, 0.2, 0.6),
      m('cut', 'head', [1.42, 0.5, 1.5], [1.5, 0.8, 1.5], 0.012, 0.7),
      m('print', 'head', [-1.2, 0.45, 1.5], [-1.05, 0.7, 1.5], 0.12, 0.6),
      m('knock', 'blade0', [-0.35, 2.75, 0], [0, 3.0, 0], 0.12, 0.8),
      m('knock', 'blade8', [0.35, 2.75, 0], [0, 3.0, 0], 0.12, 0.8),
      m('knock', 'shoeL', [0.3, 0.5, 0.9], [-0.3, 0.5, 0.9], 0.08, 0.7),
    ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !p.mesh && !KEPT.has(p.name)),
      { room: Math.min(40, 96 - mine.length), amount: 0.42, bleeds: false },
    ),
  ];
}
