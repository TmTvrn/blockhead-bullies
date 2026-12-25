// Breakable cast brass gear leaning in a small wooden workshop stand.
// Stages: 0 = whole, 1 = three teeth missing + one spoke cracked, 2 = broken into a large and a small piece.
// Origin: (0, 0, 0) = middle of the wooden stand's foot on the floor (y = 0).
export const info = { id: 'gear-break', size: [2.6, 2.3, 1.2], triangles: 14000, stages: [0, 1, 2] };

// Full 22-tooth gear perimeter; teeth listed in `missing` become jagged broken-off stumps at the root
function gearOutline(teeth = 22, rRoot = 0.825, rTip = 1.0, missing = new Set()) {
  const pts = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const rootSteps = 5;
    for (let k = 0; k <= rootSteps; k++) {
      const t = k / rootSteps;
      const a = a0 + (0.04 + t * 0.40) * step;
      const u = (t - 0.5) * 2;
      const r = rRoot + (1 - Math.sqrt(Math.max(0, 1 - u * u))) * 0.036;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    if (missing.has(i)) {
      // Jagged broken tooth socket at the rim
      const aL = a0 + 0.52 * step;
      const aM = a0 + 0.70 * step;
      const aR = a0 + 0.88 * step;
      pts.push([Math.cos(aL) * (rRoot + 0.048), Math.sin(aL) * (rRoot + 0.048)]);
      pts.push([Math.cos(aM) * (rRoot + 0.016), Math.sin(aM) * (rRoot + 0.016)]);
      pts.push([Math.cos(aR) * (rRoot + 0.042), Math.sin(aR) * (rRoot + 0.042)]);
    } else {
      const aFlankL = a0 + 0.48 * step;
      const aTopL = a0 + 0.53 * step;
      const aTopR = a0 + 0.87 * step;
      const aFlankR = a0 + 0.92 * step;
      pts.push([Math.cos(aFlankL) * (rTip - 0.015), Math.sin(aFlankL) * (rTip - 0.015)]);
      pts.push([Math.cos(aTopL) * rTip, Math.sin(aTopL) * rTip]);
      pts.push([Math.cos(aTopR) * rTip, Math.sin(aTopR) * rTip]);
      pts.push([Math.cos(aFlankR) * (rTip - 0.015), Math.sin(aFlankR) * (rTip - 0.015)]);
    }
  }
  return pts;
}

// Partial toothed arc (counterclockwise closed polygon from tooth index iStart to iEnd inclusive)
function gearArcOutline(teeth, iStart, iEnd, rInner, rRoot = 0.825, rTip = 1.0, missing = new Set()) {
  const pts = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = iStart; i <= iEnd; i++) {
    const idx = ((i % teeth) + teeth) % teeth;
    const a0 = i * step;
    const rootSteps = 4;
    for (let k = 0; k <= rootSteps; k++) {
      const t = k / rootSteps;
      const a = a0 + (0.04 + t * 0.40) * step;
      const u = (t - 0.5) * 2;
      const r = rRoot + (1 - Math.sqrt(Math.max(0, 1 - u * u))) * 0.036;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    if (missing.has(idx)) {
      const aM = a0 + 0.70 * step;
      pts.push([Math.cos(aM) * (rRoot + 0.024), Math.sin(aM) * (rRoot + 0.024)]);
    } else {
      const aFlankL = a0 + 0.48 * step;
      const aTopL = a0 + 0.53 * step;
      const aTopR = a0 + 0.87 * step;
      const aFlankR = a0 + 0.92 * step;
      pts.push([Math.cos(aFlankL) * (rTip - 0.015), Math.sin(aFlankL) * (rTip - 0.015)]);
      pts.push([Math.cos(aTopL) * rTip, Math.sin(aTopL) * rTip]);
      pts.push([Math.cos(aTopR) * rTip, Math.sin(aTopR) * rTip]);
      pts.push([Math.cos(aFlankR) * (rTip - 0.015), Math.sin(aFlankR) * (rTip - 0.015)]);
    }
  }
  const aEnd = (iEnd + 0.96) * step;
  const rMid = (rInner + rRoot) * 0.5;
  pts.push([Math.cos(aEnd + 0.03) * rMid, Math.sin(aEnd + 0.03) * rMid]);

  const aStart = (iStart + 0.02) * step;
  const innerSegs = Math.max(10, (iEnd - iStart + 1) * 2);
  for (let k = 0; k <= innerSegs; k++) {
    const t = k / innerSegs;
    const a = aEnd + (aStart - aEnd) * t;
    pts.push([Math.cos(a) * rInner, Math.sin(a) * rInner]);
  }
  pts.push([Math.cos(aStart - 0.03) * rMid, Math.sin(aStart - 0.03) * rMid]);
  return pts;
}

