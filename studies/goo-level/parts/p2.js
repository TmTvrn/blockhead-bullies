// 2. Stepping sponges. One idea after the other on the canal: floats that sink under him · a soaked sponge squirts its neighbour full, and that opens a sluice · floats that drift · a calm island
// with somebody on it · a raft and two bars to hop · a hook · the scale. Every set piece finds back to its beginning by itself, or stays open for good.
//   secrets: a lone float ferries from the sluice island out to a grotto in the west (a little one); the second bar over the raft is a pipe one can walk, to the round island in the middle (beads, cable).
export default function (k) {
  const { L } = k, Y = 33.6, { max, min, hypot } = Math;
  k.part('p2', 'Stepping sponges');
  k.deck([0, 35.6, -23], 11, 9, { depth: 2.4, skin: 'toy', feet: [[-3, 0, 1.4], [3, 0, 1.4]], down: 24.5 });
  k.check('Stepping sponges', [0, 35.6, -23], k.N, 5);
  const pool = k.pool({ poly: [[-24, -27.8], [27, -27.8], [27, -79], [-28, -79], [-28, -46.5], [-40, -46.5], [-40, -31.5], [-24, -31.5]], y: Y, deep: 5, over: 60 });
  const f = (x, z, r = 1.45, o = {}) => k.sponge([x, Y, z], [r], { kind: 'float', pool, ...o });
  // ---- 1. they drink and go down
  k.zone([0, 35, -27], 7, { look: k.N, pitch: 0.36, dist: 14, lift: 1 });
  f(0, -30.6, 1.75, { drink: 3 }); f(2.8, -34.5, 1.6, { drink: 2.6 }); f(-0.8, -37.6, 1.45, { drink: 2.2 }); f(-5.2, -38.8, 1.45);
  k.gem(0, 34.6, -30.6); k.gem(2.8, 34.6, -34.5); k.gem(-0.8, 34.6, -37.6); k.gem(-5.2, 34.6, -38.8);
  // ---- 2. what leaves one lands in the other. The glass pot is a jack: its sponge lifts the shutter
  const [X, W] = [-12.5, -43]; k.deck([X, 35, -41.5], 8, 12, { depth: 2, skin: 'toy', feet: [[0, 3, 1.3], [0, -3, 1.3]] }); k.zone([X + 1, 35, -39.5], 5, { look: k.N + 0.12, pitch: 0.32, dist: 13.5, lift: 1.4 });
  k.wall([X - 2.9, 35, W], 2.2, 5.8, 0.9, { skin: 'sluice', side: -1 }); k.wall([X + 2.9, 35, W], 2.2, 5.8, 0.9, { skin: 'sluice', side: 1 });
  const jack = k.sponge([X + 2.7, 35.1, W + 1.55], [0.78], { dry: 0.8, full: 3.1, punch: false, on: true }), pot = k.solid('hidden', [X + 2.7, 41, W + 1.55], k.disc(1, 20), 6, { slick: true });
  const giver = k.sponge([X - 2.4, 35, W + 3.4], [1.15], { dry: 0.9, full: 2.2, w: 1, spring: 3.6, aim: jack }), feed = k.tap([X - 2.4, 41.5, W + 3.4], giver, { rate: 0.34 });
  const shutter = k.solid('shutter', [X, 40.2, W], k.rect(3.7, 0.4), 4.4, { move: true, slick: true });
  k.thing({ view: 'sluice', at: { x: X, y: 35, z: W }, jack, giver, shutter, pot, open: 0, before(_, dt) { const y = shutter.top; feed.on = giver.w < 0.98; shutter.top = 35 + jack.h + 0.1 + 4.4; k.moved(shutter, shutter.x, y, shutter.z, dt); if (!this.open && jack.w > 0.4) { this.open = 1; L.emit('sluice', { x: X, y: 37, z: W }); } }, marks: null });
  k.trail([X, 35, W + 1.4], [X, 35, W - 3.2], 4);
  // ---- a lone float goes west
  k.sponge([-19, Y, -38.4], [1.6], { kind: 'float', pool, drink: 16, dryIn: 2, path: [[-18.9, -38.4], [-29.6, -39.4]], leg: 6.5, tint: 'pale' }); k.trail([-20.6, 34.7, -38.5], [-28.4, 34.7, -39.3], 4, 0.4);
  k.round([-35, 35.2, -39.4], 3.7, { depth: 1.6, skin: 'toy', feet: [[0, 0, 1.2]] }); k.zone([-34, 35, -39.4], 5, { look: k.W + 0.25, pitch: 0.26, dist: 12.5, lift: 0.8 }); k.decor('grotto', [-35, 35.2, -39.4]);
  k.friend('sud', [-36.6, 35.2, -38.6], { yaw: 1.3, jar: true }); k.ring([-34.6, 35.2, -39.8], 1.7, 8);
  // ---- 3. they drift
  k.zone([-16, 35, -51], 5, { look: k.N + 0.25, pitch: 0.42, dist: 14 });
  f(-14, -51.3, 1.6, { path: [[-16.8, -51], [-10.6, -51.6]], leg: 3.4, drink: 4 }); f(-18, -55.2, 1.6, { path: [[-15.4, -55.4], [-21.4, -55]], leg: 3.2, drink: 4 });
  // ---- a calm island, and whoever sits on it
  k.round([-21, 35.4, -63], 5.3, { depth: 2, skin: 'toy', feet: [[0, 0, 2]] }); k.check('The calm island', [-21, 35.4, -61.5], k.N - 0.5, 4); k.zone([-20, 35.4, -62], 5, { look: k.N - 0.5, pitch: 0.32, dist: 14.5, lift: 1.6 });
  k.foe('saw', [-22, 35.4, -65.2], { yaw: 0.4, sight: 6.5, body: 'punchy' }); k.ring([-21, 35.4, -63], 3.4, 6);
  // ---- 4. the raft. It waits for him, goes when he stands on it, comes back when he is gone
  const P = [[-13.7, -61.6], [-6.5, -57.6], [3, -55.2], [12, -57.8], [18.6, -63.4]], C = []; for (let i = 0; i < P.length - 1; i++) { const q = (j) => P[max(0, min(P.length - 1, j))]; for (let n = 0; n < 10; n++) { const u = n / 10, c = (a) => { const [p, b, e, d] = [q(i - 1)[a], q(i)[a], q(i + 1)[a], q(i + 2)[a]]; return 0.5 * (2 * b + (e - p) * u + (2 * p - 5 * b + 4 * e - d) * u * u + (3 * b - p - 3 * e + d) * u * u * u); }; C.push([c(0), c(1)]); } } C.push(P.at(-1));
  const far = [0]; for (let i = 1; i < C.length; i++) far.push(far[i - 1] + hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1])); const LONG = far.at(-1);
  const raft = k.deck([P[0][0], 34.9, P[0][1]], 4.4, 4.2, { skin: 'raft', move: true, depth: 0.8, cut: 0.7 });
  k.thing({ view: 'raft', at: { x: 2, y: 34.9, z: -58 }, solid: raft, s: 0, v: 0, idle: 0, dip: 0, dv: 0, line: C, before(_, dt) {
    const on = L.s.hero.floor === raft, air = !on && hypot(L.s.hero.x - raft.x, L.s.hero.z - raft.z) < 3.4 && L.s.hero.state === 'air', px = raft.x, py = raft.top, pz = raft.z; this.idle = on || air ? 0 : this.idle + dt;
    const want = on || (air && this.v > 0.5) ? 5.4 : this.idle > 1.6 ? -7 : 0, room = want > 0 ? LONG - this.s : this.s; this.v += max(-7 * dt, min(4.5 * dt, Math.sign(want) * min(Math.abs(want), Math.sqrt(2 * 3.6 * max(0, room)) + 0.02) - this.v)); this.s = max(0, min(LONG, this.s + this.v * dt)); if ((this.s === 0 && this.v < 0) || (this.s === LONG && this.v > 0)) this.v = 0;
    let i = 0; while (i < far.length - 2 && far[i + 1] < this.s) i++; const u = (this.s - far[i]) / (far[i + 1] - far[i]); raft.x = C[i][0] + (C[i + 1][0] - C[i][0]) * u; raft.z = C[i][1] + (C[i + 1][1] - C[i][1]) * u;
    this.dv += ((on ? -0.1 : 0) - this.dip) * 60 * dt - this.dv * 5 * dt; this.dip += this.dv * dt; raft.top = 34.9 + this.dip + 0.03 * Math.sin(L.time * 1.7); k.moved(raft, px, py, pz, dt);
  } });
  k.on('land', (e) => { const t = L.things.find((o) => o.solid === raft); if (L.s.hero.floor === raft) t.dv -= min(1.4, e.power * 0.09); });
  k.solid('bar', [-4.6, 35.85, -57], k.rect(0.7, 11), 0.7, { d: 11 }); k.solid('bar', [4, 35.85, -53.6], k.rect(0.7, 15), 0.7, { d: 15, pipe: true });
  k.zone([-4, 35, -58], 7, { look: k.N - 0.62, pitch: 0.34, dist: 15, lift: 1 }); k.zone([10, 35, -59], 6, { look: k.N - 0.3, pitch: 0.36, dist: 15, lift: 1 });
  k.gem(-4.6, 36.6, -57); k.gem(4, 36.6, -55.2); k.trail([4, 35.9, -52.6], [4, 35.9, -47.6], 3); k.trail([9, 35.2, -56.6], [14, 35.2, -59.2], 3, 0.8);
  // ---- the round island at the end of the pipe
  k.round([4, 35.85, -43.2], 3.3, { depth: 1.6, skin: 'toy', feet: [[0, 0, 1.1]] }); k.zone([4, 35.85, -44], 2.4, { look: k.N - 0.2, pitch: 0.26, dist: 13, lift: 1.4 }); k.decor('pod', [4, 35.85, -43.2]); k.ring([4, 35.85, -43.2], 1.9, 8);
  const gum = k.thing({ view: 'gum', at: { x: 2.4, y: 35.85, z: -41.9 }, left: 5, shake: 0, tick(_, dt) { this.shake = max(0, this.shake - dt * 2); } }); k.round([2.4, 37.6, -41.9], 0.62, { skin: 'hidden', depth: 1.75, slick: true });
  gum.target = k.target({ x: 2.4, y: 35.85, z: -41.9, r: 0.6, h: 1.9, kind: 'gum', hit() { gum.shake = 1; if (gum.left > 0) { const i = gum.left--, a = 0.2 + i * 0.5; k.gem(2.4 + 1.7 * Math.sin(a), 35.85, -41.9 - 1.7 * Math.cos(a)); L.emit('gum', { x: 2.4, y: 36.6, z: -41.9, n: i }); } } });
  k.cable([[3.6, 40.3, -44.8], [2.4, 39.7, -51], [2.4, 39, -57], [3.2, 38.4, -62.6]], { speed: 13 });
  // ---- 5. the hook
  k.deck([20, 35.4, -69.6], 6.4, 7.4, { depth: 1.8, skin: 'toy', feet: [[0, 0, 1.3]] }); k.zone([19, 35.4, -69.6], 5, { look: k.W - 0.55, pitch: 0.22, dist: 14, lift: 2 });
  k.hook(11.9, 40.7, -70.8, { view: 'crane', mast: [21.6, 35.4, -72.2] }); k.round([21.6, 41.6, -72.2], 0.6, { skin: 'hidden', depth: 6.2, slick: true }); k.trail([15.4, 36.2, -70.3], [8.6, 36.2, -71.2], 5, -1);
  // ---- 6. the scale. Left: a sponge under a tap. Punch it, and all of it lands in the right one: that pan sinks, his own rises
  k.deck([0, 35, -72.5], 14, 10, { depth: 2, skin: 'toy', feet: [[-4, 0, 1.4], [4, 0, 1.4]] }); k.check('The scale', [4.4, 35, -70.2], k.N, 6);
  k.round([0, 37, -74], 0.95, { skin: 'hidden', depth: 2, slick: true });
  k.zone([0, 35, -73], 7, { look: k.N, pitch: 0.24, dist: 16, lift: 3 }); k.zone([-3.4, 43, -75], 3, { look: k.N - 0.1, pitch: 0.3, dist: 15, lift: 1.4 });
  const [LO, HI] = [35.3, 43], left = k.deck([-3.4, LO, -74], 4, 4, { skin: 'dish', move: true, depth: 0.5, cut: 1.1 }), right = k.deck([3.4, HI, -74], 4, 4, { skin: 'dish', move: true, depth: 0.5, cut: 1.1 });
  const B = k.sponge([3.4, HI, -74], [1.15], { dry: 0.8, full: 1.9, spring: 3 }), A = k.sponge([-3.4, LO, -75], [0.85], { dry: 0.8, full: 1.8, w: 1, spring: 3 });
  A.aim = B; const tap = k.tap([-3.4, 51.6, -75], A, { rate: 0.5 });
  k.thing({ view: 'scale', at: { x: 0, y: 35, z: -74 }, left, right, u: 0, v: 0, sway: 0, sv: 0, LO, HI, danger: (h) => Math.abs(h.z + 74) < 3 && Math.abs(h.x) < 6 && h.y > 35.1, before(_, dt) {
    const h = L.s.hero, on = h.floor === left || h.floor === A.solid, py = left.top, qy = right.top; tap.on = this.u < 0.05 && A.w < 0.98; B.leak = on ? 0 : 0.26;
    // A little in it already shows: the pan twitches. Enough in it, and it goes all the way.
    const to = B.w > 0.34 ? 1 : B.w * 0.25, was = this.u; this.v += (max(-0.42, min(0.42, (to - this.u) * 2.2)) - this.v) * min(1, dt * 5); this.u = max(0, min(1, this.u + this.v * dt)); if (this.u > 0.995 && to === 1) { this.u = 1; this.v = 0; }
    if (was < 1 && this.u === 1) L.emit('scale', { x: -3.4, y: HI, z: -74, up: true }); this.sv += (-this.sway * 40 - this.sv * 2.4 + (this.v - (this.last ?? 0)) / dt * 0.5) * dt; this.sway += this.sv * dt; this.last = this.v;
    left.top = LO + (HI - LO) * this.u; right.top = HI - (HI - LO) * this.u; A.y = left.top; B.y = right.top; k.moved(left, left.x, py, left.z, dt); k.moved(right, right.x, qy, right.z, dt);
  } });
  k.trail([-3.4, 39, -73.4], [-3.4, 42, -73.4], 3); k.trail([-3.4, 43.2, -76.2], [-3.2, 43.2, -79.4], 3, 0.9);
  const at = (z) => () => L.sponges.find((s) => s.path && s.path[0][1] === z), aboard = { *[Symbol.iterator]() { yield raft.x - 0.6; yield raft.z; } }, hop = { jump: () => [raft.x + 1.3, raft.z], ty: 34.9, now: true, when: () => L.s.hero.age > 0.06 }, gone = () => Math.abs(raft.x - P[0][0]) < 0.4;
  k.route({ run: [0, -26.5] }, { jump: [0, -30.6] }, { jump: [2.8, -34.5] }, { jump: [-0.8, -37.6] }, { jump: [-5.2, -38.8] }, { jump: [-10, -38.6] }, { run: [X - 0.7, W + 4.4] }, { punch: () => giver, until: () => jack.w > 0.5 }, { wait: () => shutter.top > 41.4 }, { run: [X, W + 1.8] }, { run: [X, W - 3.6] },
    { chase: at(-51) }, { chase: at(-55.4) }, { jump: [-20.6, -61] }, { fight: 12 }, { run: [-17.6, -62.4], max: 9 }, { wait: gone }, { jump: [-13.7, -61.6] }, { run: aboard, until: () => raft.x > -6 }, hop, { run: aboard, until: () => raft.x > 2.6 }, hop, { run: aboard, until: () => raft.x > 18.2 },
    { jump: [19, -68] }, { hook: [11.9, 40.7, -70.8], to: [3.4, -70.6] }, { run: [-3.2, -70.6] }, { run: [-3.4, -73] }, { wait: () => A.w > 0.9 }, { punch: () => A, until: () => B.w > 0.34 }, { wait: () => left.top > 42.6 }, { jump: [-3.4, -80.5] });
}
