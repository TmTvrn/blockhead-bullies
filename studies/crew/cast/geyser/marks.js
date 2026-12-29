// His history: a hammer that is also a face. Then corners and screws (wearOf).
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['pan', 'web', 'hub', 'link', 'collar', 'hole', 'socket']);
export function marks(nodes, parts, local) {
  const m = (kind, node, a, b, w, power, c) =>
      mark(kind, nodes, node, local(node, a), b && local(node, b), w, power, c && local(node, c)),
    mine = [
      m('knock', 'head', [-1.3, 4.05, 3.0], [-1.35, 4.25, 2.95], 0.22, 1),
      m('knock', 'head', [1.5, 3.96, 2.8], [1.45, 3.98, 1.85], 0.2, 1, [1.42, 4.0, 1.78]),
      m('scrape', 'head', [0.95, 4.3, 3.02], [0.45, 4.12, 3.02], 0.08, 0.9),
      m('dent', 'head', [-0.2, 6.5, 3.02], null, 0.28, 0.7),
      m('cut', 'head', [-0.95, 4.75, 3.02], [-0.6, 4.55, 3.02], 0.012, 0.8),
      m('print', 'head', [0.4, 6.35, 3.02], [0.46, 6.58, 3.02], 0.15, 0.7),
      m('bleed', 'head', [-1.12, 6.4, 3.02], [-1.11, 6.02, 3.02], 0.06, 0.9),
      m('bleed', 'head', [1.12, 6.4, 3.02], [1.12, 6.12, 3.02], 0.05, 0.7),
      m('crush', 'head', [-1.0, 6.83, 2.4], null, 0.2, 0.9),
      m('dent', 'head', [1.0, 6.83, 2.4], null, 0.3, 0.8),
      m('scrape', 'beam', [-0.36, 5.3, -1.6], [-0.36, 5.1, -0.6], 0.09, 0.9),
      m('dent', 'beam', [0.36, 4.55, -0.4], null, 0.26, 1),
      m('cut', 'beam', [0.36, 5.4, 0.3], [0.36, 5.2, 1.0], 0.013, 0.9),
      m('bleed', 'beam', [0.36, 4.7, -0.3], [0.36, 4.42, -0.3], 0.1, 0.8),
      m('dent', 'base', [-1.5, 1.3, 0.8], null, 0.3, 1),
      m('scrape', 'base', [1.35, 1.2, 1.9], [1.1, 1.35, 2.2], 0.09, 0.9),
      m('drip', 'base', [-1.5, 1.5, 0.1], [-1.5, 1.15, 0.12], 0.03, 0.8),
      m('scuff', 'base', [-1.0, 1.61, 0.2], [-0.5, 1.61, 0.0], 0.12, 0.8),
      m('bleed', 'base', [1.51, 1.1, 0.05], [1.51, 0.98, 0.05], 0.12, 0.7),
      ...[0, 1, 2, 3].map((i) => {
        const x = [1.22, -1.22, 1.36, -1.36][i],
          z = i < 2 ? 1.78 : -1.95;
        return m('knock', 'foot' + i, [x - 0.3, 0.3, z + 0.92], [x + 0.3, 0.3, z + 0.92], 0.12, 0.45 + 0.05 * i);
      }),
    ];
  const worn = parts.filter((p) => !KEPT.has(p.name)),
    soft = (p) => /^(foot|head|pop)/.test(p.node),
    n = 96 - mine.length,
    a = wearOf(nodes, worn.filter(soft), { room: Math.floor(n / 2), amount: 0.38 });
  return [
    ...mine,
    ...a,
    ...wearOf(
      nodes,
      worn.filter((p) => !soft(p)),
      { room: n - a.length, amount: 0.65 },
    ),
  ];
}
