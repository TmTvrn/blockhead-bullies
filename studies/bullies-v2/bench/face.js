// Face and hardware bench. Three heads stand before a board of hardware.
//   go.mood('rage', k?)   all three, settled        go.only('saw' | 'bomb' | 'walker' | 'wall' | 'heads')   what is shown
//   go.sheet(mood)        frames one head: go.at('bomb', { yaw, pitch, far })
import { stage } from './stage.js';
import { Board } from '../kit/solid.js';
import * as H from '../kit/hardware.js';
import { makeFace, MOODS } from '../kit/face.js';
const IDS = ['saw', 'bomb', 'walker'],
  faces = {},
  HOME = { saw: [-2.2, 1.6, 0], bomb: [0, 1.6, 0], walker: [2.2, 1.6, 0] };
const cut = (r, c) => [
  [-r + c, -r],
  [r - c, -r],
  [r, -r + c],
  [r, r - c],
  [r - c, r],
  [-r + c, r],
  [-r, r - c],
  [-r, -r + c],
];
function model() {
  const b = new Board(),
    nodes = [],
    parts = [],
    put = (l) => parts.push(...l),
    z = 0.1;
  for (const id of IDS) {
    nodes.push({ name: id, at: HOME[id] });
    if (id === 'bomb') b.plate(cut(0.9, 0.2), -0.2, 0.2, { bevel: 0.05 });
    else b.box(0, 0, -0.7, 1.8, 1.8, 1.8, { bevel: 0.05 });
    parts.push(b.take(id, 'yellow', 'plate'));
    put(
      H.many(
        [
          [-0.74, 0.74],
          [0.74, 0.74],
          [-0.74, -0.74],
          [0.74, -0.74],
        ].map(([x, y]) => (id === 'bomb' ? [x * 0.89, y * 0.98] : [x, y])),
        (p, i) => H.screw(id, { at: [...p, 0.2], r: 0.065, spin: i * 1.3 }),
      ),
    );
    faces[id] = makeFace(id, { node: id, size: 1.78, z: 0.2 });
    put(faces[id].parts);
  }
  nodes.push({ name: 'wall', at: [0, 2.4, -3] });
  b.plate(
    [
      [-2.5, -2],
      [2.5, -2],
      [2.5, 2],
      [-2.5, 2],
    ],
    -0.1,
    0.1,
    { bevel: 0.05 },
    [H.hole(1.8, 0.7, 0.18)],
  );
  parts.push(b.take('wall', 'yellow', 'wall'));
  put(H.screw('wall', { at: [-2, 1.5, z], r: 0.18 }));
  put(H.screw('wall', { at: [-1.4, 1.5, z], r: 0.18, washer: true, spin: 1 }));
  put(H.screw('wall', { at: [-0.8, 1.5, z], r: 0.18, gap: false }));
  put(H.screw('wall', { at: [1.8, 0.7, z], r: 0.18, sink: 0.08 }));
  put(H.rivet('wall', { at: [-0.2, 1.5, z], r: 0.15 }));
  put(H.bolt('wall', { at: [0.4, 1.5, z], r: 0.18 }));
  put(H.bolt('wall', { at: [1.05, 1.5, z], r: 0.18, washer: true, kind: 'black' }));
  put(H.nut('wall', { at: [1.7, 1.5, z], r: 0.18, washer: true }));
  put(H.pin('wall', { from: [-2.2, 0.7, 0.4], to: [-1.3, 0.7, 0.4], r: 0.1 }));
  put(H.pin('wall', { from: [-2.2, 0.2, 0.4], to: [-1.3, 0.2, 0.4], r: 0.1, cross: true, caps: 0.17 }));
  put(H.bearing('wall', { at: [-0.5, 0.5, z], r: 0.42 }));
  put(H.hub('wall', { at: [0.6, 0.5, z], r: 0.36 }));
  for (const [l, x, s] of [
    ['saw', -1.5, 1.3],
    ['walker', 0.1, 1.3],
    ['bomb', 1.7, 1.4],
  ]) {
    const k = H.key(l, { parent: 'wall', at: [x, -1, z], size: s, name: 'key' + l, spin: l === 'bomb' ? 0.7 : 0 });
    nodes.push(k.node);
    put(k.parts);
  }
  {
    const k = H.key('bomb', { parent: 'saw', at: [0, 0, -1.6], out: [0, 0, -1], size: 1.2 });
    nodes.push(k.node);
    put(k.parts);
  }
  {
    const k = H.key('walker', { parent: 'walker', at: [0.9, 0, -0.7], out: [1, 0, 0], size: 1, name: 'side' });
    nodes.push(k.node);
    put(k.parts);
  }
  return { nodes, parts };
}
stage({
  name: 'face',
  makeModel: model,
  makeActing: () => ({
    pose() {},
    tick(dt) {
      for (const f of Object.values(faces)) f.tick(dt);
    },
  }),
});
const { go } = window,
  S = 0.43;
Object.assign(go, {
  faces,
  MOODS,
  all: (f) => IDS.forEach((i) => f(faces[i], i)),
  mood: (m, k = 1) =>
    go.all((f) => {
      f.express(m, k);
      f.settle();
    }),
  only: (w) => {
    for (const n of [...IDS, 'wall']) go.me.joints[n].visible = w === n || (w === 'heads' && n !== 'wall');
  },
  at: (w, o = {}) => {
    const [x, y] = w === 'heads' ? HOME.bomb : HOME[w];
    go.set({ yaw: 0, pitch: 0, far: 2.3, x: x * S, y: y * S, ...o });
    go.camera.near = 0.02;
    go.camera.updateProjectionMatrix();
  },
});
go.only('heads');
go.mood('idle');
