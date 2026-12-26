// How Quakehammer moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// Everything hangs on where the wrist axle is (w) and how the head stands on it: `hp` pitches bracket and head, `hr` and `tw` turn the head on the bearing behind it.
// The arm is solved: axle in the hip block, elbow, wrist. The elbow always stands out up and back; `es` < 1 stretches the arm.
// The head may never sink into hips, knees or boots: clear() pushes the wrist outwards when it leans.
import * as T from 'three';
import { ease, clamp01, mix, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { BODY, L1, L2, WRIST, HIPX, HIPY, HIPZ, FOOTX, FOOTZ, ANKLE, THIGH, SHIN, SOLE, HEAD, MID, SLAB, SLABAT, CHIN, BOTTOM, WEDGE, CELL, PATHZ, PAVED, HEAP } from './model.js';
const { exp, floor, hypot, sqrt } = Math, U = 1 / SCALE, NONE = Object.freeze({}), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
const WALK = 1.45 * U, STAND = 0.5, PACE = 1.0, REACH = THIGH + SHIN - 0.02, ARM = L1 + L2;
export const CARD = { name: 'Quakehammer', line: 'Headstrong: every problem is a nail, and his whole head is the hammer.', weapon: 'Winds himself over backwards, loses you, finds you again upside down, grins, and whips the steel under his chin into the floor.', tool: 'While the slab rings on the floor, knock out the brass wedge on each side of his head: after the first it hangs askew, after the second his head goes up without it.', helps: 'Tamps a new path with his steel slab, soft as a pat, and a small one jumps on every finished piece.', size: [2.3, 3.5, 11] };
const T_WIND = 2.5, T_STRIKE = 0.6, HIT = 0.26, T_REC = 7.5, T_THROW = 5.4, T_DIS = 7.8, T_SUR = 4, T_HELP = 5.2, T_FID = 9.0, T_DIE = 2.6, T_LAUGH = 2.6;
export const REEL = {
  'Headstrong!': [['notice', 0.85], ['wind', T_WIND], ['strike', T_STRIKE], ['recover', T_REC]],
  'Hammer throw': [['act', T_THROW, { extra: { act: 'throw' } }]],
  'Walk': [['idle', 3, { move: 1 }]],
  'Fidget': [['act', T_FID, { calm: true, extra: { act: 'fidget' } }]],
  'Laugh': [['laugh', T_LAUGH]], 'Gasp': [['gasp', 0.8]], 'Panic': [['panic', 1.3]], 'Punched': [['ouch', 0.55, { hit: 1 }]], 'Dizzy': [['stun', 2, { hit: 1 }]],
  'Disarmed': [['act', T_DIS, { extra: { act: 'disarmed' }, hit: 1 }]], 'Surrender': [['act', T_SUR, { extra: { act: 'surrender' } }]], 'Helps': [['act', T_HELP, { extra: { act: 'helps' } }], ['act', T_HELP, { extra: { act: 'helps' } }]],
  'Knocked out': [['die', T_DIE, { hit: 1 }]],
};
export const SOLES = ['footL', 'footR'];
const UNDER = (([w, back, mid, tip]) => [[-w, back], [w, back], [w, mid], [-w, mid], [w * 0.8, tip], [-w * 0.8, tip]])(SOLE).map(([x, z]) => V(x, 0, z));
const spring = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
function run(s, dt, want, push = 0) {
  if (s.was !== null) s.x -= (want - s.was) * s.lag;
  s.was = want;
  for (let left = dt; left > 1e-6; left -= 1 / 240) { const h = min(left, 1 / 240); s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h; s.x += s.v * h; }
  if (!Number.isFinite(s.x + s.v)) { s.x = s.v = 0; s.was = null; } if (abs(s.x) > s.limit) { s.x = max(-s.limit, min(s.limit, s.x)); s.v *= 0.4; }
}
const snap = (s, quick = 0.07, ring = 0.25) => (s <= 0 ? 0 : ease(s / quick) + (s > quick ? ring * sin((s - quick) * 42) * exp(-(s - quick) * 13) : 0));
// A thing thrown up with `up` from height `h`: [height, how far along 0..1, number of landings].
function thrown(t, h, up, g = 62) {
  const t1 = (up + sqrt(up * up + 2 * g * h)) / g; if (t <= 0) return [h, 0, 0]; if (t < t1) return [max(0, h + up * t - (g * t * t) / 2), (0.86 * t) / t1, 0];
  let v = (g * t1 - up) * 0.36, s = t - t1, n = 1; const far = 0.86 + 0.14 * (1 - exp(-s * 5)); while (n < 4) { const d = (2 * v) / g; if (s < d) return [max(0, v * s - (g * s * s) / 2), far, n]; s -= d; v *= 0.38; n++; } return [0, far, n];
}

export function makeActing(me) {
  weld(me); const J = me.joints, live = (me.live = { dizzy: 0 });
  const fresh = () => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sit: 0, turn: 0, wx: WRIST[0], wy: WRIST[1], wz: WRIST[2], tie: 1, es: 1, hp: 0.05, hy: 0, hr: 0, tw: 0, tipx: 0, tipz: 0, touch: 0, gap: 0, near: 0, ring: 0, ringArm: 0, ringBody: 0, ringFeet: 0, hum: 0, shake: 0, skew: 0, dizzy: 0, bare: 0, props: 0, sad: 0, sc: 0, heap: 1, kx: 0, ky: 0,
    x0: 0, y0: 0, z0: 0, p0: 0, w0: -0.16, r0: 0, x1: 0, y1: 0, z1: 0, p1: 0, w1: 0.16, r1: 0 });
  let P = Object.assign(fresh(), { F: {}, on: {}, fl: [] }), from = null, start = -9, fade = 0.14, wasM = 0, wasK = '', wasT = -9, S = { time: 0, phase: 'idle', p: 0 }, speed = null, winks = 0, heard = {};
  const G = { rx: spring(11, 0.25, 0.22, 0.2), rz: spring(11, 0.22, 0.25, 0.2), y: spring(18, 0.3, 0.2, 0.14), hp: spring(13, 0.24, 0.13, 0.2), hr: spring(12, 0.2, 0.25, 0.2), wy: spring(15, 0.25, 0.1, 0.2), slab: spring(60, 0.07, 0, 0.05), skew: spring(13, 0.1, 0.5, 0.35), wedge: spring(40, 0.12, 0, 0.06) };

  // ---- outermost points of each piece, for floors and falls
  const skip = new Set(['afterimage', 'path', 'small one', 'face']), dirs = []; for (let x = -4; x < 5; x++) for (let y = -4; y < 5; y++) for (let z = -4; z < 5; z++) if (max(abs(x), abs(y), abs(z)) === 4) dirs.push(V(x, y, z).normalize());
  me.root.updateMatrixWorld(true);
  const corners = (root) => { const best = dirs.map(() => [-1e9, null]), known = new Set(), back = J[root].matrixWorld.clone().invert(), M = new T.Matrix4(), v = V(); for (const m of J[root].children) { if (!m.isMesh || skip.has(m.name)) continue; M.multiplyMatrices(back, m.matrixWorld); const A = m.geometry.attributes.position; for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(M); const id = `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`; if (known.has(id)) continue; known.add(id); for (let k = 0; k < dirs.length; k++) { const s = dirs[k].dot(v); if (s > best[k][0]) best[k] = [s, v.clone()]; } } } return [...new Set(best.map((b) => b[1]).filter(Boolean))]; };
  const LOOSE = ['body', 'mast', 'arm1', 'arm2', 'neck', 'head', 'slab', 'wedgeL', 'wedgeR', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR'], PTS = {}; for (const n of LOOSE) PTS[n] = corners(n);
  const HEART = { head: V(0, 0, MID), arm1: V(0, -L1 / 2, 0), arm2: V(0, -L2 / 2, 0), thighL: V(0, -THIGH / 2, 0), thighR: V(0, -THIGH / 2, 0), shinL: V(0, -SHIN / 2, 0), shinR: V(0, -SHIN / 2, 0) }, ZERO = V(); // a flying part turns about its middle
  const v0 = V(), lowOf = (n, q) => { let y = 1e9; for (const p of PTS[n]) y = min(y, v0.copy(p).applyQuaternion(q).y); return y; }, REST = {};

  // ---- wishes
  const put = (i, z, y = 0, pitch = 0, x = 0, yaw = sides[i] * 0.16, roll = 0) => { P['x' + i] = x; P['y' + i] = max(0, y); P['z' + i] = z; P['p' + i] = pitch; P['w' + i] = yaw; P['r' + i] = roll; };
  const both = (z, y = 0, pitch = 0, wide = 0, yaw = 0.16) => { for (const i of [0, 1]) put(i, z, y, pitch, sides[i] * wide, sides[i] * yaw); };
  // A stance is [x, z, facing, wider]. `go` steps from one to the next, one boot after the other, and takes body and head along.
  const place = (i, [x, z, w, wide = 0]) => { const d = sides[i] * (FOOTX + wide); return [x + d * cos(w) + FOOTZ * sin(w) - sides[i] * FOOTX, z - d * sin(w) + FOOTZ * cos(w) - FOOTZ, w + sides[i] * 0.16]; };
  const go = (A, B, k, first = 0, up = 0.34) => { for (const i of [0, 1]) { const u = clamp01((k - (i === first ? 0 : 0.48)) / 0.52), s = ease(u), a = place(i, A), b = place(i, B); put(i, mix(a[1], b[1], s), up * sin(PI * u), 0.25 * sin(2 * PI * u), mix(a[0], b[0], s), mix(a[2], b[2], s)); cue('step' + i + B.join(), u >= 1 && k < 1); } const s = ease(k); P.x += mix(A[0], B[0], s); P.z += mix(A[1], B[1], s); P.ry += mix(A[2], B[2], s); };
  const cue = (name, when) => { if (when) P.on[name] = true; };
  const fling = (n, t, to, lie, up = 14, spin = [1, 0, 0], turns = 1, start = null) => { if (t > 0) P.fl.push({ n, t, to, lie, up, spin, turns, start }); };
  const wrist = (x, y, z) => { P.wx = x; P.wy = y; P.wz = z; }, toWrist = (x, y, z, k) => wrist(mix(P.wx, x, k), mix(P.wy, y, k), mix(P.wz, z, k));
  // Down on the hip block, legs out in front and apart, on the heels.
  const seat = (w, kick = 0) => { P.sit = w; for (const i of [0, 1]) put(i, 1.45 * w, 1.6 * w * (1 - w), (-0.52 + 0.14 * kick * sides[i]) * w, sides[i] * 0.1 * w, sides[i] * mix(0.16, 0.42, w)); };
  // He rings like a bell: strongest in the head, and the same wave arrives in arm, body and boots a little later each time.
  const bell = (s, last, a = 1) => { const k = (d) => (s - d <= 0 ? 0 : a * ease((s - d) / 0.06) * (0.35 + 0.65 * exp(-(s - d) * 0.9)) * (1 - ease((s - last - d * 0.5) / 0.12))); P.ring = k(0); P.ringArm = k(0.16); P.ringBody = k(0.36); P.ringFeet = k(0.56); };

  // He throws his head, it lands, it drags him along, both boots land together behind it.
  function walk(t, m) {
    if (m < 0.01) return; const v = speed ?? m * WALK, up = min(1, m * 1.4), a = min(0.95, (v * STAND) / PACE / 2), u = (((t * PACE + 0.3) % 1) + 1) % 1, s = (u - STAND) / (1 - STAND), air = u > STAND ? hop(s) : 0;
    for (const i of [0, 1]) if (u < STAND) put(i, a * (1 - (2 * u) / STAND)); else put(i, -a * cos(PI * ease(s * 0.5 + 0.25 * s + 0.25 * s * s)), 0.62 * up * air * (i ? 1 : 0.88), up * (0.55 * sin(PI * min(1, s * 1.5)) * (1 - s) - 0.3 * sin(PI * s) * s));
    const LAND = 0.44, OFF = 0.8, far = 2.75, back = (v / PACE) * (OFF - LAND), squash = beat(u, 0, 0.05, 0.08, 0.26), hang = beat(u, 0.08, 0.24, 0.3, 0.42), thump = beat(u, LAND, LAND + 0.03, LAND + 0.05, LAND + 0.2);
    let y, z, p; if (u >= LAND && u < OFF) { y = BOTTOM; z = far - (v / PACE) * (u - LAND); p = 0; } else if (u >= OFF || u < 0.24) { const k = ease((u >= OFF ? u - OFF : u + 1 - OFF) / (1.24 - OFF)); y = mix(BOTTOM, 5.5, k); z = mix(far - back, 0.1, k * k); p = -0.42 * k; } else { const k = clamp01((u - 0.24) / (LAND - 0.24)), w = k * k * k; y = mix(5.5, BOTTOM, w) + 0.45 * hop(k); z = mix(0.1, far, ease(k)); p = -0.42 * (1 - w) - 0.35 * hop(k); }
    P.tie = 1 - up; toWrist(0, y, z, up); P.hp = mix(P.hp, p, up); P.z = up * (0.3 * sin((u - 0.15) * 2 * PI) + 0.25 * air); P.y = up * (-0.26 * squash + 0.34 * air + 0.22 * hang - 0.05); P.rx = up * (0.12 - 0.3 * hang + 0.3 * span(u, LAND - 0.06, OFF, 0.1)); P.hum = 0.5 * thump * up; P.hr = 0.05 * sin(t * PACE * PI) * up;
    cue('thud' + (floor(t * PACE + 0.3) % 2), u > LAND && u < OFF && up > 0.5); cue('tread' + (floor(t * PACE + 0.3) % 2), u < 0.4 && up > 0.5); return u;
  }

  function aim({ time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, reduce = false, extra = NONE }) {
    P = fresh(); P.F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 }; P.on = {}; P.fl = []; extra = extra ?? NONE; p = clamp01(p);
    const F = P.F, calm = (P.calm = reduce ? 0.35 : 1); P.t = t;
    if (k === 'idle' || k === 'notice') {
      // Bull-necked: the head hangs forward, sags, and the slab taps the floor. He has already decided.
      const w = (1 - min(1, m * 2)) * (k === 'idle' ? 1 : 1 - p), b = sin(2.1 * t), n = ((t % 4.8) + 4.8) % 4.8; P.y = 0.05 * b * w; P.wy += 0.09 * sin(2.1 * t - 0.7) * w; P.wx = 0.12 * sin(1.05 * t) * w; P.x = -0.06 * sin(1.05 * t) * w; P.hr = -0.04 * sin(1.05 * t - 0.5) * w; P.hp = 0.05 + (0.03 + 0.03 * sin(2.1 * t - 1.2)) * w; P.rx = 0.04 * w;
      const dn = ease((n - 2.0) / 0.4) * (1 - ease((n - 3.35) / 0.55)) * w; if (dn > 0) { const gap = 0.34 * min(1, min(abs(n - 2.42), abs(n - 2.72), abs(n - 3.02)) / 0.14) ** 1.5; toWrist(0, BOTTOM + gap, 1.55, dn); P.rx += 0.14 * dn; P.hp *= 1 - dn; P.y -= 0.08 * dn; for (const [i, q] of [[0, 2.42], [1, 2.72], [2, 3.02]]) cue('tap' + i, n > q && n < 4 && dn > 0.5); F.brow = -0.5 * dn; }
    }
    if (k === 'idle') walk(t, m);
    if (k === 'notice') {
      // Knock, knock on the floor right in front of you: here.
      const s = p * 0.85, a = ease(s / 0.16) * (1 - ease((s - 0.62) / 0.22)), gap = 0.4 * min(1, min(abs(s - 0.2), abs(s - 0.42)) / 0.1) ** 1.4; toWrist(0, BOTTOM + gap, 1.9, a); P.hp = mix(P.hp, 0, a); P.rx = 0.2 * a; P.y -= 0.06 * a; F.mood = s < 0.12 ? 'idle' : 'angry'; F.up = 0.5 * a; F.brow = -0.8; cue('tap0', s > 0.2); cue('tap1', s > 0.42);
    }
    else if (k === 'wind') wind(p * T_WIND, t, F, calm);
    else if (k === 'strike') strike(p * T_STRIKE, t, F, calm);
    else if (k === 'recover') recover(p * T_REC, t, F, calm);
    else if (k === 'laugh') laugh(p * T_LAUGH, t, F, calm);
    else if (k === 'gasp') { const s = p * 0.8, d = snap(s, 0.08, 0.2) * (1 - ease((s - 0.58) / 0.2)); toWrist(0, 6.35, -0.7, d); P.es = 1 - 0.75 * min(1, d); P.hp = 0.05 - 0.1 * d; P.y = 0.3 * d; P.rx = -0.1 * d; for (const i of [0, 1]) P['p' + i] = 0.28 * ease(s / 0.1) * (1 - ease((s - 0.55) / 0.2)); F.mood = 'shock'; F.brow = 0.9; }
    else if (k === 'panic') {
      // Which way? The arm throws the head left, right, left, and the boots run on the spot.
      const s = t * 25, w = t * 9.5, g = 2 * ease(0.5 + 0.9 * sin(w)) - 1; P.hy = 0.42 * g * calm; wrist(1.15 * g * calm, 5.1 + 0.2 * sin(s), 0.35); P.hr = -0.16 * g * calm + 0.05 * sin(s) * calm; P.rz = 0.09 * sin(s) * calm; for (const i of [0, 1]) { const q = sin(s + i * PI), a = calm * ease((q - 0.25) / 0.6); put(i, 0.3 * a, 0.36 * calm * sqrt(max(0, q)), -0.3 * a); } F.mood = 'shock'; F.look = sin(w); F.brow = 1; cue('click' + floor(w / PI), true);
    }
    else if (k === 'ouch') {
      // A slap in the face, and the head goes once round on its bearing.
      const s = p * 0.55, a = (extra.from ?? 0) >= 0 ? 1 : -1, r = snap(s, 0.05, 0) * (1 - ease((s - 0.2) / 0.32)); P.tw = a * 2 * PI * (1 - (1 - clamp01(s / 0.42)) ** 2.6); P.wz -= 0.55 * r; P.wy += 0.55 * r; P.wx = a * 0.35 * r; P.hp = -0.3 * r; P.rx = -0.2 * r; P.z = -0.15 * r; P.y = 0.06 * r; F.mood = s < 0.36 ? 'stun' : 'dazed'; F.brow = 0.6; if (p >= 1) P.tw = 0;
    }
    else if (k === 'stun') dizzy(p * 2, t, F, calm);
    else if (k === 'sleep') { const b = 0.5 + 0.5 * sin(t * 1.6); wrist(0.1, 2.25 + 0.05 * b, 1.6); P.rx = 0.25; P.y = -0.15 + 0.05 * b; P.hp = 0.02 * b; P.touch = 0; F.mood = 'sleepy'; }
    else if (k === 'fume') { const s = p * 3, i = floor(s), q = s - i; P.y = 0.1 * sin(PI * q); if (p < 1) put(i % 2, 0, 0.45 * sin(PI * min(1, q * 1.3)), -0.2 * sin(PI * q)); P.wy -= 0.45 * abs(sin(t * 12)); P.wz += 0.3; P.hp = 0.1 + 0.08 * abs(sin(t * 12)); F.mood = 'rage'; cue('stamp' + i, q > 0.75); }
    else if (k === 'held' || k === 'thrown') { P.y = 0.5; for (const i of [0, 1]) { const q = sin(t * 15 + i * PI); put(i, 0.5 * q, 0.7 + 0.2 * q, -0.6 * q); } P.wy += 0.6; P.hy = 0.3 * sin(t * 8); P.wx = 0.8 * sin(t * 8); if (k === 'thrown') P.turn = p * 6; F.mood = 'shock'; }
    else if (k === 'die') die(p * T_DIE, t, F, calm);
    else if (k === 'act') ({ throw: whirl, fidget, disarmed, surrender, helps }[extra.act] ?? (() => {}))(p * ({ throw: T_THROW, fidget: T_FID, disarmed: T_DIS, surrender: T_SUR, helps: T_HELP }[extra.act] ?? 1), t, F, calm);
    else if (k === 'idle' && extra.calm && m < 0.01) { const u = (t % 27) - 15; if (u > 0 && u < T_FID) { P = Object.assign(P, fresh()); P.on = {}; fidget(u, t, F, calm); } }
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle' || k === 'recover') P.rx -= 0.14 * clamp01(flash);
  }

  // ---- HEADSTRONG!
  // Up on a straight arm and over his own back. Now he looks at the sky: where are you? The head turns on its bearing, clack, clack, clack, and tips down to you upside down. Ah! There!
  const SKY = [0.25, 4.45, -3.05], ASK = [0.85, 4.55, -3.3], COCK = [0, 4.2, -3.55], CLICKS = [1.18, 1.34, 1.5], LEAP = 0.65, FRONT = 2.65, BACK = -1.75;
  function wind(u, t, F, calm) {
    const a = ease((u - 0.02) / 0.42), b = ease((u - 0.42) / 0.46), sag = snap(u - 0.84, 0.1, 0.5), turn = ease((u - 1.16) / 0.42), load = ease((u - 2.02) / 0.32), tr = load * calm;
    let tw = 0, jolt = 0; CLICKS.forEach((c, i) => { tw += (PI / 3) * snap(u - c, 0.07, 0.3); jolt += beat(u, c, c + 0.04, c + 0.06, c + 0.16); cue('ratchet' + i, u > c); }); cue('whirr', load > 0.3);
    toWrist(0, 5.9, -0.7, a); toWrist(SKY[0], SKY[1] - 0.14 * min(1, sag) * b, SKY[2], b); toWrist(...ASK, turn); P.wy += 0.12 * jolt; toWrist(...COCK, load); P.es = 1; P.tie = 1 - b;
    P.hp = mix(mix(mix(mix(0.05, -0.35, a), BACK, b), 0.1, turn), -1.9, load); P.tw = tw + PI * load; P.hy = 0.16 * turn * (1 - load); P.hr = 0.12 * sin(u * 9) * span(u, 0.9, 1.15, 0.08) - 0.08 * turn * (1 - load);
    P.rx = -0.14 * a - 0.42 * b - 0.05 * load; P.y = 0.14 * a - 0.1 * b - 0.12 * load; P.z = 0.25 * b + 0.15 * load; P.rz = 0.03 * sin(u * 40) * jolt;
    // On his heels, toes in the air.
    for (const i of [0, 1]) { const k = clamp01((u - 0.5 - 0.16 * i) / 0.22); put(i, 0.3 * ease(k), 0.2 * sin(PI * k), -0.12 * ease(k) - 0.12 * b - 0.12 * load, 0, sides[i] * mix(0.16, 0.3, ease(k))); cue('stamp' + i, k >= 1); }
    P.shake = 1.2 * tr; F.mood = u < 0.4 ? 'grit' : u < 0.86 ? 'angry' : u < 1.6 ? 'shock' : u < 2.04 ? 'manic' : 'rage'; F.up = u < 0.6 ? 0.8 : 0; F.look = u > 0.88 && u < 1.6 ? 0.9 * sin((u - 0.88) * 17) : 0; F.brow = u > 0.86 && u < 1.6 ? 0.8 : -1; F.glow = load; cue('over', b > 0.9);
  }
  // The body once the slab stands on the floor: the swing lifts all of him off his boots, and drops him again.
  function planted(s) {
    P.tie = 0; wrist(0, BOTTOM, FRONT); P.touch = 1; P.hp = 0; P.near = 1; const f = clamp01(s / 0.52), g = clamp01((s - 0.52) / 0.2), h = hop(f) ** 0.8, r = exp(-s * 6);
    P.z = LEAP + 0.2 * h; P.y = 1.35 * h + 0.16 * hop(g) - 0.16 * beat(s, 0.5, 0.55, 0.58, 0.7); P.rx = 0.22 + 0.7 * h; P.rz = 0.07 * sin(s * 40) * r; for (const i of [0, 1]) put(i, LEAP - 0.75 * h * (i ? 1 : 0.7), 1.3 * h * (i ? 1 : 0.86) + 0.12 * hop(g), 0.8 * h, sides[i] * 0.1);
    cue('drop', s > 0.52);
  }
  function strike(u, t, F, calm) {
    const k = clamp01((u - 0.04) / (HIT - 0.04)), s = u - HIT; F.mood = 'bellow'; F.glow = 1; F.brow = -1; cue('whip', k > 0.15);
    if (s <= 0) {
      const w = k * k * (1.5 - 0.5 * k), a = mix(-0.92, 1.54, w); P.tie = 0; P.near = 1; P.z = mix(0.4, LEAP, ease(k)); const rr = mix(3.6, FRONT - P.z + 0.9, w) + 0.45 * hop(w); wrist(0, 2.1 + rr * cos(a), P.z - 0.9 + rr * sin(a)); toWrist(...COCK, 1 - ease(k * 5)); toWrist(0, BOTTOM, FRONT, ease((k - 0.85) / 0.15)); P.hp = mix(-1.9, 0, ease(w * 1.08)); 
      P.rx = mix(-0.61, 0.22, ease(k * 1.2)); P.y = mix(-0.08, 0.3, hop(k)); for (const i of [0, 1]) put(i, mix(0.3, LEAP, ease(k * 1.3)), 0.5 * hop(clamp01(k * 1.15 - 0.1)), mix(-0.36, 0, ease(k * 3)), sides[i] * 0.1 * k);
    } else { planted(s); cue('slam', true); P.ring = 0.5 * exp(-s * 3); P.hum = 1; F.mood = s < 0.14 ? 'bellow' : 'grit'; F.glow = 1 - ease(s / 0.2); }
  }
  // The slab hums on the floor (that is the moment for its wedges). He lifts it, very pleased, and then he RINGS: two seconds, down to his boots, and off they walk with him the wrong way.
  const HOME = [0, 0, 0], OUT = [0, LEAP, 0, 0.1], AWRY = [0.7, 0.9, 0.45, 0.05], AWAY = [1.35, 0.8, 0.8], UP = 1.35, BELL = 1.85, KICK = 4.6;
  function recover(u, t, F, calm) {
    if (u < UP) { planted(u + T_STRIKE - HIT); P.hum = 1 - 0.45 * ease(u / UP); P.ring = 0.22 * exp(-u * 2); const tug = beat(u, 0.72, 0.8, 0.84, 0.94) + beat(u, 1.04, 1.12, 1.16, 1.26); P.y += 0.16 * tug; P.rx -= 0.12 * tug; F.mood = u < 0.34 ? 'grit' : u < 0.72 ? 'smug' : 'grit'; F.look = u > 0.4 && u < 0.72 ? 0.5 : 0; return; }
    const k = ease((u - UP) / 0.42), s = u - BELL, done = u > KICK;
    if (u < 2.6) go(HOME, OUT, 1); else if (u < 3.25) go(OUT, AWRY, (u - 2.6) / 0.6, 1); else if (u < 6.1) go(AWRY, AWAY, (u - 3.3) / 0.6, 0); else if (u < 6.7) go(AWAY, AWRY, (u - 6.1) / 0.56, 1); else go(AWRY, HOME, (u - 6.75) / 0.6, 0);
    if (k < 1) { P.near = 1 - k; toWrist(0, BOTTOM + 0.5 * hop(k), FRONT - LEAP, 1 - k); P.hp = 0.05 * k; P.rx = 0.22 * (1 - k); F.mood = 'smug'; P.hum = 0.4 * (1 - k); }
    if (s > 0) {
      bell(s, KICK - BELL); const w = P.ring > 0.02 ? 1 : 0, sway = ease(s / 0.5) * (1 - ease((u - 3.95) / 0.3)); F.mood = s < 0.16 ? 'shock' : 'dazed'; F.look = 0.9 * sin(s * 5) * w; F.up = 0.7 * cos(s * 5) * w; F.brow = 0.8; P.hum = P.ring;
      P.wx = 0.65 * sin(s * 4.2) * sway; P.wy += 0.5 * beat(s, 0, 0.06, 0.14, 0.5) + 0.2 * sin(s * 8.4) * sway; P.hr = -0.3 * sin(s * 4.2 - 0.5) * sway; P.hp = 0.05 + 0.12 * cos(s * 4.2) * sway; P.rz = 0.1 * sin(s * 4.2 - 1) * sway; P.dizzy = w * ease(s / 0.4);
      // The cure: hold it low and kick it from below.
      const lay = ease((u - 3.9) / 0.4) * (1 - ease((u - 5.0) / 0.45)), cock = beat(u, 4.05, 4.35, 4.48, KICK), hit = beat(u, KICK - 0.08, KICK, KICK + 0.1, KICK + 0.5), bump = beat(u, KICK, KICK + 0.07, KICK + 0.14, KICK + 0.4), lift = max(cock, hit);
      if (lay > 0) { toWrist(0.25, 3.75 + 0.75 * bump, 0.5, lay); P.near = 1; P.hr = mix(P.hr, -0.26 + 0.4 * bump, lay); P.hp = mix(P.hp, 0.12 - 0.3 * bump, lay); P.rz += 0.14 * lay; P.x -= 0.25 * lay * cos(P.ry); P.z += 0.25 * lay * sin(P.ry); if (!done) { F.mood = 'grit'; F.look = 0.7; F.up = -0.8; } }
      if (lift > 0) { const c = cos(P.ry), n = sin(P.ry), fz = -0.55 * cock + 0.75 * hit; P.x1 += fz * n; P.z1 += fz * c; P.y1 += 0.5 * cock * (1 - hit) + 0.8 * hit; P.p1 = 0.55 * cock * (1 - hit) - 0.45 * hit; }
      cue('tock', done);
      if (done) { const d = beat(u, 5.55, 5.58, 5.7, 6.0); F.mood = u < 5.0 ? 'blink' : u < 5.55 ? 'smug' : u < 6.0 ? 'shock' : 'smug'; F.up = 0; F.look = u > 5.55 && u < 6.0 ? 0.6 * sin(u * 30) : 0; P.dizzy = 0; P.wy += 0.3 * beat(u, 5.15, 5.35, 5.5, 5.58); P.ring = 0.45 * d; P.hum = d; P.ringBody = 0; if (u > 5.55) cue('ding', true); if (u > 7.3) F.mood = 'idle'; }
    }
  }

  // ---- hammer throw: he swings himself round by his own head, and cannot stop where he wants to
  function whirl(u, t, F, calm) {
    const GO = 1.25, STOP = 3.0, set = ease(u / 0.35), k = clamp01((u - GO) / (STOP - GO)), spin = k * k * (2.4 - 1.4 * k), out = set * (1 - ease((u - STOP - 0.15) / 0.35)), rev = ease((u - GO) / 0.3) * (1 - ease((u - STOP + 0.25) / 0.3));
    // Twice to and fro for swing, then five half turns: he ends with his back to you.
    const pump = -0.75 * beat(u, 0.3, 0.52, 0.56, 0.78) + 0.55 * beat(u, 0.56, 0.78, 0.82, 1.02) - 1.05 * beat(u, 0.82, 1.08, 1.18, GO + 0.1); P.turn = 5 * PI * spin; P.ry = 0.35 * pump; P.hy = 0.35 * pump;
    toWrist(1.5 * pump, mix(3.35, 3.2, rev), mix(1.25, 2.6, rev), out); P.tw = (PI / 2) * out; P.hp = 0.05; P.rx = 0.16 * out - 0.45 * rev; P.z = -0.35 * rev; P.y = -0.12 * out + 0.12 * rev; P.rz = 0.12 * pump;
    if (rev > 0.01) for (const i of [0, 1]) put(i, 0.3 * rev, 0.08 * ease(rev * 8) + 0.42 * rev * abs(sin(u * 15 + i * 1.2)), -0.3 * rev, 0);
    F.mood = u < GO ? 'grit' : u < STOP ? 'bellow' : 'dazed'; F.brow = -1; F.glow = rev; for (let i = 1; i < 6; i++) cue('swing' + i, spin * 5 > i - 0.6); cue('scrape', u > 0.3); cue('heave', u > GO); cue('halt', u > STOP);
    const e = u - STOP; if (e > 0) {
      const over = beat(e, 0, 0.12, 0.2, 0.6); P.rx += 0.35 * over; P.wz += 0.5 * over; P.hp += 0.2 * over; P.rz = 0.1 * sin(e * 14) * exp(-e * 4);
      // Got him! ... Where is he? Left. Right. And then far round over his own shoulder: oh. There.
      const a = beat(e, 0.55, 0.65, 0.82, 0.9), b = beat(e, 0.88, 0.96, 1.05, 1.12), c = ease((e - 1.12) / 0.14) * (1 - ease((e - 1.65) / 0.5)); P.hy += 0.5 * a - 0.5 * b + 1.95 * c; P.wx += 0.8 * a - 0.8 * b + 2.3 * c; P.wz -= 0.7 * c; P.wy += 0.6 * c; P.ry = 0.7 * c; P.x = 0; cue('click1', a > 0.5); cue('click2', b > 0.5); cue('click3', c > 0.5);
      F.mood = e < 0.4 ? 'dazed' : e < 0.88 ? 'smug' : e < 1.15 ? 'idle' : e < 1.75 ? 'shock' : 'chuckle'; F.brow = e > 0.9 ? 0.9 : 0; F.look = a - b + c; F.glow = 0;
      const h = clamp01((e - 1.65) / 0.6), n = min(2, floor(h * 3)), q = h * 3 - n; if (h > 0) { P.turn = 5 * PI + (PI / 3) * (n + ease(q)); const up = h < 1 ? hop(q) : 0; P.y += 0.25 * up; for (const i of [0, 1]) put(i, 0, 0.34 * up, 0, 0); cue('hop' + n, q > 0.9); if (u >= T_THROW) P.turn = 0; }
    }
  }

  // ---- two gags of his own: a tune with his chin, and the itch he cannot reach
  function fidget(u, t, F, calm) {
    const NOTES = [1.15, 1.75, 2.3, 2.5, 2.7, 3.25];
    if (u < 4.4) {
      const dn = ease((u - 0.25) / 0.5) * (1 - ease((u - 3.6) / 0.6)); toWrist(0, BOTTOM + 0.5, 2.0, dn); P.hp = 0.05 * (1 - dn); P.rx = 0.2 * dn; P.tie = 1 - dn; { const k = clamp01((u - 0.3) / 0.45), b = clamp01((u - 3.65) / 0.45); go(HOME, [0, 0.2, 0, 0.1], u < 3.6 ? k : 1 - b); }
      if (dn > 0.95) { P.touch = 1; let gap = 0.5; NOTES.forEach((n, i) => { gap = min(gap, 0.5 * min(1, abs(u - n) / (i === 3 || i === 4 ? 0.09 : 0.16)) ** 1.5); const b = u - n; if (b > 0 && b < 0.5) { P.ring = max(P.ring, 0.14 * exp(-b * 9)); P.hum = max(P.hum, exp(-b * 6)); P.y += 0.07 * hop(clamp01(b / 0.15)); } cue('note' + i, b >= 0); }); P.gap = gap; }
      // Listens after the first one; then he knows how it goes.
      const listen = beat(u, 1.25, 1.35, 1.6, 1.7), sing = span(u, 2.2, 3.3, 0.1); P.hr = 0.13 * sin((u - 2.2) * 5.7) * sing + 0.12 * listen; P.x += 0.12 * sin((u - 2.2) * 5.7) * sing; P.gap += 0.25 * listen; F.mood = u < 1.15 ? 'idle' : u < 1.7 ? 'shock' : u < 3.3 ? 'chuckle' : u < 4.1 ? 'smug' : 'idle'; F.look = listen; F.brow = 0.6; return;
    }
    // An itch at the back of the head. One boot goes up for it ... hop ... hop ... HOP. Such short legs.
    const w = u - 4.5, itch = beat(w, 0, 0.12, 0.3, 0.42), on = span(w, 0.5, 2.25, 0.16), TRY = [0.75, 1.25, 1.8]; let r = 0; TRY.forEach((n, i) => { r += beat(w, n - 0.12, n, n + 0.08, n + 0.26) * (0.75 + 0.2 * i); cue('hop' + i, w > n + 0.24); });
    const rub = beat(w, 2.6, 2.95, 4.0, 4.3); P.hr = 0.12 * sin(w * 42) * itch; P.wy -= 0.2 * itch; F.mood = w < 0.5 ? 'sniff' : w < 2.3 ? 'grit' : w < 2.75 ? 'angry' : w < 4.05 ? 'sleepy' : 'chuckle'; F.look = 0.8 * on; F.brow = 0.5;
    if (on > 0) { P.x = -0.6 * on; P.rz = 0.26 * on; P.y = 0.42 * r; P.wx = 0.7 * on; P.wy -= 0.5 * on; P.hp = 0.05 - 0.2 * on - 0.1 * r; P.hr = -0.42 * on - 0.08 * r; P.wz += 0.1 * on; put(1, 0.35 * on + 0.15 * r, on * (0.55 + 0.75 * r), -0.75 * on, 0.75 * on, 0.16 + 0.5 * on); put(0, 0, 0.36 * r * on, 0, 0); }
    P.wy -= 0.35 * beat(w, 2.25, 2.35, 2.5, 2.7);
    // But there is an arm back there!
    if (rub > 0) { const q = sin(w * 13); toWrist(0.12 * sin(w * 6.5), 3.7 + 0.16 * q, 0.55, rub); P.hp = mix(P.hp, -0.92 + 0.1 * q, rub); P.hr = 0.16 * sin(w * 6.5) * rub; P.rx = 0.12 * rub; P.y = -0.12 * rub; const f = max(0, sin(w * 34)); put(0, 0, 0.12 * f * rub, -0.25 * f * rub); F.up = 0.3; F.look = 0; cue('rub' + floor((w * 13) / (2 * PI)), rub > 0.8); }
  }

  // His laugh: the chin slaps the floor, again and again, and every slap throws him in the air.
  function laugh(s, t, F, calm) {
    const HITS = [0.42, 0.82, 1.22], on = ease(s / 0.24) * (1 - ease((s - 2.15) / 0.42)); let up = 1 - ease((s - 0.26) / 0.16), jump = 0, last = 9;
    HITS.forEach((h, i) => { const d = s - h; if (d >= 0) { last = d; cue('slap' + i, true); } if (i < 2) up += beat(s, h + 0.03, h + 0.2, h + 0.24, h + 0.4); jump += 0.75 * hop(clamp01(d / 0.28)); }); up = clamp01(up);
    const wheeze = beat(s, 1.5, 1.6, 2.1, 2.25), q = sin(s * 40) * wheeze, sway = sin(s * 7.85 - 1.7); toWrist(0.35 * sway * up, BOTTOM + 2.3 * up, mix(2.1, 1.3, up), on); P.touch = on > 0.98 ? 1 - ease(up * 9) : 0; P.gap = 0.05 * max(0, q); P.near = on; P.hp = -0.4 * up * on + 0.05 * (1 - on); P.hr = 0.2 * sway * up * on + 0.03 * q; P.rx = 0.2 * on - 0.25 * up; P.rz = 0.05 * q; P.y = -0.1 * on + jump + 0.05 * q; P.ring = last < 0.3 ? 0.18 * exp(-last * 10) : 0; P.hum = exp(-last * 4);
    for (const i of [0, 1]) put(i, -0.25 * jump, jump * (i ? 0.75 : 0.95), 0.5 * jump, 0);
    if (wheeze > 0.3) { const d = max(0, sin(s * 24)); P.y1 += 0.3 * d * wheeze; P.p1 -= 0.25 * d * wheeze; } F.mood = s < 1.4 ? 'haha' : s < 2.2 ? 'chuckle' : 'smug'; F.up = 0.3 * on;
  }

  function dizzy(u, t, F, calm) {
    // The arm is too long for a head this heavy: it wanders round, he staggers under it, always half a step late.
    const w = ease(u / 0.2) * (1 - ease((u - 1.72) / 0.26)), q = u * 6.6; toWrist(1.3 * sin(q), 4.4 + 0.35 * cos(q * 2), 0.85 + 0.65 * cos(q), w); P.hr = -0.4 * sin(q - 0.4) * w; P.hp = (0.05 + 0.2 * cos(q - 0.4)) * w; P.hy = 0.25 * sin(q) * w; P.rz = -0.16 * sin(q - 0.9) * w; P.rx = 0.12 * cos(q - 0.9) * w; P.x = -0.35 * sin(q - 0.9) * w; P.y = -0.08 * w; P.dizzy = w;
    for (const i of [0, 1]) { const f = max(0, sin(q - 0.6 + (i ? 0 : PI))) * w; put(i, 0.18 * cos(q) * f, 0.4 * f, 0.3 * f * cos(q), sides[i] * 0.1 * f); } F.mood = u < 0.35 ? 'stun' : 'dazed'; F.look = sin(q); F.up = cos(q);
  }

  // ---- without the slab
  const lie = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ')), AWAYSLAB = { to: V(-4.7, 0, 0.6), lie: lie(0, 1.25, 0) }, WL = { to: V(4.3, 0, 2.7), lie: lie(0, 0.7, 0) }, WR = { to: V(-3.0, 0, 4.4), lie: lie(0, -0.5, 0) };
  const wedgeOff = (i, s, up = 13) => (i ? fling('wedgeL', s, WL.to, WL.lie, up, [0, 0, 1], -2, V(2.3, 1.1, 4.1)) : fling('wedgeR', s, WR.to, WR.lie, up, [0, 0, 1], 2, V(-2.3, 1.1, 4.1)));
  const gone = (s = 9) => { P.bare = 1; fling('slab', s, AWAYSLAB.to, AWAYSLAB.lie, 10, [0, 0, 1], 1, V(0, 0.45, 4.15)); };
  function disarmed(u, t, F, calm) {
    const HITB = 2.35, OFF = 3.1, TONK = 5.05; wedgeOff(1, u + 0.001); cue('unlatch', true); P.near = 1; F.brow = 0.8;
    const down = (k, y, z = 2.05) => { P.tie = 0; toWrist(0, y, z, k); P.rx = 0.2 * k; P.hp = 0.05 * (1 - k); };
    if (u < 0.55) { down(1, BOTTOM); P.touch = 1; P.hum = 1 - u; const h = beat(u, 0, 0.05, 0.08, 0.3); P.hr = 0.07 * h; P.x = -0.05 * h; P.rz = 0.05 * h; F.mood = u < 0.16 ? 'stun' : 'shock'; F.look = 0.9 * ease((u - 0.15) / 0.1); return; }
    if (u < OFF) {
      // One side holds nothing any more: he lifts, and his jaw hangs askew. What of it! He strikes all the same, with a corner.
      const up = ease((u - 0.55) / 0.4), look = beat(u, 1.05, 1.2, 1.5, 1.65), a = ease((u - 1.75) / 0.36), w = ease((u - HITB + 0.17) / 0.17), e = u - HITB; P.skew = 0.4 * snap(u - 0.68, 0.12, 0.35); P.near = 0; down(1 - up, BOTTOM); P.wy += 0.35 * up; P.hp += 0.3 * look; P.hr = 0.16 * look; P.wx += 0.3 * look; F.look = 0.7 * look; F.up = -0.9 * look; F.mood = u < 1.0 ? 'shock' : u < 1.65 ? 'dazed' : u < 2.15 ? 'rage' : e < 0 ? 'bellow' : e < 0.1 ? 'stun' : 'blink'; F.brow = u > 1.65 && e < 0 ? -1 : 0.9;
      if (a > 0) { toWrist(0, 5.7, -1.1, a); P.hp = mix(P.hp, -0.7, a); P.rx = -0.25 * a; P.y = 0.1 * a; if (w > 0) { P.near = w; P.tie = 0; toWrist(0, BOTTOM + 0.8, 2.1, w); P.hp = -0.7 * (1 - w); P.rx = mix(-0.25, 0.25, w); P.y = 0.1 * (1 - w); P.hr = 0.12 * w; } }
      if (e >= 0) { P.touch = 1; cue('corner', true); const h = hop(clamp01(e / 0.32)); P.y = 0.6 * h; for (const i of [0, 1]) put(i, -0.2 * h, 0.6 * h * (i ? 1 : 0.8), 0.5 * h, 0); P.hr = 0.12 + 0.05 * sin(e * 50) * exp(-e * 5); P.shake = 1.6 * exp(-e * 2.2); P.hum = exp(-e * 3); } return;
    }
    // The other wedge. The head goes up without its hammer, far too light.
    const s = u - OFF; gone(s); wedgeOff(0, s + 0.001); cue('off', true); cue('thump', s > 0.42); cue('clank', s > 0.75); P.near = 0;
    const pop = snap(s, 0.14, 0.4) * (1 - ease((s - 0.4) / 0.4)), see = beat(u, 3.75, 3.92, 4.25, 4.4), a = ease((u - 4.45) / 0.34), w = ease((u - TONK + 0.17) / 0.17), up = ease((u - 5.8) / 0.4), e = u - TONK;
    down(1 - ease(s / 0.12), BOTTOM); P.wy += 1.4 * pop; P.wz -= 0.5 * pop; P.es = 1 - 0.7 * min(1, pop); P.hp = 0.05 - 0.25 * pop; P.y = 0.2 * pop; P.hy = -0.55 * see; P.wx = -0.9 * see; P.hp += 0.28 * see; P.wy -= 0.2 * see; F.look = -0.9 * see; F.up = -0.6 * see; F.mood = u < 4.3 ? 'shock' : 'rage'; F.brow = u < 4.3 ? 0.9 : -1;
    // He is still a hammer! ... tonk.
    if (a > 0) { toWrist(0, 5.75, -1.1, a); P.hp = mix(P.hp, -0.8, a); P.rx = -0.28 * a; P.y = 0.12 * a; if (w > 0) { P.near = w; toWrist(0, CHIN, 2.0, w); P.hp = mix(-0.8, 0, w); P.rx = mix(-0.28, 0.3, w); P.y = mix(0.12, -0.25, w); } F.mood = w <= 0 ? 'rage' : e < 0 ? 'bellow' : e < 0.14 ? 'stun' : e < 0.5 ? 'blink' : 'shock'; F.look = e > 0.5 ? 0.6 * sin(e * 14) : 0; F.brow = e > 0 ? 1 : -1; if (e >= 0) { P.touch = up <= 0 ? 1 : 0; cue('tonk', true); P.shake = 2.2 * exp(-e * 1.4); P.hr = 0.05 * sin(e * 60) * exp(-e * 4); } }
    // It hurt. Down he sits on his hip block.
    if (up > 0) { const sit = ease((u - 6.0) / 0.4), sad = ease((u - 6.8) / 0.6); P.near = 1; P.touch = 0; toWrist(0, 4.0, 0.2, up); toWrist(0, 3.7 - 0.25 * sad, -0.35, sit); seat(sit); P.y = -0.25 * (1 - up) * (1 - sit) + 0.3 * hop(sit) + 0.04 * sit; P.rx = 0.3 * (1 - up) - 0.1 * sit; P.hp = 0.05 * sit + 0.16 * sad; P.hr = 0.2 * sin((u - 5.8) * 7) * (1 - sad) * exp(-(u - 5.8)) + 0.1 * sad; F.mood = u < 6.7 ? 'dazed' : 'sleepy'; F.brow = 1; P.sad = sad; F.up = -0.6 * sad; F.look = -0.5 * sad; cue('sat', sit >= 1); P.dizzy = beat(u, 5.7, 5.8, 6.4, 6.8); }
  }

  // Face down on the floor in front of his boots, the arm over it like a roof. One corner tips up until an eye looks out. Down again, small. Then slowly all of him.
  function surrender(u, t, F, calm) {
    gone(); wedgeOff(0, 9); wedgeOff(1, 9); const fold = ease(u / 0.34), peek = ease((u - 1.35) / 0.4) * (1 - ease((u - 2.3) / 0.13)), again = 0.2 * beat(u, 2.5, 2.62, 2.7, 2.85), up = ease((u - 2.85) / 0.95), w = fold * (1 - up), lid = peek + again, hide = clamp01(w * (1 - 1.2 * peek)) * calm;
    P.tie = 0; P.near = 1; toWrist(0, 3.8, 2.15, w); if (up > 0) toWrist(0, 4.0, 0.2, up * ease(up * 1.2)); P.hp = mix(0.05, PI / 2, w) + 0.12 * up; P.touch = fold > 0.96 && up <= 0 ? 1 : 0; P.y = -0.2 * w - 0.08 * up; P.rx = 0.28 * w; P.z = 0.1 * w;
    P.gap = 0.07; P.tipx = -0.68 * lid; P.tipz = 0.36 * lid; P.tipx += 0.02 * sin(u * 41) * hide; P.tipz += 0.022 * sin(u * 37 + 1) * hide; P.wx = 0.035 * sin(u * 43) * hide; P.rz = 0.035 * sin(u * 39) * hide; P.y += 0.03 * sin(u * 45) * hide;
    for (const i of [0, 1]) { const a = clamp01((u - 0.03 - 0.06 * i) / 0.22), b = clamp01((u - 3.1 - 0.25 * i) / 0.24), k = ease(a) * (1 - ease(b)); put(i, -0.15 * k, 0.2 * sin(PI * a) + 0.18 * sin(PI * b), 0, sides[i] * 0.42 * k, sides[i] * mix(0.16, 0.3, k)); }
    F.mood = lid > 0.3 ? 'shock' : 'blink'; if (up > 0.25) { F.mood = 'sleepy'; P.sad = 0.8; } F.brow = 1; F.up = lid > 0.3 ? 0.9 : 0.2 * up; F.look = peek > 0.9 ? 0.6 * sin((u - 1.6) * 8) : 0; cue('fold', u > 0.32);
  }

  // A new path. Three soft pats on the loose ground, a look back at the small one, one hop sideways by his own width (the ground comes to him while both boots are in the air), and the small one tries the finished piece.
  function helps(u, t, F, calm) {
    P.props = 1; const TAPS = [0.55, 1.1, 1.65], hopK = clamp01((u - 3.0) / 0.5), s = (P.sc = ease(hopK)), LEFT = [1, 0.7, 0.46, 0.2]; let heap = LEFT[0], gap = 0.75; TAPS.forEach((n, i) => { heap = mix(heap, LEFT[i + 1], ease((u - n + 0.02) / 0.05)); gap = min(gap, 0.75 * min(1, abs(u - n) / 0.24) ** 1.4); cue('pat' + i, u >= n && u < 3); }); P.heap = heap;
    const work = 1 - ease((u - 1.95) / 0.35) + ease((u - 4.75) / 0.4), air = hop(hopK), nod = beat(u, 2.45, 2.55, 2.6, 2.75) + beat(u, 2.7, 2.8, 2.85, 2.98), low = max(PAVED, HEAP * heap); P.tie = 1 - work; P.rx = 0.14 * work; P.near = 1; toWrist(0, BOTTOM + low + gap, 1.75, work); P.hp = 0.05 * (1 - work); P.hum = 0;
    const back = 1 - work; P.hy = -0.5 * back * (1 - s); P.wx += -0.9 * back * (1 - s) + 0.7 * back * air; P.wy += -0.25 * nod * back; P.hp += 0.24 * nod * back; P.y += 0.55 * air - 0.16 * beat(u, 2.85, 2.95, 3.0, 3.08) - 0.16 * beat(u, 3.46, 3.52, 3.56, 3.75); P.rz = -0.16 * air; for (const i of [0, 1]) put(i, 0, 0.7 * air * (i ? 1 : 0.85), 0, 0, sides[i] * 0.16, -0.2 * air); cue('hop0', hopK >= 1 && u < 4.5);
    F.mood = u < 1.9 || u > 4.8 ? (gap < 0.2 ? 'blink' : 'chuckle') : u < 3 ? 'chuckle' : 'smug'; F.look = -0.9 * back * (1 - s); F.up = -0.5 * back;
    let x = -CELL * (1 + s), y = 0; for (const n of TAPS) y += 0.35 * hop(clamp01((u - n - 0.03) / 0.26)); for (const n of [2.1, 2.45, 2.8]) y += 0.5 * hop(clamp01((u - n) / 0.3)); for (const [n, i] of [[3.75, 0], [4.15, 1]]) { const k = clamp01((u - n) / 0.36); x += (CELL / 2) * ease(k); y += 0.8 * hop(k); } y += 0.4 * hop(clamp01((u - 4.6) / 0.28)); P.kx = x; P.ky = y;
  }

  // One blow too many on a bell.
  function die(u, t, F, calm) {
    const B = 0.95, k = clamp01(u / B), s = u - B; bell(u + 0.6, 9, 0.5 + 0.9 * k); P.wy += 0.9 * ease(k * 1.4); P.hp = -0.3 * snap(u, 0.05, 0) * (1 - k); P.y = 0.1 * k; P.hum = 1 + 2 * k; P.shake = 2.5 * k; F.glow = k; F.mood = k < 0.35 ? 'stun' : 'shock'; F.brow = 1; for (const i of [0, 1]) { const q = max(0, sin(u * 34 + i * PI)) * ease(k * 3) * calm; put(i, 0, (0.08 + 0.26 * k) * q, 0.3 * k * q); }
    if (s <= 0) return; cue('burst', true); for (const n of ['ring', 'ringArm', 'ringBody', 'ringFeet', 'hum', 'shake']) P[n] = 0; F.glow = 0; F.mood = 'ko'; P.bare = 1; P.dead = 1;
    const e = lie, v = (x, z) => V(x, 0, z);
    fling('slab', s, v(-3.7, 0.4), e(0, 0.7, 0), 23, [1, 0, 0.3], 1); fling('head', s, v(0.5, 2.6), e(0, 0.3, 0), 18, [1, 0, 0], 1); fling('body', s, v(0.6, -2.2), e(0, 0.4, 0), 11, [0, 0, 1], 1); fling('mast', s, v(3.6, -2.7), e(0, 0.8, 0), 18, [1, 0, 0], 1); fling('arm1', s, v(4.3, 0.2), e(PI / 2, 0.6, 0), 17, [0, 0, 1], 1); fling('arm2', s, v(-2.4, -3.3), e(PI / 2, -0.9, 0), 20, [1, 0, 0], 2); fling('neck', s, v(-0.9, 6.2), e(-PI / 2, 0, 0), 22, [1, 0, 0], 2); fling('wedgeL', s, v(5.0, 2.6), WL.lie, 24, [0, 0, 1], 2); fling('wedgeR', s, v(-3.4, 6.2), WR.lie, 26, [0, 0, 1], 2);
    fling('footL', s, v(3.9, 2.2), e(0, 0.7, 0), 15, [1, 0, 0], 2); fling('footR', s, v(-3.2, 4.2), e(0, -0.4, PI / 2), 18, [1, 0, 0], 1); fling('thighL', s, v(2.6, -1.2), e(PI / 2, 0.4, 0), 19, [1, 0, 0], 2); fling('thighR', s, v(-5.4, 2.6), e(PI / 2, 2, 0), 14, [1, 0, 0], 2); fling('shinL', s, v(5.6, -1.6), e(PI / 2, 2.2, 0), 16, [1, 0, 0], 2); fling('shinR', s, v(-5.2, -1.9), e(PI / 2, 1, 0), 20, [1, 0, 0], 2); cue('rain1', s > 0.55); cue('rain2', s > 0.78);
  }

  // ---- numbers into joints
  const e = new T.Euler(), q = Q(), q2 = Q(), hq = Q(), nq = Q(), tq = Q(), sq = Q(), v = V(), w = V(), hip = V(), knee = V(), ankle = V(), X = V(), Y = V(), Z = V(), M = new T.Matrix4(), SH = V(), W = V(), E = V(), N = V(), axis = V(), pa = V(), qa = Q(), YUP = V(0, 1, 0), ZUP = V(0, 0, 1), RIGHT = V(1, 0, 0), side = V(), sp = V(), hang = V(), home = V();
  // A bone drawn hanging down from its joint; `side` is the way its pin lies.
  function bone(j, a, b, side) { j.position.copy(a); Y.subVectors(a, b).normalize(); X.copy(side).addScaledVector(Y, -side.dot(Y)).normalize(); Z.crossVectors(X, Y); j.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
  function flung({ n, t, to, lie, up, spin, turns, start }) {
    const j = J[n], c = HEART[n] ?? ZERO; qa.copy(j.quaternion); pa.copy(j.position).add(v.copy(c).applyQuaternion(qa)); const a = start ?? home.copy(REST[n] ?? pa).add(c); q2.identity();
    const under = (q) => lowOf(n, q) - v0.copy(c).applyQuaternion(q).y, [h, k] = thrown(t, max(0, a.y + under(q2)), up); q.copy(q2).slerp(lie, ease(k)); q2.setFromAxisAngle(axis.set(...spin).normalize(), turns * 2 * PI * (1 - min(1, k / 0.96))); q.premultiply(q2);
    v.set(mix(a.x, to.x, k), h - under(q), mix(a.z, to.z, k)); const stay = 1 - ease(t / 0.14); if (stay > 0) { v.lerp(pa, stay); q.slerp(qa, stay); v.y = max(v.y, -under(q)); } j.position.copy(v).sub(w.copy(c).applyQuaternion(q)); j.quaternion.copy(q);
  }
  // Where the slab hangs, seen from the wrist: set in its groove, buzzing, or swinging on its one wedge.
  const PIVOT = V(-WEDGE[0], SLABAT[1] + WEDGE[1], MID), AT = V(...SLABAT), LUG = V(WEDGE[0], WEDGE[1], 0);
  function slabIn(t) { const a = P.hum * P.calm; sq.setFromAxisAngle(ZUP, -max(0, P.skew + (P.skew > 0.05 ? G.skew.x : 0))); sp.copy(AT).sub(PIVOT).applyQuaternion(sq).add(PIVOT); sp.y -= abs(0.02 * a * sin(t * 83)) + max(0, G.slab.x); sp.x += 0.03 * a * sin(t * 101); }
  const BOX = []; for (const [x, y0, y1, d] of [[HEAD[0], -HEAD[1], HEAD[1], 1.4], [SLAB[0], -BOTTOM, -CHIN, SLAB[2]]]) for (const i of [-1, 1]) for (const j of [-1, 1]) for (const y of [y0, y1]) BOX.push(V(i * x, y, MID + j * d));
  // Keep block and slab out of hips, knees and boots.
  function clear(body) {
    const c = cos(P.ry), n = sin(P.ry); v.set(0, 0, MID).applyQuaternion(hq).add(W).sub(body.position); if (v.x * n + v.z * c < 0.4) return; let push = 0;
    BOX.forEach((p, i) => { if (P.bare && i > 7) return; v.copy(p).applyQuaternion(hq).add(W); const y = v.y; v.sub(body.position); const x = v.x * c - v.z * n, z = v.x * n + v.z * c; if (y < body.position.y + 0.62) push = max(push, (0.85 - z) * min(1, (body.position.y + 0.62 - y) / 0.3)); if (y < 1.75 && P.near < 0.5) for (const k of [0, 1]) if (sides[k] * x > FOOTX - 0.8) push = max(push, (P['z' + k] - P.z + FOOTZ - BODY[2] + SOLE[3] + 0.1 - z) * min(1, (1.75 - y) / 0.6)); });
    if (push > 0) { W.x += push * n; W.z += push * c; }
  }
  function apply() {
    const t = P.t, body = J.body, c = P.calm, wob = P.shake * c, buzz = (a, f, d = 0) => a * c * sin(t * f + d); J.all.rotation.y = P.turn; clock.value = t;
    body.rotation.set(P.rx + G.rx.x + 0.014 * wob * sin(t * 97) + buzz(0.02 * P.ringBody, 88), P.ry + 0.012 * wob * sin(t * 71), P.rz + G.rz.x + 0.016 * wob * sin(t * 83) + buzz(0.055 * P.ringBody, 79), 'YXZ'); q.setFromEuler(body.rotation);
    let low = 0; for (const p of PTS.body) low = min(low, v.copy(p).applyQuaternion(q).y);
    const y = BODY[1] + P.y + max(-0.1, G.y.x), c0 = cos(P.ry), s0 = sin(P.ry); body.position.set(P.x + BODY[2] * s0 + buzz(0.05 * P.ringBody, 79), mix(max(y, 0.01 - low), -low + max(0, P.y), P.sit), P.z + BODY[2] * c0);
    // Head: how it stands, then where the wrist has to be.
    nq.setFromEuler(e.set(P.hp + G.hp.x + 0.012 * wob * sin(t * 89), P.ry + P.hy, 0, 'YXZ')); if (P.tipx || P.tipz) nq.premultiply(q2.setFromEuler(e.set(P.tipx, 0, P.tipz, 'XYZ')));
    hq.copy(nq).multiply(tq.setFromAxisAngle(ZUP, P.tw + P.hr + G.hr.x + 0.016 * wob * sin(t * 77) + buzz(0.06 * P.ring, 92))); slabIn(t);
    let deep = lowOf('head', hq); if (!P.bare) { q2.copy(hq).multiply(sq); deep = min(deep, v.copy(sp).applyQuaternion(hq).y + lowOf('slab', q2)); }
    W.set(P.wx * c0 + P.wz * s0, P.wy + G.wy.x, -P.wx * s0 + P.wz * c0); W.x += P.tie * P.x; W.z += P.tie * P.z; W.y += P.tie * P.y; W.x += buzz(0.17 * P.ring * c0, 92); W.z -= buzz(0.17 * P.ring * s0, 92); W.y = mix(W.y, P.gap - deep, P.touch); W.y = max(W.y, -deep); clear(body);
    const most = ARM - 0.04; SH.copy(body.position);
    for (let i = 0; i < 2; i++) { v.subVectors(W, SH); const d = v.length(), least = max(1.3, ARM * sqrt(max(0, 1 - P.es * P.es))); if (d > most) { v.multiplyScalar((d - most) / d); if (P.touch > 0.5) { body.position.add(v); SH.copy(body.position); } else W.sub(v); } else if (d < min(least, most) && P.touch < 0.5) { W.copy(SH).addScaledVector(v, min(least, most) / (d || 1)); } W.y = max(W.y, -deep); }

    // Boots: turned about toe or heel, whichever stays down.
    for (const i of [0, 1]) {
      const foot = J['foot' + 'RL'[i]], pitch = P['p' + i]; foot.rotation.set(pitch, P['w' + i], P['r' + i], 'YXZ'); let fl = 9; for (const p of UNDER) fl = min(fl, v.copy(p).applyQuaternion(foot.quaternion).y); const o = pitch > 0 ? SOLE[3] : SOLE[1], z = o * (1 - cos(pitch)), a = P['w' + i], lift = 0.07 * P.ringFeet * c * max(0, sin(t * 61 + i * PI));
      foot.position.set(sides[i] * FOOTX + P['x' + i] + z * sin(a), P['y' + i] + lift - fl, FOOTZ + P['z' + i] + z * cos(a));
    }
    const reach = (i) => { ankle.set(0, ANKLE, -0.08).applyQuaternion(J['foot' + 'RL'[i]].quaternion).add(J['foot' + 'RL'[i]].position); hip.set(sides[i] * HIPX, HIPY, HIPZ).applyQuaternion(q).add(body.position); return v.subVectors(hip, ankle).length(); };
    if (P.sit < 0.5) { for (let n = 0; n < 4; n++) for (const i of [0, 1]) { const d = reach(i); if (d > REACH && P['y' + i] < 0.001) { v.multiplyScalar((d - REACH) / d); body.position.sub(v); } } body.position.y = max(body.position.y, 0.01 - low); SH.copy(body.position); v.subVectors(W, SH); const d = v.length(); if (d > most) W.sub(v.multiplyScalar((d - most) / d)); W.y = max(W.y, -deep); }
    side.copy(RIGHT).applyEuler(e.set(0, P.ry, 0));
    for (const i of [0, 1]) {
      const n = 'RL'[i], foot = J['foot' + n]; let d = reach(i); if (d > REACH) { v.multiplyScalar((d - REACH) / d); foot.position.add(v); let fl = 9; for (const p of UNDER) fl = min(fl, w.copy(p).applyQuaternion(foot.quaternion).y); foot.position.y = max(foot.position.y, -fl); d = reach(i); }
      d = min(d, THIGH + SHIN - 0.001); Y.subVectors(ankle, hip).normalize(); const a = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d), h = sqrt(max(0, THIGH * THIGH - a * a)); N.set(sides[i] * mix(0.55, 0.15, P.sit), mix(0.1, 1.4, P.sit), mix(1, 0.2, P.sit)).applyEuler(e.set(0, P.ry, 0)); N.addScaledVector(Y, -N.dot(Y)).normalize(); knee.copy(hip).addScaledVector(Y, a).addScaledVector(N, h); bone(J['thigh' + n], hip, knee, side); bone(J['shin' + n], knee, ankle, side);
    }
    // The fork turns towards the wrist; the elbow stands out up and back.
    v.subVectors(W, SH); w.copy(v).applyQuaternion(q2.copy(q).invert()); const back = w.z < 0 ? -1 : 1, yaw = Math.atan2(w.x * back, abs(w.z)) * ease(hypot(w.x, w.z) / 0.9); q2.copy(q).multiply(tq.setFromAxisAngle(YUP, yaw)); J.mast.position.copy(SH); J.mast.quaternion.copy(q2);
    side.copy(RIGHT).applyQuaternion(q2); const D = v.length(), along = (L1 * L1 - L2 * L2 + D * D) / (2 * D); N.crossVectors(v, side).normalize(); E.copy(SH).addScaledVector(v, along / D).addScaledVector(N, sqrt(max(0, L1 * L1 - along * along))); E.addScaledVector(side, buzz(0.12 * P.ringArm, 85));
    bone(J.arm1, SH, E, side); bone(J.arm2, E, W, side); J.neck.position.copy(W); J.neck.quaternion.copy(nq); J.head.position.copy(W); J.head.quaternion.copy(hq);
    J.slab.position.copy(sp).applyQuaternion(hq).add(W); J.slab.quaternion.copy(hq).multiply(sq);
    // The wedges stick in head and lug; with the slab askew the right one still holds.
    for (const [n, s] of [['wedgeL', 1], ['wedgeR', -1]]) { hang.set(s * (WEDGE[0] + max(0, G.wedge.x)), SLABAT[1] + WEDGE[1], MID); J[n].position.copy(hang).applyQuaternion(hq).add(W); J[n].quaternion.copy(hq); }
    for (const [n, s] of [['ghostA', 1], ['ghostB', -1]]) { const g = J[n], a = P.ring * c, on = (g.visible = a > 0.12 && !P.bare); if (on) { g.position.copy(W); w.set(cos(P.ry), 0, -sin(P.ry)).multiplyScalar(s * (0.36 * a)); g.position.add(w); g.quaternion.copy(nq).multiply(tq.setFromAxisAngle(ZUP, P.tw + P.hr - s * 0.09 * a)); g.position.add(v.set(0, 0, -0.3).applyQuaternion(g.quaternion)); const l = v.copy(AT).applyQuaternion(g.quaternion).y + lowOf('slab', g.quaternion) + g.position.y; if (l < 0) g.position.y -= l; } }
    me.thin.opacity = 0.34 * clamp01(P.ring * 1.6);
    for (const f of P.fl) flung(f);
    for (const n of ['tile0', 'tile1', 'loose0', 'loose1', 'loose2', 'kid']) J[n].visible = !!P.props;
    if (P.props) { const s = P.sc, set = (n, x, k) => { J[n].position.set(x, 0.002, PATHZ); J[n].scale.set(1, max(0.01, k), 1); J[n].visible = k > 0.02; }; set('tile0', -CELL * (1 + s), 1 - s); set('tile1', -CELL * s, clamp01((1 - P.heap) / 0.8)); set('loose0', 0, s > 0 || P.heap < 0.21 ? 0 : P.heap); set('loose1', CELL * (1 - s), 1); set('loose2', CELL * (2 - s), s); J.kid.position.set(P.kx, PAVED + P.ky, PATHZ); J.kid.rotation.y = 0.7; }
    live.dizzy = P.dizzy;
    const F = P.F, face = me.face; face.express(F.mood); face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up))); face.brow = F.brow; face.glow = F.glow; face.flash = clamp01(S.flash ?? 0); face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash; if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }

  const SOLID = new Set(['t', 'calm', 'bare', 'props', 'dead', 'sc', 'heap', 'kx', 'ky', 'near']), ROUND = new Set(['tw', 'turn', 'hp']);
  function pose(s) {
    S = s; const { time: t = 0, phase: k = 'idle', move: m = 0 } = s, id = k + (s.extra?.act ?? ''), old = P; aim(s);
    const halt = id === wasK && k === 'idle' && abs(m - wasM) > 0.3; // stops or sets off all at once: the head needs a moment for the way
    if (id !== wasK || t < wasT || halt) { fade = halt ? 0.36 : 0.14; from = t >= wasT && t - wasT < 0.12 && !old.fl.length && !(P.fl.length > 1) && old.F.mood ? old : null; start = t; heard = {}; }
    wasK = id; wasT = t; wasM = m; const left = from ? 1 - ease((t - start) / fade) : 0;
    if (left > 0) { for (const i of [0, 1]) P['y' + i] += 0.5 * left * (1 - left) * 4 * min(0.3, hypot(P['x' + i] - from['x' + i], P['z' + i] - from['z' + i])); for (const n in from) if (typeof P[n] === 'number' && typeof from[n] === 'number' && !SOLID.has(n)) { let a = from[n]; if (ROUND.has(n)) a -= 2 * PI * Math.round((a - P[n]) / (2 * PI)); P[n] = mix(P[n], a, left); } }
    apply();
  }

  // ---- what is heard and seen the moment something happens
  const emit = (n, o) => me.fx?.emit(n, o), at = (n, x, y, z, o = {}) => ({ on: J[n], x, y, z, ...o }), ground = (x, z, o) => ({ on: J.all, x, y: 0.04, z, ...o }), STEEL = ['#c9ced6', '#d8b98a'];
  const under = () => v.set(0, P.bare ? -CHIN : -BOTTOM, MID).applyQuaternion(J.head.quaternion).add(J.head.position), stampDust = (i, n = 4) => emit('puff', ground(sides[i] * FOOTX + P['x' + i], P['z' + i] + 0.2, { n, r: 0.2, speed: 1.3 }));
  const DO = {
    over: () => { G.wy.v -= 1.5; }, whirr: () => emit('sparks', at('neck', 0, 0.8, 0.6, { dir: [0, 1, -0.5], n: 8, speed: 3 })), whip: () => emit('slash', { on: J.all, x: 0, y: 2.6, z: -0.3, axis: [1, 0, 0], dir: [0, 1, 0.35], r: 4.2, sweep: 2.4, wide: 0.34, life: 0.26, color: 'cream' }),
    slam: () => { under(); emit('slam', ground(v.x, v.z, { r: 2.7, cracks: false, star: false })); emit('puff', ground(v.x, v.z + 0.5, { n: 12, r: 0.36, speed: 3.4 })); emit('sparks', ground(v.x, v.z + 0.8, { n: 22, speed: 6.5, spread: 1 })); emit('chips', ground(v.x, v.z + 0.8, { n: 7, speed: 4.5, colors: STEEL })); G.slab.v += 3; G.wedge.v += 1.6; }, drop: () => { stampDust(0, 6); stampDust(1, 6); },
    tock: () => { emit('clink', at('footL', 0, 0.9, 1.3, { dir: [0, 1, 0.3], r: 0.8 })); G.slab.v += 3; }, ding: () => { G.slab.v += 2; G.wedge.v += 1; }, scrape: () => { under(); emit('puff', ground(v.x, v.z, { n: 3, r: 0.18 })); }, heave: () => { stampDust(0, 6); stampDust(1, 6); }, halt: () => { stampDust(0, 7); stampDust(1, 7); G.rx.v += 1.5; },
    unlatch: () => { emit('clink', { on: J.all, x: 2.3, y: 1.1, z: 4.1, dir: [1, 0.4, 0.4], r: 0.8 }); emit('sparks', { on: J.all, x: 2.3, y: 1.1, z: 4.1, dir: [1, 0.6, 0], n: 14, speed: 5 }); }, corner: () => { emit('slam', ground(1.9, 4.2, { r: 1.2, cracks: false, star: false })); emit('sparks', ground(1.9, 4.2, { n: 14, speed: 5 })); emit('puff', ground(1.9, 4.2, { n: 5, r: 0.24, speed: 2 })); G.skew.v += 2.5; },
    off: () => { emit('clink', { on: J.all, x: -2.3, y: 1.1, z: 4.1, dir: [-1, 0.4, 0.4], r: 0.8 }); G.wy.v += 4; }, thump: () => { emit('slam', ground(-4.6, 0.8, { r: 1.7, cracks: false, star: false })); emit('puff', ground(-4.6, 0.8, { n: 11, r: 0.32, speed: 2 })); }, clank: () => emit('puff', ground(-4.6, 0.8, { n: 4, r: 0.2 })),
    tonk: () => { under(); emit('clink', ground(v.x, v.z + 1.5, { dir: [0, 1, 0], r: 0.4 })); emit('puff', ground(v.x, v.z + 1.2, { n: 2, r: 0.12, speed: 0.8 })); }, sat: () => emit('puff', ground(0, -0.6, { n: 6, r: 0.22, speed: 1.4 })), fold: () => emit('puff', ground(0, 3, { n: 3, r: 0.16, speed: 1 })),
    burst: () => { emit('blast', at('body', 0, 1.8, 0.8, { r: 1.8, colors: ['red', 'blue', 'yellow', 'steel'] })); emit('puff', at('body', 0, 1.8, 0.8, { n: 12, r: 0.5, speed: 4 })); emit('chips', at('body', 0, 2, 0.8, { n: 16, speed: 6, colors: ['red', 'blue', '#c9ced6'] })); }, rain1: () => emit('puff', ground(1.5, 1.5, { n: 6, r: 0.2, speed: 1.2 })), rain2: () => { emit('puff', ground(-3.7, 0.6, { n: 8, r: 0.26, speed: 1.6 })); },
  };
  function hear(n) {
    if (DO[n]) return DO[n](); const k = n.match(/^[a-z]+/)[0], i = +(n.match(/\d/)?.[0] ?? 0);
    if (k === 'ratchet' || k === 'click') { emit('sparks', at('neck', 0.8, 0.3, 0.55, { dir: [0.8, 0.3, 0.2], n: k === 'click' ? 2 : 6, speed: 2.4 })); G.hr.v += (i % 2 ? 1 : -1) * 0.9; } else if (k === 'step' || k === 'stamp') stampDust(i, 3); else if (k === 'tread') { stampDust(0, 2); stampDust(1, 2); } else if (k === 'thud') { under(); emit('puff', ground(v.x - 1.5, v.z, { n: 4, r: 0.22, speed: 1.8 })); emit('puff', ground(v.x + 1.5, v.z, { n: 4, r: 0.22, speed: 1.8 })); G.slab.v += 1.6; G.wedge.v += 0.8; }
    else if (k === 'note' || k === 'tap') { under(); emit('puff', ground(v.x, v.z + 1.4, { n: 2, r: 0.12, speed: 1 })); G.slab.v += 1.2; G.wedge.v += 0.6; } else if (k === 'pat') { emit('puff', { on: J.all, x: -1.9, y: 0.3, z: PATHZ + 0.6, n: 3, r: 0.18, speed: 1 }); emit('puff', { on: J.all, x: 1.9, y: 0.3, z: PATHZ + 0.6, n: 3, r: 0.18, speed: 1 }); }
    else if (k === 'swing') { const a = P.turn; emit('slash', { on: me.root, x: 0, y: 3.0, z: 0, axis: [0, 1, 0], dir: [sin(a), 0, cos(a)], r: 4.6, sweep: 2.4, wide: 0.3, life: 0.24, color: 'cream' }); emit('puff', ground(0, 0.6, { n: 2, r: 0.16 })); } else if (k === 'hop') { stampDust(0, 2); stampDust(1, 2); } else if (k === 'slap') { under(); emit('puff', ground(v.x, v.z + 1.2, { n: 7, r: 0.26, speed: 2 })); emit('sparks', ground(v.x, v.z + 1.4, { n: 8, speed: 3.5 })); G.slab.v += 2; } else if (k === 'rub') emit('sparks', at('arm2', 0, -0.9, 0.5, { dir: [0, 0.5, 1], n: 3, speed: 1.6 }));
  }

  // The kit has no mouth turned down: the same mouth, mirrored top to bottom. (Trick and warning from pounder: write the outline only when it changes.)
  const MOUTH = [68], mine = [], raw = []; let frown = 0;
  function mouth(dt) {
    const u = me.face?.uniforms, L = u?.uP?.value; if (!L) return; frown += (P.sad - frown) * (1 - exp(-dt * 30)); if (abs(P.sad - frown) < 0.01) frown = P.sad; const n = u.uL.value[2].y, B = u.uB.value[2]; let lo = 1e9, hi = -1e9;
    if (mine.n !== n || mine.some((y, i) => y !== L[MOUTH[0] + i].y)) { raw.length = 0; for (let i = 0; i < n; i++) raw.push(L[MOUTH[0] + i].y); } for (const y of raw) { lo = min(lo, y); hi = max(hi, y); }
    mine.length = 0; mine.n = n; raw.forEach((y, i) => mine.push((L[MOUTH[0] + i].y = mix(y, lo + hi - y, frown)))); if (frown) { B.y = lo; B.w = hi; }
  }

  // ---- time passes
  const root = V(), rootWas = V();
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1); const size = me.root.scale.x || 1; root.copy(me.root.position).divideScalar(size); const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt; speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null; rootWas.copy(root);
      const busy = P.touch > 0.5 || P.dead || abs(P.hp) > 1 || S.move > 0.05 || P.props; if (busy) { G.hp.was = G.hr.was = G.wy.was = null; }
      run(G.rx, dt, P.rx); run(G.rz, dt, P.rz); run(G.y, dt, P.sit > 0.5 ? 0 : P.y); if (busy) for (const g of [G.hp, G.hr, G.wy]) { g.x *= exp(-dt * 30); g.v *= exp(-dt * 30); } else { run(G.hp, dt, P.hp); run(G.hr, dt, P.hr); run(G.wy, dt, P.wy); }
      run(G.slab, dt, 0); run(G.wedge, dt, 0); run(G.skew, dt, P.hr);
      const b = floor(((S.time ?? 0) + 1.1) / 2.96); if (b !== winks) { winks = b; if (S.phase === 'idle') me.face?.blink?.(); }
      for (const n in P.on) if (!heard[n]) hear(n); for (const n in heard) if (!P.on[n]) delete heard[n]; for (const n in P.on) heard[n] = true;
      apply();
    }
    me.face?.tick?.(dt); mouth(dt);
  }
  pose(S); for (const n of LOOSE) REST[n] = J[n].position.clone();
  // `punch(dir, power)`: a blow knocks at everything loose, whatever he is doing. `dir` in his own space.
  return { pose, tick, punch([x, , z], power = 1) { G.rx.v += 2.2 * z * power; G.rz.v -= 2.2 * x * power; G.hp.v += 3 * z * power; G.hr.v -= 3 * x * power; G.slab.v += 1.5 * power; G.wedge.v += 1.5 * power; } };
}
