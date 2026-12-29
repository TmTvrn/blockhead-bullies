// The line of the chute: smooth through its points, in steps of half a metre, and the pieces it lies on.

const { sin, cos, PI, min, max, hypot, floor } = Math;

export const WIDE = 5;

export function clamp(x, a, b) {
  return max(a, min(b, x));
}

export function soft(x) {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
}

// Round the tank, in degrees.
function round(deg, r, y) {
  return [r * sin((deg * PI) / 180), -130 + r * cos((deg * PI) / 180), y];
}

// [x, z, y]
export const PATH = [
  round(55, 9.8, 86.6),
  round(40, 13.6, 86.1),
  round(16, 17, 85.4),
  round(-15, 18, 84.4),
  round(-50, 18, 83.2),
  round(-90, 18, 81.8),
  round(-130, 18, 80.4),
  round(-170, 18, 79),
  round(-210, 18, 77.7),
  round(-250, 18, 76.4),
  round(-290, 18, 75.2),
  round(-325, 18, 74.4),
  round(-360, 18, 73.6),
  round(-395, 18, 72.8),
  round(-430, 18, 72.2),
  round(-470, 18, 71.6),
  round(-506, 18.6, 71),
  round(-545, 18.2, 70.8),
  round(-578, 18.8, 70.4),
  [31, -150.8, 69.7],
  [46, -153.5, 69.2],
  [58, -152, 68.6],
  [66.5, -144, 67.9],
  [66, -133, 67.2],
  [57, -126.6, 66.5],
  [46, -128, 65.9],
  [40.6, -136.5, 65.3],
  [45, -143.4, 64.8],
  [55, -141, 64],
  [64, -133.4, 62.8],
  [68.4, -122, 60.8],
  [68.6, -111, 58.4],
  [67, -101, 55.8],
  [61, -93, 53.4],
  [51, -90.6, 51.6],
  [40, -90.6, 50.4],
  [29, -90.6, 49.2],
  [18.5, -89, 47.8],
  [11.4, -81.5, 46],
  [10.4, -70, 43.4],
  [10.4, -57, 40.4],
  [10.6, -44, 37.8],
  [11.6, -31, 36],
  [14, -18, 35],
  [15.4, -5, 34.2],
  [12.8, 7, 33.6],
  [5, 14.6, 33.2],
  [-4, 14.4, 33],
];

// A curve through all points, 40 steps from one to the next.
function curveThrough(points) {
  const fine = [];
  for (let i = 0; i < points.length - 1; i++) {
    const q = (j) => points[clamp(j, 0, points.length - 1)];
    for (let n = 0; n < 40; n++) {
      const u = n / 40;
      const f = (a) => {
        const [p, b, c, d] = [q(i - 1)[a], q(i)[a], q(i + 1)[a], q(i + 2)[a]];
        return 0.5 * (2 * b + (c - p) * u + (2 * p - 5 * b + 4 * c - d) * u * u + (3 * b - p - 3 * c + d) * u * u * u);
      };
      fine.push([f(0), f(1), f(2)]);
    }
  }
  fine.push(points.at(-1));
  return fine;
}

const STEP = 0.5;
const fine = curveThrough(PATH);
const far = [0];
for (let i = 1; i < fine.length; i++)
  far.push(far[i - 1] + hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
const marks = PATH.map((_, i) => far[min(far.length - 1, i * 40)]);

export const ALL = far.at(-1);
const N = floor(ALL / STEP);

function evenSteps() {
  const even = [];
  for (let i = 0, j = 0; i <= N; i++) {
    const s = i * STEP;
    while (j < far.length - 2 && far[j + 1] < s) j++;
    const u = (s - far[j]) / (far[j + 1] - far[j]);
    const a = fine[j];
    const b = fine[j + 1];
    even.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]);
  }
  return even;
}
const even = evenSteps();

// The path at s: { x, y, z, dx, dz } with (dx, dz) the way it runs; o metres to the right of the middle.
export function pathAt(s, o = 0, out = {}) {
  const f = clamp(s / STEP, 0, N - 0.001);
  const i = floor(f);
  const u = f - i;
  const a = even[i];
  const b = even[i + 1];
  const c = even[max(0, i - 1)];
  const d = even[min(N, i + 2)];
  const x = d[0] - c[0];
  const z = d[1] - c[1];
  const l = hypot(x, z);
  out.dx = x / l;
  out.dz = z / l;
  out.x = a[0] + (b[0] - a[0]) * u - out.dz * o;
  out.z = a[1] + (b[1] - a[1]) * u + out.dx * o;
  out.y = a[2] + (b[2] - a[2]) * u;
  return out;
}

// How far it is to a point of the path: metres(12.5) = half way between point 12 and 13.
export function metres(i) {
  return marks[floor(i)] + (marks[min(marks.length - 1, floor(i) + 1)] - marks[floor(i)]) * (i % 1);
}

// The end of a piece goes up by so much over its last metres.
function up(to, by, over = 22) {
  return (s) => by * soft((s - (to - over)) / over);
}

const gap1 = metres(5.2);
const gap2 = metres(31.2);
const gap3 = metres(40.1);
const HIGH = 3.3;

// The second time round there are two lanes: one jumps on, or drops to the lane below.
export const FORK = metres(10.6);
export const JOIN = metres(14.4);

export const RUNS = [
  { from: 0, to: gap1, lift: up(gap1, 1.1) },
  { from: gap1 + 7, to: FORK, lift: up(FORK, HIGH, 34) },
  { from: FORK + 0.6, to: gap2, lift: up(gap2, 1.2) },
  { from: FORK + 8, to: JOIN, lift: () => HIGH, upper: true },
  { from: gap2 + 7, to: gap3, lift: up(gap3, 1.8) },
  { from: gap3 + 9, to: ALL - 0.5, lift: up(ALL, 0.7, 7) },
].map((r) => ({ ...r, line: lineOf(r) }));

// A piece is laid in ramps of about 4 m.
export function rampsOf(r) {
  return max(2, Math.round((r.to - r.from) / 4));
}

// Four points a ramp, for the picture: [x, y, z, across x, across z].
function lineOf(r) {
  const n = rampsOf(r) * 4;
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = r.from + (i / n) * (r.to - r.from);
    const p = pathAt(s);
    return [p.x, p.y + r.lift(s), p.z, -p.dz, p.dx];
  });
}

export const GAPS = [
  [gap1, gap1 + 7],
  [gap2, gap2 + 7],
  [gap3, gap3 + 9],
];

export function runAt(s, upper) {
  return RUNS.find((q) => !!q.upper === !!upper && s >= q.from && s <= q.to);
}

export function heightAt(s, upper) {
  const r = runAt(s, upper);
  return pathAt(s).y + (r ? r.lift(s) : 0);
}

// Nobody is set down in a hole, or so near before one that he cannot jump: behind it, then.
export function pastTheGaps(s) {
  let back = s;
  for (const g of GAPS) if (back > g[0] - 10 && back < g[1] + 2) back = g[1] + 2;
  return back;
}
