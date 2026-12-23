// What the bullies lay down to stand on: pale plate or butter boards, a strip
// of yellow and black along every edge, and the colour of the crew on the
// sides. The top is exactly the authored prism. Pip's head is black, so the
// dark iron stays under the floor.
import { accent, ink, primer as P } from '../../core/valley.js';

const { hypot, max, min, round, abs, floor } = Math;

const EDGE = 0.34;
const PLATE = [P.plate, 0xb0bbc8];
const BOARD = [P.timber, 0xd8a867, 0xe4b97c];
export const crew = {
  red: [P.red, P.redDeep], blue: [P.blue, 0x163391], gold: [P.amber, 0xc98f0a], lift: [P.red, P.redDeep],
  girder: [P.red, P.redDeep], grate: [P.ironLight, P.iron], swapRed: [P.red, P.redDeep], swapBlue: [P.blueLight, P.blue],
};

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// The outline in the frame of its own middle, clockwise from above.
export function outline(poly) {
  let area = 0;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    area += a[0] * b[1] - b[0] * a[1];
  });
  return area < 0 ? [...poly].reverse() : poly;
}

// Keep the side of a line where nx * x + nz * z <= d.
export function clip(p, nx, nz, d) {
  const out = [];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    const da = nx * a[0] + nz * a[1] - d;
    const db = nx * b[0] + nz * b[1] - d;
    if (da <= 0) out.push(a);
    if (da * db < 0) out.push(mix(a, b, da / (da - db)));
  });
  return out;
}

export function inset(p, e) {
  let q = p;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    const l = hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.02) return;
    const nx = (b[1] - a[1]) / l;
    const nz = -(b[0] - a[0]) / l;
    q = clip(q, nx, nz, nx * a[0] + nz * a[1] - e);
  });
  return q.filter((a, i) => {
    const b = q[(i + 1) % q.length];
    return hypot(a[0] - b[0], a[1] - b[1]) > 0.01;
  });
}

// The longest side is the way the boards run.
export function grain(p) {
  let best = 0;
  let ux = 1;
  let uz = 0;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    const l = hypot(b[0] - a[0], b[1] - a[1]);
    if (l > best + 0.01) {
      best = l;
      ux = (b[0] - a[0]) / l;
      uz = (b[1] - a[1]) / l;
    }
  });
  if (abs(ux) >= abs(uz) ? ux < 0 : uz < 0) {
    ux = -ux;
    uz = -uz;
  }
  const u = p.map(([x, z]) => x * ux + z * uz);
  const v = p.map(([x, z]) => z * ux - x * uz);
  return { ux, uz, u0: min(...u), u1: max(...u), v0: min(...v), v1: max(...v), at: (a, b) => [a * ux - b * uz, a * uz + b * ux] };
}

// A flat piece of a floor. `y` finds the height, because floors can slope.
const lay = (f, col, p, y, lift = 0) => {
  for (let i = 2; i < p.length; i++) {
    f.tri(col, ...[p[0], p[i], p[i - 1]].map((q) => [q[0], y(q) + lift, q[1]]));
  }
};

function tiles(f, p, y, cols, su, sv, shift = 0) {
  const g = grain(p);
  const nu = max(1, round((g.u1 - g.u0) / su));
  const nv = max(1, round((g.v1 - g.v0) / sv));
  for (let j = 0; j < nv; j++) {
    const a = g.v0 + ((g.v1 - g.v0) * j) / nv;
    const b = g.v0 + ((g.v1 - g.v0) * (j + 1)) / nv;
    const row = clip(clip(p, -g.uz, g.ux, b), g.uz, -g.ux, -a);
    const off = shift * ((j * 7) % 3);
    for (let i = 0; i <= nu; i++) {
      const c = g.u0 + ((g.u1 - g.u0) * (i - off)) / nu;
      const d = c + (g.u1 - g.u0) / nu;
      const q = clip(clip(row, g.ux, g.uz, d), -g.ux, -g.uz, -c);
      if (q.length > 2) lay(f, cols[(i + j * (shift ? 2 : 1)) % cols.length], q, y);
    }
  }
}

// Stripes along one edge, over the top and down the side in one go.
function stripes(f, a, b, A, B, y, drop) {
  const l = hypot(b[0] - a[0], b[1] - a[1]);
  const n = 2 * max(1, round(l / 1.3));
  const skew = 0.45 / n;
  const P3 = (q, d) => [q[0], y(q) - d, q[1]];
  for (let j = 0; j < n; j++) {
    const c = j & 1 ? ink : P.amber;
    const t0 = j / n;
    const t1 = (j + 1) / n;
    const lean = (t) => (t <= 0 || t >= 1 ? t : min(1, t + skew));
    const back = (t) => (t <= 0 || t >= 1 ? t : max(0, t - skew));
    f.quad(c, P3(mix(a, b, t1), 0), P3(mix(a, b, t0), 0), P3(mix(A, B, lean(t0)), 0), P3(mix(A, B, lean(t1)), 0));
    if (drop) f.quad(c, P3(mix(a, b, t0), 0), P3(mix(a, b, t1), 0), P3(mix(a, b, back(t1)), drop), P3(mix(a, b, back(t0)), drop));
  }
}

const near = (q, list) => list.reduce((c, e) => (hypot(e[0] - q[0], e[1] - q[1]) < hypot(c[0] - q[0], c[1] - q[1]) ? e : c));

