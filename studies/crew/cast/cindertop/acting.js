// How Cinder Top moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// He is a real top: he stands on two boots or on one point, his axis leans and goes round, and how far he can fall over is found from what touches the floor first.
import * as T from 'three';
import { ease, clamp01, mix, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clickKey } from '../../../bullies-v2/kit/hardware.js';
import { weld } from '../../kit/weld.js';
import { MID, HIP, ANKLE, REACH, OUT, FOOTX, SOLE, RIM, PIN, BLADES, CORD, TWIST } from './model.js';
import { look as danceAt, LOOP, TOPPLE, STILL, limpAt, LIMP } from './motion.js';
const { exp, floor, hypot, sqrt, atan2, acos } = Math, U = 1 / SCALE, TAU = 2 * PI, NONE = Object.freeze({}), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
const WALK = 1.15 * U, STAND = 0.56, PACE = 2.3, THIRD = TAU / 3;
export const CARD = { name: 'Cinder Top', line: 'A star dancer, offended by silence: his face never spins, his skirt never stops, and every fall was meant to be part of it.', weapon: 'Pirouette: winds up his skirt, throws out three curved blades and whirls round you on one steel point.', tool: 'After each dance he topples and lies there posing. Punch out a blade pin, then the brass buckle on top: the skirt flies off in two halves, and a top without a flywheel falls over.', helps: 'He is a rope winder: he turns slowly on his point and lays a tangled rope round his skirt for a little one.', size: [1.75, 3.0, 9.2] };
const T_WIND = 2.1, T_REC = 6.4, T_WALTZ = 4.6, T_DIS = 7.4, T_SUR = 4, T_HELP = 4.8, T_FID = 8.8, T_DIE = 2.8;
export const REEL = {
  'Pirouette!': [['notice', 0.7], ['wind', T_WIND], ['strike', LOOP], ['recover', T_REC]],
  'Waltz!': [['notice', 0.45], ['act', T_WALTZ, { extra: { act: 'waltz' } }]],
  'Walk': [['idle', 2.61, { move: 1 }]],
  'Fidget': [['act', T_FID, { calm: true, extra: { act: 'fidget' } }]],
  'Laugh': [['laugh', 2.4]], 'Gasp': [['gasp', 0.8]], 'Panic': [['panic', 1.4]], 'Punched': [['ouch', 0.5, { hit: 1 }]], 'Dizzy': [['stun', 2, { hit: 1 }]],
  'Disarmed': [['act', T_DIS, { extra: { act: 'disarmed' }, hit: 1 }]], 'Surrender': [['act', T_SUR, { extra: { act: 'surrender' } }]], 'Helps': [['act', T_HELP, { extra: { act: 'helps' } }], ['act', T_HELP, { extra: { act: 'helps' } }]],
  'Knocked out': [['die', T_DIE, { hit: 1 }]],
};
export const SOLES = ['footL', 'footR'];
const UNDER = (([w, back, mid, tip]) => [[-w, back], [w, back], [w, mid], [-w, mid], [w * 0.7, tip], [-w * 0.7, tip]])(SOLE).map(([x, z]) => V(x, 0, z));
const spring = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
function run(s, dt, want, push = 0) {
  if (s.was !== null) s.x -= (want - s.was) * s.lag;
  s.was = want;
  for (let left = dt; left > 1e-6; left -= 1 / 240) { const h = min(left, 1 / 240); s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h; s.x += s.v * h; }
  if (abs(s.x) > s.limit) { s.x = max(-s.limit, min(s.limit, s.x)); s.v *= 0.4; }
}
// Something that snaps into place and rings a little. s = seconds since.
const snap = (s, quick = 0.07, ring = 0.25) => (s <= 0 ? 0 : ease(s / quick) + (s > quick ? ring * sin((s - quick) * 42) * exp(-(s - quick) * 13) : 0));
// A thing thrown up with `up` from height `h`: [height, how far along 0..1, number of landings].
function thrown(t, h, up, g = 62) {
  const t1 = (up + sqrt(up * up + 2 * g * h)) / g; if (t <= 0) return [h, 0, 0]; if (t < t1) return [max(0, h + up * t - (g * t * t) / 2), (0.86 * t) / t1, 0];
  let v = (g * t1 - up) * 0.36, s = t - t1, n = 1; const far = 0.86 + 0.14 * (1 - exp(-s * 5)); while (n < 4) { const d = (2 * v) / g; if (s < d) return [max(0, v * s - (g * s * s) / 2), far, n]; s -= d; v *= 0.38; n++; } return [0, far, n];
}
const KID = V(-4.4, 0, 2.9), HEAP = V(-5.35, 0, 3.75), LAID = RIM + CORD, SEG = (LAID * 6 * PI) / 250;

