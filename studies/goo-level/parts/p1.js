// 1. The drip. No enemy, no word. In this order he finds out: run, jump, a dry sponge throws, two jumps go further (the hand-up), a sponge that drinks grows under his boots.
// From the round deck west in a hook and back to the deck of part 2, always in sight of the great tank. y 30 -> 34.4 -> 33 -> 35.6.
//   secrets: a nook behind the start; drops that fall upward west of the last deck: follow them, a little one lives up there, and a cable runs home.
//   toys: the sponge under the drip squirts at a pinwheel; chimes to punch.
export default function (k) {
  const { L } = k;
  k.part('p1', 'The drip');
  k.pool({ x: 0, z: -4, w: 74, d: 47, y: 26, deep: 12, over: 60 });
  k.round([0, 30, 0], 6.5, { depth: 2.2, skin: 'toy', feet: [[0, 0, 2.6]], medal: true });
  k.check('The drip', [0, 30, 1.5], k.N, 4);
  // The first picture: low, wide, the tank over his head. A step on and the camera comes up to show the gap.
  k.zone([0, 30, 2.2], 3, { look: k.N, pitch: 0.05, dist: 14.5, lift: 3.7 });
  k.zone([0, 30, -7], 4, { look: k.N, pitch: 0.24, dist: 14, lift: 2 });
  // ---- to play with at once: the drip, its sponge, the pinwheel it squirts at
  const wheel = k.thing({ view: 'pinwheel', at: { x: -4.6, y: 30, z: -3 }, x: -4.6, y: 31.7, z: -3, v: 0.5, turn: 0, wet: 0, soak(n) { this.v += 6 + 20 * n; this.wet = 1; L.emit('whirr', { x: this.x, y: this.y, z: this.z, power: n }); }, before(_, dt) { this.turn += this.v * dt; this.v += (0.5 - this.v) * dt * 0.45; this.wet = Math.max(0, this.wet - dt * 0.25); } });
  wheel.target = k.target({ x: -4.6, y: 30.9, z: -3, r: 0.7, h: 1.6, kind: 'wheel', hit() { wheel.v += 9; } }); k.round([-4.6, 30.35, -3], 0.55, { skin: 'hidden', depth: 0.35 });
  const first = k.sponge([4.1, 30, -0.6], [1.25], { dry: 1, full: 2.1, spring: 4.6, w: 0.3, aim: wheel }); k.tap([4.1, 37.4, -0.6], first, { on: true, rate: 0.07, slow: true });
  k.ring([4.1, 34.6, -0.6], 0.8, 5);
  for (let i = 0; i < 4; i++) { const x = -5.35 + i * 0.36, z = 2.3 + i * 0.82, t = k.thing({ view: 'chime', n: i, at: { x, y: 32.9, z }, long: 1.9 - i * 0.26, a: 0, va: 0, b: 0, vb: 0, tick(_, dt) { this.va += (-this.a * 34 - this.va * 0.9) * dt; this.a += this.va * dt; this.vb += (-this.b * 34 - this.vb * 0.9) * dt; this.b += this.vb * dt; } }); t.target = k.target({ x, y: 30.7, z, r: 0.34, h: 2, kind: 'chime', hit(b) { t.va += Math.sin(b.yaw) * 4; t.vb += Math.cos(b.yaw) * 4; L.emit('chime', { x, y: 32, z, n: i }); } }); }
  // Rails: a hidden low wall and its picture. Only where nobody arrives or leaves.
  const rail = (y, ...P) => { for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.solid('hidden', [(a[0] + b[0]) / 2, y + 0.85, (a[1] + b[1]) / 2], k.turned(k.rect(l, 0.14), Math.atan2(a[1] - b[1], b[0] - a[0])), 0.85, { slick: true }); } k.decor('rail', [P[0][0], y, P[0][1]], { line: P.map(([x, z]) => [x, y, z]) }); };
  const arc = (r, from, to, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [r * Math.sin(a), r * Math.cos(a)]; });
  rail(30, ...arc(6.05, -1.18, -0.5, 4)); rail(30, ...arc(6.05, 0.95, 1.6, 4)); rail(30, [3.95, -10.6], [3.95, -17.5], [-2.2, -17.5]); rail(30, [-6.8, -18.25], [-12.4, -18.25]); rail(34.4, [-20.6, -14.6], [-20.6, -8.4], [-14.2, -8.4]);
  // ---- a little island to the right, for whoever looks round
  k.round([11.6, 29.3, -7.4], 2.7, { depth: 1.3, skin: 'toy', feet: [[0, 0, 1.1]] }); k.decor('isle', [11.6, 29.3, -7.4]); k.round([12.7, 30.5, -8.6], 0.95, { skin: 'hidden', depth: 1.2 }); k.gem(10.6, 29.3, -6.4); k.gem(12.7, 30.6, -8.6); k.gem(11, 29.3, -8.8);
  // ---- behind the start: a place to put one's feet up
  k.deck([1.5, 27.4, 11.3], 7, 5.4, { depth: 1, skin: 'toy', feet: [[-2, 0, 0.6], [2, 0, 0.6]] }); k.zone([1.5, 27.4, 11.6], 3, { look: k.E + 0.55, pitch: 0.3, dist: 11 });
  k.ring([0.2, 27.4, 11.6], 1.1, 6); k.sponge([3.6, 27.4, 12.2], [1.1, 1.5], { kind: 'bale', dry: 0.8, spring: 4.4, yaw: 0.2 }); k.decor('nook', [1.5, 27.4, 11.3]); k.deck([-1, 28.1, 13.2], 1.7, 1, { skin: 'hidden', depth: 0.7, cut: 0.2 }); k.gem(3.6, 30.6, 12.2);
  // ---- run and jump
  k.trail([0, 30, -4.4], [0, 30, -11.4], 5, 1.2);
  k.deck([0, 30, -14], 8.5, 7.6, { depth: 1.6, skin: 'toy', feet: [[0, 0, 1.6]] });
  k.deck([-9.6, 30, -15.4], 6.4, 6.4, { depth: 1.6, skin: 'toy', feet: [[0, 0, 1.3]] }); k.trail([-3.6, 30, -14.6], [-7.6, 30, -15], 3, 0.8);
  k.zone([-6, 30, -14.5], 5, { look: k.N + 0.42, pitch: 0.3, dist: 14, lift: 1.6 });
  // ---- a dry sponge throws
  const up = k.sponge([-10.6, 30, -15.8], [1.6], { kind: 'bale', dry: 1.15, spring: 5.4 }); k.trail([-10.9, 32.6, -15.6], [-13.6, 35.2, -13.8], 4, 0.6);
  k.deck([-17.4, 34.4, -11.6], 7, 7, { depth: 1.2, skin: 'toy', feet: [[-1.5, 0, 0.9], [1.6, 1, 0.7]] }); k.zone([-17.4, 34.4, -12.6], 4.4, { look: k.N - 0.12, pitch: 0.3, dist: 14, lift: 1.4 });
  // ---- one jump is not enough: twice
  k.trail([-17.4, 34.4, -15.6], [-17.2, 33.4, -21.6], 6, 2.5);
  k.deck([-17, 33, -23.7], 6.4, 4.8, { depth: 1.4, skin: 'toy', feet: [[0, 0, 1.2]] }); k.zone([-16, 33, -24.6], 3.6, { look: k.N - 0.5, pitch: 0.28, dist: 13.5, lift: 1.4 });
  // ---- a sponge under a drip is tall. Under his boots it gives, drinks again and carries him up
  k.round([-9.8, 32.3, -23.6], 1.75, { depth: 1, skin: 'toy', feet: [[0, 0, 1]] });
  const step = k.sponge([-9.8, 32.3, -23.6], [1.5], { dry: 0.7, full: 2.9, spring: 2.2, w: 1 }); k.tap([-9.8, 41, -23.6], step, { on: true, rate: 0.42 }); step.dripped = true;
  k.trail([-9.8, 35.4, -23.6], [-5.2, 35.9, -23.2], 3, 1);
  // ---- drops that fall upward
  const drops = (x, y, z, to) => k.thing({ view: 'updrip', at: { x, y, z }, to });
  k.round([-23.9, 33, -24.1], 2, { depth: 1, skin: 'toy', feet: [[0, 0, 0.9]] }); k.sponge([-24.1, 33, -24.1], [1.25], { kind: 'bale', dry: 1, spring: 5.4 }); drops(-24.1, 34, -24.1, 41.4); k.trail([-24.1, 36, -24.1], [-24.1, 39, -24.1], 3);
  k.deck([-28.8, 38, -22.6], 4.6, 5, { depth: 0.9, skin: 'toy' }); k.decor('hung', [-28.8, 38, -22.6], { w: 3.9, d: 4.2 }); k.sponge([-29.2, 38, -21.4], [1.2], { kind: 'bale', dry: 1, spring: 5.4 }); drops(-29.2, 39, -21.4, 46.6);
  k.zone([-27, 36, -23.5], 3.2, { look: k.N + 0.35, pitch: 0.24, dist: 14, lift: 2.4 });
  k.deck([-25.6, 43, -16.6], 6, 6, { depth: 1.2, skin: 'toy' }); k.decor('hung', [-25.6, 43, -16.6], { w: 5.2, d: 5.2 }); k.zone([-25.6, 43, -16.6], 4, { look: k.N - 0.55, pitch: 0.2, dist: 14, lift: 1.6 });
  k.friend('drip', [-27, 43, -15.4], { yaw: 0.6 }); k.ring([-25.6, 43, -17], 1.7, 7);
  k.cable([[-23.4, 47, -17.2], [-18.6, 44, -17.2], [-14, 41.6, -17.8], [-9.4, 39.8, -19.9]], { speed: 13 });
  k.route({ run: [0, -4] }, { jump: [0, -13] }, { run: [-2.8, -14.4] }, { jump: [-8, -14] }, { jump: [-10.6, -15.8], bounce: true }, { fly: [-15.4, -12.6] }, { run: [-17.4, -13.6] }, { jump: [-17, -23.4] }, { run: [-14.6, -23.8] },
    { jump: [step.x, step.z] }, { wait: () => step.solid.top > 34.6 && step.w > 0.8, max: 8 }, { jump: [-4, -23.2] }, { run: [-1, -23] });
  void up;
}
