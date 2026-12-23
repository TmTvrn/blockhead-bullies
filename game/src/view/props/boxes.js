// Things that are there to be broken.
import { blue, gold, ink, ivory, red, valley } from '../../core/palette.js';
import { clamp01 } from '../../core/math.js';
import { bake, group, matte, put } from './kit.js';
import { idle } from './parts.js';
import { octagon } from './spring.js';

const { PI, sin, cos, min, max, round } = Math;

export function makeCrate() {
  const root = group(),
    box0 = group(root);
  put(
    box0,
    bake('crate', ({ box }) => {
      const [a, b] = valley.plank,
        s = 1.4,
        e = s / 2,
        y = e;
      box(valley.trunk, 0, y, 0, s - 0.14, s - 0.14, s - 0.14);
      for (let i = 0; i < 4; i++) {
        const o = (i - 1.5) * 0.31,
          c = i % 2 ? a : b;
        for (const f of [-1, 1]) {
          box(c, o, y, f * (e - 0.06), 0.28, s - 0.2, 0.06);
          box(c, f * (e - 0.06), y, o, 0.06, s - 0.2, 0.28);
        }
        box(c, o, s - 0.06, 0, 0.28, 0.06, s - 0.2);
      }
      // Red strapping, gold corners. Three bars per face, one of them a brace.
      for (const f of [-1, 1])
        for (const g of [-1, 1]) {
          box(red, f * (e - 0.09), y, g * (e - 0.09), 0.18, s, 0.18);
          box(red, 0, y + f * (e - 0.09), g * (e - 0.09), s, 0.18, 0.18);
          box(red, f * (e - 0.09), y + g * (e - 0.09), 0, 0.18, 0.18, s);
          for (const h of [-1, 1]) box(gold, f * (e - 0.1), y + h * (e - 0.1), g * (e - 0.1), 0.26, 0.26, 0.26);
        }
      for (const f of [-1, 1]) {
        box(red, 0, y, f * (e - 0.035), 1.3, 0.17, 0.07, 0, 0, PI / 4);
        box(red, f * (e - 0.035), y, 0, 0.07, 0.17, 1.3, PI / 4);
      }
      box(ink, 0, s - 0.022, 0, 0.42, 0.044, 0.42);
      box(gold, 0, s - 0.012, 0, 0.26, 0.05, 0.26);
    }),
    matte,
  );
  return {
    root,
    update(state = idle, t = 0) {
      const hit = clamp01(state.hit || 0);
      box0.rotation.set(0.1 * hit * sin(t * 38), 0, 0.14 * hit * sin(t * 46));
      box0.scale.set(1 + 0.1 * hit, 1 - 0.14 * hit, 1 + 0.1 * hit);
    },
  };
}

export function makeWall(w = 4, h = 3, d = 0.9) {
  const root = group();
  put(
    root,
    bake(`wall/${w}/${h}/${d}`, ({ box, poly }) => {
      const rows = max(2, round(h / 0.8)),
        rh = h / rows,
        cols = max(2, round(w / 1.3)),
        cw = w / cols;
      box(ink, 0, h / 2, 0, w - 0.06, h - 0.06, d - 0.08);
      for (let j = 0; j < rows; j++) {
        const shift = j % 2 ? 0.5 : 0;
        for (let i = 0; i < cols + (shift ? 1 : 0); i++) {
          const x0 = max(-w / 2, (i - shift) * cw - w / 2),
            x1 = min(w / 2, (i + 1 - shift) * cw - w / 2);
          box((i + j) % 2 ? blue : red, (x0 + x1) / 2, (j + 0.5) * rh, 0, x1 - x0 - 0.05, rh - 0.05, d);
          if (j === rows - 1) box((i + j) % 2 ? blue : red, (x0 + x1) / 2, h + 0.05, 0, (x1 - x0) * 0.5, 0.12, d * 0.5);
        }
      }
      // Cracks run in square steps from the plate to the edges, both sides.
      const crack = (pts, width, flip) => {
        for (let i = 0; i + 3 < pts.length; i += 2) {
          const [x0, y0, x1, y1] = pts.slice(i, i + 4),
            l = Math.hypot(x1 - x0, y1 - y0),
            s = flip ? -1 : 1;
          box(
            ink,
            (s * (x0 + x1)) / 2,
            h / 2 + (y0 + y1) / 2,
            s * (d / 2 + 0.004),
            l + width * 0.8,
            width * (1 - i * 0.05),
            0.03,
            0,
            0,
            s * Math.atan2(y1 - y0, x1 - x0),
          );
        }
      };
      const u = w / 2,
        v = h / 2,
        r = min(w, h) * 0.24;
      for (const flip of [false, true]) {
        crack([r * 0.8, r * 0.6, u * 0.5, v * 0.34, u * 0.55, v * 0.62, u * 0.86, v * 0.7, u * 0.92, v * 0.93], 0.13, flip);
        crack([-r * 0.8, r * 0.5, -u * 0.48, v * 0.58, -u * 0.66, v * 0.55, -u * 0.72, v * 0.92], 0.12, flip);
        crack([-r * 0.8, -r * 0.5, -u * 0.55, -v * 0.28, -u * 0.6, -v * 0.62, -u * 0.93, -v * 0.7], 0.13, flip);
        crack([r * 0.7, -r * 0.7, u * 0.42, -v * 0.62, u * 0.66, -v * 0.6, u * 0.74, -v * 0.92], 0.12, flip);
        crack([u * 0.55, v * 0.62, u * 0.42, v * 0.92], 0.08, flip);
        crack([-u * 0.55, -v * 0.28, -u * 0.9, -v * 0.12], 0.08, flip);
        const a = flip ? PI : 0,
          s = flip ? -1 : 1,
          z = d / 2;
        const paste = (color, pts, o, turn = 0) => poly(color, pts, s * (z + o - 0.03), 0.03, 0, h / 2, 0, a, turn);
        const sq = (e) => [-e, -e, e, -e, e, e, -e, e],
          oct = (e, x = 0, y = 0) =>
            Array.from({ length: 8 }, (_, i) => [x + e * cos((i * PI) / 4 + octagon), y + e * sin((i * PI) / 4 + octagon)]).flat();
        paste(ink, sq(r * 1.12), 0.02);
        paste(gold, sq(r), 0.035);
        paste(ink, oct(r * 0.6, -r * 0.08, -r * 0.16), 0.05);
        paste(ink, [r * 0.14, r * 0.26, r * 0.36, r * 0.04, r * 0.52, r * 0.2, r * 0.3, r * 0.42], 0.05);
        paste(ink, [r * 0.36, r * 0.36, r * 0.44, r * 0.28, r * 0.7, r * 0.56, r * 0.62, r * 0.64], 0.05);
        paste(
          red,
          [
            r * 0.52,
            r * 0.62,
            r * 0.62,
            r * 0.5,
            r * 0.6,
            r * 0.36,
            r * 0.74,
            r * 0.46,
            r * 0.9,
            r * 0.42,
            r * 0.82,
            r * 0.58,
            r * 0.92,
            r * 0.72,
            r * 0.76,
            r * 0.7,
            r * 0.66,
            r * 0.86,
            r * 0.64,
            r * 0.7,
          ],
          0.06,
        );
        paste(ivory, oct(r * 0.13, -r * 0.3, r * 0.06), 0.065);
      }
    }),
    matte,
  );
  return { root, update() {} };
}
