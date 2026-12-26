// The bullies of the simulation in the finished bodies. Bodies are expensive (each is baked once), so a kind has only as many as can stand near him at
// once, and whoever is nearest gets one. foe.body names somebody of the crew (studies/crew/cast/<name>); `stand` plays him until he is finished.
//   ?crew=guzzler,cobra   only these bodies are built, for quick pictures
//   foe.size           how big, 1 = as he stands in the crew's showroom      foe.flat, foe.unseen   somebody else draws him, or nobody
//   foe.ox, foe.oz     a clip that walks by itself: his boots belong at (x - ox, z - oz)
//   ctx.crew.bodyFor(foe) -> the rig, if he has one just now              ctx.crew.dent(foe, x, y, z, r)   a dent that stays with the foe, not with the body
//   ctx.crew.wake      add functions (foe, body) here that run after his pose: decor of his own
// What the simulation calls a phase and what a body calls a clip is not always the same: see CLIP. A weapon in several parts (TOOL) loses them one by one.
// Beyond NEAR metres he has a coarse skin: the same corners, dents and paint, a sixth of the triangles.
import * as T from 'three';
import * as saw from 'cast:saw'; import * as bomb from 'cast:bomb'; import * as walker from 'cast:walker'; import * as cobra from 'cast:cobra'; import * as squeezer from 'cast:squeezer'; import * as guzzler from 'cast:guzzler'; import * as punchy from 'cast:punchy'; import * as slinger from 'cast:slinger';
import { dress } from '../../bullies-v2/rig.js'; import { makeBurst } from '../../crew/kit/burst.js'; import { floorAt } from '../../../game/src/game/course/solids.js';
const { hypot, min, max, sin, cos, abs, PI } = Math, SCALE = 0.43, FAR = 46, NEAR = 20;
const CREW = { cobra, squeezer, guzzler, punchy, slinger, saw, bomb, walker }, can = (n) => !!(CREW[n]?.makeModel && CREW[n]?.makeActing);
const TOOL = { saw: { left: 'bladeL', right: 'bladeR' }, cobra: { left: 'fangL', right: 'fangR' } };
export const bodyOf = (f) => (f.body && can(f.body) ? f.body : can(f.kind) ? f.kind : f.stand ?? 'saw');
// (state, foe, act): changes phase, p and mode of a state into what the body has a clip for. `act(name)` plays one of his acts.
const cower = (s, f, act) => { act('surrender'); s.p = f.since < f.gawk + 1.4 ? 0.35 * max(0, min(1, (f.since - f.gawk) / 1.4)) : 0.35 + 0.55 * f.extra.peek; };
const CLIP = {
  guzzler(s, f) {
    if (f.phase === 'idle' && !f.awake) { s.phase = 'sleep'; return; } if (f.phase === 'dark') { s.phase = 'panic'; s.p = (f.age / 1.6) % 1; s.mode = ''; return; }
    if (f.phase === 'swell') { const end = f.time - 0.7; s.phase = f.age < end ? 'panic' : 'gasp'; s.p = f.age < end ? (f.age / 1.15) % 1 : (f.age - end) / 0.7; s.mode = ''; return; }
    const m = f.mode; if (m === 'suck') { if (f.phase === 'wind') s.p = 0.36 * f.p; else if (f.phase === 'strike') { s.phase = 'wind'; s.p = 0.39 + 0.53 * f.p; } s.mode = ''; }
    else if (m === 'burp') { if (f.phase === 'wind') s.p = 0.78 + 0.22 * f.p; s.mode = ''; } else if (m === 'flop') s.mode = 'bite'; else s.mode = ''; if (f.phase === 'ouch') { s.phase = 'laugh'; s.p = f.p; }
  },
  squeezer(s, f, act) { if ((f.phase === 'idle' && !f.awake) || f.phase === 'vain') act('pose'); if (f.phase === 'vain') s.p = f.p; if (f.mode === 'stamp') { s.mode = 'lob'; if (f.phase === 'strike') s.p = 0.1 + 0.2 * f.p; } else s.mode = ''; },
  cobra(s, f, act) { s.mode = ''; if (f.phase === 'act') act('disarmed'); },
  // He loses the left one first in his own clip. If it was the right one, he skips to the end.
  saw(s, f, act) { if (f.phase === 'boast') { if (f.first === 'left') { act('disarmed'); s.p = (2.3 + 1.7 * f.p) / 7.6; } else { s.phase = 'laugh'; } } else if (f.phase === 'act') { act('disarmed'); s.p = f.first === 'left' ? (4.1 + 3.5 * f.p) / 7.6 : min(2.2, f.p * f.gawk) / 7.6; } else s.mode = ''; },
  slinger(s, f) { if (f.mode === 'key') { s.phase = 'recover'; s.mode = 'stuck'; } },
};
// The far skin: corners that lie in one small box, on one joint, in one paint and look the same way become one. Same buffers, only another list.
const GRID = 0.2;
function coarse(g) {
  const p = g.attributes.position, q = g.attributes.normal, j = g.attributes.skinIndex, c = g.attributes.kind, I = g.index?.array; if (!I || I.length < 900) return null; const box = new Map(), to = new Int32Array(p.count), sg = (x) => (x > 0.45 ? 2 : x < -0.45 ? 0 : 1), out = [];
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) / GRID)},${Math.round(p.getY(i) / GRID)},${Math.round(p.getZ(i) / GRID)},${sg(q.getX(i)) * 9 + sg(q.getY(i)) * 3 + sg(q.getZ(i))},${j ? j.getX(i) : 0},${c ? c.getX(i) : 0}`; let b = box.get(k); if (b === undefined) box.set(k, (b = i)); to[i] = b; }
  for (let i = 0; i < I.length; i += 3) { const a = to[I[i]], b = to[I[i + 1]], d = to[I[i + 2]]; if (a !== b && b !== d && a !== d) out.push(a, b, d); }
  const o = new T.BufferGeometry(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setIndex(out); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; return o;
}
export async function makeCrew(ctx, { size, anisotropy, pause }) {
  const { L, scene, renderer, camera, calm, still, fx } = ctx, pools = {}, count = {}, under = {}, all = [], dents = new Map(), at = new T.Vector3(), v = new T.Vector3(), inv = new T.Matrix4();
  const everybody = L.foes;
  // How many of one body stand within 38 m of each other, at most 3. Who is big stands alone.
  for (const f of everybody) { const b = bodyOf(f), n = everybody.filter((o) => bodyOf(o) === b && hypot(o.x - f.x, o.z - f.z) < 38 && abs(o.y - f.y) < 16).length; count[b] = min(f.big ? 1 : 3, max(count[b] ?? 0, n)); }
  const only = new URLSearchParams(location.search).get('crew')?.split(',');
  for (const [name, n] of Object.entries(count)) { if (only && !only.includes(name)) continue; pools[name] = []; for (let i = 0; i < n; i++) {
    const src = CREW[name], m = src.makeModel(), rig = dress(renderer, name, m.nodes, m.parts, { size: i ? size / 2 : size, anisotropy, rays: still ? 16 : 40, scars: m.marks ?? [] }), me = Object.assign({}, m, rig); me.live ??= {}; me.act = src.makeActing(me); fx.wire?.(me); rig.root.visible = false; scene.add(rig.root);
    const b = { name, me, state: { time: i * 3, phase: 'idle', p: 0, move: 0, flash: 0, mode: '', yaw: 0, enraged: false, locked: false, reduce: calm, calm: false, extra: null }, extra: null, foe: null, broke: 0, lost: 0, none: true, skip: 0, skins: [], far: false, dt: 0, burst: null }; b.act = (what) => { b.state.phase = 'act'; b.extra.act = what; };
    try { b.burst = makeBurst(me, { into: scene, floor: (x, z) => floorAt(L.solids, x, z, b.level + 1.5, 0.05, 0, under)?.y ?? -Infinity, seed: 5 + i }); } catch { b.burst = null; }
    me.root.traverse((o) => { if (o.isMesh && o.visible && (o.isSkinnedMesh || me.meshes.includes(o))) { const far = coarse(o.geometry); if (far) b.skins.push({ o, near: o.geometry, far }); } });
    pools[name].push(b); all.push(b); await pause(); } }
  const hush = (me) => { for (const k in me.live) { const l = me.live[k]; if (typeof l === 'number') me.live[k] = 0; else l?.fill?.(0); } };
  // ---- dents. They belong to the foe; a body that is lent to somebody else puts on the other's.
  const lose = (b, part, o) => { const j = TOOL[b.name]?.[part]; if (j && b.burst && !b.me.joints[j].userData.off) { b.burst.toolOff(j, o); b.lost = 6; } }, restore = (b) => { b.burst.reset(); b.lost = 0; b.none = true; };
  const skin = (b, far) => { if (b.far === far) return; b.far = far; for (const s of b.skins) s.o.geometry = far ? s.far : s.near; };
  const wear = (b) => { b.none = !Object.keys(b.foe.extra.off ?? {}).length; for (const n in b.foe.extra.off ?? {}) lose(b, n, { power: 0, stay: 0.02 }); b.me.damage?.clear?.(); for (const d of dents.get(b.foe) ?? []) if (d.name === b.name) b.me.damage?.hit(d.toy, d, d); };
  const dent = (f, x, y, z, r = 0.24) => { const b = all.find((o) => o.foe === f && !o.broke); if (!b?.me.damage) return; let best = null, near = 9; at.set(x, y, z);
    for (const m of b.me.meshes) { const p = m.geometry.attributes.position, n = p.count, by = max(1, (n / 90) | 0); if (n < 60) continue; m.updateWorldMatrix(true, false); for (let i = 0; i < n; i += by) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); const d = v.distanceTo(at); if (d < near) { near = d; best = { m, i }; } } } if (!best) return;
    v.fromBufferAttribute(best.m.geometry.attributes.position, best.i); const d = { name: b.name, toy: best.m.userData.toy, x: v.x, y: v.y, z: v.z, r: r / SCALE * 0.5, dent: 1, scrape: 0.8, chip: 0.7 }, list = dents.get(f) ?? []; list.push(d); if (list.length > 14) list.shift(); dents.set(f, list); b.me.damage.hit(d.toy, d, d); };
  ctx.on?.('hit', (e) => e.foe && e.power > 0 && dent(e.foe, e.x, e.y, e.z, e.power > 1 ? 0.34 : 0.22)); ctx.on?.('disarmed', (e) => { dent(e.foe, e.x, e.y, e.z, 0.4); const b = all.find((o) => o.foe === e.foe && !o.broke); if (!b) return; b.none = false; if (!e.all || b.name === 'cobra') { skin(b, false); lose(b, e.part, { dir: [sin(e.yaw), 0, cos(e.yaw)], power: 0.8, stay: 6 }); } }); void inv;
  const free = (b) => { if (b.broke || !b.none) { b.broke = 0; if (b.burst) restore(b); } b.foe = null; b.me.root.visible = false; hush(b.me); };
  const seen = (f, h) => !f.dead && !f.flat && !f.unseen && hypot(f.x - h.x, f.z - h.z) < FAR && abs(f.y - h.y) < 26, near = [];
  const wake = []; return { pools, dent, wake, bodyFor(f) { return pools[bodyOf(f)]?.find((b) => b.foe === f && !b.broke)?.me; }, tick(dt) {
    const h = L.s.hero; near.length = 0; for (const f of L.foes) if (seen(f, h)) { f.away_ = hypot(f.x - h.x, f.z - h.z); near.push(f); } near.sort((a, b) => a.away_ - b.away_);
    for (const b of all) { const f = b.foe; if (!f) continue;
      // He flies apart into his own parts, and they stay for a moment.
      if (f.dead && !b.broke && b.burst && f.beaten && !f.away && !f.over && b.me.root.visible) { b.broke = 3; b.level = f.y; hush(b.me); skin(b, false); b.burst.burst({ dir: [f.vx || sin(f.yaw + PI), 0, f.vz || cos(f.yaw + PI)], power: f.big ? 1.35 : 1, stay: 1.5 }); }
      if (b.broke) { if (dt) b.burst.tick(dt); if ((b.broke -= dt) <= 0 || !f.dead) { free(b); } continue; }
      if (!near.includes(f)) free(b); }
    for (const name in pools) { const pool = pools[name]; let k = 0; for (const f of near) { if (bodyOf(f) !== name) continue; if (k++ >= pool.length) break; let has = false; for (const b of pool) if (b.foe === f) has = true; if (has) continue;
      let b = pool.find((o) => !o.foe); if (!b) { for (const o of pool) if (!o.broke && (!b || o.foe.away_ > b.foe.away_)) b = o; if (!b || b.foe.away_ < f.away_ + 2) continue; free(b); } b.foe = f; b.extra = b.state.extra = Object.create(f.extra); b.level = f.y; b.skip = 0; wear(b); } }
    for (const b of all) { const f = b.foe, r = b.me.root, s = b.state; if (!f || b.broke) continue; r.visible = true; r.position.set(f.x - (f.ox ?? 0), f.y, f.z - (f.oz ?? 0)); r.rotation.set(0, f.yaw, 0); const fat = 1 + 0.22 * (f.extra.full ?? 0), k = SCALE * (f.size ?? 1); r.scale.set(k * fat, k * (1 + 0.1 * (f.extra.full ?? 0)), k * fat);
      if (!b.none && f.extra.off && !Object.keys(f.extra.off).length) restore(b); if (dt && b.lost > 0) { b.burst.tick(dt); b.lost -= dt; } if (!b.lost || b.lost <= 0) skin(b, f.away_ > (b.far ? NEAR - 2 : NEAR) * (f.size ?? 1));
      b.dt += dt; if (dt && f.away_ > 24 && (b.skip ^= 1)) continue; // far away every second picture is enough
      s.time = L.time + 3; s.phase = f.rig?.() ?? f.phase; s.p = f.p; s.move = f.move; s.flash = f.flash; s.mode = f.mode; s.yaw = f.yaw - L.camera.yaw; s.enraged = !!f.enraged; s.locked = f.p > 0.66; s.calm = f.phase === 'idle' && !f.awake; b.extra.act = f.extra.act;
      if (f.phase === 'surrender') cower(s, f, b.act); else { if (f.phase === 'act') s.p = f.p; if (!f.helps) CLIP[b.name]?.(s, f, b.act); }
      b.me.act.pose(s); if (dt) b.me.act.tick?.(b.dt, camera); b.dt = 0; if (f.extra.wave === false && b.me.wave) b.me.wave.visible = false; /* the level draws his spray */ for (const w of wake) w(f, b); if (b.me.paint?.shared.uFlash) b.me.paint.shared.uFlash.value = f.flash * (calm ? 0.02 : 0.1); }
  } };
}
