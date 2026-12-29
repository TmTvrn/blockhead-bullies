// The moment he changes sides, 3.6 s, the same for everybody: a little one drags over what he lost. He flinches; nothing happens. It goes on a bit crooked. He tries his job once, shy, and the little one hops.
//   change(s) -> numbers from 0 to 1 for his own acting. All of them are 0 at both ends, except drag, fly, on, hang, proud, which stay 1.
//     drag    how far the part has come over the floor, in three tugs      tug      how hard they pull just now
//     flinch  he makes himself small, eyes shut (.35 .. 1.2 s)              peek     one eye opens: nobody hits him (1.2 .. 1.6)
//     heave   the little ones bend under the part                          fly      from the floor to where it belongs
//     jolt    the knock when it lands, once                                hang     the same as `on`, but overshoots and swings out: multiply his crooked angle by it
//     amazed  he looks at it (2.0 .. 2.5)                                  shy      he tries his job once (2.45 .. 3.0)       proud    and likes it (3.0 ..)
//   hauled(s, o) -> { x, z, kids: [pose, pose] }     the way of the part over the floor and the poses of one or two little ones for kit/little.js:
//     o = { from: [x, z], to: [x, z], front, back,   the part's way; how far from its middle they hold it, in front (pulling) and behind (pushing, leave out for one alone)
//           him: [x, z], home: [[x, z, yaw], ...],   where he stands; where they end up and hop
//           size, late: 0, off: [x, z], tall: 1 }     late: seconds later than the others (a second part); off: where to throw from, measured from `to`; tall: height of his face over them, for their eyes
//   patted(s, o) -> pose   for one who has nothing to carry: he only walks up and pats him. o = { from, to, home, him, size }
//   flight(a, b, u, high, turns, out)   Matrix4 from a to b in a bow, `turns` whole turns round his x axis
// What he lost stays crooked for good. That is how one sees who has changed sides: use the same angle in helps, without `hang`.
import * as T from 'three';
import { blend, hop, pull, push, walk } from './little.js';
const { sin, exp, PI, min, max, hypot, atan2 } = Math,
  clamp = (x) => max(0, min(1, x)),
  soft = (a, b, x) => {
    x = clamp((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  },
  span = (s, a, b, c, d) => soft(a, b, s) * (1 - soft(c, d, s));
export const LONG = 3.6,
  ON = 1.98,
  TUGS = [
    [0.05, 0.4],
    [0.45, 0.8],
    [0.85, 1.2],
  ],
  THROW = 1.66;
const way = (s) => TUGS.reduce((n, [a, b]) => n + soft(a, b, s) / TUGS.length, 0);
export function change(s) {
  const after = s - ON;
  return {
    drag: way(s),
    tug: max(...TUGS.map(([a, b]) => sin(PI * clamp((s - a) / (b - a))))),
    flinch: span(s, 0.28, 0.44, 1.5, 1.78),
    peek: span(s, 1.16, 1.24, 1.56, 1.66),
    heave: span(s, 1.46, 1.58, THROW, THROW + 0.08),
    fly: clamp((s - THROW) / (ON - THROW)),
    on: s >= ON ? 1 : 0,
    jolt: after > 0 ? exp(-after * 7) * min(1, after / 0.04) : 0,
    hang: after < 0 ? 0 : 1 + 0.9 * exp(-after * 4.2) * sin(after * 17),
    amazed: span(s, ON + 0.04, ON + 0.14, 2.36, 2.52),
    shy: span(s, 2.45, 2.62, 2.92, 3.08),
    proud: soft(2.98, 3.16, s),
  };
}
const turn = (a, b, k) => {
  let d = (b - a) % (2 * PI);
  if (d > PI) d -= 2 * PI;
  if (d < -PI) d += 2 * PI;
  return a + d * k;
};
export function hauled(
  s,
  { from, to, front = 1, back, him = [0, 0], home = [], size = 1.3, late = 0, off = [0, 0], tall = 1 },
) {
  s = max(0, min(s, LONG));
  const u = s < THROW + 0.3 ? s - late * (1 - soft(1.2, 1.5, s)) : s,
    c = change(u),
    dx = to[0] - from[0],
    dz = to[1] - from[1],
    far = hypot(dx, dz) || 1,
    X = dx / far,
    Z = dz / far,
    x = from[0] + dx * c.drag,
    z = from[1] + dz * c.drag;
  const kid = (sign, dist, i) => {
    const px = x + X * dist * sign,
      pz = z + Z * dist * sign,
      yaw = atan2(-X * sign, -Z * sign),
      ex = to[0] + X * dist * sign,
      ez = to[1] + Z * dist * sign,
      tx = ex + off[0],
      tz = ez + off[1],
      up = atan2(him[0] - tx, him[1] - tz),
      [hx, hz, hy = 0.3] = home[i] ?? [tx, tz, up];
    const work = {
      x: px,
      z: pz,
      yaw,
      ...walk(c.drag * far, size),
      ...(sign > 0 ? pull : push)(0.55 + 0.45 * c.tug),
      size,
    };
    // Nothing happens? They look up at him.
    const wait = {
      x: ex,
      z: ez,
      yaw: turn(yaw, up, 0.6),
      look: [0, 0.4 + 0.6 * tall],
      mood: 'wide',
      arms: [0.3, 0.9, 0.3, 0.9],
      mouth: 0,
      rz: 0.1 * sign,
      size,
    };
    const bend = {
        x: tx,
        z: tz,
        yaw: up,
        sq: 0.26,
        rx: 0.12,
        arms: [0.3, 1.3, 0.3, 1.3],
        mood: 'squeezed',
        mouth: -0.6,
        size,
      },
      high = clamp((s - THROW) / 0.36),
      toss = {
        x: tx,
        z: tz,
        yaw: up,
        y: 1.0 * size * high * (1 - high) * 4 * 0.45,
        sq: -0.14 * sin(PI * high),
        arms: [2.7, 0.2, 2.7, 0.2],
        mood: 'open',
        look: [0, 1],
        mouth: 1,
        size,
      };
    let p = blend(work, wait, soft(1.14, 1.26, u));
    p = blend(p, { ...bend, step: 0, amp: 0 }, soft(1.42, 1.58, s));
    p = blend(p, toss, soft(THROW, THROW + 0.1, s));
    const off_ = hypot(hx - tx, hz - tz),
      g = soft(ON + 0.12, ON + 0.62, s);
    if (s > ON) {
      const see = {
        x: tx + (hx - tx) * g,
        z: tz + (hz - tz) * g,
        yaw: turn(up, hy, soft(ON + 0.4, ON + 0.75, s)),
        look: [sign * 0.1, 0.9 * (1 - soft(2.9, 3.0, s))],
        mood: s < 2.94 ? 'wide' : 'open',
        mouth: 0.2,
        arms: [0.5, 0.5, 0.5, 0.5],
        size,
        ...(g > 0 && g < 1 ? walk(g * off_, size, 0.16) : {}),
      };
      p = blend(p, see, soft(ON, ON + 0.12, s));
    }
    const n = 2.94 + 0.06 * i,
      j = (s - n) / 0.3;
    if (j > 0 && j < 2) {
      const h = hop(j, j < 1 ? 0.7 : 0.42);
      p = { ...p, ...h, y: h.y * size, look: [0, 0.4], mood: h.mood };
    }
    return p;
  };
  const kids = [kid(1, front, 0)];
  if (back !== undefined) kids.push(kid(-1, back, 1));
  return { x, z, kids };
}
// He comes a few steps, he comes closer, he pats him: tap, tap, tap. That is all.
export function patted(s, { from, to, him = [0, 0], home, size = 1.3 }) {
  const dx = to[0] - from[0],
    dz = to[1] - from[1],
    far = hypot(dx, dz),
    k = 0.7 * soft(0.05, 0.75, s) + 0.3 * soft(1.2, 1.5, s),
    yaw = atan2(him[0] - to[0], him[1] - to[1]),
    moving = (s > 0.05 && s < 0.75) || (s > 1.2 && s < 1.5),
    tap = span(s, 1.5, 1.6, 2.2, 2.35),
    [hx, hz, hy] = home ?? [...to, yaw],
    g = soft(2.35, 2.75, s),
    [x, z] = [from[0] + dx * k, from[1] + dz * k],
    go = hypot(hx - to[0], hz - to[1]);
  let p = {
    x: x + (hx - to[0]) * g,
    z: z + (hz - to[1]) * g,
    yaw: turn(yaw, hy, g),
    size,
    ...(moving ? walk(k * far, size) : g > 0 && g < 1 ? walk(g * go, size) : {}),
    look: [0, 0.8],
    mood: s > 0.75 && s < 1.2 ? 'wide' : 'open',
    mouth: s > 2 ? 0.6 : 0.1,
    arms: [0.3, 1.4 * tap + 0.45 * tap * sin((s - 1.5) * 27), 0.3, 0.2],
    rx: 0.08 * tap,
  };
  const j = (s - 2.94) / 0.3;
  if (j > 0 && j < 2) {
    const h = hop(j, j < 1 ? 0.7 : 0.42);
    p = { ...p, ...h, y: h.y * size, look: [0, 0.4] };
  }
  return p;
}
const p0 = new T.Vector3(),
  p1 = new T.Vector3(),
  s0 = new T.Vector3(),
  q0 = new T.Quaternion(),
  q1 = new T.Quaternion(),
  qx = new T.Quaternion(),
  AX = new T.Vector3(1, 0, 0);
export function flight(a, b, u, high = 1, turns = 0, out = new T.Matrix4()) {
  a.decompose(p0, q0, s0);
  b.decompose(p1, q1, s0);
  u = clamp(u);
  p0.lerp(p1, u);
  p0.y += 4 * high * u * (1 - u);
  q0.slerp(q1, u);
  if (turns) q0.multiply(qx.setFromAxisAngle(AX, turns * 2 * PI * u));
  return out.compose(p0, q0, s0.set(1, 1, 1));
}
