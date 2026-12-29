// The hook on a chain at the wall of the tank: one swings on it. It leans the way he pulls it.
import * as T from 'three';
import { lathe } from '../../view/shapes/melted.js';
import { X, Z } from './places.js';

const { atan2, PI } = Math;
// How long its chain is, and one link of it.
const HIGH = 2.5;
const LINK = 0.27;

export const hook = (ctx, t) => {
  const { shape: K } = ctx;
  const id = t.partId;
  const { x, y, z } = t.at;
  const g = ctx.moving(id, hookOnChain(K));
  g.position.set(x, y, z);
  ctx.still(id, [bracket(K)], K.at(x, y, z, 0, atan2(x - X, z - Z), 0));
  const top = new T.Vector3(0, HIGH + 0.7, 0);
  const v = new T.Vector3();
  return {
    tick() {
      g.rotation.set(t.lean.z * 0.6, 0, -t.lean.x * 0.6);
      v.copy(top).applyEuler(g.rotation);
      g.position.set(x - v.x, y + top.y - v.y, z - v.z);
    },
  };
};

function hookOnChain(K) {
  const board = new K.Board();
  board.turned(
    [
      [0, 0.42],
      [0.14, 0.42],
      [0.2, 0.55, 1],
      [0.14, 0.72],
      [0, 0.74],
    ],
    18,
    {},
  );
  board.hose(
    [
      [0, 0.5, 0],
      [0, 0.22, 0],
      [0.26, 0.02, 0],
      [0.2, -0.3, 0],
      [-0.1, -0.36, 0],
      [-0.26, -0.14, 0],
    ],
    0.085,
    14,
    { steps: 22 },
  );
  const steel = board.take('steel');
  for (let i = 0; i < Math.round(HIGH / LINK); i++)
    board.hose(
      [
        [0, 0.78 + i * LINK, -0.06],
        [0.0, 0.94 + i * LINK, -0.06],
        [0, 1.02 + i * LINK, 0],
        [0, 0.94 + i * LINK, 0.06],
        [0, 0.78 + i * LINK, 0.06],
        [0, 0.7 + i * LINK, 0],
        [0, 0.78 + i * LINK, -0.06],
      ],
      0.035,
      7,
      { steps: 14, at: K.at(0, 0, 0, 0, i % 2 ? PI / 2 : 0, 0) },
    );
  return [
    steel,
    board.take('black'),
    lathe(
      K,
      'amber',
      [
        [0, -0.12],
        [0.1, -0.1],
        [0.14, 0],
        [0.1, 0.1],
        [0, 0.12],
      ],
      16,
      K.at(-0.02, -0.02, 0),
    ),
  ];
}

// The arm that reaches out of the glass and holds the chain.
function bracket(K) {
  const board = new K.Board();
  board.box(0, HIGH + 0.9, -2, 0.5, 0.5, 5.2, { bevel: 0.1 });
  board.turned(
    [
      [0, 0],
      [0.42, 0, 1],
      [0.42, 0.5, 1],
      [0, 0.5],
    ],
    24,
    { at: K.at(0, HIGH + 0.4, 0) },
  );
  board.hose(
    [
      [0, HIGH + 0.8, 0.2],
      [0, HIGH - 0.2, -2],
      [0, HIGH - 1.4, -3.7],
    ],
    0.14,
    12,
    {},
  );
  return board.take('violet');
}
