// Pools, streams and squirts. Gray version: one flat skin per pool.
export default function (ctx) {
  const { L, T, mats } = ctx, all = L.pools.map((p) => { let g; if (p.r) g = new T.CircleGeometry(p.r, 48); else if (p.poly) g = new T.ShapeGeometry(new T.Shape(p.poly.map(([x, z]) => new T.Vector2(x - p.x, p.z - z)))); else g = new T.PlaneGeometry(p.w, p.d); g.rotateX(-Math.PI / 2); g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1)); const m = new T.Mesh(g, mats.slime); m.position.set(p.x, p.y, p.z); ctx.group(p.partId).add(m); return { p, m }; });
  return { tick() { for (const { p, m } of all) m.position.y = p.y; } };
}
