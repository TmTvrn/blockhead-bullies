// He bursts: the spring sails off on its own, the other pieces fly and fall.
import * as T from 'three';
import { ease, mix } from '../../../../game/src/core/math.js';
import { thrown } from '../../kit/fall.js';
import { ROOT } from './model.js';
import { frame, lowOf } from './spaces.js';
import { RINGS, STEP, wide } from './tail.js';
const { PI, abs, cos, exp, max, min, sin, sqrt } = Math,
  V = () => new T.Vector3(),
  Q = () => new T.Quaternion();
// Only for the length of one call.
const e = new T.Euler(),
  v = V(),
  w = V(),
  from = V(),
  to = V(),
  spin = Q(),
  was = Q(),
  now = Q(),
  whole = Q(),
  link = Q(),
  bent = Q();

/** After the burst the spring is a thing of its own: it sails off open, comes down flat and lies there as a spiral. */
export function burst({ P, bar: { p, d, w: across } }) {
  const s = P.bang,
    open = ease(s / 0.14),
    wound =
      open < 1 ? { p: p.map((c) => c.clone()), q: p.map((_, i) => frame(new T.Quaternion(), d[i], across[i])) } : null;
  sail(s, p, d, across);
  if (wound) springOpen(wound, open, p, d, across);
}
function sail(s, p, d, w) {
  const [h, k] = thrown(s, 3, 17),
    lie = ease(k * 1.1),
    r1 = mix(0.3, 0.6, lie),
    r0 = mix(3.2, 1.62, ease(k)) + 0.35 * sin(s * 26) * exp(-s * 3),
    mid = to.set(0, 0, 0);
  let a = 0,
    lo = 1e9;
  v.set(0, 0, 0);
  for (let i = 0; i < RINGS; i++) {
    d[i].set(cos(a), 0, sin(a));
    w[i].set(0, -1, 0);
    if (i) v.addScaledVector(d[i], STEP);
    p[i].copy(v);
    mid.addScaledVector(v, 1 / RINGS);
    a += STEP / sqrt(max(0.05, r0 * r0 - ((r0 * r0 - r1 * r1) * i) / RINGS));
  }
  spin.setFromEuler(e.set((1 - lie) * 5.2, -0.7 + 2 * (1 - lie), (1 - lie) * 0.6));
  for (let i = 0; i < RINGS; i++) {
    p[i].sub(mid).applyQuaternion(spin);
    d[i].applyQuaternion(spin);
    w[i].applyQuaternion(spin);
    lo = min(lo, p[i].y - (abs(w[i].y) * wide(i / RINGS)) / 2 - 0.08);
  }
  const x = mix(ROOT[0], 1.6, k),
    z = mix(-2.8, -3.2, k);
  for (const c of p) {
    c.y += h - lo;
    c.x += x;
    c.z += z;
  }
}
// It springs open out of its last wound pose.
function springOpen(wound, open, p, d, w) {
  const free = p.map((_, i) => frame(new T.Quaternion(), d[i], w[i]));
  from.set(0, 0, 0);
  to.set(0, 0, 0);
  for (let i = 0; i < RINGS; i++) {
    from.addScaledVector(wound.p[i], 1 / RINGS);
    to.addScaledVector(p[i], 1 / RINGS);
  }
  for (let i = 0; i < RINGS; i++) {
    if (i) {
      link
        .copy(free[i - 1])
        .invert()
        .multiply(free[i]);
      bent
        .copy(wound.q[i - 1])
        .invert()
        .multiply(wound.q[i])
        .slerp(link, open);
      whole.multiply(bent).normalize();
    } else whole.copy(wound.q[0]).slerp(free[0], open);
    d[i].set(0, 1, 0).applyQuaternion(whole);
    w[i].set(1, 0, 0).applyQuaternion(whole);
    if (i)
      p[i]
        .copy(p[i - 1])
        .addScaledVector(d[i - 1], STEP / 2)
        .addScaledVector(d[i], STEP / 2);
    else p[0].set(0, 0, 0);
  }
  v.set(0, 0, 0);
  for (const c of p) v.addScaledVector(c, 1 / RINGS);
  from.lerp(to, open).sub(v);
  for (const c of p) c.add(from);
}

/** A piece in the air or on the floor: `t` seconds after it went, on its way to `to`, where it lies turned like `lie`. */
export function fly(him, { n, t, to: end, lie, up, spin: about, turns }) {
  const { position, quaternion } = him.J[n],
    y = position.y,
    stay = 1 - ease(t / 0.12);
  was.copy(quaternion);
  const [h, k] = thrown(t, max(0, y + lowOf(him, n, was)), up);
  spin.setFromAxisAngle(w.set(...about).normalize(), turns * 2 * PI * (1 - min(1, k / 0.96)) * (turns ? 1 : 0));
  now.copy(was).slerp(lie, ease(k)).premultiply(spin).slerp(was, stay);
  const low = -lowOf(him, n, now);
  position.set(mix(position.x, end.x, k), mix(h + low, max(y, low), stay), mix(position.z, end.z, k));
  quaternion.copy(now);
}
