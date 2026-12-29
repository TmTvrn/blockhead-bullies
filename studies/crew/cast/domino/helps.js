// What domino needs for later: two little ones, who bring him his belly door back and then never leave his row alone.
//   change   he hides behind his arms; one of them drags the door past his toes, it goes up onto one barrel only and
//     hangs askew. He stands one plate up; the little one tips it over. That was allowed.
//   helps    the row, and the smallest gives the push
import * as T from 'three';
import { clamp01 } from '../../../../game/src/core/math.js';
import { little, blend, hop, push, walk } from '../../kit/little.js';
import { ramp } from '../../kit/acting/pieces.js';
import { change, flight, hauled, THROW } from '../../kit/change.js';
const { sin, PI, abs } = Math;
export const CROOKED = 0.15,
  AJAR = 0.24;
const SIZE = 1.55;
export const STANDS = { x: -2.55, z: 3.45, a: -PI / 2 };
export function helpers(parts) {
  const kids = little(2);
  parts.push({ node: 'all', mesh: kids, name: 'little ones' });
  return kids;
}
const WAY = {
    from: [5.0, 4.1],
    to: [0.0, 3.5],
    front: 1.75,
    home: [[-1.25, 3.6, -PI / 2 + 0.25]],
    size: SIZE,
    tall: 1,
  },
  A = new T.Matrix4(),
  B = new T.Matrix4(),
  R = new T.Matrix4();
export { change };
// The door on its lower edge on the floor, `s` seconds into the change; then up to `home`, where it belongs. Its hinge
// side is his left.
export function door(s, home, out) {
  const c = change(s),
    { x, z } = hauled(s, WAY),
    t = 0.1 * c.tug + 0.05 * (1 - c.fly) * (s > 1.2 ? 0 : 1);
  A.makeRotationZ(t)
    .setPosition(x + 1.02, 1.05 + 1.9 * sin(t), z)
    .multiply(R.makeRotationX(-0.12));
  return s < THROW ? out.copy(A) : flight(A, B.copy(home), c.fly, 0.55, 0, out);
}
export function changing(kids, s) {
  const [a] = hauled(s, WAY).kids,
    poke = ramp(2.62, 2.74, s) * (1 - ramp(2.86, 2.95, s));
  let one = blend(a, { ...a, ...push(0.8), x: a.x - 0.25 }, poke);
  if (poke > 0 && poke < 0.99 && s < 2.8) one = { ...one, ...walk(poke * 0.3, SIZE), rx: one.rx };
  {
    const k = ramp(2.92, 3.04, s);
    one.yaw += k * 1.7;
    one.x += 0.15 * k;
  }
  // The other one does not trust it yet: he looks round the corner of the picture, and comes for the hop.
  const j = (s - 3.02) / 0.29,
    near = ramp(2.2, 2.8, s),
    two = {
      x: 5.4 - 0.6 * near,
      z: 1.7 + 0.5 * near,
      yaw: -0.75 + 0.6 * near,
      size: SIZE * 0.86,
      mood: s < 2.9 ? 'wide' : 'open',
      look: [-0.5 + 0.3 * near, 0.3],
      arms: [0.4, 0.8 * (1 - near), 0.4, 0.8 * (1 - near)],
      ...(near > 0 && near < 1 ? walk(near * 0.8, SIZE) : {}),
    };
  kids.show(one, j > 0 && j < 2 ? { ...two, ...hop(j, j < 1 ? 0.7 : 0.4) } : two);
}
// The plate he stands up for them: how far it has tipped, 0 .. 1.
export const tips = (s) => clamp01((s - 2.8) / 0.22) ** 2;
// s: second in the round of 4. He walks up, pushes, steps back; both watch it run; both jump when the last one falls;
// then they watch the plates get up again.
export function helping(kids, s) {
  const go = ramp(0.1, 0.5, s) * (1 - ramp(0.8, 1.15, s)),
    shove = ramp(0.45, 0.6, s) * (1 - ramp(0.68, 0.85, s)),
    run = clamp01((s - 0.7) / 1.0),
    back = clamp01((s - 2.6) / 1.0),
    eye = s < 0.7 ? 0 : s < 2.5 ? run : 1 - back,
    j = [(s - 1.74) / 0.3, (s - 1.66) / 0.3],
    jump = (p, u) => (u > 0 && u < 3 ? { ...p, ...hop(u, [0.75, 0.6, 0.4][Math.floor(u)]) } : p),
    moves = (s > 0.1 && s < 0.5) || (s > 0.8 && s < 1.15);
  let a = {
    x: -5.75 + 0.62 * go,
    z: 2.0 + 0.32 * go,
    yaw: 0.85 + 0.2 * go,
    size: SIZE,
    look: [0.9 * (1 - 2 * abs(eye - 0.5)) + 0.3 * go, 0.05],
    mood: s > 0.85 && s < 1.7 ? 'wide' : 'open',
    mouth: 0.3,
  };
  if (moves) a = { ...a, ...walk(go * 0.7, SIZE) };
  a = blend(a, { ...a, ...push(0.9) }, shove);
  const flinch = ramp(1.45, 1.55, s) * (1 - ramp(1.62, 1.7, s)),
    b = {
      x: 5.55 + 0.35 * flinch,
      z: 2.1,
      yaw: -0.85,
      size: SIZE * 0.86,
      ...(s > 2.6 && s < 3.6
        ? { look: [-0.9 + 1.2 * back, 0], mood: 'open' }
        : { look: [-0.9 + 0.7 * run * (s < 2.6 ? 1 : 0), -0.1], mood: s > 0.85 && s < 1.7 ? 'wide' : 'open' }),
      arms: [0.3 + flinch, 1.2 * flinch, 0.3 + flinch, 1.2 * flinch],
      sq: 0.12 * flinch,
      mouth: flinch > 0.3 ? -0.8 : 0.3,
    };
  kids.show(jump(a, j[0]), jump(b, j[1]));
}
