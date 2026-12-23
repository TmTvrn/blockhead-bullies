// Signs without a word on them.
import * as T from 'three';
import { valley, ivory, ink, pink, pinkDeep, red, blue } from '../../core/palette.js';
import { EMBLEM } from '../../print/emblem.js';
import { bake, group, put, roundRect } from './kit.js';
import { flash } from './parts.js';

const { PI, sin, cos } = Math,
  half = PI / 2;

// Cut-paper pictograms. The same little Pip and fists on every sign.
function pictures({ add }, z0 = 0) {
  let z = z0;
  const layer = () => {
    z += 0.004;
    return z;
  };
  const shape = (color, s, x, y, turn = 0, flat = layer()) => add(new T.ShapeGeometry(s, 8), color, x, y, flat, 0, 0, turn);
  function dot(color, x, y, rx, ry = rx, turn = 0) {
    const s = new T.Shape();
    s.absellipse(0, 0, rx, ry, 0, 2 * PI);
    shape(color, s, x, y, turn);
  }
  function poly(color, pts, x = 0, y = 0, turn = 0) {
    const s = new T.Shape();
    for (let i = 0; i < pts.length; i += 2) s[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]);
    shape(color, s, x, y, turn);
  }
  const bar = (color, x, y, w, h, turn = 0, r = Math.min(w, h) * 0.49) => shape(color, roundRect(w, h, r), x, y, turn);
  // Pip: the mark he leaves everywhere, on two boots.
  function pip(x, y, s = 1) {
    for (const e of [-1, 1]) bar(ink, x + 0.085 * e * s, y - 0.27 * s, 0.13 * s, 0.1 * s);
    const k = 0.215 * s;
    for (const { color, points } of EMBLEM)
      poly(
        color,
        points.flat().map((v) => v * k),
        x,
        y + 0.07 * s,
      );
  }
  function mitt(x, y, s = 1, turn = 0, flip = 1) {
    const co = cos(turn),
      si = sin(turn),
      at = (u, v) => [x + (u * co - v * si) * s, y + (u * si + v * co) * s];
    for (const [paint, pad] of [
      [ink, 0.032],
      [pink, 0],
    ]) {
      dot(paint, ...at(-0.11 * flip, -0.01), 0.052 * s + pad * s, 0.075 * s + pad * s, turn + 0.75 * flip);
      dot(paint, ...at(0, 0), 0.115 * s + pad * s, 0.13 * s + pad * s, turn);
    }
    bar(ivory, ...at(0, -0.115), 0.17 * s, 0.06 * s, turn);
  }
  // A block arrow. Points up at turn 0.
  function arrow(x, y, s = 1, turn = 0, color = pinkDeep) {
    poly(
      color,
      [
        -0.055 * s,
        -0.17 * s,
        0.055 * s,
        -0.17 * s,
        0.055 * s,
        0.01 * s,
        0.145 * s,
        0.01 * s,
        0,
        0.18 * s,
        -0.145 * s,
        0.01 * s,
        -0.055 * s,
        0.01 * s,
      ],
      x,
      y,
      turn,
    );
  }
  const block = (x, y, s, color = red, turn = 0) => {
    bar(ink, x, y, s + 0.05, s + 0.05, turn, 0.004);
    bar(color, x, y, s, s, turn, 0.004);
  };
  return { dot, poly, bar, pip, mitt, arrow, block };
}

