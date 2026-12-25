// The tall, curved back wall of the goo room: quiet dark upright panels in black and floor
// with deep seams, four huge floor-to-ceiling clear tubes (three with low slime inside),
// a smooth low lilac wall along the foot, and one round skylight opening high up left of center.
export const info = { id: 'hall', size: [30, 16, 5], triangles: 14000 };

export function make({ Board, at, T, noise, skin }) {
  const parts = [];
  const R = 42; // gentle concave arc radius (m)
  const H = 15.8; // total height (m)
  const HALF_W = 14.7; // half chord width -> ~29.4 m total width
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

  // 1. Tall curved wall: 9 grand upright panels — calm dark `black` core bays framed by
  // `floor` outer wing bays, top cornice, and bottom plinth, with deep dark vertical seams.
  const N_PANELS = 9;
  const dA = (2 * MAX_A) / N_PANELS;
  const chordW = 2 * R * Math.sin(dA / 2);

  // Continuous dark backing shell (front & back skins) so deep vertical seams are pitch dark
  parts.push(skin('dark', 'seam-backing-front', (u, v) => {
    const a = -MAX_A + u * 2 * MAX_A;
    const [x, z] = arcPos(a, -0.04);
    return [x, 0.04 + v * (H - 0.08), z];
  }, N_PANELS, 1));
  parts.push(skin('dark', 'seam-backing-back', (u, v) => {
    const a = MAX_A - u * 2 * MAX_A;
    const [x, z] = arcPos(a, -0.34);
    return [x, 0.04 + v * (H - 0.08), z];
  }, N_PANELS, 1));

  const bFloor = new Board();
  const bBlack = new Board();
  const bDark = new Board();
  const bLilac = new Board();
  const bViolet = new Board();
  const bSteel = new Board();
  const bClear = new Board();
  const bSlime = new Board();
  const bLamp = new Board();

  // Tall upright panels (upper two-thirds completely calm and quiet)
  const panelGap = 0.16;
  for (let i = 0; i < N_PANELS; i++) {
    const a = -MAX_A + (i + 0.5) * dA;
    const isWing = i === 0 || i === N_PANELS - 1;
    const target = isWing ? bFloor : bBlack;
    const w = chordW - panelGap;
    const depth = isWing ? 0.30 : 0.34;
    const rOff = isWing ? 0.11 : 0.14;
    target.box(0, 0, 0, w, H - 0.86, depth, { bevel: 0.04, at: arcMat(a, 0.30 + (H - 0.86) / 2, rOff) });
  }

  // Quiet top curved cornice / header beam and bottom plinth
  for (let i = 0; i < N_PANELS; i++) {
    const a = -MAX_A + (i + 0.5) * dA;
    const w = chordW + 0.06;
    bFloor.box(0, 0, 0, w, 0.54, 0.78, { bevel: 0.04, at: arcMat(a, H - 0.27, 0.24) });
    bFloor.box(0, 0, 0, w, 0.30, 0.68, { bevel: 0.03, at: arcMat(a, 0.15, 0.18) });
  }

  // Finished back side: vertical `floor` structural ribs
  for (const idx of [1, 3, 5, 7]) {
    const a = -MAX_A + (idx + 0.5) * dA;
    bFloor.box(0, 0, 0, 0.42, H - 0.4, 0.44, { bevel: 0.04, at: arcMat(a, H / 2, -0.44) });
  }

  // 2. Smooth low lilac curb/parapet wall along the foot (as seen at right edge of picture.jpg)
  // Tucked cleanly behind the tubes with a lush rounded top lip and dark base shadow reveal.
  const lilacR = 0.46;
  const lilacH = 1.28;
  const N_LILAC = 24;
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

  // 3. Four huge floor-to-ceiling clear tubes, standing cleanly in front of the lilac wall,
  // asymmetrically spaced so center-left stays open for the skylight shaft.
  const tubes = [
    { a: -0.278, r: 0.80, slimeH: 2.70, wallOff: 1.78 },
    { a: -0.148, r: 0.64, slimeH: 1.80, wallOff: 1.62 },
    { a: 0.132, r: 0.70, slimeH: 2.25, wallOff: 1.68 },
    { a: 0.272, r: 0.84, slimeH: 0.0, wallOff: 1.82 },
  ];

  const bolt = (x, y, z, r = 0.055) => {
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
    const wallT = 0.06; // real clear plastic wall thickness

    // Clear tube with real outer and inner walls (40 sides for smooth silhouette > 0.5m)
    const y0 = 0.78;
    const y1 = H - 0.58;
    bClear.turned([
      [r - wallT, y0],
      [r, y0, 0.6],
      [r, y1, 0.6],
      [r - wallT, y1],
      [r - wallT, y0],
    ], 40, { at: mBase });

    // Heavy stepped violet floor collar / flanged base (details concentrated near the floor)
    bViolet.turned([
      [0, 0],
      [r + 0.32, 0],
      [r + 0.30, 0.18, 1],
      [r + 0.16, 0.22, 0.5],
      [r + 0.16, 0.74, 0.8],
      [r + 0.22, 0.84, 1],
      [r + 0.03, 0.92, 0.8],
      [0, 0.80],
    ], 40, { at: mBase });

    // Dark rubber gasket ring where clear wall enters floor collar
    bBlack.turned([
      [r - 0.01, 0.90],
      [r + 0.05, 0.90, 0.5],
      [r + 0.05, 0.98, 0.9],
      [r - 0.01, 0.98],
    ], 24, { at: mBase });

    // Floor flange bolts (5 grouped around the visible front/sides of the base flange)
    for (let k = 0; k < 5; k++) {
      const ba = -t.a + (-1.2 + (k / 4) * 2.4);
      const br = r + 0.23;
      bolt(tx + Math.sin(ba) * br, 0.19, tz + Math.cos(ba) * br, 0.055);
    }

    // Lower retaining collar & wall bracket at y = 2.55 (keeps upper 2/3 completely quiet!)
    const yMid = 2.55;
    bViolet.turned([
      [r + 0.01, yMid - 0.14],
      [r + 0.14, yMid - 0.14, 0.9],
      [r + 0.14, yMid + 0.14, 0.9],
      [r + 0.01, yMid + 0.14],
    ], 36, { at: mBase });
    const span = t.wallOff - 0.18;
    bBlack.box(0, 0, -span / 2 - r * 0.45, 0.34, 0.24, span - r * 0.45, {
      bevel: 0.025,
      at: at(tx, yMid, tz, 0, -t.a, 0),
    });
    bViolet.box(0, 0, 0, 0.62, 0.54, 0.16, {
      bevel: 0.03,
      at: arcMat(t.a, yMid, 0.34),
    });

    // Ceiling collar at top of tube (bottom-to-top for outward normals)
    bViolet.turned([
      [0, H - 0.54],
      [r + 0.02, H - 0.64, 0.6],
      [r + 0.16, H - 0.58, 1],
      [r + 0.16, H - 0.22, 0.7],
      [r + 0.26, H - 0.14, 0.9],
      [r + 0.26, H],
      [0, H],
    ], 40, { at: mBase });

    // Low slime column inside selected tubes with a softly domed meniscus + rising bubble
    if (t.slimeH > 0) {
      const sr = r - wallT - 0.025;
      const sh = t.slimeH;
      const dome = 0.10 + 0.05 * noise(ti * 3.1, 1.7, 0.5);
      bSlime.turned([
        [0, 0.78],
        [sr, 0.78],
        [sr, sh - 0.06, 0.4],
        [sr * 0.92, sh + 0.05, 0.8],
        [sr * 0.48, sh + dome, 0.4],
        [0, sh + dome * 0.92],
      ], 28, { at: mBase });
      const br = 0.16 + 0.04 * (ti % 2);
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

  // Floor-level grouped transfer pipe linking the left pair of tube bases (y = 0.48)
  const [t0x, t0z] = arcPos(tubes[0].a, tubes[0].wallOff);
  const [t1x, t1z] = arcPos(tubes[1].a, tubes[1].wallOff);
  const [tmX, tmZ] = arcPos((tubes[0].a + tubes[1].a) / 2, (tubes[0].wallOff + tubes[1].wallOff) / 2 - 0.08);
  bViolet.hose([[t0x, 0.48, t0z], [tmX, 0.48, tmZ], [t1x, 0.48, t1z]], 0.14, 16);

  // 4. Round skylight opening high up, slightly left of center (x ≈ -1.8, y ≈ 13.5)
  // Built as a true recessed opening: dark shaft inside, glowing `lamp` ring around the rim,
  // stepped dark outer housing, and crisp steel inner trim.
  const skyA = -0.044;
  const skyY = 13.45;
  const skyTilt = 0.14;
  const skyMat = arcMat(skyA, skyY, 0.60).multiply(new T.Matrix4().makeRotationX(Math.PI / 2 + skyTilt));

  // Heavy dark outer bezel ring / skylight housing
  bBlack.turned([
    [1.62, -0.34],
    [2.16, -0.34, 0.6],
    [2.16, 0.18, 0.9],
    [2.02, 0.34, 1],
    [1.72, 0.36, 1],
    [1.62, 0.22, 0.6],
    [1.62, -0.34],
  ], 40, { at: skyMat });

  // Deep dark recessed shaft behind the glowing lamp ring (no flat white cap!)
  bDark.turned([
    [0, -0.32],
    [1.64, -0.32],
    [1.64, -0.18],
    [0, -0.18],
  ], 24, { at: skyMat });

  // Glowing cool-white `lamp` ring inside the round opening (bold beveled luminous ring)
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

  parts.push(bFloor.take('floor', 'wall-panels-floor'));
  parts.push(bBlack.take('black', 'wall-panels-black'));
  parts.push(bDark.take('dark', 'skylight-recess'));
  parts.push(bLilac.take('lilac', 'lilac-caps'));
  parts.push(bViolet.take('violet', 'tube-collars'));
  parts.push(bSteel.take('steel', 'bolts-and-trim'));
  parts.push(bClear.take('clear', 'clear-tubes'));
  parts.push(bSlime.take('slime', 'tube-slime'));
  parts.push(bLamp.take('lamp', 'skylight-ring'));

  return { parts };
}
