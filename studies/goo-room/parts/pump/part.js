// Squat violet slime pump with cooling fins, clear dome with slime inside, moving piston, and two pipe stubs with collars.
// No dedicated reference crop; matches the chunky, glossy, toy-industrial style of studies/goo-room/reference/picture.jpg.
export const info = { id: 'pump', size: [1.8, 1.6, 1.4], triangles: 12000 };

export function make(kit) {
  const { T, Board, at, own, screw, noise } = kit;
  const parts = [];

  function makeGeo(P, N, E, I) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('edge', new T.Float32BufferAttribute(E, 1));
    g.setIndex(I);
    return g;
  }

  function placeScrew(targetParts, mWorld, r = 0.040) {
    const pos = new T.Vector3(), quat = new T.Quaternion(), scl = new T.Vector3();
    mWorld.decompose(pos, quat, scl);
    const e = new T.Euler().setFromQuaternion(quat, 'XYZ');
    screw(targetParts, pos.x, pos.y, pos.z, r, e.x, e.y, e.z);
  }

  function addHexBolt(board, mWorld, r = 0.036, h = 0.030) {
    board.turned([
      [0, 0],
      [r, 0, 0],
      [r, h * 0.72, 0.85],
      [r * 0.72, h, 0.6],
      [0, h],
    ], 6, { at: mWorld });
  }

  // Double-walled clear dome (outer + inner shell, upward-facing top rim).
  function clearDome(name, yBase, rOut, rIn, hScale, topHoleR, nRad = 36, nLat = 9) {
    const P = [], N = [], E = [], I = [];
    const phiMax = Math.acos(Math.min(0.95, topHoleR / rOut));

    function buildWall(r, hs, normalSign, flip) {
      const rings = [];
      for (let j = 0; j <= nLat; j++) {
        const phi = (j / nLat) * phiMax;
        const cp = Math.cos(phi), sp = Math.sin(phi);
        const rad = r * cp;
        const y = yBase + r * hs * sp;
        const nr = cp / r;
        const ny = sp / (r * hs);
        const nLen = Math.hypot(nr, ny) || 1;
        const nrr = (nr / nLen) * normalSign;
        const nyy = (ny / nLen) * normalSign;
        const base = P.length / 3;
        rings.push(base);
        for (let i = 0; i < nRad; i++) {
          const th = (i / nRad) * Math.PI * 2;
          const ct = Math.cos(th), st = Math.sin(th);
          P.push(rad * ct, y, rad * st);
          N.push(nrr * ct, nyy, nrr * st);
          E.push(j === 0 || j === nLat ? 0.45 : 0);
        }
      }
      for (let j = 0; j < nLat; j++) {
        const r0 = rings[j], r1 = rings[j + 1];
        for (let i = 0; i < nRad; i++) {
          const i1 = (i + 1) % nRad;
          if (flip) I.push(r0 + i, r0 + i1, r1 + i1, r0 + i, r1 + i1, r1 + i);
          else I.push(r0 + i, r1 + i1, r0 + i1, r0 + i, r1 + i, r1 + i1);
        }
      }
      return rings;
    }

    buildWall(rOut, hScale, 1, false);
    buildWall(rIn, hScale - 0.02, -1, true);

    const oBase = P.length / 3;
    const yOutTop = yBase + rOut * hScale * Math.sin(phiMax);
    const rOutTop = rOut * Math.cos(phiMax);
    for (let i = 0; i < nRad; i++) {
      const th = (i / nRad) * Math.PI * 2;
      P.push(rOutTop * Math.cos(th), yOutTop, rOutTop * Math.sin(th));
      N.push(0, 1, 0);
      E.push(0.5);
    }
    const iBase = P.length / 3;
    const yInTop = yBase + rIn * (hScale - 0.02) * Math.sin(phiMax);
    const rInTop = rIn * Math.cos(phiMax);
    for (let i = 0; i < nRad; i++) {
      const th = (i / nRad) * Math.PI * 2;
      P.push(rInTop * Math.cos(th), yInTop, rInTop * Math.sin(th));
      N.push(0, 1, 0);
      E.push(0.5);
    }
    for (let i = 0; i < nRad; i++) {
      const i1 = (i + 1) % nRad;
      I.push(iBase + i, iBase + i1, oBase + i1, iBase + i, oBase + i1, oBase + i);
    }
    return own('clear', name, makeGeo(P, N, E, I));
  }

  // Wavy glowing slime pool inside the lower portion of the clear dome.
  function domeSlime(name, yBottom, yLevel, rMax, nRad = 24, nRings = 6) {
    const P = [], N = [], E = [], I = [];
    const dyTop = yLevel - yBottom;
    const rTop = Math.sqrt(Math.max(0.01, rMax * rMax - (dyTop * 0.80) * (dyTop * 0.80)));

    const hFn = (x, z) => {
      const rr = Math.hypot(x, z);
      const frac = Math.min(1, rr / rTop);
      const th = Math.atan2(z, x);
      const wave = Math.sin(rr * 20.0 - 0.8) * 0.015 * (1 - frac * 0.45);
      const swell = Math.sin(th * 3 + 0.5) * 0.013 * frac;
      const n = (noise(x * 4.5 + 1.1, z * 4.5 - 0.7, 2.0) - 0.5) * 0.020;
      const wallMeniscus = Math.pow(frac, 3) * 0.018;
      // Sticky slime clinging up around the central steel piston rod
      const rodMeniscus = Math.exp(-Math.max(0, rr - 0.048) * 18.0) * 0.036;
      return yLevel + wave + swell + n + wallMeniscus + rodMeniscus;
    };

    const wallRows = 3;
    const wallRings = [];
    for (let j = 0; j <= wallRows; j++) {
      const t = j / wallRows;
      const yBaseRow = yBottom + (yLevel - yBottom) * t;
      const dy = Math.max(0, yBaseRow - yBottom);
      const r = Math.sqrt(Math.max(0.01, rMax * rMax - (dy * 0.80) * (dy * 0.80)));
      const base = P.length / 3;
      wallRings.push(base);
      for (let i = 0; i < nRad; i++) {
        const th = (i / nRad) * Math.PI * 2;
        const ct = Math.cos(th), st = Math.sin(th);
        const x = r * ct, z = r * st;
        const y = j === wallRows ? hFn(x, z) : yBaseRow;
        P.push(x, y, z);
        N.push(ct, 0.22 * t, st);
        E.push(0);
      }
    }
    for (let j = 0; j < wallRows; j++) {
      const r0 = wallRings[j], r1 = wallRings[j + 1];
      for (let i = 0; i < nRad; i++) {
        const i1 = (i + 1) % nRad;
        I.push(r0 + i, r1 + i1, r0 + i1, r0 + i, r1 + i, r1 + i1);
      }
    }

    const topRings = [];
    for (let j = 0; j <= nRings; j++) {
      const frac = j / nRings;
      const r = Math.max(0.002, rTop * frac);
      const base = P.length / 3;
      topRings.push(base);
      for (let i = 0; i < nRad; i++) {
        const th = (i / nRad) * Math.PI * 2;
        const x = r * Math.cos(th), z = r * Math.sin(th);
        const y = hFn(x, z);
        const eps = 0.015;
        const dhdx = (hFn(x + eps, z) - hFn(x - eps, z)) / (2 * eps);
        const dhdz = (hFn(x, z + eps) - hFn(x, z - eps)) / (2 * eps);
        const nor = new T.Vector3(-dhdx, 1, -dhdz).normalize();
        P.push(x, y, z);
        N.push(nor.x, nor.y, nor.z);
        E.push(0);
      }
    }
    for (let j = 0; j < nRings; j++) {
      const r0 = topRings[j], r1 = topRings[j + 1];
      for (let i = 0; i < nRad; i++) {
        const i1 = (i + 1) % nRad;
        I.push(r0 + i, r0 + i1, r1 + i1, r0 + i, r1 + i1, r1 + i);
      }
    }
    return own('slime', name, makeGeo(P, N, E, I));
  }

  // Stepped violet collar for pipe stubs: crisp bevels ONLY on corners, glossy deep-purple flat faces.
  function addStubCollar(name, matrix, rPipe, rFlange, height, boltBoard = null) {
    const b = new Board();
    const r0 = rPipe - 0.020;
    const rSleeve = rPipe + 0.040;
    const rGroove = rPipe + 0.018;
    const h = height;
    const prof = [
      [r0, -h * 0.50],
      [rFlange - 0.012, -h * 0.50, 0],
      [rFlange, -h * 0.44, 0.65],
      [rFlange, -h * 0.14, 0],
      [rFlange - 0.010, -h * 0.08, 0.70],
      [rGroove, -h * 0.03, 0],
      [rGroove, h * 0.12, 0],
      [rSleeve, h * 0.17, 0.65],
      [rSleeve, h * 0.43, 0],
      [rSleeve - 0.014, h * 0.49, 0.70],
      [r0, h * 0.49, 0],
    ];
    b.turned(prof, 24, { at: matrix });
    parts.push(b.take('violet', name));

    if (boltBoard) {
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
        const mLocal = new T.Matrix4().makeTranslation(Math.cos(ang) * (rFlange - 0.004), -h * 0.28, Math.sin(ang) * (rFlange - 0.004));
        const mRot = new T.Matrix4().makeRotationY(-ang);
        const mTip = new T.Matrix4().makeRotationZ(-Math.PI / 2);
        addHexBolt(boltBoard, matrix.clone().multiply(mLocal).multiply(mRot).multiply(mTip), 0.028, 0.024);
      }
    }
  }

  // Double-walled short straight clear pipe stub along local +Y.
  function addClearStub(name, matrix, rOut, rIn, len, nRad = 24) {
    const b = new Board();
    const rMid = (rOut + rIn) * 0.5;
    const lip = (rOut - rIn) * 0.4;
    const prof = [
      [rIn, 0],
      [rOut, 0],
      [rOut, len - lip * 0.35, 0.4],
      [rMid, len, 0.75],
      [rIn, len - lip * 0.35, 0.4],
      [rIn, 0],
    ];
    b.turned(prof, nRad, { at: matrix });
    parts.push(b.take('clear', name));
  }

  // === 1. BLACK RUBBER ANTI-VIBRATION BASE PAD (y = 0.0 .. 0.055) ===
  {
    const b = new Board();
    b.turned([
      [0, 0.0],
      [0.58, 0.0, 0],
      [0.59, 0.015, 0.5],
      [0.59, 0.048, 0],
      [0.56, 0.055, 0.4],
      [0, 0.055],
    ], 40);
    parts.push(b.take('black', 'base-pad'));
  }

  // === 2. SQUAT ROUND VIOLET HOUSING WITH 4 HORIZONTAL COOLING FINS (y = 0.05 .. 0.86) ===
  {
    const b = new Board();
    const prof = [
      [0, 0.05],
      [0.56, 0.05, 0],
      [0.60, 0.072, 0.65],
      [0.60, 0.145, 0],
      [0.57, 0.165, 0.70],
      [0.475, 0.18, 0],
    ];
    // 4 bold beveled horizontal cooling fins (subtle highlight on outer fin lip)
    const finYs = [0.23, 0.35, 0.47, 0.59];
    for (const fy of finYs) {
      prof.push(
        [0.475, fy - 0.024, 0],
        [0.585, fy - 0.012, 0.45],
        [0.585, fy + 0.012, 0.45],
        [0.475, fy + 0.024, 0],
      );
    }
    // Upper stepped dome clamping collar (glossy cylindrical wall, narrow beveled rims)
    prof.push(
      [0.475, 0.67, 0],
      [0.455, 0.695, 0], // recessed shadow groove
      [0.455, 0.73, 0],
      [0.545, 0.752, 0.70],
      [0.56, 0.772, 0],
      [0.56, 0.835, 0],
      [0.54, 0.858, 0.75],
      [0.465, 0.862, 0],
      [0.452, 0.855, 0.35],
      [0.452, 0.79, 0],
      [0, 0.79],
    );
    b.turned(prof, 40);
    parts.push(b.take('violet', 'pump-housing'));

    // 4 chunky vertical tie-rib clamps + mounting feet lugs at +/-45°, +/-135°
    const bRibs = new Board();
    const bBolts = new Board();
    for (let i = 0; i < 4; i++) {
      const ang = Math.PI * 0.25 + (i / 4) * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      bRibs.box(0, 0.085, 0, 0.16, 0.11, 0.16, {
        bevel: 0.018,
        at: at(ca * 0.56, 0, sa * 0.56, 0, -ang, 0),
      });
      // Tie-rib tucks cleanly under the upper dome clamping collar overhang (no protruding shelf)
      bRibs.box(0, 0.455, 0, 0.092, 0.63, 0.082, {
        bevel: 0.013,
        at: at(ca * 0.525, 0, sa * 0.525, 0, -ang, 0),
      });
      // Base lug bolt
      addHexBolt(bBolts, at(ca * 0.59, 0.138, sa * 0.59), 0.048, 0.042);
      // Matching top tie-bolt seated on the upper collar shoulder directly above each tie-rib
      addHexBolt(bBolts, at(ca * 0.505, 0.858, sa * 0.505), 0.034, 0.026);
    }
    parts.push(bRibs.take('violet', 'housing-ribs'));

    // 4 real cross screws around the open faces of the upper dome clamping collar (front, back, left, right)
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const m = at(Math.cos(ang) * 0.554, 0.804, Math.sin(ang) * 0.554, 0, -ang, -Math.PI / 2);
      placeScrew(parts, m, 0.036);
    }

    // === 5. TWO PIPE STUBS WITH STEPPED VIOLET COLLARS (-X inlet, +X outlet) ===
    const stubY = 0.415;
    const rPipeOut = 0.215;
    const rPipeIn = 0.178;
    const rSlimeS = 0.170;

    for (const side of [-1, 1]) {
      const label = side < 0 ? 'left' : 'right';
      const rotZ = side > 0 ? -Math.PI / 2 : Math.PI / 2;

      addStubCollar(`${label}-inner-collar`, at(side * 0.56, stubY, 0, 0, 0, rotZ), rPipeOut, 0.285, 0.18, null);
      addClearStub(`${label}-clear-stub`, at(side * 0.61, stubY, 0, 0, 0, rotZ), rPipeOut, rPipeIn, 0.22, 28);

      // Slime recessed 0.05m inside the outer collar mouth with rounded meniscus end
      const bSlime = new Board();
      bSlime.turned([
        [0, 0],
        [rSlimeS, 0],
        [rSlimeS, 0.185],
        [rSlimeS * 0.88, 0.205],
        [0, 0.21],
      ], 20, { at: at(side * 0.60, stubY, 0, 0, 0, rotZ) });
      parts.push(bSlime.take('slime', `${label}-stub-slime`));

      addStubCollar(`${label}-outer-collar`, at(side * 0.80, stubY, 0, 0, 0, rotZ), rPipeOut, 0.295, 0.17, bBolts);
    }

    // Rear service/inspection plate & steel pressure-relief nut on the back (-Z) face
    const bRear = new Board();
    bRear.box(0, 0.415, -0.565, 0.26, 0.22, 0.055, { bevel: 0.014 });
    parts.push(bRear.take('black', 'rear-plate'));
    addHexBolt(bBolts, at(-0.085, 0.48, -0.59, -Math.PI / 2, 0, 0), 0.022, 0.018);
    addHexBolt(bBolts, at(0.085, 0.48, -0.59, -Math.PI / 2, 0, 0), 0.022, 0.018);
    addHexBolt(bBolts, at(-0.085, 0.35, -0.59, -Math.PI / 2, 0, 0), 0.022, 0.018);
    addHexBolt(bBolts, at(0.085, 0.35, -0.59, -Math.PI / 2, 0, 0), 0.022, 0.018);
    addHexBolt(bBolts, at(0, 0.415, -0.59, -Math.PI / 2, 0, 0), 0.052, 0.042);

    parts.push(bBolts.take('steel', 'hex-bolts'));
  }

  // === 3. FRONT AMBER STATUS INDICATOR POD (+Z face of housing) ===
  {
    const bBezel = new Board();
    const mPod = at(0, 0.415, 0.555, Math.PI / 2, 0, 0);
    bBezel.turned([
      [0, -0.05],
      [0.125, -0.05, 0],
      [0.125, 0.038, 0.7],
      [0.102, 0.056, 0.8],
      [0.080, 0.056, 0],
      [0.080, 0.015, 0],
      [0, 0.015],
    ], 20, { at: mPod });
    parts.push(bBezel.take('black', 'lamp-bezel'));

    const bLamp = new Board();
    bLamp.turned([
      [0, 0.01],
      [0.078, 0.01, 0],
      [0.072, 0.045, 0.3],
      [0.048, 0.068, 0.2],
      [0, 0.075],
    ], 20, { at: mPod });
    parts.push(bLamp.take('amber', 'status-lamp'));
  }

  // === 4. CLEAR DOUBLE-WALLED DOME, INTERNAL SLIME POOL, AND TOP BREATHER CAP ===
  {
    const bGland = new Board();
    bGland.turned([
      [0.066, 0.78],
      [0.148, 0.78, 0],
      [0.135, 0.84, 0.7],
      [0.080, 0.86, 0.4],
      [0.066, 0.84],
    ], 20);
    parts.push(bGland.take('black', 'lower-gland'));

    // Taller, roomier double-walled clear dome (y = 0.81 .. 1.38)
    parts.push(clearDome('clear-dome', 0.81, 0.45, 0.405, 1.22, 0.148, 36, 7));

    // Glowing wavy slime pool in the lower ~42% of the dome so the moving piston reads clearly above it
    parts.push(domeSlime('dome-slime', 0.815, 1.00, 0.396, 22, 5));

    // Top violet breather / piston-guide cap clamping the apex of the dome (y = 1.30 .. 1.50)
    const bCap = new Board();
    bCap.turned([
      [0.070, 1.30],
      [0.205, 1.312, 0.70],
      [0.205, 1.365, 0],
      [0.195, 1.38, 0.75],
      [0.145, 1.40, 0],
      [0.145, 1.468, 0],
      [0.125, 1.495, 0.75],
      [0.072, 1.495, 0.3],
    ], 28);
    parts.push(bCap.take('violet', 'dome-cap'));

    // Black rubber seal ring on top of dome cap around upper piston guide rod
    const bTopSeal = new Board();
    bTopSeal.turned([
      [0.054, 1.48],
      [0.092, 1.48, 0],
      [0.088, 1.525, 0.6],
      [0.054, 1.525],
    ], 20);
    parts.push(bTopSeal.take('black', 'top-seal'));
  }

  // === 6. MOVING PISTON (sits cleanly visible above the slime at rest, plunges into it on downstroke) ===
  const pistonParts = [];
  {
    const bRod = new Board();
    bRod.turned([
      [0, -0.36],
      [0.052, -0.36, 0],
      [0.052, 0.38, 0],
      [0.046, 0.40, 0.7],
      [0, 0.40],
    ], 20);
    bRod.turned([
      [0, 0.042],
      [0.135, 0.042, 0],
      [0.135, 0.082, 0.75],
      [0.112, 0.095, 0.5],
      [0.052, 0.095, 0],
    ], 24);
    pistonParts.push(bRod.take('steel', 'piston-rod'));

    const bHead = new Board();
    bHead.turned([
      [0.050, -0.068],
      [0.222, -0.068, 0],
      [0.232, -0.056, 0.75],
      [0.232, 0.028, 0],
      [0.218, 0.045, 0.80],
      [0.130, 0.048, 0],
      [0.050, 0.042],
    ], 28);
    pistonParts.push(bHead.take('violet', 'piston-head'));

    const bRings = new Board();
    for (const ry of [-0.032, 0.008]) {
      bRings.turned([
        [0.228, ry - 0.013],
        [0.252, ry - 0.006, 0.5],
        [0.252, ry + 0.006, 0.5],
        [0.228, ry + 0.013],
      ], 28);
    }
    pistonParts.push(bRings.take('black', 'piston-rings'));

    const bCapTop = new Board();
    bCapTop.turned([
      [0, 0.37],
      [0.092, 0.385, 0.75],
      [0.092, 0.425, 0],
      [0.074, 0.445, 0.75],
      [0, 0.445],
    ], 20);
    pistonParts.push(bCapTop.take('violet', 'piston-top-knob'));
  }

  const PISTON_BASE_Y = 1.13;
  return {
    parts,
    moving: [{ name: 'piston', at: [0, PISTON_BASE_Y, 0], parts: pistonParts }],
    tick(t, nodes) {
      // Plunges down into the slime pool and recovers smoothly
      nodes.piston.position.y = PISTON_BASE_Y + (Math.sin(t * 2.8) + 0.16 * Math.sin(t * 5.6)) * 0.10;
    },
  };
}
