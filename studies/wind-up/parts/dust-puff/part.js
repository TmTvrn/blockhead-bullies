// The small puff of wood dust behind the hero's running foot: 14 distinct wood-dust
// crumbs (clumpy sawdust tufts, flaky chips, and fine specks) that burst up, fan out,
// tumble, and shrink in a repeating exact function of time.
// Reference: studies/wind-up/reference/dust-puff.jpg and studies/wind-up/reference/picture.jpg.
export const info = { id: 'dust-puff', size: [0.9, 0.4, 0.6], triangles: 6000 };

const { cos, sin, PI, max, min, pow } = Math;

// Add one irregular faceted wood clod onto a Board at local offset (ox, oy, oz)
function addClod(b, ox, oy, oz, rx, ry, rz, seed, noise) {
  const pts = [];
  for (let ring = 0; ring < 2; ring++) {
    const yBase = ring === 0 ? -0.45 : 0.45;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + ring * 0.78 + seed * 1.3;
      const jr = 0.65 + 0.60 * noise(seed * 5.1 + i * 2.3, ring * 3.7, 1.1);
      const jy = (noise(seed * 3.3, i * 4.1 + ring, 2.7) - 0.5) * 0.36;
      pts.push([
        ox + cos(a) * rx * jr,
        oy + (yBase + jy) * ry,
        oz + sin(a) * rz * jr,
      ]);
    }
  }
  pts.push([
    ox + (noise(seed, 1.4, 3.2) - 0.5) * rx * 0.45,
    oy + ry * (0.82 + 0.28 * noise(seed, 2.1, 0.9)),
    oz + (noise(seed, 3.8, 1.6) - 0.5) * rz * 0.45,
  ]);
  pts.push([
    ox + (noise(seed, 4.4, 2.2) - 0.5) * rx * 0.45,
    oy - ry * (0.82 + 0.28 * noise(seed, 5.1, 1.9)),
    oz + (noise(seed, 6.8, 0.6) - 0.5) * rz * 0.45,
  ]);
  const bev = min(rx, ry, rz) * 0.18;
  b.block(pts, { bevel: bev });
}

// Build a single wood-dust crumb:
// style 0 = clumpy sawdust tuft (2-3 overlapping clods), style 1 = flat wood flake, style 2 = fine speck
function makeCrumb(Board, kind, name, rx, ry, rz, style, seed, noise) {
  const b = new Board();
  addClod(b, 0, 0, 0, rx, ry, rz, seed, noise);
  if (style === 0) {
    addClod(b, rx * 0.52, ry * 0.24, -rz * 0.28, rx * 0.64, ry * 0.70, rz * 0.60, seed + 13.7, noise);
    if (seed < 3.5) {
      addClod(b, -rx * 0.44, -ry * 0.18, rz * 0.32, rx * 0.54, ry * 0.56, rz * 0.52, seed + 27.3, noise);
    }
  }
  return b.take(kind, name);
}

