// The bullies' brass wind-up key: a turned round shaft with a stepped collar and a thick
// cut-plate brass clover head of three open round rings with flat front/back, crisp beveled
// outline, and straight-walled round holes (0.6 m long).
// Origin (0, 0, 0) is where the shaft enters the back of a bully; the key sticks out along +x.
export const info = { id: 'wind-key', size: [0.62, 0.36, 0.14], triangles: 4000 };

export function make({ Board, at, circle, melt }) {
  const staticParts = [];
  const movingParts = [];

  const mRotX = at(0, 0, 0, 0, 0, -Math.PI / 2); // maps local +y -> world +x

  // 1. Subtle stationary brass bushing collar flush at x = 0 (where shaft enters bully's back)
  const bStat = new Board();
  bStat.turned([
    [0.044, 0.0],
    [0.056, 0.0, 0.6],
    [0.056, 0.013, 0.9],
    [0.048, 0.019, 1],
    [0.044, 0.019],
    [0.044, 0.0],
  ], 28, { at: mRotX });
  staticParts.push(bStat.take('brass', 'socket-bushing'));

  // 2. Rotating wind-up key: round shaft, narrow machined collar groove, stepped collar,
  // and thick cut-plate brass clover head of three open round rings.
  const bBrass = new Board();
  const bDark = new Board();

  // Turned brass shaft + stepped collar along +x (x = 0.0 .. 0.275)
  bBrass.turned([
    [0, 0.0],
    [0.042, 0.0],
    [0.042, 0.185, 0.4],
    [0.038, 0.188, 0.8],
    [0.038, 0.193, 0.8],
    [0.060, 0.199, 1],
    [0.062, 0.232, 1],
    [0.054, 0.252, 0.7],
    [0.048, 0.272, 0.5],
    [0, 0.272],
  ], 32, { at: mRotX });

  // Crisp narrow machined shadow groove right behind the collar (as seen in wind-key.jpg)
  bDark.turned([
    [0.037, 0.187],
    [0.041, 0.187],
    [0.041, 0.194],
    [0.037, 0.194],
  ], 20, { at: mRotX });

  // 3. Thick cut-plate clover head: flat front & back, crisp bevel along outline, three
  // straight-walled round holes. Use a clean 2D SDF contour melted from 3 lobes + neck,
  // with `bevel` + `band` kept strictly smaller than the ring wall width so all 3 holes cut cleanly!
  const lobes = [
    [0.370, 0.090, 0.088, 0.042],  // upper-left lobe: [cx, cy, outerR, holeR]
    [0.370, -0.090, 0.088, 0.042], // lower-left lobe
    [0.508, 0.0, 0.092, 0.044],    // outer tip lobe
  ];
  const sdf2D = (x, y) => {
    let d = Math.hypot(x - lobes[0][0], y - lobes[0][1]) - lobes[0][2];
    for (let i = 1; i < lobes.length; i++) {
      d = melt(d, Math.hypot(x - lobes[i][0], y - lobes[i][1]) - lobes[i][2], 0.038);
    }
    const hub = Math.hypot(x - 0.395, y) - 0.072;
    // Rounded neck tapering cleanly inside the stepped collar (r = 0.054 at x = 0.24)
    const nx = Math.max(0.245, Math.min(0.36, x));
    const neck = Math.hypot(x - nx, y) - 0.040;
    d = melt(d, hub, 0.028);
    d = melt(d, neck, 0.032);
    return d;
  };

  // Sample 88 smooth counter-clockwise points around (0.39, 0) via bisection
  const CX = 0.39, CY = 0.0;
  const N_OUT = 88;
  const outline = [];
  for (let i = 0; i < N_OUT; i++) {
    const a = (i / N_OUT) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    let lo = 0.02, hi = 0.26;
    for (let k = 0; k < 18; k++) {
      const mid = (lo + hi) * 0.5;
      if (sdf2D(CX + ca * mid, CY + sa * mid) < 0) lo = mid;
      else hi = mid;
    }
    outline.push([CX + ca * lo, CY + sa * lo]);
  }

  // Three clean round holes (28 sides each for crisp round walls)
  const holes = lobes.map(([cx, cy, , hr]) => circle(hr, 28, cx, cy));

  // Thick cut plate: 0.076 m thick (z = -0.038 .. +0.038), flat front & back, crisp 10 mm bevel,
  // tight 6 mm wear band (b + band = 0.016 m << 0.046 m ring wall thickness -> clean open holes!)
  bBrass.plate(outline, -0.038, 0.038, { bevel: 0.010, band: 0.006 }, holes);

  movingParts.push(bBrass.take('brass', 'key-body'));
  movingParts.push(bDark.take('dark', 'collar-groove'));

  return {
    parts: staticParts,
    moving: [{ name: 'key', at: [0, 0, 0], parts: movingParts }],
    // Mechanical wind-up click turn around +x: snappy eighth-turns with a crisp settle
    tick(t, nodes) {
      const rate = 1.6;
      const s = t * rate;
      const step = Math.floor(s);
      const f = s - step;
      const ease = f < 0.35 ? (f / 0.35) * (f / 0.35) * (3 - 2 * (f / 0.35)) : 1;
      nodes.key.rotation.x = (step + ease) * (Math.PI / 4);
    },
  };
}
