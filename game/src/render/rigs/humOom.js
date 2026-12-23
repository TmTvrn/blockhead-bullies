// Old Oom in pieces, in metres from the middle of the fortress on his head.
// He is a Hum the size of a hill: the same dome, the same ears, moss on top.
import { valley as V } from '../../core/valley.js';
import { outline, painter } from './hum.js';
import { bake } from './humBake.js';

const { PI, sin, cos, abs, max } = Math;
const INK = 0x1f2b3a;
const WHITE = 0xffffff;
const FACE = 0xffecd8;
const FRILL = 0x1f8583;
export const BACK = 0x43b094;
export const TIP = 0xcdb2f6;
// Half width, half height, how flat he is from front to back, where his middle
// is and where the valley cuts him off.
export const SHAPE = { w: 112, h: 97, flat: 0.85, y: -135, z: -43, floor: -150 };
const EYE = { x: 0.27, y: 0.4 };
const MOUTH = { y: 0.06 };

const made = {};
const once = (key, fn, smooth) => {
  if (!made[key]) {
    made[key] = bake(fn, smooth);
    made[key].userData.shared = true;
  }
  return made[key];
};
const onHim = (key, fn, smooth) => once(key, (b) => b.at(0, SHAPE.y, SHAPE.z, { s: [1, 1, SHAPE.flat] }, fn), smooth);

// A place on his skin, at a turn `a` and half height `y`.
export const skin = (a, y, out = 1) => {
  const r = outline(y) * SHAPE.w * out;
  return [r * sin(a), SHAPE.y + y * SHAPE.h * out, SHAPE.z + r * cos(a) * SHAPE.flat];
};

export const hill = () => onHim('hill', (b) => {
  const { w, h } = SHAPE;
  const { patch } = painter(SHAPE, b);
  const rows = [-0.3, -0.1, 0.12, 0.34, 0.54, 0.7, 0.83, 0.92, 0.98, 1];
  b.lathe(rows.map((y) => [w * outline(y), h * y, y < 0 ? FRILL : BACK]), 26);
  patch(0, 0.27, 0.64, 0.47, FACE, 1.022, 22, 0, 3);
  // Freckles down his back are fields somebody could walk to.
  for (const [a, y, r] of [[1.5, 0.5, 0.13], [1.9, 0.2, 0.16], [-1.55, 0.36, 0.15], [-1.95, 0.6, 0.12], [2.7, 0.45, 0.17], [-2.7, 0.3, 0.14], [1.32, 0.12, 0.09], [-1.3, 0.72, 0.08]]) patch(0, y, r, r * 0.9, 0x7fd0a4, 1.016, 9, a);
}, true);

// The hem lies on the valley, and trees grow where he never scratches.
export const moss = () => onHim('moss', (b) => {
  const { w, h } = SHAPE;
  const hem = [[w * 0.98, -0.02 * h, FRILL], [w * 1.12, -0.09 * h, FRILL, 0.03, 0.02 * h], [w * 1.27, -0.135 * h, BACK, 0.05, 0.035 * h], [w * 1.31, -0.165 * h, V.leafPale, 0.05, 0.035 * h]];
  b.lathe(hem.reverse().map((r, i, all) => [r[0], r[1], all[max(0, i - 1)][2], r[3], r[4]]), 40, { waves: 10 });
  for (let i = 0; i < 30; i++) {
    const a = (i * 2.39996) % (2 * PI) - PI;
    const y = 0.06 + 0.7 * ((i * 0.618) % 1);
    if (abs(a) < 0.98 || abs(a) > 2.8) continue;
    const r = outline(y) * w;
    const s = 4 + 4.5 * ((i * 0.37) % 1);
    b.at(sin(a) * r, y * h, cos(a) * r, { s: [s, s, s / SHAPE.flat] }, (q) => {
      q.lathe([[0.35, -0.6, V.leafDeep], [0.3, 0.6, V.leafDeep], [1.05, 0.7, V.leafDeep], [0.6, 1.25, i % 3 ? V.leafPale : V.apricot], [0, 1.45, V.lime]], 7);
    });
  }
});

const paint = (key, fn) => onHim(key, (b) => fn(painter(SHAPE, b)));

