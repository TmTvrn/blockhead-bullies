// His two hands: soft vinyl gloves that really close, and turned steel cuffs with a pink roll.
// One glove mesh goes through every pose: a round palm, three straight fingers and a thumb, each a soft tube on a bending line.
// Where they touch they press flat against each other, which makes the folds.
// The poses are worked out once and handed to the graphics card as morph targets, so closing is smooth and free.
// Space: his left hand (+x), hanging, thumb towards his body (-x), palm at the back (-z). Units: 100 px of the sheet.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mesh } from '../shared/solid.js';
import { edges } from '../shared/edges.js';
import { makePortal } from './portal.js';
import { bolt } from './body.js';
import { long2, long3 } from './long.js';

const { PI, abs, cos, exp, hypot, max, min, sin } = Math;
const mix = (a, b, t) => a + (b - a) * t,
  clamp = (x) => max(0, min(1, x)),
  smooth = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x)),
  // 0 far below nothing, x far above it, round in between.
  ramp = (x, k) => (x <= -k ? 0 : x >= k ? x : ((x + k) * (x + k)) / (4 * k));

// ---- poses
// Three straight fingers of one family, from the thumb's side outwards, then the thumb. The hand is drawn upright and then leans into the arm's line.
// Each: [root], [direction it leaves the palm in], [its back], length, bend at the knuckle, bend at the joint, [radius at root and tip]
const FINGER = {
  open: [
    [[-0.268, -0.195, 0.02], [-0.13, -1, 0], [0, 0, 1], 0.425, 0.1, 0.24, [0.122, 0.144]],
    [[0, -0.215, 0.025], [0, -1, 0], [0, 0, 1], 0.49, 0.1, 0.24, [0.124, 0.147]],
    [[0.268, -0.195, 0.02], [0.13, -1, 0], [0, 0, 1], 0.425, 0.1, 0.24, [0.12, 0.142]],
    [[-0.25, 0.055, 0], [-0.9, -0.43, -0.04], [-0.45, 0.85, 0.25], 0.44, 0.2, -0.3, [0.132, 0.164]],
  ],
  loose: [
    [[-0.26, -0.17, 0.05], [-0.08, -1, 0.04], [0, 0, 1], 0.47, 0.75, 0.95, [0.13, 0.143]],
    [[0, -0.19, 0.06], [0, -1, 0.04], [0, 0, 1], 0.51, 0.9, 1.1, [0.132, 0.145]],
    [[0.26, -0.17, 0.05], [0.08, -1, 0.04], [0, 0, 1], 0.46, 1.02, 1.25, [0.128, 0.141]],
    [[-0.25, 0.03, -0.06], [-0.62, -0.68, -0.38], [-0.7, 0.5, 0.3], 0.44, 0.2, 0.15, [0.142, 0.166]],
  ],
  shut: [
    [[-0.255, -0.12, 0.1], [-0.07, -1, 0.06], [-0.14, 0, 1], 0.61, 1.5, 1.5, [0.153, 0.158]],
    [[0, -0.15, 0.14], [0, -1, 0.08], [0, 0, 1], 0.65, 1.5, 1.5, [0.157, 0.162]],
    [[0.255, -0.11, 0.1], [0.07, -1, 0.06], [0.06, 0, 1], 0.6, 1.5, 1.5, [0.151, 0.156]],
    [[-0.33, 0.0, -0.05], [-0.25, -0.55, -0.79], [-0.95, 0.1, -0.25], 0.45, 0.45, 0.5, [0.15, 0.164]],
  ],
  fist: [
    [[-0.26, -0.115, 0.115], [-0.1, -1, 0.06], [-0.2, 0, 1], 0.62, 1.66, 1.75, [0.17, 0.168]],
    [[0, -0.155, 0.165], [0, -1, 0.08], [0, 0, 1], 0.67, 1.66, 1.75, [0.176, 0.172]],
    [[0.26, -0.105, 0.115], [0.1, -1, 0.06], [0.12, 0, 1], 0.6, 1.66, 1.75, [0.167, 0.165]],
    [[-0.325, -0.01, -0.08], [-0.2, -0.52, -0.85], [-1, 0.1, 0], 0.44, 0.9, 0.8, [0.153, 0.164]],
  ],
  // Closed around a bar that runs along x.
  bar: [
    [[-0.257, -0.1, 0.1], [0, -1, 0.14], [-0.2, 0, 1], 0.8, 1.6, 1.45, [0.156, 0.16]],
    [[0, -0.11, 0.11], [0, -1, 0.14], [0, 0, 1], 0.82, 1.6, 1.45, [0.158, 0.162]],
    [[0.257, -0.1, 0.1], [0, -1, 0.14], [0, 0, 1], 0.79, 1.6, 1.45, [0.154, 0.158]],
    [[-0.33, 0.02, -0.1], [-0.12, -0.42, -0.9], [-1, 0.1, 0], 0.54, 0.5, 1.2, [0.154, 0.16]],
  ],
};
export const BAR = { at: [0, -0.24, -0.16], axis: [1, 0, 0], r: 0.09 };
// The palm, a round block: [middle], [half sizes], how round, how deep its hollow is, how far the back puffs out.
const PALM = {
  open: [[0, -0.08, 0], [0.37, 0.235, 0.195], 0.19, 0.07, 0.075],
  loose: [[0, -0.07, 0.02], [0.375, 0.23, 0.22], 0.215, 0.05, 0.05],
  shut: [[0, -0.07, 0.045], [0.365, 0.265, 0.275], 0.26, 0, 0],
  fist: [[0, -0.05, 0.055], [0.35, 0.28, 0.305], 0.278, 0, 0],
  bar: [[0, -0.05, 0.08], [0.395, 0.25, 0.22], 0.2, 0, 0],
};
const WRIST = {
  open: [[-0.115, 0.27, -0.005], 0.4],
  loose: [[-0.05, 0.25, 0], 0.18],
  fist: [[0, 0.235, 0], 0],
  bar: [[0, 0.235, 0], 0],
};
const LEAN = { open: 0.17, loose: 0.08, shut: 0, fist: 0, bar: 0 };
// Every pose: how closed, which path (0 fist, 1 bar).
const LOOSE = 0.55,
  POSES = [
    [0, 0],
    [0.14, 0],
    [0.28, 0],
    [0.42, 0],
    [0.55, 0],
    [0.66, 0],
    [0.78, 0],
    [0.89, 0],
    [1, 0],
    [0.78, 1],
    [1, 1],
  ],
  STEPS = [
    [
      [0, 'open'],
      [LOOSE, 'loose'],
      [0.8, 'shut'],
      [1, 'fist'],
    ],
    [
      [0, 'open'],
      [LOOSE, 'loose'],
      [1, 'bar'],
    ],
  ];
