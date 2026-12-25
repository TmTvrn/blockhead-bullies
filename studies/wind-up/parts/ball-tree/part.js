// Turned wooden ball tree on a stout raw trunk (1.4 m tall):
// slightly flattened oblate ball with a crisp lathe-parted flat at the top
// and a shallow turned collar where the stout raw wood trunk seats into it.
export const info = { id: 'ball-tree', size: [0.95, 1.4, 0.95], triangles: 6000 };

export function make({ Board }) {
  const parts = [];

  // 1. STOUT RAW WOOD TRUNK (chunky hand-turned dowel proportion matching reference)
  const trunk = new Board();
  trunk.turned([
    [0, 0.0],
    [0.162, 0.0, 0.5],
    [0.180, 0.014, 0.85],
    [0.182, 0.06, 0.3],
    [0.174, 0.24, 0.2],
    [0.164, 0.46, 0.3],
    [0.160, 0.508, 0.75],
    [0.146, 0.520, 0.8],
    [0.146, 0.59],
    [0, 0.59],
  ], 36);
  parts.push(trunk.take('trunk', 'trunk'));

  // 2. TURNED WOOD BALL CANOPY (slightly flattened oblate profile, shallow collar, crisp top lathe flat)
  const ball = new Board();
  const yc = 0.962;
  const rx = 0.468; // with 1.2% belly -> 0.947 m wide (right inside 0.95 m)
  const ry = 0.440; // slightly flattened oblate proportion (0.88 m tall vs 0.95 m wide)

  // Shallow turned collar seated cleanly over the trunk shoulder
  const pts = [
    [0.148, 0.518],
    [0.174, 0.518, 0.85],
    [0.184, 0.527, 0.9],
    [0.182, 0.539, 0.65],
  ];

  // Smooth hand-turned oblate curve up to the top flat shoulder
  const phiStart = -Math.PI * 0.372;
  const phiEnd = Math.PI * 0.436;
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const phi = phiStart + t * (phiEnd - phiStart);
    const belly = 1.0 + 0.012 * Math.sin(t * Math.PI);
    const r = Math.cos(phi) * rx * belly;
    const y = yc + Math.sin(phi) * ry;
    pts.push([r, y, 0.15]);
  }

  // Crisp small flat at the top where the lathe held it, with subtle bevel and live-center dimple
  const rFlat = Math.cos(phiEnd) * rx; // ~0.094 m
  const yFlat = yc + Math.sin(phiEnd) * ry; // ~1.393 m
  pts.push([rFlat * 0.84, yFlat + 0.005, 0.85]);
  pts.push([rFlat * 0.66, yFlat + 0.006, 0.6]);
  pts.push([0.022, yFlat + 0.006, 0.25]);
  pts.push([0.011, yFlat + 0.002, 0.55]);
  pts.push([0, yFlat + 0.001]);

  ball.turned(pts, 56);
  parts.push(ball.take('leaf', 'canopy'));

  return { parts };
}
