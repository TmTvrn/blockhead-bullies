// Subterranean wall of the slime pool beneath the floor hole: ~40 cm outside HOLE,
// from y = -0.12 down to y = -3.0. Inner side only: dark floor panels with horizontal seams,
// thick vertical & ring violet ribs, two bolted pipe openings at slime height (POOL = -1.27),
// and an organic old slime tide line just above POOL.
import { HOLE, POOL } from '../../layout.js';

export const info = { id: 'pool-shaft', size: [14, 3.2, 12], triangles: 12000 };

export function make({ T, Board, at, own, noise }) {
  const parts = [];
  const Y_TOP = -0.12;
  const Y_BOT = -3.00;
  const OFFSET = 0.40; // ~40 cm outside HOLE

  // --- 1. Build smooth closed contour 40 cm outside HOLE ---
  // HOLE has positive signed area in (x, z), so outward normal of edge a->b is (dz, -dx).
  const HN = HOLE.length;
  const offsetPoly = (dist, maxScale) =>
    HOLE.map((p, i) => {
      const prev = HOLE[(i + HN - 1) % HN];
      const next = HOLE[(i + 1) % HN];
      const e0x = p[0] - prev[0], e0z = p[1] - prev[1], l0 = Math.hypot(e0x, e0z) || 1;
      const e1x = next[0] - p[0], e1z = next[1] - p[1], l1 = Math.hypot(e1x, e1z) || 1;
      const n0x = e0z / l0, n0z = -e0x / l0;
      const n1x = e1z / l1, n1z = -e1x / l1;
      let bx = n0x + n1x, bz = n0z + n1z;
      const bl = Math.hypot(bx, bz) || 1;
      bx /= bl; bz /= bl;
      const scale = Math.min(maxScale, dist / Math.max(0.55, bx * n0x + bz * n0z));
      return [p[0] + bx * scale, p[1] + bz * scale];
    });

  const rawOut = offsetPoly(OFFSET, 0.55);
  const curve = new T.CatmullRomCurve3(
    rawOut.map(([x, z]) => new T.Vector3(x, 0, z)),
    true,
    'centripetal',
    0.5,
  );
  const N = 48;
  const ring = curve.getSpacedPoints(N).slice(0, N).map((v) => [v.x, v.z]);

  // Inner edge (4 cm outside HOLE) for downward-facing top soffit sealing gap to floor-cut
  const rawInner = offsetPoly(0.04, 0.08);
  const innerCurve = new T.CatmullRomCurve3(
    rawInner.map(([x, z]) => new T.Vector3(x, 0, z)),
    true,
    'centripetal',
    0.5,
  );
  const innerRing = innerCurve.getSpacedPoints(N).slice(0, N).map((v) => [v.x, v.z]);

  // Smooth unit INWARD normals at each of the N ring stations
  const inNorm = [];
  for (let i = 0; i < N; i++) {
    const prev = ring[(i + N - 1) % N];
    const next = ring[(i + 1) % N];
    const dx = next[0] - prev[0], dz = next[1] - prev[1];
    const l = Math.hypot(dx, dz) || 1;
    inNorm.push([-dz / l, dx / l]);
  }

  // Helper to build an inward-facing swept profile mesh around the closed ring
  const sweepInward = (prof, kind, name) => {
    const pos = [], edge = [], idx = [];
    const M = prof.length;
    for (let r = 0; r < M; r++) {
      const { inD, y, e } = prof[r];
      for (let i = 0; i < N; i++) {
        pos.push(ring[i][0] + inNorm[i][0] * inD, y, ring[i][1] + inNorm[i][1] * inD);
        edge.push(e ?? 0);
      }
    }
    for (let r = 0; r < M - 1; r++) {
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        const a = r * N + i, b = r * N + j, c = (r + 1) * N + j, d = (r + 1) * N + i;
        idx.push(a, d, c, a, c, b);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('edge', new T.Float32BufferAttribute(edge, 1));
    g.setIndex(idx);
    g.computeVertexNormals();
    parts.push(own(kind, name, g));
  };

  // --- 2. DARK `floor` WALL PANELS (inner side only) + TOP SOFFIT CEILING ---
  sweepInward([
    { inD: 0.000, y: Y_TOP,  e: 0.15 },
    { inD: 0.000, y: -0.78,  e: 0.00 },
    { inD: -0.020, y: -0.80, e: 0.45 },
    { inD: -0.020, y: -0.84, e: 0.45 },
    { inD: 0.000, y: -0.86,  e: 0.00 },
    { inD: 0.000, y: -1.94,  e: 0.00 },
    { inD: -0.020, y: -1.96, e: 0.45 },
    { inD: -0.020, y: -2.00, e: 0.45 },
    { inD: 0.000, y: -2.02,  e: 0.00 },
    { inD: 0.000, y: Y_BOT,  e: 0.10 },
  ], 'floor', 'wall-panels');

  // Downward-facing top soffit at y = -0.12 sealing gap between floor-cut (+5 cm) and shaft (+40 cm)
  {
    const pos = [], edge = [], idx = [];
    for (let i = 0; i < N; i++) { pos.push(ring[i][0], Y_TOP, ring[i][1]); edge.push(0.15); }
    for (let i = 0; i < N; i++) { pos.push(innerRing[i][0], Y_TOP, innerRing[i][1]); edge.push(0.15); }
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      idx.push(i, j, N + j, i, N + j, N + i);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('edge', new T.Float32BufferAttribute(edge, 1));
    g.setIndex(idx);
    g.computeVertexNormals();
    parts.push(own('floor', 'soffit', g));
  }

  // --- 3. THICK VIOLET HORIZONTAL RING GIRDERS ---
  // Upper violet collar girder under the floor rim
  sweepInward([
    { inD: 0.00, y: -0.16, e: 0.15 },
    { inD: 0.14, y: -0.19, e: 0.80 },
    { inD: 0.16, y: -0.22, e: 0.88 },
    { inD: 0.16, y: -0.36, e: 0.88 },
    { inD: 0.14, y: -0.39, e: 0.80 },
    { inD: 0.00, y: -0.42, e: 0.15 },
  ], 'violet', 'upper-girder');

  // Mid-shaft violet ring girder just above the old slime line
  sweepInward([
    { inD: 0.00, y: -0.84, e: 0.15 },
    { inD: 0.11, y: -0.87, e: 0.78 },
    { inD: 0.13, y: -0.89, e: 0.85 },
    { inD: 0.13, y: -0.98, e: 0.85 },
    { inD: 0.11, y: -1.00, e: 0.78 },
    { inD: 0.00, y: -1.03, e: 0.15 },
  ], 'violet', 'mid-girder');

  // Lower submerged base ring girder
  sweepInward([
    { inD: 0.00, y: -2.72, e: 0.15 },
    { inD: 0.14, y: -2.76, e: 0.65 },
    { inD: 0.16, y: -2.80, e: 0.70 },
    { inD: 0.16, y: -2.96, e: 0.45 },
    { inD: 0.00, y: Y_BOT, e: 0.15 },
  ], 'violet', 'base-girder');

  // --- 4. THICK VIOLET VERTICAL RIBS (structural pilasters around the inside wall) ---
  // Two pipe openings in separate bays on the hero back walls facing the room camera (rib 22 sits between them)
  const PIPE_STATIONS = [18, 26];
  const RIB_STATIONS = [];
  const vRibs = new Board();
  const stBolts = new Board();

  for (let i = 0; i < N; i += 4) {
    if (PIPE_STATIONS.some((ps) => Math.min(Math.abs(i - ps), N - Math.abs(i - ps)) <= 2)) continue;
    RIB_STATIONS.push(i);
    const [px, pz] = ring[i];
    const [nx, nz] = inNorm[i];
    const yaw = Math.atan2(nx, nz);
    const m = at(px, 0, pz, 0, yaw, 0);

    // Main vertical rib column (sits flush against inner wall, projects 20 cm inward)
    vRibs.box(0, (Y_TOP + Y_BOT) / 2, 0.10, 0.24, Y_TOP - Y_BOT - 0.02, 0.20, { bevel: 0.018, at: m });
    // Upper capital haunch where rib meets upper girder
    vRibs.box(0, -0.29, 0.12, 0.32, 0.24, 0.21, { bevel: 0.016, at: m });
    // Mid-shaft collar clamp where rib crosses mid girder
    vRibs.box(0, -0.935, 0.11, 0.30, 0.18, 0.19, { bevel: 0.014, at: m });

    // Steel bolts on the inner face of the upper capital & mid clamp
    for (const by of [-0.24, -0.34, -0.935]) {
      stBolts.turned([[0, 0], [0.024, 0], [0.024, 0.012, 1], [0, 0.016]], 12, {
        at: m.clone().multiply(at(0, by, 0.215, Math.PI / 2, 0, 0)),
      });
    }
  }

  // --- 5. TWO BOLTED PIPE OPENINGS AT SLIME HEIGHT (y ≈ POOL = -1.27) ---
  // Everything stays strictly on the INSIDE of the shaft wall (no protruding back tails),
  // and the deep dark bore sits cleanly inside the protruding violet nozzle in front of wall-panels.
  const pipeCollars = new Board();
  const pipeBores = new Board();
  const pipeDarks = new Board();
  const pipeSlime = new Board();

  for (let k = 0; k < PIPE_STATIONS.length; k++) {
    const idxS = PIPE_STATIONS[k];
    const [px, pz] = ring[idxS];
    const [nx, nz] = inNorm[idxS];
    const yaw = Math.atan2(nx, nz);
    const py = POOL + (k === 0 ? 0.16 : 0.08);
    const R_OUT = k === 0 ? 0.48 : 0.40;
    const R_IN = k === 0 ? 0.30 : 0.24;
    // Local +y points INWARD into the pool along (nx, nz), y=0 is at the inner wall surface
    const m = at(px, py, pz, 0, yaw, 0).multiply(at(0, 0, 0, Math.PI / 2, 0, 0));

    // Heavy bolted violet mounting flange + thick protruding pipe nozzle (y from 0.00 to +0.34)
    pipeCollars.turned([
      [R_IN + 0.01, 0.00],
      [R_OUT, 0.00],
      [R_OUT, 0.10, 0.8],
      [R_OUT - 0.025, 0.13, 1.0],
      [R_IN + 0.08, 0.13, 0.7],
      [R_IN + 0.07, 0.31, 0.9],
      [R_IN + 0.035, 0.34, 1.0],
      [R_IN, 0.32, 0.8],
      [R_IN, 0.04],
    ], 32, { at: m });

    // 6 steel bolts spaced around the violet flange face
    const boltR = (R_OUT + R_IN + 0.08) * 0.5;
    for (let b = 0; b < 6; b++) {
      const a = (b / 6) * Math.PI * 2 + 0.26;
      stBolts.turned([[0, 0], [0.028, 0], [0.028, 0.016, 1], [0, 0.022]], 12, {
        at: m.clone().multiply(at(Math.cos(a) * boltR, 0.128, Math.sin(a) * boltR)),
      });
    }

    // Black rubber/metal inner pipe throat lining inside the nozzle (y from +0.06 to +0.30)
    pipeBores.turned([
      [R_IN - 0.02, 0.06],
      [R_IN + 0.005, 0.06],
      [R_IN + 0.005, 0.30],
      [R_IN - 0.02, 0.30, 0.7],
      [R_IN - 0.02, 0.08],
    ], 24, { at: m });

    // Pitch-dark interior cap seated at y = +0.08 (in front of wall-panels & slime-line -> completely dark bore!)
    pipeDarks.turned([
      [0, 0.06],
      [R_IN - 0.015, 0.06],
      [R_IN - 0.015, 0.085],
      [0, 0.085],
    ], 24, { at: m });

    // Organic turned slime spill + teardrop drip hanging from the bottom lip of the pipe mouth
    const lipX = px + nx * 0.31, lipZ = pz + nz * 0.31;
    const lipY = py - R_IN + 0.01;
    // Wide slime tongue sitting on lower pipe lip
    pipeSlime.turned([
      [0, 0], [0.11, 0.01, 0.6], [0.14, 0.04, 0.9], [0.10, 0.07, 0.7], [0, 0.08],
    ], 16, { at: at(lipX, lipY - 0.04, lipZ) });
    // Heavy hanging drop beneath the tongue (thick top, thin waist, heavy bulb at bottom)
    pipeSlime.turned([
      [0, 0], [0.045, 0.015, 0.8], [0.052, 0.045, 1.0], [0.028, 0.10, 0.4],
      [0.036, 0.16, 0.5], [0.062, 0.21, 0.7], [0, 0.22],
    ], 16, { at: at(lipX + nx * 0.02, lipY - 0.23, lipZ + nz * 0.02) });
  }

  parts.push(vRibs.take('violet', 'ribs'));
  parts.push(pipeCollars.take('violet', 'pipe-collars'));
  parts.push(pipeBores.take('black', 'pipe-bores'));
  parts.push(pipeDarks.take('dark', 'pipe-darks'));
  parts.push(pipeSlime.take('slime', 'pipe-slime'));
  parts.push(stBolts.take('steel', 'bolts'));

  // --- 6. ORGANIC OLD SLIME TIDE LINE JUST ABOVE POOL (y = -1.27) ---
  // 96-segment undulating crust band that hugs the wall and wraps smoothly over vertical ribs,
  // dipping cleanly below the two pipe mouths so it never cuts across the open bores.
  const SN = 96;
  const sRing = curve.getSpacedPoints(SN).slice(0, SN).map((v) => [v.x, v.z]);
  const sNorm = [];
  for (let i = 0; i < SN; i++) {
    const prev = sRing[(i + SN - 1) % SN];
    const next = sRing[(i + 1) % SN];
    const dx = next[0] - prev[0], dz = next[1] - prev[1];
    const l = Math.hypot(dx, dz) || 1;
    sNorm.push([-dz / l, dx / l]);
  }

  // Helper: distance along ring (in 48-station units) to nearest vertical rib or pipe
  const ringDist = (sIdx, station48) => {
    const u = sIdx * (N / SN);
    const d = Math.abs(u - station48);
    return Math.min(d, N - d);
  };

  const sPos = [], sEdge = [], sIdx = [];
  const ROWS = 5;
  for (let r = 0; r < ROWS; r++) {
    for (let i = 0; i < SN; i++) {
      const [x, z] = sRing[i];
      const [nx, nz] = sNorm[i];
      const n1 = noise(x * 0.75 + 2.1, 1.3, z * 0.75 - 1.9);
      const n2 = noise(x * 2.4 - 3.7, 4.7, z * 2.4 + 2.2);

      // Wrap cleanly with a flat-topped trapezoid over vertical violet ribs (0.24 m wide, 0.20 m deep)
      let ribPush = 0;
      for (const rs of RIB_STATIONS) {
        const d = ringDist(i, rs);
        if (d < 0.72) {
          const t = d <= 0.34 ? 1 : 1 - (d - 0.34) / 0.38;
          ribPush = Math.max(ribPush, 0.208 * t * t * (3 - 2 * t));
        }
      }

      // Dip the tide line slightly lower right under the two pipe openings so it never blocks the bore
      let pipeDip = 0;
      for (const ps of PIPE_STATIONS) {
        const d = ringDist(i, ps);
        if (d < 1.6) {
          const t = 1 - d / 1.6;
          pipeDip = Math.max(pipeDip, 0.16 * t * t * (3 - 2 * t));
        }
      }

      // Varied organic tide-mark height (+6 cm to +30 cm above POOL)
      const waveTop = Math.max(POOL + 0.03, POOL + 0.06 + 0.18 * n1 + 0.07 * n2 - pipeDip);
      const waveBot = POOL - 0.06;

      let y, inD, e;
      if (r === 0) { y = waveTop; inD = 0.004 + ribPush; e = 0.20; }
      else if (r === 1) { y = waveTop - 0.022; inD = 0.028 + 0.016 * n2 + ribPush; e = 0.85; }
      else if (r === 2) { y = 0.55 * waveTop + 0.45 * POOL; inD = 0.020 + 0.012 * n1 + ribPush; e = 0.40; }
      else if (r === 3) { y = POOL + 0.012; inD = 0.052 + 0.018 * n2 + ribPush; e = 0.90; }
      else { y = waveBot; inD = 0.012 + ribPush; e = 0.15; }

      sPos.push(x + nx * inD, y, z + nz * inD);
      sEdge.push(e);
    }
  }
  for (let r = 0; r < ROWS - 1; r++) {
    for (let i = 0; i < SN; i++) {
      const j = (i + 1) % SN;
      const a = r * SN + i, b = r * SN + j, c = (r + 1) * SN + j, d = (r + 1) * SN + i;
      sIdx.push(a, d, c, a, c, b);
    }
  }
  const sg = new T.BufferGeometry();
  sg.setAttribute('position', new T.Float32BufferAttribute(sPos, 3));
  sg.setAttribute('edge', new T.Float32BufferAttribute(sEdge, 1));
  sg.setIndex(sIdx);
  sg.computeVertexNormals();
  parts.push(own('slime', 'slime-line', sg));

  // Varied organic hanging drips clinging to the wall & ribs from the upper tide crest down to POOL
  const drips = new Board();
  const DRIP_STATIONS = [7, 15, 29, 38, 43, 55, 68, 83];
  for (let di = 0; di < DRIP_STATIONS.length; di++) {
    const si = DRIP_STATIONS[di];
    const [x, z] = sRing[si];
    const [nx, nz] = sNorm[si];
    const v1 = noise(x * 1.7 + di * 3.1, 2.3, z * 1.7);
    const v2 = noise(x * 3.3 - di * 1.9, 6.1, z * 3.3);
    const len = 0.14 + 0.10 * v1;
    const rad = 0.026 + 0.016 * v2;
    const topY = POOL + 0.16 + 0.10 * v1;
    // Check if near a rib so the drip sits cleanly on the rib face
    let push = 0.028;
    for (const rs of RIB_STATIONS) {
      if (ringDist(si, rs) < 0.45) push = 0.222;
    }
    // Thick fillet at top, pinched waist in middle, heavy bulb drop meeting POOL (no two alike)
    drips.turned([
      [0, 0],
      [rad * 1.15, len * 0.10, 0.8],
      [rad * 1.25, len * 0.26, 1.0],
      [rad * 0.65, len * 0.58, 0.4],
      [rad * 0.98, len * 0.86, 0.6],
      [rad * 1.35, len * 0.98, 0.7],
      [0, len],
    ], 14, { at: at(x + nx * push, topY - len, z + nz * push) });
  }
  parts.push(drips.take('slime', 'slime-drips'));

  return { parts };
}
