// Most states exist because a hand is holding something: a ledge, a grip, two
// posts, a doorknob. One function per state, called once a tick.
import { clamp01, ease, mix, wrapAngle } from '../../core/math.js';
import { CABLE, FLOW, FOLLOW, MITT, PIP, SLING, SWING, TUG } from '../tuning.js';
import { floorAt } from '../course/solids.js';
import { sendHome } from './mitts.js';
import { bounce, land, setState } from './body.js';
import { startCable, startRide, startSwing } from './hold.js';
import { hoist, moveFree, wire } from './run.js';

const { sin, cos, atan2, hypot, max, min, abs, sqrt, sign, PI } = Math;

const NEVER = Infinity;
const under = {};

export const states = {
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
