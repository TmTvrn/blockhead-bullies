// Every loose dot, puff, chip and star on the stage. One fixed pool, one draw
// per shape. Things vanish by shrinking, never by fading, so edges stay crisp.
import * as T from 'three';
import { ivory, ink } from '../../core/palette.js';
import { bake } from '../props/kit.js';

const { sin, cos, exp, min, max, hypot } = Math;
export const LIMIT = 600;
export const DOT = 0,
  PUFF = 1,
  CUBE = 2,
  STAR = 3,
  GLASS = 4;

const shapes = [
  // Unlit and bright: sparks and confetti.
  () => [bake('mote/dot', ({ add }) => add(new T.IcosahedronGeometry(1, 2), 0xffffff)), new T.MeshBasicMaterial()],
  () => [bake('mote/puff', ({ add }) => add(new T.SphereGeometry(1, 14, 10), 0xffffff)), new T.MeshLambertMaterial({ emissive: 0x3a352c })],
  () => [bake('mote/cube', ({ box }) => box(0xffffff, 0, 0, 0, 1, 1, 1)), new T.MeshLambertMaterial()],
  // Cut from paper with an ink edge, both faces the same.
  () => [
    bake('mote/star', ({ add }) => {
      const star = (color, r, z) => {
        const s = new T.Shape();
        for (let i = 0; i <= 60; i++) {
          const a = (i * Math.PI) / 30,
            k = r * (0.78 + 0.22 * cos(a * 5));
          s[i ? 'lineTo' : 'moveTo'](k * sin(a), k * cos(a));
        }
        add(new T.ShapeGeometry(s), color, 0, 0, z);
      };
      star(ink, 1.14, -0.03);
      star(ivory, 0.94, 0.03);
    }),
    new T.MeshBasicMaterial({ vertexColors: true }),
  ],
  () => [
    bake('mote/glass', ({ add }) => add(new T.SphereGeometry(1, 16, 12), 0xffffff)),
    new T.MeshPhongMaterial({ shininess: 90, specular: 0xffffff, emissive: 0x06302a }),
  ],
];

const paints = new Map();
function paint(hex) {
  let c = paints.get(hex);
  if (!c) paints.set(hex, (c = new T.Color(hex)));
  return c;
}

