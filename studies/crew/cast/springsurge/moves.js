// Tools for acting: loose things on springs, an arm that reaches, parts that leave, drops of slime.
import * as T from 'three';
const { max, min, abs, sqrt, sin, cos, PI, floor } = Math,
  V = () => new T.Vector3();
// One loose thing: how far it is from where the pose wants it. `lag` = how much of a sudden move it misses.
export const spring = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
export function run(s, dt, want, push = 0) {
  if (s.was !== null) s.x -= (want - s.was) * s.lag;
  s.was = want;
  for (let left = dt; left > 1e-6; left -= 1 / 240) {
    const h = min(left, 1 / 240);
    s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h;
    s.x += s.v * h;
  }
  if (!Number.isFinite(s.x + s.v)) {
    s.x = s.v = 0;
    s.was = null;
  }
  if (abs(s.x) > s.limit) {
    s.x = max(-s.limit, min(s.limit, s.x));
    s.v *= 0.4;
  }
}
// Two bones that hang along -y and fold toward -z. All in the space of the shoulder's parent.
const d1 = V(),
  d2 = V(),
  n = V(),
  y = V(),
  z = V(),
  e = V(),
  k = V(),
  M = new T.Matrix4(),
  qa = new T.Quaternion(),
  qb = new T.Quaternion();
export function reach(upper, fore, a, b, to, pole) {
  const S = upper.position;
  d1.subVectors(to, S);
  let far = max(1e-3, d1.length());
  d1.divideScalar(far);
  far = min((a + b) * 0.998, max(abs(a - b) + 0.45, far));
  const x = (a * a - b * b + far * far) / (2 * far),
    h = sqrt(max(0, a * a - x * x));
  k.copy(pole).addScaledVector(d1, -pole.dot(d1));
  if (k.lengthSq() < 1e-6) k.set(0, 0, -1).addScaledVector(d1, d1.z);
  k.normalize();
  e.copy(d1).multiplyScalar(x).addScaledVector(k, h);
  d2.copy(d1).multiplyScalar(far).sub(e).normalize();
  d1.copy(e).normalize();
  n.crossVectors(d1, d2);
  if (n.lengthSq() < 1e-7) n.crossVectors(k, d1).negate();
  n.normalize();
  const turn = (q, d) => {
    y.copy(d).negate();
    z.crossVectors(n, y);
    q.setFromRotationMatrix(M.makeBasis(n, y, z));
  };
  turn(qa, d1);
  turn(qb, d2);
  upper.quaternion.copy(qa);
  fore.quaternion.copy(qa.invert().multiply(qb));
}
// Puts a joint somewhere in the space of the root, whatever it hangs on.
const A = new T.Matrix4(),
  B = new T.Matrix4(),
  one = new T.Vector3(1, 1, 1),
  junk = V();
