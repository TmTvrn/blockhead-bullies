// His two hands: soft vinyl gloves that really close, and turned steel cuffs with a pink roll.
// One glove mesh goes through every pose. Each finger is a soft tube on a bending line; each point of the glove
// keeps its place on its finger. Fingers that touch press flat against each other, which makes the folds.
// The poses are worked out once and handed to the graphics card as morph targets, so closing is smooth and free.
// Space: his left hand (+x), hanging, thumb towards his body (-x), palm at the back (-z). Units: 100 px of the sheet.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ball, melt, mesh, rod } from '../hero/solid.js';
import { edges } from '../hero/surface.js';

const { PI, abs, cos, exp, hypot, max, min, sin, sqrt } = Math;
const mix = (a, b, t) => a + (b - a) * t,
  clamp = (x) => max(0, min(1, x)),
  smooth = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x)),
  // 0 far below nothing, x far above it, round in between.
  ramp = (x, k) => (x <= -k ? 0 : x >= k ? x : ((x + k) * (x + k)) / (4 * k));

// ---- poses
// Each finger: [root], [direction it leaves the palm in], [its back], length, bend at the knuckle, bend at the joint, [radius at root and tip]
const FINGER = {
  open: [
    [[-0.18, -0.1, 0.03], [-0.09, -1, 0.02], [0, 0, 1], 0.46, 0.16, 0.36, [0.176, 0.191]],
    [[0.165, -0.1, 0.03], [0.1, -1, 0.02], [0, 0, 1], 0.455, 0.16, 0.36, [0.174, 0.189]],
    [[0.17, 0.02, 0.02], [0.84, -0.64, 0], [0, 0, 1], 0.42, 0.18, 0.28, [0.165, 0.185]],
    [[-0.18, 0.05, 0.0], [-0.82, -0.62, -0.1], [-0.2, 0.1, 1], 0.41, 0.1, 0.3, [0.162, 0.184]],
  ],
  loose: [
    [[-0.225, -0.11, 0.08], [-0.05, -1, 0.05], [0, 0, 1], 0.62, 1.05, 1.5, [0.182, 0.197]],
    [[0.03, -0.13, 0.09], [0.05, -1, 0.05], [0, 0, 1], 0.62, 1.05, 1.55, [0.182, 0.196]],
    [[0.245, -0.07, 0.06], [0.28, -1, 0], [0.12, 0, 1], 0.56, 1.1, 1.55, [0.174, 0.19]],
    [[-0.205, 0.035, -0.07], [-0.45, -0.7, -0.55], [-0.6, 0.5, 0.35], 0.42, 0.35, 0.5, [0.165, 0.188]],
  ],
  fist: [
    [[-0.25, -0.13, 0.13], [0, -1, 0.14], [0, 0, 1], 0.62, 1.52, 1.35, [0.2, 0.208]],
    [[0.01, -0.15, 0.16], [0, -1, 0.14], [0, 0, 1], 0.64, 1.52, 1.35, [0.2, 0.208]],
    [[0.265, -0.11, 0.12], [0, -1, 0.12], [0.1, 0, 1], 0.6, 1.52, 1.35, [0.193, 0.2]],
    [[-0.2, 0.0, -0.135], [-0.24, -0.5, -0.83], [-0.6, 0.7, 0.0], 0.43, 0.75, 0.45, [0.186, 0.208]],
  ],
  // Closed around a bar that runs along x.
  bar: [
    [[-0.255, -0.1, 0.12], [0, -1, 0.12], [0, 0, 1], 0.84, 1.6, 1.4, [0.178, 0.18]],
    [[0.01, -0.12, 0.15], [0, -1, 0.12], [0, 0, 1], 0.86, 1.6, 1.4, [0.178, 0.18]],
    [[0.27, -0.08, 0.11], [0.02, -1, 0.12], [0.1, 0, 1], 0.8, 1.6, 1.4, [0.172, 0.174]],
    [[-0.18, 0.08, -0.11], [-0.18, -0.2, -0.95], [-0.45, 0.85, -0.25], 0.5, 0.9, 0.7, [0.178, 0.192]],
  ],
};
export const BAR = { at: [0, -0.24, -0.16], axis: [1, 0, 0], r: 0.09 };
const PALM = { open: [[0, -0.02, 0], [0.37, 0.34, 0.22]], loose: [[0, -0.06, 0.01], [0.39, 0.34, 0.3]], fist: [[0, -0.07, 0.03], [0.42, 0.35, 0.37]], bar: [[0, -0.05, 0.05], [0.42, 0.35, 0.32]] };
const WRIST = { open: [[-0.115, 0.27, -0.005], 0.4], loose: [[-0.05, 0.25, 0], 0.18], fist: [[0, 0.235, 0], 0], bar: [[0, 0.235, 0], 0] };
// Every pose: how closed, which path (0 fist, 1 bar).
const LOOSE = 0.55,
  POSES = [[0, 0], [0.14, 0], [0.28, 0], [0.42, 0], [0.55, 0], [0.66, 0], [0.78, 0], [0.89, 0], [1, 0], [0.78, 1], [1, 1]];
