// The jar with a little one inside, and the pump lamps at every checkpoint.
// jar: thing { friend, target }. Hit it: the glass bursts (view/fx.js), the lid flies off spinning.
// makeChecks(ctx): one lamp beside every place in L.checks: a sponge cushion on a violet pump under a glass bulb. When c.rung it is squeezed, the bulb fills with light and stays lit.
// All lamps together are five draws (cushions, sockets, glass, light, shine); only the pumps belong to what stands still.
import { floorAt } from '../../../../game/src/game/course/solids.js';
const { sin, cos, PI, min, max, exp, hypot, abs } = Math;
export const jar = (ctx, t) => {
  const K = ctx.shape;
  const board = new K.Board();
  const lid = new K.Board();
  const out = [];
  const cap = [];
  const at = t.at;
  board.turned(
    [
      [0.6, 0.1],
      [0.7, 0.1, 0.4],
      [0.74, 0.18, 1],
      [0.74, 1.34, 0.3],
      [0.66, 1.52, 0.5],
      [0.58, 1.56, 0.8],
      [0.58, 1.66, 1],
      [0.54, 1.66, 0.8],
      [0.54, 1.54],
      [0.62, 1.49],
      [0.69, 1.32],
      [0.69, 0.2],
      [0.6, 0.14],
    ],
    40,
    {},
  );
  out.push(board.take('clear'));
  board.turned(
    [
      [0, 0],
      [0.82, 0],
      [0.84, 0.05, 1],
      [0.8, 0.13, 1],
      [0, 0.13],
    ],
    36,
    {},
  );
  out.push(board.take('violet'));
  for (let i = 0; i < 3; i++) K.screw(out, sin(i * 2.1) * 0.78, 0.11, cos(i * 2.1) * 0.78, 0.045);
  lid.turned(
    [
      [0, 0],
      [0.64, 0],
      [0.66, 0.03, 1],
      [0.66, 0.17, 1],
      [0.6, 0.22, 0.6],
      [0.14, 0.24],
      [0, 0.24],
    ],
    32,
    {},
  );
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * PI;
    lid.box(sin(a) * 0.665, 0.1, cos(a) * 0.665, 0.04, 0.13, 0.03, { bevel: 0.01, at: K.at(0, 0, 0) });
  }
  cap.push(lid.take('amber' in ctx.mats ? 'violet' : 'violet'));
  for (const [x, z] of [
    [0, 0],
    [0.26, 0.1],
    [-0.2, 0.22],
    [-0.1, -0.28],
    [0.22, -0.2],
  ]) {
    lid.turned(
      [
        [0, 0.236],
        [0.05, 0.236],
        [0.05, 0.245],
        [0, 0.245],
      ],
      12,
      { at: K.at(x, 0, z) },
    );
  }
  cap.push(lid.take('dark'));
  const g = ctx.moving(t.partId, out);
  const l = ctx.moving(t.partId, cap);
  g.position.set(at.x, at.y, at.z);
  l.position.set(at.x, at.y + 1.66, at.z);
  let age = -1;
  return {
    tick(dt, time) {
      const dead = t.target.dead;
      if (dead && age < 0) age = 0;
      if (!dead) {
        age = -1;
        const d = hypot(L_(ctx).x - at.x, L_(ctx).z - at.z);
        const k = d < 9 && !ctx.calm ? 0.02 * max(0, sin(time * 9.4)) : 0;
        g.rotation.z = k;
        l.rotation.set(0, 0, k * 2);
        l.position.y = at.y + 1.66 + k;
      }
      g.visible = !dead;
      l.visible = !dead || age < 1.5;
      if (dead && age < 1.5) {
        age += dt;
        l.position.set(at.x + age * 1.4, at.y + 1.66 + 7 * age - 9 * age * age, at.z + age * 0.9);
        l.rotation.set(age * 9, 0, age * 6);
        l.scale.setScalar(max(0.001, min(1, (1.5 - age) * 3)));
      }
    },
  };
};
// Half the outline of a pear, from the bottom up.
const bulb = (r, y) =>
  Array.from({ length: 15 }, (_, i) => {
    const a = (i / 14) * 2.62;
    return [r * sin(a) + (i > 11 ? 0.012 * (i - 11) : 0), y - 0.09 - r * cos(a), i ? 1 : 0];
  });
