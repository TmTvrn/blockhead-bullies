// His shell, bowl, boots, spring and bolts. Every curve has exact normals, so nothing creases in the light.
// One unit is 100 pixels of the approved sheet; each part lies in the space of its own node.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { edges } from '../shared/edges.js';
import { ball, melt, rod } from '../shared/solid.js';
import { makePortal } from './portal.js';
import { makeCuff } from './hands.js';

const { sin, cos, tan, abs, min, max, pow, sqrt, exp, hypot, sign, atan2, PI } = Math;
const RAD = PI / 180,
  TAU = 2 * PI;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const ease = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const V = (x, y, z) => new T.Vector3(x, y, z);

export const REST = { head: 2.91, bowl: 1.41, hand: [1.24, 1.47, 0.12], foot: [0.53, 0, 0.06] };
export const E = [1.0, 0.91, 0.98];
// The white band runs from here (body space) down over BAND.
export const RIM = -0.064,
  BAND = 0.108;
// Where the ends of the spring lie: in the bowl's collar, in the head's collar.
export const SEAT = { bowl: 0.004, head: -0.862 };
// The ankle cuff in the space of his left boot: middle of its top rim, the way it faces, outer radius. Its shape is the hands' own cuff.
export const ANKLE = { at: V(-0.012, 0.642, -0.105), up: V(-0.1, 1, 0).normalize(), r: 0.27, high: 0.168 };
// A point on the head, by degrees around and up, lifted off the surface.
export function onHead(lon, lat, off = 0, v = new T.Vector3()) {
  const c = cos(lat * RAD);
  return v.set(sin(lon * RAD) * c * (E[0] + off), sin(lat * RAD) * (E[1] + off), cos(lon * RAD) * c * (E[2] + off));
}

// ---- tools
// Finished geometry from lists: `keep` drops what is buried for good. Triangles always face along their normals.
function solid(pos, nor, tri, keep) {
  const index = [],
    a = V(),
    b = V(),
    c = V(),
    n = V();
  for (let i = 0; i < tri.length; i += 3) {
    const [p, q, r] = [tri[i], tri[i + 1], tri[i + 2]];
    a.fromArray(pos, p * 3);
    b.fromArray(pos, q * 3).sub(a);
    c.fromArray(pos, r * 3).sub(a);
    b.cross(c);
    if (b.lengthSq() < 1e-16) continue;
    if (keep && !keep(pos, p * 3) && !keep(pos, q * 3) && !keep(pos, r * 3)) continue;
    n.set(
      nor[p * 3] + nor[q * 3] + nor[r * 3],
      nor[p * 3 + 1] + nor[q * 3 + 1] + nor[r * 3 + 1],
      nor[p * 3 + 2] + nor[q * 3 + 2] + nor[r * 3 + 2],
    );
    b.dot(n) >= 0 ? index.push(p, q, r) : index.push(p, r, q);
  }
  // Only the points in use, and only one where several agree, as at a pole.
  const to = new Map(),
    P = [],
    N = [],
    name = (i) =>
      [0, 1, 2].map((k) => Math.round(pos[i * 3 + k] * 1e5) + ',' + Math.round(nor[i * 3 + k] * 1e3)).join();
  const list = index.map((q) => {
    const i = q,
      key = name(i);
    if (!to.has(key)) {
      to.set(key, to.size);
      P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      N.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]);
    }
    return to.get(key);
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setIndex(list);
  return g;
}
// A surface over two lists of numbers. `at(u, v, out)` must be smooth: the normals are its slopes. `inside` lies behind it.
function patch(us, vs, at, { loop = false, inside = V(), keep, e = 1e-3 } = {}) {
  const pos = [],
    nor = [],
    tri = [],
    [p, a, b, c, d] = Array.from({ length: 5 }, () => V()),
    nu = us.length,
    nv = vs.length;
  for (const v of vs)
    for (const u of us) {
      at(u, v, p);
      at(u - e, v, a);
      at(u + e, v, b);
      at(u, v - e, c);
      at(u, v + e, d);
      b.sub(a).cross(d.sub(c));
      if (b.lengthSq() < 1e-22) b.copy(p).sub(inside);
      b.normalize();
      if (b.dot(d.copy(p).sub(inside)) < 0) b.negate();
      pos.push(p.x, p.y, p.z);
      nor.push(b.x, b.y, b.z);
    }
  for (let j = 0; j < nv - 1; j++)
    for (let i = 0; i < nu - (loop ? 0 : 1); i++) {
      const k = (i + 1) % nu,
        q = j * nu;
      tri.push(q + i, q + k, q + nu + k, q + i, q + nu + k, q + nu + i);
    }
  return solid(pos, nor, tri, keep);
}
// A turned part. The outline is a list of [radius, height, fillet]; walk it so that the outside is on the right hand.
function outline(path) {
  const out = [],
    P = path.map(([x, y]) => [x, y]),
    n = P.length;
  const dir = (i) => {
    const x = P[i + 1][0] - P[i][0],
      y = P[i + 1][1] - P[i][1],
      l = hypot(x, y);
    return [x / l, y / l, l];
  };
  for (let i = 0; i < n; i++) {
    const [x, y] = P[i],
      u = i ? dir(i - 1) : null,
      w = i < n - 1 ? dir(i) : null;
    if (!u || !w) {
      const d = u ?? w;
      out.push([x, y, d[1], -d[0]]);
      continue;
    }
    const turn = atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1]);
    let r = path[i][2] ?? 0,
      t = r * tan(abs(turn) / 2);
    const most = 0.499 * min(u[2], w[2]);
    if (t > most) {
      r *= most / t;
      t = most;
    }
    if (r < 1e-5) {
      out.push([x, y, u[1], -u[0]]);
      out.push([x, y, w[1], -w[0], true]);
      continue;
    }
    const s = sign(turn),
      cx = x - u[0] * t - s * r * u[1],
      cy = y - u[1] * t + s * r * u[0],
      steps = Math.ceil(abs(turn) / (r < 0.015 ? 1.6 : r < 0.03 ? 0.8 : 0.45));
    for (let k = 0; k <= steps; k++) {
      const f = (turn * k) / steps,
        nx = u[1] * cos(f) + u[0] * sin(f),
        ny = -u[0] * cos(f) + u[1] * sin(f);
      out.push([cx + s * r * nx, cy + s * r * ny, nx, ny]);
    }
  }
  return out;
}
function turned(path, n = 40, shape = (a) => [sin(a), cos(a)]) {
  const list = outline(path),
    pos = [],
    nor = [],
    tri = [];
  // `shape` may squeeze the circle; its slope squeezes the normals.
  const ring = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU,
      p = shape(a),
      q = shape(a - 1e-3),
      r = shape(a + 1e-3),
      x = r[0] - q[0],
      y = r[1] - q[1],
      l = hypot(x, y);
    return [...p, -y / l, x / l];
  });
  list.forEach(([r, y, nx, ny, cut], j) => {
    for (const [sx, sz, ox, oz] of ring) {
      pos.push(sx * r, y, sz * r);
      const k = ox * sx + oz * sz < 0 ? -1 : 1;
      nor.push(ox * k * nx, ny, oz * k * nx);
    }
    if (j && !cut)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n,
          a = (j - 1) * n;
        tri.push(a + i, a + k, a + n + k, a + i, a + n + k, a + n + i);
      }
  });
  return solid(pos, nor, tri);
}
// Turned on a lathe: the fine lines run around.
const spun = (g) => {
  const p = g.attributes.position,
    a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const l = hypot(p.getX(i), p.getZ(i)) || 1;
    a[i * 3] = p.getZ(i) / l;
    a[i * 3 + 2] = -p.getX(i) / l;
  }
  return g.setAttribute('axisdir', new T.BufferAttribute(a, 3));
};
const UP = V(0, 1, 0);
const stand = (at, up, spin = 0) =>
  new T.Matrix4().compose(
    at,
    new T.Quaternion()
      .setFromUnitVectors(UP, up.clone().normalize())
      .multiply(new T.Quaternion().setFromAxisAngle(UP, spin)),
    V(1, 1, 1),
  );
