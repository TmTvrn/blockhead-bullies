// From wishes to joints: carries every part (all hang on `all`), bends tail and cable, solves legs, floor and flying parts.
// `P` is the plain-number pose made by acting.js; nothing here knows a clip by name.
import * as T from 'three';
import { ease, clamp01, mix } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides } from '../../../../game/src/actors/kit/curves.js';
import { Line } from '../../kit/curve.js';
import {
  BODY,
  NECK,
  HIP,
  FOOTX,
  ANKLE,
  THIGH,
  SHIN,
  DRUM,
  EYE,
  ROOT,
  STEM,
  DEEP,
  RIM,
  SOLE,
  FACE,
  LEG,
} from './model.js';
import { PITCH, LONG, RINGS, thick, wide, WIRE, WRAP, TURNS, wrapX } from './spring.js';
const { exp, sqrt, hypot, floor } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion(),
  REACH = THIGH + SHIN - 0.015;
export const turn = (x, y = 0, z = 0) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
// A thing thrown up with `up` from height `h`: [height, how far along 0..1, number of landings].
export function thrown(t, h, up, g = 62) {
  const t1 = (up + sqrt(up * up + 2 * g * h)) / g;
  if (t <= 0) return [h, 0, 0];
  if (t < t1) return [max(0, h + up * t - (g * t * t) / 2), (0.86 * t) / t1, 0];
  let v = (g * t1 - up) * 0.36,
    s = t - t1,
    n = 1;
  const far = 0.86 + 0.14 * (1 - exp(-s * 5));
  while (n < 4) {
    const d = (2 * v) / g;
    if (s < d) return [max(0, v * s - (g * s * s) / 2), far, n];
    s -= d;
    v *= 0.38;
    n++;
  }
  return [0, far, n];
}
const UNDER = (([w, back, mid, tip]) => [
  [-w, back],
  [w, back],
  [w, mid],
  [-w, mid],
  [w * 0.8, tip],
  [-w * 0.8, tip],
])(SOLE).map(([x, z]) => V(x, 0, z));

// ---- tail shapes as control points in the body's space, or, with a 1 behind them, in the head's. The last point is where the end really has to be.
const [RX, RY, RZ] = ROOT;
// He folds it before his face like two arms: from the root round his left side under the cheek, across the mouth, back again in front across the eyes, the weight at his left cheek.
const WRAP_ = [
  [RX, RY, RZ - 0.3],
  [0.8, 0.12, -2.2],
  [1.7, 0.25, -1.5],
  [1.95, 0.55, 0.0],
  [1.9, 0.95, 1.3],
  [1.45, 0.72, 1.75, 1],
  [0.6, 0.86, 1.98, 1],
  [-0.6, 0.92, 1.98, 1],
  [-1.35, 1.04, 2.1, 1],
  [-1.66, 1.28, 2.5, 1],
  [-1.35, 1.54, 2.92, 1],
  [-0.6, 1.72, 3.0, 1],
  [0.5, 1.8, 2.96, 1],
  [1.3, 1.78, 2.72, 1],
  [1.8, 1.74, 2.2, 1],
  [1.95, 1.7, 1.75, 1],
];
// Up behind him and down on the right corner of his hood, like a finger. TAP_.at(-1) moves with P.tx..tz.
const TAP_ = [
  [RX, RY, RZ - 0.3],
  [-0.05, 0.05, -2.8],
  [-0.4, 1.0, -4.4],
  [-0.9, 3.2, -4.8],
  [-1.3, 5.2, -3.7],
  [-1.45, 6.0, -2.0],
  [-1.4, 5.7, -0.5],
  [-1.3, 4.95, 0.1],
];
// One big hook over his own head.
const HOOK_ = [
  [RX, RY, RZ - 0.3],
  [0, 0, -2.8],
  [0.25, 0.9, -4.0],
  [0.5, 3.2, -4.6],
  [0.6, 5.5, -3.7],
  [0.6, 6.9, -1.9],
  [0.5, 7.1, 0.1],
  [0.4, 6.4, 1.6],
  [0.35, 5.5, 2.2],
];
// The same hook drawn back like a bow (P.load): the arch leans away behind him, its end curled in tight.
const BACK_ = [
  [RX, RY, RZ - 0.3],
  [0, 0, -2.8],
  [0.25, 0.6, -4.6],
  [0.5, 2.6, -6.1],
  [0.6, 5.0, -6.4],
  [0.6, 6.9, -5.3],
  [0.5, 7.2, -3.4],
  [0.4, 5.9, -2.5],
  [0.35, 4.9, -3.4],
];
// Round his right side, up beside the mouth: a hand to whisper behind.
const HAND_ = [
  [RX, RY, RZ - 0.3],
  [-0.3, 0.1, -2.6],
  [-1.6, 0.0, -3.3],
  [-2.9, 0.1, -2.0],
  [-3.1, 0.6, 0.2],
  [-2.7, 1.1, 1.9],
  [-2.0, 1.7, 2.6],
  [-1.45, 2.3, 2.6],
];

