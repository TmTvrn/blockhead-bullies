// The joints: from the numbers of the pose to where every part of him stands.
import * as T from 'three';
import { abs, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { lowPoint } from '../../kit/hull.js';
import { lay, loose, reach } from './band.js';
import { ride } from './cart.js';
import { ANKLE, AXLE, HIP, SLOT, SOLE } from './model.js';
import { LIFT, REACH, TAU, V, far } from './numbers.js';
import { FOOT } from './pose.js';
import { burst, drop } from './shatter.js';
const { exp, sqrt } = Math;
// Only for the length of one call.
const v = V(),
  w = V(),
  u = V(),
  eu = new T.Euler(0, 0, 0, 'YXZ'),
  UP = V(0, 1, 0),
  slot = V(),
  M1 = new T.Matrix4(),
  sunk = [0, 0]; // how deep the lowest edge of each sole is below its middle

// The edge of a sole, the slot and the hips seen from the axle, the top edges of a boot, the lowest corners of the housing.
const EDGE = [
    [-SOLE[0], SOLE[1]],
    [SOLE[0], SOLE[1]],
    [SOLE[0], SOLE[2]],
    [-SOLE[0], SOLE[2]],
    [0.52, SOLE[3]],
    [-0.52, SOLE[3]],
  ],
  RIDGE = SLOT[1] - AXLE[1],
  HIPS = [HIP[1] - AXLE[1], 0.52],
  TOPS = [
    [0.52, 0.72, 0.29],
    [0.52, 0.9, 0.15],
    [0.52, 0.9, -0.15],
    [0.52, 0.72, -0.29],
    [0.55, 0.56, 0.34],
    [0.5, 0.56, 0.5],
    [0.55, 0.56, -0.66],
    [0.6, 0.36, 0.8],
    [0.5, 0.36, 1.04],
  ].flatMap(([x, y, z]) => [V(x, y, z), V(-x, y, z)]),
  CORNERS = [-1.72, 1.72].flatMap((x) => [V(x, -2.03, 2.0), V(x, -2.03, 1.0)]),
  LEGS = [
    ['L', 1, 1],
    ['R', -1, 0],
  ].map(([n, side, i]) => ({ boot: 'boot' + n, leg: 'leg' + n, rod: 'rod' + n, side, i, ...FOOT[i] })),
  MOVED = ['front', 'window', 'clamp', 'arbor', 'key', 'cart', 'axleA', 'axleB'];

function body(him, buzz) {
  const { J, G, P } = him,
    B = J.body;
  B.quaternion.setFromEuler(
    eu.set(P.rx + G.rx.x + buzz(83, 0.006), P.ry + buzz(59, 0.004), P.rz + G.rz.x + buzz(71, 0.009)),
  );
  B.position
    .set(0, AXLE[1] - HIP[1], 0)
    .applyQuaternion(B.quaternion)
    .add(v.set(P.x + buzz(97, 0.012), HIP[1] + LIFT + min(P.y + G.y.x, 0.5) + P.h + buzz(89, 0.008), P.z));
  // He never sinks into the floor: neither his corners nor his round back.
  let low = lowPoint(CORNERS, B.quaternion, 9);
  v.set(1, 0, 0).applyQuaternion(B.quaternion);
  low = min(low, -2.05 * sqrt(max(0, 1 - v.y * v.y)) - 1.7 * abs(v.y)) + B.position.y;
  if (low < 0.03) B.position.y += 0.03 - low;
  B.updateMatrix();
  J.front.position.z += P.fr + G.fr.x + buzz(103, 0.006);
}
function boots({ J, P }) {
  for (const { boot, side, i, x, y, z, p, w: out } of LEGS) {
    const f = J[boot],
      down = P[p];
    f.quaternion.setFromEuler(eu.set(down, side * P[out], 0));
    let low = 9;
    for (const [ex, ez] of EDGE) low = min(low, v.set(ex, 0, ez).applyQuaternion(f.quaternion).y);
    sunk[i] = low;
    f.position.set(
      side * (HIP[0] + P[x]),
      P[y] + P.h - low * (1 - ease(P[y] / 0.9) * (1 - P.sit)),
      P[z] + (down > 0 ? SOLE[3] : SOLE[1]) * (1 - cos(down)),
    );
  }
}
// He sits down ON his boots: nothing of them ever goes up into the housing. On his back the boots give way, not he.
function sitDown({ J, P }) {
  const B = J.body;
  for (let k = 0; k < 2; k++) {
    let deep = 0;
    M1.copy(B.matrix).invert();
    for (const { boot } of LEGS) {
      const f = J[boot];
      for (const c of TOPS) {
        v.copy(c).applyQuaternion(f.quaternion).add(f.position).applyMatrix4(M1);
        const under =
          abs(v.z) < 0.64 && abs(abs(v.x) - HIP[0]) < 0.58
            ? -2.23
            : v.z < 2.1 && v.z > -1.2 && abs(v.x) < 1.76
              ? -2.06
              : 9;
        deep = max(deep, v.y - under);
      }
    }
    if (deep <= 0) return;
    if (P.sit > 0) for (const { boot } of LEGS) J[boot].position.z += deep * P.sit;
    B.position.y += deep * (1 - P.sit);
    B.updateMatrix();
  }
}
// Block and rod always point from the ankle to the hip. Out of rod, the boot comes along.
function legs({ J, P }) {
  const ankle = (f) => w.set(0, ANKLE, 0).applyQuaternion(f.quaternion).add(f.position),
    least = 0.2 - 2 * P.sit;
  for (const { boot, leg, rod, side, i } of LEGS) {
    const f = J[boot],
      hip = u.set(side * HIP[0], HIPS[0], 0).applyMatrix4(J.body.matrix),
      a = ankle(f);
    v.subVectors(hip, a);
    let long = v.length();
    if (long > REACH) {
      v.multiplyScalar((long - REACH) / long);
      f.position.add(v);
      a.add(v);
      v.subVectors(hip, a);
      long = REACH;
    }
    if (v.y < least) {
      f.position.y = max(-sunk[i], f.position.y - (least - v.y));
      v.subVectors(hip, ankle(f));
      long = v.length();
    }
    J[leg].position.copy(a);
    J[leg].quaternion.setFromUnitVectors(UP, v.normalize());
    J[rod].position.set(0, long, 0);
    J[rod].quaternion.identity();
  }
}

// ---- the ribbon
// What lay() in band.js wants to know, kept from picture to picture.
export const makeShape = () => ({ wave: [0, 0], hump: [0, 0], at: [0, 0, 0, 0, 0, 1], left: null });
const SAME = [
  'wind',
  'zf',
  'air',
  'up',
  'pile',
  'fall',
  'ring',
  'free',
  'raise',
  'drop',
  'melt',
  'tip',
  'shiver',
  'tight',
];
// He burst s seconds ago: the spring hops away behind him.
function hopOff(at, s) {
  const k = clamp01(s / 1.35),
    slow = (1 - k) ** 2,
    h = s < 0.62 ? 2.4 * hop(s / 0.62) : s < 0.95 ? 0.55 * hop((s - 0.62) / 0.33) : 0,
    squash = 1 - 0.3 * exp(-(s - 0.62) * 5) * cos((s - 0.62) * 21) * ease((s - 0.62) / 0.05);
  at[0] = mix(0, -1.5, k);
  at[1] = 1.72 * squash + h;
  at[2] = mix(0, 0.9, 1 - slow);
  at[3] = 1.7;
  at[4] = 1.4 - 5.2 * (1 - slow);
  at[5] = squash;
}
function ribbon(him) {
  const { shape, band, J, G, P, keyRest } = him,
    { matrix } = J.body,
    yaw = P.ry * (1 - P.free),
    boom = P.die > 0;
  slot.set(0, RIDGE, SLOT[2] + P.fr + G.fr.x);
  for (const n of SAME) shape[n] = P[n];
  shape.out = far(P.out);
  shape.q = max(0.25, P.q + (P.free || P.pile ? 0 : G.q.x));
  shape.wild = boom && !him.lost ? ease(P.die / 0.16) : 0;
  shape.left = him.lost ? him.heap : null;
  shape.wave[0] = P.wa;
  shape.wave[1] = P.wp;
  shape.hump[0] = P.ha;
  shape.hump[1] = P.hz;
  if (boom) hopOff(shape.at, P.die);
  // Pushing: so much ribbon that the front of the roll stands exactly at the cart. Shot: its middle flies where the clock says, whatever the body does.
  if (P.hold > 0) shape.q = mix(shape.q, reach(band, shape, matrix, slot, yaw, P.want, P.cart), P.hold);
  lay(band, shape, matrix, slot, yaw);
  him.me.ribbon.draw();
  // Key and arbor turn by exactly the turns that are left inside.
  const turn = TAU * (loose(shape.out) + P.wind + P.spin) + G.key.x;
  J.key.rotation.set(keyRest.x, keyRest.y, keyRest.z + turn);
  J.arbor.rotation.set(turn, 0, 0);
}

function face({ me, P, asked }) {
  const { face: f } = me,
    { F } = P,
    flash = clamp01(asked.flash ?? 0),
    paint = me.paint?.shared?.uFlash;
  f.express(F.mood, F.k);
  f.look?.(max(-1, min(1, F.look)), F.up);
  f.brow = F.brow;
  f.glow = F.glow;
  f.flash = flash;
  f.reduce = !!asked.reduce;
  if (paint) paint.value = flash * (asked.reduce ? 0.02 : 0.1);
}

export function apply(him) {
  const { J, P, live, rest } = him,
    sh = P.shake * P.calm,
    buzz = (a, k) => k * sh * sin(P.t * a);
  for (const n of MOVED) {
    J[n].position.copy(rest[n][0]);
    J[n].quaternion.copy(rest[n][1]);
  }
  J.all.rotation.set(0, P.aside, 0);
  J.all.position.set(P.away * sin(P.aside), 0, P.away * cos(P.aside));
  body(him, buzz);
  boots(him);
  sitDown(him);
  legs(him);
  ribbon(him);
  if (P.off >= 0) drop(him, P.off);
  ride(him);
  if (P.die > 0) burst(him, P.die);
  face(him);
  live.dizzy = P.dizzy;
  live.sigh = P.sigh;
}
