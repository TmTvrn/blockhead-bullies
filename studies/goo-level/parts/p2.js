// 2. Stepping sponges. They float while they are dry, drink under his boots and go down. Then the scale: what leaves one sponge weighs in the other.
export default function (k) {
  const { L } = k;
  k.part('p2', 'Stepping sponges');
  k.deck([0, 35.6, -23], 11, 9, { depth: 10 });
  k.check('Stepping sponges', [0, 35.6, -23], k.N, 5);
  const pool = k.pool({ x: 0, z: -53.5, w: 30, d: 52, y: 33.6, deep: 5, over: 60 });
  k.zone([0, 35, -34], 9, { look: k.N, pitch: 0.42, dist: 14 });
  const f = (x, z, o = {}) => k.sponge([x, 33.6, z], [1.45], { kind: 'float', pool, ...o });
  f(0, -30.2); f(1.8, -34.6); f(-1.4, -39); f(0.6, -43.2);
  k.trail([0, 34.6, -30.2], [0.6, 34.6, -43.2], 4);
  k.round([0, 35, -49], 3.6, { depth: 6 });
  f(0, -55.4, { path: [[-3, -55.4], [3, -55.4]], leg: 3, drink: 4 }); f(0, -60, { path: [[3, -60], [-3, -60]], leg: 3, drink: 4 }); f(0, -64.4, { path: [[-2.4, -64.4], [2.4, -64.4]], leg: 2.6, drink: 4 });
  k.zone([0, 35, -58], 8, { look: k.N, pitch: 0.46, dist: 14 });
  // ---- the scale
  k.deck([0, 35, -72.5], 14, 10, { depth: 6 });
  k.zone([0, 35, -73], 7, { look: k.N, pitch: 0.34, dist: 15, lift: 2 });
  const [LO, HI] = [35.3, 43], left = k.deck([-3.4, LO, -74], 3.8, 3.8, { skin: 'pan', move: true, depth: 0.5 }), right = k.deck([3.4, HI, -74], 3.8, 3.8, { skin: 'pan', move: true, depth: 0.5 });
  const B = k.sponge([3.4, HI, -74], [1.1], { kind: 'post', dry: 0.8, full: 1.9, spring: 3 }), A = k.sponge([-3.4, LO, -75], [0.85], { kind: 'post', dry: 0.8, full: 1.8, w: 1, spring: 3 });
  A.aim = B; const tap = k.tap([-3.4, 39.6, -75], A, { rate: 0.4 });
  k.thing({ view: 'scale', at: { x: 0, y: 35, z: -74 }, left, right, u: 0, danger: (h) => Math.abs(h.z + 74) < 3 && Math.abs(h.x) < 6 && h.y > 35.1, before(_, dt) {
    const on = L.s.hero.floor === left, py = left.top, qy = right.top; tap.on = this.u < 0.02 && A.w < 0.98; B.leak = on ? 0 : 0.3;
    const to = B.w > 0.5 ? 1 : 0; this.u += Math.max(-dt / 2.6, Math.min(dt / 2.6, to - this.u)); const e = k.ease(this.u);
    left.top = LO + (HI - LO) * e; right.top = HI - (HI - LO) * e; A.y = left.top; B.y = right.top; k.moved(left, left.x, py, left.z, dt); k.moved(right, right.x, qy, right.z, dt);
  } });
  k.route({ run: [0, -26.5] }, { jump: [0, -30.2] }, { jump: [1.8, -34.6] }, { jump: [-1.4, -39] }, { jump: [0.6, -43.2] }, { jump: [0, -48] }, { run: [0, -51.8] },
    { chase: () => L.sponges.find((s) => s.z === -55.4) }, { chase: () => L.sponges.find((s) => s.z === -60) }, { chase: () => L.sponges.find((s) => s.z === -64.4) }, { jump: [0, -70] },
    { run: [-3.4, -70.6] }, { jump: [-3.4, -73] }, { wait: () => A.w > 0.9 }, { punch: () => A, until: () => B.w > 0.5 }, { wait: () => left.top > 42.6 }, { jump: [-3.4, -80.5] });
}
