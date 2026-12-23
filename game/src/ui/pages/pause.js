// The pause: his half of the page, what you can do, and every move once.
import { DEEP, INK, IVORY, PINK, step } from '../../print/ink.js';
import { dots, piece } from '../../print/paper.js';
import { lay } from '../../print/texture.js';
import { word } from '../../print/type.js';
import { makeColumn } from '../kit/column.js';
import { el, pin, put, seat } from '../kit/desk.js';
import { glyphs, key } from '../kit/keys.js';
import { DROP, SLAM } from '../kit/motion.js';

const { min } = Math;
const MOVES = ['jump', 'handup', 'punch', 'sling', 'clap'];

// The pink half, torn along its edge, with him and the word on it.
function printHalf({ box, S: { W, H, tall }, art, animate, reduce }) {
  const w = tall ? W + 60 : W * 0.56;
  const h = tall ? H * 0.42 : H + 60;
  const half = el('div', 'layer', box);
  half.style.zIndex = 1;
  put(piece({
    w, h, pts: tall ? [[0, 0], [w, 0], [w, h - 90], [0, h]] : [[90, 0], [w, 0], [w, h], [0, h]], sides: tall ? 'ccTc' : 'cccT', seed: 41, fill: PINK, amp: 14, core: 20, fold: 0.42, foldScale: 2.2,
    paint: (x, a, b) => dots(x, a, b, { pitch: 20, color: DEEP, tone: (u, v) => step(0.3, 1.2, tall ? u * 0.5 + v * 0.7 : (1 - u) * 0.6 + v * 0.5) }),
  }), tall ? -30 : W - w + 30, -30, half);
  const big = word('PAUSE', { w: tall ? W * 0.94 : W * 0.5, h: tall ? 250 : 330, top: [30, -24], bot: [0, 20], fill: IVORY, worn: 0.6, seed: 5 });
  put(big, tall ? 30 : W * 0.478, 60, half, { rot: -4, z: 2 });
  const him = pin(art.pip('ready', 'page'), tall ? W * 0.56 : W * 0.755, tall ? H * 0.29 : H * 0.62, tall ? 720 : 1010, half, { z: 3 });
  animate(half, [{ transform: tall ? 'translateY(-110%)' : 'translateX(70%)' }, { transform: 'none' }], { delay: 40, duration: 200, easing: DROP });
  animate(him, [{ transform: 'translateY(60%) rotate(8deg)' }, { transform: 'none' }], { delay: 130, duration: 220, easing: SLAM });
  if (!reduce) him.classList.add('breathe');
}

// The picture says what, the key says how.
function printMoves({ box, S: { H, tall }, art, animate, device }) {
  const moves = seat(el('div', 'moves', box), tall ? 50 : 56, H - (tall ? 330 : 260));
  moves.style.zIndex = 4;
  const s = tall ? 178 : 150;
  MOVES.forEach((m, i) => {
    const cell = el('div', 'move', moves);
    cell.style.cssText = `left:${i * s}px;top:${-i * 7}px;width:${s}px`;
    pin(art.pip(m, 'hint'), s / 2, 70, s * 1.12, cell);
    const caps = el('div', 'caps', cell);
    const { keys, hold } = glyphs(m, device());
    let wide = 0;
    for (const k of keys) {
      const c = key(k, 56, device());
      c.classList.toggle('hold', hold);
      caps.appendChild(c);
      wide += parseFloat(c.style.width) + 6;
    }
    caps.style.scale = min(1, (s - 8) / wide);
    animate(cell, [{ transform: 'translateY(360px)' }, { transform: 'none' }], { delay: 150 + i * 30, duration: 200, easing: SLAM });
  });
}

// `id` is the mode that is on, `foe` who you are practising with.
export function drawPause(desk, { id, foe = 'boing' }) {
  const { box, S: { H, tall }, ground, art, animate, play, quiet, onPick } = desk;
  const page = ground((x, W) => {
    x.fillStyle = INK;
    x.fillRect(0, 0, W, H);
    dots(x, W, H, { pitch: 18, color: '#2e2a45', tone: (u, v) => step(0.35, 1.1, v) * 0.9 });
    lay(x, 'folds', 'hard-light', 0.3, W, H, { scale: 2.2 });
  });
  animate(page, [{ transform: 'translateX(-102%)' }, { transform: 'none' }], { duration: 170, easing: DROP });
  printHalf(desk);

  const list = [{ id: 'resume', name: 'Resume' }];
  if (id === 'practice') list.push({ id: 'bullies', name: 'Bullies', face: art.foe(foe, 'laugh', 'thumb') });
  else if (id !== 'arcade') list.push({ id: 'checkpoint', name: 'Last bell' });
  list.push({ id: 'restart', name: 'Restart' }, { id: 'sound', name: quiet ? 'Sound on' : 'Sound off' }, { id: 'title', name: 'Title' });
  const size = tall ? 1.3 : 1.12;
  const menu = makeColumn(box, {
    m: { x: 0, y: tall ? H * 0.45 : 120, pitch: 66 * size, hot: 148 * size, size, long: 560 }, ink: IVORY, slab: { fill: PINK, dots: DEEP, ink: INK, flat: true }, list, onPick, play, animate,
  });
  menu.nav.style.zIndex = 4;
  printMoves(desk);
  menu.flyIn(90);
  return menu;
}
