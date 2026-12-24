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
    [[-0.17, -0.12, 0.03], [-0.07, -1, 0.02], [0, 0, 1], 0.55, 0.16, 0.34, [0.172, 0.187]],
    [[0.145, -0.12, 0.03], [0.09, -1, 0.02], [0, 0, 1], 0.545, 0.16, 0.34, [0.17, 0.184]],
    [[0.17, 0.02, 0.02], [0.84, -0.64, 0], [0, 0, 1], 0.41, 0.18, 0.28, [0.165, 0.18]],
    [[-0.18, 0.05, 0.0], [-0.82, -0.62, -0.1], [-0.2, 0.1, 1], 0.4, 0.1, 0.3, [0.162, 0.177]],
  ],
  loose: [
    [[-0.225, -0.12, 0.08], [-0.05, -1, 0.05], [0, 0, 1], 0.64, 1.0, 1.35, [0.178, 0.188]],
    [[0.03, -0.14, 0.09], [0.05, -1, 0.05], [0, 0, 1], 0.64, 1.0, 1.4, [0.178, 0.186]],
    [[0.245, -0.07, 0.06], [0.28, -1, 0], [0.12, 0, 1], 0.56, 1.05, 1.45, [0.17, 0.18]],
    [[-0.21, 0.05, -0.07], [-0.42, -0.7, -0.6], [-0.6, 0.5, 0.35], 0.44, 0.35, 0.45, [0.165, 0.178]],
  ],
  fist: [
    [[-0.255, -0.1, 0.14], [0, -1, 0.14], [0, 0, 1], 0.8, 1.75, 1.75, [0.19, 0.19]],
    [[0.01, -0.12, 0.17], [0, -1, 0.14], [0, 0, 1], 0.82, 1.75, 1.75, [0.19, 0.19]],
    [[0.27, -0.08, 0.13], [0, -1, 0.12], [0.1, 0, 1], 0.76, 1.75, 1.75, [0.182, 0.182]],
    [[-0.18, 0.06, -0.13], [-0.18, -0.45, -0.85], [-0.45, 0.85, -0.25], 0.46, 0.75, 0.55, [0.172, 0.178]],
  ],
  // Closed around a bar that runs along x.
  bar: [
    [[-0.255, -0.1, 0.12], [0, -1, 0.12], [0, 0, 1], 0.84, 1.6, 1.4, [0.178, 0.18]],
    [[0.01, -0.12, 0.15], [0, -1, 0.12], [0, 0, 1], 0.86, 1.6, 1.4, [0.178, 0.18]],
    [[0.27, -0.08, 0.11], [0.02, -1, 0.12], [0.1, 0, 1], 0.8, 1.6, 1.4, [0.172, 0.174]],
    [[-0.18, 0.08, -0.11], [-0.18, -0.2, -0.95], [-0.45, 0.85, -0.25], 0.52, 0.9, 0.7, [0.168, 0.176]],
  ],
};
export const BAR = { at: [0, -0.24, -0.16], axis: [1, 0, 0], r: 0.09 };
const PALM = { open: [[0, -0.02, 0], [0.37, 0.34, 0.22]], loose: [[0, -0.06, 0.01], [0.39, 0.34, 0.3]], fist: [[0, -0.07, 0.03], [0.42, 0.35, 0.37]], bar: [[0, -0.05, 0.05], [0.42, 0.35, 0.32]] };
const WRIST = { open: [[-0.115, 0.27, -0.005], 0.4], loose: [[-0.05, 0.25, 0], 0.18], fist: [[0, 0.235, 0], 0], bar: [[0, 0.235, 0], 0] };
// Every pose: how closed, which path (0 fist, 1 bar).
const LOOSE = 0.55,
  POSES = [[0, 0], [0.14, 0], [0.28, 0], [0.42, 0], [0.55, 0], [0.66, 0], [0.78, 0], [0.89, 0], [1, 0], [0.78, 1], [1, 1]];
