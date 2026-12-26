// Where they fight: a round floor of thick boards, a low wall of building blocks, a few crates, toys far behind. The light of the gray studio, warmer.
//   const F = makeFloor({ scene, room, low, calm });  F.tick(dt, A)   F.break(x, z, yaw)   F.reset()
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials } from '../../materials/index.js';
const { sin, cos, max, min, abs, sqrt, PI, exp } = Math, random = ((a) => () => ((a = (a * 16807) % 2147483647) / 2147483647))(77);
// The materials want to know how near a bevel is.
const edged = (g) => { const n = g.attributes.normal, e = new Float32Array(n.count); for (let i = 0; i < n.count; i++) e[i] = min(1, (1 - max(abs(n.getX(i)), abs(n.getY(i)), abs(n.getZ(i)))) * 3.4); g.setAttribute('edge', new T.BufferAttribute(e, 1)); g.deleteAttribute('uv'); return g; };
const box = (w, h, d, r = 0.05, s = 2) => edged(new RoundedBoxGeometry(w, h, d, s, min(r, w / 2.1, h / 2.1, d / 2.1))), round = (g) => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); g.setAttribute('edge', new T.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); g.deleteAttribute('uv'); return g; };
const put = (g, x, y, z, yaw = 0) => g.rotateY(yaw).translate(x, y, z);
export function makeFloor({ scene, room, low, calm, ROOM }) {
  const root = new T.Group(), mats = materials(['plank', 'rose', 'gold', 'leaf', 'cream'], { low }); scene.add(root);
  const add = (list, mat, cast = true) => { const m = new T.Mesh(mergeGeometries(list), mats[mat]); m.castShadow = cast; m.receiveShadow = true; root.add(m); return m; };
  // Boards from wall to wall, sawn at different places.
  const boards = [], wide = 1.18, R = ROOM + 0.55; for (let i = -10; i <= 10; i++) { const x = i * wide, l = sqrt(max(0, R * R - x * x)); if (l < 0.6) continue; let z = -l; while (z < l - 0.01) { let d = 3.4 + random() * 4.6; if (l - z - d < 1.8) d = l - z; boards.push(put(box(wide - 0.025, 0.3, d - 0.025, 0.035, 1), x, -0.15 - random() * 0.004, z + d / 2)); z += d; } } add(boards, 'plank', false);
  // The wall: long blocks, now and then one with a knob, so that nobody takes it for a fence.
  const wall = { rose: [], gold: [], leaf: [], cream: [] }, kinds = ['rose', 'cream', 'gold', 'cream', 'leaf', 'cream'], N = 36, r = ROOM + 0.42; for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * 2 * PI, k = kinds[i % 6], h = k === 'cream' ? 0.62 : 0.78; wall[k].push(put(box((2 * PI * r) / N - 0.05, h, 0.72, 0.09), sin(a) * r, h / 2, cos(a) * r, a)); if (k !== 'cream') for (const s of [-0.42, 0.42]) wall[k].push(put(round(new T.CylinderGeometry(0.2, 0.22, 0.13, 20)), sin(a) * r + cos(a) * s, h + 0.05, cos(a) * r - sin(a) * s)); }
  // Behind it, standing about: blocks and an arch as big as houses.
  const far = [[-15, -11, 0.4, 'rose', 3.4], [-11, -17, -0.3, 'cream', 4.6], [9.5, -18, 0.2, 'leaf', 3.6], [16, -11, -0.5, 'gold', 4.2], [19, 3, 0.2, 'cream', 3.2], [-19, 1, 0.6, 'gold', 3.0], [-15, 13, 0.1, 'leaf', 3.2], [14, 14, 0.7, 'rose', 3.0]]; for (const [x, z, yaw, k, s] of far) { wall[k].push(put(box(s, s, s, 0.22), x, s / 2 - 0.3, z, yaw)); if (s > 3.3) wall[kinds[(kinds.indexOf(k) + 2) % 6]].push(put(box(s * 0.72, s * 0.72, s * 0.72, 0.18), x + 0.2, s * 1.36 - 0.3, z, yaw + 0.5)); }
  { const g = round(new T.TorusGeometry(2.3, 0.75, 16, 32, PI)); wall.rose.push(put(g, 0, 2.2, -18.5)); for (const s of [-2.3, 2.3]) wall.rose.push(put(box(1.5, 2.6, 1.5, 0.14), s, 0.95, -18.5)); } for (const k in wall) add(wall[k], k);
  // The table all of this stands on. It ends in the air.
  room.floor.visible = false; const under = new T.Mesh(new T.CircleGeometry(70, 64).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: '#a4876c', roughness: 0.85, envMapIntensity: 0.6 })); under.position.y = -0.3; under.receiveShadow = true; root.add(under);
  scene.background = new T.Color('#b39a82'); scene.fog = new T.Fog('#b39a82', 26, 62); room.key.color.set('#ffe6c6'); room.key.intensity = 2.1; room.rim.color.set('#ffd9b0'); room.rim.intensity = 0.9; scene.environmentIntensity = 0.62;
  // Crates: boards in a frame. One set for all of them, one for the splinters.
  const S = 0.92, b = 0.13, slats = [], frame = []; for (let i = 0; i < 4; i++) { const o = (i - 1.5) * 0.2; for (const s of [-1, 1]) { slats.push(box(0.185, S - 0.1, 0.05, 0.015, 1).translate(o, 0, s * (S / 2 - 0.05)), box(0.05, S - 0.1, 0.185, 0.015, 1).translate(s * (S / 2 - 0.05), 0, o), box(0.185, 0.05, S - 0.1, 0.015, 1).translate(o, s * (S / 2 - 0.05), 0)); } } for (const u of [-1, 1]) for (const v of [-1, 1]) { const p = (u * (S - b)) / 2, q = (v * (S - b)) / 2; frame.push(box(b, S, b, 0.03).translate(p, 0, q), box(S, b, b, 0.03).translate(0, p, q), box(b, b, S, 0.03).translate(p, q, 0)); }
  const COUNT = 8, crate = [[slats, 'plank'], [frame, 'gold']].map(([l, k]) => { const m = new T.InstancedMesh(mergeGeometries(l), mats[k], COUNT); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); return m; });
  const BITS = 72, chips = new T.InstancedMesh(box(0.17, 0.05, 0.52, 0.015, 1), mats.plank, BITS), bits = []; chips.castShadow = true; chips.frustumCulled = false; root.add(chips); let next = 0; for (let i = 0; i < BITS; i++) bits.push({ on: false, p: new T.Vector3(), v: new T.Vector3(), q: new T.Quaternion(), w: new T.Vector3(), t: 0 });
  const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), one = new T.Vector3(1, 1, 1), size = new T.Vector3(), none = new T.Matrix4().makeScale(0, 0, 0), up = new T.Vector3(0, 1, 0), dq = new T.Quaternion();
  return { root, mats,
    break(x, y, z, yaw = 0) { for (let i = 0; i < 12; i++) { const o = bits[next++ % BITS], a = random() * 2 * PI, k = 1.2 + random() * 2.6; o.on = true; o.t = 2.2 + random() * 0.8; o.p.set(x + sin(a) * 0.25, y + random() * 0.6, z + cos(a) * 0.25); o.v.set(sin(a) * k + sin(yaw) * 2.6, 2.5 + random() * 3.4, cos(a) * k + cos(yaw) * 2.6); o.q.setFromEuler(new T.Euler(random() * 6, random() * 6, 0)); o.w.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(calm ? 6 : 22); } },
    reset() { for (const o of bits) o.on = false; },
    tick(dt, A) {
      let n = 0; const show = (x, y, z, yaw, tilt = 0) => { if (n >= COUNT) return; M.compose(P.set(x, y, z), Q.setFromEuler(new T.Euler(tilt, yaw, 0)), one); for (const m of crate) m.setMatrixAt(n, M); n++; };
      for (const c of A.crates) if (!c.gone) show(c.x, 0.46, c.z, c.yaw); const h = A.stage.hero, c = h.carry; if (c?.kind === 'cube') show(c.x ?? h.x, (c.y ?? h.y + 2.1), c.z ?? h.z, A.me.turn); for (const s of A.shots) if (s.kind === 'cube') show(s.x, s.y, s.z, s.age * 3, s.age * 9);
      for (let i = n; i < COUNT; i++) for (const m of crate) m.setMatrixAt(i, none); for (const m of crate) m.instanceMatrix.needsUpdate = true;
      bits.forEach((o, i) => { if (!o.on) { chips.setMatrixAt(i, none); return; } o.t -= dt; if (o.t <= 0) o.on = false; o.v.y -= 20 * dt; o.p.addScaledVector(o.v, dt); if (o.p.y < 0.04) { o.p.y = 0.04; o.v.y *= -0.35; if (o.v.y < 0.6) { o.v.y = 0; o.q.setFromAxisAngle(up, i); o.w.set(0, 0, 0); } const k = exp(-9 * dt); o.v.x *= k; o.v.z *= k; o.w.multiplyScalar(0.7); } const w = o.w.length(); if (w > 0.1) o.q.premultiply(dq.setFromAxisAngle(P.copy(o.w).divideScalar(w), w * dt)); chips.setMatrixAt(i, M.compose(o.p, o.q, size.setScalar(min(1, o.t * 3)))); }); chips.instanceMatrix.needsUpdate = true;
    } };
}
