// A bully with 20 joints costs 30 draws; welded he costs 2 (paint, metal) plus his own soft meshes. three's skinning, one joint per corner.
//   weld(me)            first line of makeActing(me). me = model + what dress() or rough() of bullies-v2/rig.js returned. Safe to call for anybody.
//   me.unweld()   single meshes again      me.unweld('arm')   only this joint with all below it      me.reweld()   one mesh again
//   me.resew(true)   his single meshes have got other geometries (same corners, same joints) or, with true, other materials: the welded ones follow. kit/stage.js does this.
//     burst.js calls the first three by itself; nobody who uses it has to.                  Joints may turn, slide, scale, hide; dents, flash, shadows and hits on me.meshes go on as before.
// It can NOT: hide or show single me.meshes, swap a part's material, bend a part between two joints, or follow joints that are taken out of me.root.
//   Meshes of his own (parts with `mesh`: face, glass, slime) are left alone. Under node (tools/check.mjs, tests) nothing is welded: there the single meshes are measured.
import * as T from 'three';
import { broken } from './broken.js';
const { min } = Math;
const FUSED = new WeakMap(); // the geometry of the first part -> all in one
const sizeOf = (g) => g.index?.count ?? g.attributes.position.count;

/** How many of its corners throw a shadow. Screws and cut-outs throw none: rig.js cuts them off while the shadow is drawn. */
function shadyOf(m, casts) {
  const g = m.geometry,
    all = sizeOf(g);
  if (!casts) return 0;
  if (!Object.hasOwn(m, 'onBeforeShadow')) return all;
  const was = g.drawRange.count;
  m.onBeforeShadow();
  const n = g.drawRange.count;
  g.drawRange.count = was;
  return min(all, n);
}

/** All corners in one list per attribute that everybody has. */
function joinLists(g, geometries, corners) {
  const first = geometries[0].attributes;
  for (const a of Object.keys(first)) {
    if (!geometries.every((o) => o.attributes[a])) continue;
    const one = first[a],
      out = new one.array.constructor(corners * one.itemSize);
    let at = 0;
    for (const o of geometries) {
      out.set(o.attributes[a].array, at);
      at += o.attributes[a].array.length;
    }
    g.setAttribute(a, new T.BufferAttribute(out, one.itemSize, one.normalized));
  }
}

/** These meshes as one geometry: every corner with the number of its joint, first the triangles that throw a shadow, then the rest. -> { g, dark: how many of `all` throw one, shape, of } */
function fuse(list, shape, jointOf, casts) {
  const of = list.map((m) => m.geometry),
    shady = list.map((m) => shadyOf(m, casts(m))),
    dark = shady.reduce((n, x) => n + x, 0),
    all = of.reduce((n, g) => n + sizeOf(g), 0),
    corners = of.reduce((n, g) => n + g.attributes.position.count, 0),
    I = new (corners > 65535 ? Uint32Array : Uint16Array)(all),
    J = new Uint16Array(corners * 4),
    W = new Float32Array(corners * 4);
  let first = 0,
    d = 0,
    l = dark;
  list.forEach((m, q) => {
    const x = m.geometry.index?.array,
      n = sizeOf(m.geometry),
      end = first + m.geometry.attributes.position.count,
      joint = jointOf(m);
    for (let k = 0; k < n; k++) {
      const v = (x ? x[k] : k) + first;
      if (k < shady[q]) I[d++] = v;
      else I[l++] = v;
    }
    for (; first < end; first++) {
      J[first * 4] = joint;
      W[first * 4] = 1;
    }
  });
  const g = new T.BufferGeometry();
  joinLists(g, of, corners);
  g.setAttribute('skinIndex', new T.BufferAttribute(J, 4));
  g.setAttribute('skinWeight', new T.BufferAttribute(W, 4));
  g.setIndex(new T.BufferAttribute(I, 1));
  return { g, dark, all, shape, of };
}

/** The same paint for a welded mesh: the brushing of metal and the open sky of each part turn with its joint. */
function seamed(old) {
  const mat = old.clone(),
    cook = old.onBeforeCompile;
  mat.userData = old.userData;
  if (Object.hasOwn(old, 'onBeforeCompile')) {
    mat.onBeforeCompile = (s, r) => {
      cook(s, r);
      s.vertexShader = ('varying mat3 vBone;\n' + s.vertexShader).replace(
        'vAxis=normalMatrix*axisdir;',
        'vBone=normalMatrix*mat3(skinMatrix);vAxis=vBone*axisdir;',
      );
      s.fragmentShader = s.fragmentShader
        .replace('uniform mat3 normalMatrix;', 'varying mat3 vBone;')
        .replaceAll('normalMatrix', 'vBone');
    };
    const key = old.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + 'weld';
  }
  return mat;
}

