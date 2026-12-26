// 4. The slime lift. Soak the hanging sponge and it pulls him up; wring it and he comes down again.
//   Secret half way: the two pass each other at the same height. Hit the sponge there and its slime lands on the little sponge that holds the
//   side door shut. The door stays open for a while: down, up again, and step off into the little room.
// Then somebody throws sponges at him, and they are just the steps he needs.
//   Round 1: two blocks to the iron island. Round 2: they last shorter, and every third one is meant for HIM: it lands where he stood when it
//   left. Move, or clap to catch it and throw it back. On the island a missed one bounces on to the right and floats there: secret ledge.
//   Hitting the thrower ends it, from near or far. He empties his whole basket in a huff, and those stay for good.
import { caughtBlow, clapping } from '../../../game/src/game/hero/blows.js'; import { pickUp } from '../../../game/src/game/hero/carry.js';
import { slinger } from '../sim/foes/slinger.js'; import { helper } from '../sim/foes/kit.js';
const { min, max, abs, hypot } = Math;
export default function (k) {
  const { L } = k, LO = 43, HI = 55, X = 77, h_ = () => L.s.hero;
  k.part('p4', 'The slime lift');
  k.pool({ x: 80, z: -82.5, w: 18, d: 16, y: 38.6, deep: 4, over: 14 });
  k.deck([71, LO, -83.5], 8, 12, { depth: 8 }); k.check('The slime lift', [70.5, LO, -83.5], k.E, 4.5);
  k.zone([75, 46, -83], 9, { look: k.E, pitch: 0.3, dist: 15, lift: 1.5 });
  const lift = k.deck([X + 0.6, LO, -83.5], 4.4, 4.4, { skin: 'lift', move: true, depth: 0.6 });
  const C = k.sponge([X + 4.9, 53, -83.5], [1.25], { kind: 'post', dry: 1.1, full: 2.3, spring: 3, cage: true }), tap = k.tap([X + 5.6, 58.6, -84.2], C, { rate: 0.24 });
  const valve = k.thing({ view: 'valve', at: { x: X + 0.6, y: LO + 1.3, z: -87 }, yaw: 0, v: 0, a: 0, tap, target: k.target({ x: X + 0.6, y: LO + 0.5, z: -87, r: 0.8, h: 1.6, kind: 'valve', hit() { tap.open(9); valve.v = 16; } }), tick(_, dt) { this.v *= Math.exp(-dt * 1.4); this.a += this.v * dt; } });
  // ---- the room half way, its door, and the little sponge that holds it
  const MID = 49, D = k.sponge([X + 4.3, 48.4, -79.4], [0.62], { kind: 'post', dry: 0.7, full: 1.3, spring: 2.6, leak: 0.035 }); C.aim = D;
  const shut = k.solid('hidden', [X + 0.6, MID + 3.1, -80.35], k.rect(4.4, 0.4), 3.1, { move: true, slick: true });
  const doorway = k.thing({ view: 'liftdoor', at: { x: X + 0.6, y: MID, z: -78.4 }, solid: shut, D, u: 0, before(_, dt) { const h = h_(), inside = abs(h.x - X - 0.6) < 2.4 && h.z > -80.8 && h.z < -76 && abs(h.y - MID) < 3, want = D.w > 0.12 || inside ? 1 : 0, was = shut.top; this.u += max(-dt / 0.9, min(dt / 0.6, want - this.u)); shut.top = MID + 3.1 + 3 * k.ease(this.u); k.moved(shut, shut.x, was, shut.z, dt); if (want && !this.said) L.emit('door', { x: X + 0.6, y: MID + 1.5, z: -80.3 }); this.said = !!want; } });
  k.deck([X + 0.6, MID, -78.3], 4.8, 3.6, { depth: 0.7, cut: 0.1 }); k.solid('hidden', [X + 0.6, MID + 3.7, -78.3], k.rect(5, 4), 0.5); k.solid('hidden', [X + 3.1, MID + 3.3, -78.3], k.rect(0.3, 3.6), 3.3, { slick: true }); k.solid('hidden', [X + 0.6, MID + 3.3, -76.4], k.rect(5, 0.3), 3.3, { slick: true });
  k.friend('lift-lodger', [X + 1.6, MID, -77.6], { yaw: Math.PI * 1.25 }); k.ring([X - 0.2, MID, -78.4], 0.9, 5);
  k.thing({ view: 'pulley', at: { x: X + 2.7, y: 60, z: -83.5 }, always: true, lift, weight: C, tap, before(_, dt) {
    const on = h_().floor === lift, was = lift.top, to = LO + (HI - LO) * (C.w > 0.06 ? min(1, C.w * 1.15) : 0), v = max(-5, min(3.4, (to - was) * 2.2)); C.leak = on || tap.on || h_().y > HI - 1 ? 0 : 0.12;
    lift.top += v * dt; C.y = 53 - 8 * ((lift.top - LO) / (HI - LO)); k.moved(lift, lift.x, was, lift.z, dt);
  } });
  k.solid('hidden', [X + 0.6, LO + 3, -87.6], k.rect(6, 0.6), 8, { slick: true });
  for (let i = 0; i < 4; i++) k.gem(X + 0.6, LO + 2.5 + i * 2.6, -83.5);

  // ---- up there: the throwing ground
  k.deck([X, HI, -90.6], 9, 8, { depth: 2 }); k.check('Thrown sponges', [X, HI, -91], k.N, 3.5);
  k.add(helper(k, 'punchy3', [73.9, HI, -88.2], { yaw: k.N + 0.6, job: 'wave', body: 'punchy', unseenFrom: 4 }));
  k.zone([X, HI, -90.8], 5.6, { look: k.N - 0.75, pitch: 0.44, dist: 13 });
  k.zone([X, HI, -108], 11.5, { look: k.N, pitch: 0.42, dist: 14.5 });
  const pool = k.pool({ x: 81, z: -106, w: 34, d: 24, y: HI - 2, deep: 4, over: 40 });
  k.deck([X, HI, -106.6], 5.4, 4, { depth: 1.6, cut: 1 });
  k.deck([X, HI, -123.5], 10, 13, { depth: 4 });
  const spot = (x, z, life, o = {}) => { const s = k.sponge([x, HI - 2, z], [1.7, 1.7], { kind: 'float', pool, dry: 1.3, drink: 3.2, on: false }); s.solid.on = false; s.life = 0; return { x, z, life, sponge: s, target: s.target, ...o }; };
  const spots = [spot(X - 0.6, -97.8, 11), spot(X + 1.6, -101.7, 11), spot(X + 2.6, -111, 7.5), spot(X - 1, -114.3, 7.5)], side = spot(84.9, -106.8, 13, { side: true }); spots.push(side);
  // The ledge out there. A sponge throws him back.
  k.deck([92.4, HI + 0.4, -107], 4.6, 4.6, { depth: 1 }); k.ring([92.8, HI + 0.4, -107.6], 1.3, 8); k.sponge([91, HI + 0.4, -105.8], [0.85], { kind: 'bale', dry: 0.8, spring: 5.2 });
  const foe = slinger(k, [X, HI, -121.5], { yaw: 0, id: 'slinger4', sight: 8, stays: true }), FROM = [X, HI + 2.4, -120.6];
  const S = k.thing({ view: 'slinger', at: { x: X, y: HI, z: -118 }, range: 45, foe, spots, next: 1.4, wait: 1.4, shots: [], n: 0, over: false, last: 0, busy: false,
    throwAt(o) { this.shots.push({ t: 0, from: FROM, ...o }); L.emit('sling', { x: FROM[0], y: FROM[1], z: FROM[2], mean: !!o.mean }); },
    land(o) {
      const h = h_(), [x, y, z] = o.to;
      if (o.spot) { const s = o.spot.sponge; Object.assign(s, { on: true, hold: false, w: 0, life: this.over ? Infinity : o.spot.life, drink: this.over ? 7 : 3.2, bob: 0.4 }); s.solid.on = true; s.solid.top = s.topNow(); L.emit('plop', { x: s.x, y: pool.y, z: s.z }); if (hypot(h.x - s.x, h.z - s.z) < 1.2 && h.y < pool.y + 1.2) k.hurt({ x: s.x, z: s.z - 1 }, { push: 6 }); return; }
      const on = hypot(h.x - x, h.z - z) < 1.45 && h.y < y + 2 && h.y > y - 1.5, b = { kind: 'cube', x, y: y + 1.6, z, sponge: true };
      if (on && clapping(h) && !h.carry) { caughtBlow(L.s, b, true); pickUp(L.s, { kind: 'cube', wide: 0.46, sponge: true }, b); return; }
      L.emit('squish', { x, y, z, power: 1.4, n: 0 }); if (on) return void k.hurt({ x, z: z - 0.6 }, { push: 7 });
      // It bounces on. From the island it lands in the slime to the right and floats.
      if (abs(x - X) < 3 && abs(z + 106.6) < 2.4) this.shots.push({ t: 0, time: 0.9, from: [x, y + 0.6, z], to: [side.x, pool.y, side.z], spot: side, hop: true });
    },
    // hero-v2 writes the place of what he carries into carry.foe; a block of sponge has none.
    before() { const c = h_().carry; if (c && !c.foe) c.foe = {}; for (const p of spots) p.sponge.target = c ? null : p.target; }, // and with a block in his hands he aims at the thrower, not at the rafts
    tick(_, dt) {
      const h = h_();
      for (const p of spots) { const s = p.sponge; if (s.on && s.life !== Infinity && (s.life -= dt) < 0) { s.hold = true; s.w = min(1, s.w + dt); if (s.w >= 1) s.on = s.solid.on = false; } }
      for (const o of this.shots) { o.t += dt; if (o.t >= o.time) { o.gone = true; this.land(o); } } if (this.shots.some((o) => o.gone)) this.shots = this.shots.filter((o) => !o.gone);
      if (!this.over && (foe.dead || foe.beaten || foe.over)) { this.over = true; this.shots = this.shots.filter((o) => !o.mean); spots.forEach((p, i) => L.later(0.25 + i * 0.3, () => { if (p.sponge.on) { p.sponge.life = Infinity; p.sponge.hold = false; p.sponge.drink = 7; } else this.shots.push({ t: 0, time: 1, spot: p, from: FROM, to: [p.x, pool.y, p.z] }); })); L.emit('basket', { x: FROM[0], y: FROM[1], z: FROM[2] }); }
      this.busy = !this.over && h.z < -87 && h.z > -116.6 && h.y > HI - 3 && h.x > 66 && abs(h.y - HI) < 12; if (!this.busy) { this.next = min(this.wait, max(this.next, 0.9)); return; } if ((this.next -= dt) > 0) return;
      const two = h.z < -103.5, want = spots.filter((p) => !p.side && (!p.sponge.on || p.sponge.life < 2.4) && !this.shots.some((o) => o.spot === p) && p.z < h.z - 0.8).sort((a, b) => b.z - a.z)[0]; this.n++;
      const mean = two ? this.n % 3 !== 1 || !want : !want && this.n % 2 === 0; this.next = this.wait = two ? 1.05 : 1.2; if (!mean && !want) return;
      if (mean) { if (h.state === 'air' && h.groundY < h.y - 5) return; const y = max(h.groundY ?? h.y, pool.y); this.throwAt({ mean: true, time: 1.35, to: [h.x, y, h.z] }); } else this.throwAt({ spot: want, time: 1.05, to: [want.x, pool.y, want.z] });
    },
    marks(m) { for (const o of this.shots) if (o.mean) m.disc(o.to[0], o.to[1], o.to[2], 1.45, { p: min(1, o.t / o.time), locked: o.t / o.time > 0.6 }); } });
  foe.duty = () => (S.busy ? { p: 1 - max(0, min(1, S.next / S.wait)) } : null); k.add(foe);
  // Whoever finds a hidden place hears it, once.
  { const left = new Map([['lift room', [X + 0.6, MID, -78.3]], ['throwing ledge', [92.4, HI + 0.4, -107]]]); k.thing({ at: { x: 85, z: -93 }, range: 40, tick() { const h = h_(); for (const [id, [x, y, z]] of left) if (hypot(h.x - x, h.z - z) < 2.4 && abs(h.y - y) < 1.2 && h.state !== 'air') { left.delete(id); L.emit('secret', { id, x, y, z }); } } }); }
  L.lift = { C, D, tap, lift, S, doorway };
  k.route({ run: [77.6, -83.5] }, { punch: () => valve.target, until: () => tap.on }, { wait: () => lift.top > HI - 0.5 }, { jump: [X, -89.5] }, { run: [X, -93.6] }, ...spots.slice(0, 2).flatMap((p) => step(p)), { jump: [X, -106] }, { run: [X + 0.4, -107.8] }, ...spots.slice(2, 4).flatMap((p) => step(p)), { jump: [X, -119] }, { fight: 9 });
  function step(p) { return [{ wait: () => p.sponge.on && p.sponge.life > 1.5, max: 14 }, { jump: [p.x, p.z] }]; }
}
