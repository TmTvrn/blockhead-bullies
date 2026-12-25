// Low craftsman wooden gate on two steel coils in brass seats (3 stages:
// 0 = whole gate swinging smoothly on both coils,
// 1 = cracked along the grain with raw wood showing and loose splinter,
// 2 = torn off the right coil, hanging askew from the left coil with the free coil standing in its seat).
// Origin: middle of the foot (y = 0 at base of brass seats).
export const info = { id: 'spring-gate', size: [2.4, 1.3, 0.9], triangles: 12000, stages: [0, 1, 2] };

export function make(kit, { stage = 0 } = {}) {
  const { T, Board, at, own } = kit;
  const parts = [];

  function makeGeo(P, N, E, I) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('edge', new T.Float32BufferAttribute(E, 1));
    g.setIndex(I);
    return g;
  }

  // Smooth helical steel coil spring around local +Y from y0 to y1.
  function makeCoil(name, {
    x = 0, y0 = 0.08, y1 = 0.44, z = 0,
    coilR = 0.125, wireR = 0.032, turns = 3.25,
    steps = 48, nRad = 12,
    leanX = 0, leanZ = 0,
  } = {}) {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const ang = t * turns * Math.PI * 2;
      // Slightly tighter end-rings so top and bottom sit flat in the brass cups
      const endEase = t < 0.08 ? t / 0.08 : t > 0.92 ? (1 - t) / 0.08 : 1;
      const y = y0 + (y1 - y0) * (0.04 + 0.92 * t);
      const bend = t * t;
      pts.push(new T.Vector3(
        x + Math.cos(ang) * coilR + leanX * bend,
        y,
        z + Math.sin(ang) * coilR + leanZ * bend
      ));
    }

    // Parallel-transport frames along helix
    const tangents = [];
    for (let i = 0; i <= steps; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(steps, i + 1)];
      tangents.push(b.clone().sub(a).normalize());
    }
    const frames = [];
    let u = new T.Vector3(0, 1, 0).addScaledVector(tangents[0], -tangents[0].y).normalize();
    let v = new T.Vector3().crossVectors(tangents[0], u).normalize();
    frames.push({ p: pts[0], t: tangents[0], u: u.clone(), v: v.clone() });
    for (let i = 1; i <= steps; i++) {
      const axis = new T.Vector3().crossVectors(tangents[i - 1], tangents[i]);
      const s = axis.length();
      if (s > 1e-6) {
        axis.divideScalar(s);
        u.applyAxisAngle(axis, Math.atan2(s, tangents[i - 1].dot(tangents[i])));
      }
      u.addScaledVector(tangents[i], -u.dot(tangents[i])).normalize();
      v = new T.Vector3().crossVectors(tangents[i], u).normalize();
      frames.push({ p: pts[i], t: tangents[i], u: u.clone(), v: v.clone() });
    }

    const P = [], N = [], E = [], I = [];
    const ringIdx = [];
    for (let i = 0; i <= steps; i++) {
      const f = frames[i];
      ringIdx.push(P.length / 3);
      for (let j = 0; j < nRad; j++) {
        const a = (j / nRad) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const nx = f.u.x * ca + f.v.x * sa;
        const ny = f.u.y * ca + f.v.y * sa;
        const nz = f.u.z * ca + f.v.z * sa;
        P.push(f.p.x + nx * wireR, f.p.y + ny * wireR, f.p.z + nz * wireR);
        N.push(nx, ny, nz);
        E.push(0);
      }
    }
    for (let i = 0; i < steps; i++) {
      const r0 = ringIdx[i], r1 = ringIdx[i + 1];
      for (let j = 0; j < nRad; j++) {
        const j1 = (j + 1) % nRad;
        I.push(r0 + j, r0 + j1, r1 + j1, r0 + j, r1 + j1, r1 + j);
      }
    }

    // Cap both ends of coil wire cleanly
    for (const [idx, sign] of [[0, -1], [steps, 1]]) {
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
        P.push(f.p.x + rx * wireR, f.p.y + ry * wireR, f.p.z + rz * wireR);
        N.push(nx, ny, nz);
        E.push(0.4);
      }
      for (let j = 0; j < nRad; j++) {
        const j1 = (j + 1) % nRad;
        if (sign > 0) I.push(cIdx, rim + j, rim + j1);
        else I.push(cIdx, rim + j1, rim + j);
      }
    }

    return own('spring', name, makeGeo(P, N, E, I));
  }

  // Stepped cast-brass ground seat cup at (cx, 0, 0) with dark recessed pocket & 3 steel mounting bolts.
  function addBrassSeat(cx, label) {
    const bBrass = new Board();
    bBrass.turned([
      [0, 0.0],
      [0.215, 0.0, 0],
      [0.220, 0.015, 0.65],
      [0.220, 0.052, 0],
      [0.205, 0.064, 0.75],
      [0.182, 0.068, 0],
      [0.182, 0.122, 0],
      [0.172, 0.132, 0.80],
      [0.146, 0.132, 0.45],
      [0.146, 0.068, 0],
      [0, 0.068],
    ], 32, { at: at(cx, 0, 0) });
    parts.push(bBrass.take('brass', `seat-${label}`));

    // Dark recessed pocket floor inside the brass cup
    const bDark = new Board();
    bDark.turned([[0, 0.066], [0.144, 0.066], [0.144, 0.074], [0, 0.074]], 20, { at: at(cx, 0, 0) });
    parts.push(bDark.take('dark', `seat-bore-${label}`));

    // 3 small steel anchor bolts on the lower brass flange
    const bBolt = new Board();
    for (let i = 0; i < 3; i++) {
      const a = 0.45 + (i / 3) * Math.PI * 2;
      bBolt.turned([
        [0, 0.052],
        [0.020, 0.052, 0],
        [0.020, 0.074, 0.75],
        [0.014, 0.080, 0.5],
        [0, 0.080],
      ], 6, { at: at(cx + Math.cos(a) * 0.198, 0, Math.sin(a) * 0.198) });
    }
    parts.push(bBolt.take('steel', `seat-bolts-${label}`));
  }

  // Upper cast-brass spring socket cap bolted cleanly to the underside of the gate rail (bottom-to-top profile!).
  function addUpperCap(targetParts, x, y, z, name, mExtra = null) {
    const b = new Board();
    const m = mExtra ? mExtra.clone().multiply(at(x, y, z)) : at(x, y, z);
    b.turned([
      [0, 0.042],
      [0.146, 0.042, 0],
      [0.146, 0.0, 0.45],
      [0.178, 0.0, 0.80],
      [0.192, 0.016, 0],
      [0.192, 0.060, 0.75],
      [0.185, 0.072, 0],
      [0, 0.072],
    ], 28, { at: m });
    targetParts.push(b.take('brass', name));
  }

  // Domed brass stud (matching the winding road's brass studs!) facing +Z or -Z.
  function addStud(board, x, y, z, signZ = 1, r = 0.028) {
    const m = at(x, y, z, signZ > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0);
    board.turned([
      [0, 0],
      [r, 0, 0.6],
      [r * 0.94, 0.008, 0.7],
      [r * 0.68, 0.016, 0.4],
      [0, 0.020],
    ], 12, { at: m });
  }

  // === LAYOUT CONSTANTS ===
  const COIL_X = 0.74;
  const PIVOT_Y = 0.25; // mid-height of coils where gate swings

  // Static ground seats (always rooted at y = 0)
  addBrassSeat(-COIL_X, 'left');
  addBrassSeat(COIL_X, 'right');

  // Helper to build the low wooden gate in gate-local space (relative to origin (0, PIVOT_Y, 0)).
  // Bottom rail center at local y = 0.25 (world y = 0.50), top rail center at local y = 0.81 (world y = 1.06).
  function buildGateAssembly(targetParts, { cracked = false, tornRight = false } = {}) {
    const bPlank = new Board();
    const bRose = new Board();
    const bGold = new Board();
    const bTrunk = new Board();
    const bBrass = new Board();

    const yBot = 0.25; // world 0.50 (underside at 0.432)
    const yTop = 0.81; // world 1.06
    const capY = yBot - 0.138; // cap top at yBot - 0.066 (flush into bottom rail underside)

    if (!cracked && !tornRight) {
      // === INTACT GATE (Stage 0) ===
      bPlank.box(0, yBot, 0, 2.08, 0.135, 0.125, { bevel: 0.016 });
      bGold.box(0, yTop, 0, 2.14, 0.135, 0.130, { bevel: 0.016 });

      const slatXs = [-0.76, -0.38, 0.0, 0.38, 0.76];
      for (let i = 0; i < slatXs.length; i++) {
        const sx = slatXs[i];
        const targetB = i % 2 === 0 ? bRose : bPlank;
        targetB.box(sx, 0.55, 0, 0.21, 0.78, 0.068, { bevel: 0.014 });
        targetB.box(sx, 0.955, 0, 0.175, 0.055, 0.062, { bevel: 0.014 });
        for (const sz of [1, -1]) {
          addStud(bBrass, sx, yBot, sz * 0.062, sz, 0.026);
          addStud(bBrass, sx, yTop, sz * 0.064, sz, 0.026);
        }
      }

      // Diagonal wooden cross-brace mortised cleanly between the top and bottom rails
      bTrunk.box(0, 0.53, -0.022, 1.38, 0.084, 0.044, {
        bevel: 0.009,
        at: at(0, 0, 0, 0, 0, 0.33),
      });

      addUpperCap(targetParts, -COIL_X, capY, 0, 'cap-left');
      addUpperCap(targetParts, COIL_X, capY, 0, 'cap-right');
    } else if (cracked) {
      // === CRACKED GATE (Stage 1): split diagonally near x = +0.22 with exposed raw trunk wood ===
      const splitX = 0.22;
      bPlank.box(-0.42, yBot, 0, 1.24, 0.135, 0.125, { bevel: 0.015 });
      bGold.box(-0.40, yTop, 0, 1.28, 0.135, 0.130, { bevel: 0.015 });
      const mCrackR = at(0.64, -0.025, 0.018, 0.04, -0.05, -0.09);
      bPlank.box(0, yBot, 0, 0.80, 0.135, 0.125, { bevel: 0.015, at: mCrackR });
      bGold.box(0.02, yTop, 0, 0.82, 0.135, 0.130, { bevel: 0.015, at: mCrackR });

      // Jagged exposed raw `trunk` wood splinters protruding inside both rail cracks
      bTrunk.box(splitX - 0.01, yBot + 0.015, 0.01, 0.14, 0.048, 0.095, { bevel: 0.006, at: at(0, 0, 0, 0, 0, -0.14) });
      bTrunk.box(splitX + 0.02, yBot - 0.025, -0.01, 0.16, 0.042, 0.088, { bevel: 0.006, at: at(0, 0, 0, 0, 0, 0.18) });
      bTrunk.box(splitX + 0.02, yTop + 0.018, 0.01, 0.15, 0.046, 0.096, { bevel: 0.006, at: at(0, 0, 0, 0, 0, 0.16) });
      bTrunk.box(splitX + 0.04, yTop - 0.024, -0.01, 0.17, 0.040, 0.090, { bevel: 0.006, at: at(0, 0, 0, 0, 0, -0.20) });

      // Subtle dark shadow core inside the deep rail cracks
      const bDark = new Board();
      bDark.box(splitX + 0.005, yBot - 0.004, 0, 0.036, 0.11, 0.095, { bevel: 0.004 });
      bDark.box(splitX + 0.025, yTop - 0.004, 0, 0.038, 0.11, 0.098, { bevel: 0.004 });
      targetParts.push(bDark.take('dark', 'crack-shadow'));

      const leftSlats = [[-0.76, 0, 0], [-0.38, 0, 0], [0.0, 0.03, -0.05]];
      for (let i = 0; i < leftSlats.length; i++) {
        const [sx, dz, rz] = leftSlats[i];
        const targetB = i % 2 === 0 ? bRose : bPlank;
        const mS = at(sx, 0.55, dz, 0.04 * (i === 2 ? 1 : 0), 0, rz);
        targetB.box(0, 0, 0, 0.21, 0.78, 0.068, { bevel: 0.014, at: mS });
        targetB.box(0, 0.405, 0, 0.175, 0.055, 0.062, { bevel: 0.014, at: mS });
        for (const sz of [1, -1]) {
          addStud(bBrass, sx, yBot, sz * 0.062 + dz, sz, 0.026);
          addStud(bBrass, sx, yTop, sz * 0.064 + dz, sz, 0.026);
        }
      }
      const mS3 = mCrackR.clone().multiply(at(-0.24, 0.54, 0.032, 0.12, 0.05, -0.08));
      bPlank.box(0, 0, 0, 0.21, 0.74, 0.068, { bevel: 0.014, at: mS3 });
      bTrunk.box(0, 0.36, -0.01, 0.16, 0.08, 0.05, { bevel: 0.006, at: mS3 });
      const mS4 = mCrackR.clone().multiply(at(0.14, 0.55, 0, 0, 0, 0));
      bRose.box(0, 0, 0, 0.21, 0.78, 0.068, { bevel: 0.014, at: mS4 });
      bRose.box(0, 0.405, 0, 0.175, 0.055, 0.062, { bevel: 0.014, at: mS4 });
      for (const sz of [1, -1]) {
        addStud(bBrass, 0.76, yBot - 0.035, sz * 0.062 + 0.018, sz, 0.026);
        addStud(bBrass, 0.76, yTop - 0.035, sz * 0.064 + 0.018, sz, 0.026);
      }

      // Cracked diagonal brace mortised cleanly inside the rails
      bTrunk.box(-0.32, 0.43, -0.024, 0.76, 0.082, 0.042, { bevel: 0.009, at: at(0, 0, 0, 0, 0, 0.33) });
      bTrunk.box(0.38, 0.63, -0.028, 0.54, 0.082, 0.042, { bevel: 0.009, at: at(0, 0, 0, 0, 0, 0.24) });

      addUpperCap(targetParts, -COIL_X, capY, 0, 'cap-left');
      addUpperCap(targetParts, COIL_X, capY - 0.012, 0.01, 'cap-right');
    } else {
      // === TORN OFF RIGHT COIL (Stage 2): gate hangs from LEFT coil (-COIL_X), right end sheared off! ===
      bPlank.box(0.54, yBot, 0, 1.52, 0.135, 0.125, { bevel: 0.015 });
      bGold.box(0.57, yTop, 0, 1.58, 0.135, 0.130, { bevel: 0.015 });

      // Jagged raw `trunk` wood splinters at the torn right ends of both rails
      bTrunk.box(1.32, yBot + 0.022, 0.015, 0.22, 0.046, 0.088, { bevel: 0.006, at: at(0, 0, 0, 0, 0, 0.08) });
      bTrunk.box(1.28, yBot - 0.026, -0.012, 0.26, 0.042, 0.082, { bevel: 0.006, at: at(0, 0, 0, 0, 0, -0.14) });
      bTrunk.box(1.38, yTop + 0.020, -0.010, 0.24, 0.044, 0.086, { bevel: 0.006, at: at(0, 0, 0, 0, 0, -0.10) });
      bTrunk.box(1.34, yTop - 0.024, 0.014, 0.20, 0.040, 0.082, { bevel: 0.006, at: at(0, 0, 0, 0, 0, 0.15) });

      const slatXs = [-0.02, 0.36, 0.74, 1.12];
      for (let i = 0; i < slatXs.length; i++) {
        const sx = slatXs[i];
        const targetB = i % 2 === 0 ? bRose : bPlank;
        const twist = i === 3 ? -0.10 : 0;
        const mS = at(sx, 0.55, i === 3 ? 0.02 : 0, i === 3 ? 0.08 : 0, 0, twist);
        targetB.box(0, 0, 0, 0.21, 0.78, 0.068, { bevel: 0.014, at: mS });
        targetB.box(0, 0.405, 0, 0.175, 0.055, 0.062, { bevel: 0.014, at: mS });
        for (const sz of [1, -1]) {
          addStud(bBrass, sx, yBot, sz * 0.062, sz, 0.026);
          addStud(bBrass, sx, yTop, sz * 0.064, sz, 0.026);
        }
      }

      // Broken diagonal brace mortised inside rails
      bTrunk.box(0.54, 0.49, -0.024, 1.12, 0.082, 0.042, { bevel: 0.009, at: at(0, 0, 0, 0, 0, 0.33) });

      addUpperCap(targetParts, 0, capY, 0, 'cap-left');
    }

    targetParts.push(bPlank.take('plank', 'gate-plank'));
    targetParts.push(bRose.take('rose', 'gate-rose'));
    targetParts.push(bGold.take('gold', 'gate-gold'));
    targetParts.push(bTrunk.take('trunk', 'gate-trunk'));
    targetParts.push(bBrass.take('brass', 'gate-studs'));
  }

  // === STAGE 0: WHOLE SWINGING GATE ON TWO COILS ===
  if (stage === 0) {
    const gateParts = [];
    buildGateAssembly(gateParts, { cracked: false, tornRight: false });
    const coilL = [makeCoil('coil-left', { x: 0, y0: 0.0, y1: 0.31, z: 0 })];
    const coilR = [makeCoil('coil-right', { x: 0, y0: 0.0, y1: 0.31, z: 0 })];

    return {
      parts,
      moving: [
        { name: 'gate', at: [0, PIVOT_Y, 0], parts: gateParts },
        { name: 'coilL', at: [-COIL_X, 0.09, 0], parts: coilL },
        { name: 'coilR', at: [COIL_X, 0.09, 0], parts: coilR },
      ],
      tick(t, nodes) {
        const swing = Math.sin(t * 2.1) * 0.15;
        nodes.gate.rotation.x = swing;
        nodes.coilL.rotation.x = swing * 0.55;
        nodes.coilR.rotation.x = swing * 0.55;
      },
    };
  }

  // === STAGE 1: CRACKED GATE STILL ON BOTH COILS ===
  if (stage === 1) {
    const gateParts = [];
    buildGateAssembly(gateParts, { cracked: true, tornRight: false });
    const coilL = [makeCoil('coil-left', { x: 0, y0: 0.0, y1: 0.31, z: 0 })];
    const coilR = [makeCoil('coil-right', { x: 0, y0: 0.0, y1: 0.31, z: 0, leanX: 0.03, leanZ: 0.02 })];

    const bDebris = new Board();
    bDebris.box(0.28, 0.014, 0.24, 0.24, 0.022, 0.048, { bevel: 0.005, at: at(0, 0, 0, 0, 0.42, 0) });
    bDebris.box(0.08, 0.012, -0.22, 0.16, 0.018, 0.036, { bevel: 0.004, at: at(0, 0, 0, 0, -0.65, 0) });
    parts.push(bDebris.take('trunk', 'crack-splinters'));

    const bLooseStud = new Board();
    addStud(bLooseStud, 0.38, 0.002, 0.18, 1, 0.026);
    parts.push(bLooseStud.take('brass', 'loose-stud'));

    return {
      parts,
      moving: [
        { name: 'gate', at: [0, PIVOT_Y, 0], parts: gateParts },
        { name: 'coilL', at: [-COIL_X, 0.09, 0], parts: coilL },
        { name: 'coilR', at: [COIL_X, 0.09, 0], parts: coilR },
      ],
      tick(t, nodes) {
        const swing = Math.sin(t * 1.9) * 0.12;
        nodes.gate.rotation.x = swing;
        nodes.gate.rotation.z = -0.025 + Math.sin(t * 3.8) * 0.012;
        nodes.coilL.rotation.x = swing * 0.55;
        nodes.coilR.rotation.x = swing * 0.55;
      },
    };
  }

  // === STAGE 2: TORN OFF RIGHT COIL — SWUNG FORWARD & SLUMPED ON LEFT COIL, FREE RIGHT COIL CLEAR ===
  {
    // Right coil stands free & unloaded in its brass seat, slightly sprung back-right with torn rail stump on top!
    parts.push(makeCoil('coil-right-free', { x: COIL_X, y0: 0.09, y1: 0.40, z: 0, leanX: 0.055, leanZ: -0.04 }));
    const mFreeTop = at(COIL_X + 0.055, 0.38, -0.04, -0.10, 0.12, -0.14);
    addUpperCap(parts, 0, 0, 0, 'cap-right-free', mFreeTop);

    const bStumpP = new Board();
    bStumpP.box(0.03, 0.135, 0, 0.34, 0.135, 0.125, { bevel: 0.015, at: mFreeTop });
    parts.push(bStumpP.take('plank', 'torn-rail-stump'));

    const bStumpT = new Board();
    bStumpT.box(-0.15, 0.15, 0.01, 0.18, 0.048, 0.088, { bevel: 0.006, at: mFreeTop });
    bStumpT.box(-0.17, 0.105, -0.015, 0.22, 0.042, 0.082, { bevel: 0.006, at: mFreeTop });
    parts.push(bStumpT.take('trunk', 'torn-rail-splinters'));

    // Fallen 5th slat on the ground with raw splintered end + brass stud still attached (clean breathing room)
    const mFallen = at(0.84, 0.035, 0.44, 0, 0.68, 0);
    const bFallen = new Board();
    bFallen.box(0, 0, 0, 0.21, 0.068, 0.64, { bevel: 0.014, at: mFallen });
    parts.push(bFallen.take('rose', 'fallen-slat'));

    const bFallenSplint = new Board();
    bFallenSplint.box(0.02, 0.0, -0.34, 0.14, 0.042, 0.14, { bevel: 0.006, at: mFallen });
    bFallenSplint.box(0.26, 0.014, 0.34, 0.24, 0.022, 0.048, { bevel: 0.005, at: at(0, 0, 0, 0, 0.42, 0) });
    bFallenSplint.box(0.42, 0.012, -0.26, 0.18, 0.018, 0.040, { bevel: 0.004, at: at(0, 0, 0, 0, -0.75, 0) });
    parts.push(bFallenSplint.take('trunk', 'loose-chips'));

    const bFallenStud = new Board();
    bFallenStud.turned([
      [0, 0.034],
      [0.026, 0.034, 0.6],
      [0.020, 0.048, 0.5],
      [0, 0.052],
    ], 12, { at: mFallen.clone().multiply(at(0, 0, 0.18)) });
    parts.push(bFallenStud.take('brass', 'fallen-stud'));

    // Hanging broken gate pivoted on the LEFT coil (-COIL_X, PIVOT_Y, 0), swung dramatically forward (+Z) & slumped!
    const gateParts = [];
    buildGateAssembly(gateParts, { cracked: false, tornRight: true });
    const coilL = [makeCoil('coil-left', { x: 0, y0: 0.0, y1: 0.31, z: 0, leanX: 0.05, leanZ: 0.05 })];

    return {
      parts,
      moving: [
        { name: 'gate', at: [-COIL_X, PIVOT_Y, 0], parts: gateParts },
        { name: 'coilL', at: [-COIL_X, 0.09, 0], parts: coilL },
      ],
      tick(t, nodes) {
        const sway = Math.sin(t * 1.4) * 0.05;
        nodes.gate.rotation.z = -0.28 + sway * 0.3;
        nodes.gate.rotation.y = -0.36 + sway;
        nodes.gate.rotation.x = 0.08 + sway * 0.4;
        nodes.coilL.rotation.z = -0.14 + sway * 0.2;
      },
    };
  }
}
