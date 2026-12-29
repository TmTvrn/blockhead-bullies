// Drops that swell, hang and fall. All of one place are one draw.
// Near: round. Far: three-sided. Beyond 42 metres a drop is smaller than a pixel, so nothing.
import * as T from 'three';
import { hash } from './chance.js';
import { geometry, tube } from './goo.js';
import { DRIP_V } from './shaders.js';

const { max, hypot, floor } = Math;
const PLACE = 18; // metres: long lists fall apart into places so big, each with its own distance

// One drip: the thread and the ball under it.
function unit(n, thread, ball) {
  const a = tube(thread, n),
    b = tube(
      ball.map((v) => 2 + v),
      n,
    ),
    k = a.P.length / 3;
  return { P: [...a.P, ...b.P], N: [...a.N, ...b.N], I: [...a.I, ...b.I.map((v) => v + k)] };
}
function byPlace(spots) {
  const places = new Map();
  for (const s of spots) {
    const k = [floor(s[0] / PLACE), floor(s[1] / PLACE), floor(s[2] / PLACE)].join();
    if (places.has(k)) places.get(k).push(s);
    else places.set(k, [s]);
  }
  return [...places.values()];
}
// The same drip at every spot, no two alike, seen from the first one.
function many({ P, N, I }, spots) {
  const [cx, cy, cz] = spots[0],
    n = P.length / 3,
    all = { P: [], N: [], I: [] },
    root = [],
    drip = [];
  spots.forEach(([x, y, z, long = 0.5, r = 0.07], i) => {
    const h = hash(x * 3.3 + z * 1.7 + i);
    for (const v of P) all.P.push(v);
    for (const v of N) all.N.push(v);
    for (const v of I) all.I.push(v + i * n);
    for (let k = 0; k < n; k++) {
      root.push(x - cx, y - cy, z - cz);
      drip.push(h, long, r, 2.6 + 4.5 * hash(h * 91));
    }
  });
  return geometry(all, { aRoot: [root, 3], aDrip: [drip, 4] });
}

export function makeDrips(ctx, { goo, add }) {
  const near = unit(7, [0, 0.03, 0.09, 0.2, 0.55, 0.8, 0.93, 1], [0, 0.2, 0.42, 0.64, 0.84, 1]),
    distant = unit(3, [0, 0.12, 0.6, 0.85, 1], [0, 0.35, 0.7, 1]),
    all = [];
  function cluster(spots, flow) {
    const at = new T.Vector3(...spots[0]),
      wide = spots.reduce((w, [x, y, z]) => max(w, hypot(x - at.x, y - at.y, z - at.z)), 0),
      ball = () => new T.Sphere(new T.Vector3(), wide + 3),
      u = { uFlow: { value: flow } },
      fine = many(near, spots),
      far = many(distant, spots),
      m = new T.Mesh(fine, goo('drip', { vertex: DRIP_V, uniforms: u }));
    fine.boundingSphere = ball();
    far.boundingSphere = ball();
    m.boundingSphere = ball();
    m.boundingBox = new T.Box3(new T.Vector3(-wide, -2, -wide), new T.Vector3(wide, 1, wide));
    m.position.copy(at);
    m.name = 'drips';
    m.visible = flow > 0.03;
    const o = { m, u, at, wide, fine, far, moves: false };
    all.push(o);
    return o;
  }
  // spots = [[x, y, z, length .2 to 1, r?], ...]
  function drips(id, spots) {
    if (!spots.length) return;
    for (const list of spots.length > 6 ? byPlace(spots) : [spots]) add(cluster(list, 1).m, id);
  }
  return {
    drips,
    // Drips for something that moves: hang the mesh into it, and say how much it drips: flow 0 (as it begins) to 1.
    loose(spots) {
      const o = cluster(spots, 0),
        flow = o.u.uFlow;
      o.moves = true;
      return {
        mesh: o.m,
        get flow() {
          return flow.value;
        },
        set flow(v) {
          flow.value = v;
          o.m.visible = v > 0.03;
        },
      };
    },
    // Drips all along an edge from a to b, no two alike.
    edge(id, a, b, { every = 0.55, long = 0.6, r = 0.07 } = {}) {
      const l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        spots = [];
      for (let s = every * 0.4; s < l; s += every * (0.45 + 1.4 * hash(s * 7.7 + a[0]))) {
        const u = s / l,
          h = hash(s * 3.1 + a[2]);
        spots.push([
          a[0] + (b[0] - a[0]) * u,
          a[1] + (b[1] - a[1]) * u,
          a[2] + (b[2] - a[2]) * u,
          long * (0.25 + 0.95 * h * h),
          r * (0.6 + 0.8 * hash(s * 9.1)),
        ]);
      }
      drips(id, spots);
    },
    tick() {
      for (const o of all) {
        if (o.moves) o.m.getWorldPosition(o.at);
        const d = ctx.camera.position.distanceTo(o.at) - o.wide;
        o.m.visible = o.u.uFlow.value > 0.03 && d < 42 * (ctx.detail ?? 1);
        o.m.geometry = d < 17 ? o.fine : o.far;
      }
    },
  };
}
