// A blank thick wooden name-board hanging from a stout craftsman post on two chunky small steel
// coils, swinging gently in the breeze.
// Origin (0, 0, 0) is the middle of the footprint on the ground.
export const info = { id: 'name-board', size: [1.85, 1.95, 0.45], triangles: 6000 };

export function make({ Board, at, skin }) {
  const staticParts = [];
  const movingParts = [];

  const POST_X = -0.62;
  const ARM_Y = 1.62;
  const HINGE_X = 0.22;
  const HINGE_Y = 1.54;
  const COIL_DX = 0.31; // coil centers at world x = -0.09 and +0.53

  const bTrunk = new Board();
  const bBrass = new Board();
  const bSteel = new Board();

  // 1. Stout wooden post (`trunk`) seated in a stepped cast-brass ground foot
  bTrunk.box(POST_X, 0.96, 0, 0.155, 1.76, 0.155, { bevel: 0.018 });

  // Stepped cast-brass ground collar / base foot at y = 0 .. 0.16
  bBrass.turned([
    [0, 0.0],
    [0.170, 0.0],
    [0.170, 0.022, 0.8],
    [0.156, 0.035, 1],
    [0.130, 0.039, 0.5],
    [0.130, 0.138, 0.8],
    [0.118, 0.158, 1],
    [0.095, 0.158, 0.7],
    [0, 0.148],
  ], 32, { at: at(POST_X, 0, 0, 0, 0, 0) });

  // 4 small steel bolts around the brass ground foot flange
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const br = 0.148;
    bSteel.turned([
      [0, 0.031],
      [0.015, 0.031],
      [0.015, 0.042, 1],
      [0, 0.046],
    ], 12, { at: at(POST_X + Math.sin(a) * br, 0, Math.cos(a) * br, 0, 0, 0) });
  }

  // Turned brass finial cap on top of the post (y = 1.81 .. 1.94)
  bBrass.turned([
    [0, 1.81],
    [0.106, 1.81, 0.7],
    [0.114, 1.845, 1],
    [0.088, 1.868, 0.8],
    [0.058, 1.886, 0.6],
    [0.054, 1.918, 0.9],
    [0.030, 1.936, 0.7],
    [0, 1.940],
  ], 28, { at: at(POST_X, 0, 0, 0, 0, 0) });

  // 2. Horizontal wooden cross-arm (`trunk`) mortised through the upper post (x = -0.84 .. +0.86)
  bTrunk.box(0.01, ARM_Y, 0, 1.70, 0.115, 0.115, { bevel: 0.016 });

  // Turned brass end caps on both ends of the cross-arm
  for (const [ex, rotZ] of [[-0.84, Math.PI / 2], [0.86, -Math.PI / 2]]) {
    bBrass.turned([
      [0, -0.025],
      [0.076, -0.025, 0.7],
      [0.080, 0.015, 1],
      [0.068, 0.036, 0.9],
      [0.038, 0.048, 0.6],
      [0, 0.052],
    ], 24, { at: at(ex, ARM_Y, 0, 0, 0, rotZ) });
  }

  // Real structural wooden knee-brace angling diagonally UP from the post into the cross-arm
  const mBrace = at(POST_X + 0.145, ARM_Y - 0.145, 0, 0, 0, -Math.PI / 4);
  bTrunk.box(0, 0, 0, 0.080, 0.30, 0.080, { bevel: 0.012, at: mBrace });

  // Brass strap collar & steel cross-bolt where the cross-arm crosses the post
  bBrass.box(POST_X, ARM_Y, 0, 0.19, 0.155, 0.19, { bevel: 0.014 });
  for (const sz of [1, -1]) {
    bSteel.turned([
      [0, 0],
      [0.020, 0, 0.8],
      [0.020, 0.012, 1],
      [0, 0.016],
    ], 12, { at: at(POST_X, ARM_Y, sz * 0.095, sz > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0) });
  }

  // Upper stepped brass spring cups under the cross-arm where the two chunky coils seat
  for (const dx of [-COIL_DX, COIL_DX]) {
    const hx = HINGE_X + dx;
    bBrass.turned([
      [0, ARM_Y - 0.095],
      [0.048, ARM_Y - 0.095, 0.9],
      [0.056, ARM_Y - 0.072, 1],
      [0.056, ARM_Y - 0.050, 0.7],
      [0, ARM_Y - 0.050],
    ], 20, { at: at(hx, 0, 0, 0, 0, 0) });
  }

  staticParts.push(bTrunk.take('trunk', 'post-and-arm'));
  staticParts.push(bBrass.take('brass', 'post-brass'));
  staticParts.push(bSteel.take('steel', 'post-bolts'));

  // 3. Swinging assembly: two chunky small steel coils + thick blank wooden board (`plank` + `gold` rim)
  // Local origin is (HINGE_X, HINGE_Y, 0) right at the underside of the upper brass spring cups.
  const bBoardGold = new Board();
  const bBoardPlank = new Board();
  const bBoardBrass = new Board();
  const bBoardSteel = new Board();

  const COIL_LEN = 0.24;
  const R_COIL = 0.036;
  const R_WIRE = 0.0135;
  const TURNS = 3.5;

  // Helper: exact Frenet-frame chunky steel helical coil via skin(), seated snugly in both cups
  const makeCoil = (name, xOff) => {
    const center = (v) => {
      const ang = v * TURNS * Math.PI * 2;
      const smooth = v - (Math.sin(v * Math.PI * 2) / (Math.PI * 2)) * 0.22;
      const y = -0.004 - smooth * (COIL_LEN - 0.008);
      return [xOff + Math.cos(ang) * R_COIL, y, Math.sin(ang) * R_COIL, ang];
    };
    return skin('spring', name, (u, v) => {
      const [cx, cy, cz, ang] = center(v);
      const e = 1e-3;
      const p0 = center(Math.max(0, v - e));
      const p1 = center(Math.min(1, v + e));
      let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2];
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      const nx = Math.cos(ang), ny = 0, nz = Math.sin(ang);
      let bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
      const bl = Math.hypot(bx, by, bz) || 1;
      bx /= bl; by /= bl; bz /= bl;
      // Outward normals for downward-going helix
      const phi = -u * Math.PI * 2;
      const cp = Math.cos(phi), sp = Math.sin(phi);
      return [
        cx + R_WIRE * (cp * nx + sp * bx),
        cy + R_WIRE * (cp * ny + sp * by),
        cz + R_WIRE * (cp * nz + sp * bz),
      ];
    }, 12, 46, true);
  };

  movingParts.push(makeCoil('coil-left', -COIL_DX));
  movingParts.push(makeCoil('coil-right', COIL_DX));

  // Lower brass spring cups bolted to the top edge of the hanging board
  const BOARD_TOP = -COIL_LEN - 0.005; // local y = -0.245
  const BOARD_H = 0.66;
  const BOARD_W = 1.06;
  const BOARD_CY = BOARD_TOP - BOARD_H / 2; // local y = -0.575

  for (const dx of [-COIL_DX, COIL_DX]) {
    bBoardBrass.turned([
      [0, BOARD_TOP - 0.012],
      [0.056, BOARD_TOP - 0.012, 0.7],
      [0.056, BOARD_TOP + 0.016, 1],
      [0.048, BOARD_TOP + 0.036, 0.9],
      [0, BOARD_TOP + 0.036],
    ], 20, { at: at(dx, 0, 0, 0, 0, 0) });
  }

  // Thick blank beveled wooden board:
  // Outer chunky `gold` painted wooden frame (no harsh black painted line — clean wooden step!)
  bBoardGold.box(0, BOARD_CY, 0, BOARD_W, BOARD_H, 0.125, { bevel: 0.024 });
  // Smooth proud blank `plank` wood face panels on front & back (finished on all sides!)
  bBoardPlank.box(0, BOARD_CY, 0, BOARD_W - 0.13, BOARD_H - 0.13, 0.146, { bevel: 0.016 });

  // 4 small domed brass corner studs on both front (+z) and back (-z) faces
  const sx = BOARD_W / 2 - 0.13;
  const sy = BOARD_H / 2 - 0.13;
  for (const sz of [1, -1]) {
    const mRot = sz > 0 ? Math.PI / 2 : -Math.PI / 2;
    for (const [cx, cy] of [[-sx, sy], [sx, sy], [-sx, -sy], [sx, -sy]]) {
      bBoardBrass.turned([
        [0, 0],
        [0.026, 0, 0.8],
        [0.024, 0.009, 1],
        [0.014, 0.015, 0.6],
        [0, 0.017],
      ], 14, { at: at(cx, BOARD_CY + cy, sz * 0.072, mRot, 0, 0) });
    }
  }

  // Two steel side bolts on the left & right gold edges of the thick board (matching spring-slab.jpg)
  for (const sSide of [-1, 1]) {
    bBoardSteel.turned([
      [0, 0],
      [0.020, 0, 0.8],
      [0.020, 0.010, 1],
      [0, 0.014],
    ], 12, { at: at(sSide * (BOARD_W / 2 - 0.002), BOARD_CY, 0, 0, 0, sSide > 0 ? -Math.PI / 2 : Math.PI / 2) });
  }

  movingParts.push(bBoardGold.take('gold', 'board-rim'));
  movingParts.push(bBoardPlank.take('plank', 'board-face'));
  movingParts.push(bBoardBrass.take('brass', 'board-studs'));
  movingParts.push(bBoardSteel.take('steel', 'board-side-bolts'));

  return {
    parts: staticParts,
    moving: [{ name: 'board', at: [HINGE_X, HINGE_Y, 0], parts: movingParts }],
    // Gentle breeze swing around the cross-arm axis (+x)
    tick(t, nodes) {
      nodes.board.rotation.x = 0.11 * Math.sin(t * 1.4) + 0.025 * Math.sin(t * 2.8 + 0.9);
    },
  };
}
