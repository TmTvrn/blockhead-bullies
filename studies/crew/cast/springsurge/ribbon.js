// The spring: ONE band of blued steel, 26 units long, from the arbor in his middle to the tip on the floor. Nothing is ever added or taken away:
// what lies outside is missing inside. `lay()` works out its middle line from how far he is wound and how much of it is out; `draw()` hangs the steel on it.
// Measured along the band: s = 0 is the tip outside, s = LONG the end on the arbor. d = how far a spot is out of the slot (below 0: inside).
import * as T from 'three';
const { sin, cos, PI, min, max, sqrt, atan2, acos, hypot, floor } = Math, mix = (a, b, k) => a + (b - a) * k, soft = (u) => { u = min(1, max(0, u)); return u * u * (3 - 2 * u); };
export const LONG = 26, WIDE = 0.85, THICK = 0.13, FLOOR = THICK / 2 + 0.012, R0 = 0.4, WALL = 1.36; // half width; arbor and wall of the drum
const RINGS = 280, STEP = 0.05, WAVE = 2.4, NEAR = 7.2;
// The cut through the band: [x, y, nx, ny, bright]. The edges are ground, the faces blued.
const w = WIDE, h = THICK / 2, e = 0.075, CUT = [];
for (const s of [1, -1]) for (const [a, b, c] of [[-w, -w + e, 1], [-w + e, w - e, 0], [w - e, w, 1]]) CUT.push([[a * s, h * s, 0, s, c], [b * s, h * s, 0, s, c]]);
for (const s of [1, -1]) CUT.push([[w * s, h * s, s, 0, 1], [w * s, -h * s, s, 0, 1]]);
const M = CUT.length * 2;

// Turns of the spring when it leans against the wall and nobody winds it.
const run = (R) => { const far = hypot(2.0, 1.7); return sqrt(far * far - R * R); };
export const loose = (out) => max(0, LONG - out - run(WALL)) / (PI * (WALL + R0));

