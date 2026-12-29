// Many of the same in one draw, and joining shapes (used by the parts, fittings.js and rooms).
// Everything there is many of (drums, pads, gears, lamps, chain links) is instanced: `many(ctx, part, parts, n)` gives { put(i, matrix), hide(i) }.

import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Flock } from '../engine/flock.js';
import { ROOM } from './room-parts.js';
import { shade } from './shade.js';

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

// 'brushed' is the steel of the drums: the kit's steel is a mirror, and in a purple hall full of slime a mirror is black and green.
const brushed = new WeakMap();

const lacquer = (ctx, kind) => {
  if (kind !== 'brushed') return ctx.mats[kind];
  if (brushed.has(ctx)) return brushed.get(ctx);
  const { steel } = ctx.mats,
    { userData } = steel;
  steel.userData = {}; // clone() would write it out as text
  const m = steel.clone();
  m.userData = steel.userData = userData;
  for (const n of ['onBeforeCompile', 'onBeforeRender', 'customProgramCacheKey']) m[n] = steel[n];
  m.defines = { ...steel.defines };
  m.name = kind;
  m.color.set('#e9e4f6').multiplyScalar(1.7);
  m.envMapIntensity = 1.7;
  brushed.set(ctx, m);
  return m;
};

// A shape with exactly what the kit's surfaces ask for, so that shapes can be joined.
export function clean(geometry) {
  const g = new T.BufferGeometry(),
    n = geometry.attributes.position.count;
  for (const a of ['position', 'normal']) g.setAttribute(a, geometry.attributes[a]);
  g.setAttribute('edge', geometry.attributes.edge ?? new T.Float32BufferAttribute(new Float32Array(n), 1));
  g.setIndex(geometry.index ?? [...Array(n).keys()]);
  return g;
}
// The shapes of one kind joined to one: Map(kind => geometry).
export function byKind(parts) {
  const by = new Map();
  for (const { kind, geometry } of parts) {
    const g = clean(geometry);
    by.has(kind) ? by.get(kind).push(g) : by.set(kind, [g]);
  }
  for (const [kind, list] of by) by.set(kind, list.length > 1 ? mergeGeometries(list) : list[0]);
  return by;
}

// ---- instances. shadow: true, false, or a simpler geometry that throws it for all the parts together.
export function many(ctx, id, parts, n, { shadow = true } = {}) {
  const all = [...byKind(parts)].map(([kind, geometry]) =>
    new Flock(geometry, lacquer(ctx, kind), n, {
      name: kind,
      cast: shadow === true && !['clear', 'lamp', 'amber'].includes(kind),
      receive: kind !== 'slime',
      order: kind === 'clear' ? 2 : 0,
    }).addTo(ctx, ctx.group(id)),
  );
  if (shadow.isBufferGeometry) all.push(shade(ctx, ctx.group(id), clean(shadow), n));
  return {
    put(i, m) {
      for (const a of all) a.setMatrixAt(i, m);
    },
    hide(i) {
      for (const a of all) a.setMatrixAt(i, NONE);
    },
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
