// The pump lamps: one beside every checkpoint. A sponge cushion on a violet pump under a glass bulb; when it is rung it is squeezed, the bulb fills with light and stays lit.
// All lamps together are five draws (cushions, sockets, glass, light, shine); only the pumps belong to what stands still.
import * as T from 'three';
import { floorAt } from '../../../../game/src/game/course/solids.js';

const { sin, cos, min, max, exp, hypot, abs, sqrt } = Math;
const AMBER = new T.Color('#ffa436');
const O = new T.Object3D();
const tone = new T.Color();
const under = {};

// => { all: [{ c: the checkpoint, light, x, y, z, ... }], tick }
export function makeChecks(ctx) {
  const { L, shape: K } = ctx;
  const draws = lampDraws(ctx);
  const all = L.checks.map((c) => {
    const [x, z] = spotBeside(L, c);
    ctx.still(c.part, pumpParts(K), K.at(x, c.y, z, 0, c.yaw, 0));
    const light = ctx.light(c.part, '#ffad4a', 16, [x, c.y + 1.7, z], 9);
    light.on = 0;
    // k: how full of light, s and v: how flat the cushion is and how fast that changes
    return { c, light, k: 0, v: 0, s: 0, age: 9, was: false, x, z, y: c.y };
  });
  return {
    all,
    tick(dt, t) {
      draws.begin();
      for (const o of all) if (glow(o, dt, t, ctx.camera.position)) draws.add(o, t, ctx);
      draws.end();
    },
  };
}

// Moves one lamp on. => is it near enough to be drawn?
function glow(o, dt, t, eye) {
  const { rung } = o.c;
  if (rung && !o.was) {
    o.age = 0;
    o.v = -9;
  }
  o.was = rung;
  o.age += dt;
  if (hypot(eye.x - o.x, eye.y - o.y, eye.z - o.z) > 62) {
    o.k = o.light.on = rung ? 1 : 0;
    return false;
  }
  const step = min(dt, 0.02);
  o.k += ((rung ? 1 : 0) - o.k) * (1 - exp(-dt * 3));
  o.v += (-o.s * 190 - o.v * 9) * step;
  o.s = max(-0.6, min(0.4, o.s + o.v * step));
  o.light.on = o.k * (0.93 + 0.07 * sin(t * 7 + o.x)) + max(0, 1 - o.age * 1.6) * 0.9;
  return true;
}

function lampDraws(ctx) {
  const { shape: K, mats, scene } = ctx;
  const n = ctx.L.checks.length || 1;
  const many = (geometry, material, order = 0) => {
    const o = new T.InstancedMesh(geometry, material, n);
    o.frustumCulled = false;
    o.receiveShadow = true;
    o.renderOrder = order;
    o.count = 0;
    o.visible = false;
    scene.add(o);
    return o;
  };
  const shape = lampShapes(K);
  const cushions = many(shape.cushion, mats.foam);
  const sockets = many(shape.socket, mats.steel);
  const bulbs = many(shape.bulb, mats.clear, 2);
  const cores = many(shape.core, mats.amber);
  // The shine: one quad each that faces us, its strength in the color.
  const shines = many(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, map: softSpot() }),
    3,
  );
  shines.receiveShadow = false;
  shines.setColorAt(0, AMBER);
  const draws = [cushions, sockets, bulbs, cores, shines];
  const put = (o, x, y, z, rz, sx, sy = sx) => {
    O.position.set(x, y, z);
    O.rotation.set(0, 0, rz);
    O.scale.set(sx, sy, sx);
    O.updateMatrix();
    o.setMatrixAt(o.count++, O.matrix);
  };
  return {
    begin() {
      for (const o of draws) o.count = 0;
    },
    add({ c, light, k, s, age, x, y, z }, t, { calm, camera }) {
      const f = light.on;
      const high = 1 + s + (c.rung ? 0 : 0.05 * sin(t * 2.2));
      const sway = calm ? 0 : 0.1 * exp(-age * 0.9) * sin(age * 8) + 0.02 * sin(t * 1.3 + z);
      put(cushions, x, y + 0.98, z, 0, 1 / sqrt(high), high);
      put(sockets, x, y + 1.72, z, sway, 1);
      put(bulbs, x, y + 1.72, z, sway, 1);
      if (k > 0.02) put(cores, x, y + 1.72, z, sway, 0.35 + 0.65 * k + 0.3 * max(0, 1 - age * 2));
      if (f <= 0.01) return;
      O.position.set(x, y + 1.62, z);
      O.quaternion.copy(camera.quaternion);
      O.scale.setScalar(1.8 + f * 1.1);
      O.updateMatrix();
      shines.setMatrixAt(shines.count, O.matrix);
      shines.setColorAt(shines.count++, tone.copy(AMBER).multiplyScalar(min(1, f * 0.55)));
    },
    end() {
      for (const o of draws) {
        o.visible = o.count > 0;
        if (o.visible) o.instanceMatrix.needsUpdate = true;
      }
      if (shines.visible) shines.instanceColor.needsUpdate = true;
    },
  };
}

