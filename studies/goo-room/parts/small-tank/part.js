// Small round clear tank with violet stepped lid and wider foot, lilac ribs,
// lumpy glowing slime, lid screws, top pipe stub, and an underside hanging bracket.
export const info = { id: 'small-tank', size: [2.8, 2.6, 2.8], triangles: 9000 };

export function make({ Board, at, soft, ball, melt, noise }) {
  const parts = [];

  // Vertical layout (y = 0 at underside of bracket, total height ~2.58 m)
  const yBracketBot = 0.0;
  const yFootBot = 0.26;
  const yFootTop = 0.64;
  const yGlassBot = 0.54;
  const yGlassTop = 1.98;
  const yLidBot = 1.88;
  const yLidTop = 2.26;
  const yStubTop = 2.58;

  // Radial dimensions (foot wider than lid, lid wider than glass)
  const rGlassOut = 1.00;
  const rGlassIn = 0.93;
  const rLidRim = 1.26;
  const rFootRim = 1.38;

  // 1. VIOLET FOOT — wider than lid, crisp overhanging flange + stepped collar
  const foot = new Board();
  foot.turned([
    [0, yFootBot],
    [1.12, yFootBot],
    [1.15, yFootBot + 0.06, 0.5],
    [rFootRim - 0.025, yFootBot + 0.07, 0.7],
    [rFootRim, yFootBot + 0.095, 1.0],
    [rFootRim, yFootBot + 0.175, 1.0],
    [rFootRim - 0.03, yFootBot + 0.20, 0.95],
    [1.18, yFootBot + 0.21, 0.4],
    [1.16, yFootBot + 0.29, 0.85],
    [1.13, yFootBot + 0.31, 0.9],
    [1.04, yFootBot + 0.315, 0.5],
    [1.02, yFootTop, 0.85],
    [rGlassIn - 0.01, yFootTop, 0.4],
    [rGlassIn - 0.02, yFootTop - 0.08],
    [0, yFootTop - 0.08],
  ], 40);
  parts.push(foot.take('violet', 'foot'));

  // 2. VIOLET LID — two crisp steps and a thin overhanging rim wider than the glass
  const lid = new Board();
  lid.turned([
    [0, yLidBot + 0.07],
    [rGlassIn - 0.02, yLidBot + 0.07],
    [rGlassIn - 0.01, yLidBot, 0.4],
    [1.04, yLidBot, 0.85],
    [1.06, yLidBot + 0.09, 0.4],
    [rLidRim - 0.02, yLidBot + 0.10, 0.7],
    [rLidRim, yLidBot + 0.12, 1.0],
    [rLidRim, yLidBot + 0.175, 1.0],
    [rLidRim - 0.025, yLidBot + 0.195, 0.95],
    [1.10, yLidBot + 0.205, 0.4],
    [1.08, yLidBot + 0.285, 0.85],
    [1.05, yLidBot + 0.305, 0.9],
    [0.74, yLidBot + 0.31, 0.4],
    [0.72, yLidTop - 0.018, 0.85],
    [0.69, yLidTop, 0.9],
    [0, yLidTop],
  ], 40);
  parts.push(lid.take('violet', 'lid'));

  // 3. SHORT PIPE STUB GOING UP FROM THE LID (violet collar + stub + dark bore)
  const stubCollar = new Board();
  stubCollar.turned([
    [0.19, yLidTop - 0.01],
    [0.34, yLidTop - 0.01],
    [0.34, yLidTop + 0.055, 0.8],
    [0.31, yLidTop + 0.08, 1.0],
    [0.24, yLidTop + 0.085, 0.6],
    [0.24, yStubTop - 0.05, 0.6],
    [0.27, yStubTop - 0.04, 0.9],
    [0.27, yStubTop - 0.01, 1.0],
    [0.25, yStubTop, 0.9],
    [0.19, yStubTop, 0.7],
    [0.19, yLidTop + 0.04],
  ], 24);
  parts.push(stubCollar.take('violet', 'pipe-stub'));

  const stubBore = new Board();
  stubBore.turned([
    [0, yLidTop + 0.04],
    [0.188, yLidTop + 0.04],
    [0.188, yStubTop - 0.04],
    [0, yStubTop - 0.04],
  ], 18);
  parts.push(stubBore.take('dark', 'pipe-bore'));

  // 4. RING OF SMALL SCREWS ON THE LID (8 steel screws with cross slots)
  const screwCount = 8;
  const screwR = 0.92;
  const screwY = yLidBot + 0.307;
  const screwHeads = new Board();
  const screwSlots = new Board();
  const sr = 0.058, sh = sr * 0.48;
  for (let i = 0; i < screwCount; i++) {
    const a = (i / screwCount) * Math.PI * 2 + Math.PI / 8;
    const sx = Math.cos(a) * screwR, sz = Math.sin(a) * screwR;
    const m = at(sx, screwY, sz, 0, a, 0);
    screwHeads.turned([[0, 0], [sr, 0], [sr, sh * 0.45, 1], [sr * 0.75, sh * 0.88, 0.6], [0, sh]], 12, { at: m });
    screwSlots.box(0, sh + 0.001, 0, sr * 0.82, 0.003, sr * 0.2, { bevel: 0, at: m });
    screwSlots.box(0, sh + 0.001, 0, sr * 0.2, 0.003, sr * 0.82, { bevel: 0, at: m });
  }
  parts.push(screwHeads.take('steel', 'lid-screws'));
  parts.push(screwSlots.take('dark', 'lid-screw-slots'));

  // 5. CLEAR WALL WITH REAL THICKNESS (outer wall, rounded top lip, inner wall, bottom lip)
  const glass = new Board();
  glass.turned([
    [rGlassOut - 0.015, yGlassBot],
    [rGlassOut, yGlassBot + 0.02, 0.5],
    [rGlassOut, yGlassTop - 0.02, 0.5],
    [rGlassOut - 0.015, yGlassTop, 0.9],
    [rGlassIn + 0.015, yGlassTop, 0.9],
    [rGlassIn, yGlassTop - 0.02, 0.5],
    [rGlassIn, yGlassBot + 0.02, 0.5],
    [rGlassIn + 0.015, yGlassBot],
    [rGlassOut - 0.015, yGlassBot],
  ], 40);
  parts.push(glass.take('clear', 'glass-wall'));

  // 6. FOUR SLIM LILAC POSTS / RIBS WITH TOP & BOTTOM COLLARS
  const ribs = new Board();
  const ribR = rGlassOut + 0.026;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const cx = Math.cos(a) * ribR;
    const cz = Math.sin(a) * ribR;
    const m = at(cx, 0, cz, 0, -a, 0);
    ribs.turned([
      [0, yFootTop - 0.06],
      [0.052, yFootTop - 0.06],
      [0.052, yFootTop + 0.035, 0.8],
      [0.036, yFootTop + 0.055, 0.6],
      [0.028, yFootTop + 0.07],
      [0.028, yLidBot - 0.05],
      [0.036, yLidBot - 0.035, 0.6],
      [0.052, yLidBot - 0.015, 0.8],
      [0.052, yLidBot + 0.09],
      [0, yLidBot + 0.09],
    ], 14, { at: m });
  }
  parts.push(ribs.take('lilac', 'ribs'));

  // 7. LUMPY, MOUNDED SLIME — glossy wall-to-wall bed with smooth meniscus and rounded bubbles
  const rMax = rGlassIn - 0.015;
  const ySlimeBot = yFootTop - 0.05;
  const lumps = [
    // Prominent rounded bubbles crowning the center (matching reference silhouette)
    [-0.14, 1.08, 0.14, 0.30],
    [0.16, 1.14, -0.06, 0.28],
    [0.04, 1.30, 0.05, 0.18],
    [-0.28, 1.16, -0.10, 0.19],
    // Mid-ring glossy mounds
    [0.45, 1.00, 0.24, 0.25],
    [-0.46, 0.99, 0.22, 0.24],
    [0.42, 1.01, -0.32, 0.25],
    [-0.44, 0.99, -0.30, 0.23],
    [0.05, 1.01, 0.52, 0.24],
    [-0.08, 1.00, -0.52, 0.23],
    // Soft perimeter blobs
    [0.64, 0.94, 0.04, 0.20],
    [-0.64, 0.93, -0.04, 0.19],
    [0.48, 0.95, 0.46, 0.19],
    [-0.48, 0.94, -0.46, 0.18],
  ];
  const smoothMax = (a, b, k) => -melt(-a, -b, k);
  const slimeField = (x, y, z) => {
    const r = Math.hypot(x, z);
    const wave = (noise(x * 1.9 + 3.1, 0.5, z * 1.9 - 1.7) - 0.5) * 0.08;
    const baseTop = 0.96 + wave;
    // Smoothly rounded base cylinder so top edge has a soft liquid meniscus against glass
    const dRad = r - rMax;
    const dBot = ySlimeBot - y;
    const dTop = y - baseTop;
    let d = smoothMax(dRad, dTop, 0.09);
    d = Math.max(d, dBot);

    for (let i = 0; i < lumps.length; i++) {
      const [cx, cy, cz, rad] = lumps[i];
      d = melt(d, ball(x, y, z, cx, cy, cz, rad), 0.13);
    }

    // Gentle low-amplitude undulation so the slime stays glossy and juicy
    d += (noise(x * 3.0 + 1.2, y * 3.0, z * 3.0 + 4.7) - 0.5) * 0.015;

    // Smoothly keep inside the glass inner wall so there is no hard sharp ridge
    d = smoothMax(d, r - rMax, 0.07);
    d = Math.max(d, ySlimeBot - y);
    return d;
  };
  parts.push(
    soft(
      'slime',
      'slime',
      slimeField,
      [[-rMax - 0.06, ySlimeBot - 0.05, -rMax - 0.06], [rMax + 0.06, 1.54, rMax + 0.06]],
      0.108
    )
  );

  // 8. CROSS-SHAPED HANGING BRACKET UNDERNEATH THE FOOT
  const bracket = new Board();
  bracket.turned([
    [0, yBracketBot],
    [0.27, yBracketBot, 0.8],
    [0.30, yBracketBot + 0.03, 1.0],
    [0.30, yFootBot + 0.02],
    [0, yFootBot + 0.02],
  ], 16);
  const armLen = 1.92;
  const armW = 0.24;
  const armH = 0.21;
  const armY = yBracketBot + armH / 2 + 0.035;
  bracket.box(0, armY, 0, armLen, armH, armW, { bevel: 0.022 });
  bracket.box(0, armY, 0, armW, armH, armLen, { bevel: 0.022 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const px = Math.cos(a) * 0.84;
    const pz = Math.sin(a) * 0.84;
    bracket.box(px, yFootBot - 0.015, pz, 0.30, 0.09, 0.30, { bevel: 0.016 });
  }
  parts.push(bracket.take('violet', 'under-bracket'));

  // Steel center mount ring on the underside of the cross bracket
  const mountHub = new Board();
  mountHub.turned([
    [0, yBracketBot - 0.005],
    [0.16, yBracketBot - 0.005, 0.8],
    [0.17, yBracketBot + 0.025, 1.0],
    [0.13, yBracketBot + 0.04, 0.6],
    [0, yBracketBot + 0.04],
  ], 16);
  parts.push(mountHub.take('steel', 'bracket-hub'));

  return { parts };
}
