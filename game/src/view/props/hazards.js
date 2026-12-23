// What swings, saws and flies on their building sites.
import { blue, gold, ink, ivory, red } from '../../core/palette.js';
import { bake, group, matte, put } from './kit.js';
import { flash, idle } from './parts.js';

const { PI, sin, cos, round, abs } = Math,
  half = PI / 2;

export function makeMallet(len = 3, arms = 2) {
  const root = group();
  put(
    root,
    bake('mallet/post', ({ box }) => {
      box(ink, 0, 0.05, 0, 1.1, 0.1, 1.1);
      box(blue, 0, 0.17, 0, 0.86, 0.14, 0.86);
      box(gold, 0, 0.27, 0, 0.62, 0.08, 0.62);
      box(ink, 0, 0.45, 0, 0.4, 0.3, 0.4);
    }),
    matte,
  );
  const head = group(root, 0, 0.9, 0);
  put(
    head,
    bake(`mallet/${len}/${arms}`, ({ box }) => {
      box(red, 0, 0, 0, 0.66, 0.5, 0.66);
      box(gold, 0, 0.32, 0, 0.5, 0.16, 0.5);
      box(ink, 0, 0.43, 0, 0.26, 0.08, 0.26);
      for (let i = 0; i < arms; i++) {
        const a = (i * 2 * PI) / arms,
          s = sin(a),
          c = cos(a),
          b = (color, x, y, z, w, h, d) => box(color, x * c + z * s, y, z * c - x * s, w, h, d, 0, a);
        b(blue, 0, 0, len * 0.5, 0.26, 0.26, len);
        b(ink, 0, 0, 0.42, 0.36, 0.36, 0.14);
        b(ink, 0, 0, len - 0.5, 0.36, 0.36, 0.14);
        b(red, 0, 0, len, 0.98, 0.78, 0.74);
        for (const e of [-1, 1]) {
          b(gold, 0.52 * e, 0, len, 0.09, 0.84, 0.8);
          b(ink, 0.64 * e, 0, len, 0.17, 0.72, 0.68);
        }
        b(ink, 0, 0.4, len, 0.3, 0.03, 0.3);
      }
    }),
    matte,
  );
  return {
    root,
    update(state = idle) {
      head.rotation.y = state.angle || 0;
    },
  };
}

export function makeSawRail(len = 6) {
  const root = group();
  const m = put(
    root,
    bake(`rail/${len}`, ({ box }) => {
      const w = len + 1.3;
      box(ink, 0, 0.02, 0, w, 0.04, 0.62);
      for (const s of [-1, 1]) {
        box(gold, 0, 0.035, 0.25 * s, w - 0.12, 0.05, 0.08);
        box(red, s * (w / 2 - 0.13), 0.09, 0, 0.26, 0.18, 0.62);
        box(ink, s * (w / 2 - 0.13), 0.185, 0, 0.12, 0.02, 0.34);
      }
      const n = round(len / 0.8);
      for (let i = 0; i <= n; i++) box(blue, (i / n - 0.5) * len, 0.044, 0, 0.09, 0.012, 0.3);
    }),
    matte,
  );
  m.castShadow = false;
  return { root, update() {} };
}
export function makeRailSaw() {
  const root = group(),
    car = group(root),
    axle = group(car, 0, 0.3, 0);
  put(
    car,
    bake('saw/car', ({ box }) => {
      box(blue, 0, 0.17, 0.31, 0.72, 0.24, 0.16);
      box(blue, 0, 0.17, -0.31, 0.72, 0.24, 0.16);
      box(ink, 0, 0.3, 0.31, 0.3, 0.3, 0.2);
      box(ink, 0, 0.3, -0.31, 0.3, 0.3, 0.2);
    }),
    matte,
  );
  put(
    axle,
    bake('saw/blade', ({ poly, drum }) => {
      const rim = [],
        n = 12;
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * PI) / n;
        rim.push(0.74 * cos(a), 0.74 * sin(a), 0.98 * cos(a + 0.1), 0.98 * sin(a + 0.1));
      }
      poly(gold, rim, -0.085, 0.17);
      drum(ink, 0, 0, 0, 0.6, 0.6, 0.2, 12, half);
      drum(gold, 0, 0, 0, 0.46, 0.46, 0.22, 12, half);
      drum(red, 0, 0, 0, 0.27, 0.27, 0.5, 4, half);
      drum(ink, 0, 0, 0, 0.11, 0.11, 0.86, 4, half);
    }),
    matte,
  );
  return {
    root,
    update(state = idle) {
      car.position.x = state.x || 0;
      axle.rotation.z = -(state.spin || 0);
    },
  };
}

export function makeRocket() {
  const root = group(),
    body = group(root);
  put(
    body,
    bake('rocket', ({ box, drum }) => {
      drum(red, 0, 0, 0.02, 0.23, 0.23, 0.5, 8, half);
      drum(gold, 0, 0, 0.3, 0.24, 0.24, 0.08, 8, half);
      drum(ink, 0, 0, 0.44, 0.21, 0.06, 0.2, 8, half);
      drum(ink, 0, 0, -0.27, 0.24, 0.24, 0.08, 8, half);
      drum(blue, 0, 0, -0.35, 0.2, 0.13, 0.1, 8, half);
      for (let i = 0; i < 4; i++) {
        const a = i * half + PI / 4,
          s = sin(a),
          c = cos(a);
        box(gold, 0.26 * s, 0.26 * c, -0.22, 0.055, 0.26, 0.3, 0, 0, -a);
        box(ink, 0.4 * s, 0.4 * c, -0.24, 0.07, 0.06, 0.34, 0, 0, -a);
      }
      // One angry square eye per side reads as a face while it homes in.
      for (const s of [-1, 1]) box(ivory, 0.095 * s, 0.215, 0.1, 0.15, 0.05, 0.17);
      for (const s of [-1, 1]) box(ink, 0.07 * s, 0.235, 0.13, 0.075, 0.03, 0.09);
    }),
    matte,
  );
  const jet = put(
    body,
    bake('rocket/jet', ({ box }) => {
      box(gold, 0, 0, -0.14, 0.2, 0.2, 0.28);
      box(red, 0, 0, -0.3, 0.12, 0.12, 0.2);
    }),
    flash,
    0,
    0,
    -0.4,
  );
  jet.castShadow = jet.receiveShadow = false;
  return {
    root,
    update(state = idle, t = 0) {
      body.rotation.z = state.spin ?? t * 4;
      const f = 0.8 + 0.35 * abs(sin(t * 31));
      jet.scale.set(1.15 - 0.2 * f, 1.15 - 0.2 * f, f);
    },
  };
}