const blend = (a, b, k) => (typeof a === 'number' ? mix(a, b, k) : a.map((v, i) => blend(v, b[i], k)));
const between = (table, t, path, end = 1) => (t <= LOOSE ? blend(table.open, table.loose, t / LOOSE) : blend(table.loose, path ? table.bar : table.fist, ((t - LOOSE) / (1 - LOOSE)) * (path ? 1 : end)));

const N = 20,
  BACK = 0.3; // the line goes on straight into the palm
const V = (a) => new T.Vector3(...a);
function digit([root, dir, back, long, knuckle, joint, [ra, rb]]) {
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
      p = i ? line[i - 1].p.clone().addScaledVector(A, cos(turn(s - 0.5 / N)) * (long / N)).addScaledVector(B, -sin(turn(s - 0.5 / N)) * (long / N)) : P[0];
    line.push({ p, D, U, r: mix(ra, rb, smooth(0.1, 0.8, s)), k: (turn(min(1, s + 0.02)) - turn(max(0, s - 0.02))) / (0.04 * long) });
  }
  const at = (s) => {
    if (s <= 0) return { p: line[0].p.clone().addScaledVector(A, s * long), D: A, U: B, r: ra, k: 0 };
    const x = min(s, 1) * N,
      i = min(N - 1, Math.floor(x)),
      f = x - i,
      a = line[i],
      b = line[i + 1];
    return { p: a.p.clone().lerp(b.p, f), D: a.D.clone().lerp(b.D, f).normalize(), U: a.U.clone().lerp(b.U, f).normalize(), r: mix(a.r, b.r, f), k: mix(a.k, b.k, f) };
  };
  const tail = at(-BACK).p, spot = new T.Vector3(), F = new Float64Array(line.flatMap(({ p }) => [p.x, p.y, p.z]));
  // Nearest place on the line: [how far along, distance to the skin].
  const near = (q, from = -BACK, to = 1) => {
    let best = 1e9, s = 0;
    const { x, y, z } = q;
    const seg = (ax, ay, az, bx, by, bz, sa, sb) => {
      const ux = bx - ax, uy = by - ay, uz = bz - az, px = x - ax, py = y - ay, pz = z - az, m = (px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz),
        t = m < 0 ? 0 : m > 1 ? 1 : m, ex = px - ux * t, ey = py - uy * t, ez = pz - uz * t, d = ex * ex + ey * ey + ez * ez;
      if (d < best) { best = d; s = sa + (sb - sa) * t; spot.set(ax + ux * t, ay + uy * t, az + uz * t); }
    };
    if (from < 0) { const e = from === -BACK ? tail : at(from).p; seg(e.x, e.y, e.z, F[0], F[1], F[2], from, 0); }
    const a = min(1 - 1e-6, max(0, from)) * N, b = max(0, min(1, to)) * N;
    // Starts and ends exactly where asked, so that nothing jumps.
    for (let i = Math.floor(a); i < b; i++) {
      const k = i * 3, u = max(0, a - i), v = min(1, b - i), f = (c, w) => F[k + c] + (F[k + 3 + c] - F[k + c]) * w;
      if (u === 0 && v === 1) seg(F[k], F[k + 1], F[k + 2], F[k + 3], F[k + 4], F[k + 5], i / N, (i + 1) / N);
      else seg(f(0, u), f(1, u), f(2, u), f(0, v), f(1, v), f(2, v), (i + u) / N, (i + v) / N);
    }
    return [s, Math.sqrt(best) - (s <= 0 ? ra : mix(ra, rb, smooth(0.1, 0.8, s)))];
  };
  return { S, at, near, line, spot };
}
const pose = (t, path = 0) => {
  const [pc, pr] = between(PALM, t, path),
    [wp, tilt] = between(WRIST, t, path);
  return { t, path, digits: between(FINGER, t, path, 0.55).map(digit), pc, pr, palm: ball(...pc, ...pr), wrist: new T.Matrix4().compose(V(wp), new T.Quaternion().setFromEuler(new T.Euler(0, 0, tilt)), new T.Vector3(1, 1, 1)) };
};

