// Small printed things that turn up on more than one screen.
import { DEEP, INK, IVORY, PINK, brush, sheet, step } from '../../print/ink.js';
import { dots, piece, trace } from '../../print/paper.js';
import { word } from '../../print/type.js';
import { el, pin, put } from './desk.js';

const { cos, sin, PI, min } = Math;

const rough = (w, h, n, deep) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * PI * 2;
  const k = i % 2 ? 1 : deep;
  return [(w / 2) * (1 + cos(a) * k), (h / 2) * (1 + sin(a) * k)];
});

// A torn round of pink paper. Round and pink always means help.
export const disc = (w, h = w, { fill = PINK, tone = DEEP, seed = 12, paint } = {}) => piece({
  w, h, pts: rough(w, h, 14, 0.87), sides: 't', seed, fill, amp: w * 0.026, core: w * 0.05, fold: 0.32, pad: 30, paint(x) {
    if (tone) dots(x, w, h, { pitch: Math.max(7, w * 0.058), color: tone, tone: (u, v) => step(0.2, 1, u * 0.6 + v * 0.6) });
    paint?.(x, w, h);
  },
});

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

// An empty cage, waiting for somebody to leave it.
export function cage(size) {
  const c = sheet(size + 16, size + 16);
  const x = brush(c);
  c.pad = 8;
  x.translate(8, 8);
  const s = size;
  x.fillStyle = IVORY;
  trace(x, [[-3, s * 0.1], [s * 0.5, -5], [s + 3, s * 0.1], [s + 1, s + 3], [-1, s + 3]]);
  x.fill();
  x.fillStyle = INK;
  trace(x, [[1, s * 0.14], [s * 0.5, 0], [s - 1, s * 0.14], [s - 2, s], [2, s]]);
  x.fill();
  x.fillStyle = '#4a4560';
  for (let i = 0; i < 3; i++) x.fillRect(s * (0.17 + i * 0.25), s * 0.27, s * 0.16, s * 0.56);
  return c;
}

const cap = (label) => ({ cap: label });
const pic = (name) => ({ pic: name });
export function glyphs(action, device) {
  if (action === 'release') return { keys: [], hold: false };
  const verb = { jump: 'jump', bounce: 'jump', handup: 'jump', punch: 'hand', grab: 'hand', sling: 'hand', clap: 'clap' }[action] ?? 'jump';
  const one = device === 'touch' ? pic(verb)
    : cap(device === 'pad' ? { jump: 'A', hand: 'X', clap: 'RB' }[verb] : { jump: 'Space', hand: 'V', clap: 'X' }[verb]);
  return { keys: action === 'handup' ? [one, one] : [one], hold: action === 'sling' };
}

// What a thumb sees: the same signs on the buttons and in the prompts.
export function sign(x, verb, s, color = IVORY) {
  x.save();
  x.scale(s / 100, s / 100);
  x.fillStyle = color;
  const mitt = (dx, dy, k, flip = 1) => {
    x.save();
    x.translate(dx, dy);
    x.scale(k * flip, k);
    x.beginPath();
    x.moveTo(-26, 34);
    x.bezierCurveTo(-44, 26, -48, 0, -36, -6);
    x.bezierCurveTo(-30, -9, -25, -5, -24, 0);
    x.bezierCurveTo(-26, -40, 34, -44, 36, -4);
    x.lineTo(34, 18);
    x.bezierCurveTo(32, 32, 20, 36, 14, 36);
    x.closePath();
    x.fill();
    x.restore();
  };
  if (verb === 'jump') {
    trace(x, [[50, 8], [88, 50], [66, 50], [66, 88], [34, 88], [34, 50], [12, 50]]);
    x.fill();
  } else if (verb === 'hand') mitt(52, 52, 1.05);
  else {
    mitt(26, 58, 0.62);
    mitt(74, 58, 0.62, -1);
    for (const [a, b] of [[50, 6], [32, 12], [68, 12]]) {
      trace(x, [[a - 4, b], [a + 4, b], [50 + (a - 50) * 0.5 + 2, 28], [50 + (a - 50) * 0.5 - 2, 28]]);
      x.fill();
    }
  }
  x.restore();
}

// A key, a pad button or a touch sticker, for a prompt.
export function key(k, h = 70, device = 'keys') {
  const box = el('i', 'key');
  if (k.pic || device === 'pad') {
    const c = disc(h * 1.1, h * 1.1, {
      fill: k.pic ? PINK : INK, tone: k.pic ? DEEP : null, seed: 5, paint(x) {
        if (!k.pic) return;
        x.translate(h * 0.2, h * 0.2);
        sign(x, k.pic, h * 0.7);
      },
    });
    put(c, 0, 0, box);
    if (!k.pic) {
      const t = word(k.cap, { h: h * 0.52, fill: IVORY, worn: 0.2 });
      put(t, (h * 1.1 - t.W) / 2, h * 0.28, box, { z: 2 });
    }
    box.style.cssText = `width:${h * 1.1}px;height:${h * 1.1}px`;
    return box;
  }
  const t = word(k.cap.toUpperCase(), { h: h * 0.52, fill: INK, worn: 0.25 });
  const w = Math.max(h, t.W + h * 0.6);
  const slab = (hh, fill, shadow) => piece({ w, h: hh, pts: [[3, 2], [w - 2, 0], [w, hh], [0, hh + 1]], sides: 'c', seed: 82, fill, shadow, pad: 16, fold: 0.2, core: 0 });
  put(slab(h * 1.18, '#8d8473', [4, 6, 3, 0.5]), 0, 0, box);
  const top = el('b', '', box);
  put(slab(h, IVORY, null), 0, 0, top);
  put(t, (w - t.W) / 2, h * 0.22, top, { z: 2 });
  box.style.cssText = `width:${w}px;height:${h * 1.18}px`;
  return box;
}

// A row of friends: the ones who are out, and the cages still shut.
export function row(parent, art, n, size, per = 99) {
  const box = el('div', 'friends', parent);
  const slots = Array.from({ length: n }, (_, i) => {
    const s = el('i', '', box);
    s.style.cssText = `left:${(i % per) * size * 1.12}px;top:${Math.floor(i / per) * size * 1.16}px;width:${size}px;height:${size}px`;
    put(cage(size), 0, 0, s, { rot: [-4, 3, -2, 5][i % 4] }).classList.add('shut');
    pin(art.hum(i % 5), size / 2, size / 2, size * 1.55, s, { rot: [5, -6, 3, -3][i % 4] }).classList.add('free');
    return s;
  });
  box.set = (got) => slots.map((s, i) => {
    const was = s.classList.contains('out');
    s.classList.toggle('out', i < got);
    return !was && i < got ? s : null;
  }).filter(Boolean);
  box.w = min(n, per) * size * 1.12;
  return box;
}
