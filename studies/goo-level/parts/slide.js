// The way home: a chute that comes out of the slime once it has gone, down through every room he climbed. Then the door.
export default function (k) {
  const { L } = k; k.part('slide', 'All of it runs out');
  // [x, z] of the middle; the height falls evenly with the length.
  const P = [[8.6, -124], [14, -118], [24, -117], [36, -126], [47, -132], [58, -131], [66, -121], [68, -108], [66, -97], [58, -91.5], [44, -90.5], [30, -90.5], [18, -90], [10, -84], [9.5, -72], [10, -56], [11, -40], [10, -26], [5, -14], [-4, -8], [-11, -3]];
  const C = []; for (let i = 0; i < P.length - 1; i++) { const q = (j) => P[Math.max(0, Math.min(P.length - 1, j))]; for (let n = 0; n < 4; n++) { const u = n / 4, f = (a) => { const [p, b, c, d] = [q(i - 1)[a], q(i)[a], q(i + 1)[a], q(i + 2)[a]]; return 0.5 * (2 * b + (c - p) * u + (2 * p - 5 * b + 4 * c - d) * u * u + (3 * b - p - 3 * c + d) * u * u * u); }; C.push([f(0), f(1)]); } } C.push(P.at(-1));
  const far = [0]; for (let i = 1; i < C.length; i++) far.push(far[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1])); const all = far.at(-1), Y = (s) => 85.6 + (31 - 85.6) * (s / all);
  const line = C.map(([x, z], i) => [x, Y(far[i]), z]), V = 15, W = 4.6, parts = [];
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]), dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l, s = k.ramp(a, [b[0] + dx * 0.5, b[1] + ((b[1] - a[1]) / l) * 0.5, b[2] + dz * 0.5], W, { skin: 'chute', on: false, move: true, vx: dx * V, vz: dz * V, i }); parts.push(s);
    for (const side of [-1, 1]) { const o = (W / 2 + 0.15) * side; parts.push(k.ramp([a[0] + dz * o, a[1] + 1.5, a[2] - dx * o], [b[0] + dz * o, b[1] + 1.5, b[2] - dx * o], 0.5, { skin: 'hidden', on: false, slick: true, depth: 2 })); }
    if (i % 4 === 2) { const w = Math.sin(i * 1.7) * 1.3, g = k.gem(a[0] + dz * w, a[1], a[2] - dx * w); g.late = true; }
  }
  k.chute = { line, parts, wide: W, speed: V }; L.chute = k.chute;
  k.on('drain', () => L.later(3, () => { for (const p of parts) p.on = true; L.flags.chute = true; for (const z of L.zones) if (z.chute) z.r = 5; L.emit('chute', { x: line[0][0], y: line[0][1], z: line[0][2] }); }));
  k.deck([-16, 28.6, 1], 12, 12, { depth: 3, skin: 'deck' });
  for (let i = 3; i < line.length; i += 7) { const a = line[i], b = line[Math.min(line.length - 1, i + 2)]; const v = k.zone(a, -999, { look: Math.atan2(b[0] - a[0], b[2] - a[2]), pitch: 0.36, dist: 15 }); v.chute = true; }
  k.zone([-15, 28.6, 1], 5, { look: k.W, pitch: 0.36, dist: 14 });
  k.thing({ view: 'goal', at: { x: -19.5, y: 28.6, z: 2 }, yaw: Math.PI / 2, tick() { const h = L.s.hero; if (L.flags.drained && !L.won && Math.hypot(h.x + 19, h.z - 2) < 2.2 && Math.abs(h.y - 28.6) < 2 && h.state === 'ground') L.win(); } });
  k.route({ wait: () => L.flags.chute, max: 12 }, { run: [7.2, -125.8] }, { jump: [line[1][0], line[1][2]] }, { ride: line.slice(2), until: () => L.s.hero.y < 29.2 && L.s.hero.x < -9 }, { run: [-19, 2], until: () => L.won });
}
