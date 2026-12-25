// Three meshing cast brass gears of different sizes (24T, 16T, 10T) mounted on a craftsman wooden board.
// Exact pitch module m = 0.068 m: center distances = R_p1 + R_p2, exact phase offsets, speeds = ±w0 / N.
// Origin: (0, 0, 0) = middle of the wooden stand's foot on the floor (y = 0).
export const info = { id: 'gear-train', size: [3.8, 2.35, 1.0], triangles: 18000 };

// Build 2D counterclockwise gear outline with root center at angle 0 and tooth center at PI / teeth.
// Uses shared module `m` so any two gears with center distance (m/2)*(N1 + N2) mesh cleanly with backlash clearance.
function gearOutline(teeth, m) {
  const rPitch = (m * teeth) / 2;
  const rRoot = rPitch - 1.15 * m;
  const rTip = rPitch + 0.82 * m;
  const pts = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const aRoot = i * step;
    // Smooth U-shaped root valley centered at aRoot
    const rootSteps = 3;
    for (let k = 0; k <= rootSteps; k++) {
      const t = k / rootSteps;
      const a = aRoot + (-0.23 + t * 0.46) * step;
      const u = (t - 0.5) * 2;
      const r = rRoot + (1 - Math.sqrt(Math.max(0, 1 - u * u))) * (0.42 * m);
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    // Tapered tooth centered at aRoot + 0.5 * step (pitch width ~0.43 * step, flat top ~0.26 * step)
    const aMid = aRoot + 0.5 * step;
    const aPitchL = aMid - 0.215 * step;
    const aTopL = aMid - 0.13 * step;
    const aTopR = aMid + 0.13 * step;
    const aPitchR = aMid + 0.215 * step;
    pts.push([Math.cos(aPitchL) * rPitch, Math.sin(aPitchL) * rPitch]);
    pts.push([Math.cos(aTopL) * rTip, Math.sin(aTopL) * rTip]);
    pts.push([Math.cos(aTopR) * rTip, Math.sin(aTopR) * rTip]);
    pts.push([Math.cos(aPitchR) * rPitch, Math.sin(aPitchR) * rPitch]);
  }
  return { pts, rPitch, rRoot, rTip };
}

// Rounded rectangle outline in XY (counterclockwise)
function roundedRect(x0, y0, x1, y1, r, segs = 4) {
  const pts = [];
  const corners = [
    [x1 - r, y0 + r, -Math.PI / 2, 0],
    [x1 - r, y1 - r, 0, Math.PI / 2],
    [x0 + r, y1 - r, Math.PI / 2, Math.PI],
    [x0 + r, y0 + r, Math.PI, Math.PI * 1.5],
  ];
  for (const [cx, cy, a0, a1] of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = a0 + (a1 - a0) * (i / segs);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  }
  return pts;
}