const L_ = (ctx) => ctx.L.me;
export function makeChecks(ctx) {
  const { T, L, shape: K, scene, mats } = ctx;
  const all = [];
  const un = {};
  const n = L.checks.length;
  const O = new T.Object3D();
  const many = (g, mat, order = 0) => {
    const o = new T.InstancedMesh(g, mat, n || 1);
    o.frustumCulled = false;
    o.receiveShadow = true;
    o.renderOrder = order;
    o.count = 0;
    o.visible = false;
    scene.add(o);
    return o;
  };
  const board = new K.Board();
  const foam = K.soft(
    'foam',
    'cushion',
    (X, Y, Z) =>
      Math.max(hypot(X, Z) - 0.36, abs(Y - 0.17) - 0.17) * 0.7 +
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
  const cushions = many(foam, mats.foam);
  const sockets = many(board.take('steel').geometry, mats.steel);
  board.turned([...bulb(0.27, 0), ...bulb(0.235, 0).reverse()], 36, {});
  const bulbs = many(board.take('clear').geometry, mats.clear, 2);
  board.turned([...bulb(0.18, 0.02), [0, 0.1]], 28, {});
  const cores = many(board.take('amber').geometry, mats.amber);
  // The shine: one quad each that faces us, its strength in the color.
  const shines = many(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, map: soft(T) }),
    3,
  );
  const tone = new T.Color();
  const AMBER = new T.Color('#ffa436');
  shines.receiveShadow = false;
  shines.setColorAt(0, AMBER);
  const put = (o, i, x, y, z, rz, sx, sy = sx) => {
    O.position.set(x, y, z);
    O.rotation.set(0, 0, rz);
    O.scale.set(sx, sy, sx);
    O.updateMatrix();
    o.setMatrixAt(i, O.matrix);
  };
  for (const c of L.checks) {
    // Beside the way, where there is floor: right, left, then further.
    let x = c.x;
    let z = c.z;
    const free = (x, z) => {
      for (const [a, b] of [
        [0, 0],
        [0.5, 0],
        [-0.5, 0],
        [0, 0.5],
        [0, -0.5],
      ]) {
        const f = floorAt(L.solids, x + a, z + b, c.y + 1, 0, 0, un);
        if (!f || abs(f.y - c.y) > 0.12) return false;
      }
      for (const s of L.solids)
        if (
          s.on !== false &&
          s.top > c.y + 0.3 &&
          s.top - s.depth < c.y + 2 &&
          hypot(s.x - x, s.z - z) < (s.reach ?? 0) + 0.3 &&
          s.skin !== 'hidden'
        )
          return false;
      return (
        !L.sponges.some((s) => hypot(s.x - x, s.z - z) < (s.r ?? s.size[0]) + 1) &&
        !L.things.some((t) => t.at && t.view && abs(t.at.y - c.y) < 3 && hypot(t.at.x - x, t.at.z - z) < 1.3)
      );
    };
    let found = false;
    for (const r of [3.2, 2.6, 3.9, 2.1, 1.7]) {
      for (const a of [1.35, -1.35, 0.9, -0.9, 1.9, -1.9, 2.6, -2.6]) {
        const X = c.x + sin(c.yaw + a) * r;
        const Z = c.z + cos(c.yaw + a) * r;
        if (free(X, Z)) {
          x = X;
          z = Z;
          found = true;
          break;
        }
      }
      if (found) break;
    }
    if (!found) {
      x += sin(c.yaw + 1.57) * 1.6;
      z += cos(c.yaw + 1.57) * 1.6;
    }
    const m = K.at(x, c.y, z, 0, c.yaw, 0);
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
    ctx.still(c.part, out, m);
    all.push({
      c,
      light: Object.assign(ctx.light(c.part, '#ffad4a', 16, [x, c.y + 1.7, z], 9), { on: 0 }),
      k: 0,
      v: 0,
      s: 0,
      age: 9,
      was: false,
      x,
      z,
      y: c.y,
    });
  }
  return {
    all,
    tick(dt, t) {
      let i = 0;
      let lit = 0;
      let shine = 0;
      const cam = ctx.camera;
      for (const o of all) {
        const rung = o.c.rung;
        const d = hypot(cam.position.x - o.x, cam.position.y - o.y, cam.position.z - o.z);
        if (rung && !o.was) {
          o.age = 0;
          o.v = -9;
        }
        o.was = rung;
        o.age += dt;
        if (d > 62) {
          o.k = rung ? 1 : 0;
          o.light.on = rung ? 1 : 0;
          continue;
        }
        o.k += ((rung ? 1 : 0) - o.k) * (1 - exp(-dt * 3));
        o.v += (-o.s * 190 - o.v * 9) * min(dt, 0.02);
        o.s = max(-0.6, min(0.4, o.s + o.v * min(dt, 0.02)));
        const H = 1 + o.s + (rung ? 0 : 0.05 * sin(t * 2.2));
        const f = o.k * (0.93 + 0.07 * sin(t * 7 + o.x)) + max(0, 1 - o.age * 1.6) * 0.9;
        const w = ctx.calm ? 0 : 0.1 * exp(-o.age * 0.9) * sin(o.age * 8) + 0.02 * sin(t * 1.3 + o.z);
        o.light.on = f;
        put(cushions, i, o.x, o.y + 0.98, o.z, 0, 1 / Math.sqrt(H), H);
        put(sockets, i, o.x, o.y + 1.72, o.z, w, 1);
        put(bulbs, i, o.x, o.y + 1.72, o.z, w, 1);
        i++;
        if (o.k > 0.02) put(cores, lit++, o.x, o.y + 1.72, o.z, w, 0.35 + 0.65 * o.k + 0.3 * max(0, 1 - o.age * 2));
        if (f > 0.01) {
          O.position.set(o.x, o.y + 1.62, o.z);
          O.quaternion.copy(cam.quaternion);
          O.scale.setScalar(1.8 + f * 1.1);
          O.updateMatrix();
          shines.setMatrixAt(shine, O.matrix);
          shines.setColorAt(shine++, tone.copy(AMBER).multiplyScalar(min(1, f * 0.55)));
        }
      }
      show(cushions, i);
      show(sockets, i);
      show(bulbs, i);
      show(cores, lit);
      show(shines, shine);
      if (shine) shines.instanceColor.needsUpdate = true;
    },
  };
}
const show = (o, n) => {
  o.count = n;
  o.visible = n > 0;
  if (n) o.instanceMatrix.needsUpdate = true;
};
function soft(T) {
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
