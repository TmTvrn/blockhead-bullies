// On his own two feet: running, jumping, the hand-up and grabbing a ledge in
// passing.
import { wrapAngle } from '../../core/math.js';
import { CABLE, FLOW, PIP, SWING } from '../tuning.js';
import { ceilingAt, floorAt, pushOut } from '../course/solids.js';
import { dropMitts } from './mitts.js';
import { land, leave, setState } from './body.js';
import { startCable } from './hold.js';

const { atan2, hypot, max, min, abs, sign } = Math;

const NEVER = Infinity;
const under = {};

export function jump(s, h) {
  h.vy = 0;
  leave(s, h);
  h.vy += PIP.jump;
  h.spent = false;
  h.cut = false;
  h.handup = NEVER;
  s.buffer.jump = 0;
  s.emit({ type: 'jump', x: h.x, y: h.y, z: h.z });
  s.learn('jump');
}

// Pip stands on his own two mittens and throws himself.
function handUp(s, h) {
  h.spent = true;
  h.cut = false;
  h.handup = 0;
  h.vy = PIP.handup;
  const push = s.stick.m * 1.4;
  h.vx += s.stick.x * push;
  h.vz += s.stick.z * push;
  s.buffer.jump = 0;
  dropMitts(s, 'under', { x: h.x, y: h.y, z: h.z });
  s.emit({ type: 'handup', x: h.x, y: h.y, z: h.z });
  s.learn('handup');
}

function steer(s, h, dt) {
  const { x, z, m } = s.stick;
  const ground = h.state === 'ground';
  const top = PIP.run * (1 + FLOW.legs * s.flow) * (h.carry ? 0.92 : 1);
  const tx = x * top;
  const tz = z * top;
  let dx = tx - h.vx;
  let dz = tz - h.vz;
  const speed = hypot(h.vx, h.vz);
  const ahead = speed > 0.1 ? (h.vx * x + h.vz * z) / speed : 1;
  const rate = m ? (ground ? PIP.accel : PIP.airAccel) : (ground ? PIP.brake : PIP.airBrake);
  // A fling keeps its reach and its landing keeps its speed, unless Pip pulls
  // against it. Only what slows him is held back. He can always steer.
  if (m && speed > top && ahead > 0.2) {
    const ux = h.vx / speed;
    const uz = h.vz / speed;
    const slow = min(0, dx * ux + dz * uz);
    const spare = slow - max(slow, -(ground ? PIP.glide : PIP.airAccel * 0.18) * dt);
    dx -= ux * spare;
    dz -= uz * spare;
  }
  const gap = hypot(dx, dz);
  if (gap > rate * dt) {
    dx *= rate * dt / gap;
    dz *= rate * dt / gap;
  }
  if (ground && m > 0.5 && speed > 5.2 && ahead < -0.35 && s.time - h.stepAt > 0.2) {
    h.stepAt = s.time;
    s.emit({ type: 'skid', x: h.x, y: h.y, z: h.z, yaw: atan2(h.vx, h.vz) });
  }
  h.vx += dx;
  h.vz += dz;
  if (m > 0.15 && h.aim <= 0) {
    const turn = wrapAngle(atan2(x, z) - h.yaw);
    h.yaw += sign(turn) * min(abs(turn), dt * (ground ? 17 : 11));
  }
  h.run = min(1, hypot(h.vx, h.vz) / PIP.run);
  if (ground && h.run > 0.35 && s.time - h.stepAt > 0.31 - 0.08 * h.run) {
    h.stepAt = s.time;
    s.emit({ type: 'step', x: h.x, y: h.y, z: h.z });
  }
}

const wall = { solid: null, nx: 0, nz: 0, top: 0 };

export const wire = {};

// A cable within reach of a raised fist is as good as held.
function reachCable(s, h) {
  if (!s.cables || h.vy > 3 || h.carry || h.offLine > 0) return false;
  for (const c of s.cables) {
    c.near(h.x, h.y + CABLE.drop, h.z, wire);
    if (wire.s > c.length - 4 || hypot(wire.x - h.x, wire.z - h.z) > CABLE.wide || abs(wire.y - h.y - CABLE.drop) > CABLE.tall) continue;
    startCable(s, c, wire.s);
    return true;
  }
  return false;
}