function lampShapes(K) {
  const board = new K.Board();
  const foam = K.soft(
    'foam',
    'cushion',
    (X, Y, Z) =>
      max(hypot(X, Z) - 0.36, abs(Y - 0.17) - 0.17) * 0.7 +
      0.03 * (hypot(X, (Y - 0.17) * 1.6, Z) - 0.36) +
      0.02 * (K.noise(X * 6, Y * 6, Z * 6) - 0.5),
    [
      [-0.45, -0.05, -0.45],
      [0.45, 0.42, 0.45],
    ],
    0.05,
  ).geometry;
  if (!foam.attributes.edge)
    foam.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(foam.attributes.position.count), 1));
  board.turned(
    [
      [0, 0.31],
      [0.09, 0.31],
      [0.1, 0.27, 1],
      [0.1, 0.17, 1],
      [0.15, 0.14, 0.6],
      [0.14, 0.1],
      [0, 0.1],
    ],
    20,
    {},
  );
  const socket = board.take('steel').geometry;
  board.turned([...bulb(0.27, 0), ...bulb(0.235, 0).reverse()], 36, {});
  const glass = board.take('clear').geometry;
  board.turned([...bulb(0.18, 0.02), [0, 0.1]], 28, {});
  return { cushion: foam, socket, bulb: glass, core: board.take('amber').geometry };
}

// Half the outline of a pear, from the bottom up.
const bulb = (r, y) =>
  Array.from({ length: 15 }, (_, i) => {
    const a = (i / 14) * 2.62;
    return [r * sin(a) + (i > 11 ? 0.012 * (i - 11) : 0), y - 0.09 - r * cos(a), i ? 1 : 0];
  });

// Beside the way, where there is floor: right, left, then further. => [x, z]
function spotBeside(L, c) {
  for (const r of [3.2, 2.6, 3.9, 2.1, 1.7])
    for (const a of [1.35, -1.35, 0.9, -0.9, 1.9, -1.9, 2.6, -2.6]) {
      const x = c.x + sin(c.yaw + a) * r;
      const z = c.z + cos(c.yaw + a) * r;
      if (isFree(L, x, c.y, z)) return [x, z];
    }
  return [c.x + sin(c.yaw + 1.57) * 1.6, c.z + cos(c.yaw + 1.57) * 1.6];
}

// Level floor for its foot, and nothing that stands in its place.
function isFree(L, x, y, z) {
  for (const [a, b] of [
    [0, 0],
    [0.5, 0],
    [-0.5, 0],
    [0, 0.5],
    [0, -0.5],
  ]) {
    const f = floorAt(L.solids, x + a, z + b, y + 1, 0, 0, under);
    if (!f || abs(f.y - y) > 0.12) return false;
  }
  for (const s of L.solids)
    if (
      s.on !== false &&
      s.top > y + 0.3 &&
      s.top - s.depth < y + 2 &&
      hypot(s.x - x, s.z - z) < (s.reach ?? 0) + 0.3 &&
      s.skin !== 'hidden'
    )
      return false;
  return (
    !L.sponges.some((s) => hypot(s.x - x, s.z - z) < (s.r ?? s.size[0]) + 1) &&
    !L.things.some((t) => t.at && t.view && abs(t.at.y - y) < 3 && hypot(t.at.x - x, t.at.z - z) < 1.3)
  );
}

function pumpParts(K) {
  const board = new K.Board();
  const out = [];
  board.turned(
    [
      [0, 0],
      [0.56, 0],
      [0.58, 0.05, 1],
      [0.54, 0.16, 1],
      [0.34, 0.24, 0.5],
      [0.27, 0.34],
      [0.25, 0.82],
      [0.33, 0.88, 0.8],
      [0.35, 0.96, 1],
      [0.3, 1.0, 0.8],
      [0, 1.0],
    ],
    36,
    {},
  );
  out.push(board.take('violet'));
  board.turned(
    [
      [0.262, 0.42],
      [0.3, 0.44, 1],
      [0.3, 0.52, 1],
      [0.258, 0.54],
    ],
    28,
    {},
  );
  board.turned(
    [
      [0.255, 0.68],
      [0.29, 0.7, 1],
      [0.29, 0.75, 1],
      [0.255, 0.77],
    ],
    28,
    {},
  );
  board.hose(
    [
      [0.2, 0.3, -0.22],
      [0.42, 0.5, -0.34],
      [0.42, 1.2, -0.34],
      [0.3, 1.9, -0.22],
      [0, 2.02, -0.1],
      [0, 1.96, 0],
    ],
    0.035,
    10,
    {},
  );
  out.push(board.take('steel'));
  for (let i = 0; i < 5; i++) K.screw(out, sin(i * 1.257) * 0.47, 0.17, cos(i * 1.257) * 0.47, 0.045);
  return out;
}

// A round spot of light that fades to its rim.
function softSpot() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff');
  r.addColorStop(0.25, '#ffffff70');
  r.addColorStop(1, '#ffffff00');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}
