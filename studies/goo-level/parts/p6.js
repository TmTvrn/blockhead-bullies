import { helper } from '../sim/foes/index.js';
// 6. The big tank. Up the outside, once and a half round, while it fills. On the lid the great valve: three tugs, and all of it runs out.
// L.tank = { y how high the slime stands inside, shock 0..1 after a tug, out 0..1 how far it has run out }: view/things/p56.js draws it.
// Events: valve { n }, drain, hiss { x, y, z } a jet starts, sag a loose ledge gives way, gurgle { n } every 5 m the tank fills.
export default function (k) {
  const { L } = k, X = 0, Z = -130, R = 10, { sin, cos, PI, min, max, hypot, abs, floor } = Math, A = (d) => (d * PI) / 180;
  k.part('p6', 'The big tank');
  const at = (deg, r, y) => [X + r * sin(A(deg)), y, Z + r * cos(A(deg))], xz = (deg, r = 12.4) => [X + r * sin(A(deg)), Z + r * cos(A(deg))];
  k.solid('tank', [X, 86, Z], k.disc(R, 32), 46, { slick: true, round: true, r: R });
  k.pool({ x: X, z: Z, r: 40, y: 40, deep: 20, over: 80 });
  // It fills as he climbs, and it is always a little ahead of him.
  L.tank = { y: 59, shock: 0, out: 0 };
  k.thing({ view: 'bigtank', at: { x: X, y: 64, z: Z }, always: true, top: 62, step: 0, tick(_, dt) {
    const t = L.tank, h = L.s.hero; t.shock = max(0, t.shock - dt * 0.7);
    if (L.flags.drained) { t.out = min(1, (L.time - L.flags.drainedAt) / 8); t.y += (46 - t.y) * min(1, dt * 0.45); return; }
    if (hypot(h.x - X, h.z - Z) < 32 && h.state !== 'fall') this.top = max(this.top, min(85, h.y)); const to = min(85.2, this.top + 1.2) - (L.flags.guzzler ? 9 : 0); t.y += max(-1, min(1.6, (to - t.y) * 0.8)) * dt; const n = floor((t.y - 60) / 5); if (n > this.step) { this.step = n; L.emit('gurgle', { x: X, y: t.y, z: Z, n }); }
  } });
  const step = (deg, y, w = 4.4, o = {}) => k.deck(at(deg, 12.4, y), w, 4.2, { yaw: A(deg), depth: 0.8, skin: 'ledge', ...o });
  // ---- how it can get on his nerves: a nozzle that spits across the ledge. 1.1 s quiet, 0.8 s of warning, 1.2 s of slime
  const T = 3.4, quiet = (off) => { const t = (L.time + off) % T; return t > 3.1 || t < 0.75; };
  const jet = (deg, y, off, last = false) => { const [x, z] = xz(deg, R), a = A(deg); return k.thing({ view: 'jet', at: { x, y: y + 0.9, z }, yaw: a, off, on: false, warn: 0, tick() {
    const half = L.flags.guzzler, t = (L.time + off) % T, h = L.s.hero, d = (h.x - x) * sin(a) + (h.z - z) * cos(a), b = (h.x - x) * cos(a) - (h.z - z) * sin(a), was = this.on, dead = L.flags.drained || (half && (last || (L.time + off) % (2 * T) > T)); this.weak = !!half; this.warn = !dead && t > 1.1 && t < 1.9 ? (t - 1.1) / 0.8 : 0; this.on = !dead && t >= 1.9 && t < 3.1; if (this.on && !was) L.emit('hiss', { x, y: y + 0.9, z });
    if (this.on && d > -1 && d < (half ? 3 : 6) && abs(b) < 0.7 && h.y < y + 1.7 && h.y > y - 1.2) k.hurt({ x, z }, { push: 7 }); }, danger: (h) => hypot(h.x - x, h.z - z) < 7 && abs(h.y - y) < 2 }); };
  // ---- the bridge from the breathing room
  k.deck([22, 62, -138], 18, 4, { depth: 1 }); k.deck([13.4, 62, -134], 6, 9, { depth: 1 }); k.check('The big tank', [14, 62, -136], k.W, 4); k.trail([30, 62, -138], [18, 62, -138], 5);
  k.add(helper(k, 'guzzler', at(121, 14, 62), { body: 'guzzler', stand: 'bomb', job: 'wave', yaw: A(121) + PI })).size = 1.7; // spared, he drinks here: the slime stays low and the jets are tired
  // ---- first round: east, south, west
  step(64, 63.4); k.trail(at(62, 12.4, 63.4), at(36, 12.4, 66), 4, 0.6); step(34, 65); step(5, 66.6, 5.8); jet(5, 66.6, 0); k.gem(...at(14, 12.4, 66.6)); k.gem(...at(-4, 12.4, 66.6));
  // A cork that dances on a jet from below. It goes up, he goes up.
  const [ox, oz] = xz(-26, 12.8), dance = k.round([ox, 66.6, oz], 1.7, { skin: 'cork', move: true, depth: 0.8 });
  k.thing({ view: 'spout', at: { x: ox, y: 62, z: oz }, solid: dance, foot: 61.5, before(_, dt) { const was = dance.top, t = L.time % 6.4, u = t < 1.6 ? 0 : t < 3.2 ? k.ease((t - 1.6) / 1.6) : t < 4.8 ? 1 : 1 - k.ease((t - 4.8) / 1.6), to = L.flags.drained ? 62.6 : 66.4 + 5.2 * u + 0.1 * sin(L.time * 9); dance.top += (to - was) * min(1, dt * 12); k.moved(dance, ox, was, oz, dt); } });
  k.trail(at(-26, 12.8, 68), at(-26, 12.8, 72.6), 4);
  // Two of them, one after the other.
  step(-54, 71.4, 6.4); jet(-50, 71.4, 0.4); step(-82, 72.6, 5); jet(-76, 72.6, 2.1);
  k.sponge(at(-88, 12.4, 72.6), [1.15], { kind: 'bale', dry: 0.9, spring: 5.4 }); k.trail(at(-89, 12.4, 75), at(-96, 12.4, 78.4), 3);
  step(-108, 77, 5.2); k.hook(...at(-136, 13.8, 83.2)); k.trail(at(-122, 13.8, 79.6), at(-150, 13.8, 79.6), 4, -0.5);
  step(-166, 78.2, 6.4); k.check('The cable', at(-160, 12.4, 78.2), k.N, 3);
  // ---- the cable: away from the tank, over the little sister, and back to the east side
  const line = [[-170, 13, 81.4], [-184, 16, 81.2], [-200, 23, 81.4], [-213, 27.8, 81.8], [-228, 27.4, 82.4], [-242, 21.4, 83], [-250, 17, 83.4]].map(([d, r, y]) => at(d, r, y)), ride = k.cable(line);
  k.thing({ at: { x: X, y: 80, z: Z }, tick() { ride.off = !!L.flags.chute; } });
  for (const u of [0.24, 0.32, 0.4, 0.6, 0.68, 0.76]) { const p = ride.cable.at(ride.cable.length * u); k.gem(p.x, p.y - 2, p.z); }
  // The little sister. She stands outside the bend. Whoever jumps off the cable to the left in time finds a ring of beads, somebody in a glass, and a sponge that throws him back up to the cable.
  const sis = [10, 75.2, -160.6]; k.solid('sister', sis, k.disc(4, 32), 16, { r: 4, slick: true }); k.ring(sis, 2.9, 8); k.sponge(sis, [1.1], { kind: 'bale', dry: 0.8, spring: 8.4, tint: 'pale' }); k.friend('drummer', [sis[0] + 1.6, sis[1], sis[2] - 2.3], { jar: true, yaw: 0.4 });
  // ---- behind the bridge, to the north: the way nobody looks. A drip, a lamp, a balcony.
  step(138, 62.8, 3.4); step(166, 63.6, 5); k.ring(at(166, 12.4, 63.6), 1.3, 6); k.decor('balcony', at(166, 12.4, 63.6), { yaw: A(166) }); k.trail(at(136, 12.4, 62.8), at(140, 12.4, 62.8), 2);
  // ---- the last piece. The loose ledges hold for a second. Behind him the seams begin to spit.
  step(-300, 81, 7.6); k.check('The last round', at(-296, 12.4, 81), k.S, 4); k.trail(at(-292, 12.4, 81), at(-306, 12.4, 81), 3);
  const loose = (deg, y) => { const s = step(deg, y, 3.2, { skin: 'loose', move: true }); return k.thing({ view: 'loose', at: { x: s.x, y, z: s.z }, solid: s, yaw: A(deg), t: 0, before(_, dt) { const on = L.s.hero.floor === s, was = s.top; if (on && !this.t) { this.t = 0.001; L.emit('sag', { x: s.x, y, z: s.z }); } if (this.t) this.t += dt; const t = this.t; s.top = t < 0.95 ? y - 0.12 * min(1, t * 6) : t < 1.7 ? s.top - (t - 0.95) * 34 * dt : t < 3.4 ? s.top : s.top + (y - s.top) * min(1, dt * 4); if (t > 4.6) { this.t = 0; s.top = y; } k.moved(s, s.x, was, s.z, dt); } }).solid; };
  loose(-334, 82); loose(-361, 83); loose(-388, 84); loose(-415, 84.8); jet(-347, 81.6, 0, true); jet(-401, 83.8, 1.7, true); for (const [d, y] of [[-334, 82.4], [-347, 84.4], [-361, 83.4], [-374, 85.4], [-388, 84.4], [-401, 86.4], [-415, 85.2]]) k.gem(...at(d, 12.4, y));
  step(-442, 85, 5); k.sponge(at(-442, 12.4, 85), [1.2], { kind: 'bale', dry: 0.9, spring: 4.6 });
  // ---- the lid
  k.round([X, 87, Z], R + 0.6, { depth: 1, skin: 'lid' }); k.check('The valve', [-4.5, 87, -129], k.E, 4); k.ring([X, 87, Z], 7.6, 12);
  const wheel = k.knob(X, 88.2, Z, { view: 'greatvalve', always: true, turn: 0, turns: 0, pull(p) { wheel.turn = wheel.turns + p; }, done() { wheel.turns++; wheel.turn = wheel.turns; L.tank.shock = 1; L.emit('valve', { x: X, y: 88, z: Z, n: wheel.turns }); if (wheel.turns >= 3) { wheel.hold.off = true; L.drain(); } } });
  k.solid('hidden', [X, 88, Z], k.disc(0.9, 12), 1);
  L.drain = () => { if (L.flags.drained) return; L.flags.drained = true; L.flags.drainedAt = L.time; L.emit('drain', { x: X, y: 87, z: Z }); for (const p of L.pools) p.to(p.y - 5, 7); };
  // ---- where it is looked at from: always from outside, a little ahead of him, never through the tank
  const view = (deg, y, r = 5, o = {}) => k.zone(at(deg, 12.4, y), r, { look: A(deg - 14) + PI, pitch: 0.24, dist: 15, ...o });
  k.zone([22, 62, -138], 7, { look: k.W, pitch: 0.2, dist: 15, lift: 1.5 }); view(98, 62, 4, { look: k.W + 0.3, dist: 16 }); view(64, 63.4); view(34, 65); view(5, 66.6); view(-26, 69, 4); view(-54, 71.4); view(-82, 73); view(-108, 77); view(-136, 79, 4, { dist: 17 }); view(-166, 78.2); view(152, 63, 6);
  k.zone(at(-205, 25, 80), 8, { look: A(-213) + PI, pitch: 0.4, dist: 17 }); k.zone([10, 75.2, -160.6], 5, { look: k.S + 0.5, pitch: 0.34, dist: 14 }); view(-300, 81); view(-334, 82); view(-361, 83); view(-388, 84); view(-415, 85); view(-442, 85.4, 4, { pitch: 0.36 });
  k.zone([X, 87, Z], 7.5, { look: k.S, pitch: 0.42, dist: 16 });
  const J = (deg, ty, o = {}) => { const p = xz(deg), h = () => L.s.hero; return { jump: p, ty, ...o, when: () => (h().age > 0.4 || !(hypot(h().x - p[0], h().z - p[1]) < 2.4 && abs(h().y - ty) < 1)) && (o.when?.() ?? true) }; }; // (the second half: there are ledges right above him, which the player would take for a wall)
  k.route({ run: [15, -137.4] }, { run: [13.8, -131] }, J(64, 63.4), J(34, 65), J(9, 66.6, { when: () => quiet(0) }), { run: xz(-3) }, { wait: () => L.time % 6.4 < 1.3, max: 9 }, { jump: xz(-26, 12.8), ty: 66.9, when: () => L.s.hero.floor !== dance }, { wait: () => dance.top > 71.2, max: 9 }, J(-44, 71.4, { when: () => quiet(0.4) }), { run: xz(-61) }, J(-81, 72.6, { when: () => quiet(2.1) }), { jump: xz(-88), ty: 73.5 }, J(-106, 77, { from: 'bounce' }), { hook: at(-136, 13.8, 83.2), to: [...at(-164, 12.4, 0)] },
    { run: xz(-166, 12.8) }, { jump: () => { const h = L.s.hero; return h.state === 'cable' || h.x > 11 || h.y > 80.6 && h.state === 'ground' ? xz(-300) : xz(-186, 17); }, now: true, ty: 81, when: () => L.s.hero.y < 79 }, J(-334, 82), J(-361, 83), J(-388, 84), J(-415, 84.8), { jump: xz(-442), ty: 85.9 }, { jump: [-6, -130], ty: 87, from: 'bounce' }, { run: [-2.2, -130] }, { tug: wheel, until: () => L.flags.drained });
}
