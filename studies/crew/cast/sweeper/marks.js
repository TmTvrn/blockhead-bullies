// What happened to him: his own logs have come home against the ring for years, always on the same two spots. Everything else he keeps clean.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set([
  'core',
  'gasket',
  'cuff',
  'neck',
  'bearing',
  'bore',
  'rail',
  'rail foot',
  'stud',
  'pal',
  'pal eyes',
]);
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c);
  const mine = [
    // Ring: the log folds in and hits it here; the front lip meets the floor whenever it slips down.
    m('crush', 'ring', [2.25, 0.4, 1.3], null, 0.2, 0.8),
    m('knock', 'ring', [-2.3, 0.4, 1.25], [-2.1, 0.4, 1.6], 0.13, 0.8),
    m('scrape', 'ring', [2.2, 0.1, 1.2], [1.9, -0.1, 1.7], 0.1, 0.8),
    m('knock', 'ring', [-0.5, -0.46, 2.6], [0.4, -0.46, 2.6], 0.11, 0.8),
    m('scuff', 'ring', [-1.2, 0, -2.25], [-0.6, 0.05, -2.45], 0.1, 0.7),
    // Post: rubbed where the ring runs up and down, a dent from a thrown pot behind.
    m('scrape', 'body', [1.6, 0.7, 0.6], [1.6, 1.3, 0.5], 0.08, 0.7),
    m('scrape', 'body', [-1.3, 0.5, 1.6], [-1.3, 0.9, 1.6], 0.06, 0.6),
    m('dent', 'back', [-1.6, 2.4, -0.6], null, 0.28, 0.8),
    m('scuff', 'back', [1.6, 1.6, -0.5], [1.6, 2.1, -0.7], 0.1, 0.7),
    m('bleed', 'back', [0.76, 1.06, -1.69], [0.76, 0.78, -1.62], 0.05, 0.6),
    m('dent', 'plate', [0.78, 0.7, 0], null, 0.16, 0.7),
    m('knock', 'plate', [-1.11, -1.04, 0], [-0.79, -1.15, 0], 0.09, 0.8),
    m('scrape', 'plate', [0.7, -1.04, 0], [0.45, -1.09, 0], 0.045, 0.7),
    // Lid: nuts that came down again.
    m('dent', 'lid', [0.8, 0.42, 0.8], null, 0.2, 1),
    m('knock', 'lid', [0.6, 0.27, 1.6], [0.9, 0.27, 1.58], 0.09, 0.8),
    m('scrape', 'rollL', [1.8, 0.56, 0.1], [2.6, 0.55, 0.1], 0.08, 0.7),
    m('scrape', 'rollR', [-2.6, 0.5, 0.2], [-1.8, 0.5, 0.2], 0.08, 0.7),
    m('dent', 'rollR', [-2.7, -0.3, 0.45], null, 0.16, 0.8),
    m('knock', 'bootL', [-0.3, 0.3, 0.94], [0.35, 0.3, 0.94], 0.09, 0.8),
    m('scuff', 'bootR', [-0.5, 0.25, -0.2], [-0.5, 0.25, 0.4], 0.08, 0.7),
  ];
  return [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => !p.mesh && !KEPT.has(p.name)),
      { room: 22, amount: 0.5 },
    ),
  ];
}
