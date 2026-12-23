// Where on the course there is room for something big. Everything the bullies
// hang, prop or dig in asks here first, so no crane ever stands in Pip's way
// and nothing crosses the picture between him and the lens.
import { outline } from './decks.js';
import { lieOfLand } from './land/lie.js';

const { hypot, max, min, sin, cos, atan2, abs, PI } = Math;

const wrap = (a) => atan2(sin(a), cos(a));

export function makeSite(course) {
  // The floor of the valley. Walks the whole way, so only while building.
  const floorY = lieOfLand(course);
  const solids = course.solids.filter((s) => s.skin !== 'none').map((s) => {
    const p = outline(s.poly);
    // Something that moves takes up its whole way.
    const spots = s.path ? s.path : [{ x: s.x, z: s.z, top: s.top }];
    const xs = spots.map((q) => q.x);
    const zs = spots.map((q) => q.z);
    const ys = spots.map((q) => q.top);
    return {
      s, p, reach: max(...p.map((q) => hypot(...q))),
      x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), low: min(...ys) - (s.depth || 1), high: max(...ys),
    };
  });
  const lines = [];
  const line = (pts, room) => {
    for (let i = 1; i < pts.length; i++) lines.push([pts[i - 1], pts[i], room]);
  };
  line(course.route, 1);
  for (const t of course.things || []) {
    if (t.points) line(t.points, 0.8);
    else if (t.path) line(t.path, 0.8);
    else if (t.kind === 'hook') line([{ x: t.x - 6, y: t.y - 2, z: t.z }, { x: t.x + 6, y: t.y - 2, z: t.z }], 0.8);
  }
  for (const g of course.gates) if (g.to) {
    // The bow of a sling shot, near enough.
    const up = g.arc ?? 9;
    line(Array.from({ length: 9 }, (_, i) => {
      const u = i / 8;
      return { x: g.x + (g.to.x - g.x) * u, y: g.y + (g.to.y - g.y) * u + up * 4 * u * (1 - u), z: g.z + (g.to.z - g.z) * u };
    }), 1);
  }

  // Where the lens travels: behind him and above him, all the way.
  const eyes = [];
  course.route.forEach((b, i) => {
    const a = course.route[max(0, i - 1)];
    const n = max(1, Math.ceil(hypot(b.x - a.x, b.y - a.y, b.z - a.z) / 2));
    for (let j = 1; j <= n; j++) {
      const u = j / n;
      const yaw = (a.yaw || 0) + wrap((b.yaw || 0) - (a.yaw || 0)) * u;
      const pitch = a.pitch + (b.pitch - a.pitch) * u;
      const d = a.dist + (b.dist - a.dist) * u;
      const x = a.x + (b.x - a.x) * u;
      const y = a.y + (b.y - a.y) * u + 1;
      const z = a.z + (b.z - a.z) * u;
      // From the glass three quarters of the way down to him.
      for (const k of [1, 0.75, 0.5, 0.25]) eyes.push([x + k * d * cos(pitch) * sin(yaw), y + k * d * sin(pitch), z + k * d * cos(pitch) * cos(yaw)]);
    }
  });

  // Metres from a place to the outline of a solid, negative inside.
  const gap = (o, x, z) => {
    const cx = max(o.x0, min(o.x1, x));
    const cz = max(o.z0, min(o.z1, z));
    const dx = x - cx;
    const dz = z - cz;
    if (hypot(dx, dz) > o.reach + 14) return hypot(dx, dz) - o.reach;
    let best = -Infinity;
    o.p.forEach((a, i) => {
      const b = o.p[(i + 1) % o.p.length];
      const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      best = max(best, ((dx - a[0]) * (b[1] - a[1]) - (dz - a[1]) * (b[0] - a[0])) / l);
    });
    return best;
  };

  // How close the way comes to a place, counting only what passes between two
  // heights.
  const passes = (x, z, low, high) => {
    let best = Infinity;
    for (const [a, b, room] of lines) {
      const ex = b.x - a.x;
      const ez = b.z - a.z;
      const u = max(0, min(1, ((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez || 1)));
      const y = a.y + (b.y - a.y) * u;
      if (y > high || y + 3 < low) continue;
      best = min(best, (hypot(x - a.x - ex * u, z - a.z - ez * u)) / room);
    }
    return best;
  };

  const site = {
    solids,
    floorY,
    gap,
    // Room around an upright pole.
    room(x, z, low, high, skip) {
      let best = passes(x, z, low, high);
      for (const o of solids) {
        if (o.s === skip || o.low > high || o.high < low) continue;
        best = min(best, gap(o, x, z));
        if (best < 0) return best;
      }
      return best;
    },
    // Which way the lens sits from here. Nothing may hang on that side.
    lens(x, y, z) {
      if (course.roam) return course.roam.yaw || 0;
      let best = Infinity;
      let yaw = 0;
      for (const p of course.route) {
        const d = hypot(p.x - x, p.z - z, (p.y - y) * 2);
        if (d < best) {
          best = d;
          yaw = p.yaw || 0;
        }
      }
      return yaw;
    },
    // The top of what is under a place, or the floor of the valley.
    under(x, y, z) {
      let best = floorY(x, z);
      for (const o of solids) if (!o.s.path && o.s.swap === undefined && o.high < y && o.high > best && gap(o, x, z) < 0) best = o.high;
      return best;
    },
    // How close a straight piece of anything comes to the line of sight.
    glass(A, B) {
      const e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      const l = e[0] ** 2 + e[1] ** 2 + e[2] ** 2 || 1;
      let best = Infinity;
      for (const q of eyes) {
        const u = max(0, min(1, ((q[0] - A[0]) * e[0] + (q[1] - A[1]) * e[1] + (q[2] - A[2]) * e[2]) / l));
        best = min(best, hypot(q[0] - A[0] - e[0] * u, q[1] - A[1] - e[1] * u, q[2] - A[2] - e[2] * u));
      }
      return best;
    },
    // Free air above a solid, up to `most`.
    above(s, most) {
      let best = most;
      for (const o of solids) {
        if (o.s === s || o.low < s.top + 1 || o.low > s.top + most) continue;
        if (gap(o, s.x, s.z) < 2) best = min(best, o.low - s.top - 1);
      }
      return best;
    },
    // Does something else carry it already?
    carried(s) {
      return solids.some((o) => o.s !== s && !o.s.path && o.s.swap === undefined && o.high < s.top - 0.4 && o.high > s.top - (s.depth || 1) - 0.4 && gap(o, s.x, s.z) < -0.5);
    },
    // Points on the rim of a solid at these bearings from the lens, with the
    // way out of the land. Taken by a neighbour or by the way: left out.
    rim(s, bearings, { room = 1.2, up = 3 } = {}) {
      const p = outline(s.poly);
      const yaw = site.lens(s.x, s.top, s.z);
      const out = [];
      for (const b of bearings) {
        const a = yaw + b;
        const dx = sin(a);
        const dz = cos(a);
        let hit = null;
        p.forEach((q, i) => {
          const r = p[(i + 1) % p.length];
          const ex = r[0] - q[0];
          const ez = r[1] - q[1];
          const det = ex * dz - ez * dx;
          if (abs(det) < 1e-6) return;
          const t = (ex * q[1] - ez * q[0]) / det;
          const u = abs(ex) > abs(ez) ? (t * dx - q[0]) / ex : (t * dz - q[1]) / ez;
          if (t <= 0 || u < -1e-6 || u > 1 + 1e-6) return;
          const l = hypot(ex, ez);
          hit = { x: s.x + dx * t, z: s.z + dz * t, ry: atan2(ez / l, -ex / l) };
        });
        if (!hit) continue;
        // Outward, whatever the outline thinks.
        if (cos(wrap(hit.ry - a)) < 0) hit.ry += PI;
        const x = hit.x + sin(hit.ry);
        const z = hit.z + cos(hit.ry);
        hit.y = s.top + (s.gx || 0) * (hit.x - s.x) + (s.gz || 0) * (hit.z - s.z);
        hit.b = b;
        if (site.room(x, z, hit.y - 0.5, hit.y + up, s) > room) out.push(hit);
      }
      return out;
    },
    // A place for a tower beside (x, z), as far behind it as can be.
    // `tip` is how far above `y` its jib ends.
    tower(x, z, y, { from, to, clear = 4.5, taken = [], lens, tip = 0 }) {
      const yaw = lens ?? site.lens(x, y, z);
      let best = null;
      for (let r = from; r <= to; r += 3) {
        for (const b of [2.5, -2.5, 2.1, -2.1, 2.9, -2.9, 1.7, -1.7, 1.4, -1.4]) {
          const q = { x: x + r * sin(yaw + b), z: z + r * cos(yaw + b) };
          const free = min(site.room(q.x, q.z, y - 60, y + 8), site.glass([q.x, y - 60, q.z], [q.x, y + 6, q.z]) - 3, ...taken.map((t) => hypot(t.x - q.x, t.z - q.z) - 12));
          if (free < clear) continue;
          const jib = site.glass([q.x, y + tip - 7, q.z], [x, y + tip, z]);
          if (jib < 1.8) continue;
          const score = min(free, 9) + min(jib, 6) - r * 0.25 - abs(abs(b) - 2.4) * 3;
          if (!best || score > best.score) best = Object.assign(q, { score });
        }
      }
      return best;
    },
  };
  return site;
}