export function makeActing(me) {
  weld(me);
  const J = me.joints, live = (me.live = { spin: 0, dizzy: 0 }), L = me.lights;
  const foot0 = (i) => ({ ['x' + i]: 0, ['y' + i]: 0, ['z' + i]: 0, ['p' + i]: 0, ['w' + i]: sides[i] * 0.3, ['a' + i]: 0, ['ax' + i]: sides[i] * 0.98, ['ay' + i]: 1.77, ['az' + i]: 0, ['qx' + i]: 0, ['qy' + i]: 0, ['qz' + i]: 0, ['qw' + i]: 1 });
  const fresh = () => ({ x: 0, z: 0, y: 0, dy: 0, lx: 0, lz: 0, yaw: 0, tip: 0, ext: 0, flat: 0, spin: 0, w: 0, tx: 0, tz: 0, drop: 0, open: 1, oA: 0, oB: 0, oC: 0, hy: 0, nod: 0, key: 0, shake: 0, dizzy: 0, crack: 0, sad: 0, ...foot0(0), ...foot0(1) });
  let P = Object.assign(fresh(), { F: {}, on: {}, fl: [] }), from = null, start = -9, wasK = '', wasT = -9, S = { time: 0, phase: 'idle', p: 0 }, speed = null, winks = 0, heard = {}, rest = 0;
  const G = { lx: spring(9, 0.24, 0.22, 0.14), lz: spring(9, 0.24, 0.22, 0.14), y: spring(17, 0.3, 0.2, 0.12), tx: spring(13, 0.14, 0.35, 0.09), tz: spring(13, 0.14, 0.35, 0.09), drop: spring(24, 0.16, 0, 0.09), spin: spring(11, 0.2, 0.1, 0.35), A: spring(15, 0.12, 0, 0.3), B: spring(17, 0.12, 0, 0.3), C: spring(13, 0.12, 0, 0.3), key: spring(20, 0.1, 0, 0.6) };

  // ---- corners of each piece, for floors and falls: the outermost points in 386 directions
  const dirs = []; for (let x = -4; x < 5; x++) for (let y = -4; y < 5; y++) for (let z = -4; z < 5; z++) if (max(abs(x), abs(y), abs(z)) === 4) dirs.push(V(x, y, z).normalize());
  me.root.updateMatrixWorld(true);
  const corners = (root, more = []) => { const best = dirs.map(() => [-1e9, null]), known = new Set(), back = J[root].matrixWorld.clone().invert(), M = new T.Matrix4(), v = V(), seen = new Map(); for (const n of [root, ...more]) for (const m of J[n].children) { if (!m.isMesh || m.name === 'cracks' || m.name === 'face' || /^rope/.test(m.name)) continue; M.multiplyMatrices(back, m.matrixWorld); const A = m.geometry.attributes.position; for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(M); const id = `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`; if (known.has(id)) continue; known.add(id); dirs.forEach((d, k) => { const s = d.dot(v); if (s > best[k][0]) best[k] = [s, v.clone()]; }); } } for (const [, p] of best) if (p) seen.set(p.toArray().map((x) => x.toFixed(2)).join(), p); return [...seen.values()]; };
  const PTS = Object.fromEntries([['head'], ['body'], ['halfL'], ['halfR'], ['buckle'], ['point'], ['bladeA'], ['bladeB'], ['bladeC'], ['legL'], ['legR'], ['footL'], ['footR']].map(([n]) => [n, corners(n)])), SHELL = { halfL: corners('halfL', ['buckle']), halfR: PTS.halfR }, WITH = { halfL: corners('halfL', ['bladeC']), halfR: corners('halfR', ['bladeB']) }; for (let i = 0; i < 12; i++) PTS.head.push(V(0.86 * cos(i * PI / 6), 4.05, 0.86 * sin(i * PI / 6)));
  const REST = {}, HOME = {}; for (const n in PTS) { const o = V(); for (let j = J[n]; j && j !== J.all; j = j.parent) o.add(j.position); REST[n] = o; } for (const n of ['body', 'head', 'skirt', ...Object.keys(PTS)]) HOME[n] = J[n].position.clone();
  const v0 = V(), lowOf = (n, q, pts = PTS[n]) => { let y = 1e9; for (const p of pts) y = min(y, v0.copy(p).applyQuaternion(q).y); return y; };

  // ---- wishes
  const put = (i, x, z, y = 0, pitch = 0, yaw = sides[i] * 0.3) => { P['x' + i] = x; P['z' + i] = z; P['y' + i] = max(0, y); P['p' + i] = pitch; P['w' + i] = yaw; };
  // First position: heels together, toes out.
  const first = (k = 1) => { for (const i of [0, 1]) { P['x' + i] = mix(P['x' + i], -sides[i] * 0.23, k); P['w' + i] = mix(P['w' + i], sides[i] * 0.5, k); } };
  // A boot in the air: its ankle in the space of his body (rest coordinates) and how it is turned. k = how much of it.
  const qa = Q(), qb = Q(), m0 = new T.Matrix4(), X = V(), Y = V(), Z = V();
  const air = (i, k, x, y, z, q) => { const a = P['a' + i], u = a > 0 ? k : 1; for (const [n, v] of [['ax', x], ['ay', y], ['az', z], ['qx', q.x], ['qy', q.y], ['qz', q.z], ['qw', q.w]]) P[n + i] = mix(P[n + i], v, u); P['a' + i] = a + (1 - a) * clamp01(k); };
  const tuck = (k, only) => { for (const i of [0, 1]) if (only === undefined || only === i) air(i, k, sides[i] * 0.98, 1.79, -0.08, qa.setFromAxisAngle(Y.set(0, 1, 0), sides[i] * 0.12)); };
  // A leg stretched out: way = where to (0 front, PI/2 out to its own side), up = angle from hanging down, point = how far the toe is pointed.
  const kick = (i, k, way, up, long = 1.7, point = 0.8) => {
    const a = way * sides[i], dir = v0.set(sin(up) * sin(a), -cos(up), sin(up) * cos(a)).clone(); Y.copy(dir).negate(); Z.set(0, sin(up) * cos(a), 1 - (1 - cos(up)) * cos(a)); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z); qa.setFromRotationMatrix(m0.makeBasis(X, Y, Z)).multiply(qb.setFromAxisAngle(X.set(1, 0, 0), point)); air(i, k, sides[i] * HIP[0] + dir.x * long, HIP[1] + dir.y * long, dir.z * long, qa);
  };
  const cue = (name, when) => { if (when) P.on[name] = true; };
  const fling = (n, t, to, lie, up = 14, turnAxis = [1, 0, 0], turns = 1, w = false) => { if (t > 0) P.fl.push({ n, t, to, lie, up, spin: turnAxis, turns, w }); };
  const lean = (size, way) => { P.lx += size * sin(way); P.lz += size * cos(way); };
  // Up on the point: clack, boots off the floor. k 0..1
  const rise = (k) => { P.ext = ease(k / 0.35); P.tip = ease((k - 0.25) / 0.2); tuck(ease((k - 0.35) / 0.6)); };

  function walk(t, m) {
    if (m < 0.01) return; const v = speed ?? m * WALK, a = min(0.7, (v * STAND) / PACE / 2), up = min(1, m * 1.4), toe = 0.34 * up;
    // On tiptoe in tiny proud steps. Every fourth step the skirt gives a twirl of its own.
    for (const i of [0, 1]) { const u = (((t * PACE + i / 2) % 1) + 1) % 1, x = -sides[i] * 0.3 * up, w = sides[i] * mix(0.5, 0.3, up); if (u < STAND) put(i, x, a * (1 - (2 * u) / STAND), 0, toe, w); else { const s = (u - STAND) / (1 - STAND); put(i, x, -a * cos(PI * s), 0.34 * up * sin(PI * s), toe + 0.25 * up * sin(PI * s), w); } P['a' + i] = 0; }
    const wrap = (a) => a - TAU * Math.round(a / TAU), q = (t * PACE - STAND / 2) * TAU, bar = (t * PACE) / 2, n = floor(bar), f = bar - n; P.dy += 0.2 * up + 0.08 * up * abs(cos(q)); P.lz += -0.07 * up + 0.03 * up * cos(2 * q); P.lx += sides[1] * 0.08 * up * cos(q); P.hy = 0.1 * up * sin(q);
    P.spin = up * (-0.34 * sin(q - 0.4) * (1 - span(f, 0.5, 0.95, 0.2)) + wrap(THIRD * (n + ease((f - 0.52) / 0.3))) - 0.3 * beat(f, 0.3, 0.46, 0.5, 0.58)); P.open = 1 - 0.45 * up + 0.45 * up * beat(f, 0.5, 0.6, 0.72, 0.95); P.tz += 0.03 * up * cos(2 * q);
    P.F.up = 0.2; P.F.brow = -0.2; if (up > 0.5) { P.F.mood = 'smug'; cue('tap' + (((floor(t * PACE * 2) % 2) + 2) % 2), true); }
  }

  function aim({ time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, reduce = false, extra = NONE }) {
    P = fresh(); P.F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 }; P.on = {}; P.fl = []; extra = extra ?? NONE; p = clamp01(p);
    const F = P.F, calm = (P.calm = reduce ? 0.35 : 1); P.t = t;
    // Chin high, heels together, the skirt breathing.
    if (k === 'idle' || k === 'notice') { const w = 1 - min(1, m * 2); first(); P.dy = 0.035 * sin(2.2 * t) * w; P.lz = -0.05 * w; P.lx = 0.035 * sin(1.1 * t) * w; P.spin = 0.16 * sin(1.1 * t + 0.6) * w; P.open = 1 - (0.12 + 0.12 * sin(2.2 * t + 1)) * w; P.tx = 0.03 * sin(1.1 * t + 2) * w; P.tz = 0.03 * w + 0.02 * sin(2.2 * t) * w; P.hy = 0.06 * sin(0.7 * t) * w; }
    if (k === 'idle') walk(t, m);
    if (k === 'notice') { const s = p * 0.7, up = beat(s, 0.05, 0.2, 0.42, 0.62), c = beat(s, 0.36, 0.42, 0.44, 0.52); P.dy += 0.14 * up - 0.1 * c; P.lz -= 0.09 * up; P.hy = 0.5 * beat(s, 0, 0.12, 0.2, 0.34); for (const i of [0, 1]) { P['p' + i] = 0.4 * up; } P.open = mix(P.open, 0.2, up); F.mood = s < 0.26 ? 'smug' : 'angry'; F.look = s < 0.24 ? 0.8 : 0; F.brow = -0.7 * p; cue('click', s > 0.46); }
    else if (k === 'wind') wind(p * T_WIND, t, F, calm);
    else if (k === 'strike') pirouette(p * LOOP, t, F, calm);
    else if (k === 'recover') pirouette(LOOP + p * T_REC, t, F, calm);
    else if (k === 'laugh') laugh(p * 2.4, t, F, calm);
    else if (k === 'gasp') { // Up on his point as on a chair, boots off the floor.
      const s = p * 0.8, d = ease(s / 0.09) * (1 - ease((s - 0.62) / 0.18)); P.ext = d; P.tip = ease(s / 0.05) * (1 - ease((s - 0.72) / 0.06)); P.y = 0.55 * hop(clamp01(s / 0.2)); tuck(d); first(1 - d); P.open = 1 - d; P.shake = 0.8 * d; P.drop = 0.1 * d; P.key = -1.4 * d; F.mood = 'shock'; F.brow = 0.9; cue('clack', s > 0.05); }
    else if (k === 'panic') { // He runs for his life, and has forgotten to pull in his point.
      const s = p * 1.4, d = ease(s / 0.12), q = t * 24; P.ext = d; P.tip = ease(s / 0.08); for (const i of [0, 1]) { const u = sin(q + i * PI); kick(i, d, 0, 0.75 * u * calm, 1.08 - 0.3 * max(0, cos(q + i * PI)), 0.2); } lean(0.16 * d, 0.5 * sin(s * 8)); P.lx += 0.1 * sin(q) * calm; P.spin = -0.5 * sin(q) * calm; P.open = 0.5 + 0.5 * sin(q * 0.5); P.hy = 0.55 * sin(s * 9); P.key = 3 * s; F.mood = 'shock'; F.look = sin(s * 9); F.brow = 1; cue('clack', s > 0.05); }
    else if (k === 'ouch') { const s = p * 0.5, r = snap(s, 0.05, 0) * (1 - ease((s - 0.14) / 0.34)), a = extra.from ?? 0, e = sin(a) >= 0 ? 1 : -1; P.lz = -0.38 * r; P.lx = -0.2 * r * e; P.z = 0; P.spin = -e * THIRD * (1 - (1 - clamp01(s / 0.45)) ** 2.4); P.open = 1 - 0.7 * r; P.hy = -0.3 * r * e; P.tz = 0.09 * r; P.dy = -0.12 * r; const i = e > 0 ? 1 : 0; first(); P['p' + (1 - i)] = -0.35 * r; P['y' + i] = 0.5 * r; P['p' + i] = -0.5 * r; P['z' + i] = 0.3 * r; F.mood = s < 0.3 ? 'stun' : 'dazed'; }
    else if (k === 'stun') dizzy(p * 2, t, F, calm);
    else if (k === 'sleep') { const b = 0.5 + 0.5 * sin(t * 1.6); first(); P.dy = -0.8 - 0.1 * b; P.lz = 0.16 + 0.05 * b; P.open = 0.1 + 0.15 * b; P.nod = 0.03; F.mood = 'sleepy'; }
    else if (k === 'fume') { const s = p * 3, i = floor(s), q = s - i; first(); P.y = 0; if (p < 1) { P['y' + (i % 2)] = 0.5 * sin(PI * min(1, q * 1.3)); P['p' + (i % 2)] = 0; } P.lx = 0.08 * (i % 2 ? 1 : -1) * sin(PI * q); P.spin = -THIRD * (min(i, 3) + (p < 1 ? ease(q * 2) : 0)); P.open = 1 - 0.7 * sin(PI * q); P.lz = -0.12; F.mood = 'rage'; cue('stamp' + i, q > 0.75); }
    else if (k === 'held' || k === 'thrown') { P.y = 0.5; for (const i of [0, 1]) kick(i, 1, 0.3, 0.6 * sin(t * 15 + i * PI), 1.4, 0.3); P.spin = t * 3; P.lx = 0.1 * sin(t * 7); if (k === 'thrown') P.yaw = p * 6; F.mood = 'shock'; }
    else if (k === 'die') die(p * T_DIE, t, F, calm);
    else if (k === 'act') ({ waltz, fidget, disarmed, surrender, helps }[extra.act] ?? (() => {}))(p * ({ waltz: T_WALTZ, fidget: T_FID, disarmed: T_DIS, surrender: T_SUR, helps: T_HELP }[extra.act] ?? 1), t, F, calm);
    else if (k === 'idle' && extra.calm && m < 0.01) { const u = (t % 17) - 7; if (u > 0 && u < T_FID) { Object.assign(P, fresh()); fidget(u, t, F, calm); } }
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle') { P.lz -= 0.16 * clamp01(flash); P.open -= 0.4 * clamp01(flash); }
  }

  // ---- Pirouette!  A curtsy, up on the point, four clicks backwards, and one long breath.
  const NOTCH = [0.92, 1.1, 1.26, 1.4], BACKWARD = -0.62 * NOTCH.length;
  function wind(u, t, F, calm) {
    const down = beat(u, 0, 0.26, 0.46, 0.64), up = clamp01((u - 0.56) / 0.4), hang = ease((u - 1.5) / 0.12), gone = ease((u - 0.5) / 0.14);
    let a = 0, jolt = 0; NOTCH.forEach((at, i) => { a += snap(u - at, 0.07, 0.2); jolt += beat(u, at - 0.05, at + 0.02, at + 0.05, at + 0.15) * (i % 2 ? 1 : -1); cue('notch' + i, u > at); });
    first(1 - down); P.x0 = mix(P.x0, 0.1, down); P.z0 = -0.85 * down; P.p0 = 0.6 * down; P.y0 = 0.25 * sin(PI * clamp01(u / 0.26)) + 0.28 * sin(PI * clamp01((u - 0.45) / 0.36)); P.z1 = 0.12 * down;
    P.dy = -0.62 * down; P.lz = 0.3 * down * (1 - gone * 0.4); P.lx = 0.12 * down; P.open = mix(1, 0.25, beat(u, 0, 0.12, 0.14, 0.44)); P.spin = 0.5 * down; F.up = 0.8 * down;
    rise(up); cue('clack', up > 0.35);
    P.spin += -0.62 * a; P.open = min(P.open, 1 - 0.95 * ease((u - 0.82) / 0.5)); P.hy = 0.1 * abs(jolt) + 0.13 * a / 4 * (1 - hang) + 0.0; P.lx += 0.075 * jolt; P.lz += -0.05 * abs(jolt) + 0.07 * hang; P.key = 1.5 * a; P.shake = hang * calm * 0.9;
    P.ext -= 0.22 * ease((u - 1.62) / 0.36); // he presses down on his point: the load before the leap
    F.mood = u < 0.6 ? 'smug' : u < 0.95 ? 'idle' : hang < 0.5 ? 'grit' : u < 1.86 ? 'angry' : 'manic'; F.brow = hang > 0.5 ? -1 : -0.3; F.glow = 0.7 * hang;
  }
  const D = {}, POSE = STILL + 0.1, UP = 7.45 - 0.1;
  // The dance itself comes from motion.js. Here is what he makes of it.
  function pirouette(s, t, F, calm) {
    danceAt(s, D); const lie = ease((s - TOPPLE) / 0.12), end = ease((s - UP) / 0.3), slow = clamp01((s - LOOP) / (TOPPLE - LOOP)); P.ext = mix(0.78, 1, ease(s / 0.08)); P.tip = 1; P.y = 0.5 * hop(clamp01(s / 0.2)); P.x = D.x; P.z = D.z; P.lx = D.lx; P.lz = D.lz; P.w = D.w;
    P.spin = BACKWARD * (1 - ease(s / 0.3)) + D.a; P.open = mix(0.05, 1, ease((s - 0.04) / 0.1)) * (1 - 0.55 * ease((s - 2.3) / 1.1)) - 0.2 * lie; P.key = -0.5 * D.a * (s < TOPPLE ? 1 : 1) + 6 * (1 - ease(s / 0.3)); tuck(1); P.hy = 0; const px = D.lx, pz = D.lz;
    if (s < LOOP) { cue('go', true); cue('hop', s > 0.2); F.mood = s < 0.3 ? 'bellow' : s < 1.35 ? 'manic' : 'smug'; F.brow = s < 1.35 ? -0.7 : 0; if (s > 0.25) cue('trail' + floor(s * 14), true); P.shake = 0.3 * calm; }
    else if (s < TOPPLE + 0.25) {
      // Slower. The lean grows. He calls it dancing: always the leg opposite to where he is falling goes out.
      const way = atan2(px, pz), k = ease((slow - 0.12) / 0.25); for (const i of [0, 1]) { const o = max(0, -sin(way) * sides[i]) ** 0.7, f = max(0, -cos(way)); kick(i, k * max(o, f * 0.7), mix(0.15, PI / 2, o), 0.75, 1.62, 0.9); }
      if (s < TOPPLE) P.hy = -0.35 * k * sin(way + 0.6) * slow; F.mood = slow < 0.34 ? 'smug' : slow < 0.62 ? 'idle' : slow < 0.8 ? 'grit' : 'shock'; F.look = -sin(way) * k; F.up = slow > 0.6 ? 0.6 * cos(way) : 0; F.brow = slow; cue('wob' + floor(D.f / TAU + 40), slow > 0.2 && s < TOPPLE);
    }
    if (s >= TOPPLE) {
      cue('clang', true); if (s < STILL - 0.35) cue('grind' + floor(s * 11), true);
      // Round he goes on the rim, legs in the air. Then the pose: that was the finale.
      const roll = 1 - ease((s - STILL + 0.5) / 0.4), pose = ease((s - STILL + 0.15) / 0.3) * (1 - end), sag = ease((s - 6.65) / 0.6); for (const i of [0, 1]) { const q = t * 13 + i * PI, under = max(sides[i] * sin(D.f), cos(D.f)), free = 1 - ease((under + 0.35) / 0.6); tuck(ease((s - TOPPLE) / 0.12) * roll, i); /* the boot on the low side stays in */ kick(i, free * roll * ease((s - TOPPLE) / 0.25), 0.3 + 0.2 * sin(q), 0.6 + 0.42 * sin(q) * calm, 1.4, 0.2); }
      kick(1, pose, 1.3, 1.02 - 0.62 * sag + 0.02 * sin(s * 5), 1.86 - 0.3 * sag, 1.1 - 0.9 * sag); kick(0, pose, 1.3, 1.02 - 0.5 * sag, 1.86 - 0.4 * sag, 1.1 - 0.8 * sag); P.oC = -0.7 * lie * (1 - end); /* a split, toes pointed; nobody claps, so it wilts */
      if (s < UP) { P.hy = roll * 0.5 * sin(D.f * 1.0 + 1) * lie; const l = beat(s, 6.0, 6.12, 6.32, 6.42), r = beat(s, 6.42, 6.54, 6.76, 6.9); P.hy += 0.5 * l - 0.5 * r; P.nod = 0.03 * (l + r); F.mood = s < STILL - 0.2 ? (s < TOPPLE + 0.5 ? 'shock' : 'dazed') : s < 6.02 ? 'sleepy' : s < 6.8 ? 'wink' : s < 7.02 ? 'idle' : 'angry'; F.look = s > 6 ? l - r : 0; F.brow = s > 6.8 ? -0.6 : 0.4; F.up = 0.1; P.open = mix(P.open, 1.1, beat(s, STILL - 0.1, STILL + 0.15, 6.7, 7.1)); P.sad = s > 6.74 ? 1 : 0; cue('there', s > STILL + 0.05); }
      else {
        // Knees to the chest, a kick, and he stands as if nothing had been.
        const q = s - UP, over = q < 0.42 ? 1 - ease((q - 0.12) / 0.3) : 0, land = ease((q - 0.34) / 0.16), done = max(0, q - 0.5); P.lx *= over; P.lz = P.lz * over + 0.24 * beat(q, 0.28, 0.42, 0.46, 0.7) - 0.06 * ease((q - 0.7) / 0.2); P.tip = 1 - ease((q - 0.44) / 0.08); P.ext = 1 - ease((q - 0.5) / 0.14); P.y = 0.7 * hop(clamp01((q - 0.1) / 0.4)); kick(0, beat(q, 0.08, 0.2, 0.26, 0.4), 0, 0.9, 1.7, 0); kick(1, beat(q, 0.08, 0.2, 0.26, 0.4), 0, 0.9, 1.7, 0); for (const i of [0, 1]) P['a' + i] *= 1 - land; first(land); P.dy = -0.4 * beat(done, 0, 0.05, 0.08, 0.26); P.spin = D.a + TAU * ease((q - 0.52) / 0.5); P.open = 0.4 + 0.6 * ease((q - 0.55) / 0.2); P.hy = 0; cue('land', q > 0.5); F.mood = q < 0.5 ? 'grit' : 'smug'; F.brow = q < 0.5 ? -0.5 : 0; F.up = 0.2; }
    }
  }

  // ---- Waltz!  One, two, SWISH. Three bars, a third of a turn on every third beat, and a bow that nobody claps for.
  const BEAT = 0.34, BARS = [[0, 0], [1.05, 0.55], [-0.75, 1.15], [0, 1.95]];
  function waltz(u, t, F, calm) {
    const bar = min(2, floor(u / (3 * BEAT))), s = u - bar * 3 * BEAT, fin = u - 9 * BEAT, [ax, az] = BARS[bar], [bx, bz] = BARS[bar + 1], lead = bar === 1 ? 0 : 1, st = (i) => clamp01((s - (i === lead ? 0.02 : BEAT + 0.02)) / (BEAT * 0.82));
    for (const i of [0, 1]) { const k = st(i), e = ease(k); put(i, mix(ax, bx, e) - sides[i] * 0.2, mix(az, bz, e), 0.32 * sin(PI * k), 0.45 * sin(PI * k), sides[i] * 0.45); cue('step' + bar + i, k >= 1); }
    const go = ease(s / (2 * BEAT)), way = atan2(bx - ax, bz - az), load = beat(s, BEAT * 0.7, BEAT * 1.7, BEAT * 1.95, BEAT * 2.12), hit = s - 2 * BEAT, swing = ease(hit / 0.15), one = beat(s, 0, BEAT * 0.5, BEAT * 0.9, BEAT * 1.7);
    P.x = mix(ax, bx, go); P.z = mix(az, bz, go); lean(0.2 * one - 0.1 * load + 0.14 * beat(hit, 0, 0.1, 0.16, 0.34), way); P.dy = -0.3 * one * 0.6 - 0.28 * load + 0.3 * beat(hit, -0.02, 0.08, 0.18, 0.34); for (const i of [0, 1]) if (hit > 0) P['p' + i] = 0.45 * beat(hit, 0, 0.08, 0.18, 0.32);
    P.spin = THIRD * bar - 0.6 * load + THIRD * swing + 0.12 * sin(max(0, hit) * 30) * exp(-max(0, hit) * 9) * (hit > 0.15 ? 1 : 0); P.open = 1 - 0.75 * load - 0.2 * one + (hit > 0 ? 0.1 : 0); P.tx = -0.05 * sin(way) * load; P.hy = 0.12 * sin(way) * one; P.w = hit > 0 && hit < 0.18 ? 14 : 0; cue('swish' + bar, hit > 0.01);
    F.mood = hit > 0 ? 'bellow' : load > 0.4 ? 'grit' : 'smug'; F.brow = -0.7 * load; F.look = 0.7 * sin(way) * one;
    if (fin > 0) {
      const back = clamp01((fin - 0.92) / 0.6), n = min(2.999, back * 3), bow = beat(fin, 0.1, 0.3, 0.55, 0.8); P.spin = THIRD * 3; P.open = 1 - 0.8 * bow; P.dy = -0.4 * bow; P.lx = 0; P.lz = 0.44 * bow - 0.08 * ease(fin / 0.1) * (1 - bow); P.x = 0; P.z = 1.95 * (1 - back); P.w = 0; P.hy = 0;
      for (const i of [0, 1]) { const q = clamp01(back * 1.6 - (i ? 0.6 : 0)); put(i, -sides[i] * mix(0.2, 0.23, back), 1.95 * (1 - ease(q)) - (i ? 0 : 0.7 * bow), 0.36 * sin(PI * q) + (i ? 0 : 0.2 * (sin(PI * clamp01((fin - 0.1) / 0.2)) + sin(PI * clamp01((fin - 0.57) / 0.22)))), (i ? 0 : 0.5 * bow) + 0.3 * sin(PI * q), sides[i] * mix(0.45, 0.5, back)); } void n;
      F.mood = fin < 0.62 ? 'smug' : fin < 1.0 ? 'idle' : 'smug'; F.brow = fin > 0.6 && fin < 1 ? 0.6 : 0; F.up = 0.7 * bow; }
  }

  // ---- while nobody fights: a leg held too long, and a bow into silence
  function fidget(u, t, F, calm) {
    first(); P.lz = -0.05; P.open = 0.85;
    if (u < 4.3) {
      const c = beat(u, 0.1, 0.18, 0.2, 0.3) + beat(u, 0.34, 0.42, 0.44, 0.54); P.dy = 0.12 * c; P.x0 = -sides[0] * mix(0.23, 0.05, c); P.x1 = -sides[1] * mix(0.23, 0.05, c); P.y0 = P.y1 = 0.12 * c; cue('click', u > 0.3); cue('click2', u > 0.54);
      // Out goes the left leg, higher, higher still. Eyes shut: art.
      const out = ease((u - 0.7) / 0.35), high = ease((u - 1.05) / 1.1), fall = clamp01((u - 2.25) / 0.62), save = u - 2.87, on = 1 - ease((u - 3.75) / 0.28), leg = out * on; kick(1, leg, 1.25, 0.35 + 0.55 * high + 0.1 * fall, 1.55 + 0.25 * high, 1.0); P.x = -0.45 * leg * (save > 0 ? 0 : 1); P.lx = -0.12 * high * on - 0.32 * fall * fall * on; P.p0 = 0.35 * high * (1 - fall) * on; P.dy += 0.1 * high * on; P.open = mix(0.85, 1, high); P.spin = 0.5 * high * on; P.hy = 0.25 * high * (1 - fall);
      if (u > 0.6) { F.mood = u < 2.3 ? 'sleepy' : u < 3.05 ? 'shock' : u < 3.35 ? 'idle' : 'smug'; F.brow = u < 2.3 ? 0.4 : u < 3.3 ? 1 : 0; F.look = fall > 0 && u < 3.05 ? -1 : 0; }
      if (fall > 0 && save < 0) { P.p0 = -0.35 * fall; P.spin += 0.6 * sin(u * 30) * fall; P.open = 0.5 + 0.5 * sin(u * 34); }
      if (save >= 0) { // The point shoots out and catches him. As planned. He crosses his legs on it.
        const k = ease(save / 0.06), r = exp(-save * 6), sit = ease((save - 0.3) / 0.25); P.ext = k * mix(0.6, 1, on); P.tip = k * ease((3.98 - u) / 0.1); P.x = mix(-0.45, 0, ease(save / 0.05)) * on - 0.2 * on; P.lx = (-0.44 + 0.3 * ease(save / 0.3) + 0.12 * r * sin(save * 26)) * on; P.p0 = 0; cue('clack', true); P.spin = 0.5 * on; tuck(k * on, 0); if (sit > 0 && on > 0) { kick(0, sit * on, 0.0, 0.75, 1.25, 0.3); kick(1, sit * on, -0.5, 1.0, 1.35, 0.4); } P.hy = 0.3 * beat(save, 0.4, 0.5, 0.6, 0.75); }
    } else {
      const s = u - 4.3, bow = beat(s, 0.15, 0.5, 0.95, 1.3), l = beat(s, 1.45, 1.6, 1.95, 2.1), r = beat(s, 2.05, 2.2, 2.5, 2.65), ear = beat(s, 2.7, 2.88, 3.3, 3.42), huff = s - 3.42, h = clamp01(huff / 0.2);
      P.lz = -0.05 + 0.5 * bow - 0.09 * (l + r); P.dy = -0.35 * bow + 0.1 * (l + r); P.z0 = -0.8 * bow; P.p0 = 0.6 * bow; P.y0 = 0.22 * (sin(PI * clamp01((s - 0.15) / 0.3)) + sin(PI * clamp01((s - 0.97) / 0.3))); P.x0 = mix(P.x0, 0, bow); P.open = 0.85 - 0.8 * bow + 0.15 * (l + r) - 0.5 * ear; P.spin = 0.35 * (l - r); P.hy = 0.6 * l - 0.6 * r + 0.85 * ear; P.lx = 0.04 * (l - r) - 0.24 * ear; P.key = 1.2 * ear;
      F.mood = s < 0.5 ? 'smug' : s < 1.4 ? 'sleepy' : s < 2.1 ? 'chuckle' : s < 2.7 ? 'idle' : s < 3.3 ? 'sniff' : s < 3.45 ? 'shock' : 'angry'; P.sad = s > 2.2 && s < 2.75 ? 1 : 0; F.look = l - r - ear; F.brow = ear;
      if (huff > 0) { // Silence. Then not. The skirt flounces, the face turns its back on you; one eye comes round again.
        const peek = beat(huff, 0.62, 0.78, 0.9, 1.02), away = ease(huff / 0.16) * (1 - ease((huff - 0.82) / 0.24)); P.hy = -1.9 * away + 0.75 * peek * away; P.spin = -TAU * snap(huff - 0.03, 0.34, 0.02); P.open = 0.4 + 0.6 * ease((huff - 0.03) / 0.1); P.lz = -0.05 - 0.1 * away; P.dy = 0.1 * beat(huff, 0, 0.1, 0.14, 0.24); P.y1 = 0.42 * sin(PI * clamp01((huff - 0.24) / 0.2)); cue('stamp1', huff > 0.42); F.mood = huff < 0.6 ? 'angry' : 'smug'; F.look = huff > 0.6 ? 1 : 0; F.brow = -0.5; void h; }
    }
  }

  // He slaps his thighs. He has three of them, and they are knives.
  function laugh(s, t, F, calm) {
    const on = ease(s / 0.12) * (1 - ease((s - 1.62) / 0.1)) + 0.8 * ease((s - 1.95) / 0.08) * (1 - ease((s - 2.25) / 0.12)), q = s * 6.2 * PI, c = abs(sin(q)), n = floor(s * 6.2), i = n % 2, w = on * calm, hold = beat(s, 1.66, 1.74, 1.88, 1.96);
    first(); P.open = 1 - 0.95 * (1 - c) * on; P.spin = 0.34 * sin(q) * w; P.lz = -0.36 * on + 0.09 * c * on + 0.16 * hold; P.lx = 0.07 * sin(q) * w; P.dy = -0.22 * on + 0.24 * c * w; P.drop = 0.06 * (1 - c) * on; P.key = 0.9 * sin(q) * w + 0.4 * s; P.nod = -0.02 * on;
    if (on > 0.3) { P['y' + i] = 0.5 * c * w; P['p' + i] = -0.4 * c * w; } F.mood = s < 1.62 ? 'haha' : s < 1.94 ? 'grit' : 'chuckle'; F.brow = 0.3; F.up = 0.3 * on; cue('clap' + n, on > 0.5 && c < 0.6);
  }

  function dizzy(u, t, F, calm) {
    // His axis goes round on a half drawn point; the boots only touch where he is not falling. The face lags behind and turns the wrong way.
    const w = ease(u / 0.25) * (1 - ease((u - 1.68) / 0.3)), q = u * 6.6 + 2.6, l = (0.27 + 0.07 * sin(u * 4)) * w; P.ext = 0.42 * w; P.tip = w; P.dy = -0.72 * w; first(1 - w); lean(l, q); P.spin = 3.2 * ease(u / 1.8) + 0.5 * sin(q) * w; P.open = 1 - 0.65 * w + 0.2 * sin(q * 1.3) * w; P.hy = -0.6 * sin(q - 0.9) * w; P.dizzy = w; P.key = -2 * u;
    for (const i of [0, 1]) { const o = max(0, -sin(q) * sides[i]); kick(i, w * o * 0.9, 1.1, 0.75, 1.1, 0.3); P['x' + i] = mix(P['x' + i], sides[i] * 0.25, w); P['y' + i] = max(P['y' + i], 0.4 * o * w, 0.3 * (sin(PI * clamp01(u / 0.25)) + sin(PI * clamp01((u - 1.68) / 0.3)))); }
    F.mood = u < 0.4 ? 'stun' : 'dazed'; F.look = sin(q + 2) * w; F.up = cos(q + 2) * w; cue('thud', u > 0.2);
  }

  // ---- broken: where everything lies
  const e3 = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ')), LIES = { bladeA: [V(4.7, 0, 3.0), e3(0, 0.6, 0)], halfL: [V(3.3, 0, -1.6), e3(0, 0.35, 0)], halfR: [V(-3.3, 0, -1.3), e3(0, -0.5, 0)], buckle: [V(1.7, 0, 4.4), e3(-PI / 2, 0.5, 0)] };
  const gone = (a = 9, b = 9) => { P.off = b > 0 ? 1 : 0; if (b > 0) { fling('halfL', b, ...LIES.halfL, 12, [0, 0, 1], 1, true); fling('halfR', b, ...LIES.halfR, 14, [0, 0, 1], -1, true); fling('buckle', b, ...LIES.buckle, 19, [1, 0, 0], 3); } fling('bladeA', a, ...LIES.bladeA, 17, [0.2, 1, 0], 3); /* parents first */ };
  function disarmed(u, t, F, calm) {
    const RUN = 1.35, POP = RUN + LIMP, TILT = 4.75, HIT = 6.05; gone(u - 0.02, u - POP); cue('pin', true);
    if (u < POP) {
      // A pin flies. He looks at the hole. Two are plenty.
      const hit = beat(u, 0, 0.05, 0.1, 0.42), see = beat(u, 0.4, 0.54, 0.8, 0.94), up = clamp01((u - 0.95) / 0.36), s = u - RUN; first(); P.lx = -0.24 * hit + 0.1 * see; P.lz = -0.1 * hit + 0.05 * see; P.spin = 0.5 * hit; P.open = 1 - 0.5 * hit; P.hy = 0.75 * see; F.mood = u < 0.4 ? 'stun' : u < 0.76 ? 'shock' : u < RUN + 0.5 ? 'smug' : u < RUN + 1.0 ? 'grit' : u < RUN + 1.7 ? 'chatter' : 'shock'; F.look = see; F.up = -0.8 * see; F.brow = u > 0.76 && u < RUN + 0.5 ? -0.2 : 0.9;
      rise(up); cue('clack', up > 0.35);
      if (s > 0) { // Thump, thump, thump: the side with two blades is the heavy one, and it goes round with them.
        const a = limpAt(s), grow = ease(s / 0.5) * (0.07 + 0.24 * (s / LIMP) ** 1.3); P.spin = a; P.w = 15 * ease(s / 0.5); lean(grow, a - PI / 3 + PI); const turn = a / TAU, f = turn - floor(turn); P.y = (0.1 + 0.55 * (s / LIMP)) * hop(f) * ease(s / 0.6) * calm; P.x = 0.35 * sin(a * 0.31) * (s / LIMP); cue('thump' + floor(turn), turn > 0.8); P.hy = 0.25 * sin(a) * (s / LIMP); P.key = -0.5 * a; }
    } else {
      // The buckle goes, the skirt goes. He is still up! Who needs a skirt: attitude, chin high ... and nothing turns any more that could hold him.
      const s = u - POP, k = ease((s - 0.42) / 0.35), th = clamp01((u - TILT) / (HIT - TILT)), down = u - HIT, drop = ease((u - 6.42) / 0.16); cue('buckle', true); P.ext = 1; P.tip = 1; const was = limpAt(9), ebb = exp(-s * 9), part = was / TAU - floor(was / TAU); P.y = 0.5 * hop(clamp01(s / 0.26)) + 0.65 * hop(part) * calm * (1 - ease(s / 0.12)); tuck(1); lean(0.31 * ebb, was + (2 * PI) / 3); P.hy = 0.5 * beat(s, 0.1, 0.2, 0.26, 0.36) - 0.5 * beat(s, 0.26, 0.36, 0.4, 0.5); lean(0.07 * exp(-s * 1.2) * (1 - ebb), 7 * s);
      kick(1, k, 1.35, mix(1.42, 0.2, drop), mix(1.84, 1.6, drop), mix(1.1, 0.2, drop)); kick(0, k, mix(-0.75, -0.2, drop), mix(1.0, 0.3, drop), mix(1.12, 1.3, drop), 1.0); P.spin = limpAt(9); P.key = -0.5 * limpAt(9) + 0.3 * s;
      const flat = PI / 2, first_ = 1.05; let a = first_ * th ** 2.6; if (down > 0) a = mix(first_, flat, clamp01(down / 0.24) ** 2) - 0.16 * hop(clamp01((down - 0.24) / 0.2)); P.flat = 1; P.lx = P.lx * (1 - th) - a; P.x = 0.35 * sin(limpAt(9) * 0.31) * (1 - th) + (a > first_ ? 0.35 * ((a - first_) / (flat - first_)) : 0) + 1.3 * ease(th); cue('edge', down > 0); cue('cheek', down > 0.24); cue('leg', u > 6.58);
      F.mood = s < 0.34 ? 'shock' : th < 0.55 ? 'smug' : down < 0 ? 'idle' : u < 6.5 ? 'stun' : 'sleepy'; P.sad = down > 0.4 ? 1 : 0; F.look = th > 0.5 && down < 0 ? -1 : 0; F.up = 0; F.brow = th > 0.4 ? 1 : 0; if (down > 0) { P.hy = 0; F.up = -0.2; }
    }
  }

  // The face that never turns away now turns and turns, so that nobody can look him in the eye. One glimpse each time round, each slower than the last.
  function surrender(u, t, F, calm) {
    gone(); const q = clamp01((u - 0.08) / 3.0), turn = TAU * 2 * (1 - (1 - q) ** 2.1), last = ease((u - 2.75) / 0.6), w = ease(u / 0.2), wait = 0.55 * beat(u, 1.9, 2.4, 2.75, 3.3), low = w * (1 - 0.6 * ease((u - 3.0) / 0.7)), still = (1 - last) * w * calm;
    first(); P.x0 = 0.02; P.x1 = -0.02; P.w0 = -0.1; P.w1 = 0.1; P.dy = -0.85 * low; P.lz = 0.1 * low; P.hy = -(turn) + wait * 1.0; P.shake = 0.5 * still; P.lx = 0.012 * sin(u * 33) * still; P.key = 0.4 * turn;
    F.mood = u < 0.14 ? 'shock' : u < 3.05 ? 'sleepy' : u < 3.15 ? 'blink' : 'dazed'; if (u > 0.5 && u < 3.05) F.mood = 'shock'; P.sad = u > 3.05 ? 1 : 0; if (u > 3.15) F.mood = 'sleepy'; F.look = u > 1.9 ? mix(-0.8, 0, last) : 0; F.up = 0.3 * last; F.brow = 1; cue('turn', u > 0.2);
  }

  // He turns slowly on his point and lays the little one's rope round his bladeless skirt, turn beside turn.
  function helps(u, t, F, calm) {
    const tug = beat(u, 2.72, 2.9, 3.0, 3.3), oops = ease((u - 2.86) / 0.12) * (1 - ease((u - 3.35) / 0.3)), back = 0.3 * beat(u, 2.95, 3.2, 3.3, 3.9), lay = sin((u / T_HELP) * TAU * 2); P.rope = 1; P.off = 0; P.ext = 1; P.tip = 1; for (const i of [0, 1]) kick(i, 1, 0.12, 0.16 + 0.1 * sin(u * TAU / T_HELP * 2 + i * PI), 1.05, 0.55);
    P.spin = (TAU * u) / T_HELP - back; P.w = 0; lean(0.05 + 0.03 * oops, -0.9 + 0.9 * sin((u / T_HELP) * TAU)); P.tx = 0.02 * lay; P.lay = 0.1 * lay; P.hy = -0.42 - 0.12 * oops + 0.05 * lay; P.nod = 0.03 * lay; P.key = 0; P.keyTurn = (TAU * u) / T_HELP;
    P.kidY = 0.55 * tug; P.kidIn = 0.35 * tug; P.pull = u * 2.5 * TAU / 3; P.tug = tug; F.mood = u > 2.86 && u < 3.3 ? 'shock' : u > 3.3 && u < 3.75 ? 'blink' : 'chuckle'; F.look = -0.7; F.up = -0.6; F.brow = 0.7;
  }

  // Wound up once too often.
  function die(u, t, F, calm) {
    const B = 0.95, k = clamp01(u / B), s = u - B; P.ext = ease(u / 0.1); P.tip = ease(u / 0.08); P.y = 0.3 * hop(clamp01(u / 0.2)); P.spin = -1.2 * ease(u / 0.2) + 34 * k * k * k * B * 0.5; P.w = 40 * k * k; P.open = 0.3 + 0.7 * k; lean((0.24 * (1 - k) + 0.05) * ease(u / 0.1), u * 13); for (const i of [0, 1]) kick(i, 1, 0.9, 0.35 + 0.5 * k + 0.15 * sin(u * 30 + i * PI), 1.45, 0.3); P.shake = (0.5 + 2 * k * k) * calm; P.crack = ease(k * 1.3 - 0.2); P.key = 14 * k * k; P.hy = 0.3 * sin(u * 25) * (1 - k * 0.6); F.glow = k; F.mood = k < 0.3 ? 'stun' : 'shock'; F.brow = 1;
    if (s <= 0) return; cue('burst', true); P.crack = P.shake = P.w = 0; P.off = 1; P.dead = min(1, s * 4); F.glow = 0; F.mood = 'ko'; F.brow = 0; P.hy = 0; P.key = 14; P.boom = s; P.y = 0; P.lx = P.lz = 0; P.spin = 0; P.open = 1;
    const f = (n, x, z, q, up, ax, turns) => fling(n, s, V(x, 0, z), q, up, ax, turns); f('body', -0.4, -3.2, e3(0, 0.4, 0), 18, [1, 0, 0], 1); f('head', 0.1, -0.5, e3(0, 0.24, 0), 22, [0.2, 0, 1], 1);
    f('halfL', 3.6, -1.4, e3(0, 0.6, 0), 15, [0, 0, 1], 1); f('halfR', -3.4, -0.9, e3(PI, -0.7, 0), 17, [0, 0, 1], -1); f('buckle', 1.0, 4.9, e3(-PI / 2, 0.5, 0), 24, [1, 0, 0], 3); f('bladeA', 5.2, 3.0, e3(0, 0.6, 0), 20, [0, 1, 0.2], 3); f('bladeB', -4.4, 4.1, e3(PI, -0.9, 0), 22, [0.2, 1, 0], 3); f('bladeC', -5.4, -3.4, e3(0, 2, 0), 19, [0, 1, 0], 2);
    f('footL', -0.6, 3.0, e3(0, 0.8, 0), 16, [1, 0, 0], 2); f('footR', -2.1, 2.2, e3(0, -0.4, PI / 2), 19, [1, 0, 0], 1); f('legL', 2.4, 5.4, e3(PI / 2, 1.2, 0), 18, [1, 0, 0], 2); f('legR', -3.3, 5.6, e3(PI / 2, -0.5, 0), 21, [1, 0, 0], 2); for (let i = 1; i < 4; i++) cue('rain' + i, s > 0.3 + 0.2 * i);
  }
  // The last dancer: his point stands on its tip among the pieces, spins, wobbles, and lies down.
  function lastDance(s) {
    const T1 = 0.42, h = s < T1 ? 2.6 * hop(s / T1) * 0.9 + OUT * (1 - s / T1) * 0.6 : 0, q = clamp01((s - T1) / 1.05), l = 0.1 + 1.32 * q ** 3.2, way = 5 + 9 * q + 6 * q * q, j = J.point; Y.set(cos(way), 0, -sin(way)); qa.setFromAxisAngle(Y, min(l, LAY)).multiply(qb.setFromAxisAngle(Z.set(0, 1, 0), 34 * s - 9 * s * s)); v0.set(mix(0, 2.3, ease(s / T1)) + 0.25 * sin(q * 5), h, mix(0, 2.4, ease(s / T1)) + 0.2 * cos(q * 4)); const y = v0.y - lowOf('point', qa); v0.set(2.3 * ease(s / T1) + 0.25 * sin(q * 5), y, 2.4 * ease(s / T1) + 0.2 * cos(q * 4)); N.compose(v0, qa, ONE); N.premultiply(inAll(J.body, M).invert()); N.decompose(j.position, j.quaternion, w); cue('topple', q > 0.97);
  }
  const LAY = PI / 2 - 0.02;

  // ---- numbers into joints
  const q = Q(), q2 = Q(), qBody = Q(), v = V(), w = V(), hip = V(), ankle = V(), M = new T.Matrix4(), N = new T.Matrix4(), B4 = new T.Matrix4(), ONE = V(1, 1, 1), SKY = V(0, 1, 0), axis = V();
  function inAll(j, out) { j.updateMatrix(); out.copy(j.matrix); for (let p = j.parent; p && p !== J.all; p = p.parent) { p.updateMatrix(); out.premultiply(p.matrix); } return out; }
  // All of him that could touch the floor, in the space of his body, with the skirt as it stands.
  function shell() {
    const l = [], add = (n, m) => { for (const p of PTS[n]) l.push(p.clone().applyMatrix4(m)); }; J.head.updateMatrix(); add('head', J.head.matrix); if (P.off) { l.push(...PTS.body); return l; } J.skirt.updateMatrix(); for (const n of ['halfL', 'halfR']) for (const p of SHELL[n]) l.push(p.clone().applyMatrix4(J.skirt.matrix)); if (!P.rope) for (const k in BLADES) if (!P.fl.some((f) => f.n === 'blade' + k)) { J['blade' + k].updateMatrix(); add('blade' + k, M.multiplyMatrices(J.skirt.matrix, J['blade' + k].matrix)); } return l;
  }
  const own = {}, held = Object.keys(PTS).map((n) => [n, { p: V(), q: Q() }]);
  function flung({ n, t, to, lie, up, spin, turns, w: whole }) {
    const j = J[n], pts = whole ? WITH[n] : PTS[n]; q2.identity(); const h0 = REST[n].y + 0.3 + lowOf(n, q2, pts), [h, k] = thrown(t, max(0, h0), up); q.slerpQuaternions(q2, lie, ease(k)); q2.setFromAxisAngle(axis.set(...spin).normalize(), turns * TAU * (1 - min(1, k / 0.96))); q.premultiply(q2);
    v.set(mix(REST[n].x, to.x, k), 0, mix(REST[n].z, to.z, k)); v.y = h - lowOf(n, q, pts); const stay = 1 - ease(t / 0.14); if (stay > 0) { v.lerp(own[n].p, stay); q.slerp(own[n].q, stay); v.y = max(v.y, -lowOf(n, q, pts)); }
    N.compose(v, q, ONE); if (j.parent !== J.all) N.premultiply(inAll(j.parent, M).invert()); N.decompose(j.position, j.quaternion, w);
  }
  function apply() {
    const t = P.t, wob = P.shake * P.calm, calmTop = P.flat ? 0 : 1; for (const n in HOME) { J[n].position.copy(HOME[n]); J[n].quaternion.identity(); }
    // Skirt, blades, head: first, because they decide how far he can lean.
    J.skirt.rotation.set(P.tz + G.tz.x, 0, -P.tx - G.tx.x); q.setFromEuler(J.skirt.rotation); J.skirt.quaternion.copy(q).multiply(q2.setFromAxisAngle(SKY, P.spin + G.spin.x)); J.skirt.position.y = -max(0, min(0.12, P.drop + G.drop.x));
    for (const k in BLADES) { const o = max(0, min(1.12, P.open + P['o' + k] + G[k].x)); J['blade' + k].quaternion.setFromAxisAngle(SKY, 1.12 * (1 - o)); J['blade' + k].visible = !P.rope; }
    J.head.quaternion.setFromEuler(new T.Euler(P.nod + 0.006 * wob * sin(t * 91), P.hy, 0, 'YXZ')); J.point.position.y = HOME.point.y - OUT * P.ext;
    // His axis. On the point it turns about the tip, on his boots about the hips.
    let lx = P.lx + G.lx.x * calmTop + 0.012 * wob * sin(t * 83), lz = P.lz + G.lz.x * calmTop + 0.012 * wob * sin(t * 97), th = hypot(lx, lz); const pts = shell(), high = mix(MID + P.dy + max(-0.1, G.y.x), MID - OUT * (1 - P.ext), P.tip);
    if (th > 1e-5) { lx /= th; lz /= th; } else { lx = 0; lz = 1; }
    if (P.tip > 0.5 && !P.flat && !P.dead) for (const p of pts) { const r = p.x * lx + p.z * lz; if (r > 0.5) th = min(th, atan2(p.y + high, r)); }
    qBody.setFromAxisAngle(axis.set(lz, 0, -lx), th).multiply(q2.setFromAxisAngle(SKY, P.yaw)); v.set(0, high, 0); w.copy(v).applyQuaternion(qBody); v.lerp(w, P.tip); J.body.position.set(P.x + v.x, P.y + v.y, P.z + v.z); J.body.quaternion.copy(qBody);
    let low = 0; for (const p of pts) low = min(low, v.copy(p).applyQuaternion(qBody).y + J.body.position.y); if (P.tip > 0.05) for (const p of PTS.point) low = min(low, v.copy(p).add(w.set(0, J.point.position.y, 0)).applyQuaternion(qBody).y + J.body.position.y); if (low < 0) J.body.position.y -= low;
    // Boots on the floor, turned about toe or heel, or in the air with his body.
    const hipAt = (i) => hip.set(sides[i] * HIP[0], HIP[1] - MID, 0).applyQuaternion(qBody).add(J.body.position);
    const stand = [0, 1].map((i) => { const n = 'RL'[i], f = J['foot' + n], pitch = P['p' + i], a = P['a' + i]; f.quaternion.setFromEuler(new T.Euler(pitch, P['w' + i], 0, 'YXZ')); let fl = 9; for (const p of UNDER) fl = min(fl, v.copy(p).applyQuaternion(f.quaternion).y); const c = pitch > 0 ? SOLE[3] : SOLE[1]; f.position.set(sides[i] * FOOTX + P['x' + i], P['y' + i] - fl, P['z' + i]).add(v.set(0, 0, c * (1 - cos(pitch))).applyAxisAngle(SKY, P['w' + i]));
      if (a > 0) { q.set(P['qx' + i], P['qy' + i], P['qz' + i], P['qw' + i]).normalize().premultiply(qBody); w.set(P['ax' + i], P['ay' + i] - MID, P['az' + i]).applyQuaternion(qBody).add(J.body.position).sub(v.set(0, ANKLE, 0).applyQuaternion(q)); f.position.lerp(w, a); f.quaternion.slerp(q, a); const l = lowOf('foot' + n, f.quaternion) + f.position.y; if (l < 0) f.position.y -= l; }
      return a < 0.02 && P['y' + i] < 0.001; });
    // Legs too short for the wish? A standing boot pulls him down to it, one in the air comes along.
    const reach = (i) => { ankle.set(0, ANKLE, 0).applyQuaternion(J['foot' + 'RL'[i]].quaternion).add(J['foot' + 'RL'[i]].position); hipAt(i); return v.subVectors(hip, ankle).length(); };
    if (P.tip < 0.5 && !P.dead) for (let n = 0; n < 4; n++) for (const i of [0, 1]) { const d = reach(i); if (d > REACH && stand[i]) J.body.position.sub(v.multiplyScalar((d - REACH) / d)); }
    for (const i of [0, 1]) { const n = 'RL'[i]; const d = reach(i); if (d > REACH && !P.dead) { J['foot' + n].position.add(v.multiplyScalar((d - REACH) / d)); reach(i); } const leg = J['leg' + n]; leg.position.copy(ankle); Y.set(0, 1, 0).applyQuaternion(qBody).multiplyScalar(0.25).add(hip).sub(ankle).normalize(); X.set(1, 0, 0).applyQuaternion(qBody); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); leg.quaternion.setFromRotationMatrix(m0.makeBasis(X, Y, Z)); }
    J.key.rotation.z = clickKey(t, { every: 1.3 }) * (P.rope || P.dead ? 0 : 1) + P.key + (P.keyTurn ?? 0) + G.key.x;
    if (P.fl.length) { for (const f of P.fl) { inAll(J[f.n], M).decompose((own[f.n] ??= { p: V(), q: Q() }).p, own[f.n].q, w); } for (const f of P.fl) flung(f); if (P.boom) lastDance(P.boom); }
    J.kid.visible = !!P.rope; for (const k in me.rope) me.rope[k].mesh.visible = !!P.rope; if (P.rope) string();
    L.cracks.visible = P.crack > 0.02; if (L.cracks.visible) { const k = P.crack * (0.8 + 0.3 * sin(t * 51)); L.cracks.material.color.setRGB(2.1 * k, 0.62 * k * (0.6 + 0.6 * min(1, k)), 0.03 * k); }
    Object.assign(live, { spin: P.off || P.rope ? 0 : P.w, dizzy: P.dizzy });
    const F = P.F, face = me.face; face.express(F.mood); face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up))); face.brow = F.brow; face.glow = F.glow; face.flash = clamp01(S.flash ?? 0); face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash; if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }
  void held;
  // The rope runs from the rim, where it touches it, through two small hands to the heap. As much as he winds up runs through it.
  const a0 = V(), a1 = V(), a2 = V(), a3 = V(), pullAt = (o, side) => o.set(side * 0.55, 0.78 + 0.1 * sin((P.pull ?? 0) * 3 + side), 0.66);
  function string() {
    const kid = J.kid; kid.position.copy(KID); v.set(-KID.x, 0, -KID.z).normalize(); kid.position.addScaledVector(v, P.kidIn); kid.position.y = P.kidY + 0.06 * abs(sin(P.pull * 3)) * (1 - P.tug); const face = atan2(-KID.x, -KID.z); kid.rotation.set(-0.12 - 0.35 * P.tug, face, 0.06 * sin(P.pull * 3), 'YXZ'); kid.updateMatrix(); { const l = 0; if (kid.position.y < 0.05) kid.position.y = 0.05 + l; } kid.updateMatrix();
    pullAt(a1, 0).applyMatrix4(kid.matrix); inAll(J.body, B4); const d = hypot(a1.x - J.body.position.x, a1.z - J.body.position.z), f = atan2(a1.x - J.body.position.x, a1.z - J.body.position.z) + acos(min(1, LAID / d)); a0.set(sin(f) * LAID, P.lay, cos(f) * LAID).applyMatrix4(B4); a2.copy(HEAP); a2.y = 0.42; a3.set(0.1, 0.55, -0.7).applyMatrix4(kid.matrix);
    // straight from the rim to his hands, over his shoulder, down to the heap
    const l1 = a0.distanceTo(a1), l2 = 1.6, l3 = a3.distanceTo(a2) + 0.2, all = l1 + l2 + l3, n = 110, ds = all / n, run = (((P.spin * LAID) / ds) % TWIST + TWIST) % TWIST, sagging = 0.35 * (1 - P.tug);
    me.rope.strand.set((_, o, i) => { const s = max(0, min(all, (i - run + TWIST) * ds * (n / (n + TWIST)))); if (s >= all) { o.copy(a0); return; } const b = all - s; /* from the rim back to the heap */ const r = b; void r; if (s < l1) { const k = s / l1; o.lerpVectors(a0, a1, k); o.y -= sagging * 4 * k * (1 - k); } else if (s < l1 + l2) { const k = (s - l1) / l2; a2w.set(0.62 * sin(PI * k), mix(0.78, 0.42, k) , mix(0.66, -0.75, k)); o.copy(a2w).applyMatrix4(kid.matrix); } else { const k = (s - l1 - l2) / l3; a2w.set(0, 0.42, -0.75).applyMatrix4(kid.matrix); o.lerpVectors(a2w, a2, k); o.y = max(CORD, o.y - 0.5 * k * (1 - k)); } });
    me.rope.heap.mesh.position.copy(HEAP); me.rope.heap.mesh.rotation.y = 0.5 * sin(P.spin); me.rope.coil.mesh.position.y = 0;
  }
  const a2w = V();
  // A mouth turned down is in no mood of the kit: the same mouth, upside down (after pounder). Written only when it changes, so the last one read is kept.
  const MOUTH = [68, 108], mine = [], raw = []; let frown = 0;
  function mouth(dt) {
    const u = me.face?.uniforms, l = u?.uP?.value; if (!l) return; frown += (P.sad - frown) * (1 - exp(-dt * 26)); if (abs(P.sad - frown) < 0.01) frown = P.sad; const n = u.uL.value[2].y, B = u.uB.value[2]; let lo = 1e9, hi = -1e9;
    if (mine.n !== n || mine.some((y, i) => y !== l[MOUTH[0] + i].y)) { raw.length = 0; for (let i = 0; i < n; i++) raw.push(l[MOUTH[0] + i].y); } for (const y of raw) { lo = min(lo, y); hi = max(hi, y); }
    mine.length = 0; mine.n = n; raw.forEach((y, i) => mine.push((l[MOUTH[0] + i].y = mix(y, lo + hi - y, frown)))); if (frown) { B.y = lo; B.w = hi; }
  }

  const SOLID = new Set(['t', 'calm', 'off', 'rope', 'dead', 'boom', 'flat', 'kidY', 'kidIn', 'pull', 'tug', 'lay', 'keyTurn', 'w', 'spin']);
  function pose(s) {
    S = s; const { time: t = 0, phase: k = 'idle' } = s, id = k + (s.extra?.act ?? '') + (k === 'idle' && (s.move ?? 0) > 0.01 ? '+' : ''), old = P; aim(s);
    if (id !== wasK || t < wasT) { from = t >= wasT && t - wasT < 0.12 && !old.fl.length && !P.fl.length && !old.rope && !P.rope ? old : null; start = t; heard = {}; rest = 0; if (from) { const n = old.spin - P.spin; rest = n - TAU * Math.round(n / TAU); /* the skirt takes the short way round, and more time than the rest of him */ from = { ...old, key: P.key }; } }
    if (rest && t - start < 0.5) P.spin += rest * (1 - ease((t - start) / 0.5)); wasK = id; wasT = t; const left = from ? 1 - ease((t - start) / 0.12) : 0;
    if (left > 0) { for (const n in from) if (typeof P[n] === 'number' && typeof from[n] === 'number' && !SOLID.has(n)) P[n] = mix(P[n], from[n], left); for (const i of [0, 1]) if (P['a' + i] < 0.02 && hypot(from['x' + i] - P['x' + i], from['z' + i] - P['z' + i]) > 0.03 && P['y' + i] < 0.05) P['y' + i] = max(P['y' + i], 0.07 * sin(PI * left)); }
    apply();
  }

  // ---- what is heard and seen the moment something happens
  const emit = (n, o) => me.fx?.emit(n, o), dust = (x = P.x, z = P.z, n = 4, r = 0.18) => emit('puff', { on: me.root, x, y: 0.05, z, n, r, speed: 1.4 }), spark = (x, y, z, dir, n = 8, speed = 4) => emit('sparks', { on: me.root, x, y, z, dir, n, speed });
  const touch = () => { const l = hypot(P.lx, P.lz) || 1; return [P.x + (P.lx / l) * 3.0, P.z + (P.lz / l) * 3.0, P.lx / l, P.lz / l]; };
  const DO = {
    click: () => { spark(0, 0.2, -0.4, [0, 0.6, -1], 3, 2); G.drop.v += 0.8; }, clack: () => { spark(P.x, 0.05, P.z, [0, 0.5, 1], 9, 4); emit('slam', { on: me.root, x: P.x, y: 0.02, z: P.z, r: 0.7, cracks: false, star: false }); G.drop.v += 2.5; for (const k of 'ABC') G[k].v += 3; }, go: () => { spark(0, 0.05, 0, [0, 1, 0], 16, 6); dust(0, 0, 8, 0.26); }, hop: () => { spark(P.x, 0.05, P.z, [1, 0.3, 0], 8, 4); },
    clang: () => { const [x, z, a, b] = touch(); emit('slam', { on: me.root, x, y: 0.02, z, r: 1.2, cracks: true, star: false }); spark(x, 0.05, z, [a, 0.6, b], 14, 6); dust(x, z, 7, 0.24); G.drop.v += 3; G.key.v += 14; }, there: () => { emit('clink', { on: J.footL, x: 0, y: 0.2, z: 1.0, dir: [0, 0, 1], r: 0.4 }); }, land: () => { dust(0.9, 0.2); dust(-0.9, 0.2); G.drop.v += 2; G.y.v -= 1.5; },
    pin: () => { emit('sparks', { on: J.halfL, x: sin(PI / 3) * PIN, y: 0.3, z: cos(PI / 3) * PIN, dir: [1, 1, 0.5], n: 16, speed: 6 }); G.key.v += 10; }, buckle: () => { emit('sparks', { on: J.body, x: 0, y: 0, z: 2.5, dir: [0, 0.6, 1], n: 22, speed: 7 }); for (const e of [-1, 1]) emit('chips', { on: J.body, x: e * 1.5, y: 0, z: 2, dir: [e, 0.8, 0.4], n: 6, speed: 5, colors: ['red', 'blue', 'brass'] }); dust(0, 0, 7, 0.22); G.key.v -= 16; }, edge: () => { emit('slam', { on: me.root, x: P.x - 3.1, y: 0.02, z: 0, r: 1.1, cracks: true, star: false }); dust(P.x - 3.1, 0.6, 8, 0.24); }, cheek: () => { dust(P.x - 4, 1.4, 6, 0.24); G.key.v += 12; }, leg: () => dust(P.x - 1, 0.5, 3, 0.14), thud: () => dust(0, 0, 6, 0.22), turn: () => 0,
    burst: () => { emit('blast', { on: me.root, x: 0, y: 2.8, z: 0, r: 1.5, colors: ['red', 'blue', 'yellow', 'steel'] }); dust(0, 0, 10, 0.32); }, topple: () => spark(2.3, 0.05, 2.4, [1, 0.5, 0], 5, 2),
  };
  function hear(n) {
    if (DO[n]) return DO[n](); const k = n.replace(/\d+$/, ''), i = +(n.match(/\d+$/)?.[0] ?? 0), a = P.spin;
    if (k === 'notch') { spark(sin(a) * 1.5, 2.6, 1.5, [0, 1, 1], 5, 2.5); G.drop.v += 1.5; G.key.v += 5; for (const b of 'ABC') G[b].v += 2; } else if (k === 'trail') { spark(P.x, 0.05, P.z, [cos(i * 2), 0.35, sin(i * 2)], 4, 3); if (i % 3 === 0) dust(P.x, P.z, 1, 0.14); } else if (k === 'grind') { const [x, z, u, w] = touch(); spark(x, 0.05, z, [-w, 0.4, u], 5, 3.5); } else if (k === 'wob') { dust(P.x, P.z, 1, 0.12); }
    else if (k === 'swish') { emit('slash', { on: J.body, x: 0, y: 0, z: 0, axis: [0, 1, 0], dir: [sin(-0.6), 0, cos(-0.6)], r: 1.65, sweep: 3.0, wide: 0.13, life: 0.26, color: 'cream' }); dust(P.x, P.z, 4, 0.18); } else if (k === 'thump') { emit('slam', { on: me.root, x: P.x, y: 0.02, z: P.z, r: 0.5 + 0.08 * i, cracks: i > 2, star: false }); G.drop.v += 2; G.key.v += 6; } else if (k === 'clap') { for (const b of 'ABC') G[b].v += 1.5; if (i % 2) emit('sparks', { on: J.skirt, x: 2.6, y: 0, z: 1, dir: [1, 0.6, 0.3], n: 3, speed: 2.5 }); } else if (k === 'tap' || k === 'step') { if (i % 2) emit('puff', { on: me.root, x: P.x, y: 0.04, z: P.z - 0.3, n: 1, r: 0.1, speed: 0.6 }); } else if (k === 'stamp') { dust(sides[i % 2] * 0.8, 0.3, 4, 0.18); G.drop.v += 1.5; } else if (k === 'rain') dust(3 * sin(i * 2.4), 2.6 * cos(i * 2.1), 5, 0.2);
  }

  // ---- time passes
  const top = V(), was = V(), vel = V(), acc = V(), turned = Q(), root = V(), rootWas = V(); let seen = 0, spun = 0, fast = 0, turnd = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1); const size = me.root.scale.x || 1; J.head.updateWorldMatrix(true, false); top.setFromMatrixPosition(J.head.matrixWorld).divideScalar(size); J.body.getWorldQuaternion(turned).invert(); acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) { acc.copy(top).sub(was).divideScalar(dt); v.copy(acc); acc.sub(vel).divideScalar(max(dt, 1 / 60)).clampLength(0, 160).applyQuaternion(turned); vel.copy(v); } else vel.set(0, 0, 0); was.copy(top); seen = 1;
      root.copy(me.root.position).divideScalar(size); const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt; speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null; rootWas.copy(root);
      const a = P.fl.length > 5 ? acc.set(0, 0, 0) : acc.multiplyScalar(P.calm), step = P.spin - spun - TAU * Math.round((P.spin - spun) / TAU), v1 = max(-40, min(40, step / dt)), jerk = abs(v1 - fast) < 60 ? v1 - fast : 0, slowly = 1 - min(1, abs(v1) / 14); spun = P.spin; fast = v1; const top0 = P.tip > 0.5 ? 0 : 1;
      if (!top0 || P.flat) { G.lx.was = G.lz.was = null; } run(G.lx, dt, P.lx, a.x * 0.03 * top0); run(G.lz, dt, P.lz, a.z * 0.03 * top0); run(G.y, dt, P.dy, -a.y * 0.04); run(G.tx, dt, P.lx * top0, -a.x * 0.02 * slowly); run(G.tz, dt, P.lz * top0, -a.z * 0.02 * slowly); run(G.drop, dt, 0, a.y * 0.12 * slowly);
      if (slowly < 0.5) G.spin.was = null; turnd += step; run(G.spin, dt, turnd); for (const k of 'ABC') run(G[k], dt, 0, -jerk * 1.6 * P.calm); run(G.key, dt, 0, -a.x * 0.4);
      const b = floor(((S.time ?? 0) + 1.1) / 2.96); if (b !== winks) { winks = b; if (S.phase === 'idle') me.face?.blink?.(); }
      for (const n in P.on) if (!heard[n]) hear(n); for (const n in heard) if (!P.on[n]) delete heard[n]; for (const n in P.on) heard[n] = true;
      apply();
    }
    me.face?.tick?.(dt); mouth(dt);
  }
  pose(S);
  return { pose, tick, punch([x, , z], power = 1) { G.lx.v += 1.6 * x * power; G.lz.v += 1.6 * z * power; G.spin.v += 4 * x * power; G.drop.v += 2 * power; G.key.v += 8 * power; for (const k of 'ABC') G[k].v += 3 * power; } };
}
