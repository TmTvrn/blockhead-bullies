// Where every barrel of the cobra lies. One smooth line of fixed length from the ball under the head (s = 0) to the tip
// of the tail (s = LEN).
// Barrels sit on it by length, so none can stretch: when the head rises, the coil really gives up body and the tail
// slides round after it.
//   coil(P, J)   resting shapes: neck > ring on the floor > tail, whose tip goes where P.tx/ty/tz says
//   wind(P, J, t, v)   sidewinding: every stretch of him lies still on the floor, lifts, swings forward, lies down
//     again. Exact for speed v
//   stair(J)     a spiral stair, for friends
//   frames(J, Q, C)    turns of barrels (Q) and collars (C); his back stays up on the floor and behind on the neck
import * as T from 'three';
import { N, R as THICK, LONG } from './model.js';
const R = THICK.map((r) => r * 1.085); // the collars carry him, not the barrels
const { sin, cos, PI, max, min, hypot, sqrt, abs, floor } = Math,
  V = () => new T.Vector3();
export const S = [0];
for (const l of LONG) S.push(S.at(-1) + l);
const LEN = S[N];
const thick = (s) => {
  let i = 0;
  while (i < N - 1 && S[i + 1] < s) i++;
  return R[i] + (R[i + 1] - R[i]) * min(1, max(0, (s - S[i]) / LONG[i]));
};
const RING = 1.76,
  GROW = 0.1,
  NECK = 5.4,
  WAVE = 6.2,
  BEAT = 1.5,
  STEP = 0.55,
  DOWN = 0.5;
// ---- a line of points with its length so far
const MAX = 260,
  X = Array.from({ length: MAX }, V),
  L = new Float32Array(MAX);
let n = 0;
const start = () => {
    n = 0;
  },
  put = (x, y, z) => {
    X[n].set(x, y, z);
    L[n] = n ? L[n - 1] + X[n].distanceTo(X[n - 1]) : 0;
    n++;
  };
const read = (s, out) => {
  let a = 0,
    b = n - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (L[m] <= s) a = m;
    else b = m;
  }
  const k = (s - L[a]) / max(1e-6, L[b] - L[a]);
  return out.lerpVectors(X[a], X[b], k);
};
const B = Array.from({ length: 6 }, V),
  C4 = Array.from({ length: 4 }, V),
  W = V(),
  W2 = V(),
  W3 = V(),
  up = V(),
  tan = V(),
  goal = V(),
  aim = V();
// The six shares at u, worked out once: the searches ask for the same few places again and again.
const SHARE = new Map(),
  share = (u) => {
    let c = SHARE.get(u);
    if (!c) {
      const q = 1 - u;
      c = Float64Array.of(q ** 5, 5 * q ** 4 * u, 10 * q ** 3 * u * u, 10 * q * q * u ** 3, 5 * q * u ** 4, u ** 5);
      SHARE.set(u, c);
    }
    return c;
  };
function quint(u, o) {
  const c = share(u);
  let x = 0,
    y = 0,
    z = 0;
  for (let i = 0; i < 6; i++) {
    const b = B[i],
      k = c[i];
    x += b.x * k;
    y += b.y * k;
    z += b.z * k;
  }
  return o.set(x, y, z);
}
function cubic(u, o) {
  const q = 1 - u;
  return o
    .set(0, 0, 0)
    .addScaledVector(C4[0], q * q * q)
    .addScaledVector(C4[1], 3 * q * q * u)
    .addScaledVector(C4[2], 3 * q * u * u)
    .addScaledVector(C4[3], u * u * u);
}
const long = (f, k) => {
  let l = 0;
  f(0, W2);
  for (let i = 1; i <= k; i++) {
    f(i / k, W3);
    l += W3.distanceTo(W2);
    W2.copy(W3);
  }
  return l;
};
// The neck: from the head down, back, out over his chest, and flat into what lies on the floor. `bow` = how deep the S
// is.
// Six numbers each, searched by machine for the gentlest bends: no joint of the neck turns more than about 50 degrees.
const REST = [1.63, 0.28, 1.26, 0.82, 0.25],
  CRAWL = [1.95, -0.36, 1.23, 0.86, -0.06, 0.99, 0.3];
