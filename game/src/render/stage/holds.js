// The five ways the bullies keep land in the air. A solid says which one in
// `held`: crane, chain, prop, scaffold or girder. `root` is ground that nobody
// has touched yet and none of their business.
import { ink, primer as P } from '../../core/valley.js';
import { grain, outline } from './decks.js';
import { clamp, crane, hook, lifter, links, outrigger, rope, scaffold } from './iron.js';
import { FOOT } from './site.js';

const { hypot, max, min, sin, cos, round, PI } = Math;
const deg = (list) => list.map((d) => (d * PI) / 180);

export function makeHolds(site, bin, { fort, seed = 5 } = {}) {
  const hubs = [];
  const loose = [];
  const towers = [];
  let n = seed;

  // Chains from the rim to one point overhead.
  const sling = (f, s, to, size, bearings) => {
    const rim = site.rim(s, bearings, { room: 0.7 });
    const scar = s.skin === 'lawn' || s.skin === 'clay';
    for (const q of rim) {
      const k = min(1.3, 0.8 + size * 0.3);
      clamp(f, q.x, q.y, q.z, q.ry, k, { scar });
      const dx = q.x - to[0];
      const dz = q.z - to[2];
      const l = hypot(dx, dz) || 1;
      links(f, [q.x - sin(q.ry) * 0.42 * k, q.y + 0.5 * k, q.z - cos(q.ry) * 0.42 * k], [to[0] + (dx / l) * 0.35, to[1], to[2] + (dz / l) * 0.35], size);
    }
    return rim.length;
  };
  const reachOf = (s) => max(...s.poly.map((q) => hypot(...q)));
  const centre = (s) => {
    const yaw = site.lens(s.x, s.top, s.z);
    const b = reachOf(s) * 0.12;
    return [s.x - sin(yaw) * b, s.z - cos(yaw) * b];
  };

  const holds = {
    crane(s) {
      const f = bin(s.x, s.z);
      const r = reachOf(s);
      const [x, z] = centre(s);
      const top = min(site.above(s, 40), min(18, 8 + r * 0.55));
      if (top < 7) return holds.prop(s);
      const y = s.top + top;
      const at = site.tower(x, z, y + 4, { from: r + 6, to: r + 24, taken: towers });
      if (!at) return holds.chain(s);
      towers.push(at);
      const size = min(1.05, 0.55 + r * 0.045);
      if (!sling(f, s, [x, y - 1, z], size, deg(r > 9 ? [96, -96, 150, -150] : [100, -100, 170]))) return holds.scaffold(s);
      hook(f, x, y, z, 1 + r * 0.05, site.lens(s.x, s.top, s.z) + 0.25);
      crane(f, { base: [at.x, y - 7, at.z], tip: [x, y + 5, z], foot: FOOT, girth: 2.6, jib: 1.9, drop: [x, y + 1.2, z] });
      return undefined;
    },

    chain(s) {
      const f = bin(s.x, s.z);
      const r = reachOf(s);
      const [x, z] = centre(s);
      const size = min(1.7, 0.7 + r * 0.07);
      // Close to their castle everything hangs from its arms.
      if (fort && hypot(s.x - fort.x, s.z - fort.z) < 130) {
        for (const q of site.rim(s, deg([84, -84, 140, -140]), { room: 0.7 })) {
          clamp(f, q.x, q.y, q.z, q.ry, 1.3, { scar: s.skin === 'lawn' });
          links(f, [q.x - sin(q.ry) * 0.5, q.y + 0.6, q.z - cos(q.ry) * 0.5], [q.x * 0.96 + fort.x * 0.04, fort.y + 19, q.z + (fort.z - q.z) * 0.3], size);
        }
        return undefined;
      }
      const up = min(site.above(s, 40), 13 + r * 0.7);
      if (up < 9) return holds.prop(s);
      const k = min(1.5, 0.75 + r * 0.05);
      const hang = sling(f, s, [x, s.top + up, z], size, deg(r > 9 ? [96, -96, 150, -150] : [100, -100, 175]));
      if (!hang) return holds.prop(s);
      n++;
      for (const h of lifter(f, x, s.top + up + 0.9 * k, z, site.lens(s.x, s.top, s.z) + 0.2 * (n % 3 - 1), k)) hubs.push({ x: h[0], y: h[1], z: h[2], s: k * 0.95, w: 8 });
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
      const f = bin(s.x, s.z);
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
      const f = bin(s.x, s.z);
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
      if (s.top - (s.depth || 1) < FOOT || site.carried(s)) return;
      holds[s.held](s);
      if (s.held !== 'scaffold' && s.held !== 'girder' && (s.skin === 'lawn' || s.skin === 'clay')) loose.push({ x: s.x, y: s.top - (s.depth || 1) * 0.8, z: s.z, r: reachOf(s) * 0.7 });
    },
    // The crane that carries a hook of its own. Returns the top of the rope.
    boom(x, y, z, up = 9) {
      const f = bin(x, z);
      const at = site.tower(x, z, y + up, { from: 13, to: 34, taken: towers });
      if (!at) return null;
      towers.push(at);
      crane(f, { base: [at.x, y + up - 9, at.z], tip: [x, y + up, z], foot: FOOT, girth: 2.4, jib: 1.7 });
      return y + up;
    },
    rope,
  };
}
