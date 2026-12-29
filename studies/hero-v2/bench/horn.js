// The horn alone on a plain black ball. go.horn is the horn; go.whip(kind, seconds) runs a motion up to that moment.
import * as T from 'three';
import { stand, ready } from './kit.js';
import { plain } from '../paint.js';
import { makeHorn } from '../horn.js';
const go = stand(),
  horn = (go.horn = makeHorn());
const skull = plain.vinyl.clone();
skull.onBeforeCompile = (h) => {
  Object.assign(h.uniforms, horn.uniforms);
  h.vertexShader = ('varying vec3 vP,vQ;\n' + h.vertexShader).replace(
    '#include <begin_vertex>',
    '#include <begin_vertex>\nvP=position;vQ=normal;',
  );
  h.fragmentShader = h.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vP,vQ;' + horn.spill)
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=hornSpill(vP,normalize(vQ))*.35;');
};
const ball = new T.SphereGeometry(1, 72, 48).scale(1, 0.91, 0.98);
go.show([{ node: 'head', kind: 'skull', name: 'skull', geometry: ball }, ...horn.parts], { ...plain, skull });
const head = go.nodes.head,
  rest = head.position.clone();
// The camera of the sheet: long lens, `h` units tall around (x,y) of the picture, turned by yaw.
go.lens = (yaw, h, [x, y], room, pose) => {
  go.camera.fov = 5;
  go.camera.updateProjectionMatrix();
  return [
    yaw,
    0,
    h / 2 / Math.tan((2.5 * Math.PI) / 180),
    [x * Math.cos(yaw), 2.66 + y, -x * Math.sin(yaw)],
    room,
    pose,
  ];
};
const MOVES = {
  still: () => {},
  // Run, then stop dead.
  stop: (t, o) => (o.position.z += t < 0.8 ? -14 + 18 * t : 0.4),
  turn: (t, o) => (o.rotation.y = 2.6 * Math.min(1, Math.max(0, t - 0.2) / 0.16)),
  jump: (t, o) => (o.position.y += Math.max(0, 14 * t - 22 * t * t)),
  // Chin up at once: the horn is thrown against the crown of his head.
  nodup: (t, o) => (o.rotation.x = -0.9 * Math.min(1, Math.max(0, t - 0.2) / 0.1)),
  // Backwards, then a dead stop: it is pressed flat against him.
  halt: (t, o) => (o.position.z -= t < 0.5 ? 18 * t : 9),
  nod: (t, o) => (o.rotation.x = 0.5 * Math.sin(t * 9)),
};
go.whip = (kind, until, p = {}, fps = 60) => {
  horn.reset();
  let far = 0;
  for (let t = 0; t <= until + 1e-9; t += 1 / fps) {
    head.position.copy(rest);
    head.rotation.set(0, 0, 0);
    MOVES[kind](t, head);
    head.updateMatrixWorld(true);
    horn.tick(1 / fps, head.matrixWorld, p);
    far = horn.points
      .at(-1)
      .toArray()
      .map((x) => +x.toFixed(3));
  }
  head.position.copy(rest);
  head.updateMatrixWorld(true);
  return far;
};
// Several pictures in one: [[yaw, pitch, far, at, room, () => pose], ...]
go.sheet = (list, cols) => {
  const c = document.createElement('canvas'),
    g = c.getContext('2d'),
    W = innerWidth,
    H = innerHeight;
  c.width = W * cols;
  c.height = H * Math.ceil(list.length / cols);
  list.forEach(([y, p, f, a, r, pose], i) => {
    if (r && r !== go.room.name) go.room.set(r);
    pose?.();
    go.look(y, p, f, a);
    go.draw();
    g.drawImage(go.renderer.domElement, (i % cols) * W, Math.floor(i / cols) * H, W, H);
  });
  go.shot = () => c.toDataURL('image/png');
};
go.look(0, 0.02, 9, [-0.3, 3.4, 0]);
ready();
if (!location.search.includes('still')) {
  let then = performance.now(),
    yaw = 0,
    spin = 0.3;
  addEventListener('pointermove', (e) => e.buttons && ((yaw -= e.movementX * 0.01), (spin = 0)));
  addEventListener(
    'keydown',
    (e) => ['1', '2', '3'].includes(e.key) && go.room.set(['studio', 'sunset', 'neon'][e.key - 1]),
  );
  const loop = (now) => {
    const dt = (now - then) / 1000;
    then = now;
    yaw += dt * spin;
    const q = now / 1000;
    head.rotation.set(0.12 * Math.sin(q * 1.7), 0.8 * Math.sin(q * 2.3) ** 5, 0);
    head.updateMatrixWorld(true);
    horn.tick(dt, head.matrixWorld, { stream: 0.5 + 0.5 * Math.sin(q * 0.5) });
    go.look(yaw, 0.08, 12, [0, 3.2, -0.4]);
    go.draw();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
