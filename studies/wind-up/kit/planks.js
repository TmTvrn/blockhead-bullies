// Bent planks laid along two lines, with a raised golden border and deep golden sides. Owner: the director.
const { max, min, ceil, hypot, PI, sin } = Math;
const point = (l, f) => { const i = max(0, min(l.length - 2, Math.floor(f))), t = f - i; return l[i].map((v, k) => v + (l[i + 1][k] - v) * t); };
// How a border runs from the outer foot over the rounded edge to the groove beside the top: [distance from the side, height, wear].
const EDGE = (thick, b) => [[0.03, -thick, 0], [0.004, -thick + 0.03, 0.4], [0, -thick + 0.07, 0], [0, -thick * 0.5, 0], [0, -0.05, 0], [0.004, -0.02, 0.5], [0.014, 0, 1], [0.034, 0.012, 0.6], [b * 0.5, 0.017, 0], [b - 0.022, 0.012, 0.3], [b - 0.006, 0.001, 0.5], [b, -0.025, 0]];
// `left`, `right`: lines of points. `from`, `to`: [index on the left line, index on the right line] where the plank begins and ends.
export function plank({ T, own }, { left, right, from, to, kind, side = 'gold', thick = 0.45, border = 0.13, step = 0.16, bow = [0, 0], gap = 0.008, drop = 0, start = 0 }) {
  const line = (l, a, b, u) => point(l, a + (b - a) * u), mid = (u) => { const a = line(left, from[0], to[0], u), b = line(right, from[1], to[1], u); return a.map((v, i) => (v + b[i]) / 2); };
  let long = 0; for (let i = 1, p = mid(0); i <= 40; i++) { const q = mid(i / 40); long += hypot(...q.map((v, k) => v - p[k])); p = q; }
  const n = max(2, ceil(long / step)), rows = [];
  // Both ends dip into the seam, so that a dark line stays between two planks.
  for (const [d, sink] of [[gap, thick], [gap, 0.012], [gap + 0.009, 0]]) rows.push([d / long, sink]);
  for (let i = 1; i < n; i++) rows.push([i / n, 0]);
  for (const [d, sink] of [[gap + 0.009, 0], [gap, 0.012], [gap, thick]]) rows.push([1 - d / long, sink]);
  const edge = EDGE(thick, border), out = [];
  const lay = (columns, k, name, flip) => {
    const P = [], E = [], W = [], I = [], C = columns.length;
    for (const [u, sink] of rows) {
      const a = line(left, from[0], to[0], u), b = line(right, from[1], to[1], u), w = hypot(b[0] - a[0], b[2] - a[2]), A = mid(max(0, u - 0.01)), B = mid(min(1, u + 0.01)), dl = hypot(B[0] - A[0], B[2] - A[2]) || 1, fx = (B[0] - A[0]) / dl, fz = (B[2] - A[2]) / dl;
      // The wide tops have their grain across the road, the borders along it.
      for (const [f, y, e] of columns) { const t = f(w) / w, curve = sin(PI * t) * (bow[0] * (1 - u) + bow[1] * u); P.push(a[0] + (b[0] - a[0]) * t + fx * curve, a[1] + (b[1] - a[1]) * t + min(y, -sink) - drop, a[2] + (b[2] - a[2]) * t + fz * curve); E.push(sink > 0 && sink < 0.1 ? max(e, 0.6) : e); if (k === side) W.push(start + u * long, y < -0.03 ? y : t * w, 1); else W.push(start + t * w, start + u * long, 1); }
    }
    for (let r = 1; r < rows.length; r++) for (let c = 1; c < C; c++) { const p = (r - 1) * C + c - 1, q = p + 1, s = p + C, t = s + 1; flip ? I.push(p, s, q, q, s, t) : I.push(p, q, s, q, t, s); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(E, 1)); g.setAttribute('way', new T.Float32BufferAttribute(W, 3)); g.setIndex(I); g.computeVertexNormals(); out.push(own(k, name, g));
  };
  lay(edge.map(([d, y, e]) => [() => d, y, e]), side, 'left border'); lay([...edge].reverse().map(([d, y, e]) => [(w) => w - d, y, e]), side, 'right border');
  const inner = border + 0.004; lay([[() => inner, -0.03, 0], [() => inner + 0.002, -0.008, 0.7], [() => inner + 0.012, 0, 0.6], ...[0.15, 0.35, 0.5, 0.65, 0.85].map((t) => [(w) => inner + (w - 2 * inner) * t, 0, 0]), [(w) => w - inner - 0.012, 0, 0.6], [(w) => w - inner - 0.002, -0.008, 0.7], [(w) => w - inner, -0.03, 0]], kind, 'top');
  lay([[() => 0.03, -thick, 0], [(w) => w - 0.03, -thick, 0]], side, 'underside', true);
  return out;
}