const mirrored = (g) => {
  const m = g.clone().applyMatrix4(new T.Matrix4().makeScale(-1, 1, 1)),
    i = m.index.array,
    d = m.attributes.axisdir;
  if (d) for (let k = 0; k < d.count; k++) d.setX(k, -d.getX(k));
  for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]];
  return m;
};
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
// A seam: a round-shouldered groove, `d` away from its middle. The shoulders stand up a hair and catch the light.
const seam = (d, w, deep) => {
  const q = abs(d) / w;
  return -deep * exp(-pow(q / 0.68, 4)) + deep * 0.13 * exp(-pow((q - 1.55) / 0.5, 2));
};
const ACROSS = [-2.5, -1.55, -1.0, -0.65, 0, 0.65, 1.0, 1.55, 2.5];

// ---- bolts
// A pan-head cross screw on its washer, looking up. The cross is cut in: its walls slope down to a pointed floor.
export function bolt(r = 0.07, washer = true) {
  const parts = [],
    N = 24,
    small = r < 0.04;
  if (washer)
    parts.push(
      turned(
        [
          [r * 1.24, -r * 0.3],
          [r * 1.24, r * 0.05, r * 0.12],
          [r * 0.95, r * 0.05],
        ],
        N,
      ),
    );
  // Six points a quarter: tip, corner of the tip, flank, inner corner and back out.
  const cross = Array.from({ length: N }, (_, i) => {
      const k = Math.round(i / 6),
        f = i - k * 6,
        s = sign(f),
        [x, y] = [
          [0.6, 0],
          [0.57, 0.115],
          [0.33, 0.14],
          [0.19, 0.19],
        ][abs(f)],
        a = k * (PI / 2);
      return [x * cos(a) - s * y * sin(a), x * sin(a) + s * y * cos(a)];
    }),
    round = Array.from({ length: N }, (_, i) => [cos((i / N) * TAU), sin((i / N) * TAU)]);
  const top = (q) => r * (0.4 - 0.13 * q * q);
  const loft = (rings) => {
    const pos = [],
      tri = [];
    rings.forEach((ring, j) => {
      pos.push(...ring.flat());
      if (j)
        for (let i = 0; i < N; i++) {
          const k = (i + 1) % N,
            a = (j - 1) * N;
          tri.push(a + i, a + k, a + N + k, a + i, a + N + k, a + N + i);
        }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(tri);
    g.computeVertexNormals();
    return g;
  };
  const cut = (s, y) => cross.map(([x, z]) => [x * s * r, y ?? top(s * hypot(x, z)), z * s * r]),
    disc = (q, y = top(q)) => round.map(([x, z]) => [x * q * r, y, z * q * r]);
  // A small one is cut in one slope.
  parts.push(
    ...(small
      ? [loft([cut(0.02, 0), cut(1.04)])]
      : [
          loft([cut(0.02, 0), cut(0.62, r * 0.07)]),
          loft([cut(0.62, r * 0.07), cut(0.96, r * 0.31)]),
          loft([cut(0.96, r * 0.31), cut(1.04)]),
        ]),
  );
  parts.push(loft([cut(1.04), disc(0.86)]));
  // The bevelled rim, then straight down.
  parts.push(
    turned(
      [
        [r, r * 0.04],
        [r, r * 0.2, r * 0.13],
        [r * 0.86, top(0.86)],
      ],
      N,
    ),
  );
  // The cut itself is marked as deep, so that paint can fill it with dirt.
  return merge(
    parts.map((g, i) => {
      const pit = i === +washer || (!small && i === 1 + washer);
      return g.setAttribute(
        'pit',
        new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(pit ? 1 : 0), 1),
      );
    }),
  );
}
const merge = (list) => mergeGeometries(list);
const screw = (at, up, r, spin = 0, washer) => bolt(r, washer).applyMatrix4(stand(at, up, spin));

// ---- skull
// Four seams run from the crown straight down: front (cut into the brow plate), back, and both sides just behind the plate.
// All are meridians, so they meet in one point, under the crown bolt; the ears sit on the side ones.
// The gap you see lies between the plate's round edge and the back shell, 90.6 degrees around; below the ear the shell alone is cut there.
export const SEAM = 90.6;
const side = (lat) => SEAM + ease(-28, -18, lat);
// How high the brow plate stands at its side edge. The back shell rises to meet it there and on the crown.
const flush = (lat) => mix(0.05 - 0.026 * ease(10, 72, lat), 0.0035 + 0.0095 * ease(-36, -22, lat), ease(52, -24, lat));
function makeSkull() {
  const W = 0.0125,
    DEEP = 0.02,
    lats = [];
  for (let i = 0; i <= 30; i++) lats.push(-90 + 6 * i);
  // Columns: seams at the back and on both sides, evenly spread in between. A column is [which seam, distance across].
  const cols = [],
    wide = (lat) => 1 / (max(0.1, cos(lat * RAD)) * RAD),
    at = (d) => d * W;
  const put = (s) => ACROSS.forEach((d) => cols.push([s, at(d)]));
  const fill = (s, n) => {
    for (let i = 1; i < n; i++) cols.push([s + i / n, 0]);
  };
  put(0);
  fill(0, 9);
  put(1);
  fill(1, 19);
  put(2);
  fill(2, 9);
  const lon = (c, lat) => {
    const [s, d] = c,
      line = [-180, -side(lat), side(lat), 180],
      i = min(2, Math.floor(s)),
      f = s - i,
      k = wide(lat),
      edge = 2.5 * W * k;
    return f ? mix(line[i] + edge, line[i + 1] - edge, f) : line[i] + d * k;
  };
  const pos = [],
    nor = [],
    tri = [],
    p = V(),
    [a, b, c, d] = Array.from({ length: 4 }, () => V());
  const off = (l, lat) => {
    const k = cos(lat * RAD),
      fade = ease(88, 85, lat),
      d = (abs(l) - side(lat)) * RAD * k;
    let o = 0,
      back = l > 0 ? l - 180 : l + 180;
    o += seam(back * RAD * k, W, DEEP);
    o += seam(d, W, DEEP);
    return o * fade + flush(lat) * ease(-0.3 * W, W, d) * (1 - (1 - ease(140, 94, abs(l))) * (1 - ease(58, 82, lat)));
  };
  const point = (l, lat, v) => onHead(l, lat, off(l, lat), v),
    e = 0.12;
  for (const lat of lats)
    for (const col of cols) {
      const l = lon(col, lat),
        y = clamp(lat, -89.9, 89.9);
      point(l, lat, p);
      point(l - e, y, a);
      point(l + e, y, b);
      point(l, y - e, c);
      point(l, y + e, d);
      b.sub(a).cross(d.sub(c)).normalize();
      if (abs(lat) > 89) b.set(0, sign(lat), 0);
      if (b.dot(p) < 0) b.negate();
      pos.push(p.x, p.y, p.z);
      nor.push(b.x, b.y, b.z);
    }
  const n = cols.length;
  for (let j = 0; j < lats.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n,
        q = j * n;
      tri.push(q + i, q + k, q + n + k, q + i, q + n + k, q + n + i);
    }
  return solid(pos, nor, tri, (P, i) => hypot(P[i], P[i + 2]) > 0.42 || P[i + 1] > 0);
}
// Skin that lies under the eyes, deep under the brow plate, under the ears or the horn's disc in every mood. It is part of his solid shape, but nobody draws it (rig.js).
function covered(x, y, z) {
  if (z < 0 && hypot(x, y) < 0.58) return hypot(x / E[0], y / E[1], z / E[2]) < 1.02;
  const lon = abs(atan2(x / E[0], z / E[2])) / RAD,
    lat = atan2(y / E[1], hypot(x / E[0], z / E[2])) / RAD;
  return (
    (lat > 45 && lat < 74 && lon < 70) ||
    hypot((lon - 34) / 25, (lat + 2) / 23) < 1 ||
    (hypot(x / E[0], y / E[1], z / E[2]) < 1.015 && abs(lon - EAR.lon) < 7 && abs(lat - EAR.lat) < 9.5)
  );
}
// Where the toe cap ends, by degrees from its middle.
const lip = (a) => {
  const up = max(0, sin(a));
  return 95 - 14 * up * up + 13 * cos(a);
};
// The neck of a boot stands inside the ring of its ankle; its front lies under the toe cap.
const inBoot = (side) => (x, y, z) => {
  const a = (x * side - TOE[0]) / TOER[0],
    b = (y - TOE[1]) / TOER[1],
    c = (z - TOE[2]) / TOER[2];
  if (hypot(a, b, c) < 0.99 && atan2(hypot(a, b), c) < (lip(atan2(b, a)) - 12) * RAD) return true;
  const v = V(x * side, y, z).sub(ANKLE.at),
    h = v.dot(ANKLE.up);
  return h > -0.275 && v.addScaledVector(ANKLE.up, -h).length() < 0.225;
};
// The leather is pressed down where the ring sits on it: flat under the ring, then rising softly into toe and heel.
const SEATED = -0.246,
  press = (p) => {
    const v = p.clone().sub(ANKLE.at),
      h = v.dot(ANKLE.up),
      d = v.addScaledVector(ANKLE.up, -h).length(),
      top = SEATED + 0.16 * pow(max(0, d - 0.285) / 0.2, 1.7),
      k = 0.035,
      over = h - top;
    return over < -k ? p : p.addScaledVector(ANKLE.up, -(over > k ? over : (over + k) ** 2 / (4 * k)));
  };
function seat(g) {
  const P = g.attributes.position,
    N = g.attributes.normal,
    p = V(),
    n = V(),
    a = V(),
    b = V(),
    c = V(),
    q = V(),
    e = 1e-3;
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i);
    n.fromBufferAttribute(N, i);
    q.copy(press(p.clone()));
    if (q.distanceToSquared(p) > 1e-10) {
      a.set(abs(n.x) < 0.8 ? 1 : 0, abs(n.x) < 0.8 ? 0 : 1, 0)
        .cross(n)
        .normalize();
      b.crossVectors(n, a);
      const u = press(p.clone().addScaledVector(a, e)).sub(press(p.clone().addScaledVector(a, -e))),
        w = press(p.clone().addScaledVector(b, e)).sub(press(p.clone().addScaledVector(b, -e)));
      c.crossVectors(u, w);
      if (c.length() > 1e-9) n.copy(c.normalize());
    }
    P.setXYZ(i, q.x, q.y, q.z);
    N.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}
