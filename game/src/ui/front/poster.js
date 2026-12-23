// The bullies' king, pasted over the whole valley, and the hole Pip came
// through: the sheet itself, the part he knocks out, the shadow it throws and
// the flaps around the rim.
import { GOLD, PAPER, brush, dice, sheet, step, stick } from '../../print/ink.js';
import { dots, edge, piece, trace } from '../../print/paper.js';
import { AMBER } from '../../print/tones.js';
import { put } from '../kit/desk.js';
import { age } from '../kit/ground.js';

const { PI, atan2, cos, hypot, max, min, sin } = Math;
// How many corners the hole has.
const N = 15;
// [corner, how long, how far to the side]
const FLAPS = [[1, 120, 30], [3, 150, -30], [4, 95, 20], [6, 130, 25], [8, 165, -10], [9, 110, 40], [11, 150, 20], [12, 120, -40], [14, 110, 10]];

function cutHole([cx, cy, rx, ry]) {
  const r = dice(4);
  return Array.from({ length: N }, (_, i) => {
    const a = (i / N) * PI * 2 - 0.3 + (r() - 0.5) * 0.2;
    const k = 0.84 + 0.3 * r();
    return [cx + cos(a) * rx * k, cy + sin(a) * ry * k];
  });
}

// Pasted in lengths that never quite meet.
function seam(x, poster, W, H, X, dy) {
  const cut = (X * poster.width) / W;
  x.drawImage(poster, cut, 0, poster.width - cut, poster.height, X, dy, W - X, H);
  x.fillStyle = 'rgba(20,18,31,.4)';
  x.fillRect(X - 1, 0, 3, H);
  x.fillStyle = 'rgba(255,255,255,.5)';
  x.fillRect(X + 2, 0, 2, H);
  const g = x.createLinearGradient(X - 26, 0, X, 0);
  g.addColorStop(0, 'rgba(60,30,0,0)');
  g.addColorStop(1, 'rgba(60,30,0,.28)');
  x.fillStyle = g;
  x.fillRect(X - 26, 0, 26, H);
}

function printKing({ W, H, tall }, king) {
  const poster = sheet(W, H);
  const x = brush(poster);
  x.fillStyle = GOLD;
  x.fillRect(0, 0, W, H);
  dots(x, W, H, { pitch: 26, angle: 0.42, color: AMBER, tone: (u, v) => step(0.35, 1.2, v + 0.35 * (1 - u)) * 0.75 });
  const size = tall ? W * 1.25 : H * 1.18;
  x.save();
  x.translate(tall ? -W * 0.12 : -H * 0.3, tall ? H * 0.42 : H * 0.02);
  x.rotate(-0.05);
  x.drawImage(king, 0, 0, size, size);
  x.restore();
  for (const [X, dy] of tall ? [[W * 0.6, 8]] : [[W * 0.342, 9], [W * 0.678, -9]]) seam(x, poster, W, H, X, dy);
  age(x, W, H, { ox: 90, oy: 40, scale: 2.4 });
  return poster;
}

// The shadow the poster throws into the hole. Small is soft enough.
function printShade({ W, H, hole: [cx, cy] }, rim) {
  const shade = sheet(W, H, 0.125);
  const x = brush(shade);
  x.fillStyle = 'rgba(12,10,24,.7)';
  x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'destination-out';
  x.fillStyle = '#000';
  x.globalAlpha = 0.35;
  for (let i = 0; i < 6; i++) {
    const k = 0.9 + i * 0.022;
    trace(x, rim.map(([a, b]) => [cx + (a - cx) * k + 26, cy + (b - cy) * k + 38]));
    x.fill();
  }
  return shade;
}

// A flap of torn paper between two corners. It stirs in the wind.
function hangFlap(parent, animate, [cx, cy], [ax, ay], [bx, by], len, skew, seed) {
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const l = hypot(mx - cx, my - cy);
  const nx = (mx - cx) / l;
  const ny = (my - cy) / l;
  const tip = [mx + nx * len - ny * skew, my + ny * len + nx * skew];
  const bend = [ax + (tip[0] - ax) * 0.55 + nx * 18, ay + (tip[1] - ay) * 0.55 + ny * 18];
  const pts = [[ax, ay], bend, tip, [bx, by]];
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = min(...xs);
  const y0 = min(...ys);
  const p = piece({
    w: max(...xs) - x0, h: max(...ys) - y0, pts: pts.map(([a, b]) => [a - x0, b - y0]), sides: 'ttTc', seed, fill: PAPER, amp: 5, core: 0,
    shadow: [16, 24, 18, 0.5], fold: 0.5, grit: 0.7, pad: 60, paint(z) {
      const g = z.createLinearGradient(mx - x0, my - y0, tip[0] - x0, tip[1] - y0);
      g.addColorStop(0, '#8e8778');
      g.addColorStop(0.12, '#cfc7b4');
      g.addColorStop(0.5, PAPER);
      g.addColorStop(1, '#e2dac7');
      z.fillStyle = g;
      z.fillRect(-99, -99, 2000, 2000);
    },
  });
  put(p, x0, y0, parent, { z: 2 }).className = 'flap';
  p.style.transformOrigin = `${mx - x0 + 60}px ${my - y0 + 60}px`;
  const axis = atan2(by - ay, bx - ax);
  const lift = (deg) => `rotate3d(${cos(axis).toFixed(3)},${sin(axis).toFixed(3)},0,${deg}deg)`;
  animate(p, [{ transform: lift(0) }, { transform: lift(30 + (seed % 3) * 7) }], { duration: 1300 + seed * 170, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
  return p;
}

// `under` lies behind him and `over` in front. -> { page, plug, flaps }
export function hangPoster({ under, over, L, king, animate }) {
  const { W, H, hole } = L;
  const corners = cutHole(hole);
  const rim = edge(corners, 'T', 9, { amp: 9, core: -15 }).out;
  const page = printKing(L, king);
  // The part he knocks out when the title arrives.
  const plug = sheet(W, H, 0.75);
  const p = brush(plug);
  trace(p, rim);
  p.clip();
  stick(p, page);
  const x = brush(page);
  x.fillStyle = '#000';
  x.globalCompositeOperation = 'destination-out';
  trace(x, rim);
  x.fill();
  put(printShade(L, rim), 0, 0, under);
  put(page, 0, 0, over);
  put(plug, 0, 0, over, { z: 9 });
  plug.hidden = true;
  const flaps = FLAPS.map(([i, len, skew], n) => hangFlap(over, animate, hole, corners[i], corners[(i + 1) % N], len * L.pip, skew, n + 3));
  return { page, plug, flaps };
}
