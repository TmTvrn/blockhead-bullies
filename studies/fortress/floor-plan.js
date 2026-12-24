// Where things lie on the deck: plates that run as in the picture, drilled holes and brass bolts.
// Near the opening view all of it is read off the picture; further out it goes on by the same rules.
import { spot } from './place.js';

const TURN = 0.284,
  C = Math.cos(TURN),
  S = Math.sin(TURN);
// Across the plates: where the long seams lie, and which row they begin.
const ROWS = [[-46, 12], [-26.5, 5], [-23.5, 4], [-21.4, 3], [-19.3, 2], [-15.7, 1], [-10.44, 0], [-5.4, -1], [20, -6]];
const plain = (x, z) => {
  const u = (x * C + z * S + 4.8) / 5.6,
    v = -x * S + z * C;
  let i = 0;
  while (i < ROWS.length - 2 && v > ROWS[i + 1][0]) i++;
  const [a, p] = ROWS[i],
    [b, q] = ROWS[i + 1];
  return [u, p + ((v - a) / (b - a)) * (q - p)];
};
// Seams of the picture, in its pixels: long ones by row, short ones by column.
const LONG = {
    0: [[0, 927], [120, 933], [232, 940], [340, 945], [512, 957], [579, 964], [800, 974], [1024, 984], [1167, 990], [1204, 993], [1400, 999], [1536, 1003]],
    1: [[0, 886], [120, 889], [293, 896.5], [413, 902], [512, 908], [625, 912], [759, 917], [880, 921], [1024, 926], [1194, 933], [1360, 937], [1536, 940]],
    2: [[400, 887], [512, 891], [679, 895], [860, 897], [1024, 899], [1290, 904], [1536, 909]],
    3: [[400, 881], [712, 883], [1024, 887], [1324, 891], [1536, 895]],
    4: [[1024, 879], [1536, 885]],
  },
  // From one end to the other; between them they are straight.
  SHORT = { 0: [[328, 1023], [565, 965], [759, 918], [859, 897]], 1: [[1156, 1024], [1172, 990], [1194, 934], [1206, 912]] };
const warp = () => {
  const pts = { u: [], v: [] };
  for (const [row, list] of Object.entries(LONG)) for (const p of list) pts.v.push([spot(...p), +row]);
  for (const [col, list] of Object.entries(SHORT)) for (let i = 0; i < list.length - 1; i++) {
      const a = spot(...list[i]), b = spot(...list[i + 1]);
      for (let k = i ? 1 : 0; k <= 4; k++) pts.u.push([a.clone().lerp(b, k / 4), +col]);
    }
  const near = (a, b) => Math.exp(-((a.x - b.x) ** 2 + (a.z - b.z) ** 2) / 60);
  return ['u', 'v'].map((k, axis) => {
    // Soft weights that pull the plain grid onto the seams of the picture.
    const P = pts[k],
      n = P.length,
      M = P.map(([a, want], i) => [...P.map(([b], j) => near(a, b) + (i === j ? 0.12 : 0)), want - plain(a.x, a.z)[axis]]);
    for (let i = 0; i < n; i++) {
      let top = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[top][i])) top = r;
      [M[i], M[top]] = [M[top], M[i]];
      for (let r = 0; r < n; r++)
        if (r !== i) {
          const f = M[r][i] / M[i][i];
          for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c];
        }
    }
    return (q) => P.reduce((s, [b], i) => s + (M[i][n] / M[i][i]) * near(q, b), 0);
  });
};
// The far edge hangs a little askew, as painted.
const SEEN = [[0, 869], [512, 873], [1024, 875.4], [1536, 877.5]].map(([x, y]) => spot(x, y));
export const edge = (x) => {
  let i = 0;
  while (i < 2 && x > SEEN[i + 1].x) i++;
  const a = SEEN[i], b = SEEN[i + 1];
  return a.z + ((Math.max(-19, Math.min(19, x)) - a.x) / (b.x - a.x)) * (b.z - a.z);
};
let pull = null;
export function plate(x, z) {
  pull ??= warp();
  const [u, v] = plain(x, z);
  return [u + pull[0]({ x, z }), v + pull[1]({ x, z })];
}

// Middle and half width in pixels, as painted.
const HOLES = [[76, 997, 34], [27, 922, 18], [540, 951, 28], [493, 1012, 36], [757, 910, 25], [932, 963, 29], [1148, 940, 26], [1221, 940.5, 20], [1387, 983, 35]],
  BOLTS = [[659, 957, 15], [779, 925, 14], [1517, 930, 18], [1234, 1003, 20], [473, 963, 13], [718, 916, 10]];
const rand = (a, b, c) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
export function fittings() {
  const read = (list) => list.map(([px, py, w]) => { const p = spot(px, py); return { x: p.x, z: p.z, r: (w * -p.z) / 1100 }; }),
    holes = read(HOLES),
    bolts = read(BOLTS),
    // The part of the deck that the opening view shows is taken from the picture alone.
    seen = (x, z) => z < -7.5 && Math.abs(x) < -z * 0.75 + 1 && z > -21,
    all = [...holes, ...bolts];
  for (let i = -34; i < 35; i += 0.9)
    for (let j = -30; j < 17; j += 0.9) {
      const x = i + (rand(i, j, 1) - 0.5) * 0.6,
        z = j + (rand(i, j, 2) - 0.5) * 0.6,
        [u0, v] = plate(x, z),
        row = Math.floor(v),
        u = row < -1 ? u0 + 0.5 * (((row % 2) + 2) % 2) : u0,
        du = Math.min(u - Math.floor(u), Math.ceil(u) - u) * 5.6,
        dv = Math.min(v - Math.floor(v), Math.ceil(v) - v) * 4.6;
      // Near the corners of a plate, never on a seam, never two together.
      if (seen(x, z) || z < edge(x) + 1 || du < 0.55 || du > 1.25 || dv < 0.5 || dv > 1.3 || rand(i, j, 3) < 0.35) continue;
      if (all.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < 6)) continue;
      const bolt = rand(i, j, 4) < 0.38,
        o = { x, z, r: bolt ? 0.17 + 0.05 * rand(i, j, 5) : 0.3 };
      (bolt ? bolts : holes).push(o);
      all.push(o);
    }
  return { holes, bolts };
}
export const FEET = [spot(166, 936), spot(289, 945)];