export const EAR = { lon: SEAM, lat: -16 };
// A thick shield, even on both sides of the seam: wide shoulders, a rolled bevel and a shallow dish for the bolt.
function makeEar(d) {
  // How far out, how high.
  const line = outline(
      [
        [1.0, -0.03],
        [1.0, 0.036, 0.02],
        [0.9, 0.064, 0.045],
        [0.78, 0.054, 0.05],
        [0.46, 0.046],
      ].map(([x, y, r]) => [x * 0.232, y, r]),
    ),
    A = 36,
    pos = [],
    nor = [],
    tri = [],
    p = V(),
    at = (a, r, h, v) => {
      const c = cos(a),
        s = sin(a),
        k = pow(pow(abs(c), 3.2) + pow(abs(s), 3.2), -1 / 3.2),
        y = r * k * s,
        x = r * k * c * (0.88 + 0.3 * y);
      return onHead(d * (EAR.lon + x / 0.96 / RAD), EAR.lat + y / 0.92 / RAD, h, v);
    };
  const [q, u, w, t] = Array.from({ length: 4 }, () => V());
  line.forEach(([r, h, nr, nh, cut], j) => {
    for (let i = 0; i < A; i++) {
      const a = (i / A) * TAU,
        e = 1e-3;
      at(a, r, h, p);
      at(a + e, r, h, q);
      at(a - e, r, h, u);
      const side = q.sub(u).normalize();
      // Outward from the middle, and up off the head.
      const up = w.set(p.x / E[0] ** 2, p.y / E[1] ** 2, p.z / E[2] ** 2).normalize(),
        out = t.crossVectors(side, up).normalize();
      if (out.dot(at(a, r * 1.02, h, u).sub(p)) < 0) out.negate();
      pos.push(p.x, p.y, p.z);
      nor.push(...out.multiplyScalar(nr).addScaledVector(up, nh).normalize().toArray());
    }
    if (j && !cut)
      for (let i = 0; i < A; i++) {
        const k = (i + 1) % A,
          a = (j - 1) * A;
        tri.push(a + i, a + k, a + A + k, a + i, a + A + k, a + A + i);
      }
  });
  // The middle, flat under the bolt.
  const mid = pos.length / 3,
    up = onHead(d * EAR.lon, EAR.lat, 0.045);
  pos.push(up.x, up.y, up.z);
  nor.push(
    ...V(up.x / E[0] ** 2, up.y / E[1] ** 2, up.z / E[2] ** 2)
      .normalize()
      .toArray(),
  );
  for (let i = 0; i < A; i++) tri.push(mid - A + i, mid - A + ((i + 1) % A), mid);
  return solid(pos, nor, tri);
}

