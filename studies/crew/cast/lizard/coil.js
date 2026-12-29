// How the tail lies: a direction (d) and a width axis (w) for every ring of the bar, worked out from the root to the tip, and from them the points (p).
// At rest it is a spiral. Whatever else he does with it (folds it, taps, whispers, sits on it, lets it lie) is laid over that.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { Line } from '../../kit/curve.js';
import { burst } from './burst.js';
import { clear } from './clear.js';
import { frame, inBody, lowOf } from './spaces.js';
import { ROOT } from './model.js';
import { CLAW, DRAWN, HAND, SCARF, TAP } from './shapes.js';
import { LONG, RINGS, STEP, thick, wide } from './tail.js';
const { PI, abs, atan2, cos, floor, max, min, sign, sin, sqrt } = Math,
  V = () => new T.Vector3(),
  Q = () => new T.Quaternion(),
  rings = () => Array.from({ length: RINGS }, V),
  [, RY, RZ] = ROOT;
// Only for the length of one call.
const LAST = RINGS - 1,
  e = new T.Euler(),
  M = new T.Matrix4(),
  X = V(),
  Y = V(),
  Z = V(),
  u = V(),
  v = V(),
  root = V(),
  axle = V(),
  was = V(),
  lean = Q(),
  back = Q();

// ---- the spiral: a long foot, then turns that keep `gap` between them however thick the bar is there. Radius at s for outer radius r0.
const LEAD = 4.2,
  layer = (gap, s) => (thick(0) + gap) * (s - LEAD) - ((thick(0) - thick(1)) * (s * s - LEAD * LEAD)) / 2 / LONG,
  bend = (r0, gap, foot, s) =>
    mix(1 / foot, 1 / sqrt(max(0.2, r0 * r0 - layer(gap, max(LEAD, s)) / PI)), ease((s - LEAD + 1) / 1.6)),
  slack = (s) => bend(1.52, 0.13, 9, s),
  wound = (s) => bend(1.3, 0.03, 8, s),
  SLACK = Float64Array.from({ length: RINGS }, (_, i) => slack(i * STEP)),
  WOUND = Float64Array.from({ length: RINGS }, (_, i) => wound(i * STEP));
// How much the bar bends at ring i. k: 0 slack, 1 wound up, -1 open. `lead`: so much of it still lies straight.
function curl(i, k, open, lead) {
  const s = max(0, i * STEP - lead),
    k0 = lead ? slack(s) : SLACK[i];
  return k >= 0 ? mix(k0, lead ? wound(s) : WOUND[i], k) : mix(k0, open, min(1.1, -k));
}

// ---- what is laid over it: how much of it counts (k), and direction and width axis of every ring. Made once, filled anew for every picture.
const USES = Array.from({ length: 5 }, () => ({ k: 0, D: rings(), W: rings(), now: Q(), before: Q() })),
  line = new Line(60),
  POINTS = Array.from({ length: 16 }, V);
let used = 0; // how many of them this picture needs
// The root swings first, the end follows, and leaves first on the way back.
const front = (k, u) => ease(k * 1.5 - u * 0.5);

// A drawn shape. `turn`: the width axis goes from across him to upright, to this side; 0: it stays across him. `flat`: it is upright all along.
function draw({ bodyQ, headQ, bodyAt, headAt }, { k, shape, turn, flat, move, rolled }) {
  if (k <= 0.001) return null;
  const l = shape.map((c, i) => POINTS[i].set(c[0], c[1], c[2]));
  move?.(l);
  back.copy(bodyQ).invert();
  l.forEach((c, i) => {
    if (shape[i][3]) c.applyQuaternion(headQ).add(headAt).sub(bodyAt).applyQuaternion(back);
  });
  line.lay(l);
  const use = USES[used++],
    { D, W } = use;
  use.k = k;
  for (let i = 0; i < RINGS; i++) {
    const s = i / LAST;
    line.getTangentAt(min(0.9999, s), D[i]);
    if (turn) {
      const up = flat ? 1 : ease((s * LONG - 0.9) / 2.4);
      W[i].set(1 - up, turn * up, 0);
      W[i].addScaledVector(D[i], -W[i].dot(D[i]));
      if (W[i].lengthSq() < 1e-6) W[i].set(0, turn, 0);
      W[i].normalize();
    } else W[i].set(1, 0, 0);
    D[i].applyQuaternion(bodyQ);
    W[i].applyQuaternion(bodyQ);
  }
  if (rolled !== undefined) rollUp(use, rolled);
  return l.at(-1);
}
// Laid out only as far as `out`, the rest is a roll like a carpet: it opens on its way and never sweeps through the air.
const fat = (s) => sqrt(0.3 + 0.16 * (LONG - s)),
  rD = V(),
  rW = V();
