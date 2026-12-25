// Breakable spring-slab platform in three stages (0 = whole, 1 = one corner broken off,
// 2 = split across with the fat steel coil standing free).
// Style matches reference/spring-slab.jpg: thick gold-sided wooden board with pale plank top,
// rounded border, domed steel side bolts, raw trunk wood splinters at breaks, fat 3.4-turn steel coil,
// and chunky stepped cast-brass base seat.
// Origin: middle of the brass seat foot (y = 0). Size: 3.2 x 1.2 x 2.8 m, budget: 14,000 triangles.
export const info = { id: 'slab-break', size: [3.2, 1.2, 2.8], triangles: 14000, stages: [0, 1, 2] };

export function make(kit, { stage = 0 } = {}) {
  return buildStage(stage, kit);
}

function buildStage(stage, { T, Board, at }) {
  const parts = [];

  // Board dimensions (matching SLAB proportions, centered cleanly above the brass seat)
  const BW = 2.02;        // board width along x
  const BD = 1.24;        // board depth along z
  const BT = 0.27;        // board thickness (27 cm)
  const HW = BW / 2;      // 1.01
  const HD = BD / 2;      // 0.62
  const SEAT_R = 0.48;    // chunky stepped brass base radius
  const BOARD_Y = 0.64;   // bottom of intact board (top at y = 0.91, crisp coil clearance)

  // --- 1. CHUNKY STEPPED CAST BRASS BASE SEAT (matching reference/spring-slab.jpg) ---
  const br = new Board();
  br.turned([
    [0, 0],
    [SEAT_R, 0],
    [SEAT_R, 0.035, 0.7],
    [SEAT_R - 0.025, 0.048, 0.9],
    [SEAT_R - 0.028, 0.195, 0.8],
    [SEAT_R - 0.048, 0.215, 1.0],
    [SEAT_R - 0.115, 0.215, 0.8],
    [SEAT_R - 0.130, 0.145, 0.3],
    [0, 0.145],
  ], 40);
  // Dark recessed well inside the brass base where the coil anchors
  const dk = new Board();
  dk.turned([[0, 0.140], [SEAT_R - 0.125, 0.140], [SEAT_R - 0.125, 0.165], [0, 0.165]], 28);

  // --- 2. FAT EVENLY-SPACED STEEL COIL (~3.4 turns with clean daylight between coils) ---
  const sp = new Board();
  const coilR = 0.34;
  const wireR = 0.050;
  const turns = 3.4;
  const coilY0 = 0.205;
  // In stage 2 the unloaded coil springs taller (+13 cm) and stands proudly free!
  const coilY1 = stage === 2 ? 0.75 : 0.615;
  const leanX = stage === 1 ? -0.04 : stage === 2 ? 0.025 : 0;
  const leanZ = stage === 1 ? -0.02 : stage === 2 ? -0.015 : 0;
  const steps = 88;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2;
    const endEase = t < 0.08 ? (t / 0.08) * 0.04 : t > 0.92 ? 0.96 + ((t - 0.92) / 0.08) * 0.04 : 0.04 + ((t - 0.08) / 0.84) * 0.92;
    const y = coilY0 + (coilY1 - coilY0) * endEase;
    const sway = (y - coilY0) / (coilY1 - coilY0);
    pts.push([
      Math.cos(a) * coilR + leanX * sway,
      y,
      Math.sin(a) * coilR + leanZ * sway,
    ]);
  }
  sp.hose(pts, wireR, 18, { wear: 0.7 });

  // Upper brass mounting collar under the board (stages 0 & 1); in stage 2 the bare coil top stands free!
  const topCapM = at(leanX, coilY1 + 0.015, leanZ, -leanZ * 0.5, 0, -leanX * 0.5);
  if (stage < 2) {
    br.turned([
      [0, 0], [0.36, 0], [0.37, 0.012, 0.8], [0.37, 0.040, 1.0], [0.34, 0.052, 0.8], [0, 0.052],
    ], 32, { at: topCapM });
  }

  // --- Helper: domed steel side bolt with horizontal slot ---
  const st = new Board();
  const addSideBolt = (mParent, x, y, z, rx, ry, rz) => {
    const m = mParent.clone().multiply(at(x, y, z, rx, ry, rz));
    const r = 0.044, h = 0.022;
    st.turned([[0, 0], [r, 0], [r, h * 0.45, 1], [r * 0.72, h * 0.9, 0.6], [0, h]], 16, { at: m });
    dk.box(0, h + 0.001, 0, r * 1.12, 0.003, r * 0.24, { bevel: 0.0005, at: m });
  };

  // --- Helper: build a wooden board chunk with gold outer skirt/border, plank top, and raw trunk fracture ---
  const gd = new Board();
  const pl = new Board();
  const tr = new Board();

  const buildChunk = (poly, goldEdges, mChunk, bolts = [], seamZs = [-0.21, 0.21]) => {
    const outline = poly.map(([x, z]) => [x, -z]);
    let area = 0;
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i], b = outline[(i + 1) % outline.length];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const useOutline = area < 0 ? [...outline].reverse() : outline;
    const usePoly = area < 0 ? [...poly].reverse() : poly;
    const useGold = area < 0 ? [...goldEdges].reverse() : goldEdges;

    const mPlate = mChunk.clone().multiply(at(0, 0, 0, -Math.PI / 2, 0, 0));

    // Core raw `trunk` wood body (exposed cleanly along every fracture edge)
    tr.plate(useOutline, 0.010, BT - 0.016, { bevel: 0.007, at: mPlate });

    // Pale `plank` top skin (top at y = BT)
    pl.plate(useOutline, BT - 0.028, BT, { bevel: 0.010, at: mPlate });

    // Subtle warm wooden plank seam lines across the top deck
    const minX = Math.min(...usePoly.map((p) => p[0]));
    const maxX = Math.max(...usePoly.map((p) => p[0]));
    const minZ = Math.min(...usePoly.map((p) => p[1]));
    const maxZ = Math.max(...usePoly.map((p) => p[1]));
    for (const sz of seamZs) {
      if (sz > minZ + 0.14 && sz < maxZ - 0.14 && maxX - minX > 0.35) {
        const sx0 = minX + 0.08, sx1 = maxX - 0.08;
        if (sx1 - sx0 > 0.20) {
          tr.box(0.5 * (sx0 + sx1), BT - 0.001, sz, sx1 - sx0, 0.003, 0.007, { bevel: 0.0008, at: mChunk });
        }
      }
    }

    // Intact `gold` painted outer side walls + rounded upper border lip along every unbroken edge
    const n = usePoly.length;
    for (let i = 0; i < n; i++) {
      if (!useGold[i]) continue;
      const a = usePoly[i], b = usePoly[(i + 1) % n];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      if (len < 0.02) continue;
      const mx = 0.5 * (a[0] + b[0]), mz = 0.5 * (a[1] + b[1]);
      const nx = -dz / len, nz = dx / len;
      const ry = Math.atan2(-dz, dx);
      const prevGold = useGold[(i + n - 1) % n];
      const nextGold = useGold[(i + 1) % n];
      const trimA = prevGold ? 0.014 : -0.004;
      const trimB = nextGold ? 0.014 : -0.004;
      const adjLen = Math.max(0.02, len + trimA + trimB);
      const shift = 0.5 * (trimB - trimA);
      const cx = mx + (dx / len) * shift, cz = mz + (dz / len) * shift;

      const sideM = mChunk.clone().multiply(at(cx - nx * 0.016, BT / 2, cz - nz * 0.016, 0, ry, 0));
      gd.box(0, 0, 0, adjLen, BT, 0.056, { bevel: 0.014, at: sideM });
      const lipM = mChunk.clone().multiply(at(cx - nx * 0.020, BT - 0.008, cz - nz * 0.020, 0, ry, 0));
      gd.box(0, 0, 0, adjLen - 0.004, 0.044, 0.068, { bevel: 0.016, at: lipM });
    }

    // Varied, organic wood-grain-aligned raw `trunk` splinters jutting from broken edges
    for (let i = 0; i < n; i++) {
      if (useGold[i]) continue;
      const a = usePoly[i], b = usePoly[(i + 1) % n];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      if (len < 0.06) continue;
      const nx = -dz / len, nz = dx / len;
      const gx = nx >= 0 ? 0.88 : -0.88;
      const gz = nz * 0.30;
      const gl = Math.hypot(gx, gz) || 1;
      const ux = gx / gl, uz = gz / gl;
      const baseRy = Math.atan2(ux, uz);

      const count = len > 0.30 ? 3 : 2;
      for (let s = 0; s < count; s++) {
        const t = (s + 0.5) / count;
        const sx = a[0] + dx * t, sz = a[1] + dz * t;
        const hSeed = (i * 43 + s * 79) % 11;
        const sy = 0.04 + (hSeed / 10) * (BT - 0.08);
        const slen = 0.075 + ((i * 29 + s * 53) % 9) * 0.024;
        const sw = 0.016 + ((i * 13 + s * 17) % 5) * 0.007;
        const sh = 0.014 + ((i * 19 + s * 31) % 4) * 0.006;
        const yawJit = (((i * 11 + s * 23) % 7) - 3) * 0.05;
        const pitchJit = (((i * 17 + s * 37) % 5) - 2) * 0.04;
        const sm = mChunk.clone().multiply(at(sx + ux * (slen * 0.34), sy, sz + uz * (slen * 0.34), pitchJit, baseRy + yawJit, 0));
        tr.block([
          [-sw, -sh, -slen * 0.50], [sw, -sh, -slen * 0.50],
          [-sw,  sh, -slen * 0.50], [sw,  sh, -slen * 0.50],
          [-sw * 0.20, -sh * 0.25, slen * 0.54],
          [ sw * 0.20, -sh * 0.25, slen * 0.54],
          [-sw * 0.15,  sh * 0.22, slen * 0.54],
          [ sw * 0.15,  sh * 0.22, slen * 0.54],
        ], { bevel: 0, at: sm });
      }
    }

    for (const [bx, by, bz, rx, ry, rz] of bolts) {
      addSideBolt(mChunk, bx, by, bz, rx, ry, rz);
    }
  };

  // --- Helper: loose wood splinters & gold chips on the ground (y = 0) ---
  const addChip = (x, z, ry, len, w, h, kind = 'trunk') => {
    const target = kind === 'gold' ? gd : tr;
    const m = at(x, h * 0.5, z, 0, ry, 0);
    target.block([
      [-len * 0.5, -h * 0.5, -w * 0.45], [len * 0.5, -h * 0.5, -w * 0.22],
      [-len * 0.5, -h * 0.5,  w * 0.45], [len * 0.5, -h * 0.5,  w * 0.24],
      [-len * 0.4,  h * 0.5, -w * 0.30], [len * 0.38, h * 0.38, -w * 0.16],
      [-len * 0.4,  h * 0.5,  w * 0.30], [len * 0.38, h * 0.38,  w * 0.18],
    ], { bevel: 0, at: m });
  };

  const ALL_BOLTS = [
    [-HW + 0.16, BT * 0.46,  HD + 0.012,  Math.PI / 2, 0, 0],
    [ HW - 0.16, BT * 0.46,  HD + 0.012,  Math.PI / 2, 0, 0],
    [-HW + 0.16, BT * 0.46, -HD - 0.012, -Math.PI / 2, 0, 0],
    [ HW - 0.16, BT * 0.46, -HD - 0.012, -Math.PI / 2, 0, 0],
    [ HW + 0.012, BT * 0.46,  HD - 0.16, 0, 0, -Math.PI / 2],
    [ HW + 0.012, BT * 0.46, -HD + 0.16, 0, 0, -Math.PI / 2],
    [-HW - 0.012, BT * 0.46,  HD - 0.16, 0, 0,  Math.PI / 2],
    [-HW - 0.012, BT * 0.46, -HD + 0.16, 0, 0,  Math.PI / 2],
  ];

  // --- 3. STAGE-SPECIFIC BOARD GEOMETRY ---
  if (stage === 0) {
    // STAGE 0: WHOLE INTACT SPRING SLAB
    const wholePoly = [[-HW, HD], [HW, HD], [HW, -HD], [-HW, -HD]];
    buildChunk(wholePoly, [true, true, true, true], at(0, BOARD_Y, 0), ALL_BOLTS);
  } else if (stage === 1) {
    // STAGE 1: ONE CORNER BROKEN OFF (front-right corner sheared along jagged grain & lying on the ground)
    const mainPoly = [
      [-HW, HD], [0.22, HD],
      [0.44, 0.46], [0.58, 0.30], [0.80, 0.16],
      [HW, -0.06], [HW, -HD], [-HW, -HD],
    ];
    const mainGold = [true, false, false, false, false, true, true, true];
    const mMain = at(leanX, BOARD_Y, leanZ, -leanZ * 0.7, 0, -leanX * 0.8);
    const mainBolts = ALL_BOLTS.filter(([bx, , bz]) => !(bx > 0.3 && bz > 0.1));
    buildChunk(mainPoly, mainGold, mMain, mainBolts, [-0.21]);

    // Broken-off front-right corner chunk resting on the ground beside the seat
    const cornerPoly = [
      [0.22, HD], [HW, HD], [HW, -0.06],
      [0.80, 0.16], [0.58, 0.30], [0.44, 0.46],
    ];
    const cornerGold = [true, true, false, false, false, false];
    const cornerBolts = ALL_BOLTS.filter(([bx, , bz]) => bx > 0.3 && bz > 0.1);
    const mCorner = at(0.40, 0.004, 0.44, 0.02, -0.45, 0.02);
    buildChunk(cornerPoly, cornerGold, mCorner, cornerBolts, []);

    // Scattered splinters & yellow paint chips near the fallen corner
    addChip(0.74, 0.62, 0.4, 0.24, 0.055, 0.028, 'trunk');
    addChip(0.54, 0.84, -0.7, 0.18, 0.048, 0.024, 'gold');
    addChip(0.98, 0.24, 1.1, 0.20, 0.045, 0.024, 'trunk');
    addChip(0.44, 0.48, 0.2, 0.14, 0.038, 0.020, 'trunk');
  } else {
    // STAGE 2: SPLIT ACROSS WITH THE FAT STEEL COIL STANDING COMPLETELY FREE
    const splitPts = [
      [-0.08, HD],
      [0.08, 0.38],
      [-0.12, 0.10],
      [0.14, -0.20],
      [-0.05, -0.44],
      [0.08, -HD],
    ];
    const leftPoly = [[-HW, HD], ...splitPts, [-HW, -HD]];
    const leftGold = [true, false, false, false, false, false, true, true];
    const leftBolts = ALL_BOLTS.filter(([bx]) => bx < 0);

    const rightPolyCCW = [
      [HW, HD], [HW, -HD],
      [0.08, -HD], [-0.05, -0.44], [0.14, -0.20], [-0.12, 0.10], [0.08, 0.38], [-0.08, HD],
    ];
    const rightGold = [true, true, false, false, false, false, false, true];
    const rightBolts = ALL_BOLTS.filter(([bx]) => bx > 0);

    // Position the two split halves flanking the free-standing coil (cleanly within 3.2 x 2.8 m)
    const mLeft = at(-0.44, 0.005, 0.48, 0.015, 0.56, 0.02);
    buildChunk(leftPoly, leftGold, mLeft, leftBolts, [-0.21, 0.21]);

    const mRight = at(0.44, 0.005, -0.34, -0.015, -0.62, -0.02);
    buildChunk(rightPolyCCW, rightGold, mRight, rightBolts, [-0.21, 0.21]);

    // Scattered splinters & chips around the brass seat
    addChip(-0.18, 0.68, 0.4, 0.26, 0.06, 0.030, 'trunk');
    addChip(0.30, 0.56, -0.8, 0.20, 0.052, 0.026, 'gold');
    addChip(-0.22, -0.64, 1.3, 0.24, 0.05, 0.026, 'trunk');
    addChip(0.32, -0.58, 0.6, 0.18, 0.045, 0.024, 'trunk');
    addChip(0.06, 0.78, -0.3, 0.16, 0.04, 0.022, 'gold');
    addChip(-0.46, -0.52, 2.1, 0.20, 0.048, 0.024, 'trunk');
  }

  parts.push(br.take('brass', 'seat'));
  parts.push(sp.take('spring', 'coil'));
  parts.push(gd.take('gold', 'sides'));
  parts.push(pl.take('plank', 'top'));
  parts.push(tr.take('trunk', 'core'));
  parts.push(st.take('steel', 'bolts'));
  parts.push(dk.take('dark', 'slots'));

  return { parts };
}
