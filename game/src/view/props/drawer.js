import * as T from 'three';
import { valley } from '../../core/palette.js';
import { ease } from '../../core/math.js';
import { bake, gloss, group, ivoryShade, matte, put, roundRect, turned } from './kit.js';
import { idle, pinkBall } from './parts.js';

const { PI, sin, max, round } = Math,
  half = PI / 2;

export function makeDrawer(w = 3, h = 1.2, d = 2.4) {
  const root = group();
  put(
    root,
    bake(`drawer/${w}/${h}/${d}`, ({ add, box }) => {
      const [a, b] = valley.plank,
        lip = 0.14;
      // Boards on the walkable top line up with nothing on purpose: it is furniture.
      const boards = max(2, round(d / 0.62)),
        step = (d - lip) / boards;
      for (let i = 0; i < boards; i++) box(i % 2 ? a : b, 0, h / 2 - 0.05, -lip - step * (i + 0.5), w - 0.1, 0.1, step - 0.03);
      box(valley.clayBand, 0, -0.06, -d / 2 - lip / 2, w - 0.16, h - 0.12, d - lip);
      for (const s of [-1, 1]) box(valley.wood, s * (w / 2 - 0.06), -0.04, -d / 2, 0.08, h - 0.16, d - 0.1);
      const slab = (color, sw, sh, r, z, depth) =>
        add(
          new T.ExtrudeGeometry(roundRect(sw, sh, r), { depth, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 5 }),
          color,
          0,
          0,
          z,
        );
      slab(valley.wood, w - 0.06, h - 0.06, 0.12, -lip, lip - 0.03);
      slab(valley.clayDeep, w - 0.42, h - 0.36, 0.12, -0.03, 0.02);
      slab(a, w - 0.52, h - 0.46, 0.09, -0.02, 0.025);
    }),
    matte,
  );
  const collar = put(
    root,
    bake('drawer/collar', ({ turn }) =>
      turn([
        [0.27, 0],
        [0.28, 0.05],
        [0.24, 0.09, ivoryShade],
        [0.13, 0.11],
        [0.11, 0.18],
        [0.2, 0.21],
        [0, 0.24],
      ]),
    ),
    turned,
    0,
    0,
    0.03,
  );
  collar.rotation.x = half;
  const knob = put(root, pinkBall(), gloss, 0, 0, 0.42);
  return {
    root,
    update(state = idle, t = 0) {
      // It breathes until it has been used, then it is just a step.
      const shut = 1 - ease(state.out || 0);
      knob.scale.setScalar(1.06 + 0.07 * shut * sin(t * 3.2 + root.position.x));
    },
  };
}