// The skin of a pose as a field, seen from one point of the glove. What a point belongs to has its own skin; everything
// else that touches it takes half of the room between them, with a round lip. That line is the fold.
// Values are [distance, way out x, y, z].
function hull({ t, path, digits, pc, pr, wrist }) {
  const up = new T.Vector3().setFromMatrixColumn(wrist, 1), wp = new T.Vector3().setFromMatrixPosition(wrist), g = new T.Vector3(), full = smooth(0.3, 1, t),
    press = smooth(0.55, 1, t) * (path ? 0.4 : 0.6), KD = mix(0.05, 0.035, full), KP = mix(0.06, 0.1, full), LIP = mix(0.045, 0.085, full), FAR = [9, 0, 0, 0];
  const melted = (a, b, k) => {
    const h = max(k - abs(a[0] - b[0]), 0) / k, m = a[0] < b[0] ? h / 2 : 1 - h / 2;
    return [min(a[0], b[0]) - h * h * k * 0.25, mix(a[1], b[1], m), mix(a[2], b[2], m), mix(a[3], b[3], m)];
  };
  const cut = (a, b, k) => {
    const h = max(k - abs(a[0] - b[0]), 0) / k, m = a[0] > b[0] ? h / 2 : 1 - h / 2;
    return [max(a[0], b[0]) + h * h * k * 0.25, mix(a[1], b[1], m), mix(a[2], b[2], m), mix(a[3], b[3], m)];
  };
  const least = (a, b) => (a[0] < b[0] ? a : b);
  const oval = (q, c, r) => {
    const x = (q.x - c[0]) / r[0], y = (q.y - c[1]) / r[1], z = (q.z - c[2]) / r[2], k = hypot(x, y, z), l = hypot(x / r[0], y / r[1], z / r[2]) || 1;
    return [(k * (k - 1)) / l, x / r[0] / l, y / r[1] / l, z / r[2] / l];
  };
  const tube = (q, d, from, to) => {
    const e = d.near(q, from, to)[1];
    g.subVectors(q, d.spot).normalize();
    return [e, g.x, g.y, g.z];
  };
  // A finger tip is firm: palm and root give way to it by more than half.
  const FIRM = 0.035 * full, by = (a, k) => [a[0] + k, a[1], a[2], a[3]];
  const share = (a, o) => cut(a, [(a[0] - o[0]) / 2 - 0.006, a[1] - o[1] * 0.45, a[2] - o[2] * 0.45, a[3] - o[3] * 0.45], LIP);
  return (q, { own, s, hold }) => {
    let palm = oval(q, pc, pr);
    const h = max(-0.16, min(0.12, g.subVectors(q, wp).dot(up)));
    g.addScaledVector(up, -h);
    const l = g.length() || 1;
    palm = melted(palm, [l - 0.262, g.x / l, g.y / l, g.z / l], 0.1);
    const mine = smooth(0.15, 0.6, hold), far = smooth(0.5, 0.72, s), out = [0, 0, 0, 0], add = (f, k) => { for (let i = 0; i < 4; i++) out[i] += f[i] * k; };
    if (mine < 0.99) {
      let a = FAR, o = FAR;
      for (const d of digits) (a = a === FAR ? tube(q, d, -BACK, 0.5) : melted(a, tube(q, d, -BACK, 0.5), KD)), (o = least(o, by(tube(q, d, 0.64, 1), -FIRM)));
      add(share(melted(a, palm, KP), o), 1 - mine);
    }
    if (mine > 0.01) {
      let o = FAR;
      digits.forEach((d, j) => { if (j !== own) o = least(o, tube(q, d, 0.1, 1)); });
      const d = digits[own];
      if (far < 0.99) {
        const e = s < 0.55 ? least(o, by(tube(q, d, min(0.96, s + 0.44), 1), -FIRM)) : o;
        add(share(melted(tube(q, d, -BACK, min(1, s + 0.42)), palm, KP), e), mine * (1 - far));
      }
      if (far > 0.01) {
        let e = least(o, by(palm, FIRM));
        if (s > 0.5) e = least(e, by(tube(q, d, -BACK, s - 0.42), FIRM));
        add(share(tube(q, d, max(0, min(0.96, s - 0.4)), 1), e), mine * far);
      }
    }
    if (press) { const r = cut(out, oval(q, ROUND[0], ROUND[1]), 0.14); for (let i = 0; i < 4; i++) out[i] = mix(out[i], r[i], press); }
    return out;
  };
}
const ROUND = [[0, -0.18, -0.09], [0.47, 0.465, 0.49]];

