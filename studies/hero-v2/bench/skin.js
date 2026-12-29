// Stand-in shapes in the finished skin, to judge the paint while the parts are being modelled.
import * as T from 'three';
import { stand, ready } from './kit.js';
import { edges } from '../../shared/edges.js';
import { ball, melt, mesh, above } from '../../shared/solid.js';
import { dress } from '../rig.js';
import { headScar, scar } from '../skin/scars.js';
const go = stand();
const sphere = () => {
  const g = new T.SphereGeometry(1, 72, 48);
  g.deleteAttribute('uv');
  return g;
};
const head = edges(sphere().scale(1, 0.91, 0.98), 5, 14),
  glove = edges(
    mesh(
      melt(
        0.08,
        ball(0, -0.1, 0, 0.42, 0.4, 0.34),
        ball(0.3, -0.35, 0, 0.17),
        ball(0, -0.5, 0, 0.17),
        ball(-0.3, -0.35, 0, 0.17),
      ),
      [-0.7, -0.8, -0.6],
      [0.7, 0.5, 0.6],
      0.05,
    ),
    2.6,
    6.5,
  );
const lathe = (pts, n = 48) => {
  const g = new T.LatheGeometry(
    pts.map(([x, y]) => new T.Vector2(x, y)),
    n,
  );
  g.deleteAttribute('uv');
  return g;
};
const cuff = edges(
  lathe([
    [0.26, 0.2],
    [0.285, 0.19],
    [0.32, 0.2],
    [0.335, 0.22],
    [0.335, 0.4],
    [0.32, 0.425],
    [0.29, 0.43],
    [0.27, 0.41],
    [0.26, 0.2],
  ]),
  8,
  30,
);
{
  const p = cuff.attributes.position,
    a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const l = Math.hypot(p.getX(i), p.getZ(i)) || 1;
    a[i * 3] = -p.getZ(i) / l;
    a[i * 3 + 2] = p.getX(i) / l;
  }
  cuff.setAttribute('axisdir', new T.BufferAttribute(a, 3));
}
const dish = [];
for (let i = 0; i <= 26; i++) {
  const a = (i / 26) * (Math.PI / 2);
  dish.push([0.55 * Math.sin(a), -0.53 * Math.cos(a)]);
}
dish.push([0.55, 0.03], [0.53, 0.05], [0.4, 0.05]);
const bowl = edges(lathe(dish, 64), 5, 25),
  boot = edges(
    mesh(
      above(0.13, melt(0.06, ball(0, 0.27, 0.13, 0.425, 0.325, 0.47), ball(-0.1, 0.5, -0.08, 0.3, 0.3, 0.33))),
      [-0.6, 0.05, -0.6],
      [0.6, 1, 0.7],
      0.05,
    ),
    2.6,
    9,
  ),
  sole = edges(
    lathe([
      [0, 0],
      [0.42, 0],
      [0.46, 0.03],
      [0.46, 0.14],
      [0.42, 0.168],
      [0.3, 0.168],
    ])
      .scale(1, 1, 1.13)
      .translate(0, 0, 0.05),
    4,
    14,
  );
const parts = [
  { node: 'head', kind: 'vinyl', geometry: head },
  { node: 'body', kind: 'enamel', geometry: bowl },
];
for (const side of [-1, 1])
  parts.push(
    { node: 'hand', side, kind: 'white', geometry: glove.clone() },
    { node: 'hand', side, kind: 'steel', geometry: cuff.clone() },
    { node: 'boot', side, kind: 'vinyl', geometry: boot.clone() },
    { node: 'boot', side, kind: 'rubber', geometry: sole.clone() },
  );
const scars = [
  headScar('cut', [8, 58], [30, 28], 0.022, 1, 3),
  headScar('scrape', [-50, 20], [-20, 40], 0.11, 0.9),
  headScar('print', [-20, 10], [-17, 18], 0.12, 1),
  headScar('dent', [40, 5], [41, 6], 0.14, 0.7),
  scar('chip', 'body', [0.3, -0.05, 0.46], [0.36, -0.1, 0.42], 0.05),
  scar('cut', 'handL', [-0.1, -0.1, 0.33], [0.12, -0.2, 0.33], 0.014),
];
const me = (window.me = dress(
  go.renderer,
  parts,
  {
    body: [0, 1.16, 0],
    head: [0, 2.66, 0],
    bootL: [0.53, 0, 0.06],
    bootR: [-0.53, 0, 0.06],
    handL: [1.24, 1.26, 0.12],
    handR: [-1.24, 1.26, 0.12],
  },
  { scars, size: +(new URLSearchParams(location.search).get('size') ?? 2048), rays: 32 },
));
go.scene.add(me.root);
console.log(JSON.stringify(me.stats));
go.look(0.2, 0.05, 11, [0, 1.8, 0]);
ready();