export function place(root, joint, at, turn) {
  root.updateWorldMatrix(true, false);
  joint.parent.updateWorldMatrix(true, false);
  A.copy(joint.parent.matrixWorld)
    .invert()
    .multiply(root.matrixWorld)
    .multiply(B.compose(at, turn, one));
  A.decompose(joint.position, joint.quaternion, junk);
}
export function where(root, joint, at, turn) {
  root.updateWorldMatrix(true, false);
  joint.updateWorldMatrix(true, false);
  A.copy(root.matrixWorld).invert().multiply(joint.matrixWorld).decompose(at, turn, junk);
}
// How deep a thrown part would sink: the outermost corners of every joint, taken once from the parts he is built of.
export class Floor {
  constructor(me) {
    this.me = me;
    this.hull = {};
    this.kids = {};
    for (const n of me.nodes) (this.kids[n.parent] ??= []).push(n.name);
    const p = V();
    const dirs = Array.from({ length: 90 }, (_, i) => {
      const h = 1 - (2 * i + 1) / 90,
        a = i * 2.39996,
        r = sqrt(1 - h * h);
      return new T.Vector3(cos(a) * r, h, sin(a) * r);
    });
    for (const part of me.parts) {
      const mesh = part.mesh;
      if (mesh && (mesh.isInstancedMesh || !mesh.visible)) continue;
      mesh?.updateMatrix();
      const P = (mesh ?? part).geometry.attributes,
        at = P.rest ?? P.position,
        best = dirs.map(() => [-1e9, 0]);
      for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i);
        dirs.forEach((d, j) => {
          const k = p.dot(d);
          if (k > best[j][0]) best[j] = [k, i];
        });
      }
      const l = (this.hull[part.node] ??= []);
      for (const i of new Set(best.map((b) => b[1]))) {
        p.fromBufferAttribute(at, i);
        if (mesh) p.applyMatrix4(mesh.matrix);
        l.push(p.clone());
      }
    }
  }
  // Lowest corner of a joint and of all that hangs on it, except joints that fly on their own.
  low(name, alone = NOBODY) {
    const { root, joints } = this.me;
    B.copy(root.matrixWorld).invert();
    let y = 9;
    const go = (n) => {
      const j = joints[n];
      j.updateWorldMatrix(false, false);
      A.multiplyMatrices(B, j.matrixWorld);
      const e = A.elements.slice();
      for (const p of this.hull[n] ?? []) y = min(y, e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13]);
      for (const k of this.kids[n] ?? []) if (!alone.has(k)) go(k);
    };
    joints[name].parent.updateWorldMatrix(true, false);
    go(name);
    return y;
  }
  // Puts it there, but on the floor and not in it.
  place(name, at, turn, alone) {
    const j = this.me.joints[name];
    place(this.me.root, j, at, turn);
    const y = this.low(name, alone);
    if (y < 0) {
      at.y -= y;
      place(this.me.root, j, at, turn);
    }
  }
}
const NOBODY = new Set();
// A thrown toy part: from `a` to `b` in `time` seconds, over `high`, one small bounce, then it lies still. Leaves the place in `out`, returns how much it has turned (0..1).
export function toss(out, a, b, time, high, t) {
  const u = max(0, t / time),
    g = min(1, u);
  out.lerpVectors(a, b, 0.86 * g + 0.14 * min(1, max(0, (u - 1) / 0.5)));
  out.y = a.y + (b.y - a.y) * g * g + 4 * high * g * (1 - g);
  if (u > 1) {
    const w = (u - 1) / 0.5;
    if (w < 1) out.y = b.y + 4 * high * 0.14 * w * (1 - w);
  }
  return min(1, 0.85 * g + 0.15 * min(1, max(0, (u - 1) / 0.5)));
}
// Drops in the space of the floor. Slots 0..keep-1 belong to the pose; the rest fly by themselves.
export class Drops {
  constructor(mesh, keep = 6) {
    this.mesh = mesh;
    this.keep = keep;
    this.n = mesh.count;
    this.list = Array.from({ length: this.n }, () => ({ p: V(), v: V(), r: 0, age: 9, life: 1 }));
    this.i = 0;
    this.m = new T.Matrix4();
    this.q = new T.Quaternion();
    this.s = V();
    for (let i = 0; i < this.n; i++) this.put(i, 0, -5, 0, 0);
  }
  put(i, x, yy, zz, r, long = 1) {
    this.m.compose(junk.set(x, yy, zz), this.q.identity(), this.s.set(r / sqrt(long), r * long, r / sqrt(long)));
    this.mesh.setMatrixAt(i, this.m);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  add(p, vx, vy, vz, r, life = 1.6) {
    const o = this.list[this.keep + (this.i++ % (this.n - this.keep))];
    o.p.copy(p);
    o.v.set(vx, vy, vz);
    o.r = r;
    o.age = 0;
    o.life = life;
  }
  splash(p, count, speed, up, r) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * 2 * PI + Math.random(),
        s = speed * (0.4 + 0.8 * Math.random());
      this.add(p, cos(a) * s, up * (0.5 + 0.7 * Math.random()), sin(a) * s, r * (0.5 + 0.8 * Math.random()));
    }
  }
  tick(dt) {
    for (let i = this.keep; i < this.n; i++) {
      const o = this.list[i];
      if (o.age > o.life) {
        if (o.r) {
          o.r = 0;
          this.put(i, 0, -5, 0, 0);
        }
        continue;
      }
      o.age += dt;
      o.v.y -= 22.8 * dt;
      o.p.addScaledVector(o.v, dt);
      if (o.p.y < o.r * 0.5) {
        o.p.y = o.r * 0.55;
        o.v.set(0, 0, 0);
      }
      const flat = o.v.y === 0,
        left = min(1, (o.life - o.age) / 0.5);
      this.put(
        i,
        o.p.x,
        o.p.y,
        o.p.z,
        max(0, o.r * left) * (flat ? 1.5 : 1),
        flat ? 0.4 : 1 + min(0.8, abs(o.v.y) * 0.05),
      );
    }
  }
}
