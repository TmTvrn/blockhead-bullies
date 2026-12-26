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
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { kit as shape } from '../../../goo-room/kit/shapes.js';
import { meshes, build } from '../../../goo-room/kit/put.js';
import { ROOM } from '../shapes/room-parts.js';
import { chunks, coarser, reachOf, TIERS } from './chunks.js';
import { herd } from './herd.js';
import { twinOf } from './clear.js';
const OPEN = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']; // what stands still in these is joined across the borders of the parts
export function makeCtx(base) {
  const { scene, mats, L } = base,
    herds = [],
    groups = {},
    stills = new Map(),
    lamps = [],
    cache = {},
    far = [];
  const own = new Set(Object.values(mats)),
    thins = new Map(),
    NAMES = 'edge,normal,position';
  // The far version of something that moves or stands there often: only for plain lacquer and the like, without attributes of its own.
  const thin = (m, one, most = 0.12, part = 0.16) => {
    const g = m.geometry,
      n = (g.index?.count ?? g.attributes.position.count) / 3;
    if (
      n < (m.isInstancedMesh ? 60 : 400) ||
      Object.keys(g.attributes).sort().join() !== NAMES ||
      g.morphAttributes.position ||
      g.drawRange.count !== Infinity ||
      Array.isArray(m.material) ||
      m.isSkinnedMesh ||
      (!own.has(m.material) && !m.isInstancedMesh)
    )
      return null;
    const grid = Math.min(most, one * part) / m.matrixWorld.getMaxScaleOnAxis(),
      k = g.uuid + grid.toFixed(3);
    if (!thins.has(k)) thins.set(k, coarser(g, grid));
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
    light(id, color, power, at, far = 14) {
      const l = { id, color: new T.Color(color), power, at: new T.Vector3(...at), far, on: 1 };
      lamps.push(l);
      return l;
    },
    on: L.on,
    // Joins what was collected. Called once, when every module has had its say.
    bake() {
      const lots = new Map();
      for (const [k, list] of stills) {
        const [id, kind] = k.split('|'),
          to = (OPEN.includes(id) ? 'still' : id) + '|' + kind;
        ctx.group(id);
        lots.has(to) ? lots.get(to).push(...list) : lots.set(to, [...list]);
      }
      stills.clear();
      for (const [k, list] of lots) {
        const [id, kind] = k.split('|'),
          mat = mats[kind];
        if (!(mat.transmission > 0)) {
          const pieces = chunks(mergeGeometries(list), true).map((c) => ({
            fine: c.geometry,
            coarse: c.coarse,
            coarsest: c.coarsest,
            faint: c.faint,
            box: c.geometry.boundingBox,
            reach: reachOf(TIERS[c.tier][0]),
            shadow: TIERS[c.tier][2],
          }));
          const h = herd(kind, mat, pieces, {
            cast: !['clear', 'lamp', 'wall'].includes(kind),
            receive: kind !== 'slime',
            clear: twinOf(ctx, mat),
          });
          h.group = ctx.group(id);
          for (const m of [h.mesh, h.hole])
            if (m) {
              m.renderOrder = kind === 'clear' ? 2 : kind === 'lilac' ? 1 : 0;
              h.group.add(m);
            }
          herds.push(h);
          continue;
        }
        for (const c of chunks(mergeGeometries(list))) {
          const m = new T.Mesh(c.geometry, mats[kind]);
          m.name = kind;
          m.castShadow = TIERS[c.tier][2] && !['clear', 'lamp', 'wall'].includes(kind);
          m.receiveShadow = kind !== 'slime';
          if (kind === 'clear') m.renderOrder = 2;
          else if (kind === 'lilac') m.renderOrder = 1;
          m.matrixAutoUpdate = false;
          ctx.group(id).add(m);
          c.geometry.computeBoundingBox();
          far.push({
            m,
            box: c.geometry.boundingBox,
            at: c.sphere.center,
            r: c.sphere.radius,
            reach: reachOf(TIERS[c.tier][0]),
            shadow: m.castShadow,
            fine: c.geometry,
            coarse: c.coarse,
            coarsest: c.coarsest,
          });
        }
      }
      for (const [id, g] of Object.entries(groups)) {
        scene.add(g);
        g.updateMatrixWorld(true);
        g.userData.box = new T.Box3().setFromObject(g);
        void id;
      }
      // Whatever moves or stands there many times: the same rule. By layers, because `visible` belongs to its owner.
      for (const [id, g] of Object.entries(groups))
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
            far.push({
              m,
              own: m.matrixWorld.elements,
              r: 0,
              many: m.isInstancedMesh,
              reach: Math.min(
                reachOf(m.isInstancedMesh ? one * 1.5 : one),
                ['p6', 'slide', 'still'].includes(id) ? Infinity : 105,
              ),
              shadow: m.castShadow,
              fine: m.geometry,
              coarse: thin(m, one),
              coarsest: thin(m, one, 0.3, 0.3),
            });
          });
    },
    near(p, always) {
      const e = base.camera.position,
        z = ctx.detail;
      for (const h of herds) {
        if (!h.group.visible) continue;
        for (const f of h.pieces) {
          const d = (f.d = f.box.distanceToPoint(e));
          f.level = d >= f.reach * z ? 0 : d < 24 * z ? 1 : d < 55 * z ? 2 : d < 95 * z ? 3 : 4;
          f.casts = f.shadow && d < (f.reach < 40 ? 16 : 28) * (0.4 + 0.6 * z);
        }
        h.mesh.sort();
      }
      for (const f of far) {
        let d;
        if (f.own) {
          if (f.many && f.count !== f.m.count) {
            f.count = f.m.count;
            if (!f.m.frustumCulled) f.m.boundingSphere = null;
          } // a spray that was empty when it was measured is somewhere else now
          const s = f.many ? f.m.boundingSphere : null,
            o = s?.center,
            w = f.own;
          d =
            f.many && (!s || s.radius < 0 || !f.m.matrixAutoUpdate)
              ? 0
              : Math.hypot(e.x - w[12] - (o?.x ?? 0), e.y - w[13] - (o?.y ?? 0), e.z - w[14] - (o?.z ?? 0)) -
                (s?.radius ?? 0);
        } else d = f.box.distanceToPoint(e); // to the box: the ball round a long piece reaches far beyond it
        f.m.layers.mask = d < f.reach * z ? 1 : 0;
        if (
          (f.coarse || f.coarsest) &&
          (f.m.geometry === f.fine || f.m.geometry === f.coarse || f.m.geometry === f.coarsest)
        )
          f.m.geometry = d < 28 * z ? f.fine : f.coarsest && d > 70 * z ? f.coarsest : (f.coarse ?? f.fine);
        if (f.shadow) f.m.castShadow = d < (f.reach < 40 ? 16 : 28) * (0.4 + 0.6 * z);
      }
      always.add('still');
      for (const [id, g] of Object.entries(groups))
        g.visible = always.has(id) || g.userData.box.isEmpty() || g.userData.box.distanceToPoint(p) < ctx.reach;
    },
    reach: 62,
    list: far,
    herds,
    detail: 1, // detail: 1 = small things as far as chunks.js says, less = nearer
  };
  return ctx;
}
