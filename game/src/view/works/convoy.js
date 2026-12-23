// The way home for whatever they have taken: a slow line of flying winches with
// a house, a tree or a slice of meadow underneath, past everything Pip does all
// day, and up to the fists of the Overhang.
import * as T from 'three';
import { mix } from '../../core/math.js';
import { valley as v } from '../../core/palette.js';
import { FINALE } from '../../game/beats.js';
import { Swarm } from './batch.js';
import { away, shapeOf } from './forge.js';
import { lifter, links } from './iron.js';
import { rotorShape } from './turning.js';

const { sin, cos, atan2, hypot, min, max, floor, PI } = Math;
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

// Where they are out of 0 to 1 between two stops, and past which stop.
function along(at, s) {
  let j = 0;
  while (j < at.length - 2 && at[j + 1] < s) j++;
  return [j, min(1, (s - at[j]) / (at[j + 1] - at[j]))];
}

export function makeConvoy({ fort }, paint, reduce) {
  // Along the west side, below eye level first, then up to the left fist.
  const way = [[-118, -14, -20], [-100, -6, -180], [-104, 2, -330], [-112, 14, -480], [-112, 52, -610], [fort.x - 92, fort.y + 8, fort.z - 34]];
  const at = [0];
  for (let i = 1; i < way.length; i++) at.push(at[i - 1] + away(way[i], way[i - 1]));
  const n = floor(at.at(-1) / EVERY);
  const long = n * EVERY;
  let hubs;
  const shapes = LOADS.map((load) => shapeOf((f) => {
    hubs = lifter(f, 0, 0, 0, 0, 0.9);
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * PI) / 3;
      links(f, [2.6 * sin(a), -DROP + 0.2, 2.6 * cos(a)], [0.5 * sin(a), -1.2, 0.5 * cos(a)], 1.5);
    }
    f.push(0, -DROP, 0, 0.6);
    load(f);
    f.pop();
  }));
  const root = new Swarm([...shapes, rotorShape()], n * (1 + hubs.length), paint, { cast: false, receive: false });
  const seat = new T.Matrix4();
  const p = new T.Vector3();
  return {
    root,
    update(stage, t) {
      const h = stage.hero;
      root.visible = !(stage.finale && stage.time - stage.finale.from > FINALE.chains);
      if (!root.visible) return;
      root.begin();
      for (let i = 0; i < n; i++) {
        const s = (i * EVERY + t * PACE * (reduce ? 0.3 : 1)) % long;
        const [j, u] = along(at, s);
        const [a, b] = [way[j], way[j + 1]];
        const x = mix(a[0], b[0], u);
        const z = mix(a[2], b[2], u);
        if (hypot(x - h.x, z - h.z) > NEAR) continue;
        // Out of nothing at one end, into the fist at the other.
        const size = max(0.001, min(1, s / 20, (long - s) / 14));
        root.put(x, mix(a[1], b[1], u) + 0.7 * sin(t * 0.7 + i * 2), z, size, atan2(b[0] - a[0], b[2] - a[2]) + PI, 0.05, 0.03 * sin(t * 0.9 + i), i % LOADS.length);
        root.getMatrixAt(root.n - 1, seat);
        hubs.forEach((o, c) => {
          p.copy(o).applyMatrix4(seat);
          root.put(p.x, p.y, p.z, 0.9 * size, t * (reduce ? 2 : 10) * (c % 2 ? 1 : -1), 0, 0, LOADS.length);
        });
      }
      root.end();
    },
  };
}
