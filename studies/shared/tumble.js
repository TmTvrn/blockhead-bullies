// The hard bodies of burst.js: how a loose piece flies, knocks on the floor with its corners, rolls, comes to rest and shrinks away.
//   const { advance, apart, fade } = makeTumble({ floor, gravity, bounce, grip, land })      as in makeBurst
//     advance(b, h)   one step of h seconds for a piece that flies       apart(pieces, h)   those that have landed shove each other aside       fade(b, h)   one that rests until b.stay is over
//   cornersOf(geometry), farthest(n, at)      the corners a piece can stand on
import * as T from 'three';
const { sin, cos, max, min, abs, sqrt, PI } = Math,
  DEEP = 0.45, // metres under the floor: deeper than that it came from the side of a step
  LONG = 6, // seconds after the first knock, then it lies still whatever it does
  ROUNDS = 6, // one push at a corner changes how all of it moves; a few rounds and they agree
  V = (x, y, z) => new T.Vector3(x, y, z);
// The corners he can stand on: the farthest point of a mesh in each of these directions.
const WAYS = [];
for (let x = -1; x < 2; x++)
  for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) WAYS.push(V(x, y, z).normalize());
for (let i = 0; i < 16; i++)
  if (i % 2) {
    const a = (i / 16) * 2 * PI,
      c = cos(a),
      s = sin(a);
    WAYS.push(V(0, c, s), V(c, 0, s), V(c, s, 0));
  }
// n points, at(i, v) reads one; the list of the farthest
export const farthest = (n, at) => {
  const best = new Float32Array(WAYS.length).fill(-Infinity),
    who = new Int32Array(WAYS.length).fill(-1),
    v = V(),
    out = [];
  for (let i = 0; i < n; i++) {
    at(i, v);
    for (let k = 0; k < WAYS.length; k++) {
      const w = WAYS[k],
        d = v.x * w.x + v.y * w.y + v.z * w.z;
      if (d > best[k]) {
        best[k] = d;
        who[k] = i;
      }
    }
  }
  for (const i of new Set(who)) if (i >= 0) out.push(at(i, V()));
  return out;
};
const known = new WeakMap();
// The corners of a geometry, found once as long as it does not change
export const cornersOf = (g) => {
  const p = g.attributes.position;
  let c = known.get(g);
  if (!c || c.version !== p.version)
    known.set(g, (c = { version: p.version, list: farthest(p.count, (i, v) => v.fromBufferAttribute(p, i)) }));
  return c.list;
};
function spin(q, w, h) {
  const x = w.x * h * 0.5,
    y = w.y * h * 0.5,
    z = w.z * h * 0.5,
    a = q.x,
    c = q.y,
    d = q.z,
    e = q.w;
  q.set(
    a + x * e + y * d - z * c,
    c + y * e + z * a - x * d,
    d + z * e + x * c - y * a,
    e - x * a - y * c - z * d,
  ).normalize();
}
// Turning matrix `turn` (rows), and how easily it turns about each axis of the world: `ease` = xx, xy, xz, yy, yz, zz.
const turn = new Float64Array(9),
  ease = new Float64Array(6);
function readTurn({ q, ix, iy, iz }) {
  const { x, y, z, w: e } = q,
    a = 1 - 2 * (y * y + z * z),
    b1 = 2 * (x * y - z * e),
    c1 = 2 * (x * z + y * e),
    a2 = 2 * (x * y + z * e),
    b2 = 1 - 2 * (x * x + z * z),
    c2 = 2 * (y * z - x * e),
    a3 = 2 * (x * z - y * e),
    b3 = 2 * (y * z + x * e),
    c3 = 1 - 2 * (x * x + y * y);
  turn[0] = a;
  turn[1] = b1;
  turn[2] = c1;
  turn[3] = a2;
  turn[4] = b2;
  turn[5] = c2;
  turn[6] = a3;
  turn[7] = b3;
  turn[8] = c3;
  ease[0] = a * a * ix + b1 * b1 * iy + c1 * c1 * iz;
  ease[1] = a * a2 * ix + b1 * b2 * iy + c1 * c2 * iz;
  ease[2] = a * a3 * ix + b1 * b3 * iy + c1 * c3 * iz;
  ease[3] = a2 * a2 * ix + b2 * b2 * iy + c2 * c2 * iz;
  ease[4] = a2 * a3 * ix + b2 * b3 * iy + c2 * c3 * iz;
  ease[5] = a3 * a3 * ix + b3 * b3 * iy + c3 * c3 * iz;
}
const armX = (X, Y, Z) => turn[0] * X + turn[1] * Y + turn[2] * Z,
  armY = (X, Y, Z) => turn[3] * X + turn[4] * Y + turn[5] * Z,
  armZ = (X, Y, Z) => turn[6] * X + turn[7] * Y + turn[8] * Z;

