// The wall between the ribs: tall flat panels with a raised field, two brass belts and a rolled head. Some are a big round window into the next tank.

import { bolts, lathe, rnd } from '../../view/shapes/melted.js';
import { X, Z, rad } from './places.js';

const { sin, cos, PI, min } = Math;

export const id = 'p5';

export function onRim(ctx, deg, r, y, more = 0) {
  const { shape: K } = ctx;
  return K.at(X + r * sin(rad(deg)), y, Z + r * cos(rad(deg)), 0, rad(deg) + more, 0);
}

function eyeShape(r, top) {
  const p = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 2 * PI;
    const x = r * cos(a);
    p.push([x, min(r * sin(a), top + 0.09 * sin(x * 3.1))]);
  }
  return p;
}

// A big round window into the next tank: warm light behind, slime standing in it up to that level.
function roundWindow(ctx, b, deg, h, level) {
  const { shape: K } = ctx;
  const q = K.at(0, h / 2, 0.14, PI / 2, 0, 0);
  const up = K.at(0, h / 2, 0);
  const glass = [
    lathe(
      K,
      'brass',
      [
        [1.5, 0],
        [1.98, 0, 0.6],
        [1.98, 0.2, 1],
        [1.78, 0.34, 1],
        [1.56, 0.26, 0.8],
        [1.5, 0.02],
      ],
      40,
      q,
    ),
    lathe(
      K,
      'amber',
      [
        [1.55, 0.03],
        [0, 0.03],
      ],
      32,
      q,
    ),
  ];
  b.plate(eyeShape(1.55, level), 0.18, 0.24, { bevel: 0.02, at: up });
  ctx.light(id, '#ffb256', 15, onRim(ctx, deg, 20.6, 63.6).elements.slice(12, 15), 11);
  return [...glass, b.take('slime')];
}

export function panels(ctx, b, PANE, from, to, n, eyes) {
  const { shape: K } = ctx;
  const R = 23.2;
  const y0 = 60.7;
  const y1 = 66.6;
  const h = y1 - y0;
  const step = (to - from) / n;
  const w = 2 * R * Math.tan(rad(step / 2));
  for (let i = 0; i < n; i++) {
    const deg = from + (i + 0.5) * step;
    const m = onRim(ctx, deg, R, y0, PI);
    const eye = eyes.includes(i);
    b.box(0, h / 2, 0, w - 0.07, h, 0.3, { bevel: 0.09 });
    if (!eye) b.box(0, h / 2 - 0.05, 0.12, w - 1.3, h - 2.5, 0.3, { bevel: 0.13 });
    b.box(w / 2, h / 2, 0.08, 0.42, h + 0.1, 0.5, { bevel: 0.1 });
    const g = [b.take(PANE)];
    b.box(0, h + 0.08, 0.02, w + 0.12, 0.3, 0.62, { bevel: 0.13 });
    g.push(b.take('lilac'));
    for (const y of [0.75, h - 0.62]) b.box(0, y, 0.2, w + 0.02, 0.2, 0.16, { bevel: 0.05 });
    g.push(
      b.take('brass'),
      ...bolts(
        K,
        [-0.34, 0.34].flatMap((x) => [0.75, h - 0.62].map((y) => K.at(x * w, y, 0.27, PI / 2, 0, 0))),
        0.1,
      ),
    );
    if (eye) g.push(...roundWindow(ctx, b, deg, h, 0.1 + 0.3 * rnd(from + i)));
    ctx.still(id, g, m);
  }
}
