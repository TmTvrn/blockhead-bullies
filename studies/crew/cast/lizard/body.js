// From wishes to joints: carries every part (all hang on `all`), bends tail and cable, solves legs, floor and flying parts.
// `P` is the plain-number pose made by acting.js; nothing here knows a clip by name.
import * as T from 'three';
import { ease, clamp01, mix } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides } from '../../../../game/src/actors/kit/curves.js';
import { BODY, NECK, HIP, FOOTX, ANKLE, THIGH, SHIN, DRUM, EYE, ROOT, STEM, CUP, SOLE, FACE } from './model.js';
import { LONG, RINGS, THICK, wide, WIRE, WRAP, TURNS, wrapX } from './spring.js';
const { exp, sqrt, hypot, floor } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), REACH = THIGH + SHIN - 0.015;
export const turn = (x, y = 0, z = 0) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
// A thing thrown up with `up` from height `h`: [height, how far along 0..1, number of landings].
export function thrown(t, h, up, g = 62) {
  const t1 = (up + sqrt(up * up + 2 * g * h)) / g; if (t <= 0) return [h, 0, 0]; if (t < t1) return [max(0, h + up * t - (g * t * t) / 2), (0.86 * t) / t1, 0];
  let v = (g * t1 - up) * 0.36, s = t - t1, n = 1; const far = 0.86 + 0.14 * (1 - exp(-s * 5)); while (n < 4) { const d = (2 * v) / g; if (s < d) return [max(0, v * s - (g * s * s) / 2), far, n]; s -= d; v *= 0.38; n++; } return [0, far, n];
}
const UNDER = (([w, back, mid, tip]) => [[-w, back], [w, back], [w, mid], [-w, mid], [w * 0.8, tip], [-w * 0.8, tip]])(SOLE).map(([x, z]) => V(x, 0, z));

// ---- tail shapes in the body's space, as control points. The last point is where the end really has to be.
// Round himself like a blanket: from behind along his left side, across the face, to the right cheek.
const WRAP_ = [[0, 0.12, -1.5], [0.35, 0.2, -2.35], [1.5, 0.75, -2.35], [2.4, 1.8, -0.9], [2.4, 2.65, 0.9], [1.6, 3.05, 2.5], [0, 3.15, 2.95], [-1.5, 3.12, 2.5], [-2.1, 3.0, 1.4]];
// Up behind him and down on the right corner of his hood, like a finger. TAP_.at(-1) moves with P.tx..tz.
const TAP_ = [[0, 0.12, -1.5], [-0.05, 0.05, -2.7], [-0.4, 1.0, -4.4], [-0.9, 3.2, -4.8], [-1.3, 5.2, -3.7], [-1.45, 6.0, -2.0], [-1.4, 5.7, -0.5], [-1.3, 4.95, 0.1]];
// Round his right side, up beside the mouth: a hand to whisper behind.
const HAND_ = [[0, 0.12, -1.5], [-0.3, 0.1, -2.6], [-1.6, 0.0, -3.3], [-2.9, 0.1, -2.0], [-3.1, 0.6, 0.2], [-2.7, 1.1, 1.9], [-2.0, 1.7, 2.6], [-1.45, 2.3, 2.6]];
export const SHAPES = { wrap: WRAP_, tap: TAP_, hand: HAND_ };

