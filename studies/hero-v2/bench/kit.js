// A small photo stand for one module. show(parts) puts parts at their nodes' rest places.
import * as T from 'three';
import { makeRoom } from '../room.js';
import { plain } from '../paint.js';
export const REST0 = {
  body: [0, 1.16, 0],
  head: [0, 2.66, 0],
  boot: [0.53, 0, 0.06],
  hand: [1.24, 1.26, 0.12],
  coil: [0, 0, 0],
};
export function stand() {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(22, innerWidth / innerHeight, 0.1, 200);
  renderer.setSize(innerWidth, innerHeight);
  document.body.append(renderer.domElement);
  const room = makeRoom(renderer, scene),
    nodes = {};
  const view = { yaw: 0, pitch: 0.05, far: 14, at: [0, 2.2, 0] },
    before = [];
  const node = (n, side = 1) => {
    const k = n + (['boot', 'hand'].includes(n) ? side : '');
    if (!nodes[k]) {
      const g = (nodes[k] = new T.Group()),
        r = REST0[n];
      g.position.set(r[0] * side, r[1], r[2]);
      scene.add(g);
    }
    return nodes[k];
  };
  const go = (window.go = {
    T,
    scene,
    camera,
    room,
    view,
    nodes,
    renderer,
    before,
    look(yaw, pitch, far, at) {
      Object.assign(view, { yaw, pitch, far, at });
    },
    draw() {
      const { yaw, pitch, far, at } = view,
        c = Math.cos(pitch);
      camera.position.set(
        at[0] + Math.sin(yaw) * c * far,
        at[1] + Math.sin(pitch) * far,
        at[2] + Math.cos(yaw) * c * far,
      );
      camera.lookAt(...at);
      before.forEach((f) => f(camera));
      renderer.render(scene, camera);
    },
    shot() {
      go.draw();
      return renderer.domElement.toDataURL('image/png');
    },
    show(parts, paint = plain) {
      for (const p of parts) {
        const o = p.mesh ?? new T.Mesh(p.geometry, paint[p.kind]);
        o.name = p.name ?? p.kind;
        if (!p.mesh) o.castShadow = o.receiveShadow = true;
        node(p.node, p.side).add(o);
      }
    },
  });
  return go;
}
export const ready = () => {
  go.draw();
  document.body.classList.add('ready');
};