function rollUp({ D, W }, out) {
  if (out > LONG - 0.02) return;
  const at = out / STEP,
    j = floor(at),
    left = j + 1 - at;
  if (j + 1 > LAST) return;
  rD.copy(D[j]);
  rW.copy(W[j]);
  const toD = u
      .copy(D[j + 1])
      .lerp(rD, left)
      .normalize(),
    toW = v.copy(W[j + 1]).lerp(rW, left);
  toW.addScaledVector(toD, -toW.dot(toD)).normalize();
  for (let i = j + 1; i < RINGS; i++) {
    W[i].copy(toW);
    D[i].copy(toD).applyAxisAngle(toW, (fat(out) - fat(i * STEP)) * 12.5);
  }
}
// Dead weight, from the root to the tip: down to the floor and along it.
function drop({ P, bodyQ }) {
  if (!(P.limp > 0.001)) return;
  const use = USES[used++];
  use.k = P.limp;
  for (let i = 0; i < RINGS; i++) {
    const s = i * STEP,
      f = ease((s - 0.3) / 1.2),
      g = ease((s - 2.35) / 1.2),
      h = PI + 0.22 * sin(s * 1.1) * P.kink + (s - 2.5) * 0.3,
      D = use.D[i];
    D.set(0, 0, -1)
      .applyQuaternion(bodyQ)
      .multiplyScalar(1 - f)
      .addScaledVector(v.set(0, -1, -0.12), f * (1 - g));
    D.x += g * -sin(h);
    D.z += g * cos(h);
    D.y += P.flip * ease((s - 8.5) / 4);
    D.normalize();
    use.W[i]
      .set(-cos(h), 0, -sin(h))
      .multiplyScalar(g)
      .add(
        v
          .set(1, 0, 0)
          .applyQuaternion(bodyQ)
          .multiplyScalar(1 - g),
      );
  }
  rollUp(use, P.roll);
}

// ---- he sits on it: an oval under his seat, `high` from floor to seat, one turn and a third, its end in its own middle. The flatter, the longer: the length is always all of it.
const N = 140,
  FOOT = 26, // so many of its points lead from the root to the oval
  ovalY = new Float64Array(N),
  ovalZ = new Float64Array(N),
  // Per point of the oval: how high and how deep it lies there, in half axes.
  OVAL = Array.from({ length: N - FOOT }, (_, i) => {
    const u = i / (N - 1 - FOOT),
      a = PI + u * 2 * PI * 1.36;
    return {
      sin: sin(a),
      cos: cos(a),
      up: 1 - ease((u - 0.45) / 0.55) * 0.93,
      deep: 1 - 0.46 * ease((u - 0.25) / 0.7),
    };
  });
let ovalFor = NaN;
function ovalOf(high) {
  if (high === ovalFor) return;
  ovalFor = high;
  const b0 = high / 2 - thick(0.3) / 2,
    cy = -0.62 - high / 2;
  for (let i = 0; i < N; i++) {
    if (i < FOOT) {
      const u = i / FOOT,
        f = 1 - u;
      ovalY[i] = f * f * RY + 2 * f * u * RY + u * u * cy;
    } else {
      const o = OVAL[i - FOOT];
      ovalY[i] = cy + b0 * o.up * o.sin;
    }
  }
  let lo = 0.5,
    hi = 6;
  for (let k = 0; k < 11; k++) {
    const half = (lo + hi) / 2;
    if (stretch(half) > LONG) hi = half;
    else lo = half;
  }
}
// Lays the oval out with this half length and says how long the bar would be then.
function stretch(half) {
  const cz = RZ - 0.75 + half;
  let long = 0;
  for (let i = 0; i < N; i++) {
    if (i < FOOT) {
      const u = i / FOOT,
        f = 1 - u;
      ovalZ[i] = f * f * (RZ - 0.3) + 2 * f * u * (cz - half) + u * u * (cz - half);
    } else {
      const o = OVAL[i - FOOT];
      ovalZ[i] = cz + half * o.deep * o.cos;
    }
    if (i) long += apart(i);
  }
  return long;
}
const apart = (i) => {
  const y = ovalY[i] - ovalY[i - 1],
    z = ovalZ[i] - ovalZ[i - 1];
  return sqrt(y * y + z * z);
};
const seatD = rings(),
  seatW = V(),
  sofar = new Float64Array(N);