// ---- the glove
const SHUT = (o) => smooth(0.55, 0.66, o.t) * (o.path ? 0 : 1);
const CELL = 0.053, EYE = [-0.4, -0.27, -0.18], SHELL = 0.945;
function glove() {
  const open = pose(0),
    W0 = open.wrist,
    unW = W0.clone().invert(),
    q = new T.Vector3(),
    up = new T.Vector3().setFromMatrixColumn(W0, 1),
    wp = new T.Vector3().setFromMatrixPosition(W0),
    on = (h) => wp.clone().addScaledVector(up, h).toArray();
  // Open hand. The palm (-z) is a shallow bowl between soft pads; its back is a full cushion.
  const tubes = open.digits.map((d) => (p) => d.near(q.set(...p))[1]),
    body = melt(0.12, ball(0, -0.03, 0.0, 0.37, 0.34, 0.22), ball(-0.03, 0.05, 0.07, 0.29, 0.26, 0.22), ball(-0.01, -0.14, 0.045, 0.3, 0.22, 0.2), rod(on(-0.16), on(0.12), 0.255, 0.27)),
    pads = melt(0.16, ball(-0.2, 0.0, -0.09, 0.15, 0.22, 0.14), ball(0.18, 0.02, -0.08, 0.15, 0.22, 0.135), ball(-0.02, -0.27, -0.08, 0.27, 0.12, 0.13)),
    bowl = ball(-0.01, -0.06, -0.62, 0.46, 0.4, 0.485),
    fingers = melt(0.06, ...tubes);
  const field = (p) => {
    const d = body(p), e = -bowl(p), h = max(0.24 - abs(d - e), 0) / 0.24,
      cut = max(d, e) + h * h * 0.06, k = pads(p), w = max(0.11 - abs(cut - k), 0) / 0.11,
      base = min(cut, k) - w * w * 0.0275, own = fingers(p), j = max(0.045 - abs(base - own), 0) / 0.045;
    return min(base, own) - j * j * 0.045 * 0.25;
  };
  const raw = mesh(field, [-0.76, -0.94, -0.5], [0.76, 0.5, 0.36], CELL),
    P0 = raw.attributes.position,
    // The end inside the cuff is never seen.
    used = new Map(),
    X0 = [];
  let keep = [], n, around, rim, place;
  for (let i = 0; i < raw.index.count; i += 3) {
    const t = [0, 1, 2].map((c) => raw.index.getX(i + c));
    if (t.every((v) => q.fromBufferAttribute(P0, v).applyMatrix4(unW).y > 0.02)) continue;
    for (const v of t) {
      if (!used.has(v)) used.set(v, X0.push(new T.Vector3().fromBufferAttribute(P0, v)) - 1);
      keep.push(used.get(v));
    }
  }
  const prepare = () => {
    const edge = new Map(), ring = X0.map(() => new Set());
    for (let i = 0; i < keep.length; i += 3) for (let a = 0; a < 3; a++) {
      const u = keep[i + a], v = keep[i + ((a + 1) % 3)], k = min(u, v) + '-' + max(u, v);
      edge.has(k) ? edge.delete(k) : edge.set(k, [u, v]);
      ring[u].add(v); ring[v].add(u);
    }
    n = X0.length;
    rim = new Set([...edge.values()].flat());
    around = ring.map((s) => [...s]);
    place = X0.map(settleIn);
  };
  // Where every point lives: how much on which finger and where on it, how much at the wrist.
  const settleIn = (x, at) => {
    const w = open.digits.map((d) => {
      const [s, e] = d.near(x),
        a = d.at(s),
        o = x.clone().sub(a.p);
      return { s, r: a.r, side: o.dot(d.S), back: o.dot(a.U), along: o.dot(a.D), w: smooth(0.02, 0.5, s) * exp(-max(e, 0) / 0.035) };
    });
    // Between two fingers the nearer one wins, softly.
    const sum = w.reduce((a, b) => a + b.w ** 3, 0), most = rim.has(at) ? 0 : max(...w.map((v) => v.w));
    for (const v of w) v.w = sum > 1e-9 ? (v.w ** 3 / sum) * most : 0;
    const l = x.clone().applyMatrix4(unW);
    return { x, l, wrist: rim.has(at) ? 1 : smooth(-0.2, -0.03, l.y) * (1 - most), w, most, ...w.reduce((a, v, j) => (v.w > a.hold ? { own: j, s: v.s, hold: v.w } : a), { own: 0, s: 0, hold: 0 }), bowl: 1 - smooth(-0.02, 0.1, bowl(x.toArray())) };
  };
  const relax = (X, amount, times, only, plain) => {
    for (let k = 0; k < times; k++)
      for (const f of plain ? [amount] : [amount, -amount * 1.04]) {
        const Y = X.map((x, i) => {
          if (rim.has(i)) return x.clone();
          const m = new T.Vector3();
          for (const j of around[i]) m.add(X[j]);
          return x.clone().lerp(m.multiplyScalar(1 / around[i].length), f * (only ? only[i] : 1));
        });
        Y.forEach((y, i) => X[i].copy(y));
      }
  };
  const shape = (o, before) => {
    const { t, digits, pc, pr, wrist } = o, [oc, or] = [open.pc, open.pr],
      full = smooth(0.1, 1, t);
    const X = place.map(({ x, l, wrist: ww, w, most }) => {
      const p = new T.Vector3(...[x.x, x.y, x.z].map((v, i) => pc[i] + ((v - oc[i]) * pr[i]) / or[i])),
        // The bowl of the palm fills up as the hand closes.
        out = p.clone().multiplyScalar(1 - most);
      out.lerp(l.clone().applyMatrix4(wrist).multiplyScalar(1 - most), ww);
      digits.forEach((d, i) => {
        const o = w[i];
        if (o.w < 1e-4) return;
        const a = d.at(o.s), k = a.r / o.r;
        let b = o.back * k;
        // On the inside of a bend the skin cannot pass the middle of the turn.
        if (b < 0 && a.k > 0.5) { const lim = 0.94 / a.k; b = -(-b - ramp(-b - lim, 0.05)); }
        out.addScaledVector(a.p.clone().addScaledVector(d.S, o.side * k).addScaledVector(a.U, b).addScaledVector(a.D, o.along * k), o.w);
      });
      return out;
    });
    // Goes on from where the last pose settled, so that the skin never gets tangled.
    const free = X.map((x) => x.clone());
    if (before) X.forEach((x, i) => x.lerp(new T.Vector3().copy(before.X[i]).add(x).sub(before.free[i]), 0.75));
    const hit = new Float32Array(n);
    // Fingers press against each other and into the palm. Both give way by half.
    const SOFT = 0.022,
      push = X.map((x, i) => {
        const { w, most } = place[i], move = new T.Vector3();
        digits.forEach((d, j) => {
          const mine = w[j].w;
          if (mine > 0.45) return;
          // The palm only feels the far half of a finger; neighbours feel all of it once they lie side by side.
          const from = most < 0.5 ? 0.62 : 0.12,
            [s, e] = d.near(x, from),
            a = d.at(s),
            much = (most < 0.5 ? smooth(0.62, 0.8, s) : smooth(0.12, 0.3, s)) * (1 - smooth(0.2, 0.45, mine)),
            deep = ramp(-e, SOFT) * much;
          if (deep <= 0) return;
          const away = x.clone().sub(a.p).normalize();
          move.addScaledVector(away, deep * 0.5);
          hit[i] = max(hit[i], deep);
        });
        return move;
      });
    X.forEach((x, i) => x.add(push[i]));
    // A finger rolled up meets itself: its tip and its root share the room between them.
    X.forEach((x, i) => {
      const { w } = place[i], j = w.reduce((a, v, k) => (v.w > w[a].w ? k : a), 0), s = w[j].s, d = digits[j];
      if (w[j].w < 0.3 || full < 0.2) return;
      for (const [from, to] of [[s + 0.55, 1], [0, s - 0.55]]) {
        if (to - from < 0.08) continue;
        const [u, e] = d.near(x, from, to), deep = ramp(-e, SOFT) * min(1, (to - from) * 5) * w[j].w;
        if (deep > 0) x.addScaledVector(x.clone().sub(d.at(u).p).normalize(), deep * 0.5), (hit[i] = max(hit[i], deep));
      }
    });
    // Then the skin settles: it lies evenly on the whole shape, and only what is pressed together stays inside.
    const settle = smooth(0.1, 0.42, t), skin = hull(o);
    relax(X, 0.55, 3);
    // The eye of the rolled forefinger, where tip, palm and web meet, is left alone and then calmed into one dimple.
    const roll = smooth(0.55, 0.66, t), eye = V(EYE),
      near = (a, b) => X.map((x) => roll * (1 - smooth(a, b, x.distanceTo(eye)))), calm = near(0.03, 0.085);
    if (settle) for (let k = 0; k < 13; k++) {
      if (k < 12) relax(X, 0.6, 1, null, true);
      X.forEach((x, i) => {
        const much = settle * (1 - calm[i]) * (1 - place[i].wrist) * (1 - place[i].bowl * (1 - full));
        if (much > 0.01) { const [e, u, v, w] = skin(x, place[i]), m = (-max(-0.07, min(0.07, e)) * much) / max(0.3, u * u + v * v + w * w); x.x += u * m; x.y += v * m; x.z += w * m; }
      });
    }
    relax(X, 0.4, 1);
    if (roll) relax(X, 0.9, 30, near(0.04, 0.095), true);
    // The rolled forefinger gets a round tip of its own (below). The skin comes to its size first and then dives under it.
    const shut = SHUT(o), to = new T.Vector3(), d0 = digits[0];
    if (shut) X.forEach((x, i) => {
      const { own, hold, s } = place[i];
      if (own !== 0 || s < 0.32) return;
      d0.near(x, max(0, min(0.9, s - 0.12)), 1);
      const k = shut * smooth(0.3, 0.7, hold);
      const a = d0.at(s), inside = smooth(0.05, -0.35, to.subVectors(x, d0.spot).normalize().dot(a.U));
      to.multiplyScalar(a.r * (SHELL - 0.05 * smooth(0.62, 0.72, s) - 0.25 * max(inside, smooth(0.74, 0.86, s)))).add(d0.spot);
      x.lerp(to, k * smooth(0.32, 0.62, s));
    });
    return { X, free };
  };
  // Where the skin gets stretched in the fist (the web of the thumb) it needs more points: split those edges.
  prepare();
  for (const [long, t] of [[0.095, 1], [0.095, 1]]) {
    const { X } = shape(pose(t)), cut = new Map(), g = new T.Vector3(), next = [];
    const half = (u, v) => {
      const k = min(u, v) + '-' + max(u, v);
      if (cut.has(k)) return cut.get(k);
      let m = -1;
      if (X[u].distanceTo(X[v]) > long && !rim.has(u) && !rim.has(v)) {
        const x = X0[u].clone().lerp(X0[v], 0.5), e = 0.004, f = (a, b, c) => field([x.x + a, x.y + b, x.z + c]);
        g.set(f(e, 0, 0) - f(-e, 0, 0), f(0, e, 0) - f(0, -e, 0), f(0, 0, e) - f(0, 0, -e)).normalize();
        m = X0.push(x.addScaledVector(g, -max(-0.02, min(0.02, f(0, 0, 0))))) - 1;
      }
      cut.set(k, m);
      return m;
    };
    for (let i = 0; i < keep.length; i += 3) {
      let t3 = [keep[i], keep[i + 1], keep[i + 2]], m = [half(t3[0], t3[1]), half(t3[1], t3[2]), half(t3[2], t3[0])];
      const c = m.filter((v) => v >= 0).length;
      // Turn it so that the cut edges come first.
      while (c && c < 3 && !(m[0] >= 0 && (c === 1 || m[1] >= 0))) (t3 = [t3[1], t3[2], t3[0]]), (m = [m[1], m[2], m[0]]);
      const [a, b, d] = t3, [p, q, r] = m;
      if (!c) next.push(a, b, d);
      else if (c === 1) next.push(a, p, d, p, b, d);
      else if (c === 2) next.push(p, b, q, a, p, q, a, q, d);
      else next.push(a, p, r, p, b, q, r, q, d, p, q, r);
    }
    keep = next;
    prepare();
  }
  // The hem: a soft roll that lies under the pink ring and moves with the wrist.
  const hem = new T.TorusGeometry(0.262, 0.038, 7, 30).rotateX(PI / 2).translate(0, -0.052, 0),
    hn = hem.attributes.position.count,
    // The rolled forefinger ends in a round tip of its own. It lies inside the finger until the hand closes.
    TIP = [10, 14],
    tip = new T.SphereGeometry(1, TIP[1], TIP[0]),
    fn = tip.attributes.position.count,
    index = [...keep, ...Array.from(hem.index.array, (v) => v + n), ...Array.from(tip.index.array, (v) => v + n + hn)];
  const finish = (o, before) => {
    const made = shape(o, before), { X } = made, hg = hem.clone().applyMatrix4(o.wrist), g = new T.BufferGeometry(), a = new Float32Array((n + hn + fn) * 3);
    X.forEach((x, i) => x.toArray(a, i * 3));
    a.set(hg.attributes.position.array, n * 3);
    const shut = SHUT(o), d0 = o.digits[0], q0 = new T.Vector3(), n0 = [];
    for (let i = 0; i < fn; i++) {
      // North is the end of the finger: a cap, then a sleeve down to s = .6.
      const u = tip.attributes.position, up = u.getY(i), f = d0.at(up > 0 ? 1 : 1 + up * 0.42), flat = up > 0 ? sqrt(1 - up * up) : up < -0.99 ? 0 : 1, ang = Math.atan2(u.getZ(i), u.getX(i)), back = sin(ang), out = cos(ang);
      const r0 = f.r * mix(0.7, SHELL - 0.1 * smooth(-0.7, -1, up), shut);
      q0.copy(f.p).addScaledVector(d0.S, out * flat * r0).addScaledVector(f.U, back * flat * r0).addScaledVector(f.D, max(0, up) * r0).toArray(a, (n + hn + i) * 3);
      n0.push(new T.Vector3().addScaledVector(d0.S, out * flat).addScaledVector(f.U, back * flat).addScaledVector(f.D, up > 0 ? up : 0).normalize());
    }
    g.setAttribute('position', new T.BufferAttribute(a, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    // A calmer light on it: normals of neighbours that look the same way are shared.
    const nrm = Array.from({ length: n }, (_, i) => new T.Vector3().fromBufferAttribute(g.attributes.normal, i));
    for (let k = 0; k < 2; k++) nrm.map((m, i) => { const v = m.clone(); for (const j of around[i]) v.addScaledVector(nrm[j], 0.8 * smooth(0.6, 0.95, m.dot(nrm[j]))); return v.normalize(); }).forEach((v, i) => nrm[i].copy(v));
    // Around the seam of the round tip both skins get the same light: that of the finger.
    if (shut) nrm.forEach((v, i) => { const { own, hold, s } = place[i], w = shut * smooth(0.45, 0.6, s) * smooth(0.3, 0.7, hold); if (own === 0 && w) { d0.near(X[i], max(0, min(0.9, s - 0.12)), 1); v.lerp(q0.subVectors(X[i], d0.spot).normalize(), w).normalize(); } });
    nrm.forEach((v, i) => g.attributes.normal.setXYZ(i, v.x, v.y, v.z));
    g.attributes.normal.array.set(hg.attributes.normal.array, n * 3);
    n0.forEach((v, i) => g.attributes.normal.setXYZ(n + hn + i, v.x, v.y, v.z));
    // Shade in the folds: how much of the way out of the skin is taken by something else.
    const c = new Float32Array((n + hn + fn) * 3).fill(1), p = new T.Vector3(), nn = new T.Vector3(), y = new T.Vector3(), un = o.wrist.clone().invert(), l = new T.Vector3();
    for (let i = 0; i < n + hn + fn; i++) {
      p.fromBufferAttribute(g.attributes.position, i);
      nn.fromBufferAttribute(g.attributes.normal, i);
      // The bowl of the open palm is a hollow, not a fold.
      const low = i < n ? min(0, o.palm(p.toArray())) * place[i].bowl * (1 - smooth(0.2, 0.8, o.t)) : 0;
      let s = 0;
      for (const [h, k] of [[0.05, 0.42], [0.11, 0.33], [0.2, 0.25]]) {
        y.copy(p).addScaledVector(nn, h);
        let d = o.palm(y.toArray()) - low;
        for (const f of o.digits) d = min(d, f.near(y)[1]);
        l.copy(y).applyMatrix4(un);
        d = min(d, hypot(hypot(l.x, l.z) - 0.3, l.y - 0.012) - 0.056);
        s += clamp((h - d) / h - 0.12) * k;
      }
      c.fill(1 - 0.68 * min(1, s * 1.15), i * 3, i * 3 + 3);
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    g.userData.made = made;
    return g;
  };
  const all = [];
  POSES.forEach(([t, path], i) => all.push(finish(pose(t, path), (i === 9 ? all[4] : all[i - 1])?.userData.made)));
  const g = all[0];
  g.morphTargetsRelative = true;
  for (const k of ['position', 'normal', 'color']) {
    const zero = g.attributes[k].array;
    g.morphAttributes[k] = all.slice(1).map((o) => new T.BufferAttribute(o.attributes[k].array.map((v, i) => v - zero[i]), 3));
  }
  g.userData = {};
  edges(g, 2.6, 9);
  return g;
}

// ---- the cuff, around y, away from the hand
// A turned part: corners [r, y, how round], sides stay straight and corners catch the light.
function turned(corners, round, steps = 2) {
  const p = [], nor = [];
  const put = (x, y, a, b) => (p.push([x, y]), nor.push([a, b]));
  corners.forEach(([x, y, f = 0], i) => {
    const a = corners[i - 1], b = corners[i + 1], dir = (u, v) => { const l = hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; },
      d0 = dir(a ?? [x, y], a ? [x, y] : b), d1 = b ? dir([x, y], b) : d0;
    if (!f || !a || !b) return put(x, y, d0[1], -d0[0]);
    const n_ = f > 0.01 ? steps : 1, turn = Math.acos(max(-1, min(1, d0[0] * d1[0] + d0[1] * d1[1]))), cut = f * Math.tan(turn / 2), n0 = [d0[1], -d0[0]], n1 = [d1[1], -d1[0]],
      s = Math.sign(d0[0] * d1[1] - d0[1] * d1[0]) || 1, cx = x - d0[0] * cut - n0[0] * f * s, cy = y - d0[1] * cut - n0[1] * f * s;
    for (let k = 0; k <= n_; k++) {
      const t = k / n_, u = [mix(n0[0], n1[0], t), mix(n0[1], n1[1], t)], l = hypot(...u);
      put(cx + (u[0] / l) * f * s, cy + (u[1] / l) * f * s, u[0] / l, u[1] / l);
    }
  });
  const pos = [], nrm = [], idx = [], m = p.length;
  for (let i = 0; i <= round; i++) for (let j = 0; j < m; j++) {
    const a = (i / round) * 2 * PI, s = sin(a), c = cos(a);
    pos.push(p[j][0] * s, p[j][1], p[j][0] * c);
    nrm.push(nor[j][0] * s, nor[j][1], nor[j][0] * c);
    if (i < round && j < m - 1) { const q = i * m + j; if (p[j][0] > 1e-6) idx.push(q, q + m, q + 1); if (p[j + 1][0] > 1e-6) idx.push(q + 1, q + m, q + m + 1); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return g;
}
// The way it was turned and brushed: around the axis. `tangent` says the same to three's own anisotropy.
function brushed(g) {
  const P = g.attributes.position, M = g.attributes.normal, a = [], t = [], d = new T.Vector3(), n = new T.Vector3();
  for (let i = 0; i < P.count; i++) {
    d.set(P.getZ(i), 0, -P.getX(i));
    if (d.lengthSq() < 1e-8) d.set(1, 0, 0);
    d.normalize(); a.push(d.x, d.y, d.z);
    d.addScaledVector(n.fromBufferAttribute(M, i), -n.dot(d)).normalize(); t.push(d.x, d.y, d.z, 1);
  }
  g.setAttribute('axisdir', new T.Float32BufferAttribute(a, 3));
  g.setAttribute('tangent', new T.Float32BufferAttribute(t, 4));
  return g;
}
const SCREWS = [0.12, PI - 0.35]; // angles around the cuff from +z: on the back of the hand and on the palm's side
function cuff() {
  const R = 0.334;
  const steel = brushed(turned([
    [0.27, 0.078], [R - 0.004, 0.078, 0.016], [R - 0.004, 0.105, 0.004], [R - 0.016, 0.109], [R - 0.016, 0.116], [R - 0.004, 0.121, 0.005], [R + 0.006, 0.1665, 0.17],
    [R - 0.004, 0.212, 0.005], [R - 0.016, 0.217], [R - 0.016, 0.224], [R + 0.004, 0.23, 0.007], [R + 0.004, 0.286, 0.021],
    [0.281, 0.286, 0.013], [0.262, 0.262, 0.006], [0.262, 0.196, 0.006], [0.226, 0.19, 0.005], [0.226, 0.16],
  ], 44, 2));
  const hub = turned([[0.23, 0.165], [0.17, 0.165, 0.01], [0.16, 0.178, 0.006], [0.1, 0.178, 0.01], [0.09, 0.166], [0, 0.166]], 24, 1),
    pink = new T.TorusGeometry(0.302, 0.056, 12, 40).rotateX(PI / 2).translate(0, 0.012, 0),
    heads = [], holes = [hub, turned([[0.283, 0.03], [0.283, 0.085]], 24)];
  for (const a of SCREWS) {
    const m = new T.Matrix4().compose(new T.Vector3(sin(a) * (R - 0.001), 0.1665, cos(a) * (R - 0.001)), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(sin(a), 0, cos(a))), new T.Vector3(1, 1, 1));
    heads.push(turned([[0.031, 0], [0.031, 0.011, 0.005], [0.015, 0.0145, 0.004], [0, 0.0145]], 16).applyMatrix4(m));
    holes.push(turned([[0.0385, 0.002], [0.0385, 0.0045], [0.028, 0.0045]], 16).applyMatrix4(m));
    for (const s of [0.5, 0.5 + PI / 2]) holes.push(slot().rotateY(s).translate(0, 0.0149, 0).applyMatrix4(m));
  }
  const g = { steel, chrome: mergeGeometries(heads), dark: mergeGeometries(holes), enamel: pink };
  g.enamel.deleteAttribute('uv');
  edges(steel, 30, 120); edges(g.chrome, 60, 200); edges(g.dark, 40, 160); edges(pink, 14, 30);
  return g;
}
const slot = () => {
  const g = new T.PlaneGeometry(0.038, 0.0085).rotateX(-PI / 2);
  g.deleteAttribute('uv');
  return g;
};

// The right hand: everything looked at in a mirror.
function mirrored(g) {
  const m = g.clone();
  for (const k of ['position', 'normal', 'axisdir', 'tangent']) for (const a of [m.attributes[k], ...(m.morphAttributes[k] ?? [])]) if (a) for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i));
  const i = m.index.array;
  for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]];
  return m;
}

