// The small puff of wood dust behind the hero's running foot: fine sawdust motes
// (~1/3 size) with 3 larger wood chips that burst up, fan out, tumble, and shrink
// in a repeating exact function of time.
// Reference: studies/wind-up/reference/dust-puff.jpg and studies/wind-up/reference/picture.jpg.
export const info = { id: 'dust-puff', size: [0.9, 0.4, 0.6], triangles: 6000 };

const { cos, sin, PI, max, min, pow } = Math;

// Add one irregular faceted wood chip or fine dust grain onto a Board (built at 10x scale for clean bevels)
function addGrain(b, rx, ry, rz, seed, noise) {
  const S = 10;
  const pts = [];
  for (let ring = 0; ring < 2; ring++) {
    const yBase = ring === 0 ? -0.45 : 0.45;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + ring * 0.78 + seed * 1.3;
      const jr = 0.65 + 0.55 * noise(seed * 5.1 + i * 2.3, ring * 3.7, 1.1);
      const jy = (noise(seed * 3.3, i * 4.1 + ring, 2.7) - 0.5) * 0.34;
      pts.push([
        cos(a) * rx * S * jr,
        (yBase + jy) * ry * S,
        sin(a) * rz * S * jr,
      ]);
    }
  }
  pts.push([
    (noise(seed, 1.4, 3.2) - 0.5) * rx * S * 0.4,
    ry * S * (0.85 + 0.22 * noise(seed, 2.1, 0.9)),
    (noise(seed, 3.8, 1.6) - 0.5) * rz * S * 0.4,
  ]);
  pts.push([
    (noise(seed, 4.4, 2.2) - 0.5) * rx * S * 0.4,
    -ry * S * (0.85 + 0.22 * noise(seed, 5.1, 1.9)),
    (noise(seed, 6.8, 0.6) - 0.5) * rz * S * 0.4,
  ]);
  const bev = min(rx, ry, rz) * S * 0.18;
  b.block(pts, { bevel: bev });
}

function makeCrumb(Board, kind, name, rx, ry, rz, seed, noise) {
  const b = new Board();
  addGrain(b, rx, ry, rz, seed, noise);
  const part = b.take(kind, name);
  const pos = part.geometry.attributes.position;
  for (let j = 0; j < pos.count; j++) {
    pos.setXYZ(j, pos.getX(j) * 0.1, pos.getY(j) * 0.1, pos.getZ(j) * 0.1);
  }
  return part;
}

// 14 deterministic airborne pieces: 3 larger flat wood chips + 11 fine wood-dust motes (~1/3 size)
// [kind, phase, launchX, launchZ, vx, vy, vz, rx, ry, rz, spinX, spinY, spinZ]
const CRUMBS = [
  // Three larger angular wood chips (flaky wood shavings, not pebbles)
  ['plank', 0.22,  0.22, -0.02, -0.44, 0.36,  0.14, 0.040, 0.011, 0.024,  3.8,  2.9, -2.2],
  ['trunk', 0.38,  0.16,  0.03, -0.58, 0.48, -0.10, 0.036, 0.010, 0.022, -3.4,  4.6,  2.5],
  ['plank', 0.54,  0.12, -0.04, -0.70, 0.58,  0.20, 0.038, 0.010, 0.021,  4.8, -2.5,  3.6],

  // Eleven fine wood-dust grains (~1/3 size) fanning in a lively low-to-mid burst
  ['plank', 0.12,  0.25,  0.02, -0.34, 0.30, -0.16, 0.013, 0.008, 0.011, -4.1, -3.3,  3.9],
  ['trunk', 0.18,  0.24, -0.05, -0.40, 0.26,  0.18, 0.011, 0.007, 0.010,  5.2,  3.8, -3.1],
  ['plank', 0.28,  0.19, -0.06, -0.52, 0.60, -0.24, 0.012, 0.007, 0.010,  6.4,  4.2, -3.5],
  ['rose',  0.34,  0.15,  0.06, -0.46, 0.34,  0.28, 0.012, 0.006, 0.009, -5.2,  3.6, -4.8],
  ['plank', 0.44,  0.14,  0.00, -0.64, 0.50,  0.06, 0.011, 0.007, 0.010,  4.0, -5.9,  2.4],
  ['trunk', 0.48,  0.18,  0.05, -0.42, 0.28,  0.22, 0.010, 0.006, 0.009, -4.6,  5.1,  3.2],
  ['plank', 0.52,  0.14, -0.03, -0.62, 0.44, -0.20, 0.012, 0.007, 0.010,  5.8, -4.0, -3.6],
  ['plank', 0.16,  0.26,  0.00, -0.32, 0.24,  0.10, 0.009, 0.006, 0.008,  7.0,  4.6, -4.8],
  ['trunk', 0.42,  0.17, -0.07, -0.48, 0.56, -0.28, 0.010, 0.006, 0.009, -6.2,  5.7,  4.0],
  ['rose',  0.62,  0.10,  0.07, -0.54, 0.48,  0.30, 0.011, 0.007, 0.009,  5.6, -6.3, -3.7],
  ['plank', 0.72,  0.06,  0.01, -0.68, 0.66, -0.05, 0.010, 0.006, 0.009, -7.0,  3.9,  5.8],
];

const CYCLE = 0.88; // seconds per repeating puff burst
const GRAVITY = 0.76;

function crumbPose(c, u) {
  const [, , lx, lz, vx, vy, vz, , , , sx, sy, sz] = c;
  const drag = 1 - 0.22 * u;
  const x = lx + vx * u * drag;
  const y = max(0.010, 0.014 + vy * u - 0.5 * GRAVITY * u * u);
  const z = lz + vz * u * drag;
  const popIn = min(1, u / 0.07);
  const shrink = pow(max(0, 1 - u), 0.52);
  const scale = max(0.06, popIn * shrink);
  return { x, y, z, rx: sx * u, ry: sy * u, rz: sz * u, scale };
}

export function make({ Board, noise }) {
  // Four tiny settled fine dust specks resting on the wooden road under the puff
  const groundSpec = [
    ['plank',  0.18, 0.005, -0.03, 0.010, 0.004, 0.009, 21.1],
    ['trunk',  0.04, 0.004,  0.08, 0.009, 0.004, 0.008, 24.7],
    ['plank', -0.09, 0.004, -0.06, 0.009, 0.004, 0.008, 28.3],
    ['trunk',  0.10, 0.004, -0.11, 0.008, 0.003, 0.007, 31.9],
  ];
  const parts = [];
  for (let k = 0; k < groundSpec.length; k++) {
    const [kind, ox, oy, oz, rx, ry, rz, seed] = groundSpec[k];
    const m = makeCrumb(Board, kind, `ground-${k}`, rx, ry, rz, seed, noise);
    const pos = m.geometry.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      pos.setXYZ(j, pos.getX(j) + ox, pos.getY(j) + oy, pos.getZ(j) + oz);
    }
    parts.push(m);
  }

  const moving = [];
  for (let i = 0; i < CRUMBS.length; i++) {
    const c = CRUMBS[i];
    const [kind, phase, , , , , , rx, ry, rz] = c;
    const mesh = makeCrumb(Board, kind, `crumb-${i}`, rx, ry, rz, i + 1.37, noise);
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
        const u = ((t / CYCLE + c[1]) % 1 + 1) % 1;
        const p = crumbPose(c, u);
        const node = nodes[`c${i}`];
        node.position.set(p.x, p.y, p.z);
        node.rotation.set(p.rx, p.ry, p.rz);
        node.scale.setScalar(p.scale);
      }
    },
  };
}