export function makeMotes(scene) {
  const batches = shapes.map((make, i) => {
    const [geo, mat] = make(),
      m = new T.InstancedMesh(geo, mat, LIMIT);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(LIMIT * 3), 3).setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false;
    m.count = 0;
    m.visible = false;
    m.name = 'Motes ' + i;
    m.castShadow = i === CUBE || i === GLASS;
    scene.add(m);
    return m;
  });
  const pool = Array.from({ length: LIMIT }, () => ({ live: false }));
  let next = 0,
    alive = 0;
  // Returns a recycled record. Set the odd field on it after the call.
  function emit(shape, color, x, y, z, vx, vy, vz, size, life) {
    const o = pool[next];
    next = (next + 1) % LIMIT;
    o.live = true;
    o.shape = shape;
    o.color = paint(color);
    o.x = x;
    o.y = y;
    o.z = z;
    o.vx = vx;
    o.vy = vy;
    o.vz = vz;
    o.size = size;
    o.life = life;
    o.age = 0;
    o.g = 0;
    o.drag = 0;
    o.floor = -Infinity;
    o.bounce = 0.35;
    o.spin = 0;
    o.turn = next * 1.7;
    o.stretch = 0;
    o.swell = false;
    return o;
  }
  const q = new T.Quaternion(),
    e = new T.Euler();
  function step(dt, lens) {
    alive = 0;
    for (const b of batches) b.count = 0;
    for (let i = 0; i < LIMIT; i++) {
      const o = pool[i];
      if (!o.live) continue;
      o.age += dt;
      if (o.age >= o.life) {
        o.live = false;
        continue;
      }
      alive++;
      if (o.age < 0) continue;
      const slow = o.drag ? exp(-o.drag * dt) : 1;
      o.vx *= slow;
      o.vz *= slow;
      o.vy = o.vy * slow - o.g * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.z += o.vz * dt;
      const p = o.age / o.life;
      let k;
      if (o.swell) k = p < 0.3 ? 1 - (1 - p / 0.3) ** 3 : 1 - ((p - 0.3) / 0.7) ** 2;
      else k = min(1, 0.35 + o.age * 18) * (p < 0.5 ? 1 : 1 - ((p - 0.5) / 0.5) ** 2);
      const s = max(0.0001, o.size * k);
      if (o.y < o.floor + s * 0.5 && o.vy < 0) {
        o.y = o.floor + s * 0.5;
        o.vy *= -o.bounce;
        o.vx *= 0.7;
        o.vz *= 0.7;
        o.spin *= 0.6;
      }
      const b = batches[o.shape],
        n = b.count++,
        m = b.instanceMatrix.array,
        at = n * 16;
      if (o.stretch) {
        // Speed lines lie along their own travel.
        const v = hypot(o.vx, o.vy, o.vz) || 1,
          ax = o.vx / v,
          ay = o.vy / v,
          az = o.vz / v,
          l = s * (1 + o.stretch * min(1, v / 6));
        const h = hypot(ax, az) || 1e-6,
          bx = az / h,
          bz = -ax / h;
        m[at] = bx * s;
        m[at + 1] = 0;
        m[at + 2] = bz * s;
        m[at + 3] = 0;
        m[at + 4] = -ay * bz * -s;
        m[at + 5] = (az * bx - ax * bz) * s;
        m[at + 6] = -ay * bx * s;
        m[at + 7] = 0;
        m[at + 8] = ax * l;
        m[at + 9] = ay * l;
        m[at + 10] = az * l;
        m[at + 11] = 0;
      } else if (o.shape === STAR) {
        // Stars always show their face, spinning in the lens plane.
        const f = lens.elements,
          a = o.turn + o.spin * o.age,
          c = cos(a) * s,
          d = sin(a) * s;
        for (let j = 0; j < 3; j++) {
          m[at + j] = f[j] * c + f[4 + j] * d;
          m[at + 4 + j] = f[4 + j] * c - f[j] * d;
          m[at + 8 + j] = f[8 + j] * s;
        }
        m[at + 3] = m[at + 7] = m[at + 11] = 0;
      } else if (o.spin) {
        const a = o.turn + o.spin * o.age;
        q.setFromEuler(e.set(a, o.turn * 2.3, a * 0.7));
        const { x, y, z, w } = q;
        m[at] = (1 - 2 * (y * y + z * z)) * s;
        m[at + 1] = 2 * (x * y + w * z) * s;
        m[at + 2] = 2 * (x * z - w * y) * s;
        m[at + 3] = 0;
        m[at + 4] = 2 * (x * y - w * z) * s;
        m[at + 5] = (1 - 2 * (x * x + z * z)) * s;
        m[at + 6] = 2 * (y * z + w * x) * s;
        m[at + 7] = 0;
        m[at + 8] = 2 * (x * z + w * y) * s;
        m[at + 9] = 2 * (y * z - w * x) * s;
        m[at + 10] = (1 - 2 * (x * x + y * y)) * s;
        m[at + 11] = 0;
      } else {
        const a = o.shape === CUBE ? o.turn : 0,
          c = cos(a) * s,
          d = sin(a) * s;
        m[at] = c;
        m[at + 1] = 0;
        m[at + 2] = -d;
        m[at + 3] = 0;
        m[at + 4] = 0;
        m[at + 5] = s;
        m[at + 6] = 0;
        m[at + 7] = 0;
        m[at + 8] = d;
        m[at + 9] = 0;
        m[at + 10] = c;
        m[at + 11] = 0;
      }
      m[at + 12] = o.x;
      m[at + 13] = o.y;
      m[at + 14] = o.z;
      m[at + 15] = 1;
      const c = b.instanceColor.array;
      c[n * 3] = o.color.r;
      c[n * 3 + 1] = o.color.g;
      c[n * 3 + 2] = o.color.b;
    }
    for (const b of batches) {
      b.visible = b.count > 0;
      if (b.count) b.instanceMatrix.needsUpdate = b.instanceColor.needsUpdate = true;
    }
  }
  return {
    emit,
    step,
    batches,
    get alive() {
      return alive;
    },
    clear() {
      for (const o of pool) o.live = false;
    },
  };
}
