// Left side wall of the goo room (mirrored by the director for the right side).
// Matches Gemini 6's `hall` architectural language: tall `wall` panels, deep `black` seams,
// low `lilac` foot wall, quiet upper two-thirds, and one 3 m round violet-framed opening at floor height.
// Faces +x. Origin: middle of the foot (y = 0, z = 0).
export const info = { id: 'side-wall', size: [2, 12, 20], triangles: 12000 };

const { cos, sin, PI, acos } = Math;

// Build a CCW arched portal outline sitting flat on y = yFloor, rising to a circular arch of radius R centered at (0, cy)
function archOutline(R, cy, yFloor, segs = 40) {
  const dy = yFloor - cy;
  const startAng = Math.asin(Math.max(-0.98, Math.min(0.98, dy / R))); // negative angle on right (+x)
  const endAng = PI - startAng; // mirror angle on left (-x)
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const a = startAng + (i / segs) * (endAng - startAng);
    pts.push([cos(a) * R, cy + sin(a) * R]);
  }
  return pts;
}

// Build a CCW circle outline
function ringOutline(R, cy, segs = 48) {
  const pts = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * PI * 2;
    pts.push([cos(a) * R, cy + sin(a) * R]);
  }
  return pts;
}

export function make({ Board, at, screw, skin }) {
  const parts = [];
  const H = 12.0;          // exact 12.0 m height
  const L = 20.0;          // exact 20.0 m length along z
  const N_BAYS = 5;        // 5 bays of 4.0 m each -> matches hall's ~3.8 m panel rhythm
  const bayW = L / N_BAYS; // 4.0 m
  const seamGap = 0.16;    // matches hall's 0.16 m vertical black seams
  const panelW = bayW - seamGap; // 3.84 m

  // Round opening: 3.0 m clear diameter (r = 1.50 m) at floor height, centered at z = 0
  const doorY = 1.60;      // bottom of clear circle sits at y = 0.10 m (walkable threshold)
  const doorR = 1.50;      // exact 3.0 m across
  const frameOuterR = 1.92;

  // Rotation helpers:
  // `faceX` maps plate local +z -> +x, local +x -> -z, local +y -> +y (facing +x into room)
  const faceX = (x, y, z) => at(x, y, z, 0, PI / 2, 0);
  // `latheX` maps lathe +y -> +x
  const latheX = (x, y, z) => at(x, y, z, 0, 0, -PI / 2);

  const bWall = new Board();
  const bBlack = new Board();
  const bViolet = new Board();
  const bLilac = new Board();
  const bSteel = new Board();
  const bAmber = new Board();

  // =========================================================================
  // 1. FIVE TALL `wall` PANELS, CORNICE, PLINTH, BACK RIBS & `black` SEAMS
  // =========================================================================
  const panelX0 = -0.10;
  const panelX1 = 0.24;
  const panelMidX = (panelX0 + panelX1) / 2; // 0.07
  const panelThick = panelX1 - panelX0;      // 0.34 m (matches hall)
  const panelBotY = 0.30;
  const panelTopY = H - 0.54;                // 11.46 m
  const panelH = panelTopY - panelBotY;

  // Four solid flanking panels (bays 0, 1, 3, 4)
  for (let i = 0; i < N_BAYS; i++) {
    if (i === 2) continue;
    const zc = -L / 2 + (i + 0.5) * bayW;
    bWall.box(panelMidX, panelBotY + panelH / 2, zc, panelThick, panelH, panelW, { bevel: 0.04 });
  }

  // Center bay panel (bay 2, z = -1.92..+1.92) cut with a real 3.08 m circular doorway hole
  const centerOuter = [
    [-panelW / 2, 0.0],
    [panelW / 2, 0.0],
    [panelW / 2, panelTopY],
    [-panelW / 2, panelTopY],
  ];
  const wallHole = ringOutline(doorR + 0.04, doorY, 40);
  bWall.plate(centerOuter, panelX0, panelX1, { bevel: 0.04, at: faceX(0, 0, 0) }, [wallHole]);

  // Quiet top cornice / header beam running full 20.0 m length (matches hall)
  bWall.box(0.14, H - 0.27, 0, 0.74, 0.54, L, { bevel: 0.04 });

  // Bottom plinth along floor, stopping cleanly on both sides of the doorway
  const plinthEdgeZ = frameOuterR - 0.14; // 1.78 m
  const sideLen = L / 2 - plinthEdgeZ;    // 8.22 m
  for (const s of [-1, 1]) {
    const zc = s * (plinthEdgeZ + sideLen / 2);
    bWall.box(0.10, 0.15, zc, 0.64, 0.30, sideLen, { bevel: 0.03 });
  }

  // Deep `black` vertical seams recessed behind the 4 panel gaps (z = -6, -2, +2, +6)
  for (const zSeam of [-6, -2, 2, 6]) {
    bBlack.box(-0.18, H / 2, zSeam, 0.20, H - 0.16, seamGap + 0.24, { bevel: 0.015 });
  }

  // Finished back side (-x): structural vertical `wall` ribs aligned with the 4 seams
  for (const zRib of [-6, -2, 2, 6]) {
    bWall.box(-0.36, H / 2, zRib, 0.40, H - 0.40, 0.42, { bevel: 0.04 });
  }

  // =========================================================================
  // 2. LOW `lilac` FOOT WALL (matching hall's exact profile, stopping cleanly at doorway)
  // =========================================================================
  const lilacX0 = 0.24;
  const lilacH = 1.28;
  const lilacProfile = [
    [0.0, 0.08],
    [0.32, 0.08],
    [0.38, 0.18],
    [0.38, lilacH - 0.14],
    [0.44, lilacH - 0.05],
    [0.44, lilacH + 0.06],
    [0.36, lilacH + 0.15],
    [0.08, lilacH + 0.15],
    [0.0, lilacH + 0.08],
    [0.0, 0.08],
  ];
  const lilacStartZ = frameOuterR - 0.04; // 1.88 m (tucks snugly into violet doorway side)
  const lilacEndZ = L / 2 - 0.06;         // 9.94 m (keeps total z exact 20.00 m)

  for (const s of [-1, 1]) {
    const zA = s < 0 ? -lilacEndZ : lilacStartZ;
    const zB = s < 0 ? -lilacStartZ : lilacEndZ;
    parts.push(skin('lilac', s < 0 ? 'low-lilac-left' : 'low-lilac-right', (u, v) => {
      const z = zB + (zA - zB) * u;
      const pf = v * (lilacProfile.length - 1);
      const idx = Math.min(lilacProfile.length - 2, Math.floor(pf));
      const f = pf - idx;
      const p0 = lilacProfile[idx], p1 = lilacProfile[idx + 1];
      const off = p0[0] + (p1[0] - p0[0]) * f;
      const y = p0[1] + (p1[1] - p0[1]) * f;
      return [lilacX0 + off, y, z];
    }, 10, lilacProfile.length - 1));

    // Solid beveled end caps at both ends of each lilac foot wall segment
    for (const zCap of [zA, zB]) {
      bLilac.box(lilacX0 + 0.21, (lilacH + 0.06) / 2 + 0.08, zCap, 0.42, lilacH + 0.06, 0.12, { bevel: 0.03 });
    }
  }

  // =========================================================================
  // 3. LARGE 3 M ROUND OPENING WITH HEAVY VIOLET BULKHEAD FRAME (flat on y = 0)
  // =========================================================================
  // Built as layered flat-bottomed arched bulkhead plates so NOTHING pokes below y = 0!
  const boreHole = ringOutline(doorR, doorY, 48);

  // 3a. Main outer stepped violet bulkhead flange (extends cleanly from back -0.44 to front +0.44)
  const outerArch = archOutline(frameOuterR, doorY, 0.0, 44);
  bViolet.plate(outerArch, -0.44, 0.44, { bevel: 0.045, at: faceX(0, 0, 0) }, [boreHole]);

  // 3b. Protruding front violet portal collar (x = +0.40 to +0.76, crisp stepped silhouette)
  const collarArch = archOutline(doorR + 0.25, doorY, 0.0, 44);
  bViolet.plate(collarArch, 0.40, 0.76, { bevel: 0.04, at: faceX(0, 0, 0) }, [boreHole]);

  // 3c. Deep matte black inner tunnel liner (turned ring, 100% open pass-through, strictly above y = 0)
  bBlack.turned([
    [doorR - 0.015, -0.34],
    [doorR + 0.01, -0.34],
    [doorR + 0.01, 0.68],
    [doorR - 0.015, 0.68, 0.8],
    [doorR - 0.025, 0.62, 1.0],
    [doorR - 0.025, -0.28, 1.0],
    [doorR - 0.015, -0.34],
  ], 48, { at: latheX(0, doorY, 0) });

  // 3d. Brushed steel portal rim trim ring around the front opening lip (outer r = 1.59 -> y_min = 0.01 >= 0)
  bSteel.turned([
    [doorR + 0.01, 0.74],
    [doorR + 0.09, 0.74, 0.7],
    [doorR + 0.09, 0.79, 1.0],
    [doorR + 0.03, 0.80, 1.0],
    [doorR, 0.77, 0.7],
  ], 48, { at: latheX(0, doorY, 0) });

  // =========================================================================
  // 4. WALKABLE FLOOR THRESHOLD SILL & BOLTED PORTAL HARDWARE (floor-level only)
  // =========================================================================
  // Flat walkable threshold deck crossing the bottom of the 3 m doorway (y = 0..0.12)
  bBlack.box(0.18, 0.06, 0, 1.32, 0.12, 1.88, { bevel: 0.02 });
  // Brushed steel threshold tread plate on top of the sill
  bSteel.box(0.18, 0.125, 0, 1.18, 0.032, 1.66, { bevel: 0.008 });
  // Subtle ramped steel entry lips on front (+x) and back (-x)
  bSteel.box(0.80, 0.04, 0, 0.16, 0.08, 1.60, { bevel: 0.015 });
  bSteel.box(-0.46, 0.04, 0, 0.16, 0.08, 1.60, { bevel: 0.015 });

  // Heavy violet doorway foot gusset plinths tying the lower sides of the round frame into the floor
  for (const s of [-1, 1]) {
    bViolet.box(0.24, 0.34, s * 1.68, 0.84, 0.68, 0.48, { bevel: 0.035 });
  }

  // Six cross-slot steel screws grouped in 3 pairs around the upper-side violet bulkhead flange (facing +x)
  const screwDegs = [22, 36, 82, 98, 144, 158];
  const screwR = 1.82;
  for (const deg of screwDegs) {
    const a = (deg * PI) / 180;
    const sy = doorY + sin(a) * screwR;
    const sz = cos(a) * screwR;
    screw(parts, 0.44, sy, sz, 0.068, 0, 0, -PI / 2);
  }

  // Two warm amber portal marker lamps flanking the doorway at mid-low height (y = 1.86 m)
  for (const s of [-1, 1]) {
    const ly = doorY + 0.26;
    const lz = s * 1.81;
    // Steel housing bezel
    bSteel.turned([
      [0.07, 0.43],
      [0.125, 0.43, 0.7],
      [0.125, 0.52, 0.9],
      [0.100, 0.55, 1.0],
      [0.07, 0.55],
    ], 18, { at: latheX(0, ly, lz) });
    // Glowing amber dome
    bAmber.turned([
      [0, 0.51],
      [0.082, 0.51],
      [0.078, 0.56, 0.6],
      [0.052, 0.60, 0.9],
      [0, 0.61],
    ], 16, { at: latheX(0, ly, lz) });
  }

  parts.push(bWall.take('wall', 'wall-panels'));
  parts.push(bBlack.take('black', 'seams-and-liner'));
  parts.push(bViolet.take('violet', 'doorway-frame'));
  parts.push(bLilac.take('lilac', 'lilac-caps'));
  parts.push(bSteel.take('steel', 'threshold-and-trim'));
  parts.push(bAmber.take('amber', 'portal-lamps'));

  return { parts };
}
