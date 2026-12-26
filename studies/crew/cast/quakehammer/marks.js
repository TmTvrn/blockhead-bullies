// What his forehead has done to him. Then corners and screws by themselves (wearOf).
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['turntable seat', 'hip ears', 'mount', 'cuff', 'ankle', 'link ribs', 'ball clamp', 'tread plates', 'posts', 'belly', 'back plate']);
export function marks(nodes, parts) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c);
  const mine = [
    // Face: one old scrape on the cheek, a chip on top where the shell rubs, rust under two screws.
    m('scrape', 'head', [-0.84, 0.72, 1.1], [-0.42, 0.56, 1.1], 0.08, 0.8), m('chip', 'head', [0.2, 2.28, 1.1], [0.5, 2.29, 1.1], 0.05, 1), m('bleed', 'head', [0.73, 0.6, 1.1], [0.73, 0.46, 1.1], 0.05, 0.6), m('knock', 'head', [-0.88, 2.24, 1.1], [-0.7, 2.29, 1.1], 0.12, 0.9), m('dent', 'head', [0.72, 1.1, 1.1], null, 0.16, 0.5),
    // Shell: right cheek falls on the floor when he laughs; the roof edge under the cap takes the splinters.
    m('scrape', 'helm', [-1.4, 1.0, 0.7], [-1.44, 1.3, -0.5], 0.13, 1), m('scrape', 'helm', [-1.42, 1.5, 0.5], [-1.45, 1.7, -0.2], 0.08, 0.8), m('dent', 'helm', [-1.43, 1.9, 0.2], null, 0.3, 0.9), m('dent', 'helm', [1.46, 2.1, 0.5], null, 0.2, 0.7), m('knock', 'helm', [-1.4, 2.44, 1.18], [-0.5, 2.44, 1.18], 0.15, 1, [-1, 2.44, 1.18]), m('knock', 'helm', [1.3, 2.44, 1.18], [1.5, 2.4, 0.8], 0.17, 1), m('scrape', 'helm', [0.3, 2.44, 1.2], [0.9, 2.41, 1.2], 0.06, 0.7),
    m('crush', 'helm', [-1.46, 2.42, 0.9], null, 0.18, 0.9), m('scuff', 'helm', [0.6, 0.9, -1.2], [0.9, 1.7, -1.2], 0.09, 0.7),
    // Where the back of his head rubs on his own elbow.
    m('scrape', 'arm1', [0.3, -1.72, 0.42], [-0.3, -1.72, 0.42], 0.14, 1), m('scuff', 'arm2', [0.3, -0.7, 0.2], [0.3, -1.0, -0.1], 0.1, 0.8), m('dent', 'arm1', [0.34, -0.7, 0.1], null, 0.16, 0.7),
    // Body and boots.
    m('dent', 'body', [-1.46, 0.02, 0.4], null, 0.24, 0.8), m('scrape', 'body', [0.95, 0.35, 0.9], [0.45, 0.42, 0.85], 0.09, 0.8), m('scuff', 'footL', [0.45, 0.35, -0.2], [0.45, 0.35, 0.3], 0.09, 0.9), m('scrape', 'footR', [-0.45, 0.3, 0.1], [-0.43, 0.45, -0.3], 0.08, 0.8),
  ];
  return [...mine, ...wearOf(nodes, parts.filter((p) => !p.mesh && !KEPT.has(p.name)), { room: 88 - mine.length, amount: 0.55 })];
}
