import * as T from 'three';
import { stand, ready } from './kit.js';
import { plain } from '../paint.js';
import { makeHands, BAR } from '../hands.js';
import { flow } from '../portal.js';
const go = stand(),
  t0 = performance.now(),
  { parts, hands } = makeHands();
const n = parts.map((p) => [p.side, p.name, (p.geometry ?? p.mesh.geometry).index.count / 3]);
console.log(
  Math.round(performance.now() - t0),
  'ms',
  n.reduce((a, b) => a + b[2], 0),
  'triangles',
  JSON.stringify(n.filter((x) => x[0] > 0)),
);
const paint = { ...plain, white: plain.white.clone() };
paint.white.vertexColors = true;
paint.white.color.set('#cfc6c8');
go.show(parts, paint);
hands.forEach((h) => h.bind(go.nodes['hand' + h.side]));
go.hands = hands;
go.flow = flow;
flow.uTime.value = 5;
// One sheet: rows of closings, columns of sides, his left hand only.
const VIEWS = {
  front: [0, 0.05],
  back: [Math.PI, 0.05],
  thumb: [-Math.PI / 2, 0.05],
  out: [Math.PI / 2, 0.05],
  end: [0, -1.35],
  above: [2.6, 0.75],
  b: [-2.35, -0.6],
};
go.sheet = (closings, views, size = 300, bar = 0, side = 1) => {
  const W = views.length * size,
    H = closings.length * size,
    c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = W;
  c.height = H;
  go.renderer.setSize(size, size);
  go.camera.aspect = 1;
  go.camera.updateProjectionMatrix();
  go.nodes['hand' + side].visible = true;
  go.nodes['hand' + -side].visible = false;
  closings.forEach((t, j) => {
    hands.forEach((h) => h.close(t, bar));
    views.forEach((v, i) => {
      const [a, b, far = 4.3] = typeof v === 'string' ? VIEWS[v] : v;
      go.look(a, b, far, [1.24 * side, 1.12, 0.12]);
      go.draw();
      x.drawImage(go.renderer.domElement, i * size, j * size);
    });
  });
  go.shot = () => c.toDataURL('image/png');
};
go.rod = () => {
  const m = new T.Mesh(new T.CylinderGeometry(BAR.r, BAR.r, 1.8, 24).rotateZ(Math.PI / 2), plain.vinyl);
  m.position.set(...BAR.at);
  go.nodes.hand1.add(m);
};
// Everything but the light in one black: is the outline a hand?
go.black = (on = true) => {
  go.scene.overrideMaterial = on ? new T.MeshBasicMaterial({ color: '#000' }) : null;
};
go.look(0, 0.03, 9, [0, 1.2, 0]);
ready();