export function makeBody(me) {
  const J = me.joints, R = me.reach = {}, H = {};
  // ---- corners of every piece: the outermost points in 386 directions
  const dirs = []; for (let x = -4; x < 5; x++) for (let y = -4; y < 5; y++) for (let z = -4; z < 5; z++) if (max(abs(x), abs(y), abs(z)) === 4) dirs.push(V(x, y, z).normalize());
  const PTS = {}; for (const n in J) { if (n === 'all') continue; const best = dirs.map(() => [-1e9, null]), v = V(), seen = new Set(); for (const m of J[n].children) { if (!m.isMesh || m.name === 'face' || m.name === 'wraps') continue; m.updateMatrix(); const A = m.geometry.attributes.position; for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(m.matrix); const id = v.toArray().map((q) => q.toFixed(2)).join(); if (seen.has(id)) continue; seen.add(id); dirs.forEach((d, k) => { const s = d.dot(v); if (s > best[k][0]) best[k] = [s, v.clone()]; }); } } PTS[n] = [...new Map(best.filter((q) => q[1]).map(([, p]) => [p.toArray().map((q) => q.toFixed(2)).join(), p])).values()]; }
  const v0 = V(), lowOf = (n, q) => { let y = 1e9; for (const p of PTS[n]) y = min(y, v0.copy(p).applyQuaternion(q).y); return y; };

  const p = Array.from({ length: RINGS }, () => V()), d = Array.from({ length: RINGS }, () => V()), w = Array.from({ length: RINGS }, () => V()), rope = Array.from({ length: me.rope.n }, () => V());
  const bq = Q(), hq = Q(), q = Q(), q2 = Q(), v = V(), u = V(), a = V(), b = V(), X = V(), Y = V(), Z = V(), M = new T.Matrix4(), B = V(), HD = V(), ankle = [V(), V()], hip = V(), knee = V(), fq = [Q(), Q()], fp = [V(), V()], eye = V(), end = V(), plugQ = Q();
  const step = LONG / (RINGS - 1), inBody = (o, x, y, z) => o.set(x, y, z).applyQuaternion(bq).add(B), inHead = (o, x, y, z) => o.set(x, y, z).applyQuaternion(hq).add(HD);
  // The direction of a drawn shape at every ring, and its width axis turning from across him to upright.
  const line = new T.CatmullRomCurve3([], false, 'centripetal'), lay = (pts, sign) => { line.points = pts; line.arcLengthDivisions = 60; line.needsUpdate = true; line.updateArcLengths(); return { long: line.getLength(), at: (i, D, W) => { const s = i / (RINGS - 1); line.getTangentAt(min(0.9999, s), D); const k = ease((s * LONG - 0.9) / 2.4); W.set(1 - k, sign * k, 0).addScaledVector(D, -(D.x * (1 - k) + D.y * sign * k)); if (W.lengthSq() < 1e-6) W.set(0, sign, 0); W.normalize(); } }; };

  function tail(P) {
    const G = P.G, big = [], add = (k, f) => { if (k > 0.001) big.push([min(1, k), f]); };
    let aim = null, aimK = 0; const root = inBody(V(), ROOT[0], ROOT[1], ROOT[2] - 0.2);
    const drawn = (k, pts, sign, move) => { if (k <= 0.001) return; const l = pts.map((c) => V(...c)); move?.(l); const s = lay(l, sign), D = V(), W = V(), out = []; for (let i = 0; i < RINGS; i++) { s.at(i, D, W); out.push(D.clone().applyQuaternion(bq), W.clone().applyQuaternion(bq)); } add(k, (i, Do, Wo) => { Do.copy(out[i * 2]); Wo.copy(out[i * 2 + 1]); }); if (k > aimK) { aimK = k; aim = l.at(-1).clone().applyQuaternion(bq).add(B); } };
    drawn(P.wrap, WRAP_, -1, (l) => { for (let i = 3; i < l.length; i++) l[i].y += P.tdrop * min(1, (i - 2) / 3); });
    drawn(P.tap, TAP_, 1, (l) => { const n = l.length - 1; for (let i = 3; i <= n; i++) { const k = ((i - 2) / (n - 2)) ** 1.5; l[i].x += P.tx * k; l[i].y += P.ty * k; l[i].z += P.tz * k; } });
    drawn(P.hand, HAND_, 1, (l) => { const n = l.length - 1; for (let i = 3; i <= n; i++) { const k = ((i - 2) / (n - 2)) ** 1.5; l[i].x += P.tx * k; l[i].y += P.ty * k; l[i].z += P.tz * k; } });
    if (P.sit4 > 0.001) { // Coiled up under him: top against his seat, bottom on the floor or hanging.
      const top = -0.66, sq = P.coil / 2, r = (e) => 1.3 - 0.66 * e, l = [V(0, 0.12, -1.5), V(0, -0.02, -2.0)], N = 14; for (let i = 0; i < N; i++) { const e = i / (N - 1), g = PI * 0.92 + e * 2 * PI * 1.55; l.push(V(0.0, top - sq + sq * 0.98 * (r(e) / 1.3) * sin(g), -0.5 + r(e) * 1.12 * cos(g))); } const s = lay(l, 0), D = V(), out = []; for (let i = 0; i < RINGS; i++) { line.getTangentAt(min(0.9999, i / (RINGS - 1)), D); out.push(D.clone().applyQuaternion(bq)); } void s; const across = V(1, 0, 0).applyQuaternion(bq), k4 = P.sit4; add(k4, (i, Do, Wo) => { Do.copy(out[i]); Wo.copy(across); });
    }
    if (P.limp > 0.001) { const kink = P.kink; add(P.limp, (i, Do, Wo) => { const s = i * step, back = u.set(0, 0, -1).applyQuaternion(bq); const f = ease((s - 0.5) / 1.1), g = ease((s - 2.0) / 1.0), h = PI + 0.3 * sin(s * 2.1) * kink - (s - 2.5) * 0.3; Do.copy(back).multiplyScalar(1 - f).addScaledVector(v.set(0, -1, -0.12), f * (1 - g)); Do.x += g * -sin(h) * 1; Do.z += g * cos(h); Do.y += 0.25 * g * sin(s * 3.4 + 1) * kink; Do.normalize(); Wo.set(cos(h), 0, sin(h)).multiplyScalar(g).add(v.set(1, 0, 0).applyQuaternion(bq).multiplyScalar(1 - g)); }); }
    let sum = 0; for (const [k] of big) sum += k; const base = max(0, 1 - sum), LEAD = 3.4, rest = [1.45, 0.4, 3.0], wound = [1.02, 0.26, 1.6], open = 0.1 + 0.05 * P.G.tn, k = P.wind + G.tw;
    q2.setFromEuler(new T.Euler(P.tp + 0.25 * G.tn, P.ty0 + 0.3 * G.ts, P.tr, 'YXZ')).premultiply(bq); let th = P.ta, D = V(), W = V();
    const curve = (r0, r1, lead, s) => mix(1 / lead, 1 / sqrt(max(0.05, r0 * r0 - ((r0 * r0 - r1 * r1) * max(0, s - LEAD)) / (LONG - LEAD))), ease((s - LEAD + 0.8) / 1.2)); // a long foot, then the spiral
    p[0].copy(root);
    for (let i = 0; i < RINGS; i++) {
      const s = i * step, k0 = curve(...rest, s), kk = k >= 0 ? mix(k0, curve(...wound, s), min(1.12, k)) : mix(k0, open, min(1.1, -k)), free = clamp01(s / 0.6);
      const g = sin(th), c = cos(th), sway = (G.ts + P.wag * sin(P.t * P.wagf - s * 0.45)) * 0.1 * s * free;
      d[i].set(sin(sway), g, -c * cos(sway)).applyQuaternion(q2).multiplyScalar(base); w[i].set(cos(sway), 0, sin(sway)).applyQuaternion(q2).multiplyScalar(base); th += kk * step * free;
      for (const [m, f] of big) { f(i, D, W); d[i].addScaledVector(D, m); w[i].addScaledVector(W, m); }
      if (d[i].lengthSq() < 1e-4) d[i].copy(i ? d[i - 1] : D); d[i].normalize(); w[i].addScaledVector(d[i], -w[i].dot(d[i])); if (w[i].lengthSq() < 1e-4) w[i].copy(i ? w[i - 1] : W); w[i].normalize();
      if (i) { p[i].copy(p[i - 1]).addScaledVector(d[i - 1], step / 2).addScaledVector(d[i], step / 2); }
    }
    // The end goes exactly where it is wanted; the little that is missing is spread over the whole length.
    if (aim && aimK > 0.02) { v.subVectors(aim, p[RINGS - 1]).multiplyScalar(aimK * aimK).clampLength(0, 7); for (let i = 1; i < RINGS; i++) p[i].addScaledVector(v, ease(i / (RINGS - 1))); }
    if (P.bang) bang(P);
    // On the floor it lies as thick and as wide as it is turned; pressing it down turns it, so twice.
    for (let n = 0; n < 3; n++) {
      let hit = false; for (let i = 1; i < RINGS; i++) { Z.crossVectors(d[i], w[i]); const c = abs(w[i].y) * wide(i / (RINGS - 1)) / 2 + abs(Z.y) * THICK / 2 + 0.01 - P.hop; if (p[i].y < c - 1e-4) { p[i].y = c; hit = true; } }
      if (n > 1 || !(hit || (aimK > 0 && !n))) break;
      for (let i = 0; i < RINGS; i++) { v.subVectors(p[min(RINGS - 1, i + 1)], p[max(0, i - 1)]); if (v.lengthSq() > 1e-5) d[i].copy(v).normalize(); w[i].addScaledVector(d[i], -w[i].dot(d[i])); if (w[i].lengthSq() < 0.01 && i) w[i].copy(w[i - 1]); w[i].normalize(); }
    }
    me.strip.set(p, d, w);
    if (!P.F0?.tip) { const e = RINGS - 1; Z.crossVectors(w[e], d[e]); J.tip.quaternion.setFromRotationMatrix(M.makeBasis(w[e], d[e], Z)); J.tip.position.copy(p[e]).addScaledVector(d[e], -0.08); const l = lowOf('tip', J.tip.quaternion); J.tip.position.y = max(J.tip.position.y, -l - P.hop); }
  }
  // After the burst the spring is a thing of its own: it sails off open, comes down flat and lies there as a spiral.
  const bangAt = V(), sq = Q();
  function bang(P) {
    const s = P.bang, [h, k] = thrown(s, 3, 17), lie = ease(k * 1.1), r1 = mix(0.2, 0.42, lie), r0 = mix(3.2, 1.5, ease(k)) + 0.35 * sin(s * 26) * exp(-s * 3); let th = 0; v.set(0, 0, 0);
    sq.setFromEuler(new T.Euler((1 - lie) * 5.2, -0.7 + 2 * (1 - lie), (1 - lie) * 0.6)); const mid = V();
    for (let i = 0; i < RINGS; i++) { d[i].set(cos(th), 0, sin(th)); w[i].set(0, 1, 0); if (i) v.addScaledVector(d[i], step); p[i].copy(v); mid.addScaledVector(v, 1 / RINGS); th += step / sqrt(max(0.05, r0 * r0 - ((r0 * r0 - r1 * r1) * i) / RINGS)); }
    let lo = 1e9; bangAt.set(mix(ROOT[0], 1.6, k), 0, mix(-2.6, -2.9, k)); for (let i = 0; i < RINGS; i++) { p[i].sub(mid).applyQuaternion(sq); d[i].applyQuaternion(sq); w[i].applyQuaternion(sq); lo = min(lo, p[i].y - (abs(w[i].y) * wide(i / RINGS)) / 2 - 0.08); }
    for (let i = 0; i < RINGS; i++) { p[i].y += h - lo; p[i].x += bangAt.x; p[i].z += bangAt.z; }
  }

  // The way the drum rolls when it has fallen out, and the mess of cable it leaves.
  const roll = new T.CatmullRomCurve3([[0.0, 2.6], [-0.5, 3.6], [-1.9, 3.9], [-3.1, 3.0], [-3.5, 1.7]].map(([x, z]) => V(x, 0, z))), LONGROLL = roll.getLength();
  me.lies = { plug: V(1.5, 0, 3.7), drum: V(-3.5, 0, 1.7) };
  function mess(P, from, to) {
    const n = rope.length, k = P.run; for (let i = 0; i < n; i++) { const e = i / (n - 1); roll.getPointAt(min(1, e * max(0.001, k)), a); a.lerp(from, 1 - ease(e / 0.14)); const g = e * k * 2 * PI * 6.3, m = 0.5 * min(1, e * 8) * min(1, (1 - e) * 8); a.x += m * sin(g); a.z += m * (1 - cos(g)) * 0.9; a.y = max(WIRE, mix(a.y, 0, ease(e * 20))) + 0.07 * (0.5 + 0.5 * sin(g * 1.61)) * m * 2; if (e > 0.93) a.lerp(to, ease((e - 0.93) / 0.07)); a.y = max(WIRE, a.y); rope[i].copy(a); }
  }

  const TWO = { posture: 0 }; void TWO;
  function bone(j, from, to) { j.position.copy(from); Y.subVectors(from, to).normalize(); X.set(1, 0, 0).applyQuaternion(bq); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); j.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
  function flung({ n, t, to, lie, up, spin, turns }) {
    const j = J[n]; a.copy(j.position); q.copy(j.quaternion); const h0 = max(0, a.y + lowOf(n, q)), [h, k] = thrown(t, h0, up); q2.setFromAxisAngle(b.set(...spin).normalize(), turns * 2 * PI * (1 - min(1, k / 0.96)) * (turns ? 1 : 0)); const r = q.clone().slerp(lie, ease(k)).premultiply(q2), stay = 1 - ease(t / 0.12); r.slerp(q, stay);
    v.set(mix(a.x, to.x, k), 0, mix(a.z, to.z, k)); v.y = h - lowOf(n, r); v.y = mix(v.y, max(a.y, -lowOf(n, r)), stay); j.position.copy(v); j.quaternion.copy(r);
  }

  // ---- the lot. S = springs that only add.
  function apply(P, S) {
    const t = P.t, s = P.shake * P.calm; P.G = S; J.all.position.y = P.hop; J.all.rotation.y = P.turn;
    bq.setFromEuler(new T.Euler(P.rx + S.rx + 0.014 * s * sin(t * 97), P.ry + 0.014 * s * sin(t * 71), P.rz + S.rz + 0.02 * s * sin(t * 83), 'YXZ'));
    hq.setFromEuler(new T.Euler(P.hx + S.hx + 0.012 * s * sin(t * 113), P.hy + S.hy, P.hz + S.hz + 0.014 * s * sin(t * 89), 'YXZ')).premultiply(bq);
    B.set(P.x, BODY[1] + P.y + S.y, BODY[2] + P.z);
    const neck = V(...NECK).applyQuaternion(bq); let low = 0; for (const c of PTS.body) low = min(low, v.copy(c).applyQuaternion(bq).y); for (const c of PTS.head) low = min(low, v.copy(c).applyQuaternion(hq).y + neck.y);
    const ground = -P.hop - low + 0.005; B.y = mix(max(B.y, ground), ground + max(0, P.y), P.sit);
    HD.copy(neck).add(B);
    // Hung on his own plunger: the cable eye goes where the plunger is, and all of him with it.
    end.set(P.px, P.py, P.pz); if (P.hook > 0) { inHead(eye, ...EYE); v.subVectors(end, eye).multiplyScalar(P.hook); B.add(v); const up = max(0, ground - B.y); B.y += up; HD.copy(neck).add(B); }
    // Boots: turned about toe or heel, whichever stays down; in the air they go with him.
    for (const i of [0, 1]) {
      const pitch = P['p' + i]; fq[i].setFromEuler(new T.Euler(pitch, P['w' + i], P['r' + i], 'YXZ')); let fl = 9; for (const c of UNDER) fl = min(fl, v.copy(c).applyQuaternion(fq[i]).y); const c = pitch > 0 ? SOLE[3] : SOLE[1], yy = P['y' + i];
      fp[i].set(sides[i] * FOOTX + P['x' + i], yy - fl * (1 - ease((yy - 0.15) / 0.8)), P['z' + i] + c * (1 - cos(pitch)));
      if (P.air > 0) { q.setFromEuler(new T.Euler(P['ap' + i], sides[i] * 0.12, 0, 'YXZ')).premultiply(bq); v.set(sides[i] * (HIP[0] + 0.14 + P['ax' + i]), P['ay' + i], P['az' + i]).applyQuaternion(bq).add(B); u.set(0, ANKLE, 0).applyQuaternion(q); v.sub(u); fp[i].lerp(v, P.air); fq[i].slerp(q, P.air); fp[i].y = max(fp[i].y, -lowOf('footL', fq[i]) - P.hop); }
    }
    const legs = (i) => { ankle[i].set(0, ANKLE, 0).applyQuaternion(fq[i]).add(fp[i]); inBody(hip, sides[i] * (HIP[0] + 0.12), HIP[1], HIP[2]); return v.subVectors(hip, ankle[i]).length(); };
    if (P.sit < 0.5 && P.air < 0.5 && P.hook < 0.5) for (let n = 0; n < 4; n++) for (const i of [0, 1]) { const l = legs(i); if (l > REACH && P['y' + i] < 0.001) { v.multiplyScalar((l - REACH) / l); B.sub(v); } } B.y = max(B.y, ground); HD.copy(neck).add(B);
    for (const i of [0, 1]) {
      const n = 'RL'[i]; let l = legs(i); if (l > REACH) { v.multiplyScalar((l - REACH) / l); fp[i].add(v); fp[i].y = max(fp[i].y, -lowOf('footL', fq[i]) - P.hop); l = legs(i); } l = min(l, REACH);
      Y.subVectors(ankle[i], hip).normalize(); const m = (THIGH * THIGH - SHIN * SHIN + l * l) / (2 * l), h = sqrt(max(0, THIGH * THIGH - m * m)); u.set(sides[i] * (0.32 + P.knees), P.sit * 1.2, 1).applyQuaternion(bq); u.addScaledVector(Y, -u.dot(Y)).normalize(); knee.copy(hip).addScaledVector(Y, m).addScaledVector(u, h);
      J['foot' + n].position.copy(fp[i]); J['foot' + n].quaternion.copy(fq[i]); bone(J['thigh' + n], hip, knee); bone(J['shin' + n], knee, ankle[i]);
    }
    J.body.position.copy(B); J.body.quaternion.copy(bq); J.head.position.copy(HD); J.head.quaternion.copy(hq); inHead(J.pin.position, 1.26, DRUM[1], DRUM[2]); J.pin.quaternion.copy(hq);

    // ---- plunger: in its dock, poking out, dangling, stuck to the floor, or stuck to his own face
    const squash = 1 + S.cup * P.calm + P.sq; q.setFromAxisAngle(X.set(1, 0, 0), S.swing * 0.12).premultiply(hq); inHead(eye, EYE[0], EYE[1], EYE[2]); a.set(0, 0, 0.1 + P.poke).applyQuaternion(hq).add(eye); plugQ.copy(q);
    if (P.hang > 0.001) { const l = 0.25 + P.hangL; b.set(sin(S.sway + P.swx) * l, -cos(S.sway) * l, 0.18 + sin(S.swing + P.swz) * l).add(eye); X.subVectors(b, eye).normalize(); q2.setFromUnitVectors(Z.set(0, 0, 1), X); a.lerp(b, P.hang); plugQ.slerp(q2, P.hang); }
    if (P.out > 0) { q2.setFromEuler(new T.Euler(P.pa, P.pb, 0, 'YXZ')); a.lerp(end, P.out); plugQ.slerp(q2, P.out); }
    if (P.stuck > 0) { inHead(b, P.fx, P.fy, FACE[2] + STEM + 0.64 * squash - 0.02 + 0.0); q2.setFromEuler(new T.Euler(PI + P.fa, P.fb, 0, 'YXZ')).premultiply(hq); a.lerp(b, P.stuck); plugQ.slerp(q2, P.stuck); }
    J.plug.position.copy(a); J.plug.quaternion.copy(plugQ); me.cup.scale.set(1 / sqrt(max(0.3, squash)), 1 / sqrt(max(0.3, squash)), squash); { // never through the floor: the lip of the cup, squashed as it is, and the stem
      const wdt = 0.67 / sqrt(max(0.3, squash)), ay = v.set(0, 0, 1).applyQuaternion(plugQ).y, tilt = sqrt(max(0, 1 - ay * ay)), l = min(ay * (STEM + 0.64 * squash) - wdt * tilt, -0.17 * tilt, ay * STEM - 0.35 * tilt); a.y = max(a.y, -l - P.hop + 0.01); J.plug.position.copy(a); }
    // ---- cable and drum
    inHead(J.drum.position, ...DRUM); J.drum.quaternion.copy(hq);
    if (!P.off) {
      const n = rope.length, m = 9, A0 = 0.74; let out = 0, turns = TURNS - 0.05;
      for (let k = 0; k < 2; k++) {
        turns = TURNS - 0.05 - out / (2 * PI * WRAP); const x = wrapX(turns); inHead(b, DRUM[0] + x, DRUM[1] + cos(A0) * WRAP, DRUM[2] + sin(A0) * WRAP); out = 0;
        for (let i = 0; i < n; i++) { const c = rope[i]; if (i < m) c.lerpVectors(b, eye, i / (m - 1)); else { const e = (i - m + 1) / (n - m), f = 4 * e * (1 - e); c.lerpVectors(eye, a, e); c.y -= P.sag * f; if (P.wave) { const g = P.wave * sin(e * P.waves * 2 * PI - P.wavep) * sin(PI * min(1, e * 1.0)) ; c.y += g; c.x += 0.6 * g * cos(e * 9 - P.wavep); } if (P.loop) { v.set(-0.25 * f * P.loop, -0.35 * f * P.loop, 1.0 * f * P.loop).applyQuaternion(hq); c.add(v); } if (P.well) c.y = max(c.y, 0.2); else c.y = max(c.y, WIRE - P.hop); out += c.distanceTo(i === m ? eye : rope[i - 1]); } }
      }
      me.wrap.keep(turns); q2.setFromAxisAngle(X.set(1, 0, 0), A0 - 2 * PI * turns); J.drum.quaternion.multiply(q2); R.out = out;
    } else if (P.off > 1) { // rolled away
      const k = P.run, far = k * LONGROLL; roll.getPointAt(min(1, k), a); roll.getTangentAt(min(1, k), u); q2.setFromUnitVectors(Z.set(0, 0, 1), u); q.setFromAxisAngle(X.set(1, 0, 0), far / 0.6); q2.multiply(q); const drop = P.fall; J.drum.position.lerp(v.set(a.x, 0.6 + P.dropY, a.z), drop); J.drum.quaternion.slerp(q2, drop); me.wrap.keep(max(0, TURNS * (1 - k * 1.05)));
    }
    J.well.visible = !!P.well; J.kid.visible = !!P.well; if (P.well) { J.well.position.set(P.wx, 0, P.wz); J.kid.position.set(P.kx, P.ky, P.kz); J.kid.quaternion.setFromEuler(new T.Euler(P.ka, P.kb, P.kc, 'YXZ')); }
    P.F0 = {}; for (const f of P.fl) { flung(f); P.F0[f.n] = true; }
    if (P.off > 1) { a.set(0, 0, 0.05).applyQuaternion(J.plug.quaternion).add(J.plug.position); mess(P, a, b.copy(J.drum.position).setY(max(WIRE, J.drum.position.y - 0.5))); }
    me.rope.set(rope); tail(P); R.eye = eye; R.plug = J.plug.position; R.tip = J.tip.position; R.B = B; R.HD = HD;
  }
  return { apply, PTS, lowOf };
}