export function makeRibbon() {
  const n = RINGS * M, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = [], dark = new T.Color('#2453a8'), bright = new T.Color('#c9cdd2'), c = new T.Color();
  for (let i = 0; i < RINGS; i++) { const t = 0.92 + 0.13 * sin(i * 0.31) * sin(i * 0.117 + 1) + (i % 16 === 0 ? 0.35 : 0); CUT.flat().forEach((q, j) => { c.copy(q[4] ? bright : dark).multiplyScalar(q[4] ? 1 : t).toArray(C, (i * M + j) * 3); }); if (i) for (let j = 0; j < M; j += 2) { const a = (i - 1) * M + j, b = i * M + j; I.push(a, a + 1, b, a + 1, b + 1, b); } }
  for (const [i, turn] of [[0, 1], [RINGS - 1, 0]]) { const a = i * M, q = [a, a + 5, a + 6, a + 11]; I.push(...(turn ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]]), ...(turn ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]])); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(I);
  const mesh = new T.Mesh(g, new T.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.82, roughness: 0.3, clearcoat: 0.12, clearcoatRoughness: 0.3, envMapIntensity: 1.25, side: T.DoubleSide })); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;

  const mid = Array.from({ length: RINGS }, () => new T.Vector3()), side = Array.from({ length: RINGS }, () => new T.Vector3());
  const O = new Float32Array(2 * (LONG / STEP + 8)), B = new Float32Array(2 * 400), p0 = new T.Vector3(), X = new T.Vector3(), v = new T.Vector3(), t = new T.Vector3(), u = new T.Vector3(), H = O.slice(), info = { R: WALL, turns: 0, tip: new T.Vector3(), roll: new T.Vector3(), r: 0 };
  const at = (A, d, q) => { d = max(0, d) / STEP; const i = min(floor(d), A.length / 2 - 2), k = d - i; q[0] = mix(A[i * 2], A[i * 2 + 2], k); q[1] = mix(A[i * 2 + 1], A[i * 2 + 3], k); return q; };
  // Rolls up what is left of the band, from step i on, tight around itself.
  function curl(A, i, end, r0, pitch, heading) { let z = A[i * 2], y = A[i * 2 + 1], a = heading; const all = (end - i) * STEP, R = sqrt(r0 * r0 + (all * pitch) / PI); info.r = R; info.roll.set(0, y + cos(a) * R, z - sin(a) * R); for (let k = i + 1; k <= end; k++) { const left = (end - k) * STEP, r = sqrt(r0 * r0 + (left * pitch) / PI); a += (STEP / r) * 0.5; z += cos(a) * STEP; y += sin(a) * STEP; a += (STEP / r) * 0.5; A[k * 2] = z; A[k * 2 + 1] = y; } }

  // o: out (length outside), q (of it lies unrolled), wind (turns more than loose), zf (where it meets the floor), air 0..1 (straight ahead instead), up (slope in the air),
  //    wave [height, phase], pile 0..1 (falls in folds), free 0..1 (its end has left him), raise 0..1 (that end stands up and curls), tight 0..1 (the roll),
  //    wild 0..1 (the whole spring jumps loose), at: [x, y, z, r] of it then. `body`: his matrix, `slot`: the slot in his space.
  function lay(o, body, slot, yaw) {
    p0.copy(slot).applyMatrix4(body); X.set(1, 0, 0).transformDirection(body); const out = min(LONG, o.out), end = Math.round(out / STEP), q = min(o.q, out), Y = max(p0.y, FLOOR), zf = o.zf, [amp, ph] = o.wave, pile = o.pile;
    // The way it would lie if it never curled: over the lip, down, and along the floor.
    let len = 0, k = 1; B[0] = 0; B[1] = Y; const need = q + STEP * 2; let lz = 0, ly = Y;
    for (let i = 1; len < need && i < 4000; i++) {
      const g = i * 0.02; let z, y; if (g <= 1) { const a = 1 - g; z = 3 * a * a * g * min(0.42, zf * 0.4) + 3 * a * g * g * zf * 0.52 + g * g * g * zf; y = a * a * a * Y + 3 * a * a * g * Y + 3 * a * g * g * FLOOR + g * g * g * FLOOR; } else { z = zf + (g - 1) * 2.4; y = FLOOR; }
      if (amp > 0) { const en = soft((z - 0.7) / 1.4); y += amp * en * (0.5 - 0.5 * cos(z * 2.3 - ph)); } if (o.air > 0) { const s = (i * 0.045); z = mix(z, s, o.air); y = mix(y, Y + o.up * s - 0.012 * s * s, o.air); } y = max(y, FLOOR);
      const dl = hypot(z - lz, y - ly); while (len + dl >= k * STEP && k * STEP <= need + STEP) { const f = (k * STEP - len) / dl; O[k * 2] = mix(lz, z, f); O[k * 2 + 1] = mix(ly, y, f); k++; } len += dl; lz = z; ly = y;
    } O[0] = 0; O[1] = Y;
    const i0 = min(end, max(1, Math.round(q / STEP)));
    if (pile <= 0) curl(O, i0, end, 0.17, mix(0.25, 0.165, o.tight), atan2(O[i0 * 2 + 1] - O[i0 * 2 - 1], O[i0 * 2] - O[i0 * 2 - 2]));
    else { let z = O[i0 * 2], y = O[i0 * 2 + 1]; const y0 = FLOOR; y = mix(y, y0, soft(pile * 4)); for (let j = i0 + 1; j <= end; j++) { const d = (j - i0 - 0.5) * STEP, a = 2.07 * pile * (1 - 0.06 * sin(d * 0.9)) * soft(d / 0.5 + 0.2) * sin((d * 2 * PI) / WAVE); z += cos(a) * STEP; y += sin(a) * STEP; O[j * 2] = z; O[j * 2 + 1] = max(FLOOR, y); } info.r = 0; }
    // Out for good: it lies in folds, or the end nearest to him stands up like a blanket.
    if (o.free > 0) {
      const g0 = Math.round(NEAR / STEP), gz = 4.25 + o.push, sag = 2.07 * o.sag; H[g0 * 2] = gz; H[g0 * 2 + 1] = FLOOR; let z = gz, y = FLOOR; for (let j = g0 + 1; j <= LONG / STEP; j++) { const d = (j - g0 - 0.5) * STEP, a = sag * (1 - 0.06 * sin(d * 0.9)) * sin((d * 2 * PI) / WAVE); z += cos(a) * STEP; y += sin(a) * STEP; H[j * 2] = z; H[j * 2 + 1] = max(FLOOR, y); }
      z = gz; y = FLOOR; const F0 = 0.4, r1 = 0.8, UP = 2.6 + 0.2 * o.tall, e1 = F0 + (r1 * PI) / 2, e2 = e1 + UP, rest = NEAR - e2; let turn = 0;
      for (let j = g0 - 1; j >= 0; j--) { const d = (g0 - j - 0.5) * STEP; if (d > F0 && d <= e1) turn += STEP / r1; else if (d > e1 && d <= e2) turn += 0.04 * STEP; else if (d > e2) turn += STEP / sqrt(0.04 + (max(0, rest - (d - e2)) * 0.27) / PI); const a = PI - mix(sag * sin((d * 2 * PI) / WAVE), turn, o.raise); z += cos(a) * STEP; y += sin(a) * STEP; H[j * 2] = z; H[j * 2 + 1] = max(FLOOR, y); }
    }
    // Inside: from the slot straight to the coil, then round and round to the arbor.
    const inside = LONG - out, sz = slot.z, sy = slot.y, far = hypot(sz, sy); let R = WALL, r = R0, L = 0, T0 = 0, turns = 0; for (let i = 0; i < 4; i++) { T0 = sqrt(max(0.01, far * far - R * R)); L = max(0, inside - T0); turns = max(0.02, L / (PI * (WALL + R0)) + o.wind); R = L / (PI * turns) - R0; if (R > WALL) { R = WALL; r = min(WALL - 0.1, max(R0, L / (PI * turns) - WALL)); } R = max(R, R0 + 0.3); } turns = L / (PI * (R + r)); const a1 = atan2(sy, sz) - acos(min(1, R / far)); info.R = R; info.turns = turns;
    const yw = yaw, fz = cos(yw), fx = sin(yw), sx = cos(yw), sz2 = -sin(yw), pt = [0, 0], ph2 = [0, 0];
    for (let i = 0; i < RINGS; i++) {
      const s = (i / (RINGS - 1)) * LONG, d = out - s, c = mid[i], wv = side[i];
      if (d >= 0) {
        at(O, d, pt); c.set(p0.x + fx * pt[0], pt[1], p0.z + fz * pt[0]); const k = soft(d / 0.9); wv.set(mix(X.x, sx, k), mix(X.y, 0, k), mix(X.z, sz2, k));
        if (o.free > 0) { at(H, d, ph2); c.x = mix(c.x, o.lean * soft((NEAR - d) / 3) * o.raise, o.free); c.y = mix(c.y, ph2[1], o.free); c.z = mix(c.z, ph2[0], o.free); wv.lerp(v.set(1, 0, 0), o.free); }
      } else {
        const m = -d; if (m < T0) { const k = m / T0; c.set(0, mix(sy, sin(a1) * R, k), mix(sz, cos(a1) * R, k)); } else { const l = min(L, m - T0), rr = sqrt(max(r * r, R * R - ((R * R - r * r) * l) / max(1e-3, L))), a = a1 - ((R - rr) * 2 * PI * turns) / max(1e-3, R - r); c.set(0, sin(a) * rr, cos(a) * rr); }
        c.applyMatrix4(body); wv.copy(X);
      }
      if (o.wild > 0) { const [x, y, z, big, spin, flat] = o.at, k = i / (RINGS - 1), n = 4.1, rr = mix(big, 0.4, 1 - (1 - k) ** 1.15), a = spin + k * n * 2 * PI * 1; u.set(x + 0.55 * (k - 0.5), max(FLOOR, y + sin(-a) * rr * flat), z + cos(-a) * rr); c.lerp(u, o.wild); wv.lerp(v.set(1, 0.12, 0), o.wild); }
      wv.normalize();
    }
    info.tip.copy(mid[0]); if (info.r > 0) info.roll.set(p0.x + fx * info.roll.z, info.roll.y, p0.z + fz * info.roll.z); return info;
  }
  function draw() {
    for (let i = 0; i < RINGS; i++) {
      t.subVectors(mid[min(RINGS - 1, i + 1)], mid[max(0, i - 1)]); const W = v.copy(side[i]); u.crossVectors(t, W); if (u.lengthSq() < 1e-10) u.set(0, 1, 0); u.normalize(); let o = i * M * 3;
      for (const pair of CUT) for (const [x, y, nx, ny] of pair) { P[o] = mid[i].x + W.x * x + u.x * y; P[o + 1] = mid[i].y + W.y * x + u.y * y; P[o + 2] = mid[i].z + W.z * x + u.z * y; N[o] = W.x * nx + u.x * ny; N[o + 1] = W.y * nx + u.y * ny; N[o + 2] = W.z * nx + u.z * ny; o += 3; }
    } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  }
  return { mesh, lay, draw, info };
}