function sitOn({ P, bodyQ }) {
  ovalOf(P.coil);
  for (let i = 1; i < N; i++) sofar[i] = sofar[i - 1] + apart(i);
  for (let i = 0, j = 1; i < RINGS; i++) {
    const s = (i / LAST) * sofar[N - 1];
    while (j < N - 1 && sofar[j] < s) j++;
    seatD[i]
      .set(0, ovalY[j] - ovalY[j - 1], ovalZ[j] - ovalZ[j - 1])
      .normalize()
      .applyQuaternion(bodyQ);
  }
  seatW.set(1, 0, 0).applyQuaternion(bodyQ);
}

// ---- which shapes this moment needs. Gives back how much its end has to be somewhere, and puts the place into `aim`.
const aim = V();
function lay(him) {
  const { P, bodyQ, bodyAt } = him;
  let aimed = 0;
  const over = (use, there = 1) => {
    const end = draw(him, use),
      k = end ? front(use.k, 1) * there : 0;
    if (k <= aimed) return;
    aimed = k;
    aim.copy(end).applyQuaternion(bodyQ).add(bodyAt);
  };
  const pull = (l) => {
    const n = l.length - 1;
    for (let i = 3; i <= n; i++) {
      const k = ((i - 2) / (n - 2)) ** 1.5;
      l[i].x += P.tx * k;
      l[i].y += P.ty * k;
      l[i].z += P.tz * k;
    }
  };
  used = 0;
  drop(him);
  over(
    { k: P.wrap, shape: SCARF, turn: 1, flat: true, move: (l) => sink(P, l), rolled: P.roll },
    ease((P.roll - LONG + 1.2) / 1.2),
  );
  over({ k: P.tap, shape: TAP, turn: 0, move: pull });
  over({ k: P.hand, shape: HAND, turn: 1, move: pull });
  over({
    k: P.claw,
    shape: CLAW,
    turn: 0,
    move: (l) => {
      l.forEach((c, i) => c.lerp(v.set(...DRAWN[i]), P.load));
      pull(l);
    },
  });
  if (P.sit4 > 0.001) sitOn(him);
  return aimed;
}
// The scarf sinks as a whole (tdrop), or only the upper arm does, so that he can look over it (peek).
function sink(P, l) {
  l.forEach((c, i) => {
    if (i < 2) return;
    const k = min(1, (i - 1) / 5),
      top = ease((i - 7) / 4);
    c.y += P.tdrop * k * k - 1.16 * P.peek * top - 0.25 * P.peek * k + P.rat * k * (0.6 + 0.5 * top);
    c.z += 0.1 * P.peek * top;
    c.x += 0.6 * P.rat * k;
  });
}

// ---- ring by ring
const now = Q(),
  before = Q(),
  link = Q(),
  bent = Q(),
  whole = Q();