const NAMES = { steel: 'cuff', chrome: 'cuff-screws', dark: 'cuff-hub', enamel: 'ring' };
export function makeHands() {
  const skin = glove(),
    metal = cuff(),
    rest = pose(0).wrist,
    unrest = rest.clone().invert(),
    parts = [];
  for (const g of Object.values(metal)) g.applyMatrix4(rest);
  // applyMatrix4 knows nothing of axisdir.
  metal.steel.attributes.axisdir.transformDirection(rest);
  const hands = [-1, 1].map((side) => {
    const own = (g) => (side > 0 ? g : mirrored(g)),
      mine = [{ node: 'hand', side, kind: 'white', name: 'glove', geometry: own(skin) }, ...Object.keys(NAMES).map((kind) => ({ node: 'hand', side, kind, name: NAMES[kind], geometry: own(metal[kind]) }))];
    parts.push(...mine);
    const gloves = [], cuffs = [], wrist = new T.Matrix4(), flip = new T.Matrix4().makeScale(side, 1, 1), turn = new T.Quaternion(), at = new T.Vector3(), z = new T.Vector3(0, 0, 1), one = new T.Vector3(1, 1, 1);
    const hand = {
      side, t: 0, bar: { ...BAR, at: [BAR.at[0] * side, BAR.at[1], BAR.at[2]] },
      // Give it the group (or the meshes) that were made from its parts, once.
      bind(...from) {
        for (const o of from) o.traverse((m) => {
          if (!m.isMesh) return;
          if (m.name === 'glove') { m.updateMorphTargets(); gloves.push(m); m.frustumCulled = false; }
          else if (Object.values(NAMES).includes(m.name)) { m.matrixAutoUpdate = false; cuffs.push(m); }
        });
        return hand.close(hand.t);
      },
      // 0 open, about .55 loose, 1 a fist. `bar` (0..1) closes around a bar instead.
      close(t, bar = 0) {
        hand.t = t = clamp(t);
        let i = 1;
        while (i < 8 && POSES[i][0] < t) i++;
        const k = (t - POSES[i - 1][0]) / (POSES[i][0] - POSES[i - 1][0]);
        // The same place on the way around a bar: loose, 9, 10.
        const b = t > LOOSE ? clamp(bar) : 0, first = t < 0.78, u = first ? (t - LOOSE) / (0.78 - LOOSE) : (t - 0.78) / 0.22;
        for (const m of gloves) {
          const w = m.morphTargetInfluences;
          w.fill(0);
          if (i > 1) w[i - 2] += (1 - k) * (1 - b);
          w[i - 1] += k * (1 - b);
          if (b) { if (first) { w[3] += (1 - u) * b; w[8] += u * b; } else { w[8] += (1 - u) * b; w[9] += u * b; } }
        }
        const j = t <= LOOSE ? t / LOOSE : (t - LOOSE) / (1 - LOOSE), [a, c] = t <= LOOSE ? [WRIST.open, WRIST.loose] : [WRIST.loose, WRIST.fist];
        at.set(mix(a[0][0], c[0][0], j), mix(a[0][1], c[0][1], j), mix(a[0][2], c[0][2], j));
        wrist.compose(at, turn.setFromAxisAngle(z, mix(a[1], c[1], j)), one);
        hand.wrist.copy(wrist);
        wrist.multiply(unrest);
        if (side < 0) wrist.premultiply(flip).multiply(flip), hand.wrist.premultiply(flip).multiply(flip);
        for (const m of cuffs) { m.matrix.copy(wrist); m.matrixWorldNeedsUpdate = true; }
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