// ---- bowl
const HW = 0.55,
  DEEPEST = 0.505,
  FULL = 2.12;
const dish = (y) => HW * pow(max(0, 1 - pow(clamp(-y / DEEPEST), FULL)), 1 / FULL);
export const HIP = 54; // degrees around to the two front seams
const LOW = -0.285; // the height of the bowl's three screws
function makeBowl() {
  const W = 0.013,
    DEEP = 0.0095,
    cols = [];
  const line = [-180, -HIP, HIP, 180];
  for (let s = 0; s < 3; s++) {
    ACROSS.forEach((d) => cols.push([s, d * W]));
    const n = [9, 10, 9][s];
    for (let i = 1; i < n; i++) cols.push([s + i / n, 0]);
  }
  const k = 1 / (0.45 * RAD);
  const us = cols.map(([s, d]) => {
    const i = Math.floor(s),
      f = s - i,
      m = 2.5 * W * k;
    return f ? mix(line[i] + m, line[i + 1] - m, f) : line[i] + d * k;
  });
  // Down the bowl by angle; the paints meet on a row of points.
  const y0 = (a) => -DEEPEST * pow(max(0, cos(a)), 2 / FULL),
    aOf = (y) => Math.acos(pow(-y / DEEPEST, FULL / 2)),
    top = aOf(RIM),
    split = aOf(RIM - BAND);
  const at = (l, a, v) => {
    const y = y0(a),
      r = HW * pow(max(0, sin(a)), 2 / FULL),
      back = l > 0 ? l - 180 : l + 180,
      fade = ease(0.05, 0.2, a);
    let o = seam(back * RAD * r, W, DEEP) * fade;
    // The front seams run from the rim to their screws and end there.
    for (const q of [-1, 1]) o += seam((l - q * HIP) * RAD * r, W, DEEP * 0.8) * ease(LOW - 0.03, LOW, y);
    // A hairline step where the two paints meet, and a rolled edge under the lid.
    o -= 0.0035 * exp(-pow((a - split) / 0.012, 2)) + 0.014 * pow(ease(top - 0.05, top, a), 2);
    const f = (r + o) / max(r, 1e-6);
    return v.set(sin(l * RAD) * r * f, y + (o * y) / 0.9, cos(l * RAD) * r * f);
  };
  const h = 0.013,
    rows = [0.002, ...range(0.12, split - h, 10), split],
    band = [split, split + h, ...range(split + 0.03, top - 0.05, 3), top - 0.032, top - 0.016, top];
  const make = (vs) => patch(us, vs, at, { loop: true, inside: V(0, 0.02, 0), e: 4e-3 });
  return { enamel: make(rows), band: make(band) };
}
const onBowl = (lon, y) => {
  const r = dish(y),
    at = V(sin(lon * RAD) * r, y, cos(lon * RAD) * r),
    up = V(
      (sin(lon * RAD) * pow(r / HW, FULL - 1)) / HW,
      -pow(-y / DEEPEST, FULL - 1) / DEEPEST,
      (cos(lon * RAD) * pow(r / HW, FULL - 1)) / HW,
    );
  return [at, up.normalize()];
};

// ---- boots, built for his left foot (+x) and mirrored
const TOE = [0.02, 0.22, 0.155],
  TOER = [0.41, 0.26, 0.45];
