// 5. The breathing room. The whole floor of slime comes up and goes down again. Corks ride on it; sponge pockets sit in the wall.
export default function (k) {
  const { L } = k, X = 54, Z = -140, R = 20, LOW = 50, HIGH = 58;
  k.part('p5', 'The breathing room');
  k.deck([70.5, 55, -126.5], 8, 6, { depth: 5 }); k.check('The breathing room', [70, 55, -127], k.W, 4);
  const pool = k.pool({ x: X, z: Z, r: R + 1, y: LOW, deep: 8, over: 30 }).breathe({ low: LOW, high: HIGH, rest: 4, rise: 5, stay: 4, fall: 5 });
  k.zone([X, 57, Z], 18, { look: k.W, pitch: 0.42, dist: 17, lift: 1 });
  const at = (deg, r, y) => [X + r * Math.sin((deg * Math.PI) / 180), y, Z + r * Math.cos((deg * Math.PI) / 180)];
  const cork = (deg, r, w = 3.4) => { const [x, , z] = at(deg, r, 0), s = k.round([x, LOW + 0.5, z], w / 2, { skin: 'cork', move: true, depth: 0.9 }); return k.thing({ view: 'cork', at: { x, y: LOW, z }, solid: s, bob: 0, bv: 0, before(_, dt) { const was = s.top, on = L.s.hero.floor === s; this.bv += (((on ? -0.16 : 0) - this.bob) * 60 - this.bv * 5) * dt; this.bob += this.bv * dt; s.top = pool.y + 0.62 + this.bob; k.moved(s, s.x, was, s.z, dt); } }).solid; };
  k.round([X, 59, Z], 5, { depth: 14 }); k.foe('bomb', [X, 59, Z], { sight: 8 }); k.ring([X, 59, Z], 3.4, 8);
  const c1 = cork(52, 14.6), c2 = cork(72, 9.4), c3 = cork(262, 9.4), c4 = cork(268, 14.6);
  // The dry way round, for whoever does not like to wait: sponge pockets in the wall.
  const pocket = (deg, y, o = {}) => k.sponge(at(deg, R - 2, y), [1.7], { kind: 'bale', dry: 1, spring: 4.6, ...o });
  pocket(20, 55.4); pocket(352, 57.4); pocket(325, 59.6); pocket(298, 61.4);
  k.deck(at(268, R + 1.4, 62), 7, 6, { depth: 8 });
  k.route({ run: [67.2, -128.6] }, { wait: () => pool.y > 54.2 && pool.phase === 'rise', max: 25 }, { jump: () => [c1.x, c1.z] }, { wait: () => pool.y > 57.6 }, { jump: () => [c2.x, c2.z] }, { jump: [X + 2.5, Z + 1] }, { fight: 7 }, { wait: () => pool.y > 57.9 && pool.phase === 'high' && pool.p < 0.3, max: 25 }, { run: [X - 4, Z] }, { jump: () => [c3.x, c3.z] }, { jump: () => [c4.x, c4.z] }, { jump: [33.4, -140.6], double: true });
  k.exit5 = at(268, R + 1.4, 62);
}
