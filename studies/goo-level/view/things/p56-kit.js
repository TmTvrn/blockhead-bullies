// Tools of parts 5, 6 and the way home (used by things/p56.js, decor/p5 p6 slide.js, chute.js). K = ctx.shape.
//   melted(K, kind, path, length, { closed, seed, sag, size, per })   a softened, dripping lip along an edge; path(u) => [x, y, z, ox, oz], (ox, oz) = over the edge
//   lathe(K, kind, [[r, y, edge], ...], sides, m)   tube(K, kind, points, r, sides)   box(K, kind, x, y, z, w, h, d, o)
//   bolts(K, [matrix, ...], r) => parts             drips(K, [[x, y, z, length, r], ...]) => part
//   many(ctx, partId, parts, count) => { set(i, x, y, z, sx, sy, sz, ry), show(n), done() }     equal things in one draw
//   spray(ctx) => burst(x, y, z, n, { vx, vy, vz, spread, size, life })   blobs of slime in the air; one pool for all
//   brass(ctx)                                     the cast brass of the toy world, made once
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials } from '../../../materials/index.js';
const { sin, cos, PI, max, min, abs, hypot, floor, exp } = Math;
export const rnd = (n) => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); }, smooth = (u) => ((u = max(0, min(1, u))), u * u * (3 - 2 * u));
export const brass = (ctx) => (ctx.mats.brass ??= materials(['brass']).brass);
// Normals and faces the other way round if point `i` does not look towards `d`.
export const face = (p, i, d) => { const N = p.geometry.attributes.normal; if (N.getX(i) * d[0] + N.getY(i) * d[1] + N.getZ(i) * d[2] < 0) { const I = p.geometry.index.array; for (let j = 0; j < I.length; j += 3) [I[j], I[j + 1]] = [I[j + 1], I[j]]; for (let j = 0; j < N.array.length; j++) N.array[j] *= -1; } return p; };
export function melted(K, kind, path, length, { closed = false, seed = 1, sag = 0.3, size = 1, per = 6 } = {}) {
  const nu = max(8, Math.round((length * per) / size)), tongues = []; for (let s = 0.2 * size, i = 0; s < length - 0.1 * size; i++) { const w = (0.09 + 0.13 * rnd(seed + i * 3)) * size; tongues.push([s, w, sag * (0.18 + 0.95 * rnd(seed + i * 3 + 1) ** 2.2)]); s += w * 1.5 + (0.12 + 0.42 * rnd(seed + i * 3 + 2)) * size; }
  const cache = new Map(), section = (u) => {
    const s = u * length, [x, y, z, ox, oz] = path(u); let d = 0; for (const [a, w, h] of tongues) { const e = abs(s - a) / w; if (e < 3) d += h * (0.35 * exp(-((e / 1.5) ** 2)) + 0.65 * exp(-((e / 0.8) ** 4))); }
    const f = size, wave = K.noise(x * 0.9 / f, y, z * 0.9 / f), back = (0.2 + 0.34 * K.noise(x * 0.7 / f + 9, 3, z * 0.7 / f)) * f, c = (0.045 + 0.03 * wave) * f, e = (0.1 + 0.05 * wave) * f, dn = (0.13 + 0.09 * wave) * f + d, r = min(0.075 * f, 0.04 * f + 0.16 * d), t = 0.05 * f + 0.05 * d;
    const p = [[-back, -0.004], [-back * 0.9, 0.012 * f], [-back * 0.55, c * 0.6], [-back * 0.2, c], [e * 0.4, c * 0.92], [e * 0.85, c * 0.35], [e, -0.05 * f], [e * 0.9 + t * 0.4, -dn * 0.45], [t + r * 1.1, -dn + r * 1.6], [t + r, -dn + r * 0.8], [t + r * 0.6, -dn + r * 0.2], [t, -dn], [t - r * 0.7, -dn + r * 0.35], [t - r, -dn + r], [-0.02 * f, -dn * 0.4], [-back * 0.5, -0.09 * f]];
    return (v) => { const q = v * (p.length - 1), i = min(p.length - 2, floor(q)), k = q - i, a = p[i][0] + (p[i + 1][0] - p[i][0]) * k, b = p[i][1] + (p[i + 1][1] - p[i][1]) * k; return [x + ox * a, y + b, z + oz * a]; };
  };
  const m = K.skin(kind, 'lip', (u, v) => { let g = cache.get(u); if (!g) cache.set(u, (g = section(u))); return g(v); }, nu, 12, closed); return face(m, 3 * (nu + 1) + (nu >> 1), [0, 1, 0]);
}
export const lathe = (K, kind, l, n = 40, m) => { const b = new K.Board(); b.turned(l, n, m ? { at: m } : {}); return b.take(kind); };
export const tube = (K, kind, p, r, n = 14) => { const b = new K.Board(); b.hose(p, r, n, { steps: max(10, p.length * 3) }); return b.take(kind); };
export const box = (K, kind, x, y, z, w, h, d, o = {}) => { const b = new K.Board(); b.box(x, y, z, w, h, d, { bevel: 0.03, ...o }); return b.take(kind); };
export function bolts(K, list, r = 0.09) { // cheap: there are hundreds of them. 7 sides, and a cross of two flat strips
  const a = new K.Board(), h = r * 0.5, P = [], N = [], v = new T.Vector3(), up = new T.Vector3(); for (const m of list) { a.turned([[r * 1.25, 0], [r * 1.05, h * 0.4, 0.8], [r, h * 0.9, 1], [r * 0.7, h, 0.5], [0, h]], 8, { at: m }); up.set(0, 1, 0).transformDirection(m); for (const [w, d] of [[0.65, 0.13], [0.13, 0.65]]) for (const [x, z] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) { v.set(x * w * r, h + 0.004, z * d * r).applyMatrix4(m); P.push(v.x, v.y, v.z); N.push(up.x, up.y, up.z); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex([...Array(P.length / 3).keys()]); return [a.take('steel'), { kind: 'dark', name: 'crosses', geometry: g }]; }
export function drips(K, list, kind = 'slime') { const b = new K.Board(); for (const [x, y, z, l, r] of list) b.turned([[0, -l], [r * 0.55, -l + r * 0.25], [r, -l + r], [r * 0.85, -l + r * 1.9], [r * 0.34, -l + r * 4], [r * 0.24, -l * 0.45], [r * 0.5, -l * 0.14], [r * 1.7, -0.02], [r * 1.5, 0.05], [0, 0.06]].sort((p, q) => p[1] - q[1]), 9, { at: K.at(x, y, z) }); return b.take(kind); }
const clean = (g) => { const c = new T.BufferGeometry(), n = g.attributes.position.count; for (const a of ['position', 'normal']) c.setAttribute(a, g.attributes[a]); c.setAttribute('edge', g.attributes.edge ?? new T.Float32BufferAttribute(new Float32Array(n), 1)); c.setIndex(g.index ?? [...Array(n).keys()]); return c; };
export function many(ctx, id, parts, count) {
  const by = {}; for (const p of parts) (by[p.kind] ??= []).push(clean(p.geometry)); const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3();
  const list = Object.entries(by).map(([kind, l]) => { const m = new T.InstancedMesh(mergeGeometries(l), ctx.mats[kind], count); m.name = kind; m.frustumCulled = false; m.count = 0; m.castShadow = !['clear', 'lamp', 'slime', 'bubble'].includes(kind); if (kind === 'clear' || kind === 'bubble') m.renderOrder = 2; ctx.group(id).add(m); return m; });
  return { list, put(i, at) { for (const m of list) { m.setMatrixAt(i, at); m.instanceMatrix.needsUpdate = true; } }, set(i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) { M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)); for (const m of list) m.setMatrixAt(i, M); }, show(n) { for (const m of list) m.count = n; }, done() { for (const m of list) m.instanceMatrix.needsUpdate = true; } };
}
export function spray(ctx) {
  if (ctx.p56spray) return ctx.p56spray; const N = 240, a = Array.from({ length: N }, () => ({ t: 1, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1 })), g = new T.SphereGeometry(1, 10, 8), m = many(ctx, 'p56spray', [{ kind: 'slime', geometry: g }], N); let next = 0;
  const burst = (x, y, z, n, { vx = 0, vy = 0, vz = 0, spread = 2, size = 0.14, life = 0.9 } = {}) => { if (ctx.calm) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const o = a[(next = (next + 1) % N)], r = Math.random; Object.assign(o, { t: 0, life: life * (0.6 + 0.7 * r()), x, y, z, vx: vx + (r() - 0.5) * 2 * spread, vy: vy + (r() - 0.4) * 2 * spread, vz: vz + (r() - 0.5) * 2 * spread, s: size * (0.45 + 0.9 * r() * r()) }); } };
  burst.tick = (dt) => { let n = 0; for (const o of a) { if (o.t >= o.life) continue; o.t += dt; o.vy -= 17 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const k = o.s * min(1, (o.life - o.t) * 5), v = min(0.8, hypot(o.vx, o.vy, o.vz) * 0.06); m.set(n++, o.x, o.y, o.z, k * (1 - v * 0.35), k * (1 + v * (abs(o.vy) > 2 ? 0.7 : 0)), k * (1 - v * 0.35)); } m.show(n); if (n) m.done(); };
  return (ctx.p56spray = burst);
}
// Lamps that can be on or off: two meshes in one place.
export function lampOf(ctx, id, at, on, off) { const a = ctx.moving(id, on), b = ctx.moving(id, off); a.applyMatrix4?.(at); b.applyMatrix4?.(at); return (v) => { a.visible = v; b.visible = !v; }; }
void PI; void cos;
