// Pip's page, over a place that is being built: pink, struck by a fist, with
// the name of the place on it.
import { DEEP, INK, IVORY, PINK, brush, dice, sheet, step, stick } from '../../print/ink.js';
import { dots, trace } from '../../print/paper.js';
import { word } from '../../print/type.js';
import { age } from '../kit/ground.js';
import { over, paste, span, stamp } from './moves.js';

const { PI, abs, cos, hypot, min, sin } = Math;
const TILT = -0.08;
const GIVE = { size: 0.04, time: 0.16 };

function printPage({ W, H }, cx, cy) {
  const p = sheet(W, H);
  const y = brush(p);
  y.fillStyle = PINK;
  y.fillRect(0, 0, W, H);
  const rays = 22;
  const far = W * 1.3;
  y.fillStyle = DEEP;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * PI * 2 + 0.07;
    const b = a + (PI / rays) * (0.6 + 0.5 * abs(sin(i * 5.3)));
    y.beginPath();
    y.moveTo(cx + cos((a + b) / 2) * 260, cy + sin((a + b) / 2) * 230);
    y.lineTo(cx + cos(a) * far, cy + sin(a) * far);
    y.lineTo(cx + cos(b) * far, cy + sin(b) * far);
    y.fill();
  }
  dots(y, W, H, { pitch: 24, color: INK, tone: (u, v) => step(0.45, 1.05, hypot((u - cx / W) * 1.1, v - cy / H)) * 0.75 });
  dots(y, W, H, { pitch: 24, color: '#ff8cc8', tone: (u, v) => step(0.34, 0.05, hypot((u - cx / W) * (W / H), v - cy / H)) * 0.7 });
  age(y, W, H, { fold: 0.36, scale: 2.2 });
  return p;
}

const printWords = ({ W, tall }, words) => words.map((t, i) => word(t, {
  w: min(W * (tall ? 0.9 : 0.62), t.length * (tall ? 128 : 158) + 60), h: tall ? 190 : 230, top: [22, -14], bot: [-4, 10], fill: IVORY, side: INK, depth: [12, 17], line: 11, cut: 0,
  worn: 0.45, seed: 5 + i,
}));

// The hole a fist makes, one unit in size.
const jagged = () => {
  const r = dice(12);
  return Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * PI * 2;
    const k = i % 2 ? 0.62 + r() * 0.12 : 0.95 + r() * 0.35;
    return [cos(a) * k, sin(a) * k];
  });
};
const STAR = jagged();

// -> draw(t), with t in seconds since the fist.
export function ownPage({ x, S, once, art }, { title }) {
  const { W, H, tall } = S;
  const cx = tall ? W * 0.5 : W * 0.6;
  const cy = H * 0.5;
  const page = once('own', () => printPage(S, cx, cy));
  const words = title.split(' ');
  const big = once(`own ${title}`, () => printWords(S, words));
  const hero = art.pip('ready', 'page');
  const size = (tall ? 760 : 900) / hero.height;
  const star = (R) => trace(x, STAR.map(([a, b]) => [cx + a * R, cy + b * R]));

  // The page grows out of the place he hit.
  function strike(k) {
    const R = k * k * hypot(W, H) * 1.25 + 30;
    for (const [f, color] of [[1.16, INK], [1.07, IVORY]]) {
      x.fillStyle = color;
      star(R * f);
      x.fill();
    }
    x.save();
    star(R);
    x.clip();
    stick(x, page);
    x.restore();
  }

  return (t) => {
    const k = span(t, 0, 0.13);
    if (k < 1) strike(k);
    else stick(x, page);
    const h = span(t, 0.13, 0.25);
    if (h) paste(x, hero, cx + (tall ? 0 : W * 0.17), cy - (tall ? H * 0.12 : 0) + (1 - over(h)) * 500, 0.02, size * (1 + 0.004 * sin(t * 5)));
    big.forEach((b, i) => {
      const row = i - (words.length - 1) / 2;
      const X = tall ? W / 2 : 70 + b.W / 2 + i * 60;
      const Y = tall ? H * 0.7 + row * 205 : H * 0.62 + row * 225;
      stamp(x, b, X, Y, TILT, t, 0.17 + i * 0.06, 1.2, GIVE);
    });
  };
}
