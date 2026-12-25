// Wall-mounted pressure gauge in goo-room style: thick violet stepped bezel, cream dial
// with raised bars, trembling black needle (moving), domed thick clear cover,
// and a lower clear sight-tube with glowing slime showing the level.
export const info = { id: 'gauge', size: [0.8, 1.2, 0.4], triangles: 8000 };

export function make({ Board, at }) {
  const parts = [];

  // Key coordinates (z = 0 is the flat wall-mounting plane; +z is front; y = 0 is foot bottom)
  const yDial = 0.83;
  const zBack = 0.0;
  const rBezel = 0.365;
  const rDial = 0.272;
  const zTube = zBack + 0.175;

  // 1. WALL-MOUNTING BACK PLATE, SPINE & LUGS (clean flat back at z = 0, zero pokethrough)
  const mount = new Board();
  // Vertical mounting spine connecting upper gauge drum to lower foot bracket
  mount.box(0, 0.42, zBack + 0.036, 0.19, 0.72, 0.072, { bevel: 0.014 });
  // Lower wall-mounting base pad (behind sight-tube foot)
  mount.box(0, 0.065, zBack + 0.06, 0.34, 0.13, 0.12, { bevel: 0.014 });
  // Upper mounting ears (two sculpted side lugs with bevels at yDial)
  for (const sx of [-1, 1]) {
    mount.box(sx * 0.345, yDial, zBack + 0.032, 0.11, 0.15, 0.064, { bevel: 0.016 });
  }
  // Rear inspection boss on the back of the gauge drum so the back looks finished and engineered
  mount.turned([
    [0, 0.0],
    [0.21, 0.0, 0.8],
    [0.225, 0.016, 1.0],
    [0.225, 0.045, 0.6],
    [0, 0.045],
  ], 20, { at: at(0, yDial, zBack, Math.PI / 2, 0, 0) });
  parts.push(mount.take('violet', 'wall-mount'));

  // Helper for crisp steel cross-slot screws
  const screws = new Board();
  const slots = new Board();
  const addScrew = (x, y, z, rx, ry, rz, r, segs = 12) => {
    const h = r * 0.46;
    const m = at(x, y, z, rx, ry, rz);
    screws.turned([[0, 0], [r, 0], [r, h * 0.45, 1], [r * 0.75, h * 0.88, 0.6], [0, h]], segs, { at: m });
    slots.box(0, h + 0.001, 0, r * 0.8, 0.002, r * 0.2, { bevel: 0, at: m });
    slots.box(0, h + 0.001, 0, r * 0.2, 0.002, r * 0.8, { bevel: 0, at: m });
  };
  // 4 wall-mounting bolts (2 on upper side lugs, 2 on lower foot pad)
  addScrew(-0.355, yDial, zBack + 0.064, Math.PI / 2, 0, 0, 0.026, 10);
  addScrew(0.355, yDial, zBack + 0.064, Math.PI / 2, 0, 0, 0.026, 10);
  addScrew(-0.125, 0.065, zBack + 0.12, Math.PI / 2, 0, 0, 0.022, 10);
  addScrew(0.125, 0.065, zBack + 0.12, Math.PI / 2, 0, 0, 0.022, 10);

  // 2. THICK VIOLET GAUGE HOUSING & STEPPED BEZEL RING (axis along +z)
  const bezel = new Board();
  const mDial = at(0, yDial, zBack, Math.PI / 2, 0, 0);
  bezel.turned([
    [0, 0.035],
    [0.285, 0.035, 0.6],
    [0.315, 0.055, 0.9],
    [0.315, 0.135, 0.5],
    [rBezel - 0.022, 0.148, 0.8],
    [rBezel, 0.17, 1.0],
    [rBezel, 0.242, 1.0],
    [rBezel - 0.024, 0.268, 0.95],
    [0.31, 0.274, 0.85],
    [0.292, 0.258, 0.9],
    [0.276, 0.236, 0.6],
    [0.27, 0.16, 0.4],
    [0, 0.16],
  ], 40, { at: mDial });
  parts.push(bezel.take('violet', 'bezel'));

  // 6 bolder steel bezel screws around the front violet flange
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const sx = Math.cos(a) * 0.328;
    const sy = yDial + Math.sin(a) * 0.328;
    addScrew(sx, sy, zBack + 0.27, Math.PI / 2, 0, a, 0.021, 10);
  }
  parts.push(screws.take('steel', 'screws'));
  parts.push(slots.take('dark', 'screw-slots'));

  // 3. CREAM DIAL FACE + DARK INNER TRIM RING
  const dial = new Board();
  dial.turned([
    [0, 0.161],
    [rDial, 0.161],
    [rDial, 0.184, 0.5],
    [rDial - 0.006, 0.188, 0.7],
    [0, 0.188],
  ], 32, { at: mDial });
  parts.push(dial.take('cream', 'dial'));

  const innerRing = new Board();
  innerRing.turned([
    [rDial - 0.01, 0.185],
    [rDial + 0.004, 0.185],
    [rDial + 0.004, 0.20, 0.8],
    [rDial - 0.01, 0.20, 0.8],
    [rDial - 0.01, 0.185],
  ], 32, { at: mDial });
  parts.push(innerRing.take('dark', 'dial-rim'));

  // 4. RAISED BARS ON THE DIAL (instead of numbers) — bold black ticks + amber warning zone
  const bars = new Board();
  const warnBars = new Board();
  const zBar = zBack + 0.194;
  const tickCount = 11;
  for (let i = 0; i < tickCount; i++) {
    const frac = i / (tickCount - 1);
    const deg = -135 + frac * 270;
    const rad = (deg * Math.PI) / 180;
    const isMajor = i % 2 === 0;
    const isWarn = i >= 8;
    const len = isMajor ? 0.068 : 0.04;
    const wid = isMajor ? 0.023 : 0.013;
    const rMid = rDial - 0.026 - len / 2;
    const bx = Math.sin(rad) * rMid;
    const by = yDial + Math.cos(rad) * rMid;
    const m = at(bx, by, zBar, 0, 0, -rad);
    if (isWarn) {
      bars.box(0, 0, -0.003, wid + 0.008, len + 0.008, 0.009, { bevel: 0, at: m });
      warnBars.box(0, 0, 0.004, wid, len, 0.012, { bevel: 0.0025, at: m });
    } else {
      bars.box(0, 0, 0, wid, len, 0.015, { bevel: 0.003, at: m });
    }
  }
  bars.box(0, yDial - 0.118, zBar - 0.002, 0.105, 0.022, 0.011, { bevel: 0.0025 });
  parts.push(bars.take('black', 'dial-bars'));
  parts.push(warnBars.take('amber', 'warning-bars'));

  // 5. DOMED CLEAR COVER WITH REAL THICKNESS
  const dome = new Board();
  const domePts = [];
  const steps = 6;
  const rDome = 0.29;
  const zDomeBase = 0.244;
  const domeRise = 0.112;
  const thick = 0.018;
  for (let i = 0; i <= steps; i++) {
    const phi = (i / steps) * (Math.PI / 2);
    domePts.push([Math.cos(phi) * rDome, zDomeBase + Math.sin(phi) * domeRise, i === 0 ? 0.6 : 0.2]);
  }
  for (let i = steps; i >= 0; i--) {
    const phi = (i / steps) * (Math.PI / 2);
    domePts.push([Math.max(0, Math.cos(phi) * (rDome - thick)), zDomeBase + Math.sin(phi) * (domeRise - thick), 0.2]);
  }
  domePts.push(domePts[0]);
  dome.turned(domePts, 32, { at: mDial });
  parts.push(dome.take('clear', 'dome-cover'));

  // 6. LOWER SIGHT-TUBE ASSEMBLY (taller clear tube, stepped collars, lilac guard rods + level ticks)
  const yTubeBot = 0.095;
  const yTubeTop = 0.475;
  const rTubeOut = 0.098;
  const rTubeIn = 0.080;

  const collars = new Board();
  const mTube = at(0, 0, zTube);
  // Top neck collar extends cleanly up into the gauge drum so there is no gap or lip grazing
  collars.turned([
    [0, 0.43],
    [rTubeIn - 0.005, 0.43],
    [rTubeOut + 0.028, 0.43, 0.8],
    [rTubeOut + 0.036, 0.445, 1.0],
    [rTubeOut + 0.036, 0.472, 1.0],
    [rTubeOut + 0.018, 0.488, 0.8],
    [0.092, 0.495, 0.5],
    [0.092, 0.56],
    [0, 0.56],
  ], 24, { at: mTube });
  collars.turned([
    [0, 0.0],
    [rTubeOut + 0.038, 0.0, 0.7],
    [rTubeOut + 0.046, 0.016, 1.0],
    [rTubeOut + 0.046, 0.068, 1.0],
    [rTubeOut + 0.028, 0.088, 0.9],
    [rTubeOut + 0.022, 0.122, 0.8],
    [rTubeOut + 0.01, 0.132, 0.9],
    [rTubeIn - 0.005, 0.132, 0.5],
    [rTubeIn - 0.005, 0.08],
    [0, 0.08],
  ], 24, { at: mTube });
  parts.push(collars.take('violet', 'tube-collars'));

  const tube = new Board();
  tube.turned([
    [rTubeOut - 0.005, yTubeBot],
    [rTubeOut, yTubeBot + 0.008, 0.5],
    [rTubeOut, yTubeTop - 0.008, 0.5],
    [rTubeOut - 0.005, yTubeTop, 0.8],
    [rTubeIn + 0.005, yTubeTop, 0.8],
    [rTubeIn, yTubeTop - 0.008, 0.5],
    [rTubeIn, yTubeBot + 0.008, 0.5],
    [rTubeIn + 0.005, yTubeBot],
    [rTubeOut - 0.005, yTubeBot],
  ], 24, { at: mTube });
  parts.push(tube.take('clear', 'sight-tube'));

  const guardRods = new Board();
  const levelTicks = new Board();
  const rodOffset = rTubeOut + 0.022;
  for (const sx of [-1, 1]) {
    const mRod = at(sx * rodOffset, 0, zTube);
    guardRods.turned([
      [0, 0.08],
      [0.017, 0.08],
      [0.017, 0.118, 0.8],
      [0.011, 0.128],
      [0.011, 0.422],
      [0.017, 0.432, 0.8],
      [0.017, 0.47],
      [0, 0.47],
    ], 12, { at: mRod });
  }
  // 4 horizontal level markers mounted directly on the right guard rod, pointing inward toward the glass
  for (let i = 0; i < 4; i++) {
    const ty = 0.18 + i * 0.068;
    const isTop = i === 3;
    const tickW = isTop ? 0.032 : 0.024;
    levelTicks.box(rodOffset - tickW / 2 + 0.008, ty, zTube, tickW, 0.009, 0.016, { bevel: 0 });
  }
  parts.push(guardRods.take('lilac', 'guard-rods'));
  parts.push(levelTicks.take('black', 'level-ticks'));

  // Glowing lime-green slime column inside the sight tube with domed meniscus + rising bubbles
  const slime = new Board();
  const rSlime = rTubeIn - 0.005;
  const yLevel = 0.34;
  slime.turned([
    [0, 0.10],
    [rSlime, 0.10],
    [rSlime, yLevel - 0.014, 0.4],
    [rSlime - 0.007, yLevel + 0.006, 0.8],
    [rSlime * 0.72, yLevel + 0.018, 0.5],
    [rSlime * 0.35, yLevel + 0.026, 0.4],
    [0, yLevel + 0.029],
  ], 22, { at: mTube });
  const addBubble = (bx, by, bz, br) => {
    slime.turned([
      [0, by - br],
      [br * 0.78, by - br * 0.62],
      [br, by],
      [br * 0.78, by + br * 0.62],
      [0, by + br],
    ], 10, { at: at(bx, 0, bz) });
  };
  addBubble(0.024, yLevel + 0.032, zTube + 0.022, 0.022);
  addBubble(-0.022, yLevel + 0.056, zTube + 0.012, 0.015);
  addBubble(0.010, yLevel + 0.088, zTube - 0.010, 0.011);
  parts.push(slime.take('slime', 'slime-level'));

  // 7. MOVING PART: TREMBLING BLACK NEEDLE + STEEL CENTER PIN
  const zNeedle = zBack + 0.212;
  const needleParts = [];
  const needleBoard = new Board();
  needleBoard.plate(
    [
      [-0.018, -0.078],
      [0.018, -0.078],
      [0.014, 0.015],
      [0.005, 0.215],
      [0.0, 0.232],
      [-0.005, 0.215],
      [-0.014, 0.015],
    ],
    -0.006,
    0.006,
    { bevel: 0.002 }
  );
  needleBoard.turned([
    [0, -0.007],
    [0.027, -0.007, 0.6],
    [0.027, 0.007, 0.9],
    [0, 0.007],
  ], 16, { at: at(0, -0.064, 0, Math.PI / 2, 0, 0) });
  needleParts.push(needleBoard.take('black', 'needle-blade'));

  const pinBoard = new Board();
  pinBoard.turned([
    [0, -0.018],
    [0.038, -0.018],
    [0.038, 0.012, 0.8],
    [0.029, 0.025, 1.0],
    [0, 0.027],
  ], 18, { at: at(0, 0, 0, Math.PI / 2, 0, 0) });
  needleParts.push(pinBoard.take('steel', 'needle-pin'));

  return {
    parts,
    moving: [{ name: 'needle', at: [0, yDial, zNeedle], parts: needleParts }],
    tick(t, nodes) {
      nodes.needle.rotation.z =
        -0.78 +
        Math.sin(t * 24.0) * 0.045 +
        Math.sin(t * 43.0 + 1.1) * 0.022 +
        Math.sin(t * 6.5) * 0.09;
    },
  };
}
