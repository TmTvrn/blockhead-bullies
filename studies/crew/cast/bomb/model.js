// The bomb as he is in studies/bullies-v2/bomb, and what he needs to survive: a fuse one can hit, and for later two little ones who sleep at his feet in a pool of warm light.
import * as T from 'three';
import { makeModel as original } from '../../../bullies-v2/bomb/model.js';
import { Board } from '../../../bullies-v2/kit/solid.js';
import { FIRST } from '../../kit/fight.js';
import { littles } from '../../kit/first.js';
import { cable, strands, stump, torn } from '../../kit/broken.js';
export * from '../../../bullies-v2/bomb/model.js';
export function makeModel() {
  const m = original(), sleepers = littles(2, true), g = new T.RingGeometry(0.01, 1, 40, 5).rotateX(-Math.PI / 2), P = g.attributes.position, c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) c.fill(Math.max(0, 1 - Math.hypot(P.getX(i), P.getZ(i))) ** 1.5, i * 3, i * 3 + 3); g.setAttribute('color', new T.BufferAttribute(c, 3));
  const pool = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, color: 0, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); pool.visible = false;
  m.nodes.push({ name: 'night', parent: 'all', at: [0, 0, 0] }); m.parts.push({ node: 'night', mesh: sleepers, name: 'little ones' }, { node: 'night', mesh: pool, name: 'pool of light' });
  // The foot of the fuse sits in a brass socket: that is what a fist goes for, and what gleams when it may.
  const b = new Board(); b.turned([[0.29, -0.06], [0.5, -0.06, 1], [0.5, 0.12, 1], [0.41, 0.17, 1], [0.41, 0.36, 1], [0.35, 0.42, 1], [0.27, 0.42]], 14); m.parts.push(b.take('fuse0', 'brass', 'socket of the fuse'));
  // The fuse was torn out: its rubber skin in rags, and the two wires that should have told him when.
  stump(m, { after: 'fuse0', parent: 'lid', at: m.nodes.find((n) => n.name === 'fuse0').at, turn: [0.06, 0.5, -0.1] }, (b, take) => {
    torn(b, 0.27, { high: 0.42, n: 9, wide: 0.75, thick: 0.05, seed: 2 }); take('black', 'torn fuse');
    const red = [[0.08, 0, 0], [0.1, 0.42, 0.03], [0.26, 0.74, 0.1], [0.56, 0.72, 0.14]], blue = [[-0.08, 0, 0], [-0.09, 0.4, 0.02], [-0.2, 0.86, 0.08], [-0.44, 1.12, 0.04]];
    cable(b, red, 0.065); take('red', 'wire'); cable(b, blue, 0.065); take('blue', 'wire'); strands(b, red, 0.065); strands(b, blue, 0.065); take('brass', 'strands');
  });
  return { ...m, ...FIRST.bomb, sleepers, pool };
}
