// Puts a bully together: hangs his parts on his joints, lays them out on one sheet, paints and bakes it, hands out the joints.
// `nodes`: [{ name, parent?, at: [x, y, z], turn?: [rx, ry, rz], shade?: name of the group it shares its corner shadows with }], parents first.
// `parts`: [{ node, kind, name, geometry, dense?, covered?(x,y,z) }] or finished ones with their own material [{ node, mesh, name }].
//   const rig = dress(renderer, name, nodes, parts, { size, rays, scars, ... })      all at once
//   const rig = await dress(renderer, name, nodes, parts, { slice: 6, ... })         the same rig, made in bits of about 6 ms: in between the page is drawn. Several started together wait for each other.
//     Until then show rough() of a second makeModel() (dress changes the geometries of the parts it gets), and swap when it is there: crew/bench/dress.js shows how. `wait`: () => promise, how to pause (setTimeout if left out).
//   dress(..., { like: rig })   a second one of the same kind: same model, same `size`. He shares sheet, paint and geometries with the first and has his own joints, blows and flash.
//   dress(..., { tears: true })   blows leave bowls, chips and tears in the metal (skin/damage.js): all of studies/crew. Without it the gray dents of the owner's approved page.
//     Dispose the shared things only when the last of them goes.
//   dress(..., { whole: true })   keeps every map apart and fine, for the map viewer and for comparing: 49 MB at size 1024 instead of 17 (20 once he was hit)
//   dress(..., { blows: 768 })    how fine the picture of his blows is. 512 is a little soft when the camera stands right before a fresh tear; 768 costs 3.3 MB more, 1024 8 MB more, each only once he was hit
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { unfolding } from '../shared/unfold.js';
import { makeDamage } from '../hero-v2/skin/damage.js';
import { makeTears } from './skin/damage.js';
import { baking } from './skin/bake.js';
import { makeMaterials } from './skin/material.js';
import { KINDS, METALS } from './skin/fields.js';
export const SCALE = 0.43; // metres per unit, the hero's own
const DENSE = { red: 1, blue: 1, yellow: 1, black: 0.8, steel: 1.1, chrome: 1.4, brass: 1.2, ink: 0.4, dark: 0.3 },
  tiny = (p) => p.kind === 'chrome' || p.kind === 'dark' || p.kind === 'ink';
const queue = new WeakMap(),
  pause = () => new Promise((go) => setTimeout(go));
