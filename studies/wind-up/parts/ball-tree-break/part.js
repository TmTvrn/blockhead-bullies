// Breakable turned wooden ball tree (stages 0, 1, 2):
// Stage 0: Whole (matches ball-tree, 0.95 x 1.40 x 0.95 m).
// Stage 1: Split by a crisp V-shaped vertical crack along the grain pivoting from the trunk collar,
//          exposing a dark cleft and pale grooved inner wood inside the split.
// Stage 2: Raw trunk stump with two fallen half-balls resting beside it, showing pale inner wood
//          (trunk) with bold carved concentric year-ring grooves and tapered wood splinters.
export const info = { id: 'ball-tree-break', size: [2.0, 1.4, 2.0], triangles: 8000, stages: [0, 1, 2] };

export function make({ T, Board, at, own, noise }, { stage = 0 } = {}) {
  const parts = [];

  // Shared ball-tree profile constants (matching ball-tree)
  const yc = 0.962;
  const rx = 0.468;
  const ry = 0.440;

  // Ball profile [r, y] relative to ball center (0, 0, 0)
  const ballProfile = () => {
    const pts = [];
    const phiStart = -Math.PI * 0.372;
    const phiEnd = Math.PI * 0.436;
    pts.push([0.0, 0.518 - yc]);
    pts.push([0.174, 0.518 - yc]);
    pts.push([0.184, 0.527 - yc]);
    pts.push([0.182, 0.539 - yc]);
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const phi = phiStart + t * (phiEnd - phiStart);
      const belly = 1.0 + 0.012 * Math.sin(t * Math.PI);
      pts.push([Math.cos(phi) * rx * belly, Math.sin(phi) * ry]);
    }
    const rFlat = Math.cos(phiEnd) * rx;
    const yFlat = Math.sin(phiEnd) * ry;
    pts.push([rFlat * 0.84, yFlat + 0.005]);
    pts.push([rFlat * 0.66, yFlat + 0.006]);
    pts.push([0.0, yFlat + 0.005]);
    return pts;
  };

  const buildGeo = (P, I, mat) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    if (mat) g.applyMatrix4(mat);
    g.computeVertexNormals();
    g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(P.length / 3), 1));
    return g;
  };

  // Build one closed half-ball (+x hemisphere) with:
  // - painted green curved outer shell (`leaf`)
  // - pale inner wood split face (`trunk`) with bold carved concentric year-ring grooves
  const addHalfBall = (name, mat, crackSign = 1) => {
    const prof = ballProfile();
    const nV = prof.length - 1;
    const nU = 20;

    // Gentle organic grain wobble along the split plane x = 0
    const wobble = (y, z) =>
      crackSign *
      ((noise(y * 3.5 + 2.1, z * 3.5 + 1.3, 0.5) - 0.5) * 0.014 +
        Math.sin(y * 8.0) * 0.003);

    // 1. Outer curved green shell (theta from -PI/2 to +PI/2 so x >= 0)
    const P = [];
    const I = [];
    for (let j = 0; j <= nV; j++) {
      const [r, y] = prof[j];
      for (let i = 0; i <= nU; i++) {
        const u = i / nU;
        const theta = -Math.PI / 2 + u * Math.PI;
        const c = Math.cos(theta);
        const s = Math.sin(theta);
        const z = r * s;
        const seamFade = Math.pow(1 - c, 2);
        const x = r * c + wobble(y, z) * seamFade;
        P.push(x, y, z);
      }
    }
    for (let j = 0; j < nV; j++) {
      for (let i = 0; i < nU; i++) {
        const a = j * (nU + 1) + i;
        const b = a + 1;
        const c = a + (nU + 1);
        const d = c + 1;
        I.push(a, c, b, b, c, d);
      }
    }
    parts.push(own('leaf', `${name}-shell`, buildGeo(P, I, mat)));

    // 2. Pale inner wood split face (`trunk`) with bold, clearly carved concentric year-ring grooves
    // Use 24 radial steps so 5 distinct V-profile year-ring grooves catch crisp sunlight & shadow!
    const rim = [];
    for (let j = 1; j < nV; j++) rim.push([prof[j][0], prof[j][1]]);
    for (let j = nV - 1; j >= 1; j--) rim.push([-prof[j][0], prof[j][1]]);
    const nRim = rim.length;
    // Radial profile: alternating ridges (0) and crisp deep carved V-grooves (+0.018 into +x)
    const radialSpec = [
      [0.06, 0.008], // pith dimple
      [0.12, 0.0],   // ridge 1
      [0.18, 0.018], // groove 1
      [0.24, 0.0],   // ridge 2
      [0.32, 0.0],
      [0.37, 0.019], // groove 2
      [0.42, 0.0],   // ridge 3
      [0.50, 0.0],
      [0.55, 0.019], // groove 3
      [0.60, 0.0],   // ridge 4
      [0.68, 0.0],
      [0.73, 0.018], // groove 4
      [0.78, 0.0],   // ridge 5
      [0.85, 0.0],
      [0.89, 0.014], // outer groove 5
      [0.94, 0.0],   // outer rim shoulder
      [1.00, 0.0],   // seamless join to green outer shell
    ];
    const nRings = radialSpec.length;

    const zPith = 0.02 * crackSign;
    const yPith = -0.025;

    const FP = [];
    const FI = [];
    FP.push(wobble(yPith, zPith) + 0.012, yPith, zPith);

    for (let k = 0; k < nRings; k++) {
      const [rho, groove] = radialSpec[k];
      for (let i = 0; i < nRim; i++) {
        const [rz, ry] = rim[i];
        const z = zPith + (rz - zPith) * rho;
        const y = yPith + (ry - yPith) * rho;
        const inSocket = y < -0.32 && Math.abs(z) < 0.145;
        const socketDepth = inSocket
          ? 0.024 * Math.cos((z / 0.145) * (Math.PI / 2)) * Math.min(1, (-0.32 - y) / 0.05)
          : 0;
        const x = wobble(y, z) + groove + socketDepth;
        FP.push(x, y, z);
      }
    }

    for (let i = 0; i < nRim; i++) {
      const next = (i + 1) % nRim;
      FI.push(0, 1 + i, 1 + next);
    }
    for (let k = 1; k < nRings; k++) {
      const r0 = 1 + (k - 1) * nRim;
      const r1 = 1 + k * nRim;
      for (let i = 0; i < nRim; i++) {
        const next = (i + 1) % nRim;
        const a = r0 + i;
        const b = r0 + next;
        const c = r1 + i;
        const d = r1 + next;
        FI.push(a, c, b, b, c, d);
      }
    }
    parts.push(own('trunk', `${name}-wood`, buildGeo(FP, FI, mat)));
  };

  // Helper for tapered wooden splinter chip
  const addSplinter = (board, x, y, z, len, w, h, ry) => {
    const m = at(x, y, z, Math.PI / 2, ry, 0);
    board.plate(
      [
        [-len * 0.5, -w * 0.2],
        [len * 0.25, -w * 0.5],
        [len * 0.5, 0.0],
        [len * 0.2, w * 0.45],
        [-len * 0.45, w * 0.3],
      ],
      -h * 0.5,
      h * 0.5,
      { bevel: 0.004, at: m }
    );
  };

  // --- STAGE 0: WHOLE BALL TREE ---
  if (stage === 0) {
    const trunk = new Board();
    trunk.turned([
      [0, 0.0],
      [0.162, 0.0, 0.5],
      [0.180, 0.014, 0.85],
      [0.182, 0.06, 0.3],
      [0.174, 0.24, 0.2],
      [0.164, 0.46, 0.3],
      [0.160, 0.508, 0.75],
      [0.146, 0.520, 0.8],
      [0.146, 0.59],
      [0, 0.59],
    ], 36);
    parts.push(trunk.take('trunk', 'trunk'));

    const ball = new Board();
    const prof = ballProfile().map(([r, y]) => [r, y + yc, 0.2]);
    ball.turned(prof, 48);
    parts.push(ball.take('leaf', 'canopy'));
    return { parts };
  }

  // --- STAGE 1: SPLIT BY A CRACK ALONG THE GRAIN ---
  if (stage === 1) {
    const trunk = new Board();
    trunk.turned([
      [0, 0.0],
      [0.162, 0.0, 0.5],
      [0.180, 0.014, 0.85],
      [0.182, 0.06, 0.3],
      [0.174, 0.24, 0.2],
      [0.164, 0.46, 0.3],
      [0.160, 0.508, 0.75],
      [0.146, 0.520, 0.8],
      [0.146, 0.62],
      [0, 0.62],
    ], 32);
    parts.push(trunk.take('trunk', 'trunk'));

    const yPivot = 0.52;
    const dy = yc - yPivot;
    const tilt = 0.088; // ~5 deg each side -> crisp V-split along the grain
    const mRight = new T.Matrix4()
      .makeTranslation(0.004, yPivot, 0)
      .multiply(new T.Matrix4().makeRotationZ(-tilt))
      .multiply(new T.Matrix4().makeTranslation(0, dy, 0));
    const mLeft = new T.Matrix4()
      .makeTranslation(-0.004, yPivot, 0)
      .multiply(new T.Matrix4().makeRotationZ(tilt))
      .multiply(new T.Matrix4().makeTranslation(0, dy, 0))
      .multiply(new T.Matrix4().makeRotationY(Math.PI));

    const mTurn = new T.Matrix4().makeRotationY(0.35);
    addHalfBall('half-right', mTurn.clone().multiply(mRight), 1);
    addHalfBall('half-left', mTurn.clone().multiply(mLeft), -1);

    const cleft = new Board();
    cleft.box(0, 0.76, 0, 0.022, 0.40, 0.44, { bevel: 0, at: mTurn });
    parts.push(cleft.take('dark', 'crack-shadow'));

    const chips = new Board();
    addSplinter(chips, 0.14, 0.015, 0.26, 0.14, 0.05, 0.024, 0.55);
    addSplinter(chips, -0.10, 0.012, 0.30, 0.09, 0.038, 0.02, -0.4);
    parts.push(chips.take('trunk', 'crack-chips'));

    return { parts };
  }

  // --- STAGE 2: TWO FALLEN HALF-BALLS SHOWING PALE INNER WOOD & YEAR-RING GROOVES ---
  const stump = new Board();
  stump.turned([
    [0, 0.0],
    [0.162, 0.0, 0.5],
    [0.180, 0.014, 0.85],
    [0.182, 0.06, 0.3],
    [0.174, 0.24, 0.2],
    [0.164, 0.45, 0.4],
    [0.158, 0.495, 0.9],
    [0.138, 0.505, 0.8],
    [0.135, 0.565, 0.8],
    [0.115, 0.574, 0.9],
    [0.095, 0.558, 0.6],
    [0.072, 0.574, 0.8],
    [0.048, 0.558, 0.6],
    [0.026, 0.572, 0.8],
    [0, 0.562],
  ], 32);
  parts.push(stump.take('trunk', 'stump'));

  // Half-ball 1 (right-front): angled so light rakes across the carved year-ring grooves, cleanly inside 2.0 m
  const mFall1 = at(0.50, 0.43, 0.34, 0.12, 0.72, -0.98);
  addHalfBall('fallen-right', mFall1, 1);

  // Half-ball 2 (left-back): angled at contrasting tilt showing carved year-ring grooves, cleanly inside 2.0 m
  const mFall2 = at(-0.52, 0.44, -0.28, 0.18, -2.42, -1.12);
  addHalfBall('fallen-left', mFall2, -1);

  const chipsWood = new Board();
  const chipsLeaf = new Board();
  addSplinter(chipsWood, 0.08, 0.015, 0.36, 0.17, 0.055, 0.026, 0.42);
  addSplinter(chipsWood, -0.24, 0.013, 0.34, 0.13, 0.045, 0.022, -0.68);
  addSplinter(chipsWood, 0.22, 0.013, -0.34, 0.14, 0.048, 0.022, 1.15);
  addSplinter(chipsLeaf, -0.06, 0.014, -0.38, 0.11, 0.052, 0.024, 0.28);
  parts.push(chipsWood.take('trunk', 'wood-chips'));
  parts.push(chipsLeaf.take('leaf', 'paint-chips'));

  return { parts };
}
