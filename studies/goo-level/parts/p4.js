// 4. The slime lift. Soak the hanging sponge and it pulls him up; wring it and he comes down again. The main way needs both:
//   up      slap the valve, the sponge drinks, the lift rises, and half way it bumps against a grate. The fat sponge now hangs right beside him.
//   down    punch it: the lift sinks, but the squirt fills the little sponge below, and its weight pulls the grate open. For good.
//   up      slap the valve again and ride through to the top.
// Secret: the little sponge also holds a side door open for as long as it is wet. On the second ride one passes the open room: step off.
// Then somebody throws sponges at him, and they are just the steps he needs.
//   Round 1: two blocks to the iron island. Round 2: they last shorter, and every third one is meant for HIM: it lands where he stood when it
//   left. Move, or clap to catch it and throw it back. On the island a missed one bounces on to the right and floats there: secret ledge.
//   Hitting the thrower ends it, from near or far. He empties his whole basket in a huff, and those stay for good.
// The topper: his spare spoon at the back of the deck comes alive when he is beaten. Stand in the bowl, and it throws him in a high arc of beads
//   over the breathing room to its door. Whoever does not dare walks: the decks touch.
import { caughtBlow, clapping } from '../../../game/src/game/hero/blows.js'; import { pickUp } from '../../../game/src/game/hero/carry.js';
import { slinger } from '../sim/foes/slinger.js'; import { helper } from '../sim/foes/kit.js';
const { min, max, abs, hypot, sqrt, exp } = Math;
export default function (k) {
  const { L } = k, LO = 43, HI = 55, HALF = 49, X = 77, h_ = () => L.s.hero;
  k.part('p4', 'The slime lift');
  k.pool({ x: 80, z: -82.5, w: 18, d: 16, y: 38.6, deep: 4, over: 14 });
  k.deck([71, LO, -83.5], 8, 12, { depth: 8 }); k.check('The slime lift', [70.5, LO, -83.5], k.E, 4.5);
  k.zone([75, 46, -83], 9, { look: k.E, pitch: 0.3, dist: 15, lift: 1.5 });
  const lift = k.deck([X + 0.6, LO, -83.5], 4.4, 4.4, { skin: 'lift', move: true, depth: 0.6 });
  const C = k.sponge([X + 4.9, 53, -83.5], [1.25], { kind: 'post', dry: 1.1, full: 2.3, spring: 3, cage: true }), tap = k.tap([X + 5.6, 58.6, -84.2], C, { rate: 0.24 });
  const valve = k.thing({ view: 'valve', at: { x: X + 0.6, y: LO + 1.3, z: -87 }, yaw: 0, v: 0, a: 0, tap, target: k.target({ x: X + 0.6, y: LO + 0.5, z: -87, r: 0.8, h: 1.6, kind: 'valve', hit() { tap.open(9); valve.v = 16; } }), tick(_, dt) { this.v *= exp(-dt * 1.4); this.a += this.v * dt; } });
  // ---- the room half way, its door, and the little sponge that holds it
  const MID = HALF, D = k.sponge([X + 4.3, 48.4, -79.4], [0.62], { kind: 'post', dry: 0.7, full: 1.3, spring: 2.6, leak: 0.03 }); C.aim = D;
  const shut = k.solid('hidden', [X + 0.6, MID + 3.1, -80.35], k.rect(4.4, 0.4), 3.1, { move: true, slick: true });
  const doorway = k.thing({ view: 'liftdoor', at: { x: X + 0.6, y: MID, z: -78.4 }, solid: shut, D, u: 0, before(_, dt) { const h = h_(), inside = abs(h.x - X - 0.6) < 2.4 && h.z > -80.8 && h.z < -76 && abs(h.y - MID) < 3, want = D.w > 0.12 || inside ? 1 : 0, was = shut.top; this.u += max(-dt / 0.9, min(dt / 0.6, want - this.u)); shut.top = MID + 3.1 + 3 * k.ease(this.u); k.moved(shut, shut.x, was, shut.z, dt); if (want && !this.said) L.emit('door', { x: X + 0.6, y: MID + 1.5, z: -80.3 }); this.said = !!want; } });
  k.deck([X + 0.6, MID, -78.3], 4.8, 3.6, { depth: 0.7, cut: 0.1 }); k.solid('hidden', [X + 0.6, MID + 3.7, -78.3], k.rect(5, 4), 0.5); k.solid('hidden', [X + 3.1, MID + 3.3, -78.3], k.rect(0.3, 3.6), 3.3, { slick: true }); k.solid('hidden', [X + 0.6, MID + 3.3, -76.4], k.rect(5, 0.3), 3.3, { slick: true });
  k.friend('lift-lodger', [X + 1.6, MID, -77.6], { yaw: Math.PI * 1.25 }); k.ring([X - 0.2, MID, -78.4], 0.9, 5);
  k.thing({ view: 'pulley', at: { x: X + 2.7, y: 60, z: -83.5 }, always: true, lift, weight: C, tap, before(_, dt) {
    const on = h_().floor === lift, was = lift.top, full = LO + (HI - LO) * (C.w > 0.06 ? min(1, C.w * 1.15) : 0), to = grate.open ? full : min(HALF, full), v = max(-5, min(3.4, (to - was) * 2.2));
    C.leak = on || tap.on || h_().y > HI - 1 ? 0 : 0.12; lift.top += v * dt;
    // It pulls at the grate: a knock every two seconds, until somebody understands. The valve shuts as soon as the sponge is full.
    grate.stuck = !grate.open && full > HALF + 1 && lift.top > HALF - 0.25; if (grate.stuck) { if (C.w > 0.97) tap.on = false; if ((grate.next -= dt) < 0) { grate.next = 2; grate.knock = 1; L.emit('sag', { x: X + 0.6, y: HALF + 4, z: -83.5 }); } } else grate.next = 0.05;
    C.y = 53 - 8 * ((lift.top - LO) / (HI - LO)); k.moved(lift, lift.x, was, lift.z, dt);
  } });
  // Wrung out it always goes down, also under a running tap.
  C.onWring = () => { if (!grate.open) tap.on = false; };
  const grate = k.thing({ view: 'liftgrate', at: { x: X + 0.6, y: HALF + 4.05, z: -83.5 }, always: true, D, C, open: false, u: 0, stuck: false, knock: 0, next: 0, before(_, dt) { this.knock *= exp(-dt * 5); if (!this.open && D.w > 0.3) { this.open = true; L.emit('grate', { x: X + 0.6, y: HALF + 4, z: -83.5 }); } this.u += ((this.open ? 1 : 0) - this.u) * min(1, dt * 5); } });
  k.zone([X + 0.6, HALF, -83.5], 8, { look: k.E + 0.12, pitch: 0.16, dist: 12.5, lift: 1.4 });
  k.solid('hidden', [X + 0.6, LO + 3, -87.6], k.rect(6, 0.6), 8, { slick: true });
  for (let i = 0; i < 4; i++) k.gem(X + 0.6, LO + 2.5 + i * 2.6, -83.5);

  // ---- up there: the throwing ground
  k.deck([X, HI, -90.1], 9, 7, { depth: 2 }); k.check('Thrown sponges', [X, HI, -91], k.N, 3.5);
  k.add(helper(k, 'punchy3', [73.9, HI, -88.2], { yaw: k.N + 0.6, job: 'wave', body: 'punchy', unseenFrom: 4 }));
  k.zone([X, HI, -90.8], 5.6, { look: k.N - 0.04, pitch: 0.34, dist: 7.9, lift: 1.5 });
  k.zone([X, HI, -108], 11.5, { look: k.N, pitch: 0.36, dist: 15, lift: 1.3 });
  const pool = k.pool({ x: 81, z: -106, w: 34, d: 24, y: HI - 2, deep: 4, over: 40 });
  const isle = k.deck([X, HI, -107.7], 5.4, 2.8, { depth: 1.6, cut: 0.7 }); // both gaps are 12.7 m: nobody gets over them without his sponges
  const his = k.deck([X, HI, -125.9], 10, 8.2, { depth: 4 }); // from the island even the hand-up falls short of it: only his sponges lead there
  const spot = (x, z, life, o = {}) => { const s = k.sponge([x, HI - 2, z], [1.7, 1.7], { kind: 'float', pool, dry: 1.3, drink: 3.2, on: false }); s.solid.on = false; s.life = 0; return { x, z, life, sponge: s, target: s.target, ...o }; };
  const spots = [spot(X - 0.6, -97.6, 11), spot(X + 1.6, -101.9, 11), spot(X + 2.2, -112.2, 7), spot(X - 1.4, -116.9, 7)], side = spot(84.9, -106.8, 13, { side: true }); spots.push(side);
  // The ledge out there. A sponge throws him back.
  k.deck([92.4, HI + 0.4, -107], 4.6, 4.6, { depth: 1 }); k.ring([92.8, HI + 0.4, -107.6], 1.3, 8); k.sponge([91, HI + 0.4, -105.8], [0.85], { kind: 'bale', dry: 0.8, spring: 5.2 });
  const foe = slinger(k, [X, HI, -124.4], { yaw: 0, id: 'slinger4', sight: 8, stays: true }), FROM = [X, HI + 3.6, -123.4];
  const S = k.thing({ view: 'slinger', at: { x: X, y: HI, z: -119 }, range: 45, foe, spots, next: 1.4, wait: 1.4, shots: [], n: 0, over: false, last: 0, busy: false,
    throwAt(o) { this.shots.push({ t: 0, from: FROM, ...o }); L.emit('sling', { x: FROM[0], y: FROM[1], z: FROM[2], mean: !!o.mean }); },
    land(o) {
      const h = h_(), [x, y, z] = o.to;
      if (o.spot) { const s = o.spot.sponge; Object.assign(s, { on: true, hold: false, w: 0, life: this.over ? Infinity : o.spot.life, drink: this.over ? 7 : 3.2, bob: 0.4 }); s.solid.on = true; s.solid.top = s.topNow(); L.emit('plop', { x: s.x, y: pool.y, z: s.z }); if (hypot(h.x - s.x, h.z - s.z) < 1.2 && h.y < pool.y + 1.2) k.hurt({ x: s.x, z: s.z - 1 }, { push: 6 }); return; }
      const on = hypot(h.x - x, h.z - z) < 1.45 && h.y < y + 2 && h.y > y - 1.5, b = { kind: 'cube', x, y: y + 1.6, z, sponge: true };
      if (on && clapping(h) && !h.carry) { caughtBlow(L.s, b, true); pickUp(L.s, { kind: 'cube', wide: 0.46, sponge: true }, b); return; }
      L.emit('squish', { x, y, z, power: 1.4, n: 0 }); if (on) return void k.hurt({ x, z: z - 0.6 }, { push: 7 });
      // It bounces on. From the island it lands in the slime to the right and floats.
      if (abs(x - X) < 3 && abs(z + 107.7) < 1.8) this.shots.push({ t: 0, time: 0.9, from: [x, y + 0.6, z], to: [side.x, pool.y, side.z], spot: side, hop: true });
    },
    // hero-v2 writes the place of what he carries into carry.foe; a block of sponge has none.
    before() { const c = h_().carry; if (c && !c.foe) c.foe = {}; for (const p of spots) p.sponge.target = c ? null : p.target; }, // and with a block in his hands he aims at the thrower, not at the rafts
    tick(_, dt) {
      const h = h_();
      for (const p of spots) { const s = p.sponge; if (s.on && s.life !== Infinity && (s.life -= dt) < 0) { s.hold = true; s.w = min(1, s.w + dt); if (s.w >= 1) s.on = s.solid.on = false; } }
      for (const o of this.shots) { o.t += dt; if (o.t >= o.time) { o.gone = true; this.land(o); } } if (this.shots.some((o) => o.gone)) this.shots = this.shots.filter((o) => !o.gone);
      if (!this.over && (foe.dead || foe.beaten || foe.over)) { this.over = true; this.shots = this.shots.filter((o) => !o.mean); spots.forEach((p, i) => L.later(0.25 + i * 0.3, () => { if (p.sponge.on) { p.sponge.life = Infinity; p.sponge.hold = false; p.sponge.drink = 7; } else this.shots.push({ t: 0, time: 1, spot: p, from: FROM, to: [p.x, pool.y, p.z] }); })); L.emit('basket', { x: FROM[0], y: FROM[1], z: FROM[2] }); }
      for (const d of [isle, his]) if (d.stood ||= this.over || (h.state === 'ground' && h.floor === d)) d.slick = false; else d.slick = true; // smooth until he has stood on it; after that he may catch its edge
      this.busy = !this.over && h.z < -87 && h.z > -120.6 && h.y > HI - 3 && h.x > 66 && abs(h.y - HI) < 12; if (!this.busy) { this.next = min(this.wait, max(this.next, 0.9)); return; } if ((this.next -= dt) > 0) return;
      const two = h.z < -104.5, want = spots.filter((p) => !p.side && (!p.sponge.on || p.sponge.life < 2.4) && !this.shots.some((o) => o.spot === p) && p.z < h.z - 0.8).sort((a, b) => b.z - a.z)[0]; this.n++;
      const mean = two ? this.n % 3 !== 1 || !want : !want && this.n % 2 === 0; this.next = this.wait = two ? 1.05 : 1.2; if (!mean && !want) return;
      if (mean) { if (h.state === 'air' && h.groundY < h.y - 5) return; const y = max(h.groundY ?? h.y, pool.y); this.throwAt({ mean: true, time: 1.35, to: [h.x, y, h.z] }); } else this.throwAt({ spot: want, time: 1.05, to: [want.x, pool.y, want.z] });
    },
    marks(m) { for (const o of this.shots) if (o.mean) m.disc(o.to[0], o.to[1], o.to[2], 1.45, { p: min(1, o.t / o.time), locked: o.t / o.time > 0.6 }); } });
  foe.duty = () => (S.busy ? { p: 1 - max(0, min(1, S.next / S.wait)) } : h_().x < 72.3 && h_().z < -122 ? { p: 0.13 } : null); { let peace = 0; const tick = foe.tick; L.on('respawn', () => (peace = 3)); foe.tick = function (st, dt) { if (peace > 0 && !this.over && !this.dead) { peace -= dt; if (!S.busy && (this.phase === 'wind' || this.phase === 'strike')) this.go('idle', 1); if (this.phase === 'idle') this.t = 0; } return tick.call(this, st, dt); }; } // three seconds of peace after a fall
  k.add(foe); // who is through to the breathing room is no longer his business
  // ---- the topper: his spare spoon. It needs somebody sitting in it, so it is his turn now.
  const seat = k.round([77.4, HI + 0.34, -128.2], 1.15, { skin: 'hidden', move: true, depth: 0.3 }), GOAL = [65.2, HI, -126.4], cam = k.zone([0, -999, 0], -999, { look: k.N + 0.5, pitch: 0.5, dist: 17 });
  const fallen = (v, d) => { const t = max(0, (23 - v) / 39), e = v * t + 19.5 * t * t; return d <= e ? (sqrt(v * v + 78 * max(0, d)) - v) / 39 : t + (d - e) / 23; }, left = (vy, y) => (vy > 0 ? vy / 27 + fallen(0, y + (vy * vy) / 54 - HI) : fallen(-vy, y - HI));
  const spoon = k.thing({ view: 'spoon', at: { x: seat.x, y: HI, z: seat.z }, seat, to: GOAL, live: false, load: 0, shot: 9, fly: false, tick(_, dt) {
    const h = h_(), on = h.floor === seat && h.state === 'ground', was = seat.top; this.shot += dt; if (S.over && !this.live) { this.live = true; L.later(2.2, () => L.emit('lock', { x: seat.x, y: HI + 1, z: seat.z })); }
    const go = this.live && !L.flags.drained; this.load = max(0, min(1, this.load + (go && on ? dt / 0.62 : -dt * 3))); if (go && on && this.load < 0.1 && was > HI + 0.33) L.emit('creak', { x: seat.x, y: HI, z: seat.z });
    seat.top = HI + 0.34 - 0.2 * k.ease(this.load); k.moved(seat, seat.x, was, seat.z, dt);
    if (this.load >= 1 && on) { this.load = 0; this.shot = 0; this.fly = true; L.bounce(13, 2); L.emit('sling', { x: seat.x, y: HI + 1, z: seat.z }); L.emit('whee', { x: h.x, y: h.y, z: h.z }); }
    cam.r = this.fly ? 99 : -999; if (!this.fly) return; if (h.state !== 'air') { this.fly = false; if (h.state === 'ground') { h.vx *= 0.2; h.vz *= 0.2; } cam.r = -999; return; }
    const t = max(0.06, left(h.vy, h.y)); h.vx = (GOAL[0] - h.x) / t; h.vz = (GOAL[2] - h.z) / t; cam.x = h.x; cam.y = h.y; cam.z = h.z; } });
  { let vy = sqrt(54 * 13), y = HI + 0.3, t = 0, n = 1; const T = left(vy, y); for (; t < T; t += 1 / 240) { y += vy / 240; vy = max(-23, vy - (vy > 0 ? 27 : 39) / 240); if (t > (n * T) / 12 && n < 12) { const u = t / T; k.gem(seat.x + (GOAL[0] - seat.x) * u, y, seat.z + (GOAL[2] - seat.z) * u); n++; } } }
  // Whoever finds a hidden place hears it, once.
  { const left = new Map([['lift room', [X + 0.6, MID, -78.3]], ['throwing ledge', [92.4, HI + 0.4, -107]]]); k.thing({ at: { x: 85, z: -93 }, range: 40, tick() { const h = h_(); for (const [id, [x, y, z]] of left) if (hypot(h.x - x, h.z - z) < 2.4 && abs(h.y - y) < 1.2 && h.state !== 'air') { left.delete(id); L.emit('secret', { id, x, y, z }); } } }); }
  L.lift = { C, D, tap, lift, S, doorway, grate, spoon };
  k.route({ run: [77.6, -83.5] }, { punch: () => valve.target, until: () => tap.on }, { wait: () => grate.stuck && C.w > 0.9 }, { punch: () => C.target, until: () => grate.open }, { wait: () => lift.top < LO + 0.6 }, { punch: () => valve.target, until: () => tap.on }, { wait: () => lift.top > HI - 0.5 }, { jump: [X, -89.5] }, { run: [X, -93.6] }, ...spots.slice(0, 2).flatMap((p) => step(p)), { jump: [X, -107.3] }, { run: [X + 0.4, -107.8] }, ...spots.slice(2, 4).flatMap((p) => step(p)), { jump: [X, -122.4] }, { fight: 40, max: 40 },
    { wait: () => spoon.live }, { run: [seat.x, seat.z], until: () => spoon.fly }, { wait: () => !spoon.fly });
  function step(p) { return [{ wait: () => p.sponge.on && p.sponge.life > 1.5, max: 14 }, { jump: [p.x, p.z] }]; }
}
