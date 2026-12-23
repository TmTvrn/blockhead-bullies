// His hands. Nothing holds them on, so they go wherever the sim sends them, and
// at home they float where the acting wants them. The cords are what you see
// of the pull between him and a hand that is away.
import * as T from 'three';
import { clamp01, clampSym, ease, mix } from '../../core/math.js';
import { sides } from '../kit/builder.js';
import { SHAPES, look, tones } from './parts.js';
import { GRIP, MITT, PAIR } from './pose.js';

const { PI, sin, cos, max, min, hypot, exp, atan2 } = Math;
const UP = new T.Vector3(0, 1, 0),
  REAR = new T.Vector3(0, 0, -1);
// The shape a hand takes on each errand, as a place in SHAPES. -1 is open.
const ERRAND = { out: 0, latch: 1, ledge: 1, back: -1 };
const a = new T.Vector3(),
  b = new T.Vector3(),
  q = new T.Quaternion(),
  tilt = new T.Quaternion(),
  e = new T.Euler();

export function makeArms(mitts, ties, pose, P) {
  // Where each hand is, how far it still is from where it should be, and what it does.
  const hold = PAIR.map(() => ({
    p: new T.Vector3(),
    q: new T.Quaternion(),
    op: new T.Vector3(),
    oq: new T.Quaternion(),
    since: 9,
    span: 0.08,
    phase: '',
    last: new T.Vector3(),
    drift: new T.Vector3(),
  }));

  function home(i, me, h) {
    const d = sides[i],
      k = MITT[i];
    a.set(d * P[k.x], P[k.y], P[k.z]);
    q.setFromEuler(e.set(P[k.pitch], -d * P[k.turn], -d * P[k.roll], 'YXZ'));
    if (P.mp > 0) {
      // In flight the hands belong to the tipped body, not to the floor.
      b.copy(a);
      b.y -= P.pivot;
      b.applyQuaternion(pose.quaternion).add(pose.position);
      a.lerp(b, P.mp);
      q.premultiply(tilt.identity().slerp(pose.quaternion, P.mp));
    }
    a.applyAxisAngle(UP, me.yaw);
    q.premultiply(me.turn);
    a.x += h.x;
    a.y += h.y;
    a.z += h.z;
    // They arrive late and overshoot.
    if (h.state !== 'dead') {
      a.x -= clampSym((h.vx - me.vx.at) * 0.032, 0.24);
      a.y -= clampSym((h.vy - me.vy.at) * 0.02, 0.2);
      a.z -= clampSym((h.vz - me.vz.at) * 0.032, 0.24);
    }
    if (h.state === 'dead' || h.state === 'ground') a.y = max(a.y, h.groundY + 0.17);
  }

  function away(i, h, m) {
    const d = sides[i],
      y = m.yaw ?? h.yaw;
    // From his chest to the hand: the yarn tugs the cuff along this line.
    const x = m.x - h.x,
      z = m.z - h.z,
      flat = hypot(x, z),
      line = flat > 0.05 ? atan2(x, z) : y,
      climb = atan2(m.y - h.y - 0.7, max(flat, 0.001));
    a.set(m.x, m.y, m.z);
    if (m.phase === 'out') e.set(-(m.pitch || 0), y, -d * 0.25, 'YXZ');
    else if (m.phase === 'back') e.set(0.35 + 0.25 * sin(m.age * 22), line + 0.3 * sin(m.age * 17 + i), -d * 0.2 + 0.3 * sin(m.age * 15), 'YXZ');
    else if (m.role === 'rip') e.set(-0.2, y - d * 0.5, -d * 1.2, 'YXZ');
    else if (m.phase === 'latch') e.set(-climb, line, -d * 0.15, 'YXZ');
    else if (m.phase === 'ledge') e.set(-0.85, y, -d * 0.06, 'YXZ');
    else if (m.phase === 'under') e.set(-0.05, y + d * 0.55, PI, 'YXZ');
    else if (m.phase === 'hold') e.set(-0.25, y - d * 0.3, -d * (PI - 0.4), 'YXZ');
    else e.set(-0.55, y, (-d * PI) / 2, 'YXZ');
    q.setFromEuler(e);
  }

  // Palms may meet but never pass through each other.
  function meet(i, h, hs, swell) {
    const d = sides[i],
      y = hs[i].yaw ?? h.yaw,
      rx = cos(y),
      rz = -sin(y);
    const gap = ((a.x - (hs[0].x + hs[1].x) / 2) * rx + (a.z - (hs[0].z + hs[1].z) / 2) * rz) * d,
      need = 0.135 * (1 + 0.5 * swell) - gap;
    if (need > 0) {
      a.x += rx * d * need;
      a.z += rz * d * need;
    }
  }

  // A new errand starts from where the hand really is.
  function arrive(o, phase, me, dt) {
    if (o.phase !== phase || me.jump) {
      if (me.jump || me.first || o.p.distanceToSquared(a) > 9) {
        o.op.set(0, 0, 0);
        o.oq.identity();
      } else {
        o.op.subVectors(o.p, a);
        o.oq.copy(q).invert().premultiply(o.q);
      }
      o.since = 0;
      o.span = phase === 'clap' || phase === 'out' ? 0.045 : phase === 'dock' ? 0.11 : 0.065;
      o.phase = phase;
    } else o.since += dt;
    const k = 1 - ease(o.since / o.span);
    if (k > 0) {
      a.addScaledVector(o.op, k);
      q.premultiply(tilt.identity().slerp(o.oq, k));
    }
    o.p.copy(a);
    o.q.copy(q);
  }

  function place(i, me, h, hs, dt) {
    const m = hs[i],
      mitt = mitts[i],
      phase = m.phase || 'dock',
      docked = phase === 'dock',
      swell = me.swell[i].at;
    if (docked) home(i, me, h);
    else away(i, h, m);
    if (phase === 'clap') meet(i, h, hs, swell);
    arrive(hold[i], phase, me, dt);
    mitt.position.copy(a);
    mitt.quaternion.copy(q);
    const size = look.mitt * (docked ? P[MITT[i].size] : 1) * (1 + 0.5 * swell),
      thin = phase === 'out' ? 0.95 : 1,
      long = phase === 'out' ? 1.16 : phase === 'under' && m.role !== 'rip' ? 1.05 : 1;
    mitt.scale.set(size * thin, size * thin, size * long);
    const now = mitt.morphTargetInfluences,
      want = m.role === 'rip' ? 1 : (ERRAND[phase] ?? 2),
      k = me.first ? 1 : 1 - exp(-dt / 0.022);
    for (let n = 0; n < SHAPES.length; n++) now[n] += ((docked ? P[GRIP[i][n]] : n === want ? 1 : 0) - now[n]) * k;
  }

  // The loose ends on his wrists blow away from wherever the fist is going.
  function flutter(i, me, dt) {
    const o = hold[i];
    if (me.first || me.jump || dt <= 0) o.last.copy(o.p);
    if (dt > 0) o.drift.lerp(a.subVectors(o.p, o.last).divideScalar(dt), 1 - exp(-dt / 0.05));
    o.last.copy(o.p);
    b.copy(o.drift).multiplyScalar(-0.16);
    b.y -= 0.3;
    b.applyQuaternion(q.copy(o.q).invert());
    b.z -= 0.7;
    // At rest they stick out to the side, a little crooked.
    b.x += sides[i] * 0.75 * exp(-o.drift.length() * 0.6);
    b.x += 0.14 * sin(me.clock * 11 + i * 2);
    b.y += 0.12 * sin(me.clock * 9 + i);
    b.normalize();
    // Never forward through his own knuckles.
    b.z = min(b.z, -0.3);
    ties[i].quaternion.setFromUnitVectors(REAR, b.normalize());
  }

  return {
    hold,
    update(me, h, hs, dt) {
      for (const i of PAIR) place(i, me, h, hs, dt);
      for (const i of PAIR) flutter(i, me, dt);
    },
  };
}