const blend = (a, b, k) => (typeof a === 'number' ? mix(a, b, k) : a.map((v, i) => blend(v, b[i], k)));
const between = (table, t, path) => {
  const l = STEPS[path].filter(([, n]) => n in table),
    i = max(
      1,
      l.findIndex(([u]) => u >= t),
    );
  return blend(table[l[i - 1][1]], table[l[i][1]], (t - l[i - 1][0]) / (l[i][0] - l[i - 1][0]));
};

const N = 20,
  BACK = 0.3; // the line goes on straight into the palm
const V = (a) => new T.Vector3(...a);
function digit([root, dir, back, long, knuckle, joint, [ra, rb]], taper = 0) {
  const A = V(dir).normalize(),
    B = V(back).addScaledVector(A, -V(back).dot(A)).normalize(),
    S = new T.Vector3().crossVectors(A, B),
    P = [V(root)],
    turn = (s) => knuckle * smooth(0.0, 0.62, s) + joint * smooth(0.38, 1.0, s),
    line = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N,
      f = turn(s),
      D = A.clone().multiplyScalar(cos(f)).addScaledVector(B, -sin(f)),
      U = B.clone().multiplyScalar(cos(f)).addScaledVector(A, sin(f)),
      p = i
        ? line[i - 1].p
            .clone()
            .addScaledVector(A, cos(turn(s - 0.5 / N)) * (long / N))
            .addScaledVector(B, -sin(turn(s - 0.5 / N)) * (long / N))
        : P[0];
    line.push({
      p,
      D,
      U,
      r: mix(ra, rb, smooth(0.1, 0.8, s)),
      k: (turn(min(1, s + 0.02)) - turn(max(0, s - 0.02))) / (0.04 * long),
    });
  }
  const at = (s) => {
    if (s <= 0) return { p: line[0].p.clone().addScaledVector(A, s * long), D: A, U: B, r: ra * (1 + s * taper), k: 0 };
    const x = min(s, 1) * N,
      i = min(N - 1, Math.floor(x)),
      f = x - i,
      a = line[i],
      b = line[i + 1];
    return {
      p: a.p.clone().lerp(b.p, f),
      D: a.D.clone().lerp(b.D, f).normalize(),
      U: a.U.clone().lerp(b.U, f).normalize(),
      r: mix(a.r, b.r, f),
      k: mix(a.k, b.k, f),
    };
  };
  // The line as bare numbers, for near(): its points, the way from each to the next, and that length squared.
  const F = new Float64Array(line.flatMap(({ p }) => [p.x, p.y, p.z])),
    U = new Float64Array(N * 3),
    LL = new Float64Array(N);
  for (let k = 0; k < N * 3; k++) U[k] = F[k + 3] - F[k];
  for (let i = 0; i < N; i++) LL[i] = U[i * 3] * U[i * 3] + U[i * 3 + 1] * U[i * 3 + 1] + U[i * 3 + 2] * U[i * 3 + 2];
  // Where the straight bit in the palm begins, for each length that is asked for.
  const tails = new Map(),
    tail = (from) => tails.get(from) ?? tails.set(from, at(from).p).get(from);
  // A ball around all of it, skin and all.
  const box = new T.Box3().setFromPoints([tail(-BACK), ...line.map((l) => l.p)]),
    mid = box.getCenter(new T.Vector3()),
    wide = max(...[tail(-BACK), ...line.map((l) => l.p)].map((p) => p.distanceTo(mid))) + max(ra, rb) + 1e-6;
  const d = {
    S,
    at,
    slide: 1,
    // Where on the line the last answer of near() lies.
    s: 0,
    // Is all of it surely further away than that? Then nobody has to ask how far exactly.
    beyond(q, far) {
      const x = q.x - mid.x,
        y = q.y - mid.y,
        z = q.z - mid.z,
        r = far + wide;
      return r <= 0 || x * x + y * y + z * z > r * r;
    },
    // The distance to its skin. The nearest place on the line, from 0 to 1 and below 0 inside the palm, stays in `s`.
    near(q, from = -BACK, to = 1) {
      const { x, y, z } = q;
      let best = 1e9,
        s = 0;
      if (from < 0) {
        const e = tail(from),
          ux = F[0] - e.x,
          uy = F[1] - e.y,
          uz = F[2] - e.z,
          px = x - e.x,
          py = y - e.y,
          pz = z - e.z,
          m = (px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz),
          t = m < 0 ? 0 : m > 1 ? 1 : m,
          ex = px - ux * t,
          ey = py - uy * t,
          ez = pz - uz * t;
        best = ex * ex + ey * ey + ez * ez;
        s = from + (0 - from) * t;
      }
      const a = min(1 - 1e-6, max(0, from)) * N,
        b = max(0, min(1, to)) * N;
      // Starts and ends exactly where asked, so that nothing jumps.
      for (let i = Math.floor(a), k = i * 3; i < b; i++, k += 3) {
        const u = max(0, a - i),
          v = min(1, b - i),
          whole = u === 0 && v === 1;
        let ax = F[k],
          ay = F[k + 1],
          az = F[k + 2],
          ux = U[k],
          uy = U[k + 1],
          uz = U[k + 2],
          ll = LL[i];
        if (!whole) {
          const bx = ax + ux * v,
            by = ay + uy * v,
            bz = az + uz * v;
          ax += ux * u;
          ay += uy * u;
          az += uz * u;
          ux = bx - ax;
          uy = by - ay;
          uz = bz - az;
          ll = ux * ux + uy * uy + uz * uz;
        }
        const px = x - ax,
          py = y - ay,
          pz = z - az,
          m = (px * ux + py * uy + pz * uz) / ll,
          t = m < 0 ? 0 : m > 1 ? 1 : m,
          ex = px - ux * t,
          ey = py - uy * t,
          ez = pz - uz * t,
          e = ex * ex + ey * ey + ez * ez;
        if (e < best) {
          const sa = whole ? i / N : (i + u) / N;
          best = e;
          s = sa + ((whole ? (i + 1) / N : (i + v) / N) - sa) * t;
        }
      }
      d.s = s;
      return Math.sqrt(best) - (s <= 0 ? ra * (1 + s * taper) : mix(ra, rb, smooth(0.1, 0.8, s)));
    },
  };
  return d;
}

