// Turns what a part's make() returns into three.js objects. Everything of one kind in one node becomes one mesh.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { kit } from './shapes.js';
export function meshes(parts, mats) {
  const by = new Map(); for (const p of parts) by.has(p.kind) ? by.get(p.kind).push(p) : by.set(p.kind, [p]);
  return [...by].map(([kind, list]) => {
    const ways = list.some((q) => q.geometry.attributes.way); // how grain runs along a bent plank: (along, across, 1)
    if (!mats[kind]) throw new Error(`no material called ${kind}`);
    const clean = list.map(({ geometry: g }) => { const c = new T.BufferGeometry(), n = g.attributes.position.count; c.setAttribute('position', g.attributes.position); c.setAttribute('normal', g.attributes.normal); c.setAttribute('edge', g.attributes.edge ?? new T.Float32BufferAttribute(new Float32Array(n), 1)); if (ways) c.setAttribute('way', g.attributes.way ?? new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); c.setIndex(g.index ?? [...Array(n).keys()]); return c; });
    const m = new T.Mesh(mergeGeometries(clean), mats[kind]); m.name = kind; m.castShadow = !['clear', 'lamp', 'rim', 'river', 'cloud', 'hill'].includes(kind); m.receiveShadow = kind !== 'slime'; if (kind === 'clear') m.renderOrder = 2; else if (kind === 'lilac') m.renderOrder = 1; return m;
  });
}
export function build(part, mats, options = {}) {
  const made = part.make(kit, options), root = new T.Group(), nodes = {}; root.name = part.info.id; root.add(...meshes(made.parts, mats));
  for (const m of made.moving ?? []) { const g = (nodes[m.name] = new T.Group()); g.name = m.name; g.position.set(...m.at); if (m.turn) g.rotation.set(...m.turn); g.add(...meshes(m.parts, mats)); (m.parent ? nodes[m.parent] : root).add(g); }
  return { root, nodes, tick: (t) => made.tick?.(t, nodes) };
}
