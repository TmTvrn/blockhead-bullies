// Calm, repeatable background pipe run: three thin pipes side by side with two bends,
// violet wall-mount clamps, one small valve, and one short clear sight-glass with slime moving through it.
// Origin: middle of the wall side (wall plane at z = 0, hardware projects into +z).
export const info = { id: 'pipe-run', size: [5, 3, 0.6], triangles: 10000 };

export function make(kit) {
  const { T, Board, at, own, noise } = kit;
  const parts = [];

  function makeGeo(P, N, E, I) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('edge', new T.Float32BufferAttribute(E, 1));
    g.setIndex(I);
    return g;
  }

  // Parallel-transport frames along a 3D polyline.
  function pathFrames(pts, initUp = new T.Vector3(0, 0, 1)) {
    const vecs = pts.map((p) => new T.Vector3(...p));
    const n = vecs.length;
    const tangents = [];
    for (let i = 0; i < n; i++) {
      const a = vecs[Math.max(0, i - 1)];
      const b = vecs[Math.min(n - 1, i + 1)];
      tangents.push(b.clone().sub(a).normalize());
    }
    const frames = [];
    let u = initUp.clone().addScaledVector(tangents[0], -initUp.dot(tangents[0]));
    if (u.lengthSq() < 1e-6) u.set(0, 1, 0);
    u.normalize();
    let v = new T.Vector3().crossVectors(tangents[0], u).normalize();
    frames.push({ p: vecs[0], t: tangents[0], u: u.clone(), v: v.clone() });

    for (let i = 1; i < n; i++) {
      const tPrev = tangents[i - 1];
      const tCur = tangents[i];
      const axis = new T.Vector3().crossVectors(tPrev, tCur);
      const s = axis.length();
      if (s > 1e-6) {
        const ang = Math.atan2(s, tPrev.dot(tCur));
        axis.divideScalar(s);
        u.applyAxisAngle(axis, ang);
      }
      u.addScaledVector(tCur, -u.dot(tCur)).normalize();
      v = new T.Vector3().crossVectors(tCur, u).normalize();
      frames.push({ p: vecs[i], t: tCur, u: u.clone(), v: v.clone() });
    }
    return frames;
  }

  // Smooth solid swept tube along polyline frames with optional closed end caps.
  function sweptTube(kind, name, pts, r, nRad = 16, capStart = true, capEnd = true) {
    const frames = pathFrames(pts, new T.Vector3(0, 0, 1));
    const P = [], N = [], E = [], I = [];
    const ringIdx = [];

    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      ringIdx.push(P.length / 3);
      for (let j = 0; j < nRad; j++) {
        const a = (j / nRad) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const nx = f.u.x * ca + f.v.x * sa;
        const ny = f.u.y * ca + f.v.y * sa;
        const nz = f.u.z * ca + f.v.z * sa;
        P.push(f.p.x + nx * r, f.p.y + ny * r, f.p.z + nz * r);
        N.push(nx, ny, nz);
        E.push(0);
      }
    }
    for (let i = 0; i < frames.length - 1; i++) {
      const r0 = ringIdx[i], r1 = ringIdx[i + 1];
      for (let j = 0; j < nRad; j++) {
        const j1 = (j + 1) % nRad;
        I.push(r0 + j, r0 + j1, r1 + j1, r0 + j, r1 + j1, r1 + j);
      }
    }

    function cap(idx, sign) {
      const f = frames[idx];
      const cIdx = P.length / 3;
      const nx = f.t.x * sign, ny = f.t.y * sign, nz = f.t.z * sign;
      P.push(f.p.x, f.p.y, f.p.z);
      N.push(nx, ny, nz);
      E.push(0);
      const rim = P.length / 3;
      for (let j = 0; j < nRad; j++) {
        const a = (j / nRad) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const rx = f.u.x * ca + f.v.x * sa;
        const ry = f.u.y * ca + f.v.y * sa;
        const rz = f.u.z * ca + f.v.z * sa;
        P.push(f.p.x + rx * r, f.p.y + ry * r, f.p.z + rz * r);
        N.push(nx, ny, nz);
        E.push(0.4);
      }
      for (let j = 0; j < nRad; j++) {
        const j1 = (j + 1) % nRad;
        if (sign > 0) I.push(cIdx, rim + j, rim + j1);
        else I.push(cIdx, rim + j1, rim + j);
      }
    }
    if (capStart) cap(0, -1);
    if (capEnd) cap(frames.length - 1, 1);

    return own(kind, name, makeGeo(P, N, E, I));
  }

  // Compact turned hex bolt for wall clamps & collars.
  function addHexBolt(board, mWorld, r = 0.022, h = 0.018) {
    board.turned([
      [0, 0],
      [r, 0, 0],
      [r, h * 0.72, 0.80],
      [r * 0.70, h, 0.5],
      [0, h],
    ], 6, { at: mWorld });
  }

  // === LAYOUT DIMENSIONS (origin: middle of the wall side at z = 0) ===
  const Z_PIPE = 0.24;
  const R_PIPE = 0.076;
  const SP = 0.23;
  const X_LEFT = -2.44;
  const X_RIGHT = 2.44;
  const X_MID = -0.25;
  const Y_LO = -0.96;
  const Y_HI = 0.96;
  const R_BEND_MID = 0.42;
  const BEND_STEPS = 12;

  function buildPipePath(lane, { stopAtX = null, startAtX = null } = {}) {
    const off = lane * SP;
    const c1x = X_MID - R_BEND_MID;
    const c1y = Y_LO + R_BEND_MID;
    const r1 = R_BEND_MID - off;

    const c2x = X_MID + R_BEND_MID;
    const c2y = Y_HI - R_BEND_MID;
    const r2 = R_BEND_MID + off;

    if (startAtX !== null) {
      return [[startAtX, Y_HI + off, Z_PIPE], [X_RIGHT, Y_HI + off, Z_PIPE]];
    }

    const pts = [];
    pts.push([X_LEFT, Y_LO + off, Z_PIPE]);
    pts.push([c1x, Y_LO + off, Z_PIPE]);
    for (let i = 1; i <= BEND_STEPS; i++) {
      const a = -Math.PI / 2 + (Math.PI / 2) * (i / BEND_STEPS);
      pts.push([c1x + Math.cos(a) * r1, c1y + Math.sin(a) * r1, Z_PIPE]);
    }
    for (let i = 0; i <= BEND_STEPS; i++) {
      const a = Math.PI - (Math.PI / 2) * (i / BEND_STEPS);
      pts.push([c2x + Math.cos(a) * r2, c2y + Math.sin(a) * r2, Z_PIPE]);
    }
    const endX = stopAtX !== null ? stopAtX : X_RIGHT;
    pts.push([endX, Y_HI + off, Z_PIPE]);
    return pts;
  }

  // === 1. THREE PARALLEL CALM BACKGROUND PIPES (with gap on middle pipe for clear sight-glass) ===
  const CLEAR_X0 = 0.56;
  const CLEAR_X1 = 1.46;
  const CLEAR_MID_X = (CLEAR_X0 + CLEAR_X1) * 0.5;

  parts.push(sweptTube('wall', 'pipe-lower', buildPipePath(-1), R_PIPE, 16, true, true));
  parts.push(sweptTube('wall', 'pipe-upper', buildPipePath(1), R_PIPE, 16, true, true));
  parts.push(sweptTube('wall', 'pipe-mid-a', buildPipePath(0, { stopAtX: CLEAR_X0 + 0.02 }), R_PIPE, 16, true, true));
  parts.push(sweptTube('wall', 'pipe-mid-b', buildPipePath(0, { startAtX: CLEAR_X1 - 0.02 }), R_PIPE, 16, true, true));

  // Slim stepped violet end coupling rings at x = X_LEFT and x = X_RIGHT (so repeated segments join cleanly)
  const bEnds = new Board();
  for (const lane of [-1, 0, 1]) {
    const off = lane * SP;
    for (const [ex, ey, rotZ] of [
      [X_LEFT + 0.03, Y_LO + off, Math.PI / 2],
      [X_RIGHT - 0.03, Y_HI + off, -Math.PI / 2],
    ]) {
      bEnds.turned([
        [R_PIPE - 0.005, -0.035],
        [R_PIPE + 0.024, -0.028, 0.65],
        [R_PIPE + 0.024, 0.028, 0.65],
        [R_PIPE - 0.005, 0.035],
      ], 16, { at: at(ex, ey, Z_PIPE, 0, 0, rotZ) });
    }
  }
  parts.push(bEnds.take('violet', 'end-collars'));

  // === 2. VIOLET WALL-MOUNT CLAMPS (rounded cylindrical straps + standoff rail + wall plate at z = 0) ===
  const bClamps = new Board();
  const bBolts = new Board();

  function addWallClamp(cx, cy, verticalRun = false) {
    const rotZ = verticalRun ? Math.PI / 2 : 0;
    const mBase = at(cx, cy, 0, 0, 0, rotZ);

    // Wall mounting backplate flush at z = 0 (spans all 3 pipes + top/bottom bolt ears)
    bClamps.box(0, 0, 0.022, 0.16, 0.86, 0.044, { bevel: 0.011, at: mBase });

    // Standoff rail bridging wall backplate cleanly into the back of all 3 pipe saddles
    bClamps.box(0, 0, 0.125, 0.105, 0.60, 0.17, { bevel: 0.011, at: mBase });

    // 3 contoured cylindrical clamping bands hugging each round pipe
    for (const lane of [-1, 0, 1]) {
      const ly = lane * SP;
      // Cylindrical ring aligned along local X (pipe axis)
      const mRing = mBase.clone().multiply(at(0, ly, Z_PIPE, 0, 0, -Math.PI / 2));
      bClamps.turned([
        [R_PIPE - 0.004, -0.056],
        [R_PIPE + 0.026, -0.048, 0.70],
        [R_PIPE + 0.026, 0.048, 0.70],
        [R_PIPE - 0.004, 0.056],
      ], 16, { at: mRing });
      // Small front clamping boss + bolt on the front (+Z) of each pipe strap
      bClamps.box(0, ly, Z_PIPE + R_PIPE + 0.020, 0.072, 0.056, 0.032, { bevel: 0.008, at: mBase });
      addHexBolt(bBolts, mBase.clone().multiply(at(0, ly, Z_PIPE + R_PIPE + 0.034, Math.PI / 2, 0, 0)), 0.015, 0.013);
    }

    // 2 wall-anchor hex bolts on the top and bottom ears of the mounting backplate
    for (const ey of [-0.375, 0.375]) {
      addHexBolt(bBolts, mBase.clone().multiply(at(0, ey, 0.042, Math.PI / 2, 0, 0)), 0.023, 0.019);
    }
  }

  addWallClamp(-1.68, Y_LO, false);
  addWallClamp(X_MID, 0.0, true);
  addWallClamp(1.88, Y_HI, false);
  parts.push(bClamps.take('violet', 'wall-clamps'));

  // === 3. SHORT CLEAR SIGHT-GLASS WITH STEPPED VIOLET COLLARS, RUBBER GASKETS & MOVING SLIME ===
  {
    const rClearOut = 0.098;
    const rClearIn = 0.078;
    const len = CLEAR_X1 - CLEAR_X0;

    // Double-walled clear sight-glass cylinder along +X (20mm acrylic wall thickness for crisp double specular)
    const bClear = new Board();
    const rMid = (rClearOut + rClearIn) * 0.5;
    bClear.turned([
      [rClearIn, 0],
      [rClearOut, 0, 0.4],
      [rClearOut, len, 0.4],
      [rMid, len + 0.006, 0.7],
      [rClearIn, len, 0.4],
      [rClearIn, 0],
    ], 24, { at: at(CLEAR_X0, Y_HI, Z_PIPE, 0, 0, -Math.PI / 2) });
    parts.push(bClear.take('clear', 'sight-glass'));

    // Two stepped violet collars + black rubber gaskets clamping both ends of the clear sight-glass
    const bSightCollar = new Board();
    const bGasket = new Board();
    for (const [cx, dir] of [[CLEAR_X0, 1], [CLEAR_X1, -1]]) {
      const mCol = at(cx, Y_HI, Z_PIPE, 0, 0, dir > 0 ? -Math.PI / 2 : Math.PI / 2);
      bSightCollar.turned([
        [R_PIPE - 0.005, -0.072],
        [0.104, -0.066, 0.65],
        [0.104, -0.024, 0],
        [0.094, -0.015, 0], // recessed groove
        [0.094, 0.012, 0],
        [0.128, 0.022, 0.70],
        [0.128, 0.056, 0],
        [0.118, 0.068, 0.70],
        [rClearOut + 0.006, 0.068, 0.3],
      ], 22, { at: mCol });
      // Black rubber sealing gasket lip gripping the clear acrylic tube
      bGasket.turned([
        [rClearOut - 0.002, 0.064],
        [rClearOut + 0.014, 0.068, 0.5],
        [rClearOut + 0.014, 0.086, 0.5],
        [rClearOut - 0.002, 0.090],
      ], 20, { at: mCol });
      for (const ang of [0, Math.PI]) {
        const mB = mCol.clone()
          .multiply(at(Math.cos(ang) * 0.124, 0.039, Math.sin(ang) * 0.124, 0, -ang, -Math.PI / 2));
        addHexBolt(bBolts, mB, 0.016, 0.014);
      }
    }
    parts.push(bSightCollar.take('violet', 'sight-collars'));
    parts.push(bGasket.take('black', 'sight-gaskets'));

    // Lush static base slime stream filling the lower ~55% of the clear sight-glass
    const P = [], N = [], E = [], I = [];
    const nS = 8;
    const nRad = 14;
    const rSlime = 0.072;
    const rings = [];
    for (let i = 0; i <= nS; i++) {
      const x = CLEAR_X0 - 0.02 + ((len + 0.04) * i) / nS;
      const ring = [];
      for (let j = 0; j < nRad; j++) {
        const a = (j / nRad) * Math.PI * 2;
        let cy = Math.cos(a) * rSlime;
        let cz = Math.sin(a) * rSlime;
        const yCut = 0.008 + Math.sin(x * 7.0) * 0.005;
        if (cy > yCut) cy = yCut + (noise(x * 5.0, cz * 12.0, 1.0) - 0.5) * 0.005;
        ring.push(new T.Vector3(x, Y_HI + cy, Z_PIPE + cz));
      }
      rings.push(ring);
    }
    const rIdx = [];
    for (let i = 0; i <= nS; i++) {
      rIdx.push(P.length / 3);
      for (let j = 0; j < nRad; j++) {
        const p = rings[i][j];
        const dTh = rings[i][(j + 1) % nRad].clone().sub(rings[i][(j - 1 + nRad) % nRad]);
        const dS = rings[Math.min(nS, i + 1)][j].clone().sub(rings[Math.max(0, i - 1)][j]);
        const nor = new T.Vector3().crossVectors(dTh, dS).normalize();
        P.push(p.x, p.y, p.z);
        N.push(nor.x, nor.y, nor.z);
        E.push(0);
      }
    }
    for (let i = 0; i < nS; i++) {
      const r0 = rIdx[i], r1 = rIdx[i + 1];
      for (let j = 0; j < nRad; j++) {
        const j1 = (j + 1) % nRad;
        I.push(r0 + j, r0 + j1, r1 + j1, r0 + j, r1 + j1, r1 + j);
      }
    }
    parts.push(own('slime', 'sight-base-slime', makeGeo(P, N, E, I)));
  }

  // === 4. ONE SMALL VIOLET VALVE (on the left horizontal upper pipe, balanced against sight-glass) ===
  {
    const vx = -1.04;
    const vy = Y_LO + SP;
    const vz = Z_PIPE;

    const bValve = new Board();
    bValve.turned([
      [R_PIPE - 0.004, -0.14],
      [0.106, -0.13, 0.65],
      [0.106, -0.058, 0],
      [0.120, -0.044, 0.70],
      [0.120, 0.044, 0],
      [0.106, 0.058, 0.70],
      [0.106, 0.13, 0.65],
      [R_PIPE - 0.004, 0.14],
    ], 20, { at: at(vx, vy, vz, 0, 0, Math.PI / 2) });

    bValve.turned([
      [0, 0.04],
      [0.080, 0.04, 0],
      [0.080, 0.13, 0.65],
      [0.062, 0.155, 0.65],
      [0.040, 0.16, 0],
      [0, 0.16],
    ], 18, { at: at(vx, vy, vz, Math.PI / 2, 0, 0) });

    // Compact 4-spoke violet handwheel facing +Z
    const wheelZ = vz + 0.245;
    const rWheel = 0.175;
    const rRim = 0.024;
    const P = [], N = [], E = [], I = [];
    const nMaj = 20, nMin = 8;
    for (let i = 0; i < nMaj; i++) {
      const th = (i / nMaj) * Math.PI * 2;
      const ct = Math.cos(th), st = Math.sin(th);
      for (let j = 0; j < nMin; j++) {
        const ph = (j / nMin) * Math.PI * 2;
        const cp = Math.cos(ph), sp = Math.sin(ph);
        const rr = rWheel + rRim * cp;
        P.push(vx + rr * ct, vy + rr * st, wheelZ + rRim * sp);
        N.push(cp * ct, cp * st, sp);
        E.push(Math.abs(sp) > 0.75 ? 0.45 : 0);
      }
    }
    for (let i = 0; i < nMaj; i++) {
      const i1 = (i + 1) % nMaj;
      for (let j = 0; j < nMin; j++) {
        const j1 = (j + 1) % nMin;
        const a = i * nMin + j, b = i1 * nMin + j, c = i1 * nMin + j1, d = i * nMin + j1;
        I.push(a, b, c, a, c, d);
      }
    }
    parts.push(own('violet', 'valve-rim', makeGeo(P, N, E, I)));

    for (let k = 0; k < 4; k++) {
      const ang = Math.PI * 0.25 + (k / 4) * Math.PI * 2;
      bValve.box(0, rWheel * 0.5, 0, 0.032, rWheel * 0.92, 0.026, {
        bevel: 0.006,
        at: at(vx, vy, wheelZ, 0, 0, ang),
      });
    }
    bValve.turned([
      [0, -0.028],
      [0.056, -0.025, 0.65],
      [0.056, 0.022, 0.70],
      [0.040, 0.034, 0.5],
      [0, 0.034],
    ], 18, { at: at(vx, vy, wheelZ, Math.PI / 2, 0, 0) });
    parts.push(bValve.take('violet', 'valve-body'));

    const bPack = new Board();
    bPack.turned([
      [0.020, 0.145],
      [0.048, 0.145, 0],
      [0.048, 0.185, 0.6],
      [0.022, 0.190, 0],
    ], 16, { at: at(vx, vy, vz, Math.PI / 2, 0, 0) });
    parts.push(bPack.take('black', 'valve-packing'));

    const bStem = new Board();
    bStem.turned([
      [0, 0.15],
      [0.022, 0.15, 0],
      [0.022, 0.255, 0],
      [0, 0.255],
    ], 14, { at: at(vx, vy, vz, Math.PI / 2, 0, 0) });
    parts.push(bStem.take('steel', 'valve-stem'));
    addHexBolt(bBolts, at(vx, vy, wheelZ + 0.030, Math.PI / 2, 0, 0), 0.026, 0.020);
  }

  parts.push(bBolts.take('steel', 'bolts'));

  // === 5. MOVING SLIME SURGES FLOWING THROUGH THE CLEAR SIGHT-GLASS ===
  // Plump liquid wave-pulses merged smoothly into the base slime stream, rising to ~82% pipe height
  // and hiding cleanly inside the opaque wall pipes (rSlime = 0.071 < R_PIPE = 0.076) at both ends.
  function makeSlimeSurge(name, length = 0.54, rMax = 0.071) {
    const P = [], N = [], E = [], I = [];
    const nS = 10, nRad = 14;
    const rings = [];
    for (let i = 0; i <= nS; i++) {
      const t = i / nS; // 0 (tail) -> 1 (nose)
      const x = (t - 0.5) * length;
      const env = Math.sin(t * Math.PI);
      // Asymmetric travelling liquid wave crest (steeper leading front, long trailing swell)
      const crest = Math.pow(env, 0.55) * (0.78 + 0.22 * Math.sin(t * Math.PI * 1.6));
      const yTop = -0.010 + crest * 0.068; // merges into base slime (-0.010) at ends, swells to +0.058 at peak
      const radScale = 0.85 + 0.15 * env;
      const ring = [];
      for (let j = 0; j < nRad; j++) {
        const a = (j / nRad) * Math.PI * 2;
        let cy = Math.cos(a) * rMax * radScale;
        let cz = Math.sin(a) * rMax * radScale;
        if (cy > yTop) cy = yTop + (noise(x * 6.0, cz * 14.0, 2.5) - 0.5) * 0.004 * env;
        ring.push(new T.Vector3(x, cy, cz));
      }
      rings.push(ring);
    }
    const rIdx = [];
    for (let i = 0; i <= nS; i++) {
      rIdx.push(P.length / 3);
      for (let j = 0; j < nRad; j++) {
        const p = rings[i][j];
        const dTh = rings[i][(j + 1) % nRad].clone().sub(rings[i][(j - 1 + nRad) % nRad]);
        const dS = rings[Math.min(nS, i + 1)][j].clone().sub(rings[Math.max(0, i - 1)][j]);
        const nor = new T.Vector3().crossVectors(dTh, dS).normalize();
        P.push(p.x, p.y, p.z);
        N.push(nor.x, nor.y, nor.z);
        E.push(0);
      }
    }
    for (let i = 0; i < nS; i++) {
      const r0 = rIdx[i], r1 = rIdx[i + 1];
      for (let j = 0; j < nRad; j++) {
        const j1 = (j + 1) % nRad;
        I.push(r0 + j, r0 + j1, r1 + j1, r0 + j, r1 + j1, r1 + j);
      }
    }
    return own('slime', name, makeGeo(P, N, E, I));
  }

  const slugA = [makeSlimeSurge('slime-surge-a', 0.52, 0.071)];
  const slugB = [makeSlimeSurge('slime-surge-b', 0.46, 0.070)];

  const FLOW_MIN = CLEAR_X0 - 0.28;
  const FLOW_MAX = CLEAR_X1 + 0.28;
  const FLOW_SPAN = FLOW_MAX - FLOW_MIN;

  return {
    parts,
    moving: [
      { name: 'slimeA', at: [CLEAR_MID_X, Y_HI, Z_PIPE], parts: slugA },
      { name: 'slimeB', at: [FLOW_MIN, Y_HI, Z_PIPE], parts: slugB },
    ],
    tick(t, nodes) {
      const pA = ((0.5 + t * 0.30) % 1 + 1) % 1;
      const pB = ((0.0 + t * 0.30) % 1 + 1) % 1;
      nodes.slimeA.position.x = FLOW_MIN + pA * FLOW_SPAN;
      nodes.slimeB.position.x = FLOW_MIN + pB * FLOW_SPAN;
    },
  };
}
