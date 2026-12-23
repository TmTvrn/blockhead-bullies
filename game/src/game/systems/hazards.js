// What swings and saws, whether anybody is there or not.
import { mix } from '../../core/math.js';

const { sin, cos, hypot, abs, sign, PI } = Math;

// Is this a bad place to come back to?
export function danger(stage, h) {
  return stage.mallets.some((m) => !m.dead && hypot(h.x - m.x, h.z - m.z) < m.len + 1.4 && abs(h.y - m.y) < 2)
    || stage.rails.some((r) => !r.dead && abs(r.now?.x - h.x) < 3.4 && abs(r.now?.z - h.z) < 3.4)
    || stage.foes.some((f) => !f.dead && f.kind === 'thud' && f.beneath(h, 0.9));
}

function swing(stage, m, h) {
  const dx = h.x - m.x;
  const dz = h.z - m.z;
  if (hypot(dx, dz) > m.len + 0.9) return;
  for (let i = 0; i < m.arms; i++) {
    const a = m.angle + i * 2 * PI / m.arms;
    const along = dx * sin(a) + dz * cos(a);
    const off = abs(dx * cos(a) - dz * sin(a));
    if (along < 0.2 || off > (along > m.len - 0.6 ? 0.92 : 0.5)) continue;
    const t = a - PI / 2 * sign(m.speed);
    stage.blow({ x: h.x + sin(t), z: h.z + cos(t) }, { push: 9.5, clap: false });
    return;
  }
}

function run(stage, r) {
  const t = (stage.time + r.offset) / r.period;
  const u = 0.5 - 0.5 * cos(t * 2 * PI);
  r.at = (u - 0.5) * hypot(r.to.x - r.from.x, r.to.z - r.from.z);
  r.now ||= {};
  r.now.x = mix(r.from.x, r.to.x, u);
  r.now.z = mix(r.from.z, r.to.z, u);
}

export function tickHazards(stage, dt) {
  const h = stage.hero;
  const live = h.state !== 'dead' && h.state !== 'fall' && stage.status === 'live';
  for (const m of stage.mallets) {
    if (m.dead) continue;
    m.angle += m.speed * dt;
    if (live && h.y <= m.y + 1.28 && h.y >= m.y - 1.2) swing(stage, m, h);
  }
  for (const r of stage.rails) {
    if (r.dead) continue;
    run(stage, r);
    if (live && hypot(h.x - r.now.x, h.z - r.now.z) < 1.02 && h.y < r.y + 0.85 && h.y > r.y - 0.9) stage.blow(r.now, { push: 8.5, clap: false });
  }
}
