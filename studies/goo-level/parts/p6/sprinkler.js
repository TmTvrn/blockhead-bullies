// The arms of the sprinkler on the lid.

import { brass, spray } from '../../view/shapes/melted.js';
import { beamSkin } from './jet.js';

const { PI, sin, cos, max, min } = Math;

function elbows(ctx, t) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const id = t.partId;
  const list = t.arms.map(() => {
    b.hose(
      [
        [0, -0.6, 1.0],
        [0, 0.18, 1.02],
        [0, 0.42, 1.3],
        [0, 0.42, 1.95],
      ],
      0.17,
      14,
      { steps: 18 },
    );
    b.turned(
      [
        [0.16, 0],
        [0.3, 0, 0.8],
        [0.32, 0.12, 1],
        [0.32, 0.3, 1],
        [0.2, 0.34, 0.8],
      ],
      22,
      { at: K.at(0, 0.42, 1.75, PI / 2, 0, 0) },
    );
    const head = ctx.moving(id, [b.take('brass')]);
    const beam = ctx.moving(id, [beamSkin(K, 0.3)]);
    return { head, beam, up: 0 };
  });
  return list;
}

// The arms of the sprinkler: brass elbows that push up out of the dome, and a rope of slime as long as the machine says.
export const sprinkler = (ctx, t) => {
  brass(ctx);
  const S = spray(ctx);
  let n = 0;
  const list = elbows(ctx, t);
  return {
    tick(dt, time) {
      t.arms.forEach((o, i) => {
        const v = list[i];
        const go = o.k > 0 || o.warn > 0;
        v.up += ((go ? 1 : 0) - v.up) * min(1, dt * 5);
        v.head.visible = v.up > 0.02;
        v.head.position.set(t.at.x, t.at.y + 0.1 - 0.9 * (1 - v.up) + (o.warn ? 0.05 * sin(time * 50) : 0), t.at.z);
        v.head.rotation.y = o.a;
        const long = max(0, o.reach - 1.9) * o.k;
        v.beam.visible = o.k > 0.05 && long > 0.1;
        v.beam.position.set(t.at.x + sin(o.a) * 1.95, t.at.y + 0.62, t.at.z + cos(o.a) * 1.95);
        v.beam.rotation.y = o.a;
        const w = 1 + 0.06 * sin(time * 39 + i);
        v.beam.scale.set(w, w, max(0.01, long));
        if ((n += dt) < 0.05) return;
        if (o.warn > 0.2) {
          n = 0;
          S(t.at.x + sin(o.a) * 2.1, t.at.y + 0.5, t.at.z + cos(o.a) * 2.1, 1, {
            vx: sin(o.a) * 2,
            vz: cos(o.a) * 2,
            spread: 0.6,
            size: 0.12,
            life: 0.5,
          });
        } else if (v.beam.visible) {
          n = 0;
          S(t.at.x + sin(o.a) * o.reach, t.at.y + 0.3, t.at.z + cos(o.a) * o.reach, 2, {
            vx: sin(o.a) * 3,
            vz: cos(o.a) * 3,
            vy: 1.6,
            spread: 1.2,
            size: 0.14,
            life: 0.6,
          });
        }
      });
    },
  };
};
