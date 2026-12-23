// Pip's body. The hands live in mitts.js, but most states here exist because
// a hand is holding something: a ledge, a grip, two posts, a doorknob.
import { clamp01, ease, mix, wrapAngle } from '../../core/math.js';
import { CABLE, CLAP, FLOW, FOLLOW, HEIGHTS, MITT, PIP, SLING, SWING, TUG } from '../tuning.js';
import { ceilingAt, floorAt, pushOut } from '../course/solids.js';
import { dropMitts, oneHand, sendHome } from './mitts.js';
import { haul, letGo, small } from './hands.js';

const { sin, cos, atan2, hypot, max, min, abs, sqrt, sign, PI } = Math;
const NEVER = Infinity;
const FREE = new Set(['ground', 'air']);
const SAFE = new Set(['zip', 'swing', 'fly', 'hoist', 'dead', 'win', 'rest', 'tug', 'ride', 'fall']);

export const isFree = (h) => FREE.has(h.state);
export const riseTo = (height) => sqrt(2 * PIP.up * height);

export function makePipState(at) {
  return {
    x: at.x, y: at.y, z: at.z, yaw: at.yaw ?? PI, vx: 0, vy: 0, vz: 0, run: 0,
    state: 'ground', age: 0, air: 0, land: NEVER, handup: NEVER, clap: NEVER, caught: NEVER,
    punch: [NEVER, NEVER], charged: 0, carry: null, inv: 0, stretch: 0, groundY: at.y, crowned: false,
    hp: PIP.hp, max: PIP.hp,
    floor: null, coyote: 0, spent: false, cut: true, stall: 0, flat: 0,
    safe: { x: at.x, y: at.y, z: at.z, yaw: at.yaw ?? PI }, steady: 0, stepAt: 0,
  };
}

export function setState(h, state) {
  h.state = state;
  h.age = 0;
}

function leave(s, h) {
  // Keep the momentum of whatever was underneath.
  if (h.floor) {
    h.vx += h.floor.vx;
    h.vz += h.floor.vz;
    h.vy += max(0, h.floor.vy);
  }
  h.floor = null;
  h.coyote = 0;
  h.air = 0;
  h.soar = false;
  setState(h, 'air');
}

