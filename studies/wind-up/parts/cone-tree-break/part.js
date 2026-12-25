// Breakable turned wooden fir tree (3 stages: 0 = whole, 1 = top cone knocked askew on its dowel with chipped lip,
// 2 = cones lying around the stump with exposed dowel and sockets).
// Matches studies/wind-up/parts/cone-tree/part.js and reference/cone-tree.jpg.
export const info = { id: 'cone-tree-break', size: [2, 1.5, 2], triangles: 9000, stages: [0, 1, 2] };

export function make(kit, { stage = 0 } = {}) {
  const { T, Board, at, own } = kit;
  const parts = [];
  const N_RAD = 44;

  function makeGeo(P, N, E, I) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('edge', new T.Float32BufferAttribute(E, 1));
    g.setIndex(I);
    return g;
  }

  // Turned profile [[r, y, edge], ...] of a cone in local space (y = 0 at underside, y = height at top).
  function coneProfile(height, rBot, rTop, rSocket, {
    lipH = 0.028,
    concave = 0.012,
    grooves = [],
    roundTip = false,
  } = {}) {
    const prof = [];
    prof.push([rSocket, 0.008, 0]);
    prof.push([Math.max(rSocket + 0.02, rBot - lipH * 1.15), 0.0, 0]);
    prof.push([rBot - lipH * 0.42, 0.0, 0.2]);
    prof.push([rBot - lipH * 0.08, lipH * 0.22, 0.75]);
    prof.push([rBot, lipH * 0.58, 0.85]);
    prof.push([rBot - lipH * 0.07, lipH, 0.2]);

    const yStart = lipH;
    const yEnd = roundTip ? height - 0.052 : height;
    const flankH = yEnd - yStart;
    const rAt = (t) => (rBot - lipH * 0.07) * (1 - t) + rTop * t - Math.sin(t * Math.PI) * concave;

    const sortedG = [...grooves].sort((a, b) => a.t - b.t);
    const baseTs = [0.16, 0.36, 0.56, 0.76, 1.0];
    const samples = [];
    for (const t of baseTs) {
      if (!sortedG.some((g) => Math.abs(t - g.t) < (g.halfW / flankH) * 1.8)) {
        samples.push({ t, dr: 0, edge: 0 });
      }
    }
    for (const g of sortedG) {
      const dt = g.halfW / flankH;
      samples.push({ t: Math.max(0.02, g.t - dt), dr: 0, edge: 0.30 });
      samples.push({ t: g.t, dr: -g.depth, edge: 0.05 });
      samples.push({ t: Math.min(0.98, g.t + dt), dr: 0, edge: 0.30 });
    }
    samples.sort((a, b) => a.t - b.t);

    for (const s of samples) {
      prof.push([rAt(s.t) + s.dr, yStart + flankH * s.t, s.edge]);
    }

    if (roundTip) {
      const rT = rTop;
      prof.push([rT * 0.84, height - 0.028, 0.20]);
      prof.push([rT * 0.56, height - 0.010, 0.45]);
      prof.push([rT * 0.24, height - 0.002, 0.20]);
      prof.push([0, height, 0]);
    } else {
      prof.push([rTop * 0.85, height + 0.006, 0]);
      prof.push([0.048, height + 0.006, 0]);
    }
    return prof;
  }

  // Raw wood underside collar & dark drilled dowel socket for loose/askew cones.
  function addJoinery(name, matrix, height, rTop, rSocket, roundTip) {
    const bWood = new Board();
    bWood.turned([
      [0.046, 0.010],
      [rSocket + 0.015, 0.010, 0],
      [rSocket + 0.015, 0.022, 0],
      [0.046, 0.022],
    ], 22, { at: matrix });
    if (!roundTip) {
      bWood.turned([
        [0.046, height - 0.004],
        [rTop * 0.84, height - 0.004, 0],
        [rTop * 0.84, height + 0.007, 0.3],
        [0.046, height + 0.007, 0.4],
      ], 22, { at: matrix });
    }
    parts.push(bWood.take('trunk', `${name}-wood`));

    const bHole = new Board();
    bHole.turned([[0, 0.042], [0.047, 0.042], [0.047, 0.006], [0, 0.006]], 18, { at: matrix });
    if (!roundTip) {
      bHole.turned([[0, height - 0.02], [0.047, height - 0.02], [0.047, height + 0.008], [0, height + 0.008]], 18, { at: matrix });
    }
    parts.push(bHole.take('dark', `${name}-hole`));
  }

  // Standard smooth turned cone piece.
  function addConePiece(name, matrix, height, rBot, rTop, rSocket, opts = {}, showJoinery = false) {
    const bLeaf = new Board();
    bLeaf.turned(coneProfile(height, rBot, rTop, rSocket, opts), N_RAD, { at: matrix });
    parts.push(bLeaf.take('leaf', name));
    if (showJoinery) addJoinery(name, matrix, height, rTop, rSocket, !!opts.roundTip);
  }

  // Smoothly shaded turned cone with a clean wooden chip carved out of its lower lip at `chipAngle`,
  // exposing a crisp faceted raw-wood (`trunk`) fracture face while keeping the green body silky smooth!
  function addChippedCone(name, matrix, height, rBot, rTop, rSocket, opts, chipAngle = 0.65, chipHalfArc = 0.36, showJoinery = false) {
    const prof = coneProfile(height, rBot, rTop, rSocket, opts);
    const nP = prof.length;
    const nR = N_RAD;
    const mNorm = new T.Matrix3().getNormalMatrix(matrix);
    const vTmp = new T.Vector3();

    const yChipMax = (opts.lipH ?? 0.028) * 3.6;
    function chipFactor(y, th) {
      const da = ((th - chipAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (Math.abs(da) >= chipHalfArc || y >= yChipMax) return 0;
      const aFac = Math.cos((da / chipHalfArc) * (Math.PI * 0.5));
      const yFac = Math.max(0, 1 - y / yChipMax);
      return Math.pow(aFac, 0.7) * Math.pow(yFac, 0.65);
    }

    // Build 3D vertex grid + smooth analytical lathe normals for the green surface
    const grid = [];
    const smoothNor = [];
    const chipVal = [];
    for (let j = 0; j < nP; j++) {
      const [r0, y0] = prof[j];
      const [rPrev, yPrev] = prof[Math.max(0, j - 1)];
      const [rNext, yNext] = prof[Math.min(nP - 1, j + 1)];
      const dr = rNext - rPrev;
      const dy = yNext - yPrev;
      const nLen = Math.hypot(dy, dr) || 1;
      const nr0 = dy / nLen;
      const ny0 = -dr / nLen;

      const row = [], nRow = [], cRow = [];
      for (let i = 0; i < nR; i++) {
        const th = (i / nR) * Math.PI * 2;
        const ct = Math.cos(th), st = Math.sin(th);
        const c = chipFactor(y0, th);
        // Clean inward-carved wood-chip scoop along the lower lip (no vertical fold/pinch)
        const r = Math.max(rSocket + 0.02, r0 - c * 0.075);
        row.push(new T.Vector3(r * ct, y0, r * st));
        nRow.push(new T.Vector3(nr0 * ct, ny0, nr0 * st).normalize());
        cRow.push(c);
      }
      grid.push(row);
      smoothNor.push(nRow);
      chipVal.push(cRow);
    }

    // Green painted smooth body (indexed grid skipping chipped quads)
    const P = [], N = [], E = [], I = [];
    const idxMap = [];
    for (let j = 0; j < nP; j++) {
      const rowIdx = [];
      for (let i = 0; i < nR; i++) {
        rowIdx.push(P.length / 3);
        vTmp.copy(grid[j][i]).applyMatrix4(matrix);
        P.push(vTmp.x, vTmp.y, vTmp.z);
        const wn = smoothNor[j][i].clone().applyMatrix3(mNorm).normalize();
        N.push(wn.x, wn.y, wn.z);
        E.push(prof[j][2] ?? 0);
      }
      idxMap.push(rowIdx);
    }

    // Raw pale wood fracture scar (crisp flat-faceted carved faces)
    const PChip = [], NChip = [], EChip = [], IChip = [];
    function pushScarQuad(a, b, c, d) {
      const base = PChip.length / 3;
      const ab = b.clone().sub(a), ac = c.clone().sub(a);
      const nor = ab.cross(ac).normalize();
      if (nor.lengthSq() < 0.1) nor.set(0, 1, 0);
      const wn = nor.clone().applyMatrix3(mNorm).normalize();
      for (const pt of [a, b, c, d]) {
        vTmp.copy(pt).applyMatrix4(matrix);
        PChip.push(vTmp.x, vTmp.y, vTmp.z);
        NChip.push(wn.x, wn.y, wn.z);
        EChip.push(0.25);
      }
      IChip.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }

    for (let j = 0; j < nP - 1; j++) {
      for (let i = 0; i < nR; i++) {
        const i1 = (i + 1) % nR;
        const cAvg = (chipVal[j][i] + chipVal[j][i1] + chipVal[j + 1][i1] + chipVal[j + 1][i]) * 0.25;
        if (cAvg > 0.14) {
          pushScarQuad(grid[j][i], grid[j + 1][i], grid[j + 1][i1], grid[j][i1]);
        } else {
          const a = idxMap[j][i], b = idxMap[j][i1], c = idxMap[j + 1][i1], d = idxMap[j + 1][i];
          I.push(a, d, c, a, c, b);
        }
      }
    }

    parts.push(own('leaf', name, makeGeo(P, N, E, I)));
    if (PChip.length) parts.push(own('trunk', `${name}-chip-scar`, makeGeo(PChip, NChip, EChip, IChip)));
    if (showJoinery) addJoinery(name, matrix, height, rTop, rSocket, !!opts.roundTip);
  }

  // Curved wedge-shaped broken wooden chip lying on y = 0 (painted green lip outside + pale raw wood inside).
  function addLooseChip(name, x, z, yaw, scale = 1) {
    const bLeaf = new Board();
    const bWood = new Board();
    const m = at(x, 0.016 * scale, z, 0.06, yaw, 0.04);
    bLeaf.box(0, 0.008 * scale, 0.014 * scale, 0.15 * scale, 0.028 * scale, 0.032 * scale, { bevel: 0.009 * scale, at: m });
    bWood.box(0, 0.002 * scale, -0.014 * scale, 0.13 * scale, 0.024 * scale, 0.036 * scale, { bevel: 0.005 * scale, at: m });
    parts.push(bLeaf.take('leaf', `${name}-paint`));
    parts.push(bWood.take('trunk', `${name}-wood`));
  }

  // Exact resting Matrix4 for a fallen cone lying tangentially flat on y = 0!
  function fallenConeMatrix(cx, cz, yaw, rBot, rTop, height) {
    const alpha = Math.atan2(rBot - rTop, height);
    const tilt = Math.PI / 2 + alpha;
    const y0 = rBot * Math.cos(alpha);
    return new T.Matrix4()
      .makeTranslation(cx, y0, cz)
      .multiply(new T.Matrix4().makeRotationY(yaw))
      .multiply(new T.Matrix4().makeRotationZ(-tilt));
  }

  // === SHARED CONE SPECS (matching cone-tree) ===
  const TIER1 = { h: 0.435, rBot: 0.44, rTop: 0.270, rSock: 0.132, opts: { lipH: 0.032, concave: 0.013, grooves: [{ t: 0.24, depth: 0.0024, halfW: 0.004 }, { t: 0.56, depth: 0.0022, halfW: 0.004 }] } };
  const TIER2 = { h: 0.420, rBot: 0.365, rTop: 0.195, rSock: 0.175, opts: { lipH: 0.028, concave: 0.011, grooves: [{ t: 0.28, depth: 0.0022, halfW: 0.0038 }, { t: 0.64, depth: 0.0020, halfW: 0.0038 }] } };
  const TIER3 = { h: 0.455, rBot: 0.280, rTop: 0.048, rSock: 0.125, opts: { lipH: 0.025, concave: 0.009, grooves: [{ t: 0.30, depth: 0.0020, halfW: 0.0036 }, { t: 0.62, depth: 0.0018, halfW: 0.0036 }], roundTip: true } };

  // === STOUT RAW TURNED TRUNK (present in all 3 stages; top dowel exposed in Stage 2) ===
  {
    const b = new Board();
    const prof = [
      [0, 0.0, 0],
      [0.145, 0.0, 0],
      [0.158, 0.010, 0.50],
      [0.158, 0.058, 0],
      [0.156, 0.063, 0.25],
      [0.157, 0.068, 0],
      [0.152, 0.262, 0],
      [0.150, 0.267, 0.25],
      [0.151, 0.272, 0],
      [0.149, 0.332, 0],
      [0.138, 0.344, 0.35],
      [0.048, 0.344, 0.30],
    ];
    if (stage === 2) {
      prof.push(
        [0.046, 0.35, 0],
        [0.045, 0.565, 0],
        [0.036, 0.585, 0.65],
        [0, 0.588, 0],
      );
    } else {
      prof.push([0.136, 0.38, 0], [0, 0.38, 0]);
    }
    b.turned(prof, N_RAD);
    parts.push(b.take('trunk', 'trunk'));
  }

  // === STAGE 0: WHOLE UPRIGHT CONE TREE ===
  if (stage === 0) {
    addConePiece('tier-1', at(0, 0.335, 0), TIER1.h, TIER1.rBot, TIER1.rTop, TIER1.rSock, TIER1.opts, false);
    addConePiece('tier-2', at(0, 0.700, 0), TIER2.h, TIER2.rBot, TIER2.rTop, TIER2.rSock, TIER2.opts, false);
    addConePiece('tier-3', at(0, 1.045, 0), TIER3.h, TIER3.rBot, TIER3.rTop, TIER3.rSock, TIER3.opts, false);
  }

  // === STAGE 1: TOP CONE KNOCKED ASKEW ON ITS DOWEL WITH A CHIP OUT OF A LIP ===
  if (stage === 1) {
    addConePiece('tier-1', at(0, 0.335, 0), TIER1.h, TIER1.rBot, TIER1.rTop, TIER1.rSock, TIER1.opts, false);
    // Smoothly shaded Tier 2 with a crisp raw-wood chip knocked out of its front-right lower lip
    addChippedCone('tier-2', at(0, 0.700, 0), TIER2.h, TIER2.rBot, TIER2.rTop, TIER2.rSock, TIER2.opts, 0.72, 0.36, true);

    // Proud exposed wooden dowel sticking up out of Tier 2 (clearly visible under the askew top cone!)
    const bDowel = new Board();
    bDowel.turned([
      [0, 0.0],
      [0.044, 0.0, 0],
      [0.044, 0.25, 0],
      [0.036, 0.268, 0.6],
      [0, 0.272, 0],
    ], 20, { at: at(0.0, 1.05, 0.0, -0.10, 0, 0.20) });
    parts.push(bDowel.take('trunk', 'top-dowel'));

    // Top cone (Tier 3) knocked askew back-left on its dowel so its underside and the dowel show clearly!
    const mAskew = new T.Matrix4()
      .makeTranslation(-0.075, 1.165, -0.045)
      .multiply(new T.Matrix4().makeRotationZ(0.46))
      .multiply(new T.Matrix4().makeRotationX(-0.26));
    addConePiece('tier-3', mAskew, TIER3.h, TIER3.rBot, TIER3.rTop, TIER3.rSock, TIER3.opts, true);

    // Knocked-off painted wooden chip lying on the ground beside the trunk
    addLooseChip('fallen-chip', 0.38, 0.30, 0.85, 1.0);
  }

  // === STAGE 2: ALL THREE CONES LYING CLEARLY AROUND THE EXPOSED-DOWEL STUMP ===
  if (stage === 2) {
    // Spread cleanly around the stump (stump + dowel clearly framed in center, zero overlap)
    const m1 = fallenConeMatrix(-0.56, -0.48, 0.42, TIER1.rBot, TIER1.rTop, TIER1.h);
    addConePiece('tier-1', m1, TIER1.h, TIER1.rBot, TIER1.rTop, TIER1.rSock, TIER1.opts, true);

    // Orient Tier 2 so its carved raw-wood chip faces upward toward the camera
    const m2 = fallenConeMatrix(0.66, 0.24, -2.30, TIER2.rBot, TIER2.rTop, TIER2.h);
    addChippedCone('tier-2', m2, TIER2.h, TIER2.rBot, TIER2.rTop, TIER2.rSock, TIER2.opts, Math.PI, 0.38, true);

    const m3 = fallenConeMatrix(-0.48, 0.56, 2.05, TIER3.rBot, TIER3.rTop, TIER3.h);
    addConePiece('tier-3', m3, TIER3.h, TIER3.rBot, TIER3.rTop, TIER3.rSock, TIER3.opts, true);

    // Loose broken wooden chip + 2 small raw wood splinters around the stump
    addLooseChip('fallen-chip', 0.28, -0.40, 1.25, 1.0);
    const bSplint = new Board();
    bSplint.box(0, 0.011, 0, 0.14, 0.018, 0.036, { bevel: 0.004, at: at(0.08, 0, 0.38, 0, 0.45, 0) });
    bSplint.box(0, 0.010, 0, 0.10, 0.015, 0.028, { bevel: 0.004, at: at(0.32, 0, -0.14, 0, -0.85, 0) });
    parts.push(bSplint.take('trunk', 'splinters'));
  }

  return { parts };
}
