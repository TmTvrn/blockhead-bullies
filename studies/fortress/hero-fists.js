// The two fists of the opening picture: soft, full vinyl, each with a steel cuff and a pink roll. A fist is a round body
// inside its outline. Folds run over it: on their left side lies the upper finger, which ends in a round edge, on the
// right the lower one, which comes out of the dark. The fine relief is worked out once and kept as a picture of normals.
import * as T from 'three';
import { KIND, P, V, loft, spline, stand, turned, cos, sin, max, min, sqrt, PI } from './hero-kit.js';

const { hypot, exp, atan2 } = Math;
const CELL = 104, // pixels of the picture that one half of the relief covers, a side
  FINE = 5;
export const FISTS = [
  {
    at: [62, 778],
    mid: [114, 824],
    deep: 0.37,
    outline: [[101, 787.2], [109, 786.6], [119, 788.4], [129, 793.6], [139, 801.6], [147, 811], [151, 815.6], [155.4, 821], [157.8, 829], [157, 838], [152.6, 846], [146, 850.2], [139.5, 851.4], [137, 854], [132, 860], [124.6, 863.8], [117.6, 862.8], [113, 861.4], [106, 862], [98, 859], [92.4, 853.6], [84.6, 850.4], [77, 843.4], [72.6, 834.4], [71.2, 825], [73, 814], [78, 804.4], [86, 795], [94, 789.4]],
    // [x, y, how deep], from pixel to pixel; `soft` is how far the lower side stays dark.
    folds: [
      { soft: 4.5, line: [[92.4, 854, 0.7], [100, 853, 0.9], [108, 848.6, 1], [113.4, 841.6, 1], [115, 834.4, 1], [112.6, 828, 1], [107.6, 824.4, 0.95], [102.4, 824.4, 0.9], [98.4, 827.4, 0.95], [95.4, 831.4, 0.85], [91, 831.2, 0.4], [85, 828.4, 0]] },
      { soft: 4.5, line: [[113.4, 861.4, 0.6], [121, 857.4, 0.9], [127, 850, 1], [129.4, 842, 1], [127.6, 836, 0.9], [122, 832, 0.8], [116, 831, 0.3]] },
      { soft: 4.5, line: [[144, 833.6, 0], [138, 834.2, 0.35], [133, 836.4, 0.7], [131, 841, 1], [132.4, 846, 1], [135.6, 850, 0.9], [139.6, 851.6, 0.7]] },
      { soft: 5, flat: true, line: [[133, 836.6, 0.7], [129.6, 831, 0.65], [129.4, 824.6, 0.5], [132.6, 818.4, 0.35], [138.6, 814.4, 0.15], [145, 813.6, 0]] },
      { soft: 5, flat: true, line: [[90, 810.6, 0], [94, 816, 0.28], [99, 820.4, 0.5], [103.6, 823.6, 0.7]] },
    ],
    // Hollows and swellings: x, y, half width, half height, how high.
    lumps: [[119, 829.5, 13, 8, -0.105], [113, 806, 20, 11, 0.035], [103, 839, 9, 9, 0.05], [119, 846, 8, 9, 0.02], [142, 842, 8, 7, 0.03], [144, 823, 9, 8, 0.05], [94, 822, 5, 8, -0.03]],
  },
  {
    at: [298, 786],
    mid: [349, 842],
    deep: 0.42,
    outline: [[347, 801], [353, 799.8], [360, 799.8], [367, 802], [373, 807], [376.6, 812.6], [381.4, 816], [387.4, 822.4], [391.8, 831], [392.8, 840], [390.6, 849], [386, 855.2], [381.6, 858], [381.2, 863], [378, 870.4], [371.4, 876], [364.6, 878], [360.8, 877.6], [357, 881.6], [350, 885.2], [342, 885.8], [333, 883.6], [326, 878.4], [322.6, 871.8], [322.6, 867.6], [315, 863.6], [310, 857], [307.6, 848], [308.6, 838], [312, 829], [319, 819], [328, 810], [338, 804]],
    folds: [
      { soft: 7, line: [[381.8, 858.6, 1], [381.2, 854, 0.8], [380, 849, 0.42], [378.4, 844, 0.14], [376, 838, 0]] },
      { soft: 7, line: [[360.6, 878.4, 1], [361.8, 873, 0.8], [363.2, 868, 0.4], [364.6, 863, 0.12], [366, 857, 0]] },
      { soft: 5, line: [[336, 879, 0], [334, 874.6, 0.3], [331.4, 870.8, 0.7], [327.6, 868.4, 0.9], [322, 867.2, 0.9]] },
      { soft: 4, line: [[377, 812.8, 0.7], [371.6, 810.4, 0.45], [364, 808.6, 0]] },
    ],
    lumps: [[341, 872, 13, 9, 0.03], [371, 858, 9, 10, 0.02], [384, 836, 7, 13, 0.03]],
  },
];
// Height and openness over a pixel.
function relief(o) {
  const [cx, cy] = o.mid,
    N = 720,
    fine = spline(o.outline, 900, true).map((p) => [atan2(-p.y * 100 - cy, p.x * 100 - cx), hypot(p.x * 100 - cx, -p.y * 100 - cy)]),
    far = new Float32Array(N).fill(0),
    round = new Float32Array(N);
  for (const [a, r] of fine) { const i = Math.floor(((a + PI) / (2 * PI)) * N) % N; far[i] = max(far[i], r); }
  for (let i = 0; i < N; i++) if (!far[i]) far[i] = (far[(i + N - 1) % N] + (far[(i + 1) % N] || far[(i + N - 1) % N])) / 2;
  far.set(Float32Array.from(far, (_, i) => (far[(i + N - 1) % N] + 2 * far[i] + far[(i + 1) % N]) / 4));
  for (let i = 0; i < N; i++) { let s = 0, w = 0; for (let k = -80; k <= 80; k++) { const g = exp((-k * k) / 2000); s += far[(i + k + N) % N] * g; w += g; } round[i] = s / w; }
  const read = (list, a) => { const t = ((a + PI) / (2 * PI)) * N - 0.5, i = Math.floor(t), f = t - i; return list[(i + N) % N] * (1 - f) + list[(i + 1 + N) % N] * f; };
  const folds = o.folds.map((f) => ({ ...f, line: new T.CatmullRomCurve3(f.line.map((q) => V(...q)), false, 'centripetal').getPoints(f.line.length * 4) }));
  const at = (x, y) => {
    const dx = x - cx, dy = y - cy, r = hypot(dx, dy), a = atan2(dy, dx), edge = read(far, a), q = min(0.9985, r / edge);
    if (r > edge * 0.9985) { x = cx + (dx / r) * edge * 0.9985; y = cy + (dy / r) * edge * 0.9985; }
    // Round inside, and exactly the outline at its edge.
    const w = max(0, min(1, (q - 0.86) / 0.135)), s = w * w * (3 - 2 * w), k = min(0.9985, (q * edge / read(round, a)) * (1 - s) + q * s);
    let z = o.deep * sqrt(1 - k * k) ** 0.92, open = 1;
    for (const f of folds) {
      let best = 1e9, deep = 0, side = 0;
      for (let i = 1; i < f.line.length; i++) {
        const p = f.line[i - 1], n = f.line[i], u = n.x - p.x, v = n.y - p.y, t = max(0, min(1, ((x - p.x) * u + (y - p.y) * v) / (u * u + v * v))), ex = x - p.x - u * t, ey = y - p.y - v * t, d = hypot(ex, ey);
        if (d < best) { best = d; deep = p.z + (n.z - p.z) * t; side = (u * ey - v * ex) / (hypot(u, v) * max(d, 0.05)); }
      }
      const wide = f.wide ?? 7.5;
      // Left of the line, seen in its direction, lies the upper finger.
      const c = max(0, 1 - best / wide), t = max(0, min(1, side * 0.7 + 0.5)), low = t * t * (3 - 2 * t),
        up = f.flat ? exp(-((best / 5) ** 2)) * 0.55 : 1 - sqrt(1 - c * c * c * 0.97);
      z -= deep * 0.105 * (up * (1 - low) + (f.flat ? up : exp(-best / (f.soft * 0.85))) * low);
      open *= 1 - deep * (0.4 * exp(-best / (f.flat ? 3 : 1)) * (1 - low) + (f.flat ? 0.45 : 0.86) * exp(-((best / f.soft) ** 1.3)) * low);
    }
    for (const [mx, my, a_, b_, h] of o.lumps) { const g = exp(-(((x - mx) / a_) ** 2) - ((y - my) / b_) ** 2); z += h * g; if (h < -0.05) open *= 1 - 0.42 * g; }
    return [z, open];
  };
  return { at, far: (a) => read(far, a) };
}
export function makeFists(h) {
  const size = CELL * FINE, data = new Uint8Array(size * 2 * size * 4), live = 0.8;
  FISTS.forEach((o, n) => {
    const { at, far } = relief(o), z = new Float32Array((size + 2) ** 2), open = new Float32Array(z.length);
    for (let j = 0; j < size + 2; j++) for (let i = 0; i < size + 2; i++) [z[j * (size + 2) + i], open[j * (size + 2) + i]] = at(o.at[0] + (i - 0.5) / FINE, o.at[1] + (j - 0.5) / FINE);
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const k = (j + 1) * (size + 2) + i + 1, q = 100 * FINE / 2, nx = -(z[k + 1] - z[k - 1]) * q, ny = (z[k + size + 2] - z[k - size - 2]) * q, l = hypot(nx, ny, 1), m = (j * size * 2 + n * size + i) * 4;
        // Outside the outline: straight out to the side.
        const x = o.at[0] + (i + 0.5) / FINE - o.mid[0], y = o.at[1] + (j + 0.5) / FINE - o.mid[1], r = hypot(x, y), out = r > far(atan2(y, x)) * 0.997;
        data[m] = (out ? (x / r) * 0.5 + 0.5 : (nx / l) * 0.5 + 0.5) * 255;
        data[m + 1] = (out ? (-y / r) * 0.5 + 0.5 : (ny / l) * 0.5 + 0.5) * 255;
        data[m + 2] = open[k] * 255;
        data[m + 3] = 255;
      }
    // The body itself: rings from the middle to the outline and around it.
    const rings = [];
    for (let j = 0; j <= 25; j++) {
      const t = j < 22 ? 1 - (1 - j / 22) ** 1.35 : 1, back = max(0, j - 21) / 4;
      rings.push(Array.from({ length: 96 }, (_, i) => {
        const a = (i / 96) * 2 * PI, r = far(a) * max(0.004, back ? cos(back * 1.1) : t), x = o.mid[0] + cos(a) * r, y = o.mid[1] + sin(a) * r;
        return P(x, y, back ? -sin(back * 1.1) * o.deep * 0.8 : at(x, y)[0]);
      }));
    }
    h.add(loft(rings), KIND.white, { live });
  });
  cuff(h, { at: [126, 802, -0.02], up: [0.44, 0.79, -0.43], r: 0.292, long: 0.2, live, turn: -1, peak: 0.39, holes: [0.29 * PI, 0.505 * PI, 0.72 * PI] });
  cuff(h, { at: [326, 820, -0.02], up: [-0.67, 0.645, -0.37], r: 0.297, long: 0.195, live, turn: 1, peak: 0.5, holes: [0.2 * PI, 0.42 * PI, 0.7 * PI] });
  const t = new T.DataTexture(data, size * 2, size);
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}
// Where the shader finds the relief of a pixel.
export const LOOK = `vec2 q=vP.x<200.?(vP-vec2(${FISTS[0].at}))/vec2(${CELL * 2}.,${CELL}.):(vP-vec2(${FISTS[1].at}))/vec2(${CELL * 2}.,${CELL}.)+vec2(.5,0.);`;

