// Stout violet column carrying GPT 5's broken-dome: stepped foot, two rings with screws,
// round clear inspection window packed with porous orange foam, and a 1.36 m inner-diameter cup at top.
// Origin: (0, 0, 0) = middle of the foot on the floor (y = 0).
export const info = { id: 'dome-stand', size: [1.4, 2.75, 1.4], triangles: 9000 };

export function make({ Board, at, noise }) {
  const parts = [];

  // Compact cross-head screw helper (14-sided head + crisp cross slot) to stay cleanly under 9,000 tris
  const steelB = new Board();
  const slotB = new Board();
  function addScrew(x, y, z, r = 0.052, rx = 0, ry = 0, rz = 0) {
    const m = at(x, y, z, rx, ry, rz);
    const h = r * 0.44;
    steelB.turned(
      [
        [0, 0],
        [r, 0],
        [r, h * 0.48, 1],
        [r * 0.72, h * 0.9, 0.5],
        [0, h],
      ],
      14,
      { at: m }
    );
    for (const a of [0, Math.PI / 2]) {
      slotB.box(0, h + 0.0012, 0, r * 0.82, 0.004, r * 0.2, {
        bevel: 0.0005,
        at: m.clone().multiply(at(0, 0, 0, 0, a, 0)),
      });
    }
  }

  const rCol = 0.44; // stout cylindrical column shaft radius (diameter 0.88 m)

  // 1. BLACK RUBBER FLOOR GASKET (y = 0 to 0.026)
  {
    const b = new Board();
    b.turned(
      [
        [0.45, 0.0],
        [0.69, 0.0, 0.6],
        [0.69, 0.026, 0.8],
        [0.45, 0.026],
      ],
      36
    );
    parts.push(b.take('black', 'floor-gasket'));
  }

  // 2. STEPPED VIOLET FOOT + SMOOTH STOUT COLUMN + FLARED TOP CUP (inner diameter 1.36 m -> rIn = 0.68 m)
  {
    const b = new Board();
    const prof = [
      // Stepped foot base resting on floor gasket
      [0, 0.024],
      [0.68, 0.024, 0.6],
      [0.70, 0.052, 1.0],
      [0.70, 0.135, 1.0],
      [0.67, 0.165, 0.9],
      [0.59, 0.18, 0.6],
      [0.59, 0.29, 0.9],
      [0.56, 0.33, 1.0],
      [0.48, 0.36, 0.6],
      // Continuous smooth stout column shaft all the way from foot to bell
      [rCol, 0.41, 0.3],
      [rCol, 2.24, 0.3],
      // Sculpted bell flaring out to the top cup (rIn = 0.68 m -> 1.36 m diameter cup, rOut = 0.75 m)
      [0.49, 2.31, 0.4],
      [0.60, 2.41, 0.6],
      [0.72, 2.50, 0.9],
      [0.75, 2.54, 1.0],
      [0.75, 2.61, 0.9],
      [0.735, 2.63, 0.6],
      [0.75, 2.655, 1.0],
      [0.75, 2.715, 1.0],
      [0.735, 2.745, 1.0],
      [0.70, 2.752, 1.0],
      [0.68, 2.73, 0.9],
      // Inner cup wall & smooth flat floor seat at y = 2.56 m for broken-dome's foot
      [0.68, 2.56, 0.4],
      [0.64, 2.54, 0.2],
      [0, 2.54],
    ];
    b.turned(prof, 40);

    // 4 sleek cast stiffening ribs nestled cleanly UNDER the flared top cup bell (never poking into cup floor!)
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const rx = Math.sin(ang) * 0.49;
      const rz = Math.cos(ang) * 0.49;
      b.box(0, 0, 0, 0.10, 0.25, 0.16, {
        bevel: 0.022,
        at: at(rx, 2.33, rz, 0, ang, 0).multiply(at(0, 0, 0, 0.60, 0, 0)),
      });
    }

    // 4 low beveled foot lugs bridging the stepped base
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const rx = Math.sin(ang) * 0.60;
      const rz = Math.cos(ang) * 0.60;
      b.box(0, 0, 0, 0.12, 0.18, 0.14, {
        bevel: 0.02,
        at: at(rx, 0.22, rz, 0, ang, 0),
      });
      // Steel mounting bolt on top of each floor-flange section between lugs
      const ba = ang + Math.PI / 4;
      steelB.turned(
        [
          [0, 0],
          [0.036, 0],
          [0.036, 0.015, 1],
          [0.024, 0.024, 0.6],
          [0, 0.026],
        ],
        12,
        { at: at(Math.sin(ba) * 0.635, 0.165, Math.cos(ba) * 0.635) }
      );
    }

    parts.push(b.take('violet', 'column-and-cup'));

    // Black rubber seating gasket inside the top cup rim
    const bg = new Board();
    bg.turned(
      [
        [0.60, 2.54],
        [0.678, 2.54, 0.5],
        [0.678, 2.58, 0.7],
        [0.60, 2.58],
      ],
      36
    );
    parts.push(bg.take('black', 'cup-gasket'));
  }

  // 3. TWO HEAVY VIOLET RINGS WITH SCREWS (lower ring at y = 0.84, upper ring at y = 1.90)
  {
    const b = new Board();
    const rRing = 0.525;
    for (const yMid of [0.84, 1.90]) {
      b.turned(
        [
          [rCol - 0.01, yMid - 0.10],
          [rRing - 0.022, yMid - 0.10, 0.8],
          [rRing, yMid - 0.075, 1.0],
          [rRing, yMid + 0.075, 1.0],
          [rRing - 0.022, yMid + 0.10, 0.9],
          [rCol - 0.01, yMid + 0.10],
        ],
        40
      );
      // 5 steel cross-head screws evenly spaced around each ring
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 + Math.PI / 5;
        const dx = Math.sin(ang);
        const dz = Math.cos(ang);
        addScrew(dx * rRing, yMid, dz * rRing, 0.052, Math.PI / 2, 0, -ang);
      }
    }
    parts.push(b.take('violet', 'collar-rings'));
  }

  // 4. ROUND CLEAR INSPECTION WINDOW (PORTHOLE) WITH ORANGE FOAM BEHIND IT (front +z, y = 1.37)
  {
    const yWin = 1.37;
    const portAt = at(0, yWin, 0, Math.PI / 2, 0, 0);

    // Chunky turned violet porthole housing & rolled bezel ring (100% open center, rIn = 0.255 m!)
    // Cleanly embedded into the column wall with smooth transition (no bright seam sliver).
    const bv = new Board();
    const rIn = 0.255;
    const rOut = 0.345;
    bv.turned(
      [
        [rIn, 0.42, 0],
        [rOut + 0.01, 0.22, 0.1],
        [rOut + 0.01, 0.49, 0.4],
        [rOut + 0.04, 0.52, 0.9],
        [rOut + 0.04, 0.585, 1.0],
        [rOut + 0.01, 0.618, 1.0],
        [rIn + 0.03, 0.622, 0.9],
        [rIn, 0.59, 0.6],
        [rIn, 0.42, 0],
      ],
      36,
      { at: portAt }
    );
    parts.push(bv.take('violet', 'window-bezel'));

    // Black rubber collar seal tucked cleanly behind the porthole rim
    const bs = new Board();
    bs.turned(
      [
        [rOut, 0.46],
        [rOut + 0.025, 0.46, 0.5],
        [rOut + 0.025, 0.505, 0.5],
        [rOut, 0.505],
      ],
      32,
      { at: portAt }
    );
    parts.push(bs.take('black', 'window-gasket'));

    // 4 steel bezel rivets around the porthole rim
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const rr = (rIn + rOut) * 0.5 + 0.015;
      steelB.turned(
        [
          [0, 0],
          [0.028, 0],
          [0.028, 0.012, 1],
          [0.018, 0.02, 0.6],
          [0, 0.022],
        ],
        12,
        { at: at(Math.cos(a) * rr, yWin + Math.sin(a) * rr, 0.618, Math.PI / 2, 0, 0) }
      );
    }

    // Dark circular chamber backing sitting cleanly outside the r=0.44 column wall
    const bd = new Board();
    bd.turned(
      [
        [0, 0.442],
        [rIn - 0.002, 0.442],
        [rIn - 0.002, 0.452],
        [0, 0.452],
      ],
      28,
      { at: portAt }
    );
    parts.push(bd.take('dark', 'window-backing'));

    // Plump, round, porous ORANGE FOAM bubbles packed tightly inside the porthole chamber (strictly behind glass!)
    const bf = new Board();
    const foamBlobs = [
      [-0.08, -0.06, 0.485, 0.148, 0.06],
      [0.09, -0.07, 0.49, 0.142, 0.06],
      [0.0, 0.08, 0.496, 0.152, 0.06],
      [-0.125, 0.105, 0.482, 0.118, 0.052],
      [0.125, 0.105, 0.482, 0.118, 0.052],
      [0.0, -0.155, 0.482, 0.125, 0.052],
    ];
    for (const [fx, fy, fz, rXY, rZ] of foamBlobs) {
      const prof = [];
      const steps = 6;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI;
        const r = Math.sin(a) * rXY;
        const y = -Math.cos(a) * rZ;
        const jitter = 1 + (noise(fx * 11 + i, fy * 11, fz * 11) - 0.5) * 0.08;
        prof.push([r * jitter, y, i === 3 ? 0.5 : 0.15]);
      }
      bf.turned(prof, 14, { at: at(fx, yWin + fy, fz, Math.PI / 2, 0, 0) });
    }
    parts.push(bf.take('foam', 'window-foam'));

    // Thick, gently domed CLEAR PLASTIC inspection lens seated cleanly in the porthole
    const bc = new Board();
    const rGlass = rIn + 0.004;
    bc.turned(
      [
        [0, 0.576, 0],
        [rGlass * 0.45, 0.572, 0],
        [rGlass * 0.82, 0.564, 0.2],
        [rGlass, 0.556, 0.8],
        [rGlass, 0.574, 0.9],
        [rGlass * 0.82, 0.584, 0.4],
        [rGlass * 0.45, 0.594, 0.1],
        [0, 0.598, 0],
      ],
      32,
      { at: portAt }
    );
    parts.push(bc.take('clear', 'inspection-window'));
  }

  parts.push(steelB.take('steel', 'screws'));
  parts.push(slotB.take('dark', 'screw-slots'));

  return { parts };
}
