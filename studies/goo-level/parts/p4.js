// 4. The slime lift. A soaked counterweight pulls him up, a wrung one lets him down. Then somebody throws sponges at him, and they are just the steps he needs.
import { Sponge } from '../sim/sponge.js';
export default function (k) {
  const { L } = k, LO = 43, HI = 55, X = 77;
  k.part('p4', 'The slime lift');
  k.deck([71, LO, -83.5], 8, 12, { depth: 8 }); k.check('The slime lift', [70.5, LO, -83.5], k.E, 4.5);
  k.zone([75, 46, -83], 9, { look: k.E, pitch: 0.3, dist: 15, lift: 1.5 });
  const lift = k.deck([X + 0.6, LO, -83.5], 4.4, 4.4, { skin: 'lift', move: true, depth: 0.6 });
  const C = k.sponge([X + 4.6, 53, -83.5], [1.25], { kind: 'post', dry: 1.1, full: 2.3, spring: 3 }), tap = k.tap([X + 4.6, 58.6, -83.5], C, { rate: 0.24 });
  const valve = k.thing({ view: 'valve', at: { x: X + 0.6, y: LO + 1.3, z: -87 }, turn: 0, target: k.target({ x: X + 0.6, y: LO + 0.5, z: -87, r: 0.7, h: 1.6, kind: 'valve', hit() { tap.open(9); valve.spun = 0; } }) });
  k.thing({ view: 'pulley', at: { x: X + 2.6, y: 60, z: -83.5 }, always: true, lift, weight: C, before(_, dt) {
    const on = L.s.hero.floor === lift, was = lift.top, to = LO + (HI - LO) * (C.w > 0.06 ? Math.min(1, C.w * 1.15) : 0), v = Math.max(-5, Math.min(3.4, (to - was) * 2.2)); C.leak = on || tap.on || L.s.hero.y > HI - 1 ? 0 : 0.12;
    lift.top += v * dt; C.y = 53 - 8 * ((lift.top - LO) / (HI - LO)); k.moved(lift, lift.x, was, lift.z, dt);
  } });
  k.wall([X + 0.6, LO - 6, -87.6], 6, 9, 0.6);
  // ---- up there: the throwing ground
  k.deck([X, HI, -90.6], 9, 8, { depth: 2 }); k.check('Thrown sponges', [X, HI, -91], k.N, 3.5);
  k.zone([X, HI, -100], 9, { look: k.N, pitch: 0.44, dist: 15 });
  const pool = k.pool({ x: X, z: -106, w: 20, d: 24, y: HI - 2, deep: 4, over: 40 }), spots = [[X, -97.6], [X + 1.8, -102], [X - 1.6, -106.4], [X + 1.4, -110.8], [X, -115]].map(([x, z], i) => ({ x, z, i }));
  k.deck([X, HI, -123.5], 10, 13, { depth: 4 });
  const foe = k.foe('saw', [X, HI, -121.5], { yaw: 0, sight: 7 });
  const blocks = spots.map((p) => { const s = k.sponge([p.x, HI - 2, p.z], [1.7, 1.7], { kind: 'float', pool, dry: 1.3, drink: 3.2, on: false }); p.sponge = s; s.life = 0; return s; });
  k.thing({ view: 'slinger', at: { x: X, y: HI, z: -118 }, range: 45, next: 1.2, shots: [], spots, tick(_, dt) {
    for (const p of spots) { const s = p.sponge; if (s.on && !this.over && (s.life -= dt) < 0) { s.w = Math.min(1, s.w + dt); s.hold = true; if (s.w >= 1) s.on = s.solid.on = false; } }
    for (const o of this.shots) { o.t += dt; if (o.t < o.time) continue; o.gone = true; const s = o.spot.sponge; Object.assign(s, { on: true, hold: false, w: 0, life: 11, bob: 0.4 }); s.solid.on = true; L.emit('plop', { x: s.x, y: pool.y, z: s.z }); const h = L.s.hero; if (Math.hypot(h.x - s.x, h.z - s.z) < 1.2 && h.y < pool.y + 2) k.hurt({ x: s.x, z: s.z - 1 }, { push: 6 }); }
    this.shots = this.shots.filter((o) => !o.gone); this.over ||= foe.dead;
    const h = L.s.hero; if (h.z > -88 || h.z < -118 || h.y < HI - 3) return; if ((this.next -= dt) > 0) return; this.next = 1.15;
    const free = spots.filter((p) => (!p.sponge.on || p.sponge.life < 2.5) && !this.shots.some((o) => o.spot === p)), ahead = free.filter((p) => p.z < h.z - 1).sort((a, b) => b.z - a.z)[0]; if (!ahead) return;
    this.shots.push({ spot: ahead, t: 0, time: 1.1, from: [X, HI + 2, -118], to: [ahead.x, pool.y, ahead.z] }); L.emit('sling', { x: X, y: HI + 2, z: -118 });
  } });
  k.route({ run: [77.6, -83.5] }, { punch: () => valve.target, until: () => tap.on }, { wait: () => lift.top > HI - 0.5 }, { jump: [X, -89.5] }, { run: [X, -93.6] }, ...spots.flatMap((p) => [{ wait: () => p.sponge.on && p.sponge.life > 1.5, max: 14 }, { jump: [p.x, p.z] }]), { jump: [X, -119] }, { fight: 9 });
}
void Sponge;
