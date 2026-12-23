// How a sheet lands when it is drawn frame by frame, and how to draw it.
import { clamp } from '../../print/ink.js';

const { PI, min, sin } = Math;

// How far a clock at `t` is on its way from a to b.
export const span = (t, a, b) => clamp((t - a) / (b - a));
export const quick = (x) => 1 - (1 - x) ** 4;
export const over = (x) => 1 + 3.2 * (x - 1) ** 3 + 2.2 * (x - 1) ** 2;

// Puts the middle of a print at X, Y.
export function paste(x, img, X, Y, rot = 0, size = 1) {
  x.save();
  x.translate(X, Y);
  x.rotate(rot);
  x.scale(size, size);
  const w = img.w || img.width;
  const h = img.h || img.height;
  x.drawImage(img, -w / 2, -h / 2, w, h);
  x.restore();
}

// Stamped on at `at`: it comes from `far` times too large and gives a little.
export function stamp(x, img, X, Y, rot, t, at, far, give) {
  const u = span(t, at, at + 0.09);
  if (!u) return;
  x.globalAlpha = min(1, u * 2.5);
  paste(x, img, X, Y, rot, 1 + far * (1 - quick(u)) + give.size * sin(span(t, at + 0.09, at + 0.09 + give.time) * PI));
  x.globalAlpha = 1;
}