// Partial stepped inner ring arc (matching gear's flush stepped inner collar)
function ringArcOutline(teeth, iStart, iEnd, rIn = 0.618, rOut = 0.695) {
  const pts = [];
  const step = (Math.PI * 2) / teeth;
  const aStart = (iStart + 0.06) * step;
  const aEnd = (iEnd + 0.92) * step;
  const segs = Math.max(10, (iEnd - iStart + 1) * 2);
  for (let k = 0; k <= segs; k++) {
    const a = aStart + (aEnd - aStart) * (k / segs);
    pts.push([Math.cos(a) * rOut, Math.sin(a) * rOut]);
  }
  for (let k = 0; k <= segs; k++) {
    const a = aEnd + (aStart - aEnd) * (k / segs);
    pts.push([Math.cos(a) * rIn, Math.sin(a) * rIn]);
  }
  return pts;
}

// Single broken-off brass tooth lying flat on the ground
function brokenToothOutline() {
  return [
    [-0.075, -0.08],
    [0.075, -0.09],
    [0.052, 0.085],
    [-0.052, 0.085],
  ];
}

// Muscular cast spoke outline in XY along +x
function spokeOutline(r0 = 0.24, r1 = 0.66, w0 = 0.082, w1 = 0.148) {
  return [
    [r0, -w0],
    [r1, -w1],
    [r1, w1],
    [r0, w0],
  ];
}

// Build the small wooden workshop stand (calm craftsman woodwork: trunk rails/uprights + plank cross-bars)
// Geometry engineered so the gear leans FLUSH against the backrest cross-bar and sits solidly in the cradle!
function addWoodenStand(parts, Board, at) {
  const bt = new Board();
  const bp = new Board();
  const bb = new Board();

  // Two stout base rails running front-to-back (resting solidly on y = 0)
  for (const sx of [-0.54, 0.54]) {
    bt.box(sx, 0.065, -0.02, 0.14, 0.13, 0.88, { bevel: 0.02 });
    // Angled rear backrest upright posts leaning back at -0.15 rad around X, placed right behind the gear!
    bt.box(0, 0, 0, 0.13, 0.88, 0.13, {
      bevel: 0.018,
      at: at(sx, 0.50, -0.24, -0.15, 0, 0),
    });
    // Front stop cleats cradling the front of the gear rim
    bt.box(sx, 0.16, 0.24, 0.13, 0.10, 0.14, { bevel: 0.016 });
    // Rear diagonal knee brace supporting each backrest upright (clean workshop joinery)
    bt.box(0, 0, 0, 0.10, 0.44, 0.10, {
      bevel: 0.014,
      at: at(sx, 0.28, -0.34, 0.58, 0, 0),
    });
  }

  // Floor cradle cross-beams + low center sill so the bottom teeth rest solidly on wood (zero floating!)
  bp.box(0, 0.09, 0.21, 1.28, 0.085, 0.16, { bevel: 0.016 });
  bp.box(0, 0.09, -0.22, 1.28, 0.085, 0.16, { bevel: 0.016 });
  bp.box(0, 0.045, 0.0, 1.12, 0.06, 0.28, { bevel: 0.012 });

  // Upper backrest cross-bar: positioned at z = -0.22 so its front face (-0.175) meets the leaning gear's back FLUSH!
  bp.box(0, 0, 0, 1.30, 0.18, 0.09, {
    bevel: 0.018,
    at: at(0, 0.78, -0.22, -0.15, 0, 0),
  });

  // Two calm brass dowel pins fastening the backrest bar to the uprights
  for (const sx of [-0.54, 0.54]) {
    bb.turned(
      [
        [0, -0.055],
        [0.032, -0.055, 0.7],
        [0.032, 0.055, 0.9],
        [0, 0.055],
      ],
      16,
      { at: at(sx, 0.78, -0.22, Math.PI / 2 - 0.15, 0, 0) }
    );
  }

  parts.push(bt.take('trunk', 'stand-frame'));
  parts.push(bp.take('plank', 'stand-bars'));
  parts.push(bb.take('brass', 'stand-dowels'));
}