function neck(P, base, way, bow, K = REST) {
  up.set(P.ux, 1, P.uz).normalize();
  const h = max(0.6, P.hy - base.y);
  B[0].set(P.hx, P.hy, P.hz);
  B[1].copy(B[0]).addScaledVector(up, -K[4] * h);
  B[1].z -= 0.3 * bow;
  B[5].copy(base);
  B[4].copy(base).addScaledVector(way, -K[0]);
  B[2].lerpVectors(B[0], base, 0.5);
  B[2].z += 1.5 * bow;
  B[2].x += 1.3 * P.sway;
  B[2].y = base.y + K[3] * h;
  B[3].lerpVectors(B[4], B[0], K[1]);
  B[3].z -= 0.5 * bow;
  B[3].x -= 0.9 * P.sway;
  B[3].y = base.y + K[2] * h;
}
const ringAt = (P, q, o) => {
  const r = RING + P.loose + GROW * q,
    a = PI + P.turn0 + q;
  return o.set(sin(a) * r, 0, cos(a) * r + P.bz);
};
const ringLong = (P, q) => (RING + P.loose) * q + (GROW * q * q) / 2;
export function coil(P, J) {
  ringAt(P, 0, W);
  W.y = R[5];
  const a0 = PI + P.turn0;
  tan.set(cos(a0), 0, -sin(a0));
  const base = W.clone();
  // `len` of him is neck: the S takes up what the head does not need, so that sways and shudders never drag the coil
  // about.
  {
    let a = -0.15,
      b = 1.35;
    for (let i = 0; i < 12; i++) {
      const m = (a + b) / 2;
      neck(P, base, tan, m);
      if (long(quint, 24) < P.len) a = m;
      else b = m;
    }
  }
  start();
  for (let i = 0; i <= 44; i++) {
    quint(i / 44, W);
    put(W.x, W.y, W.z);
  }
  const N0 = L[n - 1],
    rest = LEN - N0;
  goal.set(P.tx, P.ty, P.tz);
  aim.set(P.dx, P.dy, P.dz).normalize();
  let leave = P.leave;
  if (P.lie > 0) {
    const c = RING + P.loose,
      e = (-c + sqrt(c * c + 2 * GROW * rest)) / GROW,
      k = P.lie;
    ringAt(P, e, W);
    W.multiplyScalar(1.16);
    W.y = R[N];
    goal.lerp(W, k);
    aim.lerp(W.set(cos(a0 + e), 0, -sin(a0 + e)), k).normalize();
    leave += (e - 2.2 - leave) * k;
  }
  const tail = (q, f) => {
    ringAt(P, q, C4[0]);
    C4[0].y = thick(N0 + ringLong(P, q));
    const a = a0 + q;
    C4[3].copy(goal);
    const d = C4[3].distanceTo(C4[0]),
      k = 0.1 + f * d;
    C4[1].set(cos(a), 0, -sin(a)).multiplyScalar(k).add(C4[0]);
    C4[2].copy(aim).multiplyScalar(-k).add(C4[3]);
    // The line may not dip under the floor on its way up.
    C4[1].y = max(C4[1].y, 0.5);
    C4[2].y = max(C4[2].y, 0.4);
  };
  // All of him has to go somewhere: the tail makes a wider or a narrower bow first, and only then lies further round
  // the ring.
  const over = (q, f) => {
      tail(q, f);
      return ringLong(P, q) + long(cubic, 12) - rest;
    },
    SLIM = 0.2,
    WIDE = 1.7;
  let q = leave,
    f = SLIM,
    a = 0.3,
    b = 7.5;
  if (over(q, SLIM) > 0) {
    b = q;
    for (let i = 0; i < 12; i++) {
      q = (a + b) / 2;
      if (over(q, SLIM) > 0) b = q;
      else a = q;
    }
  } else if (over(q, WIDE) < 0) {
    a = q;
    f = WIDE;
    for (let i = 0; i < 12; i++) {
      q = (a + b) / 2;
      if (over(q, WIDE) > 0) b = q;
      else a = q;
    }
  } else {
    a = SLIM;
    b = WIDE;
    for (let i = 0; i < 12; i++) {
      f = (a + b) / 2;
      if (over(q, f) > 0) b = f;
      else a = f;
    }
  }
  tail(q, f);
  const m = Math.ceil(q * 14);
  for (let i = 1; i <= m; i++) {
    ringAt(P, (q * i) / m, W);
    put(W.x, thick(N0 + ringLong(P, (q * i) / m)), W.z);
  }
  for (let i = 1; i <= 30; i++) {
    cubic(i / 30, W);
    put(W.x, W.y, W.z);
  }
  J.forEach((p, i) => {
    read(S[i], p);
    p.y = max(p.y, R[i]);
  });
  // No joint folds further than it can, whatever the tail is asked to do.
  let bent = false;
  ax.subVectors(J[7], J[6]).normalize();
  for (let i = 8; i <= N; i++) {
    ay.subVectors(J[i], bent ? az : J[i - 1]).normalize();
    az.copy(J[i]);
    const c = ax.dot(ay);
    if (c < 0.6) {
      hint.copy(ay).addScaledVector(ax, -c);
      if (hint.lengthSq() < 1e-6) hint.set(0, 1, 0);
      ay.copy(ax).multiplyScalar(0.6).addScaledVector(hint.normalize(), 0.8);
      bent = true;
    }
    if (bent) {
      J[i].copy(J[i - 1]).addScaledVector(ay, LONG[i - 1]);
      if (J[i].y < R[i]) J[i].y = R[i];
    }
    ax.copy(ay);
  }
  // Laughter and swallowed slime run through him as a wave.
  if (P.rip > 0.001)
    J.forEach((p, i) => {
      const k = min(1, i / 4) * (i < 5 ? 0.15 : 1);
      p.y += P.rip * k * max(0, sin(P.ripAt * 2 * PI - i * 0.62)) ** 2;
    });
}
// ---- sidewinding
const M = 120,
  D = new Float32Array(M + 1),
  H = new Float32Array(M + 1),
  G = new Float32Array(M + 1);
