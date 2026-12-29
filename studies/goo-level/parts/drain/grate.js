// Two half lids of bars on hinges. Every wring bends them a bit more, the third one lets them hang.
import { HOLE } from './places.js';

const { max, PI, sin, cos } = Math;

export const grate = (ctx, t) => {
  const K = ctx.shape;
  const halves = [-1, 1].map((s) => {
    const b = new K.Board();
    const r = HOLE.r + 0.05;
    const out = [];
    for (let i = 0; i < 5; i++) {
      const x = 0.22 + i * 0.42;
      const l = Math.sqrt(max(0, r * r - x * x));
      b.box(s * (x - r), -0.09, 0, 0.17, 0.18, l * 2, { bevel: 0.035 });
    }
    out.push(b.take('steel'));
    const rim = Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * PI;
      return [s * (sin(a) * (r - 0.1) - r), -0.1, cos(a) * (r - 0.1)];
    });
    b.hose(rim, 0.13, 10, {});
    out.push(b.take('black'));
    const g = ctx.moving(t.partId, out);
    g.position.set(t.at.x + s * r, t.at.y, t.at.z);
    return [s, g];
  });
  return {
    tick(_, time) {
      const bend = t.n * 0.05 + t.shake * 0.05 * sin(time * 46);
      const u = t.open;
      const a = u ? 1.62 * (u < 1 ? 1 - cos(u * PI * 0.5) : 1) : bend;
      for (const [s, g] of halves) g.rotation.z = s * a;
    },
  };
};