// Signed distances. Two shapes run into each other over a width of k.
const join = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
const pose = (t, path = 0) => {
  const [wp, tilt] = between(WRIST, t, path),
    [c, half, round, hollow, puff] = between(PALM, t, path),
    lean = between(LEAN, t, path),
    pivot = V([-0.06, 0.2, 0]),
    Z = new T.Vector3(0, 0, 1),
    set = (p) => V(p).sub(pivot).applyAxisAngle(Z, lean).add(pivot).toArray(),
    way = (d) => V(d).applyAxisAngle(Z, lean).toArray(),
    wrist = new T.Matrix4().compose(V(wp), new T.Quaternion().setFromAxisAngle(Z, tilt), new T.Vector3(1, 1, 1)),
    un = wrist.clone().invert(),
    l = new T.Vector3(),
    digits = between(FINGER, t, path).map(([p, d, b, ...more]) =>
      digit([set(p), way(d), way(b), ...more], 1.5 * smooth(0.55, 1, t)),
    ),
    C = set(c),
    cs = cos(lean),
    sn = sin(lean);
  // A closing digit draws leather towards its root, so that none is stretched in one place.
  digits.forEach((d, i) => (d.slide = 1 - (i > 2 ? 0 : 0.16) * smooth(0.5, 1, t)));
  // Block and wrist, with a shallow bowl pressed into the inside of the open hand.
  const palm = (q) => {
    const dx = q.x - C[0],
      dy = q.y - C[1],
      x = dx * cs + dy * sn,
      y = dy * cs - dx * sn,
      z = q.z - C[2],
      ax = abs(x) - half[0] + round,
      ay = abs(y) - half[1] + round,
      az = abs(z) - half[2] + round,
      box = long3(max(ax, 0), max(ay, 0), max(az, 0)) + min(max(ax, ay, az), 0) - round;
    l.copy(q).applyMatrix4(un);
    const h = l.y - max(-0.13, min(0.2, l.y)),
      d =
        join(box, long3(l.x, h, l.z) - 0.283, 0.13) -
        (puff && puff * smooth(0, 0.14, z) * exp(-(x * x) / 0.075 - (y * y) / 0.05));
    if (!hollow) return d;
    return -join(-d, long3(x * 0.8, y, z + half[2] + 0.42 - hollow) - 0.42, 0.13);
  };
  // The groove the hem lies in: palm and thumb give way around it, so that its whole roll and its stitches stay in sight.
  const neck = (q) => {
    l.copy(q).applyMatrix4(un);
    return 0.062 - long2(max(0, long2(l.x, l.z) - 0.3), l.y + 0.052 - max(0, min(0.2, l.y + 0.052)));
  };
  const thumb = mix(0.17, 0.09, smooth(0.4, 0.8, t));
  return { t, path, digits, palm, neck, wrist, lean, C: V(C), melts: [0.055, 0.055, 0.055, thumb] };
};
const FROM = [0.5, 0.5, 0.5, 0.62]; // where on each digit its sleeve begins
// The skin over palm and finger roots of a pose, seen from point q. The far halves of the digits only lie against it: `own` says how
// much the asking point belongs to each digit, and only its own does it follow further out.
const ALL = [1, 1, 1, 1];
function skin(o, q, own = ALL) {
  let f = o.palm(q);
  for (const i of ORDER) {
    const d = o.digits[i],
      wide = o.melts[i];
    // Further off than the two run into each other it changes nothing.
    if (d.beyond(q, f + wide)) continue;
    const e = d.near(q, -BACK, mix(0.36, FROM[i] + 0.18, own[i]));
    f = join(f, e, mix(wide, 0.024, smooth(0.15, 0.42, d.s)));
  }
  return -join(-f, -o.neck(q), 0.05);
}
const ORDER = [3, 0, 1, 2]; // the thumb first

// ---- the glove: one net. Palm and finger roots come out of the open hand's field; from there on every digit is a clean sleeve of rings,
// sewn to the edge of that field. In every pose the rings lie on their bending line and the rest settles on the skin of that pose.
const AROUND = 20,
  ALONG = [0, 0.14, 0.28, 0.44, 0.62, 0.8, 1],
  CAP = [0.42, 0.82, 1.2],
  CELL = 0.047;
