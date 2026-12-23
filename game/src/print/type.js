// Wood type and small type.
import { READ, atLeast } from '../core/space.js';
import { ANTON, GASOEK } from './fonts.js';
import { brush, dice, INK, IVORY, PAPER, sheet, step, stick } from './ink.js';
import { dots, piece } from './paper.js';
import { lay } from './texture.js';

const { sin, cos, PI, abs, ceil, min, max, hypot } = Math;

const FACE = 'Gasoek One';
const SMALL = 'Anton SC';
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
function grow(src, n, color) {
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

// How high a slip has to be for its capitals to be read, where a unit is `u`
// pixels. The letters are about half as high as the paper.
export const slipHeight = (h, u) => atLeast(h, READ / 0.53, u);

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