// Hands reach first. If the top of the wall is within reach they take it.
function reachLedge(s, h) {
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
  if (lift < PIP.reachLow + 0.3) hoist(s, h, PIP.mantle);
  else {
    setState(h, 'hang');
    s.emit({ type: 'ledge', x: h.x, y: wall.top, z: h.z });
  }
  return true;
}

export function hoist(s, h, time) {
  const { hold } = h;
  h.climb = { time, y: h.y, x: hold.x, z: hold.z };
  h.spent = false;
  setState(h, 'hoist');
  s.emit({ type: 'hoist', x: h.x, y: h.y, z: h.z });
}

export function moveFree(s, h, dt) {
  steer(s, h, dt);
  const ground = h.state === 'ground';
  if (ground) {
    if (h.floor) {
      h.x += h.floor.vx * dt;
      h.z += h.floor.vz * dt;
    }
    h.coyote = PIP.coyote;
    if (s.buffer.jump > 0) jump(s, h);
  } else {
    h.air += dt;
    h.coyote -= dt;
    if (s.buffer.jump > 0) {
      if (h.coyote > 0) jump(s, h);
      else if (!h.spent && !h.carry && h.air > PIP.handupWait) handUp(s, h);
    }
    if (!h.cut && !s.input.jumpHeld && h.vy > 2.5 && h.handup > 0.12) {
      h.vy *= PIP.cut;
      h.cut = true;
    }
    const float = abs(h.vy) < 2.4 && (s.input.jumpHeld || h.cut) ? PIP.hang : 1;
    h.offLine = max(0, (h.offLine || 0) - dt);
    if (reachCable(s, h)) return;
    h.vy = max(-PIP.fallMax, h.vy - (h.vy > 0 ? PIP.up : PIP.down) * float * (h.soar ? SWING.soar : 1) * dt);
  }
  const before = h.y;
  h.x += h.vx * dt;
  h.z += h.vz * dt;
  if (h.state === 'air') h.y += h.vy * dt;
  wall.solid = null;
  // As much as he falls in a tick, or a floor he comes down on hard counts as a
  // wall and throws him out sideways.
  const step = h.state === 'ground' ? PIP.step : h.vy <= 0 ? max(0.16, before - h.y + 0.03) : 0.02;
  pushOut(s.solids, h, PIP.r, PIP.h, step, wall);
  if (h.state === 'air' && wall.solid && reachLedge(s, h)) return;
  if (h.vy > 0) {
    const roof = ceilingAt(s.solids, h.x, h.z, before + PIP.h - 0.05, 0.2);
    if (h.y + PIP.h > roof) {
      h.y = roof - PIP.h;
      h.vy = 0;
    }
    return;
  }
  if (h.state === 'air' && s.overhead(h, before)) return;
  const reach = h.state === 'ground' ? PIP.step : max(0.05, before - h.y + 0.03);
  const f = floorAt(s.solids, h.x, h.z, h.y, PIP.foot, reach, under);
  if (h.state === 'ground') {
    // Follow gentle slopes and falling lifts, but walk off real edges.
    if (f && f.y > h.y - 0.34) {
      h.y = f.y;
      h.floor = f.solid;
    } else {
      const coyote = h.coyote;
      leave(s, h);
      h.vy = min(0, h.vy);
      h.coyote = coyote;
    }
  } else if (f && f.y >= h.y - 1e-6) land(s, h, f.solid, f.y);
}

export function trackSafe(s, h, dt) {
  const f = h.floor;
  const good = h.state === 'ground' && f && !f.move && !f.swap && !f.foe && !f.drawer
    && f.probe(h.x, h.z) < -0.9 && !s.danger(h);
  h.steady = good ? h.steady + dt : 0;
  if (h.steady > 0.2) Object.assign(h.safe, { x: h.x, y: h.y, z: h.z, yaw: h.yaw });
}
