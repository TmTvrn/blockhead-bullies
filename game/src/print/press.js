// The print shop. The bullies paste posters over everything they own and Pip
// tears through them, so the whole interface is made of paper: inked, worn,
// folded and torn on 2D canvases once, then only moved. Every size here is in
// design units. `grain` is how many real pixels one of them gets.
import { ANTON, GASOEK } from './fonts.js';

const { sin, cos, PI, abs, floor, ceil, min, max, hypot, sqrt, round } = Math;

export const INK = '#14121f';
export const PAPER = '#fbf5e6';
export const IVORY = '#fff4df';
export const RED = '#ff2029';
export const BLUE = '#193ef5';
export const GOLD = '#ffdf08';
export const PINK = '#ff2f9a';
export const DEEP = '#c4126f';

let grain = 1;
export const setGrain = (k) => (grain = min(2, max(0.75, k)));
export const getGrain = () => grain;

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const step = (a, b, x) => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};

export function dice(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wander(seed) {
  const r = dice(seed);
  const v = Array.from({ length: 512 }, () => r() * 2 - 1);
  const n = (x) => {
    const i = floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    return v[i & 511] * (1 - u) + v[(i + 1) & 511] * u;
  };
  return (x) => n(x) * 0.56 + n(x * 2.3 + 17) * 0.28 + n(x * 5.1 + 53) * 0.18 + n(x * 11.7 + 91) * 0.1;
}

// Smooth noise that tiles at `size`.
function clouds(seed, size) {
  const N = 64;
  const r = dice(seed);
  const v = new Float32Array(N * N).map(() => r());
  return (px, py, p) => {
    const x = (px / size) * p;
    const y = (py / size) * p;
    const i = floor(x);
    const j = floor(y);
    const f = x - i;
    const g = y - j;
    const u = f * f * (3 - 2 * f);
    const w = g * g * (3 - 2 * g);
    const a = ((i % p) + p) % p;
    const c = ((j % p) + p) % p;
    const b = (a + 1) % p;
    const d = (c + 1) % p;
    return (v[c * N + a] * (1 - u) + v[c * N + b] * u) * (1 - w) + (v[d * N + a] * (1 - u) + v[d * N + b] * u) * w;
  };
}

// A canvas measured in design units. It remembers its own size in them.
export function sheet(w, h, k = grain) {
  const c = document.createElement('canvas');
  c.width = ceil(w * k);
  c.height = ceil(h * k);
  c.w = w;
  c.h = h;
  c.pad = 0;
  const x = c.getContext('2d');
  x.scale(k, k);
  return c;
}
export const brush = (c) => c.getContext('2d');
export const stick = (x, c, X = 0, Y = 0) => x.drawImage(c, X, Y, c.w, c.h);

const made = {};
const once = (name, make) => () => (made[name] ??= make());

function texture(n, shade) {
  const c = sheet(n, n, 1);
  const x = c.getContext('2d');
  const img = x.createImageData(n, n);
  shade(img.data);
  x.putImageData(img, 0, 0);
  return [c, x];
}

// Paper tooth: fibres and flecks around mid grey, laid on as an overlay.
const tooth = once('tooth', () => {
  const n = 512;
  const r = dice(5);
  const f = clouds(9, n);
  const [c, x] = texture(n, (d) => {
    for (let i = 0; i < n * n; i++) {
      const u = i % n;
      const v = (i / n) | 0;
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 128 + (r() - 0.5) * 44 + (f(u, v, 7) - 0.5) * 46 + (f(u, v, 29) - 0.5) * 26;
      d[i * 4 + 3] = 255;
    }
  });
  for (let i = 0; i < 620; i++) {
    const X = r() * n;
    const Y = r() * n;
    const a = r() * 6.3;
    const l = 5 + r() * 20;
    x.strokeStyle = r() < 0.55 ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.2)';
    x.lineWidth = 0.6 + r() * 0.8;
    x.beginPath();
    x.moveTo(X, Y);
    x.quadraticCurveTo(X + cos(a) * l * 0.5 + r() * 6, Y + sin(a) * l * 0.5, X + cos(a) * l, Y + sin(a) * l + r() * 5);
    x.stroke();
  }
  return c;
});