export function dress(renderer, name, nodes, parts, o = {}) {
  const work = dressing(renderer, name, nodes, parts, o);
  if (!o.slice)
    for (;;) {
      const { done, value } = work.next();
      if (done) return value;
    }
  // After every bit the graphics chip may finish it too, before it gets more: otherwise its work piles up and the next picture has to wait for all of it.
  const gl = renderer.getContext(),
    rest = async () => {
      const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      do await (o.wait ?? pause)();
      while (f && !gl.isContextLost() && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED);
      gl.deleteSync(f);
    };
  const run = async () => {
    await rest();
    for (let t = performance.now(); ;) {
      const { done, value } = work.next();
      if (done) return value;
      if (performance.now() - t >= o.slice) {
        await rest();
        t = performance.now();
      }
    }
  };
  const mine = (queue.get(renderer) ?? Promise.resolve()).then(run);
  queue.set(
    renderer,
    mine.catch(() => {}),
  );
  return mine;
}
// The work itself, as a generator: it stops wherever it can be left for a while. The renderer is then as it was.
export function* dressing(
  renderer,
  name,
  nodes,
  parts,
  {
    size = 2048,
    scars = [],
    wear = 1,
    rays = 48,
    anisotropy,
    extra,
    like,
    tears = false,
    whole = false,
    blows = Math.max(512, size / 2),
  } = {},
) {
  const t0 = performance.now(),
    log = {},
    { root, joints } = frame(name, nodes),
    own = hangOwn(name, joints, parts),
    sets = sorted(name, nodes, parts);
  if (like && like.meshes.length !== sets.length)
    throw new Error(`${name}: not the same model as the one he should be like`);
  yield;
  const cut = like
      ? {
          ...like.stats,
          toys: sets.map((s, i) => {
            const m = like.meshes[i];
            s.shady = m.userData.shady;
            return { geometry: m.geometry, s };
          }),
        }
      : yield* tailoring(name, nodes, sets, size),
    { toys, texels, pieces, used } = cut;
  log.unfold = performance.now() - t0;
  yield;
  const maps = like?.maps ?? (yield* baking(renderer, toys, { size, texels, scars, wear, rays, anisotropy, whole }));
  yield;
  const { damage, paint } = coat(renderer, toys, maps, { extra, tears, blows });
  log.bake = performance.now() - t0;
  const meshes = hang(joints, toys, paint);
  root.scale.setScalar(SCALE);
  return {
    root,
    joints,
    meshes,
    own,
    maps,
    damage,
    paint,
    stats: {
      texels: Math.round(texels),
      pieces,
      used: +(+used).toFixed(2),
      ...log,
      triangles: Math.round(
        [...meshes, ...own].reduce(
          (s, m) => s + (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3,
          0,
        ),
      ),
      draws: meshes.length + own.length,
    },
  };
}
// ---- the single steps, for whoever wants to take them one by one (crew/kit/stage.js)
//   frame()      his joints, at rest            hangOwn()    the finished meshes of his own on them
//   sorted()     the parts by joint, paint and metal apart: a list of { joint, metal, list, shady }, in the order of rig.meshes
//   plainly()    the same as geometries that can be drawn at once, without a sheet
//   tailoring()  lays them out on one sheet -> { toys, texels, pieces, used }        baking() of skin/bake.js paints it        coat()   his blows and his two paints
//   hang()       the meshes on the joints
function joined(name, nodes) {
  const root = new T.Group(),
    joints = {};
  root.name = name;
  for (const n of nodes) {
    const g = (joints[n.name] = new T.Group());
    g.name = n.name;
    g.position.set(...n.at);
    if (n.turn) g.rotation.set(...n.turn);
    (n.parent ? joints[n.parent] : root).add(g);
  }
  return { root, joints };
}
export function frame(name, nodes) {
  const made = joined(name, nodes);
  made.root.updateMatrixWorld(true);
  return made;
}
export function hangOwn(name, joints, parts) {
  const own = [];
  for (const p of parts) {
    if (!joints[p.node]) throw new Error(`${name}: no joint ${p.node} for ${p.name}`);
    if (p.mesh) {
      joints[p.node].add(p.mesh);
      own.push(p.mesh);
    }
  }
  return own;
}
export function sorted(name, nodes, parts) {
  const names = nodes.map((n) => n.name),
    sets = new Map();
  for (const p of parts) {
    if (p.mesh) continue;
    const g = p.geometry,
      P = g.attributes.position,
      n = P.count,
      fill = (v, k = 1) => new T.BufferAttribute(new Float32Array(n * k).fill(v), k);
    if (p.covered) {
      const I = g.index.array,
        l = [],
        seen = new Int8Array(n).fill(-1),
        hid = (k) => (seen[k] < 0 ? (seen[k] = p.covered(P.getX(k), P.getY(k), P.getZ(k)) ? 1 : 0) : seen[k]) > 0;
      for (let i = 0; i < I.length; i += 3)
        if (!(hid(I[i]) && hid(I[i + 1]) && hid(I[i + 2]))) l.push(I[i], I[i + 1], I[i + 2]);
      g.setIndex(l);
    }
    for (const k of Object.keys(g.attributes))
      if (!['position', 'normal', 'edge', 'axisdir'].includes(k)) g.deleteAttribute(k);
    if (KINDS.indexOf(p.kind) < 0) throw new Error(`${name}: unknown kind ${p.kind}`);
    g.setAttribute('kind', fill(KINDS.indexOf(p.kind) + (p.bright && p.kind === 'steel' ? 0.25 : 0))); // bright: see skin/metal.js
    g.setAttribute('node', fill(names.indexOf(p.node)));
    if (!g.attributes.edge) g.setAttribute('edge', fill(0));
    if (!g.attributes.axisdir) g.setAttribute('axisdir', fill(0, 3));
    const metal = METALS.has(p.kind),
      key = p.node + (metal ? ':metal' : ':shell');
    if (!sets.has(key)) sets.set(key, { joint: p.node, metal, list: [] });
    sets.get(key).list.push(p);
  }
  for (const s of sets.values()) s.list.sort((a, b) => tiny(a) - tiny(b));
  return [...sets.values()];
}
// Several in one, only what plain paint needs. (mergeGeometries takes lists with and without an index only apart; here both may come.)
export function plainly(s) {
  const G = s.list.map((p) => p.geometry),
    many = (g) => g.index?.count ?? g.attributes.position.count,
    n = G.reduce((a, g) => a + g.attributes.position.count, 0),
    out = new T.BufferGeometry(),
    I = new (n > 65535 ? Uint32Array : Uint16Array)(G.reduce((a, g) => a + many(g), 0));
  for (const [k, size] of [
    ['position', 3],
    ['normal', 3],
    ['kind', 1],
  ]) {
    const a = new Float32Array(n * size);
    let at = 0;
    for (const g of G) {
      a.set(
        g.attributes[k].array.length === g.attributes[k].count * size
          ? g.attributes[k].array
          : g.attributes[k].array.subarray(0, g.attributes[k].count * size),
        at,
      );
      at += g.attributes[k].count * size;
    }
    out.setAttribute(k, new T.BufferAttribute(a, size));
  }
  let v = 0,
    e = 0;
  for (const g of G) {
    const l = g.index?.array,
      c = many(g);
    for (let i = 0; i < c; i++) I[e++] = v + (l ? l[i] : i);
    v += g.attributes.position.count;
  }
  out.setIndex(new T.BufferAttribute(I, 1));
  return { geometry: out, s, shady: s.list.reduce((a, p) => a + (tiny(p) ? 0 : many(p.geometry)), 0) };
}
export function* tailoring(name, nodes, sets, size) {
  const { joints } = frame(name, nodes),
    flat = sets.flatMap((s) =>
      s.list.map((p) => ({
        s,
        p,
        geometry: p.geometry,
        dense: DENSE[p.kind] * (p.dense ?? 1),
        bend: METALS.has(p.kind) ? 0.2 : undefined,
      })),
    );
  const { geometries, texels, pieces, used } = yield* unfolding(flat, size, size > 1024 ? 4 : 2);
  const toys = sets.map((s) => {
    const list = flat.map((f, i) => (f.s === s ? geometries[i] : null)).filter(Boolean),
      g = list.length > 1 ? mergeGeometries(list) : list[0];
    g.deleteAttribute('shade');
    s.shady = flat.reduce((n, f, i) => (f.s === s && !tiny(f.p) ? n + geometries[i].index.count : n), 0);
    return {
      geometry: g,
      rest: joints[s.joint].matrixWorld.clone(),
      group: nodes.find((n) => n.name === s.joint).shade ?? s.joint,
      metal: s.metal,
      s,
    };
  });
  return { toys, texels, pieces, used };
}
// `shared`: numbers of a paint he wore before (flash, gleam, fineness). The new one goes on using the very same. `damage`: blows he has already.
export function coat(renderer, toys, maps, { extra, tears = false, blows = 512, shared, damage: worn } = {}) {
  const damage = worn
    ? { ...worn }
    : (tears ? makeTears : makeDamage)(
        renderer,
        toys.map((t) => t.geometry),
        toys.map((t) => t.s.joint),
        maps.whole ? 1024 : blows,
        !maps.whole,
      );
  return { damage, paint: makeMaterials(maps, damage, extra, shared) };
}
export const shadowOf = (m, shady) => {
  m.userData.shady = shady;
  m.castShadow = shady > 0;
  delete m.onBeforeShadow;
  delete m.onAfterShadow;
  if (shady && shady < m.geometry.index.count) {
    const g = m.geometry;
    m.onBeforeShadow = () => {
      g.drawRange.count = shady;
    };
    m.onAfterShadow = () => {
      g.drawRange.count = Infinity;
    };
  }
};
export const hang = (joints, toys, paint) =>
  toys.map((t, i) => {
    const m = new T.Mesh(t.geometry, t.s.metal ? paint.metal : paint.shell);
    m.name = `${t.s.joint}-${t.s.metal ? 'metal' : 'shell'}`;
    m.receiveShadow = true;
    m.userData.toy = i;
    shadowOf(m, t.shady ?? t.s.shady);
    joints[t.s.joint].add(m);
    return m;
  });
// Plain paint for looking at shapes only: quick, no baking.
const P = (color, o) =>
    new T.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.15, ...o }),
  bare = { metalness: 1, clearcoat: 0, roughness: 0.3 };
