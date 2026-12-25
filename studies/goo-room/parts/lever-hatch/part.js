// A round clear hatch in a violet frame with a heavy hinge, three clamps,
// a big lever that swings down, and slime pressing against the glass from behind.
// Style matched to studies/goo-room/reference/picture.jpg.
export const info = { id: 'lever-hatch', size: [1.2, 1.4, 0.5], triangles: 10000 };

const { cos, sin, PI, max, min, sqrt, abs } = Math;

export function make({ Board, at, screw, soft, ball, rod, melt, noise }) {
  const parts = [];
  const cy = 0.64; // center height of the round hatch
  const toZ = (x, y, z) => at(x, y, z, PI / 2, 0, 0);

  // =========================================================================
  // 1. VIOLET FRAME, BEZEL, REAR BULKHEAD COLLAR & BACK GUSSETS
  // =========================================================================
  const bFrame = new Board();
  bFrame.turned([
    [0.345, -0.025],
    [0.345, -0.048, 0.5],
    [0.362, -0.055, 1.0],
    [0.525, -0.055, 0.9],
    [0.542, -0.038, 1.0],
    [0.542, 0.068, 1.0],
    [0.528, 0.084, 0.9],
    // Step in to raised porthole collar
    [0.452, 0.084, 0.4],
    [0.445, 0.145, 0.8],
    [0.430, 0.162, 1.0],
    [0.388, 0.162, 0.8],
    [0.376, 0.148, 0.5],
    [0.376, 0.085],
    [0.345, 0.075],
    [0.345, -0.025],
  ], 40, { at: toZ(0, cy, 0) });
  // Six chunky radial reinforcing ribs on the back face so the back view looks engineered
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + PI / 6;
    bFrame.box(0.442, 0, -0.062, 0.145, 0.048, 0.028, {
      bevel: 0.007,
      at: at(0, cy, 0, 0, 0, a),
    });
  }
  parts.push(bFrame.take('violet', 'hatch-frame'));

  // Dark backing chamber inside the rear of the porthole (finished back)
  const bBack = new Board();
  bBack.turned([
    [0, -0.032],
    [0.348, -0.032],
    [0.348, -0.018],
    [0, -0.018],
  ], 16, { at: toZ(0, cy, 0) });
  parts.push(bBack.take('dark', 'chamber-back'));

  // Black rubber seal gasket seated inside the frame bezel
  const bGasket = new Board();
  bGasket.turned([
    [0.352, 0.085],
    [0.386, 0.085],
    [0.386, 0.155, 0.7],
    [0.374, 0.168, 1.0],
    [0.356, 0.168, 0.8],
    [0.352, 0.150],
  ], 28, { at: toZ(0, cy, 0) });
  parts.push(bGasket.take('black', 'hatch-gasket'));

  // Violet hatch door retaining ring (holds clear dome glass, connects to hinge, clamps & latch)
  const bRing = new Board();
  bRing.turned([
    [0.352, 0.158],
    [0.418, 0.158, 0.6],
    [0.430, 0.172, 1.0],
    [0.430, 0.214, 1.0],
    [0.412, 0.228, 0.9],
    [0.365, 0.228, 0.8],
    [0.352, 0.214, 0.5],
  ], 40, { at: toZ(0, cy, 0) });
  parts.push(bRing.take('violet', 'door-ring'));

  // =========================================================================
  // 2. CLEAR DOMED HATCH GLASS (real wall thickness: outer dome + inner dome + rounded lip)
  // =========================================================================
  const bGlass = new Board();
  const glassProf = [];
  const domeSteps = 6;
  const rGlass = 0.362;
  const zLip = 0.178;
  const bulgeOut = 0.098;
  const wallT = 0.026;
  // Inner dome surface from center (r=0) out to rim
  for (let i = 0; i <= domeSteps; i++) {
    const f = i / domeSteps;
    const r = f * (rGlass - 0.010);
    const z = zLip + (bulgeOut - wallT) * (1 - f * f);
    glassProf.push([r, z, i === domeSteps ? 0.5 : 0]);
  }
  // Rounded outer edge lip
  glassProf.push([rGlass, zLip - 0.008, 0.6]);
  glassProf.push([rGlass + 0.006, zLip + 0.006, 1.0]);
  glassProf.push([rGlass, zLip + 0.022, 0.9]);
  // Outer dome surface from rim back to center (r=0)
  for (let i = domeSteps; i >= 0; i--) {
    const f = i / domeSteps;
    const r = f * (rGlass - 0.006);
    const z = zLip + 0.018 + bulgeOut * (1 - f * f);
    glassProf.push([r, z, i === domeSteps ? 0.8 : 0]);
  }
  bGlass.turned(glassProf, 40, { at: toZ(0, cy, 0) });
  parts.push(bGlass.take('clear', 'hatch-glass'));

  // =========================================================================
  // 3. SLIME PRESSING AGAINST THE GLASS FROM BEHIND
  // =========================================================================
  // Dramatic pressurized slime mass squished against the inner glass dome:
  // thick rounded lower/left lobes, pressed air-pocket dimples, dark empty headroom
  // upper-right, and a cleanly separated pressed slime splatter stuck to the upper-right glass.
  const slime = soft('slime', 'pressed-slime', (x, y, z) => {
    const dy = y - cy;
    const r = sqrt(x * x + dy * dy);
    const f = min(1, r / rGlass);
    // Inner glass dome curve, with subtle concave pressure-pocket dimples where air is trapped
    const p1 = max(0, 1 - ((x + 0.11) ** 2 + (dy + 0.03) ** 2) / 0.020);
    const p2 = max(0, 1 - ((x - 0.08) ** 2 + (dy + 0.15) ** 2) / 0.016);
    const p3 = max(0, 1 - ((x + 0.01) ** 2 + (dy - 0.06) ** 2) / 0.014);
    const pocket = (p1 * p1 * 0.026 + p2 * p2 * 0.022 + p3 * p3 * 0.018);
    const zGlassInner = zLip + (bulgeOut - wallT) * (1 - f * f) - 0.009 - pocket;

    const n = (noise(x * 7.0 + 1.3, y * 7.0 + 4.1, z * 7.0 + 2.2) - 0.5) * 0.030;

    // Main surging mass pressed heavy at bottom & left, with fat rounded upper-left crest
    const mainPool = ball(x, y, z, -0.05, cy - 0.15, 0.12, 0.270);
    const lobeL = ball(x, y, z, -0.19, cy - 0.01, 0.14, 0.195);
    const lobeR = ball(x, y, z, 0.15, cy - 0.14, 0.14, 0.180);
    const upperCrest = ball(x, y, z, -0.12, cy + 0.14, 0.14, 0.145);
    const upperCap = ball(x, y, z, -0.06, cy + 0.22, 0.145, 0.082);

    let d = melt(mainPool, lobeL, 0.085);
    d = melt(d, lobeR, 0.085);
    d = melt(d, upperCrest, 0.080);
    d = melt(d, upperCap, 0.065);

    // Cleanly separated pressed slime glob stuck to the upper-right glass in the dark headroom
    const splat = ball(x, y, z, 0.16, cy + 0.19, 0.145, 0.068);
    d = min(d, splat);
    d += n;

    // Smoothly press the slime flat against the inside of the clear dome
    const frontWall = z - zGlassInner;
    const kPress = 0.026;
    const hF = max(kPress - abs(d - frontWall), 0) / kPress;
    d = max(d, frontWall) + hF * hF * kPress * 0.25;

    // Keep strictly inside cylindrical chamber (r <= 0.342) and in front of chamber back
    d = max(d, r - 0.342);
    d = max(d, -0.012 - z);

    return d;
  }, [[-0.36, cy - 0.36, -0.02], [0.36, cy + 0.36, 0.25]], 0.050);
  parts.push(slime);

  // =========================================================================
  // 4. HEAVY HINGE (left side, x = -0.472, y = cy)
  // =========================================================================
  const hx = -0.472;
  const hz = 0.155;
  const bHingeV = new Board();
  for (const sy of [-1, 1]) {
    const ky = cy + sy * 0.135;
    bHingeV.box(hx + 0.045, ky, hz - 0.055, 0.12, 0.092, 0.13, { bevel: 0.014 });
    bHingeV.turned([
      [0.032, ky - 0.046],
      [0.058, ky - 0.046, 0.8],
      [0.062, ky - 0.036, 1.0],
      [0.062, ky + 0.036, 1.0],
      [0.058, ky + 0.046, 0.8],
      [0.032, ky + 0.046],
    ], 16, { at: at(hx, 0, hz) });
  }
  bHingeV.box(hx + 0.068, cy, hz + 0.025, 0.14, 0.145, 0.072, { bevel: 0.014 });
  bHingeV.turned([
    [0.032, cy - 0.078],
    [0.062, cy - 0.078, 0.8],
    [0.066, cy - 0.068, 1.0],
    [0.066, cy + 0.068, 1.0],
    [0.062, cy + 0.078, 0.8],
    [0.032, cy + 0.078],
  ], 16, { at: at(hx, 0, hz) });
  parts.push(bHingeV.take('violet', 'heavy-hinge'));

  const bPin = new Board();
  bPin.turned([
    [0, cy - 0.215],
    [0.042, cy - 0.215, 0.6],
    [0.046, cy - 0.200, 1.0],
    [0.046, cy - 0.184, 0.8],
    [0.034, cy - 0.182],
    [0.034, cy + 0.182],
    [0.046, cy + 0.184, 0.8],
    [0.046, cy + 0.200, 1.0],
    [0.042, cy + 0.215, 0.6],
    [0, cy + 0.215],
  ], 16, { at: at(hx, 0, hz) });
  parts.push(bPin.take('steel', 'hinge-pin'));

  // =========================================================================
  // 5. THREE CLAMPS (top +88 deg, lower-right -40 deg, bottom -95 deg)
  // =========================================================================
  const clampAngles = [(88 * PI) / 180, (-40 * PI) / 180, (-95 * PI) / 180];
  const bClampV = new Board();
  const bClampS = new Board();
  const bClampB = new Board();
  for (const ang of clampAngles) {
    const m = at(0, cy, 0, 0, 0, ang);
    // Violet outer frame lug
    bClampV.box(0.492, 0, 0.105, 0.105, 0.115, 0.125, { bevel: 0.014, at: m });
    // Steel dog-clamp bridge arm reaching inward over the door ring
    bClampS.box(0.432, 0, 0.218, 0.148, 0.068, 0.046, { bevel: 0.009, at: m });
    // Steel clamping foot pressing down onto door ring
    bClampS.box(0.392, 0, 0.205, 0.056, 0.072, 0.054, { bevel: 0.008, at: m });
    // Steel pivot stud + collar washer rising through clamp bridge
    bClampS.turned([
      [0.034, 0.240],
      [0.034, 0.254, 0.9],
      [0.024, 0.256, 0.8],
      [0.024, 0.270, 1.0],
      [0, 0.270],
    ], 12, { at: m.clone().multiply(at(0.488, 0, 0, PI / 2, 0, 0)) });
    // Chunky black rubberized T-handle cam knob
    bClampB.box(0.488, 0, 0.282, 0.038, 0.118, 0.036, { bevel: 0.009, at: m });
  }
  parts.push(bClampV.take('violet', 'clamp-lugs'));
  parts.push(bClampS.take('steel', 'clamp-jaws'));
  parts.push(bClampB.take('black', 'clamp-handles'));

  // =========================================================================
  // 6. FOUR FLANGE MOUNTING SCREWS (grouped in calm spaces on outer flange)
  // =========================================================================
  const screwAngles = [132, 46, -135, -67];
  for (const deg of screwAngles) {
    const a = (deg * PI) / 180;
    screw(parts, cos(a) * 0.492, cy + sin(a) * 0.492, 0.084, 0.034, PI / 2, 0, a);
  }

  // =========================================================================
  // 7. BIG LEVER PIVOT HOUSING, LATCH BOLT & WARNING LAMP (right side)
  // =========================================================================
  const lx = 0.448;
  const ly = cy + 0.085;
  const lz = 0.16;

  const bBoxV = new Board();
  // Heavy violet gearbox / pivot bracket bolted cleanly to right side of frame
  bBoxV.box(lx - 0.008, ly, 0.108, 0.158, 0.220, 0.180, { bevel: 0.018 });
  // Side boss around the lever axle
  bBoxV.turned([
    [0.038, 0],
    [0.076, 0],
    [0.076, 0.044, 0.8],
    [0.066, 0.056, 1.0],
    [0.038, 0.056],
  ], 16, { at: at(lx + 0.058, ly, lz, 0, 0, -PI / 2) });
  parts.push(bBoxV.take('violet', 'lever-housing'));

  // Steel latch bar bridging from gearbox onto door ring + horizontal lever axle + lamp bezel
  const bBoxS = new Board();
  // Mechanical steel latch bolt clearly overlapping and locking the hatch door ring
  bBoxS.box(lx - 0.095, ly + 0.046, 0.214, 0.118, 0.056, 0.046, { bevel: 0.008 });
  // Horizontal steel axle protruding to the right for the lever
  bBoxS.turned([
    [0, -0.02],
    [0.036, -0.02],
    [0.036, 0.125, 0.7],
    [0.028, 0.136, 1.0],
    [0, 0.136],
  ], 14, { at: at(lx + 0.052, ly, lz, 0, 0, -PI / 2) });
  // Steel bezel for the warning indicator lamp on front of gearbox
  bBoxS.turned([
    [0.026, 0.188],
    [0.044, 0.188],
    [0.044, 0.208, 0.8],
    [0.035, 0.216, 1.0],
    [0.026, 0.216],
  ], 14, { at: toZ(lx - 0.006, ly - 0.048, 0) });
  parts.push(bBoxS.take('steel', 'lever-axle-and-latch'));

  // Glowing amber indicator dome lamp
  const bLamp = new Board();
  bLamp.turned([
    [0, 0.204],
    [0.029, 0.204],
    [0.028, 0.222, 0.6],
    [0.019, 0.234, 0.9],
    [0, 0.239],
  ], 14, { at: toZ(lx - 0.006, ly - 0.048, 0) });
  parts.push(bLamp.take('amber', 'warning-lamp'));

  // =========================================================================
  // 8. MOVING BIG LEVER (swings down around x-axis at [lx + 0.102, ly, lz])
  // =========================================================================
  const leverParts = [];
  const leverPivot = [lx + 0.102, ly, lz];

  const bLevS = new Board();
  // Heavy steel hub collar turning on the horizontal axle
  bLevS.turned([
    [0.035, -0.038],
    [0.064, -0.038, 0.8],
    [0.068, -0.028, 1.0],
    [0.068, 0.028, 1.0],
    [0.064, 0.038, 0.8],
    [0.035, 0.038],
  ], 16, { at: at(0, 0, 0, 0, 0, -PI / 2) });
  // Reinforced steel collar where arm leaves hub
  bLevS.box(0, 0.085, 0.015, 0.064, 0.095, 0.068, { bevel: 0.010 });
  // Chunky bent steel lever arm (r = 0.030) going up and forward
  bLevS.hose([
    [0, 0.04, 0.0],
    [0, 0.23, 0.055],
    [0, 0.43, 0.155],
    [0, 0.50, 0.21],
  ], 0.030, 12);
  leverParts.push(bLevS.take('steel', 'lever-arm'));

  // Heavy ribbed black rubber T-grip handle at top of lever
  const bGrip = new Board();
  bGrip.turned([
    [0, -0.098],
    [0.042, -0.098, 0.7],
    [0.052, -0.082, 1.0],
    [0.047, -0.036, 0.5],
    [0.054, 0.0, 0.8],
    [0.047, 0.036, 0.5],
    [0.052, 0.082, 1.0],
    [0.042, 0.098, 0.7],
    [0, 0.098],
  ], 16, { at: at(-0.04, 0.50, 0.21, 0, 0, -PI / 2) });
  leverParts.push(bGrip.take('black', 'lever-grip'));

  // Bold violet end caps on the T-grip handle
  const bCap = new Board();
  for (const sx of [-1, 1]) {
    bCap.turned([
      [0, 0.095],
      [0.046, 0.095, 0.8],
      [0.048, 0.112, 1.0],
      [0.034, 0.126, 0.8],
      [0, 0.128],
    ], 12, { at: at(-0.04, 0.50, 0.21, 0, 0, sx > 0 ? -PI / 2 : PI / 2) });
  }
  leverParts.push(bCap.take('violet', 'lever-grip-caps'));

  return {
    parts,
    moving: [{ name: 'lever', at: leverPivot, parts: leverParts }],
    // Big lever swings down smoothly with a heavy mechanical hold and return
    tick(t, nodes) {
      const cycle = 3.6;
      const p = (t % cycle + cycle) % cycle;
      let a = 0;
      if (p < 0.75) {
        const u = p / 0.75;
        a = u * u * (3 - 2 * u);
      } else if (p < 1.9) {
        a = 1;
      } else if (p < 2.8) {
        const u = (p - 1.9) / 0.9;
        a = 1 - u * u * (3 - 2 * u);
      }
      nodes.lever.rotation.x = a * 1.55;
    },
  };
}
