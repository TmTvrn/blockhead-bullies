// A finished bully for far away: about 3,500 triangles, one draw for all of him and one for his face, 1,500 triangles in the shadow. He moves with the
// near one because he hangs on the near one's own meshes: whatever pose(), tick(), weld.js or burst.js do with those, the far one does too.
//   const f = far(me)      once, after makeModel, dress (or rough) and makeActing        f.set(true)   far        f.set(false)   near again
//     options: { body: 3400, most: 4300, shadow: 1300 } triangles (up to `most` where 3,400 would move something by more than .04 units), { small: .2, thin: .07 } parts under this size (units) are left out, { live: 260 } triangles of each soft mesh
//   f.on    f.mesh    f.stats { triangles, shadow, draws, ms, left out }    f.dispose()
// How: the painted meshes and his own hard ones are put into one list, screws and seams go, the rest is simplified (simplify.js), each corner keeps the color of its
// paint and reads its corner shadow from the baked sheet. A bone per near mesh. The near ones stay where they are, only in no layer, so that nobody draws them.
// Soft things (springs, slime, glass: anything see-through, bending or with a level) keep their material and corners and get a shorter list of triangles.
// The face is the near one's own: two triangles, every mood.   Left out: fresh dents, the fine paint. Rays do not hit him while he is far (layers).
import * as T from 'three';
import { simplify, weldCorners, partsOf } from './simplify.js';
const { sqrt, min, max, log2, hypot } = Math, NONE = 0, IDLE = () => ({ time: 3, phase: 'idle', p: 0, move: 0, flash: 0, mode: '', yaw: 0, enraged: false, locked: false, reduce: false, extra: { calm: true } });
const count = (g) => (g.index?.count ?? g.attributes.position?.count ?? 0) / 3;
const chain = (o, root) => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === root) return true; } return true; };

