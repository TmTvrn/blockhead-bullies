// The three nuts that dance on his skin. Two of them fly up when he slams, and come down on his hood.
import * as T from 'three';
import { ease, mix } from '../../../../game/src/core/math.js';
import { NUTS, SKIN } from './model.js';
import { GRAV, HOODTOP, TAU } from './numbers.js';
import { bounce } from './pose.js';
import { NUTFALL, TOK } from './times.js';
const { PI, abs, cos, hypot, max, min, round, sin } = Math;
const HOME = [
    [-0.95, 0.95],
    [1.1, 0.75],
    [0.1, -1.05],
  ],
  // Where they lie when he has burst.
  LOST = [
    [-2.4, 4.0],
    [2.1, 3.6],
    [0.7, 4.7],
  ];
// Only for the length of one call.
const e = new T.Euler(0, 0, 0, 'YXZ'),
  M = new T.Matrix4(),
  spot = new T.Vector3(),
  at = new T.Vector3(),
  off = new T.Vector3();

// x, z on the skin, y over the hoop, v = how fast up; a = turned, r = turned over, s = how fast.
export const makeNuts = () =>
  Array.from({ length: NUTS }, (_, i) => ({
    x: HOME[i][0],
    z: HOME[i][1],
    y: 0,
    v: 0,
    a: i * 1.3,
    s: 0,
    r: 0,
    vx: 0,
    vz: 0,
  }));

// Time passes: each lies on the skin and jumps when the skin does.
export function dance(him, dt) {
  const { P, nuts, skin } = him;
  nuts.forEach((n, i) => {
    if (NUTFALL[i] && P.fly[i] < NUTFALL[i].at + TOK) return;
    const h = skin.height(n.x, n.z),
      w = skin.speed(n.x, n.z);
    if (n.y <= h + 0.01) {
      if (w > 1.7 && n.v <= w) {
        n.v = min(9.5, w * 1.25);
        n.s = 5 + 9 * abs(sin(++him.seed * 3.7));
        n.vx = (HOME[i][0] - n.x) * 1.2 + 0.7 * sin(him.seed * 5.1);
        n.vz = (HOME[i][1] - n.z) * 1.2 + 0.7 * cos(him.seed * 4.3);
        n.y = h + 0.02;
      } else if (n.v < -3) {
        n.v *= -0.3;
        n.y = h + 0.02;
      } else {
        n.y = h;
        n.v = 0;
        n.s = 0;
        n.r = round(n.r / PI) * PI;
      }
    }
    if (n.y > h + 0.01) {
      n.v -= GRAV * dt;
      n.y += n.v * dt;
      n.x += n.vx * dt;
      n.z += n.vz * dt;
      n.r += n.s * dt;
      n.a += dt * 2;
      const q = hypot(n.x, n.z);
      if (q > 1.6) {
        n.x *= 1.6 / q;
        n.z *= 1.6 / q;
      }
    }
  });
}

// Those on their way to his hood fly in the world, not with him; when they are home on the skin they are loose again.
function fly(him) {
  const { P, J, nuts } = him;
  NUTFALL.forEach((N, i) => {
    const a = P.fly[i],
      n = nuts[i];
    if (!(a < N.at + TOK)) return;
    const d = a - N.at;
    spot
      .set(...N.on)
      .applyMatrix4(J.visor.matrix)
      .applyMatrix4(J.body.matrix)
      .applyMatrix4(J.all.matrix);
    if (d < 0) {
      const s = a / N.at,
        y0 = SKIN - 0.6,
        v0 = (HOODTOP - y0 + (GRAV * N.at * N.at) / 2) / N.at;
      at.set(mix(N.by[0], N.on[0], s), y0 + v0 * a - (GRAV * a * a) / 2, mix(N.by[1], N.on[2], s));
      off.set(N.on[0], HOODTOP, N.on[2]);
      at.addScaledVector(off.subVectors(spot, off), ease((s - 0.7) / 0.3)).applyMatrix4(him.toDrum);
      n.x = at.x;
      n.y = at.y - SKIN;
      n.z = at.z;
    } else {
      const s = d / TOK;
      at.copy(spot).applyMatrix4(him.toDrum);
      n.x = mix(at.x, N.rest[0], s);
      n.z = mix(at.z, N.rest[1], s);
      n.y = mix(at.y - SKIN, 0, s) + (GRAV * TOK * TOK * s * (1 - s)) / 2;
    }
    n.v = d > 0 ? -4 : 0;
    n.vx = n.vz = 0;
    n.s = 7;
    n.r = a * (d < 0 ? 13 : 9);
    n.a = a * 2;
  });
}

export function placeNuts(him) {
  const { P, me, nuts } = him;
  fly(him);
  me.nuts.visible = !!P.nuts;
  nuts.forEach((n, i) => {
    if (P.burst >= 0) {
      const [y, k] = bounce(P.burst, SKIN + 0.6, 9 + i * 2, 0.0, 0.5),
        s = 1 - (1 - min(1, k)) ** 1.5,
        over = n.r * (1 - k) + 2 * TAU * k;
      M.makeRotationFromEuler(e.set(over, n.a, 0));
      M.setPosition(
        mix(n.x, LOST[i][0], s),
        y - SKIN + 0.22 * abs(sin(over)) + 0.18 * max(0, -cos(over)) + 0.01,
        mix(n.z, LOST[i][1], s),
      );
    } else {
      M.makeRotationFromEuler(e.set(n.r, n.a, 0));
      M.setPosition(n.x, n.y + 0.02 + 0.12 * abs(sin(n.r)), n.z);
    }
    me.nuts.setMatrixAt(i, M);
  });
  me.nuts.instanceMatrix.needsUpdate = true;
}