const signs = {
  jump({ pip, arrow, bar, dot }) {
    bar(ink, 0, -0.42, 0.92, 0.05);
    pip(-0.16, 0.1, 0.98);
    arrow(0.33, 0.02, 1.35);
    for (const x of [-0.32, -0.16, 0]) dot(pinkDeep, x, -0.33, 0.022);
  },
  handup({ pip, arrow, mitt }) {
    pip(0, 0.16, 0.88);
    mitt(-0.17, -0.28, 0.95, 0, 1);
    mitt(0.17, -0.28, 0.95, 0, -1);
    arrow(-0.46, 0.04, 1.05);
    arrow(0.46, 0.04, 1.05);
  },
  punch({ pip, mitt, bar, block }) {
    pip(-0.42, -0.04, 0.95);
    mitt(0.12, -0.04, 1.15, -1.5708);
    for (const [y, w] of [
      [0.1, 0.14],
      [-0.04, 0.2],
      [-0.18, 0.14],
    ])
      bar(pinkDeep, -0.14, y, w, 0.032);
    block(0.5, -0.04, 0.24, red, 0.24);
    for (const [x, y, t] of [
      [0.28, 0.24, 0.8],
      [0.3, -0.32, -0.8],
    ])
      bar(ink, x, y, 0.11, 0.034, t);
  },
  grab({ pip, mitt, bar, dot }) {
    pip(-0.42, -0.04, 0.95);
    bar(pinkDeep, -0.06, -0.02, 0.5, 0.036);
    dot(ink, 0.4, -0.02, 0.205);
    dot(pink, 0.4, -0.02, 0.17);
    dot(ivory, 0.45, 0.05, 0.04);
    mitt(0.2, -0.02, 1.05, -1.5708);
  },
  clap({ mitt, bar, block }) {
    block(0, -0.04, 0.26, blue, 0.2);
    mitt(-0.33, -0.04, 1.35, -1.5708 + 0.2, -1);
    mitt(0.33, -0.04, 1.35, 1.5708 - 0.2, 1);
    for (const [x, y, t] of [
      [-0.16, 0.33, 2],
      [0, 0.39, 1.5708],
      [0.16, 0.33, 1.14],
    ])
      bar(ink, x, y, 0.13, 0.036, t);
  },
  sling({ pip, poly, dot, bar, arrow }) {
    for (const s of [-1, 1]) {
      bar(ink, 0.44 * s, -0.1, 0.07, 0.62);
      dot(ink, 0.44 * s, 0.2, 0.095);
      dot(pink, 0.44 * s, 0.2, 0.066);
    }
    for (const s of [-1, 1]) poly(pinkDeep, [0.44 * s, 0.23, 0.44 * s, 0.17, 0.02 * s, -0.4, -0.02 * s, -0.34]);
    pip(0, -0.14, 0.72);
    arrow(0, 0.31, 0.95);
  },
  bounce({ pip, poly, bar, arrow }) {
    pip(-0.08, 0.22, 0.78);
    arrow(0.38, 0.16, 1.35);
    bar(ink, -0.08, -0.43, 0.6, 0.05, 0, 0.004);
    for (const [y, t] of [
      [-0.37, 0.2],
      [-0.32, -0.2],
      [-0.27, 0.2],
    ])
      bar(blue, -0.08, y, 0.36, 0.045, t);
    poly(ink, [-0.42, -0.23, 0.26, -0.23, 0.2, -0.13, -0.36, -0.13]);
    poly(red, [-0.39, -0.22, 0.23, -0.22, 0.18, -0.14, -0.34, -0.14]);
  },
};
export function makeSign(kind = 'jump') {
  const root = group();
  put(
    root,
    bake('sign/post', ({ turn }) =>
      turn(
        [
          [0, 0],
          [0.24, 0],
          [0.26, 0.06],
          [0.2, 0.13, valley.trunk],
          [0.1, 0.17],
          [0.12, 0.4],
          [0.085, 0.8],
          [0.085, 1.25],
          [0, 1.25],
        ].map(([r, y, c]) => [r, y, c || valley.wood]),
        0,
        0,
        0,
        14,
      ),
    ),
  );
  // Lean the plate back to meet a lens that looks down at it.
  const board = group(root, 0, 1.13, 0.2);
  board.rotation.x = -0.42;
  put(
    board,
    bake('sign/board', ({ add, ball, hoop }) => {
      ball(valley.wood, 0, 0.72, 0, 0.13, 1, 14);
      hoop(pink, 0, 0.63, 0, 0.09, 0.035, half);
      const slab = (color, w, h, r, z, depth) =>
        add(
          new T.ExtrudeGeometry(roundRect(w, h, r), { depth, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 6 }),
          color,
          0,
          0,
          z,
        );
      slab(valley.wood, 1.62, 1.2, 0.22, -0.06, 0.07);
      slab(valley.trunk, 1.46, 1.04, 0.17, 0.0, 0.022);
      slab(ivory, 1.4, 0.98, 0.15, 0.02, 0.02);
    }),
  );
  const card = put(
    board,
    bake('sign/' + kind, (kit) => (signs[kind] || signs.jump)(pictures(kit, 0.068))),
    flash,
  );
  card.castShadow = card.receiveShadow = false;
  return { root, update() {} };
}