/** Gives a welded mesh its geometry; while the shadow is drawn only the first `dark` corners count. */
function cut(x, { dark, all, g }) {
  x.geometry = g;
  x.castShadow = dark > 0;
  delete x.onBeforeShadow;
  delete x.onAfterShadow;
  if (dark && dark < all) {
    x.onBeforeShadow = () => {
      g.drawRange.count = dark;
    };
    x.onAfterShadow = () => {
      g.drawRange.count = Infinity;
    };
  }
}

export function weld(me) {
  broken(me);
  me.unweld = me.reweld = me.resew = () => {};
  if (globalThis.process?.versions?.node) return [];
  const own = new Set([...(me.own ?? []), ...(me.parts ?? []).filter((p) => p.mesh).map((p) => p.mesh)]),
    groups = new Map(),
    names = Object.keys(me.joints),
    bones = names.map((n) => me.joints[n]),
    made = [],
    single = [],
    shadows = new Map(), // a single mesh -> it throws a shadow, when it is not switched off
    homes = new Map(me.meshes.map((m) => [m, names.indexOf(m.parent.name)])); // a mesh may lie about as a piece when it is sewn again
  for (const m of me.meshes) {
    if (own.has(m)) continue;
    if (!groups.has(m.material)) groups.set(m.material, []);
    groups.get(m.material).push(m);
  }
  const skeleton = new T.Skeleton(
      bones,
      bones.map(() => new T.Matrix4()),
    ),
    gone = new Set();
  // A joint that is out of sight, or whose tool has come off, has no size here, whatever his acting does with it.
  const away = (j) => {
    for (; j && j !== me.root; j = j.parent) if (!j.visible || gone.has(j)) return true;
    return false;
  };
  // The bones begin where the joints are, so there is nothing to take off: their matrices go in as they are.
  skeleton.update = function () {
    const M = this.boneMatrices;
    bones.forEach((j, i) => {
      if (away(j)) M.fill(0, i * 16, i * 16 + 16);
      else M.set(j.matrixWorld.elements, i * 16);
    });
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  };
  /** Two of a kind have the same geometries: they share this one too. */
  const fused = (list) => {
    const lead = list[0].geometry,
      known = FUSED.get(lead),
      shape = list.map((m) => `${homes.get(m)}|${casts(m)}|${m.userData.shady}`).join();
    if (known?.shape === shape && known.of.length === list.length && known.of.every((g, i) => g === list[i].geometry))
      return known;
    const o = fuse(list, shape, (m) => homes.get(m), casts);
    FUSED.set(lead, o);
    return o;
  };
  const casts = (m) => shadows.get(m) ?? m.castShadow;
  for (const list of groups.values()) {
    const f = fused(list),
      x = new T.SkinnedMesh(f.g, seamed(list[0].material));
    x.name = 'welded';
    cut(x, f);
    x.receiveShadow = true;
    x.frustumCulled = false;
    me.root.add(x);
    x.bind(skeleton, new T.Matrix4());
    made.push(x);
    x.userData.of = list;
    for (const m of list) {
      single.push(m);
      shadows.set(m, m.castShadow);
    }
  }
  me.resew = (paint) => {
    for (const x of made) {
      const l = x.userData.of;
      cut(x, fused(l));
      if (paint) {
        const m = seamed(l[0].material);
        x.material.dispose();
        x.material = m;
      }
    }
  };
  me.seamed = seamed;
  const show = (m, on) => {
      m.visible = on;
      m.castShadow = on && shadows.get(m);
    },
    below = (o, j) => {
      while (o && o !== j) o = o.parent;
      return !!o;
    };
  me.unweld = (joint) => {
    const j = joint && (me.joints[joint] ?? joint);
    for (const m of single) if (!j || below(m, j)) show(m, true);
    if (j) gone.add(j);
    else for (const x of made) x.visible = false;
  };
  me.reweld = () => {
    gone.clear();
    for (const m of single) show(m, false);
    for (const x of made) x.visible = true;
  };
  me.reweld();
  if (me.stats) me.stats.draws = made.length + own.size;
  return made;
}
