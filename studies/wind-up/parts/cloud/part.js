// Three hand-carved wooden-toy clouds (stages 0, 1, 2) for the winding road sky.
// Reference: studies/wind-up/reference/cloud.jpg and studies/wind-up/reference/picture.jpg.
export const info = { id: 'cloud', size: [9.6, 3.2, 3.0], triangles: 15000, stages: [0, 1, 2] };

const { max, abs, cos } = Math;

// Smooth maximum (rounded intersection) to carve a flat-ish wooden base with a softly rounded lower rim
function smax(a, b, k) {
  const h = max(k - abs(a - b), 0) / k;
  return max(a, b) + h * h * k * 0.25;
}

// Each cloud is carved from one continuous piece:
// - a broad connecting lower-belly ridge (`belly`: [x0, x1, y, r0, r1]) for a unified flat-ish base
// - 5 to 7 round swellings of very different sizes (`lobes`: [x, y, z, r, kMelt]) with soft valleys between
const CLOUDS = [
  // Stage 0: Left hero cloud in cloud.jpg — tall left-heavy double crest, clear soft valley,
  // snug left shoulder puff, and a seamless low right tail bump.
  {
    baseY: 0.14,
    baseK: 0.25,
    belly: [-3.35, 3.25, 0.44, 0.58, 0.62],
    lobes: [
      [-1.42, 1.54,  0.04, 1.44, 0.36], // tall dominant left dome
      [ 0.94, 1.38, -0.04, 1.32, 0.38], // plump companion right dome
      [-2.88, 0.84,  0.10, 0.92, 0.46], // snug medium left shoulder
      [-3.76, 0.48, -0.04, 0.56, 0.44], // soft low left toe
      [ 2.88, 0.60,  0.05, 0.74, 0.58], // seamless low right tail puff
      [-0.25, 0.86,  0.42, 0.92, 0.54], // warm front belly fullness
      [-0.10, 0.82, -0.34, 0.88, 0.56], // smooth back belly fullness
    ],
  },
  // Stage 1: Middle-right cloud in cloud.jpg — lower, sleeker, right-heavy peak stepping down left
  {
    baseY: 0.14,
    baseK: 0.24,
    belly: [-3.35, 3.20, 0.40, 0.48, 0.54],
    lobes: [
      [ 1.55, 1.24,  0.02, 1.26, 0.36], // dominant right-of-center crest
      [-0.36, 1.00, -0.06, 1.02, 0.38], // medium-large center swelling
      [-1.96, 0.68,  0.08, 0.78, 0.44], // smaller left step
      [-3.32, 0.42, -0.04, 0.50, 0.40], // tiny low far-left wisp
      [ 2.98, 0.52,  0.06, 0.66, 0.52], // broad low right lip
      [ 0.52, 0.68,  0.38, 0.84, 0.50], // front fullness
      [ 0.40, 0.66, -0.30, 0.80, 0.52], // back fullness
    ],
  },
  // Stage 2: Far-right cloud in picture.jpg — wide, serene single-dominant high dome with long calm wings
  {
    baseY: 0.14,
    baseK: 0.25,
    belly: [-3.55, 3.45, 0.40, 0.52, 0.52],
    lobes: [
      [ 0.55, 1.28, -0.02, 1.34, 0.40], // broad serene central-right main dome
      [-1.45, 0.90,  0.08, 1.02, 0.44], // softer lower-left secondary mound
      [-3.05, 0.54, -0.06, 0.72, 0.48], // long calm left wing
      [ 2.55, 0.72,  0.06, 0.88, 0.48], // gentle right shoulder
      [ 3.65, 0.44, -0.04, 0.54, 0.44], // low far-right tail tip
      [-0.25, 0.70,  0.36, 0.84, 0.52], // front fullness
      [-0.15, 0.68, -0.30, 0.82, 0.54], // back fullness
    ],
  },
];

export function make({ soft, ball, rod, melt, noise }, { stage = 0 } = {}) {
  const spec = CLOUDS[stage] ?? CLOUDS[0];
  const [bx0, bx1, by, br0, br1] = spec.belly;

  const cloudMesh = soft('cloud', `cloud-${stage}`, (x, y, z) => {
    // Very gentle hand-carved organic variation
    const n = (noise(x * 0.5 + stage * 7.3, y * 0.5 + 2.1, z * 0.5 + 4.7) - 0.5) * 0.055;

    // Unified lower belly core so every swelling grows out of one solid carved piece
    let d = rod(x, y, z * 1.15, [bx0, by, 0], [bx1, by, 0], br0, br1);

    // Melt each distinct round swelling into the core with soft valleys
    for (let i = 0; i < spec.lobes.length; i++) {
      const [cx, cy, cz, r, k] = spec.lobes[i];
      const dz = (z - cz) * 1.15;
      const b = ball(x, y, cz + dz, cx, cy, cz, r);
      d = melt(d, b, k);
    }

    // Carve a flat-ish gently pillowed underside with a softly rounded lower rim
    const baseWave = spec.baseY + 0.03 * cos(x * 0.5 + stage);
    const flatBase = baseWave - y;
    d = smax(d + n, flatBase, spec.baseK);

    return d;
  }, [[-4.65, 0.0, -1.45], [4.65, 3.10, 1.45]], 0.11);

  return { parts: [cloudMesh] };
}