export function makeBody(me) {
  const J = me.joints,
    R = (me.reach = {}),
    H = {};
  // ---- corners of every piece: the outermost points in 386 directions
  const dirs = [];
  for (let x = -4; x < 5; x++)
    for (let y = -4; y < 5; y++)
      for (let z = -4; z < 5; z++) if (max(abs(x), abs(y), abs(z)) === 4) dirs.push(V(x, y, z).normalize());
  const PTS = {};
  for (const n in J) {
    if (n === 'all') continue;
    const best = dirs.map(() => [-1e9, null]),
      v = V(),
      seen = new Set();
    for (const m of [...J[n].children, ...(n === 'plug' ? me.cup.children : [])]) {
      if (!m.isMesh || m.name === 'face' || m.name === 'wraps') continue;
      m.updateMatrix();
      const A = m.geometry.attributes.position;
      for (let i = 0; i < A.count; i++) {
        v.fromBufferAttribute(A, i).applyMatrix4(m.matrix);
        if (m.parent === me.cup) v.applyMatrix4(me.cup.matrix);
        const id = v
          .toArray()
          .map((q) => q.toFixed(2))
          .join();
        if (seen.has(id)) continue;
        seen.add(id);
        dirs.forEach((d, k) => {
          const s = d.dot(v);
          if (s > best[k][0]) best[k] = [s, v.clone()];
        });
      }
    }
    PTS[n] = [
      ...new Map(
        best
          .filter((q) => q[1])
          .map(([, p]) => [
            p
              .toArray()
              .map((q) => q.toFixed(2))
              .join(),
            p,
          ]),
      ).values(),
    ];
  }
  const v0 = V(),
    lowOf = (n, q) => {
      let y = 1e9;
      for (const p of PTS[n]) y = min(y, v0.copy(p).applyQuaternion(q).y);
      return y;
    };

  const p = Array.from({ length: RINGS }, () => V()),
    d = Array.from({ length: RINGS }, () => V()),
    w = Array.from({ length: RINGS }, () => V()),
    rope = Array.from({ length: me.rope.n }, () => V());
  const bq = Q(),
    hq = Q(),
    q = Q(),
    q2 = Q(),
    v = V(),
    u = V(),
    a = V(),
    b = V(),
    X = V(),
    Y = V(),
    Z = V(),
    M = new T.Matrix4(),
    B = V(),
    HD = V(),
    ankle = [V(), V()],
    hip = V(),
    knee = V(),
    fq = [Q(), Q()],
    fp = [V(), V()],
    eye = V(),
    end = V(),
    plugQ = Q(),
    v0q = Q();
  const step = LONG / (RINGS - 1),
    STRAIGHT = cos(step / 0.5) + 1e-6,
    inBody = (o, x, y, z) => o.set(x, y, z).applyQuaternion(bq).add(B),
    inHead = (o, x, y, z) => o.set(x, y, z).applyQuaternion(hq).add(HD);
  // The direction of a drawn shape at every ring, and its width axis turning from across him to upright.
  const line = new Line(60),
    lay = (pts, sign, flat) => {
      const long = line.lay(pts);
      return {
        long,
        at: (i, D, W) => {
          const s = i / (RINGS - 1);
          line.getTangentAt(min(0.9999, s), D);
          const k = flat ? 1 : ease((s * LONG - 0.9) / 2.4);
          W.set(1 - k, sign * k, 0);
          W.addScaledVector(D, -W.dot(D));
          if (W.lengthSq() < 1e-6) W.set(0, sign, 0);
          W.normalize();
        },
      };
    };

  // The spiral: a long foot, then turns that keep `gap` between them however thick the bar is there. Radius at s for outer radius r0.
  const LEAD = 4.2,
    layer = (gap, s) => (thick(0) + gap) * (s - LEAD) - ((thick(0) - thick(1)) * (s * s - LEAD * LEAD)) / 2 / LONG,
    bend = (r0, gap, foot, s) =>
      mix(1 / foot, 1 / sqrt(max(0.2, r0 * r0 - layer(gap, max(LEAD, s)) / PI)), ease((s - LEAD + 1) / 1.6)),
    curls = (r0, gap, foot) => Float64Array.from({ length: RINGS }, (_, i) => bend(r0, gap, foot, i * step)),
    SLACK = curls(1.52, 0.13, 9),
    WOUND = curls(1.3, 0.03, 8);
  const oval = Array.from({ length: 140 }, () => V()),
    axle = V(),
    was = V();
  // He sits on it: an oval under his seat, `high` from floor to seat, one turn and a third, its end in its own middle. The flatter, the longer: the length is always all of it.
  function ovalOf(high) {
    const y0 = -0.62,
      b0 = high / 2 - thick(0.3) / 2,
      cy = y0 - high / 2,
      n = oval.length,
      m = 26;
    let lo = 0.5,
      hi = 6;
    const draw = (A) => {
      const cz = RZ - 0.75 + A;
      for (let i = 0; i < n; i++) {
        if (i < m) {
          const e = i / m,
            f = 1 - e;
          oval[i].set(
            0,
            f * f * RY + 2 * f * e * RY + e * e * cy,
            f * f * (RZ - 0.3) + 2 * f * e * (cz - A) + e * e * (cz - A),
          );
        } else {
          const e = (i - m) / (n - 1 - m),
            g = PI + e * 2 * PI * 1.36,
            k = 1 - ease((e - 0.45) / 0.55) * 0.93,
            r = 1 - 0.46 * ease((e - 0.25) / 0.7);
          oval[i].set(0, cy + b0 * k * sin(g), cz + A * r * cos(g));
        }
      }
      let l = 0;
      for (let i = 1; i < n; i++) l += oval[i].distanceTo(oval[i - 1]);
      return l;
    };
    for (let k = 0; k < 11; k++) {
      const A = (lo + hi) / 2;
      draw(A) > LONG ? (hi = A) : (lo = A);
    }
  }
  // Never through his own head. A curl that swings over is moved out the shortest way as a whole; the scarf, while it closes, is laid on the nearest side.
  // Which way out is remembered: a new way fades in over a tenth of a second, or the curl would be on the other side of his head from one picture to the next.
  const K = [0, 0, 0, 0];
  let kind = -1;
  // The push itself comes at once and goes slowly: `held` is what it was at the last tick, `hold` how much of that is left.
  const held = Array.from({ length: RINGS }, () => V()),
    given = Array.from({ length: RINGS }, () => V());
  let hold = 0;
  function settle(dt) {
    if (dt <= 0) return;
    hold = exp(-dt * 13);
    given.forEach((g, i) => held[i].copy(g));
    if (kind < 0) return;
    const f = 1 - exp(-dt * 16);
    for (let k = 0; k < 4; k++) K[k] += ((k === kind ? 1 : 0) - K[k]) * f;
  }
  // `into`: how deep a ring is by the shortest way. One that only touches, but has to leave by another way, is pushed gently at first.
  const need = new Float32Array(RINGS),
    into = new Float32Array(RINGS),
    way = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, 0, -1), V(0, 0, 1)],
    loc = Array.from({ length: RINGS }, () => V());
  function clear(P) {
    const scarf = P.wrap > 0.001,
      gap = scarf ? 0.03 : 0.15,
      last = RINGS - 1,
      side = (q) => (q.y > 2.12 ? 1.53 - (q.y - 2.12) * 0.75 : q.y > 1.25 ? 1.53 : 1.43),
      back = (q) => (q.y > 1.15 ? -1.34 - 0.6 * ease((q.y - 1.15) / 0.8) * (1 - ease(abs(q.x) / 1.2)) : -1.3),
      front = (q) => (scarf ? (q.y > 2.05 ? 2.62 : 1.56) : mix(1.56, 2.62, ease((q.y - 0.9) / 1.15))),
      top = (q) => 2.88 - 0.6 * clamp01((q.z - 0.7) / 1.9); // the hood falls away towards its brim
    const outs = way.map(() => 0),
      deep = (q, k, r) =>
        (k === 0
          ? side(q) - q.x
          : k === 1
            ? side(q) + q.x
            : k === 2
              ? top(q) - q.y
              : k === 3
                ? q.z - back(q)
                : front(q) - q.z) + r;
    let any = false;
    v0q.copy(hq).invert();
    for (let i = 6; i < RINGS; i++) {
      const q = loc[i].copy(p[i]);
      if (i === last) q.addScaledVector(d[i], 0.3);
      q.sub(HD).applyQuaternion(v0q);
      const r = (i === last ? (scarf ? 0.22 : 0.36) : thick(i / last) / 2) + gap;
      need[i] = 0;
      if (q.y + r < -0.1) continue;
      let m = 9;
      for (let k = 0; k < 5; k++) m = min(m, deep(q, k, r));
      if (m > 0) {
        any = true;
        need[i] = r;
        into[i] = m;
        for (let k = 0; k < 4; k++) outs[k] = max(outs[k], deep(q, k, r));
      }
    }
    if (!any) kind = -1;
    else {
      const best = outs.indexOf(min(outs[0], outs[1], outs[2], outs[3]));
      if (kind < 0) {
        kind = best;
        for (let k = 0; k < 4; k++) K[k] = k === kind ? 1 : 0;
      } else if (outs[best] < outs[kind] - 0.12) kind = best;
    }
    const push = loc.map(() => V());
    for (let i = 6; i < RINGS; i++) {
      if (!need[i]) continue;
      let near = 0;
      if (scarf) {
        let m = 9;
        for (const j of [0, 1, 3, 4]) {
          const e = deep(loc[i], j, need[i]);
          if (e < m) {
            m = e;
            near = j;
          }
        }
      }
      for (const k of scarf ? [near] : [0, 1, 2, 3]) {
        let e = max(0, deep(loc[i], k, need[i]));
        if (!scarf) e *= K[k] * mix(1, ease(into[i] / 0.25), clamp01((e - into[i]) / 0.2));
        if (e < 1e-4) continue;
        const reach = scarf ? 7 : 34;
        for (let j = max(1, i - reach); j <= min(last, i + reach); j++) {
          const f = e * (1 - ease(abs(i - j) / reach));
          u.copy(way[k]);
          const have = push[j].dot(u);
          if (f > have) push[j].addScaledVector(u, f - have);
        }
      }
    }
    let most = 0;
    for (let i = 1; i < RINGS; i++) {
      const g = push[i],
        a0 = held[i].length(),
        a1 = g.length();
      if (!scarf && a0 > 1e-3 && a0 > a1) g.lerp(held[i], hold * min(1, (a0 - a1) / (0.3 * a0)));
      given[i].copy(g);
      most = max(most, a0, a1);
    }
    if (most < 1e-3) return;
    for (let i = 1; i < RINGS; i++) p[i].add(push[i].applyQuaternion(hq));
    for (let i = 1; i < RINGS; i++) {
      v.subVectors(p[min(last, i + 1)], p[i - 1]);
      if (v.lengthSq() > 1e-5) d[i].copy(v).normalize();
      w[i].addScaledVector(d[i], -w[i].dot(d[i]));
      if (w[i].lengthSq() < 0.01) w[i].copy(w[i - 1]);
      w[i].normalize();
    }
  }
  const now = Array.from({ length: 8 }, Q),
    before = Array.from({ length: 8 }, Q),
    rD = V(),
    rW = V(),
    link = Q(),
    bent = Q(),
    whole = Q(),
    fX = V(),
    fY = V(),
    fZ = V(),
    fM = new T.Matrix4();
  const frame = (o, D, W) => {
    fY.copy(D).normalize();
    fX.copy(W).addScaledVector(fY, -W.dot(fY)).normalize();
    return o.setFromRotationMatrix(fM.makeBasis(fX, fY, fZ.crossVectors(fX, fY)));
  };
  function tail(P) {
    // A change from one use to another runs along the bar: the root swings first, the end follows (and leaves first on the way back). What is mixed is how much
    // the bar bends from ring to ring, never where it points; so it unrolls like a fern and cannot dent.
    const G = P.G,
      big = [],
      front = (k, e) => ease(k * 1.5 - e * 0.5),
      add = (k, f) => {
        if (k > 0.001) big.push([k, f]);
      };
    let aim = null,
      aimK = 0,
      seat = null;
    const root = inBody(V(), ...ROOT);
    const drawn = (k, pts, sign, move, flat) => {
      if (k <= 0.001) return;
      const l = pts.map((c) => V(c[0], c[1], c[2]));
      move?.(l);
      l.forEach((c, i) => {
        if (pts[i][3]) c.applyQuaternion(hq).add(HD).sub(B).applyQuaternion(v0q.copy(bq).invert());
      });
      const s = lay(l, sign, flat),
        D = V(),
        W = V(),
        out = [];
      for (let i = 0; i < RINGS; i++) {
        s.at(i, D, W);
        if (!sign) W.set(1, 0, 0);
        out.push(D.clone().applyQuaternion(bq), W.clone().applyQuaternion(bq));
      }
      const f = (i, Do, Wo) => {
          Do.copy(out[i * 2]);
          Wo.copy(out[i * 2 + 1]);
        },
        there = front(k, 1) * (pts === WRAP_ ? ease((P.roll - LONG + 1.2) / 1.2) : 1);
      add(k, pts === WRAP_ ? rolled(f) : f);
      if (there > aimK) {
        aimK = there;
        aim = l.at(-1).clone().applyQuaternion(bq).add(B);
      }
    };
    // Laid out only as far as P.roll, the rest is a roll like a carpet: it opens on its way and never sweeps through the air.
    const rolled = (f) =>
      P.roll > LONG - 0.02
        ? f
        : (i, Do, Wo) => {
            const e = P.roll / step;
            if (i <= e) return f(i, Do, Wo);
            const j = floor(e),
              fat = (s) => sqrt(0.3 + 0.16 * (LONG - s));
            f(j, rD, rW);
            f(j + 1, Do, Wo);
            Do.lerp(rD, j + 1 - e).normalize();
            Wo.lerp(rW, j + 1 - e)
              .addScaledVector(Do, -Wo.dot(Do))
              .normalize();
            Do.applyAxisAngle(Wo, (fat(P.roll) - fat(i * step)) * 12.5);
          };
    // Dead weight, from the root to the tip: down to the floor and along it.
    if (P.limp > 0.001)
      add(
        P.limp,
        rolled((i, Do, Wo) => {
          const s = i * step,
            f = ease((s - 0.3) / 1.2),
            g = ease((s - 2.35) / 1.2),
            h = PI + 0.22 * sin(s * 1.1) * P.kink + (s - 2.5) * 0.3;
          Do.copy(u.set(0, 0, -1).applyQuaternion(bq))
            .multiplyScalar(1 - f)
            .addScaledVector(v.set(0, -1, -0.12), f * (1 - g));
          Do.x += g * -sin(h);
          Do.z += g * cos(h);
          Do.y += P.flip * ease((s - 8.5) / 4);
          Do.normalize();
          Wo.set(-cos(h), 0, -sin(h))
            .multiplyScalar(g)
            .add(
              v
                .set(1, 0, 0)
                .applyQuaternion(bq)
                .multiplyScalar(1 - g),
            );
        }),
      );
    // It sinks as a whole (tdrop), or only the upper arm does, so that he can look over it (peek).
    drawn(
      P.wrap,
      WRAP_,
      1,
      (l) =>
        l.forEach((c, i) => {
          if (i < 2) return;
          const e = min(1, (i - 1) / 5),
            top = ease((i - 7) / 4);
          c.y += P.tdrop * e * e - 1.16 * P.peek * top - 0.25 * P.peek * e + P.rat * e * (0.6 + 0.5 * top);
          c.z += 0.1 * P.peek * top;
          c.x += 0.6 * P.rat * e;
        }),
      true,
    );
    const pull = (l) => {
      const n = l.length - 1;
      for (let i = 3; i <= n; i++) {
        const k = ((i - 2) / (n - 2)) ** 1.5;
        l[i].x += P.tx * k;
        l[i].y += P.ty * k;
        l[i].z += P.tz * k;
      }
    };
    drawn(P.tap, TAP_, 0, pull);
    drawn(P.hand, HAND_, 1, pull);
    drawn(P.claw, HOOK_, 0, (l) => {
      l.forEach((c, i) => c.lerp(v.set(...BACK_[i]), P.load));
      pull(l);
    });
    if (P.sit4 > 0.001) {
      ovalOf(P.coil);
      const lens = [0];
      for (let i = 1; i < oval.length; i++) lens.push(lens[i - 1] + oval[i].distanceTo(oval[i - 1]));
      const all = lens.at(-1),
        out = [];
      let j = 1;
      for (let i = 0; i < RINGS; i++) {
        const s = (i / (RINGS - 1)) * all;
        while (j < oval.length - 1 && lens[j] < s) j++;
        out.push(
          V()
            .subVectors(oval[j], oval[j - 1])
            .normalize()
            .applyQuaternion(bq),
        );
      }
      const across = V(1, 0, 0).applyQuaternion(bq);
      seat = (i) => {
        d[i].multiplyScalar(1 - P.sit4).addScaledVector(out[i], P.sit4);
        w[i].multiplyScalar(1 - P.sit4).addScaledVector(across, P.sit4);
        if (d[i].lengthSq() < 1e-4) d[i].copy(out[i]);
      };
    }
    const wound = P.wind + G.tw * (1 - P.stiff),
      open = 0.1 + 0.05 * G.tn;
    q2.setFromEuler(new T.Euler(P.tp + 0.25 * G.tn, P.ty0 + 0.3 * G.ts, P.tr, 'YXZ')).premultiply(bq);
    let th = P.ta,
      D = V(),
      W = V();
    for (let i = 0; i < RINGS; i++) {
      const s = i * step,
        sl = max(0, s - P.lead),
        k = min(1.05, wound + P.whip * ease(s / 9)),
        k0 = P.lead ? bend(1.52, 0.13, 9, sl) : SLACK[i],
        kk = k >= 0 ? mix(k0, P.lead ? bend(1.3, 0.03, 8, sl) : WOUND[i], k) : mix(k0, open, min(1.1, -k)),
        free = clamp01(s / 0.6);
      const g = sin(th),
        c = cos(th),
        sway = (G.ts + P.wag * sin(P.t * P.wagf - s * 0.42) + P.wag2 * sin(P.t * P.wagf2 - s * 0.42)) * 0.1 * s * free;
      d[i].set(sin(sway), g, -c * cos(sway)).applyQuaternion(q2);
      w[i].set(cos(sway), 0, sin(sway)).applyQuaternion(q2);
      th += kk * step * free;
      seat?.(i);
      if (big.length) {
        const e = i / (RINGS - 1);
        frame(now[0], d[i], w[i]);
        big.forEach(([, f], n) => {
          f(i, D, W);
          frame(now[n + 1], D, W);
        });
        bent.copy(i ? link.copy(before[0]).invert().multiply(now[0]) : now[0]);
        big.forEach(([m], n) => {
          bent.slerp(
            i
              ? link
                  .copy(before[n + 1])
                  .invert()
                  .multiply(now[n + 1])
              : now[n + 1],
            front(m, e),
          );
        });
        if (i) whole.multiply(bent).normalize();
        else whole.copy(bent);
        for (let n = 0; n <= big.length; n++) before[n].copy(now[n]);
        d[i].set(0, 1, 0).applyQuaternion(whole);
        w[i].set(1, 0, 0).applyQuaternion(whole);
      }
      if (d[i].lengthSq() < 1e-4) d[i].copy(i ? d[i - 1] : D);
      d[i].normalize();
      w[i].addScaledVector(d[i], -w[i].dot(d[i]));
      if (w[i].lengthSq() < 1e-4) w[i].copy(i ? w[i - 1] : W);
      w[i].normalize();
      // It is a thick bar: no bend tighter than its own thickness, and it twists slowly.
      if (i) {
        const was_ = d[i - 1],
          top = step / 0.5;
        if (was_.dot(d[i]) < STRAIGHT && was_.angleTo(d[i]) > top) {
          axle.crossVectors(was_, d[i]);
          if (axle.lengthSq() < 1e-8) axle.copy(w[i - 1]);
          d[i].copy(was_).applyAxisAngle(axle.normalize(), top);
        }
        was
          .copy(w[i - 1])
          .addScaledVector(d[i], -w[i - 1].dot(d[i]))
          .normalize();
        w[i].addScaledVector(d[i], -w[i].dot(d[i])).normalize();
        const a2 = Math.atan2(axle.crossVectors(was, w[i]).dot(d[i]), was.dot(w[i]));
        if (abs(a2) > 0.1) w[i].copy(was).applyAxisAngle(d[i], 0.1 * Math.sign(a2));
        p[i]
          .copy(p[i - 1])
          .addScaledVector(d[i - 1], step / 2)
          .addScaledVector(d[i], step / 2);
      } else p[0].copy(root).addScaledVector(d[0], 0.75);
    }
    // The end goes exactly where it is wanted; the little that is missing is spread over the whole length.
    if (aim && aimK > 0.02) {
      v.subVectors(aim, p[RINGS - 1])
        .multiplyScalar(aimK * aimK)
        .clampLength(0, 7);
      for (let i = 1; i < RINGS; i++) p[i].addScaledVector(v, ease(i / (RINGS - 1)));
    }
    {
      J.jaw.position.copy(root);
      {
        Z.copy(d[0]).negate();
        X.copy(w[0]).addScaledVector(Z, -w[0].dot(Z)).normalize();
        Y.crossVectors(Z, X);
        J.jaw.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
        J.jaw.position.y = max(root.y, -lowOf('jaw', J.jaw.quaternion) - P.hop);
      }
    }
    if (P.bang) {
      J.jaw.quaternion
        .premultiply(v0q.copy(bq).invert())
        .slerp(now[0].identity(), ease(P.bang / 0.15))
        .premultiply(J.body.quaternion);
      J.jaw.position
        .set(...ROOT)
        .applyQuaternion(J.body.quaternion)
        .add(J.body.position);
      J.jaw.position.y = max(J.jaw.position.y, -lowOf('jaw', J.jaw.quaternion) - P.hop);
      bang(P);
    } else clear(P);
    // On the floor it lies as thick and as wide as it is turned; pressing it down turns it, so twice.
    for (let n = 0; n < 3; n++) {
      let hit = false;
      for (let i = 1; i < RINGS; i++) {
        const e = i / (RINGS - 1);
        Z.crossVectors(d[i], w[i]);
        const c = (abs(w[i].y) * wide(e)) / 2 + (abs(Z.y) * thick(e)) / 2 + 0.01 - P.hop;
        if (p[i].y < c - 1e-4) {
          p[i].y = c;
          hit = true;
        }
      }
      if (n > 1 || !(hit || (aimK > 0 && !n))) break;
      for (let i = 0; i < RINGS; i++) {
        v.subVectors(p[min(RINGS - 1, i + 1)], p[max(0, i - 1)]);
        if (v.lengthSq() > 1e-5) d[i].copy(v).normalize();
        w[i].addScaledVector(d[i], -w[i].dot(d[i]));
        if (w[i].lengthSq() < 0.01 && i) w[i].copy(w[i - 1]);
        w[i].normalize();
      }
    }
    me.strip.set(p, d, w);
    R.tail = p;
    if (!P.F0?.tip) {
      // the weight goes on with the bend of the bar
      const e = RINGS - 1;
      axle.crossVectors(d[e - 6], d[e]);
      const a1 = d[e - 6].angleTo(d[e]) * 0.36;
      Y.copy(d[e]);
      if (axle.lengthSq() > 1e-6) Y.applyAxisAngle(axle.normalize(), a1);
      X.copy(w[e]).addScaledVector(Y, -w[e].dot(Y)).normalize();
      Z.crossVectors(X, Y);
      J.tip.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
      J.tip.position.copy(p[e]).addScaledVector(d[e], -0.06);
      const l = lowOf('tip', J.tip.quaternion);
      J.tip.position.y = max(J.tip.position.y, -l - P.hop);
    }
  }
  // After the burst the spring is a thing of its own: it sails off open, comes down flat and lies there as a spiral.
  const bangAt = V(),
    sq = Q();
  function bang(P) {
    const s = P.bang,
      spring = ease(s / 0.14),
      held = spring < 1 ? { p: p.map((c) => c.clone()), q: p.map((_, i) => frame(Q(), d[i], w[i])) } : null,
      [h, k] = thrown(s, 3, 17),
      lie = ease(k * 1.1),
      r1 = mix(0.3, 0.6, lie),
      r0 = mix(3.2, 1.62, ease(k)) + 0.35 * sin(s * 26) * exp(-s * 3);
    let th = 0;
    v.set(0, 0, 0);
    sq.setFromEuler(new T.Euler((1 - lie) * 5.2, -0.7 + 2 * (1 - lie), (1 - lie) * 0.6));
    const mid = V();
    for (let i = 0; i < RINGS; i++) {
      d[i].set(cos(th), 0, sin(th));
      w[i].set(0, -1, 0);
      if (i) v.addScaledVector(d[i], step);
      p[i].copy(v);
      mid.addScaledVector(v, 1 / RINGS);
      th += step / sqrt(max(0.05, r0 * r0 - ((r0 * r0 - r1 * r1) * i) / RINGS));
    }
    let lo = 1e9;
    bangAt.set(mix(ROOT[0], 1.6, k), 0, mix(-2.8, -3.2, k));
    for (let i = 0; i < RINGS; i++) {
      p[i].sub(mid).applyQuaternion(sq);
      d[i].applyQuaternion(sq);
      w[i].applyQuaternion(sq);
      lo = min(lo, p[i].y - (abs(w[i].y) * wide(i / RINGS)) / 2 - 0.08);
    }
    for (let i = 0; i < RINGS; i++) {
      p[i].y += h - lo;
      p[i].x += bangAt.x;
      p[i].z += bangAt.z;
    }
    if (held) {
      // it springs open out of its last wound pose
      const from = V(),
        to = V(),
        at = V(),
        free = p.map((_, i) => frame(Q(), d[i], w[i]));
      for (let i = 0; i < RINGS; i++) {
        from.addScaledVector(held.p[i], 1 / RINGS);
        to.addScaledVector(p[i], 1 / RINGS);
      }
      for (let i = 0; i < RINGS; i++) {
        if (i)
          whole
            .multiply(
              bent
                .copy(held.q[i - 1])
                .invert()
                .multiply(held.q[i])
                .slerp(
                  link
                    .copy(free[i - 1])
                    .invert()
                    .multiply(free[i]),
                  spring,
                ),
            )
            .normalize();
        else whole.copy(held.q[0]).slerp(free[0], spring);
        d[i].set(0, 1, 0).applyQuaternion(whole);
        w[i].set(1, 0, 0).applyQuaternion(whole);
        if (i)
          p[i]
            .copy(p[i - 1])
            .addScaledVector(d[i - 1], step / 2)
            .addScaledVector(d[i], step / 2);
        else p[0].set(0, 0, 0);
      }
      for (const c of p) at.addScaledVector(c, 1 / RINGS);
      from.lerp(to, spring).sub(at);
      for (const c of p) c.add(from);
    }
  }

  // The way the drum rolls when it has fallen out, and the mess of cable it leaves.
  const roll = new T.CatmullRomCurve3(
      [
        [0.0, 2.6],
        [-0.5, 3.6],
        [-1.9, 3.9],
        [-3.1, 3.0],
        [-3.5, 1.7],
      ].map(([x, z]) => V(x, 0, z)),
    ),
    LONGROLL = roll.getLength();
  me.lies = { plug: V(1.5, 0, 3.7), drum: V(-3.5, 0, 1.7) };
  function mess(P, from, to) {
    const n = rope.length,
      k = P.run;
    for (let i = 0; i < n; i++) {
      const e = i / (n - 1);
      roll.getPointAt(min(1, e * max(0.001, k)), a);
      a.lerp(from, 1 - ease(e / 0.14));
      const g = e * k * 2 * PI * 6.3,
        m = 0.5 * min(1, e * 8) * min(1, (1 - e) * 8);
      a.x += m * sin(g);
      a.z += m * (1 - cos(g)) * 0.9;
      a.y = max(WIRE, mix(a.y, 0, ease(e * 20))) + 0.07 * (0.5 + 0.5 * sin(g * 1.61)) * m * 2;
      if (e > 0.93) a.lerp(to, ease((e - 0.93) / 0.07));
      if (P.fly > 0) {
        u.lerpVectors(from, to, e);
        u.y -= 1.2 * (1 - P.fly) * sin(PI * e);
        a.lerp(u, P.fly);
      }
      a.y = max(WIRE, a.y);
      rope[i].copy(a);
    }
  }

  function bone(j, from, to) {
    j.position.copy(from);
    Y.subVectors(from, to).normalize();
    X.set(1, 0, 0).applyQuaternion(bq);
    X.addScaledVector(Y, -X.dot(Y)).normalize();
    Z.crossVectors(X, Y);
    j.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  }
  function flung({ n, t, to, lie, up, spin, turns }) {
    const j = J[n];
    a.copy(j.position);
    q.copy(j.quaternion);
    const h0 = max(0, a.y + lowOf(n, q)),
      [h, k] = thrown(t, h0, up);
    q2.setFromAxisAngle(b.set(...spin).normalize(), turns * 2 * PI * (1 - min(1, k / 0.96)) * (turns ? 1 : 0));
    const r = q.clone().slerp(lie, ease(k)).premultiply(q2),
      stay = 1 - ease(t / 0.12);
    r.slerp(q, stay);
    v.set(mix(a.x, to.x, k), 0, mix(a.z, to.z, k));
    v.y = h - lowOf(n, r);
    v.y = mix(v.y, max(a.y, -lowOf(n, r)), stay);
    j.position.copy(v);
    j.quaternion.copy(r);
  }

  // ---- the lot. S = springs that only add.
  function apply(P, S) {
    const t = P.t,
      s = P.shake * P.calm;
    P.G = S;
    J.all.position.y = P.hop;
    J.all.rotation.y = P.turn;
    bq.setFromEuler(
      new T.Euler(
        P.rx + S.rx + 0.014 * s * sin(t * 97),
        P.ry + 0.014 * s * sin(t * 71),
        P.rz + S.rz + 0.02 * s * sin(t * 83),
        'YXZ',
      ),
    );
    hq.setFromEuler(
      new T.Euler(P.hx + S.hx + 0.012 * s * sin(t * 113), P.hy + S.hy, P.hz + S.hz + 0.014 * s * sin(t * 89), 'YXZ'),
    ).premultiply(bq);
    B.set(P.x, BODY[1] + P.y + S.y, BODY[2] + P.z);
    const neck = V(...NECK).applyQuaternion(bq);
    let low = 0;
    for (const c of PTS.body) low = min(low, v.copy(c).applyQuaternion(bq).y);
    for (const c of PTS.head) low = min(low, v.copy(c).applyQuaternion(hq).y + neck.y);
    for (const e of sides)
      low = min(low, v.set(e * (HIP[0] + 0.12), HIP[1], HIP[2]).applyQuaternion(bq).y - 0.36 * LEG); // the hinges of his legs lie on the floor before he does
    const ground = -P.hop - low + 0.005;
    B.y = mix(max(B.y, ground), ground + max(0, P.y), P.sit);
    HD.copy(neck).add(B);
    // Hung on his own plunger: the cable eye goes where the plunger is, and all of him with it.
    end.set(P.px, P.py, P.pz);
    if (P.hook > 0) {
      inHead(eye, ...EYE);
      v.subVectors(end, eye).multiplyScalar(P.hook);
      B.add(v);
      const up = max(0, ground - B.y);
      B.y += up;
      HD.copy(neck).add(B);
    }
    // Boots: turned about toe or heel, whichever stays down; in the air they go with him.
    for (const i of [0, 1]) {
      const pitch = P['p' + i];
      fq[i].setFromEuler(new T.Euler(pitch, P['w' + i], P['r' + i], 'YXZ'));
      let fl = 9;
      for (const c of UNDER) fl = min(fl, v.copy(c).applyQuaternion(fq[i]).y);
      const c = pitch > 0 ? SOLE[3] : SOLE[1],
        yy = P['y' + i];
      fp[i].set(
        sides[i] * FOOTX + P['x' + i],
        yy - fl * (1 - ease((yy - 0.15) / 0.8)),
        P['z' + i] + c * (1 - cos(pitch)),
      );
      if (P.air > 0) {
        q.setFromEuler(new T.Euler(P['ap' + i], sides[i] * 0.12, 0, 'YXZ')).premultiply(bq);
        v.set(sides[i] * (HIP[0] + 0.14 + P['ax' + i]), P['ay' + i] * LEG, P['az' + i] * LEG)
          .applyQuaternion(bq)
          .add(B);
        u.set(0, ANKLE, 0).applyQuaternion(q);
        v.sub(u);
        fp[i].lerp(v, P.air);
        fq[i].slerp(q, P.air);
        fp[i].y = max(fp[i].y, -lowOf('footL', fq[i]) - P.hop);
      }
    }
    const legs = (i) => {
      ankle[i].set(0, ANKLE, 0).applyQuaternion(fq[i]).add(fp[i]);
      inBody(hip, sides[i] * (HIP[0] + 0.12), HIP[1], HIP[2]);
      return v.subVectors(hip, ankle[i]).length();
    };
    if (P.sit < 0.5 && P.air < 0.5 && P.hook < 0.5)
      for (let n = 0; n < 4; n++)
        for (const i of [0, 1]) {
          const l = legs(i);
          if (l > REACH && P['y' + i] < 0.001) {
            v.multiplyScalar((l - REACH) / l);
            B.sub(v);
          }
        }
    B.y = max(B.y, ground);
    HD.copy(neck).add(B);
    for (const i of [0, 1]) {
      const n = 'RL'[i];
      let l = legs(i);
      if (l > REACH) {
        v.multiplyScalar((l - REACH) / l);
        fp[i].add(v);
        fp[i].y = max(fp[i].y, -lowOf('footL', fq[i]) - P.hop);
        l = legs(i);
      }
      l = min(l, REACH);
      Y.subVectors(ankle[i], hip).normalize();
      const m = (THIGH * THIGH - SHIN * SHIN + l * l) / (2 * l),
        h = sqrt(max(0, THIGH * THIGH - m * m));
      u.set(sides[i] * (0.32 + P.knees), P.sit * 1.2, 1).applyQuaternion(bq);
      u.addScaledVector(Y, -u.dot(Y)).normalize();
      knee.copy(hip).addScaledVector(Y, m).addScaledVector(u, h);
      for (let j = 0; j < 12 && knee.y < 0.43 - P.hop; j++) {
        u.y += 0.25;
        u.addScaledVector(Y, -u.dot(Y)).normalize();
        knee.copy(hip).addScaledVector(Y, m).addScaledVector(u, h);
      } // no knee through the floor
      J['foot' + n].position.copy(fp[i]);
      J['foot' + n].quaternion.copy(fq[i]);
      bone(J['thigh' + n], hip, knee);
      bone(J['shin' + n], knee, ankle[i]);
    }
    J.body.position.copy(B);
    J.body.quaternion.copy(bq);
    J.head.position.copy(HD);
    J.head.quaternion.copy(hq);
    inHead(J.pin.position, 1.26, DRUM[1], DRUM[2]);
    J.pin.quaternion.copy(hq);

    // ---- plunger: in its dock, poking out, dangling, stuck to the floor, or stuck to his own face
    const squash = 1 + S.cup * P.calm + P.sq;
    q.setFromAxisAngle(X.set(1, 0, 0), S.swing * 0.12).premultiply(hq);
    inHead(eye, EYE[0], EYE[1], EYE[2]);
    a.set(0, 0, 0.1 + P.poke)
      .applyQuaternion(hq)
      .add(eye);
    plugQ.copy(q);
    if (P.hang > 0.001) {
      const l = 0.25 + P.hangL;
      b.set(sin(S.sway + P.swx) * l, -cos(S.sway) * l, 0.18 + sin(S.swing + P.swz) * l).add(eye);
      X.subVectors(b, eye).normalize();
      q2.setFromUnitVectors(Z.set(0, 0, 1), X);
      a.lerp(b, P.hang);
      plugQ.slerp(q2, P.hang);
    }
    if (P.out > 0) {
      q2.setFromEuler(new T.Euler(P.pa, P.pb, 0, 'YXZ'));
      a.lerp(end, P.out);
      plugQ.slerp(q2, P.out);
    }
    if (P.stuck > 0) {
      inHead(b, P.fx, P.fy, FACE[2] + STEM + DEEP * squash - 0.01);
      q2.setFromEuler(new T.Euler(PI + P.fa, P.fb, 0, 'YXZ')).premultiply(hq);
      a.lerp(b, P.stuck);
      plugQ.slerp(q2, P.stuck);
    }
    J.plug.position.copy(a);
    J.plug.quaternion.copy(plugQ);
    {
      const e = min(1.16, 1 / sqrt(max(0.3, squash)));
      me.cup.scale.set(e, e, max(0.35, squash));
    }
    {
      // never through the floor: the lip of the cup, squashed as it is, and the stem
      const e = me.cup.scale.x,
        z = me.cup.scale.z,
        ay = v.set(0, 0, 1).applyQuaternion(plugQ).y,
        tilt = sqrt(max(0, 1 - ay * ay));
      let l = min(-0.18 * tilt - 0.06 * max(0, ay), ay * STEM - 0.4 * tilt);
      for (const [r, h] of [
        [RIM, 0.15],
        [RIM, 0.38],
        [0.71, 0.41],
        [0.6, DEEP],
      ])
        l = min(l, ay * (STEM + h * z) - r * e * tilt);
      a.y = max(a.y, -l - P.hop + 0.01);
      J.plug.position.copy(a);
    }
    // ---- cable and drum
    // Without its pin the drum hangs in the other bearing alone (P.droop, radians).
    const cd = cos(P.droop),
      sd = sin(P.droop),
      inDrum = (o, x, y, z) =>
        inHead(o, DRUM[0] - 1.1 + (x + 1.1) * cd + y * sd, DRUM[1] - (x + 1.1) * sd + y * cd, DRUM[2] + z);
    inDrum(J.drum.position, 0, 0, 0);
    J.drum.quaternion.copy(hq);
    if (P.droop) J.drum.quaternion.multiply(q2.setFromAxisAngle(Z.set(0, 0, 1), -P.droop));
    if (!P.off) {
      const n = rope.length,
        m = 16,
        A0 = 0.74;
      let out = 0,
        turns = TURNS - 0.05;
      for (let k = 0; k < 2; k++) {
        turns = TURNS - 0.05 - out / (2 * PI * WRAP);
        const x = wrapX(turns);
        inDrum(b, x, cos(A0) * WRAP, sin(A0) * WRAP);
        out = 0;
        for (let i = 0; i < n; i++) {
          const c = rope[i];
          if (i < 7) {
            const h = 0.7 * (1 - i / 6),
              A = A0 - h;
            inDrum(c, x - (h / 2 / PI) * PITCH, cos(A) * (WRAP + 0.012), sin(A) * (WRAP + 0.012));
          } else if (i < m) {
            const e = (i - 6) / (m - 7),
              f = 1 - e,
              f3 = f * f * f,
              g = 3 * f * f * e,
              k3 = 3 * f * e * e; // off the drum on its tangent, through the ring along its bore
            c.copy(b)
              .multiplyScalar(f3)
              .addScaledVector(eye, e * e * e);
            inDrum(u, x, cos(A0) * WRAP - sin(A0) * 0.26, sin(A0) * WRAP + cos(A0) * 0.26);
            c.addScaledVector(u, g);
            inHead(u, EYE[0], EYE[1], EYE[2] - 0.34);
            c.addScaledVector(u, k3);
          } else {
            const e = (i - m + 1) / (n - m),
              f = 4 * e * (1 - e);
            c.lerpVectors(eye, a, e);
            c.y -= P.sag * f;
            if (P.wave) {
              const g = P.wave * sin(e * P.waves * 2 * PI - P.wavep) * sin(PI * min(1, e * 1.0));
              c.y += g;
              c.x += 0.6 * g * cos(e * 9 - P.wavep);
            }
            if (P.loop) {
              v.set(0.15 * f * P.loop, -0.75 * f * P.loop, 1.0 * f * P.loop).applyQuaternion(hq);
              c.add(v);
            }
            if (P.well) c.y = max(c.y, 0.2);
            else c.y = max(c.y, WIRE - P.hop);
            out += c.distanceTo(i === m ? eye : rope[i - 1]);
          }
        }
      }
      me.wrap.keep(turns);
      q2.setFromAxisAngle(X.set(1, 0, 0), A0 - 2 * PI * turns + P.dspin);
      J.drum.quaternion.multiply(q2);
      R.out = out;
    } else if (P.off > 1) {
      // rolled away
      const k = P.run,
        far = k * LONGROLL;
      roll.getPointAt(min(1, k), a);
      roll.getTangentAt(min(1, k), u);
      q2.setFromUnitVectors(Z.set(0, 0, 1), u);
      q.setFromAxisAngle(X.set(1, 0, 0), far / 0.6);
      q2.multiply(q);
      const drop = P.fall;
      J.drum.position.lerp(v.set(a.x, 0.6 + P.dropY, a.z), drop);
      J.drum.quaternion.slerp(q2, drop);
      me.wrap.keep(max(0, TURNS * (1 - k * 1.05)));
    }
    J.well.visible = !!P.well;
    J.kid.visible = !!P.well;
    if (P.well) {
      J.well.position.set(P.wx, 0, P.wz);
      J.kid.position.set(P.kx, P.ky, P.kz);
      J.kid.quaternion.setFromEuler(new T.Euler(P.ka, P.kb, P.kc, 'YXZ'));
    }
    P.F0 = {};
    for (const f of P.fl) {
      if (f.n === 'plug') me.cup.scale.set(1, 1, 1);
      flung(f);
      P.F0[f.n] = true;
    }
    if (P.off > 1) {
      a.set(0, 0, 0.05).applyQuaternion(J.plug.quaternion).add(J.plug.position);
      mess(P, a, b.copy(J.drum.position).setY(max(WIRE, J.drum.position.y - 0.5)));
    }
    if (P.away) {
      const { x, z, yaw } = P.away,
        put = (o) => {
          o.applyAxisAngle(b.set(0, 1, 0), yaw);
          o.x += x;
          o.z += z;
        };
      q.setFromAxisAngle(b.set(0, 1, 0), yaw);
      for (const n of ['drum', 'plug']) {
        put(J[n].position);
        J[n].quaternion.premultiply(q);
      }
      for (const c of rope) put(c);
    } // he has gone on, they lie where they fell
    for (const m of me.seams) {
      m.visible = P.seam > 0.02;
      m.material.color.setRGB(1.7 * P.seam, 0.62 * P.seam * P.seam, 0.06 * P.seam);
    }
    me.rope.set(rope);
    tail(P);
    R.eye = eye;
    R.plug = J.plug.position;
    R.tip = J.tip.position;
    R.B = B;
    R.HD = HD;
  }
  return {
    apply,
    settle,
    forget: () => {
      kind = -1;
      hold = 0;
      for (const g of [...held, ...given]) g.set(0, 0, 0);
    },
    PTS,
    lowOf,
  };
}