// q.slerp(to, t), without its sines where all of it or nothing of it is wanted. (A sign too many does not matter: both are the same turn.)
function blend(q, to, t) {
  if (t !== 0 && t !== 1) return q.slerp(to, t);
  const near = abs(q.dot(to)) >= 0.9995;
  if (t === 1) q.copy(to);
  return near ? q.normalize() : q;
}
// Change from one use to another. What is mixed is how much the bar bends from ring to ring, never where it points; so it unrolls like a fern and cannot dent.
function mixUses(i, d, w) {
  const u = i / LAST;
  frame(now, d, w);
  if (i) bent.copy(before.invert().multiply(now));
  else bent.copy(now);
  before.copy(now);
  for (let n = 0; n < used; n++) {
    const use = USES[n];
    frame(use.now, use.D[i], use.W[i]);
    link.copy(use.now);
    if (i) link.copy(use.before.invert().multiply(use.now));
    blend(bent, link, front(use.k, u));
    use.before.copy(use.now);
  }
  if (i) whole.multiply(bent).normalize();
  else whole.copy(bent);
  d.set(0, 1, 0).applyQuaternion(whole);
  w.set(1, 0, 0).applyQuaternion(whole);
}
// It is a thick bar: no bend tighter than its own thickness, and it twists slowly.
const TIGHT = STEP / 0.5,
  STRAIGHT = cos(TIGHT) + 1e-6,
  TWIST = 0.1;
function stiffen(i, d, w) {
  const d0 = d[i - 1],
    w0 = w[i - 1];
  if (d0.dot(d[i]) < STRAIGHT && d0.angleTo(d[i]) > TIGHT) {
    axle.crossVectors(d0, d[i]);
    if (axle.lengthSq() < 1e-8) axle.copy(w0);
    d[i].copy(d0).applyAxisAngle(axle.normalize(), TIGHT);
  }
  was.copy(w0).addScaledVector(d[i], -w0.dot(d[i])).normalize();
  w[i].addScaledVector(d[i], -w[i].dot(d[i])).normalize();
  const across = axle.crossVectors(was, w[i]).dot(d[i]),
    along = was.dot(w[i]);
  if (along > 0 && abs(across) < TWIST * along) return; // most rings hardly twist: no need to know how much
  const twist = atan2(across, along);
  if (abs(twist) > TWIST) w[i].copy(was).applyAxisAngle(d[i], TWIST * sign(twist));
}
// The spiral, and he on it.
const FREE = Float64Array.from({ length: RINGS }, (_, i) => clamp01((i * STEP) / 0.6)), // right behind the clamp it cannot move yet
  OUTER = Float64Array.from({ length: RINGS }, (_, i) => ease((i * STEP) / 9));
function windUp({ P, G, bodyQ, bar: { d, w } }) {
  const { sit4, whip, lead, wag, wag2 } = P,
    tight = P.wind + G.tw.x * (1 - P.stiff),
    open = 0.1 + 0.05 * G.tn.x,
    beat = P.t * P.wagf,
    late = P.t * P.wagf2,
    by = G.ts.x;
  lean.setFromEuler(e.set(P.tp + 0.25 * G.tn.x, P.ty0 + 0.3 * by, P.tr, 'YXZ')).premultiply(bodyQ);
  let a = P.ta;
  for (let i = 0; i < RINGS; i++) {
    const s = i * STEP,
      sway =
        (wag2 ? by + wag * sin(beat - s * 0.42) + wag2 * sin(late - s * 0.42) : by + wag * sin(beat - s * 0.42)) *
        0.1 *
        s *
        FREE[i],
      side = sin(sway),
      ahead = cos(sway);
    d[i].set(side, sin(a), -cos(a) * ahead).applyQuaternion(lean);
    w[i].set(ahead, 0, side).applyQuaternion(lean);
    a += curl(i, min(1.05, tight + whip * OUTER[i]), open, lead) * STEP * FREE[i];
  }
  if (!(sit4 > 0.001)) return;
  for (let i = 0; i < RINGS; i++) {
    d[i].multiplyScalar(1 - sit4).addScaledVector(seatD[i], sit4);
    w[i].multiplyScalar(1 - sit4).addScaledVector(seatW, sit4);
    if (d[i].lengthSq() < 1e-4) d[i].copy(seatD[i]);
  }
}
// From the root out: the shapes over it, no bend too tight, and where every ring is then.
function uncoil({ P, bar: { p, d, w } }) {
  const mixed = used > 0 || P.sit4 > 0.001; // only then two directions can cancel each other out
  for (let i = 0; i < RINGS; i++) {
    const di = d[i],
      wi = w[i];
    if (used) mixUses(i, di, wi);
    if (mixed && i && di.lengthSq() < 1e-4) di.copy(d[i - 1]);
    di.normalize();
    wi.addScaledVector(di, -wi.dot(di));
    if (i && wi.lengthSq() < 1e-4) wi.copy(w[i - 1]);
    wi.normalize();
    if (!i) {
      p[0].copy(root).addScaledVector(di, 0.75);
      continue;
    }
    stiffen(i, d, w);
    p[i]
      .copy(p[i - 1])
      .addScaledVector(d[i - 1], STEP / 2)
      .addScaledVector(di, STEP / 2);
  }
}

