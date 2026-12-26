// A bully with 20 joints costs 30 draws; welded he costs 2 (paint, metal) plus his own soft meshes. three's skinning, one joint per corner.
//   weld(me)            first line of makeActing(me). me = model + what dress() or rough() of bullies-v2/rig.js returned. Safe to call for anybody.
//   me.unweld()         single meshes again: call it right before burst.burst().   me.unweld('arm')   only this joint with all below it: right before burst.toolOff('arm')
//   me.reweld()         after burst.reset(): one mesh again.                        Joints may turn, slide, scale, hide; dents, flash, shadows and hits on me.meshes go on as before.
// It can NOT: hide or show single me.meshes, swap a part's material, bend a part between two joints, or follow joints that are taken out of me.root.
//   Meshes of his own (parts with `mesh`: face, glass, slime) are left alone. Under node (check.mjs, tests) nothing is welded: there the single meshes are measured.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function weld(me) {
  me.unweld = me.reweld = () => {}; if (globalThis.process?.versions?.node) return [];
  const own = new Set([...(me.own ?? []), ...(me.parts ?? []).filter((p) => p.mesh).map((p) => p.mesh)]), groups = new Map(), names = Object.keys(me.joints), bones = names.map((n) => me.joints[n]), made = [], single = [];
  for (const m of me.meshes) { if (own.has(m)) continue; if (!groups.has(m.material)) groups.set(m.material, []); groups.get(m.material).push(m); }
  const skeleton = new T.Skeleton(bones, bones.map(() => new T.Matrix4())), gone = new Set(), update = skeleton.update;
  // A joint that is out of sight, or whose tool has come off, has no size here, whatever his acting does with it.
  const away = (j) => { for (; j && j !== me.root; j = j.parent) if (!j.visible || gone.has(j)) return true; return false; };
  skeleton.update = function () { update.call(this); const M = this.boneMatrices; bones.forEach((j, i) => { if (away(j)) M.fill(0, i * 16, i * 16 + 16); }); };
  for (const list of groups.values()) {
    // Screws and cut-outs throw no shadow: rig.js cuts them off while the shadow is drawn. Here they all go to the end of the list of triangles.
    const shady = list.map((m) => { const g = m.geometry, all = g.index?.count ?? g.attributes.position.count; if (!m.castShadow) return 0; if (!Object.hasOwn(m, 'onBeforeShadow')) return all; const was = g.drawRange.count; m.onBeforeShadow(); const n = g.drawRange.count; g.drawRange.count = was; return min(all, n); });
    const keep = Object.keys(list[0].geometry.attributes).filter((a) => list.every((m) => m.geometry.attributes[a])), dark = [], light = []; let first = 0;
    const g = mergeGeometries(list.map((m, q) => {
      const s = m.geometry, o = new T.BufferGeometry(), n = s.attributes.position.count, j = names.indexOf(m.parent.name), i = new Uint16Array(n * 4), w = new Float32Array(n * 4), I = s.index?.array ?? [...Array(n).keys()];
      for (let k = 0; k < n; k++) { i[k * 4] = j; w[k * 4] = 1; } for (const a of keep) o.setAttribute(a, s.attributes[a]); o.setAttribute('skinIndex', new T.BufferAttribute(i, 4)); o.setAttribute('skinWeight', new T.BufferAttribute(w, 4));
      for (let k = 0; k < I.length; k++) (k < shady[q] ? dark : light).push(I[k] + first); first += n; return o;
    })), old = list[0].material, mat = old.clone(), cook = old.onBeforeCompile;
    g.setIndex(dark.concat(light)); mat.userData = old.userData;
    if (Object.hasOwn(old, 'onBeforeCompile')) {
      // The brushing of metal and the open sky of each part turn with its joint.
      mat.onBeforeCompile = (s, r) => { cook(s, r); s.vertexShader = ('varying mat3 vBone;\n' + s.vertexShader).replace('vAxis=normalMatrix*axisdir;', 'vBone=normalMatrix*mat3(skinMatrix);vAxis=vBone*axisdir;'); s.fragmentShader = s.fragmentShader.replace('uniform mat3 normalMatrix;', 'varying mat3 vBone;').replaceAll('normalMatrix', 'vBone'); };
      const key = old.customProgramCacheKey(); mat.customProgramCacheKey = () => key + 'weld';
    }
    const x = new T.SkinnedMesh(g, mat); x.name = 'welded'; x.castShadow = dark.length > 0; x.receiveShadow = true; x.frustumCulled = false; me.root.add(x); x.bind(skeleton, new T.Matrix4()); made.push(x);
    if (light.length && dark.length) { x.onBeforeShadow = () => { g.drawRange.count = dark.length; }; x.onAfterShadow = () => { g.drawRange.count = Infinity; }; }
    for (const m of list) single.push({ m, shadow: m.castShadow });
  }
  const show = (s, on) => { s.m.visible = on; s.m.castShadow = on && s.shadow; }, below = (o, j) => { while (o && o !== j) o = o.parent; return !!o; };
  me.unweld = (joint) => { const j = joint && (me.joints[joint] ?? joint); for (const s of single) if (!j || below(s.m, j)) show(s, true); if (j) gone.add(j); else for (const x of made) x.visible = false; };
  me.reweld = () => { gone.clear(); for (const s of single) show(s, false); for (const x of made) x.visible = true; };
  me.reweld(); if (me.stats) me.stats.draws = made.length + own.size;
  return made;
}
const { min } = Math;
