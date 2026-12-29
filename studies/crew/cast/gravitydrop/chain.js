// The chain: one row of links with a place along ONE way: up from the right tray, over both wheels, down to the left tray. Everything follows
// from `d`, how far it has been pulled to the left. A free end hangs, whips or runs off into a heap on the floor.
import * as T from 'three';
import { R, LINKS, PITCH, LEN, WHEEL, WAIST } from './model.js';
const { PI, sin, cos, min, max, abs, floor, sqrt } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  ease = (u) => {
    u = max(0, min(1, u));
    return u * u * (3 - 2 * u);
  };
export const wrapOf = (a, whirl) => R * (PI / 2 - (whirl ? min(PI / 2, abs(a)) : min(PI / 2, a)));
export const HEAP = [-3.3, 3.9];
const heapAt = (n, out) => {
  const a = n * 2.4,
    r = 0.2 + 0.62 * sqrt(((n * 7) % 12) / 12);
  return out.set(HEAP[0] + r * cos(a), 0.1 + 0.12 * floor(n / 12) + 0.03 * (n % 3), HEAP[1] + r * sin(a) * 0.85);
};
// Where a wheel turns to when the chain has moved by d.
export const turnOf = (side, d) => -(0.5 * PITCH - LEN / 2 + d - side * WHEEL[0]) / R;

