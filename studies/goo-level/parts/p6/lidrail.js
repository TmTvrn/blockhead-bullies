// The railing round the lid, open where one comes up.

import { brass, smooth, tube } from '../../view/shapes/melted.js';

const { PI, cos, sin } = Math;

// The railing round the lid, open where one comes up: two brass rails on violet posts. Drops into the lid when the valve is off.
export const lidrail = (ctx, t) => {
  brass(ctx);
  const { shape: K, L } = ctx;
  const id = t.partId;
  const b = new K.Board();
  const p = (d, y) => [t.r * sin((d * PI) / 180), y, t.r * cos((d * PI) / 180)];
  const line = (y) => Array.from({ length: 55 }, (_, i) => p(t.from + ((t.to - t.from) * i) / 54, y));
  const out = [tube(K, 'brass', line(1.38), 0.09, 9), tube(K, 'brass', line(0.72), 0.05, 7)];
  for (let i = 0; i < 28; i++) {
    const [x, , z] = p(t.from + ((t.to - t.from) * i) / 27, 0);
    b.turned(
      [
        [0, 0],
        [0.2, 0, 0.6],
        [0.2, 0.08, 1],
        [0.08, 0.16],
        [0.08, 1.3],
        [0.15, 1.36, 1],
        [0.15, 1.48, 1],
        [0, 1.54],
      ],
      14,
      { at: K.at(x, 0, z) },
    );
  }
  out.push(b.take('violet'));
  const g = ctx.moving(id, out);
  return {
    tick() {
      const u = L.flags.drained ? smooth((L.time - L.flags.drainedAt) * 1.6) : 0;
      g.visible = u < 1;
      g.position.set(t.at.x, t.at.y - 1.9 * u, t.at.z);
    },
  };
};
