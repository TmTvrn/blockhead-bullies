// The portal in a plain steel cup: big, small, from many sides and at many moments.
import * as T from 'three';
import { stand, ready } from './kit.js';
import { makePortal, flow } from '../portal.js';
import { makeCuff } from '../hands.js';
const go = stand(),
  g = new T.Group(),
  steel = new T.MeshStandardMaterial({ color: '#8d8a88', metalness: 1, roughness: 0.34 });
let p = null;
const cuff = makeCuff?.();
if (cuff) {
  g.add(new T.Mesh(cuff.steel, steel));
  p = makePortal(cuff.portal.r, cuff.portal);
  p.position.y = cuff.portal.y;
  g.add(p);
}
go.scene.add(g);
go.flow = flow;
go.p = p;
// views: [yaw, pitch, far], moments: seconds
go.sheet = (views, times, size = 400, push = 0) => {
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = views.length * size;
  c.height = times.length * size;
  go.renderer.setSize(size, size);
  go.camera.aspect = 1;
  go.camera.updateProjectionMatrix();
  flow.uPush.value = push;
  times.forEach((t, j) =>
    views.forEach((v, i) => {
      flow.uTime.value = t;
      go.look(v[0], v[1], v[2], [0, 0.2, 0]);
      go.draw();
      x.drawImage(go.renderer.domElement, i * size, j * size);
    }),
  );
  go.shot = () => c.toDataURL('image/png');
};
ready();
