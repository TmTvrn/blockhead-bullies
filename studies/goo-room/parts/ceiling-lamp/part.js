// The great overhead ceiling lamp of the goo room: a wide, stepped violet shade with grouped
// cooling ribs, a bright cool-white lamp disc set deep inside a brushed steel reflector,
// a thick-walled domed clear cover held by 3 steel clips, hung on three angled steel rods
// from an open ceiling mounting ring.
// Origin (0, 0, 0) is the center of the ceiling mounting ring where it fastens; hangs to y = -1.38.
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
    [0.27, -0.09],
    [0.45, -0.09, 0.8],
    [0.48, -0.045, 1],
    [0.48, 0.0, 0.9],
    [0.26, 0.0, 0.8],
    [0.24, -0.045, 0.9],
    [0.27, -0.09],
  ], 40);

  // Inner steel accent lip on the mounting ring
  bSteel.turned([
    [0.24, -0.07],
    [0.27, -0.07, 0.7],
    [0.27, -0.02, 0.9],
    [0.24, -0.02, 0.7],
    [0.24, -0.07],
  ], 24);

  // Small central conduit boss + braided black power cable dropping cleanly into the lamp crown
  bBlack.turned([
    [0, -0.14],
    [0.09, -0.14, 0.8],
    [0.11, -0.08, 1],
    [0.11, -0.01, 0.7],
    [0, -0.01],
  ], 16);

  bBlack.hose([
    [0, -0.13, 0],
    [0.025, -0.25, 0.015],
    [-0.02, -0.39, -0.015],
    [0, -0.52, 0],
  ], 0.028, 10);

  // 2. Wide, stepped violet shade (y = -0.50 down to -1.14, outer diameter 2.34 m)
  // Bold stepped tiers with crisp beveled shoulders and a deep inner reflector cavity.
  bViolet.turned([
    [0.64, -0.76],
    [0.98, -1.08, 0.6],
    [1.06, -1.14, 0.9],
    [1.14, -1.14, 1],
    [1.17, -1.09, 1],
    [1.17, -1.01, 0.8],
    [0.93, -0.87, 0.6],
    [0.93, -0.78, 1],
    [0.86, -0.74, 0.9],
    [0.68, -0.70, 0.5],
    [0.68, -0.60, 1],
    [0.58, -0.54, 0.9],
    [0.42, -0.51, 0.6],
    [0.36, -0.47, 0.9],
    [0, -0.47],
  ], 44);

  // Top dark thermal vent cap / conduit gland on the crown of the shade
  bBlack.turned([
    [0, -0.48],
    [0.25, -0.48, 0.5],
    [0.22, -0.42, 0.9],
    [0.11, -0.41, 0.7],
    [0.08, -0.36, 0.9],
    [0, -0.36],
  ], 20);

  // Crisp brushed steel stepped accent ring around the middle tier seam
  bSteel.turned([
    [0.87, -0.78],
    [0.95, -0.78, 0.8],
    [0.95, -0.74, 1],
    [0.87, -0.74, 0.8],
    [0.87, -0.78],
  ], 40);

  // 3. Sculpted radial cooling ribs grouped in 3 clusters of 3 (9 ribs total)
  // Positioned cleanly in the calm bays BETWEEN the 3 rod anchor lugs, seated strictly on
  // the middle stepped terrace with crisp clearance from both the upper crown and steel ring.
  for (let g = 0; g < 3; g++) {
    const baseA = (g / 3) * Math.PI * 2 + Math.PI / 2; // centered between rod angles (30°, 150°, 270°)
    for (const off of [-0.24, 0, 0.24]) {
      const a = baseA + off;
      const mRib = at(Math.sin(a) * 0.68, -0.68, Math.cos(a) * 0.68, 0, a, 0)
        .multiply(new T.Matrix4().makeRotationX(0.32));
      bBlack.box(0, 0, 0, 0.060, 0.14, 0.30, { bevel: 0.014, at: mRib });
    }
  }

  // 4. Deep-set inner brushed steel reflector cone + luminous `lamp` disc
  bSteel.turned([
    [0.96, -1.11, 0.9],
    [0.99, -1.09, 0.7],
    [0.64, -0.78, 0.5],
    [0.61, -0.80, 0.5],
    [0.96, -1.11],
  ], 36);

  // Deep-set glowing cool-white `lamp` disc (set deep inside the stepped shade, softly crowned
  // so its cool light shines clearly through the domed clear cover from every side)
  bLamp.turned([
    [0, -0.96],
    [0.44, -0.94, 0.4],
    [0.63, -0.86, 0.8],
    [0.63, -0.76],
    [0, -0.76],
  ], 32);

  // Dark inner bezel ring framing the deep-set lamp disc
  bBlack.turned([
    [0.62, -0.87],
    [0.69, -0.87, 0.6],
    [0.69, -0.78, 0.8],
    [0.62, -0.78],
  ], 24);

  // 5. Thick-walled domed `clear` protective cover dropping proudly below the shade rim
  // Seated in a black rubber gasket ring inside the bottom rim.
  bBlack.turned([
    [0.99, -1.15],
    [1.06, -1.15, 0.7],
    [1.06, -1.09, 0.7],
    [0.99, -1.09],
  ], 28);

  const coverPts = [];
  const R_COV = 1.02;
  const WALL = 0.036;
  const steps = 5;
  // Outer dome from center bottom (y = -1.37) sweeping gracefully up to the rim (y = -1.10)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const rad = Math.sin(t * Math.PI * 0.5) * R_COV;
    const y = -1.37 + (1 - Math.cos(t * Math.PI * 0.5)) * 0.25;
    coverPts.push([rad, y, i === steps ? 0.9 : 0.2]);
  }
  coverPts.push([R_COV, -1.09, 0.9]);
  coverPts.push([R_COV - WALL, -1.09, 0.6]);
  // Inner dome from rim back down to center
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const rad = Math.sin(t * Math.PI * 0.5) * (R_COV - WALL);
    const y = -1.37 + WALL + (1 - Math.cos(t * Math.PI * 0.5)) * (0.25 - WALL * 0.35);
    coverPts.push([rad, y, 0.1]);
  }
  bClear.turned(coverPts, 40);

  // 6. Three angled steel suspension rods from the open ceiling ring down to violet anchor lugs
  // on the shade shoulder, with coaxial turned ferrules and 3 rim-hugging retaining clips.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6; // 30°, 150°, 270°
    const sx = Math.sin(a), cz = Math.cos(a);
    const pTop = [sx * 0.36, -0.07, cz * 0.36];
    const pBot = [sx * 0.71, -0.63, cz * 0.71];
    const rodDir = new T.Vector3(pBot[0] - pTop[0], pBot[1] - pTop[1], pBot[2] - pTop[2]).normalize();

    // Radial black spider spoke inside the open ceiling ring connecting ring to central hub
    bBlack.box(0, 0, 0, 0.048, 0.045, 0.20, {
      bevel: 0.008,
      at: at(sx * 0.17, -0.05, cz * 0.17, 0, a, 0),
    });

    // Angled steel suspension rod (16 sides, substantial radius)
    bSteel.hose([pTop, pBot], 0.030, 16);

    // Top black clevis mount on ceiling ring + coaxial steel ferrule along the rod axis
    bBlack.box(0, 0, 0, 0.10, 0.09, 0.13, { bevel: 0.014, at: at(pTop[0], -0.08, pTop[2], 0, a, 0) });
    const fTopPos = [pTop[0] + rodDir.x * 0.04, pTop[1] + rodDir.y * 0.04, pTop[2] + rodDir.z * 0.04];
    bSteel.turned([
      [0.030, 0],
      [0.050, 0, 0.8],
      [0.050, 0.09, 1],
      [0.030, 0.09],
    ], 16, { at: alignY(fTopPos, rodDir) });

    // Bottom violet anchor lug on the shade shoulder + coaxial steel turnbuckle collar
    bViolet.box(0, 0, 0, 0.15, 0.13, 0.17, { bevel: 0.02, at: at(pBot[0], pBot[1], pBot[2], 0, a, 0) });
    const fBotPos = [pBot[0] - rodDir.x * 0.13, pBot[1] - rodDir.y * 0.13, pBot[2] - rodDir.z * 0.13];
    bSteel.turned([
      [0.030, 0],
      [0.052, 0, 0.8],
      [0.052, 0.10, 1],
      [0.030, 0.10],
    ], 16, { at: alignY(fBotPos, rodDir) });

    // Rim-hugging steel latch clip wrapping neatly over the shade lip onto the clear dome rim
    const mClip = at(sx * 1.07, -1.135, cz * 1.07, 0, a, 0)
      .multiply(new T.Matrix4().makeRotationX(-0.32));
    bSteel.box(0, 0, 0, 0.10, 0.055, 0.16, { bevel: 0.012, at: mClip });

    // Ceiling ring mounting bolt offset 60 deg from the rod
    const ba = a + Math.PI / 3;
    bSteel.turned([
      [0, -0.11],
      [0.036, -0.11, 1],
      [0.036, -0.085, 0.8],
      [0, -0.085],
    ], 16, { at: at(Math.sin(ba) * 0.36, 0, Math.cos(ba) * 0.36, 0, 0, 0) });
  }

  parts.push(bViolet.take('violet', 'stepped-shade'));
  parts.push(bBlack.take('black', 'ribs-and-hardware'));
  parts.push(bSteel.take('steel', 'rods-and-reflector'));
  parts.push(bClear.take('clear', 'clear-cover'));
  parts.push(bLamp.take('lamp', 'lamp-disc'));

  return { parts };
}
