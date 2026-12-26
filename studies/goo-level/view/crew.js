// The bullies of the simulation in the finished bodies. Bodies are expensive, so each kind has only as many as can stand near him at once.
// foe.body names somebody of the crew (studies/crew/cast/<name>); `stand` is who plays him until he is finished.
import * as SAW from '../../bullies-v2/saw/model.js'; import * as SAWS from '../../bullies-v2/saw/acting.js';
import * as BOMB from '../../bullies-v2/bomb/model.js'; import * as BOMBS from '../../bullies-v2/bomb/acting.js';
import * as WALKER from '../../bullies-v2/walker/model.js'; import * as WALKERS from '../../bullies-v2/walker/acting.js';
import * as cobra from 'cast:cobra'; import * as squeezer from 'cast:squeezer'; import * as guzzler from 'cast:guzzler'; import * as punchy from 'cast:punchy'; import * as slinger from 'cast:slinger'; import * as boxer from 'cast:boxer'; import * as siphon from 'cast:siphon';
import { dress } from '../../bullies-v2/rig.js';
const CREW = { cobra, squeezer, guzzler, punchy, slinger, boxer, siphon }, OLD = { saw: { ...SAW, ...SAWS }, bomb: { ...BOMB, ...BOMBS }, walker: { ...WALKER, ...WALKERS } };
export const bodyOf = (f) => { const c = f.body && CREW[f.body]; return c?.makeModel && c?.makeActing ? f.body : OLD[f.kind] ? f.kind : f.stand ?? 'saw'; };
export async function makeCrew(ctx, { size, anisotropy, pause }) {
  const { L, scene, renderer, camera, calm, still, fx } = ctx, pools = {}, count = {};
  // How many of one body stand within 45 m of each other, at most 3.
  for (const f of L.foes) { const b = bodyOf(f), n = L.foes.filter((o) => bodyOf(o) === b && Math.hypot(o.x - f.x, o.z - f.z) < 45).length; count[b] = Math.min(3, Math.max(count[b] ?? 0, n)); }
  for (const [name, n] of Object.entries(count)) { pools[name] = []; for (let i = 0; i < n; i++) {
    const src = OLD[name] ?? CREW[name], m = src.makeModel(), rig = dress(renderer, name, m.nodes, m.parts, { size: i ? size / 2 : size, anisotropy, rays: still ? 16 : 48, scars: m.marks ?? [] }), me = Object.assign({}, m, rig); me.live ??= {}; me.act = src.makeActing(me); fx.wire?.(me); rig.root.visible = false; scene.add(rig.root);
    pools[name].push({ me, state: { time: i * 3, phase: 'idle', p: 0, move: 0, flash: 0, mode: '', yaw: 0, enraged: false, locked: false, reduce: calm, extra: {} }, foe: null }); await pause(); } }
  const hush = (me) => { for (const k in me.live) { const l = me.live[k]; if (typeof l === 'number') me.live[k] = 0; else l?.fill?.(0); } };
  return { pools, bodyFor(f) { return pools[bodyOf(f)]?.find((b) => b.foe === f)?.me; }, tick(dt) {
    const h = L.s.hero, near = L.foes.filter((f) => !f.dead && Math.hypot(f.x - h.x, f.z - h.z) < 48).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z));
    for (const name in pools) { const list = near.filter((f) => bodyOf(f) === name).slice(0, pools[name].length);
      for (const b of pools[name]) if (b.foe && !list.includes(b.foe)) { b.foe = null; b.me.root.visible = false; hush(b.me); }
      for (const f of list) if (!pools[name].some((b) => b.foe === f)) { const b = pools[name].find((o) => !o.foe); if (b) { b.foe = f; b.me.damage?.clear?.(); } }
      for (const b of pools[name]) { const f = b.foe, r = b.me.root; if (!f) continue; r.visible = !f.unseen; r.position.set(f.x, f.y, f.z); r.rotation.set(0, f.yaw, 0); if (f.size) r.scale.setScalar(0.43 * f.size);
        Object.assign(b.state, { time: L.time + 3, phase: f.rig?.() ?? f.phase, p: f.p, move: f.move, flash: f.flash, mode: f.mode, yaw: f.yaw - L.camera.yaw, extra: f.extra, enraged: !!f.enraged, locked: f.p > 0.66 }); b.me.act.pose(b.state); if (dt) b.me.act.tick?.(dt, camera); if (b.me.paint?.shared.uFlash) b.me.paint.shared.uFlash.value = f.flash * (calm ? 0.02 : 0.1); } }
  } };
}