// Build one complete cast brass gear (rim, flush stepped inner ring, open widening spokes, 3-step hub cap)
function buildGear(Board, at, circle, { teeth, m, spokes, thick = 0.16 }) {
  const parts = [];
  const { pts, rRoot } = gearOutline(teeth, m);
  const hz = thick / 2;
  // Keep rim radial wall wide enough (>= 0.085 m) and bevel+band compact so plate() ALWAYS cuts clean open spoke windows!
  const rimWidth = teeth >= 20 ? 0.12 : teeth >= 14 ? 0.095 : 0.072;
  const rRimHole = rRoot - rimWidth;
  const rInnerRing = rRimHole - (teeth >= 20 ? 0.048 : teeth >= 14 ? 0.036 : 0.024);
  const rHub = teeth >= 20 ? 0.24 : teeth >= 14 ? 0.175 : 0.115;
  const segs = teeth >= 20 ? 48 : teeth >= 14 ? 40 : 32;
  const bev = teeth >= 20 ? 0.016 : teeth >= 14 ? 0.013 : 0.009;
  const band = bev * 1.1;

  // 1. Outer toothed rim with clean open center cutout
  {
    const b = new Board();
    const hole = circle(rRimHole, segs).reverse();
    b.plate(pts, -hz, hz, { bevel: bev, band }, [hole]);
    parts.push(b.take('brass', `gear-${teeth}-rim`));
  }

  // 2. Flush stepped inner ring
  {
    const b = new Board();
    const zAxis = at(0, 0, 0, Math.PI / 2, 0, 0);
    b.turned(
      [
        [rInnerRing, -hz * 0.78, 0.7],
        [rRimHole - 0.01, -hz * 0.78, 0.9],
        [rRimHole, -hz * 0.94, 0.9],
        [rRimHole + 0.016, -hz * 0.94, 0.3],
        [rRimHole + 0.016, hz * 0.94, 0.3],
        [rRimHole, hz * 0.94, 0.9],
        [rRimHole - 0.01, hz * 0.78, 0.9],
        [rInnerRing, hz * 0.78, 0.7],
        [rInnerRing, -hz * 0.78, 0.7],
      ],
      segs,
      { at: zAxis }
    );
    parts.push(b.take('brass', `gear-${teeth}-ring`));
  }

  // 3. Widening cast spokes (visible through the open rim cutout on all 3 gears!)
  {
    const b = new Board();
    const r0 = rHub * 0.80;
    const r1 = rInnerRing + 0.02;
    const w0 = teeth >= 20 ? 0.064 : teeth >= 14 ? 0.048 : 0.032;
    const w1 = teeth >= 20 ? 0.112 : teeth >= 14 ? 0.082 : 0.048;
    const spoke = [
      [r0, -w0],
      [r1, -w1],
      [r1, w1],
      [r0, w0],
    ];
    for (let i = 0; i < spokes; i++) {
      const ang = (i / spokes) * Math.PI * 2 + Math.PI / 2;
      b.plate(spoke, -hz * 0.60, hz * 0.60, {
        bevel: Math.min(0.014, w0 * 0.32),
        band: 0.012,
        at: at(0, 0, 0, 0, 0, ang),
      });
    }
    parts.push(b.take('brass', `gear-${teeth}-spokes`));
  }

  // 4. Stepped central hub cap (front & back)
  {
    const b = new Board();
    const zAxis = at(0, 0, 0, Math.PI / 2, 0, 0);
    const capZ = hz + (teeth >= 14 ? 0.064 : 0.052);
    const prof = [
      [0, -capZ, 0.4],
      [rHub * 0.20, -capZ + 0.004, 0.6],
      [rHub * 0.36, -capZ + 0.020, 0.9],
      [rHub * 0.42, -hz - 0.026, 1.0],
      [rHub * 0.52, -hz - 0.020, 0.4],
      [rHub * 0.76, -hz - 0.020, 0.9],
      [rHub * 0.82, -hz - 0.010, 1.0],
      [rHub * 0.94, -hz - 0.010, 1.0],
      [rHub, -hz + 0.010, 0.8],
      [rHub, hz - 0.010, 0.8],
      [rHub * 0.94, hz + 0.010, 1.0],
      [rHub * 0.82, hz + 0.010, 1.0],
      [rHub * 0.76, hz + 0.020, 0.9],
      [rHub * 0.52, hz + 0.020, 0.4],
      [rHub * 0.42, hz + 0.026, 1.0],
      [rHub * 0.36, capZ - 0.020, 0.9],
      [rHub * 0.20, capZ - 0.004, 0.6],
      [0, capZ, 0.4],
    ];
    b.turned(prof, 32, { at: zAxis });
    parts.push(b.take('brass', `gear-${teeth}-hub`));
  }

  return parts;
}

