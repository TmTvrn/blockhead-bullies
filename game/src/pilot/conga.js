// Across the hopping heads. Reads the beat, picks the farthest one he can reach
// in time and stays with that choice.
const { abs, floor, hypot, max, min, sign, sqrt } = Math;
// He is over it that far from the end.
const DONE = 3.6;

// Where somebody in the line will be in `t` seconds.
function due({ posts, beat, offset }, time) {
  const k = time / beat + offset;
  const i = floor(k);
  const u = max(0, min(1, (k - i - 0.42) / 0.58));
  const p = posts[i % posts.length];
  const q = posts[(i + 1) % posts.length];
  return { x: p.x + (q.x - p.x) * u, z: p.z + (q.z - p.z) * u, rest: u <= 0, way: q.x - p.x };
}

export function* conga(p, x, z) {
  const { s, h, keys } = p;
  const line = s.foes.filter((f) => f.line);
  const ground = line[0].line.posts[0].y;
  const end = s.time + 40;
  const dir = sign(x - h.x);
  let mount = null;

  const farthest = (t, reach) => {
    let best = null;
    let score = -Infinity;
    for (const f of line) {
      if (f.dead) continue;
      const to = due(f.line, s.time + t);
      const far = (to.x - h.x) * dir;
      if (far < 1.4 || hypot(to.x - h.x, to.z - h.z) > reach) continue;
      // One row travels his way and the other comes at him.
      const v = far - (to.rest ? 0 : 1.5) + 6 * sign(to.way * dir);
      if (v <= score) continue;
      score = v;
      best = f;
    }
    return best;
  };

  while (abs(h.x - x) > DONE || h.state !== 'ground') {
    if (s.time > end) p.fail('lost in the conga line');
    if (h.state === 'fall') p.fail('fell off the conga line');
    keys.jumpHeld = true;
    // How long the next jump takes to come down on a head, and how far it goes.
    const vy = max(0, h.state === 'ground' ? 10.6 : h.vy);
    const peak = h.y + vy ** 2 / 54;
    const t = vy / 27 + sqrt(max(0, 2 * (peak - ground) / 39)) + 0.06;
    const reach = 7 * t;
    if (h.state !== 'ground' && h.state !== 'air') mount = null;
    else if (abs(x - h.x) - DONE < reach && h.state === 'air') mount = { x, z };
    else if (!mount || h.state === 'ground') {
      mount = farthest(t, reach);
      if (mount && h.state === 'ground') keys.jump = true;
    }
    // Nobody there. Another go at it from up here.
    if (h.state === 'air' && h.vy < -7 && !h.spent && h.y < ground + 3.4 && abs(h.x - x) > DONE && !line.some((f) => p.gap(f) < 1.2)) {
      keys.jump = true;
      mount = null;
    }
    if (mount) {
      const to = mount.line ? due(mount.line, s.time + t) : mount;
      p.to(to.x, to.z, min(1, max(0.1, p.gap(to) / max(0.2, reach * 0.8))));
    }
    yield;
  }
}
