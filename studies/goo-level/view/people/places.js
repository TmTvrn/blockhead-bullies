// Where a little one may stand: beside the hero, never between him and the camera, always with a floor under him.
import { floorAt } from '../../../../game/src/game/course/solids.js';

const { sin, cos, hypot, abs, atan2 } = Math;
const CROSS = [
  [0, 0],
  [0.5, 0],
  [-0.5, 0],
  [0, 0.5],
  [0, -0.5],
];

export function makePlaces(ctx) {
  const { L } = ctx,
    found = {},
    out = { x: 0, z: 0, y: 0, low: false };
  // The floor there, or null. y: from how high one looks down.
  const floor = (x, z, y, foot = 0) => floorAt(L.solids, x, z, y, foot, 0, found);

  return {
    floor,
    // Is there room for a tower beside him? To his right as we see him, else to his left.
    tower() {
      const h = L.me,
        e = ctx.camera.matrixWorld.elements,
        l = hypot(e[0], e[2]) || 1;
      for (const d of [1, -1]) {
        const x = h.x + (e[0] / l) * d * 1.9,
          z = h.z + (e[2] / l) * d * 1.9;
        const level = CROSS.every(([a, b]) => {
          const g = floor(x + a, z + b, h.y + 1);
          return g && abs(g.y - h.y) <= 0.15;
        });
        if (level) return { x, y: h.y, z };
      }
      return null;
    },
    // The same for one alone: any place 1.1 to 1.5 m off that is not on our side of him.
    beside() {
      const h = L.me,
        c = ctx.camera.position,
        a0 = atan2(c.x - h.x, c.z - h.z);
      for (const r of [1.5, 1.1])
        for (const a of [1.5, -1.5, 2.1, -2.1, 2.8, -2.8]) {
          const x = h.x + sin(a0 + a) * r,
            z = h.z + cos(a0 + a) * r,
            g = floor(x, z, h.y + 1, 0.2);
          if (g && abs(g.y - h.y) < 0.3) return { x, y: g.y, z };
        }
      return null;
    },
    // Would he be in the way of the camera at x, z? Then to the side he is on already (from), 1.05 m from the line of sight.
    // No floor there: low, he ducks. The answer is the same object every time.
    aside(x, z, y, from, rank) {
      const h = L.me,
        c = ctx.camera.position,
        l = hypot(c.x - h.x, c.z - h.z) || 1,
        ux = (c.x - h.x) / l,
        uz = (c.z - h.z) / l,
        a = (x - h.x) * ux + (z - h.z) * uz,
        b = (x - h.x) * uz - (z - h.z) * ux;
      out.x = x;
      out.z = z;
      out.y = y;
      out.low = false;
      if (a < -0.25 || a > 2.9 || abs(b) > 1 || abs(y - h.y) > 1.8) return out;
      const was = (from.x - h.x) * uz - (from.z - h.z) * ux,
        right = abs(was) > 0.3 ? was > 0 : rank % 2 === 1;
      let d = (right ? 1 : -1) * (1.08 + 0.12 * rank);
      for (let i = 0; i < 2; i++, d = -d) {
        const X = h.x + ux * a + uz * d,
          Z = h.z + uz * a - ux * d,
          g = floor(X, Z, y + 0.9);
        if (g && abs(g.y - y) < 0.6) {
          out.x = X;
          out.z = Z;
          out.y = g.y;
          return out;
        }
      }
      out.low = true;
      return out;
    },
  };
}
