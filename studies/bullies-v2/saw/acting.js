// Saw's moves. The original (game/src/actors/bullies/saw.js) played on a skeleton of plain wishes ("ghosts"): where the chest,
// the head, the middle of each blade and each boot want to be. Then the real joints reach for the wishes within what they can do,
// so nothing ever hangs in the air. Ghost lengths are rig units; numbers taken from the game are metres times U.
//   pose(state)   wishes from the state alone, any time, any order
//   tick(dt)      blades with momentum, the pull of the spinning wheels, springs, the key; then the joints reach again
import * as T from 'three';
import { SCALE } from '../rig.js';
import { ARM, BLADE, HULL, LEG, NECK, SLEEVE } from './model.js';
import { clickKey } from '../kit/hardware.js';
import { turnOf } from '../fx/swish.js';
import { KO, clamp01, clampSym, ease, mix, wrapAngle } from '../../../game/src/core/math.js';
import {
  PI,
  abs,
  beat,
  cos,
  half,
  max,
  min,
  now,
  pulse,
  recoil,
  sin,
  span,
} from '../../../game/src/actors/kit/curves.js';
import { jolt, push } from '../../../game/src/actors/kit/acts.js';
import { aloft, tumble } from '../../../game/src/actors/kit/body.js';
import { feel } from '../../../game/src/actors/kit/feel.js';
import { blender } from '../../../game/src/actors/kit/blend.js';
const { sqrt, exp, sign, hypot, acos, asin } = Math,
  U = 1 / SCALE,
  TAU = 2 * PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion();
const SOLE = LEG.ankle[1],
  TOE = 0.96,
  HEEL = -0.62,
  REST = [ARM.from[0] + ARM.rest + ARM.out, ARM.from[1]],
  RUN = 15.5,
  BITE = 0.05;
const none = Object.freeze({}),
  X = V(1, 0, 0),
  DOWN = V(0, -1, 0);
