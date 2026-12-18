import { districtOf } from '../core/math.js';
import { JUMP, guarding } from '../combat/fight.js';

// The keys sit a full running jump apart, including the 45° hops. The
// second half reverses each route and sets more of the organ in motion.
const routes = [
  [[-7.2, 1], [-2.4, 1], [2.4, 1], [7.2, 1]],
  [[-6.5, 3], [-1.7, 3], [1.7, -0.4], [6.5, -0.4]],
  [[-6.5, -2.6], [-3.1, 0.8], [1.7, 0.8], [6.5, 0.8]],
  [[-5.8, -0.6], [-2.4, 2.8], [2.4, 2.8], [5.8, -0.6]],
  [[-6.8, 3], [-3.4, -0.4], [0, 3], [3.4, -0.4], [6.8, 3]],
  [[-6.8, 3.4], [-3.4, 0], [0, -3.4], [3.4, 0], [6.8, 3.4]],
  [[-7.2, 2.2], [-7.2, -2.6], [-2.4, -2.6], [1, 0.8], [5.8, 0.8]],
  [[-6.8, -3.4], [-3.4, 0], [0, 3.4], [3.4, 0], [6.8, 3.4]],
  [[-6.5, -2], [-6.5, 2.8], [-1.7, 2.8], [-1.7, -2], [3.1, -2], [6.5, 1.4]],
  [[-6.8, 3], [-3.4, -0.4], [-6.8, -3.8], [-2, -3.8], [1.4, -0.4], [4.8, 3]],
  [[-6.5, 3.4], [-6.5, -1.4], [-1.7, -1.4], [-1.7, 3.4], [1.7, 0], [6.5, 0]],
  [[-7.2, -2.4], [-2.4, -2.4], [-2.4, 2.4], [2.4, 2.4], [2.4, -2.4], [5.8, 1]],
];
export const MAX_KEYS = Math.max(...routes.map((row) => row.length));
const { sin, abs, hypot, min, max } = Math;
const waveTip = 'Stand still · Tap X as the ring reaches you';

export function createRelay(index) {
  const route = routes[index % routes.length];
  const district = districtOf(index);
  const sign = (index + Math.floor(index / routes.length)) % 2 ? -1 : 1;
  const last = route.length - 1;
  const pads = route.map(([x, z], i) => {
    const moving = i > 0 && i < last && ((district >= 2 && i === 2) || (district >= 4 && i === 1));
    const amplitude = moving ? min(0.38 + 0.09 * district, 4.63 - abs(z)) : 0;
    return {
      x: x * sign,
      z,
      base: z,
      amplitude,
      rate: 1.25 + district * 0.135,
      half: i === 0 || i === last ? 1.74 : 1.51 - district * 0.074,
    };
  });
  const spawn = { x: pads[0].x, z: pads[0].z };
  const bell = { x: pads[last].x, z: pads[last].z - 3.52, y: 1.1 };
  const hint = district < 2
    ? 'C to jump · Follow the notes to the bell'
    : 'C to jump · Ride the moving keys';
  return {
    index, pads, spawn, bell, last, hint, tip: hint, done: false, rescued: false,
    time: 0, on: 0, furthest: 0, landed: 0, fall: 0, off: 0, air: false,
    wave: 0, speed: 3.24 + 0.33 * district, until: Infinity, missed: false, delay: 0.64, celebrate: 0,
  };
}

const keyZ = (key, t) => key.base + key.amplitude * sin(t * key.rate);
function landOn(r, h) {
  for (let i = 0; i < r.pads.length; i++) {
    const pad = r.pads[i];
    // Allow a toe on the lip. Trim the chamfered corners on the diagonal.
    const dx = abs(h.x - pad.x);
    const dz = abs(h.z - pad.z);
    if (max(dx, dz) <= pad.half + 0.17 && dx + dz <= pad.half * 2 + 0.05) return i;
  }
  return -1;
}

