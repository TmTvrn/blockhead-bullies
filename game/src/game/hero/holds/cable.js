// One fist over a cable, the other one free.
import { CABLE, FLOW, PIP } from '../../tuning.js';
import { fling, setState } from '../body.js';
import { oneHand } from '../mitts.js';

const { atan2, hypot, max, min, abs } = Math;
export const wire = {};

// A cable within reach of a raised fist is as good as held.
export function reachCable(s, h) {
  if (!s.cables || h.vy > 3 || h.carry || h.offLine > 0) return false;
  for (const c of s.cables) {
    c.near(h.x, h.y + CABLE.drop, h.z, wire, 2);
    if (wire.s > c.length - 4 || hypot(wire.x - h.x, wire.z - h.z) > CABLE.wide || abs(wire.y - h.y - CABLE.drop) > CABLE.tall) continue;
    startCable(s, c, wire.s);
    return true;
  }
  return false;
}

export function startCable(s, line, at) {
  const h = s.hero;
  const l = line.at(at, { cable: line, s: at });
  const along = h.vx * l.dx + h.vy * l.dy + h.vz * l.dz;
  Object.assign(l, { v: max(CABLE.from, along), ox: h.x - l.x, oy: h.y + CABLE.drop - l.y, oz: h.z - l.z });
  h.line = l;
  h.floor = null;
  h.spent = false;
  h.soar = false;
  // The hand on the outside of the bend stays free to punch.
  setState(h, 'cable');
  oneHand(s, s.mitts.find((m) => m.phase === 'dock' || m.phase === 'back' || m.phase === 'latch') || s.mitts[0], 'cable');
  s.emit({ type: 'cable', x: h.x, y: l.y, z: h.z, yaw: atan2(l.dx, l.dz) });
  s.learn('cable');
}

// One fist over a cable, the other one free. The cable does the running.
export function cable(s, h, dt) {
  const l = h.line;
  l.v = min(l.v + CABLE.pull * dt, (l.cable.speed ?? CABLE.speed) * (1 + 0.5 * FLOW.legs * s.flow));
  l.s += l.v * dt;
  l.cable.at(l.s, l);
  // The last of the reach is taken up while he is already on his way.
  const k = max(0, 1 - h.age / 0.16);
  h.x = l.x + l.ox * k;
  h.y = l.y - CABLE.drop + l.oy * k;
  h.z = l.z + l.oz * k;
  h.vx = l.dx * l.v;
  h.vy = l.dy * l.v;
  h.vz = l.dz * l.v;
  h.yaw = atan2(l.dx, l.dz);
  for (const f of s.foes) {
    if (f.dead || f.ghost || f.taxi || hypot(f.x - h.x, f.z - h.z) > f.r + CABLE.kick - 0.5 || f.y > h.y + 1.7 || f.y + f.h < h.y - 0.2) continue;
    if (l.kicked === f && h.age - l.kickedAt < 0.4) continue;
    l.kicked = f;
    l.kickedAt = h.age;
    f.hit(s, { dmg: 3, big: true, kind: 'kick', yaw: h.yaw, x: f.x, y: h.y + 0.6, z: f.z });
    s.emit({ type: 'kick', x: h.x, y: h.y + 0.5, z: h.z, yaw: h.yaw });
  }
  for (const w of l.cable.saws) {
    if (abs(w.at - l.s) < 0.75) s.blow(w, { clap: false });
  }
  if (h.state !== 'cable') return;
  const end = l.s >= l.cable.length - 0.4;
  if (!end && s.buffer.jump <= 0) return;
  s.buffer.jump = 0;
  h.offLine = CABLE.off;
  h.vy = max(0, h.vy) + (end ? CABLE.end : PIP.jump);
  fling(s, h, 'cable');
  h.cut = end;
  if (!end) s.emit({ type: 'jump', x: h.x, y: h.y, z: h.z });
}
