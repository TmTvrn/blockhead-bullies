// Paper tooth, wheat paste and wear, each made once and laid on as a pattern.
import { dice, sheet, step } from './ink.js';

const { sin, cos, PI, abs, floor, ceil } = Math;

export function wander(seed) {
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
export const tooth = once('tooth', () => {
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
export const folds = once('folds', () => {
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
export const wear = once('wear', () => {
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
