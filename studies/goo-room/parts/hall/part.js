// The tall, curved back wall of the goo room (34 m wide): quiet dusty blue-gray `wall` panels
// with deep `black` vertical seams, four slender floor-to-ceiling clear tubes pushed wide to keep
// the center behind the hero empty (three with low slime), a smooth low lilac wall along the foot,
// and one round skylight opening high up slightly left of center.
export const info = { id: 'hall', size: [34, 16, 5], triangles: 14000 };

export function make({ Board, at, T, noise, skin }) {
  const parts = [];
  const R = 52; // gentle concave arc radius (m) for 34 m span within 5 m depth
  const H = 15.8; // total height (m)
  const HALF_W = 16.95; // half chord width -> ~33.9 m total width
  const MAX_A = Math.asin(HALF_W / R);
  const ARC_CZ = R - 1.75;

  const arcPos = (a, rOffset = 0) => {
    const rad = R - rOffset;
    return [Math.sin(a) * rad, ARC_CZ - Math.cos(a) * rad];
  };
  const arcMat = (a, y, rOffset = 0) => {
    const [x, z] = arcPos(a, rOffset);
    return at(x, y, z, 0, -a, 0);
  };

  // 1. Tall curved wall: 9 grand upright panels all in `wall` (dusty blue-gray that takes mist)
  // with deep `black` vertical seams and calm upper two-thirds.
  const N_PANELS = 9;
  const dA = (2 * MAX_A) / N_PANELS;
  const chordW = 2 * R * Math.sin(dA / 2);

  // Continuous `black` seam backing shell (front & back skins) so deep vertical seams read in `black`
  parts.push(skin('black', 'seam-backing-front', (u, v) => {
    const a = -MAX_A + u * 2 * MAX_A;
    const [x, z] = arcPos(a, -0.04);
    return [x, 0.04 + v * (H - 0.08), z];
  }, N_PANELS, 1));
  parts.push(skin('wall', 'seam-backing-back', (u, v) => {
    const a = MAX_A - u * 2 * MAX_A;
    const [x, z] = arcPos(a, -0.34);
    return [x, 0.04 + v * (H - 0.08), z];
  }, N_PANELS, 1));

  const bWall = new Board();
  const bBlack = new Board();
  const bDark = new Board();
  const bLilac = new Board();
  const bViolet = new Board();
  const bSteel = new Board();
  const bClear = new Board();
  const bSlime = new Board();
  const bLamp = new Board();

  // All big tall upright panels in `wall`
  const panelGap = 0.16;
  for (let i = 0; i < N_PANELS; i++) {
    const a = -MAX_A + (i + 0.5) * dA;
    const w = chordW - panelGap;
    bWall.box(0, 0, 0, w, H - 0.86, 0.34, { bevel: 0.04, at: arcMat(a, 0.30 + (H - 0.86) / 2, 0.14) });
  }

  // Quiet top curved cornice / header beam and bottom plinth in `wall`
  for (let i = 0; i < N_PANELS; i++) {
    const a = -MAX_A + (i + 0.5) * dA;
    const w = chordW + 0.06;
    bWall.box(0, 0, 0, w, 0.54, 0.74, { bevel: 0.04, at: arcMat(a, H - 0.27, 0.22) });
    bWall.box(0, 0, 0, w, 0.30, 0.64, { bevel: 0.03, at: arcMat(a, 0.15, 0.18) });
  }

  // Finished back side: vertical `wall` structural ribs
  for (const idx of [1, 3, 5, 7]) {
    const a = -MAX_A + (idx + 0.5) * dA;
    bWall.box(0, 0, 0, 0.42, H - 0.4, 0.44, { bevel: 0.04, at: arcMat(a, H / 2, -0.44) });
  }

  // 2. Smooth low lilac curb/parapet wall along the foot (as seen at right edge of picture.jpg)
  const lilacR = 0.46;
  const lilacH = 1.28;
  const N_LILAC = 26;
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
  parts.push(skin('lilac', 'low-lilac-wall', (u, v) => {
    const a = -MAX_A + u * 2 * MAX_A;
    const pf = v * (lilacProfile.length - 1);
    const idx = Math.min(lilacProfile.length - 2, Math.floor(pf));
    const f = pf - idx;
    const p0 = lilacProfile[idx], p1 = lilacProfile[idx + 1];
    const off = p0[0] + (p1[0] - p0[0]) * f;
    const y = p0[1] + (p1[1] - p0[1]) * f;
    const [x, z] = arcPos(a, lilacR + off);
    return [x, y, z];
  }, N_LILAC, lilacProfile.length - 1));

  // Solid beveled end caps for the low lilac wall
  for (const side of [-1, 1]) {
    const a = side * MAX_A;
    bLilac.box(0, 0, 0, 0.12, lilacH + 0.06, 0.42, { bevel: 0.03, at: arcMat(a, (lilacH + 0.06) / 2 + 0.08, lilacR + 0.21) });
  }

  // 3. Four slender floor-to-ceiling clear tubes (a third thinner than before), with the two
  // inner tubes moved ~2 m further out so the ~16 m center behind the hero stays open and quiet.
  const tubes = [
    { a: -0.275, r: 0.53, slimeH: 2.55, wallOff: 1.54 },
    { a: -0.165, r: 0.43, slimeH: 1.70, wallOff: 1.42 },
    { a: 0.155, r: 0.47, slimeH: 2.15, wallOff: 1.46 },
    { a: 0.268, r: 0.56, slimeH: 0.0, wallOff: 1.56 },
  ];

  const bolt = (x, y, z, r = 0.042) => {
    const m = at(x, y, z, 0, 0, 0);
    bSteel.turned([
      [0, 0],
      [r, 0],
      [r, r * 0.55, 1],
      [0, r * 0.75],
    ], 12, { at: m });
  };

  for (let ti = 0; ti < tubes.length; ti++) {
    const t = tubes[ti];
    const [tx, tz] = arcPos(t.a, t.wallOff);
    const mBase = at(tx, 0, tz, 0, -t.a, 0);
    const r = t.r;
    const wallT = 0.042; // real clear plastic wall thickness

    // Clear tube with real outer and inner walls (40 sides for smooth silhouette > 0.5m)
    const y0 = 0.72;
    const y1 = H - 0.54;
    bClear.turned([
      [r - wallT, y0],
      [r, y0, 0.6],
      [r, y1, 0.6],
      [r - wallT, y1],
      [r - wallT, y0],
    ], 40, { at: mBase });

    // Heavy stepped violet floor collar / flanged base (proportioned to slender tubes)
    bViolet.turned([
      [0, 0],
      [r + 0.22, 0],
      [r + 0.21, 0.16, 1],
      [r + 0.11, 0.20, 0.5],
      [r + 0.11, 0.68, 0.8],
      [r + 0.16, 0.76, 1],
      [r + 0.02, 0.84, 0.8],
      [0, 0.74],
    ], 40, { at: mBase });

    // Dark rubber gasket ring where clear wall enters floor collar
    bBlack.turned([
      [r - 0.01, 0.82],
      [r + 0.04, 0.82, 0.5],
      [r + 0.04, 0.89, 0.9],
      [r - 0.01, 0.89],
    ], 24, { at: mBase });

    // Floor flange bolts (5 grouped around the visible front/sides of the base flange)
    for (let k = 0; k < 5; k++) {
      const ba = -t.a + (-1.2 + (k / 4) * 2.4);
      const br = r + 0.16;
      bolt(tx + Math.sin(ba) * br, 0.17, tz + Math.cos(ba) * br, 0.040);
    }

    // Lower retaining collar & wall bracket at y = 2.45 (keeps upper 2/3 completely quiet!)
    const yMid = 2.45;
    bViolet.turned([
      [r + 0.01, yMid - 0.11],
      [r + 0.10, yMid - 0.11, 0.9],
      [r + 0.10, yMid + 0.11, 0.9],
      [r + 0.01, yMid + 0.11],
    ], 32, { at: mBase });
    const span = t.wallOff - 0.18;
    bBlack.box(0, 0, -span / 2 - r * 0.45, 0.26, 0.19, span - r * 0.45, {
      bevel: 0.02,
      at: at(tx, yMid, tz, 0, -t.a, 0),
    });
    bViolet.box(0, 0, 0, 0.48, 0.44, 0.14, {
      bevel: 0.025,
      at: arcMat(t.a, yMid, 0.34),
    });

    // Ceiling collar at top of tube (bottom-to-top for outward normals)
    bViolet.turned([
      [0, H - 0.50],
      [r + 0.02, H - 0.58, 0.6],
      [r + 0.12, H - 0.54, 1],
      [r + 0.12, H - 0.20, 0.7],
      [r + 0.19, H - 0.13, 0.9],
      [r + 0.19, H],
      [0, H],
    ], 40, { at: mBase });

    // Low slime column inside selected tubes with a softly domed meniscus + rising bubble
    if (t.slimeH > 0) {
      const sr = r - wallT - 0.02;
      const sh = t.slimeH;
      const dome = 0.08 + 0.04 * noise(ti * 3.1, 1.7, 0.5);
      bSlime.turned([
        [0, 0.72],
        [sr, 0.72],
        [sr, sh - 0.05, 0.4],
        [sr * 0.92, sh + 0.04, 0.8],
        [sr * 0.48, sh + dome, 0.4],
        [0, sh + dome * 0.92],
      ], 28, { at: mBase });
      const br = 0.11 + 0.03 * (ti % 2);
      const bx = (ti % 2 === 0 ? 0.22 : -0.18) * sr;
      const bz = 0.24 * sr;
      bSlime.turned([
        [0, sh],
        [br, sh],
        [br * 0.82, sh + br * 0.65, 0.7],
        [0, sh + br * 0.95],
      ], 16, { at: at(tx + bx, 0, tz + bz, 0, -t.a, 0) });
    }
  }

  // Floor-level grouped transfer pipe linking the left pair of tube bases (y = 0.44)
  const [t0x, t0z] = arcPos(tubes[0].a, tubes[0].wallOff);
  const [t1x, t1z] = arcPos(tubes[1].a, tubes[1].wallOff);
  const [tmX, tmZ] = arcPos((tubes[0].a + tubes[1].a) / 2, (tubes[0].wallOff + tubes[1].wallOff) / 2 - 0.06);
  bViolet.hose([[t0x, 0.44, t0z], [tmX, 0.44, tmZ], [t1x, 0.44, t1z]], 0.10, 14);

  // 4. Round skylight opening high up, slightly left of center (x ≈ -1.85, y ≈ 13.5)
  const skyA = -0.036;
  const skyY = 13.45;
  const skyTilt = 0.14;
  const skyMat = arcMat(skyA, skyY, 0.60).multiply(new T.Matrix4().makeRotationX(Math.PI / 2 + skyTilt));

  // Outer bezel ring / skylight housing in `wall` so it blends calmly into the upper hall
  bWall.turned([
    [1.62, -0.34],
    [2.16, -0.34, 0.6],
    [2.16, 0.18, 0.9],
    [2.02, 0.34, 1],
    [1.72, 0.36, 1],
    [1.62, 0.22, 0.6],
    [1.62, -0.34],
  ], 40, { at: skyMat });

  // Deep dark recessed shaft behind the glowing lamp ring
  bDark.turned([
    [0, -0.32],
    [1.64, -0.32],
    [1.64, -0.18],
    [0, -0.18],
  ], 24, { at: skyMat });

  // Glowing cool-white `lamp` ring inside the round opening
  bLamp.turned([
    [1.08, -0.16],
    [1.58, -0.16],
    [1.58, 0.14, 0.8],
    [1.46, 0.24, 1],
    [1.18, 0.24, 1],
    [1.08, 0.12, 0.7],
    [1.08, -0.16],
  ], 40, { at: skyMat });

  // Crisp steel trim ring around the inner lip of the skylight bezel
  bSteel.turned([
    [1.58, 0.16],
    [1.68, 0.16, 0.8],
    [1.68, 0.28, 1],
    [1.58, 0.28, 0.8],
  ], 36, { at: skyMat });

  parts.push(bWall.take('wall', 'wall-panels'));
  parts.push(bBlack.take('black', 'seams-and-hardware'));
  parts.push(bDark.take('dark', 'skylight-recess'));
  parts.push(bLilac.take('lilac', 'lilac-caps'));
  parts.push(bViolet.take('violet', 'tube-collars'));
  parts.push(bSteel.take('steel', 'bolts-and-trim'));
  parts.push(bClear.take('clear', 'clear-tubes'));
  parts.push(bSlime.take('slime', 'tube-slime'));
  parts.push(bLamp.take('lamp', 'skylight-ring'));

  return { parts };
}
