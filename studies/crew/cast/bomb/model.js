// The bomb as he is in studies/bullies-v2/bomb, and what he needs to survive: a fuse one can hit, and for later two little ones who sleep at his feet in a pool of warm light.
import * as T from 'three';
import { makeModel as original } from '../../../bullies-v2/bomb/model.js';
import { FIRST } from '../../kit/fight.js';
import { littles } from '../../kit/first.js';
export * from '../../../bullies-v2/bomb/model.js';
export function makeModel() {
  const m = original(), sleepers = littles(2, true), g = new T.RingGeometry(0.01, 1, 40, 5).rotateX(-Math.PI / 2), P = g.attributes.position, c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) c.fill(Math.max(0, 1 - Math.hypot(P.getX(i), P.getZ(i))) ** 1.5, i * 3, i * 3 + 3); g.setAttribute('color', new T.BufferAttribute(c, 3));
  const pool = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, color: 0, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); pool.visible = false;
  m.nodes.push({ name: 'night', parent: 'all', at: [0, 0, 0] }); m.parts.push({ node: 'night', mesh: sleepers, name: 'little ones' }, { node: 'night', mesh: pool, name: 'pool of light' });
  return { ...m, ...FIRST.bomb, sleepers, pool };
}
