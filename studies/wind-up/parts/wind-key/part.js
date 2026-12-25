// The bullies' brass wind-up key: a turned round shaft with a stepped collar and a thick,
// rounded cast-brass clover head of three open rings (0.6 m long).
// Origin (0, 0, 0) is where the shaft enters the back of a bully; the key sticks out along +x.
export const info = { id: 'wind-key', size: [0.62, 0.36, 0.14], triangles: 4000 };

export function make({ Board, at, soft, melt, rod }) {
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
  ], 24, { at: mRotX });
  staticParts.push(bStat.take('brass', 'socket-bushing'));

  // 2. Rotating wind-up key: round shaft, narrow machined collar groove, stepped collar seated
  // snugly against the bow, and thick rounded cast-brass clover head of three open rings.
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
  ], 26, { at: mRotX });

  // Crisp narrow machined shadow groove right behind the collar (as seen in wind-key.jpg)
  bDark.turned([
    [0.037, 0.187],
    [0.041, 0.187],
    [0.041, 0.194],
    [0.037, 0.194],
  ], 16, { at: mRotX });

  // Cast-brass clover head of three open rings via smooth SDF (`soft`)
  // Three chunky, thick, rounded torus rings melted seamlessly together and into the collar.
  const rings = [
    [0.372, 0.088, 0.062, 0.030],  // upper-left ring: [cx, cy, majorR, tubeR]
    [0.372, -0.088, 0.062, 0.030], // lower-left ring
    [0.506, 0.0, 0.065, 0.031],    // outer tip ring
  ];
  const torus = (x, y, z, cx, cy, R, r) => {
    const q = Math.hypot(x - cx, y - cy) - R;
    return Math.hypot(q, z * 0.82) - r;
  };
  const cloverSDF = (x, y, z) => {
    let d = torus(x, y, z, ...rings[0]);
    d = melt(d, torus(x, y, z, ...rings[1]), 0.022);
    d = melt(d, torus(x, y, z, ...rings[2]), 0.022);
    // Compact central neck bridging cleanly into the stepped collar without pinching the holes
    const neck = rod(x, y, z, [0.245, 0, 0], [0.355, 0, 0], 0.040, 0.032);
    d = melt(d, neck, 0.018);
    // Subtle front/back cast-brass planar polish with generous rounded edges (like wind-key.jpg)
    const flatZ = Math.abs(z) - 0.038;
    d = -melt(-d, -flatZ, 0.016);
    return d;
  };

  movingParts.push(bBrass.take('brass', 'key-shaft'));
  movingParts.push(bDark.take('dark', 'collar-groove'));
  movingParts.push(soft('brass', 'clover-head', cloverSDF, [[0.22, -0.19, -0.055], [0.615, 0.19, 0.055]], 0.0144));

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
