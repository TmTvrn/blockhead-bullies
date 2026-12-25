// A violet hand wheel on a stub of pipe, seen nearly from the front.
// Reference: studies/goo-room/reference/valve.jpg and studies/goo-room/reference/picture.jpg.
export const info = { id: 'valve', size: [1.6, 1.3, 1.1], triangles: 9000 };

const { cos, sin, PI, max, min, pow, exp } = Math;

// Helper to add a beveled hex nut (axis along z) onto a Board
function addHexNut(b, z0, z1, rOuter, rHole, bevel, atMat) {
  const hex = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + PI / 6;
    hex.push([cos(a) * rOuter, sin(a) * rOuter]);
  }
  const hole = rHole > 0 ? [] : null;
  if (hole) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2;
      hole.push([cos(a) * rHole, sin(a) * rHole]);
    }
  }
  b.plate(hex, z0, z1, { bevel, at: atMat }, hole ? [hole] : undefined);
}

export function make({ T, Board, at, screw, skin, soft, ball, rod, melt, noise }) {
  const parts = [];
  const wheel = [];
  const toZ = at(0, 0, 0, PI / 2, 0, 0); // turns y-axis lathe to +z

  // =========================================================================
  // 1. MOVING WHEEL (centered at origin, facing +z, turns around z-axis)
  // =========================================================================

  // 1a. Fat violet rim: smooth plump oval section with 12 shallow finger dents on the outside
  const R = 0.472;       // centerline radius (outer dia ~1.15 m)
  const rxBase = 0.104;  // radial half-thickness
  const rzBase = 0.120;  // axial half-thickness (plump oval matching reference)
  const dentCount = 12;
  const nuRim = 72;      // 72 steps around the ring (6 steps per dent, completely smooth from front)
  const nvRim = 18;
  const rim = skin('violet', 'wheel-rim', (u, v) => {
    const theta = u * PI * 2;
    // Positive phi makes cross(du, dv) point OUTWARD
    const phi = v * PI * 2;
    const cPhi = cos(phi);
    const sPhi = sin(phi);
    // Shallow ergonomic finger dents on the outer perimeter (cPhi > 0)
    const outerMask = pow(max(0, cPhi), 2.0);
    const dent = -0.0055 * outerMask * (0.5 - 0.5 * cos(theta * dentCount));
    const rLocal = R + cPhi * rxBase + dent;
    const zLocal = sPhi * rzBase;
    return [cos(theta) * rLocal, sin(theta) * rLocal, zLocal];
  }, nuRim, nvRim, true);
  // Subtle worn-edge highlight along the front & outer shoulder of the rim
  const rimPosCount = rim.geometry.attributes.position.count;
  const rimEdge = new Float32Array(rimPosCount);
  for (let j = 0; j <= nvRim; j++) {
    const phi = (j / nvRim) * PI * 2;
    const w = max(0, sin(phi) * 0.65 + cos(phi) * 0.45) * 0.52;
    for (let i = 0; i <= nuRim; i++) rimEdge[j * (nuRim + 1) + i] = w;
  }
  rim.geometry.setAttribute('edge', new T.Float32BufferAttribute(rimEdge, 1));
  wheel.push(rim);

  // 1b. Four chunky spokes that swell smoothly with fillets into hub and rim
  const spokeCount = 4;
  const rStart = 0.105;
  const rEnd = 0.405;
  for (let s = 0; s < spokeCount; s++) {
    const ang = (s / spokeCount) * PI * 2 + PI / 4;
    const ca = cos(ang), sa = sin(ang);
    const px = -sa, py = ca;
    const spoke = skin('violet', `spoke-${s}`, (u, v) => {
      const phi = u * PI * 2;
      const r = rStart + (rEnd - rStart) * v;
      // Smooth generous fillets right where the spoke meets the hub and inner rim wall
      const hubFillet = 0.048 * exp(-v * 4.8);
      const rimFillet = 0.048 * exp(-(1 - v) * 4.6);
      const baseR = 0.045 - 0.003 * v;
      const radXY = baseR + hubFillet + rimFillet;
      const radZ = (baseR * 1.12) + hubFillet * 0.85 + rimFillet * 1.0;
      const zCenter = 0.012 * (1 - v);
      const offP = cos(phi) * radXY;
      const offZ = sin(phi) * radZ;
      return [
        ca * r + px * offP,
        sa * r + py * offP,
        zCenter + offZ,
      ];
    }, 12, 10, true);
    wheel.push(spoke);
  }

  // 1c. Plump rounded violet hub boss
  const bWheel = new Board();
  bWheel.turned([
    [0.052, -0.125],
    [0.110, -0.125, 0.7],
    [0.116, -0.042],
    [0.154, -0.012, 0.4],
    [0.158, 0.046, 0.7],
    [0.138, 0.095, 1.0],
    [0.106, 0.112, 0.8],
    [0.086, 0.108, 0.5],
    [0.084, 0.080],
    [0.052, 0.080],
  ], 28, { at: toZ });
  wheel.push(bWheel.take('violet', 'wheel-hub'));

  // 1d. Steel washer + steel retaining hex nut on hub front
  const bHubSteel = new Board();
  bHubSteel.turned([
    [0.046, 0.080],
    [0.082, 0.080],
    [0.082, 0.094, 0.8],
    [0.075, 0.098, 1.0],
    [0.046, 0.098],
  ], 16, { at: toZ });
  addHexNut(bHubSteel, 0.096, 0.140, 0.072, 0.044, 0.008);
  wheel.push(bHubSteel.take('steel', 'hub-nut'));

  // =========================================================================
  // 2. STATIONARY ASSEMBLY (axle, gland + hex nut, bonnet, flange + 6 screws, pipe stub)
  // =========================================================================

  // 2a. Visible steel axle + gland hex nut + steel packing collar
  const bAxle = new Board();
  bAxle.turned([
    [0, -0.32],
    [0.045, -0.32],
    [0.045, 0.158, 0.6],
    [0.036, 0.168, 1.0],
    [0, 0.168],
  ], 16, { at: toZ });
  // Chunky steel packing gland hex nut behind the wheel
  addHexNut(bAxle, -0.30, -0.20, 0.148, 0.068, 0.012);
  // Steel gland collar sleeve
  bAxle.turned([
    [0.068, -0.202],
    [0.106, -0.202],
    [0.106, -0.170, 0.7],
    [0.096, -0.160, 1.0],
    [0.068, -0.160],
  ], 16, { at: toZ });
  parts.push(bAxle.take('steel', 'axle-and-gland-nut'));

  // 2b. Black rubber seal lip around axle at gland entry
  const bSeal = new Board();
  bSeal.turned([
    [0.045, -0.162],
    [0.072, -0.162],
    [0.072, -0.146, 0.7],
    [0.062, -0.138, 0.9],
    [0.045, -0.138],
  ], 16, { at: toZ });
  parts.push(bSeal.take('black', 'gland-seal'));

  // 2c. Bulbous violet bonnet, round flange, and hollow pipe stub going back (-z)
  const bBody = new Board();
  bBody.turned([
    // Hollow inner bore from z = -0.63 back to rounded pipe lip at z = -0.86
    [0.145, -0.63],
    [0.145, -0.848, 0.6],
    [0.158, -0.860, 1.0],
    [0.200, -0.860, 1.0],
    [0.212, -0.844, 0.7],
    // Outer pipe stub forward to flange back
    [0.212, -0.605],
    // Round flange with crisp beveled rims
    [0.348, -0.605, 0.8],
    [0.360, -0.590, 1.0],
    [0.360, -0.505, 1.0],
    [0.348, -0.490, 0.9],
    // Step into rounded violet bonnet (matching the rounded collar behind the wheel in reference)
    [0.236, -0.490, 0.4],
    [0.228, -0.390, 0.7],
    [0.190, -0.332, 1.0],
    [0.148, -0.298, 0.8],
    [0.068, -0.298],
  ], 40, { at: toZ });
  parts.push(bBody.take('violet', 'bonnet-flange-pipe'));

  // Dark interior cap inside the hollow pipe bore
  const bDark = new Board();
  bDark.turned([
    [0, -0.65],
    [0.146, -0.65],
    [0.146, -0.63],
    [0, -0.63],
  ], 16, { at: toZ });
  parts.push(bDark.take('dark', 'pipe-bore'));

  // 2d. Six screws around the front face of the round flange (z = -0.490, facing +z)
  const screwR = 0.292;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + PI / 6;
    screw(parts, cos(a) * screwR, sin(a) * screwR, -0.490, 0.038, PI / 2, 0, a);
  }

  // =========================================================================
  // 3. ONE OLD SLIME DRIP HANGING FROM THE FLANGE
  // =========================================================================
  // Clings snugly around the bottom rim of the round flange (r = 0.36, z = -0.548),
  // thick clinging fillet at top, unbroken stretched neck in middle, heavy teardrop at bottom.
  const drip = soft('slime', 'flange-drip', (x, y, z) => {
    const n = (noise(x * 11 + 2.7, y * 11 + 1.3, z * 11 + 4.9) - 0.5) * 0.011;
    // Clinging fillet hugging the bottom rim of the flange
    const cling1 = ball(x, y, z, 0.052, -0.340, -0.548, 0.084);
    const cling2 = ball(x, y, z, -0.022, -0.348, -0.562, 0.064);
    const cling3 = ball(x, y, z, 0.122, -0.326, -0.534, 0.056);
    let d = melt(cling1, cling2, 0.05);
    d = melt(d, cling3, 0.045);

    // Upper taper from pool into unbroken stretched neck (min r = 0.023 > cell*0.8)
    const upperNeck = rod(x, y, z, [0.052, -0.365, -0.548], [0.062, -0.488, -0.544], 0.048, 0.023);
    d = melt(d, upperNeck, 0.044);

    // Lower stretched neck expanding smoothly into the heavy drop
    const lowerNeck = rod(x, y, z, [0.062, -0.480, -0.544], [0.058, -0.578, -0.548], 0.023, 0.028);
    d = melt(d, lowerNeck, 0.028);

    // Heavy bulbous drop at the end
    const dropHead = ball(x, y, z, 0.057, -0.608, -0.548, 0.050);
    d = melt(d, dropHead, 0.032);
    const dropTip = ball(x, y, z, 0.056, -0.642, -0.548, 0.028);
    d = melt(d, dropTip, 0.022);

    return d + n;
  }, [[-0.09, -0.68, -0.64], [0.19, -0.25, -0.45]], 0.028);
  parts.push(drip);

  return {
    parts,
    moving: [{ name: 'wheel', at: [0, 0, 0], parts: wheel }],
    // Slow turn with small rests (exact function of time t in seconds)
    tick(t, nodes) {
      const cycle = 4.0;
      const p = (t % cycle + cycle) % cycle;
      const whole = Math.floor(t / cycle);
      const u = min(1, p / 2.6);
      const ease = u * u * (3 - 2 * u);
      nodes.wheel.rotation.z = -(whole + ease) * (PI * 0.5);
    },
  };
}
