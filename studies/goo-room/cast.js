// The finished hero and the three bullies in either room, standing as in its picture (CAST in layout.js). Owner: the director.
// Shown by `tool.mjs build|sheet cast`. They are the game's own figures; only their size is the picture's.
import { build as buildHero } from '../hero-v2/hero.js';
import { makeActing as heroActing } from '../hero-v2/acting.js';
import { dress } from '../bullies-v2/rig.js';
import * as SAW from '../bullies-v2/saw/model.js';
import * as SAWS from '../bullies-v2/saw/acting.js';
import * as BOMB from '../bullies-v2/bomb/model.js';
import * as BOMBS from '../bullies-v2/bomb/acting.js';
import * as WALKER from '../bullies-v2/walker/model.js';
import * as WALKERS from '../bullies-v2/walker/acting.js';
import { CAST } from 'goo:layout';
const KIND = { saw: [SAW, SAWS], bomb: [BOMB, BOMBS], walker: [WALKER, WALKERS] };
export function cast({ T, scene, renderer, camera, still }) {
  const size = still ? 1024 : 2048, ticks = [], rays = still ? 24 : 64;
  for (const [kind, [model, acting]] of Object.entries(KIND)) {
    const m = model.makeModel(), rig = dress(renderer, kind, m.nodes, m.parts, { size, rays, scars: m.marks ?? [] }), me = Object.assign({}, m, rig), c = CAST[kind], out = new T.Group();
    me.live ??= {}; me.act = acting.makeActing(me); out.position.set(...c.at); out.scale.setScalar(c.size); out.rotation.set(...(c.lean ?? [0, 0, 0])); out.add(rig.root); scene.add(out);
    // A picture may want the wind-up key where the camera sees it: on: joint, at: place on the standing figure, out: which way it points round y.
    if (c.key) { const J = rig.joints, k = J.key; J[c.key.on].add(k); rig.root.updateMatrixWorld(true); k.position.copy(J[c.key.on].worldToLocal(rig.root.localToWorld(new T.Vector3(...c.key.at)))); k.rotation.y = c.key.out; k.scale.setScalar(c.key.size ?? 1); }
    const state = { time: c.time ?? 3, phase: 'idle', p: 0, move: 0, flash: 0, mode: '', yaw: 0, enraged: false, locked: false, reduce: false, extra: { calm: true }, ...c.state };
    ticks.push((t, dt) => { rig.root.rotation.set(0, c.turn, 0); state.time = (c.time ?? 3) + t; me.act.pose(state); if (dt) me.act.tick?.(dt, camera); });
  }
  const hero = buildHero(renderer, { size, rays }), acts = heroActing(hero.rig), c = CAST.hero, out = new T.Group(), root = hero.rig.nodes.root;
  out.position.set(...c.at); out.scale.setScalar(c.size); out.add(root); scene.add(out); acts.still(c.still); hero.fine(2);
  const H = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, turn: c.turn, act: 'ground', groundY: 0, fists: [{ phase: '', away: false }, { phase: '', away: false }], t: 0, kick: 0 };
  ticks.push((t, dt) => { H.t = t; acts.tick(H, dt); acts.pose(H); acts.eye = 0; hero.tick(dt, camera); });
  let last = 0; return (t) => { const dt = Math.min(0.05, Math.max(0, t - last)); last = t; for (const f of ticks) f(t, dt); };
}
