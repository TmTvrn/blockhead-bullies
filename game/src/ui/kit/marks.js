// Small printed things that turn up on more than one screen.
import { DEEP, INK, IVORY, PINK, brush, sheet, step } from '../../print/ink.js';
import { dots, piece, trace } from '../../print/paper.js';

const { cos, sin, PI, max } = Math;

// Points for a round that somebody tore by hand. `deep` is how far every other
// one of them is pulled in.
export const rough = (w, h, n, deep) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * PI * 2;
  const k = i % 2 ? 1 : deep;
  return [(w / 2) * (1 + cos(a) * k), (h / 2) * (1 + sin(a) * k)];
});

// A torn round of pink paper. Round and pink always means help.
export const disc = (w, h = w, { fill = PINK, tone = DEEP, seed = 12, paint } = {}) => piece({
  w, h, pts: rough(w, h, 14, 0.87), sides: 't', seed, fill, amp: w * 0.026, core: w * 0.05, fold: 0.32, pad: 30, paint(x) {
    if (tone) dots(x, w, h, { pitch: max(7, w * 0.058), color: tone, tone: (u, v) => step(0.2, 1, u * 0.6 + v * 0.6) });
    paint?.(x, w, h);
  },
});

export const scaled = (pts, k) => pts.map(([a, b]) => [a * k, b * k]);

// One plain shape, cut with a knife.
export function cutout(w, h, pts, fill) {
  const c = sheet(w, h);
  const x = brush(c);
  x.fillStyle = fill;
  trace(x, pts);
  x.fill();
  return c;
}

export function marble(size, got = true) {
  const pad = 10;
  const c = sheet(size + pad * 2, size + pad * 2);
  const x = brush(c);
  const r = size / 2;
  c.pad = pad;
  x.translate(pad + r, pad + r);
  const round = (R, fill) => {
    x.beginPath();
    x.arc(0, 0, R, 0, PI * 2);
    x.fillStyle = fill;
    x.fill();
  };
  if (!got) {
    round(r, 'rgba(20,18,31,.85)');
    round(r * 0.72, '#2c2940');
    return c;
  }
  round(r + size * 0.05, IVORY);
  round(r * 0.96, INK);
  round(r * 0.8, PINK);
  x.save();
  x.beginPath();
  x.arc(0, 0, r * 0.8, 0, PI * 2);
  x.clip();
  x.save();
  x.translate(-r, -r);
  dots(x, size, size, { pitch: size * 0.1, color: DEEP, tone: (u, v) => step(0.5, 1.1, v * 0.8 + u * 0.4) });
  x.restore();
  x.beginPath();
  x.moveTo(-r, r * 0.25);
  x.bezierCurveTo(-r * 0.3, r * 0.6, -r * 0.1, -r * 0.7, r, -r * 0.35);
  x.lineTo(r, r * 0.02);
  x.bezierCurveTo(r * 0.1, -r * 0.3, -r * 0.1, r * 0.95, -r, r * 0.6);
  x.fillStyle = IVORY;
  x.fill();
  x.beginPath();
  x.ellipse(-r * 0.32, -r * 0.42, r * 0.2, r * 0.12, -0.7, 0, PI * 2);
  x.fillStyle = '#fff';
  x.fill();
  x.restore();
  return c;
}
