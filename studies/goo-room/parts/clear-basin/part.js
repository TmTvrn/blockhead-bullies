// Round clear basin catching the falling slime stream, with thick rolled lip, violet foot ring,
// and glowing slime inside featuring an impact dent, concentric ripples, and raised wall meniscus.
// Origin: (0, 0, 0) = middle of the foot on the floor (y = 0).
export const info = { id: 'clear-basin', size: [3.4, 1.3, 3.4], triangles: 12000 };

export function make({ Board, at, screw, skin, noise }) {
  const parts = [];

  const R = 1.50;        // outer radius of clear basin wall (diameter 3.00 m)
  const wall = 0.068;    // 6.8 cm thick clear plastic wall
  const Rin = R - wall;  // 1.432 m inner radius
  const yTop = 1.25;     // top of rolled clear lip (under 1.3 m height budget)
  const ySlime = 0.80;   // nominal standing slime surface height

  // 1. BLACK RUBBER FLOOR SEAL GASKET (y = 0 to 0.028)
  {
    const b = new Board();
    b.turned(
      [
        [1.32, 0.0],
        [1.64, 0.0, 0.6],
        [1.64, 0.028, 0.8],
        [1.32, 0.028],
      ],
      48
    );
    parts.push(b.take('black', 'floor-gasket'));
  }

  // 2. CHUNKY VIOLET FOOT RING + CLOSED BASE PAN + 3 GUSSETS + DRAIN PORT + 8 SYMMETRIC FLANGE SCREWS
  {
    const b = new Board();
    const rFlange = 1.65; // outer bolted flange radius (diameter 3.30 m <= 3.4 m)
    const rCollar = 1.57; // stepped collar cradling clear wall
    const prof = [
      [0, 0.026],
      [rFlange - 0.02, 0.026, 0.6],
      [rFlange, 0.052, 1.0],
      [rFlange, 0.132, 1.0],
      [rFlange - 0.03, 0.158, 0.9],
      [rCollar + 0.015, 0.168, 0.6],
      [rCollar + 0.015, 0.295, 0.9],
      [rCollar - 0.022, 0.34, 1.0],
      [R - 0.004, 0.34, 0.7],
      [R - 0.004, 0.14, 0.2],
      [Rin - 0.02, 0.115, 0.1],
      [0, 0.115],
    ];
    b.turned(prof, 52);

    // 3 chunky beveled violet stiffening gussets at 45°, 225°, 315° (leaving 135° for the drain port collar)
    for (const ang of [Math.PI * 0.25, Math.PI * 1.25, Math.PI * 1.75]) {
      const gx = Math.sin(ang) * (rCollar + 0.008);
      const gz = Math.cos(ang) * (rCollar + 0.008);
      b.box(0, 0.23, 0, 0.16, 0.18, 0.14, {
        bevel: 0.026,
        at: at(gx, 0, gz, 0, ang, 0),
      });
    }

    // Violet drain/overflow port collar at 135° (cleanly tucked within the 3.4 m footprint)
    const drainAng = Math.PI * 0.75;
    const dx = Math.sin(drainAng) * (rCollar - 0.06);
    const dz = Math.cos(drainAng) * (rCollar - 0.06);
    const drainAt = at(dx, 0.21, dz, Math.PI / 2, 0, -drainAng);
    b.turned(
      [
        [0.10, -0.06],
        [0.165, -0.06, 0.7],
        [0.185, 0.02, 1.0],
        [0.185, 0.10, 1.0],
        [0.155, 0.14, 0.9],
        [0.11, 0.14, 0.7],
        [0.10, 0.10, 0.3],
        [0.10, -0.06],
      ],
      24,
      { at: drainAt }
    );
    parts.push(b.take('violet', 'foot-ring'));

    // Black plug inside the drain port
    const bp = new Board();
    bp.turned(
      [
        [0, 0.07],
        [0.098, 0.07],
        [0.098, 0.11, 0.5],
        [0, 0.11],
      ],
      20,
      { at: drainAt }
    );
    parts.push(bp.take('black', 'drain-plug'));

    // 8 symmetrically spaced steel cross-head screws around the violet floor flange (clear of gussets & drain port)
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const sr = (rCollar + rFlange) * 0.5 + 0.008;
      const sx = Math.sin(ang) * sr;
      const sz = Math.cos(ang) * sr;
      screw(parts, sx, 0.158, sz, 0.066);
    }
  }

  // 3. THICK CLEAR PLASTIC BASIN WALL with molded mid-band and generous rolled top lip
  {
    const b = new Board();
    const prof = [
      [0, 0.12],
      [R - 0.01, 0.12, 0.2],
      [R, 0.30, 0.3],
      // Subtle molded horizontal stiffening bead
      [R, 0.66, 0.2],
      [R + 0.022, 0.69, 0.9],
      [R + 0.022, 0.75, 0.9],
      [R, 0.78, 0.2],
      // Upper clear wall rolling into a thick, plush rounded top lip
      [R, yTop - 0.11, 0.3],
      [R + 0.055, yTop - 0.072, 0.9],
      [R + 0.066, yTop - 0.032, 1.0],
      [R + 0.044, yTop + 0.008, 1.0],
      [R - wall * 0.32, yTop + 0.02, 1.0],
      [Rin + 0.016, yTop + 0.006, 0.9],
      [Rin - 0.004, yTop - 0.036, 0.6],
      [Rin, yTop - 0.08, 0.3],
      // Inner clear wall down to inner basin floor
      [Rin, 0.24, 0.1],
      [Rin - 0.06, 0.175, 0.1],
      [0, 0.175],
    ];
    b.turned(prof, 52);
    parts.push(b.take('clear', 'basin-wall'));

    // Two sleek clear vertical mold-seam ribs tucked cleanly between the violet foot collar and rolled lip
    const br = new Board();
    for (const ang of [0.35, Math.PI + 0.35]) {
      const rx = Math.sin(ang) * (R + 0.009);
      const rz = Math.cos(ang) * (R + 0.009);
      br.box(0, 0.74, 0, 0.028, 0.80, 0.022, {
        bevel: 0.01,
        at: at(rx, 0, rz, 0, ang, 0),
      });
    }
    parts.push(br.take('clear', 'mold-ribs'));
  }

  // 4. SLIME INSIDE: seamless outer body + dramatic rippled top with off-center impact dent & meniscus
  {
    const sR = Rin - 0.014; // 1.418 m, cleanly inset from inner clear wall
    const ix = 0.20;
    const iz = -0.12;

    const surfaceY = (x, z, radialFrac) => {
      const dx = x - ix;
      const dz = z - iz;
      const d = Math.hypot(dx, dz);
      // Deep impact crater where the falling slime stream lands
      const dent = -0.28 * Math.exp(-(d * d) / 0.14);
      // Pronounced splash crown encircling the crater
      const crown = 0.128 * Math.exp(-Math.pow((d - 0.44) / 0.15, 2));
      // Concentric damped ripple train radiating out toward the walls
      const ripple = Math.sin(d * 10.5 - 1.1) * Math.exp(-d * 0.85) * 0.068 * (1 - Math.pow(radialFrac, 5));
      // Raised meniscus climbing the inner clear wall
      const meniscus = Math.pow(radialFrac, 6) * 0.115;
      // Subtle organic asymmetry
      const wobble = (noise(x * 1.7 + 2.1, 1.7, z * 1.7 - 1.3) - 0.5) * 0.042 * (1 - radialFrac * 0.75);
      // Smoothly roll the outermost 3% slightly down so it merges seamlessly into slime-body
      const edgeRoll = radialFrac > 0.96 ? -Math.pow((radialFrac - 0.96) / 0.04, 2) * 0.035 : 0;
      return ySlime + dent + crown + ripple + meniscus + wobble + edgeRoll;
    };

    // Lower slime volume hugging the inner clear wall cleanly up into the rolled meniscus skirt
    const b = new Board();
    const yJoin = ySlime + 0.088;
    b.turned(
      [
        [0, 0.185],
        [sR - 0.05, 0.185, 0],
        [sR, 0.24, 0.1],
        [sR, yJoin, 0.3],
        [sR - 0.022, yJoin + 0.008, 0.4],
        [sR - 0.042, yJoin - 0.015, 0.1],
        [sR - 0.042, 0.26, 0],
        [0, 0.26],
      ],
      52
    );
    parts.push(b.take('slime', 'slime-body'));

    // Continuous rippled, dented slime top surface (upward +y normals via x=cos, z=sin)
    parts.push(
      skin(
        'slime',
        'slime-surface',
        (u, v) => {
          const ang = u * Math.PI * 2;
          const r = v * sR;
          const x = Math.cos(ang) * r;
          const z = Math.sin(ang) * r;
          return [x, surfaceY(x, z, v), z];
        },
        48,
        22,
        true
      )
    );

    // Clustered glossy slime bubbles (big, middle, small with calm space between)
    const bb = new Board();
    const bubbles = [
      // Primary cluster near the splash crown
      [ix + 0.45, iz + 0.16, 0.105],
      [ix + 0.58, iz + 0.28, 0.058],
      [ix + 0.35, iz + 0.36, 0.048],
      // Secondary cluster on opposite ripple crest
      [ix - 0.46, iz - 0.24, 0.088],
      [ix - 0.60, iz - 0.14, 0.052],
      // Single medium bubble riding outer wave
      [ix + 0.18, iz - 0.66, 0.072],
    ];
    for (const [bx, bz, br] of bubbles) {
      const rf = Math.min(0.95, Math.hypot(bx, bz) / sR);
      const by = surfaceY(bx, bz, rf) - br * 0.28;
      const prof = [];
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * Math.PI;
        const r = Math.sin(a) * br;
        const y = -Math.cos(a) * br * 0.78;
        prof.push([r, y, i === 3 ? 0.6 : 0.2]);
      }
      bb.turned(prof, 16, { at: at(bx, by + br * 0.45, bz) });
    }
    parts.push(bb.take('slime', 'slime-bubbles'));
  }

  return { parts };
}
