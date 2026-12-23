// How a plant moves: open and shut, afraid of bullies, pushed aside by Pip.
const { min, max, hypot, abs } = Math;
// A bully this close shuts everything.
const FEAR = 8.5;
export const HALF = 0.62;

// Shut fast, open slowly and a little too far.
export function grow(p, dt) {
  if (p.open === p.want) return;
  if (abs(p.want - p.open) < 0.002 && abs(p.speed) < 0.01) {
    p.open = p.want;
    p.speed = 0;
    return;
  }
  if (p.want < p.open && p.want < 0.3) {
    p.open += (p.want - p.open) * min(1, dt * 19);
    p.speed = 0;
  } else {
    const d = min(dt, 0.04);
    p.speed += ((p.want - p.open) * 95 - 8.5 * p.speed) * d;
    p.open = max(0, p.open + p.speed * d);
  }
}

export function decide(p, stage) {
  if (p.wake >= 0) return;
  let near = false;
  for (const f of stage.foes) {
    if (f.dead || f.doomed || f.sleep || f.y > p.y + 7 || f.y < p.y - 5) continue;
    if (abs(f.x - p.x) < FEAR && abs(f.z - p.z) < FEAR && hypot(f.x - p.x, f.z - p.z) < FEAR) near = true;
  }
  p.want = near ? 0 : p.woken ? 1 : HALF;
}

export function push(p, h, dt) {
  const dx = p.x - h.x;
  const dz = p.z - h.z;
  const reach = 1.15 + 0.2 * p.plan.size;
  const near = dx * dx + dz * dz < reach * reach;
  // Nothing pushes it and it has stopped swinging.
  if (!near && abs(p.bx) + abs(p.bz) + abs(p.vx) + abs(p.vz) < 0.002) return;
  const d = hypot(dx, dz);
  let fx = 0;
  let fz = 0;
  if (near && h.y < p.y + p.plan.size && h.y > p.y - 0.6) {
    const k = (1 - d / reach) * 1.5 / (0.6 + 0.35 * p.plan.size);
    fx = dx / (d || 1) * k;
    fz = dz / (d || 1) * k;
  }
  const step = min(dt, 0.04);
  p.vx += ((fx - p.bx) * 170 - 7 * p.vx) * step;
  p.vz += ((fz - p.bz) * 170 - 7 * p.vz) * step;
  p.bx += p.vx * step;
  p.bz += p.vz * step;
}
