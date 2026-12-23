// A page in pieces.
import { PAPER, brush, dice, sheet, stick } from '../../print/ink.js';
import { edge, trace } from '../../print/paper.js';

const { PI, abs, cos, hypot, max, min, sin } = Math;

const N = 13;
const MARGIN = 20;

// One wedge of the page with its own torn edge, and how it is going to fly.
function cutWedge(whole, W, H, cx, cy, pts, late, n, r) {
  const { out: line } = edge(pts, 't', 200 + n, { amp: 9, core: 0, stride: 10 });
  const xs = line.map((p) => p[0]);
  const ys = line.map((p) => p[1]);
  const x0 = max(-MARGIN, min(...xs));
  const y0 = max(-MARGIN, min(...ys));
  const x1 = min(W + MARGIN, max(...xs));
  const y1 = min(H + MARGIN, max(...ys));
  if (x1 <= x0 || y1 <= y0) return null;
  const face = sheet(x1 - x0, y1 - y0, whole.k);
  const x = brush(face);
  x.translate(-x0, -y0);
  trace(x, line);
  x.save();
  x.clip();
  stick(x, whole);
  x.restore();
  x.lineWidth = 6;
  x.strokeStyle = PAPER;
  x.stroke();
  const mx = pts.reduce((s, p) => s + p[0], 0) / 4;
  const my = pts.reduce((s, p) => s + p[1], 0) / 4;
  const d = hypot(mx - cx, my - cy) || 1;
  return {
    face, x0, y0, mx, my, dx: (mx - cx) / d, dy: (my - cy) / d, late, line,
    speed: (late ? 1700 : 2500) * (0.8 + r() * 0.5), spin: (r() < 0.5 ? -1 : 1) * (2 + r() * 3), flip: 6 + r() * 5,
  };
}

// Two rings of wedges around a hole.
export function shatter(whole, W, H, cx, cy) {
  const r = dice(6);
  const ring = (R, wild) => Array.from({ length: N }, (_, i) => {
    const a = ((i + (r() - 0.5) * 0.5) / N) * PI * 2;
    const k = R * (1 + (r() - 0.5) * wild);
    return [cx + cos(a) * k * 1.12, cy + sin(a) * k];
  });
  const near = ring(min(W, H) * 0.14, 0.6);
  const mid = ring(min(W, H) * 0.46, 0.35);
  const rim = ring(hypot(max(cx, W - cx), max(cy, H - cy)) * 1.25, 0.08);
  const out = [];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    for (const [pts, late] of [[[near[i], mid[i], mid[j], near[j]], 0], [[mid[i], rim[i], rim[j], mid[j]], 0.04]]) {
      const wedge = cutWedge(whole, W, H, cx, cy, pts, late, out.length, r);
      if (wedge) out.push(wedge);
    }
  }
  return out;
}

// Every piece flies away from the hole, turns over and falls.
export function fly(x, shards, t) {
  for (const s of shards) {
    const k = max(0, t - s.late);
    const go = k * s.speed * (1 - 0.4 * k);
    const f = cos(k * s.flip);
    x.save();
    x.translate(s.mx + s.dx * go, s.my + s.dy * go + 1000 * k * k);
    x.rotate(k * s.spin);
    x.scale(abs(f) < 0.02 ? 0.02 : f, 1);
    x.translate(-s.mx, -s.my);
    if (k) {
      x.fillStyle = 'rgba(10,8,20,.4)';
      x.translate(14, 22);
      trace(x, s.line);
      x.fill();
      x.translate(-14, -22);
    }
    if (f > 0) stick(x, s.face, s.x0, s.y0);
    else {
      x.fillStyle = '#e4dbc6';
      trace(x, s.line);
      x.fill();
    }
    x.restore();
  }
}
