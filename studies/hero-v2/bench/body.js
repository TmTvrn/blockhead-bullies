import * as T from 'three';
import { stand, ready } from './kit.js';
import { plain } from '../paint.js';
import { dress } from '../rig.js';
import { makeFace } from '../face.js';
import { makeHorn } from '../horn.js';
import { makeHands } from '../hands.js';
import { makeBody, REST, onHead } from '../body.js';
const go = stand(),
  body = makeBody();
// Brushed steel needs tangents to stretch its light; here it goes without.
plain.steel.anisotropy = 0;
go.show(body.parts);
let n = 0;
const by = {};
for (const p of body.parts)
  if (p.geometry) {
    const t = p.geometry.index.count / 3;
    n += t;
    by[p.node + ' ' + p.name] = (by[p.node + ' ' + p.name] ?? 0) + t;
  }
console.log('triangles', n, JSON.stringify(by));
go.nodes.head.position.y = REST.head;
go.nodes.body.position.y = REST.bowl;
for (const d of [-1, 1]) go.nodes['boot' + d]?.position.set(d * REST.foot[0], REST.foot[1], REST.foot[2]);
// pose(head y, x, z, tilt x, tilt z, yaw)
go.pose = (y = REST.head, x = 0, z = 0, a = 0, b = 0, c = 0) => {
  const h = go.nodes.head,
    q = go.nodes.body;
  h.position.set(x, y, z);
  h.rotation.set(a, c, b);
  h.updateMatrix();
  q.updateMatrix();
  body.wind(q.matrix, h.matrix);
};
go.body = body;
// The rest of him, to judge the whole: unpainted, or dressed in his finished skin.
go.whole = (skin) => {
  const face = makeFace(),
    horn = makeHorn(),
    hands = makeHands(),
    rest = [...face.parts, ...horn.parts, ...hands.parts];
  if (!skin) {
    go.show(rest);
    for (const d of [-1, 1]) go.nodes['hand' + d].position.set(d * REST.hand[0], REST.hand[1], REST.hand[2]);
    go.before.push((c) => {
      c.updateMatrixWorld();
      face.glints?.(c);
    });
    return;
  }
  for (const n in go.nodes) go.scene.remove(go.nodes[n]);
  const f = REST.foot,
    h = REST.hand,
    me = dress(
      go.renderer,
      [...body.parts, ...rest],
      {
        body: [0, REST.bowl, 0],
        head: [0, REST.head, 0],
        bootL: f,
        bootR: [-f[0], f[1], f[2]],
        handL: h,
        handR: [-h[0], h[1], h[2]],
      },
      { size: 2048, rays: 24 },
    );
  go.scene.add(me.root);
  go.nodes.head = me.joints.head;
  go.nodes.body = me.joints.body;
  body.adopt(me.meshes.find((m) => m.name.startsWith('coil')).geometry);
  go.before.push((c) => {
    c.updateMatrixWorld();
    face.glints?.(c);
  });
  return JSON.stringify(me.stats);
};
go.look(0, 0.02, 16, [0, 1.9, 0]);
ready();
