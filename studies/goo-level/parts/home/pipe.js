// The half-pipe of the chute, in pieces of about 20 m, with rolled lilac lips, seams, and slime left at its sides.
// It is carried by posts where nothing passes below, near the tank by struts from the glass, else by nothing: no post ever stands in the lane below or in the camera's way.
import { box, face, melted, rnd } from '../../view/shapes/melted.js';

const { sin, cos, PI, min, max, hypot, floor, abs, atan2, exp, sqrt } = Math;

const id = 'slide';
// How high its sides are.
const H = 1.15;
// The middle of the big tank.
const TANK_X = 0;
const TANK_Z = -130;

// => [{ g, x, y, z, s: metres to its middle }]
export function layPipe(ctx) {
  return ctx.L.chute.runs.flatMap((r, n) => {
    const count = max(1, Math.round((r.line.length - 1) / 20));
    return Array.from({ length: count }, (_, c) => layPiece(ctx, pieceOf(ctx, r, n, c, count)));
  });
}

// The c-th of so many pieces of the n-th run.
// at(u): [x, y, z, across x, across z] at u from 0 to 1. put(u, o, y): a point from its middle, o metres to the right, y up.
function pieceOf(ctx, r, n, c, count) {
  const { runs, wide } = ctx.L.chute;
  const N = r.line.length - 1;
  const i0 = floor((c * N) / count);
  const i1 = floor(((c + 1) * N) / count);
  const at = (u) => {
    const f = i0 + u * (i1 - i0);
    const i = min(N - 1, floor(f));
    const k = f - i;
    const a = r.line[i];
    const b = r.line[i + 1];
    return a.map((q, j) => q + (b[j] - q) * k);
  };
  const middle = at(0.5).slice(0, 3);
  return {
    r,
    n,
    c,
    count,
    at,
    middle,
    put(u, o, y) {
      const p = at(u);
      return [p[0] + p[3] * o - middle[0], p[1] + y - middle[1], p[2] + p[4] * o - middle[2]];
    },
    wide,
    steps: i1 - i0,
    long: (i1 - i0) * hypot(r.line[i0 + 1][0] - r.line[i0][0], r.line[i0 + 1][2] - r.line[i0][2]),
    from: r.from + (i0 / N) * (r.to - r.from),
    to: r.from + (i1 / N) * (r.to - r.from),
    isFirst: c === 0,
    isLast: c === count - 1,
    hole: n === runs.length - 1 ? null : n === 1 || r.upper ? 1e3 : r.to,
  };
}

function layPiece(ctx, piece) {
  const { r, n, c, count, middle } = piece;
  const bed = bedOf(ctx, piece);
  const parts = [];
  for (const s of [-1, 1]) parts.push(...sideOf(ctx, piece, s));
  parts.push(underside(ctx, piece), ...seam(ctx, piece), ...stay(ctx, piece));
  if (piece.isLast) parts.push(...openEnd(ctx, piece, 1, false));
  if (piece.isFirst && n > 0) parts.push(...openEnd(ctx, piece, 0, true));
  const g = ctx.moving(id, parts);
  const ground = new ctx.T.Mesh(bed.geometry, ctx.mats.glaze);
  ground.name = 'glaze';
  ground.receiveShadow = ground.castShadow = true;
  g.add(ground);
  g.position.set(...middle);
  g.visible = false;
  const [x, y, z] = middle;
  return { g, x, y, z, s: r.from + ((c + 0.5) / count) * (r.to - r.from) };
}

// Across the trough, v from 0 to 1: flat where he runs, then up in a round bend.
function across({ wide }, v) {
  const w = wide / 2 + 0.2;
  const o = (v * 2 - 1) * (w + 0.75);
  const a = max(0, abs(o) - w + 0.45) / 1.2;
  return [Math.sign(o) * (abs(o) - 0.42 * a * a), H * a ** 2.1];
}

function bedOf({ T, shape: K }, piece) {
  const { put, steps: m, from, to, hole } = piece;
  const bed = face(
    K.skin(
      'glaze',
      'bed',
      (u, v) => {
        const [o, y] = across(piece, v);
        return put(u, o, y);
      },
      m,
      26,
    ),
    13 * (m + 1) + (m >> 1),
    [0, 1, 0],
  );
  const { count } = bed.geometry.attributes.position;
  const run = new Float32Array(count * 3);
  for (let j = 0; j < count; j++) {
    const row = floor(j / (m + 1));
    const u = (j % (m + 1)) / m;
    const s = from + (to - from) * u;
    run[j * 3] = s;
    run[j * 3 + 1] = across(piece, row / 26)[0];
    run[j * 3 + 2] = hole === null ? 99 : hole - s;
  }
  bed.geometry.setAttribute('aRun', new T.BufferAttribute(run, 3));
  return bed;
}

