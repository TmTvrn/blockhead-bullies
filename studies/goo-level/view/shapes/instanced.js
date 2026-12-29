// Pictures of parts 3 and 4: belts of sponge pads, rollers and their frames, the breathing wringer, the log pile, the bully's own press,
// the lift with its chain, wheel and cage, the door half way, the thrown blocks. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
// Everything there is many of (drums, pads, gears, lamps, chain links) is instanced: `many(ctx, part, parts, n)` gives { put(i, matrix), hide(i), done() }.

import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROOM } from './room-parts.js';

const { PI } = Math;

export const TAU = PI * 2;

const M = new T.Matrix4();

const P = new T.Vector3();

const Q = new T.Quaternion();

const S = new T.Vector3();

const E = new T.Euler();

const NONE = new T.Matrix4().makeScale(0, 0, 0);

export const pose = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, order = 'XYZ') =>
  M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, order)), S.set(sx, sy, sz));

// pitch of the gears of the log pile, which mesh

// Materials for instances. three.js tells only the vertex shader about instancing, so the kit's surfaces forget how an instance is turned and light it as if it were not:
// this define tells both. 'brushed' is the steel of the drums: the kit's steel is a mirror, and in a purple hall full of slime a mirror is black and green.
const own = new WeakMap();

const twin = (ctx, kind) => {
  let all = own.get(ctx);
  if (!all) own.set(ctx, (all = {}));
  if (all[kind]) return all[kind];
  const s = ctx.mats[kind === 'brushed' ? 'steel' : kind],
    keep = s.userData;
  s.userData = {};
  const m = s.clone();
  m.userData = s.userData = keep;
  m.onBeforeCompile = s.onBeforeCompile;
  m.customProgramCacheKey = s.customProgramCacheKey;
  m.defines = { ...s.defines, USE_INSTANCING: '' };
  m.name = kind;
  if (kind === 'brushed') {
    m.color.set('#e9e4f6').multiplyScalar(1.7);
    m.envMapIntensity = 1.7;
  }
  return (all[kind] = m);
};

// ---- instances
export function many(ctx, id, parts, n, { shadow = true, ball } = {}) {
  // ball: [x, y, z, r] holds them all: then they cost nothing out of sight
  const by = new Map();
  for (const p of parts) {
    const g = new T.BufferGeometry(),
      c = p.geometry.attributes.position.count;
    for (const a of ['position', 'normal']) g.setAttribute(a, p.geometry.attributes[a]);
    g.setAttribute('edge', p.geometry.attributes.edge ?? new T.Float32BufferAttribute(new Float32Array(c), 1));
    g.setIndex(p.geometry.index ?? [...Array(c).keys()]);
    by.has(p.kind) ? by.get(p.kind).push(g) : by.set(p.kind, [g]);
  }
  const all = [...by].map(([kind, list]) => {
    const m = new T.InstancedMesh(list.length > 1 ? mergeGeometries(list) : list[0], twin(ctx, kind), n);
    m.name = kind;
    m.castShadow = shadow && !['clear', 'lamp', 'amber'].includes(kind);
    m.receiveShadow = kind !== 'slime';
    if (kind === 'clear') m.renderOrder = 2;
    m.frustumCulled = false;
    for (let i = 0; i < n; i++) m.setMatrixAt(i, NONE);
    ctx.group(id).add(m);
    return m;
  });
  return {
    put(i, m) {
      for (const a of all) a.setMatrixAt(i, m);
    },
    hide(i) {
      for (const a of all) a.setMatrixAt(i, NONE);
    },
    done() {
      if (ball && !all[0].frustumCulled)
        for (const a of all) {
          a.boundingSphere = new T.Sphere(new T.Vector3(ball[0], ball[1], ball[2]), ball[3]);
          a.frustumCulled = true;
        }
      for (const a of all) a.instanceMatrix.needsUpdate = true;
    },
    all,
  };
}

// One pool of a kind for a whole part, handed out one by one while the page is built: const i = share(ctx, 'p3', 'drum', make, 12).take()
const pools = new WeakMap();

export const share = (ctx, id, name, make, n, o) => {
  let all = pools.get(ctx);
  if (!all) pools.set(ctx, (all = {}));
  const k = id + name;
  if (!all[k]) {
    const m = many(ctx, id, make(ctx.shape), n, o);
    let next = 0;
    all[k] = {
      m,
      take: (c = 1) => {
        const i = next;
        next += c;
        if (next > n) throw new Error(`${k}: more than ${n}`);
        return i;
      },
    };
  }
  return all[k];
};

// A finished goo-room part: what never moves is joined, the rest comes back as groups by name.
export const split = (ctx, id, name, at, yaw = 0, size = 1) => {
  const made = ROOM[name].make(ctx.shape, {}),
    m = new T.Matrix4().compose(
      new T.Vector3(...at),
      new T.Quaternion().setFromEuler(new T.Euler(0, yaw, 0)),
      new T.Vector3(size, size, size),
    );
  ctx.still(id, made.parts, m);
  const nodes = {};
  for (const v of made.moving ?? []) {
    const g = ctx.moving(id, v.parts);
    g.matrixAutoUpdate = true;
    const rest = m.clone().multiply(v.parent ? new T.Matrix4() : ctx.shape.at(...v.at, ...(v.turn ?? [0, 0, 0])));
    rest.decompose(g.position, g.quaternion, g.scale);
    g.userData.rest = g.quaternion.clone();
    nodes[v.name] = g;
  }
  return nodes;
};

export const turn = (g, a, x = 0, y = 0, z = 1) => {
  g.quaternion.copy(g.userData.rest).multiply(Q.setFromAxisAngle(P.set(x, y, z), a));
};
