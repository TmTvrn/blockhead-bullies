// The heavy industrial ceiling of the goo room (seen from below): dark heavy beams in `wall`
// and `black` framing a ~5 m round light opening a little left of center, with three thick-walled
// clear pipes running across in violet collars and steel hangers with zero beam collisions.
// Origin (0, 0, 0) is the middle of the underside; builds upward from y ≈ 0.0 to y = 2.90 m.
export const info = { id: 'ceiling', size: [30, 3, 20], triangles: 10000 };

export function make({ Board, at, circle }) {
  const parts = [];
  const bWall = new Board();
  const bBlack = new Board();
  const bViolet = new Board();
  const bSteel = new Board();
  const bClear = new Board();
  const bLamp = new Board();

  const W = 29.6; // x: -14.8 .. +14.8
  const D = 19.6; // z: -9.8 .. +9.8
  const DECK_Y0 = 2.42; // underside of upper ceiling deck (deep ~2.3 m coffer bays!)
  const DECK_Y1 = 2.80; // top of upper ceiling deck

  // Round light opening (~5.0 m wide), a little left of middle
  const OX = -2.2;
  const OZ = -1.0;
  const ORAD = 2.52; // 5.04 m clear opening diameter

  // 1. Upper ceiling deck slab in `wall` with a real 5 m circular hole cut through it.
  // plate() lives in local XY and extrudes along local Z; rotateX(-PI/2) maps local +Z -> +Y,
  // local +Y -> -Z, local +X -> +X.
  const deckOutline = [
    [-W / 2, -D / 2],
    [W / 2, -D / 2],
    [W / 2, D / 2],
    [-W / 2, D / 2],
  ];
  const hole = circle(ORAD + 0.04, 44, OX, -OZ);
  bWall.plate(deckOutline, DECK_Y0, DECK_Y1, { bevel: 0.04, at: at(0, 0, 0, -Math.PI / 2, 0, 0) }, [hole]);

  // 2. Deep stepped circular skylight coffer drum & glowing `lamp` throat around the 5 m opening
  const mOpen = at(OX, 0, OZ, 0, 0, 0);

  // Heavy stepped `black` coffer drum framing the 5 m opening from below (y = 0.16 .. 2.44)
  bBlack.turned([
    [ORAD, 0.16],
    [ORAD + 0.56, 0.16, 1],
    [ORAD + 0.68, 0.34, 0.9],
    [ORAD + 0.68, 0.94, 0.8],
    [ORAD + 0.52, 1.06, 0.7],
    [ORAD + 0.52, 2.44, 0.6],
    [ORAD + 0.02, 2.44, 0.5],
    [ORAD, 0.16],
  ], 44, { at: mOpen });

  // Upper `wall` skylight shaft collar rising cleanly to y = 2.90
  bWall.turned([
    [ORAD, 2.42],
    [ORAD + 0.36, 2.42, 0.6],
    [ORAD + 0.36, 2.90, 0.9],
    [ORAD, 2.90, 0.8],
    [ORAD, 2.42],
  ], 44, { at: mOpen });

  // Luminous cool-white `lamp` liner set inside the upper half of the 5 m round shaft
  bLamp.turned([
    [ORAD - 0.14, 1.52],
    [ORAD, 1.52],
    [ORAD, 2.70, 0.6],
    [ORAD - 0.14, 2.70, 1],
    [ORAD - 0.14, 1.52],
  ], 40, { at: mOpen });

  // Crisp brushed `steel` lower lip bezel around the round opening
  bSteel.turned([
    [ORAD - 0.04, 0.10],
    [ORAD + 0.14, 0.10, 0.9],
    [ORAD + 0.14, 0.20, 1],
    [ORAD - 0.04, 0.20, 0.8],
    [ORAD - 0.04, 0.10],
  ], 40, { at: mOpen });

  // 3. Deep, heavy structural beam grid in `wall` and `black` framing around the 5 m opening
  // Open front/back bays so the heavy coffered girders and clear pipes read clearly from below.
  const zBeams = [-8.4, -4.55, 2.55, 8.2];
  for (const zb of zBeams) {
    // Deep `wall` girder web (y = 0.48 .. 2.44)
    bWall.box(0, 1.46, zb, W - 0.08, 1.98, 0.72, { bevel: 0.04 });
    // Heavy `black` bottom I-beam flange cap catching specular highlights from below (y = 0.26 .. 0.50)
    bBlack.box(0, 0.38, zb, W - 0.04, 0.24, 1.04, { bevel: 0.035 });
  }

  // Secondary longitudinal cross-beams (running along Z, spanning D), recessed slightly higher
  // (y = 1.04 .. 2.44, 1.40 m deep) so the 3 clear pipes run cleanly underneath with zero clipping!
  const xBeams = [-12.2, -5.85, 1.45, 7.6, 12.8];
  for (const xb of xBeams) {
    // `black` main cross-girder web
    bBlack.box(xb, 1.80, 0, 0.56, 1.28, D - 0.08, { bevel: 0.035 });
    // Lower `wall` soffit flange cap (bottom at y = 1.04)
    bWall.box(xb, 1.13, 0, 0.78, 0.18, D - 0.04, { bevel: 0.03 });
  }

  // Diagonal structural gusset beams tying the circular skylight coffer to the 4 framing corners
  const corners = [
    [-5.85, -4.55],
    [1.45, -4.55],
    [-5.85, 2.55],
    [1.45, 2.55],
  ];
  for (const [cx, cz] of corners) {
    const dx = cx - OX, dz = cz - OZ;
    const dist = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const rMid = (ORAD + 0.55 + dist) * 0.5;
    const len = dist - (ORAD + 0.42);
    const mx = OX + (dx / dist) * rMid;
    const mz = OZ + (dz / dist) * rMid;
    bBlack.box(0, 0, 0, 0.44, 0.92, len, { bevel: 0.03, at: at(mx, 1.02, mz, 0, yaw, 0) });
  }

  // 4. Three thick-walled `clear` pipes running cleanly across the underside below the xBeams
  // (top of pipes <= 0.92 < xBeams bottom 1.04 -> ZERO collisions!), grouped in a paired front run
  // (big + small) and a lone back run, hung from the xBeams by violet collars & steel hangers.
  const pipeX = (z, y, r, wallT, segs, collarXs) => {
    const len = W - 0.4;
    const mPipe = at(-len / 2, y, z, 0, 0, -Math.PI / 2);
    bClear.turned([
      [r - wallT, 0],
      [r, 0, 0.6],
      [r, len, 0.6],
      [r - wallT, len],
      [r - wallT, 0],
    ], segs, { at: mPipe });
    for (const cx of collarXs) {
      const mCol = at(cx, y, z, 0, 0, -Math.PI / 2);
      bViolet.turned([
        [r - 0.005, -0.22],
        [r + 0.11, -0.22, 0.9],
        [r + 0.13, -0.11, 1],
        [r + 0.13, 0.11, 1],
        [r + 0.11, 0.22, 0.9],
        [r - 0.005, 0.22],
      ], 24, { at: mCol });
      // Steel hanger strap connecting collar cleanly up into the xBeam soffit (y = 1.08)
      const topY = 1.08;
      const botY = y + r + 0.06;
      const stemH = Math.max(0.08, topY - botY);
      bSteel.box(cx, botY + stemH / 2, z, 0.14, stemH, 0.16, { bevel: 0.015 });
    }
  };

  // Front paired industrial pipe run (big + small, calm space around the skylight opening)
  pipeX(4.85, 0.50, 0.36, 0.036, 40, [-12.2, -5.85, 1.45, 7.6, 12.8]);
  pipeX(6.15, 0.62, 0.24, 0.028, 28, [-12.2, -5.85, 1.45, 7.6]);
  // Back single medium clear pipe behind the skylight opening
  pipeX(-6.50, 0.56, 0.30, 0.032, 32, [-12.2, -5.85, 1.45, 7.6]);

  parts.push(bWall.take('wall', 'ceiling-deck-and-beams'));
  parts.push(bBlack.take('black', 'girders-and-coffer'));
  parts.push(bViolet.take('violet', 'pipe-collars'));
  parts.push(bSteel.take('steel', 'hangers-and-trim'));
  parts.push(bClear.take('clear', 'clear-pipes'));
  parts.push(bLamp.take('lamp', 'skylight-throat'));

  return { parts };
}
