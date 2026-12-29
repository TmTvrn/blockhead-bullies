// The life he has had. Places in the space of the node, picked by hand; corners, screws and soles find their own wear (skin/marks.js).
import { mark, wearOf } from '../skin/marks.js';
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, p, c) => mark(kind, nodes, node, a, b, w, p, c);
  // On the front (s = 1) and back (-1) of the chest, y from the middle of the hull.
  const at = (x, y, s = 1) => {
    const Z = y > 0.02 ? 1.2 - (y - 0.02) * 0.19 : 1.2 + (y - 0.02) * 0.346;
    return [x, y, s * (Z - 0.25 * Math.abs(x))];
  };
  const hand = [
    // chest: a blow on his left, a long graze where he scraped along a wall, a fist's dent low on the right
    m('crush', 'hull', at(0.78, 0.36), at(0.9, 0.24), 0.13, 1),
    m('dent', 'hull', at(-0.5, -0.42), null, 0.24, 0.9),
    m('scrape', 'hull', at(-0.95, 0.42), at(-0.24, 0.12), 0.11, 1),
    m('cut', 'hull', at(0.22, -0.3), at(0.62, -0.62), 0.02, 1),
    m('chip', 'hull', at(0.36, 0.03), at(0.52, 0.03), 0.05, 1),
    m('chip', 'hull', at(-1.0, 0.03), at(-0.8, 0.03), 0.05, 1),
    m('scuff', 'hull', at(0.4, 0.7), at(0.7, 0.5), 0.12, 0.7),
    m('scrape', 'hull', at(0.45, 0.45, -1), at(1.0, 0.15, -1), 0.1, 0.9),
    m('dent', 'hull', at(-0.7, 0.4, -1), null, 0.2, 0.8),
    // round the key: hands have been there
    m('scuff', 'hull', at(-0.42, 0.18, -1), at(0.42, 0.12, -1), 0.14, 0.6),
    // head
    m('print', 'neck', [-0.62, 1.72, 1.06], [-0.5, 1.88, 1.06], 0.15, 0.7),
    m('cut', 'neck', [0.12, 1.86, 1.06], [0.42, 1.72, 1.06], 0.018, 0.9),
    m('scrape', 'neck', [1.11, 1.5, 0.5], [1.11, 1.1, -0.4], 0.12, 1),
    m('dent', 'neck', [-1.11, 1.3, 0.1], null, 0.26, 0.9),
    m('scrape', 'neck', [-0.6, 0.62, -1.06], [0.3, 1.3, -1.06], 0.12, 0.9),
    m('dent', 'neck', [0.45, 1.55, -1.06], null, 0.22, 0.8),
    m('cut', 'neck', [-0.385, 2.6, 0.0], [-0.385, 2.95, -0.5], 0.018, 0.9),
    m('chip', 'neck', [0.385, 3.02, 0.12], [0.385, 2.86, 0.36], 0.05, 1),
    m('chip', 'neck', [0.0, 3.26, -1.02], null, 0.09, 1),
  ];
  for (const [n, d] of [
    ['R', -1],
    ['L', 1],
  ]) {
    const l = d > 0,
      b = 'blade' + n;
    hand.push(
      // plates: rings of scratches from what got between the wheels
      m('cut', b, [d * 0.305, 0.35, 0.72], [d * 0.305, -0.5, 0.62], 0.018, 0.9, [d * 0.305, -0.1, 0.84]),
      m('scrape', b, [d * 0.305, -0.3, l ? -0.8 : -0.5], [d * 0.305, 0.4, -0.75], 0.09, 1),
      m('scrape', b, [d * 0.195, 1.5, 0.8], [d * 0.195, 0.8, 1.5], 0.08, 0.9, [d * 0.195, 1.21, 1.21]),
      m('dent', b, [d * 0.195, l ? -1.72 : 1.7, 0.3], null, 0.14, 0.9),
      m('scrape', b, [d * 0.195, -1.5, -0.9], [d * 0.195, -0.8, -1.6], 0.09, 1, [d * 0.195, -1.25, -1.3]),
      m('scrape', b, [d * -0.195, 1.5, 0.9], [d * -0.195, 0.7, 1.62], 0.09, 1, [d * -0.195, 1.2, 1.34]),
      m('cut', b, [d * -0.305, 0.6, -0.55], [d * -0.305, -0.2, -0.82], 0.018, 0.9),
      m('scrape', 'sleeve' + n, [d * 0.2, 0.2, 0.566], [d * 0.62, -0.12, 0.588], 0.09, 1),
      m('chip', 'sleeve' + n, [d * 0.71, 0.5, 0.33], [d * 0.71, 0.59, 0.06], 0.05, 1),
      m('dent', 'sleeve' + n, [d * 0.4, l ? 0.36 : -0.3, l ? -0.48 : 0.52], null, 0.16, 0.8),
      m('scrape', 'boot' + n, [d * -0.3, -0.36, 1.0], [d * 0.4, -0.3, 1.0], 0.1, 1),
      m('scuff', 'boot' + n, [d * 0.62, -0.3, 0.5], [d * 0.62, -0.36, -0.3], 0.1, 0.8),
    );
  }
  return [...hand, ...wearOf(nodes, parts, { room: 96 - hand.length })];
}