// One eye. `side` is -1 or 1, looks are -1 to 1.
export const eye = (kind, side, lookX = 0, lookY = 0) => paint(`eye/${kind}/${side}/${lookX}/${lookY}`, ({ patch, stroke, arc }) => {
  const x = side * EYE.x;
  const { y } = EYE;
  if (kind === 'shut') arc(x, y + 0.02, 0.115, 0.115, PI * 1.08, PI * 1.92, 0.024, 10);
  else if (kind === 'worried') {
    arc(x, y - 0.01, 0.115, 0.1, PI * 1.08, PI * 1.92, 0.024, 10);
    stroke([[side * (EYE.x - 0.12), y + 0.25], [side * (EYE.x + 0.11), y + 0.15]], 0.021);
  } else if (kind === 'glad') arc(x, y - 0.03, 0.12, 0.13, PI * 0.06, PI * 0.94, 0.027, 10);
  else if (kind === 'squeeze') stroke([[side * (EYE.x + 0.1), y + 0.11], [side * (EYE.x - 0.1), y], [side * (EYE.x + 0.1), y - 0.11]], 0.026);
  else if (kind === 'peek') {
    patch(x, y - 0.01, 0.1, 0.055, INK, 1.036, 12);
    patch(x + 0.03, y + 0.01, 0.03, 0.02, WHITE, 1.046, 6);
    stroke([[x - 0.125, y + 0.05], [x + 0.125, y + 0.05]], 0.02);
  } else if (kind === 'wide') {
    patch(x, y, 0.15, 0.19, INK, 1.034, 18);
    patch(x, y, 0.126, 0.163, WHITE, 1.042, 18);
    patch(x + lookX * 0.045, y + lookY * 0.075, 0.056, 0.07, INK, 1.052, 12);
  } else {
    patch(x + lookX * 0.03, y + lookY * 0.04, 0.115, 0.16, INK, 1.036, 18);
    patch(x + lookX * 0.045 + 0.034, y + lookY * 0.055 + 0.065, 0.044, 0.052, WHITE, 1.048, 10);
    patch(x + lookX * 0.045 - 0.038, y + lookY * 0.055 - 0.07, 0.02, 0.025, WHITE, 1.048, 7);
  }
});

export const mouth = (kind) => paint(`mouth/${kind}`, ({ patch, stroke, arc }) => {
  const { y } = MOUTH;
  if (kind === 'sleep') arc(0, y + 0.03, 0.055, 0.045, PI * 1.1, PI * 1.9, 0.018, 7);
  else if (kind === 'sad') arc(0, y - 0.04, 0.06, 0.045, PI * 0.1, PI * 0.9, 0.018, 7);
  else if (kind === 'smile') arc(0, y + 0.08, 0.17, 0.13, PI * 1.08, PI * 1.92, 0.022, 12);
  else if (kind === 'wavy') stroke(Array.from({ length: 7 }, (_, i) => [-0.13 + 0.26 * i / 6, y + (i % 2 ? 0.02 : -0.02)]), 0.018);
  else {
    // As wide as it ever gets. The one who draws it makes it smaller.
    patch(0, y, 0.2, 0.24, INK, 1.036, 20);
    patch(0, y, 0.165, 0.205, 0x8e3b30, 1.044, 18);
    patch(0, y - 0.1, 0.11, 0.075, 0xff9a72, 1.052, 14);
  }
});
export const mouthAt = skin(0, MOUTH.y, 1.03);
export const cheeks = () => paint('cheeks', ({ patch }) => [-1, 1].forEach((s) => patch(s * 0.48, 0.18, 0.085, 0.06, 0xffab86, 1.034, 12)));

export const tip = () => once('tip', (b) => b.ball(0, 0, 0, 23, TIP, 2), true);
export const arm = () => once('arm', (b) => b.ball(0, 0, 0, [20, 30, 18], BACK, 2), true);
export const bubble = () => once('bubble', (b) => {
  b.ball(0, 0, 0, 1, 0xc9f4ee, 2);
  b.at(-0.36, 0.42, 0.84, {}, (q) => q.ball(0, 0, 0, [0.2, 0.26, 0.08], WHITE, 1));
}, true);
export const puff = () => once('puff', (b) => {
  for (const [x, y, z, r] of [[0, 0, 0, 1], [0.8, 0.25, 0.1, 0.66], [-0.78, 0.1, 0.2, 0.7], [0.2, 0.75, 0, 0.62], [-0.2, -0.6, 0.2, 0.6]]) b.ball(x, y, z, r, V.cream, 1);
}, true);
// What the hat was hiding.
export const sprout = () => once('sprout', (b) => {
  b.tube([[0, -4, 0], [1.5, 8, 0], [0, 17, 0]], 1.5, V.leafDeep, { n: 7, seg: 6 });
  for (const s of [-1, 1]) b.at(0.8, 7, 0, { ry: s * 1.4 }, (q) => q.petal([[0.5, 0, 0.8, V.leaf], [6, 3.4, 3, V.leafPale], [12, 1.5, 0.3, V.leafPale]], { thick: 0.5, rim: V.lime }));
  b.at(0, 17, 0, { rx: 0.5 }, (q) => {
    q.spin(8, (s, i) => s.petal([[1.5, 0, 1.6, V.terra], [6, 1, 3.6, i % 2 ? V.apricot : V.butter], [11, 1.6, 2.8, i % 2 ? V.apricot : V.butter], [14, 1, 0.4, V.cream]], { thick: 0.6, rim: V.cream, cup: 0.2 }));
    q.lathe([[3.4, 0.6, V.terra], [2.6, 2.6, V.butter], [0, 3.4, V.cream]], 12);
  });
});