function glove() {
  const open = pose(0),
    unW = open.wrist.clone().invert(),
    q = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3(),
    index = [];
  const slope = (o, p, own, g) => {
    const e = 0.004,
      f = (x, y, z) => skin(o, q.set(p.x + x, p.y + y, p.z + z), own);
    return g.set(f(e, 0, 0) - f(-e, 0, 0), f(0, e, 0) - f(0, -e, 0), f(0, 0, e) - f(0, 0, -e)).normalize();
  };
  const onto = (o, p, own, much, times) => {
    for (let k = 0; k < times; k++) {
      const e = max(-0.05, min(0.05, skin(o, p, own)));
      p.addScaledVector(slope(o, p, own, w), -e * much);
    }
    return p;
  };
  // The root net.
  const X0 = [],
    used = new Map(),
    raw = mesh((p) => skin(open, q.set(...p)), [-0.8, -0.8, -0.45], [0.8, 0.5, 0.45], CELL),
    P0 = raw.attributes.position;
  for (let i = 0; i < raw.index.count; i += 3) {
    const t = [0, 1, 2].map((c) => raw.index.getX(i + c));
    if (t.every((k) => v.fromBufferAttribute(P0, k).applyMatrix4(unW).y > 0.03)) continue;
    if (
      t.some((k) =>
        open.digits.some((d, j) => {
          const e = d.near(v.fromBufferAttribute(P0, k));
          return d.s > FROM[j] - 0.07 && e < 0.022;
        }),
      )
    )
      continue;
    for (const k of t) {
      if (!used.has(k)) used.set(k, X0.push(new T.Vector3().fromBufferAttribute(P0, k)) - 1);
      index.push(used.get(k));
    }
  }
  const m = X0.length,
    ring = X0.map(() => new Set()),
    edge = new Map();
  for (let i = 0; i < index.length; i += 3)
    for (let a = 0; a < 3; a++) {
      const a0 = index[i + a],
        b0 = index[i + ((a + 1) % 3)];
      ring[a0].add(b0);
      ring[b0].add(a0);
      edge.has(b0 + '-' + a0) ? edge.delete(b0 + '-' + a0) : edge.set(a0 + '-' + b0, [a0, b0]);
    }
  const next = new Map(),
    loops = [];
  for (const [a, b] of edge.values()) next.has(a) ? next.get(a).push(b) : next.set(a, [b]);
  // Holes of neighbours may touch in one point: each comes off as a loop of its own.
  for (const start of next.keys())
    while (next.get(start).length) {
      const l = [start];
      for (;;) {
        const k = next.get(l.at(-1)).pop(),
          at = l.indexOf(k);
        if (at < 0) l.push(k);
        else {
          loops.push(l.splice(at + 1).concat(k));
          if (!l.length || !at) break;
        }
      }
    }
  const rim = new Set(),
    edged = new Set(),
    size = AROUND * (ALONG.length + CAP.length) + 1;
  open.digits.forEach((d, j) => {
    const from = m + j * size,
      rows = ALONG.length + CAP.length;
    for (let r = 0; r < rows; r++)
      for (let i = 0; i < AROUND; i++) {
        const a = from + r * AROUND + i,
          b = from + r * AROUND + ((i + 1) % AROUND);
        r < rows - 1 ? index.push(a, a + AROUND, b, b, a + AROUND, b + AROUND) : index.push(a, from + size - 1, b);
      }
  });
  const turn = (d, x) => {
    d.near(x);
    const a = d.at(d.s);
    v.subVectors(x, a.p);
    return Math.atan2(v.dot(d.S), -v.dot(a.U));
  };
  for (const l of loops) {
    const mid = l.reduce((a, k) => a.add(X0[k]), new T.Vector3()).divideScalar(l.length);
    if (mid.clone().applyMatrix4(unW).y > -0.03 && l.length > 12) {
      l.forEach((k) => rim.add(k));
      continue;
    }
    l.forEach((k) => edged.add(k));
    // Sew the edge to the first ring: around both at the same pace.
    const j = open.digits.map((d) => d.near(mid, 0, 1)).reduce((b, e, i, a) => (e < a[b] ? i : b), 0),
      d = open.digits[j],
      from = m + j * size,
      L = l.map((k) => [((turn(d, X0[k]) / (2 * PI)) * AROUND + AROUND) % AROUND, k]);
    // The edge runs with the holes of the net, the rings run the other way or the same: count its turn.
    let way = 0;
    L.forEach((e, i) => {
      const g = L[(i + 1) % L.length][0] - e[0];
      way += ((g + AROUND * 1.5) % AROUND) - AROUND / 2;
    });
    if (way < 0) L.reverse();
    const at = L.reduce((b, e, i) => (e[0] < L[b][0] ? i : b), 0),
      R = [...L.slice(at), ...L.slice(0, at)],
      nr = R.length;
    let a = 0,
      b = 0;
    while (a < nr || b < AROUND) {
      const ua = a < nr ? (a + 1 < nr ? R[a + 1][0] : R[0][0] + AROUND) : 1e9,
        ub = b < AROUND ? b + 1 : 1e9,
        A = R[a % nr][1],
        B = from + (b % AROUND);
      if (ua <= ub) index.push(A, B, R[++a % nr][1]);
      else index.push(A, B, from + (++b % AROUND));
    }
  }
  // Who hangs on whom, across the sewing too, and how long that bit of leather is in the open hand (filled in by the first pose).
  for (let i = 0; i < index.length; i += 3)
    for (let a = 0; a < 3; a++) {
      const p = index[i + a],
        q = index[i + ((a + 1) % 3)];
      if (p < m) ring[p].add(q);
      if (q < m) ring[q].add(p);
    }
  const around = ring.map((s) => [...s]),
    long = around.map((s) => new Float32Array(s.length));
  let cut = false;
  const n = m + 4 * size,
    hem = tube(0.274, 0.046, 8, 42).translate(0, -0.06, 0),
    hn = hem.attributes.position.count;
  index.push(...Array.from(hem.index.array, (k) => k + n));
  const frame = (o) => [new T.Vector3(cos(o.lean), sin(o.lean), 0), new T.Vector3(-sin(o.lean), cos(o.lean), 0)],
    reach = (o, dir) => {
      let a = 0,
        b = 0.8;
      for (let i = 0; i < 18; i++) {
        const c = (a + b) / 2;
        o.palm(q.copy(o.C).addScaledVector(dir, c)) < 0 ? (a = c) : (b = c);
      }
      return a;
    };
  // Where every point of the root net lives: on the wrist, on the palm (a direction from its middle), on the digits.
  const [ex, ey] = frame(open),
    place = X0.map((x, i) => {
      const f = open.digits.map((d) => {
          const e = d.near(x),
            { s } = d,
            a = d.at(s);
          v.subVectors(x, a.p);
          return {
            s,
            r: a.r,
            side: v.dot(d.S),
            back: v.dot(a.U),
            along: v.dot(a.D),
            w: smooth(-0.12, 0.2, s) * exp(-max(e, 0) / 0.04),
          };
        }),
        sum = f.reduce((a, b) => a + b.w ** 3, 0),
        most = max(...f.map((d) => d.w)),
        l = x.clone().applyMatrix4(unW),
        dir = x.clone().sub(open.C),
        far = dir.length();
      dir.divideScalar(far);
      for (const d of f) d.w = sum > 1e-9 ? (d.w ** 3 / sum) * most : 0;
      return {
        f,
        l,
        own: f.map((d) => smooth(0.25, 0.75, d.w)),
        rest: 1 - (sum > 1e-9 ? most : 0),
        wrist: rim.has(i) ? 1 : smooth(-0.19, -0.05, l.y),
        dir: [dir.dot(ex), dir.dot(ey), dir.z],
        over: far / reach(open, dir),
      };
    });
  const ONE = [0, 1, 2, 3].map((j) => ALL.map((_, i) => +(i === j)));
  const finish = (o) => {
    const X = [],
      M = [],
      [hx, hy] = frame(o),
      dir = new T.Vector3();
    place.forEach(({ f, l, rest, wrist, dir: [a, b, c], over }) => {
      const p = new T.Vector3();
      if (rest > 1e-4) {
        dir.set(0, 0, c).addScaledVector(hx, a).addScaledVector(hy, b);
        p.copy(o.C)
          .addScaledVector(dir, reach(o, dir) * over)
          .multiplyScalar(rest);
      }
      o.digits.forEach((d, i) => {
        const g = f[i];
        if (g.w < 1e-4) return;
        const at = d.at(g.s > 0 ? g.s * d.slide : g.s),
          k = at.r / g.r;
        p.addScaledVector(
          v
            .copy(at.p)
            .addScaledVector(d.S, g.side * k)
            .addScaledVector(at.U, g.back * k)
            .addScaledVector(at.D, g.along * k),
          g.w,
        );
      });
      X.push(p.lerp(v.copy(l).applyMatrix4(o.wrist), wrist));
    });
    const sleeves = [],
      round = [];
    o.digits.forEach((d, j) => {
      const row = (f, flat, up, u) => {
        for (let i = 0; i < AROUND; i++) {
          const a = (i / AROUND) * 2 * PI;
          let b = -cos(a) * flat * f.r;
          // On the inside of a bend the skin cannot pass the middle of the turn.
          if (b < 0 && f.k > 0.5) {
            const lim = 0.96 / f.k;
            b = -(-b - ramp(-b - lim, 0.03));
          }
          const p = f.p
              .clone()
              .addScaledVector(d.S, sin(a) * flat * f.r)
              .addScaledVector(f.U, b)
              .addScaledVector(f.D, up * f.r),
            k = 1 - smooth(0, 0.28, u);
          // Near the root it still shares the soft skin of the palm.
          if (k > 0.01) onto(o, p, ONE[j], k, 2);
          sleeves.push(p);
          round.push([
            ONE[j],
            new T.Vector3()
              .addScaledVector(d.S, sin(a) * flat)
              .addScaledVector(f.U, -cos(a) * flat)
              .addScaledVector(f.D, up)
              .normalize(),
            k,
          ]);
        }
      };
      for (const u of ALONG) row(d.at(mix(FROM[j] * d.slide, 1, u)), 1, 0, u);
      const f = d.at(1);
      for (const c of CAP) row(f, cos(c), sin(c), 1);
      sleeves.push(f.p.clone().addScaledVector(f.D, f.r));
      round.push([ONE[j], f.D.clone(), 0]);
    });
    // The root net is leather: every bit of it wants its length of the open hand back, so what has to give gives evenly, all the way
    // to the back of the hand. Its edge at the wrist is held. The open hand itself is only smoothed.
    const get = (j) => (j < m ? X[j] : sleeves[j - m]),
      TIMES = 14;
    for (let k = 0; k < TIMES; k++) {
      for (let times = cut ? 5 : 1; times--;) {
        const Y = X.map((x, i) => {
          if (rim.has(i) || (!cut && edged.has(i))) return x;
          const c = new T.Vector3(),
            l = around[i];
          let sum = 0;
          l.forEach((j, a) => {
            const y = get(j);
            if (!cut) {
              if (j < m) {
                c.add(y);
                sum++;
              }
              return;
            }
            const d = v.subVectors(y, x),
              now = d.length() || 1e-6,
              want = long[i][a],
              k = now > want ? 1 : 0.35;
            c.addScaledVector(d, 0.12 + 0.88 * k * (1 - want / now));
            sum++;
          });
          return cut ? x.clone().addScaledVector(c, 0.6 / sum) : x.clone().lerp(c.divideScalar(sum), 0.45);
        });
        Y.forEach((y, i) => (X[i] = y));
      }
      X.forEach((y, i) => {
        if (!rim.has(i)) onto(o, y, place[i].own, 1, k < TIMES - 1 ? 1 : 3);
      });
    }
    if (!cut) {
      around.forEach((l, i) => l.forEach((j, a) => (long[i][a] = X[i].distanceTo(get(j)))));
      cut = true;
    }
    X.forEach((x, i) => M.push(slope(o, x, place[i].own, new T.Vector3())));
    // What a curled finger lies on gives way under it, so the crease between them is a clean line.
    if (o.t > 0.5)
      X.forEach((x, i) => {
        if (rim.has(i) || edged.has(i)) return;
        const e = o.digits.reduce((m, d, j) => min(m, d.near(x, FROM[j] + (place[i].own[j] > 0.1 ? 0.2 : 0), 1)), 1);
        x.addScaledVector(M[i], -0.06 * smooth(0.012, -0.03, e) * (1 - place[i].own[3]));
      });
    sleeves.forEach((x, i) => {
      const [own, r, k] = round[i];
      X.push(x);
      M.push(k > 0.01 ? r.lerp(slope(o, x, own, w), k).normalize() : r);
    });
    const g = new T.BufferGeometry(),
      hg = hem.clone().applyMatrix4(o.wrist),
      a = new Float32Array((n + hn) * 3),
      b = new Float32Array((n + hn) * 3);
    X.forEach((x, i) => x.toArray(a, i * 3));
    M.forEach((x, i) => x.toArray(b, i * 3));
    a.set(hg.attributes.position.array, n * 3);
    b.set(hg.attributes.normal.array, n * 3);
    g.setAttribute('position', new T.BufferAttribute(a, 3));
    g.setAttribute('normal', new T.BufferAttribute(b, 3));
    g.setIndex(index);
    // Shade in the folds: how much of the way out of the skin is taken by something else.
    const c = new Float32Array((n + hn) * 3),
      p = new T.Vector3(),
      y = new T.Vector3(),
      un = o.wrist.clone().invert(),
      l = new T.Vector3();
    for (let i = 0; i < n + hn; i++) {
      p.fromArray(a, i * 3);
      w.fromArray(b, i * 3);
      let s = 0;
      for (const [h, k] of [
        [0.05, 0.42],
        [0.11, 0.33],
        [0.2, 0.25],
      ]) {
        y.copy(p).addScaledVector(w, h);
        let d = o.palm(y);
        for (const f of o.digits) if (!f.beyond(y, d)) d = min(d, f.near(y, -0.02));
        l.copy(y).applyMatrix4(un);
        d = min(d, long2(long2(l.x, l.z) - 0.3, l.y - 0.012) - 0.056);
        s += clamp((h - d) / h - 0.12) * k;
      }
      c.fill(1 - 0.68 * min(1, s * 1.15), i * 3, i * 3 + 3);
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    return g;
  };
  const all = POSES.map(([t, path]) => finish(pose(t, path))),
    g = all[0];
  relate(g);
  for (const k of ['position', 'normal', 'color']) {
    const zero = g.attributes[k].array;
    g.morphAttributes[k] = all.slice(1).map(
      (o) =>
        new T.BufferAttribute(
          o.attributes[k].array.map((v, i) => v - zero[i]),
          3,
        ),
    );
  }
  edges(g, 2.6, 9);
  return g;
}
function relate(g) {
  g.morphTargetsRelative = true;
  g.userData.tight = 7; // the fist
}

// ---- the glove as a page may carry it, because it takes seconds to work out (packed.js): `glove` = { shape, depths }
// Some depths in every pose, by which it is known again: whoever changes a pose or the palm changes them.
const depthsOf = () =>
  Float32Array.from(
    POSES.flatMap(([t, path], i) => {
      const o = pose(t, path),
        q = new T.Vector3();
      return [0.1, 0.4, 0.7, 1].map((r, k) => {
        const a = i + k * 2.4;
        return skin(o, q.set(cos(a) * r * 0.5, -0.15 - 0.3 * r * sin(a * 1.7), sin(a) * r * 0.4));
      });
    }),
  );
export const gloveToPack = () => ({ shape: glove(), depths: depthsOf() });
const NEAR = 2e-4; // another browser rounds the last digit of a sine another way
function gloveFrom(packed) {
  const now = packed && depthsOf();
  if (!now || !now.every((d, i) => abs(d - packed.depths[i]) < NEAR)) return glove();
  const g = packed.shape();
  relate(g);
  return edges(g, 2.6, 9);
}

// A round tube around y with `n` sides where it is seen, and two on the inside where it is not.
function tube(R, r, n, round) {
  const pos = [],
    nor = [],
    idx = [],
    m = n + 2,
    a = Array.from({ length: m }, (_, j) => (j <= n ? mix(-1.85, 1.85, j / n) : PI));
  for (let i = 0; i <= round; i++)
    for (let j = 0; j < m; j++) {
      const b = (i / round) * 2 * PI,
        x = cos(a[j]),
        y = sin(a[j]);
      pos.push((R + r * x) * sin(b), r * y, (R + r * x) * cos(b));
      nor.push(x * sin(b), y, x * cos(b));
      if (i < round) {
        const p = i * m + j,
          q = i * m + ((j + 1) % m);
        idx.push(p, p + m, q, q, p + m, q + m);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

// ---- the cuff, around y, away from the hand
// A turned part: corners [r, y, how round], sides stay straight and corners catch the light. A corner that hides in a groove needs
// no round: 0 shades it like the side before it, below 0 like the side after it.
function turned(corners, round) {
  const p = [],
    nor = [];
  const put = (x, y, a, b) => (p.push([x, y]), nor.push([a, b]));
  corners.forEach(([x, y, f = 0], i) => {
    const a = corners[i - 1],
      b = corners[i + 1],
      dir = (u, v) => {
        const l = hypot(v[0] - u[0], v[1] - u[1]) || 1;
        return [(v[0] - u[0]) / l, (v[1] - u[1]) / l];
      },
      d0 = dir(a ?? [x, y], a ? [x, y] : b),
      d1 = b ? dir([x, y], b) : d0;
    if (!f || !a || !b) return put(x, y, d0[1], -d0[0]);
    if (f < 0) return put(x, y, d1[1], -d1[0]);
    const turn = Math.acos(max(-1, min(1, d0[0] * d1[0] + d0[1] * d1[1]))),
      cut = f * Math.tan(turn / 2),
      n0 = [d0[1], -d0[0]],
      n1 = [d1[1], -d1[0]],
      s = Math.sign(d0[0] * d1[1] - d0[1] * d1[0]) || 1,
      cx = x - d0[0] * cut - n0[0] * f * s,
      cy = y - d0[1] * cut - n0[1] * f * s;
    for (const t of [0, 1]) {
      const u = [mix(n0[0], n1[0], t), mix(n0[1], n1[1], t)],
        l = hypot(...u);
      put(cx + (u[0] / l) * f * s, cy + (u[1] / l) * f * s, u[0] / l, u[1] / l);
    }
  });
  const pos = [],
    nrm = [],
    idx = [],
    m = p.length;
  for (let i = 0; i <= round; i++)
    for (let j = 0; j < m; j++) {
      const a = (i / round) * 2 * PI,
        s = sin(a),
        c = cos(a);
      pos.push(p[j][0] * s, p[j][1], p[j][0] * c);
      nrm.push(nor[j][0] * s, nor[j][1], nor[j][0] * c);
      if (i < round && j < m - 1) {
        const q = i * m + j;
        if (p[j][0] > 1e-6) idx.push(q, q + m, q + 1);
        if (p[j + 1][0] > 1e-6) idx.push(q + 1, q + m, q + m + 1);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return g;
}
// The way it was turned and brushed: around the axis. `tangent` says the same to three's own anisotropy.
function brushed(g) {
  const P = g.attributes.position,
    M = g.attributes.normal,
    a = [],
    t = [],
    d = new T.Vector3(),
    n = new T.Vector3();
  for (let i = 0; i < P.count; i++) {
    d.set(P.getZ(i), 0, -P.getX(i));
    if (d.lengthSq() < 1e-8) d.set(1, 0, 0);
    d.normalize();
    a.push(d.x, d.y, d.z);
    d.addScaledVector(n.fromBufferAttribute(M, i), -n.dot(d)).normalize();
    t.push(d.x, d.y, d.z, 1);
  }
  g.setAttribute('axisdir', new T.Float32BufferAttribute(a, 3));
  g.setAttribute('tangent', new T.Float32BufferAttribute(t, 4));
  return g;
}
// SETTLED shape, free to use: the jewel of his joints, shared by hands and ankles (makeCuff + makePortal). Its corners as [radius, height, how round], for an outer radius of 1,
// from the hand (or boot) side at y = 0 up to the open rim: a slim bead, a groove, a softly swollen band, a groove, a strong collar
// with a wide bevel, then the inner wall down to the goo.
const cuffProfile = [
  [0.8, 0.0],
  [0.955, 0.0, -1],
  [0.985, 0.03, 0.02],
  [0.985, 0.066, 0.012],
  [0.955, 0.09],
  [0.905, 0.094],
  [0.905, 0.116],
  [0.945, 0.12, -1],
  [0.968, 0.142, 0.015],
  [0.982, 0.25, 0.35],
  [0.968, 0.358, 0.015],
  [0.945, 0.38],
  [0.905, 0.384],
  [0.905, 0.406],
  [0.965, 0.41, -1],
  [1.0, 0.444, 0.012],
  [1.0, 0.566, 0.014],
  [0.945, 0.624, 0.014],
  [0.875, 0.624, 0.014],
  [0.81, 0.565],
  [0.8, 0.4],
];
const CUFF = { r: 0.338, high: 0.624, portal: { r: 0.802, y: 0.43, wall: 0.2 } };
/** One cuff around y, its lower edge at y = 0, its rim at y = .624 r. `r` outer radius, `tall` stretches it along y, `screws` angles from +z.
 *  Gives { steel, chrome, dark } geometries and `portal`: { r, y, wall } for makePortal(portal.r, portal) at that height. */
export function makeCuff(r = CUFF.r, { tall = 1, screws = [0.12, PI - 0.35], round = 42 } = {}) {
  const steel = brushed(
      turned(
        cuffProfile.map(([x, y, f]) => [x * r, y * r * tall, f && f * r]),
        round,
      ),
    ),
    heads = [],
    holes = [],
    u = r / 0.338,
    mid = 0.25 * r * tall,
    R = 0.979 * r;
  for (const a of screws) {
    const m = new T.Matrix4().compose(
      new T.Vector3(sin(a) * R, mid, cos(a) * R),
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(sin(a), 0, cos(a))),
      new T.Vector3(u, u, u),
    );
    // The body's own bolt, a size smaller.
    const b = bolt(0.0335, false).rotateY(0.5).applyMatrix4(m);
    heads.push(b);
    holes.push(
      turned(
        [
          [0.0395, 0.0022],
          [0.028, 0.0022],
        ],
        20,
      ).applyMatrix4(m),
    );
  }
  const g = { steel, chrome: mergeGeometries(heads), dark: mergeGeometries(holes) };
  edges(steel, 30, 120);
  edges(g.chrome, 60, 200);
  edges(g.dark, 40, 160);
  return Object.assign(g, {
    portal: {
      r: CUFF.portal.r * r,
      y: CUFF.portal.y * r * tall,
      wall: CUFF.portal.wall * tall,
      lining: [
        [0.8, 0.43],
        [0.81, 0.565],
        [0.872, 0.621],
      ].map(([x, y]) => [x / CUFF.portal.r, ((y - CUFF.portal.y) * tall) / CUFF.portal.r]),
    },
  });
}
const FOOT = 0.078; // where the cuff starts above the wrist
function cuff() {
  const g = makeCuff(),
    at = g.portal,
    pink = tube(0.302, 0.056, 11, 48).translate(0, 0.012, 0);
  delete g.portal;
  for (const k in g) g[k].translate(0, FOOT, 0);
  edges(pink, 14, 30);
  return { metal: { ...g, enamel: pink }, at: { ...at, y: at.y + FOOT } };
}
// The right hand: everything looked at in a mirror.
function mirrored(g) {
  const m = g.clone();
  for (const k of ['position', 'normal', 'axisdir', 'tangent'])
    for (const a of [m.attributes[k], ...(m.morphAttributes[k] ?? [])])
      if (a) for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i));
  const i = m.index.array;
  for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]];
  return m;
}

const NAMES = { steel: 'cuff', chrome: 'cuff-screws', dark: 'cuff-holes', enamel: 'ring' };
export function makeHands(packed = null) {
  const skin = gloveFrom(packed),
    { metal, at: goo } = cuff(),
    rest = pose(0).wrist,
    unrest = rest.clone().invert(),
    parts = [];
  for (const g of Object.values(metal)) g.applyMatrix4(rest);
  // applyMatrix4 knows nothing of axisdir.
  metal.steel.attributes.axisdir.transformDirection(rest);
  const hands = [-1, 1].map((side) => {
    const own = (g) => (side > 0 ? g : mirrored(g)),
      mine = [
        { node: 'hand', side, kind: 'white', name: 'glove', geometry: own(skin) },
        ...Object.keys(metal).map((kind) => ({
          node: 'hand',
          side,
          kind,
          name: NAMES[kind],
          geometry: own(metal[kind]),
        })),
      ];
    // The portal hangs in a holder of its own, so that it can follow the wrist.
    const portal = makePortal(goo.r, { ...goo, turn: side, seed: side > 0 ? 0 : 1 }),
      hold = new T.Matrix4().makeTranslation(0, goo.y, 0);
    portal.matrixAutoUpdate = false;
    mine.push({ node: 'hand', side, mesh: portal, name: 'portal' });
    parts.push(...mine);
    const gloves = [],
      cuffs = [],
      wrist = new T.Matrix4(),
      flip = new T.Matrix4().makeScale(side, 1, 1),
      turn = new T.Quaternion(),
      at = new T.Vector3(),
      z = new T.Vector3(0, 0, 1),
      one = new T.Vector3(1, 1, 1);
    const hand = {
      side,
      t: 0,
      portal,
      bar: { ...BAR, at: [BAR.at[0] * side, BAR.at[1], BAR.at[2]] },
      // Give it the group (or the meshes) that were made from its parts, once.
      bind(...from) {
        for (const o of from)
          o.traverse((m) => {
            if (!m.isMesh) return;
            if (m.name === 'glove') {
              m.updateMorphTargets();
              gloves.push(m);
              m.frustumCulled = false;
            } else if (Object.values(NAMES).includes(m.name)) {
              m.matrixAutoUpdate = false;
              cuffs.push(m);
            }
          });
        hand.held = null;
        return hand.close(hand.t);
      },
      // 0 open, about .55 loose, 1 a fist. `bar` (0..1) closes around a bar instead.
      close(t, bar = 0) {
        t = clamp(t);
        if (t === hand.t && bar === hand.held) return hand;
        hand.t = t;
        hand.held = bar;
        let i = 1;
        while (i < 8 && POSES[i][0] < t) i++;
        const k = (t - POSES[i - 1][0]) / (POSES[i][0] - POSES[i - 1][0]);
        // The same place on the way around a bar: loose, 9, 10.
        const b = t > LOOSE ? clamp(bar) : 0,
          first = t < 0.78,
          u = first ? (t - LOOSE) / (0.78 - LOOSE) : (t - 0.78) / 0.22;
        for (const m of gloves) {
          const w = m.morphTargetInfluences;
          w.fill(0);
          if (i > 1) w[i - 2] += (1 - k) * (1 - b);
          w[i - 1] += k * (1 - b);
          if (b) {
            if (first) {
              w[3] += (1 - u) * b;
              w[8] += u * b;
            } else {
              w[8] += (1 - u) * b;
              w[9] += u * b;
            }
          }
        }
        const j = t <= LOOSE ? t / LOOSE : (t - LOOSE) / (1 - LOOSE),
          [a, c] = t <= LOOSE ? [WRIST.open, WRIST.loose] : [WRIST.loose, WRIST.fist];
        at.set(mix(a[0][0], c[0][0], j), mix(a[0][1], c[0][1], j), mix(a[0][2], c[0][2], j));
        wrist.compose(at, turn.setFromAxisAngle(z, mix(a[1], c[1], j)), one);
        hand.wrist.copy(wrist);
        wrist.multiply(unrest);
        if (side < 0) (wrist.premultiply(flip).multiply(flip), hand.wrist.premultiply(flip).multiply(flip));
        for (const m of cuffs) {
          m.matrix.copy(wrist);
          m.matrixWorldNeedsUpdate = true;
        }
        portal.matrix.copy(hand.wrist).multiply(hold);
        portal.matrixWorldNeedsUpdate = true;
        return hand;
      },
      grip: (k = 1) => hand.close(mix(LOOSE, 1, clamp(k)), 1),
      // Middle of the cuff, y along the arm, for whoever wants to hang something on it.
      wrist: new T.Matrix4(),
    };
    return hand;
  });
  return { parts, hands };
}
