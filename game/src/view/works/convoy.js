// The way home for whatever they have taken: a slow line of flying winches with
// a house, a tree or a slice of meadow underneath, past everything Pip does all
// day, and up to the fists of the Overhang.
import * as T from 'three';
import { valley as v } from '../../core/palette.js';
import { FINALE } from '../../game/beats.js';
import { Forge } from './forge.js';
import { blades, lifter, links } from './iron.js';

const { sin, cos, atan2, hypot, min, max, PI } = Math;
const EVERY = 74;
const PACE = 5.5;
const DROP = 9;
const NEAR = 260;

function clod(f, r) {
  let low = 0;
  for (const [h, a, b, c] of [[0.5, 1, 1.03, v.lawnLip], [0.8, 0.98, 0.96, v.pith], [1.5, 0.94, 0.8, v.flesh], [1.2, 0.76, 0.4, v.terra]]) {
    f.drum(c, 0, low - h / 2, 0, r * b, r * a, h, 12, low ? c : v.lawn[0]);
    low -= h;
  }
}
const LOADS = [
  (f) => {
    clod(f, 4);
    f.drum(v.cream, 0, 0.9, 0, 2, 1.9, 1.8, 12);
    f.drum(v.apricot, 0, 2.4, 0, 2.4, 1.3, 1.2, 12);
    f.drum(v.flesh, 0, 3.3, 0, 1.3, 0.2, 0.8, 12);
    f.drum(v.core, 0, 0.8, 1.9, 0.6, 0.6, 0.3, 12, v.core, 'z');
  },
  (f) => {
    clod(f, 3.2);
    f.drum(v.trunk, 0, 1.4, 0, 0.5, 0.35, 2.8, 7);
    for (const [q, h, c] of [[2.6, 3.2, v.leafDeep], [2, 4.7, v.leaf], [1.2, 6, v.leafPale]]) f.drum(c, 0, h, 0, q, q * 0.86, 1.5, 10);
  },
  (f) => {
    clod(f, 5);
    for (const [x, z, s] of [[-2.4, -1, 0.8], [1.8, 1.4, 0.6], [1.4, -2, 0.7]]) {
      f.drum(v.trunk, x, 0.7 * s, z, 0.4 * s, 0.3 * s, 1.4 * s, 6);
      f.drum(v.leaf, x, 2.2 * s, z, 1.8 * s, 1.2 * s, 1.6 * s, 9);
    }
  },
];

export function makeConvoy(course, paint, reduce) {
  const root = new T.Group();
  const { fort } = course;
  // Along the west side, below eye level first, then up to the left fist.
  const way = [[-118, -14, -20], [-100, -6, -180], [-104, 2, -330], [-112, 14, -480], [-112, 52, -610], [fort.x - 92, fort.y + 8, fort.z - 34]];
  const at = [0];
  for (let i = 1; i < way.length; i++) at.push(at[i - 1] + hypot(...way[i].map((n, k) => n - way[i - 1][k])));
  const long = at.at(-1);
  const n = Math.floor(long / EVERY);
  const hubs = [];
  const loads = LOADS.map((load) => {
    const f = new Forge(1024);
    const fans = lifter(f, 0, 0, 0, 0, 0.9);
    if (!hubs.length) hubs.push(...fans);
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * PI) / 3;
      links(f, [2.6 * sin(a), -DROP + 0.2, 2.6 * cos(a)], [0.5 * sin(a), -1.2, 0.5 * cos(a)], 1.5);
    }
    f.push(0, -DROP, 0, 0.6);
    load(f);
    f.pop();
    const m = new T.InstancedMesh(f.geometry(), paint, Math.ceil(n / LOADS.length));
    m.frustumCulled = false;
    root.add(m);
    return m;
  });
  const wheel = new Forge(128);
  blades(wheel);
  const fans = new T.InstancedMesh(wheel.geometry(), paint, n * hubs.length);
  fans.frustumCulled = false;
  root.add(fans);
  const m4 = new T.Matrix4();
  const e = new T.Euler(0, 0, 0, 'YXZ');
  const q = new T.Quaternion();
  const p = new T.Vector3();
  const one = new T.Vector3();
  const count = LOADS.map(() => 0);
  return {
    root,
    update(stage, t) {
      const h = stage.hero;
      const over = stage.finale && stage.time - stage.finale.from > FINALE.chains;
      root.visible = !over;
      if (over) return;
      count.fill(0);
      let k = 0;
      for (let i = 0; i < n; i++) {
        const s = (i * EVERY + t * PACE * (reduce ? 0.3 : 1)) % (n * EVERY);
        let j = 0;
        while (j < at.length - 2 && at[j + 1] < s) j++;
        const u = min(1, (s - at[j]) / (at[j + 1] - at[j]));
        const [a, b] = [way[j], way[j + 1]];
        const x = a[0] + (b[0] - a[0]) * u;
        const z = a[2] + (b[2] - a[2]) * u;
        if (hypot(x - h.x, z - h.z) > NEAR) continue;
        const y = a[1] + (b[1] - a[1]) * u + 0.7 * sin(t * 0.7 + i * 2);
        const yaw = atan2(b[0] - a[0], b[2] - a[2]) + PI;
        // Out of nothing at one end, into the fist at the other.
        const size = max(0.001, min(1, s / 20, (n * EVERY - s) / 14));
        const kind = i % LOADS.length;
        q.setFromEuler(e.set(0.05, yaw, 0.03 * sin(t * 0.9 + i)));
        loads[kind].setMatrixAt(count[kind]++, m4.compose(p.set(x, y, z), q, one.setScalar(size)));
        for (let c = 0; c < hubs.length; c++) {
          const [hx, hy, hz] = hubs[c];
          p.set(hx * size, hy * size, hz * size).applyQuaternion(q);
          p.x += x;
          p.y += y;
          p.z += z;
          fans.setMatrixAt(k++, m4.compose(p, q.setFromEuler(e.set(0, t * (reduce ? 2 : 10) * (c % 2 ? 1 : -1), 0)), one.setScalar(0.9 * size)));
          q.setFromEuler(e.set(0.05, yaw, 0.03 * sin(t * 0.9 + i)));
        }
      }
      loads.forEach((m, i) => {
        m.count = count[i];
        m.instanceMatrix.needsUpdate = m.count > 0;
      });
      fans.count = k;
      fans.instanceMatrix.needsUpdate = k > 0;
    },
  };
}