const blend = (a, b, k) => (typeof a === 'number' ? mix(a, b, k) : a.map((v, i) => blend(v, b[i], k)));
const between = (table, t, path) => (t <= LOOSE ? blend(table.open, table.loose, t / LOOSE) : blend(table.loose, path ? table.bar : table.fist, (t - LOOSE) / (1 - LOOSE)));

const N = 28,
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
  const tail = at(-BACK).p, spot = new T.Vector3();
  // Nearest place on the line: [how far along, distance to the skin].
  const near = (q, from = -BACK, to = 1) => {
    let best = 1e9,
      s = 0,
      m = null,
      o = null,
      h = 0;
    const seg = (a, b, sa, sb) => {
      const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z,
        t = clamp(((q.x - a.x) * ux + (q.y - a.y) * uy + (q.z - a.z) * uz) / (ux * ux + uy * uy + uz * uz)),
        d = hypot(q.x - a.x - ux * t, q.y - a.y - uy * t, q.z - a.z - uz * t);
      if (d < best) (best = d), (s = mix(sa, sb, t)), (m = a), (o = b), (h = t);
    };
    if (from < 0) seg(from === -BACK ? tail : at(from).p, line[0].p, from, 0);
    for (let i = max(0, Math.floor(from * N)); i < Math.floor(to * N); i++) seg(line[i].p, line[i + 1].p, i / N, (i + 1) / N);
    spot.copy(m).lerp(o, h);
    return [s, best - (s <= 0 ? ra : mix(ra, rb, smooth(0.1, 0.8, s)))];
  };
  return { S, at, near, line, spot };
}
const pose = (t, path = 0) => {
  const [pc, pr] = between(PALM, t, path),
    [wp, tilt] = between(WRIST, t, path);
  return { t, path, digits: between(FINGER, t, path).map(digit), pc, pr, palm: ball(...pc, ...pr), wrist: new T.Matrix4().compose(V(wp), new T.Quaternion().setFromEuler(new T.Euler(0, 0, tilt)), new T.Vector3(1, 1, 1)) };
};

// The whole skin of a pose as one field, with the way out of it in G.
function hull({ t, path, digits, pc, pr, wrist }) {
  const G = new T.Vector3(), g = new T.Vector3(), up = new T.Vector3().setFromMatrixColumn(wrist, 1), wp = new T.Vector3().setFromMatrixPosition(wrist), full = smooth(0.3, 1, t);
  let d = 0;
  const join = (e, k) => {
    const h = max(k - abs(d - e), 0) / k, m = d < e ? h / 2 : 1 - h / 2;
    d = min(d, e) - h * h * k * 0.25;
    G.lerp(g, m);
  };
  const oval = (q, c, r) => {
    const x = (q.x - c[0]) / r[0], y = (q.y - c[1]) / r[1], z = (q.z - c[2]) / r[2], k = hypot(x, y, z);
    g.set(x / r[0], y / r[1], z / r[2]);
    const l = g.length() || 1;
    g.multiplyScalar(1 / l);
    return (k * (k - 1)) / l;
  };
  const press = smooth(0.55, 1, t) * (path ? 0.4 : 0.8), KD = mix(0.05, 0.03, full), KP = mix(0.06, 0.09, full);
  return { G, at(q) {
    d = 9;
    for (const f of digits) { const e = f.near(q); g.subVectors(q, f.spot).normalize(); if (d === 9) (d = e[1]), G.copy(g); else join(e[1], KD); }
    const a = oval(q, pc, pr); join(a, KP);
    const h = max(-0.16, min(0.12, g.subVectors(q, wp).dot(up)));
    g.addScaledVector(up, -h); const l = g.length(); g.multiplyScalar(1 / l); join(l - 0.262, 0.1);
    if (press) {
      const e = oval(q, ROUND[0], ROUND[1]), k = 0.14, b = max(k - abs(d - e), 0) / k, m = d > e ? b / 2 : 1 - b / 2, n = max(d, e) + b * b * k * 0.25;
      d = mix(d, n, press); G.lerp(g, m * press);
    }
    G.normalize();
    return d;
  } };
}
const ROUND = [[0, -0.17, -0.04], [0.46, 0.455, 0.435]];