let made = -1,
  drift = 0,
  mean = 0;
function table(k) {
  if (abs(k - made) < 0.004) return;
  made = k;
  const a = STEP * k,
    m = (-2 * a) / DOWN,
    w = 1 - DOWN;
  let sum = 0;
  const x = new Float32Array(M + 1);
  for (let i = 0; i <= M; i++) {
    const p = i / M;
    let d, h, dd, dh;
    if (p <= DOWN) {
      d = a + m * p;
      dd = m;
      h = dh = 0;
    } else {
      const u = (p - DOWN) / w,
        u2 = u * u,
        u3 = u2 * u;
      d = (2 * u3 - 3 * u2 + 1) * -a + (u3 - 2 * u2 + u) * w * m + (-2 * u3 + 3 * u2) * a + (u3 - u2) * w * m;
      dd = ((6 * u2 - 6 * u) * -a + (3 * u2 - 4 * u + 1) * w * m + (6 * u - 6 * u2) * a + (3 * u2 - 2 * u) * w * m) / w;
      const e = min(1, k * 1.6) * 0.5;
      h = e * sin(PI * u) ** 2;
      dh = (e * PI * sin(2 * PI * u)) / w;
    }
    D[i] = d;
    H[i] = h;
    x[i] = sqrt(max(0.12, 1 - (dd * dd + dh * dh) / (WAVE * WAVE)));
    if (i) sum += (x[i] + x[i - 1]) / 2 / M;
  }
  mean = sum;
  G[0] = 0;
  for (let i = 1; i <= M; i++) G[i] = G[i - 1] - ((x[i] + x[i - 1]) / 2 - mean) / M;
  drift = WAVE * BEAT * (mean - x[10]);
}
const pick = (A, p) => {
  const u = (p - floor(p)) * M,
    i = min(M - 1, floor(u));
  return A[i] + (A[i + 1] - A[i]) * (u - i);
};
export const pace = (k) => {
  table(k);
  return hypot(((2 * STEP * made) / DOWN) * BEAT, drift);
}; // how fast he goes, units a second
function crawlAt(s, t, o) {
  const p = t * BEAT - s / WAVE + 40,
    x = mean * (s - NECK) + WAVE * pick(G, p),
    z = pick(D, p),
    v = ((2 * STEP * made) / DOWN) * BEAT,
    l = hypot(v, drift) || 1,
    c = v / l,
    q = -drift / l;
  // Turned so that what lies on the floor goes straight back under him.
  return o.set(x * c - z * q, thick(s) + pick(H, p) + 0.08 * min(1, pick(H, p) * 9), x * q + z * c);
}
export function wind(P, J, t, k) {
  table(k);
  const c = V();
  crawlAt(NECK, t, W);
  crawlAt(NECK + 0.05, t, W2);
  c.copy(W2).sub(W).normalize();
  const sx = -2.5,
    base = W.clone();
  base.x += sx;
  const Q = { ...P, hx: P.hx + sx + CRAWL[5], sway: CRAWL[6] };
  let a = -0.2,
    b = 3; // the S takes up whatever is left of the neck, so his body keeps its place
  for (let i = 0; i < 12; i++) {
    const m = (a + b) / 2;
    neck(Q, base, c, m, CRAWL);
    if (long(quint, 26) < NECK) a = m;
    else b = m;
  }
  start();
  for (let i = 0; i <= 40; i++) {
    quint(i / 40, W);
    put(W.x, W.y, W.z);
  }
  const l = L[n - 1] / NECK;
  J.forEach((p, i) => {
    if (S[i] < NECK) {
      read(S[i] * l, p);
      p.y = max(p.y, R[i] + 0.09);
    } else {
      crawlAt(S[i], t, p);
      p.x += sx;
    }
  });
}
// A spiral stair of one turn and a half, tail to the front, head as the landlady on top.
const CURL = [0.02, 2.8, 0.02, 0.15, 0.43, 1.58];
export const STAIR = { r: 1.62, top: 3.15, from: CURL[5], to: 14.4, a: 4.55 };
export function stair(P, J) {
  const { r, top, to, a: a0 } = STAIR,
    from = CURL[5];
  J.forEach((p, i) => {
    const s = S[i],
      u = max(0, (s - from) / (to - from)),
      a = a0 + max(0, min(s, 13.6) - from) / (r * 1.03);
    p.set(sin(a) * r, max(R[i], top + (R[i] - top) * (u < 1 ? u : 1)), cos(a) * r);
    if (s > 13.6) {
      p.x += cos(a) * (s - 13.6);
      p.z -= sin(a) * (s - 13.6);
    }
  });
  const a = a0,
    F = V();
  B[0].set(P.hx, P.hy, P.hz);
  F.set(sin(a) * r, top, cos(a) * r);
  B[1].copy(B[0]).y -= CURL[0];
  B[2].copy(B[0]).lerp(F, CURL[1]).y -= CURL[2];
  W.set(-cos(a), 0.24, sin(a));
  B[3].copy(F).addScaledVector(W, CURL[3]);
  B[4].copy(F).addScaledVector(W, CURL[4]);
  B[5].copy(F);
  start();
  for (let i = 0; i <= 30; i++) {
    quint(i / 30, W);
    put(W.x, W.y, W.z);
  }
  const l = L[n - 1] / from;
  J.forEach((p, i) => {
    if (S[i] < from) read(S[i] * l, p);
  });
}
// Keeps every barrel its length, from the head down, after shapes were mixed.
export function hold(J) {
  for (let i = 1; i <= N; i++) {
    W.subVectors(J[i], J[i - 1]);
    const l = W.length() || 1;
    J[i].copy(J[i - 1]).addScaledVector(W, LONG[i - 1] / l);
    if (J[i].y < R[i]) J[i].y = R[i];
  }
}
const ax = V(),
  ay = V(),
  az = V(),
  last = V(),
  hint = V(),
  mat = new T.Matrix4(),
  dir = Array.from({ length: N }, V),
  backs = Array.from({ length: N }, V);
const basis = (q, y, back) => {
  ay.copy(y);
  az.copy(back).negate().addScaledVector(ay, ay.dot(back)).normalize();
  ax.crossVectors(ay, az);
  q.setFromRotationMatrix(mat.makeBasis(ax, ay, az));
};
export function frames(J, Q, C) {
  last.set(0, 0, -1);
  for (let i = 0; i < N; i++) {
    const d = dir[i].subVectors(J[i], J[i + 1]).normalize(),
      v = abs(d.y);
    last.addScaledVector(d, -last.dot(d));
    hint.set(0, 1 - v, -v * (i < 9 ? 1 : 0.3));
    hint.addScaledVector(d, -hint.dot(d));
    last.normalize().addScaledVector(hint, i ? 0.7 : 1.5);
    last.addScaledVector(d, -last.dot(d)).normalize();
    backs[i].copy(last);
    basis(Q[i], d, last);
  }
  for (let i = 0; i <= N; i++) {
    const a = dir[max(0, i - 1)],
      b = dir[min(N - 1, i)];
    W.addVectors(a, b).normalize();
    basis(C[i], W, backs[min(N - 1, i)]);
  }
  return { dir, backs };
}
