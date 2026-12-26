// Pictures of the things of parts 5, 6 and the way home. Owner: helper 4. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
// skins: { <skin>: (shape, solid, ctx) => parts around the solid's middle, y 0 = its top }. Tools: p56-kit.js.

import { brass, lathe } from '../../view/shapes/melted.js';

export const knob = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    g = ctx.moving(t.partId, [
      lathe(
        K,
        'brass',
        [
          [0, 0],
          [0.16, 0],
          [0.1, 0.2],
          [0.24, 0.34, 0.8],
          [0.27, 0.5, 1],
          [0.18, 0.62, 0.8],
          [0, 0.66],
        ],
        28,
      ),
      lathe(
        K,
        'violet',
        [
          [0, -0.12],
          [0.42, -0.12, 1],
          [0.42, 0, 1],
          [0.2, 0.06],
          [0, 0.06],
        ],
        28,
      ),
    ]);
  g.position.set(t.at.x, t.at.y, t.at.z);
  return {
    tick() {
      g.visible = !t.hold.off;
    },
  };
};