// The cuff points along `up`, away from the fist. `holes` are angles around it, `peak` is where the steel shines brightest.
function cuff(h, { at, up, r, long, live, holes, turn, peak }) {
  const shift = (a) => (a < peak ? (a * 0.33) / peak : 0.33 + ((a - peak) * 0.67) / (1 - peak)),
    m = stand(P(...at), up),
    inv = m.clone().invert(),
    q = V(),
    // How far around the visible side: 0 at the light end, 1 at the dark one.
    round = (p) => (q.copy(p).applyMatrix4(inv), [shift((atan2(q.z, q.x * turn) / PI + 2) % 2), q.y / long]);
  h.add(turned([[r * 0.93, 0.02], [r * 0.985, 0.032], [r, 0.05], [r, long - 0.028], [r * 0.985, long - 0.01], [r * 0.95, long], [r * 0.9, long - 0.012], [r * 0.88, long - 0.06], [0, long - 0.06]].reverse(), 72).applyMatrix4(m), KIND.cuff, { live, uv: round });
  h.add(turned([[r * 0.99, 0.045], [r * 0.99, 0.0], [r * 0.6, -0.02]].reverse(), 48).applyMatrix4(m), KIND.ink, { live, out: false });
  h.add(new T.TorusGeometry(r * 0.98, 0.047, 12, 64).rotateX(PI / 2).scale(1, 1.05, 1).translate(0, -0.03, 0).applyMatrix4(m), KIND.pink, { live, out: false });
  for (const a of holes) {
    const o = V(cos(a) * turn, 0, sin(a)), on = stand(V(o.x * r, long * 0.64, o.z * r), o.toArray()).premultiply(m);
    h.add(turned([[0.017, -0.002], [0.016, 0.004], [0.01, 0.0045], [0, 0.0045]].reverse(), 16).applyMatrix4(on), KIND.ink, { live });
  }
}
