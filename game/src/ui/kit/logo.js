// The name of the game, in type the bullies cut themselves.
import { INK, RED } from '../../print/ink.js';
import { piece } from '../../print/paper.js';
import { STONE } from '../../print/tones.js';
import { word } from '../../print/type.js';
import { el, put } from './desk.js';

export function printLogo(parent, x, y, scale) {
  const g = el('div', 'logo', parent, 'Blockhead Bullies');
  g.style.cssText = `left:${x}px;top:${y}px;scale:${scale}`;
  g.setAttribute('role', 'heading');
  g.setAttribute('aria-level', '1');
  put(piece({ w: 800, h: 330, pts: [[-10, 26], [770, -30], [800, 262], [640, 284], [14, 340]], sides: 'tctct', seed: 21, fill: INK, amp: 9, core: 13, fold: 0.35 }), 0, 0, g, { rot: -5 });
  put(word('BLOCKHEAD', { w: 708, h: 118, top: [10, -26], bot: [0, -14], side: STONE, depth: [6, 9], seed: 3, worn: 0.6 }), 36, 34, g, { rot: -5, z: 2 });
  put(word('BULLIES', { w: 690, h: 186, top: [0, -10], bot: [6, -28], fill: RED, side: '#7c0a12', depth: [8, 14], line: 9, cut: 7, seed: 8, worn: 0.8, wornColor: '#b80d1c' }), 80, 156, g, { rot: -5, z: 3 });
  return g;
}