// Add central stepped brass hub at transform `mat`
function addHub(b, mat, at) {
  const hubMat = mat.clone().multiply(at(0, 0, 0, Math.PI / 2, 0, 0));
  b.turned(
    [
      [0, -0.178, 0.4],
      [0.055, -0.175, 0.6],
      [0.102, -0.156, 0.9],
      [0.116, -0.132, 1.0],
      [0.138, -0.132, 0.8],
      [0.146, -0.118, 0.3],
      [0.215, -0.118, 0.9],
      [0.232, -0.108, 1.0],
      [0.278, -0.108, 1.0],
      [0.298, -0.088, 0.8],
      [0.298, 0.088, 0.8],
      [0.278, 0.108, 1.0],
      [0.232, 0.108, 1.0],
      [0.215, 0.118, 0.9],
      [0.146, 0.118, 0.3],
      [0.138, 0.132, 0.8],
      [0.116, 0.132, 1.0],
      [0.102, 0.156, 0.9],
      [0.055, 0.175, 0.6],
      [0, 0.178, 0.4],
    ],
    44,
    { at: hubMat }
  );
}

export function make({ Board, at, circle }, { stage = 0 } = {}) {
  const parts = [];

  // 1. Small wooden stand on the floor (present in all 3 stages)
  addWoodenStand(parts, Board, at);

  // Gear rests on the cradle sill (yCenter = 1.06) and leans back (-0.15 rad) FLUSH against the backrest cross-bar!
  // At y = 0.78: z_back = -0.11 + (1.06 - 0.78)*sin(0.15) - 0.10 = -0.168 (meets backrest front face at -0.175!)
  const lean = -0.15;

  if (stage === 0 || stage === 1) {
    const b = new Board();
    const gearAt = stage === 0
      ? at(0, 1.06, -0.11, lean, 0, 0)
      : at(-0.03, 1.06, -0.10, lean, 0.03, -0.03);

    // Stage 1: 3 teeth missing on the upper-right rim (indices 2, 3, 4)
    const missing = stage === 1 ? new Set([2, 3, 4]) : new Set();

    // Outer toothed rim
    const outer = gearOutline(22, 0.825, 1.0, missing);
    const hole = circle(0.685, 56).reverse();
    b.plate(outer, -0.10, 0.10, { bevel: 0.022, at: gearAt }, [hole]);

    // Flush stepped inner ring
    const ringMat = gearAt.clone().multiply(at(0, 0, 0, Math.PI / 2, 0, 0));
    b.turned(
      [
        [0.618, -0.078, 0.7],
        [0.668, -0.078, 0.9],
        [0.682, -0.096, 0.9],
        [0.705, -0.096, 0.4],
        [0.705, 0.096, 0.4],
        [0.682, 0.096, 0.9],
        [0.668, 0.078, 0.9],
        [0.618, 0.078, 0.7],
        [0.618, -0.078, 0.7],
      ],
      56,
      { at: ringMat }
    );

    // Five widening spokes (in stage 1, upper-right spoke i=4 has a crisp, unmistakable jagged diagonal crack!)
    const fullSpoke = spokeOutline(0.24, 0.655, 0.082, 0.148);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + Math.PI / 2;
      const spokeMat = gearAt.clone().multiply(at(0, 0, 0, 0, 0, ang));
      if (stage === 1 && i === 4) {
        const innerHalf = [
          [0.24, -0.082],
          [0.435, -0.112],
          [0.395, 0.112],
          [0.24, 0.082],
        ];
        const outerHalf = [
          [0.495, -0.120],
          [0.655, -0.148],
          [0.655, 0.148],
          [0.455, 0.120],
        ];
        b.plate(innerHalf, -0.062, 0.062, { bevel: 0.015, at: spokeMat });
        b.plate(outerHalf, -0.052, 0.072, {
          bevel: 0.015,
          at: spokeMat.clone().multiply(at(0.012, -0.022, 0, 0, 0, -0.055)),
        });
      } else {
        b.plate(fullSpoke, -0.062, 0.062, { bevel: 0.020, at: spokeMat });
      }
    }

    // Stepped central hub
    addHub(b, gearAt, at);

    // Stage 1: the 3 snapped-off brass teeth scattered naturally on the floor (y = 0) beside the stand
    if (stage === 1) {
      const tooth = brokenToothOutline();
      const fallen = [
        [0.74, 0.095, 0.24, Math.PI / 2, 0.45, 0],
        [0.98, 0.095, 0.02, Math.PI / 2, -0.85, 0],
        [0.36, 0.095, 0.42, Math.PI / 2, 1.15, 0],
      ];
      for (const [tx, ty, tz, rx, ry, rz] of fallen) {
        b.plate(tooth, -0.095, 0.095, {
          bevel: 0.016,
          at: at(tx, ty, tz, rx, ry, rz),
        });
      }
    }

    parts.push(b.take('brass', 'gear'));
  } else {
    // STAGE 2: Broken into a LARGE piece (slumped in the stand) and a SMALL piece (fallen cleanly beside the stand on y = 0)
    const b = new Board();

    // A. LARGE PIECE (~15 teeth arc: indices 5..19, hub, 3 intact spokes solidly joined to rim, 2 snapped spoke stubs)
    const largeAt = at(-0.14, 1.04, -0.10, lean, 0.06, 0.18);
    const largeArc = gearArcOutline(22, 5, 19, 0.68, 0.825, 1.0, new Set());
    b.plate(largeArc, -0.10, 0.10, { bevel: 0.020, at: largeAt });
    // Matching stepped inner ring arc on the large piece
    b.plate(ringArcOutline(22, 5, 19, 0.618, 0.695), -0.078, 0.078, { bevel: 0.014, at: largeAt });

    // Hub stays with the large piece
    addHub(b, largeAt, at);

    // Spokes on the large piece: i=0 (90°), i=1 (162°), i=2 (234°) are 100% intact into the rim;
    // i=3 (306°) and i=4 (18°) are jagged snapped stubs!
    const fullSpoke = spokeOutline(0.24, 0.655, 0.082, 0.148);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + Math.PI / 2;
      const spokeMat = largeAt.clone().multiply(at(0, 0, 0, 0, 0, ang));
      if (i === 0 || i === 1 || i === 2) {
        b.plate(fullSpoke, -0.062, 0.062, { bevel: 0.020, at: spokeMat });
      } else {
        const stubLen = i === 4 ? 0.42 : 0.37;
        const stub = [
          [0.24, -0.082],
          [stubLen, -0.102],
          [stubLen - 0.045, 0.102],
          [0.24, 0.082],
        ];
        b.plate(stub, -0.062, 0.062, { bevel: 0.015, at: spokeMat });
      }
    }

    // B. SMALL PIECE (~6 teeth arc: indices -1..4, with teeth 2 & 3 still missing + snapped outer spoke stub)
    // Placed cleanly to the front-right of the wooden stand on y = 0.10, clearing the rail and staying <= 2.6 m wide!
    const smallAt = at(0.68, 0.10, -0.34, Math.PI / 2, 0, 1.15);
    const smallArc = gearArcOutline(22, -1, 4, 0.68, 0.825, 1.0, new Set([2, 3]));
    b.plate(smallArc, -0.10, 0.10, { bevel: 0.020, at: smallAt });
    b.plate(ringArcOutline(22, -1, 4, 0.618, 0.695), -0.078, 0.078, { bevel: 0.014, at: smallAt });

    // Outer fractured spoke stub attached to the small piece (at spoke i=4 angle = 18°)
    const smallSpokeAng = (4 / 5) * Math.PI * 2 + Math.PI / 2;
    const smallStub = [
      [0.45, -0.115],
      [0.655, -0.148],
      [0.655, 0.148],
      [0.485, 0.115],
    ];
    b.plate(smallStub, -0.062, 0.062, {
      bevel: 0.015,
      at: smallAt.clone().multiply(at(0, 0, 0, 0, 0, smallSpokeAng)),
    });

    // Two snapped brass teeth lying flat on y = 0 near the broken small piece
    const tooth = brokenToothOutline();
    for (const [tx, tz, ry] of [[0.92, 0.44, 0.55], [0.24, 0.46, -0.95]]) {
      b.plate(tooth, -0.095, 0.095, {
        bevel: 0.016,
        at: at(tx, 0.095, tz, Math.PI / 2, ry, 0),
      });
    }

    parts.push(b.take('brass', 'gear-pieces'));
  }

  return { parts };
}
