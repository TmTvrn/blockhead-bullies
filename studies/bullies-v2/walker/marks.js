// The scars he got somewhere, in the space of the node they are on. Worn corners, rust under screws and rubber soles find themselves (wearOf).
import { mark, wearOf } from '../skin/marks.js';
import { ANKLE, BIG, FRONT_Z as MOUTH, SHIN, THIGH } from './frame.js';
import { FRONT, TEAR } from './face.js';
export function marks(nodes, parts) {
  // Above the neck places are given at size 1, like the parts.
  const m = (kind, node, a, b, ...o) => {
      const k = /[0-9]$/.test(node) && !/^barrel/.test(node) ? 1 : BIG,
        g = (v) => v?.map((x) => x * k);
      return mark(kind, nodes, node, g(a), g(b) ?? undefined, ...o);
    },
    l = [
      m('crush', 'head', [TEAR.x, TEAR.y, FRONT], null, TEAR.r * 1.02, 1),
      m('scrape', 'head', [-1.2, 2.75, FRONT], [-0.75, 2.95, FRONT], 0.1, 0.8),
      m('scrape', 'head', [0.55, 0.3, FRONT], [1.15, 0.52, FRONT], 0.12, 0.9),
      m('chip', 'head', [-0.28, 1.72, FRONT], [-0.2, 1.8, FRONT], 0.05, 1),
      m('cut', 'head', [-1.3, 0.75, FRONT], [-1.02, 0.56, FRONT], 0.016, 0.9),
      m('dent', 'head', [-0.9, 0.62, -1.72], null, 0.26, 0.7),
      m('scrape', 'head', [0.5, 0.75, -1.72], [1.2, 1.0, -1.72], 0.12, 0.8),
      // Rust from the screws of the back plate.
      m('bleed', 'head', [-1.34, 3.08, -1.72], [-1.36, 2.35, -1.72], 0.16, 16),
      m('bleed', 'head', [1.34, 3.08, -1.72], [1.32, 2.55, -1.72], 0.16, 16),
      m('bleed', 'head', [1.34, 0.3, -1.72], [1.34, 0.12, -1.72], 0.13, 12),
      m('bleed', 'head', [0.02, 1.45, -1.72], [0.05, 0.85, -1.72], 0.25, 7),
      m('print', 'head', [0.86, 1.62, -1.72], [0.92, 1.92, -1.72], 0.17, 0.8),
      m('knock', 'barrel1', [0.6, 0.48, MOUTH], [0.76, 0.2, MOUTH], 0.16, 1),
      m('knock', 'barrel2', [-0.43, -0.74, MOUTH], [-0.1, -0.74, MOUTH], 0.15, 1),
      m('scrape', 'rackL', [0.93, 1.66, -0.9], [0.93, 1.66, 0.2], 0.12, 1),
      m('scrape', 'rackR', [-1.6, 1.3, -1.0], [-1.6, 1.3, 0.1], 0.12, 0.9),
    ];
  for (let i = 0; i < 4; i++) {
    // Where the thigh rubs when he folds, where boots kick, where toes scrape.
    l.push(
      m('scrape', 'thigh' + i, [-0.15, 0.45, 0.8], [0.15, 0.46, THIGH - 0.8], 0.11, 0.8),
      m('scuff', 'shin' + i, [-0.3, -1.3, 0.55], [0.25, -SHIN + 0.75, 0.66], 0.16, 0.9),
    );
    if (i > 1) l.push(m('scrape', 'foot' + i, [-0.5, 0.5 - ANKLE, 1.53], [0.5, 0.5 - ANKLE, 1.53], 0.12, 1));
  }
  return [...l, ...wearOf(nodes, parts, { room: 96 - l.length, amount: 0.75 })];
}
