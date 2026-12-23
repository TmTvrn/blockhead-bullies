// The round skin of a Hum, and how to paint on it.
const { PI, sin, cos, min, max, hypot } = Math;
export const INK = 0x14121f;

// Half width of the body at height y, both in half sizes.
export const outline = (y) => {
  const low = y < -0.22;
  const q = min(1, low ? (-0.22 - y) / 0.78 : (y + 0.22) / 1.22);
  const e = low ? 2.1 : 2.35;
  return max(0, 1 - q ** e) ** (1 / e);
};

// Paints on the skin of one breed.
export function painter({ w, h }, b) {
  const on = (x, y, out = 1.012, turn = 0) => {
    const r = max(0.05, outline(y)) * w;
    const a = x * w / r + turn;
    return [r * sin(a) * out, y * h * out, r * cos(a) * out];
  };
  const patch = (cx, cy, rx, ry, colour, out = 1.02, n = 10, turn = 0, rows = 1) => {
    const at = (f, i) => on(cx + rx * f * cos(i * 2 * PI / n), cy + ry * f * sin(i * 2 * PI / n), out, turn);
    for (let i = 0; i < n; i++) {
      b.tri(at(0, 0), at(1 / rows, i), at(1 / rows, i + 1), colour);
      for (let j = 1; j < rows; j++) b.quad(at(j / rows, i), at((j + 1) / rows, i), at((j + 1) / rows, i + 1), at(j / rows, i + 1), colour);
    }
  };
  const stroke = (points, t, colour = INK, out = 1.058) => {
    const k = w / h;
    const side = points.map((p, i) => {
      const a = points[max(0, i - 1)];
      const d = points[min(points.length - 1, i + 1)];
      const x = d[0] - a[0];
      const y = (d[1] - a[1]) / k;
      const l = hypot(x, y) || 1;
      return [-y / l * t, x / l * t * k];
    });
    for (let i = 1; i < points.length; i++) {
      const [p, q, m, n] = [points[i - 1], points[i], side[i - 1], side[i]];
      b.quad(on(p[0] - m[0], p[1] - m[1], out), on(q[0] - n[0], q[1] - n[1], out), on(q[0] + n[0], q[1] + n[1], out), on(p[0] + m[0], p[1] + m[1], out), colour);
    }
  };
  const arc = (x, y, rx, ry, from, to, t, n = 6) => stroke(Array.from({ length: n + 1 }, (_, i) => {
    const a = from + (to - from) * i / n;
    return [x + rx * cos(a), y + ry * sin(a)];
  }), t);
  return { on, patch, stroke, arc };
}
