// Four broad half-round wooden steps of alternating `plank` and `rose` treads with
// raised rounded borders, deep `gold` side faces, brass studs, and steel side bolts,
// rising cleanly to 0.60 m total height. Matches the winding road's craftsman language.
export const info = { id: 'wood-steps', size: [3.4, 0.62, 1.8], triangles: 9000 };

const { cos, sin, PI } = Math;

// CCW half-circle outline in plate XY (y <= 0), mapping to z >= 0 under rx = -PI/2
function halfDisc(R, segs = 40, backInset = 0) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const a = PI + (i / segs) * PI; // PI -> 2*PI (left -> front -> right)
    const y = Math.min(-backInset, sin(a) * R);
    pts.push([cos(a) * R, y]);
  }
  return pts;
}

// CCW wedge sector of a half-disc between angles a0 and a1 (in [PI, 2*PI])
function treadSector(rInner, rOuter, a0, a1, arcSegs = 8) {
  const pts = [];
  for (let i = 0; i <= arcSegs; i++) {
    const a = a0 + (i / arcSegs) * (a1 - a0);
    pts.push([cos(a) * rOuter, sin(a) * rOuter]);
  }
  if (rInner > 0.02) {
    for (let i = arcSegs; i >= 0; i--) {
      const a = a0 + (i / arcSegs) * (a1 - a0);
      pts.push([cos(a) * rInner, sin(a) * rInner]);
    }
  } else {
    pts.push([0, -0.008]);
  }
  return pts;
}

export function make({ Board, at, skin }) {
  const parts = [];
  const flat = at(0, 0, 0, -PI / 2, 0, 0); // maps plate +z -> +y, plate -y -> +z

  const bGold = new Board();
  const bPlank = new Board();
  const bRose = new Board();
  const bDark = new Board();
  const bBrass = new Board();
  const bSteel = new Board();

  // Four stacked broad half-round steps rising 0.15 m each -> 0.60 m total height
  const steps = [
    { R: 1.65, y0: 0.00, y1: 0.15, kind: 'plank', boards: 4, segs: 40 },
    { R: 1.32, y0: 0.15, y1: 0.30, kind: 'rose',  boards: 4, segs: 36 },
    { R: 0.99, y0: 0.30, y1: 0.45, kind: 'plank', boards: 3, segs: 32 },
    { R: 0.66, y0: 0.45, y1: 0.59, kind: 'rose',  boards: 3, segs: 28 },
  ];

  const treadThick = 0.028;
  const borderR = 0.026;

  for (let s = 0; s < steps.length; s++) {
    const st = steps[s];
    const nextR = s < steps.length - 1 ? steps[s + 1].R : 0.0;
    const bTread = st.kind === 'plank' ? bPlank : bRose;

    // 1. Deep `gold` painted wooden side / riser body (closed underside and clean flat back at z = 0)
    bGold.plate(halfDisc(st.R, st.segs, 0), st.y0, st.y1 - treadThick + 0.006, {
      bevel: 0.014,
      at: flat,
    });

    // 2. Radial wooden tread planks (`plank` / `rose`) tucking snugly into the raised rounded border
    const rIn = nextR > 0 ? nextR - 0.03 : 0.0;
    const rOut = st.R - borderR * 0.72;
    const gapAng = 0.012 / (st.R > 0.5 ? st.R : 0.5);
    for (let k = 0; k < st.boards; k++) {
      const a0 = PI + (k / st.boards) * PI + (k === 0 ? 0.004 : gapAng * 0.5);
      const a1 = PI + ((k + 1) / st.boards) * PI - (k === st.boards - 1 ? 0.004 : gapAng * 0.5);
      const dy = (k % 2 === 0 ? 0.002 : -0.001);
      bTread.plate(treadSector(rIn, rOut, a0, a1, 6), st.y1 - treadThick, st.y1 - 0.004 + dy, {
        bevel: 0.008,
        at: flat,
      });
      // Targeted dark recessed seam strip tucked deep inside each radial gap between boards
      if (k > 0) {
        const aSeam = (k / st.boards) * PI; // 0..PI in world (+z)
        const rMid = (rIn + rOut) * 0.5;
        const len = rOut - rIn - 0.03;
        bDark.box(rMid, st.y1 - 0.016, 0, len, 0.012, 0.014, {
          bevel: 0.002,
          at: at(0, 0, 0, 0, -aSeam, 0),
        });
      }
    }

    // 3. Smooth raised rounded wooden border strip curving around the front lip of each step
    const rBorder = st.R - borderR * 0.52;
    const yBorder = st.y1 - borderR * 0.25;
    const borderStrip = skin(st.kind, `border-${s}`, (u, v) => {
      // u goes 0 -> 1 around the front semicircle (right +x -> front +z -> left -x)
      // v goes 0 -> 1 around the rounded cross-section so cross(du, dv) points OUTWARD
      const theta = u * PI;
      const phi = -PI * 0.35 + v * PI * 1.45;
      const rLoc = rBorder + cos(phi) * borderR;
      const yLoc = yBorder + sin(phi) * borderR;
      return [cos(theta) * rLoc, yLoc, sin(theta) * rLoc];
    }, st.segs, 6, false);
    parts.push(borderStrip);

    // Neat rounded end caps where the border strip meets the flat back face (z = 0)
    for (const sx of [-1, 1]) {
      bTread.box(sx * rBorder, yBorder, 0.018, borderR * 1.9, borderR * 1.8, 0.036, { bevel: 0.008 });
    }

    // 5. Two sunk domed brass studs near the front-left and front-right tread shoulders
    const rStud = nextR > 0 ? (nextR + st.R) * 0.50 : st.R * 0.52;
    const studDegs = s % 2 === 0 ? [52, 128] : [38, 142];
    for (const deg of studDegs) {
      const a = (deg * PI) / 180;
      const sx = cos(a) * rStud;
      const sz = sin(a) * rStud;
      bBrass.turned([
        [0.054, st.y1 - 0.006],
        [0.054, st.y1 + 0.005, 0.8],
        [0.046, st.y1 + 0.011, 1.0],
        [0.034, st.y1 + 0.017, 0.7],
        [0.016, st.y1 + 0.020, 0.5],
        [0, st.y1 + 0.021],
      ], 12, { at: at(sx, 0, sz) });
    }

    // 6. Recessed steel side bolts on the gold riser faces across all 4 steps
    const boltDegs = [[32, 90, 148], [55, 125], [48, 132], [90]][s];
    for (const deg of boltDegs) {
      const a = (deg * PI) / 180;
      const bx = cos(a) * (st.R + 0.002);
      const bz = sin(a) * (st.R + 0.002);
      const by = (st.y0 + st.y1 - treadThick) * 0.5;
      const mBolt = at(bx, by, bz, 0, PI / 2 - a, 0).multiply(at(0, 0, 0, PI / 2, 0, 0));
      bSteel.turned([
        [0, -0.006],
        [0.026, -0.006],
        [0.026, 0.008, 0.8],
        [0.020, 0.014, 1.0],
        [0, 0.015],
      ], 10, { at: mBolt });
    }
  }

  parts.push(bGold.take('gold', 'gold-risers'));
  parts.push(bPlank.take('plank', 'plank-treads'));
  parts.push(bRose.take('rose', 'rose-treads'));
  parts.push(bDark.take('dark', 'seam-bed'));
  parts.push(bBrass.take('brass', 'brass-studs'));
  parts.push(bSteel.take('steel', 'side-bolts'));

  return { parts };
}