// Wheat paste: bubbles, and folds, which are hard creases between two planes.
const folds = once('folds', () => {
  const n = 512;
  const r = dice(23);
  const f = clouds(31, n);
  const h = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = (f(i, j, 5) - f(i + 7, j + 7, 5)) * 1.3 + (f(i, j, 17) - f(i + 3, j + 3, 17)) * 0.5;
  for (let q = 0; q < 26; q++) {
    const a = r() * PI * 2;
    const X = r() * n;
    const Y = r() * n;
    const ca = cos(a);
    const sa = sin(a);
    const l = 50 + r() * 150;
    const w = 16 + r() * 42;
    const k = (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.65);
    const bw = ceil(abs(ca) * l + abs(sa) * w + 18);
    const bh = ceil(abs(sa) * l + abs(ca) * w + 18);
    for (let dy = -bh; dy <= bh; dy++) for (let dx = -bw; dx <= bw; dx++) {
      const i = (((X + dx) % n) + n) % n | 0;
      const j = (((Y + dy) % n) + n) % n | 0;
      const wx = dx + (f(i, j, 9) - 0.5) * 30;
      const wy = dy + (f(j, i, 9) - 0.5) * 30;
      const u = abs(wx * ca + wy * sa) / l;
      const v = -wx * sa + wy * ca;
      if (u > 1 || abs(v) > w) continue;
      const e = (1 - u) * (1 - abs(v) / w);
      h[j * n + i] += k * e * e * (v > 0 ? 1 : -1) * step(0, 1.6, abs(v)) * 0.75 + (abs(v) < 1 ? 0.5 * e : 0);
    }
  }
  return texture(n, (d) => {
    for (let i = 0; i < n * n; i++) {
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 128 + h[i] * 105;
      d[i * 4 + 3] = 255;
    }
  })[0];
});

// Where the ink never reached the paper. Used as an eraser on type.
const wear = once('wear', () => {
  const n = 512;
  const r = dice(77);
  const f = clouds(41, n);
  const [c, x] = texture(n, (d) => {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const patch = step(0.5, 0.78, f(i, j, 5) * 0.6 + f(i, j, 13) * 0.4);
      const speck = f(i, j, 61) * 0.55 + r() * 0.45;
      d[(j * n + i) * 4 + 3] = step(0.86 - 0.42 * patch, 0.95 - 0.38 * patch, speck) * 255;
    }
  });
  x.strokeStyle = '#000';
  for (let i = 0; i < 16; i++) {
    const X = r() * n;
    const Y = r() * n;
    const a = -0.5 + r() * 0.6;
    const l = 20 + r() * 90;
    x.lineWidth = 0.5 + r() * 1.2;
    x.globalAlpha = 0.5 + r() * 0.5;
    x.setLineDash([r() * 20 + 4, r() * 8, r() * 9 + 2, r() * 14]);
    x.beginPath();
    x.moveTo(X, Y);
    x.lineTo(X + cos(a) * l, Y + sin(a) * l);
    x.stroke();
  }
  return c;
});

const TEX = { tooth, folds, wear };
export function lay(x, name, mode, alpha, w, h, { ox = 0, oy = 0, scale = 1 } = {}) {
  x.save();
  x.globalCompositeOperation = mode;
  x.globalAlpha = alpha;
  x.scale(scale, scale);
  x.translate(-ox, -oy);
  x.fillStyle = x.createPattern(TEX[name](), 'repeat');
  x.fillRect(ox - 60, oy - 60, w / scale + 120, h / scale + 120);
  x.restore();
}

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

const FACE = 'Gasoek One';
export const SMALL = 'Anton SC';
let ruler;
let ready;

// Both typefaces, from the bytes in the bundle.
export function type() {
  return (ready ??= Promise.all([[FACE, GASOEK], [SMALL, ANTON]].map(async ([name, data]) => {
    const bytes = Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0));
    document.fonts.add(await new FontFace(name, bytes).load());
  })).catch(() => {
    // A browser that refuses them still has a heavy sans of its own.
  }));
}

const copy = (src) => {
  const c = sheet(src.w, src.h);
  stick(brush(c), src);
  return c;
};
function dye(c, color) {
  const x = brush(c);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color;
  x.fillRect(0, 0, c.w, c.h);
  x.globalCompositeOperation = 'source-over';
  return c;
}
export function grow(src, n, color) {
  const c = copy(src);
  const x = brush(c);
  for (let k = 0; k < 32; k++) stick(x, src, cos((k * PI) / 16) * n, sin((k * PI) / 16) * n);
  return dye(c, color);
}

