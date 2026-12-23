// A cable that runs. Pip reaches up, rides along and jumps off (the riding is
// in hero/holds/cable.js).
import { mix } from '../../../core/math.js';

const { hypot, max, min, floor, round, sin, cos } = Math;
// From further away than this a cable is neither heard nor held.
const EARSHOT = 20;

// Through every point, evenly spaced afterwards, so a distance along the cable
// is a distance.
function spline(points, gap = 0.5) {
  const fine = [];
  const at = (i) => points[max(0, min(points.length - 1, i))];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < 24; j++) {
      const u = j / 24;
      const f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3);
      fine.push({ x: f('x'), y: f('y'), z: f('z') });
    }
  }
  fine.push({ ...points.at(-1) });
  const far = [0];
  for (let i = 1; i < fine.length; i++) far.push(far[i - 1] + hypot(fine[i].x - fine[i - 1].x, fine[i].y - fine[i - 1].y, fine[i].z - fine[i - 1].z));
  const length = far.at(-1);
  const n = max(1, round(length / gap));
  const out = [];
  for (let i = 0, j = 0; i <= n; i++) {
    const s = length * i / n;
    while (j < far.length - 2 && far[j + 1] < s) j++;
    const u = (s - far[j]) / (far[j + 1] - far[j] || 1);
    out.push({ x: mix(fine[j].x, fine[j + 1].x, u), y: mix(fine[j].y, fine[j + 1].y, u), z: mix(fine[j].z, fine[j + 1].z, u) });
  }
  return { points: out, length, gap: length / n };
}

// `saws` are clamped on at these distances. Jump them, the cable will still be
// there on the other side.
export function cable(stage, data) {
  const { points, length, gap } = spline(data.points);
  const mid = points[floor(points.length / 2)];
  const span = (a) => [min(...points.map((p) => p[a])), max(...points.map((p) => p[a]))];
  const [[west, east], [low, high], [north, south]] = [span('x'), span('y'), span('z')];
  const spot = {};
  const line = {
    x: mid.x, y: mid.y, z: mid.z, points, length, speed: data.speed, saws: (data.saws || []).map((at) => ({ at, x: 0, y: 0, z: 0 })),
    always: true, reach: Infinity, hold: { kind: 'cable', range: 9, x: 0, y: 0, z: 0, s: 0, off: true, bias: 1 },
    // Where the cable is at distance `s`, and which way it runs.
    at(s, out = {}) {
      const k = max(0, min(points.length - 1.001, s / gap));
      const i = floor(k);
      const u = k - i;
      const a = points[i];
      const b = points[i + 1];
      out.x = mix(a.x, b.x, u);
      out.y = mix(a.y, b.y, u);
      out.z = mix(a.z, b.z, u);
      out.dx = (b.x - a.x) / gap;
      out.dy = (b.y - a.y) / gap;
      out.dz = (b.z - a.z) / gap;
      return out;
    },
    // The nearest place on it. Whoever only cares `within` some metres gets an
    // answer at once from a cable that is somewhere else: infinitely far.
    near(x, y, z, out = {}, within = Infinity) {
      let best = Infinity;
      if (x < west - within || x > east + within || z < north - within || z > south + within || y < low - within || y > high + within) {
        out.d = out.s = best;
        return out;
      }
      // Squares are cheap. Only what beats the best so far is measured exactly.
      let limit = Infinity;
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        const u = max(0, min(1, ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y) + (z - a.z) * (b.z - a.z)) / (gap * gap)));
        const dx = x - mix(a.x, b.x, u);
        const dy = y - mix(a.y, b.y, u);
        const dz = z - mix(a.z, b.z, u);
        if (dx * dx + dy * dy + dz * dz > limit) continue;
        const d = hypot(dx, dy, dz);
        if (d >= best) continue;
        best = d;
        limit = d * d * (1 + 1e-9);
        out.s = (i + u) * gap;
      }
      out.d = best;
      return this.at(out.s, out);
    },
  };
  for (const w of line.saws) line.at(w.at, w);
  line.hold.cable = line;
  line.tick = (s) => {
    const h = s.hero;
    const { hold } = line;
    // On his way up he goes to where he aimed, not to wherever it is nearest.
    if (h.state === 'zip') return;
    line.near(h.x + 3 * sin(h.yaw), h.y + 2, h.z + 3 * cos(h.yaw), spot, EARSHOT);
    // Nobody is helped by the last two metres.
    hold.off = spot.d > hold.range || spot.s > length - 5;
    // It runs all day. He hears it where he is closest to it.
    line.hum = spot.d < EARSHOT ? 'winch' : '';
    if (spot.d === Infinity) return;
    hold.x = line.x = spot.x;
    hold.y = line.y = spot.y;
    hold.z = line.z = spot.z;
    hold.s = spot.s;
    line.load = h.line?.cable === line && h.state === 'cable' ? 1 : 0;
  };
  (stage.cables ||= []).push(line);
  return line;
}
