// The big bubble: where it is, what it looks like, and how its skin wobbles from the way its middle really speeds up.
// P.ball, the big bubble, or null:
//   r, d        its radius, and how far its lowest point hangs under the middle (r if nothing is said)
//   re, pinch   how wide it is open below, how far the neck is closed
//   a, flat     long or flat
//   thin        how far the skin is stretched
// and where it is: `up` it sits on his mouthpiece; `on` a place in the space of his hood, `drop` lower; else x, y, z. `hug`: he is inside. `follow`: so high over his finger.
import * as T from 'three';
import { mix } from '../../../../game/src/core/math.js';
import { run, springOf } from '../../kit/springs.js';
import { loose } from './places.js';
import { ringless } from './pose.js';
const { abs, cos, max, min, sin } = Math;

export const newWobble = () => ({
  a: springOf(10.5, 0.085, 0, 0.24), // long or flat
  b: springOf(12, 0.07, 0, 0.2), // oval from above
  c: springOf(8.5, 0.09, 0, 0.34), // leaning to z and to x
  s: springOf(8.1, 0.09, 0, 0.34),
  e: springOf(16, 0.08, 0, 0.16), // like an egg
});
// `seen` = pictures without a jump: from the first comes a speed, from the second a push.
export const newSkin = () => ({ on: false, r: 1, seen: 0, at: new T.Vector3(), speed: new T.Vector3() });

// Only for the length of one call.
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  at = V(),
  way = V(),
  now = V(),
  speed = V(),
  push = V(),
  v = V();
const DOWN = V(0, -1, 0);

// Sitting on his ring: the neck hangs on the mouth, the rest stands up over it. The answer is how far.
function sitOnRing({ P: { ball }, at: joints, mouth, upwards }, d, turn) {
  way
    .copy(upwards)
    .lerp(v.set(0, 1, 0), 0.35)
    .normalize();
  if (ball.on) {
    way.fromArray(ball.on).applyMatrix4(joints.hood).sub(mouth);
    d = way.length();
    way.normalize();
  }
  at.copy(mouth).addScaledVector(way, d).addScaledVector(upwards, -0.06);
  turn.setFromUnitVectors(DOWN, v.subVectors(mouth, at).addScaledVector(upwards, -0.06).normalize());
  return d;
}
// So much of `d` it needs over the floor.
function over({ a, hug }, wobble) {
  if (a !== undefined) return 1 + 0.6 * (max(-0.75, a + wobble.a.x) + abs(wobble.e.x) + 0.03);
  if (hug) return 1.02 + 1.25 * max(0, wobble.a.x) * (1 - 0.68 * hug) + 0.1 * (1 - hug);
  return 1.1;
}
function float({ P: { ball }, at: joints, wobble }, r, d) {
  at.set(ball.x, ball.y, ball.z);
  if (ball.hug) at.lerp(v.set(0, 1.2, 0.1).applyMatrix4(joints.body), ball.hug);
  at.y = max(at.y, d * over(ball, wobble) + 0.02);
  const { follow } = ball;
  if (follow === null || follow === undefined) return;
  at.set(-0.18, 1.04, 0.05).applyMatrix4(joints.handL);
  at.y = at.y + r + follow + 0.02;
}
// The small one that always sits on his ring, unless it has just come off.
function domeOf(him) {
  const { dome, goo } = him.P,
    full = dome * (1 + 0.45 * (goo + loose(him, 'goo') - 0.16));
  return { up: 1, r: mix(0.52, 1.24, full), d: mix(-0.25, 0.86, full), re: 0.7, flat: -0.08 * min(1, dome) };
}

export function layBubble(him) {
  const { P, me, skin, wobble } = him,
    { mesh } = me.skin,
    { t } = P;
  if (!P.ball && P.dome > 0.04 && !(P.ringOff > 0)) P.ball = domeOf(him);
  const { ball } = P;
  mesh.visible = skin.on = !!ball && P.burst < 0;
  if (!skin.on) return;
  const { r, re = 0, pinch = 0, thin = 0, flat = 0, hug = 0 } = ball;
  let { d = r } = ball;
  if (ball.up) d = sitOnRing(him, d, mesh.quaternion);
  else if (ball.on) {
    at.fromArray(ball.on).applyMatrix4(him.at.hood);
    at.y = max(r * 1.25, at.y - ball.drop);
    mesh.quaternion.setFromUnitVectors(DOWN, v.set(0, 1, 0));
  } else {
    float(him, r, d);
    mesh.quaternion.identity();
  }
  mesh.position.copy(at);
  const o = 1 - 0.68 * hug,
    i = 0.022 * P.calm; // it is never quite still
  me.skin.shape({
    r,
    d,
    re: ringless(him) ? re * 0.66 : re,
    pinch,
    thin,
    a: max(-0.75, flat + (ball.a ?? 0) + o * wobble.a.x) + i * sin(t * 6.1),
    b: o * wobble.b.x + i * sin(t * 7.7 + 1),
    c: o * wobble.c.x + i * sin(t * 4.3),
    s: o * wobble.s.x + i * cos(t * 3.9),
    e: o * wobble.e.x + 0.5 * i * sin(t * 9.1),
  });
  skin.r = r;
}

// Time passes. `root` = where he stands.
export function wobbleOn({ me, skin, wobble }, dt, root) {
  push.set(0, 0, 0);
  if (skin.on) {
    now.copy(me.skin.mesh.position).add(root);
    if (skin.seen && now.distanceTo(skin.at) < 30 * dt + 0.3) {
      speed.copy(now).sub(skin.at).divideScalar(dt);
      if (skin.seen > 1)
        push
          .copy(speed)
          .sub(skin.speed)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 120);
      skin.speed.copy(speed);
      skin.seen = 2;
    } else {
      skin.speed.set(0, 0, 0);
      skin.seen = 1;
    }
    skin.at.copy(now);
  } else {
    skin.seen = 0;
    for (const n in wobble) {
      wobble[n].x *= 0.8;
      wobble[n].v *= 0.8;
    }
  }
  const o = 0.16 / max(0.5, skin.r);
  run(wobble.a, dt, 0, -push.y * o);
  run(wobble.b, dt, 0, (abs(push.x) - abs(push.z)) * o * 0.3);
  run(wobble.c, dt, 0, push.z * o);
  run(wobble.s, dt, 0, push.x * o);
  run(wobble.e, dt, 0, push.y * o * 0.4);
}