export function makeChain(mesh) {
  const C = [V(), V()],
    t = V(),
    n = V(),
    z = V(),
    y = V(),
    p = V(),
    bz = V(),
    M = new T.Matrix4(),
    e = V(),
    was = V(),
    S = 26,
    line = [0, 1].map(() => Array.from({ length: S + 1 }, () => V())),
    way = [new Float32Array(S + 1), new Float32Array(S + 1)],
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    ax = V();
  // A slack stretch from A to B that is `long`: it falls straight down beside the tray and comes up again to the hook in a narrow loop, as low as its
  // weight takes it. What the floor stops lies on the floor, further out.
  const LEG = 11;
  function sag(i, A, B, long, out) {
    const L = line[i],
      W = way[i],
      lay = (deep) => {
        const room = max(0.1, B.y - 0.12),
          over = max(0, deep - room),
          wide = 1.02 * (1 - Math.exp(-deep * 2.2)) + 0.9 * over;
        let s = 0;
        for (let k = 0; k <= S; k++) {
          if (k <= LEG) L[k].lerpVectors(A, B, k / LEG).addScaledVector(out, (wide * k) / LEG);
          else {
            const a = (PI * (k - LEG)) / (S - LEG);
            L[k].copy(B).addScaledVector(out, (wide * (1 + cos(a))) / 2);
            L[k].y -= deep * sin(a);
          }
          L[k].y = max(0.12, L[k].y);
          if (k) s += L[k].distanceTo(L[k - 1]);
          W[k] = s;
        }
        return s;
      };
    let lo = 0,
      hi = long;
    if (lay(0) < long) {
      for (let m = 0; m < 12; m++) {
        const c = (lo + hi) / 2;
        if (lay(c) < long) lo = c;
        else hi = c;
      }
      lay(lo);
    }
  }
  const along = (i, v, out, dir) => {
    const L = line[i],
      W = way[i],
      s = min(1, v / max(1e-6, W.long)) * W[S];
    let k = 1;
    while (k < S && W[k] < s) k++;
    const u = (s - W[k - 1]) / max(1e-6, W[k] - W[k - 1]);
    out.lerpVectors(L[k - 1], L[k], u);
    dir.subVectors(L[k], L[k - 1]).normalize();
  };
  // `body`: matrix of the red block. side[i] (0 right, 1 left): { a: angle at the wheel, dir, h: free length, to: eye of the hook or null, out, whip, whirl, free }.
  return function set({ body, d, side, scatter = 0, alive = 1 }) {
    bz.set(0, 0, 1).transformDirection(body);
    for (const i of [0, 1]) {
      const o = side[i];
      if (o.to) {
        sag(i, o.top, o.to, o.h, o.out);
        way[i].long = o.h;
      }
    }
    for (let j = 0; j < LINKS; j++) {
      const s = (j + 0.5) * PITCH - LEN / 2 + d,
        i = s > 0 ? 1 : 0,
        g = i ? 1 : -1,
        o = side[i],
        u = abs(s) - WHEEL[0],
        w = o.wrap;
      let heap = 0;
      if (u <= 0) {
        p.set(s, WHEEL[1] + R - WAIST, WHEEL[2]).applyMatrix4(body);
        t.set(1, 0, 0).transformDirection(body);
      } else if (u < w) {
        const a = PI / 2 - u / R;
        p.set(g * (WHEEL[0] + R * cos(a)), WHEEL[1] + R * sin(a) - WAIST, WHEEL[2]).applyMatrix4(body);
        t.set(g * sin(a), -cos(a), 0)
          .transformDirection(body)
          .multiplyScalar(g);
      } else {
        const v = u - w;
        if (o.to) along(i, v, p, t);
        else {
          // A free end: straight, or bent back by its own speed; below the floor it goes on the heap.
          t.copy(o.dir);
          p.copy(o.top).addScaledVector(t, v);
          if (o.whip) {
            const k = v / max(1, o.h);
            q.setFromAxisAngle(bz, -g * o.whip * k);
            t.applyQuaternion(q);
            p.copy(o.top).addScaledVector(
              e.copy(o.dir).applyQuaternion(q2.setFromAxisAngle(bz, -g * o.whip * k * 0.5)),
              v,
            );
          }
          const deep = 0.14 - p.y;
          if (o.free && deep > 0) heap = ease(deep / 0.5);
          p.y = max(p.y, 0.4);
        }
        t.multiplyScalar(g);
      }
      n.crossVectors(bz, t);
      if (n.lengthSq() < 1e-6) n.set(0, 1, 0);
      n.normalize();
      z.copy(j % 2 ? bz : n);
      y.crossVectors(z, t).normalize();
      z.crossVectors(t, y).normalize();
      M.makeBasis(t, y, z);
      q.setFromRotationMatrix(M);
      if (heap) {
        heapAt(j, e);
        p.lerp(e, heap);
        p.y += 0.3 * sin(PI * heap);
        q2.setFromAxisAngle(ax.set(1, 0, 0), PI / 2).premultiply(q2b(j));
        q.slerp(q2, heap);
      }
      if (scatter > 0) {
        // every link for itself: out, two hops, flat on the floor
        const a = j * 2.4 + 0.5,
          far = 2.4 + 3.6 * (((j * 37) % 35) / 35),
          v0 = 9 + 11 * (((j * 13) % 17) / 17),
          G = 46,
          T1 = (v0 + sqrt(v0 * v0 + 2 * G * p.y)) / G,
          v1 = (G * T1 - v0) * 0.3,
          T2 = (2 * v1) / G,
          s1 = scatter,
          h =
            s1 < T1 ? p.y + v0 * s1 - (G * s1 * s1) / 2 : s1 < T1 + T2 ? v1 * (s1 - T1) - (G * (s1 - T1) ** 2) / 2 : 0,
          k = s1 < T1 ? (0.85 * s1) / T1 : min(1, 0.85 + (0.15 * (s1 - T1)) / T2);
        p.x += (cos(a) * far - p.x) * k;
        p.z += (sin(a) * far * 0.9 + 0.6 - p.z) * k;
        p.y = max(0.1, h + 0.1 + 0.45 * min(1, 6 * (1 - ease(k / 0.95))));
        q2.setFromAxisAngle(ax.set(1, 0, 0), PI / 2).premultiply(q2b(j));
        const e1 = ease(k / 0.95);
        q.slerp(q2, e1);
        q.premultiply(q2.setFromAxisAngle(ax.set(sin(j), 0.3, cos(j)).normalize(), (1 - e1) * 9 * ease(s1 * 8)));
      }
      M.compose(p, q, was.setScalar(alive));
      mesh.setMatrixAt(j, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
const spun = new T.Quaternion(),
  UP = V(0, 1, 0),
  q2b = (j) => spun.setFromAxisAngle(UP, j * 1.7);
