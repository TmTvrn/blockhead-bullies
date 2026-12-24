// Both hands on a hook and a long way down.
import { mix, wrapAngle } from '../../../core/math.js';
import { FLOW, SWING } from '../../tuning.js';
import { fling, setState } from '../body.js';

const { sin, cos, atan2, hypot, max, min, abs, sqrt, sign } = Math;

export function startSwing(s, z) {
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
  s.learn('hook');
}

// Both hands on a hook and a long way down. A tap lets go by itself at the
// best moment. Held, he swings until the button comes up, and an early let-go
// waits until he is moving the way he is leaning.
export function swing(s, h, dt) {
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
}
