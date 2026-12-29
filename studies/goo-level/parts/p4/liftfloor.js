// The floor of the lift: plates, a thick edge, and the frame it hangs in.

const { PI } = Math;

export const liftFloor = (K, s) => {
  const b = new K.Board();
  const up = K.at(0, 0, 0, -PI / 2, 0, 0);
  const f = s.poly.map(([x, z]) => [x, -z]);
  const k = (q) => f.map(([x, y]) => [x * q, y * q]);
  b.plate(f, -s.depth, -0.03, { bevel: 0.09, at: up });
  const h = 3.45;
  const w = s.w / 2 - 0.2;
  if (s.w === 4.4) {
    for (const e of [-1, 1]) {
      b.box(0, h, e * w, 2 * w + 0.3, 0.2, 0.24, { bevel: 0.05 });
      b.box(e * w, h, 0, 0.24, 0.2, 2 * w, { bevel: 0.05 });
    }
    b.box(0, h, 0, 0.34, 0.24, 2 * w, { bevel: 0.05 });
    b.turned(
      [
        [0, h],
        [0.3, h, 0.7],
        [0.32, h + 0.16, 1],
        [0.12, h + 0.3, 0.6],
        [0, h + 0.32],
      ],
      24,
      {},
    );
  }
  const out = [b.take('violet')];
  b.plate(k(0.93), -0.1, 0, { bevel: 0.02, at: up });
  out.push(b.take('floor'));
  if (s.w === 4.4) {
    for (const p of [-1, 1])
      for (const q of [-1, 1])
        b.turned(
          [
            [0.075, -0.05],
            [0.075, h],
          ],
          14,
          { at: K.at(p * w, 0, q * w) },
        );
    out.push(b.take('steel'));
  }
  return out;
};