// ---- the glove
const CELL = 0.05;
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
    body = melt(0.12, ball(0, -0.03, 0.0, 0.36, 0.34, 0.215), ball(-0.03, 0.05, 0.05, 0.27, 0.25, 0.21), rod(on(-0.16), on(0.12), 0.255, 0.27)),
    pads = melt(0.16, ball(-0.2, 0.0, -0.09, 0.15, 0.22, 0.14), ball(0.18, 0.02, -0.08, 0.15, 0.22, 0.135), ball(-0.02, -0.27, -0.08, 0.27, 0.12, 0.13)),
    bowl = ball(-0.01, -0.05, -0.5, 0.33, 0.3, 0.37),
    fingers = melt(0.05, ...tubes);
  const field = (p) => {
    const d = body(p), e = -bowl(p), h = max(0.2 - abs(d - e), 0) / 0.2,
      cut = max(d, e) + h * h * 0.05, k = pads(p), w = max(0.11 - abs(cut - k), 0) / 0.11,
      base = min(cut, k) - w * w * 0.0275, own = fingers(p), j = max(0.055 - abs(base - own), 0) / 0.055;
    return min(base, own) - j * j * 0.055 * 0.25;
  };
  const raw = mesh(field, [-0.76, -0.94, -0.5], [0.76, 0.5, 0.36], CELL),
    P0 = raw.attributes.position,
    // The end inside the cuff is never seen.
    keep = [],
    used = new Map(),
    X0 = [];
  for (let i = 0; i < raw.index.count; i += 3) {
    const t = [0, 1, 2].map((c) => raw.index.getX(i + c));
    if (t.every((v) => q.fromBufferAttribute(P0, v).applyMatrix4(unW).y > 0.03)) continue;
    for (const v of t) {
      if (!used.has(v)) used.set(v, X0.push(new T.Vector3().fromBufferAttribute(P0, v)) - 1);
      keep.push(used.get(v));
    }
  }
  const n = X0.length,
    ring = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < keep.length; i += 3) for (let a = 0; a < 3; a++) ring[keep[i + a]].add(keep[i + ((a + 1) % 3)]), ring[keep[i + ((a + 1) % 3)]].add(keep[i + a]);
  const around = ring.map((s) => [...s]);
  // Where every point lives: how much on which finger and where on it, how much at the wrist.
  const place = X0.map((x) => {
    const w = open.digits.map((d) => {
      const [s, e] = d.near(x),
        a = d.at(s),
        o = x.clone().sub(a.p);
      return { s, r: a.r, side: o.dot(d.S), back: o.dot(a.U), along: o.dot(a.D), w: smooth(0.02, 0.5, s) * exp(-max(e, 0) / 0.035) };
    });
    // Between two fingers the nearer one wins, softly.
    const sum = w.reduce((a, b) => a + b.w ** 3, 0), most = max(...w.map((v) => v.w));
    for (const v of w) v.w = sum > 1e-9 ? (v.w ** 3 / sum) * most : 0;
    const l = x.clone().applyMatrix4(unW);
    return { x, l, wrist: smooth(-0.2, -0.02, l.y) * (1 - most), w, most, bowl: 1 - smooth(-0.02, 0.1, bowl(x.toArray())) };
  });
  const relax = (X, amount, times, only, plain) => {
    for (let k = 0; k < times; k++)
      for (const f of plain ? [amount] : [amount, -amount * 1.04]) {
        const Y = X.map((x, i) => {
          const m = new T.Vector3();
          for (const j of around[i]) m.add(X[j]);
          return x.clone().lerp(m.multiplyScalar(1 / around[i].length), f * (only ? only[i] : 1));
        });
        Y.forEach((y, i) => X[i].copy(y));
      }
  };
  const shape = (o) => {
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
    if (settle) for (let k = 0; k < 9; k++) {
      if (k < 8) relax(X, 0.5, 1, null, true);
      X.forEach((x, i) => {
        const much = settle * (1 - smooth(0.012, 0.05, hit[i])) * (1 - place[i].wrist) * (1 - place[i].bowl * (1 - full));
        if (much > 0.01) { const e = skin.at(x); x.addScaledVector(skin.G, -max(-0.07, min(0.07, e)) * much); }
      });
    }
    relax(X, 0.4, 1);
    return X;
  };
  // The hem: a soft roll that lies under the pink ring and moves with the wrist.
  const hem = new T.TorusGeometry(0.262, 0.038, 7, 32).rotateX(PI / 2).translate(0, -0.052, 0),
    hn = hem.attributes.position.count,
    index = [...keep, ...Array.from(hem.index.array, (v) => v + n)];
  const finish = (o) => {
    const X = shape(o), hg = hem.clone().applyMatrix4(o.wrist), g = new T.BufferGeometry(), a = new Float32Array((n + hn) * 3);
    X.forEach((x, i) => x.toArray(a, i * 3));
    a.set(hg.attributes.position.array, n * 3);
    g.setAttribute('position', new T.BufferAttribute(a, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    g.attributes.normal.array.set(hg.attributes.normal.array, n * 3);
    // Shade in the folds: how much of the way out of the skin is taken by something else.
    const c = new Float32Array((n + hn) * 3).fill(1), p = new T.Vector3(), nn = new T.Vector3(), y = new T.Vector3(), un = o.wrist.clone().invert(), l = new T.Vector3();
    for (let i = 0; i < n + hn; i++) {
      p.fromBufferAttribute(g.attributes.position, i);
      nn.fromBufferAttribute(g.attributes.normal, i);
      let s = 0;
      for (const [h, k] of [[0.05, 0.42], [0.11, 0.33], [0.2, 0.25]]) {
        y.copy(p).addScaledVector(nn, h);
        let d = o.palm(y.toArray());
        for (const f of o.digits) d = min(d, f.near(y)[1]);
        l.copy(y).applyMatrix4(un);
        d = min(d, hypot(hypot(l.x, l.z) - 0.3, l.y - 0.012) - 0.056);
        s += clamp((h - d) / h - 0.12) * k;
      }
      c.fill(clamp(1 - 0.92 * s), i * 3, i * 3 + 3);
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    return g;
  };
  const all = POSES.map(([t, path]) => finish(pose(t, path))),
    g = all[0];
  g.morphTargetsRelative = true;
  for (const k of ['position', 'normal', 'color']) {
    const zero = g.attributes[k].array;
    g.morphAttributes[k] = all.slice(1).map((o) => new T.BufferAttribute(o.attributes[k].array.map((v, i) => v - zero[i]), 3));
  }
  // The bounds must hold every pose.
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
    [0.27, 0.078], [R - 0.004, 0.078, 0.016], [R - 0.004, 0.105, 0.004], [R - 0.016, 0.109], [R - 0.016, 0.116], [R - 0.002, 0.121, 0.005],
    [R - 0.002, 0.212, 0.005], [R - 0.016, 0.217], [R - 0.016, 0.224], [R + 0.004, 0.23, 0.007], [R + 0.004, 0.286, 0.021],
    [0.281, 0.286, 0.013], [0.262, 0.262, 0.006], [0.262, 0.196, 0.006], [0.226, 0.19, 0.005], [0.226, 0.16],
  ], 48, 3));
  const hub = turned([[0.23, 0.165], [0.17, 0.165, 0.01], [0.16, 0.178, 0.006], [0.1, 0.178, 0.01], [0.09, 0.166], [0, 0.166]], 28, 1),
    pink = new T.TorusGeometry(0.302, 0.056, 10, 48).rotateX(PI / 2).translate(0, 0.012, 0),
    heads = [], holes = [hub];
  for (const a of SCREWS) {
    const m = new T.Matrix4().compose(new T.Vector3(sin(a) * (R - 0.005), 0.1665, cos(a) * (R - 0.005)), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(sin(a), 0, cos(a))), new T.Vector3(1, 1, 1));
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
