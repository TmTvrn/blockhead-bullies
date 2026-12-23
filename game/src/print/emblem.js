// Pip's mark: the ball, two white slashes, the pink bandana with its V. On bells,
// flags, marbles, buttons. Six flat shapes, so it can be painted, cut or built.
import * as T from 'three';
import { ink, pink } from '../core/palette.js';
import { css } from './ink.js';

const { sin, cos, PI } = Math,
  TAU = 2 * PI;
const white = 0xffffff;
const arc = (a0, a1, n, r = 1) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [r * cos(a), r * sin(a)];
  });
const brow = -0.1,
  dip = -0.3,
  side = Math.asin(brow);

// One unit is the radius of the ball, y up. The top edge of the bandana is his frown.
export const EMBLEM = [
  { color: ink, points: arc(0, TAU, 48).slice(0, -1) },
  { color: pink, points: [...arc(PI - side, PI * 1.36, 8, 1.03), [0, -1.5], ...arc(TAU - PI * 0.36, TAU + side, 8, 1.03), [0, dip]] },
  {
    color: white,
    points: [
      [-0.74, 0.4],
      [-0.16, 0.06],
      [-0.18, -0.2],
      [-0.66, -0.06],
    ],
  },
  {
    color: white,
    points: [
      [0.74, 0.4],
      [0.16, 0.06],
      [0.18, -0.2],
      [0.66, -0.06],
    ],
  },
];

// On any 2D canvas. `ring` is the width of a cream edge, `flat` paints it all in one colour.
export function drawEmblem(ctx, x, y, r, { ring = 0, ringColor = '#fff4df', flat = null } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, -r);
  ctx.lineJoin = 'round';
  const path = (points) => {
    ctx.beginPath();
    points.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
    ctx.closePath();
  };
  if (ring)
    for (const { points } of EMBLEM.slice(0, 2)) {
      path(points);
      ctx.lineWidth = (ring * 2) / r;
      ctx.strokeStyle = ringColor;
      ctx.stroke();
    }
  for (const [i, { color, points }] of EMBLEM.entries()) {
    if (flat && i > 1) {
      ctx.globalCompositeOperation = 'destination-out';
    }
    ctx.fillStyle = flat ?? css(color);
    path(points);
    ctx.fill();
  }
  ctx.restore();
}

// Flat paint one unit in radius, facing +z, with vertex colours: weld it on.
let sheet = null;
export function emblemGeometry() {
  if (sheet) return sheet;
  const pos = [],
    nor = [],
    col = [],
    c = new T.Color();
  EMBLEM.forEach(({ color, points }, layer) => {
    const flat = points.map(([x, y]) => new T.Vector2(x, y)),
      turn = T.ShapeUtils.area(flat) < 0 ? [0, 2, 1] : [0, 1, 2];
    c.set(color);
    for (const t of T.ShapeUtils.triangulateShape(flat, []))
      for (const k of turn) {
        const p = flat[t[k]];
        pos.push(p.x, p.y, layer * 0.012);
        nor.push(0, 0, 1);
        col.push(c.r, c.g, c.b);
      }
  });
  sheet = new T.BufferGeometry();
  sheet.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  sheet.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  sheet.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  sheet.userData.shared = true;
  return sheet;
}
