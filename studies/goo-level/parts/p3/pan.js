// A drip pan: cream inside, a violet rim all round, goo in the corners never: this is safe ground.

const { PI } = Math;

export const pan = (K, s) => {
  const b = new K.Board();
  const f = s.poly.map(([x, z]) => [x, -z]);
  const k = (q) => f.map(([x, y]) => [x * q, y * q]);
  const up = K.at(0, 0, 0, -PI / 2, 0, 0);
  b.plate(f, -s.depth, -0.1, { bevel: 0.08, at: up });
  b.plate(k(1.02), -0.14, 0.12, { bevel: 0.05, at: up }, [k(0.955)]);
  const out = [b.take('violet')];
  b.plate(k(0.962), -0.12, 0, { bevel: 0.02, at: up });
  out.push(b.take('cream'));
  return out;
};