// 14 deterministic wood-dust crumbs bursting in a dense-core, wide-fanning puff behind the running foot
// [kind, style, phase, launchX, launchZ, vx, vy, vz, rx, ry, rz, spinX, spinY, spinZ]
const CRUMBS = [
  // Dense low-mid core: clumpy sawdust tufts (style 0)
  ['plank', 0, 0.20,  0.22, -0.02, -0.44, 0.36,  0.14, 0.044, 0.028, 0.036,  3.8,  2.9, -2.2],
  ['trunk', 0, 0.34,  0.16,  0.03, -0.56, 0.46,  0.04, 0.038, 0.025, 0.032, -3.4,  4.6,  2.5],
  ['plank', 0, 0.46,  0.12, -0.04, -0.70, 0.58, -0.10, 0.040, 0.023, 0.034,  4.8, -2.5,  3.6],
  ['plank', 0, 0.14,  0.24,  0.02, -0.34, 0.30, -0.16, 0.036, 0.023, 0.029, -4.1, -3.3,  3.9],
  ['trunk', 0, 0.56,  0.08,  0.04, -0.54, 0.52,  0.24, 0.034, 0.022, 0.028,  5.2,  3.8, -3.1],

  // Flaky elongated wood chips fanning wide and low-to-high (style 1)
  ['plank', 1, 0.28,  0.18, -0.06, -0.52, 0.60, -0.24, 0.040, 0.012, 0.024,  6.4,  4.2, -3.5],
  ['rose',  1, 0.42,  0.12,  0.06, -0.46, 0.34,  0.30, 0.036, 0.012, 0.022, -5.2,  3.6, -4.8],
  ['plank', 1, 0.64,  0.14,  0.00, -0.78, 0.68,  0.06, 0.038, 0.013, 0.024,  4.0, -5.9,  2.4],
  ['trunk', 1, 0.26,  0.20,  0.05, -0.40, 0.28,  0.22, 0.034, 0.011, 0.021, -4.6,  5.1,  3.2],
  ['plank', 1, 0.50,  0.14, -0.03, -0.64, 0.44, -0.20, 0.035, 0.012, 0.022,  5.8, -4.0, -3.6],

  // Fine powdery sawdust specks trailing at the top, rear, and base edges (style 2)
  ['plank', 2, 0.12,  0.26,  0.00, -0.32, 0.26,  0.10, 0.022, 0.015, 0.019,  7.0,  4.6, -4.8],
  ['trunk', 2, 0.38,  0.17, -0.07, -0.48, 0.56, -0.28, 0.020, 0.014, 0.018, -6.2,  5.7,  4.0],
  ['rose',  2, 0.60,  0.10,  0.07, -0.54, 0.48,  0.30, 0.022, 0.015, 0.019,  5.6, -6.3, -3.7],
  ['plank', 2, 0.72,  0.06,  0.01, -0.66, 0.66, -0.05, 0.021, 0.014, 0.018, -7.0,  3.9,  5.8],
];

const CYCLE = 0.88; // seconds per repeating puff burst
const GRAVITY = 0.76;

function crumbPose(c, u) {
  const [, , , lx, lz, vx, vy, vz, , , , sx, sy, sz] = c;
  const drag = 1 - 0.22 * u;
  const x = lx + vx * u * drag;
  const y = max(0.014, 0.018 + vy * u - 0.5 * GRAVITY * u * u);
  const z = lz + vz * u * drag;
  const popIn = min(1, u / 0.07);
  const shrink = pow(max(0, 1 - u), 0.58);
  const scale = max(0.05, popIn * shrink);
  return { x, y, z, rx: sx * u, ry: sy * u, rz: sz * u, scale };
}

export function make({ Board, noise }) {
  // Four tiny settled sawdust specks resting right on the wooden road under the puff
  const groundSpec = [
    ['plank',  0.18, 0.007, -0.03, 0.019, 0.007, 0.015, 21.1],
    ['trunk',  0.04, 0.006,  0.08, 0.015, 0.006, 0.013, 24.7],
    ['plank', -0.09, 0.006, -0.06, 0.016, 0.006, 0.014, 28.3],
    ['trunk',  0.10, 0.005, -0.11, 0.013, 0.005, 0.011, 31.9],
  ];
  const parts = [];
  for (let k = 0; k < groundSpec.length; k++) {
    const [kind, ox, oy, oz, rx, ry, rz, seed] = groundSpec[k];
    const m = makeCrumb(Board, kind, `ground-${k}`, rx, ry, rz, 2, seed, noise);
    const pos = m.geometry.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      pos.setXYZ(j, pos.getX(j) + ox, pos.getY(j) + oy, pos.getZ(j) + oz);
    }
    parts.push(m);
  }

  const moving = [];
  for (let i = 0; i < CRUMBS.length; i++) {
    const c = CRUMBS[i];
    const [kind, style, phase, , , , , , rx, ry, rz] = c;
    const mesh = makeCrumb(Board, kind, `crumb-${i}`, rx, ry, rz, style, i + 1.37, noise);
    const p0 = crumbPose(c, phase);
    moving.push({
      name: `c${i}`,
      at: [p0.x, p0.y, p0.z],
      parts: [mesh],
    });
  }

  return {
    parts,
    moving,
    tick(t, nodes) {
      for (let i = 0; i < CRUMBS.length; i++) {
        const c = CRUMBS[i];
        const u = ((t / CYCLE + c[2]) % 1 + 1) % 1;
        const p = crumbPose(c, u);
        const node = nodes[`c${i}`];
        node.position.set(p.x, p.y, p.z);
        node.rotation.set(p.rx, p.ry, p.rz);
        node.scale.setScalar(p.scale);
      }
    },
  };
}