// Wood type. Every letter is its own block, cut to fit between two slanting
// lines: `top` and `bot` are how far each end of them is off level.
export function word(text, {
  w = null, h = 120, top = [0, 0], bot = [0, 0], gap = 0.035, space = 0.28, squeeze = 1, fill = IVORY, side = INK, depth = [0, 0],
  line = 0, lineColor = INK, cut = 0, cutColor = PAPER, worn = 0.9, wornColor = null, shade = null, seed = 1, jitter = 0.012,
} = {}) {
  ruler ??= document.createElement('canvas').getContext('2d');
  ruler.font = `200px "${FACE}", "Arial Black", sans-serif`;
  const r = dice(seed * 13 + 3);
  const glyphs = [...text].map((ch) => {
    if (ch === ' ') return { gap: true, w: 200 * space };
    const m = ruler.measureText(ch);
    return { ch, l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight };
  });
  const cap = ruler.measureText('H').actualBoundingBoxAscent;
  let total = 0;
  glyphs.forEach((g, i) => {
    g.x = total;
    total += g.w + (g.gap || glyphs[i + 1]?.gap || i === glyphs.length - 1 ? 0 : 200 * gap);
  });
  const W = w ?? ((total * h) / cap) * squeeze;
  const kx = W / total;
  const tilt = (bot[1] - bot[0]) / W;
  const pad = line + cut + 14 + max(...depth.map(abs));
  const lo = min(top[0], top[1], 0);
  const face = sheet(W + pad * 2, h + max(bot[0], bot[1], 0) - lo + pad * 2);
  const f = brush(face);
  f.translate(pad, pad - lo);
  f.fillStyle = '#fff';
  f.font = ruler.font;
  for (const g of glyphs) {
    if (g.gap) continue;
    const u = (g.x + g.w / 2) / total;
    const y0 = top[0] + (top[1] - top[0]) * u;
    const y1 = h + bot[0] + (bot[1] - bot[0]) * u;
    const lean = (r() - 0.5) * 2 * jitter;
    f.save();
    f.translate(g.x * kx, y1 + (r() - 0.5) * jitter * h * 1.2);
    f.transform(1, tilt + lean, 0, 1, 0, (-tilt * g.w * kx) / 2);
    f.scale(kx, (y1 - y0) / cap);
    f.fillText(g.ch, g.l, 0);
    f.restore();
  }
  const c = sheet(face.w, face.h);
  const x = brush(c);
  Object.assign(c, { pad, lo, W });
  let body = face;
  const n = ceil(hypot(...depth));
  if (n) {
    body = sheet(face.w, face.h);
    for (let i = 0; i <= n; i++) stick(brush(body), face, (depth[0] * i) / n, (depth[1] * i) / n);
  }
  if (cut) stick(x, grow(body, line + cut, cutColor));
  if (line) stick(x, grow(body, line, lineColor));
  if (n) stick(x, dye(copy(body), side));
  const inked = dye(copy(face), fill);
  const y = brush(inked);
  y.globalCompositeOperation = 'source-atop';
  if (shade) dots(y, c.w, c.h, { pitch: shade.pitch ?? 9, color: shade.color, tone: shade.tone ?? ((u, v) => step(0.42, 1, v) * 0.95) });
  if (worn) {
    const t = sheet(c.w, c.h);
    lay(brush(t), 'wear', 'source-over', 1, c.w, c.h, { ox: (seed * 53) % 512, oy: (seed * 29) % 512, scale: 1.4 });
    if (wornColor) dye(t, wornColor);
    else y.globalCompositeOperation = 'destination-out';
    y.globalAlpha = worn;
    stick(y, t);
  }
  stick(x, inked);
  return c;
}

// A line of small type on a slip of paper.
export function slip(text, { h = 62, fill = PAPER, ink = INK, seed = 44 } = {}) {
  const said = text.toUpperCase();
  ruler ??= document.createElement('canvas').getContext('2d');
  const font = `${h * 0.62}px "${SMALL}", "Arial Narrow", sans-serif`;
  ruler.font = font;
  const w = ruler.measureText(said).width + h;
  return piece({
    w, h, pts: [[h * 0.12, 4], [w - 5, -4], [w, h * 0.92], [0, h + 2]], sides: 'ctct', seed, fill, amp: 4, core: 0, fold: 0.32, shadow: [5, 8, 6, 0.5], pad: 24, paint(x) {
      x.fillStyle = ink;
      x.font = font;
      x.textBaseline = 'middle';
      x.fillText(said, h * 0.46, h / 2 + h * 0.05);
    },
  });
}
