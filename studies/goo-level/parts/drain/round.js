// Round things of the drain: a ring of points, and a tube seen from inside.
const { sin, cos, PI } = Math;
export const TAU = PI * 2;

export const ring = (r, n = 48, x = 0, y = 0) =>
  Array.from({ length: n }, (_, i) => [x + cos((i / n) * TAU) * r, y + sin((i / n) * TAU) * r]);

// r: a number, or r(v) for a wall with ribs. isOut: its outside is the side one sees.
export function shell(K, kind, name, r, y0, y1, nu, nv, isOut = false) {
  return K.skin(
    kind,
    name,
    (u, v) => {
      const a = (isOut ? 1 : -1) * u * TAU;
      const q = typeof r === 'function' ? r(v) : r;
      return [sin(a) * q, y0 + (y1 - y0) * v, cos(a) * q];
    },
    nu,
    nv,
    true,
  );
}
