// Drops that swell, hang and fall. All that hang from what stands still are two draws, the near ones and the far ones.
// Near: round. Far: three-sided. Beyond 42 metres a drop is smaller than a pixel, so nothing.
import * as T from 'three';
import { hash } from './chance.js';
import { geometry, tube } from './goo.js';
import { DRIP_V } from './shaders.js';
import { isShown, makeSeen } from '../engine/seen.js';

const { max, hypot, floor } = Math;
const PLACE = 9; // metres: long lists fall apart into places so big, each with its own distance
const ROUND = 17; // metres: so near they are round
const GONE = 42;

// A tube with n sides that the shader draws together to a point at both ends: there half of each square is nothing.
export function pointed(rows, n) {
  const q = tube(rows, n),
    last = (rows.length - 2) * n;
  q.I = q.I.filter((_, i) => {
    const square = floor(i / 6),
      second = i % 6 > 2;
    return second ? square < last : square >= n;
  });
  return q;
}
// One drip: the thread and the ball under it.
function unit(n, thread, ball) {
  const a = pointed(thread, n),
    b = pointed(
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
// What the shader wants to know of a drip: phase, length, radius, seconds a round.
function habits([x, , z, long = 0.5, r = 0.07], i) {
  const h = hash(x * 3.3 + z * 1.7 + i);
  return [h, long, r, 2.6 + 4.5 * hash(h * 91)];
}
// The same drip at every spot, no two alike, seen from the first one.
function many({ P, N, I }, spots) {
  const [cx, cy, cz] = spots[0],
    n = P.length / 3,
    all = { P: [], N: [], I: [] },
    root = [],
    drip = [];
  spots.forEach((s, i) => {
    const [x, y, z] = s,
      own = habits(s, i);
    for (const v of P) all.P.push(v);
    for (const v of N) all.N.push(v);
    for (const v of I) all.I.push(v + i * n);
    for (let k = 0; k < n; k++) {
      root.push(x - cx, y - cy, z - cz);
      drip.push(...own);
    }
  });
  return geometry(all, { aRoot: [root, 3], aDrip: [drip, 4] });
}

export function makeDrips(ctx, { goo, add }) {
  const near = unit(7, [0, 0.03, 0.09, 0.2, 0.55, 0.8, 0.93, 1], [0, 0.2, 0.42, 0.64, 0.84, 1]),
    distant = unit(3, [0, 0.12, 0.6, 0.85, 1], [0, 0.35, 0.7, 1]),
    all = [];
  const wideOf = (spots, at) => spots.reduce((w, [x, y, z]) => max(w, hypot(x - at.x, y - at.y, z - at.z)), 0);
  function cluster(spots, flow) {
    const at = new T.Vector3(...spots[0]),
      wide = wideOf(spots, at),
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
    const o = { m, u, at, wide, fine, far };
    all.push(o);
    return o;
  }
  // ---- what hangs from things that stand still: every drip is one line in a list, and the list holds only what is in the picture
  const places = [],
    seen = makeSeen();
  let store = null,
    total = 0;
  function makeStore() {
    const m = goo('drip', { vertex: DRIP_V, uniforms: { uFlow: { value: 1 } } });
    store = [near, distant].map((shape) => {
      const { attributes, index } = geometry(shape),
        g = new T.InstancedBufferGeometry();
      for (const name in attributes) g.setAttribute(name, attributes[name]);
      g.setIndex(index);
      const lists = [
        ['aRoot', 3],
        ['aDrip', 4],
      ].map(([name, size]) => {
        const a = new T.InstancedBufferAttribute(new Float32Array(total * size), size).setUsage(T.DynamicDrawUsage);
        g.setAttribute(name, a);
        return a;
      });
      const mesh = add(new T.Mesh(g, m));
      mesh.name = 'drips';
      return { mesh, g, lists };
    });
  }
  // 0 not in the picture, 1 near, 2 far
  function levelOf(p) {
    const z = ctx.detail ?? 1,
      d = ctx.camera.position.distanceTo(p.at) - p.wide;
    if (d >= GONE * z || !isShown(p.group) || !seen.ball(p.at.x, p.at.y, p.at.z, p.wide + 3)) return 0;
    return d < ROUND ? 1 : 2;
  }
  function gather() {
    let news = false;
    seen.look(ctx.camera);
    for (const p of places) {
      const level = levelOf(p);
      news ||= level !== p.level;
      p.level = level;
    }
    if (!news) return;
    if (!store) makeStore();
    store.forEach(({ mesh, g, lists }, k) => {
      let n = 0;
      for (const p of places)
        if (p.level === k + 1) {
          lists[0].array.set(p.roots, n * 3);
          lists[1].array.set(p.drips, n * 4);
          n += p.n;
        }
      for (const a of lists) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * a.itemSize);
        a.needsUpdate = n > 0;
      }
      g.instanceCount = n;
      mesh.visible = n > 0;
    });
  }
  // spots = [[x, y, z, length .2 to 1, r?], ...]
  function drips(id, spots) {
    if (!spots.length) return;
    for (const list of spots.length > 6 ? byPlace(spots) : [spots]) {
      const at = new T.Vector3(...list[0]);
      places.push({
        group: ctx.group(id),
        at,
        wide: wideOf(list, at),
        n: list.length,
        roots: list.flatMap((s) => s.slice(0, 3)),
        drips: list.flatMap(habits),
        level: 0,
      });
      total += list.length;
    }
  }
  return {
    drips,
    // Drips for something that moves: hang the mesh into it, and say how much it drips: flow 0 (as it begins) to 1.
    loose(spots) {
      const o = cluster(spots, 0),
        flow = o.u.uFlow;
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
      gather();
      for (const o of all) {
        o.m.getWorldPosition(o.at);
        const d = ctx.camera.position.distanceTo(o.at) - o.wide;
        o.m.visible = o.u.uFlow.value > 0.03 && d < GONE * (ctx.detail ?? 1);
        o.m.geometry = d < ROUND ? o.fine : o.far;
      }
    },
  };
}
