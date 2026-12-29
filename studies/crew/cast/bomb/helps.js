// What the bomb needs for later: three little ones who bring him his fuse and his star, and the pool of warm light they
// sleep in.
import * as T from 'three';
import { ease } from '../../../../game/src/core/math.js';
import { little, blend } from '../../kit/little.js';
import { change, hauled } from '../../kit/change.js';
const { sin, max, PI } = Math,
  soft = (a, b, x) => ease((x - a) / (b - a));
export { change };
// How crooked the fuse sits in its socket from now on, and the star on the fuse.
export const CROOKED = [0.1, 0, 0.72],
  ASKEW = 0.5,
  LATE = 0.12;
const SIZE = 1.5;
export function helpers(m) {
  const g = new T.RingGeometry(0.01, 1, 40, 5).rotateX(-PI / 2),
    P = g.attributes.position,
    c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) c.fill(max(0, 1 - Math.hypot(P.getX(i), P.getZ(i))) ** 1.5, i * 3, i * 3 + 3);
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  const pool = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      color: 0,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  pool.visible = false;
  const kids = little(3);
  m.nodes.push({ name: 'night', parent: 'all', at: [0, 0, 0] });
  m.parts.push(
    { node: 'night', mesh: kids, name: 'little ones' },
    { node: 'night', mesh: pool, name: 'pool of light' },
  );
  return { kids, pool };
}
// They sleep where: x, z, yaw, lean, size. The third one leans on the first.
const BEDS = [
  [2.55, 1.35, 0.3, 0.3, SIZE],
  [-2.5, 1.2, -0.25, -0.32, SIZE * 0.94],
  [3.85, 1.75, 0.1, 0.36, SIZE * 0.8],
];
// Two for the fuse, the smallest carries the star over his head.
const FUSEWAY = {
    from: [-3.5, 2.9],
    to: [-0.5, 3.9],
    front: 2.0,
    back: 1.9,
    size: SIZE,
    tall: 1,
    home: [
      [1.9, 3.3, 0.35],
      [-2.9, 2.9, 0.1],
    ],
  },
  STARWAY = { from: [4.7, 2.5], to: [2.2, 3.6], front: 0, size: SIZE * 0.8, late: LATE, home: [[4.0, 2.6, -0.1]] };
export function hauling(kids, s) {
  const f = hauled(s, FUSEWAY),
    g = hauled(s, STARWAY),
    [a, b] = f.kids;
  let [c] = g.kids;
  const up = 1 - soft(1.7, 1.86, s);
  c = {
    ...c,
    yaw:
      s < 1.4
        ? blend({ yaw: -1.1 }, { yaw: c.yaw - 2 * PI * Math.round(c.yaw / (2 * PI)) }, soft(1.1, 1.4, s)).yaw
        : c.yaw,
    rx: (c.rx ?? 0) * (1 - up),
    arms: s < 1.86 ? [2.75, 0, 2.75, 0] : c.arms,
    mood: s < 1.1 ? 'open' : c.mood,
  };
  kids.show(a, b, c);
  return { fuse: f, star: { x: c.x, z: c.z, y: (c.y ?? 0) + SIZE * 0.8 * 1.02 * (1 - (c.sq ?? 0)) } };
}
// p: 0..1 once round. They breathe in turn. When he jerks up out of his nap, one of them wakes, looks, and is gone
// again.
export function sleeping(kids, p) {
  const w = soft(0.655, 0.675, p) * (1 - soft(0.82, 0.85, p));
  kids.show(
    ...BEDS.map(([x, z, yaw, lean, size], i) => {
      const b = 0.5 + 0.5 * sin(4 * PI * p + i * 2.1),
        up = i === 1 ? w : 0;
      return {
        x,
        z,
        yaw: yaw + 0.3 * up,
        rz: lean * (1 - 0.8 * up),
        rx: 0.05,
        size,
        sq: 0.05 - 0.06 * b,
        mood: up > 0.5 ? 'wide' : 'squeezed',
        look: [0.7, 0.8],
        mouth: up > 0.5 ? 0.1 : 0.16 * b,
        arms: [0.15 + 0.05 * b, 0.5, 0.15 + 0.05 * b, 0.5],
        y: 0,
      };
    }),
  );
}
