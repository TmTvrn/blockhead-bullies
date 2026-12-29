// A dial to slap. It does nothing at all.

import { split, turn } from '../../view/shapes/instanced.js';

const { sin } = Math;

export const dial = (ctx, t) => {
  const n = split(ctx, t.partId, 'gauge', [t.at.x, t.at.y, t.at.z], t.yaw, 1.15);
  return {
    tick(dt, time) {
      if (n.needle) turn(n.needle, -t.a * 1.5 + 0.05 * sin(time * 13));
    },
  };
};
