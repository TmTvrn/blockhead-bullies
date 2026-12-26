import { cobra } from '../sim/foes/index.js';
// 5. The breathing room: two lungs. A thick glass dam runs through the middle; when the slime sinks on this side it rises on the other.
//   east lung   50 .. 54.4   two corks (the waiting way), sponge pockets in the wall (the dry way), a low road that is only there at lowest slime
//   the wheel   carries him from the low side over the top to the dam; it runs fast while the slime moves
//   the tower   in the middle of the dam: a bully on top, a grotto in its foot
//   west lung   55.4 .. 60.8  a stirrer with three pads goes round and up and down with the slime; or three pockets in the wall
// L.breath = { p 0..1 how far the breath before the next turn is drawn, up: true = the east lung will rise }. Events: breath { up }, tide.
export default function (k) {
  const { L } = k, X = 54, Z = -140, { sin, cos, PI, min, max, hypot, abs } = Math, A = (d) => (d * PI) / 180;
  const loc = (x, y, z) => [X + x, y, Z + z], at = (deg, r, y) => [X + r * sin(A(deg)), y, Z + r * cos(A(deg))], TOP = 61.4, R = 21.6;
  k.part('p5', 'The breathing room');
  // ---- the two lungs
  const half = (from, to, x) => { const p = []; for (let i = 0; i <= 24; i++) { const a = A(from + ((to - from) * i) / 24), q = R * sin(a); p.push([X + (x > 0 ? max(-2.4, q) : min(-3.6, q)), Z + R * cos(a)]); } return p; };
  const east = k.pool({ name: 'east lung', basin: { rim: 0.3 }, poly: half(-6.4, 186.4, 1), y: 50, deep: 8, over: 30 }).breathe({ low: 50, high: 54.4, rest: 4.5, rise: 5, stay: 3.5, fall: 5 });
  const west = k.pool({ name: 'west lung', basin: { rim: 0.5 }, poly: half(189.6, 350.4, -1), y: 60.8, deep: 7, over: 30 }).breathe({ low: 55.4, high: 60.8, rest: 3.5, rise: 5, stay: 4.5, fall: 5, t: 8.5 });
  L.breath = { p: 0, up: true };
  k.thing({ view: 'breath', at: { x: X, y: 58, z: Z }, east, west, range: 40, before() {
    const b = L.breath; if (!east.wave) { b.p = 0; return; } const w = east.wave.t, soon = w < 4.5 ? 4.5 - w : w >= 9.5 && w < 13 ? 13 - w : 9, was = b.p; b.up = w < 4.5 || w >= 13; b.p = max(0, 1 - soon / 1.6);
    if (b.p > 0 && !was) L.emit('breath', { x: X, y: east.y, z: Z, up: b.up });
  } });
  // ---- ground
  k.deck([70.5, 55, -126.5], 8, 6, { depth: 3 }); k.check('The breathing room', [70.5, 55, -126], k.W, 4);
  k.deck(loc(19.4, 50.6, 0), 3.2, 4, { depth: 1, skin: 'ledge', arm: 0 }); // before the old round door
  const S1 = k.round(loc(15.6, 56.2, -11.8), 2.6, { depth: 1.2 }); k.round(loc(7.4, 55.6, -5.6), 2, { depth: 9 });
  // The tower: a drum on a grotto that is open to the east.
  k.round(loc(-3, TOP, 0), 5.5, { depth: 6.2, skin: 'tower' }); k.round(loc(-3, 52.2, 0), 5.7, { depth: 6, skin: 'grottofloor' });
  k.solid('hidden', loc(-7, 55.4, 0), k.rect(2.4, 9), 5); for (const s of [-1, 1]) k.solid('hidden', loc(-3.2, 55.4, 4.3 * s), k.rect(6, 1.6), 5);
  // The dam. He walks on its crown.
  const crown = (z0, z1) => k.solid('dam', loc(-3, TOP, (z0 + z1) / 2), k.rect(3, abs(z1 - z0)), 11.4, { w: 3, d: abs(z1 - z0), slick: true });
  crown(-21.4, -5); crown(5, 21.4); k.deck(loc(-4, TOP, -13), 5, 5.6, { depth: 0.9, skin: 'ledge', arm: 0 });
  k.deck([32.6, 62, -140.7], 7, 6, { depth: 3 }); k.exit5 = [32.6, 62, -140.7];
  // ---- what swims
  const cork = (x, z, pool, w = 3.6) => { const s = k.round(loc(x, pool.y + 0.62, z), w / 2, { skin: 'cork', move: true, depth: 0.9 }); return k.thing({ view: 'cork', at: { x: s.x, y: pool.y, z: s.z }, solid: s, pool, bob: 0, bv: 0, before(_, dt) { const was = s.top, on = L.s.hero.floor === s; if (on && !this.on) this.bv -= 2.2; this.on = on; this.bv += (((on ? -0.16 : 0) - this.bob) * 60 - this.bv * 5) * dt; this.bob += this.bv * dt; s.top = pool.y + 0.62 + this.bob + 0.05 * sin(L.time * 1.3 + x); k.moved(s, s.x, was, s.z, dt); } }).solid; };
  const C1 = cork(14.7, 4.4, east), C2 = cork(14.9, -3.3, east);
  // Sponge pockets: baskets on the wall. Dry for ever, so they always throw.
  const pocket = (deg, y, o = {}) => { const p = at(deg, 20.2, y); k.decor('basket', p, { yaw: A(deg), r: 1.5 }); k.solid('hidden', p, k.disc(1.55, 12), 0.7); return k.sponge(p, [1.4], { kind: 'bale', dry: 1, spring: 4.9, ...o }); };
  pocket(68, 55); pocket(101, 55.6); k.trail(at(70, 20, 60.6), at(99, 20, 61), 4);
  k.trail(loc(14.7, 55.2, 4.4), loc(14.9, 55.2, -3.3), 3);
  // ---- the low road: four stones, the grotto, and a sponge that throws him out again before the slime is back
  for (const [x, z, r, y] of [[10, 1.4, 1.5, 50.7], [6.2, 5.2, 1.4, 51.2], [5.4, -1.8, 1.5, 51.9]]) { k.round(loc(x, y, z), r, { depth: 4, skin: 'stone' }); k.gem(...loc(x, y, z)); }
  k.sponge(loc(5.4, 51.9, -1.8), [1], { kind: 'bale', dry: 0.8, spring: 5.6, tint: 'pale' }); k.trail(loc(6, 53.4, -3), loc(7.2, 56.6, -5), 3); k.trail(loc(1.6, 52.2, 0), loc(-1.4, 52.2, 0), 3);
  k.friend('snorkel', loc(-4.2, 52.2, 0.6), { yaw: PI / 2 });
  // ---- the wheel: five pans that always hang level. Up on the east side, over the top, down at the dam.
  const HUB = loc(5.8, 57, -12), ARM = 5.5, pans = Array.from({ length: 5 }, () => k.deck([HUB[0], 57, HUB[2]], 2.8, 3, { skin: 'scoop', move: true, depth: 0.45 }));
  const wheel = k.thing({ view: 'wheel', at: { x: HUB[0], y: HUB[1], z: HUB[2] }, a: 0, v: 0.3, pans, arm: ARM, west, before(_, dt) {
    const flow = abs(east.vy) > 0.2 ? 0.5 : 0.3; this.v += (flow - this.v) * min(1, dt * 1.2); this.a += this.v * dt;
    pans.forEach((s, i) => { const u = this.a + (i * 2 * PI) / 5, px = s.x, py = s.top; s.x = HUB[0] + ARM * sin(-u + PI); s.top = HUB[1] + ARM * cos(-u + PI) + 0.25; k.moved(s, px, py, s.z, dt); });
  } });
  k.trail(loc(9, 63.6, -12), loc(-1, 63.4, -12), 5, 0.7);
  // Whoever jumps off the top of it to the north finds the nook over the wheel: beads, and the best seat in the house.
  k.deck(loc(5, 63.8, -21.4), 6, 3.6, { depth: 0.8, skin: 'ledge' }); k.ring(loc(5, 63.8, -21.4), 1.1, 6); k.decor('nook', loc(5, 63.8, -23), { yaw: 0 });
  // ---- on the tower
  k.add(cobra(k, loc(-3, TOP, 0), { id: 'cobra5', sight: 9 })); k.ring(loc(-3, TOP, 0), 3.8, 8);
  // ---- the west lung: a stirrer. Three pads on arms, slowly round, up and down with the slime.
  const M = loc(-11.5, 0, 9), LONG = 4.6, pads = Array.from({ length: 3 }, () => k.round([M[0], 61.4, M[2]], 1.55, { skin: 'pad', move: true, depth: 0.5 }));
  k.thing({ view: 'stirrer', at: { x: M[0], y: 58, z: M[2] }, a: 0.6, pads, long: LONG, pool: west, before(_, dt) { this.a += dt * 0.42; pads.forEach((s, i) => { const u = this.a + (i * 2 * PI) / 3, px = s.x, py = s.top, pz = s.z; s.x = M[0] + LONG * sin(u); s.z = M[2] + LONG * cos(u); s.top = west.y + 0.6; k.moved(s, px, py, pz, dt); }); } });
  pocket(341, 61.2); pocket(322, 62.4); pocket(303, 63.4); k.trail(at(338, 19.8, 66), at(324, 19.8, 67), 3); k.trail(at(319, 19.8, 67.2), at(305, 19.8, 68), 3); k.trail(at(298, 20, 67), at(280, 20, 64.6), 3);
  // Only while the west lung is out of breath: a niche in its wall.
  k.deck(at(320, 23.4, 56), 4.6, 3.4, { yaw: A(320), depth: 1, skin: 'ledge', arm: 1 }); k.ring(at(320, 23.4, 56), 1.1, 6); k.sponge(at(325, 22.5, 56), [0.95], { kind: 'bale', dry: 0.8, spring: 7.4, tint: 'pale' }); k.decor('niche', at(320, 23.4, 56), { yaw: A(320) });
  // ---- where it is looked at from
  k.zone([68, 55, -130], 8, { look: k.W, pitch: 0.46, dist: 17, lift: 1 }); k.zone(loc(8, 51, 1), 7, { look: k.W, pitch: 0.36, dist: 12, lift: 0.5 }); k.zone(loc(-2, 52.2, 0), 2.5, { look: k.W, pitch: 0.24, dist: 10 });
  k.zone(loc(13, 57, -11), 5, { look: k.N + 0.5, pitch: 0.3, dist: 16 }); k.zone(loc(4, 62.5, -12), 4, { look: k.N + 0.7, pitch: 0.36, dist: 16 });
  k.zone(loc(-3, TOP, -2), 8, { look: k.W + 0.25, pitch: 0.44, dist: 15 }); k.zone(loc(-11.5, 60, 9), 7, { look: k.W, pitch: 0.5, dist: 16 }); k.zone(loc(-20, 62, 0), 5, { look: k.W, pitch: 0.34, dist: 16 });
  const near = (list, f) => list.find(f); let pan = null, pad = null; const boards = () => (pan = near(pans, (s) => s.vy > 0 && s.top > 55.4 && s.top < 56)), high = () => pan && pan.x < HUB[0] - 1 && pan.top > 60;
  k.route({ run: [68, -128.7] }, { wait: () => east.y > 53.4 && (east.phase === 'rise' || east.phase === 'high'), max: 25 }, { jump: [C1.x, C1.z] }, { jump: [C2.x, C2.z] }, { jump: [S1.x, S1.z] }, { run: [67.6, -151.9] }, { wait: () => !!boards(), max: 25 }, { run: [65.2, -152], until: () => pans.includes(L.s.hero.floor) && (pan = L.s.hero.floor) }, { wait: high, max: 25 }, { jump: [X - 3.4, Z - 12.6] }, { run: [X - 3, Z - 5.6] }, { fight: 9 }, { run: [X - 4.6, Z + 3.4] },
    { wait: () => west.y > 58.6 && west.phase !== 'fall' && !!(pad = near(pads, (s) => hypot(s.x - X + 6.6, s.z - Z - 5.4) < 1.6)), max: 40 }, { jump: () => [pad.x + pad.vx * 0.3, pad.z + pad.vz * 0.3] }, { wait: () => pad.z < Z + 6 && pad.x < X - 13 && west.y > 58.4, max: 40 }, { jump: [33.6, -139.6], double: true });
  void wheel;
}
