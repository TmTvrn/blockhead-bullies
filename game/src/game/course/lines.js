// Bully rigging that Pip has better uses for: hooks to swing from and cables
// that run. Both are things (see things.js). The swinging and riding itself is
// in pip.js.
import { ease, mix } from '../../core/math.js';

const { hypot, max, min, floor } = Math;

// A hook on a chain. With a `path` it rides a trolley back and forth.
export function hook(stage, data) {
  const { path, period = 3, offset = 0 } = data;
  const hold = { kind: 'hook', range: 12, held: false, x: data.x, y: data.y, z: data.z, vx: 0, vz: 0 };
  const thing = { x: data.x, y: data.y, z: data.z, hold, age: 9, reach: 24 };
  if (path) Object.assign(thing, { always: true, hum: 'winch' });
  if (data.after) hold.off = true;
  thing.tick = (s, dt) => {
    // Out of reach until somebody has been beaten for it.
    if (data.after) hold.off = !s.won?.[data.after];
    thing.age = hold.held ? 0 : thing.age + dt;
    if (!path) return;
    const { x, z } = hold;
    const n = path.length - 1;
    const k = ((s.time + offset) / period) % (2 * n);
    const t = k < n ? k : 2 * n - k;
    const i = min(n - 1, floor(t));
    const u = ease(t - i);
    for (const a of ['x', 'y', 'z']) thing[a] = hold[a] = mix(path[i][a], path[i + 1][a], u);
    hold.vx = (hold.x - x) / dt;
    hold.vz = (hold.z - z) / dt;
  };
  return thing;
}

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
  const n = max(1, Math.round(length / gap));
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
    // The nearest place on it.
    near(x, y, z, out = {}) {
      let best = Infinity;
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        const u = max(0, min(1, ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y) + (z - a.z) * (b.z - a.z)) / (gap * gap)));
        const d = hypot(x - mix(a.x, b.x, u), y - mix(a.y, b.y, u), z - mix(a.z, b.z, u));
        if (d >= best) continue;
        best = d;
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
    line.near(h.x + 3 * Math.sin(h.yaw), h.y + 2, h.z + 3 * Math.cos(h.yaw), spot);
    // Nobody is helped by the last two metres.
    hold.off = spot.d > 9 || spot.s > length - 5;
    Object.assign(hold, { x: spot.x, y: spot.y, z: spot.z, s: spot.s });
    // It runs all day. He hears it where he is closest to it.
    Object.assign(line, { x: spot.x, y: spot.y, z: spot.z, hum: spot.d < 20 ? 'winch' : '', load: h.line?.cable === line && h.state === 'cable' ? 1 : 0 });
  };
  (stage.cables ||= []).push(line);
  return line;
}
