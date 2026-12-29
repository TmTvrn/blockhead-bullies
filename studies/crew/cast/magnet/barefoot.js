// The little one and the crate while he combs the grass, `u` seconds into the round. It steps on a bolt, hops on one foot, shows him where, rolls in the clean grass, and hangs on the crate until that lets go of him.
import * as T from 'three';
import { clamp01, ease, hop as arc, mix } from '../../../../game/src/core/math.js';
import { blend, walk } from '../../kit/little.js';
import { show } from './limbs.js';
import { HALF, TALL, bend } from './meadow.js';
import { CRASH, CRATE, D, DROP, FINDS, GRAB, LET, OUCH } from './times.js';
const { PI, abs, cos, exp, sin } = Math;

const SIZE = 1.5,
  GRASS = [2.35, 2.75],
  SEAT = [4.1, 2.8], // where it sits in the end, and starts from
  SORE = [-0.1, 3.45], // where it hops to on one foot
  ROLL = [3.5, 1.5], // from where to where it rolls
  CLEAN = DROP + 0.12, // off it runs
  RAN = 3.64, // it is in the grass
  HANGS = 1.86, // so high it hangs when it lets go
  UP = 4.62; // and out of it again
// Only for the length of one call.
const M = new T.Matrix4(),
  q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  e = new T.Euler(0, 0, 0, 'YXZ'),
  Z = new T.Vector3(0, 0, 1),
  v = new T.Vector3(),
  HOPS = 3;

// ---- the crate: on the floor, on his shoe, and back again with a bump
function crate({ J, P }, u) {
  const j = J.chest,
    foot = J.footL,
    fall = clamp01((u - LET) / (CRASH - LET)),
    s = u - CRASH;
  // It hangs by its bands, a little askew, and lags when he shakes.
  j.quaternion.copy(foot.quaternion).multiply(q.setFromEuler(e.set(0.06, 0.12, 0.1 + 0.08 * sin(u * 34 - 0.9))));
  j.position.copy(v.set(0, -TALL + 0.03, 0).applyQuaternion(j.quaternion)).add(foot.position);
  if (P.stuck) return;
  if (u < LET || s > 0.9) {
    j.position.set(CRATE[0], 0, CRATE[1]);
    j.quaternion.identity();
    return;
  }
  // It drops on one edge, throws everything out, and rocks upright.
  const tilt = s < 0 ? 0.62 * fall : 0.62 * exp(-s * 5) * abs(cos(s * 11));
  q.setFromAxisAngle(Z, tilt);
  j.quaternion.slerp(q, fall);
  v.set(CRATE[0] - 0.4 * tilt, HALF * sin(tilt), CRATE[1]);
  j.position.set(mix(j.position.x, v.x, fall), mix(HANGS, v.y, fall * fall), mix(j.position.z, v.z, fall));
}

