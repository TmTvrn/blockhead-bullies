import * as T from 'three';
import { stand, ready } from './kit.js';
import { plain } from '../paint.js';
import { makeFace, E, MOODS } from '../face.js';
const go = stand(),
  face = (go.face = makeFace());
const skull = new T.SphereGeometry(1, 72, 48).scale(...E);
{
  const p = skull.attributes.position,
    n = skull.attributes.normal,
    v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.set(v.x / E[0] ** 2, v.y / E[1] ** 2, v.z / E[2] ** 2).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
}
go.show([{ node: 'head', kind: 'vinyl', name: 'skull', geometry: skull }, ...face.parts]);
go.before.push((c) => {
  c.updateMatrixWorld();
  face.glints(c);
});
go.moods = Object.keys(MOODS);
// Several views in one picture: [[yaw, pitch, height, at, mood], ...], n in a row.
go.many = (list, n, w = 480, h = 420) => {
  const rows = Math.ceil(list.length / n),
    out = document.createElement('canvas');
  out.width = n * w;
  out.height = rows * h;
  const g = out.getContext('2d');
  go.renderer.setSize(w, h);
  go.camera.aspect = w / h;
  go.camera.updateProjectionMatrix();
  list.forEach(([yaw, pitch, far, at, mood], i) => {
    if (mood) face.express(mood);
    go.camera.fov = (2 * Math.atan(far / 2 / 16) * 180) / Math.PI;
    go.camera.updateProjectionMatrix();
    go.look(yaw, pitch, 16, at);
    go.draw();
    g.drawImage(go.renderer.domElement, (i % n) * w, Math.floor(i / n) * h);
  });
  go.shot = () => out.toDataURL('image/png');
};
let tris = 0;
for (const p of face.parts) tris += (p.geometry ?? p.mesh.geometry).index.count / 3;
go.tris = tris;
go.look(0, 0.02, 6.2, [0, 2.66, 0]);
ready();
