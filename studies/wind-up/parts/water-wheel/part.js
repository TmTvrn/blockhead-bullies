// Craftsman brass and wood paddle wheel (1.6 m diameter) on a small wooden trestle stand
// with cast-brass pillow-block bearings. Turns slowly around its z axle in tick().
// Origin: middle of the stand foot plane (y = 0). Size: 1.8 x 1.85 x 1.15 m, budget: 18,000 tris.
export const info = { id: 'water-wheel', size: [1.8, 1.85, 1.15], triangles: 18000 };

export function make({ T, Board, at }) {
  const parts = [];
  const wheelParts = [];

  const Y_AXLE = 0.96;      // axle center height (0.80 m wheel clears y = 0 by 16 cm)
  const RIM_Z = 0.27;       // z offset of the two brass shroud rims
  const STAND_Z = 0.43;     // z offset of the two wooden A-frame trestles
  const R_TIP = 0.80;       // outer paddle tip radius -> 1.60 m diameter
  const R_RIM_OUT = 0.64;   // outer radius of cast brass shroud rim
  const R_RIM_IN = 0.53;    // inner radius of cast brass shroud rim

  // =========================================================================
  // 1. STATIONARY WOODEN TRESTLE STAND + CAST-BRASS PILLOW-BLOCK BEARINGS
  // =========================================================================
  const sTrunk = new Board();
  const sPlank = new Board();
  const sGold = new Board();
  const sBrass = new Board();
  const sSteel = new Board();
  const sDark = new Board();

  // Longitudinal base tie beams connecting front & back A-frames (clear of the sweeping wheel)
  for (const sx of [-1, 1]) {
    sTrunk.box(sx * 0.50, 0.055, 0, 0.11, 0.09, STAND_Z * 2 + 0.04, { bevel: 0.012 });
    // Painted gold wooden foot pads + cast-brass corner L-brackets at all 4 stand feet
    for (const sz of [-1, 1]) {
      sGold.box(sx * 0.56, 0.025, sz * STAND_Z, 0.22, 0.05, 0.17, { bevel: 0.010 });
      sBrass.box(sx * 0.50, 0.088, sz * (STAND_Z - 0.052), 0.13, 0.042, 0.042, { bevel: 0.005 });
    }
  }

  for (const sz of [-1, 1]) {
    const z = sz * STAND_Z;

    // Main horizontal base sill beam (grain runs along x)
    sTrunk.box(0, 0.068, z, 1.32, 0.10, 0.11, { bevel: 0.012 });

    // Horizontal mid cross-brace joining the two angled legs + central brass tie-plate
    sPlank.box(0, 0.38, z, 0.78, 0.085, 0.085, { bevel: 0.010 });
    sBrass.box(0, 0.38, z + sz * 0.044, 0.16, 0.056, 0.014, { bevel: 0.003 });

    // Top bearing saddle block (warm gold painted wood cap supporting the brass bearing)
    sGold.box(0, Y_AXLE - 0.125, z, 0.36, 0.09, 0.13, { bevel: 0.012 });

    // Two angled A-frame legs seated cleanly inside the underside of the gold saddle (zero poke-through)
    for (const sx of [-1, 1]) {
      const xBot = sx * 0.46, yBot = 0.08;
      const xTop = sx * 0.09, yTop = Y_AXLE - 0.165;
      const dx = xTop - xBot, dy = yTop - yBot;
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const legM = at(0.5 * (xBot + xTop), 0.5 * (yBot + yTop), z, 0, 0, ang);
      sTrunk.box(0, 0, 0, len + 0.01, 0.095, 0.095, { bevel: 0.011, at: legM });

      // Steel carriage bolts pinning the A-frame joints (outside face of each trestle)
      for (const [bx, by] of [[sx * 0.46, 0.09], [sx * 0.30, 0.38], [sx * 0.11, Y_AXLE - 0.13]]) {
        sSteel.turned([[0, 0], [0.022, 0], [0.022, 0.014, 1], [0.014, 0.020], [0, 0.020]], 12, {
          at: at(bx, by, z + sz * 0.056, sz * Math.PI / 2, 0, 0),
        });
      }
    }

    // Cast-brass pillow-block bearing cradling the steel axle at (0, Y_AXLE, z)
    sBrass.box(0, Y_AXLE - 0.068, z, 0.28, 0.036, 0.11, { bevel: 0.008 });
    sBrass.box(0, Y_AXLE - 0.025, z, 0.17, 0.065, 0.105, { bevel: 0.008 });
    const bearM = at(0, Y_AXLE, z, Math.PI / 2, 0, 0);
    sBrass.turned([
      [0.058, -0.056],
      [0.102, -0.056, 0.8],
      [0.108, -0.044, 1.0],
      [0.108,  0.044, 1.0],
      [0.102,  0.056, 0.8],
      [0.058,  0.056],
      [0.058, -0.056],
    ], 28, { at: bearM });
    // Dark inner bearing race sleeve
    sDark.turned([
      [0.054, -0.058], [0.060, -0.058], [0.060, 0.058], [0.054, 0.058],
    ], 20, { at: bearM });
    // Top oil-cup finial on the brass bearing cap
    sBrass.turned([
      [0, 0], [0.024, 0], [0.024, 0.026, 0.8], [0.032, 0.036, 1.0], [0.022, 0.046], [0, 0.046],
    ], 16, { at: at(0, Y_AXLE + 0.098, z) });
    // Two steel pillow-block mounting bolts
    for (const sx of [-1, 1]) {
      sSteel.turned([[0, 0], [0.018, 0], [0.018, 0.016, 1], [0, 0.020]], 12, {
        at: at(sx * 0.112, Y_AXLE - 0.050, z),
      });
    }
  }

  parts.push(sTrunk.take('trunk', 'stand-frame'));
  parts.push(sPlank.take('plank', 'stand-braces'));
  parts.push(sGold.take('gold', 'stand-caps'));
  parts.push(sBrass.take('brass', 'bearings'));
  parts.push(sSteel.take('steel', 'stand-bolts'));
  parts.push(sDark.take('dark', 'bearing-bores'));

  // =========================================================================
  // 2. ROTATING 1.6 m BRASS & WOOD PADDLE WHEEL (origin at axle [0, Y_AXLE, 0])
  // =========================================================================
  const wBrass = new Board();
  const wPlank = new Board();
  const wRose = new Board();
  const wTrunk = new Board();
  const wGold = new Board();
  const wSteel = new Board();

  const zAxis = at(0, 0, 0, Math.PI / 2, 0, 0);

  // Main steel axle shaft passing cleanly through both bearings
  wSteel.turned([
    [0, -0.53], [0.052, -0.53, 0.8], [0.052, 0.53, 0.8], [0, 0.53],
  ], 24, { at: zAxis });

  // Turned brass end-caps outside the bearings + brass thrust collars inside the bearings
  for (const sz of [-1, 1]) {
    wBrass.turned([
      [0, 0], [0.072, 0], [0.074, 0.016, 1.0], [0.064, 0.038, 0.8], [0.038, 0.052, 0.6], [0, 0.054],
    ], 24, { at: at(0, 0, sz * 0.492, sz * Math.PI / 2, 0, 0) });
    // Thrust washer collar between wheel hub and bearing housing
    wBrass.turned([
      [0.052, 0], [0.088, 0, 0.7], [0.090, 0.014, 1.0], [0.088, 0.028, 0.7], [0.052, 0.028],
    ], 22, { at: at(0, 0, sz * 0.340, sz * Math.PI / 2, 0, 0) });
  }

  // Central raw wooden drum core connecting the two brass hub flanges
  wTrunk.turned([
    [0, -RIM_Z + 0.02], [0.165, -RIM_Z + 0.02, 0.6], [0.165, RIM_Z - 0.02, 0.6], [0, RIM_Z - 0.02],
  ], 28, { at: zAxis });

  // Two cast-brass hub flanges + two big 48-sided cast-brass shroud rims
  for (const sz of [-1, 1]) {
    const z = sz * RIM_Z;
    const mRim = at(0, 0, z, Math.PI / 2, 0, 0);

    // Stepped cast-brass hub flange
    wBrass.turned([
      [0.052, -0.036],
      [0.205, -0.036, 0.7],
      [0.212, -0.024, 1.0],
      [0.212,  0.024, 1.0],
      [0.205,  0.036, 0.7],
      [0.145,  0.036, 0.5],
      [0.138,  0.052, 0.9],
      [0.052,  0.052],
    ], 32, { at: at(0, 0, z, sz * Math.PI / 2, 0, 0) });

    // Big 48-sided cast-brass outer shroud rim
    wBrass.turned([
      [R_RIM_IN,  -0.024, 0.8],
      [R_RIM_IN + 0.012, -0.032, 1.0],
      [R_RIM_OUT - 0.012, -0.032, 1.0],
      [R_RIM_OUT, -0.024, 0.8],
      [R_RIM_OUT,  0.024, 0.8],
      [R_RIM_OUT - 0.012,  0.032, 1.0],
      [R_RIM_IN + 0.012,   0.032, 1.0],
      [R_RIM_IN,   0.024, 0.8],
      [R_RIM_IN,  -0.024, 0.8],
    ], 48, { at: mRim });

    // 6 steel bolts around each brass hub flange
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      wSteel.turned([[0, 0], [0.018, 0], [0.018, 0.012, 1], [0, 0.016]], 10, {
        at: at(Math.cos(a) * 0.165, Math.sin(a) * 0.165, z + sz * 0.034, sz * Math.PI / 2, 0, 0),
      });
    }

    // 6 stout wooden spokes per side with cast-brass socket ferrules at hub & rim
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const spokeM = at(0, 0, z, 0, 0, a);
      wTrunk.box(0.36, 0, 0, 0.39, 0.072, 0.044, { bevel: 0.008, at: spokeM });
      // Brass spoke ferrule collars at hub root and inner rim socket
      wBrass.box(0.215, 0, 0, 0.046, 0.090, 0.056, { bevel: 0.006, at: spokeM });
      wBrass.box(0.515, 0, 0, 0.046, 0.090, 0.056, { bevel: 0.006, at: spokeM });
    }
  }

  // 12 crafted wooden paddle blades (alternating `plank` and `rose`) spanning between the brass rims.
  // Tip radius = R_TIP = 0.80 m -> exact 1.60 m wheel diameter!
  const PADDLES = 12;
  const P_LEN = 0.285;               // radial height of each paddle blade
  const P_MID_R = R_TIP - P_LEN / 2; // 0.6575 m (inner edge at 0.515, outer tip at 0.800)
  const P_WIDTH = RIM_Z * 2 - 0.04;  // 0.50 m wide spanning between the two brass rims

  for (let i = 0; i < PADDLES; i++) {
    const a = (i / PADDLES) * Math.PI * 2;
    const pm = at(0, 0, 0, 0, 0, a);
    // Rotate blade local frame by +PI/2 around Y so local X aligns with Z (paddle width) -> wood grain runs along the span!
    const grainM = pm.clone().multiply(at(P_MID_R, 0, 0, 0, Math.PI / 2, 0));
    const bladeBoard = i % 2 === 0 ? wPlank : wRose;

    // Main wooden paddle blade (span along local x = P_WIDTH, thickness y = 0.036, radial z = P_LEN)
    bladeBoard.box(0, 0, 0, P_WIDTH, 0.036, P_LEN, { bevel: 0.008, at: grainM });

    // Painted gold wooden stiffening cleat along the trailing face of each paddle (grain along span)
    const cleatM = pm.clone().multiply(at(P_MID_R - 0.035, -0.026, 0, 0, Math.PI / 2, 0));
    wGold.box(0, 0, 0, P_WIDTH - 0.05, 0.024, 0.105, { bevel: 0.005, at: cleatM });

    // Pair of cast-brass mounting brackets + outer rim rivets fastening each paddle to the two brass rims
    for (const sz of [-1, 1]) {
      const bz = sz * (RIM_Z - 0.035);
      wBrass.box(0.585, 0.028, bz, 0.12, 0.028, 0.042, { bevel: 0.005, at: pm });
      // Steel rivet head on outer face of shroud rim
      const rR = 0.585;
      wSteel.turned([[0, 0], [0.016, 0], [0.016, 0.010, 1], [0, 0.014]], 10, {
        at: at(Math.cos(a) * rR, Math.sin(a) * rR, sz * (RIM_Z + 0.030), sz * Math.PI / 2, 0, 0),
      });
    }
  }

  wheelParts.push(wBrass.take('brass', 'wheel-brass'));
  wheelParts.push(wPlank.take('plank', 'paddles-plank'));
  wheelParts.push(wRose.take('rose', 'paddles-rose'));
  wheelParts.push(wTrunk.take('trunk', 'wheel-wood'));
  wheelParts.push(wGold.take('gold', 'paddle-cleats'));
  wheelParts.push(wSteel.take('steel', 'wheel-steel'));

  return {
    parts,
    moving: [{ name: 'wheel', at: [0, Y_AXLE, 0], parts: wheelParts }],
    tick(t, nodes) {
      nodes.wheel.rotation.z = -t * 0.45;
    },
  };
}
