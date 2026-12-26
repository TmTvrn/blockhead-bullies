// Many joints, one draw. After rig.js has painted him, every painted part and every metal part of his joints is drawn as ONE mesh whose
// corners follow their joint (three's own skinning, one joint per corner). The single meshes stay, unseen, so that a blow still finds them.
//   weld(me)   call once, first thing in makeActing. A joint with scale 0 is hidden.
// Also here: `beam`, a cast bar with chamfered edges bent along a line in x/y; `loft`, a round bar of changing radius.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function weld(me) {
  me.unweld = () => {}; if (globalThis.process?.versions?.node) return []; // check.mjs looks at the single meshes
  const own = new Set(me.own?.length ? me.own : me.parts.filter((p) => p.mesh).map((p) => p.mesh)), groups = new Map(), names = Object.keys(me.joints), bones = names.map((n) => me.joints[n]);
  for (const m of me.meshes) { if (own.has(m)) continue; const k = m.material.uuid; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); }
  const skeleton = new T.Skeleton(bones, bones.map(() => new T.Matrix4())), made = [];
  for (const list of groups.values()) {
    const keep = Object.keys(list[0].geometry.attributes).filter((a) => list.every((m) => m.geometry.attributes[a]));
    const g = mergeGeometries(list.map((m) => {
      const s = m.geometry, o = new T.BufferGeometry(), n = s.attributes.position.count, j = names.indexOf(m.parent.name), i = new Uint16Array(n * 4), w = new Float32Array(n * 4);
      for (let k = 0; k < n; k++) { i[k * 4] = j; w[k * 4] = 1; } for (const a of keep) o.setAttribute(a, s.attributes[a]); o.setAttribute('skinIndex', new T.BufferAttribute(i, 4)); o.setAttribute('skinWeight', new T.BufferAttribute(w, 4));
      o.setIndex(s.index ? [...s.index.array] : [...Array(n).keys()]); return o;
    })), old = list[0].material, mat = old.clone(), cook = old.onBeforeCompile;
    mat.userData = old.userData;
    if (Object.hasOwn(old, 'onBeforeCompile')) {
      // The brushing of metal and the open sky of each part turn with its joint.
      mat.onBeforeCompile = (s, r) => { cook(s, r); s.vertexShader = ('varying mat3 vBone;\n' + s.vertexShader).replace('vAxis=normalMatrix*axisdir;', 'vBone=normalMatrix*mat3(skinMatrix);vAxis=vBone*axisdir;'); s.fragmentShader = s.fragmentShader.replace('uniform mat3 normalMatrix;', 'varying mat3 vBone;').replaceAll('normalMatrix', 'vBone'); };
      const key = old.customProgramCacheKey(); mat.customProgramCacheKey = () => key + 'weld';
    }
    const x = new T.SkinnedMesh(g, mat); x.name = 'welded'; x.castShadow = x.receiveShadow = true; x.frustumCulled = false; me.root.add(x); x.bind(skeleton, new T.Matrix4()); made.push(x);
    for (const m of list) { m.visible = false; m.castShadow = false; }
  }
  // Back to one mesh per joint, for kit/burst.js, which takes him apart mesh by mesh.
  me.unweld = () => { for (const x of made) x.visible = false; for (const l of groups.values()) for (const m of l) { m.visible = true; m.castShadow = true; } };
  if (me.stats) me.stats.draws = made.length + own.size;
  return made;
}
const V = (x, y, z) => new T.Vector3(x, y, z);
// `line`: [[x, y], ...] evenly spaced. w = width in the plane (number or u => number), d = depth, c = chamfer, z = middle.
export function beam(b, line, { w = 0.3, d = 0.3, c = 0.05, z = 0, at, start = true, end = true } = {}) {
  const o = at ? { at } : {}, n = line.length - 1, W = typeof w === 'function' ? w : () => w, rings = line.map(([x, y], i) => {
    const a = line[Math.max(0, i - 1)], e = line[Math.min(n, i + 1)], l = Math.hypot(e[0] - a[0], e[1] - a[1]), N = [-(e[1] - a[1]) / l, (e[0] - a[0]) / l], h = W(i / n) / 2, k = d / 2;
    return { t: V((e[0] - a[0]) / l, (e[1] - a[1]) / l, 0), N, p: [[h, -k + c], [h, k - c], [h - c, k], [-h + c, k], [-h, k - c], [-h, -k + c], [-h + c, -k], [h - c, -k]].map(([u, v]) => V(x + N[0] * u, y + N[1] * u, z + v)) };
  });
  const faces = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  faces.forEach(([u, v], f) => { const g = (f + 1) % 8, worn = f % 2; let last = null; for (const r of rings) { const m = V(r.N[0] * u, r.N[1] * u, v).normalize(), q = [b.put(r.p[f], m, o, worn), b.put(r.p[g], m, o, worn)]; if (last) { b.tri(last[0], q[1], q[0]); b.tri(last[0], last[1], q[1]); } last = q; } });
  for (const [r, s, on] of [[rings[0], -1, start], [rings[n], 1, end]]) if (on) { const m = r.t.clone().multiplyScalar(s), v = r.p.map((p) => b.put(p, m, o, 0.6)); for (let i = 2; i < 8; i++) s > 0 ? b.tri(v[0], v[i - 1], v[i]) : b.tri(v[0], v[i], v[i - 1]); }
}
// A small plate with chamfered rim, 18 triangles: half width and length at the foot, foot and top height, chamfer. `m` puts it in place, +z out.
export function tile(b, w, l, z0, z1, e, m) {
  const o = m ? { at: m } : {}, ringOf = (k, z) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => V(x * (w - k), y * (l - k), z)), A = ringOf(0, z0), B = ringOf(e * 0.7, z1 - e), C = ringOf(e * 1.7, z1), n = V(0, 0, 1);
  const quad = (p, q, N, wear) => { const v = [...p, ...q].map((x) => b.put(x, N, o, wear)); b.tri(v[0], v[1], v[2]); b.tri(v[0], v[2], v[3]); };
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, d = [V(0, -1, 0), V(1, 0, 0), V(0, 1, 0), V(-1, 0, 0)][i]; quad([A[i], A[j]], [B[j], B[i]], d.clone().add(V(0, 0, 0.12)).normalize(), 0.3); quad([B[i], B[j]], [C[j], C[i]], d.clone().add(n).normalize(), 1); }
  quad([C[0], C[1]], [C[2], C[3]], n, 0.15);
}
// `points` [[x, y, z], ...], `radius(u)`.
export function loft(b, points, radius, sides = 14, steps = 12, o = {}) {
  const line = new T.CatmullRomCurve3(points.map((p) => V(...p))), F = line.computeFrenetFrames(steps, false), L = line.getLength(); let last = null;
  for (let i = 0; i <= steps; i++) { const u = i / steps, c = line.getPointAt(u), r = radius(u), row = [], sl = (radius(Math.min(1, u + 0.02)) - radius(Math.max(0, u - 0.02))) / (0.04 * L);
    for (let k = 0; k <= sides; k++) { const a = (k / sides) * 2 * Math.PI, d = V(0, 0, 0).addScaledVector(F.normals[i], Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a)); row.push(b.put(c.clone().addScaledVector(d, r), d.clone().addScaledVector(F.tangents[i], -sl).normalize(), o, i === steps ? 0.8 : 0.2)); }
    if (last) for (let k = 0; k < sides; k++) { b.tri(last[k], last[k + 1], row[k + 1]); b.tri(last[k], row[k + 1], row[k]); } last = row; }
}
