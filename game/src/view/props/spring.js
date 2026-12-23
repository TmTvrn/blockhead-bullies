import * as T from 'three';
import { blue, gold, ink, red } from '../../core/palette.js';
import { ease } from '../../core/math.js';
import { bake, group, matte, put } from './kit.js';
import { idle, ring } from './parts.js';

const { PI, sin, cos, max } = Math,
  half = PI / 2;

export const octagon = PI / 8;
export function makeSpring() {
  const root = group();
  put(
    root,
    bake('spring/base', ({ drum, box }) => {
      drum(ink, 0, 0.03, 0, 0.72, 0.72, 0.06, 8, 0, octagon);
      drum(ink, 0, 0.09, 0, 0.62, 0.56, 0.07, 8, 0, octagon);
      for (let i = 0; i < 4; i++)
        box(gold, 0.6 * cos(i * half + PI / 4), 0.08, 0.6 * sin(i * half + PI / 4), 0.13, 0.05, 0.13, 0, -i * half - PI / 4);
    }),
    matte,
  );
  const coil = put(
    root,
    bake('spring/coil', ({ add }) => {
      const pts = [];
      for (let i = 0; i <= 42; i++) {
        const a = (i * 2.75 * 2 * PI) / 42;
        pts.push(new T.Vector3(0.43 * cos(a), i / 42, 0.43 * sin(a)));
      }
      const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 44, 0.075, 5, false);
      // The coil is scaled in y, so keep its wire thin that way at rest.
      add(g, blue, 0, 0, 0, 0, 0, 0, true);
    }),
    matte,
    0,
    0.12,
  );
  const cushion = put(
    root,
    bake('spring/cushion', ({ drum, poly }) => {
      drum(ink, 0, -0.185, 0, 0.66, 0.72, 0.05, 8, 0, octagon);
      drum(red, 0, -0.12, 0, 0.78, 0.866, 0.1, 8, 0, octagon);
      drum(red, 0, -0.045, 0, 0.866, 0.8, 0.05, 8, 0, octagon);
      drum(ink, 0, -0.02, 0, 0.8, 0.79, 0.02, 8, 0, octagon);
      drum(red, 0, -0.01, 0, 0.735, 0.725, 0.02, 8, 0, octagon);
      for (const z of [-0.34, 0.02, 0.38])
        poly(
          ink,
          [-0.42, 0.0, 0, -0.27, 0.42, 0.0, 0.42, 0.17, 0, -0.1, -0.42, 0.17].map((v, i) => (i % 2 ? -v : v)),
          z - 0.02,
          0,
          0,
          0.004,
          -half,
        );
      // Little gold teeth on the skirt show the squash from low angles.
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4;
        poly(gold, [-0.13, -0.035, 0.13, -0.035, 0, 0.045], 0.79 * cos(a), 0, 0.79 * sin(a), -0.115, 0, a);
      }
    }),
    matte,
  );
  return {
    root,
    update(state = idle) {
      const y = 0.55 - 0.33 * ease(state.press || 0) + (1 - (state.press || 0)) * 0.42 * ring(state.age ?? Infinity, 6.5, 24);
      const top = max(0.2, y),
        tall = max(0.03, top - 0.33);
      coil.scale.set(1 + 0.16 * (0.22 - tall), tall, 1 + 0.16 * (0.22 - tall));
      cushion.position.y = top;
      const squash = 1 - 0.32 * ease(state.press || 0);
      cushion.scale.set(1 + 0.1 * (1 - squash), squash, 1 + 0.1 * (1 - squash));
    },
  };
}