function echo(f, r, h, dt) {
  r.delay -= dt;
  if (r.delay > 0) return;
  if (!r.wave) f.event('relayPulse', r.bell);
  r.wave += dt * r.speed;
  // Time contact to Pip's painted foot ring. The pulse is harmless, and
  // its broad trailing edge gives a beginner a little extra time to react.
  r.until = (hypot(h.x - r.bell.x, h.z - r.bell.z) - 0.82 - r.wave) / r.speed;
  if (!r.missed && r.until <= 0) {
    if (r.until < -0.115) {
      r.missed = true;
      r.tip = h.parry ? 'Too soon · Tap X just as the ring arrives' : 'Tap X when the ring touches your feet';
    } else if (guarding(h, f.time) && f.threat(r.bell, true)) {
      r.rescued = true;
      r.tip = 'Voice restored!';
      r.holdX = h.x;
      r.holdZ = h.z;
    }
  }
  if (r.wave > 6.55) {
    r.wave = 0;
    r.until = Infinity;
    r.missed = false;
    r.delay = 0.48;
  }
}

// Called just after Fight.player. All jumps, air dashes and parries use the
// combat controller. A miss rewinds only to the last key and costs no health.
export function tickRelay(f, dt) {
  const r = f.relay;
  const h = f.hero;
  r.time += dt;
  if (r.rescued) {
    h.x = r.holdX;
    h.z = r.holdZ;
    if (r.celebrate < 0.2 && r.celebrate + dt >= 0.2) f.event('rescue', r.bell);
    r.celebrate += dt;
    r.done = r.celebrate >= 1.22;
    return;
  }
  const airborne = h.jump > 0 || h.glide || h.phase === 'dash';
  for (let i = 0; i < r.pads.length; i++) {
    const p = r.pads[i];
    if (!p.amplitude) continue;
    const z = keyZ(p, r.time);
    if (!airborne && !r.air && i === r.on && !r.off) h.z += z - p.z;
    p.z = z;
  }
  if (r.fall) {
    r.fall += dt;
    h.x = r.holdX;
    h.z = r.holdZ;
    h.y = -32 * r.fall * r.fall;
    h.jump = 0;
    if (r.fall > 0.31) {
      const key = r.pads[r.on];
      r.off = 0;
      r.fall = 0;
      r.landed = r.time;
      if (r.on === r.last) r.tip = waveTip;
      h.x = key.x;
      h.z = key.z;
      h.y = 0;
      h.vx = 0;
      h.vz = 0;
      h.dash = 0;
      h.parry = 0;
      h.phase = 'idle';
      h.glide = false;
      h.queuedGuard = null;
      h.guardAt = -Infinity;
      h.p = 0;
      h.duration = 1;
      f.event('land', h, '', 0.35);
    }
    return;
  }
  // A glide that intersects the returning call on the final key still
  // counts, although a standing catch is the safest way to learn it.
  const at = airborne && !(h.glide && !h.jump && r.on === r.last) ? -1 : landOn(r, h);
  if (at !== r.last) {
    r.wave = 0;
    r.until = Infinity;
    r.delay = 0.64;
    r.missed = false;
    r.tip = r.hint;
  }
  if (airborne) {
    if (at === r.last) echo(f, r, h, dt);
    r.air = true;
    r.off = 0;
    return;
  }
  if (at < 0 || (at !== r.on && !r.air)) {
    // Walking off buys 100 ms to jump. A landing in the pit drops immediately.
    r.off += dt;
    if (r.off > 0.1 || r.air) {
      r.fall = dt;
      r.air = false;
      r.holdX = h.x;
      r.holdZ = h.z;
      f.event('relayDrop', h);
    }
    return;
  }
  if (at !== r.on || r.air) {
    r.on = at;
    r.landed = r.time;
    if (at > r.furthest) {
      r.furthest = at;
      f.event('relayLand', h, '', at);
    }
    if (at === r.last) r.tip = waveTip;
  }
  r.air = false;
  r.off = 0;
  if (at === r.last) echo(f, r, h, dt);
}

// Watch Demo moves the stick and presses the same two buttons as a player.
export function relayInput(f) {
  const h = f.hero;
  const r = f.relay;
  const input = { x: 0, z: 0 };
  if (r.rescued || r.fall || r.time - r.landed < 0.29) return input;
  if (r.on === r.last) {
    input.parry = !h.parry && !r.missed && r.until <= 0.085 && r.until >= 0;
    return input;
  }
  const goal = r.pads[r.on + 1];
  const dx = goal.x - h.x;
  const dz = keyZ(goal, r.time + (h.jump || JUMP)) - h.z;
  const size = max(0.18, hypot(dx, dz));
  input.x = dx / size;
  input.z = dz / size;
  input.jump = !h.jump;
  return input;
}
