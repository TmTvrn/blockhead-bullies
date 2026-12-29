// A fat roll of sponge round the far side of an island, strapped down with brass.
import * as T from 'three';
import { brass } from '../../view/shapes/lacquer.js';

const { PI, cos, sin, max } = Math;

// A piece of a ring, a little flat, its lower side on the deck.
const rollShape = (radius, from, to) => {
  const roll = new T.TorusGeometry(radius, 0.34, 12, 72, to - from);
  roll.rotateX(PI / 2);
  roll.deleteAttribute('uv');
  roll.rotateY(to - PI / 2);
  const spots = roll.attributes.position;
  for (let i = 0; i < spots.count; i++) spots.setY(i, spots.getY(i) * 0.92 + 0.27);
  roll.computeVertexNormals();
  roll.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(roll.attributes.position.count).fill(1), 1));
  return roll;
};

// thing.r: its radius, from, to: angles, 0 = +z.
export const bumper = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape;
  const { x, y, z } = t.at;
  const arc = t.to - t.from;
  const straps = max(1, Math.round(arc * 2.1));
  const brassBoard = new K.Board();
  const onRing = (a) => K.at(x + t.r * sin(a), y + 0.27, z + t.r * cos(a), 0, a + PI / 2, 0);
  for (let i = 0; i <= straps; i++) {
    const at = onRing(t.from + (arc * i) / straps).multiply(K.at(0, 0, 0, PI / 2, 0, 0));
    const half = i % straps ? 0.09 : 0.2;
    brassBoard.turned(
      [
        [0.3, -half],
        [0.37, -half * 0.8, 1],
        [0.37, half * 0.8, 1],
        [0.3, half],
      ],
      20,
      { at },
    );
    if (!(i % straps))
      brassBoard.turned(
        [
          [0, -0.22],
          [0.36, -0.2, 1],
          [0.36, 0.2, 1],
          [0, 0.22],
        ],
        20,
        { at },
      );
  }
  ctx.still(t.partId, [{ kind: 'foam', name: 'foam', geometry: rollShape(t.r, t.from, t.to) }], K.at(x, y, z));
  ctx.still(t.partId, [brassBoard.take('brass')]);
};
