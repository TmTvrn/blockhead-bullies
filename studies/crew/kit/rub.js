// How worn the bare edges of each painted part are, by where it is on him.
// Call it after the marks: those look for whole edges.
//   RUB = { 'part name': 0.9, other: (x, y, z, node) => (z > 0 ? 1.1 : 0.8) }
//   over 1 broad bare metal, .9 a chipped line, .8 nearly whole
export function rub(parts, RUB) {
  for (const p of parts) {
    const e = p.geometry?.attributes.edge,
      f = RUB[p.name],
      q = p.geometry?.attributes.position;
    if (!e || !f || !['red', 'blue', 'yellow'].includes(p.kind)) continue;
    for (let i = 0; i < e.count; i++)
      e.setX(i, e.getX(i) * (typeof f === 'number' ? f : f(q.getX(i), q.getY(i), q.getZ(i), p.node)));
  }
}
