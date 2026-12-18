// Red draws in loose boots. Blue reverses the same field all at once.
// The two rounded caps and the rails use exactly this center line.
export const FIELD = { start: 0.93, end: 8.2, r: 1.08, duration: 0.48, snap: 0.29 };
const { sin, cos, min, max, hypot, PI } = Math;

function depth(a, b) {
  return (b.x - a.x) * sin(a.yaw) + (b.z - a.z) * cos(a.yaw);
}

export function inField(a, b) {
  const d = min(FIELD.end, max(FIELD.start, depth(a, b)));
  return hypot(b.x - a.x - d * sin(a.yaw), b.z - a.z - d * cos(a.yaw)) <= FIELD.r + b.r;
}

export function snapIn(a, b) {
  if (!a.locked || !a.hp || !inField(a, b)) return Infinity;
  if (a.phase === 'wind') return (1 - a.p) * a.duration + FIELD.duration * FIELD.snap;
  if (a.phase === 'strike' && a.p < FIELD.snap) return (FIELD.snap - a.p) * a.duration;
  return Infinity;
}

export function tug(a, h, dt) {
  // Only shift along the rails. Strafing keeps its full speed and a
  // jump lifts the boots out of the pull, but not out of the final slam.
  if (h.phase === 'dash' || h.phase === 'parry' || h.y > 0.32 || h.inv || !inField(a, h)) return;
  const left = (1 - a.p) * a.duration;
  const step = min(depth(a, h) - a.r - h.r - 0.23, dt * 6 * sin(PI * left / a.lockTime));
  if (step <= 0) return;
  h.x -= step * sin(a.yaw);
  h.z -= step * cos(a.yaw);
}

export function repel(f, a) {
  const h = f.hero;
  const dx = sin(a.yaw);
  const dz = cos(a.yaw);
  f.event('snap', { x: a.x + dx, z: a.z + dz, y: 1.1 });
  for (const b of f.foes) {
    if (b === a || !b.hp || b.phase === 'enter' || b.y < -0.35 || b.y > 1.55 || !inField(a, b)) continue;
    f.damage(b, 3, a, 'BANK!');
    b.vx = dx * 22;
    b.vz = dz * 22;
  }
  if (!h.hp || !inField(a, h)) return false;
  const vulnerable = !h.inv && h.phase !== 'dash';
  if (f.threat(a, false)) return true;
  if (vulnerable) {
    h.vx = dx * 24;
    h.vz = dz * 24;
  }
  return false;
}