// Formulas of crew/kit/stuff.js that come down to one color from afar, and how much darker it is there: blue rubber, sponge. Everything else with a formula stays soft.
const FORMULAS = [['.80+.3*f;', 0.92], ['mix(1.05+.2*f-.1,.26,ho)', 0.72]], tone = (m) => (Object.hasOwn(m, 'onBeforeCompile') ? FORMULAS.find(([k]) => String(m.customProgramCacheKey()).includes(k))?.[1] : 1), plain = (m) => tone(m) !== undefined;
const MADE = new Map();
export function far(me, { body = 3400, most = 4300, shadow = 1300, small = 0.2, thin = 0.07, live = 260 } = {}) {
  const t0 = performance.now(), root = me.root, painted = new Set(me.meshes.filter((m) => !(me.own ?? []).includes(m) && !(me.parts ?? []).some((p) => p.mesh === m))), welded = [], own = [], faces = new Set(), stats = { out: 0 };
  // Things that take their shape only in his first pose.
  if (me.act?.pose) me.act.pose(IDLE()); root.updateMatrixWorld(true);
  for (const f of [me.face, ...(Array.isArray(me.faces) ? me.faces : [])]) if (f?.mesh) faces.add(f.mesh);
  root.traverse((o) => { if (!o.isMesh || painted.has(o)) return; if (o.isSkinnedMesh) { if (o.name === 'welded') welded.push(o); return; } if (o.name.startsWith('face') && o.material.transparent && count(o.geometry) === 2) faces.add(o); if (!faces.has(o) && o.geometry.attributes.position) own.push(o); });

  // ---- who goes into the one mesh, and who stays soft
  const bones = [], soft = [], one = new T.Matrix4(), box = new T.Box3(), v = new T.Vector3();
  const flat = (o) => { box.setFromBufferAttribute(o.geometry.attributes.position); return !(hypot(...box.getSize(v)) > 1e-3); }; // no shape yet
  const hard = (o) => { const m = o.material; return !Array.isArray(m) && !m.isShaderMaterial && !m.transparent && !(m.transmission > 0) && m.blending === T.NormalBlending && !m.map && plain(m) && !o.power && !o.isPoints && !Object.hasOwn(o, 'onBeforeRender') && !o.geometry.attributes.position.isInterleavedBufferAttribute && Object.keys(o.geometry.morphAttributes).length === 0 && o.geometry.attributes.position.usage !== T.DynamicDrawUsage; };
  const src = []; // { g, bone(s), color, rough, metal, coat, glow, paint }
  for (const m of painted) src.push({ m, g: m.geometry, bones: [bones.push({ o: m, i: -1 }) - 1] });
  for (const m of own) {
    const many = m.isInstancedMesh ? m.instanceMatrix.count : 0;
    if (!hard(m) || flat(m) || !chain(m, root) || many > 64) { soft.push({ m, g: m.geometry, low: null }); continue; }
    const s = { m, g: m.geometry, version: m.geometry.attributes.position.version, own: true, many, bones: [] }; if (many) for (let i = 0; i < many; i++) s.bones.push(bones.push({ o: m, i, s }) - 1); else s.bones.push(bones.push({ o: m, i: -1, s }) - 1); src.push(s);
  }

  // ---- all corners in one list, one number per place and part
  let nv = 0, ni = 0; for (const s of src) { s.from = nv; nv += s.g.attributes.position.count; ni += count(s.g) * 3; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), tag = new Int32Array(nv), who = new Uint16Array(nv), I = new Int32Array(ni); let k = 0;
  src.forEach((s, q) => {
    const a = s.g.attributes, p = a.position, n = a.normal, kind = a.kind, ix = s.g.index?.array, c = count(s.g) * 3; if (!n) { s.g = s.g.clone(); s.g.computeVertexNormals(); }
    const nn = s.g.attributes.normal; P.set(p.array.length === p.count * 3 ? p.array : p.array.subarray(0, p.count * 3), s.from * 3); N.set(nn.array.length === p.count * 3 ? nn.array : nn.array.subarray(0, p.count * 3), s.from * 3);
    for (let i = 0; i < p.count; i++) { tag[s.from + i] = q * 16 + (kind ? kind.array[i] : 0); who[s.from + i] = q; } for (let i = 0; i < c; i++) I[k++] = s.from + (ix ? ix[i] : i);
  });
  // A second body of the same bully has the same corners: nothing is worked out twice.
  let sum = 0; for (let i = 0; i < nv * 3; i += 7) sum = (Math.imul(sum | 0, 31) + Math.round(P[i] * 1e4)) | 0; const id = `${root.name}|${nv}|${ni}|${sum}|${[body, most, shadow, small, thin]}`, known = MADE.get(id) ?? {}; if (!MADE.has(id)) { MADE.set(id, known); work(); } const { w, W, J, near, dark, links } = known; stats.out = known.out; stats.error = known.error;
  function work() {
  const w = weldCorners(P, tag), W = new Float32Array(w.n * 3); for (let i = 0; i < w.n; i++) { const f = w.first[i] * 3; W[i * 3] = P[f]; W[i * 3 + 1] = P[f + 1]; W[i * 3 + 2] = P[f + 2]; }
  const J = new Int32Array(ni); for (let i = 0; i < ni; i++) J[i] = w.of[I[i]];

  // ---- what is too small to be seen goes
  const part = partsOf(J, w.n), lo = new Float32Array(part.n * 3).fill(1e9), hi = new Float32Array(part.n * 3).fill(-1e9); for (let i = 0; i < w.n; i++) for (let a = 0; a < 3; a++) { const o = part.of[i] * 3 + a, x = W[i * 3 + a]; if (x < lo[o]) lo[o] = x; if (x > hi[o]) hi[o] = x; }
  const size = Array.from({ length: part.n }, (_, i) => [0, 1, 2].map((a) => hi[i * 3 + a] - lo[i * 3 + a]).sort((p, q) => q - p)), group = (i) => src[who[w.first[i]]].many;
  const keep = [], bits = new Map(); for (let i = 0; i < ni; i += 3) { const p = J[i], s = size[part.of[p]], many = group(p); if (many) { const q = who[w.first[p]]; (bits.get(q) ?? bits.set(q, []).get(q)).push(J[i], J[i + 1], J[i + 2]); } else if (s[0] < small || s[1] < thin) stats.out++; else keep.push(J[i], J[i + 1], J[i + 2]); }
  // Links of belts and chains: each a plain block. The biggest piece of a link is enough.
  const links = []; let used = 0; for (const [q, l] of bits) { const big = max(...new Set(l.map((p) => size[part.of[p]][0] * size[part.of[p]][1]))), only = l.filter((p) => size[part.of[p]][0] * size[part.of[p]][1] >= big * 0.7), n = src[q].many, goal = min(only.length / 3, max(12, 640 / n | 0)), r = simplify(W, only, { goals: [goal], free: 0.02 })[0]; links.push({ q, tri: r.tri, n }); used += (r.tri.length / 3) * n; }
  const [near, dark] = simplify(W, keep, { goals: [max(body - used, body * 0.5), max(shadow - used, shadow * 0.5)], free: 0.012, fine: 0.04, most: most - used }); stats.error = near.error;
  Object.assign(known, { w, W, J, near, dark, links, out: stats.out, error: near.error });
  }

  // ---- corners for the picture. Each takes normal, paint and corner shadow of that old corner in the same place which looks the way the new face does
  const nextOf = new Int32Array(nv).fill(-1), firstOf = new Int32Array(w.n).fill(-1); for (let i = nv - 1; i >= 0; i--) { nextOf[i] = firstOf[w.of[i]]; firstOf[w.of[i]] = i; }
  // How open a place is gets read a little inside of the old face, not on its very edge: x, y of the sheet and how much face, per corner.
  const inside = new Float32Array(nv * 3), taken = new Uint8Array(w.n); for (const l of [near.tri, dark.tri, ...links.map((l) => l.tri)]) for (const i of l) taken[i] = 1;
  const sheet = src.map((s) => (!s.own && me.maps && s.g.attributes.uv ? s.g.attributes.uv.array : null));
  for (let i = 0; i < ni; i += 3) {
    if (!taken[J[i]] && !taken[J[i + 1]] && !taken[J[i + 2]]) continue; const q = who[I[i]], uv = sheet[q]; if (!uv) continue; const f = src[q].from, a = (I[i] - f) * 2, b = (I[i + 1] - f) * 2, c = (I[i + 2] - f) * 2, x = (uv[a] + uv[b] + uv[c]) / 3, y = (uv[a + 1] + uv[b + 1] + uv[c + 1]) / 3, A = I[i] * 3, B = I[i + 1] * 3, C = I[i + 2] * 3;
    const ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[C] - P[A], vy = P[C + 1] - P[A + 1], vz = P[C + 2] - P[A + 2], e = uy * vz - uz * vy, h = uz * vx - ux * vz, j = ux * vy - uy * vx, area = sqrt(e * e + h * h + j * j) + 1e-9; for (const o of [A, B, C]) { inside[o] += x * area; inside[o + 1] += y * area; inside[o + 2] += area; }
  }
  const look = src.map((s, q) => skinOf(s.m, !!sheet[q])), room = near.tri.length + dark.tri.length + links.reduce((n, l) => n + l.tri.length * l.n * 2, 0), c = new T.Color();
  const out = { p: new Float32Array(room * 3), n: new Float32Array(room * 3), uv: new Float32Array(room * 2), tint: new Float32Array(room * 4), feel: new Float32Array(room * 3), glow: new Float32Array(room * 3), bone: new Uint16Array(room * 4), index: [] }, given = new Map(); let nc = 0;
  function corner(i, bone, bent) { // i: the old corner; bent: it cannot give the normal
    const o = given.get(i * 1024 + bone); if (o !== undefined && !bent) return o; const q = who[i], s = src[q], l = look[q], j = i - s.from, col = s.own && s.m.material.vertexColors && s.g.attributes.color, id = nc++;
    for (let a = 0; a < 3; a++) { out.p[id * 3 + a] = P[i * 3 + a]; out.n[id * 3 + a] = bent ? bent[a] : N[i * 3 + a]; out.glow[id * 3 + a] = l.glow[a]; } out.bone[id * 4] = bone;
    const k = l.kinds?.[s.g.attributes.kind.array[j]] ?? l; c.copy(k.color); if (col) c.multiply(new T.Color().fromBufferAttribute(col, j)); out.tint.set([c.r, c.g, c.b, k.coat], id * 4); out.feel.set([k.rough, k.metal, sheet[q] ? 1 : 0], id * 3);
    if (sheet[q]) { const u = sheet[q][j * 2], v = sheet[q][j * 2 + 1], e = inside[i * 3 + 2], k = e ? 0.8 : 0; out.uv[id * 2] = u + (inside[i * 3] / (e || 1) - u) * k; out.uv[id * 2 + 1] = v + (inside[i * 3 + 1] / (e || 1) - v) * k; }
    if (!bent) given.set(i * 1024 + bone, id); return id;
  }
  const casts = src.map((s) => s.m.castShadow || !s.own);
  function faces3(tri, own, dim) { // own: the bone, or -1 = the one of the mesh it came from
    for (let t = 0; t < tri.length; t += 3) {
      const a = tri[t] * 3, b = tri[t + 1] * 3, d = tri[t + 2] * 3, ux = W[b] - W[a], uy = W[b + 1] - W[a + 1], uz = W[b + 2] - W[a + 2], vx = W[d] - W[a], vy = W[d + 1] - W[a + 1], vz = W[d + 2] - W[a + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l;
      const q = who[w.first[tri[t]]], bone = own < 0 ? src[q].bones[0] : own; if (dim && !casts[q]) continue;
      for (let j = 0; j < 3; j++) { let best = -1, d = -9; for (let i = firstOf[tri[t + j]]; i >= 0; i = nextOf[i]) { if (dim && given.has(i * 1024 + bone)) { best = i; d = 1; break; } const e = N[i * 3] * x + N[i * 3 + 1] * y + N[i * 3 + 2] * z + min(inside[i * 3 + 2], 1) * 0.02; if (e > d) { d = e; best = i; } } out.index.push(corner(best, bone, d < 0.6 && !dim ? [x, y, z] : null)); }
    }
  }
  faces3(near.tri, -1); for (const l of links) for (const b of src[l.q].bones) faces3(l.tri, b); const lit = out.index.length;
  // The shadow has its own, still shorter list over the same corners. Things that cast none are not in it.
  faces3(dark.tri, -1, true); for (const l of links) for (const b of src[l.q].bones) faces3(l.tri, b, true);

  // ---- the mesh
  const g = new T.BufferGeometry(), at = (name, a, n) => g.setAttribute(name, new T.BufferAttribute(a.slice(0, nc * n), n)), ones = new Float32Array(nc * 4); for (let i = 0; i < nc; i++) ones[i * 4] = 1;
  at('position', out.p, 3); at('normal', out.n, 3); at('paintuv', out.uv, 2); at('tint', out.tint, 4); at('feel', out.feel, 3); at('glow', out.glow, 3); at('skinIndex', out.bone, 4); at('skinWeight', ones, 4); g.setIndex(nc > 65535 ? new T.BufferAttribute(new Uint32Array(out.index), 1) : new T.BufferAttribute(new Uint16Array(out.index), 1)); g.setDrawRange(0, lit);
  const mat = farPaint(me.maps, me.paint?.shared.uFlash), skeleton = new T.Skeleton(bones.map((b) => b.o), bones.map(() => new T.Matrix4())), mesh = new T.SkinnedMesh(g, mat); if (src.some((s) => s.own && s.m.material.side === T.DoubleSide)) mat.side = T.DoubleSide;
  mesh.name = 'far'; mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false; mesh.bind(skeleton, new T.Matrix4()); mesh.boundingSphere = new T.Sphere(); mesh.raycast = () => {};
  mesh.onBeforeShadow = () => g.setDrawRange(lit, out.index.length - lit); mesh.onAfterShadow = () => g.setDrawRange(0, lit); const long = out.index.length - lit;
  // How far the corners of each bone reach.
  const reach = bones.map(() => new T.Box3()); for (let i = 0; i < nc; i++) reach[out.bone[i * 4]].expandByPoint(v.set(out.p[i * 3], out.p[i * 3 + 1], out.p[i * 3 + 2])); const ball = reach.map((b) => (b.isEmpty() ? null : b.getBoundingSphere(new T.Sphere())));

  // ---- every picture: who is there, and where
  let on = false; const seen = new Uint8Array(bones.length), still = new Map(), all = new T.Box3(), s1 = new T.Sphere(), m4 = new T.Matrix4();
  const shown = (o) => { if (!o.visible && !(painted.has(o) && welded.some((x) => x.visible))) return false; let p = o.parent, top = o; for (; p; p = p.parent) { if (!p.visible) return false; top = p; } return top === still.top; };
  const place = (b) => (b.i < 0 ? b.o.matrixWorld : m4.fromArray(b.o.instanceMatrix.array, b.i * 16).premultiply(b.o.matrixWorld));
  const update = mesh.updateMatrixWorld; mesh.updateMatrixWorld = function (force) {
    update.call(this, force); if (!on) return; let top = this; while (top.parent) top = top.parent; still.top = top; let n = 0, last = null, was = false; all.makeEmpty();
    bones.forEach((b, i) => { if (b.o !== last) { last = b.o; was = shown(b.o) && !b.s?.soft && b.o.matrixWorld.getMaxScaleOnAxis() > 1e-4; if (b.s && !b.s.soft && (b.o.geometry !== b.s.g0 || b.o.geometry.attributes.position.version !== b.s.version)) { bends(b.s); was = false; } } seen[i] = was && (b.i < 0 || b.i < b.o.count) ? 1 : 0; if (!seen[i] || !ball[i]) return; n++; s1.copy(ball[i]).applyMatrix4(place(b)); all.expandByPoint(v.copy(s1.center).addScalar(s1.radius)); all.expandByPoint(v.copy(s1.center).addScalar(-s1.radius)); });
    for (const s of soft) if (!s.was && !s.poor) thinOut(s, true); this.visible = n > 0; if (n) { all.getBoundingSphere(this.boundingSphere); this.boundingSphere.radius *= 1.1; this.boundingSphere.applyMatrix4(this.bindMatrixInverse); }
  };
  skeleton.update = function () { const M = this.boneMatrices; bones.forEach((b, i) => { if (seen[i]) place(b).toArray(M, i * 16); else M.fill(0, i * 16, i * 16 + 16); }); if (this.boneTexture) this.boneTexture.needsUpdate = true; };
  for (const s of src) if (s.own) s.g0 = s.m.geometry;

  // A mesh whose corners are shared on purpose: two in one place differ in color, sheet or light, and stay two.
  const sides = (g) => { const n = g.attributes.position.count, tag = new Int32Array(n); for (const k in g.attributes) { const a = g.attributes[k]; if (k !== 'position' && a.count === n) for (let i = 0; i < n; i++) for (let j = 0; j < a.itemSize; j++) tag[i] = Math.imul(tag[i], 31) + Math.round(a.getComponent(i, j) * 50); } return tag; };
  // Of the corners that share a place, the one whose normal fits the new face: the other side of a ribbon may have another color.
  const turned = (A, normal, u, r) => {
    if (!normal) return [...r].map((i) => u.first[i]); const chainOf = new Int32Array(u.of.length).fill(-1), start = new Int32Array(u.n).fill(-1); for (let i = u.of.length - 1; i >= 0; i--) { chainOf[i] = start[u.of[i]]; start[u.of[i]] = i; } const out = []; let hit = false; for (let i = 0; i < min(9, normal.count) && !hit; i++) hit = normal.getX(i) || normal.getY(i) || normal.getZ(i); if (!hit) return [...r].map((i) => u.first[i]);
    for (let t = 0; t < r.length; t += 3) { const [a, b, d] = [0, 1, 2].map((j) => u.first[r[t + j]] * 3), ux = A[b] - A[a], uy = A[b + 1] - A[a + 1], uz = A[b + 2] - A[a + 2], vx = A[d] - A[a], vy = A[d + 1] - A[a + 1], vz = A[d + 2] - A[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let j = 0; j < 3; j++) { let best = u.first[r[t + j]], m = -Infinity; for (let i = start[r[t + j]]; i >= 0; i = chainOf[i]) { const e = normal.getX(i) * x + normal.getY(i) * y + normal.getZ(i) * z; if (e > m) { m = e; best = i; } } out.push(best); } } return out;
  };
  // ---- soft meshes: the same corners, fewer triangles. Made when they first have a shape
  const shorter = (s) => {
    const o = s.m, g0 = o.geometry, n = count(g0), many = o.isInstancedMesh ? o.instanceMatrix.count : 1; if (s.low && s.g === g0) return s.low; if (n < 60 && many < 3) { s.poor = true; return null; } if (!shown(o) || flat(o)) return null;
    const p = g0.attributes.position, A = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { A[i * 3] = p.getX(i); A[i * 3 + 1] = p.getY(i); A[i * 3 + 2] = p.getZ(i); } const u = weldCorners(A, g0.index && !o.isInstancedMesh ? sides(g0) : null), B = new Float32Array(u.n * 3); for (let i = 0; i < u.n; i++) for (let j = 0; j < 3; j++) B[i * 3 + j] = A[u.first[i] * 3 + j];
    const ix = g0.index?.array, L = Array.from({ length: n * 3 }, (_, i) => u.of[ix ? ix[i] : i]), na = g0.attributes.normal, Z = na && !o.isInstancedMesh ? new Float32Array(u.n * 3) : null; if (Z) for (let i = 0; i < u.n; i++) { Z[i * 3] = na.getX(u.first[i]); Z[i * 3 + 1] = na.getY(u.first[i]); Z[i * 3 + 2] = na.getZ(u.first[i]); } const r = simplify(B, L, { shade: Z, goals: [many > 1 ? max(many > 60 ? 8 : many > 30 ? 12 : 40, (live * 2) / many | 0) : max(live, min(900, n / 5 | 0))] })[0].tri, low = new T.BufferGeometry(); for (const a in g0.attributes) low.setAttribute(a, g0.attributes[a]); low.setIndex(turned(A, g0.attributes.normal, u, r)); low.boundingSphere = g0.boundingSphere; s.g = g0; return (s.low = low);
  };
  const thinOut = (s, yes) => { if (yes) { const l = shorter(s); if (l) { s.was = s.m.geometry; s.m.geometry = l; } } else if (s.was) { if (s.m.geometry === s.low) s.m.geometry = s.was; s.was = null; } };
  // A hard mesh whose corners move after all: from now on it is a soft one.
  const bends = (s) => { s.soft = true; const o = { m: s.m, g: null, low: null }; soft.push(o); if (masks.has(s.m)) { s.m.layers.mask = masks.get(s.m); masks.delete(s.m); } if (on) thinOut(o, true); };
  const masks = new Map(), offset = [...faces].map((f) => f.material);
  const f = {
    mesh, stats, get on() { return on; },
    set(yes) {
      yes = !!yes; if (yes && root.parent && mesh.parent !== root.parent) root.parent.add(mesh); if (yes === on) return f; on = yes; mesh.visible = false;
      for (const m of [...painted, ...welded, ...src.filter((s) => s.own && !s.soft).map((s) => s.m)]) if (yes) { masks.set(m, m.layers.mask); m.layers.mask = NONE; } else if (masks.has(m)) { m.layers.mask = masks.get(m); masks.delete(m); }
      for (const s of soft) thinOut(s, yes); for (const m of offset) { m.polygonOffset = yes; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4; } // the plate is .003 behind the face: too little for a far eye
      return f;
    },
    dispose() { f.set(false); mesh.removeFromParent(); g.dispose(); mat.dispose(); skeleton.dispose(); for (const s of soft) s.low?.dispose(); },
  };
  still.top = root; while (still.top.parent) still.top = still.top.parent; for (const s of soft) shorter(s);
  const softly = soft.filter((s) => chain(s.m, root) && s.m.name !== ''), tris = (s) => count(s.low ?? s.m.geometry) * (s.m.isInstancedMesh ? s.m.count : 1);
  Object.assign(stats, { long: long / 3, body: lit / 3, shadow: long / 3 + soft.filter((s) => chain(s.m, root) && s.m.castShadow).reduce((n, s) => n + tris(s), 0), soft: softly.map((s) => `${s.m.name} ${tris(s)}`), triangles: lit / 3 + 2 * faces.size + soft.filter((s) => chain(s.m, root)).reduce((n, s) => n + tris(s), 0), draws: 1 + faces.size + soft.filter((s) => chain(s.m, root)).length, corners: nc, bones: bones.length, ms: Math.round(performance.now() - t0) });
  return f;
}
// What a material looks like from afar: one color, gloss, light of its own. For the baked parts one of each per kind (bullies-v2/skin/fields.js), the middle of the
// clean paint: read from the sheet, a big face would fade between the bare metal of its four worn corners.
const kind = (color, rough, metal, coat) => ({ color: new T.Color(color), rough, metal, coat });
const KINDS = [kind('#b8302a', 0.52, 0, 0.62), kind('#394f94', 0.52, 0, 0.62), kind('#ecab22', 0.5, 0, 0.62), kind('#262322', 0.74, 0, 0.1), kind('#9f9c9a', 0.44, 1, 0), kind('#c8c5c2', 0.27, 0.96, 0), kind('#ac8d5d', 0.44, 0.98, 0), kind('#19181a', 0.55, 0, 0.25), kind('#0d0b10', 0.75, 0, 0)];
function skinOf(mesh, baked) {
  const m = mesh.material, glow = new T.Color(0, 0, 0), color = (m.color ?? new T.Color(1, 1, 1)).clone(); if (baked) return { kinds: KINDS, glow: [0, 0, 0], ...KINDS[0] };
  if (m.emissive) glow.copy(m.emissive).multiplyScalar(m.emissiveIntensity ?? 1); if (m.isMeshBasicMaterial) { glow.copy(color); color.setRGB(0, 0, 0); } color.multiplyScalar(tone(m) ?? 1);
  return { color, rough: m.roughness ?? 1, metal: m.metalness ?? 0, coat: m.clearcoat ?? 0, glow: glow.toArray() };
}
// One program for the whole crew. The corners read the baked sheet of openness, the pixels only what the corners hand them.
function farPaint(maps, flash) {
  const m = new T.MeshPhysicalMaterial({ roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.12, specularIntensity: 0.45, shadowSide: T.BackSide }), none = { value: null };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tOpen: maps ? { value: maps.sky } : none, uBlur: { value: maps ? max(0, log2(maps.size / 1024) + 1) : 0 }, uFlash: flash ?? { value: 0 } });
    s.vertexShader = ('uniform sampler2D tOpen;uniform float uBlur;attribute vec2 paintuv;attribute vec4 tint;attribute vec3 feel,glow;varying vec4 vPaint;varying vec4 vFeel;varying vec3 vGlow;\n' + s.vertexShader).replace('#include <begin_vertex>', `#include <begin_vertex>
      vPaint=tint;vFeel=vec4(feel.xy,feel.z>.5?textureLod(tOpen,paintuv,uBlur).a:1.,0.);vGlow=glow;`);
    s.fragmentShader = ('uniform float uFlash;varying vec4 vPaint;varying vec4 vFeel;varying vec3 vGlow;\n' + s.fragmentShader).replace('#include <map_fragment>', 'diffuseColor.rgb*=vPaint.rgb;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vFeel.x,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vFeel.y;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat=vPaint.a*(1.-vFeel.y);')
      .replace('#include <aomap_fragment>', `float open=clamp(vFeel.z*1.04,0.,1.);open=mix(pow(open,1.2),mix(open,1.,.35),vFeel.y);reflectedLight.indirectDiffuse*=mix(open,1.,.04);reflectedLight.indirectSpecular*=mix(open,1.,mix(.05,.55,vFeel.y));reflectedLight.directDiffuse*=mix(open,1.,.72);reflectedLight.directSpecular*=mix(open,1.,.6);clearcoatSpecularIndirect*=mix(open,1.,.05);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vGlow+uFlash*vec3(1.,.55,.7);');
  };
  m.customProgramCacheKey = () => 'bully-far'; return m;
}
