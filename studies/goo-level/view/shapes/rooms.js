// Pictures of the two hidden rooms: grate, bubble and loose sponges of the drain; door, shields, locks, press, spray, cage and hatch of the pump
// room; Cobra's puddles, Guzzler's burps and his suction. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
//   acidSign(ctx, partId, matrix, size)     THE sign for acid, the same on machine, channel and tank: a fat drop over a wave, on a round amber plate, looking to +z
//   inner(ctx, id)                          a room nobody sees from outside: { show(on) } hides everything of that part, however near he is

import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { PI, sin, cos } = Math;

export const TAU = PI * 2;

const M = new T.Matrix4();

const P = new T.Vector3();

const Q = new T.Quaternion();

const S = new T.Vector3();

const E = new T.Euler();

export const pose = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));

export const inner = (ctx, id) => {
  let box = null;
  return {
    show(on) {
      const g = ctx.groups[id];
      if (!g?.parent) return;
      if (!box) {
        box = new T.Group();
        box.name = id + '-inside';
        ctx.scene.add(box);
        box.add(g);
      }
      box.visible = on;
    },
  };
};

export function many(ctx, id, parts, n) {
  const by = {};
  for (const p of parts) {
    const g = new T.BufferGeometry(),
      c = p.geometry.attributes.position.count;
    for (const a of ['position', 'normal']) g.setAttribute(a, p.geometry.attributes[a]);
    g.setAttribute('edge', p.geometry.attributes.edge ?? new T.Float32BufferAttribute(new Float32Array(c), 1));
    g.setIndex(p.geometry.index ?? [...Array(c).keys()]);
    (by[p.kind] ??= []).push(g);
  }
  const all = Object.entries(by).map(([kind, l]) => {
    const m = new T.InstancedMesh(l.length > 1 ? mergeGeometries(l) : l[0], ctx.mats[kind], n);
    m.name = kind;
    m.count = 0;
    m.castShadow = !['clear', 'lamp', 'slime'].includes(kind);
    m.receiveShadow = kind !== 'slime';
    if (kind === 'clear') m.renderOrder = 2;
    m.frustumCulled = false;
    ctx.group(id).add(m);
    return m;
  });
  return {
    all,
    put(i, m) {
      for (const a of all) a.setMatrixAt(i, m);
    },
    show(c) {
      for (const a of all) {
        a.count = c;
        a.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

export const lathe = (K, kind, line, n = 40, at) => {
  const b = new K.Board();
  b.turned(line, n, at ? { at } : {});
  return b.take(kind);
};

export const disc = (r, n = 40) =>
  Array.from({ length: n }, (_, i) => [sin((-i * TAU) / n) * r, cos((-i * TAU) / n) * r]);

// ---- the sign
const signParts = (K) => {
  const b = new K.Board(),
    out = [],
    drop = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU,
      s = sin(a),
      c = cos(a),
      r = 0.27;
    const k = c > 0 ? 1 + 0.75 * c ** 6 : 1;
    drop.push([-s * r * (c > 0.3 ? 1 - 0.75 * ((c - 0.3) / 0.7) ** 1.3 : 1), c * r * k + 0.1]);
  }
  b.plate(disc(1), 0, 0.09, { bevel: 0.03 });
  out.push(b.take('black'));
  b.plate(disc(0.88), 0.09, 0.115, { bevel: 0.012 });
  out.push(b.take('amber'));
  b.plate(drop, 0.112, 0.15, { bevel: 0.015 });
  for (const y of [-0.38, -0.6]) {
    const top = [],
      low = [];
    for (let i = 0; i <= 18; i++) {
      const x = -0.56 + (i / 18) * 1.12,
        k = y < -0.5 ? 0.74 : 1;
      top.push([x * k, y + 0.05 * sin((i / 18) * TAU * 2) + 0.045]);
      low.push([x * k, y + 0.05 * sin((i / 18) * TAU * 2) - 0.045]);
    }
    b.plate([...low, ...top.reverse()], 0.112, 0.15, { bevel: 0.01 });
  }
  out.push(b.take('black'));
  return out;
};

export const acidSign = (ctx, id, m, size = 0.8) =>
  ctx.still(
    id,
    (ctx.signParts ??= signParts(ctx.shape)),
    m.clone().multiply(new T.Matrix4().makeScale(size, size, size)),
  );
