// Part 6, the last round: he steps on the first loose grate and the seam behind him gives way. One lid after the other pops off the wall, a jet comes out of every hole, and what he
// just stood on drops. A cork on a jet of its own lifts him over the worst of it. Whoever falls starts again at the ledge with the checkpoint, and everything hangs in its place again.
//   place on the round = p degrees from that ledge, the way he climbs (deg = -300 - p)
//   thing 'seams' { seams: [{ x, y, z, yaw, p, warn 0..1, k 0..1 how strong, t since it popped }], p how far it has burst, go }     thing 'loose' { solid, yaw, shake 0..1 }
// Events: seam { n } a lid pops, sag a grate drops, hiss.
export function chase(k, { X, Z, R, A, at, xz, step, view, spout }) {
  const { L } = k, { sin, cos, min, max, abs, hypot, atan2, PI } = Math, D = (p) => -300 - p, END = 134, hero = () => L.s.hero;
  const HIGH = [[-20, 81], [17, 81], [31, 82], [54, 83], [77, 83.8], [100, 84.2], [121, 85.4], [146, 85]], high = (p) => { let i = 0; while (i < HIGH.length - 2 && p > HIGH[i + 1][0]) i++; const [a, b] = [HIGH[i], HIGH[i + 1]]; return a[1] + (b[1] - a[1]) * max(0, min(1, (p - a[0]) / (b[0] - a[0]))); };
  const where = (h) => { const p = (((-300 - (atan2(h.x - X, h.z - Z) * 180) / PI) % 360) + 360) % 360; return p > 300 ? p - 360 : p; };
  const first = step(D(0), 81, 7.6), check = k.check('The last round', at(D(-4), 12.4, 81), k.S, 4); k.trail(at(D(-8), 12.4, 81), at(D(8), 12.4, 81), 3);
  const last = step(D(146), 85, 5.2); k.sponge(at(D(147), 12.4, 85), [1.2], { kind: 'bale', dry: 0.9, spring: 4.6 });
  const seams = []; for (let p = 13; p < END; p += 9.3) { const [x, z] = xz(D(p), R); seams.push({ p, x, y: high(p) + 1, z, yaw: A(D(p)), warn: 0, k: 0, t: 0, n: seams.length }); }
  const run = k.thing({ view: 'seams', at: { x: X, y: 83, z: Z }, always: true, seams, p: 0, go: false, done: false, tick(_, dt) {
    const h = hero(), ph = where(h), up = h.y > 79.5 && hypot(h.x - X, h.z - Z) < 17, weak = L.flags.guzzler || L.flags.drained;
    if (h.state === 'ground' && (h.floor === first || !up)) { this.go = this.done = false; this.p = 0; }
    if (!this.go && !this.done && !weak && up && h.state === 'ground' && ph > 20 && ph < 128) { this.go = true; this.p = 4; L.emit('gurgle', { x: h.x, y: h.y, z: h.z, n: 4 }); }
    if (this.go && (h.floor === last || h.y > 86.9 && ph > 100)) { this.go = false; this.done = true; }
    // Never far behind, never quite there: the nearer it comes the slower it is. Only who stands still is caught.
    if (this.go || this.done) this.p = min(END, this.p + (this.done ? 5 : max(1.5, min(5.4, (ph - this.p) * 0.13))) / 0.2164 * dt);
    for (const s of seams) {
      const open = (this.go || this.done) && this.p > s.p && !L.flags.drained; s.warn = open || !(this.go || this.done) ? 0 : max(0, min(1, 1 - (s.p - this.p) / 20)); if (!open) { s.k = max(0, s.k - dt * 3); s.t = 0; continue; }
      if (!s.t) L.emit('seam', { x: s.x + sin(s.yaw), y: s.y, z: s.z + cos(s.yaw), n: s.n }); s.t += dt; const to = this.done ? 0.35 : s.t < 2.6 ? 1 : 0.6; s.k += (to - s.k) * min(1, dt * 12); if (this.done || !this.go) continue;
      const dx = h.x - s.x, dz = h.z - s.z, d = dx * sin(s.yaw) + dz * cos(s.yaw), b = dx * cos(s.yaw) - dz * sin(s.yaw); if (d > -0.5 && d < 5 && abs(b) < 0.65 && h.y - s.y > -2 && h.y - s.y < 0.6) { const [x, z] = xz(D(ph - 9)); k.hurt({ x, z }, { push: 6.5 }); }
    }
  }, danger: (h) => run.go && h.y > 79.5 && h.y < 88 && where(h) > 20 && where(h) < 132 });
  const loose = (p, w = 3.2) => { const y = high(p), s = step(D(p), y, w, { skin: 'loose', move: true }), o = k.thing({ view: 'loose', at: { x: s.x, y, z: s.z }, solid: s, yaw: A(D(p)), t: 0, shake: 0, before(_, dt) {
    const was = s.top, drop = (run.go || run.done) && run.p > p + 5; this.shake = drop ? 0 : run.go ? max(0, min(1, 1 - (p + 5 - run.p) / 22)) : 0;
    if (drop) { if (!this.t) L.emit('sag', { x: s.x, y, z: s.z }); this.t += dt; if (this.t < 1.6) s.top -= this.t * 30 * dt; s.on = this.t < 0.2; }
    else { if (this.t) { s.top = max(y - 6, s.top); s.on = true; this.t = 0; } s.top += (y - (hero().floor === s ? 0.1 : 0) - s.top) * min(1, dt * 6); } k.moved(s, s.x, was, s.z, dt); } }); k.gem(...at(D(p), 12.4, y + 0.4)); return o.solid; };
  for (const p of [31, 54, 77, 121]) loose(p);
  // The cork waits low, and shoots up as soon as he is on it.
  const [cx, cz] = xz(D(100), 12.8), low = 84.2, cork = k.round([cx, low, cz], 1.7, { skin: 'cork', move: true, depth: 0.8 }); let on = 0, idle = 9, u = 0;
  k.thing({ view: 'spout', at: { x: cx, y: 81, z: cz }, solid: cork, foot: 80.2, before(_, dt) { const h = hero(), was = cork.top, stood = h.floor === cork, over = h.state === 'air' && hypot(h.x - cx, h.z - cz) < 2.4 && h.y > cork.top; on = stood ? on + dt : 0; idle = stood || (over && u > 0.2) ? 0 : idle + dt; const go = on > 0.18 || (u > 0.05 && idle < 0.5); if (go && !this.up) L.emit('hiss', { x: cx, y: cork.top, z: cz }); this.up = go;
    u = max(0, min(1, u + (go ? dt / 0.75 : -dt / 1.5))); cork.top += ((L.flags.drained ? 81 : low + 2.6 * k.ease(u) + 0.07 * sin(L.time * 9)) - was) * min(1, dt * 14); k.moved(cork, cx, was, cz, dt); } });
  k.trail(at(D(100), 12.8, low + 1.2), at(D(100), 12.8, low + 4), 3); k.gem(...at(D(111), 12.6, 88.2)); for (const p of [43, 66, 88]) k.gem(...at(D(p), 12.4, high(p) + 1.8)); void spout;
  for (const p of [0, 31, 54, 77]) view(D(p), high(p)); view(D(100), 85.6, 4, { dist: 16 }); view(D(121), 85.4); view(D(146), 85.4, 4, { pitch: 0.36 });
  return { run, first, last, cork, check, D, high, where };
}