function lie(b, low) {
  b.state = 'rest';
  b.age = 0;
  b.rest = b.p.y;
  b.under = b.p.y + low;
  b.v.set(0, 0, 0);
  b.w.set(0, 0, 0);
}
// The corners that touch, 9 numbers each: arm (3), depth, wanted speed, pushes so far: up, x, z
const HIT = new Float64Array(WAYS.length * 9),
  touch = { n: 0, deep: 0, knock: 0 };
// Pushes every corner that touches until none goes further down, with as much grip on the floor as it is pressed.
function push({ v, w }, n, grip) {
  const [xx, xy, xz, yy, yz, zz] = ease;
  for (let round = 0; round < ROUNDS; round++)
    for (let i = 0; i < n; i += 9) {
      const rx = HIT[i],
        ry = HIT[i + 1],
        rz = HIT[i + 2];
      for (let k = 0; k < 3; k++) {
        // up, then the two ways along the floor
        const nx = k === 1 ? 1 : 0,
          ny = k === 0 ? 1 : 0,
          nz = k === 2 ? 1 : 0,
          tx = ry * nz - rz * ny,
          ty = rz * nx - rx * nz,
          tz = rx * ny - ry * nx,
          ax = xx * tx + xy * ty + xz * tz,
          ay = xy * tx + yy * ty + yz * tz,
          az = xz * tx + yz * ty + zz * tz;
        const now =
            (v.x + w.y * rz - w.z * ry) * nx + (v.y + w.z * rx - w.x * rz) * ny + (v.z + w.x * ry - w.y * rx) * nz,
          gives = 1 / (1 + tx * ax + ty * ay + tz * az),
          was = HIT[i + 5 + k],
          limit = grip * HIT[i + 5];
        let j = was + ((k ? 0 : HIT[i + 4]) - now) * gives;
        j = k ? max(-limit, min(limit, j)) : max(0, j);
        HIT[i + 5 + k] = j;
        j -= was;
        v.x += nx * j;
        v.y += ny * j;
        v.z += nz * j;
        w.x += ax * j;
        w.y += ay * j;
        w.z += az * j;
      }
    }
}

