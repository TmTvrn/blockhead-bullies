// Cast brass clockwork gear: radius 1.0 m to tooth tips, 0.20 m rim thickness, 22 teeth with flat tops
// and round roots, stepped inner ring, 5 spokes widening toward the rim, and a hub with a stepped cap.
// Origin: (0, 0, 0) = middle of the hub. Turns around z in tick().
export const info = { id: 'gear', size: [2, 2, 0.4], triangles: 14000 };

// Build 2D counterclockwise gear outline with bold flat tops and smooth U-shaped round roots
function gearOutline(teeth = 22, rRoot = 0.825, rTip = 1.0) {
  const pts = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    // Smooth semicircular U-shaped root valley spanning 0.04..0.44 of pitch
    const rootSteps = 6;
    for (let k = 0; k <= rootSteps; k++) {
      const t = k / rootSteps; // 0..1 across root
      const a = a0 + (0.04 + t * 0.40) * step;
      const u = (t - 0.5) * 2; // -1..1
      const r = rRoot + (1 - Math.sqrt(Math.max(0, 1 - u * u))) * 0.036;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    // Bold tapered flanks rising to a crisp flat top (0.53..0.87 of pitch)
    const aFlankL = a0 + 0.48 * step;
    const aTopL = a0 + 0.53 * step;
    const aTopR = a0 + 0.87 * step;
    const aFlankR = a0 + 0.92 * step;
    pts.push([Math.cos(aFlankL) * (rTip - 0.015), Math.sin(aFlankL) * (rTip - 0.015)]);
    pts.push([Math.cos(aTopL) * rTip, Math.sin(aTopL) * rTip]);
    pts.push([Math.cos(aTopR) * rTip, Math.sin(aTopR) * rTip]);
    pts.push([Math.cos(aFlankR) * (rTip - 0.015), Math.sin(aFlankR) * (rTip - 0.015)]);
  }
  return pts;
}

// Muscular cast spoke outline in XY along +x, widening smoothly from hub toward rim
function spokeOutline(r0 = 0.24, r1 = 0.66, w0 = 0.082, w1 = 0.148) {
  return [
    [r0, -w0],
    [r1, -w1],
    [r1, w1],
    [r0, w0],
  ];
}

export function make({ Board, at, circle }) {
  const wheelParts = [];

  // 1. OUTER TOOTHED RIM (22 bold flat-top teeth, smooth round roots, 0.20 m thick, continuous broad sunlit face)
  {
    const b = new Board();
    const outer = gearOutline(22, 0.825, 1.0);
    const hole = circle(0.685, 64).reverse();
    b.plate(outer, -0.10, 0.10, { bevel: 0.022 }, [hole]);
    wheelParts.push(b.take('brass', 'gear-rim'));
  }

  // 2. STEPPED INNER RING (flush cast inner collar stepping smoothly down from the rim to the spoke bay)
  {
    const b = new Board();
    const zAxis = at(0, 0, 0, Math.PI / 2, 0, 0);
    b.turned(
      [
        [0.618, -0.078, 0.7],
        [0.668, -0.078, 0.9],
        [0.682, -0.096, 0.9],
        [0.705, -0.096, 0.4],
        [0.705, 0.096, 0.4],
        [0.682, 0.096, 0.9],
        [0.668, 0.078, 0.9],
        [0.618, 0.078, 0.7],
        [0.618, -0.078, 0.7],
      ],
      64,
      { at: zAxis }
    );
    wheelParts.push(b.take('brass', 'inner-ring'));
  }

  // 3. FIVE MUSCULAR CAST SPOKES WIDENING TOWARDS THE RIM (recessed cleanly below rim face)
  {
    const b = new Board();
    const outline = spokeOutline(0.24, 0.655, 0.082, 0.148);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + Math.PI / 2;
      b.plate(outline, -0.062, 0.062, {
        bevel: 0.020,
        at: at(0, 0, 0, 0, 0, ang),
      });
    }
    wheelParts.push(b.take('brass', 'spokes'));
  }

  // 4. CENTRAL HUB WITH 3-STEP CAST CAP (crisp collar groove + domed cap nut, finished front & back)
  {
    const b = new Board();
    const zAxis = at(0, 0, 0, Math.PI / 2, 0, 0);
    const prof = [
      // Back stepped cap (-z)
      [0, -0.178, 0.4],
      [0.055, -0.175, 0.6],
      [0.102, -0.156, 0.9],
      [0.116, -0.132, 1.0],
      [0.138, -0.132, 0.8],
      [0.146, -0.118, 0.3],
      [0.215, -0.118, 0.9],
      [0.232, -0.108, 1.0],
      [0.278, -0.108, 1.0],
      [0.298, -0.088, 0.8],
      [0.298, 0.088, 0.8],
      // Front stepped cap (+z)
      [0.278, 0.108, 1.0],
      [0.232, 0.108, 1.0],
      [0.215, 0.118, 0.9],
      [0.146, 0.118, 0.3],
      [0.138, 0.132, 0.8],
      [0.116, 0.132, 1.0],
      [0.102, 0.156, 0.9],
      [0.055, 0.175, 0.6],
      [0, 0.178, 0.4],
    ];
    b.turned(prof, 56, { at: zAxis });
    wheelParts.push(b.take('brass', 'hub'));
  }

  // 5. STATIC STEEL AXLE PIN (inside the hub, flush on back so the gear rides on a real axle)
  const staticParts = [];
  {
    const b = new Board();
    const zAxis = at(0, 0, 0, Math.PI / 2, 0, 0);
    b.turned(
      [
        [0, -0.190],
        [0.056, -0.190, 0.8],
        [0.062, -0.180, 1.0],
        [0.062, 0.10, 0.5],
        [0, 0.10],
      ],
      24,
      { at: zAxis }
    );
    staticParts.push(b.take('steel', 'axle'));
  }

  return {
    parts: staticParts,
    moving: [{ name: 'wheel', at: [0, 0, 0], parts: wheelParts }],
    tick(t, nodes) {
      nodes.wheel.rotation.z = t * 0.4;
    },
  };
}
