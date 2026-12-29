// Everything he ever hugged left something on him.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
export function marks(nodes, parts) {
  const F = 1.66,
    m = (kind, node, ...a) => mark(kind, nodes, node, ...a),
    l = [
      m('scrape', 'body', [0.75, 0.7, F], [1.0, 0.35, F], 0.07, 0.8),
      m('cut', 'body', [-0.95, -0.55, F], [-0.7, -0.85, F], 0.014, 0.8),
      m('chip', 'body', [-0.5, 1.07, F], [-0.15, 1.07, F], 0.05, 1),
      m('bleed', 'body', [0.9, 0.8, F], [0.91, 0.45, F], 0.06, 0.8),
      m('dent', 'body', [0.4, 1.46, 0.2], null, 0.36, 0.9),
      m('dent', 'body', [-0.9, 0.2, -1.46], null, 0.4, 0.8),
      m('scuff', 'body', [0.9, -0.6, -1.46], [0.4, -0.2, -1.46], 0.12, 0.7),
      // The edges of the barrel took most of it, front and top, and the lid has a bump where he pats himself.
      m('knock', 'body', [-1.6, 0.94, 1.46], [1.5, 0.94, 1.46], 0.13, 0.9, [0, 0.7, 0.7]),
      m('knock', 'body', [1.55, -0.94, 1.46], [0.5, -0.94, 1.46], 0.12, 0.8, [0, -0.7, 0.7]),
      m('scrape', 'body', [-1.3, 0.55, 1.46], [-1.25, -0.35, 1.46], 0.12, 0.9),
      m('dent', 'body', [-0.9, 1.46, 0.1], null, 0.42, 0.9),
      ...['L', 'R'].flatMap((n, i) => {
        const s = i ? -1 : 1;
        return [
          m('dent', 'glove' + n, [s * 0.66, 0.85, 0.1], null, 0.34, 0.9),
          m('scrape', 'glove' + n, [s * 0.66, 1.05, 0.5], [s * 0.66, 0.6, 0.75], 0.09, 0.8),
          m('scuff', 'fingers' + n, [s * 0.33, 0.3, -0.8], [s * 0.33, 0.4, 0.8], 0.1, 0.7),
          m('knock', 'fingers' + n, [s * -0.2, 1.08, -0.9], [s * -0.2, 1.08, 0.9], 0.15, 0.9),
          m('knock', 'glove' + n, [s * 0.66, 1.2, -1.0], [s * 0.66, 1.2, 1.0], 0.12, 0.8),
          m('knock', 'foot' + n, [0.4, -0.35, 0.98], [-0.4, -0.35, 0.98], 0.11, 0.7),
          m('scrape', 'fore' + n, [0.1, -0.45, 0.43], [-0.05, -0.75, 0.43], 0.07, 0.8),
        ];
      }),
    ];
  return [...l, ...wearOf(nodes, parts, { room: 96 - l.length, amount: 0.52 })];
}
