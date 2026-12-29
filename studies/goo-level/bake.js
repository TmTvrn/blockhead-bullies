// Runs in node, called by build.mjs: builds everything that stands in the level once, without a screen, and packs the skins of its soft
// shapes (view/engine/baked.js, which also unpacks them), and what takes long about the hero (hero-v2/packed.js). => the bytes that go into the page.
import * as T from 'three';
import { pack as packHero } from '../hero-v2/packed.js';
import { GOO_ROOM, materials } from '../materials/index.js';
import course from './parts/index.js';
import { makeLevel } from './sim/world.js';
import { depthsOf, fold, gridOf, NEAR, net, notes, PARTS } from './view/engine/baked.js';
import { prepared } from './view/engine/fewer.js';
import { makeCtx } from './view/engine/kit.js';
import { surfaces } from './view/engine/surfaces.js';
import props from './view/props/index.js';
import { STANDING } from './view/standing.js';

// Stands in for the canvas and the graphics card, which nobody looks at here: whatever is asked of it, it is there and does nothing.
const nothing = () =>
  new Proxy(function () {}, {
    get: (_, name) => (name === Symbol.toPrimitive ? () => 1 : name === 'then' ? undefined : nothing()),
    set: () => true,
    apply: nothing,
    construct: nothing,
  });

const put = (list, n) => {
  for (; n > 127; n >>>= 7) list.push((n & 127) | 128);
  list.push(n);
};

const made = [];
const all = Object.fromEntries(Object.keys(PARTS).map((name) => [name, []]));

notes.soft = ({ name, f, box, cell }, geometry) => {
  const grid = gridOf(box, cell),
    { first, n } = grid,
    inside = new Uint8Array(n[0] * n[1] * n[2]),
    P = geometry.attributes.position.array,
    N = geometry.attributes.normal.array,
    spots = [[], [], []],
    turns = [[], [], []],
    was = [0, 0, 0, 0, 0],
    runs = [];
  for (let k = 0, a = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++)
        inside[a++] = Math.fround(f(first[0] + i * cell, first[1] + j * cell, first[2] + k * cell)) < 0 ? 1 : 0;
  let points = 0;
  const change = (at, now) => {
    const d = (now - was[at]) & 255;
    was[at] = now;
    return d;
  };
  const index = net(inside, n, (p, ...cellAt) => {
    points++;
    for (let k = 0; k < 3; k++) {
      const part = ((P[p * 3 + k] - first[k]) / cell - cellAt[k]) * 255;
      spots[k].push(change(k, Math.max(0, Math.min(255, Math.round(part)))));
    }
    const [u, v] = fold(N[p * 3], N[p * 3 + 1], N[p * 3 + 2]);
    turns[0].push(change(3, u >> 4));
    turns[1].push(change(4, v >> 4));
    turns[2].push(((u & 15) << 4) | (v & 15));
  });
  if (index.length !== geometry.index.count || index.some((v, i) => v !== geometry.index.array[i]))
    throw new Error(`${name}: view/engine/baked.js counts the grid another way than shapes.js`);
  for (let a = 0, isIn = 0; a < inside.length; isIn ^= 1) {
    const from = a;
    while (a < inside.length && inside[a] === isIn) a++;
    put(runs, a - from);
  }
  const skin = [...spots, ...turns].map((list) => list.join()).join(),
    depths = depthsOf(f, grid, cell),
    asked = [...first, cell, ...n, ...depths], // all by which the page finds it again
    twin = made.find((o) => o.asked.every((v, i) => Math.abs(v - asked[i]) < 2 * NEAR));
  if (twin) {
    if (twin.skin === skin) return;
    throw new Error(
      `${name}: another shape has the same box and depths, view/engine/baked.js would mix them up: more DEPTHS`,
    );
  }
  made.push({ asked, skin });
  all.grids.push(...first, cell, ...n, points, runs.length, ...depths);
  all.runs.push(...runs);
  all.spots.push(...spots.flat());
  all.turns.push(...turns.flat());
};

export async function bake() {
  await prepared;
  globalThis.document ??= { createElement: nothing };
  const L = makeLevel(course, { calm: false }),
    ctx = makeCtx({
      scene: new T.Scene(),
      renderer: nothing(),
      camera: new T.PerspectiveCamera(),
      L,
      mats: surfaces(materials(GOO_ROOM, { low: false })),
      room: nothing(),
      calm: false,
      still: false,
      fx: nothing(),
    });
  ctx.quality = { detail: 0.7, fine: 1 }; // as on nearly every machine; what is another shape on others is worked out there
  ctx.props = props(ctx);
  for (const [name, make] of Object.entries(STANDING)) ctx[name] = make(ctx);
  all.hero = packHero();
  const parts = Object.entries(PARTS).map(([name, Kind]) => Buffer.from(new Kind(all[name]).buffer));
  return Buffer.concat([
    Buffer.from(new Uint32Array(parts.map((p) => p.length)).buffer),
    ...parts.map((p) => Buffer.concat([p, Buffer.alloc((4 - (p.length % 4)) % 4)])),
  ]);
}
