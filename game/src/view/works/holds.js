// The five ways the bullies keep land in the air. A solid says which one in
// `held`: crane, chain, prop, scaffold or girder. `root` is ground that nobody
// has touched yet and none of their business.
import { ink, primer as P } from '../../core/palette.js';
import { grain, outline } from './decks.js';
import { away, mid } from './forge.js';
import { clamp, crane, hook, lifter, links, outrigger, rope, scaffold } from './iron.js';

const { hypot, max, min, sin, cos, round, PI } = Math;
const deg = (list) => list.map((d) => (d * PI) / 180);
// Left and right of the lens and behind the picture, never in the middle.
const PAIRS = deg([94, -94, 142, -142]);

// `bin` takes what stands on the land or over it, `deep` what is below and never
// throws a shadow anybody could see, `castle` the chains that hang from theirs.
export function makeHolds(site, bin, deep, castle, { fort, seed = 5 } = {}) {
  const hubs = [];
  const loose = [];
  const towers = [];
  let lean = seed;

  // Only the first few metres throw a shadow anybody can place.
  const hangs = (f, a, b, size) => {
    const l = away(a, b);
    const k = min(1, 9 / l);
    if (k > 0.8) return links(f, a, b, size);
    const m = mid(a, b, k);
    links(f, a, m, size);
    return links(deep(a[0], a[2]), m, b, size);
  };
  // Chains from the rim to one point overhead.
  const sling = (f, s, to, size, bearings) => {
    const rim = site.rim(s, bearings, { room: 0.7 });
    const scar = s.skin === 'lawn' || s.skin === 'clay';
    let n = 0;
    for (const q of rim) {
      const k = min(1.3, 0.8 + size * 0.25);
      if (site.glass([q.x, q.y, q.z], to) < 2.2) continue;
      n++;
      clamp(f, q.x, q.y, q.z, q.ry, k, { scar });
      const dx = q.x - to[0];
      const dz = q.z - to[2];
      const l = hypot(dx, dz) || 1;
      hangs(f, [q.x - sin(q.ry) * 0.42 * k, q.y + 0.5 * k, q.z - cos(q.ry) * 0.42 * k], [to[0] + (dx / l) * 0.35, to[1], to[2] + (dz / l) * 0.35], size);
    }
    return n;
  };
  const reachOf = (s) => max(...s.poly.map((q) => hypot(...q)));
  const centre = (s) => {
    const yaw = site.lens(s.x, s.top, s.z);
    const b = reachOf(s) * 0.12;
    return [s.x - sin(yaw) * b, s.z - cos(yaw) * b];
  };

  // Too thin for any of that. It gets one propeller of its own, from below.
  const post = (s) => {
    const f = bin(s.x, s.z);
    const y = s.top - (s.depth || 1);
    f.box(P.blue, s.x, y - 0.35, s.z, 1.2, 0.8, 1.2);
    f.drum(ink, s.x, y - 1, s.z, 0.16, 0.16, 0.6, 6);
    hubs.push({ x: s.x, y: y - 1.3, z: s.z, s: 0.7, w: 13 });
  };

  const holds = {
    crane(s) {
      const f = bin(s.x, s.z);
      const r = reachOf(s);
      const [x, z] = centre(s);
      const top = min(site.above(s, 40), min(21, 14 + r * 0.5));
      if (top < 9) return holds.prop(s);
      const y = s.top + top;
      const at = site.tower(x, z, y + 4, { from: r + 6, to: r + 27, taken: towers, tip: 1 });
      if (!at) return holds.chain(s);
      towers.push(at);
      const size = min(1.7, 1 + r * 0.06);
      if (!sling(f, s, [x, y - 1, z], size, PAIRS)) return holds.scaffold(s);
      if (site.glass([x, y - 2, z], [x, y + 2, z]) > 3) hook(f, x, y, z, 1 + r * 0.05, site.lens(s.x, s.top, s.z) + 0.25);
      crane(f, { base: [at.x, y - 7, at.z], tip: [x, y + 5, z], foot: site.floorY(at.x, at.z), girth: 2.6, jib: 1.9, drop: [x, y + 1.2, z], deep: deep(at.x, at.z) });
      return undefined;
    },

    chain(s) {
      const f = bin(s.x, s.z);
      const r = reachOf(s);
      const [x, z] = centre(s);
      const size = min(2.2, 1.05 + r * 0.075);
      // Under the arms of their castle it hangs from those, and one day the
      // castle will leave.
      const arm = fort && armOver(fort, x);
      if (arm && arm[1] - s.top > 9 && hypot(x - arm[0], z - arm[2]) < 27) {
        const g = castle(s.x, s.z);
        for (const q of site.rim(s, deg([84, -84, 140, -140]), { room: 0.7 })) {
          const a = [q.x - sin(q.ry) * 0.5, q.y + 0.6, q.z - cos(q.ry) * 0.5];
          const b = [arm[0] + (q.x - x) * 0.4, arm[1], arm[2] + (q.z - z) * 0.2];
          if (site.glass(a, b) < 1.9) continue;
          clamp(f, q.x, q.y, q.z, q.ry, 1.3, { scar: s.skin === 'lawn' });
          links(g, a, b, size);
        }
        return undefined;
      }
      const up = min(site.above(s, 40), 15 + r * 0.6);
      if (up < 9) return holds.prop(s);
      const k = min(1.5, 0.75 + r * 0.05);
      const hang = sling(f, s, [x, s.top + up, z], size, PAIRS);
      if (!hang) return holds.prop(s);
      lean++;
      for (const h of lifter(deep(s.x, s.z), x, s.top + up + 0.9 * k, z, site.lens(s.x, s.top, s.z) + 0.2 * (lean % 3 - 1), k)) hubs.push({ x: h[0], y: h[1], z: h[2], s: k * 0.95, w: 8 });
      return undefined;
    },

    prop(s) {
      const f = bin(s.x, s.z);
      const r = reachOf(s);
      const k = min(1.45, max(0.6, 0.42 + r * 0.085));
      const rim = site.rim(s, deg(r > 6 ? [68, -68, 118, -118, 165] : [82, -82, 178]), { room: 4.4 * k, up: 1.4 });
      for (const q of rim) {
        const h = outrigger(f, q.x, q.y - 1.1 * k, q.z, q.ry, { s: k, arm: 3.4 });
        hubs.push({ x: h[0], y: h[1], z: h[2], s: k, w: 11 });
      }
      if (rim.length < 2) holds.scaffold(s);
    },

    scaffold(s) {
      const f = deep(s.x, s.z);
      const g = grain(outline(s.poly));
      const w = max(2, g.u1 - g.u0 - 1.6);
      const d = max(2, g.v1 - g.v0 - 1.6);
      const m = g.at((g.u0 + g.u1) / 2, (g.v0 + g.v1) / 2);
      const x = s.x + m[0];
      const z = s.z + m[1];
      const top = s.top - (s.depth || 1) * 0.94;
      const foot = site.under(x, top - 1, z);
      if (top - foot < 1.5) return;
      scaffold(f, { x, z, yaw: Math.atan2(-g.uz, g.ux), foot, top, w, d, cols: max(1, min(6, round(w / 5))) });
    },

    // Two long beams from one neighbour to the next.
    girder(s) {
      if (s.skin === 'girder' || s.skin === 'grate') return;
      const f = deep(s.x, s.z);
      const g = grain(outline(s.poly));
      const c = (g.v0 + g.v1) / 2;
      const v = (g.v1 - g.v0) * 0.34;
      const y = s.top - (s.depth || 1) - 0.5;
      for (const k of [-1, 1]) {
        const a = g.at(g.u0 - 1.4, c + k * v);
        const b = g.at(g.u1 + 1.4, c + k * v);
        f.girder(P.red, [s.x + a[0], y, s.z + a[1]], [s.x + b[0], y, s.z + b[1]], 1, 0.6, { rib: P.redDeep });
      }
      const a = g.at((g.u0 + g.u1) / 2, c);
      f.box(ink, s.x + a[0], y + 0.35, s.z + a[1], 0.8, 0.6, v * 2.2, undefined, Math.atan2(-g.uz, g.ux));
    },
  };

  return {
    hubs,
    loose,
    towers,
    hold(s) {
      if (!holds[s.held] || s.path || s.swap !== undefined || s.part || s.soft) return;
      if (site.carried(s)) return;
      if (reachOf(s) < 1.8) {
        post(s);
        return;
      }
      holds[s.held](s);
      if (s.held !== 'scaffold' && s.held !== 'girder' && (s.skin === 'lawn' || s.skin === 'clay')) loose.push({ x: s.x, y: s.top - (s.depth || 1) * 0.8, z: s.z, r: reachOf(s) * 0.7 });
    },
    // The crane that carries a hook of its own. Returns the top of the rope.
    boom(x, y, z, up = 9) {
      const f = bin(x, z);
      const at = site.tower(x, z, y + up, { from: 13, to: 37, taken: towers, tip: 0 });
      if (!at) return null;
      towers.push(at);
      crane(f, { base: [at.x, y + up - 9, at.z], tip: [x, y + up, z], foot: site.floorY(at.x, at.z), girth: 2.4, jib: 1.7, deep: deep(at.x, at.z) });
      return y + up;
    },
    rope,
  };
}

// The underside of the arm of the Overhang above `x`, or the hem of its deck.
function armOver(fort, x) {
  const k = Math.sign(x - fort.x) || 1;
  const far = Math.abs(x - fort.x);
  const u = max(0, min(1, (far - 45) / 35));
  const [y, z] = k < 0 ? [29, -19] : [22, 4];
  return [fort.x + k * min(far, 82), fort.y - 7 + y * u, fort.z - 16 + z * u];
}
