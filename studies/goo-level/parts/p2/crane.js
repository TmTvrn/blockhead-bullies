// The hook over the last gap hangs from an arm of its own: over it runs the chute.
import * as T from 'three';
import { brass, smooth } from '../../view/shapes/lacquer.js';

const { PI } = Math;
const ROPE = 0.95; // from the hook up to the wheel it hangs from

// Mast, two brass rails out to the hook with braces, sleepers between them, a weight behind, the wheel. Along +z from the foot of the mast.
function buildArm(ctx, id, foot, high, long) {
  const K = ctx.shape;
  const violetBoard = new K.Board();
  const brassBoard = new K.Board();
  violetBoard.turned(
    [
      [0.8, 0],
      [0.84, 0.06, 1],
      [0.84, 0.26, 1],
      [0.5, 0.42],
      [0.34, 1],
      [0.3, high - 0.7],
      [0.5, high - 0.4, 1],
      [0.5, high + 0.2, 1],
      [0.3, high + 0.4],
      [0, high + 0.45],
    ],
    28,
    {},
  );
  for (const side of [-1, 1]) {
    brassBoard.hose(
      [
        [side * 0.2, high - 0.05, -1.4],
        [side * 0.2, high - 0.05, long + 0.35],
      ],
      0.075,
      10,
      {},
    );
    brassBoard.hose(
      [
        [side * 0.2, high - 1.5, 0.3],
        [side * 0.2, high - 0.1, 2.6],
      ],
      0.06,
      8,
      {},
    );
  }
  for (let i = 0; i < long; i += 0.9) violetBoard.box(0, high - 0.05, i, 0.46, 0.09, 0.09, { bevel: 0.02 });
  violetBoard.box(0, high - 0.15, -1.3, 0.8, 0.8, 0.8, { bevel: 0.1 });
  violetBoard.turned(
    [
      [0, -0.13],
      [0.3, -0.12, 1],
      [0.24, 0],
      [0.3, 0.12, 1],
      [0, 0.13],
    ],
    24,
    { at: K.at(0, high - 0.05, long, 0, 0, PI / 2) },
  );
  ctx.still(id, [violetBoard.take('violet'), brassBoard.take('brass')], foot);
}

const hookParts = (K) => {
  const brassBoard = new K.Board();
  const steelBoard = new K.Board();
  brassBoard.hose(
    smooth(
      [
        [0, 0.95, 0],
        [0, 0.34, 0],
      ],
      0.3,
    ),
    0.035,
    8,
    {},
  );
  brassBoard.turned(
    [
      [0, 0.2],
      [0.16, 0.22, 1],
      [0.18, 0.36],
      [0.08, 0.44, 1],
      [0, 0.45],
    ],
    20,
    {},
  );
  steelBoard.hose(
    smooth(
      [
        [0, 0.24, 0],
        [0, 0.08, 0],
        [0.26, -0.06, 0],
        [0.24, -0.34, 0],
        [-0.02, -0.44, 0],
        [-0.26, -0.26, 0],
        [-0.24, -0.08, 0],
      ],
      0.08,
    ),
    0.085,
    12,
    {},
  );
  return [brassBoard.take('brass'), steelBoard.take('steel')];
};

// thing.mast: [x, y, z] of its foot.
export const crane = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape;
  const [footX, footY, footZ] = t.mast;
  const { x, y, z } = t.at;
  const yaw = Math.atan2(x - footX, z - footZ);
  const foot = K.at(footX, footY, footZ, 0, yaw, 0);
  buildArm(ctx, t.partId, foot, y + ROPE - footY, Math.hypot(x - footX, z - footZ));
  const hook = ctx.moving(t.partId, hookParts(K));
  const swung = new T.Vector3();
  hook.rotation.y = yaw;
  return {
    tick() {
      hook.rotation.set(t.lean.z * 0.6, yaw, -t.lean.x * 0.6, 'YXZ');
      swung.set(0, ROPE, 0).applyEuler(hook.rotation);
      hook.position.set(x - swung.x, y + ROPE - swung.y, z - swung.z);
    },
  };
};
