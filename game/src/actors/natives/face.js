// The faces of a Hum. Two eyes, a mouth, sometimes cheeks, always readable from
// across an island.
import { bake, shelf } from './bake.js';
import { BREEDS } from './breeds.js';
import { INK, painter } from './skin.js';

const { PI, sin, cos } = Math;
const WHITE = 0xffffff;
const BLUSH = 0xff9c74;
const THROAT = 0x7d2f25;
const TONGUE = 0xff9270;
const TEAR = 0x9fe9ff;
// Where the eyes are, in half sizes of the body.
const EX = 0.31;
const EY = 0.24;
const both = (fn) => [-1, 1].forEach(fn);

// The painter's tools plus what most faces share. The eyes look towards gx, gy.
function kit(breed, b, gx, gy, blink) {
  const tools = painter(BREEDS[breed], b);
  const { patch, stroke, arc } = tools;
  return {
    ...tools, gx, gy, tri: (...corners) => b.tri(...corners),
    zig(n, wide, y, tall, t) {
      stroke(Array.from({ length: n }, (_, i) => [-wide + 2 * wide * i / (n - 1), y + tall * (i % 2 ? 1 : -1)]), t);
    },
    eye(x, y, rx, ry) {
      if (blink) {
        arc(x, y, rx, 0.04, PI, 2 * PI, 0.03, 4);
        return;
      }
      patch(x + gx, y + gy, rx, ry, INK, 1.052, 12);
      patch(x + gx + rx * 0.28, y + gy + ry * 0.42, rx * 0.38, ry * 0.32, WHITE, 1.068, 7);
      patch(x + gx - rx * 0.32, y + gy - ry * 0.42, rx * 0.18, ry * 0.16, WHITE, 1.068, 5);
    },
    cheeks(x = 0.54, y = -0.03) {
      for (const s of [-1, 1]) patch(s * x, y, 0.115, 0.085, BLUSH, 1.048, 7);
    },
    mouth(r, y, ry = r) {
      patch(0, y, r, ry, INK, 1.052, 10);
      patch(0, y, r * 0.6, ry * 0.6, THROAT, 1.064, 8);
    },
  };
}

const dozing = ({ arc, cheeks }) => {
  both((s) => arc(s * EX, EY + 0.05, 0.13, 0.13, PI * 1.08, PI * 1.92, 0.036));
  cheeks();
};
const unhappy = ({ eye, stroke, patch, zig, cheeks }, tears) => {
  both((s) => {
    eye(s * EX, EY - 0.03, 0.145, 0.205);
    stroke([[s * (EX - 0.17), EY + 0.35], [s * (EX + 0.15), EY + 0.21]], 0.034);
    if (tears) patch(s * (EX + 0.05), EY - 0.36, 0.055, 0.1, TEAR, 1.072, 7);
  });
  zig(7, 0.13, -0.14, 0.032, 0.026);
  cheeks(0.56, 0);
};
// Eyes shut tight, `far` open towards the ears.
const squeezed = ({ stroke }, far) => both((s) => stroke([[s * (EX + 0.1), EY + far], [s * (EX - 0.11), EY + 0.01], [s * (EX + 0.1), EY - far]], 0.036));

const FACES = {
  hum(k) {
    dozing(k);
    k.mouth(0.095, -0.09);
  },
  asleep(k) {
    dozing(k);
    k.arc(0, -0.05, 0.06, 0.05, PI * 1.1, PI * 1.9, 0.026, 4);
  },
  curious({ eye, cheeks, mouth }) {
    eye(-EX, EY, 0.13, 0.2);
    eye(EX, EY + 0.03, 0.165, 0.245);
    cheeks();
    mouth(0.06, -0.09);
  },
  startled({ patch, mouth, gx, gy }) {
    both((s) => {
      const x = s * (EX + 0.02);
      patch(x, EY + 0.05, 0.2, 0.28, INK, 1.050, 12);
      patch(x, EY + 0.05, 0.162, 0.235, WHITE, 1.062, 12);
      patch(x + gx * 0.8, EY + 0.05 + gy * 1.4, 0.066, 0.095, INK, 1.076, 8);
    });
    mouth(0.115, -0.2, 0.15);
  },
  whimper: (k) => unhappy(k, true),
  sad: (k) => unhappy(k, false),
  cower(k) {
    squeezed(k, 0.1);
    k.zig(5, 0.09, -0.1, 0.028, 0.024);
  },
  toss(k) {
    squeezed(k, 0.14);
    k.mouth(0.14, -0.16, 0.18);
    k.patch(0, -0.25, 0.08, 0.06, TONGUE, 1.072, 7);
  },
  strain(k) {
    squeezed(k, 0.14);
    k.zig(5, 0.16, -0.12, 0.03, 0.03);
    k.cheeks(0.5, -0.06);
  },
  smug({ stroke, patch, cheeks, gx }) {
    both((s) => {
      stroke([[s * (EX - 0.15), EY + 0.06], [s * (EX + 0.15), EY + 0.1]], 0.036);
      patch(s * EX + gx + 0.04, EY - 0.02, 0.07, 0.07, INK, 1.052, 8);
    });
    stroke([[-0.08, -0.12], [0.04, -0.14], [0.17, -0.05]], 0.03);
    cheeks();
  },
  joy({ arc, cheeks, on, tri, patch }) {
    both((s) => arc(s * EX, EY - 0.03, 0.135, 0.17, PI * 0.06, PI * 0.94, 0.04));
    cheeks(0.54, 0.02);
    const edge = (a) => on(0.19 * cos(a), 0.27 * sin(a), 1.054);
    for (let i = 0; i < 8; i++) tri(on(0, 0, 1.054), edge(PI + i * PI / 8), edge(PI + (i + 1) * PI / 8), INK);
    patch(0, -0.16, 0.09, 0.06, TONGUE, 1.066, 7);
  },
};

const keep = shelf();
// `look` moves the eyes, -1 to 1 each way.
export const face = (breed, mood, lookX, lookY, blink) => keep(`${breed}/${mood}/${lookX}/${lookY}/${blink}`, () => bake((b) => {
  FACES[mood](kit(breed, b, lookX * 0.07, lookY * 0.06, blink));
}));