// ---- the lot
export function placeTail(him) {
  const {
    P,
    me,
    bar: { p, d, w },
  } = him;
  inBody(him, root, ...ROOT);
  const aimed = lay(him);
  windUp(him);
  uncoil(him);
  // The end goes exactly where it is wanted; the little that is missing is spread over the whole length.
  if (aimed > 0.02) {
    v.subVectors(aim, p[LAST])
      .multiplyScalar(aimed * aimed)
      .clampLength(0, 7);
    for (let i = 1; i < RINGS; i++) p[i].addScaledVector(v, ease(i / LAST));
  }
  placeJaw(him);
  if (P.bang) burst(him);
  else clear(him);
  layDown(him, aimed);
  me.strip.set(p, d, w);
  placeTip(him);
}
// The clamp that holds the root of the bar, and swings with it.
function placeJaw(him) {
  const {
      P,
      J: { jaw, body },
      bar: { d, w },
      bodyQ,
    } = him,
    { position, quaternion } = jaw;
  position.copy(root);
  Z.copy(d[0]).negate();
  X.copy(w[0]).addScaledVector(Z, -w[0].dot(Z)).normalize();
  Y.crossVectors(Z, X);
  quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  position.y = max(root.y, -lowOf(him, 'jaw', quaternion) - P.hop);
  if (!P.bang) return;
  quaternion
    .premultiply(back.copy(bodyQ).invert())
    .slerp(now.identity(), ease(P.bang / 0.15))
    .premultiply(body.quaternion);
  position
    .set(...ROOT)
    .applyQuaternion(body.quaternion)
    .add(body.position);
  position.y = max(position.y, -lowOf(him, 'jaw', quaternion) - P.hop);
}
// On the floor it lies as thick and as wide as it is turned; pressing it down turns it, so twice.
function layDown({ P, bar: { p, d, w } }, aimed) {
  for (let n = 0; n < 3; n++) {
    let hit = false;
    for (let i = 1; i < RINGS; i++) {
      const u = i / LAST,
        up = d[i].z * w[i].x - d[i].x * w[i].z, // the y of the third axis
        y = (abs(w[i].y) * wide(u)) / 2 + (abs(up) * thick(u)) / 2 + 0.01 - P.hop;
      if (p[i].y < y - 1e-4) {
        p[i].y = y;
        hit = true;
      }
    }
    if (n > 1 || !(hit || (aimed > 0 && !n))) return;
    for (let i = 0; i < RINGS; i++) {
      v.subVectors(p[min(LAST, i + 1)], p[max(0, i - 1)]);
      if (v.lengthSq() > 1e-5) d[i].copy(v).normalize();
      w[i].addScaledVector(d[i], -w[i].dot(d[i]));
      if (w[i].lengthSq() < 0.01 && i) w[i].copy(w[i - 1]);
      w[i].normalize();
    }
  }
}
// The weight goes on with the bend of the bar.
function placeTip(him) {
  const {
    P,
    J: { tip },
    bar: { p, d, w },
  } = him;
  axle.crossVectors(d[LAST - 6], d[LAST]);
  Y.copy(d[LAST]);
  if (axle.lengthSq() > 1e-6) Y.applyAxisAngle(axle.normalize(), d[LAST - 6].angleTo(d[LAST]) * 0.36);
  X.copy(w[LAST]).addScaledVector(Y, -w[LAST].dot(Y)).normalize();
  Z.crossVectors(X, Y);
  tip.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  tip.position.copy(p[LAST]).addScaledVector(d[LAST], -0.06);
  tip.position.y = max(tip.position.y, -lowOf(him, 'tip', tip.quaternion) - P.hop);
}