export function makeActing(me) {
  const J = me.joints,
    sides = [-1, 1],
    N = ['R', 'L'];
  // ---- the wishes
  const ghost = (parent) => {
    const o = new T.Object3D();
    parent?.add(o);
    return o;
  };
  const body = ghost(),
    hull = ghost(body),
    neck = ghost(hull),
    blade = sides.map(() => ghost(hull)),
    boot = sides.map(() => ghost(body));
  blade.forEach((b) => (b.rotation.order = 'ZYX'));
  const blend = blender(body, KO.regular),
    c = { extra: none, yaw: 0, reduce: false };
  // `free`: he does not stand. `w`: how fast the blades want to turn, `off`: how far they have left their axles.
  const F = {
    t: 0,
    k: 'idle',
    p: 0,
    free: false,
    w: [0, 0],
    off: 0,
    mood: 'idle',
    roll: 0,
    look: [0, 0],
    glow: 0,
    dizzy: 0,
    haste: 4,
  };
  // ---- what has weight
  const S = {
    ticked: false,
    spin: [1.79, 1.79],
    turn: [0, 0],
    was: [V(), V()],
    tip: [V(), V()],
    tipV: [V(), V()],
    known: false,
    back: 0,
    backV: 0,
    side: 0,
    sideV: 0,
    hurt: 0,
    nod: V(),
    nodV: V(),
    hullWas: V(),
    hullV: V(),
    key: 0,
    keyV: 1,
    at: V(),
    speed: 0,
    moved: false,
    age: 0,
    phase: '',
    shake: 0,
    planted: [true, true],
  };
  me.live = { spin: [0, 0], grind: [0, 0], dash: 0, dizzy: 0 };
  // For whoever hangs something on a blade: middle, axis and lowest point in world metres, renewed with every pose.
  me.blades = sides.map((d, i) => ({
    side: d,
    joint: J['blade' + N[i]],
    bite: J['bite' + N[i]],
    radius: BLADE.r,
    metres: BLADE.r * SCALE,
    thick: BLADE.half * 2,
    teeth: BLADE.teeth,
    spin: 0,
    touch: 0,
    middle: V(),
    axis: V(d),
    contact: V(),
    rim: V(),
  }));

  // ---- wishes for a leg: standing on the spot, or swinging free from the hip
  const v0 = V(),
    v1 = V(),
    v2 = V(),
    v3 = V(),
    q0 = Q(),
    q1 = Q(),
    e0 = new T.Euler();
  // Sole flat at x, z. With a pitch he rolls over his toe (+) or stands on his heel (-); that edge stays where it is.
  function plant(i, x, z, pitch = 0, yaw = 0, y = 0) {
    const o = boot[i],
      edge = pitch > 0 ? TOE : HEEL,
      s = sin(pitch),
      k = cos(pitch),
      up = SOLE * k + edge * s,
      on = edge - edge * k + SOLE * s;
    o.position.set(x + sin(yaw) * on, y + up, z + cos(yaw) * on);
    o.rotation.set(pitch, yaw, 0, 'YXZ');
  }
  function swing(i, angle, long, pitch = 0) {
    const d = sides[i];
    v0.set(d * 0.26, -1, 0)
      .normalize()
      .multiplyScalar(long)
      .applyAxisAngle(X, angle)
      .add(v1.set(d * LEG.from[0], LEG.from[1], 0));
    hull.updateMatrix();
    boot[i].position.copy(v0.applyMatrix4(hull.matrix));
    boot[i].quaternion.copy(hull.quaternion).multiply(q0.setFromAxisAngle(X, angle + pitch));
  }
  const put = (b, d, x = 0, y = 0, z = 0, roll = 0, yaw = 0) => {
    b.position.set(d * (REST[0] + x * U), REST[1] + y * U, z * U);
    b.rotation.set(0, yaw, roll);
  };
  // One stride: a foot on the ground goes back exactly as fast as he goes forward. `u` 0..1, stance first; `on` seconds that lasts, `part` of the whole.
  function stride(i, u, speed, on, high, m, z0, kick = 0, part = 0.5) {
    const reach = min((speed * U * on) / 2, 0.66),
      stand = min(1, u / part),
      fly = max(0, (u - part) / (1 - part)),
      x = sides[i] * (LEG.ankle[0] - 0.05 * m);
    if (u < part)
      plant(
        i,
        x,
        mix(z0, mix(reach, -reach, stand), m),
        m * (0.2 * ease((stand - 0.7) / 0.3) - 0.24 * (1 - ease(stand / 0.18))),
        0,
      );
    else
      plant(
        i,
        x,
        mix(z0, mix(-reach, reach, ease(fly)) + kick * sin(PI * fly) * 0.4, m),
        m * (0.2 * (1 - ease(fly / 0.45)) - (0.24 + kick) * ease((fly - 0.3) / 0.5)),
        0,
        m * high * sin(PI * fly),
      );
  }

  // ---- the original's states
  function base(t, k, p, m, w) {
    const roll = k === 'strike',
      recover = k === 'recover',
      edge = k === 'edge';
    const brake = recover ? 1 - ease(p / 0.42) : 0,
      skid = recover ? recoil(p, 1.5) : 0;
    const tuck = recover ? 1 - ease((p - 0.246) / 0.433) : max(+roll, ease((w - 0.32) / 0.6)),
      drive = roll ? ease(p / 0.09) : brake;
    const ready = roll ? 1 - drive : w,
      loose = 1 - tuck,
      calm = c.reduce ? 0.4 : 1;
    const coil = k === 'wind' ? beat(p, 0, 0.14, 0.2, 0.46) : 0,
      buzz = k === 'wind' ? p * p * calm : 0;
    const land = recover ? beat(p, 0.5, 0.64, 0.68, 0.95) : 0;
    hull.position.set(
      0,
      HULL[1] -
        0.05 * tuck -
        0.16 * coil -
        0.12 * land +
        loose * (0.11 * abs(sin(t * 12)) * m - 0.05 * m + 0.035 * sin(t * 4) * (1 - ready)) +
        0.12 * abs(skid) +
        0.012 * sin(t * 71) * buzz,
      0,
    );
    // At rest he leans into a race nobody else is running.
    const lean = 0.13 * loose * (1 - ready) + 0.1 * m * loose;
    hull.rotation.set(
      lean - 0.176 * ready * loose + 0.12 * coil + 0.286 * drive - 0.5 * skid,
      0,
      (0.012 * sin(t * 59) * buzz + 0.05 * sin(t * 12) * m * loose) * calm,
    );
    hull.position.z = 0.85 * sin(hull.rotation.x) * loose - 0.1 * coil; // the hips stay over the boots
    neck.position.set(...NECK);
    neck.position.y -= 0.05 * ready;
    neck.position.y += 0.04 * drive;
    neck.rotation.set(
      -0.03 - 0.45 * lean + 0.067 * ready - 0.194 * drive + 0.229 * skid,
      -0.123 * sin(t * 3) * loose + 0.488 * skid,
      0.02 - 0.115 * ready + 0.3 * skid,
    );
    F.mood = edge
      ? 'shock'
      : recover && p < 0.47
        ? 'shock'
        : recover && p < 0.74
          ? 'dazed'
          : drive > 0.24
            ? 'wink'
            : ready > 0.54
              ? 'grit'
              : 'idle';
    F.dizzy = recover ? beat(p, 0.45, 0.55, 0.72, 0.86) : 0;
    F.glow = k === 'wind' ? 0.75 * p * p : roll ? 0.75 : 0.75 * brake;
    F.roll = roll ? 1 : brake;
    F.free = false;
    F.off = 0;
    const speed = S.moved ? abs(S.speed) : (c.extra.speed ?? 1.7);
    sides.forEach((d, i) => {
      // He stands with one boot ahead. To go he brings them under him, one after the other.
      const step = k === 'wind' ? clamp01((ready - (d > 0 ? 0 : 0.13)) / 0.17) : 0,
        z = 0.27 * d * (1 - ease(step)),
        u = (t * 12) / TAU + (d > 0 ? 0.5 : 0);
      stride(i, u - Math.floor(u), speed, PI / 12, 0.2, m, z);
      if (step > 0 && step < 1) boot[i].position.y += 0.2 * sin(PI * step);
      if (tuck > 0) {
        // Feet up and out of the way, toes a little higher, like on a sled.
        const o = boot[i],
          a = V().copy(o.position),
          b = Q().copy(o.quaternion);
        swing(i, -0.1 - 0.05 * d * sin(t * 9) * drive, 0.75, -0.2);
        {
          const up = o.position.y,
            side = 1 - ease((tuck - 0.3) / 0.7);
          o.position.lerp(a, side);
          o.position.y = mix(up, a.y, loose);
          o.quaternion.slerp(b, side);
        }
      }
      const b = blade[i];
      put(
        b,
        d,
        0.147 * ready - 0.05 * drive,
        0,
        0,
        d * (0.285 * ready - 0.06 * drive + 0.317 * skid),
        d * 0.13 * loose,
      );
      b.position.y -= 0.12 * coil * U * 0.4;
      b.position.z = 0.16 * sin(t * 12) * d * m * loose;
      b.scale.x = 1 + tuck; // how much of him rests on the wheel
    });
    const hum = 1.79;
    F.w[0] = F.w[1] =
      k === 'wind' ? hum + 25 * p * p : roll ? RUN / (BLADE.r * SCALE) : recover ? hum * ease((p - 0.5) / 0.4) : hum;
    F.haste = k === 'wind' ? 14 : recover ? 7 : 5;
  }
  function hang(t, yaw) {
    // Nothing under him yet. The legs know, the blades do not, and he has just thought to check with you. Now and then he risks a look down.
    const look = (t * 0.62) % 1,
      dread = ease((look - 0.62) / 0.07) * (1 - ease((look - 0.84) / 0.06)),
      you = wrapAngle(-yaw),
      calm = c.reduce ? 0.4 : 1;
    hull.position.set(0, HULL[1] + 0.48 + 0.11 * sin(t * 7), 0);
    hull.rotation.set(-0.16 + 0.05 * sin(t * 9), 0, 0.06 * sin(t * 11) * calm);
    neck.position.set(NECK[0], NECK[1] + 0.12 - 0.12 * dread + 0.04 * sin(t * 31) * calm, NECK[2]);
    neck.rotation.set(-0.3 + 0.75 * dread, you * (1 - dread) + 0.5 * clampSym(you, 1) * dread, 0.1 * sin(t * 5));
    F.look = [0.5 * dread, -dread];
    F.free = true;
    F.w[0] = F.w[1] = 20;
    F.haste = 5;
    F.glow = 0;
    sides.forEach((d, i) => {
      const a = t * 23 * calm + d * half;
      run(i, a, 0.6);
      put(blade[i], d, 0, 0.2 * sin(t * 14 + d) * calm, 0, d * (0.3 + 0.22 * sin(t * 14 + d) * calm));
      blade[i].scale.x = 1;
    });
  }
  // Running on air: the hip swings, the leg pulls in on its way forward, the boot flaps after it.
  const run = (i, a, big) => swing(i, big * sin(a), 0.93 + 0.17 * cos(a), 0.5 * sin(a - 0.9));
  function struggle(t, held, f) {
    // His feet still think this is a race.
    sides.forEach((d, i) => {
      const s = sin(t * 19 + d);
      run(i, t * 19 + (d > 0 ? PI : 0), 0.58);
      put(blade[i], d, 0, held ? 0.2 * s : 0.1, 0, d * (held ? 0.35 * s : -0.2));
      blade[i].scale.x = 1;
      F.w[i] = held ? 9 : 30;
    });
    F.free = true;
    neck.rotation.y += f.look;
    F.mood = f.mood;
  }
  function laugh(t, f) {
    // Slapping his own knee with his own foot, wheels going like elbows.
    hull.rotation.y = 0.3 * (1 - f.back);
    neck.rotation.x -= 0.3 * f.back - 0.12;
    neck.rotation.z += 0.12 * sin(t * 3.7);
    sides.forEach((d, i) => {
      blade[i].position.y += (0.22 * f.ha - 0.05) * U;
      blade[i].rotation.z = d * (0.42 * f.ha - 0.1);
    });
    const up = 1 - f.back;
    if (up > 0.02) {
      const o = boot[1],
        a = V().copy(o.position),
        b = Q().copy(o.quaternion);
      swing(1, -0.6 * up - 0.1 * f.ha, 1.08 - 0.05 * f.ha, -0.04);
      const y = o.position.y,
        side = 1 - ease((up - 0.12) / 0.55);
      o.position.lerp(a, side);
      o.position.y = max(a.y, mix(a.y, y, ease(up * 2.2))) + 0.1 * sin(PI * clamp01(up * 1.5));
      o.quaternion.slerp(b, side);
    }
    F.mood = f.mood;
  }
  function play(what, t, p, calm) {
    if (what === 'march') {
      const a = p * TAU,
        step = sin(a),
        speed = S.moved ? abs(S.speed) : (c.extra.speed ?? 1.3);
      hull.rotation.set(-0.12, 0.1 * step, 0.06 * step);
      hull.position.set(0, HULL[1] - 0.09 + 0.12 * abs(cos(a)), -0.12);
      neck.rotation.set(-0.2, -0.1 * step, 0.07 * cos(a));
      // The foot kicks up in front, and comes down flat.
      sides.forEach((d, i) => {
        const u = p - 0.25 + (d > 0 ? 0 : 0.5) + 1;
        stride(i, (u - 0.04) % 1, speed, 0.42, 0.3, 1, 0, 0.36, 0.42);
        blade[i].position.z = -0.24 * U * d * step;
        blade[i].rotation.set(0, d * 0.1, d * 0.12);
      });
      F.mood = 'smug';
    } else if (what === 'shove') {
      // Shoulder first. The wheel is behind it, humming.
      const back = span(p, 0.1, 0.29, 0.12),
        go = push(p),
        z = -0.3 * back + 1.15 * go;
      hull.rotation.set(-0.2 * back + 0.24 * go, 0.5 * back - 0.55 * go, 0);
      hull.position.z = z + 0.6 * sin(hull.rotation.x);
      hull.position.y -= 0.2 * back + 0.05 * go;
      neck.rotation.x += 0.1 * back - 0.2 * go;
      neck.rotation.z += 0.2 * (p > 0.4 ? jolt(p) : 0);
      neck.rotation.y -= 0.35 * (back - go);
      // Two steps in, two steps out: one boot always holds the ground.
      const tread = (i, from, to, a, b, a2, b2) => {
        const s = p < (b + a2) / 2 ? clamp01((p - a) / (b - a)) : 1 - clamp01((p - a2) / (b2 - a2));
        plant(
          i,
          sides[i] * LEG.ankle[0],
          mix(from, to, ease(s)),
          (p < 0.45 === i > 0 ? -0.25 : 0.25) * sin(PI * s),
          0,
          0.3 * sin(PI * s),
        );
      };
      tread(1, 0.27, 1.5, 0.24, 0.375, 0.57, 0.73);
      tread(0, -0.27, 0.62, 0.31, 0.42, 0.47, 0.58);
      F.w[0] = F.w[1] = 1.79 + 12 * go;
      F.mood = p < 0.3 ? 'grit' : p < 0.8 ? 'haha' : 'smug';
    } else {
      // One wheel swung round front, buzzing closer than anyone would like.
      const near = beat(p, 0.24, 0.5, 0.56, 0.84),
        buzz = calm ? 0 : 0.03 * U * sin(t * 70) * near;
      hull.rotation.set(0.12 * near, -0.95 - 0.12 * near, 0.05 + 0.16 * near);
      hull.position.z = 0.2 + 0.3 * near;
      neck.rotation.y += 0.8;
      neck.rotation.z += 0.1 * sin(p * TAU);
      sides.forEach((d, i) => {
        const a = -0.8;
        plant(
          i,
          cos(a) * d * LEG.ankle[0] + sin(a) * 0.2 * d,
          0.4 - sin(a) * d * LEG.ankle[0] + cos(a) * 0.2 * d,
          0,
          a,
        );
        blade[i].position.y += buzz;
        F.w[i] = d > 0 ? 22 : 4;
      });
      blade[1].position.x += 0.18 * U * near;
      F.haste = 12;
      F.mood = near > 0.35 ? 'haha' : 'smug';
    }
  }
  function fidget(t) {
    // Checks an edge, likes it, gives it a flick and watches it go.
    const fuss = now(t, 7.6, 3.2, 1.2),
      yawn = now(t, 7.6, 1.8, 5.4);
    if (fuss >= 0) {
      const up = span(fuss, 0.06, 0.9, 0.12),
        b = blade[1],
        tap = beat(fuss, 0.4, 0.44, 0.45, 0.5);
      b.position.y += 0.42 * U * up;
      b.position.z += 0.34 * U * up;
      b.position.x += 0.12 * U * up;
      b.rotation.y = mix(b.rotation.y, -0.72, up) - 0.1 * tap;
      b.rotation.z += 0.1 * up;
      neck.rotation.y += 0.62 * up;
      neck.rotation.x += 0.14 * up;
      neck.rotation.z -= 0.14 * up;
      hull.rotation.z = -0.07 * up - 0.03 * tap;
      hull.rotation.y = 0.1 * up;
      F.w[1] = fuss < 0.45 ? mix(1.79, 0.5, up) : 1.79 + 25 * (1 - (fuss - 0.45) / 0.55);
      F.haste = fuss < 0.45 ? 5 : 22;
      F.look = [0.8 * up, 0.1 * up];
      F.mood = fuss > 0.45 ? 'wink' : 'smug';
    } else if (yawn >= 0) {
      const gape = beat(yawn, 0, 0.3, 0.6, 0.9);
      neck.rotation.x -= 0.25 * gape;
      hull.rotation.x -= 0.1 * gape;
      hull.position.y += 0.05 * U * gape * 0.5;
      sides.forEach((d, i) => {
        blade[i].position.y += 0.3 * U * gape;
        blade[i].rotation.z = d * 0.35 * gape;
        F.w[i] = 1.79 * (1 - 0.8 * gape);
      });
      F.mood = yawn > 0.1 && yawn < 0.74 ? 'yawn' : 'sleepy';
    }
  }
  function pose({
    time: t = 0,
    phase: k = 'idle',
    p = 0,
    move = 0,
    flash = 0,
    yaw = 0,
    locked = false,
    reduce = false,
    extra = none,
  } = {}) {
    c.extra = extra ?? none;
    c.yaw = yaw;
    c.reduce = reduce;
    F.t = t;
    F.k = k;
    F.p = p;
    F.look = [0, 0];
    const wind = k === 'wind',
      w = wind ? ease(p / 0.65) : k === 'strike' ? 1 - ease(p / 0.216) : 0,
      light = clamp01(flash);
    blend.begin(t, k, p);
    // ---- what a blow does to everybody (actors/actor.js): squash on the sheet metal, the rest goes into the chest over planted boots
    const jolted = k === 'stun' ? pulse(p, 0.117, 0.31) : 0,
      safe = k === 'idle' || k === 'recover' || k === 'stun',
      impact = safe ? light : wind && !locked ? 0.46 * light * (1 - ease(p / 0.65)) : 0;
    const press =
      (wind ? 0.071 * beat(p, 0, 0.164, 0.168, 0.432) - 0.036 * beat(p, 0.431, 0.571, 0.579, 0.65) : 0) +
      0.105 * jolted +
      0.164 * impact;
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, 0);
    body.scale.set(1 + 0.435 * press, 1 - press, 1 + 0.361 * press);
    base(t, k, p, k === 'act' ? 0 : move, w);
    if (k === 'edge') hang(t, yaw);
    let leanX = -0.248 * jolted - 0.107 * impact,
      leanZ = 0.158 * jolted * sin(22 * t);
    const f = feel(t, k, p, c, 12);
    if (k === 'die') {
      // His wheels have somewhere else to be. They slide off their axles, still turning.
      tumble(body, p, c, 2, 0.7);
      body.position.multiplyScalar(U);
      F.free = true;
      F.off = 0.95 * U * ease(p);
      F.w[0] = F.w[1] = 31;
      F.haste = 30;
      sides.forEach((d, i) => {
        run(i, p * 23 + (d > 0 ? PI : 0), 0.58);
        put(blade[i], d, 0.1, 0, 0, d * -0.1);
        blade[i].scale.x = 1;
      });
    } else if (aloft(body, k, t, p, c, 1.15, 0.6)) {
      body.position.multiplyScalar(U);
      struggle(t, k === 'held', f);
    } else {
      if (k === 'stun') {
        // Dazed: the head goes round, the wheels hang and run down.
        const s = beat(p, 0.2, 0.4, 0.8, 1),
          r = t * 5.2,
          calm = reduce ? 0.35 : 1;
        leanX += 0.07 * s * cos(r) * calm;
        leanZ += 0.07 * s * sin(r) * calm;
        neck.rotation.x += 0.13 * s * cos(r - 0.8) * calm + 0.1 * s;
        neck.rotation.z += 0.16 * s * sin(r - 0.8) * calm;
        sides.forEach((d, i) => {
          blade[i].position.y -= 0.2 * s;
          blade[i].rotation.z += d * (0.2 * jolted - 0.16 * s);
        });
        F.w[0] = F.w[1] = 0.6;
        F.haste = 2.5;
        F.dizzy = beat(p, 0.24, 0.36, 0.85, 1);
      }
      leanX += f.lean;
      leanZ += f.roll;
      body.position.y = f.hop * U;
      const s = f.squash;
      body.scale.x *= 1 + 0.55 * s;
      body.scale.z *= 1 + 0.55 * s;
      body.scale.y *= 1 - s;
      if (f.on) laugh(t, f);
      else if (f.mood) {
        neck.rotation.y += f.look;
        sides.forEach((d, i) => {
          blade[i].position.y -= 0.9 * U * s;
          blade[i].rotation.z += d * 1.3 * max(0, -s);
        });
        F.mood = f.mood;
        if (k === 'ouch') F.haste = 2;
        if (k === 'panic')
          sides.forEach((d, i) => {
            const u = (t * 17) / TAU + (d > 0 ? 0.5 : 0);
            stride(i, u - Math.floor(u), 0.5, PI / 17, 0.22, 1, 0);
          });
      } else if (k === 'act') play(c.extra.act, t, p, c.reduce);
      else if (k === 'idle' && c.extra.calm) fidget(t);
      // Leaning: about the hips, boots stay.
      if (leanX || leanZ) {
        q0.setFromEuler(e0.set(leanX, 0, leanZ));
        v0.copy(hull.position)
          .sub(v1.set(0, 1.35, 0))
          .applyQuaternion(q0)
          .add(v1);
        hull.position.copy(v0);
        hull.position.z += 0.45 * leanX;
        hull.position.x -= 0.45 * leanZ;
        hull.quaternion.premultiply(q0);
      }
    }
    blend.end(t);
    // ---- the face: blows first, then blinks, then the mood
    const closed = k === 'idle' && t % 2.96 >= 0.58 + 0.085 * 13 && t % 2.96 < 0.58 + 0.085 * 13 + 0.091;
    const hit =
      k === 'die'
        ? p < KO.split
          ? 'shock'
          : 'ko'
        : k === 'stun'
          ? p < 0.32
            ? 'stun'
            : 'dazed'
          : k === 'idle' && flash > 0.42
            ? 'stun'
            : '';
    const face = me.face;
    if (face) {
      face.express?.(hit || (closed ? 'blink' : F.mood));
      face.look?.(...F.look);
      face.glow = F.glow;
      face.flash = 0.5 * light;
      face.reduce = reduce;
    }
    if (me.paint?.shared) me.paint.shared.uFlash.value = 0.16 * light;
    me.live.dash = k === 'strike' ? ease(p / 0.1) : F.roll * 0.8;
    me.live.dizzy = F.dizzy;
    reach();
  }

  // ---- the joints reach for the wishes
  const A = V(),
    P = V(),
    W = V(),
    D = V(),
    C = V(),
    qh = Q(),
    qi = Q(),
    O = V(),
    hips = V(),
    stand = [V(), V()],
    turned = [Q(), Q()];
  // The furthest that `v` may lean away from `from` is `most`; keeps its length.
  const within = (v, from, most) => {
    const l = v.length(),
      a = acos(clampSym(v.dot(from) / l, 1));
    if (a <= most) return a;
    O.copy(v).addScaledVector(from, -v.dot(from)).normalize();
    v.copy(from)
      .multiplyScalar(cos(most) * l)
      .addScaledVector(O, sin(most) * l);
    return most;
  };
  const lowest = (i) => min(...[TOE, HEEL].map((z) => C.set(0, -SOLE, z).applyQuaternion(turned[i]).y)) + stand[i].y,
    held = (o) => 1 - ease((o.y - SOLE) / 0.3);
  function reach() {
    const h = J.hull,
      b = J.body,
      calm = c.reduce ? 0.3 : 1,
      run = max(abs(S.spin[0]), abs(S.spin[1])),
      rattle = S.ticked ? min(run / 26, 1) ** 2 * 0.007 * calm + S.hurt * 0.03 * calm : 0;
    b.position.copy(body.position);
    b.quaternion.copy(body.quaternion);
    b.scale.copy(body.scale);
    h.position.copy(hull.position);
    h.position.y += rattle * sin(F.t * 83);
    h.position.x += rattle * sin(F.t * 67 + 1);
    h.quaternion.copy(hull.quaternion).multiply(q0.setFromEuler(e0.set(S.back, 0, S.side)));
    // Legs as long as they are: too far from his boots, he sinks; too close, he rises.
    for (const [i, o] of boot.entries()) {
      stand[i].copy(o.position);
      turned[i].copy(o.quaternion);
      if (!F.free) {
        stand[i].x /= body.scale.x;
        stand[i].z /= body.scale.z;
        stand[i].y -= min(0, lowest(i));
      }
    }
    if (!F.free) {
      const hip = (d) =>
        hips
          .set(d * LEG.from[0], LEG.from[1], 0)
          .applyQuaternion(h.quaternion)
          .add(h.position);
      let sunk = 0;
      for (const [i, d] of [...sides.entries(), ...sides.entries()]) {
        hip(d);
        const o = stand[i],
          side = hypot(hips.x - o.x, hips.z - o.z),
          more = min((hips.y - o.y - sqrt(max(0.05, (LEG.max - 0.005) ** 2 - side * side))) * held(o), 0.16 - sunk);
        if (more > 0) {
          h.position.y -= more;
          sunk += more;
        }
      }
      for (const [i, d] of [...sides.entries(), ...sides.entries()]) {
        hip(d);
        const o = stand[i],
          side = hypot(hips.x - o.x, hips.z - o.z),
          up = hips.y - o.y,
          need = sqrt(max(0.3, LEG.min ** 2 - side * side));
        if (up < need) h.position.y += (need - up) * held(o);
      }
      // Still too far: the boot rolls over its toe, or back on its heel, and that edge keeps its place.
      for (const [i, d] of sides.entries()) {
        hip(d);
        const o = stand[i],
          way = o.z < hips.z ? 1 : -1;
        O.set(0, -SOLE, way > 0 ? TOE : HEEL)
          .applyQuaternion(turned[i])
          .add(o);
        for (let r = 0; r < 26; r++) {
          v0.copy(o).sub(hips);
          const l = v0.length();
          if (l <= LEG.max + 1e-3) break;
          q0.setFromAxisAngle(X, way * 0.04);
          o.sub(O).applyQuaternion(q0).add(O);
          turned[i].premultiply(q0);
        }
        // A boot in the air gives way to the hip; it must not come out under the floor for it.
        v0.copy(o).sub(hips);
        const l = v0.length();
        if (l < LEG.min) {
          o.addScaledVector(v0, LEG.min / l - 1);
          const under = lowest(i);
          if (under < 0) {
            o.y -= under;
            h.position.y -= under;
          }
        }
      }
    }
    qh.copy(h.quaternion);
    qi.copy(qh).invert();
    // Head: he lifts it just enough to clear the collar when he tilts it.
    const n = J.neck;
    q1.setFromEuler(e0.set(S.nod.x, 0, S.nod.z));
    n.quaternion.copy(neck.quaternion).multiply(q1);
    D.set(0, 1, 0).applyQuaternion(n.quaternion);
    n.position.copy(neck.position);
    {
      const x = abs(D.x),
        z = abs(D.z),
        have = neck.position.y - NECK[1];
      n.position.y += max(
        0,
        0.6 * hypot(x, z) - 0.035 - have,
        0.9 * x + 0.68 * z - 0.075 - have,
        1.11 * x + 0.78 * z - 0.17 - have,
      );
    }
    J.key && (J.key.rotation.z = -clickKey(S.ticked ? S.key : F.t));
    for (const [i, d] of sides.entries()) {
      // ---- arm
      const g = blade[i],
        touch = clamp01(g.scale.x - 1),
        out = me.blades[i];
      A.set(d, 0, 0).applyQuaternion(g.quaternion).add(S.tip[i]).normalize();
      P.copy(g.position);
      if (!F.free) {
        // In the space of the floor: a wheel that carries him rests on its lowest tooth, any other keeps clear of the ground.
        D.copy(A).applyQuaternion(qh);
        C.copy(P).applyQuaternion(qh).add(h.position);
        const low = BLADE.r * sqrt(1 - D.y * D.y) + BLADE.half * abs(D.y);
        C.y = max(mix(C.y, low - BITE, touch), low + mix(0.07, -BITE, touch));
        P.copy(C).sub(h.position).applyQuaternion(qi);
      }
      out.wish = (out.wish ?? V()).copy(P).applyQuaternion(qh).add(h.position);
      D.set(d, 0, 0);
      W.copy(P)
        .addScaledVector(A, -ARM.out)
        .sub(C.set(d * ARM.from[0], ARM.from[1], ARM.from[2]));
      // The barrel keeps clear of the socket's rim when the arm swings, and goes half the way along when the arm reaches out.
      let l, near, mouth;
      const aim = v2.copy(A),
        goal = v3.copy(P).sub(C);
      for (let turn = 0; turn < 6; turn++) {
        W.copy(goal).addScaledVector(A, -ARM.out);
        const lift = within(W, D, ARM.swing),
          si = sin(lift),
          co = cos(lift);
        near = max(SLEEVE.near, (SLEEVE.rim + SLEEVE.r0 * si) / co, (SLEEVE.rim + SLEEVE.r * si) / co - SLEEVE.slope);
        // The cup on the rod's end needs room beside the barrel to tilt.
        const far = W.length(),
          tilt = min(1, aim.angleTo(W));
        W.normalize();
        l = max(ARM.min, near + SLEEVE.long - 0.02 + max(0.08, ARM.cup * sin(tilt)), min(ARM.max, far));
        near += clampSym(max(0, l - near - SLEEVE.long - 0.16) * 0.5, 0.25);
        mouth = near + SLEEVE.long;
        A.copy(aim);
        within(A, W, min(0.8, asin(min(1, max(0.05, l - mouth + 0.02) / ARM.cup))));
        if (F.free) {
          if (turn) break;
          continue;
        }
        // Barrel and rod at their shortest can push the wheel into the ground: then the arm comes up.
        v0.copy(W).multiplyScalar(l).add(C).addScaledVector(A, ARM.out).applyQuaternion(qh).add(h.position);
        const ay = v1.copy(A).applyQuaternion(qh).y,
          deep = BLADE.r * sqrt(1 - ay * ay) + BLADE.half * abs(ay) + mix(0, -BITE, touch) - v0.y;
        if (deep < 0.004) {
          if (turn) break;
          continue;
        }
        goal.add(v1.set(0, deep * 1.1, 0).applyQuaternion(qi));
      }
      const s = J['shoulder' + N[i]],
        w = J['wrist' + N[i]],
        bl = J['blade' + N[i]];
      s.quaternion.setFromUnitVectors(D, W);
      J['rod' + N[i]].position.x = d * l;
      J['sleeve' + N[i]].position.x = d * near;
      w.quaternion.copy(s.quaternion).invert().multiply(q0.setFromUnitVectors(D, A));
      bl.rotation.x = S.ticked ? S.turn[i] : (F.t * 1.79) % TAU;
      bl.position.set(d * (ARM.out + F.off), F.off > 0.6 ? -0.25 * (F.off - 0.6) ** 2 : 0, 0);
      bl.rotation.z = F.off > 0.5 ? d * 0.5 * (F.off - 0.5) : 0;
      // ---- where the blade is now
      C.copy(W)
        .multiplyScalar(l)
        .add(O.set(d * ARM.from[0], ARM.from[1], ARM.from[2]))
        .addScaledVector(A, ARM.out)
        .applyQuaternion(qh)
        .add(h.position);
      D.copy(A).applyQuaternion(qh);
      const flat = sqrt(max(1e-6, 1 - D.y * D.y)),
        bite = J['bite' + N[i]];
      out.axis.copy(D);
      out.touch = F.free ? 0 : touch * clamp01((BLADE.r * flat + 0.02 - C.y) / 0.03);
      O.set(D.x * D.y, D.y * D.y - 1, D.z * D.y).multiplyScalar(BLADE.r / flat);
      if (bite) {
        bite.position.copy(C).add(O);
        bite.position.y = max(bite.position.y, 0.01);
        bite.rotation.y = Math.atan2(-D.z * d, D.x * d);
      }
      out.miss = out.wish.distanceTo(C);
      out.middle.copy(C);
      out.contact.copy(bite ? bite.position : C);
      out.spin = S.spin[i];
      // ---- leg
      W.copy(stand[i])
        .sub(h.position)
        .applyQuaternion(qi)
        .sub(C.set(d * LEG.from[0], LEG.from[1], LEG.from[2]));
      within(W, DOWN, LEG.swing + 0.2);
      let L = max(LEG.min - 0.03, min(LEG.max, W.length()));
      W.normalize();
      if (!F.free) {
        v0.copy(W).multiplyScalar(L).add(C).applyQuaternion(qh).add(h.position);
        const under = lowest(i) - stand[i].y + v0.y;
        if (under < 0) L = max(LEG.min - 0.03, L + under * 1.1);
      }
      const th = J['thigh' + N[i]];
      th.quaternion.setFromUnitVectors(DOWN, W);
      J['shin' + N[i]].position.y = -L;
      J['boot' + N[i]].quaternion.copy(q0.copy(qh).multiply(th.quaternion).invert()).multiply(turned[i]);
      J['boot' + N[i]].scale.set(1 / body.scale.x, 1, 1 / body.scale.z);
    }
    me.root?.updateMatrixWorld?.();
    for (const o of me.blades) {
      o.middle.applyMatrix4(b.matrixWorld);
      o.contact.applyMatrix4(b.matrixWorld);
      o.axis.transformDirection(b.matrixWorld);
    }
    me.live.spin[0] = S.ticked ? S.spin[0] : 1.79;
    me.live.spin[1] = S.ticked ? S.spin[1] : 1.79;
  }

  // ---- time
  const step = (x, v, to, k, z, dt) => {
    v += ((to - x) * k * k - 2 * z * k * v) * dt;
    return [x + v * dt, v];
  };
  function tick(dt) {
    if (!(dt > 0)) return;
    dt = min(dt, 0.1);
    S.ticked = true;
    S.age += dt;
    // How fast he really goes, from where the game has put him; in a still picture, from the game's own numbers.
    const r = me.root?.position;
    if (r) {
      D.subVectors(r, S.at);
      const far = hypot(D.x, D.z),
        yaw = me.root.rotation.y,
        v = far > 3 ? 0 : (D.x * sin(yaw) + D.z * cos(yaw)) / dt;
      S.at.copy(r);
      if (S.age <= dt * 1.5) S.speed = 0;
      else S.speed += (v - S.speed) * (1 - exp(-dt * 40));
      S.moved = far > 1e-5 || (S.moved && abs(S.speed) > 0.05);
    }
    const k = F.k;
    if (k !== S.phase) {
      change(S.phase, k);
      S.phase = k;
    }
    const go = S.moved
        ? S.speed
        : k === 'strike'
          ? RUN * min(1, 0.35 + F.p * 4)
          : k === 'recover'
            ? RUN * 0.5 * (1 - ease(F.p / 0.2))
            : 0,
      rim = go / (BLADE.r * SCALE);
    let kickBack = 0;
    for (let i = 0; i < 2; i++) {
      const touch = me.blades[i].touch,
        was = S.spin[i];
      // On the floor the wheel turns with the ground. In the wind-up it slips and smokes; the brake holds it for a moment.
      const want =
          k === 'strike' && touch > 0.5 ? rim : k === 'recover' && F.roll > 0 ? rim * (1 - 0.9 * F.roll) : F.w[i],
        rate =
          k === 'strike' && touch > 0.5
            ? 60
            : k === 'recover' && F.roll > 0
              ? 18
              : F.haste * (abs(want) < abs(was) && k !== 'recover' ? 0.42 : 1);
      S.spin[i] += (want - was) * (1 - exp(-dt * rate));
      S.turn[i] = (S.turn[i] + turnOf(S.spin[i], dt, BLADE.teeth)) % TAU;
      kickBack += (S.spin[i] - was) / dt / 2;
      const slip = abs(S.spin[i] - rim) * BLADE.r * SCALE;
      me.live.grind[i] = touch * clamp01(k === 'strike' ? 0.42 + slip * 0.05 : (slip - 1.2) / 12);
      // A spinning wheel does not like to be turned: it leans off square to the push.
      A.set(sides[i], 0, 0).applyQuaternion(blade[i].quaternion).applyQuaternion(hull.quaternion);
      if (!S.known) S.was[i].copy(A);
      D.subVectors(A, S.was[i]).divideScalar(max(dt, 1 / 240));
      if (D.length() > 14) D.setLength(14);
      S.was[i].copy(A);
      C.set(S.spin[i] < 0 ? -1 : 1, 0, 0)
        .cross(D)
        .multiplyScalar(min(abs(S.spin[i]), 26) * 0.55 * (c.reduce ? 0.3 : 1));
      C.x = 0;
      const n = Math.ceil(dt * 240),
        s = dt / n,
        x = S.tip[i],
        v = S.tipV[i];
      for (let j = 0; j < n; j++)
        for (const a of ['y', 'z']) {
          v[a] += (C[a] - x[a] * 520 - v[a] * 15) * s;
          x[a] = clampSym(x[a] + v[a] * s, 0.13);
        }
    }
    S.known = true;
    // Speeding the wheels up pushes him back on his heels, braking throws him forward. The head comes after the chest.
    const n = Math.ceil(dt * 240),
      s = dt / n,
      soft = c.reduce ? 0.3 : 1,
      still = F.free ? 0 : 1;
    D.copy(hull.position)
      .sub(S.hullWas)
      .divideScalar(max(dt, 1 / 240));
    D.clampLength(0, 12);
    e0.setFromQuaternion(hull.quaternion);
    if (S.age <= dt * 1.5) D.set(0, 0, 0);
    C.subVectors(D, S.hullV);
    if (S.age > dt * 1.5) {
      S.nodV.x += clampSym(-C.z * 0.25 + C.y * 0.12, 0.8) * soft;
      S.nodV.z += clampSym(C.x * 0.25, 0.8) * soft;
    }
    S.hullV.copy(D);
    S.hullWas.copy(hull.position);
    for (let j = 0; j < n; j++) {
      [S.back, S.backV] = step(S.back, S.backV, clampSym(-kickBack * 0.0009, 0.07) * soft * still, 16, 0.45, s);
      [S.side, S.sideV] = step(S.side, S.sideV, 0, 16, 0.3, s);
      for (const a of ['x', 'z']) {
        [S.nod[a], S.nodV[a]] = step(S.nod[a], S.nodV[a], 0, 19, 0.28, s);
        S.nod[a] = clampSym(S.nod[a], 0.14);
      }
    }
    S.key += dt * (1 + min(3, abs(S.spin[0]) / 9));
    // Boots that come down raise a little dust.
    for (let i = 0; i < 2; i++) {
      const on = !F.free && boot[i].position.y < SOLE + 0.09;
      if (on && !S.planted[i] && k !== 'panic') puff(i, k === 'fume' ? 5 : 2);
      S.planted[i] = on;
    }
    for (const i of [0, 1]) {
      if (!Number.isFinite(S.spin[i] + S.turn[i])) {
        S.spin[i] = 1.79;
        S.turn[i] = 0;
      }
      if (!Number.isFinite(S.tip[i].lengthSq() + S.tipV[i].lengthSq())) {
        S.tip[i].set(0, 0, 0);
        S.tipV[i].set(0, 0, 0);
      }
    }
    if (!Number.isFinite(S.back + S.backV + S.side + S.sideV)) S.back = S.backV = S.side = S.sideV = 0;
    if (!Number.isFinite(S.nod.lengthSq() + S.nodV.lengthSq() + S.hullV.lengthSq())) {
      S.nod.set(0, 0, 0);
      S.nodV.set(0, 0, 0);
      S.hullV.set(0, 0, 0);
    }
    if (!Number.isFinite(S.key)) S.key = 0;
    S.hurt *= exp(-dt * 9);
    me.face?.tick?.(dt);
    reach();
  }
  const puff = (i, n) =>
    me.fx?.emit('puff', {
      on: J.body,
      x: boot[i].position.x,
      y: 0.05,
      z: boot[i].position.z + 0.3,
      n,
      r: 0.12 + n * 0.012,
    });
  function change(from, to) {
    const each = (f) => me.blades.forEach(f);
    if (to === 'strike')
      each((b, i) => me.fx?.emit('puff', { on: J['bite' + N[i]], n: 5, r: 0.3, dir: [0, 0.3, -1], speed: 2.4 }));
    if (from === 'strike' && to === 'recover')
      each((b, i) => me.fx?.emit('sparks', { on: J['bite' + N[i]], n: 18, dir: [0, 0.35, 1], speed: 6 }));
    // Chips, clinks and the last bang come from whoever strikes him.
  }
  // A blow, whatever he is doing: `dir` in his own space is the way it goes. The chest gives, the head comes after, the wheels swing on
  // their arms and lose some of their speed, everything loose rattles.
  function punch([x, , z], power = 1) {
    const k = power * (c.reduce ? 0.35 : 1);
    S.backV += 2.6 * z * k;
    S.sideV -= 2.6 * x * k;
    S.nodV.x -= 2.4 * z * k;
    S.nodV.z += 2.4 * x * k;
    S.hurt = min(1.5, S.hurt + k);
    S.key += 0.2 * k;
    for (let i = 0; i < 2; i++) {
      S.tipV[i].z -= 2.2 * z * k * sides[i];
      S.tipV[i].y += 1.6 * k * (i ? 1 : -1) * (x || 0.4);
      if (F.k !== 'strike') S.spin[i] *= 1 - 0.3 * min(1, power);
    }
  }
  pose();
  return { pose, tick, punch, wishes: F, weights: S };
}
