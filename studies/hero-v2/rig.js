// Puts him together: gathers the parts by joint and material, lays them out, bakes his skin, and hands out his joints.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shade } from '../hero/shade.js';
import { unfold } from './skin/unfold.js';
import { bakeMaps } from './skin/bake.js';
import { makeDamage } from './skin/damage.js';
import { makeMaterials } from './skin/material.js';
import { KINDS, NODES } from './skin/fields.js';
export const SCALE = 0.43;
const METAL = new Set(['steel', 'chrome', 'wire']),
  DENSE = { vinyl: 1, white: 1, enamel: 1.05, band: 1.05, rubber: 0.75, steel: 1.35, chrome: 1.5, wire: 0.85, socket: 1, dark: 0.35 };
const jointOf = (p) => (p.node === 'boot' ? (p.side > 0 ? 'bootL' : 'bootR') : p.node === 'hand' ? (p.side > 0 ? 'handL' : 'handR') : p.node);
export function dress(renderer, parts, rest, { size = 2048, scars = [], wear = 1, rays, only } = {}) {
  const joints = {}, root = new T.Group(), sets = new Map(), t0 = performance.now(), log = {};
  root.name = 'hero';
  for (const n of NODES) { const g = (joints[n] = new T.Group()); g.name = n; g.position.set(...(rest[n] ?? [0, 0, 0])); root.add(g); }
  root.updateMatrixWorld(true);
  const own = [];
  for (const p of parts) {
    const joint = jointOf(p);
    if (p.mesh) { joints[joint].add(p.mesh); own.push(p.mesh); continue; }
    const g = p.geometry, n = g.attributes.position.count, fill = (v, k = 1) => new T.BufferAttribute(new Float32Array(n * k).fill(v), k);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'edge', 'axisdir', 'kind'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.kind) g.setAttribute('kind', fill(KINDS.indexOf(p.kind)));
    g.setAttribute('node', fill(NODES.indexOf(joint)));
    if (!g.attributes.edge) g.setAttribute('edge', fill(0));
    if (!g.attributes.axisdir) g.setAttribute('axisdir', fill(0, 3));
    const morph = Object.keys(g.morphAttributes).length > 0, metal = METAL.has(p.kind), key = joint + (metal ? ':metal' : ':shell') + (morph ? ':' + p.name : '');
    if (!sets.has(key)) sets.set(key, { joint, metal, list: [], morph, name: p.name, dense: 0, area: 0 });
    sets.get(key).list.push(p);
  }
  // Every kind keeps its own share of the sheet, so parts are laid out one by one and joined afterwards.
  const flat = [...sets.values()].flatMap((s) => s.list.map((p) => ({ s, p, geometry: p.geometry, dense: DENSE[p.kind] * (p.dense ?? 1) })));
  for (const f of flat) { const m = (f.mesh = new T.Mesh(f.geometry)); m.name = f.p.name ?? f.p.kind; joints[f.s.joint].add(m); }
  root.updateMatrixWorld(true);
  for (const side of [['body', 'head', 'bootL', 'bootR', 'coil'], ['handL'], ['handR']]) { const l = flat.filter((f) => side.includes(f.s.joint)).map((f) => f.mesh); if (l.length) shade(l, l); }
  for (const f of flat) f.mesh.removeFromParent();
  log.shade = performance.now() - t0;
  const { geometries, texels, pieces, used } = unfold(flat, size, size > 1024 ? 5 : 3);
  log.unfold = performance.now() - t0;
  const toys = [];
  for (const s of sets.values()) {
    const list = flat.map((f, i) => (f.s === s ? geometries[i] : null)).filter(Boolean), g = list.length > 1 ? mergeGeometries(list) : list[0];
    g.deleteAttribute('shade');
    toys.push({ geometry: g, rest: joints[s.joint].matrixWorld.clone(), group: s.joint.startsWith('hand') ? s.joint : 'body', s });
  }
  const maps = bakeMaps(renderer, toys, { size, texels, scars, wear, rays }), damage = makeDamage(renderer, toys.map((t) => t.geometry), 1024), paint = makeMaterials(maps, damage);
  log.bake = performance.now() - t0;
  const meshes = toys.map((t, i) => {
    const m = new T.Mesh(t.geometry, t.s.metal ? paint.metal : paint.shell);
    m.name = `${t.s.joint}-${t.s.metal ? 'metal' : 'shell'}${t.s.morph ? '-' + t.s.name : ''}`; m.castShadow = m.receiveShadow = true; m.userData.toy = i;
    joints[t.s.joint].add(m); return m;
  });
  return { root, joints, meshes, own, maps, damage, paint, toys, stats: { texels, pieces, used, ...log, triangles: [...meshes, ...own].reduce((s, m) => s + (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3, 0), draws: meshes.length + own.length } };
}
