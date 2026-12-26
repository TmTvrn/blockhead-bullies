// What happened to him: he drops on things that are harder than he is. The tips and the belly rim have paid for it, the roof was hit by his own blades.
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
const KEPT = new Set(['gasket', 'mast fork', 'mount', 'pad', 'ball', 'belt', 'little one', 'little eyes', 'key', 'key stem', 'key flange', 'finger pins', 'collar nut', 'mast', 'grip pin', 'grip cross', 'hub cap', 'face plate', 'hook']);
export function marks(nodes, parts, { local, on }) {
  const m = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, local(node, a), b && local(node, b), w, power, c && local(node, c)), f = (kind, node, a, b, w, power, c) => mark(kind, nodes, node, a, b, w, power, c);
  const mine = [
    // Face plate: two chipped corners, one scrape under the rim, a bleeding screw, one greedy fingerprint.
    m('knock', 'body', on(1.07, 1.02, 0.24), on(0.94, 1.08, 0.23), 0.11, 0.9), m('knock', 'body', on(-1.04, -1.04, 0.24), on(-1.08, -0.92, 0.22), 0.09, 0.8), m('cut', 'body', on(0.2, 1.0, 0.25), on(0.55, 0.94, 0.25), 0.012, 0.7), m('bleed', 'body', on(0.86, 0.78, 0.25), on(0.87, 0.5, 0.25), 0.05, 0.5), m('print', 'body', on(-0.6, -0.95, 0.25), on(-0.45, -0.92, 0.25), 0.12, 0.6),
    // Roof: his own rotor hit it when the mast nodded too far, once on each side.
    m('cut', 'body', [1.35, 5.42, -0.5], [1.4, 5.36, 0.35], 0.03, 1), m('scrape', 'body', [-1.3, 5.47, -0.2], [-1.42, 5.34, 0.4], 0.07, 0.8), m('knock', 'body', [1.68, 5.1, 0.9], [1.68, 5.1, 0.4], 0.1, 0.9),
    // Tray: it lands on things. Sides: a dent from a wall, a scuff where a finger rubs, 
    m('knock', 'body', [-0.9, 3.0, 1.38], [-0.2, 3.0, 1.38], 0.12, 1, [0.3, 3.0, 1.38]), m('dent', 'body', [-1.7, 4.2, -0.3], null, 0.3, 0.8), m('scuff', 'body', [1.7, 3.8, 0.5], [1.7, 4.25, 0.75], 0.1, 0.7), m('dent', 'body', [1.2, 4.3, -1.5], null, 0.22, 0.7),
    // Blades: nicks at two ends.
    m('knock', 'rotor', [2.26, 6.36, 0.2], [2.26, 6.45, -0.2], 0.1, 1), m('scrape', 'rotor', [0.1, 6.5, 1.9], [-0.1, 6.5, 1.5], 0.07, 0.8), m('knock', 'bent', [0.2, 6.4, -2.26], [-0.2, 6.45, -2.26], 0.1, 1),
    // Knuckles and tips: worn where he drums and digs. One finger was once shut in something.
    f('scrape', 'bone1', [0.42, -0.6, 0.1], [0.42, -0.95, -0.1], 0.07, 0.8), f('crush', 'shank0', [0.1, -0.85, 0.4], null, 0.15, 0.8), f('scuff', 'shank1', [-0.1, -0.7, 0.4], [0.15, -1.0, 0.39], 0.09, 0.8), f('dent', 'bone2', [0, -0.8, 0.42], null, 0.2, 0.7),
  ];
  return [...mine, ...wearOf(nodes, parts.filter((p) => !p.mesh && !KEPT.has(p.name)), { room: 84 - mine.length, amount: 0.65 })];
}