function jump(s, h) {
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

// Sink into the cushion for a moment first. The wait is what sells the spring.
export function press(s, h, pad) {
  h.pad = pad;
  h.vx *= 0.7;
  h.vz *= 0.7;
  h.vy = 0;
  h.floor = null;
  h.land = 0;
  h.spent = false;
  setState(h, 'press');
}

export function bounce(s, h, height, power, at = h) {
  h.vy = riseTo(height);
  h.floor = null;
  h.coyote = 0;
  h.air = 0;
  h.spent = false;
  h.cut = true;
  h.handup = NEVER;
  h.stall = 0;
  setState(h, 'air');
  s.emit({ type: 'bounce', x: at.x, y: h.y, z: at.z, power });
  if (power === 1) s.learn('bounce');
}

export function land(s, h, floor, y) {
  const speed = -h.vy;
  h.y = y;
  h.vy = 0;
  h.floor = floor;
  h.spent = false;
  h.stall = 0;
  h.handup = NEVER;
  h.soar = false;
  if (h.state !== 'ground') {
    setState(h, 'ground');
    h.land = 0;
    s.emit({ type: 'land', x: h.x, y, z: h.z, power: speed });
  }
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
const under = {};
const wire = {};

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

function hoist(s, h, time) {
  const { hold } = h;
  h.climb = { time, y: h.y, x: hold.x, z: hold.z };
  h.spent = false;
  setState(h, 'hoist');
  s.emit({ type: 'hoist', x: h.x, y: h.y, z: h.z });
}

function moveFree(s, h, dt) {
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

function trackSafe(s, h, dt) {
  const f = h.floor;
  const good = h.state === 'ground' && f && !f.move && !f.swap && !f.foe && !f.drawer
    && f.probe(h.x, h.z) < -0.9 && !s.danger(h);
  h.steady = good ? h.steady + dt : 0;
  if (h.steady > 0.2) Object.assign(h.safe, { x: h.x, y: h.y, z: h.z, yaw: h.yaw });
}

const states = {
  press(s, h, dt) {
    const p = h.pad;
    const u = min(1, h.age / p.time);
    h.x += h.vx * dt + (p.at.x - h.x) * min(1, dt * 7);
    h.z += h.vz * dt + (p.at.z - h.z) * min(1, dt * 7);
    h.y = mix(p.high, p.low, ease(u));
    if (u >= 1) bounce(s, h, p.height, p.power, p.at);
  },
  hang(s, h) {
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
      hoist(s, h, PIP.hoist);
    }
  },
  hoist(s, h) {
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
  },
  zip(s, h, dt) {
    const z = h.zip;
    if (h.age < 0.06) {
      h.vx *= 0.9;
      h.vz *= 0.9;
      h.vy *= 0.86;
      h.y += h.vy * dt;
      return undefined;
    }
    const { kind } = z.grip;
    const tx = z.grip.x;
    const ty = z.grip.y - (kind === 'cable' ? CABLE.drop : 1.08);
    const tz = z.grip.z;
    const dx = tx - h.x;
    const dy = ty - h.y;
    const dz = tz - h.z;
    const gap = hypot(dx, dy, dz);
    const v = min(MITT.zip, MITT.zipMin + 95 * (h.age - 0.06));
    // The arms are long. He is swinging well before he gets there.
    if (kind === 'hook' && hypot(z.grip.x - h.x, z.grip.y - h.y, z.grip.z - h.z) <= SWING.yarn) return startSwing(s, z);
    if (kind === 'foe' && (z.grip.foe.dead || z.grip.foe.ghost || h.age > 0.9)) {
      sendHome(s);
      h.air = 0.1;
      return setState(h, 'air');
    }
    if (gap > v * dt + (kind === 'foe' ? 0.7 : 0.12)) {
      h.vx = dx / gap * v;
      h.vy = dy / gap * v;
      h.vz = dz / gap * v;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.z += h.vz * dt;
      return undefined;
    }
    if (kind === 'foe') return kick(s, z);
    if (kind === 'cable') {
      z.grip.held = false;
      return startCable(s, z.grip.cable, z.grip.cable.near(tx, z.grip.y, tz, wire).s);
    }
    if (z.grip.kind === 'boots') {
      z.grip.held = false;
      return startRide(s, z.grip.foe);
    }
    // Arrive, swing over the top and let go.
    const m = s.stick.m > 0.4 ? 0.65 : 0;
    let fx = mix(z.dx, s.stick.x, m);
    let fz = mix(z.dz, s.stick.z, m);
    const l = hypot(fx, fz) || 1;
    fx /= l;
    fz /= l;
    h.x = tx;
    h.y = ty;
    h.z = tz;
    const far = MITT.fling * (1 + 0.5 * FLOW.legs * s.flow);
    h.vx = fx * far;
    h.vz = fz * far;
    h.vy = MITT.flingUp;
    h.yaw = atan2(fx, fz);
    h.air = 0.1;
    h.spent = false;
    h.cut = true;
    h.handup = NEVER;
    z.grip.held = false;
    z.grip.age = 0;
    sendHome(s);
    setState(h, 'air');
    s.emit({ type: 'fling', x: tx, y: z.grip.y, z: tz, yaw: h.yaw });
    return undefined;
  },
  // Both hands on a hook and a long way down. A tap lets go by itself at the
  // best moment. Held, he swings until the button comes up, and an early let-go
  // waits until he is moving the way he is leaning.
  swing(s, h, dt) {
    const g = h.swing;
    const { hook } = g;
    const lean = s.stick.x * g.dx + s.stick.z * g.dz;
    if (s.stick.m > 0.4 && lean > -0.3) {
      const turn = wrapAngle(atan2(s.stick.x, s.stick.z) - atan2(g.dx, g.dz));
      const yaw = atan2(g.dx, g.dz) + sign(turn) * min(abs(turn), SWING.turn * dt);
      g.dx = sin(yaw);
      g.dz = cos(yaw);
    }
    const stiff = max(0, abs(g.a) - SWING.most) * 90 * sign(g.a);
    g.w -= (SWING.pull / SWING.yarn * sin(g.a) + stiff) * dt;
    // He pumps. The swing never dies.
    const least = sqrt(max(0, 2 * SWING.pull / SWING.yarn * (cos(g.a) - cos(SWING.most))));
    if (abs(g.w) < least) g.w = least * (sign(g.w) || 1);
    g.a += g.w * dt;
    if (!s.input.handHeld) g.free = true;
    if (s.buffer.jump > 0) {
      s.buffer.jump = 0;
      g.free = g.hop = true;
    }
    const k = min(1, h.age / 0.12);
    const out = sin(g.a) * SWING.yarn;
    h.x = mix(g.x, hook.x + g.dx * out, k);
    h.y = mix(g.y, hook.y - cos(g.a) * SWING.yarn, k);
    h.z = mix(g.z, hook.z + g.dz * out, k);
    g.x += h.vx * dt;
    g.y += h.vy * dt;
    g.z += h.vz * dt;
    const v = g.w * SWING.yarn;
    h.vx = g.dx * v * cos(g.a) + hook.vx;
    h.vz = g.dz * v * cos(g.a) + hook.vz;
    h.vy = v * sin(g.a);
    const back = lean < -0.4;
    h.yaw = atan2(g.dx, g.dz);
    if (!g.free) return;
    const way = back ? -1 : 1;
    if (g.w * way <= 0 || g.a * way < (g.hop ? 0.2 : SWING.let)) return;
    const a = max(0.5, min(0.8, abs(g.a)));
    const go = SWING.out * (1 + 0.5 * FLOW.legs * s.flow);
    h.vx = way * g.dx * go * cos(a) + hook.vx;
    h.vz = way * g.dz * go * cos(a) + hook.vz;
    h.vy = go * sin(a) + SWING.lift;
    hook.held = false;
    fling(s, h, 'hook');
    h.soar = true;
  },
  // One fist over a cable, the other one free. The cable does the running.
  cable(s, h, dt) {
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
  },
  // Walk back between the posts while the yarn stretches. Let go to fly.
  sling(s, h, dt) {
    const g = h.gate;
    const load = h.stretch;
    if (s.input.handHeld) {
      h.stretch = min(1, load + dt / SLING.load);
      if (Math.floor(load * 6) !== Math.floor(h.stretch * 6)) {
        s.emit({ type: 'slingPull', x: h.x, y: h.y, z: h.z, power: h.stretch });
      }
    }
    const back = ease(h.stretch) * (g.back ?? SLING.back) + 0.03 * sin(70 * s.time) * h.stretch;
    h.x = g.x - g.dx * back;
    h.z = g.z - g.dz * back;
    h.y = g.y;
    h.yaw = atan2(g.dx, g.dz);
    if (s.input.handHeld) return;
    if (g.duel && h.stretch < 0.92) {
      h.stretch = max(0, load - dt * 0.8);
      return;
    }
    if (h.stretch < SLING.least) {
      sendHome(s);
      h.stretch = 0;
      setState(h, 'ground');
      return;
    }
    h.flight = { x: h.x, y: h.y, z: h.z, to: g.to, arc: g.arc, time: g.time };
    g.release?.();
    h.stretch = 0;
    h.floor = null;
    h.air = 0;
    h.spent = false;
    sendHome(s);
    setState(h, 'fly');
    s.emit({ type: 'slingGo', x: g.x, y: g.y + 1, z: g.z, yaw: h.yaw });
    s.learn('sling');
  },
  fly(s, h, dt) {
    const { x, y, z, to, arc, time } = h.flight;
    const u = min(1, h.age / time);
    const px = h.x;
    const py = h.y;
    const pz = h.z;
    h.x = mix(x, to.x, u);
    h.z = mix(z, to.z, u);
    h.y = mix(y, to.y, u) + 4 * arc * u * (1 - u);
    h.vx = (h.x - px) / dt;
    h.vy = (h.y - py) / dt;
    h.vz = (h.z - pz) / dt;
    h.air = h.age;
    if (u < 1) return;
    const f = floorAt(s.solids, h.x, h.z, h.y, PIP.foot, 0.6, under);
    h.vx *= 0.35;
    h.vz *= 0.35;
    h.cut = true;
    if (f) land(s, h, f.solid, f.y);
    else setState(h, 'air');
  },
  ride(s, h, dt) {
    const a = h.taxi;
    h.sway = (h.sway || 0) + (s.stick.across * 3.4 - (h.sway || 0) * 1.1) * dt * 2.2;
    a.pull = h.sway;
    h.x = a.x;
    h.y = a.y - 2.02;
    h.z = a.z;
    h.vx = a.vx;
    h.vz = a.vz;
    h.vy = 0;
    h.yaw += wrapAngle(a.course - h.yaw) * min(1, dt * 6);
    if (a.arrived || (s.buffer.jump > 0 && h.age > 0.5)) {
      s.buffer.jump = 0;
      h.sway = 0;
      a.rider = false;
      sendHome(s);
      h.air = 0.1;
      h.spent = false;
      h.cut = true;
      h.vy = a.arrived ? 2 : 7;
      setState(h, 'air');
    }
  },
  // Heels in, both mittens on the knob. Pulling away helps.
  tug(s, h, dt) {
    const t = h.tugging;
    const push = -(s.stick.x * t.dx + s.stick.z * t.dz);
    t.p = min(1, t.p + dt / TUG.time * (1 + 0.7 * max(0, push)));
    h.stretch = t.p;
    h.yaw = atan2(t.dx, t.dz);
    const back = 0.5 * ease(t.p);
    h.x = t.x - t.dx * back;
    h.z = t.z - t.dz * back;
    t.pull?.(t.p);
    if (t.p < 1) return;
    h.stretch = 0;
    h.vx = -t.dx * 3;
    h.vz = -t.dz * 3;
    sendHome(s);
    // A knob can be caught in mid-air as well.
    setState(h, h.floor ? 'ground' : 'air');
    s.emit({ type: 'yank', x: t.target.x, y: t.target.y, z: t.target.z, yaw: h.yaw });
    s.learn('grab');
    t.done();
  },
  hurt(s, h, dt) {
    h.soar = false;
    moveFree(s, h, dt);
    if (h.age >= PIP.hurt && h.state === 'hurt') setState(h, h.floor ? 'ground' : 'air');
  },
  dead(s, h, dt) {
    h.vx *= 0.94;
    h.vz *= 0.94;
    h.vy = max(-PIP.fallMax, h.vy - PIP.down * dt);
    h.x += h.vx * dt;
    h.z += h.vz * dt;
    const f = floorAt(s.solids, h.x, h.z, h.y, PIP.foot, 0.3, under);
    h.y += h.vy * dt;
    if (f && h.y < f.y) {
      h.y = f.y;
      h.vy = 0;
    }
  },
  // Off the edge. Iris out, lose a bead, back to the last safe ground.
  fall(s, h, dt) {
    if (h.age < 0.52) {
      h.y += h.vy * dt;
      return;
    }
    if (h.hp <= 0) {
      setState(h, 'dead');
      h.age = 0.9;
      return;
    }
    Object.assign(h, h.safe, { vx: 0, vy: 0, vz: 0, carry: null, inv: PIP.mercy, spent: false, handup: NEVER });
    sendHome(s, true);
    h.floor = floorAt(s.solids, h.x, h.z, h.y, PIP.foot, 0.5, {})?.solid || null;
    setState(h, 'ground');
    h.land = 0;
    s.emit({ type: 'respawn', x: h.x, y: h.y, z: h.z });
    s.snapCamera();
  },
  win() {},
  rest(s, h) {
    if (s.stick.m > 0.2 || s.buffer.jump > 0 || s.buffer.hand > 0) setState(h, 'ground');
  },
};

function fling(s, h, kind) {
  h.air = 0.1;
  h.spent = false;
  h.cut = true;
  h.handup = NEVER;
  h.stall = 0;
  h.yaw = atan2(h.vx, h.vz);
  sendHome(s);
  setState(h, 'air');
  s.emit({ type: 'fling', kind, x: h.x, y: h.y + 1, z: h.z, yaw: h.yaw });
}

// The fist got there first. The rest of Pip arrives boots forward and uses
// what is left as a step.
function kick(s, z) {
  const h = s.hero;
  const { foe } = z.grip;
  const { dx, dz } = z;
  const m = s.stick.m > 0.4 ? 0.75 : 0;
  const fx = mix(dx, s.stick.x, m);
  const fz = mix(dz, s.stick.z, m);
  const l = hypot(fx, fz) || 1;
  foe.hit(s, { dmg: 3, big: true, kind: 'kick', yaw: atan2(dx, dz), x: foe.x, y: foe.y + foe.h * 0.6, z: foe.z });
  h.vx = fx / l * FOLLOW.on;
  h.vz = fz / l * FOLLOW.on;
  h.vy = FOLLOW.up;
  s.emit({ type: 'follow', x: foe.x, y: foe.y + foe.h * 0.6, z: foe.z, yaw: h.yaw });
  fling(s, h, 'foe');
}

export function hurt(s, from, { push = 7.5, flat = false, dmg = 1 } = {}) {
  const h = s.hero;
  if (h.inv > 0 || h.hp <= 0 || SAFE.has(h.state) || s.status !== 'live') return false;
  h.hp = max(0, h.hp - dmg);
  h.inv = PIP.mercy;
  h.charged = 0;
  // On a cable it costs a bead, never the grip. There is nothing below.
  if (h.state === 'cable' && h.hp > 0) {
    h.hits = (h.hits || 0) + 1;
    s.freeze = max(s.freeze, 0.05);
    s.emit({ type: 'hurt', x: h.x, y: h.y + 0.9, z: h.z, yaw: h.yaw, power: dmg });
    return true;
  }
  h.stretch = 0;
  if (h.carry) spill(s, h);
  const a = from ? atan2(h.x - from.x, h.z - from.z) : h.yaw + PI;
  h.vx = sin(a) * push;
  h.vz = cos(a) * push;
  h.vy = flat ? 2 : 6.4;
  h.floor = null;
  h.coyote = 0;
  h.air = 0;
  h.spent = false;
  h.cut = true;
  h.flat = flat ? 0.5 : 0;
  h.hits = (h.hits || 0) + 1;
  sendHome(s);
  s.freeze = max(s.freeze, 0.07);
  s.emit({ type: 'hurt', x: h.x, y: h.y + 0.9, z: h.z, yaw: a, power: dmg });
  if (h.hp <= 0) {
    setState(h, 'dead');
    s.emit({ type: 'dead', x: h.x, y: h.y, z: h.z });
  } else setState(h, 'hurt');
  return true;
}

// Whatever was overhead goes its own way.
function spill(s, h) {
  if (h.carry.kind === 'bully') letGo(s);
  else s.drop(h);
}

export function clapping(h) {
  return h.clap < CLAP.window && h.caught > h.clap;
}

function clap(s, h) {
  h.clap = 0;
  h.clapWait = CLAP.miss;
  s.buffer.clap = 0;
  if (h.state === 'air') h.vy = max(h.vy, -0.6);
  dropMitts(s, 'clap');
  s.emit({ type: 'clap', x: h.x, y: h.y + 0.95, z: h.z, yaw: h.yaw });
  s.flip();
}

// A blow landed between the palms.
// A caught blow goes into his mitts and comes back as one enormous punch. A
// caught thing is its own reward: it goes back where it came from.
export function caughtBlow(s, from, thing = false) {
  const h = s.hero;
  // Somebody small enough is not a blow. He is a thing.
  const light = !thing && !!from?.kind && small(from);
  h.caught = 0;
  h.clapWait = CLAP.hit;
  h.charged = thing || light ? 0 : CLAP.charge;
  h.catches = (h.catches || 0) + 1;
  h.inv = max(h.inv, 0.32);
  s.freeze = max(s.freeze, CLAP.stop);
  if (from) h.yaw = atan2(from.x - h.x, from.z - h.z);
  s.emit({ type: 'catch', x: h.x, y: h.y + 0.95, z: h.z, yaw: h.yaw, power: h.catches });
  if (light) haul(s, from);
  else if (!thing) s.emit({ type: 'bigmitts', x: h.x, y: h.y, z: h.z });
  s.learn('clap');
}

export function tickPip(s, dt) {
  const h = s.hero;
  h.age += dt;
  h.land += dt;
  h.handup += dt;
  h.clap += dt;
  h.caught += dt;
  h.punch[0] += dt;
  h.punch[1] += dt;
  h.inv = max(0, h.inv - dt);
  h.flat = max(0, h.flat - dt);
  h.aim = max(0, (h.aim || 0) - dt);
  h.charged = max(0, h.charged - dt);
  h.clapWait = max(0, (h.clapWait || 0) - dt);
  if (s.buffer.clap > 0 && h.clapWait <= 0 && isFree(h) && !h.carry) clap(s, h);
  if (isFree(h)) moveFree(s, h, dt);
  else states[h.state](s, h, dt);
  trackSafe(s, h, dt);
  const f = floorAt(s.solids, h.x, h.z, h.y, 0.12, 0.3, under);
  h.groundY = f ? f.y : h.y - 60;
  h.below = f ? f.solid : null;
  const drop = s.killY();
  if (h.y < drop && h.state !== 'fall' && h.state !== 'dead' && h.state !== 'fly') {
    h.hp--;
    h.falls = (h.falls || 0) + 1;
    if (h.carry) spill(s, h);
    sendHome(s, true);
    setState(h, 'fall');
    s.emit({ type: 'fall', x: h.x, y: h.y, z: h.z });
  }
}

export function startZip(s, grip) {
  const h = s.hero;
  const dx = grip.x - h.x;
  const dz = grip.z - h.z;
  const l = hypot(dx, dz) || 1;
  h.zip = { grip, dx: dx / l, dz: dz / l };
  h.floor = null;
  h.yaw = atan2(dx, dz);
  grip.held = true;
  setState(h, 'zip');
  dropMitts(s, 'latch', grip);
  s.emit({ type: 'zip', x: h.x, y: h.y + 0.9, z: h.z, yaw: h.yaw });
  s.learn('grab');
}

function startSwing(s, z) {
  const h = s.hero;
  const hook = z.grip;
  const along = (h.x - hook.x) * z.dx + (h.z - hook.z) * z.dz;
  const a = atan2(along, hook.y - h.y);
  const speed = max(SWING.enter, hypot(h.vx, h.vz) * 0.5);
  h.swing = { hook, dx: z.dx, dz: z.dz, a, w: speed / SWING.yarn, x: h.x, y: h.y, z: h.z, free: false, hop: false };
  h.vx *= 0.5;
  h.vy *= 0.5;
  h.vz *= 0.5;
  setState(h, 'swing');
  s.emit({ type: 'hook', x: hook.x, y: hook.y, z: hook.z, yaw: h.yaw });
}

function startCable(s, cable, at) {
  const h = s.hero;
  const l = cable.at(at, { cable, s: at });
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

// One tap in the air: the fist flies, holds on, and Pip comes after it.
export function follow(s, foe) {
  startZip(s, {
    kind: 'foe', foe, held: false,
    get x() { return foe.x; },
    get y() { return foe.y + foe.h * 0.6; },
    get z() { return foe.z; },
  });
}

export function startTug(s, target) {
  const h = s.hero;
  const dx = target.x - h.x;
  const dz = target.z - h.z;
  const l = hypot(dx, dz) || 1;
  h.tugging = { target, p: 0, dx: dx / l, dz: dz / l, x: h.x, z: h.z, pull: target.pull, done: target.done };
  h.vx = h.vy = h.vz = 0;
  setState(h, 'tug');
  dropMitts(s, 'latch', target);
  s.emit({ type: 'tug', x: target.x, y: target.y, z: target.z });
}

export function startSling(s, gate) {
  const h = s.hero;
  h.gate = gate;
  h.stretch = 0;
  h.vx = h.vy = h.vz = 0;
  setState(h, 'sling');
  dropMitts(s, 'post', gate);
}

export function startRide(s, imp) {
  const h = s.hero;
  h.taxi = imp;
  h.floor = null;
  h.sway = 0;
  imp.rider = true;
  setState(h, 'ride');
  dropMitts(s, 'boots', imp);
  s.emit({ type: 'zip', x: h.x, y: h.y + 1, z: h.z, yaw: h.yaw });
  s.learn('grab');
}

export { HEIGHTS };