const heel = melt(
  0.08,
  ball(TOE[0], TOE[1], TOE[2] + 0.045, TOER[0] - 0.004, TOER[1] - 0.012, TOER[2] - 0.055),
  ball(-0.005, 0.215, -0.105, 0.418, 0.19, 0.375),
  // The shaft: a soft neck that goes up into the ring of the cuff.
  rod(
    ANKLE.at.clone().addScaledVector(ANKLE.up, -0.42).toArray(),
    ANKLE.at.clone().addScaledVector(ANKLE.up, -0.38).toArray(),
    0.265,
  ),
);
// The bolt of the boot: right under the middle of the ankle, clear of the toe cap's lip, halfway between sole and ring.
const PAD = { at: V(0.4, 0.268, -0.112) };
const slope = (f, p) => {
  const e = 1e-3,
    g = V();
  for (const [i, k] of ['x', 'y', 'z'].entries()) {
    const a = [p.x, p.y, p.z],
      b = [p.x, p.y, p.z];
    a[i] += e;
    b[i] -= e;
    g[k] = f(a) - f(b);
  }
  return g.normalize();
};
{
  let d = 1;
  for (let i = 0; i < 20 && abs(d) > 1e-5; i++)
    PAD.at.addScaledVector(slope(heel, PAD.at), -(d = heel(PAD.at.toArray())));
  PAD.up = slope(heel, PAD.at);
}
function makeBoot() {
  const keep = (P, i) => P[i + 1] > 0.1;
  // Heel and instep: seen from a point inside, the surface lies where the ray leaves the solid.
  const mid = V(-0.01, 0.24, -0.02),
    pos = [],
    nor = [],
    tri = [],
    U = 40,
    R = 11,
    p = V(),
    dir = V();
  for (let j = 0; j <= R; j++)
    for (let i = 0; i < U; i++) {
      const b = mix(-0.32, PI / 2, j / R),
        a = (i / U) * TAU;
      dir.set(sin(a) * cos(b), sin(b), cos(a) * cos(b));
      let lo = 0.05,
        hi = 1.2;
      for (let k = 0; k < 22; k++) {
        const m = (lo + hi) / 2;
        heel(p.copy(mid).addScaledVector(dir, m).toArray()) < 0 ? (lo = m) : (hi = m);
      }
      p.copy(mid).addScaledVector(dir, lo);
      pos.push(p.x, p.y, p.z);
      nor.push(...slope(heel, p).toArray());
      if (j < R) {
        const k = (i + 1) % U,
          q = j * U;
        tri.push(q + i, q + k, q + U + k, q + i, q + U + k, q + U + i);
      }
    }
  const back = solid(pos, nor, tri, keep);
  // Toe cap: a second shell that laps over the instep and ends in a thick rolled lip.
  const T0 = 0.03,
    q = V();
  const roll = [
    [0.965, T0],
    [0.982, T0 * 0.97],
    [0.992, T0 * 0.8],
    [0.998, T0 * 0.45],
    [1.0, 0],
    [1.0, -0.03],
  ];
  const spots = [...range(0, 0.88, 8).map((t) => [t, T0 * (0.35 + 0.65 * ease(0.1, 0.8, t))]), [0.93, T0], ...roll];
  const shell = (a, s, v) => {
    const i = clamp(Math.floor(s), 0, spots.length - 2),
      f = s - i,
      t = mix(spots[i][0], spots[i + 1][0], f),
      o = mix(spots[i][1], spots[i + 1][1], f),
      th = t * lip(a) * RAD;
    v.set(
      TOE[0] + sin(th) * cos(a) * (TOER[0] + o),
      TOE[1] + sin(th) * sin(a) * (TOER[1] + o),
      TOE[2] + cos(th) * (TOER[2] + o),
    );
    // The lip turns in and closes against the heel all around.
    const w = s - spots.length + 2;
    if (w > 0) {
      for (let k = 0; k < 4; k++)
        q.copy(k ? q : v).addScaledVector(slope(heel, k ? q : v), -(heel((k ? q : v).toArray()) + 0.03));
      v.lerp(q, w);
    }
    return v;
  };
  const cap = patch(
    range(0, TAU, 40).slice(0, -1),
    spots.map((_, i) => i),
    shell,
    { loop: true, inside: V(TOE[0], TOE[1], TOE[2] + 0.25), keep, e: 0.02 },
  );
  const boss = turned(
    [
      [0.098, -0.05],
      [0.092, 0.007, 0.01],
      [0.076, 0.008, 0.005],
      [0.071, -0.008],
      [0, -0.008],
    ],
    32,
  ).applyMatrix4(stand(PAD.at, PAD.up));
  // Sole: a rounded slab. A step at the top leaves a dark gap around the shoe; below, a rim around the tread.
  const SX = 0.458,
    SZ = 0.55,
    SQ = 2.45,
    oval = (a) => {
      const s = sin(a),
        c = cos(a);
      return [SX * sign(s) * pow(abs(s), 2 / SQ), 0.05 + SZ * sign(c) * pow(abs(c), 2 / SQ)];
    };
  const slab = (path, n) => {
    // Distances from the outline are true distances, so that lips are equally wide all around.
    const line = outline(path),
      pos = [],
      nor = [],
      tri = [];
    const ring = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU,
        k = 0.35 * sin(4 * a) * 0.25,
        b = a - k,
        p = oval(b),
        q = oval(b - 2e-3),
        r = oval(b + 2e-3),
        x = r[0] - q[0],
        y = r[1] - q[1],
        l = hypot(x, y);
      return [...p, -y / l, x / l];
    });
    for (const o of ring)
      if (o[2] * o[0] + o[3] * (o[1] - 0.05) < 0) {
        o[2] *= -1;
        o[3] *= -1;
      }
    line.forEach(([d, y, nx, ny, cut], j) => {
      for (const [x, z, ox, oz] of ring) {
        pos.push(x + ox * d, y, z + oz * d);
        nor.push(ox * nx, ny, oz * nx);
      }
      if (j && !cut)
        for (let i = 0; i < n; i++) {
          const k = (i + 1) % n,
            a = (j - 1) * n;
          tri.push(a + i, a + k, a + n + k, a + i, a + n + k, a + n + i);
        }
    });
    return solid(pos, nor, tri);
  };
  const side = slab(
    [
      [-0.075, 0.03],
      [-0.07, 0.0],
      [-0.018, 0.0, 0.03],
      [0.0, 0.05, 0.05],
      [0.0, 0.092],
      [-0.0095, 0.1005],
      [0.0, 0.109],
      [-0.002, 0.148, 0.022],
      [-0.04, 0.148, 0.01],
      [-0.046, 0.128],
      [-0.1, 0.128],
    ],
    42,
  );
  // Tread: four bars cut across a sunk panel.
  const zs = [],
    bars = [-0.32, -0.08, 0.16, 0.4];
  for (const b of bars) for (const d of [-1.5, -0.7, 0.7, 1.5]) zs.push(b + d * 0.016);
  const all = [-0.46, -0.41, ...zs, 0.5, 0.55].sort((a, b) => a - b);
  const tread = patch(
    [-1, -0.77, -0.68, 0, 0.68, 0.77, 1],
    all,
    (t, z, v) => {
      const w = SX * pow(max(0.02, 1 - pow(abs((z - 0.05) / (SZ - 0.03)), SQ)), 1 / SQ) - 0.045,
        near = min(...bars.map((b) => abs(z - b))) / 0.016;
      return v.set(t * max(w, 0.02), 0.012 + 0.022 * exp(-pow(near, 4)) * ease(0.77, 0.68, abs(t)), z);
    },
    { inside: V(0, 0.4, 0), e: 4e-3 },
  );
  return {
    vinyl: merge([seat(back), seat(cap), boss]),
    rubber: merge([side, tread]),
    chrome: screw(PAD.at.clone().addScaledVector(PAD.up, -0.008), PAD.up, 0.054, 0.35),
  };
}