// s: -1 its left side, 1 its right.
function sideOf(ctx, piece, s) {
  const { shape: K } = ctx;
  const { at, put, steps: m, long } = piece;
  const q = at(0.5);
  const e = across(piece, 0.5 + s * 0.5)[0];
  const back = face(
    K.skin(
      'violet',
      'back',
      (u, v) => put(u, e - s * 0.05 * v + s * 0.14 * sin(v * PI * 0.5) - s * v * v * 0.9, H - v * (H + 0.62)),
      m,
      8,
    ),
    3 * (m + 1) + (m >> 1),
    [q[3] * s, 0, q[4] * s],
  );
  const lip = melted(
    K,
    'lilac',
    (u) => {
      const p = at(u);
      return [...put(u, e - s * 0.02, H + 0.03), p[3] * s, p[4] * s];
    },
    long,
    {},
  );
  return [back, lip, ...slimeLeft(ctx, piece, s)];
}

// What the slime left, up at the side where nobody runs: here and there a fat sheet that creeps down from under the lip in round lobes, or one tongue alone.
function slimeLeft({ shape: K }, piece, s) {
  const { n, c, at, put, long } = piece;
  const luck = rnd(n * 9 + c * 3 + s);
  const isSheet = luck < 0.3;
  if (!isSheet && luck <= 0.72) return [];
  const l = min(long - 1, isSheet ? 5 + 5 * rnd(c + n * 4) : 1.1);
  const x0 = 0.5 + (long - 1 - l) * rnd(c * 5 + s + n);
  const M = Math.round(l * (isSheet ? 5 : 11));
  const phase = rnd(c + 40) * 6;
  const lobes = (x) =>
    0.42 + 0.3 * (0.5 + 0.5 * sin(x * 3.3 + phase)) ** 1.4 * (0.6 + 0.4 * sin(x * 0.9 + phase)) + 0.05 * sin(x * 1.3);
  const reach = (x) => {
    const e = min(x, l - x) / (isSheet ? 0.7 : l / 2);
    const end = sqrt(max(0, 1 - (1 - min(1, e)) ** 2));
    return max(0.02, end * (isSheet ? lobes(x) : 0.95));
  };
  const q = at(0.5);
  return [
    face(
      K.skin(
        'slime',
        'left',
        (u, v) => {
          const d = reach(u * l);
          const t = v * d;
          const r = min(d, 0.2);
          const h =
            (0.06 + 0.13 * min(1, d / 0.6)) *
            sqrt(max(0, 1 - (1 - min(1, t / r)) ** 2)) *
            (0.72 + 0.28 * exp(-((t / 0.3 - 0.6) ** 2) * 2));
          const [o, y] = across(piece, 0.5 + s * (0.489 - (d - t) / 6.9));
          return put((x0 + u * l) / long, o - s * h * 0.55, y + h * 0.85 - (v === 0 ? 0.02 : 0));
        },
        M,
        10,
      ),
      4 * (M + 1) + (M >> 1),
      [-q[3] * s, 1, -q[4] * s],
    ),
  ];
}

function underside({ shape: K }, { put, steps: m, wide }) {
  const w = wide / 2 + 0.2;
  return face(
    K.skin('violet', 'under', (u, v) => put(u, (v * 2 - 1) * (w - 0.5), -0.55 - 0.12 * cos((v - 0.5) * PI)), m, 6),
    3 * (m + 1) + (m >> 1),
    [0, -1, 0],
  );
}

// Where one piece meets the next.
function seam({ shape: K }, { at, middle, wide }) {
  const p = at(0);
  const yaw = atan2(p[3], p[4]) - PI / 2;
  const here = K.at(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2], 0, yaw, 0);
  return [
    box(K, 'violet', 0, -0.36, 0, wide + 1.6, 0.5, 0.34, { bevel: 0.08, at: here }),
    box(K, 'violet', 0, 0.002, 0.06, wide - 0.5, 0.008, 0.07, { bevel: 0.002, at: here }),
    ...[-1, 1].map((s) => box(K, 'violet', s * (wide / 2 + 0.92), 0.36, 0, 0.3, 1.7, 0.4, { bevel: 0.09, at: here })),
  ];
}

