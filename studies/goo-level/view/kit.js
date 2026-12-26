// How things get into the picture. Every view module gets `ctx`:
//   ctx.T scene renderer camera L mats calm still   L = the level (sim/), mats = the goo room's materials by name
//   ctx.shape                                       everything of goo-room/kit/shapes.js: Board, soft, skin, screw, at, circle, own ...
//   ctx.still(partId, parts, matrix)                stands still for ever: joined with everything else of that part and material (cheap!)
//   ctx.moving(partId, parts, {seed})               a Group of its own, you move it
//   ctx.bring(partId, 'valve', {stage})             a finished goo-room part as a Group: { root, nodes, tick(t) }
//   ctx.set(partId, 'pump', { at, yaw, size })      a finished goo-room part standing still for ever (joined, cheap)
//   ctx.group(partId)                               the Group everything of that part hangs in. Shown only while he is near enough
//   ctx.on(event, fn)   ctx.light(partId, color, power, [x,y,z], far)   a point light; only the nearest few burn
//   ctx.quality         { name, fine, shadow, pixel } and ctx.tune = [(quality) => ...]
// Parts are { kind, geometry } like in the goo room. Matrix: ctx.shape.at(x, y, z, rx, ry, rz).
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { kit as shape } from '../../goo-room/kit/shapes.js';
import { meshes, build } from '../../goo-room/kit/put.js';
import { ROOM } from './room-parts.js';
export function makeCtx(base) {
  const { scene, mats, L } = base, groups = {}, stills = new Map(), lamps = [], cache = {};
  const clean = (g) => { const c = new T.BufferGeometry(), n = g.attributes.position.count; c.setAttribute('position', g.attributes.position.clone()); c.setAttribute('normal', g.attributes.normal.clone()); c.setAttribute('edge', g.attributes.edge?.clone() ?? new T.Float32BufferAttribute(new Float32Array(n), 1)); c.setIndex(g.index ? g.index.clone() : [...Array(n).keys()]); return c; };
  const ctx = { ...base, T, shape, mats, L, tune: [], lamps,
    group(id) { return (groups[id] ??= Object.assign(new T.Group(), { name: id })); }, groups,
    still(id, parts, m) { for (const p of parts) { if (!mats[p.kind]) throw new Error('no material ' + p.kind); const g = clean(p.geometry); if (m) { g.applyMatrix4(m); if (m.determinant() < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; } } const k = id + '|' + p.kind; stills.has(k) ? stills.get(k).push(g) : stills.set(k, [g]); } },
    moving(id, parts, { seed } = {}) { const g = new T.Group(); g.add(...meshes(parts, mats)); if (seed) g.traverse((o) => (o.userData.seed = seed)); ctx.group(id).add(g); return g; },
    bring(id, name, options = {}) { const b = build(ROOM[name], mats, options); ctx.group(id).add(b.root); return b; },
    set(id, name, { at = [0, 0, 0], yaw = 0, size = 1, stage, lean = [0, 0] } = {}) {
      const made = (cache[name + stage] ??= ROOM[name].make(shape, stage === undefined ? {} : { stage })), m = new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(lean[0], yaw, lean[1], 'YXZ')), new T.Vector3(size, size, size)); ctx.still(id, made.parts, m);
      const where = {}; for (const v of made.moving ?? []) { const w = (where[v.name] = (where[v.parent] ?? new T.Matrix4()).clone().multiply(shape.at(...v.at, ...(v.turn ?? [0, 0, 0])))); ctx.still(id, v.parts, m.clone().multiply(w)); }
    },
    light(id, color, power, at, far = 14) { const l = { id, color: new T.Color(color), power, at: new T.Vector3(...at), far, on: 1 }; lamps.push(l); return l; },
    on: L.on,
    // Joins what was collected. Called once, when every module has had its say.
    bake() {
      for (const [k, list] of stills) { const [id, kind] = k.split('|'), m = new T.Mesh(mergeGeometries(list), mats[kind]); m.name = kind; m.castShadow = !['clear', 'lamp', 'wall'].includes(kind); m.receiveShadow = kind !== 'slime'; if (kind === 'clear') m.renderOrder = 2; else if (kind === 'lilac') m.renderOrder = 1; m.matrixAutoUpdate = false; ctx.group(id).add(m); } stills.clear();
      for (const [id, g] of Object.entries(groups)) { scene.add(g); g.updateMatrixWorld(true); g.userData.box = new T.Box3().setFromObject(g); void id; }
    },
    near(p, always) { for (const [id, g] of Object.entries(groups)) g.visible = always.has(id) || g.userData.box.distanceToPoint(p) < ctx.reach; }, reach: 62,
  };
  return ctx;
}