// ---- ankle cuffs: the hands' cuff, smaller, on a pink ring
function makeAnkle() {
  const K = ANKLE.r / 0.338,
    m = stand(ANKLE.at, ANKLE.up).multiply(new T.Matrix4().makeTranslation(0, -ANKLE.high, 0)),
    { portal, ...g } = makeCuff(ANKLE.r, { screws: [1.15, 1.15 + PI], round: 36 });
  // A soft ring, half sunk into the shaft of the boot; and a floor under the light.
  g.enamel = turned(
    [
      [0.296, -0.108],
      [0.356, -0.108, 0.05],
      [0.356, -0.01, 0.05],
      [0.302, -0.01],
    ].map((c) => c.map((x) => x * K)),
    40,
  );
  g.hole = turned(
    [
      [0.216, portal.y - 0.075],
      [0, portal.y - 0.075],
    ],
    24,
  );
  for (const k in g) g[k].applyMatrix4(m);
  g.steel.attributes.axisdir.transformDirection(m);
  g.steel.deleteAttribute('tangent');
  return { g, portal, at: V(0, portal.y, 0).applyMatrix4(m) };
}

// ---- spring
// Two closed turns at the ends, ground flat where they meet their seats, and three open ones between.
function makeCoil() {
  const RINGS = 160,
    SIDES = 12,
    NEAR = 35, // rings that may touch a seat
    TURNS = 5,
    SHUT = 0.95,
    WIDE = 0.35,
    THICK = 0.045,
    LONG = REST.head + SEAT.head - REST.bowl - SEAT.bowl,
    RISE = 0.0905,
    row = SIDES + 1,
    count = (RINGS + 1) * row;
  const g = new T.BufferGeometry(),
    P = new Float32Array(count * 3),
    N = new Float32Array(count * 3),
    rest = new Float32Array(count * 3),
    along = new Float32Array(count * 2),
    tri = [];
  const A = new Float32Array(RINGS + 1),
    B = new Float32Array(RINGS + 1),
    C = new Float32Array(RINGS + 1),
    S = new Float32Array(RINGS + 1),
    KC = new Float32Array(row),
    KS = new Float32Array(row);
  // The first two and last two rings close the wire: a flat end with a small chamfer.
  const turnAt = (i) => (TURNS * clamp(i - 2, 0, RINGS - 4)) / (RINGS - 4),
    size = (i) => {
      const k = min(i, RINGS - i);
      return k === 0 ? 0 : k === 1 ? 0.86 : 1;
    };
  let sum = 0;
  const open = (t) => ease(SHUT - 0.35, SHUT + 0.35, t) * (1 - ease(TURNS - SHUT - 0.35, TURNS - SHUT + 0.35, t)),
    climb = [0];
  for (let i = 1; i <= RINGS; i++) {
    const a = turnAt(i - 1),
      b = turnAt(i);
    sum += open((a + b) / 2) * (b - a);
    climb.push(sum);
  }
  for (let i = 0; i <= RINGS; i++) {
    const t = turnAt(i),
      a = -0.35 + t * TAU;
    C[i] = -cos(a);
    S[i] = sin(a);
    B[i] = climb[i] / sum;
    // How much of the closed turns' own height is climbed: 0, then 1, then 2.
    A[i] = min(1, t / SHUT) + clamp((t - TURNS + SHUT) / SHUT);
    for (let k = 0; k <= SIDES; k++) {
      rest.set([(k / SIDES) * TAU * THICK, t * TAU * WIDE, 0], (i * row + k) * 3);
      along.set([i / RINGS, k / SIDES], (i * row + k) * 2);
    }
  }
  for (let k = 0; k <= SIDES; k++) {
    KC[k] = cos((k / SIDES) * TAU);
    KS[k] = sin((k / SIDES) * TAU);
  }
  for (let i = 0; i < RINGS; i++)
    for (let k = 0; k < SIDES; k++) {
      const a = i * row + k,
        b = a + row;
      tri.push(a, b, a + 1, a + 1, b, b + 1);
    }
  for (const [name, a, n] of [
    ['position', P, 3],
    ['normal', N, 3],
    ['rest', rest, 3],
    ['along', along, 2],
    ['edge', new Float32Array(count), 1],
  ])
    g.setAttribute(name, new T.BufferAttribute(a, n));
  g.setIndex(tri);
  g.boundingSphere = new T.Sphere();
  const [from, to, upA, upB, sideA, sideB, dir, axis, ex, ez, tg, u, w, h] = Array.from({ length: 14 }, () => V()),
    line = Array.from({ length: RINGS + 1 }, () => V()),
    axes = Array.from({ length: RINGS + 1 }, () => V());
  const flat = (n, seat, up) => {
    // Ground flat: nothing of the wire goes below its seat.
    const d = (P[n] - seat.x) * up.x + (P[n + 1] - seat.y) * up.y + (P[n + 2] - seat.z) * up.z;
    if (d >= 0) return;
    P[n] -= up.x * d;
    P[n + 1] -= up.y * d;
    P[n + 2] -= up.z * d;
    N[n] = -up.x;
    N[n + 1] = -up.y;
    N[n + 2] = -up.z;
  };
  // `body` and `head` are the nodes' matrices in the space the coil hangs in. `wide` and `thick` are factors, 1 at rest.
  function wind(body, head, wide = 1, thick = 1) {
    from.set(0, SEAT.bowl, 0).applyMatrix4(body);
    to.set(0, SEAT.head, 0).applyMatrix4(head);
    upA.set(0, 1, 0).transformDirection(body);
    upB.set(0, 1, 0).transformDirection(head);
    sideA.set(1, 0, 0).transformDirection(body);
    sideB.set(1, 0, 0).transformDirection(head);
    const len = max(1e-3, from.distanceTo(to)),
      pull = len / LONG,
      // Squashed, it bulges and its wire flattens a little, so that the turns nest. Pulled long, it gets slim.
      belly = pull < 1 ? 0.3 * (1 - pull) : -0.075 * min(1.5, pull - 1),
      r0 = WIDE * wide,
      r1 = THICK * thick * (pull < 1 ? max(0.72, 1 - 0.38 * (1 - pull)) : max(0.86, 1 - 0.06 * (pull - 1))),
      shut = min(RISE * thick, len * 0.17) / len;
    // How far the head is turned against the body: the spring takes that twist along its whole length.
    dir.copy(upA).add(upB).normalize();
    ex.copy(sideA).addScaledVector(dir, -sideA.dot(dir)).normalize();
    ez.crossVectors(ex, dir);
    const twist = atan2(-sideB.dot(ez), sideB.dot(ex));
    for (let i = 0; i <= RINGS; i++) {
      const t = shut * A[i] + (1 - 2 * shut) * B[i],
        q = 1 - t,
        r = r0 * (1 + belly * sin(PI * t));
      // The middle line leaves and enters straight along both collars. `axis` is its direction.
      line[i]
        .set(0, 0, 0)
        .addScaledVector(from, (1 + 2 * t) * q * q)
        .addScaledVector(to, t * t * (3 - 2 * t))
        .addScaledVector(upA, t * q * q * len)
        .addScaledVector(upB, -t * t * q * len);
      axis
        .copy(to)
        .sub(from)
        .multiplyScalar((6 * t * q) / len)
        .addScaledVector(upA, q * (1 - 3 * t))
        .addScaledVector(upB, t * (3 * t - 2));
      const k = 4 * t * q * 0.75;
      axis
        .normalize()
        .multiplyScalar(k)
        .addScaledVector(upA, q * (1 - k))
        .addScaledVector(upB, t * (1 - k))
        .normalize();
      axes[i].copy(axis);
      const s = twist * t,
        c = cos(s),
        z = sin(s),
        x = C[i] * c + S[i] * z,
        y = S[i] * c - C[i] * z;
      ex.copy(sideA).addScaledVector(axis, -sideA.dot(axis)).normalize();
      ez.crossVectors(ex, axis);
      line[i].addScaledVector(ex, x * r).addScaledVector(ez, y * r);
    }
    for (let i = 0; i <= RINGS; i++) {
      tg.copy(line[clamp(i + 1, 3, RINGS - 2)])
        .sub(line[clamp(i - 1, 2, RINGS - 3)])
        .normalize();
      ex.crossVectors(tg, axes[i]).normalize();
      ez.crossVectors(ex, tg);
      const r = r1 * size(i),
        end = i < 2 ? -1 : i > RINGS - 2 ? 1 : 0,
        c = line[i];
      for (let k = 0; k <= SIDES; k++) {
        const n = (i * row + k) * 3,
          a = KC[k],
          b = KS[k],
          x = ex.x * a + ez.x * b,
          y = ex.y * a + ez.y * b,
          z = ex.z * a + ez.z * b;
        P[n] = c.x + x * r;
        P[n + 1] = c.y + y * r;
        P[n + 2] = c.z + z * r;
        if (end) {
          N[n] = tg.x * end;
          N[n + 1] = tg.y * end;
          N[n + 2] = tg.z * end;
        } else {
          N[n] = x;
          N[n + 1] = y;
          N[n + 2] = z;
        }
        if (i < NEAR) flat(n, from, upA);
        else if (i > RINGS - NEAR) {
          u.copy(upB).negate();
          flat(n, to, u);
        }
      }
    }
    for (const c of copies) {
      const p = c.position.array,
        q = c.normal.array;
      for (let i = 0, j = 0; i < c.from.length; i++) {
        const k = c.from[i] * 3;
        for (let m = 0; m < 3; m++, j++) {
          p[j] = P[k + m];
          q[j] = N[k + m];
        }
      }
      c.position.needsUpdate = c.normal.needsUpdate = true;
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    g.boundingSphere.center.copy(from).add(to).multiplyScalar(0.5);
    g.boundingSphere.radius = len + 0.6;
  }
  const copies = [];
  wind(new T.Matrix4().makeTranslation(0, REST.bowl, 0), new T.Matrix4().makeTranslation(0, REST.head, 0));
  // Which way the wire was drawn, for the brushed light.
  const drawn = new Float32Array(count * 3);
  for (let i = 0; i <= RINGS; i++) {
    tg.copy(line[clamp(i + 1, 3, RINGS - 2)])
      .sub(line[clamp(i - 1, 2, RINGS - 3)])
      .normalize();
    for (let k = 0; k < row; k++) tg.toArray(drawn, (i * row + k) * 3);
  }
  g.setAttribute('axisdir', new T.BufferAttribute(drawn, 3));
  // Laying his skin out flat cuts the wire into other points. A copy of the resting coil handed in here is moved along from then on.
  const key = (p, n, i) =>
    [0, 1, 2].map((k) => Math.round(p.array[i * 3 + k] * 1e4) + ',' + Math.round(n.array[i * 3 + k] * 1e2)).join();
  const home = new Map();
  for (let i = 0; i < count; i++) home.set(key(g.attributes.position, g.attributes.normal, i), i);
  function adopt(copy) {
    const { position, normal } = copy.attributes,
      from = new Uint16Array(position.count);
    for (let i = 0; i < from.length; i++) {
      const k = home.get(key(position, normal, i));
      if (k === undefined) throw new Error('adopt() needs the coil as makeBody() left it');
      from[i] = k;
    }
    copy.boundingSphere = g.boundingSphere;
    copies.push({ position, normal, from });
  }
  return { g, wind, adopt };
}

export function makeBody() {
  const { g: coil, wind, adopt } = makeCoil(),
    bowl = makeBowl(),
    left = makeBoot(),
    parts = [];
  const add = (node, kind, name, geometry, side, lo = 6, hi = 40) =>
    parts.push({ node, ...(side && { side }), kind, name, geometry: finish(geometry, lo, hi) });

  function finish(g, lo, hi) {
    if (lo === null)
      return g.setAttribute('edge', new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(-1), 1));
    const { edge, pit } = edges(g, lo, hi).attributes;
    if (pit) {
      for (let i = 0; i < pit.count; i++) if (pit.getX(i)) edge.setX(i, -1);
      g.deleteAttribute('pit');
    }
    return g;
  }
  // Head: the shell, the ear shields, and a neck ring that holds the spring's upper collar.
  const neck = turned(
    [
      [0.435, -0.76],
      [0.449, -0.848],
      [0.484, -0.843, 0.022],
      [0.489, -0.8, 0.03],
      [0.58, -0.72],
    ],
    44,
  );
  add('head', 'vinyl', 'skull', merge([makeSkull(), makeEar(1), makeEar(-1), neck]), 0, 5, 45);
  parts.at(-1).covered = covered;
  const ring = (y, s) => {
    const l = [
      [0.451, y - s * 0.09],
      [0.452, y + s * 0.008],
      [0.442, y + s * 0.014],
      [0.442, y + s * 0.02],
      [0.453, y + s * 0.026, 0.005],
      [0.453, y + s * 0.07, 0.012],
      [0.421, y + s * 0.07, 0.01],
      [0.406, y + s * 0.05],
      [0.404, y, 0.012],
      [0.25, y],
      [0.246, y - s * 0.05],
    ];
    return s > 0 ? l : l.reverse();
  };
  add('head', 'steel', 'neck collar', spun(turned(ring(SEAT.head, -1), 40)), 0, 8, 90);
  const square = (lon, lat) => {
      const p = onHead(lon, lat);
      return V(p.x / E[0] ** 2, p.y / E[1] ** 2, p.z / E[2] ** 2);
    },
    ear = screw(onHead(EAR.lon, EAR.lat, 0.046), square(EAR.lon, EAR.lat), 0.086, 0.2);
  add(
    'head',
    'chrome',
    'head bolts',
    merge([
      // Crown: pins both brow halves and both back shells in the one point where the seams meet, its cross along them.
      screw(V(0, E[1] + 0.024, 0), UP, 0.092),
      ear,
      mirrored(ear),
    ]),
    0,
    12,
    90,
  );
  add(
    'head',
    'dark',
    'neck hole',
    turned(
      [
        [0.25, -0.85],
        [0, -0.85],
      ].reverse(),
      24,
    ),
    0,
    null,
  );

  // Bowl, its black lid, and the collar the spring stands in.
  add('body', 'enamel', 'bowl', bowl.enamel, 0, 5, 45);
  add('body', 'band', 'band', bowl.band, 0, 5, 45);
  add(
    'body',
    'vinyl',
    'lid',
    merge([
      turned(
        [
          [0.5, -0.075],
          [0.54, -0.062],
          [0.551, -0.054, 0.008],
          [0.55, 0.014, 0.018],
          [0.474, 0.02, 0.008],
          [0.464, 0.002],
          [0.44, 0.002],
        ],
        52,
      ),
      turned(
        [
          [0.215, -0.06],
          [0.2, 0.05, 0.045],
          [0, 0.075],
        ],
        20,
      ),
    ]),
    0,
    8,
    60,
  );
  add('body', 'steel', 'bowl collar', spun(turned(ring(SEAT.bowl, 1), 40)), 0, 8, 90);
  add(
    'body',
    'dark',
    'bowl hole',
    turned(
      [
        [0.25, -0.05],
        [0, -0.05],
      ],
      24,
    ),
    0,
    null,
  );
  // Underneath, the emitter that rides on the force of the ankles: a steel ring let into the bowl, open to the floor.
  add(
    'body',
    'steel',
    'emitter',
    spun(
      turned(
        [
          [0.118, -0.44],
          [0.118, -0.496],
          [0.131, -0.513, 0.006],
          [0.168, -0.511, 0.012],
          [0.19, -0.47],
        ],
        36,
      ),
    ),
    0,
    30,
    120,
  );
  const jet = makePortal(0.119, { seed: 0.5, wall: 0.22, rise: 0.9 });
  jet.position.y = -0.485;
  jet.rotation.x = PI;
  parts.push({ node: 'body', name: 'portal', mesh: jet });
  const [bp, bu] = onBowl(180, LOW);
  bp.addScaledVector(bu, 0.006);
  // Back: closes the seam between the two halves of the bowl. Front: they end the two hip seams.
  add('body', 'chrome', 'bowl bolt', screw(bp, bu, 0.074, 0.12), 0, 12, 90);
  add(
    'body',
    'chrome',
    'hip screws',
    merge(
      [-1, 1].map((d) => {
        const [p, u] = onBowl(d * HIP, LOW);
        return screw(p.addScaledVector(u, -0.004), u, 0.056, 0.5 * d);
      }),
    ),
    0,
    12,
    90,
  );

  for (const side of [-1, 1])
    for (const [kind, name, lo, hi] of [
      ['vinyl', 'boot', 5, 45],
      ['rubber', 'sole', 8, 50],
      ['chrome', 'boot bolt', 12, 90],
    ]) {
      add('boot', kind, name, side > 0 ? left[kind].clone() : mirrored(left[kind]), side, lo, hi);
      if (name === 'boot') parts.at(-1).covered = inBoot(side);
    }
  const ankle = makeAnkle();
  for (const side of [-1, 1]) {
    for (const [key, kind, name] of [
      ['steel', 'steel', 'ankle cuff'],
      ['chrome', 'chrome', 'ankle screws'],
      ['dark', 'dark', 'ankle slots'],
      ['enamel', 'enamel', 'ankle ring'],
      ['hole', 'dark', 'ankle hole'],
    ]) {
      const g = side > 0 ? ankle.g[key].clone() : mirrored(ankle.g[key]);
      if (key === 'enamel') finish(g, 14, 30);
      else if (key === 'hole') finish(g, null);
      parts.push({ node: 'boot', side, kind, name, geometry: g });
    }
    const mesh = makePortal(ankle.portal.r, { ...ankle.portal, turn: side, seed: side > 0 ? 0.31 : 0.67, rise: 0.9 }),
      up = ANKLE.up.clone();
    up.x *= side;
    mesh.position.copy(ankle.at);
    mesh.position.x *= side;
    mesh.quaternion.setFromUnitVectors(UP, up);
    parts.push({ node: 'boot', side, name: 'portal', mesh });
  }
  parts.push({ node: 'coil', kind: 'wire', name: 'coil', geometry: coil });
  return { parts, wind, adopt, coil };
}
