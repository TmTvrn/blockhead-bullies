// Far pieces of the orange track: the big loop with its two ways in and out, and the hump on the right. A track with raised sides, clipped together.
import * as T from 'three';
import { M, ray } from '../../layout.js';
import { along, outline, sweep } from '../../kit/sweep.js';
export const info = { id: 'loop', size: [40, 9, 25], triangles: 60000 };
const { sin, cos, PI } = Math, V = (x, y, z) => new T.Vector3(x, y, z);
const band = (w, grow = 0, r = 0.13, t = 0.1) => { const h = w / 2 + grow; return outline([[-h, -t - grow, 0.03, 2, 0.6], [-h, r + grow, 0.035, 4, 1], [-h + 0.12 + 2 * grow, r + grow, 0.035, 4, 1], [-h + 0.125 + 2 * grow, grow, 0.03, 2, 0], [h - 0.125 - 2 * grow, grow, 0.03, 2, 0], [h - 0.12 - 2 * grow, r + grow, 0.035, 4, 1], [h, r + grow, 0.035, 4, 1], [h, -t - grow, 0.03, 2, 0.6]]); };
export function make() {
  const parts = [], clip = (f, i, w) => { const a = f[i], d = V(0, 0, 0).crossVectors(a.up, a.side).normalize(), near = [f[Math.max(0, i - 1)], f[Math.min(f.length - 1, i + 1)]]; if (d.dot(near[1].at.clone().sub(near[0].at)) < 0) d.negate(); const mk = (k) => ({ ...a, at: a.at.clone().addScaledVector(d, k), run: a.run + k }); parts.push(sweep('clip', 'clip', band(w, 0.03), [mk(-0.085), mk(0.085)], { caps: true, way: false })); };
  const R = 5.62 * M, WIDE = 4.3 * M, a0 = 0.74, axis = V(sin(a0), 0, cos(a0)), flat = V(cos(a0), 0, -sin(a0)), mid = V(...ray(558, 160, 44)), n = 120, ring = [];
  // It winds a little sideways, so that the way in and the way out pass each other.
  for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * PI, out = V(0, 0, 0).addScaledVector(flat, sin(a)).addScaledVector(V(0, 1, 0), -cos(a)); ring.push({ at: mid.clone().addScaledVector(out, R).addScaledVector(axis, (i / n - 0.5) * 0.9 * M), side: axis.clone(), up: out.clone().negate(), run: a * R }); }
  const far = (list, steps) => along(list, steps), P = (...a) => V(...ray(...a)), foot = ring[n].at, start = ring[0].at;
  parts.push(sweep('rail', 'ring', band(WIDE), ring)); for (const i of [9, 24, 39, 51, 66, 81, 96, 110]) clip(ring, i, WIDE);
  const right = far([foot.clone().addScaledVector(flat, -0.2 * M), foot.clone().addScaledVector(flat, 2.2 * M), P(655, 316, 50), P(705, 332, 55), P(800, 340, 60), P(850, 345, 63), P(1010, 352, 66)], 60); parts.push(sweep('rail', 'way out', band(WIDE), right, { caps: true })); for (const i of [12, 26, 40]) clip(right, i, WIDE);
  const left = far([P(180, 352, 34), P(300, 330, 36), P(400, 300, 39), start.clone().addScaledVector(flat, -3.4 * M), start.clone()], 44); parts.push(sweep('rail', 'way in', band(WIDE), left, { caps: true })); for (const i of [14, 28]) clip(left, i, WIDE);
  const H = 4.9 * M, hump = far([P(1352, 306, 45), P(1366, 301, 47.5), P(1392, 281, 50), P(1418, 260, 52.5), P(1450, 256, 55), P(1494, 273, 57.5), P(1545, 298, 60), P(1640, 318, 63), P(1760, 316, 67), P(1900, 300, 72)], 70); parts.push(sweep('rail', 'hump', band(H, 0, 0.15, 0.14), hump, { caps: true })); for (const i of [13, 26, 40, 54]) clip(hump, i, H);
  return { parts };
}
