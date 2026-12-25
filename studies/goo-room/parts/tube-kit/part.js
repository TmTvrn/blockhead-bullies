// Clear pipes full of flowing lime slime in the upper-right corner of the goo room.
// Reference: studies/goo-room/reference/tube-kit.jpg and reference/picture.jpg.
export const info = { id: 'tube-kit', size: [6, 3.5, 1.4], triangles: 16000 };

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

  // Parallel-transport frames along a 3D polyline.
  function pathFrames(pts, initUp = new T.Vector3(0, 1, 0)) {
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
    if (u.lengthSq() < 1e-6) u.set(0, 0, 1);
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

  // Double-walled hollow clear pipe with rounded beveled lips at open ends.
  function hollowPipe(name, frames, rOut, rIn, nRad = 36, capStart = true, capEnd = true) {
    const P = [], N = [], E = [], I = [];
    const ringCount = frames.length;

    function pushRing(f, r, nRadialSign, nAxial = 0, axialOffset = 0, edgeVal = 0) {
      const base = P.length / 3;
      const cx = f.p.x + f.t.x * axialOffset;
      const cy = f.p.y + f.t.y * axialOffset;
      const cz = f.p.z + f.t.z * axialOffset;
      const invLen = 1 / Math.hypot(nRadialSign, nAxial);
      const nr = nRadialSign * invLen;
      const na = nAxial * invLen;
      for (let j = 0; j < nRad; j++) {
        const a = (j / nRad) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const rx = f.u.x * ca + f.v.x * sa;
        const ry = f.u.y * ca + f.v.y * sa;
        const rz = f.u.z * ca + f.v.z * sa;
        P.push(cx + rx * r, cy + ry * r, cz + rz * r);
        N.push(rx * nr + f.t.x * na, ry * nr + f.t.y * na, rz * nr + f.t.z * na);
        E.push(edgeVal);
      }
      return base;
    }

    function stitch(r0, r1, flip = false) {
      for (let j = 0; j < nRad; j++) {
        const j1 = (j + 1) % nRad;
        const a = r0 + j, b = r0 + j1, c = r1 + j1, d = r1 + j;
        if (flip) I.push(a, c, b, a, d, c);
        else I.push(a, b, c, a, c, d);
      }
    }

    const outRings = [];
    for (let i = 0; i < ringCount; i++) outRings.push(pushRing(frames[i], rOut, 1, 0, 0, 0));
    for (let i = 0; i < ringCount - 1; i++) stitch(outRings[i], outRings[i + 1], false);

    const inRings = [];
    for (let i = 0; i < ringCount; i++) inRings.push(pushRing(frames[i], rIn, -1, 0, 0, 0));
    for (let i = 0; i < ringCount - 1; i++) stitch(inRings[i], inRings[i + 1], true);

    const rMid = (rOut + rIn) * 0.5;
    const lip = (rOut - rIn) * 0.45;
    if (capStart) {
      const f = frames[0];
      const s0 = pushRing(f, rOut, 0.7, -0.7, -lip * 0.35, 0.5);
      const s1 = pushRing(f, rMid, 0, -1, -lip, 0.8);
      const s2 = pushRing(f, rIn, -0.7, -0.7, -lip * 0.35, 0.5);
      stitch(s0, outRings[0], false);
      stitch(s1, s0, false);
      stitch(s2, s1, false);
      stitch(inRings[0], s2, false);
    }

    if (capEnd) {
      const f = frames[ringCount - 1];
      const e0 = pushRing(f, rOut, 0.7, 0.7, lip * 0.35, 0.5);
      const e1 = pushRing(f, rMid, 0, 1, lip, 0.8);
      const e2 = pushRing(f, rIn, -0.7, 0.7, lip * 0.35, 0.5);
      stitch(outRings[ringCount - 1], e0, false);
      stitch(e0, e1, false);
      stitch(e1, e2, false);
      stitch(e2, inRings[ringCount - 1], false);
    }

    return own('clear', name, makeGeo(P, N, E, I));
  }

  // Partially-filled wavy slime core inside a pipe with air gap along local +u.
  function slimeCore(name, frames, rSlime, nRad = 26, { fillStart = 0.56, fillEnd = 0.50, waveAmp = 0.025, waveFreq = 3.2, seed = 0 } = {}) {
    const ringCount = frames.length;
    const P = [], N = [], E = [], I = [];

    const dist = [0];
    for (let i = 1; i < ringCount; i++) {
      dist.push(dist[i - 1] + frames[i].p.distanceTo(frames[i - 1].p));
    }
    const totalLen = dist[ringCount - 1] || 1;

    const rings = [];
    for (let i = 0; i < ringCount; i++) {
      const f = frames[i];
      const frac = dist[i] / totalLen;
      const fill = fillStart + (fillEnd - fillStart) * frac;
      const yCutBase = rSlime * fill;
      const s = dist[i];

      const ringPts = [];
      for (let j = 0; j < nRad; j++) {
        const a = (j / nRad) * Math.PI * 2;
        let cu = Math.cos(a) * rSlime;
        let cv = Math.sin(a) * rSlime;

        if (cu > yCutBase && fill < 0.96) {
          const span = Math.sqrt(Math.max(0.0001, rSlime * rSlime - yCutBase * yCutBase));
          const xNorm = Math.max(-1, Math.min(1, cv / span));
          const w1 = Math.sin(s * waveFreq + seed) * waveAmp;
          const w2 = Math.sin(s * waveFreq * 1.85 + xNorm * 2.1 + seed * 1.7) * waveAmp * 0.45;
          const w3 = (noise(s * 1.7 + seed, xNorm * 2.0, seed) - 0.5) * waveAmp * 0.85;
          // Gentle concave meniscus clinging up the inside of the glass wall
          const meniscus = (xNorm * xNorm) * 0.022;
          const maxU = Math.sqrt(Math.max(0.0001, rSlime * rSlime - cv * cv)) - 0.003;
          cu = Math.min(maxU, yCutBase + (w1 + w2 + w3) * (1 - 0.35 * xNorm * xNorm) + meniscus);
        }
        const px = f.p.x + f.u.x * cu + f.v.x * cv;
        const py = f.p.y + f.u.y * cu + f.v.y * cv;
        const pz = f.p.z + f.u.z * cu + f.v.z * cv;
        ringPts.push(new T.Vector3(px, py, pz));
      }
      rings.push(ringPts);
    }

    const baseIdx = [];
    for (let i = 0; i < ringCount; i++) {
      baseIdx.push(P.length / 3);
      for (let j = 0; j < nRad; j++) {
        const p = rings[i][j];
        const pPrevJ = rings[i][(j - 1 + nRad) % nRad];
        const pNextJ = rings[i][(j + 1) % nRad];
        const dTheta = pNextJ.clone().sub(pPrevJ);
        const pPrevI = rings[Math.max(0, i - 1)][j];
        const pNextI = rings[Math.min(ringCount - 1, i + 1)][j];
        const dS = pNextI.clone().sub(pPrevI);
        const nor = new T.Vector3().crossVectors(dTheta, dS).normalize();
        if (nor.lengthSq() < 0.1) nor.copy(frames[i].u);
        P.push(p.x, p.y, p.z);
        N.push(nor.x, nor.y, nor.z);
        E.push(0);
      }
    }

    for (let i = 0; i < ringCount - 1; i++) {
      const r0 = baseIdx[i], r1 = baseIdx[i + 1];
      for (let j = 0; j < nRad; j++) {
        const j1 = (j + 1) % nRad;
        I.push(r0 + j, r0 + j1, r1 + j1, r0 + j, r1 + j1, r1 + j);
      }
    }

    function capEnd(ringIndex, sign) {
      const f = frames[ringIndex];
      const center = new T.Vector3();
      for (const p of rings[ringIndex]) center.add(p);
      center.divideScalar(nRad);
      const cIdx = P.length / 3;
      const nx = f.t.x * sign, ny = f.t.y * sign, nz = f.t.z * sign;
      P.push(center.x, center.y, center.z);
      N.push(nx, ny, nz);
      E.push(0);
      const rimStart = P.length / 3;
      for (let j = 0; j < nRad; j++) {
        const p = rings[ringIndex][j];
        P.push(p.x, p.y, p.z);
        N.push(nx, ny, nz);
        E.push(0);
      }
      for (let j = 0; j < nRad; j++) {
        const j1 = (j + 1) % nRad;
        if (sign > 0) I.push(cIdx, rimStart + j, rimStart + j1);
        else I.push(cIdx, rimStart + j1, rimStart + j);
      }
    }
    capEnd(0, -1);
    capEnd(ringCount - 1, 1);

    return own('slime', name, makeGeo(P, N, E, I));
  }

  // Flattened air bubble pressed smoothly along the curved inner wall of the clear pipe,
  // seated in the thin gap between the slime surface and inner glass wall so it reads crisply from all angles.
  function addBubble(name, frame, angle, rSlime, rIn, lenAlong, widthCirc) {
    const nu = 8, nv = 5;
    const P = [], N = [], E = [], I = [];
    const halfThick = Math.min(0.0045, (rIn - rSlime) * 0.44);
    const rCenter = rSlime + halfThick + 0.0012;

    for (let j = 0; j <= nv; j++) {
      const phi = (j / nv) * Math.PI;
      const sp = Math.sin(phi), cp = Math.cos(phi);
      // Brighter rim around the bubble perimeter (phi near pi/2)
      const rimEdge = 0.25 + 0.55 * sp;
      for (let i = 0; i <= nu; i++) {
        const th = (i / nu) * Math.PI * 2;
        const ct = Math.cos(th), st = Math.sin(th);
        const along = sp * ct * lenAlong;
        const arcAngle = angle + (sp * st * widthCirc) / rCenter;
        const radial = rCenter + cp * halfThick;

        const ca = Math.cos(arcAngle), sa = Math.sin(arcAngle);
        const rad = new T.Vector3()
          .addScaledVector(frame.u, ca)
          .addScaledVector(frame.v, sa)
          .normalize();
        const circ = new T.Vector3().crossVectors(frame.t, rad).normalize();

        const px = frame.p.x + frame.t.x * along + rad.x * radial;
        const py = frame.p.y + frame.t.y * along + rad.y * radial;
        const pz = frame.p.z + frame.t.z * along + rad.z * radial;

        const nxL = (sp * ct) / lenAlong;
        const nyL = (sp * st) / widthCirc;
        const nzL = cp / halfThick;
        const nor = new T.Vector3()
          .addScaledVector(frame.t, nxL)
          .addScaledVector(circ, nyL)
          .addScaledVector(rad, nzL)
          .normalize();

        P.push(px, py, pz);
        N.push(nor.x, nor.y, nor.z);
        E.push(rimEdge);
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i;
        const b = a + 1;
        const c = a + nu + 2;
        const d = a + nu + 1;
        I.push(a, b, c, a, c, d);
      }
    }
    parts.push(own('clear', name, makeGeo(P, N, E, I)));
  }

  // Stepped violet collar with clean bevels (wear only on narrow bevel corners, glossy flat faces).
  // Local +Y points away from the joint along the pipe.
  function addCollar(name, matrix, rPipe, rFlange, height, { screwCount = 0, screwY = 0, screwR = 0.048, screwPhase = 0 } = {}) {
    const b = new Board();
    const r0 = rPipe - 0.015;
    const rSleeve = rPipe + 0.052;
    const rGroove = rPipe + 0.028;
    const h = height;
    const prof = [
      [r0, -h * 0.50],
      [rFlange - 0.018, -h * 0.50, 0],
      [rFlange, -h * 0.44, 0.75],
      [rFlange, -h * 0.14, 0],
      [rFlange - 0.014, -h * 0.08, 0.85],
      [rGroove, -h * 0.03, 0],
      [rGroove, h * 0.10, 0],
      [rSleeve, h * 0.15, 0.75],
      [rSleeve, h * 0.42, 0],
      [rSleeve - 0.018, h * 0.49, 0.80],
      [rPipe + 0.012, h * 0.50, 0.4],
      [r0, h * 0.46],
    ];
    b.turned(prof, 40, { at: matrix });
    parts.push(b.take('violet', name));

    if (screwCount > 0) {
      const mRot = new T.Matrix4();
      const mLocal = new T.Matrix4();
      const pos = new T.Vector3();
      const quat = new T.Quaternion();
      const scl = new T.Vector3();
      const euler = new T.Euler();
      for (let i = 0; i < screwCount; i++) {
        const ang = screwPhase + (i / screwCount) * Math.PI * 2;
        mLocal.makeTranslation(Math.cos(ang) * (rFlange - 0.006), screwY, Math.sin(ang) * (rFlange - 0.006));
        mRot.makeRotationY(-ang);
        const mTip = new T.Matrix4().makeRotationZ(-Math.PI / 2);
        const mWorld = matrix.clone().multiply(mLocal).multiply(mRot).multiply(mTip);
        mWorld.decompose(pos, quat, scl);
        euler.setFromQuaternion(quat, 'XYZ');
        screw(parts, pos.x, pos.y, pos.z, screwR, euler.x, euler.y, euler.z);
      }
    }
  }

  // Sleek twin-stepped clear coupling band round a clear pipe (matching reference).
  function addClearBand(name, matrix, rOut) {
    const b = new Board();
    const r0 = rOut - 0.003;
    const r1 = rOut + 0.021;
    const rDip = rOut + 0.013;
    const prof = [
      [r0, -0.048],
      [r1, -0.032, 0.75],
      [r1, -0.008, 0],
      [rDip, 0.0, 0],
      [r1, 0.008, 0],
      [r1, 0.032, 0.75],
      [r0, 0.048],
    ];
    b.turned(prof, 36, { at: matrix });
    parts.push(b.take('clear', name));
  }

  // === LAYOUT DIMENSIONS ===
  const R_OUT = 0.355;
  const R_IN = 0.308;
  const R_SLIME = 0.296;

  // Main violet junction center
  const JX = -1.02;
  const JY = 1.60;
  const JZ = 0.0;

  // Slope of the long upper-right pipe (~19.5 degrees)
  const SLOPE = (19.5 * Math.PI) / 180;
  const dxS = Math.cos(SLOPE);
  const dyS = Math.sin(SLOPE);

  // 1. MAIN VIOLET JUNCTION HOUSING (barrel tall enough that side collars sit cleanly below top groove)
  {
    const b = new Board();
    const prof = [
      [0, -0.58],
      [0.35, -0.58, 0],
      [0.43, -0.51, 0.75],
      [0.46, -0.40, 0],
      [0.46, 0.36, 0],
      [0.43, 0.41, 0.4], // shadow groove cleanly above side port collars
      [0.43, 0.48, 0],
      [0.52, 0.53, 0.80],
      [0.54, 0.59, 0],
      [0.54, 0.74, 0],
      [0.51, 0.80, 0.85],
      [0.39, 0.82, 0.5],
      [0.34, 0.78, 0],
      [0.34, 0.42, 0],
      [0, 0.42],
    ];
    b.turned(prof, 40, { at: at(JX, JY, JZ) });
    parts.push(b.take('violet', 'junction-body'));

    // 4 cross screws around the top violet flange
    for (let i = 0; i < 4; i++) {
      const ang = Math.PI * 0.25 + (i / 4) * Math.PI * 2;
      const sx = JX + Math.cos(ang) * 0.532;
      const sy = JY + 0.665;
      const sz = JZ + Math.sin(ang) * 0.532;
      const m = at(sx, sy, sz, 0, -ang, -Math.PI / 2);
      const pos = new T.Vector3(), quat = new T.Quaternion(), scl = new T.Vector3();
      m.decompose(pos, quat, scl);
      const e = new T.Euler().setFromQuaternion(quat, 'XYZ');
      screw(parts, pos.x, pos.y, pos.z, 0.048, e.x, e.y, e.z);
    }
  }

  // 2. VERTICAL CLEAR PIPE (tall, wide clear cylinder coming down into the violet junction, with flowing slime core + air gap)
  {
    const rVOut = R_OUT * 1.05;
    const rVIn = R_IN * 1.05;
    const rVSlime = R_SLIME * 1.05;
    const vPts = [
      [JX, JY + 0.72, JZ],
      [JX, JY + 1.86, JZ],
    ];
    const vFrames = pathFrames(vPts, new T.Vector3(0, 0, 1));
    parts.push(hollowPipe('vertical-pipe', vFrames, rVOut, rVIn, 40, false, true));

    // Wavy slime core coming down the vertical pipe with a visible air gap on the left/front-left side,
    // joining cleanly down into the flow inside the violet joint.
    const vSlimePts = [];
    const vSeg = 10;
    const yVStart = JY + 0.34;
    const yVEnd = JY + 1.80;
    for (let i = 0; i <= vSeg; i++) {
      vSlimePts.push([JX, yVStart + ((yVEnd - yVStart) * i) / vSeg, JZ]);
    }
    const vSlimeFrames = pathFrames(vSlimePts, new T.Vector3(-0.85, 0, 0.52).normalize());
    parts.push(slimeCore('vertical-slime', vSlimeFrames, rVSlime, 20, {
      fillStart: 0.78, // fuller where it merges into the violet joint
      fillEnd: 0.52,   // clear wavy air gap along the upper vertical side
      waveAmp: 0.026,
      waveFreq: 4.2,
      seed: 7.3,
    }));

    // Faint clear seam band near upper part of vertical pipe (visible in reference)
    addClearBand('vertical-band', at(JX, JY + 1.50, JZ), rVOut);
  }

  // 3. LONG SLOPED PIPE (upper-right down to violet junction)
  {
    const startDist = 0.38;
    const endDist = 4.10;
    const nSeg = 14;
    const longPts = [];
    for (let i = 0; i <= nSeg; i++) {
      // Recess slime end 0.07m inside the rounded clear lip so end-on views look clean
      const d = startDist + ((endDist - 0.07 - startDist) * i) / nSeg;
      longPts.push([JX + dxS * d, JY + dyS * d, JZ]);
    }
    const clearFrames = pathFrames([
      [JX + dxS * startDist, JY + dyS * startDist, JZ],
      [JX + dxS * endDist, JY + dyS * endDist, JZ],
    ], new T.Vector3(0, 1, 0));
    parts.push(hollowPipe('long-pipe', clearFrames, R_OUT, R_IN, 40, false, true));

    // Lush slime core (~76% full, lively wavy top air gap)
    const slimeFrames = pathFrames(longPts, new T.Vector3(0, 1, 0));
    parts.push(slimeCore('long-slime', slimeFrames, R_SLIME, 20, {
      fillStart: 0.58,
      fillEnd: 0.48,
      waveAmp: 0.032,
      waveFreq: 3.6,
      seed: 1.2,
    }));

    // Right side violet port collar on the junction (wide flange toward junction, stepped sleeve toward pipe)
    const collarDist = 0.48;
    const mRight = at(JX + dxS * collarDist, JY + dyS * collarDist, JZ, 0, 0, SLOPE - Math.PI / 2);
    addCollar('right-collar', mRight, R_OUT, 0.44, 0.32, { screwCount: 3, screwY: -0.09, screwR: 0.044, screwPhase: 0.35 });

    // Two sleek clear coupling bands round the long pipe
    for (const [idx, bd] of [1.65, 2.90].entries()) {
      const mBand = at(JX + dxS * bd, JY + dyS * bd, JZ, 0, 0, SLOPE - Math.PI / 2);
      addClearBand(`long-band-${idx + 1}`, mBand, R_OUT);
    }

    // Flattened air bubbles pressed along the inside of the wall right on the slime/glass interface
    const bubbleSpecs = [
      [3, 1.15, 0.13, 0.060],
      [5, -1.10, 0.09, 0.050],
      [7, 1.30, 0.15, 0.065],
      [9, 0.98, 0.085, 0.048],
      [11, -1.25, 0.12, 0.056],
      [12, 1.20, 0.10, 0.052],
    ];
    for (let k = 0; k < bubbleSpecs.length; k++) {
      const [fi, ang, la, wc] = bubbleSpecs[k];
      addBubble(`long-bubble-${k + 1}`, slimeFrames[fi], ang, R_SLIME, R_IN, la, wc);
    }
  }

  // 4. LEFT ELBOW PIPE (exits left of violet junction, bends smoothly down, ends in stepped violet collar)
  {
    const elbowPts = [];
    const pStart = [JX - dxS * 0.38, JY - dyS * 0.38, JZ];
    const pBendStart = [JX - dxS * 0.66, JY - dyS * 0.66, JZ];
    elbowPts.push(pStart, pBendStart);

    const R_BEND = 0.66;
    const cx = pBendStart[0] + dyS * R_BEND;
    const cy = pBendStart[1] - dxS * R_BEND;
    const a0 = Math.atan2(pBendStart[1] - cy, pBendStart[0] - cx);
    const a1 = Math.PI;
    const bendSteps = 18; // >= 16 steps for a quarter turn
    for (let i = 1; i <= bendSteps; i++) {
      const a = a0 + ((a1 - a0) * i) / bendSteps;
      elbowPts.push([cx + Math.cos(a) * R_BEND, cy + Math.sin(a) * R_BEND, JZ]);
    }

    const dropX = cx - R_BEND;
    const dropStartY = cy;
    const dropEndY = 0.28;
    elbowPts.push([dropX, (dropStartY + dropEndY) * 0.5, JZ]);
    elbowPts.push([dropX, dropEndY, JZ]);

    const elbowFrames = pathFrames(elbowPts, new T.Vector3(0, 1, 0));
    parts.push(hollowPipe('left-elbow', elbowFrames, R_OUT * 0.94, R_IN * 0.94, 32, false, false));

    // Slime core through the elbow: ~76% full at top of curve, filling smoothly into vertical drop
    parts.push(slimeCore('elbow-slime', elbowFrames, R_SLIME * 0.94, 18, {
      fillStart: 0.58,
      fillEnd: 0.96,
      waveAmp: 0.022,
      waveFreq: 3.8,
      seed: 4.5,
    }));

    // Flattened air bubbles along the slime/glass interface in the elbow
    const elbowBubbles = [
      [5, 1.15, 0.095, 0.048],
      [11, -1.20, 0.085, 0.044],
      [16, 1.30, 0.090, 0.046],
    ];
    for (let k = 0; k < elbowBubbles.length; k++) {
      const [fi, ang, la, wc] = elbowBubbles[k];
      addBubble(`elbow-bubble-${k + 1}`, elbowFrames[fi], ang, R_SLIME * 0.94, R_IN * 0.94, la, wc);
    }

    // Left port violet collar on the junction
    const mLeft = at(JX - dxS * 0.46, JY - dyS * 0.46, JZ, 0, 0, SLOPE + Math.PI / 2);
    addCollar('left-collar', mLeft, R_OUT * 0.94, 0.42, 0.30, { screwCount: 2, screwY: -0.08, screwR: 0.042, screwPhase: 0.55 });

    // Bottom end violet collar at the foot of the elbow (matches stepped purple end collar in reference)
    const bBot = new Board();
    const rPipeE = R_OUT * 0.94;
    const botProf = [
      [rPipeE - 0.02, 0.0],
      [0.37, 0.0, 0],
      [0.40, 0.04, 0.75],
      [0.40, 0.14, 0],
      [0.42, 0.18, 0.6],
      [0.42, 0.24, 0],
      [0.38, 0.28, 0], // recessed groove
      [0.38, 0.34, 0],
      [0.46, 0.38, 0.80], // upper wide rim
      [0.47, 0.43, 0],
      [0.47, 0.50, 0],
      [0.44, 0.54, 0.80],
      [rPipeE + 0.015, 0.55, 0.4],
      [rPipeE - 0.02, 0.52],
    ];
    bBot.turned(botProf, 36, { at: at(dropX, 0, JZ) });
    parts.push(bBot.take('violet', 'bottom-collar'));

    // 4 screws around the upper rim of the bottom collar
    for (let i = 0; i < 4; i++) {
      const ang = 0.35 + (i / 4) * Math.PI * 2;
      const sx = dropX + Math.cos(ang) * 0.462;
      const sy = 0.465;
      const sz = JZ + Math.sin(ang) * 0.462;
      const m = at(sx, sy, sz, 0, -ang, -Math.PI / 2);
      const pos = new T.Vector3(), quat = new T.Quaternion(), scl = new T.Vector3();
      m.decompose(pos, quat, scl);
      const e = new T.Euler().setFromQuaternion(quat, 'XYZ');
      screw(parts, pos.x, pos.y, pos.z, 0.044, e.x, e.y, e.z);
    }
  }

  return { parts };
}
