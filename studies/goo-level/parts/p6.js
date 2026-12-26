// 6. The big tank. Up the outside while it fills. At the top the valve, one great turn, and all of it runs out.
export default function (k) {
  const { L } = k, X = 0, Z = -130, R = 10;
  k.part('p6', 'The big tank');
  const at = (deg, r, y) => [X + r * Math.sin((deg * Math.PI) / 180), y, Z + r * Math.cos((deg * Math.PI) / 180)];
  k.solid('tank', [X, 86, Z], k.disc(R, 32), 46, { slick: true, round: true, r: R });
  k.pool({ x: X, z: Z, r: 40, y: 40, deep: 20, over: 80 });
  k.deck([22, 62, -138], 18, 4, { depth: 1 });
  const L0 = at(98, 12.4, 62), step = (deg, y, w = 4.4, o = {}) => k.deck(at(deg, 12.3, y), w, 4, { yaw: (deg * Math.PI) / 180, depth: 0.8, skin: 'ledge', ...o });
  k.deck([13.2, 62, -134], 6, 9, { depth: 1 }); k.check('The big tank', [14, 62, -136], k.W, 4);
  k.zone([12, 64, -128], 7, { look: k.W + 0.5, pitch: 0.3, dist: 15 });
  // From the east round the front (south) to the west, round the back and up on the lid.
  step(62, 63.6); step(38, 65.2); step(14, 66.8);
  k.zone([4, 68, -117], 7, { look: k.N, pitch: 0.28, dist: 17 });
  const jet = (deg, y, off) => { const [x, , z] = at(deg, R, y), a = (deg * Math.PI) / 180; return k.thing({ view: 'jet', at: { x, y: y + 0.9, z }, yaw: a, period: 3.4, off, on: false, warn: 0, tick() { const t = (L.time + off) % 3.4, h = L.s.hero, d = (h.x - x) * Math.sin(a) + (h.z - z) * Math.cos(a), b = (h.x - x) * Math.cos(a) - (h.z - z) * Math.sin(a); this.warn = t > 1.1 && t < 1.9 ? (t - 1.1) / 0.8 : 0; this.on = t >= 1.9 && t < 3.1; if (this.on && !L.flags.drained && d > -1 && d < 6 && Math.abs(b) < 0.75 && h.y < y + 1.7 && h.y > y - 1.2) k.hurt({ x, z }, { push: 7 }); }, danger: (h) => Math.hypot(h.x - x, h.z - z) < 7 && Math.abs(h.y - y) < 2 }); };
  step(-10, 66.8, 5.2); jet(-10, 66.8, 0); step(-34, 68.4);
  k.sponge(at(-34, 12.3, 68.4), [1.2], { kind: 'bale', dry: 0.9, spring: 5.2 }); step(-56, 73.4, 5);
  k.zone([-11, 74, -124], 6, { look: k.E - 0.5, pitch: 0.3, dist: 16 });
  k.hook(...at(-84, 13.6, 79.6)); step(-116, 74.6, 5.4);
  k.zone([-10, 75, -138], 7, { look: k.E + 0.4, pitch: 0.3, dist: 16 });
  step(-138, 76.2); jet(-160, 77.8, 1.2); step(-160, 77.8, 5);
  k.sponge(at(-182, 12.3, 78.6), [1.5], { kind: 'bale', dry: 1, spring: 5.4 }); step(-182, 78.6);
  k.zone([0, 80, -143], 7, { look: k.S, pitch: 0.3, dist: 16 });
  step(-206, 83.6, 5); step(-228, 85.2);
  k.round([X, 87, Z], R + 0.6, { depth: 1, skin: 'lid' }); k.check('The valve', [4, 87, -130], k.W, 4); k.zone([0, 87, -130], 9, { look: k.S, pitch: 0.42, dist: 16 });
  const wheel = k.knob(X, 88.2, Z, { view: 'greatvalve', turn: 0, turns: 0, pull(p) { wheel.turn = wheel.turns + p; }, done() { wheel.turns++; wheel.turn = wheel.turns; L.emit('valve', { x: X, y: 88, z: Z, n: wheel.turns }); if (wheel.turns >= 3) { wheel.hold.off = true; L.drain(); } } });
  k.solid('hidden', [X, 88, Z], k.disc(0.9, 12), 1);
  L.drain = () => { if (L.flags.drained) return; L.flags.drained = true; L.flags.drainedAt = L.time; L.emit('drain', { x: X, y: 87, z: Z }); for (const p of L.pools) p.to(p.y - 5, 7); };
  k.route({ run: [31, -139] }, { run: [15, -137.4] }, { run: [13.5, -131] }, ...[[62], [38], [14], [-10, 1], [-34, 0, 1]].map(([d, j]) => ({ jump: [at(d, 12.3, 0)[0], at(d, 12.3, 0)[2]], ...(j ? { when: () => { const t = (L.time) % 3.4; return t > 3.1 || t < 0.7; } } : {}) })), { jump: [at(-56, 12.3, 0)[0], at(-56, 12.3, 0)[2]], from: 'bounce' },
    { hook: at(-84, 13.6, 79.6), to: at(-116, 12.3, 0) }, { jump: [at(-138, 12.3, 0)[0], at(-138, 12.3, 0)[2]] }, { jump: [at(-160, 12.3, 0)[0], at(-160, 12.3, 0)[2]], when: () => { const t = (L.time + 1.2) % 3.4; return t > 3.1 || t < 0.7; } }, { jump: [at(-182, 12.3, 0)[0], at(-182, 12.3, 0)[2]] }, { jump: [at(-206, 12.3, 0)[0], at(-206, 12.3, 0)[2]], from: 'bounce' }, { jump: [at(-228, 12.3, 0)[0], at(-228, 12.3, 0)[2]] }, { jump: [5.5, -133] }, { run: [2.2, -130.6] }, { tug: wheel, until: () => L.flags.drained });
  void L0;
}
