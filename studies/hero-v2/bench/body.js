import * as T from 'three';
import { stand, ready } from './kit.js';
import { makeBody, REST, onHead } from '../body.js';
const go = stand(), body = makeBody();
go.show(body.parts);
let n = 0; const by = {};
for (const p of body.parts) { const t = p.geometry.index.count / 3; n += t; by[p.node + ' ' + p.name] = (by[p.node + ' ' + p.name] ?? 0) + t; }
console.log('triangles', n, JSON.stringify(by));
go.nodes.head.position.y = REST.head; go.nodes.body.position.y = REST.bowl;
// pose(head y, x, z, tilt x, tilt z, yaw)
go.pose = (y = REST.head, x = 0, z = 0, a = 0, b = 0, c = 0) => { const h = go.nodes.head, q = go.nodes.body; h.position.set(x, y, z); h.rotation.set(a, c, b); h.updateMatrix(); q.updateMatrix(); body.wind(q.matrix, h.matrix); };
go.body = body;
go.look(0, 0.02, 16, [0, 1.9, 0]);
ready();