export function makeTumble({ floor, gravity, bounce, grip, land }) {
  const flat = typeof floor === 'number',
    ground = flat ? () => floor : floor;
  // Which corners are in the floor now, into HIT and `touch`
  function feel(b) {
    const { p, v, w } = b;
    let n = 0,
      deep = 0,
      knock = 0;
    for (let i = 0; i < b.n * 3; i += 3) {
      const X = b.c[i],
        Y = b.c[i + 1],
        Z = b.c[i + 2],
        ry = armY(X, Y, Z);
      if (ry > 0 && !flat) continue;
      const rx = armX(X, Y, Z),
        rz = armZ(X, Y, Z),
        d = ground(p.x + rx, p.z + rz) - p.y - ry;
      if (!(d > 0) || d > DEEP) continue;
      const fall = v.y + w.z * rx - w.x * rz;
      HIT[n] = rx;
      HIT[n + 1] = ry;
      HIT[n + 2] = rz;
      HIT[n + 4] = fall < -0.9 ? -bounce * fall : 0;
      HIT[n + 5] = HIT[n + 6] = HIT[n + 7] = 0;
      n += 9;
      deep = max(deep, d);
      knock = max(knock, -fall);
    }
    Object.assign(touch, { n, deep, knock });
  }
  // In the air, or a hop too small to see: that does not wake it up, and after LONG seconds on the floor it does not matter at all.
  function hover(b, h) {
    const { p, v } = b;
    b.calm = v.y < -1 ? 0 : max(0, b.calm - h);
    if (!b.touched || b.age < LONG) return;
    let gap = Infinity,
      low = 0;
    for (let i = 0; i < b.n * 3; i += 3) {
      const X = b.c[i],
        Y = b.c[i + 1],
        Z = b.c[i + 2],
        ry = armY(X, Y, Z);
      low = min(low, ry);
      gap = min(
        gap,
        p.y + ry - ground(p.x + turn[0] * X + turn[1] * Y + turn[2] * Z, p.z + turn[6] * X + turn[7] * Y + turn[8] * Z),
      );
    }
    // Deeper: it slipped under the ground and falls out of sight.
    if (gap > -DEEP && gap < 0.1) {
      p.y -= max(0, gap);
      lie(b, low);
    }
  }
  // It tires, so that nothing rolls down a hill for ever, and after a calm moment it lies.
  function tire(b, h) {
    const { v, w } = b,
      slow = 1 - (1.8 + 4 * max(0, b.age - 2.5)) * h;
    w.multiplyScalar(slow);
    v.x *= slow;
    v.z *= slow;
    if (touch.knock > 1.1 && b.quiet <= 0) {
      b.quiet = 0.09;
      land?.(b.name, b.p.x, b.p.y - b.girth, b.p.z, touch.knock);
    }
    const stir = v.x * v.x + v.z * v.z + (v.y * v.y + (w.x * w.x + w.y * w.y + w.z * w.z) * b.size * b.size) * 0.5;
    b.calm = stir < 0.012 || b.age > LONG ? b.calm + h : 0;
    if (b.calm <= 0.3) return;
    let low = 0,
      wide = 0;
    for (let i = 0; i < touch.n; i += 9) {
      low = min(low, HIT[i + 1]);
      wide = max(wide, sqrt(HIT[i] ** 2 + HIT[i + 2] ** 2));
    }
    b.girth = max(b.girth, 0.85 * wide);
    lie(b, low);
  }
  function advance(b, h) {
    const { p, q, v, w } = b;
    b.age += h;
    b.quiet -= h;
    v.y -= gravity * h;
    p.addScaledVector(v, h);
    spin(q, w, h);
    if (p.y < b.from - 40 || b.age > 20) {
      b.state = 'gone';
      b.g.visible = false;
      return;
    }
    if (flat && p.y - b.reach > floor) return;
    readTurn(b);
    feel(b);
    if (!touch.n) {
      hover(b, h);
      return;
    }
    if (!b.touched) {
      b.touched = true;
      b.age = 0;
    }
    push(b, touch.n, grip);
    p.y += max(0, touch.deep - 0.003) * 0.3;
    tire(b, h);
  }
  // Parts that have landed do not lie in each other: they shove each other aside along the floor.
  function apart(pieces, h) {
    for (let i = 0; i < pieces.length; i++) {
      const a = pieces[i];
      if (!a.touched || a.state === 'gone') continue;
      for (let j = i + 1; j < pieces.length; j++) {
        const b = pieces[j];
        if (!b.touched || b.state === 'gone' || (a.state !== 'fly' && b.state !== 'fly')) continue;
        let x = b.p.x - a.p.x,
          z = b.p.z - a.p.z;
        const near = (a.girth + b.girth) * 0.95,
          d = sqrt(x * x + z * z);
        if (d >= near || abs(a.p.y - b.p.y) > near) continue;
        if (d > 1e-4) {
          x /= d;
          z /= d;
        } else {
          x = cos(i * 7 + j);
          z = sin(i * 7 + j);
        }
        const push = (near - d) * 60 * h,
          k = a.size / (a.size + b.size);
        if (a.state === 'fly') {
          a.v.x -= x * push * (1 - k);
          a.v.z -= z * push * (1 - k);
        }
        if (b.state === 'fly') {
          b.v.x += x * push * k;
          b.v.z += z * push * k;
        }
      }
    }
  }
  // It shrinks onto the floor it lies on, not into its middle.
  function fade(b, h) {
    b.age += h;
    if (b.age < b.stay) return;
    const u = min(1, (b.age - b.stay) / 0.32),
      s = max(1e-3, (1 + 0.5 * u) * (1 - u) ** 1.2);
    b.g.scale.setScalar(s);
    b.p.y = b.under + (b.rest - b.under) * s;
    if (u >= 1) {
      b.state = 'gone';
      b.g.visible = false;
    }
  }
  return { advance, apart, fade };
}