export function make({ Board, at, circle }) {
  const staticParts = [];

  // Shared tooth module and tooth counts (Big 24T -> Medium 16T -> Small 10T)
  const m = 0.068;
  const N1 = 24;
  const N2 = 16;
  const N3 = 10;
  const R1 = (m * N1) / 2; // 0.816 m
  const R2 = (m * N2) / 2; // 0.544 m
  const R3 = (m * N3) / 2; // 0.340 m

  // Exact center distances for true tooth meshing
  const D12 = R1 + R2; // 1.360 m
  const D23 = R2 + R3; // 0.884 m

  // Gently arched 3-gear train balanced cleanly inside the wooden board
  const alpha12 = 0.24;
  const alpha23 = -0.34;
  const C1 = [-0.76, 1.16];
  const C2 = [C1[0] + D12 * Math.cos(alpha12), C1[1] + D12 * Math.sin(alpha12)];
  const C3 = [C2[0] + D23 * Math.cos(alpha23), C2[1] + D23 * Math.sin(alpha23)];

  // Exact phase offsets so every tooth nests dead-center into its mating root at t = 0 and all t > 0!
  const phi1 = 0.0;
  const phi2 = alpha12 + Math.PI - (Math.PI - N1 * (alpha12 - phi1)) / N2;
  const phi3 = alpha23 + Math.PI - (Math.PI - N2 * (alpha23 - phi2)) / N3;

  // Angular speeds strictly proportional to ±1 / N (mesh invariant: N1*w1 + N2*w2 = 0, N2*w2 + N3*w3 = 0)
  const w1 = 0.30;
  const w2 = -w1 * (N1 / N2); // -0.45 rad/s
  const w3 = -w2 * (N2 / N3); // +0.72 rad/s

  const zGear = 0.11; // gears sit cleanly in front of the wooden board (board front face at z = -0.02)

  // 1. CRAFTSMAN WOODEN BOARD WITH GOLD BORDER TRIM & STOUT STANDING FEET (y = 0)
  {
    const bp = new Board();
    const bg = new Board();
    const bt = new Board();
    const bs = new Board();
    const bb = new Board();

    // Main pale satin wooden board (plank) with softly rounded corners
    const boardOuter = roundedRect(-1.82, 0.14, 1.82, 2.24, 0.14, 4);
    bp.plate(boardOuter, -0.18, -0.02, { bevel: 0.024 });

    // Molded frame border in warm `gold` catching a crisp edge highlight around the satin plank
    const trimOuter = roundedRect(-1.88, 0.09, 1.88, 2.30, 0.17, 4);
    const trimHole = roundedRect(-1.74, 0.22, 1.74, 2.16, 0.11, 4).reverse();
    bg.plate(trimOuter, -0.21, -0.026, { bevel: 0.024 }, [trimHole]);

    // Two stout raw wooden feet (`trunk`) spaced widely at ±1.44 so gears and rear axle caps stay completely clear!
    for (const sx of [-1.44, 1.44]) {
      bt.box(sx, 0.07, -0.06, 0.18, 0.14, 0.92, { bevel: 0.022 });
      bt.box(sx, 0.18, 0.08, 0.16, 0.14, 0.16, { bevel: 0.018 });
      bt.box(sx, 0.68, -0.27, 0.16, 1.12, 0.14, { bevel: 0.020 });
      bt.box(0, 0, 0, 0.12, 0.56, 0.12, {
        bevel: 0.016,
        at: at(sx, 0.34, -0.37, 0.54, 0, 0),
      });
    }
    // Lower rear stretcher bar tying the two feet together cleanly
    bt.box(0, 0.14, -0.32, 2.96, 0.12, 0.12, { bevel: 0.016 });

    // 4 calm domed brass corner studs tucked cleanly into the board corners (clear of all 3 gears)
    for (const sx of [-1.67, 1.67]) {
      for (const sy of [0.27, 2.11]) {
        bb.turned(
          [
            [0, -0.02],
            [0.052, -0.02, 0.6],
            [0.052, 0.008, 1.0],
            [0.034, 0.025, 0.8],
            [0, 0.030, 0.4],
          ],
          16,
          { at: at(sx, sy, -0.02, Math.PI / 2, 0, 0) }
        );
      }
    }

    // Turned brass front bearing collars, rear brass keeper nuts, and static steel axles for all 3 gears
    for (const [cx, cy] of [C1, C2, C3]) {
      const axleAt = at(cx, cy, 0, Math.PI / 2, 0, 0);
      // Front stepped brass bearing flange on the board face (-0.02 to +0.035)
      bb.turned(
        [
          [0.055, -0.03],
          [0.14, -0.03, 0.7],
          [0.14, -0.005, 1.0],
          [0.11, 0.01, 0.9],
          [0.10, 0.035, 0.7],
          [0.055, 0.035],
        ],
        20,
        { at: axleAt }
      );
      // Rear brass axle keeper collar & cap finishing the back of the board (-0.18 to -0.235)
      bb.turned(
        [
          [0, -0.235, 0.4],
          [0.075, -0.232, 0.9],
          [0.088, -0.212, 1.0],
          [0.115, -0.205, 1.0],
          [0.115, -0.175, 0.7],
          [0, -0.175],
        ],
        20,
        { at: axleAt }
      );
      // Steel axle shaft passing through the board and into the gear hub
      bs.turned(
        [
          [0, -0.19],
          [0.055, -0.19, 0.5],
          [0.055, zGear + 0.04, 0.5],
          [0, zGear + 0.04],
        ],
        16,
        { at: axleAt }
      );
    }

    staticParts.push(bp.take('plank', 'board'));
    staticParts.push(bg.take('gold', 'board-trim'));
    staticParts.push(bt.take('trunk', 'stand-feet'));
    staticParts.push(bb.take('brass', 'board-hardware'));
    staticParts.push(bs.take('steel', 'axles'));
  }

  // 2. THREE MESHING BRASS GEARS (moving nodes rotating around z at exact tooth-ratio speeds)
  const g1Parts = buildGear(Board, at, circle, { teeth: N1, m, spokes: 6, thick: 0.16 });
  const g2Parts = buildGear(Board, at, circle, { teeth: N2, m, spokes: 5, thick: 0.16 });
  const g3Parts = buildGear(Board, at, circle, { teeth: N3, m, spokes: 4, thick: 0.16 });

  return {
    parts: staticParts,
    moving: [
      { name: 'g1', at: [C1[0], C1[1], zGear], turn: [0, 0, phi1], parts: g1Parts },
      { name: 'g2', at: [C2[0], C2[1], zGear], turn: [0, 0, phi2], parts: g2Parts },
      { name: 'g3', at: [C3[0], C3[1], zGear], turn: [0, 0, phi3], parts: g3Parts },
    ],
    tick(t, nodes) {
      nodes.g1.rotation.z = phi1 + w1 * t;
      nodes.g2.rotation.z = phi2 + w2 * t;
      nodes.g3.rotation.z = phi3 + w3 * t;
    },
  };
}
