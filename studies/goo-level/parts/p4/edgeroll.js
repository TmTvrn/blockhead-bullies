// The roll of sponge that swells up along the edge of the thrower's deck.

import { TAU } from '../../view/shapes/instanced.js';
import { brass } from '../../view/shapes/melted.js';

const { min, abs, max, cos, sin, PI } = Math;

// The foam. Its faces may come out inside out: then they are turned.
function swellingFoam(ctx, t) {
  const K = ctx.shape;
  const h = t.w / 2;
  const foam = K.skin(
    'foam',
    'roll',
    (u, v) => {
      const a = u * TAU;
      const x = (v - 0.5) * (2 * h - 0.2);
      const e = min(1, (h - 0.1 - abs(x)) / 0.12);
      const r = 0.33 * Math.sqrt(max(0, 1 - (1 - e) ** 2)) * (1 + 0.1 * (K.noise(x * 1.7, cos(a) + 3, sin(a)) - 0.5));
      return [x, 0.27 + r * 0.92 * cos(a), r * sin(a)];
    },
    18,
    46,
    true,
  );
  const N = foam.geometry.attributes.normal;
  const i = 19 * 23;
  const I = foam.geometry.index.array;
  if (N.getY(i) < 0) {
    for (let j = 0; j < I.length; j += 3) [I[j], I[j + 1]] = [I[j + 1], I[j]];
    for (let j = 0; j < N.array.length; j++) N.array[j] *= -1;
  }
  return foam;
}

export const edgeroll = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape;
  const b = new K.Board();
  const h = t.w / 2;
  const foam = swellingFoam(ctx, t);
  for (const x of [-h, -h / 2, 0, h / 2, h]) {
    const e = abs(x) === h ? 0.2 : 0.08;
    b.turned(
      [
        [abs(x) === h ? 0 : 0.3, -e],
        [0.37, -e * 0.8, 1],
        [0.37, e * 0.8, 1],
        [abs(x) === h ? 0 : 0.3, e],
      ],
      20,
      { at: K.at(x, 0.27, 0, 0, 0, PI / 2) },
    );
  }
  const g = ctx.moving(t.partId, [foam, b.take('brass')]);
  g.position.set(t.at.x, t.at.y, t.at.z);
  return {
    tick() {
      const u = t.u;
      g.visible = u > 0;
      if (!g.visible) return;
      const k = u < 1 ? 1 + 0.35 * sin(u * PI) * (1 - u) : 1;
      g.scale.set(1, max(0.03, u * k), 0.5 + 0.5 * u * k);
    },
  };
};
