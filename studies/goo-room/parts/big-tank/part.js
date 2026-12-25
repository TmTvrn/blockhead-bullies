// Big clear slime tank hanging at top left, with heavy violet outlet pointing down and forward (+z).
// Origin: (0, 0, 0) = middle of the open oval (1.2 m wide x 0.9 m high) pipe outlet mouth.
export const info = { id: 'big-tank', size: [3.8, 5.2, 3.8], triangles: 18000 };

// Helper: rounded rectangle outline in XY (counterclockwise)
function roundedRect(x0, y0, x1, y1, r, segs = 5) {
  const pts = [];
  const corners = [
    [x1 - r, y0 + r, -Math.PI / 2, 0],
    [x1 - r, y1 - r, 0, Math.PI / 2],
    [x0 + r, y1 - r, Math.PI / 2, Math.PI],
    [x0 + r, y0 + r, Math.PI, Math.PI * 1.5],
  ];
  for (const [cx, cy, a0, a1] of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = a0 + (a1 - a0) * (i / segs);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  }
  return pts;
}

// Helper: ellipse outline in XY (counterclockwise)
function oval(rx, ry, n = 48) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([Math.cos(a) * rx, Math.sin(a) * ry]);
  }
  return pts;
}

export function make({ T, Board, at, screw, skin, noise }) {
  const parts = [];

  // Tank cylinder center relative to the outlet mouth at (0, 0, 0).
  // Kept behind z = -0.36 (cz + R = -1.70 + 1.34 = -0.36) so the clear wall and slime NEVER poke into the open oval pipe mouth.
  const cx = -0.24;
  const cz = -1.70;
  const R = 1.34;        // outer radius of clear tank (diameter 2.68 m)
  const wall = 0.06;     // 6 cm thick clear plastic wall
  const Rin = R - wall;  // 1.28 m inner radius
  const yBot = -0.56;    // lowest point of outer clear dished bottom
  const yCyl = 0.30;     // where dished bottom transitions to vertical wall
  const yTop = 4.36;     // top of clear rounded lip (total height ~5.06 m <= 5.2 m)

  const tankAt = at(cx, 0, cz);

  // 1. CLEAR TANK WALL (rounded dished bottom, 6 cm thick wall, rounded top lip, visible inside & outside)
  {
    const b = new Board();
    const prof = [];
    const dishSteps = 10;
    for (let i = 0; i <= dishSteps; i++) {
      const a = (i / dishSteps) * (Math.PI / 2);
      const r = Math.sin(a) * R;
      const y = yCyl - Math.cos(a) * (yCyl - yBot);
      prof.push([r, y, i === dishSteps ? 0.35 : 0]);
    }
    // Outer vertical wall with two subtle molded circumferential stiffening bands
    prof.push([R, 1.56, 0.2]);
    prof.push([R + 0.022, 1.59, 0.9]);
    prof.push([R + 0.022, 1.67, 0.9]);
    prof.push([R, 1.70, 0.2]);

    prof.push([R, 3.04, 0.2]);
    prof.push([R + 0.022, 3.07, 0.9]);
    prof.push([R + 0.022, 3.15, 0.9]);
    prof.push([R, 3.18, 0.2]);

    // Thick rounded top lip (6 cm wall rolled cleanly over the top)
    prof.push([R, yTop - 0.06, 0.3]);
    prof.push([R + 0.026, yTop - 0.035, 0.9]);
    prof.push([R + 0.024, yTop - 0.008, 1.0]);
    prof.push([R - wall * 0.35, yTop + 0.008, 1.0]);
    prof.push([Rin + 0.008, yTop - 0.006, 0.9]);
    prof.push([Rin, yTop - 0.036, 0.4]);

    // Inner vertical wall down to inner dish
    prof.push([Rin, yCyl, 0.1]);
    const yBotIn = yBot + wall;
    for (let i = dishSteps - 1; i >= 0; i--) {
      const a = (i / dishSteps) * (Math.PI / 2);
      const r = Math.sin(a) * Rin;
      const y = yCyl - Math.cos(a) * (yCyl - yBotIn);
      prof.push([r, y, 0]);
    }

    b.turned(prof, 56, { at: tankAt });
    parts.push(b.take('clear', 'tank-wall'));
  }

  // 2. TWO VERTICAL CLEAR MOLD SEAMS / RIBS on the outer cylinder wall
  {
    const b = new Board();
    for (const ang of [0.42, Math.PI + 0.42]) {
      const ribR = R + 0.015;
      const rx = cx + Math.sin(ang) * ribR;
      const rz = cz + Math.cos(ang) * ribR;
      b.box(0, (yCyl + yTop - 0.16) * 0.5, 0, 0.044, yTop - yCyl - 0.22, 0.038, {
        bevel: 0.012,
        at: at(rx, 0, rz, 0, ang, 0),
      });
    }
    parts.push(b.take('clear', 'mold-ribs'));
  }

  // 3. SLIME STANDING INSIDE TO TWO THIRDS, with a raised meniscus where it touches the wall
  {
    const b = new Board();
    const sR = Rin - 0.016;
    const yBotS = yBot + wall + 0.016;
    const ySlime = yBot + (yTop - yBot) * 0.66; // ~2.69 m (two thirds full)
    const prof = [];
    const dishSteps = 9;
    for (let i = 0; i <= dishSteps; i++) {
      const a = (i / dishSteps) * (Math.PI / 2);
      const r = Math.sin(a) * sR;
      const y = yCyl - Math.cos(a) * (yCyl - yBotS);
      prof.push([r, y, 0]);
    }
    // Smooth raised meniscus lip where slime climbs the clear glass wall
    prof.push([sR, ySlime - 0.05, 0.15]);
    prof.push([sR, ySlime + 0.11, 0.7]);
    prof.push([sR - 0.024, ySlime + 0.145, 1.0]);
    prof.push([sR - 0.072, ySlime + 0.09, 0.5]);
    prof.push([sR - 0.16, ySlime + 0.032, 0.2]);
    prof.push([sR - 0.30, ySlime + 0.006, 0.05]);
    prof.push([sR * 0.45, ySlime - 0.012, 0]);
    prof.push([0, ySlime - 0.02, 0]);

    b.turned(prof, 56, { at: tankAt });
    parts.push(b.take('slime', 'tank-slime'));

    // Gentle organic dome ripple inside the center of the standing slime
    parts.push(
      skin(
        'slime',
        'slime-ripples',
        (u, v) => {
          const ang = u * Math.PI * 2;
          const rad = v * (sR - 0.28);
          const x = cx + Math.cos(ang) * rad;
          const z = cz + Math.sin(ang) * rad;
          const fade = Math.pow(1 - v, 2);
          const wave = (noise(x * 1.5 + 1.1, 3.2, z * 1.5 - 0.7) - 0.35) * 0.075 * fade;
          return [x, ySlime - 0.004 + wave, z];
        },
        36,
        10,
        true
      )
    );
  }

  // 4. VIOLET BOTTOM RING cradling the lower dished base (leaves clear curved bottom visible above!)
  {
    const b = new Board();
    const rRing = 1.22;
    const rFlange = 1.31;
    const prof = [
      [0.54, -0.64, 0.5],
      [0.98, -0.64, 0.9],
      [1.14, -0.54, 0.9],
      [rRing, -0.42, 0.8],
      [rFlange, -0.36, 1.0],
      [rFlange, -0.22, 1.0],
      [rRing, -0.16, 0.8],
      [1.14, -0.13, 0.9],
      [1.04, -0.20, 0.4],
      [0.86, -0.42, 0.1],
      [0.54, -0.56, 0],
      [0.54, -0.64, 0.5],
    ];
    b.turned(prof, 56, { at: tankAt });

    // Central violet sump cap closing the bottom of the ring
    b.turned(
      [
        [0, -0.68],
        [0.54, -0.68, 0.9],
        [0.58, -0.62, 1.0],
        [0.56, -0.55, 0.5],
        [0, -0.55],
      ],
      40,
      { at: tankAt }
    );
    parts.push(b.take('violet', 'bottom-ring'));

    // 8 smaller steel cross screws spaced around the violet bottom ring on proud boss pads
    const bossBoard = new Board();
    const screwCount = 8;
    for (let i = 0; i < screwCount; i++) {
      const ang = (i / screwCount) * Math.PI * 2 + Math.PI / 8;
      const dx = Math.sin(ang);
      const dz = Math.cos(ang);
      if (dz > 0.72 && Math.abs(dx) < 0.48) continue;
      const sr = rFlange;
      const sx = cx + dx * sr;
      const sz = cz + dz * sr;
      const sy = -0.29;
      bossBoard.turned(
        [
          [0, -0.02],
          [0.105, -0.02, 0.6],
          [0.095, 0.032, 0.9],
          [0, 0.032],
        ],
        20,
        { at: at(sx, sy, sz, Math.PI / 2, 0, -ang) }
      );
      screw(parts, sx + dx * 0.032, sy, sz + dz * 0.032, 0.078, Math.PI / 2, 0, -ang);
    }
    parts.push(bossBoard.take('violet', 'ring-screw-bosses'));
  }

  // 5. HEAVY SQUARE-SHOULDERED VIOLET OUTLET HOUSING + ROLLED OVAL COLLAR + OPEN 1.2 x 0.9 m OVAL MOUTH
  // Outlet axis: centered at (0, 0, 0), pointing forward (+z) and down (-y) by pitchDown = 0.30 rad (~17 deg).
  const pitchDown = 0.30;
  const outletPlateAt = at(0, 0, 0, pitchDown, 0, 0);
  // Oval scale: rx = 0.60 (1.20 m wide), ry = 0.45 (0.90 m high) -> ratio 0.75 along local Z of turned()
  const ovalRatio = 0.75;
  const outletTurnAt = at(0, 0, 0, Math.PI / 2 + pitchDown, 0, 0).multiply(
    new T.Matrix4().makeScale(1, 1, ovalRatio)
  );

  // Heavy square-shouldered violet housing plate WITH a real oval 1.22 x 0.92 m cutout for the open mouth
  {
    const b = new Board();
    const outer = roundedRect(-1.26, -0.68, 0.88, 0.76, 0.14, 5);
    const hole = oval(0.61, 0.46, 48).reverse();
    b.plate(outer, -0.62, -0.04, { bevel: 0.055, at: outletPlateAt }, [hole]);

    // Thick, solid violet cheek on the left side (completely closed, no hollow black recess!)
    // Kept strictly left of x = -0.66 so it never enters the 1.20 m oval mouth.
    const leftCheek = roundedRect(-1.24, -0.62, -0.66, 0.72, 0.11, 4);
    b.plate(leftCheek, -0.08, 0.09, { bevel: 0.035, at: outletPlateAt });

    // Subtle solid violet beveled panel detail on the lower left cheek (matching reference's molded cheek)
    const cheekPanel = roundedRect(-1.14, -0.48, -0.76, 0.10, 0.06, 4);
    b.plate(cheekPanel, 0.06, 0.125, { bevel: 0.02, at: outletPlateAt });

    // Saddle bridge behind the housing joining seamlessly to the curved clear tank wall (with oval cutout!)
    const saddleOuter = roundedRect(-1.12, -0.60, 0.78, 0.68, 0.13, 4);
    b.plate(saddleOuter, -0.96, -0.56, { bevel: 0.04, at: outletPlateAt }, [hole]);

    // Lower chin gusset strictly below the oval mouth (y <= -0.50) bridging into the violet bottom ring
    b.box(-0.22, -0.64, -0.68, 1.44, 0.24, 0.86, { bevel: 0.04, at: at(0, 0, 0, 0, 0.08, 0) });

    parts.push(b.take('violet', 'outlet-housing'));

    // Big iconic steel cross screw seated proudly in the upper-left solid violet cheek
    const bigScrewMat = outletPlateAt.clone().multiply(at(-0.95, 0.40, 0.09, Math.PI / 2, 0, 0));
    const r = 0.185;
    const h = r * 0.46;

    const bw = new Board();
    bw.turned(
      [
        [r * 0.92, 0],
        [r * 1.24, 0, 0.7],
        [r * 1.24, 0.038, 1.0],
        [r * 1.06, 0.048, 0.9],
        [r * 0.92, 0.02, 0.4],
      ],
      36,
      { at: bigScrewMat }
    );
    parts.push(bw.take('violet', 'big-screw-washer'));

    const bs = new Board();
    bs.turned(
      [
        [0, 0.012],
        [r, 0.012],
        [r, h * 0.44, 1],
        [r * 0.84, h * 0.84, 0.6],
        [r * 0.48, h],
        [0, h],
      ],
      40,
      { at: bigScrewMat }
    );
    parts.push(bs.take('steel', 'big-outlet-screw'));

    const slot = new Board();
    for (const a of [0, Math.PI / 2]) {
      slot.box(0, h + 0.002, 0, r * 0.84, 0.01, r * 0.21, {
        bevel: 0.002,
        at: bigScrewMat.clone().multiply(at(0, 0, 0, 0, a, 0)),
      });
    }
    parts.push(slot.take('dark', 'big-outlet-screw-slot'));
  }

  // Rolled violet oval collar + deep, open, dark, smooth oval pipe throat (1.20 m wide x 0.90 m high)
  {
    const b = new Board();
    const rIn = 0.60;  // 1.20 m wide x 0.90 m high (with ovalRatio = 0.75)
    const rMid = 0.72;
    const rOut = 0.82;
    const prof = [
      [rIn, -0.34, 0],
      [rMid, -0.34, 0.4],
      [rMid, -0.10, 0.5],
      [rOut, -0.06, 0.9],
      [rOut + 0.03, 0.04, 1.0],
      [rOut + 0.03, 0.18, 1.0],
      [rOut - 0.02, 0.26, 1.0],
      [rMid, 0.30, 0.9],
      [rIn + 0.04, 0.29, 0.9],
      [rIn, 0.21, 0.6],
      [rIn, -0.34, 0],
    ];
    b.turned(prof, 56, { at: outletTurnAt });
    parts.push(b.take('violet', 'rolled-collar'));

    // Black rubber gasket ring between housing and rolled oval collar
    const bg = new Board();
    bg.turned(
      [
        [rMid - 0.01, -0.14],
        [rOut + 0.015, -0.14, 0.7],
        [rOut + 0.015, -0.05, 0.7],
        [rMid - 0.01, -0.05],
      ],
      48,
      { at: outletTurnAt }
    );
    parts.push(bg.take('black', 'collar-gasket'));

    // Deep, smooth, completely unobstructed dark oval pipe interior that you can look deep into!
    // Curves smoothly into a dark recessed dome at y = -0.36 (just in front of the tank wall at z = -0.36)
    // so NO pale clear-glass wall or flat piece ever blocks the pipe mouth!
    const bt = new Board();
    const rt = rIn - 0.005;
    const throatProf = [
      [0, -0.39],
      [rt * 0.55, -0.38],
      [rt * 0.88, -0.34],
      [rt, -0.26],
      [rt, 0.19],
      [rt - 0.018, 0.19],
      [rt - 0.018, -0.24],
      [rt * 0.84, -0.31],
      [rt * 0.52, -0.35],
      [0, -0.36],
    ];
    bt.turned(throatProf, 48, { at: outletTurnAt });
    parts.push(bt.take('dark', 'outlet-throat'));
  }

  // 6. SIDE PORT COLLAR on the lower-right clear curved wall (echoing big-tank.jpg's right collar)
  {
    const b = new Board();
    const portAng = Math.PI * 0.56;
    const px = cx + Math.sin(portAng) * (R - 0.02);
    const pz = cz + Math.cos(portAng) * (R - 0.02);
    const portAt = at(px, 0.36, pz, Math.PI / 2 + 0.14, 0, -portAng);
    b.turned(
      [
        [0.22, -0.12],
        [0.36, -0.12, 0.7],
        [0.40, 0.02, 1.0],
        [0.40, 0.16, 1.0],
        [0.34, 0.23, 0.9],
        [0.24, 0.23, 0.7],
        [0.22, 0.16, 0.3],
        [0.22, -0.12],
      ],
      36,
      { at: portAt }
    );
    parts.push(b.take('violet', 'side-port-collar'));

    const bd = new Board();
    bd.turned(
      [
        [0, 0.10],
        [0.215, 0.10],
        [0.215, 0.16, 0.5],
        [0, 0.16],
      ],
      28,
      { at: portAt }
    );
    parts.push(bd.take('black', 'side-port-plug'));
  }

  return { parts };
}
