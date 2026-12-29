// How things get into the picture. Every view module gets `ctx`:
//   ctx.T scene renderer camera L mats calm still   L = the level (sim/), mats = the goo room's materials by name
//   ctx.shape                                       everything of goo-room/kit/shapes.js: Board, soft, skin, screw, at, circle, own ...
//   ctx.still(partId, parts, matrix)                stands still for ever: joined with everything else of that part and material (cheap!)
//   ctx.moving(partId, parts, {seed})               a Group of its own, you move it
//   ctx.bring(partId, 'valve', {stage})             a finished goo-room part as a Group: { root, nodes, tick(t) }
//   ctx.set(partId, 'pump', { at, yaw, size })      a finished goo-room part standing still for ever (joined, cheap)
//   ctx.group(partId)                               the Group everything of that part hangs in. Shown only while he is near enough
//   ctx.on(event, fn)   ctx.light(partId, color, power, [x,y,z], far)   a point light; only the nearest few burn
//   ctx.quality         { name, fine, shadow, pixel } and ctx.tune = [(quality) => ...]
// Parts are { kind, geometry } like in the goo room. Matrix: ctx.shape.at(x, y, z, rx, ry, rz).
import * as T from 'three';
import { kit as shape } from '../../../goo-room/kit/shapes.js';
import { meshes, build } from '../../../goo-room/kit/put.js';
import { ROOM } from '../shapes/room-parts.js';
import { FROM, learn, lighter, orders, reachOf, TIERS } from './chunks.js';
import { order } from './cut.js';
import { flocksOf } from './flock.js';
import { herd } from './herd.js';
import { quick } from './baked.js';
import { isShown, makeSeen } from './seen.js';
import { twinOf } from './clear.js';
const OPEN = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']; // what stands still in these is joined across the borders of the parts
shape.soft = quick(shape.soft); // for everybody who builds with the kit
const ZERO = new T.Vector3();
const at = new T.Vector3();
// How far something that moves is from the eye: to the ball round it, wherever its own zero lies.
function away({ m, own, many }, eye) {
  if (many && m.count !== m.userData.counted) {
    m.userData.counted = m.count;
    if (!m.frustumCulled) m.boundingSphere = null; // a spray that was empty when it was measured is somewhere else now
  }
  const s = many ? m.boundingSphere : m.geometry.boundingSphere;
  if (many && (!s || s.radius < 0 || !m.matrixAutoUpdate)) return 0;
  return at.copy(s.center).applyMatrix4(own).distanceTo(eye) - s.radius * own.getMaxScaleOnAxis();
}
// The beam of the lamp that throws the shadows: it goes with the hero.
const light = {
  at: new T.Vector3(),
  way: new T.Vector3(),
  wide: 0,
  look({ position, target, shadow }) {
    this.at.copy(target.position);
    this.way.subVectors(target.position, position).normalize();
    this.wide = shadow.camera.right * Math.SQRT2 + 1; // to its corners, and what he runs until the next picture
  },
  hits(x, y, z, r) {
    at.set(x, y, z).sub(this.at);
    const along = at.dot(this.way);
    return at.lengthSq() - along * along < (this.wide + r) ** 2;
  },
};
export function makeCtx(base) {
  const { scene, mats, L } = base,
    herds = [],
    groups = {},
    stills = new Map(),
    lamps = [],
    cache = {},
    far = [],
    seen = makeSeen();
  const own = new Set(Object.values(mats)),
    thins = new Map(),
    NAMES = 'edge,normal,position';
  // The far version of something that moves or stands there often: only for plain lacquer and the like, without attributes of its own.
  const thin = (m, error) => {
    const g = m.geometry,
      n = (g.index?.count ?? 0) / 3;
    if (
      n < 60 ||
      Object.keys(g.attributes).sort().join() !== NAMES ||
      g.morphAttributes.position ||
      g.drawRange.count !== Infinity ||
      Array.isArray(m.material) ||
      m.isSkinnedMesh ||
      (!own.has(m.material) && !m.isInstancedMesh)
    )
      return null;
    const size = m.matrixWorld.getMaxScaleOnAxis(),
      k = `${g.uuid}|${error}|${size.toFixed(2)}`;
    if (!thins.has(k)) thins.set(k, lighter(g, error, size));
    return thins.get(k);
  };
  const clean = (g) => {
    const c = new T.BufferGeometry(),
      n = g.attributes.position.count;
    c.setAttribute('position', g.attributes.position.clone());
    c.setAttribute('normal', g.attributes.normal.clone());
    c.setAttribute('edge', g.attributes.edge?.clone() ?? new T.Float32BufferAttribute(new Float32Array(n), 1));
    c.setIndex(g.index ? g.index.clone() : [...Array(n).keys()]);
    return c;
  };
  const ctx = {
    ...base,
    T,
    shape,
    mats,
    L,
    tune: [],
    lamps,
    group(id) {
      return (groups[id] ??= Object.assign(new T.Group(), { name: id }));
    },
    groups,
    still(id, parts, m) {
      for (const p of parts) {
        if (!mats[p.kind]) throw new Error('no material ' + p.kind);
        const g = clean(p.geometry);
        if (m) {
          g.applyMatrix4(m);
          if (m.determinant() < 0) {
            const I = g.index.array;
            for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
          }
        }
        const k = id + '|' + p.kind;
        stills.has(k) ? stills.get(k).push(g) : stills.set(k, [g]);
      }
    },
    moving(id, parts, { seed } = {}) {
      const g = new T.Group();
      g.add(...meshes(parts, mats));
      if (seed) g.traverse((o) => (o.userData.seed = seed));
      ctx.group(id).add(g);
      return g;
    },
    bring(id, name, options = {}) {
      const b = build(ROOM[name], mats, options);
      ctx.group(id).add(b.root);
      return b;
    },
    set(id, name, { at = [0, 0, 0], yaw = 0, size = 1, stage, lean = [0, 0] } = {}) {
      const made = (cache[name + stage] ??= ROOM[name].make(shape, stage === undefined ? {} : { stage })),
        m = new T.Matrix4().compose(
          new T.Vector3(...at),
          new T.Quaternion().setFromEuler(new T.Euler(lean[0], yaw, lean[1], 'YXZ')),
          new T.Vector3(size, size, size),
        );
      ctx.still(id, made.parts, m);
      const where = {};
      for (const v of made.moving ?? []) {
        const w = (where[v.name] = (where[v.parent] ?? new T.Matrix4())
          .clone()
          .multiply(shape.at(...v.at, ...(v.turn ?? [0, 0, 0]))));
        ctx.still(id, v.parts, m.clone().multiply(w));
      }
    },
    light(id, color, power, at, reach = 14) {
      const l = { id, color: new T.Color(color), power, at: new T.Vector3(...at), far: reach, on: 1 };
      lamps.push(l);
      return l;
    },
    on: L.on,
    // Joins what was collected. Called once, when every module has had its say. The long part goes to a helper (cut.js); until then nothing of it can be
    // seen, but the graphics card can already work on its programs. ctx.settle() waits for the rest and puts it in place.
    bake() {
      const lots = new Map(),
        job = { lots: [], shapes: [] };
      for (const [k, list] of stills) {
        const [id, kind] = k.split('|'),
          to = (OPEN.includes(id) ? 'still' : id) + '|' + kind;
        ctx.group(id);
        lots.has(to) ? lots.get(to).push(...list) : lots.set(to, [...list]);
      }
      stills.clear();
      for (const [k, list] of lots) {
        const [id, kind] = k.split('|'),
          mat = mats[kind],
          h = herd(kind, mat, {
            cast: !['clear', 'lamp', 'wall'].includes(kind),
            receive: kind !== 'slime',
            clear: twinOf(ctx, mat),
          });
        h.group = ctx.group(id);
        h.eye = new T.Vector3(Infinity, 0, 0);
        for (const m of [h.mesh, h.hole])
          if (m) {
            m.renderOrder = kind === 'clear' ? 2 : kind === 'lilac' ? 1 : 0;
            h.group.add(m);
          }
        herds.push(h);
        job.lots.push(
          list.map(({ attributes: { position, normal, edge }, index }) => ({
            position: position.array,
            normal: normal.array,
            edge: edge.array,
            index: index.array,
          })),
        );
      }
      // Whatever moves or stands there many times: the same rule. By layers, because `visible` belongs to its owner.
      for (const [id, g] of Object.entries(groups)) {
        scene.add(g);
        g.updateMatrixWorld(true);
        if (id !== 'hall')
          g.traverse((m) => {
            if (!m.isMesh || !m.matrixAutoUpdate || !m.geometry.attributes.position) return;
            m.geometry.boundingSphere ?? m.geometry.computeBoundingSphere();
            const one = m.geometry.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis();
            if (!(one > 0)) return;
            if (m.isInstancedMesh) {
              m.userData.casts = m.castShadow;
              if (m.frustumCulled && !m.boundingSphere) m.computeBoundingSphere();
            }
            // Walls and sheets of slime that reach through a whole part throw none: they would take the light from what they stand round.
            if (one > 8 && !m.isInstancedMesh && m.name !== 'props') m.castShadow = false;
            far.push({
              m,
              own: m.matrixWorld,
              r: one,
              many: m.isInstancedMesh,
              reach: Math.min(
                reachOf(m.isInstancedMesh ? one * 1.5 : one),
                ['p6', 'slide', 'still'].includes(id) ? Infinity : 105,
              ),
              shadow: m.castShadow,
              fine: m.geometry,
              coarse: null,
              coarsest: null,
            });
          });
      }
      // Their lighter shapes. Asked twice: first only to know what to order, then to get it.
      const thinAll = () => {
        thins.clear();
        for (const f of far) {
          f.coarse = thin(f.m, 0.012);
          f.coarsest = thin(f.m, 0.04);
        }
        for (const f of flocksOf(ctx)) f.shape(1); // most stand there as large as they were made; else all of a part would be thinned in the very picture in which it appears
      };
      orders.asked = [];
      thinAll();
      const { asked } = orders;
      orders.asked = null;
      job.shapes = asked
        .filter(({ g }) => g.index)
        .map(({ g, error, size }) => ({
          attributes: Object.fromEntries(Object.entries(g.attributes).map(([name, { array }]) => [name, array])),
          index: g.index.array,
          error,
          size,
        }));
      const answer = order(job);
      ctx.settle = async () => {
        const made = await answer;
        made.lots.forEach((lot, i) => {
          // The boxes of the big cells: pieces of one come, go and throw their shadow together.
          const wholes = {},
            pieces = lot.pieces.map(({ at: stretches, box: b, tier, whole }) => {
              const box = new T.Box3(new T.Vector3(...b), new T.Vector3(...b.slice(3)));
              return {
                at: stretches,
                box,
                lot: (wholes[whole] ??= box.clone()).union(box),
                reach: reachOf(TIERS[tier][0]),
                shadow: TIERS[tier][2],
              };
            });
          herds[i].fill(lot, pieces);
        });
        asked.filter(({ g }) => g.index).forEach(({ g, error, size }, i) => learn(g, error, size, made.shapes[i]));
        thinAll();
        for (const g of Object.values(groups)) g.userData.box = new T.Box3().setFromObject(g);
        // What a flock will show stands nowhere yet. From the middle of the hall, where nothing hides it, one sees it all.
        for (const f of flocksOf(ctx)) if (f.count && f.group.userData.box) f.group.userData.box.expandByPoint(ZERO);
      };
    },
    near(p, always) {
      const e = base.camera.position,
        z = ctx.detail;
      always.add('still');
      for (const [id, g] of Object.entries(groups))
        g.visible = always.has(id) || g.userData.box.isEmpty() || g.userData.box.distanceToPoint(p) < ctx.reach;
      base.camera.updateMatrixWorld();
      light.look(base.room.key);
      seen.look(base.camera, light.way);
      herds.forEach((h, i) => {
        // How far a piece is changes little from picture to picture. They take turns, so that not all are asked in the same one.
        if (!isShown(h.group) || (h.z === z && h.eye.distanceTo(e) < 0.3 + 0.05 * (i % 5))) return;
        h.eye.copy(e);
        h.z = z;
        for (const f of h.pieces) {
          const d = (f.d = f.box.distanceToPoint(e)),
            far = f.lot.distanceToPoint(e);
          f.level = far >= f.reach * z ? 0 : FROM.findLastIndex((m) => d >= m * z) + 1;
        }
        h.mesh.sort();
      });
      for (const f of far) {
        const d = away(f, e);
        f.m.layers.mask = d < f.reach * z ? 1 : 0;
        if (
          (f.coarse || f.coarsest) &&
          (f.m.geometry === f.fine || f.m.geometry === f.coarse || f.m.geometry === f.coarsest)
        )
          f.m.geometry = d < FROM[1] * z ? f.fine : f.coarsest && d > FROM[2] * z ? f.coarsest : (f.coarse ?? f.fine);
        if (f.shadow) f.m.castShadow = d < (f.reach < 40 ? 16 : 28) * (0.4 + 0.6 * z);
      }
      for (const f of flocksOf(ctx)) if (isShown(f.group)) f.gather(e, seen, light, z);
    },
    reach: 62,
    list: far,
    herds,
    detail: 1, // detail: 1 = small things as far as chunks.js says, less = nearer
  };
  return ctx;
}