// ---- the little one, piece by piece: until when, and what it does until then
const base = (x, z, yaw, o) => ({ x, y: 0, z, yaw, size: SIZE, mood: 'open', mouth: 0.4, look: [0, 0.2], ...o });
function run([x0, z0], [x1, z1], k, o) {
  const far = Math.hypot(x1 - x0, z1 - z0);
  return base(mix(x0, x1, k), mix(z0, z1, k), Math.atan2(x1 - x0, z1 - z0) * 0.55, {
    ...walk(far * k, SIZE, 0.2),
    mouth: 1,
    arms: [0.9, 0.5 * sin(k * 20), 0.9, -0.5 * sin(k * 20)],
    ...o,
  });
}
const BOLT = [FINDS[0][2], FINDS[0][3]];
const comes = (u) => (u < 0.12 ? seated(1 - ease(u / 0.12)) : run(SEAT, BOLT, clamp01((u - 0.12) / (OUCH - 0.12))));
// Ow! Up in the air, and away on the other foot.
function ouch(u) {
  const k = clamp01((u - OUCH) / 0.84),
    n = k * HOPS,
    first = n < 1 ? 0.9 : 0.45;
  return base(mix(BOLT[0], SORE[0], ease(k)), mix(BOLT[1], SORE[1], k), mix(0.1, 0.35, k), {
    y: first * arc(n % 1),
    sq: -0.1 * arc(n % 1),
    mood: n < 1 ? 'wide' : 'squeezed',
    mouth: -1,
    step: 0.25,
    amp: 0.62,
    arms: n < 1 ? [2.7, 0, 2.7, 0] : [0.5, 0.9, 1.9, 0],
    rz: 0.16 * sin(n * PI),
  });
}
// There! It points, and cannot keep its arm still; then it sees what comes out.
function points(u) {
  const there = ease((u - OUCH - 0.84) / 0.15),
    p = base(SORE[0], SORE[1], 0.35 + 0.65 * there, {
      look: [0.5, u > FINDS[0][1] ? 0.4 : -0.3],
      mood: u > FINDS[0][1] && u < FINDS[2][1] + 0.3 ? 'wide' : 'open',
      mouth: 0.6,
      arms: u < 2.6 ? [0.2, 1.5 * there + 0.12 * sin(u * 22), 0.25, 0] : [0.4, 0, 0.4, 0],
      sq: 0.03 * sin(u * 22) * (u < FINDS[0][1] ? 1 : 0),
    });
  return p;
}
// Over and over like a barrel, there and back, eyes shut.
function rolls(u) {
  const k = (u - RAN) / (UP - RAN),
    to = 0.5 - 0.5 * cos(2 * PI * k),
    a = 2 * PI * to;
  q.setFromAxisAngle(Z, a);
  q2.setFromAxisAngle(v.set(0, 1, 0), 0.35);
  q.premultiply(q2);
  // Its middle stays as high as half of it is, however it lies.
  v.set(0, -0.5 * SIZE, 0).applyQuaternion(q);
  v.x += mix(ROLL[0], ROLL[1], to);
  v.y += SIZE * (0.5 * abs(cos(a)) + 0.46 * abs(sin(a))) + 0.1;
  v.z += GRASS[1] + 0.2;
  M.makeRotationFromQuaternion(q).setPosition(v);
  return base(0, 0, 0, { m: M, mood: 'squeezed', mouth: 1, arms: [1.5, 0, 1.5, 0] });
}
const UNDER = [CRATE[0] - 0.1, CRATE[1] + 1.2];
// It sees the crate up there, runs, jumps, and hangs on.
function hangs(him, u) {
  const { position: at } = him.J.chest,
    k = clamp01((u - UP - 0.08) / (GRAB - UP - 0.16)),
    leap = ease((u - GRAB + 0.14) / 0.14);
  const p = run([ROLL[0], GRASS[1] + 0.2], UNDER, k, { look: [0.3, 0.9], mood: 'wide', yaw: 0.35 + 0.4 * arc(k) });
  if (leap <= 0) return p;
  const swing = sin(u * 34 - 1.4);
  return blend(
    p,
    base(at.x + 0.1 * swing, at.z + 1.15, 0.3, {
      y: at.y - 0.55,
      rz: 0.28 * swing,
      arms: [2.95, 0.25, 2.95, 0.25],
      mood: 'squeezed',
      mouth: -0.7,
      amp: 0.25,
      step: u * 5,
    }),
    leap,
  );
}
// From one piece into the next it needs a moment to turn, and what is left of the old place goes with it.
const SEAMS = [0.12, OUCH, CLEAN, LET],
  SOFT = 0.12,
  KEEPS = ['x', 'y', 'z', 'yaw', 'rz'];
function smooth(him, u) {
  const p = kid(him, u),
    t = SEAMS.find((s) => u >= s && u < s + SOFT);
  if (t === undefined) return p;
  const a = kid(him, t - 1e-4),
    b = kid(him, t),
    k = 1 - ease((u - t) / SOFT);
  for (const n of KEEPS) p[n] = (p[n] ?? 0) + ((a[n] ?? 0) - (b[n] ?? 0)) * k;
  return p;
}
const seated = (k) =>
  base(SEAT[0], SEAT[1], 0.3, { sit: k, look: [-0.5, 0.6], arms: [0.5, 0.3, 0.5, 0.3], mouth: 0.8 });
// Down on its bottom, and then it has to laugh.
function drops(u) {
  const k = clamp01((u - LET) / 0.26),
    s = u - LET - 0.26,
    laugh = s > 0.35 && u < D.helps - 0.25;
  return {
    ...seated(ease(k * 2)),
    x: mix(UNDER[0], SEAT[0], k),
    z: mix(UNDER[1] + 0.1, SEAT[1], k),
    y: 0.9 * (1 - k * k) + 0.6 * arc(k) + 0.18 * arc(clamp01(s / 0.2)),
    sq: 0.22 * arc(clamp01(s / 0.18)) + (laugh ? 0.07 * sin(u * 30) : 0),
    mood: laugh ? 'squeezed' : s < 0.35 ? 'wide' : 'open',
    mouth: 1,
    arms: k < 1 ? [2.6, 0, 2.6, 0] : laugh ? [1.1, 0.3, 1.1, 0.3] : [0.5, 0.3, 0.5, 0.3],
  };
}
function kid(him, u) {
  if (u < OUCH) return comes(u);
  if (u < OUCH + 0.84) return ouch(u);
  if (u < CLEAN) return points(u);
  if (u < RAN) {
    const k = (u - CLEAN) / (RAN - CLEAN);
    return run(SORE, [ROLL[0], GRASS[1] + 0.2], k, { mood: 'squeezed', arms: [2.4, 0, 2.4, 0], yaw: mix(1, 0.35, k) });
  }
  if (u < UP) return rolls(u);
  return u < LET ? hangs(him, u) : drops(u);
}

export function meadow(him) {
  const { me, P } = him,
    u = P.meadow,
    on = u !== null;
  show(him, 'crate', false); // only there for the paint sheet, see model.js
  show(him, 'chest', on);
  me.grass.visible = on;
  me.kids.visible = on;
  if (!on) return;
  crate(him, u);
  me.grass.position.set(GRASS[0], 0, GRASS[1]);
  bend(me.grass, ease((u - RAN) / 0.1) * (1 - ease((u - UP) / 0.25)));
  me.kids.show(smooth(him, u));
}
