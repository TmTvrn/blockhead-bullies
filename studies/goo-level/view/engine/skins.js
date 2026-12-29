// Shapes of the ground, see scenery.js. `outline` is counterclockwise for Board.plate, which draws in x, y and lifts along z.
const { sin, cos, PI, min, hypot } = Math;
const flat = (s) => s.poly.map(([x, z]) => [x, -z]);
// A slab with worn edges from its outline: top at 0, down to -depth.
export const slab = (K, s, kind, depth = s.depth, bevel = 0.06, top = 0) => {
  const b = new K.Board();
  b.plate(flat(s), -depth, top, { bevel, at: K.at(0, 0, 0, -PI / 2, 0, 0) });
  return b.take(kind);
};
const legs = (K, s, kind = 'violet') => {
  const r = min(1, s.reach * 0.3),
    b = new K.Board();
  b.turned(
    [
      [r, -s.depth - 9],
      [r, -s.depth - 0.5],
      [r * 1.35, -s.depth],
      [0, -s.depth],
    ],
    24,
    {},
  );
  return b.take(kind);
};
const deck = (K, s) => {
  const out = [slab(K, s, 'floor', 0.35), slab(K, s, 'violet', s.depth, 0.1, -0.32)];
  if (s.depth > 2) out.push(legs(K, s));
  return out;
};
const slope = (K, s, kind) => {
  const p = slab(K, s, kind),
    P = p.geometry.attributes.position;
  for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + s.gx * P.getX(i) + s.gz * P.getZ(i));
  p.geometry.computeVertexNormals();
  return [p];
};
export const SKINS = {
  deck,
  round: deck,
  stone: deck,
  lid: deck,
  ledge: deck,
  grate: deck,
  ramp: (K, s) => slope(K, s, 'floor'),
  wall: (K, s) => [slab(K, s, 'wall')],
  pipe: (K, s) => [slab(K, s, 'violet')],
  glass: (K, s) => [slab(K, s, 'clear')],
  lift: (K, s) => [slab(K, s, 'floor', 0.2), slab(K, s, 'violet', s.depth, 0.08, -0.16)],
  pan: (K, s) => [slab(K, s, 'cream', 0.2), slab(K, s, 'violet', s.depth, 0.08, -0.16)],
  cork: (K, s) => [slab(K, s, 'cream', s.depth, 0.2)],
  mat: (K, s) => [slab(K, s, 'foam', s.depth, 0.16)],
  roller: (K, s) => {
    const b = new K.Board();
    b.turned(
      [
        [0, -s.wide / 2],
        [s.r, -s.wide / 2],
        [s.r, s.wide / 2],
        [0, s.wide / 2],
      ],
      32,
      { at: K.at(0, -s.r, 0, PI / 2, 0, 0) },
    );
    return [b.take('steel')];
  },
  tank: (K, s) => {
    const b = new K.Board();
    b.turned(
      [
        [s.r - 0.2, -s.depth],
        [s.r, -s.depth],
        [s.r, 0],
        [s.r - 0.2, 0],
      ],
      64,
      {},
    );
    return [b.take('clear')];
  },
  chute: (K, s, ctx) => {
    void ctx;
    return null;
  },
};
void sin;
void cos;
void hypot;
