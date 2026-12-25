// The great overhead ceiling lamp of the goo room: a wide, stepped violet shade with tall
// grouped cooling ribs, a bright cool-white lamp disc set deep inside a brushed steel reflector,
// a full thick-walled domed clear cover held by 3 steel clips, hung on three long angled steel
// rods from an open ceiling mounting ring.
// Origin (0, 0, 0) is the center of the ceiling mounting ring where it fastens; hangs to y = -1.39.
export const info = { id: 'ceiling-lamp', size: [2.4, 1.4, 2.4], triangles: 8000 };

export function make({ Board, at, T }) {
  const parts = [];
  const bViolet = new Board();
  const bBlack = new Board();
  const bSteel = new Board();
  const bClear = new Board();
  const bLamp = new Board();

  // Helper: matrix placing a Y-axis lathe part at `pos` oriented along unit direction `dir`
  const alignY = (pos, dir) => {
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize());
    return new T.Matrix4().compose(new T.Vector3(...pos), q, new T.Vector3(1, 1, 1));
  };

  // 1. Open ceiling mounting ring at y = 0 (true hollow ring with 3 radial spider spokes)
  bViolet.turned([
    [0.27, -0.08],
    [0.44, -0.08, 0.8],
    [0.47, -0.04, 1],
    [0.47, 0.0, 0.9],
    [0.26, 0.0, 0.8],
    [0.24, -0.04, 0.9],
    [0.27, -0.08],
  ], 40);

  // Inner steel accent lip on the mounting ring
  bSteel.turned([
    [0.24, -0.065],
    [0.27, -0.065, 0.7],
    [0.27, -0.015, 0.9],
    [0.24, -0.015, 0.7],
    [0.24, -0.065],
  ], 24);

  // Small central conduit boss + braided black power cable dropping into the lower crown
  bBlack.turned([
    [0, -0.12],
    [0.085, -0.12, 0.8],
    [0.105, -0.07, 1],
    [0.105, -0.01, 0.7],
    [0, -0.01],
  ], 16);

  bBlack.hose([
    [0, -0.11, 0],
    [0.03, -0.27, 0.02],
    [-0.025, -0.46, -0.02],
    [0, -0.63, 0],
  ], 0.026, 10);

  // 2. Wide, stepped violet shade (y = -0.61 down to -1.11, outer diameter 2.34 m)
  // Trimmer crown gives the 3 steel rods a longer, cleaner hanging drop while keeping bold steps.
  bViolet.turned([
    [0.64, -0.82],
    [0.98, -1.06, 0.6],
    [1.06, -1.11, 0.9],
    [1.14, -1.11, 1],
    [1.17, -1.06, 1],
    [1.17, -0.99, 0.8],
    [0.94, -0.88, 0.6],
    [0.94, -0.81, 1],
    [0.86, -0.77, 0.9],
    [0.68, -0.74, 0.5],
    [0.68, -0.67, 1],
    [0.54, -0.63, 0.9],
    [0.36, -0.60, 0.9],
    [0, -0.60],
  ], 44);

  // Top dark thermal vent cap / conduit gland on the crown of the shade
  bBlack.turned([
    [0, -0.61],
    [0.23, -0.61, 0.5],
    [0.20, -0.55, 0.9],
    [0.10, -0.54, 0.7],
    [0.075, -0.50, 0.9],
    [0, -0.50],
  ], 20);

  // Crisp brushed steel stepped accent ring around the middle tier seam
  bSteel.turned([
    [0.88, -0.81],
    [0.96, -0.81, 0.8],
    [0.96, -0.77, 1],
    [0.88, -0.77, 0.8],
    [0.88, -0.81],
  ], 40);

  // 3. Taller, bolder radial cooling ribs grouped in 3 clusters of 3 (9 ribs total)
  // Positioned in the calm bays between the 3 rod mounts, rising proudly along the stepped dome
  // with crisp clearance inside the steel trim ring.
  for (let g = 0; g < 3; g++) {
    const baseA = (g / 3) * Math.PI * 2 + Math.PI / 2; // centered between rod angles (30°, 150°, 270°)
    for (const off of [-0.24, 0, 0.24]) {
      const a = baseA + off;
      const mRib = at(Math.sin(a) * 0.70, -0.70, Math.cos(a) * 0.70, 0, a, 0)
        .multiply(new T.Matrix4().makeRotationX(0.30));
      bBlack.box(0, 0, 0, 0.056, 0.19, 0.36, { bevel: 0.013, at: mRib });
    }
  }

  // 4. Deep-set inner brushed steel reflector cone + luminous `lamp` disc
  bSteel.turned([
    [0.96, -1.09, 0.9],
    [0.99, -1.07, 0.7],
    [0.66, -0.83, 0.5],
    [0.63, -0.85, 0.5],
    [0.96, -1.09],
  ], 36);

  // Deep-set glowing cool-white `lamp` disc with a plump luminous diffuser crown so its cool
  // white light reads clearly through the fuller convex clear dome even from horizontal angles.
  bLamp.turned([
    [0, -1.10],
    [0.36, -1.07, 0.3],
    [0.56, -0.99, 0.6],
    [0.65, -0.90, 0.8],
    [0.65, -0.82],
    [0, -0.82],
  ], 32);

  // Dark inner bezel ring framing the deep-set lamp disc
  bBlack.turned([
    [0.64, -0.92],
    [0.71, -0.92, 0.6],
    [0.71, -0.83, 0.8],
    [0.64, -0.83],
  ], 24);

  // 5. Full, thick-walled convex domed `clear` protective cover dropping boldly below the rim
  // (y = -1.06 down to -1.39 -> 0.28 m proud below the shade lip)
  bBlack.turned([
    [0.99, -1.12],
    [1.06, -1.12, 0.7],
    [1.06, -1.06, 0.7],
    [0.99, -1.06],
  ], 28);

  const coverPts = [];
  const R_COV = 1.02;
  const WALL = 0.038;
  const steps = 6;
  // Outer convex dome from center bottom (y = -1.39) sweeping gracefully up to the rim (y = -1.07)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const rad = Math.sin(t * Math.PI * 0.5) * R_COV;
    const y = -1.39 + (1 - Math.cos(t * Math.PI * 0.5)) * 0.31;
    coverPts.push([rad, y, i === steps ? 0.9 : 0.2]);
  }
  coverPts.push([R_COV, -1.055, 0.9]);
  coverPts.push([R_COV - WALL, -1.055, 0.6]);
  // Inner dome from rim back down to center
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const rad = Math.sin(t * Math.PI * 0.5) * (R_COV - WALL);
    const y = -1.39 + WALL + (1 - Math.cos(t * Math.PI * 0.5)) * (0.31 - WALL * 0.35);
    coverPts.push([rad, y, 0.1]);
  }
  bClear.turned(coverPts, 40);

  // 6. Three longer angled steel suspension rods from the open ceiling ring down to violet anchor
  // lugs on the shade shoulder, with coaxial turned ferrules and 3 rim-hugging retaining clips.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6; // 30°, 150°, 270°
    const sx = Math.sin(a), cz = Math.cos(a);
    const pTop = [sx * 0.36, -0.06, cz * 0.36];
    const pBot = [sx * 0.70, -0.71, cz * 0.70];
    const rodDir = new T.Vector3(pBot[0] - pTop[0], pBot[1] - pTop[1], pBot[2] - pTop[2]).normalize();

    // Radial black spider spoke inside the open ceiling ring connecting ring to central hub
    bBlack.box(0, 0, 0, 0.046, 0.042, 0.20, {
      bevel: 0.008,
      at: at(sx * 0.17, -0.045, cz * 0.17, 0, a, 0),
    });

    // Longer angled steel suspension rod (16 sides)
    bSteel.hose([pTop, pBot], 0.028, 16);

    // Top black clevis mount on ceiling ring + coaxial steel ferrule along the rod axis
    bBlack.box(0, 0, 0, 0.095, 0.085, 0.125, { bevel: 0.013, at: at(pTop[0], -0.07, pTop[2], 0, a, 0) });
    const fTopPos = [pTop[0] + rodDir.x * 0.04, pTop[1] + rodDir.y * 0.04, pTop[2] + rodDir.z * 0.04];
    bSteel.turned([
      [0.028, 0],
      [0.048, 0, 0.8],
      [0.048, 0.09, 1],
      [0.028, 0.09],
    ], 16, { at: alignY(fTopPos, rodDir) });

    // Bottom violet anchor lug on the shade shoulder + coaxial steel turnbuckle collar
    bViolet.box(0, 0, 0, 0.145, 0.12, 0.165, { bevel: 0.018, at: at(pBot[0], pBot[1], pBot[2], 0, a, 0) });
    const fBotPos = [pBot[0] - rodDir.x * 0.13, pBot[1] - rodDir.y * 0.13, pBot[2] - rodDir.z * 0.13];
    bSteel.turned([
      [0.028, 0],
      [0.050, 0, 0.8],
      [0.050, 0.10, 1],
      [0.028, 0.10],
    ], 16, { at: alignY(fBotPos, rodDir) });

    // Rim-hugging steel latch clip wrapping neatly over the shade lip onto the clear dome rim
    const mClip = at(sx * 1.07, -1.11, cz * 1.07, 0, a, 0)
      .multiply(new T.Matrix4().makeRotationX(-0.34));
    bSteel.box(0, 0, 0, 0.10, 0.052, 0.155, { bevel: 0.012, at: mClip });

    // Ceiling ring mounting bolt offset 60 deg from the rod
    const ba = a + Math.PI / 3;
    bSteel.turned([
      [0, -0.10],
      [0.034, -0.10, 1],
      [0.034, -0.075, 0.8],
      [0, -0.075],
    ], 12, { at: at(Math.sin(ba) * 0.36, 0, Math.cos(ba) * 0.36, 0, 0, 0) });
  }

  parts.push(bViolet.take('violet', 'stepped-shade'));
  parts.push(bBlack.take('black', 'ribs-and-hardware'));
  parts.push(bSteel.take('steel', 'rods-and-reflector'));
  parts.push(bClear.take('clear', 'clear-cover'));
  parts.push(bLamp.take('lamp', 'lamp-disc'));

  return { parts };
}