export const PLAIN = {
  red: P('#b3110f'),
  blue: P('#1a3a86'),
  yellow: P('#efac12'),
  black: P('#17161a'),
  steel: P('#b9b4ae', bare),
  chrome: P('#d2cdc6', { ...bare, roughness: 0.18 }),
  brass: P('#c79a4c', bare),
  ink: P('#0b0a0c'),
  dark: P('#050406'),
};
// For rough(): all parts of one joint and one kind of paint in one mesh. Takes the parts' own geometries apart.
export function fewer(parts) {
  const sets = new Map(),
    out = [];
  for (const p of parts) {
    const k = `${p.node}|${p.kind}`;
    if (p.mesh || !p.geometry.index) out.push(p);
    else if (sets.has(k)) sets.get(k).push(p);
    else sets.set(k, [p]);
  }
  for (const l of sets.values()) {
    for (const p of l)
      for (const k in p.geometry.attributes) if (k !== 'position' && k !== 'normal') p.geometry.deleteAttribute(k);
    const g = l.length > 1 && mergeGeometries(l.map((p) => p.geometry));
    if (g) out.push({ ...l[0], geometry: g });
    else out.push(...l);
  }
  return out;
}
export function rough(name, nodes, parts) {
  const { root, joints } = joined(name, nodes);
  const meshes = parts.map((p) => {
    const m = p.mesh ?? new T.Mesh(p.geometry, PLAIN[p.kind]);
    m.name = p.name;
    if (!p.mesh) m.castShadow = m.receiveShadow = true;
    joints[p.node].add(m);
    return m;
  });
  root.scale.setScalar(SCALE);
  return {
    root,
    joints,
    meshes,
    own: [],
    stats: { triangles: Math.round(meshes.reduce((s, m) => s + (m.geometry.index?.count ?? 0) / 3, 0)) },
  };
}
