// The last page of the trailer: the name of the game, and a way in.
import { DEEP, GOLD, PINK, brush, sheet, step } from '../../print/ink.js';
import { dots, piece } from '../../print/paper.js';
import { AMBER } from '../../print/tones.js';
import { word } from '../../print/type.js';
import { el, pin, put, seat } from '../kit/desk.js';
import { age } from '../kit/ground.js';
import { printLogo } from '../kit/logo.js';
import { scaled } from '../kit/marks.js';
import { DROP, SLAM } from '../kit/motion.js';

export function printFinale({ W, H }) {
  const page = sheet(W, H);
  const x = brush(page);
  x.fillStyle = GOLD;
  x.fillRect(0, 0, W, H);
  dots(x, W, H, { pitch: 26, angle: 0.42, color: AMBER, tone: (u, v) => step(0.3, 1.15, v + 0.3 * u) * 0.8 });
  age(x, W, H, { ox: 90, oy: 40, scale: 2.4 });
  return page;
}

function printPlay(g, { W, H, tall, room }) {
  const k = tall ? 1.4 : 1.15;
  const go = seat(el('button', 'go again', g, 'Play'), tall ? W / 2 - 330 : room.left, tall ? H - 460 : H * 0.62, 470 * k, 170 * k, 'z-index:6');
  put(piece({
    w: 470 * k, h: 170 * k, pts: scaled([[0, 24], [440, -6], [470, 80], [430, 158], [16, 170]], k), sides: 'ctTtc', seed: 31, fill: PINK, core: 15,
    paint: (z, a, b) => dots(z, a, b, { pitch: 13, color: DEEP, tone: (u, v) => step(0.4, 1.1, u * 0.7 + v * 0.4) }),
  }), 0, 0, go, { rot: -5 });
  put(word('PLAY', { w: 330 * k, h: 104 * k, depth: [7, 10], line: 8, worn: 0.3, seed: 6 }), 56 * k, 30 * k, go, { rot: -5, z: 2 });
  return go;
}

export function showFinale({ box, S, art, sheet: page, animate, onPlay }) {
  const { W, H, tall, room } = S;
  const g = el('div', 'finale', box);
  put(page, 0, 0, g, { z: 0 });
  const { body, fist } = art.burst();
  const at = tall ? [W * 0.53, H * 0.52, 1050] : [W * 0.71, H * 0.53, H * 1.24];
  const him = [pin(body, ...at, g, { z: 1 }), pin(fist, ...at, g, { z: 4 })];
  const logo = printLogo(g, tall ? (W - 860) / 2 : room.left, tall ? 90 : 70, tall ? 1.06 : 1.08);
  logo.style.zIndex = 3;
  const go = printPlay(g, S);
  g.onclick = onPlay;
  animate(page, [{ transform: 'translateY(-103%)' }, { transform: 'none' }], { duration: 140, easing: DROP });
  him.forEach((e, i) => animate(e, [{ transform: 'scale(.3)', opacity: 0 }, { transform: `scale(${1.08 + i * 0.12})`, opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { delay: 130, duration: 260, easing: DROP }));
  animate(logo, [{ transform: 'scale(2.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 260, duration: 130, easing: DROP });
  animate(go, [{ transform: 'translateX(-900px)' }, { transform: 'none' }], { delay: 480, duration: 200, easing: SLAM });
  go.focus({ preventScroll: true });
  return g;
}