// One strand per hand, only there while the hand is away.
const ROWS = 18,
  ROUND = 5;
const RING = Array.from({ length: ROUND }, (_, j) => {
  const t = (j / ROUND) * 2 * PI;
  return { sin: sin(t), cos: cos(t) };
});

export function makeCords({ take, quad, store, mark }, hold) {
  const from = new T.Vector3(),
    to = new T.Vector3(),
    p = new T.Vector3(),
    way = new T.Vector3(),
    side = new T.Vector3(),
    up = new T.Vector3(),
    c = new T.Vector3();
  const marks = [mark()],
    shown = [true, true];
  const cord = PAIR.map(() => {
    const first = take((ROWS + 1) * ROUND, tones.pink);
    for (let i = 0; i < ROWS; i++)
      for (let j = 0; j < ROUND; j++) {
        const o = first + i * ROUND,
          k = o + ((j + 1) % ROUND);
        quad(o + j, k, o + j + ROUND, k + ROUND);
      }
    marks.push(mark());
    return first;
  });

  function tension(phase, h) {
    if (phase === 'latch') return h.state === 'sling' || h.state === 'tug' ? 0.55 + 0.45 * clamp01(h.stretch) : 0.9;
    return phase === 'out' ? 0.72 : phase === 'ledge' || phase === 'hold' ? 1 : 0;
  }

  function strand(t, thick, taut, span, me, h, age) {
    const slack = (1 - taut) * min(0.4, 0.1 + 0.09 * span, max(0.1, (from.y + to.y) / 2 - h.groundY) * 0.6),
      buzz = taut * clamp01(h.stretch || 0) * 0.022;
    // Close overhead, the strand goes round his head and not through it.
    const bow = 0.56 * sides[t] * clamp01((to.y - from.y) / 0.5) * clamp01((2.2 - span) / 0.5),
      floor = h.y >= h.groundY - 0.05 ? h.groundY + 0.03 : -1e9;
    way.subVectors(to, from).normalize();
    side.set(-way.z, 0, way.x);
    if (side.lengthSq() < 0.01) side.set(1, 0, 0);
    side.normalize();
    up.crossVectors(side, way).normalize();
    for (let i = 0; i <= ROWS; i++) {
      const u = i / ROWS,
        arch = sin(PI * u),
        r = thick * (1 + 0.25 * taut * (1 - arch));
      const wave = slack * 0.55 * sin(u * 9.5 - age * 17 + t) * arch + buzz * sin(u * 3 * PI) * sin(me.clock * 90);
      c.lerpVectors(from, to, u)
        .addScaledVector(side, wave)
        .addScaledVector(up, 0.45 * slack * sin(u * 12 - me.clock * 13) * arch);
      c.x += bow * arch * cos(me.yaw);
      c.z -= bow * arch * sin(me.yaw);
      c.y = max(c.y - slack * 1.25 * arch, floor);
      for (let j = 0; j < ROUND; j++)
        store(
          cord[t] + i * ROUND + j,
          p
            .copy(c)
            .addScaledVector(side, r * RING[j].cos)
            .addScaledVector(up, r * RING[j].sin),
        );
    }
  }

  // Both come from his belly, `m`. Tells how much of the sheet is in use.
  return function draw(m, mitts, me, h, hs) {
    for (const t of PAIR) {
      const o = hold[t],
        phase = hs[t].phase || 'dock';
      from.set(sides[t] * 0.2, 0.66, 0.02).applyMatrix4(m);
      to.set(0, 0, -0.24 * mitts[t].scale.z)
        .applyQuaternion(o.q)
        .add(o.p);
      const span = from.distanceTo(to),
        taut = tension(phase, h),
        near = span < 0.5 || (phase === 'hold' && span < 1.4);
      const thick =
        (near ? 0 : 0.034)
        * max(0.5, ease((span - 0.5) / 0.2))
        * mix(1, 0.68, taut * clamp01(span / 4))
        * (phase === 'dock' && h.state !== 'dead' ? 1 - ease(o.since / 0.14) : 1);
      const on = thick > 0.001 && !me.still;
      if (on) strand(t, thick, taut, span, me, h, hs[t].age);
      // A strand that is gone shrinks to a point, once.
      else if (shown[t]) for (let i = 0; i < (ROWS + 1) * ROUND; i++) store(cord[t] + i, from);
      shown[t] = on;
    }
    return marks[shown[1] ? 2 : shown[0] ? 1 : 0];
  };
}
