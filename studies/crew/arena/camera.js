// The camera of the arena. The hero and the whole bully stay inside the inner 85 % of the picture, always: that is solved, not steered.
//   const V = makeView({ calm });  V.aspect = w / h   V.tick(dt, A)   V.turn(x, y) by hand   V.zoom   V.cut() start anew
//   V.eye V.dir {x, y, z}   V.yaw V.pitch V.fov (degrees)      V.outside(A, edge = .85) -> how far the worst point of him is outside, 0 = nobody      V.share(A) his height in the picture, 0..1
// How: for a given direction there is exactly one nearest place from which all points fit. The camera wants to stand there, or farther off when he would be too big, and glides.
// Whatever the gliding misses is taken back at once by moving the least bit; since nobody jumps, neither does the picture.
// The direction: over the hero's shoulder, he in front, the bully behind and a little aside. Runs the bully past him, it turns after them, slowly; meanwhile it stands farther off.
// The eye never goes below 1.7 m and never farther than 23 m from the middle: up to there nothing stands but the low wall (floor.js keeps the blocks behind it).
const { sin, cos, tan, atan2, min, max, abs, exp, hypot, sign, PI } = Math, wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)), clamp = (x, a, b) => min(b, max(a, x));
const SOFT = 0.74, HARD = 0.835, SHARE = 0.36, TOP = 9, WIDE = 6.5, LOW = 1.7;
export function makeView({ calm = false } = {}) {
  const pts = new Float32Array(3 * 6000); let n = 0, own = 9, turning = 0, side = 1, fresh = true, cw = 0, cu = 0, cv = 0, tall = 2, by = 0;
  const V = { aspect: 1.6, zoom: 1, yaw: 0.4, pitch: 0.36, fov: 42, tilt: 0, eye: { x: 0, y: 5, z: 12 }, dir: { x: 0, y: 0, z: -1 }, turn(x, y) { V.yaw += x; V.tilt = clamp(V.tilt + y, -0.3, 0.75); own = 0; }, cut() { fresh = true; own = 9; V.tilt = 0; }, tick, outside, share };
  const add = (x, y, z) => { if (n < pts.length) { pts[n++] = x; pts[n++] = y; pts[n++] = z; } };
  // Everybody's outer points. What is thrown very far or high is let go: then his body counts.
  function gather(A, ahead) {
    n = 0; const h = A.stage.hero, x = h.x + h.vx * ahead, z = h.z + h.vz * ahead; for (const [a, c] of [[0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]]) { add(x + a, h.y, z + c); add(x + a, h.y + 1.95, z + c); }
    by = n; const live = A.foes.filter((f) => !f.dead), many = live.filter((f) => !f.ghost), list = many.length ? many : live; for (const f of list) { const from = n; n = f.body.skin.outline(pts, n); let k = from; for (let i = from; i < n; i += 3) if (hypot(pts[i] - f.x, pts[i + 2] - f.z) < WIDE && pts[i + 1] < TOP) { pts[k++] = pts[i]; pts[k++] = max(0, pts[i + 1]); pts[k++] = pts[i + 2]; } n = k; }
    if (!list.length) for (const f of A.foes) { add(f.x, 0, f.z); add(f.x, 1.2, f.z); } return list;
  }
  const R = { x: 0, z: 0 }, U = { x: 0, y: 0, z: 0 }, F = V.dir;
  function basis() { const p = V.pitch, y = V.yaw; F.x = -sin(y) * cos(p); F.y = -sin(p); F.z = -cos(y) * cos(p); R.x = cos(y); R.z = -sin(y); U.x = -sin(y) * sin(p); U.y = cos(p); U.z = -cos(y) * sin(p); }
  const k = [0, 0], lens = () => { V.fov = V.aspect < 1 ? 42 + 16 * min(1, (1 - V.aspect) * 2) : 42; k[1] = tan((V.fov * PI) / 360); k[0] = k[1] * V.aspect; };
  // Bounds for the eye in this direction (u right, v up, w ahead): a + k w <= eye <= b - k w
  const box = { a: 0, b: 0, c: 0, d: 0, w: 0 }; function bounds(share) { const x = k[0] * share, y = k[1] * share; let a = -1e9, b = 1e9, c = -1e9, d = 1e9; for (let i = 0; i < n; i += 3) { const X = pts[i], Y = pts[i + 1], Z = pts[i + 2], u = R.x * X + R.z * Z, v = U.x * X + U.y * Y + U.z * Z, w = F.x * X + F.y * Y + F.z * Z; a = max(a, u - x * w); b = min(b, u + x * w); c = max(c, v - y * w); d = min(d, v + y * w); } Object.assign(box, { a, b, c, d, w: min((b - a) / (2 * x), (d - c) / (2 * y)), x, y }); return box; }
  function tick(dt, A) {
    if (!A.foes.length) return V; lens(); const h = A.stage.hero, cut = fresh; fresh = false; own += dt; const list = gather(A, 0.22), soft = (r) => (cut ? 1 : 1 - exp(-r * dt));
    let x = 0, z = 0, top = 0; for (const f of list.length ? list : A.foes) { x += f.x; z += f.z; top = max(top, f.body.facts.height); } const m = list.length || A.foes.length; x /= m; z /= m; tall += (top - tall) * soft(3);
    // ---- direction
    const dx = h.x - x, dz = h.z - z, d = hypot(dx, dz), e = wrap(atan2(dx, dz) - V.yaw); let goal = 0;
    if (d > 1.3 && own > 2.5) { if (abs(e) > 0.18) side = sign(e); const want = abs(e) > 0.85 ? e - side * 0.62 : abs(e) < 0.24 ? -side * (0.36 - abs(e)) : 0; goal = clamp(want * 1.7, -1, 1) * (calm ? 0.8 : 1.45) * clamp((d - 1.3) / 1.4, 0, 1); }
    if (cut) { V.yaw = atan2(dx, dz) + 0.42; side = -1; turning = 0; } else { turning += (goal - turning) * soft(3.2); V.yaw += turning * dt; }
    if (own > 4) V.tilt *= exp(-0.5 * dt); const steep = clamp(0.36 + max(0, 3 - d) * 0.05 + V.tilt, 0.12, 1.25); V.pitch += (steep - V.pitch) * soft(own < 0.3 ? 14 : 2.5); basis();
    // ---- place
    const s = bounds(SOFT), near = F.x * x + F.y * tall * 0.5 + F.z * z - clamp((tall / (2 * k[1] * SHARE)) * V.zoom, 5.5, 19); const w = min(s.w, near); const u = (s.a + s.b) / 2, v = (s.c + s.d) / 2;
    if (cut) { cw = w; cu = u; cv = v; } else { cw += (w - cw) * soft(w < cw ? 5 : 1.3); cu += (u - cu) * soft(4.5); cv += (v - cv) * soft(4.5); }
    gather(A, 0); const t = bounds(HARD); cw = min(cw, t.w); cu = clamp(cu, t.a + t.x * cw, t.b - t.x * cw); cv = clamp(cv, t.c + t.y * cw, t.d - t.y * cw);
    const E = V.eye; E.x = R.x * cu + U.x * cv + F.x * cw; E.y = U.y * cv + F.y * cw; E.z = R.z * cu + U.z * cv + F.z * cw;
    // Too low or too far out: back along the view, or up. Both only make more fit in.
    if (E.y < LOW) { const l = (LOW - E.y) / max(0.1, -F.y); E.x -= F.x * l; E.y += -F.y * l; E.z -= F.z * l; cw -= l; } V.radius = hypot(E.x, E.z); return V;
  }
  function look(i) { const E = V.eye, x = pts[i] - E.x, y = pts[i + 1] - E.y, z = pts[i + 2] - E.z, w = F.x * x + F.y * y + F.z * z; return w < 0.1 ? [9, 9] : [(R.x * x + R.z * z) / (w * k[0]), (U.x * x + U.y * y + U.z * z) / (w * k[1])]; }
  function outside(A, edge = 0.85) { gather(A, 0); let o = 0; for (let i = 0; i < n; i += 3) { const [a, b] = look(i); o = max(o, abs(a) - edge, abs(b) - edge); } return o; }
  function share(A) { gather(A, 0); let a = 9, b = -9; for (let i = by; i < n; i += 3) { const y = look(i)[1]; a = min(a, y); b = max(b, y); } return max(0, (b - a) / 2); }
  return V;
}
