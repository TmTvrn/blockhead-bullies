// Marks that nobody sends an event for: what flies leaves a stroke behind it,
// and at full speed the frame of the picture leans in.
import { ink, gold } from '../../core/palette.js';
import { clamp01 } from '../../core/math.js';
import { white, pink } from './colours.js';
import { SHOUT } from '../../game/foes/oi.js';

const { exp, sin, cos, abs, PI, max, min, ceil, floor, hypot, tan } = Math,
  TAU = 2 * PI;
// One long smear in three bristles: across, how far back, how wide, colour.
const bristles = [
  [0, 1, 0.27, white],
  [0.15, 0.78, 0.1, pink],
  [-0.17, 0.6, 0.08, white],
];

export function makeStrokes({ cuts, lens, reduce }) {
  const { streak } = cuts;
  let flow = 0,
    gust = 0,
    clock = 0;
  // A thrown fist drags a smear behind it: longer, wider and edged at full flow.
  function smears(stage) {
    const e = lens.elements;
    for (const m of stage.mitts) {
      if (m.phase !== 'out' || m.dist < 0.25) continue;
      const k = 0.55 + 0.45 * flow,
        big = 1 + (m.big || 0) * 0.9,
        back = min(m.dist, (1.5 + 1.7 * flow) * big);
      // Across the flight, as the lens sees it.
      const X = m.dx * e[0] + m.dy * e[1] + m.dz * e[2],
        Y = m.dx * e[4] + m.dy * e[5] + m.dz * e[6],
        d = hypot(X, Y) || 1,
        nx = -Y / d,
        ny = X / d;
      for (let pass = flow > 0.6 ? 0 : 1; pass < 2; pass++)
        for (const [off, len, w, color] of bristles) {
          const o = off * big * k,
            l = back * len,
            ox = (e[0] * nx + e[4] * ny) * o,
            oy = (e[1] * nx + e[5] * ny) * o,
            oz = (e[2] * nx + e[6] * ny) * o;
          const x = m.x + ox,
            y = m.y + oy,
            z = m.z + oz,
            edge = pass ? 0 : 0.045;
          streak(
            cuts.top,
            x,
            y,
            z,
            x - m.dx * (l + edge * 3),
            y - m.dy * (l + edge * 3),
            z - m.dz * (l + edge * 3),
            w * big * k + edge,
            edge * 0.4,
            pass ? color : ink,
          );
        }
    }
  }
  // Three strokes behind anybody on his way out.
  function comets(stage) {
    for (const f of stage.foes) {
      if (!f.doomed || f.dead || f.big || f.age > 0.4) continue;
      const t = min(f.age, 0.17);
      if (t < 0.02) continue;
      const c = cos(f.out || 0),
        s = sin(f.out || 0);
      for (let i = -1; i < 2; i++) {
        const w = (i * 0.42 * f.r) / 0.6,
          y = f.y + f.h * (0.5 + 0.24 * (i & 1)),
          l = t * (i ? 0.75 : 1.15);
        const x = f.x + c * w,
          z = f.z - s * w;
        streak(cuts.low, x, y, z, x - f.vx * l, y - (f.vy + 12 * l) * l, z - f.vz * l, i ? 0.07 : 0.13, 0, i ? white : pink);
      }
    }
  }
  // What the shouter shouts is the attack: walls of sound running down his lane,
  // exactly as wide as it hurts.
  function shouts(stage) {
    for (const f of stage.foes) {
      if (f.kind !== 'oi' || f.phase !== 'strike' || !(f.front > 0) || f.front >= SHOUT.reach) continue;
      const half = SHOUT.wide / 2;
      for (let i = 0; i < 3; i++) {
        const r = f.front - i * 0.75,
          w = 0.3 - 0.07 * i;
        if (r < 0.6) continue;
        const l = cuts.low.flat(f.x, f.y + 0.04, f.z, f.yaw);
        for (let pass = 0; pass < 2; pass++) {
          const e = pass ? 0 : 0.05;
          l.tint(pass ? (i ? gold : white) : ink);
          l.quad(-half - e, r - w - 0.3 - e, -half - e, r - 0.3 + e, 0, r + e, 0, r - w - e);
          l.quad(0, r - w - e, 0, r + e, half + e, r - 0.3 + e, half + e, r - w - 0.3 - e);
        }
      }
    }
  }
  // The faster he is, the more the frame of the picture leans in: the outer
  // quarter only, and never where he is.
  function rush(stage, camera) {
    const h = stage.hero,
      v = hypot(h.vx || 0, h.vz || 0),
      k = clamp01((flow - 0.6) / 0.38) * clamp01((v - 4.5) / 4) * (0.35 + 0.65 * gust);
    if (reduce || k <= 0.04) return;
    const e = lens.elements,
      l = cuts.top,
      H = tan((camera.fov * PI) / 360),
      A = camera.aspect,
      frame = floor(clock * 15);
    const dx = h.x - e[12],
      dy = h.y + 0.7 - e[13],
      dz = h.z - e[14],
      deep = -(dx * e[8] + dy * e[9] + dz * e[10]) || 1;
    const px = (dx * e[0] + dy * e[1] + dz * e[2]) / deep,
      py = (dx * e[4] + dy * e[5] + dz * e[6]) / deep,
      clear = 1.5 / deep;
    l.upright(e[12] - e[8], e[13] - e[9], e[14] - e[10], lens);
    const n = ceil(9 + 15 * k);
    for (let i = 0; i < n; i++) {
      const g = sin(frame * 37.7 + i * 91.3) * 4375.5,
        r = g - floor(g),
        q = abs((g * 7.13) % 1),
        a = ((i + r) * TAU) / n,
        c = cos(a),
        s = sin(a);
      const edge = 1 / max(abs(c), abs(s)),
        reach = 1 - 0.24 * (0.35 + 0.65 * k) * (0.35 + 0.65 * q),
        w = (0.004 + 0.009 * r) * (1 + 0.5 * k);
      const x0 = A * H * c * edge * 1.1,
        y0 = H * s * edge * 1.1,
        x1 = A * H * c * edge * reach,
        y1 = H * s * edge * reach,
        d = hypot(x1 - x0, y1 - y0) || 1;
      // Nearest point of the stroke to him.
      const u = clamp01(((px - x0) * (x1 - x0) + (py - y0) * (y1 - y0)) / (d * d));
      if (hypot(x0 + (x1 - x0) * u - px, y0 + (y1 - y0) * u - py) < clear) continue;
      const ux = (-(y1 - y0) / d) * w,
        uy = ((x1 - x0) / d) * w;
      l.tint(i % 4 === 0 ? pink : white);
      l.tri(x0 + ux, y0 + uy, x0 - ux, y0 - uy, x1, y1);
    }
  }

  return {
    // Something made him faster.
    surge() {
      gust = 1;
    },
    step(dt, stage, camera) {
      clock += dt;
      gust *= exp(-1.1 * dt);
      if (!stage) return;
      flow += ((stage.flow || 0) - flow) * min(1, dt * 8);
      smears(stage);
      comets(stage);
      shouts(stage);
      if (camera) rush(stage, camera);
    },
    clear() {
      flow = gust = 0;
    },
  };
}
