// The hatch high up, which slides open from the inside.

export const hatch = (ctx, t) => {
  const K = ctx.shape;
  const b = new K.Board();
  const id = 'pumpout';
  const { x, y, z } = t.at;
  const out = [];
  b.box(0, 1.6, 0, 0.3, 3.2, 3.6, { bevel: 0.07 });
  out.push(b.take('violet'));
  b.box(-0.16, 1.6, 0, 0.1, 2.4, 2.8, { bevel: 0.04 });
  out.push(b.take('lilac'));
  for (const s of [-1, 1]) b.box(-0.24, 0.8 + (s > 0 ? 1.6 : 0), 0, 0.1, 0.16, 3.2, { bevel: 0.03 });
  out.push(b.take('steel'));
  const g = ctx.moving(id, out);
  const c = new K.Board();
  for (const s of [-1, 1]) c.box(x - 0.15, y + 1.7, z + s * 2.05, 0.7, 3.9, 0.4, { bevel: 0.08 });
  c.box(x - 0.15, y + 3.65, z, 0.8, 0.5, 4.5, { bevel: 0.1 });
  ctx.still(id, [c.take('violet')]);
  return {
    tick() {
      const u = t.open * t.open * (3 - 2 * t.open);
      g.position.set(x - 0.15, y + 3.15 * u, z);
    },
  };
};
