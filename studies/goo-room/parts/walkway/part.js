// A see-through lab walkway: thick clear acrylic deck in a glossy violet frame
// with chunky turned black rubberized feet, lilac cross ribs underneath, corner cross screws,
// and raised safety lips along the long sides.
// Size: 3.0 x 0.5 x 1.4 m. Origin: middle of the foot plane (y = 0).
export const info = { id: 'walkway', size: [3, 0.5, 1.4], triangles: 10000 };

export function make({ Board, at, screw }) {
  const parts = [];
  const W = 2.98;         // keep total footprint strictly within 3.00 x 1.40 m
  const D = 1.36;         // frame body depth (1.39 m max including outer buttresses)
  const HW = W / 2;       // 1.49
  const HD = D / 2;       // 0.68

  // Vertical layout (y = 0 is bottom of feet)
  const DECK_BOT = 0.290;
  const DECK_TOP = 0.350; // 6.0 cm thick single solid clear plate
  const FRAME_BOT = 0.210;
  const FRAME_TOP = 0.348;
  const LIP_TOP = 0.455;  // raised safety lip along long sides (+10.5 cm above deck)

  const SIDE_W = 0.135;   // width of long-side violet frame beams
  const END_W = 0.175;    // width of short-end violet frame beams
  const INNER_W = W - END_W * 2;  // 2.63 m clear span along x
  const INNER_D = D - SIDE_W * 2; // 1.09 m clear span along z

  // Feet centered squarely under the thick violet frame corners (clear of the see-through window)
  const FOOT_X = 1.30;
  const FOOT_Z = 0.535;

  // 1. VIOLET FRAME, RAISED LONG-SIDE LIPS, TAPERED BUTTRESSES, AND TURNED LEG SOCKETS
  const v = new Board();

  const sideZ = HD - SIDE_W / 2;
  const frameH = FRAME_TOP - FRAME_BOT;
  const frameY = (FRAME_TOP + FRAME_BOT) / 2;

  for (const sz of [-1, 1]) {
    // Main long-side beam
    v.box(0, frameY, sz * sideZ, W - 0.02, frameH, SIDE_W, { bevel: 0.018 });

    // Raised safety lip along the long side
    const lipH = LIP_TOP - FRAME_TOP + 0.016;
    const lipY = LIP_TOP - lipH / 2;
    const lipW = 0.094;
    const lipZ = sz * (HD - lipW / 2 - 0.008);
    const lipLen = W - 0.56;
    v.box(0, lipY, lipZ, lipLen, lipH, lipW, { bevel: 0.016 });

    // Sloped end ramps transitioning the raised lip smoothly into the corner screw pads
    for (const sx of [-1, 1]) {
      const x0 = sx * (lipLen / 2 - 0.01);
      const x1 = sx * (lipLen / 2 + 0.15);
      const z0 = lipZ - lipW / 2;
      const z1 = lipZ + lipW / 2;
      const yB = FRAME_TOP - 0.012;
      const yT = LIP_TOP;
      const yLow = FRAME_TOP + 0.016;
      v.block([
        [x0, yB, z0], [x0, yB, z1], [x0, yT, z0], [x0, yT, z1],
        [x1, yB, z0], [x1, yB, z1], [x1, yLow, z0], [x1, yLow, z1],
      ], { bevel: 0.013 });
    }

    // Sculpted tapered outer buttresses at the 3 main load stations (-0.96, 0, +0.96)
    for (const rx of [-0.96, 0, 0.96]) {
      const bw = rx === 0 ? 0.115 : 0.088;
      const zIn = sz * (HD - 0.045);
      const zOutBot = sz * (HD + 0.018);
      const zOutTop = sz * (HD + 0.002);
      v.block([
        [rx - bw / 2, FRAME_BOT + 0.012, zIn], [rx + bw / 2, FRAME_BOT + 0.012, zIn],
        [rx - bw / 2, FRAME_BOT + 0.012, zOutBot], [rx + bw / 2, FRAME_BOT + 0.012, zOutBot],
        [rx - bw * 0.42, LIP_TOP - 0.018, zIn], [rx + bw * 0.42, LIP_TOP - 0.018, zIn],
        [rx - bw * 0.42, LIP_TOP - 0.018, zOutTop], [rx + bw * 0.42, LIP_TOP - 0.018, zOutTop],
      ], { bevel: 0.009 });
    }
  }

  // Short-end cross beams + corner screw collars + end coupling lugs
  const endX = HW - END_W / 2;
  for (const sx of [-1, 1]) {
    v.box(sx * endX, frameY, 0, END_W, frameH, D - SIDE_W * 2 + 0.05, { bevel: 0.018 });

    // Corner raised violet screw collars
    for (const sz of [-1, 1]) {
      const cx = sx * (HW - 0.105);
      const cz = sz * (HD - 0.102);
      v.turned([
        [0, 0], [0.090, 0], [0.090, 0.014, 0.6], [0.080, 0.022, 1.0],
        [0.064, 0.022, 0.8], [0.060, 0.012], [0, 0.012],
      ], 22, { at: at(cx, FRAME_TOP - 0.004, cz) });
    }

    // End alignment / coupling lugs tucked flush within x = ±1.50
    for (const sz of [-0.33, 0.33]) {
      v.box(sx * (HW - 0.016), frameY - 0.008, sz, 0.048, 0.070, 0.145, { bevel: 0.010 });
    }
  }

  // Chunky turned violet leg sockets embracing the 4 cylindrical black rubber feet
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const fx = sx * FOOT_X;
      const fz = sz * FOOT_Z;
      v.turned([
        [0, 0], [0.122, 0, 0.6], [0.126, 0.014, 1.0], [0.126, 0.050, 0.4],
        [0.136, 0.076, 0.8], [0, 0.076],
      ], 24, { at: at(fx, 0.142, fz) });
    }
  }
  parts.push(v.take('violet', 'frame'));

  // 2. CHUNKY TURNED BLACK RUBBERIZED FEET (4 corners, flat soles at y = 0)
  const bk = new Board();
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const fx = sx * FOOT_X;
      const fz = sz * FOOT_Z;
      // Wide rolled rubber foot pad -> recessed waist -> molded collar -> shock column
      bk.turned([
        [0, 0], [0.144, 0], [0.150, 0.014, 0.8], [0.148, 0.042, 0.9],
        [0.114, 0.058, 0.4], [0.124, 0.084, 0.8], [0.102, 0.098, 0.3],
        [0.102, 0.150], [0, 0.150],
      ], 24, { at: at(fx, 0, fz) });
    }
  }
  parts.push(bk.take('black', 'feet'));

  // 3. LILAC CROSS RIBS UNDERNEATH + LONGITUDINAL STRINGERS + PERIMETER GASKET + LIP BUMPER
  const li = new Board();

  // 5 transverse lilac cross ribs spanning under the clear deck (T-beam profile)
  const RIB_XS = [-0.96, -0.48, 0, 0.48, 0.96];
  for (const rx of RIB_XS) {
    li.box(rx, 0.264, 0, 0.064, 0.052, INNER_D + 0.05, { bevel: 0.008 });
    li.box(rx, 0.228, 0, 0.106, 0.026, INNER_D - 0.02, { bevel: 0.006 });
  }

  // 2 longitudinal lilac stringers intersecting the cross ribs
  for (const sz of [-1, 1]) {
    li.box(0, 0.258, sz * 0.28, INNER_W + 0.05, 0.044, 0.054, { bevel: 0.008 });
  }

  // Lilac perimeter gasket ledge inside the violet frame seating the clear plate
  for (const sz of [-1, 1]) {
    li.box(0, DECK_BOT + 0.018, sz * (INNER_D / 2 - 0.010), INNER_W + 0.02, 0.046, 0.038, { bevel: 0.006 });
  }
  for (const sx of [-1, 1]) {
    li.box(sx * (INNER_W / 2 - 0.010), DECK_BOT + 0.018, 0, 0.038, 0.046, INNER_D - 0.04, { bevel: 0.006 });
  }

  // Prominent rounded lilac bumper rail crowning each raised long-side lip
  for (const sz of [-1, 1]) {
    const lipZ = sz * (HD - 0.094 / 2 - 0.008);
    li.box(0, LIP_TOP + 0.006, lipZ, W - 0.60, 0.020, 0.050, { bevel: 0.007 });
  }
  parts.push(li.take('lilac', 'ribs'));

  // 4. SINGLE THICK CLEAR PLATE (6.0 cm thick solid beveled slab — crystal clear view of lilac ribs)
  const cl = new Board();
  const clearH = DECK_TOP - DECK_BOT;
  const clearY = (DECK_TOP + DECK_BOT) / 2;
  cl.box(0, clearY, 0, INNER_W + 0.012, clearH, INNER_D + 0.012, { bevel: 0.016 });
  parts.push(cl.take('clear', 'deck'));

  // 5. STEEL FASTENERS: 4 corner cross screws + dark clearance rings + foot/end bolts
  const dk = new Board();
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx * (HW - 0.105);
      const cz = sz * (HD - 0.102);
      dk.turned([[0, 0], [0.062, 0], [0.062, 0.002], [0, 0.002]], 16, { at: at(cx, FRAME_TOP + 0.007, cz) });
      screw(parts, cx, FRAME_TOP + 0.008, cz, 0.058);
    }
  }
  parts.push(dk.take('dark', 'screw-rings'));

  const st = new Board();
  for (const sx of [-1, 1]) {
    // Steel side bolts pinning each violet leg socket to its black foot
    for (const sz of [-1, 1]) {
      const fx = sx * FOOT_X;
      const fz = sz * FOOT_Z;
      st.turned([[0, 0], [0.024, 0], [0.024, 0.014, 1], [0, 0.018]], 12, {
        at: at(fx, 0.172, fz + sz * 0.122, sz * Math.PI / 2, 0, 0),
      });
    }
    // End coupling pins kept flush inside x = ±1.50
    for (const sz of [-0.33, 0.33]) {
      st.turned([[0, 0], [0.020, 0], [0.020, 0.012, 1], [0, 0.015]], 12, {
        at: at(sx * (HW - 0.006), frameY - 0.008, sz, 0, 0, -sx * Math.PI / 2),
      });
    }
  }
  parts.push(st.take('steel', 'bolts'));

  return { parts };
}