// What carries it: a post under every second piece, beside the tank an arm from the glass, like under the ledges.
function stay(ctx, piece) {
  const q = piece.at(piece.isFirst ? 0.12 : 0);
  const l = hypot(q[0] - TANK_X, q[2] - TANK_Z);
  if (l > 24) {
    const isPost = (piece.c % 2 === 1 || piece.isFirst) && isClear(ctx.L, q[0], q[1], q[2]);
    return isPost ? [post(ctx, piece, q)] : [];
  }
  return l > 14 && !isLedgeBelow(ctx.L, q) ? [arm(ctx, piece, q, l)] : [];
}

// May something stand here, down to the slime? Not where the way goes on below, not through a floor, not in the first picture's way.
function isClear(L, x, y, z) {
  for (const r of L.chute.runs)
    for (let i = 0; i < r.line.length; i += 2) {
      const q = r.line[i];
      if (q[1] < y - 1.5 && hypot(q[0] - x, q[2] - z) < 4.6) return false;
    }
  for (const q of L.solids)
    if (
      q.skin !== 'chute' &&
      !(q.skin === 'hidden' && q.reach > 8) &&
      q.top < y + 1 &&
      q.reach < 60 &&
      hypot(q.x - x, q.z - z) < q.reach + 1 &&
      q.probe(x, z) < 0.9
    )
      return false;
  return !L.friends.some((f) => hypot(f.x - x, f.z - z) < 2);
}

function isLedgeBelow(L, q) {
  return L.solids.some(
    (g) =>
      g.partId === 'p6' &&
      g.on !== false &&
      g.skin !== 'hidden' &&
      g.reach < 4 &&
      abs(g.top - q[1] + 2) < 4 &&
      hypot(g.x - q[0] * 0.75, g.z - (TANK_Z + (q[2] - TANK_Z) * 0.75)) < g.reach + 1,
  );
}

function post({ shape: K }, { middle }, q) {
  const b = new K.Board();
  b.turned(
    [
      [0, -44],
      [0.46, -44],
      [0.38, -2.2],
      [0.7, -1.4, 0.7],
      [1.1, -0.8, 1],
      [1.1, -0.6],
      [0, -0.6],
    ],
    24,
    { at: K.at(q[0] - middle[0], q[1] - middle[1], q[2] - middle[2]) },
  );
  return b.take('violet');
}

function arm({ shape: K }, { middle }, q, l) {
  const b = new K.Board();
  const dx = (q[0] - TANK_X) / l;
  const dz = (q[2] - TANK_Z) / l;
  // d metres from the middle of the tank
  const w = (d, y) => [TANK_X + dx * d - middle[0], q[1] + y - middle[1], TANK_Z + dz * d - middle[2]];
  b.hose([w(l + 1.2, -0.75), w(l - 1.6, -0.8), w(l - 4.4, -1.7), w(11.6, -3.6), w(10.1, -3.9)], 0.2, 12, {
    steps: 16,
  });
  b.turned(
    [
      [0, 0],
      [0.6, 0],
      [0.6, 0.16, 1],
      [0.3, 0.3],
      [0, 0.3],
    ],
    20,
    { at: K.at(...w(10.05, -3.9), 0, atan2(dx, dz), 0).multiply(K.at(0, 0, 0, PI / 2, 0, 0)) },
  );
  return b.take('violet');
}

// An open end: a striped steel lip, so that a jump is seen in time.
function openEnd({ shape: K }, { at, middle, wide }, u, isBack) {
  const b = new K.Board();
  const e = at(u);
  const yaw = atan2(e[3], e[4]) - PI / 2 + (isBack ? PI : 0);
  const here = K.at(e[0] - middle[0], e[1] - middle[1], e[2] - middle[2], 0, yaw, 0);
  for (let i = 0; i < 7; i++) b.box((i - 3) * 0.72, 0.012, -0.42, 0.34, 0.02, 0.62, { bevel: 0.006, at: here.clone() });
  const stripes = b.take('amber');
  b.box(0, -0.24, -0.05, wide + 0.4, 0.44, 0.24, { bevel: 0.09, at: here });
  return [stripes, b.take('cream')];
}
