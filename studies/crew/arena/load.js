// The one place where bullies come from and go to: module, body, paint, and off the graphics card again. To load them another way (kit/stage.js), swap this file.
//   const S = makeLoader({ renderer, scene, camera, fx, crew, size, still, weak, fine, alive })
//   S.title(id)   await S.bring(ids, { still_wanted, plain(bodies), painted(bodies) })   S.bodies   S.fine(n)
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dress, rough, PLAIN } from '../../bullies-v2/rig.js';
import { TEARS } from '../kit/fight.js';
import { makeBody } from './body.js';
const { min, max } = Math,
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
export function makeLoader({ renderer, scene, camera, fx, crew, size, still, weak, fine = 1, frames }) {
  const cast = new Map(crew.map((c) => [c.id, c]));
  let bodies = [],
    frees = [],
    level = fine;
  const title = (id) => cast.get(id).mod?.CARD?.name ?? cast.get(id).facts.name ?? id;
  function fewer(parts) {
    const sets = new Map(),
      out = [];
    for (const p of parts) {
      const k = `${p.node}|${p.kind}`;
      if (p.mesh || !p.geometry.index) out.push(p);
      else sets.has(k) ? sets.get(k).push(p) : sets.set(k, [p]);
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
  // Loose stone and test blocks are plain gray on the bench. Here they are cut from this floor's wood.
  const hsl = {},
    wood = (o) => {
      const m = o.material;
      if (
        !m?.isMeshStandardMaterial ||
        m.isMeshPhysicalMaterial ||
        m.metalness > 0.3 ||
        m.map ||
        m.vertexColors ||
        m.transparent ||
        m.emissive.getHex()
      )
        return;
      m.color.getHSL(hsl);
      if (hsl.s < 0.09 && hsl.l > 0.1 && hsl.l < 0.62) {
        const big = !o.isInstancedMesh;
        m.color.set(big ? '#8fa88a' : '#9a6a40');
        m.roughness = 0.7;
      }
    };
  function make(id, painted, px) {
    const c = cast.get(id),
      m = c.mod.makeModel(),
      rig = painted
        ? dress(renderer, id, m.nodes, m.parts, {
            size: px,
            rays: still ? 16 : 48,
            anisotropy: weak ? 4 : 8,
            scars: m.marks ?? [],
            tears: TEARS,
          })
        : rough(id, m.nodes, fewer(m.parts)),
      me = Object.assign({}, m, rig);
    for (const o of rig.own ?? []) {
      wood(o);
      if (painted && o.material.isMeshStandardMaterial && !o.material.transparent)
        o.castShadow = o.receiveShadow = true;
    }
    const b = makeBody(id, c.mod, me, c.facts, {
      fx,
      into: scene,
      floor: 0,
      land: (_, x, y, z, v) =>
        v > 1.5 && fx.emit('puff', { at: [x, y + 0.05, z], dir: [0, 1, 0], kind: 'dust', n: 3, r: 0.2, speed: 1 }),
    });
    b.painted = painted;
    if (painted) me.paint.shared.uFine.value = level;
    return b;
  }
  function free(b) {
    b.burst?.reset();
    b.wires?.free();
    const own = new Set(),
      pics = new Set();
    b.me.root.removeFromParent();
    b.me.root.traverse((o) => {
      o.geometry?.dispose();
      if (o.isInstancedMesh) o.dispose();
      o.skeleton?.dispose();
      for (const m of [o.material ?? []].flat()) own.add(m);
      if (o.customDepthMaterial) own.add(o.customDepthMaterial);
    });
    for (const m of own) {
      if (Object.values(PLAIN).includes(m)) continue;
      for (const v of [...Object.values(m), ...Object.values(m.uniforms ?? {}).map((u) => u?.value)])
        if (v?.isTexture) pics.add(v);
      b.painted ? frees.push(m) : m.dispose();
    }
    for (const t of pics) t.renderTarget ? t.renderTarget.dispose() : t.dispose();
    b.me.maps?.dispose();
    b.me.damage?.texture.renderTarget?.dispose();
  }
  // Plain paint at once, his own as soon as it is baked. Never more bodies than those who fight, but for the moment of the change.
  async function bring(ids, { wanted = () => true, before, plain, painted }) {
    for (const id of ids) cast.get(id).mod ??= await cast.get(id).load();
    before?.();
    for (const b of bodies) free(b);
    bodies = [];
    const first = ids.map((id) => make(id, false));
    for (const b of first) {
      scene.add(b.me.root);
      b.waiting = true;
    }
    bodies = first;
    plain(first);
    if (!still) {
      const n = frames();
      while (frames() < n + 3) await wait(16);
      await wait(60);
    }
    if (!wanted()) return;
    const px = ids.length > 1 ? min(1024, size) : max(256, size),
      done = [],
      drop = () => done.forEach(free);
    for (const id of ids) {
      done.push(make(id, true, px));
      if (!still) await wait(0);
      if (!wanted()) return drop();
    }
    for (const b of done) {
      b.me.root.position.set(0, -50, 0);
      scene.add(b.me.root);
    }
    try {
      await renderer.compileAsync(scene, camera);
    } catch (e) {
      drop();
      throw e;
    }
    if (!wanted()) return drop();
    for (const b of first) free(b);
    bodies = done;
    for (const m of frees) if (!done.some((b) => b.me.meshes.some((x) => x.material === m))) m.dispose();
    frees = [];
    painted(done);
  }
  return {
    cast,
    title,
    bring,
    get bodies() {
      return bodies;
    },
    fine(n) {
      level = n;
      for (const b of bodies) if (b.painted) b.me.paint.shared.uFine.value = n;
    },
  };
}
