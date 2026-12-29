// One primitive for everything you can stand on, bump into or hang from: a
// convex outline extruded downward from a flat top. Islands, bridges, lifts,
// presses and a fallen Timber are all the same shape.
const { hypot, max, min, abs, sin, cos, PI } = Math;

// Outlines run clockwise seen from above (north is -z), relative to x and z.
export const rect = (w, d, cut = 0) => {
  const u = w / 2;
  const v = d / 2;
  if (!cut) return [[-u, -v], [u, -v], [u, v], [-u, v]];
  const c = min(cut, u * 0.9, v * 0.9);
  return [[-u + c, -v], [u - c, -v], [u, -v + c], [u, v - c], [u - c, v], [-u + c, v], [-u, v - c], [-u, -v + c]];
};

export const disc = (r, n = 18, rz = r) => Array.from({ length: n }, (_, i) => {
  const a = (i + 0.5) * 2 * PI / n;
  return [r * sin(a), -rz * cos(a)];
});

export const turned = (poly, yaw) => {
  const s = sin(yaw);
  const c = cos(yaw);
  return poly.map(([x, z]) => [x * c + z * s, z * c - x * s]);
};

// Every field anybody ever sets. The loops at the bottom run past all solids
// many times a tick, and that is quick only as long as they all look the same.
//   swap    on which beat it is there     slick   nothing for the hands
//   path    where it goes, `period` seconds for one way, `wake` once he is on it
// Each is written down on its own: copied over in one go they would make
// every solid a hash table, and each question to it would take ten times as long.
export class Solid {
  id = '';
  skin = 'lawn';
  x = 0;
  z = 0;
  top = 0;
  depth = 1.5;
  gx = 0;
  gz = 0;
  on = true;
  vx = 0;
  vy = 0;
  vz = 0;
  round = false;
  seed = 1;
  poly = null;
  slick = undefined;
  held = undefined;
  act = undefined;
  role = undefined;
  part = undefined;
  prop = undefined;
  swap = undefined;
  path = undefined;
  period = undefined;
  offset = undefined;
  move = undefined;
  wake = undefined;
  ride = undefined;
  idle = undefined;
  foe = undefined;
  drawer = undefined;
  cut = undefined;
  nx = null;
  nz = null;
  len = null;
  reach = 0;

  constructor(o) {
    Object.assign(this, o);
    this.shape(this.poly);
  }

  shape(poly) {
    this.poly = poly;
    this.nx = [];
    this.nz = [];
    this.len = [];
    this.reach = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const l = hypot(dx, dz) || 1;
      this.nx.push(dz / l);
      this.nz.push(-dx / l);
      this.len.push(l);
      this.reach = max(this.reach, hypot(a[0], a[1]));
    }
  }

  topAt(x, z) {
    return this.top + this.gx * (x - this.x) + this.gz * (z - this.z);
  }

  // Signed distance to the outline, negative inside. `out` gets the outward
  // normal at the nearest point of the rim.
  probe(x, z, out) {
    const px = x - this.x;
    const pz = z - this.z;
    const { poly, nx, nz, len } = this;
    let best = -Infinity;
    let edge = 0;
    for (let i = 0; i < poly.length; i++) {
      const d = (px - poly[i][0]) * nx[i] + (pz - poly[i][1]) * nz[i];
      if (d > best) { best = d; edge = i; }
    }
    if (best <= 0) {
      if (out) { out.nx = nx[edge]; out.nz = nz[edge]; out.d = best; }
      return best;
    }
    let near = Infinity;
    let limit = Infinity;
    let ox = 0;
    let oz = 0;
    for (let i = 0; i < poly.length; i++) {
      const ax = poly[i][0];
      const az = poly[i][1];
      const tx = -nz[i];
      const tz = nx[i];
      const u = max(0, min(len[i], (px - ax) * tx + (pz - az) * tz));
      const dx = px - ax - tx * u;
      const dz = pz - az - tz * u;
      // Squares are cheap. Only what beats the best so far is measured exactly.
      if (dx * dx + dz * dz > limit) continue;
      const d = hypot(dx, dz);
      if (d >= near) continue;
      near = d;
      limit = d * d * (1 + 1e-9);
      ox = dx;
      oz = dz;
    }
    if (out) {
      out.d = near;
      out.nx = near > 1e-6 ? ox / near : nx[edge];
      out.nz = near > 1e-6 ? oz / near : nz[edge];
    }
    return near;
  }
}

const touch = { d: 0, nx: 0, nz: 0 };

// The highest surface at or below `y + up` that a foot of radius `foot` can
// rest on. Fills and returns `out`, or null over the drop.
export function floorAt(solids, x, z, y, foot = 0, up = 0.05, out = {}, skip = null) {
  let best = -Infinity;
  let found = null;
  for (const s of solids) {
    if (!s.on || s === skip) continue;
    const dx = x - s.x;
    const dz = z - s.z;
    const far = s.reach + foot;
    if (dx * dx + dz * dz > far * far) continue;
    const top = s.topAt(x, z);
    if (top > y + up || top <= best) continue;
    if (s.probe(x, z) >= foot) continue;
    best = top;
    found = s;
  }
  if (!found) return null;
  out.y = best;
  out.solid = found;
  return out;
}

// Push a standing cylinder out of every wall it overlaps. Returns the number
// of contacts. The last wall is left on `out` for the ledge check.
export function pushOut(solids, b, r, h, step, out) {
  let hits = 0;
  for (const s of solids) {
    if (!s.on) continue;
    const dx = b.x - s.x;
    const dz = b.z - s.z;
    const far = s.reach + r;
    if (dx * dx + dz * dz > far * far) continue;
    const top = s.topAt(b.x, b.z);
    if (top <= b.y + step || top - s.depth >= b.y + h) continue;
    const d = s.probe(b.x, b.z, touch);
    if (d >= r) continue;
    // Deep inside means something moved into us. Leave by the nearest side.
    b.x += touch.nx * (r - d);
    b.z += touch.nz * (r - d);
    const into = (b.vx - s.vx) * touch.nx + (b.vz - s.vz) * touch.nz;
    if (into < 0) {
      b.vx -= touch.nx * into;
      b.vz -= touch.nz * into;
    }
    hits++;
    if (out) {
      out.solid = s;
      out.nx = touch.nx;
      out.nz = touch.nz;
      out.top = top;
    }
  }
  return hits;
}

// Lowest underside directly above a head, for ceilings and presses.
export function ceilingAt(solids, x, z, y, r) {
  let best = Infinity;
  for (const s of solids) {
    if (!s.on) continue;
    const under = s.topAt(x, z) - s.depth;
    if (under < y || under >= best) continue;
    const dx = x - s.x;
    const dz = z - s.z;
    const far = s.reach + r;
    if (dx * dx + dz * dz > far * far) continue;
    if (s.probe(x, z) < r) best = under;
  }
  return best;
}

// The solid a point is inside of, if any.
export function wallAt(solids, x, y, z) {
  for (const s of solids) {
    if (!s.on || abs(x - s.x) > s.reach || abs(z - s.z) > s.reach) continue;
    if (s.top > y + 0.15 && s.top - s.depth < y && s.probe(x, z) < 0) return s;
  }
  return null;
}
