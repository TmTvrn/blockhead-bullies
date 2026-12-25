// A low toy-craftsman bumper the player bounces off: a plump turned `rose` wood mushroom cap
// with a chunky `gold` rim and flush radial side bolts on a fat `spring` steel coil seated in a
// stepped `brass` cup. Squeezes down and springs back with a damped bounce once every 3 seconds.
// Origin (0, 0, 0) is the middle of the brass seat foot on the ground.
export const info = { id: 'coil-bumper', size: [0.9, 0.7, 0.9], triangles: 12000 };

export function make({ Board, at, T, skin }) {
  const staticParts = [];
  const coilParts = [];
  const capParts = [];

  const COIL_Y0 = 0.075; // floor of the inner brass spring seat
  const COIL_H = 0.295;  // rest height of the coil from seat to upper cap cup
  const CAP_Y0 = COIL_Y0 + COIL_H; // 0.37 m

  // Helper: orient a +Y lathe/box part at `pos` pointing along `dir`
  const alignY = (pos, dir) => {
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize());
    return new T.Matrix4().compose(new T.Vector3(...pos), q, new T.Vector3(1, 1, 1));
  };

  // 1. Stationary stepped cast-brass seat on the ground (y = 0 .. 0.145), hugging the fat coil
  const bBrass = new Board();
  const bDark = new Board();
  const bBlack = new Board();
  const bSteel = new Board();

  bBrass.turned([
    [0, 0.0],
    [0.335, 0.0],
    [0.335, 0.022, 0.8],
    [0.318, 0.036, 1],
    [0.278, 0.040, 0.5],
    [0.278, 0.125, 0.8],
    [0.264, 0.142, 1],
    [0.236, 0.142, 1],
    [0.228, 0.126, 0.6],
    [0.228, COIL_Y0, 0.4],
    [0, COIL_Y0],
  ], 48);

  // Dark recess ring inside the brass spring seat
  bDark.turned([
    [0.07, COIL_Y0 - 0.002],
    [0.227, COIL_Y0 - 0.002],
    [0.227, COIL_Y0 + 0.006],
    [0.07, COIL_Y0 + 0.006],
  ], 28);

  // Central rubber bump-stop post inside the spring
  bBlack.turned([
    [0, COIL_Y0],
    [0.070, COIL_Y0],
    [0.066, COIL_Y0 + 0.095, 0.8],
    [0.052, COIL_Y0 + 0.115, 1],
    [0, COIL_Y0 + 0.120],
  ], 24);

  // 4 slotted steel mounting bolts around the brass seat's base flange
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const br = 0.304;
    const bx = Math.sin(a) * br, bz = Math.cos(a) * br;
    bSteel.turned([
      [0, 0.034],
      [0.024, 0.034],
      [0.024, 0.046, 1],
      [0.016, 0.053, 0.7],
      [0, 0.053],
    ], 16, { at: at(bx, 0, bz, 0, 0, 0) });
    bDark.box(0, 0.053, 0, 0.028, 0.004, 0.005, { bevel: 0.001, at: at(bx, 0, bz, 0, a + 0.5, 0) });
  }

  staticParts.push(bBrass.take('brass', 'brass-seat'));
  staticParts.push(bDark.take('dark', 'seat-recess'));
  staticParts.push(bBlack.take('black', 'bump-stop'));
  staticParts.push(bSteel.take('steel', 'seat-bolts'));

  // 2. Chunky fat `spring` steel coil (3.0 smooth horizontal-look turns, exact parametric tube
  // via skin() so there is zero twist or kink — matches spring-slab.jpg!).
  const R_COIL = 0.184;
  const R_WIRE = 0.035;
  const TURNS = 3.0;
  const coilCenter = (v) => {
    const ang = v * TURNS * Math.PI * 2;
    const smooth = v - (Math.sin(v * Math.PI * 2) / (Math.PI * 2)) * 0.25;
    const y = R_WIRE + smooth * (COIL_H - 2 * R_WIRE);
    return [Math.cos(ang) * R_COIL, y, Math.sin(ang) * R_COIL, ang];
  };
  coilParts.push(skin('spring', 'steel-coil', (u, v) => {
    const [cx, cy, cz, ang] = coilCenter(v);
    const e = 1e-3;
    const p0 = coilCenter(Math.max(0, v - e));
    const p1 = coilCenter(Math.min(1, v + e));
    // Unit tangent along helix
    let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2];
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;
    // Outward radial normal N in XZ plane
    const nx = Math.cos(ang), ny = 0, nz = Math.sin(ang);
    // Binormal B = N x T (points roughly +y)
    let bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
    const bl = Math.hypot(bx, by, bz) || 1;
    bx /= bl; by /= bl; bz /= bl;
    // Closed circular cross-section (outward-facing winding: phi = -2*PI*u)
    const phi = -u * Math.PI * 2;
    const cp = Math.cos(phi), sp = Math.sin(phi);
    return [
      cx + R_WIRE * (cp * nx + sp * bx),
      cy + R_WIRE * (cp * ny + sp * by),
      cz + R_WIRE * (cp * nz + sp * bz),
    ];
  }, 18, 96, true));

  // 3. Plump mushroom cap of `rose` wood with chunky `gold` rim, 6 flush radial side bolts,
  // central brass stud, raw `trunk` wood underside, and upper `brass` spring retainer cup.
  const bRose = new Board();
  const bGold = new Board();
  const bTrunk = new Board();
  const bCapBrass = new Board();
  const bCapSteel = new Board();
  const bCapDark = new Board();

  // Upper brass spring retainer cup (monotonic bottom-to-top profile)
  bCapBrass.turned([
    [0.232, -0.042],
    [0.258, -0.042, 1],
    [0.268, -0.025, 1],
    [0.268, 0.028, 0.7],
    [0, 0.028],
    [0, -0.004],
    [0.228, -0.004, 0.5],
    [0.232, -0.042],
  ], 44);

  // Turned raw `trunk` wood underside bevel bridging the brass cup out to the gold rim
  bTrunk.turned([
    [0.25, 0.016],
    [0.368, 0.028, 0.6],
    [0.388, 0.056, 0.8],
    [0.25, 0.056],
  ], 40);

  // Chunky `gold` painted wooden bumper rim wrapping the perimeter (r = 0.348..0.422 -> <= 0.89 m with bolts)
  bGold.turned([
    [0.348, 0.032],
    [0.402, 0.042, 0.7],
    [0.422, 0.068, 1],
    [0.422, 0.128, 1],
    [0.406, 0.156, 1],
    [0.370, 0.168, 0.9],
    [0.344, 0.158, 0.6],
    [0.344, 0.032],
  ], 48);

  // Crisp narrow recessed shadow groove where the rose dome seats inside the gold rim
  bCapDark.turned([
    [0.344, 0.156],
    [0.368, 0.156],
    [0.368, 0.168],
    [0.344, 0.168],
  ], 44);

  // Plump turned `rose` wood mushroom dome (generous dome curvature up to local y = 0.310)
  bRose.turned([
    [0, 0.055],
    [0.348, 0.055],
    [0.348, 0.162, 0.6],
    [0.364, 0.176, 0.9],
    [0.344, 0.222, 0.7],
    [0.294, 0.262, 0.5],
    [0.236, 0.288, 0.4],
    [0.226, 0.285, 0.8], // subtle craftsman turned groove
    [0.216, 0.292, 0.4],
    [0.142, 0.307, 0.3],
    [0.080, 0.311, 0.5],
    [0, 0.311],
  ], 48);

  // Sunken domed `brass` center stud on top of the mushroom cap (local y = 0.304 .. 0.329)
  bCapBrass.turned([
    [0, 0.304],
    [0.086, 0.304, 0.7],
    [0.086, 0.315, 1],
    [0.070, 0.323, 0.9],
    [0.042, 0.328, 0.5],
    [0, 0.330],
  ], 32);

  // 6 flush radial slotted `steel` bolts with tiny brass washers around the chunky `gold` rim
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const dir = new T.Vector3(Math.sin(a), 0, Math.cos(a));
    const rRim = 0.421;
    const mBolt = alignY([dir.x * rRim, 0.098, dir.z * rRim], dir);
    bCapBrass.turned([
      [0, -0.004],
      [0.032, -0.004],
      [0.032, 0.005, 0.9],
      [0.025, 0.008, 1],
      [0, 0.008],
    ], 16, { at: mBolt });
    bCapSteel.turned([
      [0, 0.004],
      [0.024, 0.004],
      [0.024, 0.013, 1],
      [0.016, 0.020, 0.7],
      [0, 0.021],
    ], 16, { at: mBolt });
    const mSlot = mBolt.clone().multiply(new T.Matrix4().makeRotationY(i * 0.95 + 0.4));
    bCapDark.box(0, 0.021, 0, 0.032, 0.004, 0.006, { bevel: 0.001, at: mSlot });
  }

  capParts.push(bRose.take('rose', 'mushroom-cap'));
  capParts.push(bGold.take('gold', 'gold-rim'));
  capParts.push(bTrunk.take('trunk', 'cap-underside'));
  capParts.push(bCapBrass.take('brass', 'cap-brass'));
  capParts.push(bCapSteel.take('steel', 'rim-bolts'));
  capParts.push(bCapDark.take('dark', 'rim-grooves'));

  return {
    parts: staticParts,
    moving: [
      { name: 'coil', at: [0, COIL_Y0, 0], parts: coilParts },
      { name: 'cap', at: [0, CAP_Y0, 0], parts: capParts },
    ],
    // Squeezes down and springs back with a juicy damped bounce once every 3 seconds
    tick(t, nodes) {
      const u = ((t % 3) + 3) % 3;
      let s = 1.0;
      if (u < 0.26) {
        const k = u / 0.26;
        s = 1.0 - 0.44 * Math.sin(k * Math.PI * 0.5);
      } else if (u < 1.65) {
        const dt = u - 0.26;
        s = 1.0 - 0.44 * Math.exp(-4.6 * dt) * Math.cos(14.0 * dt);
      }
      nodes.coil.scale.y = s;
      nodes.cap.position.y = COIL_Y0 + COIL_H * s;
    },
  };
}
