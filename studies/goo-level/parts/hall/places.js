// Where things of the hall stand: its wall line, frames on it, and small helpers for everybody who builds here.
import * as T from 'three';
import { VIOLET } from './colors.js';

const { sin, cos, PI, floor, atan2 } = Math;
// The middle of the hall, half its size, and the radius of its corners.
const MX = 33;
const MZ = -76;
const HX = 88;
const HZ = 108;
const R = 45;
export const MIDDLE = { x: MX, z: MZ };

export const rnd = (n) => {
  const v = sin(n * 91.713 + 7.31) * 43758.5453;
  return v - floor(v);
};

// The wall line, s in metres clockwise from the north-west; `in_` metres towards the middle. -> [x, z, nx, nz], n points inwards.
const A = 2 * (HX - R);
const B = 2 * (HZ - R);
const Q = (PI / 2) * R;
export const LONG = 2 * (A + B + 2 * Q);

export function wall(s, in_ = 0) {
  s = ((s % LONG) + LONG) % LONG;
  let turn = 0;
  const half = A + B + 2 * Q;
  if (s >= half) {
    s -= half;
    turn = 1;
  }
  let x;
  let z;
  let a;
  if (s < A) {
    x = -HX + R + s;
    z = -HZ;
    a = 0;
  } else if ((s -= A) < Q) {
    a = s / R;
    x = HX - R + R * sin(a);
    z = -HZ + R - R * cos(a);
  } else if ((s -= Q) < B) {
    a = PI / 2;
    x = HX;
    z = -HZ + R + s;
  } else {
    s -= B;
    a = PI / 2 + s / R;
    x = HX - R + R * sin(a);
    z = HZ - R - R * cos(a);
  }
  let nx = -sin(a);
  let nz = cos(a);
  if (turn) {
    x = -x;
    z = -z;
    nx = -nx;
    nz = -nz;
  }
  return [MX + x + nx * in_, MZ + z + nz * in_, nx, nz];
}
// The wall is told in fifty bays.
export const BAY = LONG / 50;

export const matrix = (x, y, z, yaw = 0, rx = 0, rz = 0) =>
  new T.Matrix4().compose(
    new T.Vector3(x, y, z),
    new T.Quaternion().setFromEuler(new T.Euler(rx, yaw, rz, 'YXZ')),
    new T.Vector3(1, 1, 1),
  );

// z of this frame looks into the hall.
export function onWall(s, y = 0, in_ = 0) {
  const [x, z, nx, nz] = wall(s, in_);
  return matrix(x, y, z, atan2(nx, nz));
}

// n little cubes in a ring.
export function bolt(m, r, n, y, k = 0.22) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI;
    m.box(sin(a) * r, y, cos(a) * r, k, k, k);
  }
}

export function flange(m, r, y, h = 0.7, ink = VIOLET) {
  m.ink(ink).drum(
    [
      [r, y - h / 2],
      [r + 0.45, y - h / 2 + 0.1],
      [r + 0.5, y],
      [r + 0.45, y + h / 2 - 0.1],
      [r, y + h / 2],
    ],
    20,
  );
}
