// Stack of three round clear stepping platforms of decreasing widths, each with
// a thick clear wall, bold rolled lip, flat walkable top, and hollow bolted violet foot ring,
// with a glowing puddle of slime trapped inside the lowest tier.
export const info = { id: 'glass-steps', size: [3.6, 1.2, 3.6], triangles: 12000 };

export function make({ Board, at, soft, ball, melt, noise }) {
  const parts = [];

  const screws = new Board();
  const slots = new Board();
  const addScrew = (x, y, z, r, rotY) => {
    const h = r * 0.46;
    const m = at(x, y, z, 0, rotY, 0);
    screws.turned([[0, 0], [r, 0], [r, h * 0.45, 1], [r * 0.75, h * 0.88, 0.6], [0, h]], 12, { at: m });
    slots.box(0, h + 0.001, 0, r * 0.8, 0.002, r * 0.2, { bevel: 0, at: m });
    slots.box(0, h + 0.001, 0, r * 0.2, 0.002, r * 0.8, { bevel: 0, at: m });
  };

  // Build each tier: hollow stepped violet foot ring + steel bolts + thick-walled clear acrylic drum
  // with a bold rolled lip and flat walkable top.
  const buildTier = (name, cx, y0, cz, rGlass, h, segs, boltCount, hasFloorPlate = false) => {
    const wall = 0.075;
    const topThick = 0.056;
    const rIn = rGlass - wall;
    const rFoot = rGlass + 0.13;
    const rRingIn = rIn - 0.045;
    const yTop = y0 + h;
    const m = at(cx, 0, cz);

    // 1. Hollow stepped violet foot RING (so you see right through stacked clear tiers!)
    const foot = new Board();
    foot.turned([
      [rRingIn, y0],
      [rFoot - 0.022, y0, 0.6],
      [rFoot, y0 + 0.02, 1.0],
      [rFoot, y0 + 0.075, 1.0],
      [rFoot - 0.025, y0 + 0.098, 0.95],
      [rGlass + 0.036, y0 + 0.104, 0.5],
      [rGlass + 0.030, y0 + 0.142, 0.85],
      [rGlass + 0.008, y0 + 0.154, 0.95],
      [rIn - 0.006, y0 + 0.154, 0.6],
      [rIn - 0.014, y0 + 0.095, 0.5],
      [rRingIn + 0.015, y0 + 0.085, 0.7],
      [rRingIn, y0 + 0.068, 0.8],
      [rRingIn, y0],
    ], segs, { at: m });
    parts.push(foot.take('violet', `${name}-foot`));

    // On the lowest tier, a thin recessed dark-purple base floor plate seals the trapped slime inside
    if (hasFloorPlate) {
      const baseFloor = new Board();
      baseFloor.turned([
        [0, y0 + 0.005],
        [rRingIn + 0.02, y0 + 0.005],
        [rRingIn + 0.02, y0 + 0.038],
        [0, y0 + 0.038],
      ], segs, { at: m });
      parts.push(baseFloor.take('floor', `${name}-floor`));
    }

    // Steel mounting bolts around the violet foot ring flange
    const boltR = rGlass + 0.078;
    const boltY = y0 + 0.099;
    for (let i = 0; i < boltCount; i++) {
      const a = (i / boltCount) * Math.PI * 2 + Math.PI / boltCount;
      addScrew(cx + Math.cos(a) * boltR, boltY, cz + Math.sin(a) * boltR, 0.038, a);
    }

    // 2. Single closed thick-walled clear acrylic platform with a bold rolled lip & flat walkable top
    const glass = new Board();
    const lip = 0.042;
    glass.turned([
      [0, yTop - topThick],
      [rIn - 0.04, yTop - topThick, 0.3],
      [rIn, yTop - topThick - 0.028, 0.6],
      [rIn, y0 + 0.09, 0.4],
      [rIn + 0.015, y0 + 0.075],
      [rGlass - 0.012, y0 + 0.075],
      [rGlass, y0 + 0.095, 0.5],
      [rGlass, yTop - lip, 0.5],
      // Bold rolled lip catching a crisp specular ring around every tier
      [rGlass + 0.022, yTop - lip * 0.72, 0.85],
      [rGlass + 0.028, yTop - lip * 0.36, 1.0],
      [rGlass + 0.018, yTop - lip * 0.04, 1.0],
      [rGlass - 0.014, yTop + 0.012, 0.95],
      [rGlass - 0.052, yTop + 0.002, 0.75],
      [rGlass - 0.085, yTop, 0.4],
      [0, yTop],
    ], segs, { at: m });
    parts.push(glass.take('clear', `${name}-glass`));

    // Subtle lilac inner gasket ring seated inside the violet collar
    const trim = new Board();
    trim.turned([
      [rIn - 0.02, y0 + 0.085],
      [rIn - 0.003, y0 + 0.085],
      [rIn - 0.003, y0 + 0.145, 0.8],
      [rIn - 0.02, y0 + 0.145, 0.8],
      [rIn - 0.02, y0 + 0.085],
    ], Math.max(24, segs - 10), { at: m });
    parts.push(trim.take('lilac', `${name}-trim`));
  };

  // THREE STAGGERED ROUND CLEAR PLATFORMS (every upper violet foot ring sits 100% inside the flat top below)
  // Tier 1 (lowest, widest): rGlass = 1.65 (foot r = 1.78 -> 3.56 m), flat top r ~ 1.56, h = 0.42 m
  buildTier('tier1', 0.0, 0.0, 0.0, 1.65, 0.42, 44, 8, true);
  // Tier 2 (middle): dist from Tier 1 = 0.28 m; rFoot = 1.19 -> max reach 1.47 < 1.56 m (clean margin all around!)
  buildTier('tier2', -0.24, 0.42, -0.15, 1.06, 0.39, 40, 6, false);
  // Tier 3 (top): dist from Tier 2 = 0.22 m; rFoot = 0.73 -> max reach 0.95 < 0.98 m (clean margin all around!)
  buildTier('tier3', -0.43, 0.81, -0.26, 0.60, 0.37, 36, 4, false);

  parts.push(screws.take('steel', 'foot-bolts'));
  parts.push(slots.take('dark', 'foot-bolt-slots'));

  // A LITTLE SLIME TRAPPED INSIDE THE LOWEST PLATFORM
  // Organic glowing pool pressed softly against Tier 1's front-right inner wall with a plump central bubble mound
  const rSlimeMax = 1.54;
  const ySlimeBot = 0.036;
  const slimeBlobs = [
    [0.82, 0.14, 0.62, 0.38],
    [1.12, 0.14, 0.18, 0.32],
    [0.36, 0.14, 1.02, 0.32],
    [0.72, 0.23, 0.68, 0.24],
    [0.98, 0.20, 0.30, 0.21],
    [0.32, 0.13, 0.42, 0.32],
    [0.92, 0.13, -0.32, 0.29],
    [-0.14, 0.12, 0.88, 0.26],
    [0.10, 0.13, -0.18, 0.28],
  ];
  const smoothMax = (a, b, k) => -melt(-a, -b, k);
  const slimeField = (x, y, z) => {
    const r = Math.hypot(x, z);
    let d = ball(x, y, z, slimeBlobs[0][0], slimeBlobs[0][1], slimeBlobs[0][2], slimeBlobs[0][3]);
    for (let i = 1; i < slimeBlobs.length; i++) {
      const [cx, cy, cz, rad] = slimeBlobs[i];
      d = melt(d, ball(x, y, z, cx, cy, cz, rad), 0.26);
    }
    d += (noise(x * 2.2 + 0.7, y * 2.2, z * 2.2 + 3.1) - 0.5) * 0.014;
    // Smoothly press against Tier 1's inner glass wall and rest on its floor
    d = smoothMax(d, r - rSlimeMax, 0.18);
    d = smoothMax(d, y - 0.33, 0.12);
    d = smoothMax(d, ySlimeBot - y, 0.08);
    return d;
  };
  parts.push(
    soft(
      'slime',
      'trapped-slime',
      slimeField,
      [[-0.60, ySlimeBot - 0.06, -0.80], [1.62, 0.38, 1.58]],
      0.095
    )
  );

  return { parts };
}
