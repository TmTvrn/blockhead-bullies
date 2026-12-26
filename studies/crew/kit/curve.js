// An open centripetal Catmull-Rom line whose points move every frame. The same numbers as T.CatmullRomCurve3(points, false, 'centripetal'),
// but each stretch is worked out once per lay() and not again for every point asked of it.
//   const line = new Line(60); line.lay(points) -> its length; line.getPointAt(u, out), line.getTangentAt(u, out)
import { CatmullRomCurve3, Vector3 } from 'three';
const A = new Vector3(),
  B = new Vector3(),
  head = new Vector3(),
  tail = new Vector3();
export class Line extends CatmullRomCurve3 {
  constructor(divisions = 200) {
    super([], false, 'centripetal');
    this.arcLengthDivisions = divisions;
    this.K = new Float64Array(0);
    this.cacheArcLengths = new Array(divisions + 1).fill(0);
  }
  lay(points) {
    const l = points.length,
      n = l - 1,
      arc = this.cacheArcLengths,
      all = this.arcLengthDivisions;
    this.points = points;
    if (this.K.length < n * 12) this.K = new Float64Array(n * 12);
    const K = this.K;
    head.subVectors(points[0], points[1]).add(points[0]);
    tail.subVectors(points[n], points[n - 1]).add(points[n]);
    for (let i = 0; i < n; i++) {
      const p0 = i ? points[i - 1] : head,
        p1 = points[i],
        p2 = points[i + 1],
        p3 = i + 2 < l ? points[i + 2] : tail;
      let a = p0.distanceToSquared(p1) ** 0.25,
        b = p1.distanceToSquared(p2) ** 0.25,
        c = p2.distanceToSquared(p3) ** 0.25;
      if (b < 1e-4) b = 1;
      if (a < 1e-4) a = b;
      if (c < 1e-4) c = b;
      part(K, i * 12, p0.x, p1.x, p2.x, p3.x, a, b, c);
      part(K, i * 12 + 4, p0.y, p1.y, p2.y, p3.y, a, b, c);
      part(K, i * 12 + 8, p0.z, p1.z, p2.z, p3.z, a, b, c);
    }
    let sum = 0;
    this.getPoint(0, B);
    arc[0] = 0;
    for (let i = 1; i <= all; i++) {
      this.getPoint(i / all, A);
      sum += A.distanceTo(B);
      arc[i] = sum;
      B.copy(A);
    }
    this.needsUpdate = false;
    return sum;
  }
  getPoint(t, out = new Vector3()) {
    const K = this.K,
      n = this.points.length - 1,
      p = n * t;
    let i = Math.floor(p),
      w = p - i;
    if (w === 0 && i === n) {
      i = n - 1;
      w = 1;
    }
    const o = i * 12,
      q = w * w,
      c = q * w;
    return out.set(
      K[o] + K[o + 1] * w + K[o + 2] * q + K[o + 3] * c,
      K[o + 4] + K[o + 5] * w + K[o + 6] * q + K[o + 7] * c,
      K[o + 8] + K[o + 9] * w + K[o + 10] * q + K[o + 11] * c,
    );
  }
  getTangent(t, out = new Vector3()) {
    this.getPoint(Math.max(0, t - 0.0001), A);
    this.getPoint(Math.min(1, t + 0.0001), B);
    return out.copy(B).sub(A).normalize();
  }
}
function part(K, o, x0, x1, x2, x3, a, b, c) {
  const s = ((x1 - x0) / a - (x2 - x0) / (a + b) + (x2 - x1) / b) * b,
    e = ((x2 - x1) / b - (x3 - x1) / (b + c) + (x3 - x2) / c) * b;
  K[o] = x1;
  K[o + 1] = s;
  K[o + 2] = -3 * x1 + 3 * x2 - 2 * s - e;
  K[o + 3] = 2 * x1 - 2 * x2 + s + e;
}