// `s` is a solid. The forge stands at (s.x, s.top, s.z).
export function deck(f, s, { belly = true } = {}) {
  const p = outline(s.poly);
  const y = ([x, z]) => (s.gx || 0) * x + (s.gz || 0) * z;
  const [main, deep] = crew[s.skin] || crew.grate;
  const D = max(0.3, s.depth || 1);
  const lip = min(0.34, D);
  const narrow = min(...['u', 'v'].map((k) => {
    const g = grain(p);
    return g[k + 1] - g[k + 0];
  }));
  const edge = min(EDGE, narrow * 0.14);
  const inner = inset(p, edge);
  const floor2 = inset(p, edge + 0.09);
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    if (hypot(b[0] - a[0], b[1] - a[1]) < 0.03) return;
    stripes(f, a, b, near(a, inner), near(b, inner), y, lip);
  });
  // A thin line in the crew's colour, then the floor itself.
  lay(f, main, inner, y, -0.004);
  if (s.skin === 'grate') tiles(f, floor2, y, BOARD, 4.6, 0.62, 0.31);
  else tiles(f, floor2, y, PLATE, 2.3, 2.3);
  if (!belly || D <= lip + 0.02) {
    lay(f, ink, [...p].reverse(), y, -lip);
    return;
  }
  if (s.skin === 'girder' || s.skin === 'grate') beamwork(f, p, y, D, lip, main, deep);
  else blocks(f, p, y, D, lip, main, deep);
}

// Solid colour, cut into blocks with black gaps, on a plinth a size smaller.
function blocks(f, p, y, D, lip, main, deep) {
  const core = inset(p, 0.22);
  const wall = (q, d0, d1, col, t = 0) => q.forEach((a, i) => {
    const b = q[(i + 1) % q.length];
    const l = hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.05) return;
    const n = t ? max(1, round(l / t)) : 1;
    const g = t ? 0.07 / l : 0;
    for (let j = 0; j < n; j++) {
      const A = mix(a, b, j / n + (j ? g : 0));
      const B = mix(a, b, (j + 1) / n - (j < n - 1 ? g : 0));
      f.quad(typeof col === 'number' ? col : col[(i + j) % col.length], [A[0], y(A) - d0, A[1]], [B[0], y(B) - d0, B[1]], [B[0], y(B) - d1, B[1]], [A[0], y(A) - d1, A[1]]);
    }
  });
  lay(f, ink, [...p].reverse(), y, -lip);
  const skin = inset(p, 0.08);
  const rows = max(1, min(4, round((D - lip) / 1.9)));
  const h = (D - lip) / rows;
  wall(core, lip, D, ink);
  for (let r = 0; r < rows; r++) {
    const q = r < 2 ? skin : inset(p, 0.08 + 0.35 * (r - 1));
    const a = lip + r * h + 0.08;
    const b = lip + (r + 1) * h;
    if (q.length < 3) break;
    wall(q, a, b, r ? deep : main, 2.4);
    lay(f, r ? deep : main, [...q].reverse(), y, -b);
    lay(f, ink, q, y, -a);
  }
}

// Two I-beams the long way and cross bars between them.
function beamwork(f, p, y, D, lip, main, deep) {
  lay(f, P.ironDeep, [...p].reverse(), y, -lip);
  const g = grain(p);
  const L = g.u1 - g.u0;
  const W = g.v1 - g.v0;
  const h = min(1.1, max(0.45, D * 0.5, L * 0.05));
  const at = (u, v, d) => {
    const q = g.at(u, v);
    return [q[0], y(q) - d, q[1]];
  };
  const c = (g.v0 + g.v1) / 2;
  const m = lip + h / 2;
  for (const k of [-1, 1]) f.girder(main, at(g.u0 + 0.15, c + k * W * 0.36, m), at(g.u1 - 0.15, c + k * W * 0.36, m), h, min(0.5, W * 0.2), { rib: deep });
  const n = max(2, floor(L / 3));
  for (let i = 1; i < n; i++) f.beam(P.iron, at(g.u0 + (L * i) / n, c - W * 0.36, m), at(g.u0 + (L * i) / n, c + W * 0.36, m), 0.22);
}

// A block that is only there every other clap. Pink inside the colour: this
// one answers to Pip's hands.
export function swapDeck(f, s) {
  const p = outline(s.poly);
  const y = () => 0;
  const [main, deep] = crew[s.skin];
  const D = max(0.4, s.depth || 1);
  const a = inset(p, 0.42);
  lay(f, main, p, y);
  lay(f, accent, inset(p, 0.34), y, 0.004);
  tiles(f, a, () => 0.008, PLATE, 2, 2);
  // Two mitts about to meet.
  for (const k of [-1, 1]) f.drum(accent, k * 0.36, 0.02, 0, 0.27, 0.27, 0.03, 12);
  f.box(accent, 0, 0.02, 0, 0.08, 0.03, 0.8);
  blocks(f, p, y, D, 0.06, main, deep);
}

// What is left of it while it is away: the outline, where it will be.
export function swapGhost(f, s) {
  const p = outline(s.poly);
  const [main] = crew[s.skin];
  const ring = (e0, e1, h, d, col) => {
    const o = inset(p, e0);
    const q = inset(p, e1);
    if (o.length !== q.length) return;
    o.forEach((a, i) => {
      const n = (i + 1) % o.length;
      const b = o[n];
      f.quad(col, [b[0], h, b[1]], [a[0], h, a[1]], [q[i][0], h, q[i][1]], [q[n][0], h, q[n][1]]);
      f.quad(col, [a[0], h, a[1]], [b[0], h, b[1]], [b[0], h - d, b[1]], [a[0], h - d, a[1]]);
      f.quad(col, [q[n][0], h, q[n][1]], [q[i][0], h, q[i][1]], [q[i][0], h - d, q[i][1]], [q[n][0], h - d, q[n][1]]);
    });
  };
  ring(0, 0.13, 0, 0.16, main);
  ring(0.13, 0.2, 0.002, 0.1, accent);
}
