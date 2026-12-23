// The springs inside his arms.
import * as T from 'three';
import { red } from '../../../core/palette.js';
import { PI, sin, cos, min, max } from '../../kit/curves.js';

// A square bar wound eight steps to the turn. The skin is rewritten along a
// curve every frame: scaling one baked spring would turn the wire into slabs
// at nine metres and let the ends come away from the shoulder and the wrist.
const STEPS = 8,
  MAX_TURNS = 10,
  SEGMENTS = STEPS * MAX_TURNS;
const FACES = [red, 0xd9141f, 0xa21831, 0xd9141f].map((c) => new T.Color(c));
const spot = new T.Vector3(),
  along = new T.Vector3(),
  side = new T.Vector3(),
  up = new T.Vector3();
const sky = new T.Vector3(0, 1, 0);
const wire = new Float32Array((SEGMENTS + 1) * 12);

export function springGeometry() {
  const g = new T.BufferGeometry(),
    n = SEGMENTS * 24;
  const rgb = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) FACES[((i / 6) | 0) % 4].toArray(rgb, i * 3);
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color', new T.BufferAttribute(rgb, 3));
  // The bounds never follow the skin. Wide enough for a full lane punch.
  g.boundingBox = new T.Box3(new T.Vector3(-0.4, -0.4, -0.4), new T.Vector3(0.4, 0.4, 0.4));
  g.boundingSphere = new T.Sphere(new T.Vector3(), 40);
  return g;
}

// a, b, c, d are the control points of the curve the spring is threaded on.
// `ripple` is a travelling wave in metres, it dies at both ends.
export function windSpring(g, a, b, c, d, { turns = 9, radius = 0.28, gauge = 0.17, ripple = 0, phase = 0 } = {}) {
  const count = min(SEGMENTS, Math.round(turns * STEPS));
  const length = max(0.05, a.distanceTo(b) + b.distanceTo(c) + c.distanceTo(d));
  // Wire thickness along the axis gives way when the coils stack up solid.
  const thick = 0.5 * min(gauge, (0.72 * length) / turns),
    wide = 0.5 * gauge;
  for (let i = 0; i <= count; i++) {
    const u = i / count,
      v = 1 - u,
      k0 = v * v * v,
      k1 = 3 * v * v * u,
      k2 = 3 * v * u * u,
      k3 = u * u * u;
    spot.set(k0 * a.x + k1 * b.x + k2 * c.x + k3 * d.x, k0 * a.y + k1 * b.y + k2 * c.y + k3 * d.y, k0 * a.z + k1 * b.z + k2 * c.z + k3 * d.z);
    const e0 = v * v,
      e1 = 2 * v * u,
      e2 = u * u;
    along.set(
      e0 * (b.x - a.x) + e1 * (c.x - b.x) + e2 * (d.x - c.x),
      e0 * (b.y - a.y) + e1 * (c.y - b.y) + e2 * (d.y - c.y),
      e0 * (b.z - a.z) + e1 * (c.z - b.z) + e2 * (d.z - c.z),
    );
    if (along.lengthSq() < 1e-8) along.set(0, 0, 1);
    along.normalize();
    side.crossVectors(sky, along);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize();
    up.crossVectors(along, side);
    if (ripple) {
      const wave = ripple * sin(PI * u) * sin(u * 11 - phase);
      spot.addScaledVector(up, wave).addScaledVector(side, 0.45 * wave);
    }
    const angle = (i * 2 * PI) / STEPS,
      ca = cos(angle),
      sa = sin(angle);
    for (let j = 0; j < 4; j++) {
      const r = radius + (j === 0 || j === 3 ? wide : -wide),
        z = j < 2 ? thick : -thick,
        o = i * 12 + j * 3;
      wire[o] = spot.x + r * (ca * side.x + sa * up.x) + z * along.x;
      wire[o + 1] = spot.y + r * (ca * side.y + sa * up.y) + z * along.y;
      wire[o + 2] = spot.z + r * (ca * side.z + sa * up.z) + z * along.z;
    }
  }
  const { position, normal } = g.attributes,
    P = position.array,
    N = normal.array;
  let w = 0;
  for (let i = 0; i < count; i++)
    for (let j = 0; j < 4; j++) {
      // Faces in FACES order: outside, back edge, inside, front edge.
      const k = (j + 3) % 4,
        p = i * 12 + k * 3,
        q = i * 12 + j * 3,
        r = p + 12,
        n = q + 12;
      const ux = wire[n] - wire[p],
        uy = wire[n + 1] - wire[p + 1],
        uz = wire[n + 2] - wire[p + 2];
      const vx = wire[q] - wire[r],
        vy = wire[q + 1] - wire[r + 1],
        vz = wire[q + 2] - wire[r + 2];
      let nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
      for (let e = 0; e < 6; e++) {
        const o = e === 0 || e === 3 ? p : e === 1 ? r : e === 5 ? q : n;
        P[w] = wire[o];
        P[w + 1] = wire[o + 1];
        P[w + 2] = wire[o + 2];
        N[w] = nx;
        N[w + 1] = ny;
        N[w + 2] = nz;
        w += 3;
      }
    }
  g.setDrawRange(0, count * 24);
  position.needsUpdate = normal.needsUpdate = true;
}
