// One square plate of the polished purple floor, 2.4 x 2.4 m, 12 cm thick.
// Walked-on top at y = 0, very slightly dished (3 mm) in the interior and flat along the edges,
// divided unequally by two shallow grooves, with sunk pockets + cross screws in two corners
// and a recessed lilac seal strip in the outer seam (1 cm below the top).
export const info = { id: 'floor-plates', size: [2.4, 0.3, 2.4], triangles: 3000 };

export function make({ T, own, screw }) {
  const parts = [];
  const H = 1.2;          // half-width (2.4 m total)
  const THICK = 0.12;     // 12 cm plate thickness
  const RIM = 1.156;      // where the top flat edge begins rounding down into the seam

  // Two unequal shallow grooves (neither through 0), crisp molded profile
  const GX = 0.34;
  const GZ = -0.38;
  const GW = 0.0055;      // half-width of groove bottom (11 mm)
  const GB = 0.0135;      // half-width of groove outer shoulder (27 mm total)
  const GD = 0.008;       // groove depth (8 mm)

  // Two diagonal corner pockets
  const POCKETS = [
    { cx: -0.94, cz: 0.94 },
    { cx: 0.94, cz: -0.94 },
  ];
  const P_R_LIP = 0.108;  // outer transition ring on flat top (edge = 0)
  const P_R_BEV = 0.099;  // tight beveled lip of pocket (edge = 0.82)
  const P_R_TOP = 0.094;  // inner rim top of pocket wall
  const P_R_BOT = 0.091;  // pocket wall bottom radius
  const P_DEPTH = 0.026;  // pocket floor at y = -0.026

  // Smooth 3 mm dish in the interior, strictly 0 along the outer flat band (|x| or |z| >= 1.07)
  const dish = (x, z) => {
    const ux = Math.min(1, Math.abs(x) / 1.07);
    const uz = Math.min(1, Math.abs(z) / 1.07);
    const fx = 0.5 * (1 + Math.cos(Math.PI * ux));
    const fz = 0.5 * (1 + Math.cos(Math.PI * uz));
    return -0.003 * fx * fz;
  };

  // Groove profile: crisp beveled channel
  const grooveD = (d) => {
    const a = Math.abs(d);
    if (a >= GB) return 0;
    if (a <= GW) return GD;
    const t = (a - GW) / (GB - GW);
    return GD * (1 - t * t * (3 - 2 * t));
  };

  const topY = (x, z) => dish(x, z) - Math.max(grooveD(x - GX), grooveD(z - GZ));

  // Keep flat top faces completely free of edge wear (0); only narrow groove bevels get subtle wear
  const topEdge = (x, z) => {
    let e = 0;
    const dx = Math.abs(x - GX);
    const dz = Math.abs(z - GZ);
    if (dx > GW - 0.002 && dx < GW + 0.004) e = Math.max(e, 0.78);
    if (dz > GW - 0.002 && dz < GW + 0.004) e = Math.max(e, 0.78);
    return e;
  };

  // Non-uniform grid coordinates covering [-RIM, +RIM]
  // Pocket cells: [-1.07, -0.81] x [0.81, 1.07] and [0.81, 1.07] x [-1.07, -0.81]
  const XS = [
    -RIM, -1.07, -0.81, -0.42, 0.0,
    GX - GB, GX - GW, GX + GW, GX + GB,
    0.62, 0.81, 1.07, RIM,
  ];
  const ZS = [
    -RIM, -1.07, -0.81,
    GZ - GB, GZ - GW, GZ + GW, GZ + GB,
    -0.02, 0.42, 0.81, 1.07, RIM,
  ];

  // Build custom BufferGeometry for the main purple floor plate
  const pos = [];
  const edge = [];
  const idx = [];
  const addV = (x, y, z, e = 0) => {
    const id = pos.length / 3;
    pos.push(x, y, z);
    edge.push(e);
    return id;
  };
  const tri = (a, b, c) => idx.push(a, b, c);
  const quad = (a, b, c, d) => { idx.push(a, b, c, a, c, d); };

  // 1. Top grid vertices
  const nx = XS.length, nz = ZS.length;
  const grid = Array.from({ length: nz }, (_, iz) =>
    Array.from({ length: nx }, (_, ix) => {
      const x = XS[ix], z = ZS[iz];
      return addV(x, topY(x, z), z, topEdge(x, z));
    })
  );

  const isPocketCell = (ix, iz) => {
    const cx = 0.5 * (XS[ix] + XS[ix + 1]);
    const cz = 0.5 * (ZS[iz] + ZS[iz + 1]);
    return POCKETS.find((p) => Math.abs(p.cx - cx) < 0.01 && Math.abs(p.cz - cz) < 0.01);
  };

  // 2. Emit top surface quads and sunk circular pockets
  for (let iz = 0; iz < nz - 1; iz++) {
    for (let ix = 0; ix < nx - 1; ix++) {
      const v00 = grid[iz][ix];
      const v10 = grid[iz][ix + 1];
      const v11 = grid[iz + 1][ix + 1];
      const v01 = grid[iz + 1][ix];
      const pocket = isPocketCell(ix, iz);
      if (!pocket) {
        quad(v00, v01, v11, v10);
      } else {
        const { cx, cz } = pocket;
        const N = 16;
        const lip = [];
        const bev = [];
        const wallTop = [];
        const wallBot = [];
        const floorRing = [];
        for (let i = 0; i < N; i++) {
          const a = (5 * Math.PI) / 4 - (i / N) * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          const lx = cx + P_R_LIP * ca, lz = cz + P_R_LIP * sa;
          const ly = topY(lx, lz);
          lip.push(addV(lx, ly, lz, 0));
          bev.push(addV(cx + P_R_BEV * ca, ly - 0.0025, cz + P_R_BEV * sa, 0.82));
          wallTop.push(addV(cx + P_R_TOP * ca, ly - 0.006, cz + P_R_TOP * sa, 0.45));
          wallBot.push(addV(cx + P_R_BOT * ca, -P_DEPTH, cz + P_R_BOT * sa, 0.05));
          floorRing.push(addV(cx + P_R_BOT * ca, -P_DEPTH, cz + P_R_BOT * sa, 0));
        }
        const centerV = addV(cx, -P_DEPTH, cz, 0);

        tri(v00, v01, lip[2]);
        tri(v01, v11, lip[6]);
        tri(v11, v10, lip[10]);
        tri(v10, v00, lip[14]);

        const corners = [
          [v00, [14, 15, 0, 1, 2]],
          [v01, [2, 3, 4, 5, 6]],
          [v11, [6, 7, 8, 9, 10]],
          [v10, [10, 11, 12, 13, 14]],
        ];
        for (const [cv, seq] of corners) {
          for (let k = 0; k < seq.length - 1; k++) {
            tri(cv, lip[seq[k + 1]], lip[seq[k]]);
          }
        }

        for (let i = 0; i < N; i++) {
          const j = (i + 1) % N;
          quad(lip[i], lip[j], bev[j], bev[i]);
          quad(bev[i], bev[j], wallTop[j], wallTop[i]);
          quad(wallTop[i], wallTop[j], wallBot[j], wallBot[i]);
          tri(floorRing[i], floorRing[j], centerV);
        }
      }
    }
  }

  // 3. Outer rounded edge, rabbeted side walls, and beveled underside
  const perim = [];
  for (let iz = 0; iz < nz - 1; iz++) perim.push({ ix: 0, iz });
  for (let ix = 0; ix < nx - 1; ix++) perim.push({ ix, iz: nz - 1 });
  for (let iz = nz - 1; iz > 0; iz--) perim.push({ ix: nx - 1, iz });
  for (let ix = nx - 1; ix > 0; ix--) perim.push({ ix, iz: 0 });

  const cornerPull = (sx, sz, out) => (sx !== 0 && sz !== 0 ? out * 0.72 : out);

  // Plate outer profile: rounded top rim from RIM (1.156) to 1.182, rabbet down to -0.038,
  // then flush lower wall at 1.196 down to -0.110 and bottom bevel to -0.120
  const profile = [
    { out: 0.011, dy: -0.0022, e: 0.80 },
    { out: 0.021, dy: -0.0085, e: 0.92 },
    { out: 0.026, dy: -0.0180, e: 0.40 },
    { out: 0.026, absY: -0.036, e: 0.10 },
    { out: 0.040, absY: -0.040, e: 0.25 },
    { out: 0.040, absY: -THICK + 0.010, e: 0.20 },
    { out: 0.028, absY: -THICK, e: 0.55 },
  ];

  const rings = [perim.map(({ ix, iz }) => grid[iz][ix])];
  for (const prof of profile) {
    const ring = [];
    for (const { ix, iz } of perim) {
      const bx = XS[ix], bz = ZS[iz];
      const sx = ix === 0 ? -1 : ix === nx - 1 ? 1 : 0;
      const sz = iz === 0 ? -1 : iz === nz - 1 ? 1 : 0;
      const d = cornerPull(sx, sz, prof.out);
      const x = bx + sx * d;
      const z = bz + sz * d;
      const y = prof.absY !== undefined ? prof.absY : topY(bx, bz) + prof.dy;
      ring.push(addV(x, y, z, prof.e));
    }
    rings.push(ring);
  }

  const P = perim.length;
  for (let r = 0; r < rings.length - 1; r++) {
    const r0 = rings[r], r1 = rings[r + 1];
    for (let i = 0; i < P; i++) {
      const j = (i + 1) % P;
      quad(r0[i], r1[i], r1[j], r0[j]);
    }
  }

  // Underside recessed panel + center cap (facing -y)
  const botRing = rings[rings.length - 1];
  const innerBot = [];
  for (const { ix, iz } of perim) {
    const bx = XS[ix] * 0.86, bz = ZS[iz] * 0.86;
    innerBot.push(addV(bx, -THICK + 0.014, bz, 0.15));
  }
  for (let i = 0; i < P; i++) {
    const j = (i + 1) % P;
    quad(botRing[i], innerBot[i], innerBot[j], botRing[j]);
  }
  const botCenter = addV(0, -THICK + 0.014, 0, 0);
  for (let i = 0; i < P; i++) {
    const j = (i + 1) % P;
    tri(innerBot[i], botCenter, innerBot[j]);
  }

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('edge', new T.Float32BufferAttribute(edge, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  parts.push(own('floor', 'plate', g));

  // 4. Continuous lilac seal strip seated cleanly in the outer seam rabbet,
  // 1 cm lower than the walked-on top (top at y = -0.010), following the exact rounded corners.
  const sPos = [], sEdge = [], sIdx = [];
  const addSV = (x, y, z, e = 0) => {
    const id = sPos.length / 3;
    sPos.push(x, y, z);
    sEdge.push(e);
    return id;
  };
  // Cross-section of the seal strip around the perimeter (from inner tucked edge over rounded top to outer edge and bottom)
  // H - RIM = 0.044 -> outer seal edge at out = 0.044 (x,z = ±1.200)
  const sealProfile = [
    { out: 0.023, y: -0.015, e: 0.1 }, // inner tucked edge against plate wall
    { out: 0.029, y: -0.010, e: 0.85 }, // rounded top inner crown (1 cm below y = 0)
    { out: 0.039, y: -0.010, e: 0.95 }, // rounded top outer crown
    { out: 0.044, y: -0.015, e: 0.55 }, // outer top bevel (at ±1.200)
    { out: 0.044, y: -0.037, e: 0.25 }, // outer vertical face
    { out: 0.024, y: -0.037, e: 0.05 }, // bottom seated on rabbet
  ];
  const sRings = sealProfile.map((sp) =>
    perim.map(({ ix, iz }) => {
      const bx = XS[ix], bz = ZS[iz];
      const sx = ix === 0 ? -1 : ix === nx - 1 ? 1 : 0;
      const sz = iz === 0 ? -1 : iz === nz - 1 ? 1 : 0;
      const d = cornerPull(sx, sz, sp.out);
      return addSV(bx + sx * d, sp.y, bz + sz * d, sp.e);
    })
  );
  for (let r = 0; r < sRings.length; r++) {
    const r0 = sRings[r], r1 = sRings[(r + 1) % sRings.length];
    for (let i = 0; i < P; i++) {
      const j = (i + 1) % P;
      sIdx.push(r0[i], r1[i], r1[j], r0[i], r1[j], r0[j]);
    }
  }
  const sg = new T.BufferGeometry();
  sg.setAttribute('position', new T.Float32BufferAttribute(sPos, 3));
  sg.setAttribute('edge', new T.Float32BufferAttribute(sEdge, 1));
  sg.setIndex(sIdx);
  sg.computeVertexNormals();
  parts.push(own('lilac', 'seal', sg));

  // 5. Subtle dark clearance ring in the bottom of each pocket + cross screws
  const dPos = [], dEdge = [], dIdx = [];
  for (const { cx, cz } of POCKETS) {
    const N = 16, base = dPos.length / 3;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      dPos.push(cx + 0.076 * ca, -P_DEPTH + 0.001, cz + 0.076 * sa);
      dPos.push(cx + 0.090 * ca, -P_DEPTH + 0.001, cz + 0.090 * sa);
      dEdge.push(0, 0);
    }
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const i0 = base + i * 2, i1 = i0 + 1, j0 = base + j * 2, j1 = j0 + 1;
      // CCW from +y: (i0, j0, j1, i1) -> wait: a increases from 0 to 2pi in (cos a, sin a) which is CW from +y!
      // So CCW from +y is (i0, i1, j1, j0).
      dIdx.push(i0, i1, j1, i0, j1, j0);
    }
    screw(parts, cx, -P_DEPTH + 0.001, cz, 0.082);
  }
  const dg = new T.BufferGeometry();
  dg.setAttribute('position', new T.Float32BufferAttribute(dPos, 3));
  dg.setAttribute('edge', new T.Float32BufferAttribute(dEdge, 1));
  dg.setIndex(dIdx);
  dg.computeVertexNormals();
  parts.push(own('dark', 'pocket-shadow', dg));

  return { parts };
}
