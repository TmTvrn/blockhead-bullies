// Fingers over an edge: taking hold, hanging, and climbing up.
import { clamp01, ease, mix } from '../../../core/math.js';
import { ceilingAt, floorAt } from '../../course/solids.js';
import { PIP } from '../../tuning.js';
import { land, setState } from '../body.js';
import { dropMitts, sendHome } from '../mitts.js';

const { sin, atan2, min, abs, PI } = Math;
const under = {};

// Hands reach first. If the top of the wall is within reach they take it.
export function reachLedge(s, h, wall) {
  const a = wall.solid;
  if (!a || a.slick || h.vy > 2.6 || h.carry) return false;
  const lift = wall.top - h.y;
  if (lift < PIP.step * 0.9 || lift > PIP.reachHigh) return false;
  const push = -(s.stick.x * wall.nx + s.stick.z * wall.nz);
  if (push < 0.2) return false;
  const ix = h.x - wall.nx * (PIP.r + 0.42);
  const iz = h.z - wall.nz * (PIP.r + 0.42);
  const top = floorAt(s.solids, ix, iz, wall.top, 0.05, 0.3, under);
  if (!top || top.solid !== a || abs(top.y - wall.top) > 0.4) return false;
  if (ceilingAt(s.solids, ix, iz, top.y + 0.1, 0.2) < top.y + 1.3) return false;
  h.hold = { solid: a, x: h.x - a.x, z: h.z - a.z, nx: wall.nx, nz: wall.nz, lift: a.topAt(h.x, h.z) - a.top, from: h.y };
  h.vx = h.vy = h.vz = 0;
  h.floor = null;
  h.yaw = atan2(-wall.nx, -wall.nz);
  dropMitts(s, 'ledge');
  if (lift < PIP.reachLow + 0.3) climb(s, h, PIP.mantle);
  else {
    setState(h, 'hang');
    s.emit({ type: 'ledge', x: h.x, y: wall.top, z: h.z });
  }
  return true;
}

function climb(s, h, time) {
  const { hold } = h;
  h.climb = { time, y: h.y, x: hold.x, z: hold.z };
  h.spent = false;
  setState(h, 'hoist');
  s.emit({ type: 'hoist', x: h.x, y: h.y, z: h.z });
}

export function hang(s, h) {
  const { solid, nx, nz } = h.hold;
  const top = solid.top + h.hold.lift;
  h.x = solid.x + h.hold.x;
  h.z = solid.z + h.hold.z;
  h.y = mix(h.hold.from, top - PIP.hangDrop, ease(h.age / 0.07));
  const push = -(s.stick.x * nx + s.stick.z * nz);
  if (!solid.on || push < -0.55 || s.buffer.clap > 0) {
    s.buffer.clap = 0;
    sendHome(s);
    h.vx = nx * 2.4;
    h.vz = nz * 2.4;
    h.vy = 0;
    h.air = 0.2;
    setState(h, 'air');
    return;
  }
  if (s.buffer.jump > 0 || (push > 0.35 && h.age > 0.13)) {
    s.buffer.jump = 0;
    climb(s, h, PIP.hoist);
  }
}

export function hoist(s, h) {
  const { solid, nx, nz, lift } = h.hold;
  const u = min(1, h.age / h.climb.time);
  const top = solid.top + lift;
  const inward = ease((u - 0.45) / 0.55) * (PIP.r + 0.46);
  h.x = solid.x + h.climb.x - nx * inward;
  h.z = solid.z + h.climb.z - nz * inward;
  h.y = mix(h.climb.y, top, ease(u / 0.72)) + 0.16 * sin(PI * clamp01((u - 0.4) / 0.6));
  if (u < 1) return;
  h.vx = -nx * 3.4;
  h.vz = -nz * 3.4;
  h.vy = -1;
  sendHome(s);
  land(s, h, solid, solid.topAt(h.x, h.z));
}
