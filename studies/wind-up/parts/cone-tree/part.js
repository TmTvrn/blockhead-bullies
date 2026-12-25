// Turned wooden fir tree (1.5 m): three stacked cones with gently concave sides, thick crisp rounded lower lips,
// small round tip, fine turned lathe grooves, and a stout raw wooden trunk.
// Reference: studies/wind-up/reference/cone-tree.jpg and reference/picture.jpg.
export const info = { id: 'cone-tree', size: [0.9, 1.5, 0.9], triangles: 7000 };

export function make({ Board }) {
  const parts = [];
  const N_RAD = 48;

  // Build one turned wooden cone tier: flat underside, crisp thick rounded lower lip,
  // gently concave flank, and explicit fine 3-point lathe grooves.
  function addCone(board, yBot, yTop, rBot, rTop, rInnerBot, {
    lipH = 0.028,
    concave = 0.012,
    grooves = [], // array of { t, depth, halfW }
    roundTip = false,
  } = {}) {
    const prof = [];
    // Clean flat underside recessed slightly inward so each tier casts a crisp shadow line
    prof.push([rInnerBot, yBot + 0.006, 0]);
    prof.push([Math.max(rInnerBot + 0.02, rBot - lipH * 1.15), yBot, 0]);
    // Thick, crisp rounded lower wooden lip (tight radius, never puffy)
    prof.push([rBot - lipH * 0.42, yBot, 0.2]);
    prof.push([rBot - lipH * 0.08, yBot + lipH * 0.22, 0.75]);
    prof.push([rBot, yBot + lipH * 0.58, 0.85]);
    prof.push([rBot - lipH * 0.07, yBot + lipH, 0.2]);

    const yStart = yBot + lipH;
    const yEnd = roundTip ? yTop - 0.052 : yTop;
    const flankH = yEnd - yStart;
    const rAt = (t) => (rBot - lipH * 0.07) * (1 - t) + rTop * t - Math.sin(t * Math.PI) * concave;

    const sortedG = [...grooves].sort((a, b) => a.t - b.t);
    const baseTs = [0.14, 0.30, 0.48, 0.66, 0.84, 1.0];
    const samples = [];
    for (const t of baseTs) {
      if (!sortedG.some((g) => Math.abs(t - g.t) < (g.halfW / flankH) * 1.8)) {
        samples.push({ t, dr: 0, edge: 0 });
      }
    }
    for (const g of sortedG) {
      const dt = g.halfW / flankH;
      samples.push({ t: Math.max(0.02, g.t - dt), dr: 0, edge: 0.30 });
      samples.push({ t: g.t, dr: -g.depth, edge: 0.05 });
      samples.push({ t: Math.min(0.98, g.t + dt), dr: 0, edge: 0.30 });
    }
    samples.sort((a, b) => a.t - b.t);

    for (const s of samples) {
      prof.push([rAt(s.t) + s.dr, yStart + flankH * s.t, s.edge]);
    }

    if (roundTip) {
      // Friendly, firm rounded wooden tip (matching cone-tree.jpg)
      const rT = rTop;
      prof.push([rT * 0.84, yTop - 0.028, 0.20]);
      prof.push([rT * 0.56, yTop - 0.010, 0.45]);
      prof.push([rT * 0.24, yTop - 0.002, 0.20]);
      prof.push([0, yTop, 0]);
    } else {
      // Clean tucked top shoulder hidden inside the cone above
      prof.push([rTop * 0.82, yTop + 0.008, 0]);
      prof.push([0, yTop + 0.008, 0]);
    }

    board.turned(prof, N_RAD);
  }

  // === 1. STOUT RAW TURNED WOODEN TRUNK (y = 0.0 .. 0.38) ===
  {
    const b = new Board();
    const prof = [
      [0, 0.0, 0],
      [0.145, 0.0, 0],
      [0.158, 0.010, 0.50], // crisp turned bottom bevel
      [0.158, 0.058, 0],
      [0.156, 0.063, 0.25], // delicate lathe ring near foot
      [0.157, 0.068, 0],
      [0.152, 0.262, 0],
      [0.150, 0.267, 0.25], // delicate lathe ring near collar
      [0.151, 0.272, 0],
      [0.149, 0.332, 0],
      [0.136, 0.344, 0.30], // recessed collar seating into underside of Tier 1
      [0.136, 0.38, 0],
      [0, 0.38, 0],
    ];
    b.turned(prof, N_RAD);
    parts.push(b.take('trunk', 'trunk'));
  }

  // === 2. THREE STACKED TURNED WOODEN CONES (y = 0.335 .. 1.50) ===
  {
    const b = new Board();
    // Tier 1 (bottom): widest, thick crisp lower lip, gently concave sides, 3 fine lathe grooves
    addCone(b, 0.335, 0.77, 0.44, 0.270, 0.132, {
      lipH: 0.032,
      concave: 0.013,
      grooves: [
        { t: 0.22, depth: 0.0024, halfW: 0.0040 },
        { t: 0.52, depth: 0.0022, halfW: 0.0040 },
        { t: 0.80, depth: 0.0020, halfW: 0.0038 },
      ],
    });

    // Tier 2 (middle): crisp horizontal shadow step over Tier 1, 2 fine lathe grooves
    addCone(b, 0.70, 1.12, 0.365, 0.195, 0.175, {
      lipH: 0.028,
      concave: 0.011,
      grooves: [
        { t: 0.28, depth: 0.0022, halfW: 0.0038 },
        { t: 0.64, depth: 0.0020, halfW: 0.0038 },
      ],
    });

    // Tier 3 (top): proud upper cone ending in a small rounded wooden tip at y = 1.50
    addCone(b, 1.045, 1.50, 0.280, 0.048, 0.125, {
      lipH: 0.025,
      concave: 0.009,
      grooves: [
        { t: 0.30, depth: 0.0020, halfW: 0.0036 },
        { t: 0.62, depth: 0.0018, halfW: 0.0036 },
      ],
      roundTip: true,
    });

    parts.push(b.take('leaf', 'cones'));
  }

  return { parts };
}
