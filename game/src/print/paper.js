// Halftone, torn edges and scraps of printed paper.
import { brush, GOLD, grain, INK, PAPER, sheet } from './ink.js';
import { lay, wander } from './texture.js';

const { sin, cos, PI, min, max, hypot, sqrt, round } = Math;

// Halftone. `tone(u, v)` says how much ink, 0..1, at a place on the sheet.
export function dots(x, w, h, { pitch = 16, angle = 0.5, color = INK, tone }) {
  const R = hypot(w, h) / 2 + pitch;
  const ca = cos(angle);
  const sa = sin(angle);
  x.save();
  x.fillStyle = color;
  x.beginPath();
  for (let v = -R; v < R; v += pitch) for (let u = -R; u < R; u += pitch) for (const o of [0, pitch / 2]) {
    const X = w / 2 + (u + o) * ca - (v + o) * sa;
    const Y = h / 2 + (u + o) * sa + (v + o) * ca;
    if (X < -pitch || Y < -pitch || X > w + pitch || Y > h + pitch) continue;
    const k = tone(X / w, Y / h);
    if (k <= 0.02) continue;
    const s = sqrt(min(1, k)) * pitch * 0.56;
    x.moveTo(X + s, Y);
    x.arc(X, Y, s, 0, PI * 2);
  }
  x.fill();
  x.restore();
}

// Walks a polygon. Sides are 'c' cut, 't' torn or 'T' badly torn: torn ones
// wander and show the white core of the paper. Returns both edges.
export function edge(pts, sides, seed, { amp = 7, core = 11, stride = 4 } = {}) {
  const out = [];
  const inn = [];
  const n = pts.length;
  const A = wander(seed);
  const B = wander(seed + 7);
  const C = wander(seed + 13);
  let run = 0;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % n];
    const l = hypot(bx - ax, by - ay) || 1;
    const tx = (bx - ax) / l;
    const ty = (by - ay) / l;
    const s = sides[i % sides.length];
    const m = max(1, round(l / stride));
    const big = s === 'T' ? 1.9 : 1;
    for (let k = 0; k < m; k++) {
      const u = (k / m) * l;
      const q = run + u;
      const fade = min(1, min(u, l - u) / 14);
      let o = A(q / 120) * 1.3;
      let w = 0;
      if (s !== 'c') {
        o = (A(q / 46) * amp * big + C(q / 7) * amp * big * 0.2) * fade;
        w = max(0, core * (big > 1 ? 1.5 : 1) * (0.5 + 0.9 * B(q / 38)) + C(q / 5) * 2.2 + 1.5) * (0.35 + 0.65 * fade);
      }
      out.push([ax + tx * u + ty * o, ay + ty * u - tx * o]);
      inn.push([ax + tx * u + ty * (o - w), ay + ty * u - tx * (o - w)]);
    }
    run += l;
  }
  return { out, inn };
}

export function trace(x, pts) {
  x.beginPath();
  pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.closePath();
}

// One scrap of printed paper, with its shadow. `pad` is the margin around it.
export function piece({
  w, h, pts = [[0, 0], [w, 0], [w, h], [0, h]], sides = 'c', fill = GOLD, paint, seed = 1, amp, core,
  shadow = [8, 12, 16, 0.42], grit = 0.5, fold = 0.5, foldScale = 1.5, coreColor = PAPER, pad = 40,
}) {
  const c = sheet(w + pad * 2, h + pad * 2);
  const x = brush(c);
  const W = c.w;
  const H = c.h;
  c.pad = pad;
  const { out, inn } = edge(pts, sides, seed, { amp, core });
  x.translate(pad, pad);
  if (shadow) {
    // Canvas shadows ignore the scale, so they get real pixels.
    x.save();
    x.shadowColor = `rgba(10,8,20,${shadow[3]})`;
    x.shadowOffsetX = shadow[0] * grain;
    x.shadowOffsetY = shadow[1] * grain;
    x.shadowBlur = shadow[2] * grain;
    x.fillStyle = coreColor;
    trace(x, out);
    x.fill();
    x.restore();
    x.save();
    x.fillStyle = 'rgba(10,8,20,.55)';
    x.translate(2, 3);
    trace(x, out);
    x.fill();
    x.restore();
  }
  trace(x, out);
  x.clip();
  x.fillStyle = coreColor;
  x.fillRect(-pad, -pad, W, H);
  x.save();
  trace(x, inn);
  x.lineWidth = 2.4;
  x.strokeStyle = 'rgba(20,18,31,.28)';
  x.stroke();
  x.clip();
  x.fillStyle = fill;
  x.fillRect(-pad, -pad, W, H);
  paint?.(x, w, h);
  x.restore();
  x.translate(-pad, -pad);
  if (grit) lay(x, 'tooth', 'overlay', grit, W, H, { ox: (seed * 71) % 512, oy: (seed * 31) % 512 });
  if (fold) lay(x, 'folds', 'hard-light', fold, W, H, { ox: (seed * 97) % 512, oy: (seed * 61) % 512, scale: foldScale });
  return c;
}
