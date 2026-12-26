// How the roller moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// The fork works: tell it where the drum is and it finds its angle, how far its rams stand out and how the steam cylinders on the tail have to lie.
// Wheels turn by `drive` (how far he has gone) and the drum by `dr` (how far it has rolled); both slip only in the joke.
import * as T from 'three';
import { ease, clamp01, mix, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { S, HUB, ARM, STROKE, LEVER, LEAN, PEG, CAP, CAPR, SHUT, RW, AXLE, WHEELX, DRUM, SIDE, STUD, STACK, TRAY } from './model.js';
const { exp, floor, hypot, sqrt } = Math, U = 1 / SCALE, NONE = Object.freeze({}), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), R = DRUM.r, WALK = 1.5 * U, FRONT = HUB[2] - AXLE[2];
export const CARD = { name: 'Roller', line: 'A painter with one opinion: the world should be flat, green, and exactly straight.', weapon: 'Soaks his sponge drum in acid, swings it over his head, slams it down and rolls a perfect strip over you.', tool: 'Knock the two steel pins out of his fork while he admires his strip: the drum rolls away without him.', helps: 'With one fork arm left he paints slides for the little ones, backwards, so that nobody steps in it. They are a bit crooked. He leaves them so.', size: [1.5, 2.9, 9.6] };
const T_WIND = 3.1, T_STRIKE = 0.8, T_REC = 8.7, T_DRY = 4.7, T_DIS = 6.4, T_SUR = 4, T_HELP = 4.8, T_FID = 9, T_DIE = 2.5;
export const REEL = {
  'Fresh coat!': [['notice', 0.7], ['wind', T_WIND], ['strike', T_STRIKE], ['recover', T_REC]],
  'Spin dry!': [['notice', 0.4], ['act', T_DRY, { extra: { act: 'dry' } }]],
  'Walk': [['idle', 2.6, { move: 1 }]],
  'Fidget': [['act', T_FID, { calm: true, extra: { act: 'fidget' } }]],
  'Laugh': [['laugh', 2.6]], 'Gasp': [['gasp', 0.8]], 'Panic': [['panic', 1.4]], 'Punched': [['ouch', 0.5, { hit: 1 }]], 'Dizzy': [['stun', 2.2, { hit: 1 }]],
  'Disarmed': [['act', T_DIS, { extra: { act: 'disarmed' }, hit: 1 }]], 'Surrender': [['act', T_SUR, { extra: { act: 'surrender' } }]], 'Helps': [['act', T_HELP, { extra: { act: 'helps' } }], ['act', T_HELP, { extra: { act: 'helps' } }]],
  'Knocked out': [['die', T_DIE, { hit: 1 }]],
};
const spring = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
function run(s, dt, want, push = 0) {
  if (s.was !== null) s.x -= (want - s.was) * s.lag;
  s.was = want;
  for (let left = dt; left > 1e-6; left -= 1 / 240) { const h = min(left, 1 / 240); s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h; s.x += s.v * h; }
  if (abs(s.x) > s.limit) { s.x = max(-s.limit, min(s.limit, s.x)); s.v *= 0.4; }
}
// Snaps into place and rings a little. s = seconds since.
const snap = (s, quick = 0.07, ring = 0.25) => (s <= 0 ? 0 : ease(s / quick) + (s > quick ? ring * sin((s - quick) * 42) * exp(-(s - quick) * 13) : 0));
// A thing thrown up with `up` from height `h`: [height, how far along 0..1, number of landings].
function thrown(t, h, up, g = 62) {
  const t1 = (up + sqrt(up * up + 2 * g * h)) / g; if (t <= 0) return [h, 0, 0]; if (t < t1) return [max(0, h + up * t - (g * t * t) / 2), (0.86 * t) / t1, 0];
  let v = (g * t1 - up) * 0.36, s = t - t1, n = 1; const far = 0.86 + 0.14 * (1 - exp(-s * 5)); while (n < 4) { const d = (2 * v) / g; if (s < d) return [max(0, v * s - (g * s * s) / 2), far, n]; s -= d; v *= 0.38; n++; } return [0, far, n];
}
const rnd = (n) => { const v = sin(n * 91.7 + 3.1) * 43758.5453; return v - floor(v); };
// Goes through a list of [time, value] with soft ends.
const keys = (u, l) => { if (u <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (u < l[i][0]) return mix(l[i - 1][1], l[i][1], ease((u - l[i - 1][0]) / (l[i][0] - l[i - 1][0]))); return l.at(-1)[1]; };

export function makeActing(me) {
  weld(me);
  const J = me.joints, live = (me.live = { smoke: 0, side: 0, dizzy: 0, whirl: 0 });
  const fresh = () => ({ x: 0, z: 0, ry: 0, drive: 0, dr: 0, slL: 0, slR: 0, steer: 1, splay: 0, // the car on the floor; spin of the wheels that goes nowhere; wheels lying outwards
    y: 0, rx: 0, rz: 0, bz: 0, shake: 0, dy: 0, dz: 0, tilt: 0, turn: 0, hold: 0, ha: 1, hl: 3.5, swell: 0, twist: 0, wet: -0.72, shiver: 0, // body; drum: over the floor, further out, axle tilted/turned; held in his own space at angle and length
    free: 0, aL: -0.4, lL: 2.5, iL: 0, aR: -0.4, lR: 2.5, iR: 0, cap: 0, lean: 0, pop: 0, squat: 0, out: 0, level: 0.72, smoke: 0.12, side: 0, dizzy: 0, crack: 0, drip: 0, grip: 0, by: 0, whirl: 0 });
  const way = () => ({ z0: 0, z1: 0, w: 1.5, k: 0, wave: 0, at: 0, fade: 99, freq: 1, flaw: null, wide: 0, splat: null, dab: null, tr: null, dry: 0 });
  let P = Object.assign(fresh(), { F: {}, on: {}, fl: [], sp: [], way: way(), calm: 1, t: 0 }), from = null, start = -9, wasK = '', wasT = -9, St = { time: 0, phase: 'idle', p: 0 }, speed = null, winks = 0, heard = {}, gone = 0, trail = 0, fadeTrail = 0;
  const G = { rx: spring(13, 0.2, 0.2, 0.12), rz: spring(12, 0.2, 0.25, 0.12), y: spring(19, 0.24, 0.25, 0.16), lean: spring(15, 0.09, 0, 0.3), nod: spring(17, 0.1, 0, 0.3), cap: spring(24, 0.14, 0.25, 0.35), slop: spring(9, 0.07, 0, 0.5), slop2: spring(10, 0.07, 0, 0.5), hang: spring(16, 0.12, 0.2, 0.3), hang2: spring(14, 0.12, 0.2, 0.3), droop: spring(12, 0.12, 0, 0.6) };

  // ---- corners of each piece, for floors and falls: the outermost points in 386 directions
  const skip = new Set(['cracks', 'face', 'road', 'drops', 'paint']), dirs = []; for (let x = -4; x < 5; x++) for (let y = -4; y < 5; y++) for (let z = -4; z < 5; z++) if (max(abs(x), abs(y), abs(z)) === 4) dirs.push(V(x, y, z).normalize());
  me.root.updateMatrixWorld(true);
  const corners = (root, more = []) => { const best = dirs.map(() => [-1e9, null]), known = new Set(), back = J[root].matrixWorld.clone().invert(), M = new T.Matrix4(), v = V(); for (const n of [root, ...more]) for (const m of J[n].children) { if (!m.isMesh || skip.has(m.name)) continue; M.multiplyMatrices(back, m.matrixWorld); const A = m.geometry.attributes.position; for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(M); const id = `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`; if (known.has(id)) continue; known.add(id); dirs.forEach((d, k) => { const s = d.dot(v); if (s > best[k][0]) best[k] = [s, v.clone()]; }); } } const seen = new Map(); for (const [, p] of best) if (p) seen.set(p.toArray().map((x) => x.toFixed(2)).join(), p); return [...seen.values()]; };
  const PTS = {}; for (const [n, more] of Object.entries({ body: [], cap: [], stack: [], tray: [], drum: ['discs'], wheelL: [], wheelR: [], armL: ['ramL'], armR: ['ramR'], pinL: [], pinR: [], cylL: [], cylR: [], rodL: [], rodR: [] })) PTS[n] = corners(n, more);
  const REST = {}, HOME = {}; for (const n in PTS) { const o = V(); for (let j = J[n]; j && j !== J.all; j = j.parent) o.add(j.position); REST[n] = o; HOME[n] = J[n].position.clone(); }
  const v0 = V(), lowOf = (n, q) => { let y = 1e9; for (const p of PTS[n]) y = min(y, v0.copy(p).applyQuaternion(q).y); return y; };

  // ---- wishes
  const cue = (name, when = true) => { if (when) P.on[name] = true; };
  const fling = (n, t, to, lie, up = 14, spin = [1, 0, 0], turns = 1) => { if (t > 0) P.fl.push({ n, t, to, lie, up, spin, turns }); };
  // A blob thrown at time 0 from a place, lands, lies there and soaks away.
  const spill = (t, x, y, z, vx, vy, vz, r, stay = 0.7) => { if (t <= 0) return; const g = 46, t1 = (vy + sqrt(vy * vy + 2 * g * y)) / g; if (t < t1) { const w = vy - g * t; P.sp.push([x + vx * t, y + vy * t - (g * t * t) / 2, z + vz * t, r, min(2.6, 1 + 0.06 * hypot(vx, w, vz)), vx, w, vz]); } else { const k = (t - t1) / stay; if (k < 1) P.sp.push([x + vx * t1, 0, z + vz * t1, r * (1.25 - 0.9 * k * k), 1]); } };
  const roll = (z) => { P.z = z; P.drive = z; P.dr = z; };
  const reach = (y, z, w = 1) => { P.dy = mix(P.dy, y, w); P.dz = mix(P.dz, z, w); };
  const over = (w, a = 1.02, l = 3.62) => { P.hold = w; P.ha = a; P.hl = l; };

  function aim({ time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, reduce = false, extra = NONE }) {
    P = fresh(); P.F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 }; P.on = {}; P.fl = []; P.sp = []; P.way = way(); extra = extra ?? NONE; p = clamp01(p);
    const F = P.F, calm = (P.calm = reduce ? 0.35 : 1); P.t = t;
    // The engine: a beat that goes through all of him, and a small impatient roll to and fro.
    if (k === 'idle' || k === 'notice') { const w = 1 - min(1, m * 2), b = t * 1.5 * PI, q = t * 0.9; roll(0.17 * sin(q) * w); P.y = 0.022 * abs(sin(b)); P.rx = -0.022 * cos(q) * w + 0.008 * sin(b * 2); P.pop = 0.05 * max(0, sin(b)) ** 6; P.lean = 0.012 * sin(b); P.swell = 0.012 * sin(t * 1.7); cue('chuff' + floor(b / (2 * PI)), sin(b) > 0.8); F.look = 0.5 * beat(t % 5.3, 3.1, 3.2, 3.9, 4.0) - 0.5 * beat(t % 5.3, 4.1, 4.2, 4.7, 4.8); P.cap = 0.02 * sin(t * 1.3); }
    if (k === 'idle' && m > 0.01) {
      // Dead straight: he sights along the brim, corrects by a hair, and the drum squelches with every beat of the engine.
      const w = min(1, m * 1.5), b = t * 2.6 * PI, c = sin(t * 2.4) * abs(sin((t / 2.6) * PI)) ** 3; const g = beat(t % 3.9, 1.5, 1.68, 2.15, 2.4) * w; P.y = (0.13 * abs(sin(b / 2)) - 0.02 - 0.04 * g) * w; P.rx = (0.01 + 0.07 * sin(b) * (1 - 0.7 * g) + 0.075 * g) * w; P.nodd = -0.2 * sin(b - 1.1) * w; P.lean = 0.12 * sin(b / 2 - 0.9) * w; P.rz = (0.045 * sin(b / 2) - 0.05 * g) * w; P.ry = 0.05 * c * w; P.dy = -0.08 * w - 0.05 * abs(sin(b)) * w; P.pop = 0.16 * max(0, sin(b * 2)) ** 4 * w; P.wet = mix(P.wet, 0.25, w); P.swell = 0.03 * sin(b) * w; P.cap = (0.06 + 0.05 * abs(sin(b)) + 0.16 * g) * w; P.smoke = 0.4; cue('chuff' + floor(b / PI), sin(b * 2) > 0.7); F.mood = g > 0.4 ? 'wink' : 'smug'; F.brow = -0.4; F.up = g > 0.3 ? -1 : -0.2; F.look = g > 0.3 ? 0.5 : c; P.way.k = 1; P.way.trail = true;
    }
    if (k === 'notice') { const s = p * 0.7, a = beat(s, 0.02, 0.1, 0.34, 0.46), b = snap(s - 0.44, 0.06, 0.3); P.cap = -0.09 * a + 0.12 * b * (1 - p); P.rx = -0.07 * a + 0.06 * b; P.y += 0.12 * a; P.pop = 0.35 * beat(s, 0.02, 0.08, 0.1, 0.2) + 0.3 * beat(s, 0.44, 0.5, 0.52, 0.64); F.mood = s < 0.44 ? 'stun' : 'manic'; F.brow = s < 0.44 ? 0.8 : -0.8; F.look = s < 0.44 ? 0.6 * sin(s * 14) : 0; cue('toot0', s > 0.44); }
    else if (k === 'wind') wind(p * T_WIND, t, F, calm);
    else if (k === 'strike') strike(p * T_STRIKE, F);
    else if (k === 'recover') recover(p * T_REC, t, F, calm);
    else if (k === 'laugh') laugh(p * 2.6, t, F, calm);
    else if (k === 'gasp') { const s = p * 0.8, d = snap(s, 0.08, 0.25) * (1 - ease((s - 0.58) / 0.22)); P.rx = -0.34 * d + 0.03 * sin(s * 47) * d; P.y = 0.12 * d; P.cap = -0.1 * d; P.pop = 0.9 * beat(s, 0.02, 0.1, 0.16, 0.4); reach(0.9, 0.3, d); P.tilt = 0.12 * sin(s * 50) * d * (1 - p); roll(-0.7 * d * ease(s / 0.5)); P.dr = 0; F.mood = 'shock'; F.brow = 0.9; cue('toot1', s > 0.05); }
    else if (k === 'panic') { // Forwards, backwards, forwards, and the drum the other way round.
      const q = t * 9; roll(0.45 * sin(q)); P.rx = -0.13 * cos(q); P.rz = 0.05 * sin(t * 31) * calm; P.dy = 0.35 + 0.25 * sin(t * 23); P.dz = 0.2; P.dr = -2.4 * t; P.tilt = 0.18 * sin(t * 19); P.cap = 0.28 * abs(sin(t * 15)); P.pop = 0.3 * abs(sin(t * 21)); P.smoke = 0.9; P.shiver = 1; P.ry = 0.14 * sin(t * 5.1); F.mood = 'shock'; F.brow = 1; F.look = sin(t * 9.5); cue('toot' + floor(t * 4)); cue('skid' + floor(q / PI)); }
    else if (k === 'ouch') { const s = p * 0.5, r = snap(s, 0.05, 0) * (1 - ease((s - 0.12) / 0.36)), a = extra.from ?? 0, sd = sin(a) >= 0 ? 1 : -1; roll(-0.75 * r); P.dr = 0; P.rx = -0.24 * r; P.rz = 0.11 * r * sd; P.dy = 0.4 * beat(s, 0, 0.08, 0.1, 0.24); P.tilt = 0.12 * r * sd; P.cap = 0.45 * beat(s, 0.02, 0.09, 0.14, 0.38); P.pop = 0.5 * beat(s, 0, 0.06, 0.1, 0.3); F.mood = s < 0.3 ? 'stun' : 'dazed'; }
    else if (k === 'stun') dizzy(p * 2.2, t, F, calm);
    else if (k === 'sleep') { const b = 0.5 + 0.5 * sin(t * 1.6); P.cap = 0.78 + 0.05 * b; P.y = -0.1 + 0.05 * b; P.rx = 0.05; P.swell = 0.07 * b; P.pop = 0.1 * b; P.smoke = 0.05; F.mood = 'sleepy'; }
    else if (k === 'fume') { const s = p * 3, q = s % 1; P.dy = 0.7 * hop(q); P.rx = -0.06 * hop(q); P.pop = 0.5 * hop(min(1, q * 2)); P.smoke = 1; P.side = 0.6; F.mood = 'rage'; cue('slap' + floor(s), q > 0.9); }
    else if (k === 'held' || k === 'thrown') { P.y = 0.12; P.slL = t * 14; P.slR = -t * 14; reach(0.8 + 0.3 * sin(t * 9), 0.3); P.dr = t * 6; P.rz = 0.1 * sin(t * 7); P.cap = 0.2 * abs(sin(t * 11)); if (k === 'thrown') P.ry = p * 6; F.mood = 'shock'; }
    else if (k === 'die') die(p * T_DIE, t, F, calm);
    else if (k === 'act') ({ dry, fidget, disarmed, surrender, helps }[extra.act] ?? (() => {}))(p * ({ dry: T_DRY, fidget: T_FID, disarmed: T_DIS, surrender: T_SUR, helps: T_HELP }[extra.act] ?? 1), t, F, calm);
    else if (k === 'idle' && extra.calm && m < 0.01) { const u = (t % 17) - 7; if (u > 0 && u < T_FID) fidget(u, t, F, calm); }
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle' || k === 'recover') { P.rx -= 0.12 * clamp01(flash); P.cap += 0.25 * clamp01(flash); }
  }

  // ---- Fresh coat!  Dip, test, perfect. Then a run-up, on his hind wheels, drum over his head.
  const BACK = -2.2, FAR = 2.2, TURNS = 2.6 * R * PI;
  function wind(u, t, F, calm) {
    // The drawer comes out, the drum goes in, twice round, the green climbs up it.
    const lift = beat(u, 0, 0.2, 0.34, 0.5), dip = ease((u - 0.36) / 0.16) * (1 - ease((u - 1.12) / 0.14)), out = ease((u - 0.1) / 0.24) * (1 - ease((u - 1.2) / 0.22)), turn = ease((u - 0.44) / 0.74), test = u > 1.25;
    P.out = out; P.level = 0.72 - 0.34 * turn; const up = max(lift, ease((u - 0.02) / 0.18) * (1 - ease((u - 1.42) / 0.12)));
    P.dy = 0.98 * up - 0.36 * dip; P.dz = 0.12 * up; P.dip = dip; P.dr = TURNS * turn; P.wet = mix(-0.72, 1.35, clamp01((u - 0.44) / 0.6)); P.swell = 0.03 + 0.05 * turn; P.shiver = 0.6 * dip; P.rx = -0.05 * up + 0.05 * dip; P.rz = 0.03 * sin(u * 22) * dip * calm; P.y = 0.05 * lift; P.drip = u > 1.14 && u < 1.6 ? 1 : 0.4 * ease((u - 1.7) / 0.3);
    F.mood = u < 1.3 ? 'smug' : u < 1.62 ? 'wink' : u < 1.92 ? 'chuckle' : u < 2.5 ? 'angry' : 'rage'; F.up = u < 1.3 ? -1 : -0.6; F.look = u < 1.3 ? 0.35 * sin(u * 9) : 0; F.brow = u < 1.9 ? -0.3 : -1; cue('dip', u > 0.5); cue('slurp' + floor(u * 7), dip > 0.8); cue('drawer', u > 1.38);
    if (test) {
      // One corner of the drum, one dab. He bends down to it with one eye. Perfect.
      const d = beat(u, 1.42, 1.54, 1.6, 1.68), look = beat(u, 1.6, 1.68, 1.84, 1.94), yes = beat(u, 1.82, 1.88, 1.92, 2.02); P.tilt = 0.3 * beat(u, 1.36, 1.48, 1.62, 1.72); P.dy = mix(P.dy, 0.42 - 0.1 * d, ease((u - 1.3) / 0.14) * (1 - ease((u - 1.62) / 0.1))) + 0.75 * ease((u - 1.62) / 0.12); P.dz = 0.12 + 0.35 * ease((u - 1.62) / 0.12); P.rx = 0.07 * look - 0.05 * yes; P.rz = 0.09 * look; P.cap = 0.3 * look; P.y = -0.06 * look + 0.07 * yes; P.pop = 0.4 * yes; cue('dab', u > 1.54); cue('toot2', u > 1.86);
      P.way.dab = [-1.25, 2.72, 0.42 * ease((u - 1.5) / 0.08), 0.9 * (1 - ease((u - 2.7) / 0.3))];
    }
    const load = ease((u - 1.94) / 0.32), back = ease((u - 1.98) / 0.56), rear = ease((u - 2.44) / 0.24), hang = clamp01((u - 2.6) / 0.5);
    if (load > 0) {
      over(load, mix(0.2, 1.05, load) + 0.09 * hang, mix(3.4, 3.62, load)); P.z = P.drive = BACK * back; P.shake = (0.6 + 1.0 * rear) * load * calm; P.swell = mix(0.08, 0.2, load) + 0.02 * sin(t * 40) * load; P.rx = 0.05 * load * (1 - rear) - (0.5 + 0.07 * hang) * rear; P.y = -0.08 * load * (1 - rear); P.smoke = 0.3 + 0.7 * load; P.side = 0.7 * load * (1 - rear); P.pop = 0.22 * abs(sin(u * 26)) * load; P.cap = 0.13 * load; P.tilt = 0.05 * sin(t * 37) * rear * calm; P.rz = 0.03 * sin(t * 33) * rear * calm; P.slL = P.slR = 0; F.glow = 0.3 * load + 0.6 * rear; F.up = 0; P.drip = load; cue('back', back > 0.15); cue('rev' + floor((u - 1.94) * 9), u < 3.05); cue('rear', rear > 0.5); P.shiver = 0.7 * rear;
    }
  }
  // Down, and straight on.
  function strike(u, F) {
    const down = ease(u / 0.13) ** 1.3, s = u - 0.13, run = s < 0 ? 0 : clamp01(s / 0.52), go = run < 1 ? run * run * (2.2 - 1.2 * run) : 1, z = mix(BACK, FAR, go), hit = beat(s, 0, 0.03, 0.05, 0.2);
    P.z = P.drive = z; over(1 - down, 1.14, 3.62); P.dy = -0.12 - 0.34 * hit; P.dz = 0.45 * (1 - ease(s / 0.4)); P.dr = z - BACK - P.dz + 0.45 + (s > 0 ? 0 : 0); P.rx = mix(-0.57, 0.05, down) - 0.05 * hit - 0.04 * run * (1 - run); P.y = -0.14 * hit + 0.05 * abs(sin(u * 40)) * (1 - run); P.swell = 0.2 * (1 - down) + 0.05; P.wet = 1.35 - 0.75 * go; P.smoke = 1; P.side = run > 0 && run < 1 ? 1 : 0; P.pop = 0.4 * hit + 0.2 * abs(sin(u * 50)); P.cap = 0.13 - 0.2 * hit; P.level = 0.38; F.mood = s < 0 ? 'bellow' : run < 1 ? 'manic' : 'grit'; F.glow = 1 - 0.7 * down; F.brow = -1; cue('slam', s > 0); cue('go' + floor(u * 14), s > 0.05 && run < 1);
    strip(run > 0 || s > 0 ? z + 2.5 + P.dz : -9); if (s > 0) splash(s, BACK + 2.95, 15);
  }
  const Z0 = BACK + 2.5 + 0.38;
  const strip = (z1) => { Object.assign(P.way, { z0: Z0, z1: max(Z0, z1), k: 1 }); if (P.way.z1 <= Z0) P.way.k = 0; };
  const splash = (s, z, n, x = 0, w = 1.4, up = 9) => { for (let i = 0; i < n; i++) { const a = rnd(i) * 2 - 1; spill(s, x + a * w, 0.25, z + 0.5 * (rnd(i + 40) - 0.2), a * 7 * (0.5 + rnd(i + 9)), up * (0.5 + 0.8 * rnd(i + 20)), (rnd(i + 30) - 0.25) * 9, 0.07 + 0.11 * rnd(i + 60)); } };

  // The whole second half on one time line: back off, admire, one flaw. Fix it. Oh no.
  const HALT = 0.45, HOMEW = 1.4, FLAW = 2.5, OFF = 3.0, THERE = 3.85, SPIN = 4.4, SLIDE = 4.85, SEAT = 6.2, UP = 7.75, EYE = [1.02, 4.42, 0.2];
  const YAW = 0.36, TURN = 4 * PI, MID = 2.0, SITZ = -0.5;
  function car(u) {
    const axle = -1.5; let x = 0, z, yaw = 0;
    if (u < OFF) z = keys(u, [[0, FAR], [0.16, FAR + 0.14], [HALT, FAR], [HOMEW, BACK - 0.2]]);
    else if (u < SLIDE) { const k = ease((u - OFF) / (THERE - OFF)), wob = u > SPIN ? 0.05 * sin((u - SPIN) * 30) : 0; z = mix(BACK - 0.2, 2.02, k); x = -0.75 * ease(k); yaw = YAW * ease(k * 1.15) + wob; }
    else { const k = clamp01((u - SLIDE) / (SEAT - SLIDE)), e = 1 - (1 - k) ** 1.8, a = mix(YAW, TURN, e), m0 = [-0.75 + MID * sin(YAW), 2.02 + axle + MID * cos(YAW)], m1 = [0, SITZ + axle + MID]; const h = ease((u - UP - 0.1) / 0.75), g = 1 - (1 - k) ** 1.25; return [mix(m0[0], m1[0], e) - MID * sin(a), mix(m0[1], m1[1], g) - MID * cos(a) - axle - SITZ * h, a]; }
    return [x, z, yaw];
  }
  function wheels(u) { // where both wheels have been since he left for the flaw: [x, z, distance rolled]
    const end = min(u, SEAT), ts = [OFF, OFF + 0.35, OFF + 0.6, SPIN]; for (let i = 0; i < 26; i++) ts.push(SLIDE + (SEAT - SLIDE) * (0.35 * (i / 25) ** 2 + (0.65 * i) / 25)); return [1, -1].map((s) => { const l = []; let d = 0; for (const tt of ts) { const q = min(tt, end), [x, z, a] = car(q), X = x + s * WHEELX * cos(a), Z = z - 1.5 - s * WHEELX * sin(a); if (l.length) d += hypot(X - l.at(-1)[0], Z - l.at(-1)[1]); l.push([X, Z, d]); if (tt >= end) break; } return l; });
  }
  function recover(u, t, F, calm) {
    const [x, z, yaw] = car(u); P.x = x; P.z = z; P.ry = u > SEAT ? 0 : yaw; P.steer = u < SLIDE ? 1 : 0; P.drive = u < OFF ? z : u < SLIDE ? z + 0.25 * ease((u - OFF) / 0.8) : z; P.dr = 4.4 + 0.45; P.level = 0.38; P.wet = 0.6 - 0.25 * ease(u / 3); strip(FAR + 2.5); const W = P.way; W.flaw = u < 4.15 ? [EYE[0], EYE[1], EYE[2] * (1 - ease((u - 4.0) / 0.12))] : null; W.wide = 1;
    if (u > OFF) W.tr = wheels(u);
    if (u < OFF) {
      const stop = beat(u, 0, 0.1, 0.16, 0.44), up = ease((u - 0.3) / 0.25), look = ease((u - HOMEW + 0.05) / 0.25), see = u - FLAW; P.rx = 0.12 * stop - 0.05 * up * (1 - look); P.dy = -0.16 * (1 - up) + 0.95 * up; P.dz = 0.1 * up; P.drip = up * (1 - look); P.y = -0.06 * stop; P.smoke = 0.3; P.side = u < 0.2 ? 0.6 : 0;
      F.mood = u < 0.5 ? 'grit' : 'smug';
      if (look > 0) {
        // Along the left edge, along the right edge, one eye shut, the brim pulled down against the sun.
        const a = beat(u, 1.5, 1.66, 1.88, 1.98), b = beat(u, 1.94, 2.08, 2.34, 2.46); P.rx = 0.085 * look; P.dy = mix(0.95, 0.12, look); P.cap = 0.34 * look; P.rz = 0.1 * (b - a); P.y = 0.03 * look; F.mood = see < -0.02 ? 'wink' : 'shock'; F.look = 0.9 * (a - b) * -1; F.up = -0.8; F.brow = -0.5;
        if (see > 0) { const j = snap(see, 0.05, 0.3), g = ease((see - 0.24) / 0.1); P.cap = mix(0.34, -0.05, min(1, j)); P.rx = 0.085 - 0.14 * j + 0.17 * g; P.y = 0.12 * j - 0.1 * g; P.pop = 0.6 * beat(see, 0, 0.06, 0.1, 0.24); F.look = 0.9; F.brow = g > 0.5 ? -1 : 1; F.mood = g > 0.5 ? 'grit' : 'shock'; P.shake = 0.7 * g * calm; P.smoke = 0.3 + 0.6 * g; cue('toot3', see > 0.02); }
      }
    } else if (u < SLIDE) {
      // There. Dab. Dab. Gone. Now back ... back! ... why does it not go back?
      const go = beat(u, OFF, OFF + 0.12, THERE - 0.2, THERE), d1 = beat(u, 3.86, 3.94, 3.97, 4.04), d2 = beat(u, 4.04, 4.12, 4.16, 4.26), ok = beat(u, 4.18, 4.26, 4.36, 4.42), sp = clamp01((u - SPIN) / 0.2), s = u - SPIN; P.dy = 0.5 - 0.56 * max(d1, d2) + 0.25 * ok + 0.3 * sp; P.dz = 0.1; P.rx = -0.05 * go + 0.06 * max(d1, d2) - 0.03 * ok + 0.05 * sp; P.tilt = -0.1 * max(d1, d2); P.rz = 0.03 * go; P.smoke = 0.4 + 0.5 * sp; P.pop = 0.3 * ok + 0.25 * sp * abs(sin(u * 40)); P.cap = 0.18 * (1 - sp);
      F.mood = u < 4.02 ? 'grit' : u < 4.42 ? 'smug' : s < 0.2 ? 'stun' : 'shock'; F.look = u < 4.2 ? 0.7 : 0; F.up = u < 4.42 ? -0.8 : -0.4; F.brow = u < 4.02 ? -1 : u > SPIN ? 1 : 0; cue('dab2', u > 3.94); cue('dab3', u > 4.12);
      if (sp > 0) { P.slL = P.slR = -17 * s * s / (s + 0.1); P.shake = 1.1 * sp * calm; P.y = -0.05 * sp; P.rz = 0.05 * sin(s * 30) * sp; spray(s); cue('skid' + floor(s * 9)); }
    } else {
      // Round he goes on his own fresh paint, arms out, and lands on his own tray.
      const s = u - SLIDE, k = clamp01(s / (SEAT - SLIDE)), sit = snap(u - SEAT + 0.05, 0.09, 0.14) * (1 - ease((u - UP + 0.1) / 0.26)), l = u - SEAT, ring = exp(-max(0, l) * 5); P.slL = -5.8 - 9 * (1 - (1 - k) ** 2); P.slR = -5.8 + 7 * (1 - (1 - k) ** 2);
      const fly = ease(s / 0.2) * (1 - ease((l + 0.12) / 0.12)); P.rz = -0.12 * fly * calm; P.rx = -0.08 * fly; P.dy = 1.15 * fly + 0.35 * fly * sin(s * 11); P.dz = 0.5 * fly; P.tilt = 0.26 * fly * sin(s * 9); P.cap = 0.3 * fly * abs(sin(s * 12)); P.smoke = 0.7 * (1 - k); F.mood = k < 0.5 ? 'shock' : k < 0.92 ? 'dazed' : 'stun'; F.brow = 1; F.look = sin(s * 9); if (k < 0.8) spray(0.45 + s, 0.7);
      if (l > -0.05) {
        P.splay = 0.62 * sit; P.y = -0.47 * sit; P.rx = -0.11 * sit + 0.05 * sin(l * 24) * ring * sit; P.rz = 0.05 * sin(l * 19) * ring * sit; P.dy = -0.1 * sit + 0.5 * beat(l, 0, 0.08, 0.1, 0.26); P.level = mix(0.38, 0.12, sit); W.splat = [0, SITZ - 0.75, 2.25 * ease((l + 0.02) / 0.12), 1]; splash(l, SITZ - 0.4, 22, 0, 1.6, 12); cue('seat', l > 0); P.pop = 0.5 * beat(l, 0, 0.05, 0.08, 0.3);
        // The cap falls over his eyes. He lifts it. He sees it.
        const shut = snap(l - 0.03, 0.07, 0.1) * (1 - ease((l - 0.5) / 0.22)), h = l - 0.55, a = beat(h, 0.2, 0.32, 0.5, 0.6), b = beat(h, 0.56, 0.68, 0.82, 0.92); P.cap = shut * 0.95 - 0.07 * ease(h / 0.2) * sit; F.mood = h < 0 ? 'dazed' : h < 0.95 ? 'shock' : 'sleepy'; F.look = a - b; F.up = h > 0 ? -0.9 : 0; F.brow = 1; P.rz += 0.06 * (b - a) * sit; P.lean = 0.42 * ease((h - 0.75) / 0.25) * (1 - ease((u - UP - 0.3) / 0.3)); P.smoke = h > 0.95 ? 0.5 * beat(h, 0.95, 1.05, 1.2, 1.5) : 0; cue('sigh', h > 0.98);
        if (u > UP - 0.1) { const v = u - UP; P.y += 0.16 * beat(v, -0.05, 0.08, 0.12, 0.3); P.dy = 0.5 * beat(v, 0.02, 0.14, 0.7, 0.9); F.mood = 'sleepy'; F.up = -0.6; W.dry = ease((v - 0.05) / 0.85); P.wet = mix(0.35, -0.72, ease(v / 0.9)); P.level = mix(0.12, 0.72, ease(v / 0.9)); }
      }
    }
  }
  // What the tires throw up while they spin.
  const spray = (s, w = 1) => { for (let i = 0; i < 12; i++) { const T0 = 0.5, a = s / T0 + i / 12, n = floor(a), q = (a - n) * T0, sd = i % 2 ? 1 : -1; if (s - q < 0.03) continue; const c = cos(P.ry), e = sin(P.ry), lx = sd * (WHEELX + 0.3 * (rnd(i + n) - 0.5)), lz = -0.5; spill(q, P.x + lx * c + lz * e, 0.3, P.z - 1.5 - lx * e + lz * c, 3.4 * (rnd(i * 3 + n) - 0.5) + 6 * e, 7 + 5 * rnd(i + n * 7), 9 * c * (0.6 + rnd(i + n * 5)), 0.09 * w + 0.07 * rnd(i + n), 0.3); } };

  // ---- Spin dry!  He shuts his cap first. He is no fool.
  function dry(u, t, F, calm) {
    const up = ease(u / 0.35), s = u - 0.85, on = clamp01(s / 0.35) * (1 - ease((u - 2.3) / 0.35)), turns = s < 0 ? 0 : 26 * (min(s, 1.45) - 0.35 * (1 - exp(-s * 3)) * 0.8) + (s > 1.45 ? 26 * 0.18 * (1 - exp(-(s - 1.45) * 5)) : 0); P.dy = 0.85 * up * (1 - ease((u - 2.75) / 0.25)); P.dz = 0.75 * up * (1 - ease((u - 2.75) / 0.25)); P.dr = turns; P.wet = mix(1.3 * up - 0.72 * (1 - up), -1.3, clamp01((s - 0.15) / 1.3)); P.swell = 0.14 * up * (1 - clamp01(s / 1.4)) + (0.17 + 0.03 * sin(t * 31)) * on; P.whirl = 30 * on; P.shiver = on; P.drip = up * (1 - clamp01(s / 0.2));
    roll(-0.55 * on); P.dr = turns; P.rx = -0.06 * up * (1 - on) - (0.1 + 0.03 * sin(t * 27)) * on; P.rz = 0.055 * sin(t * 19) * on * calm; P.tilt = 0.05 * sin(t * 23 + 1) * on * calm; P.lean = 0.2 * sin(t * 21) * on; P.shake = 2.4 * on * calm; P.smoke = 0.3 + 0.7 * on; P.y = -0.06 * on;
    const shut = snap(u - 0.55, 0.07, 0.12) * (1 - ease((u - 2.72) / 0.16)); P.cap = 0.24 * shut + 0.025 * sin(t * 60) * on; F.up = s > 0 && u < 2.75 ? -1 : 0; F.look = 0.5 * sin(t * 5) * on; F.mood = u < 0.5 ? 'manic' : u < 2.8 ? 'grit' : u < 3.45 ? 'smug' : 'shock'; F.brow = u < 0.5 ? -1 : 0.2; cue('clap', u > 0.62); cue('whirl' + floor(u * 8), on > 0.5);
    // The slime leaves the drum on a tangent: one flat green fan, low and to the front.
    if (s > 0) for (let i = 0; i < 96; i++) { const T0 = 0.42, a = s / T0 + i / 96, n = floor(a), q = (a - n) * T0, born = s - q, m = i * 3 + n * 7; if (born < 0.1 || born > 1.5) continue; const x = rnd(m) * 2 - 1, an = 0.5 + 0.7 * rnd(m + 13), v = 19 + 6 * rnd(m + 5); spill(q, x * 1.4, R + 0.85 + cos(an) * R, 3.25 + sin(an) * R, x * 9, 5 - sin(an) * 3.5, v, 0.1 + 0.1 * rnd(m + 70), 0.3); }
    if (u > 2.72) {
      // Not a drop on him. Look at that drum. Look at that brim. Then the last drop comes home.
      const a = beat(u, 2.8, 2.95, 3.4, 3.5), d = u - 3.62; P.rx = -0.08 * a - 0.06 * (1 - ease((u - 2.72) / 0.2)); P.y = 0.08 * a; P.dy += 0.35 * a; P.tilt = 0.08 * sin(u * 9) * a; F.look = 0.5 * sin(u * 8) * a; F.up = u > 3.42 ? 1 : -0.4; F.brow = u > 3.42 ? 1 : 0.2; if (u > 3.2 && d < 0) { const q = (u - 3.2) / 0.42; P.sp.push([0.25, mix(11, 5.75, q * q), 0.5, 0.42, 1.35]); }
      if (d > 0) { const j = snap(d, 0.05, 0.12), o = ease((d - 0.5) / 0.14); P.cap = 0.44 * j * (1 - 0.35 * o) * (1 - ease((d - 0.92) / 0.14)); P.y = -0.22 * beat(d, 0, 0.04, 0.06, 0.24); P.pop = 0.6 * beat(d, 0.02, 0.07, 0.1, 0.3); P.rx = 0.08 * beat(d, 0, 0.04, 0.08, 0.3) - 0.06 * o; F.mood = o > 0.2 ? 'dazed' : 'stun'; F.up = -0.6; F.look = 0; cue('plop', true); for (let i = 0; i < 12; i++) { const g = i * 0.55; spill(d, 0.25, 5.6, 0.7, 5 * cos(g) * (0.6 + rnd(i)), 4 + 5 * rnd(i + 8), 5 * sin(g) * (0.6 + rnd(i)) + 1, 0.1 + 0.08 * rnd(i + 4), 0.4); } }
    }
  }

  // ---- while nobody fights: the chimney is not straight. And the drum is damp.
  function fidget(u, t, F, calm) {
    roll(0); P.smoke = 0.1; const B = 0.78;
    if (u < 4.7) {
      // It sinks over, bent like a wet candle. He turns round to it and bends the whole house as far, to compare. One jerk: too far. One more: nearly. One hair, with precision. There.
      const see = u - 0.45, turn = ease((u - 0.7) / 0.25) * (1 - ease((u - 3.35) / 0.3)), k1 = u - 1.72, k2 = u - 2.35, k3 = u - 3.0, hit = (k) => beat(k, -0.02, 0.04, 0.09, 0.32), load = (k, a = 0.24) => beat(k, -a, -0.08, -0.04, 0.03);
      P.lean = B * ease(u / 0.38) - (B + 0.55) * snap(k1, 0.06, 0.12) + (0.55 + 0.16) * snap(k2, 0.06, 0.1) - 0.16 * snap(k3, 0.04, 0.12); P.nodd = 0;
      const cmp = beat(u, 0.95, 1.2, 1.42, 1.56); P.ry = 0.12 * turn; P.by = 0.2 * turn; P.rz = -0.2 * cmp - 0.1 * load(k1) + 0.24 * hit(k1) + 0.1 * load(k2) - 0.21 * hit(k2) - 0.03 * load(k3, 0.35) + 0.05 * hit(k3);
      P.y = 0.09 * beat(see, 0, 0.06, 0.1, 0.25) - 0.13 * (load(k1) + load(k2)) + 0.2 * (hit(k1) + hit(k2)) + 0.04 * hit(k3); P.dy = 0.12 + 0.5 * (hit(k1) + hit(k2)) + 0.3 * cmp; P.dy *= turn; P.cap = -0.09 * beat(see, 0, 0.08, 1, 1.2) + 0.22 * (hit(k1) + hit(k2)) + 0.12 * beat(k3, -0.5, -0.35, 0, 0.1); P.rx = -0.04 * turn;
      // Straight. He lets go of the breath and is pleased, with his nose in the air.
      const ok = ease((u - 3.4) / 0.25) * (1 - ease((u - 4.4) / 0.25)); P.rx -= 0.13 * ok; P.y += 0.08 * ok; P.rz += 0.04 * sin((u - 3.4) * 7) * ok; P.pop = 0.35 * beat(u, 3.6, 3.7, 3.75, 3.95);
      F.mood = u < 0.45 ? 'idle' : u < 0.85 ? 'stun' : u < 1.5 ? 'wink' : u < 1.78 ? 'grit' : u < 2.15 ? 'shock' : u < 2.42 ? 'grit' : u < 2.62 ? 'shock' : u < 3.05 ? 'wink' : u < 3.4 ? 'smug' : 'chuckle'; F.up = u > 0.45 && u < 3.3 ? 1 : 0; F.look = u > 0.45 && u < 3.3 ? (u > 1.78 && u < 2.42 ? 0.1 : 0.85) : 0; F.brow = u < 1.5 ? 0.6 : u < 3 ? -0.4 : 0.4; cue('knock1', k1 > 0); cue('knock2', k2 > 0); cue('knock3', k3 > 0); cue('sigh', u > 3.62);
    } else {
      // The drum: up, wrung like a cloth, both fists against each other; the last drop is the hardest.
      const s = u - 4.7, up = ease(s / 0.35) * (1 - ease((s - 3.55) / 0.3)), w1 = beat(s, 0.5, 0.85, 1.0, 1.15), w2 = beat(s, 1.2, 1.6, 2.35, 2.42), tw = 2.1 * w1 + 2.9 * w2, f = s - 2.38; P.wet = s < 0.5 ? mix(-0.72, 0.4, ease(s / 0.3)) : mix(0.4, -1.3, 0.35 * ease((s - 0.6) / 0.4) + 0.65 * ease((s - 1.4) / 0.9)); if (u > 8.3) P.wet = mix(-1.3, -0.72, ease((u - 8.3) / 0.6)); P.dy = 0.62 * up; P.dz = 0.5 * up; P.twist = tw; P.tilt = 0.11 * w2 * sin(s * 13) + 0.1 * w1; P.rx = -0.06 * up; P.rz = 0.07 * w2 * sin(s * 13); P.shake = 1.0 * w2 * calm; P.y = 0.06 * w2; P.pop = 0.2 * w2 * abs(sin(s * 24)); P.cap = 0.14 * w2; P.drip = 0;
      const pour = max(beat(s, 0.7, 0.9, 1.05, 1.2), beat(s, 1.35, 1.7, 2.1, 2.36)); for (let i = 0; i < 16; i++) { const a = s / 0.42 + i / 16, n = floor(a), q = (a - n) * 0.42; const b = s - q, k = max(beat(b, 0.7, 0.85, 1.0, 1.15), beat(b, 1.35, 1.6, 2.0, 2.3)); spill(q, (rnd(i + n) - 0.5) * 1.1, 0.95, 3.0 + 0.3 * (rnd(i * 2 + n) - 0.5), (rnd(i + n * 3) - 0.5) * 1.6, 0.5, 0, 0.13 * k, 0.18); } P.way.dab = [0, 3.0, 1.25 * ease((s - 0.9) / 1.5), 0.9]; P.way.dry = ease((s - 3.0) / 0.9);
      if (f > 0) { const r = exp(-f * 4.5); P.twist = -1.6 * r * cos(f * 20) * sin(min(1, f * 12) * 1.57); P.swell = 0.1 * r; P.shiver = r; P.tilt = 0.1 * r * sin(f * 30); for (let i = 0; i < 12; i++) spill(f, (rnd(i) * 2 - 1) * 1.3, 1.8, 3.0, (rnd(i + 2) - 0.5) * 9, 6 + 5 * rnd(i + 6), (rnd(i + 9) - 0.2) * 9, 0.08, 0.3); cue('whip', true); } void pour;
      const eye = beat(s, 2.75, 2.95, 3.35, 3.5); P.dy += 0.15 * eye; P.rx += 0.06 * eye; F.mood = s < 0.45 ? 'sniff' : s < 2.38 ? (w2 > 0.4 ? 'grit' : 'angry') : s < 2.75 ? 'shock' : s < 3.8 ? 'chuckle' : 'smug'; F.up = -0.8; F.brow = s < 2.38 ? -0.8 : 0.4; cue('squeeze1', s > 0.75); cue('squeeze2', s > 1.5); if (eye > 0.5) F.look = 0.5 * sin(s * 9);
    }
  }

  // He laughs with the drum: it bounces, the chimney hops with every ha, until the last one comes up under his chin.
  function laugh(s, t, F, calm) {
    const n = 3.4, q = s * n, i = floor(q), f = q - i, on = 1 - ease((s - 1.75) / 0.08), big = s - 1.76; roll(-0.25 * ease(s / 0.2) * (1 - ease((s - 2.2) / 0.3))); P.dr = 0; const h = 0.75 + 0.13 * i; P.dy = on * h * hop(f) - 0.22 * on * (1 - min(1, f * 6)) * (i > 0 ? 1 : 0); P.dz = 0.25 * on * hop(f); P.pop = on * 0.55 * hop(min(1, f * 1.8)); P.rx = -0.13 * ease(s / 0.2) * on - 0.12 * on * hop(f); P.y = 0.07 * on * hop(f); P.rz = 0.075 * sin(q * PI) * on * calm; P.cap = -0.06 * on * hop(f); P.lean = 0.1 * sin(q * PI) * on; P.smoke = 0.1; F.mood = 'haha'; F.up = 0.3; F.brow = 0.3; if (s < 1.74) cue('ha' + i, f > 0.1); cue('slap' + i, i > 0 && s < 1.8);
    if (big > 0) { const c = clamp01(big / 0.2), up = ease(c * 1.2), r = big - 0.16, back = ease((r - 0.12) / 0.2); over(up * (1 - back), 0.13, 2.68); P.dy = 0.7 * (1 - back) * up + 0.25 * beat(r, 0.32, 0.4, 0.42, 0.5); if (r > 0) { P.rx = -0.22 * beat(r, 0, 0.05, 0.12, 0.36); P.cap = 0.5 * beat(r, 0.02, 0.1, 0.16, 0.34); P.pop = 0.8 * beat(r, 0, 0.06, 0.1, 0.36); cue('chin', true); F.mood = r < 0.34 ? 'stun' : 'chuckle'; F.up = r < 0.34 ? 0 : -0.5; const g = max(0, r - 0.36); P.pop += 0.25 * abs(sin(g * 22)) * (1 - ease(g / 0.4)); P.y = 0.05 * abs(sin(g * 22)) * (1 - ease(g / 0.4)); } }
  }

  // One wheel off the floor, then the other; the chimney goes round in circles.
  function dizzy(u, t, F, calm) {
    const w = ease(u / 0.2) * (1 - ease((u - 1.85) / 0.3)), q = u * 6.4; P.rz = 0.13 * w * sin(q) * calm; P.tip = 0.13 * w * sin(q) * calm; P.rx = w * (-0.05 + 0.07 * cos(q)); P.lean = 0.3 * w * sin(q - 0.9); P.nodd = 0.22 * w * cos(q - 0.9); P.ry = 0.2 * w * sin(q * 0.5); P.dy = 0.25 * w * max(0, cos(q)); P.tilt = 0.16 * w * sin(q + 0.6); P.cap = w * (0.2 + 0.2 * sin(q * 1.5)); P.dizzy = w; P.pop = 0.2 * beat(u, 0, 0.08, 0.12, 0.3); P.smoke = 0.35 * w; F.mood = u < 0.45 ? 'stun' : 'dazed'; F.look = sin(q) * w; F.up = cos(q) * w; cue('tipL', sin(q) > 0.95); cue('tipR', sin(q) < -0.95);
  }

  // ---- broken: where drum, pins and the right arm lie
  const SLIT = 0.37, E = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ')), LOST = { x: -2.35, z: 5.3, yaw: -0.7 }, PINS = { L: [V(3.7, 0, 1.0), E(0, 0.4, 0.14)], R: [V(-4.3, 0, 2.6), E(0, -0.6, -0.14)] }, ARMR = [V(-2.3, 0, 3.1), E(0, 1.3, PI / 2)], ASIDE = [V(-3.6, 0, 0.6), E(0, -0.4, PI / 2)];
  const lose = (roll01 = 1, dist = 3.66, pins = 9) => { P.free = 1; P.lost = { k: roll01, dist }; for (const [n] of SIDE) fling('pin' + n, pins, ...PINS[n], n === 'L' ? 13 : 16, [0, 1, 0.4], 2); };
  function disarmed(u, t, F, calm) {
    // Tink, tink. The drum looks at the door, and goes.
    const hit = snap(u, 0.05, 0) * (1 - ease((u - 0.14) / 0.4)), g = clamp01((u - 0.42) / 1.35), way01 = 1 - (1 - g) ** 2.2, rock = u > 1.77 ? 0.12 * sin((u - 1.77) * 7) * exp(-(u - 1.77) * 2.5) : 0; lose(way01, 3.66 * way01 + rock, u - 0.02); cue('pins'); P.wet = -0.72; const FALL = 4.12;
    // He notices by the draught. After it! Two arms, nothing in them. A drum on wheels is faster than a roller without a drum.
    const run = beat(u, 0.98, 1.5, 1.85, 2.5), stop = beat(u, 1.45, 1.55, 1.62, 1.9); roll(1.7 * run - 0.25 * hit); P.rx = -0.12 * hit - 0.05 * beat(u, 0.98, 1.06, 1.3, 1.5) + 0.09 * stop; P.cap = 0.35 * hit; P.pop = 0.6 * beat(u, 0, 0.06, 0.1, 0.35) + 0.6 * beat(u, 0.82, 0.9, 0.94, 1.1); cue('toot4', u > 0.85); cue('go1', u > 1.0); cue('stop', u > 1.52);
    const grab = beat(u, 1.0, 1.2, 1.3, 1.4) + beat(u, 1.4, 1.55, 1.7, 1.85), drop = snap(u - 0.36, 0.1, 0.2); for (const [n, s] of SIDE) { P['a' + n] = -0.58 + 0.12 * drop + 0.4 * grab + 0.1 * s * sin(u * 25) * grab; P['l' + n] = ARM + 0.8 * grab; P['i' + n] = 0; }
    F.mood = u < 0.4 ? 'stun' : u < 0.8 ? 'idle' : u < 1.95 ? 'shock' : u < 2.35 ? 'dazed' : 'angry'; F.look = u > 0.5 ? -0.6 * ease(g * 3) : 0; F.up = -0.6; F.brow = u < 2.35 ? 0.9 : -1;
    // Then with the fork. Look, how terrible: snip, snap. He rears up. He strikes!
    if (u > 2.3) {
      const on = ease((u - 2.4) / 0.3) * (1 - ease((u - 3.9) / 0.12)), sn = u > 2.75 && u < 3.5 ? sin((u - 2.75) * 17) : 0, rear = ease((u - 3.3) / 0.35) * (1 - ease((u - 3.9) / 0.12)), strike = u - 4.0, bad = u - FALL; P.shake = 0.7 * rear * calm; P.smoke = 0.7 * on; P.rx = -0.06 * on - 0.3 * rear; roll(P.z - 0.3 * rear); F.look = 0;
      for (const [n, s] of SIDE) { P['a' + n] = mix(-0.46, 1.12 + 0.24 * s * sn + 0.25 * rear, on); P['l' + n] = mix(ARM, 2.95 + 0.4 * s * sn, on); P['i' + n] = s * on * (0.42 - 0.26 * abs(sn)); if (strike > 0) { const h = snap(strike, 0.05, 0.1); P['a' + n] = mix(1.3, -0.62, min(1, h)) + 0.12 * exp(-strike * 9) * sin(strike * 45); P['l' + n] = mix(3.2, ARM + 0.3, h); } }
      cue('snip' + floor((u - 2.75) / 0.185), u > 2.75 && u < 3.5); cue('clank', strike > 0.04); F.mood = u < 2.6 ? 'angry' : u < 3.95 ? 'rage' : 'bellow'; F.up = 0;
      if (bad > 0) {
        // One arm has had enough. He looks at it. He looks at the other one.
        fling('armR', bad, ...ARMR, 7, [0, 0, 1], 0); P.offR = min(1, bad * 6); const a = beat(u, 4.5, 4.64, 5.0, 5.12), b = beat(u, 5.1, 5.24, 5.5, 5.64), sad = ease((u - 5.6) / 0.5); P.rz = 0.09 * a - 0.07 * b; P.y = -0.04 * a - 0.16 * sad; P.rx = 0.05 * a + 0.05 * b + 0.05 * sad; F.mood = u < 4.32 ? 'bellow' : u < 4.6 ? 'stun' : u < 5.5 ? 'shock' : 'sleepy'; F.look = -a + b; F.up = -0.7; F.brow = 1; P.aL = -0.52 + 0.5 * b * (1 - sad) - 0.06 * sad; P.lL = ARM + 0.3 * (1 - sad); P.lean = 0.34 * sad; F.sad = sad; P.smoke = 0.4 * beat(u, 5.7, 5.8, 6.0, 6.2); P.cap = 0.14 * sad; for (let i = 1; i < 3; i++) cue('clang' + i, bad > 0.26 + i * 0.16); cue('sigh', u > 5.75);
      }
    }
  }

  // The ring at the end of his last arm goes over the stud on his cap, and he pulls the cap down and holds it shut. Behind it he shakes.
  function surrender(u, t, F, calm) {
    lose(); fling('armR', 9, ...ARMR); P.offR = 1; P.aL = -0.58; P.lL = ARM;
    const shut = ease((u - 0.3) / 0.2) * (1 - ease((u - 1.5) / 0.2)), hide = ease(u / 0.35) * (1 - ease((u - 2.85) / 0.75)), up = ease((u - 2.8) / 0.75), slit = beat(u, 1.5, 1.72, 2.75, 3.1), look = beat(u, 1.8, 1.88, 2.06, 2.14) - beat(u, 2.2, 2.28, 2.5, 2.6), fear = (0.35 + 0.65 * shut) * hide * calm, gasp = 0.5 + 0.5 * sin(u * 11);
    P.grip = ease(u / 0.28) * (1 - ease((u - 3.55) / 0.38)); P.cap = keys(u, [[0.3, 0], [0.5, 1], [1.5, 1], [1.72, SLIT], [2.72, SLIT], [3.55, 0.03]]) + 0.03 * sin(u * 61) * fear;
    roll(-0.95 * ease(u / 0.4)); P.splay = 0.24 * hide; P.y = -0.3 * hide + (0.03 * gasp - 0.03) * shut - 0.03 * up; P.rx = -0.15 * hide - 0.03 * slit; P.rz = (0.034 * sin(u * 44) + 0.016 * sin(u * 71)) * fear + 0.05 * hide * (1 - 0.6 * slit) - 0.035 * look; P.by = 0.09 * look; P.dy = 0; P.shake = 1.5 * fear;
    P.lean = 0.26 - 0.12 * up + 0.13 * sin(u * 47) * fear; P.nodd = -0.1 * hide + 0.05 * sin(u * 53) * fear; P.smoke = 0; P.pop = 0.07 * gasp * shut; for (let i = 0; i < 3; i++) cue('breath' + i, u > 0.62 + i * 0.3);
    F.mood = 'shock'; F.k = mix(1, 0.6, up); F.sad = slit > 0.1 || up > 0 ? 1 : 0; F.brow = 1; F.up = slit > 0.3 ? -1 : 0; F.look = look + (up > 0.8 ? 0.35 * sin((u - 3.4) * 5) : 0);
  }

  // Backwards! So that nobody has to walk through it. He has learned that.
  const LOOP = 2 * PI * R, FREQ = (2 * PI) / LOOP * 1; // one turn of the drum per loop
  const CURVE = 0.5, bend = (z, d) => { const q = (z - d) * FREQ; return CURVE * (sin(q) + 0.35 * sin(q * 2 + 1)); };
  function helps(u, t, F, calm) {
    const k = u / T_HELP, d = LOOP * k, see = beat(u, 2.0, 2.15, 2.75, 2.95), twitch = beat(u, 2.45, 2.55, 2.85, 3.0), ok = beat(u, 3.0, 3.2, 4.1, 4.5); P.free = 0; fling('armR', 9, ...ASIDE); P.offR = 1; P.kid = 1; fling('pinR', 9, ...PINS.R);
    const x = bend(2.5, d), slope = (bend(2.7, d) - bend(2.3, d)) / 0.4; P.x = x; P.drive = -d; P.dr = -d; P.ry = 0.6 * slope; P.x -= 4 * sin(P.ry); P.tilt = 0; P.turn = 0.09 * sin(d * FREQ) - 0.35 * slope * 0; P.wet = 0.35; P.dy = -0.09 - 0.05 * abs(sin(t * 7)); P.y = 0.03 * abs(sin(k * 16 * PI)); P.rx = 0.05 + 0.05 * see; P.rz = 0.09 * sin(k * 2 * PI) + 0.05 * see; P.cap = 0.1 + 0.16 * see; P.pop = 0.14 * max(0, sin(k * 16 * PI)) ** 4 + 0.35 * ok * beat(u, 3.05, 3.15, 3.2, 3.4); P.smoke = 0.3; P.shake = 0.8 * twitch * calm; P.lean = 0.1;
    Object.assign(P.way, { z0: 2.5, z1: 12, w: 1.42, k: 1, wave: CURVE, at: d, fade: 7.9, freq: FREQ, over: true });
    F.mood = see > 0.4 ? (twitch > 0.3 ? 'grit' : 'wink') : ok > 0.3 ? 'chuckle' : 'smug'; F.up = -0.9; F.look = 0.4 * sin(k * 2 * PI); F.brow = see > 0.4 ? -0.4 : 0.6; cue('hush', u > 3.1); cue('chuff' + floor(k * 8), sin(k * 16 * PI) > 0.8);
    // The little one: hops on behind the drum, slides down the whole ribbon with its arms up, once round for joy, off at the end, and runs back for more.
    const IN = 4.1, END = 9.0, SX = 3.5, sl = clamp01(k / 0.5), off = clamp01((k - 0.5) / 0.09), back = clamp01((k - 0.59) / 0.31), on = clamp01((k - 0.9) / 0.1), zs = mix(IN, END, sl * (0.45 + 0.55 * sl)), sway = 0.45 * sin(sl * 3 * PI) * (1 - sl);
    if (k < 0.5) { P.kidAt = [bend(zs, d) + sway, 0.05, zs, 0.5 * cos(sl * 3 * PI) * (1 - sl) + 2 * PI * ease((sl - 0.45) / 0.4), -0.16 * cos(sl * 3 * PI) * (1 - sl), -0.28 * ease(sl * 6) * (1 - ease((sl - 0.85) / 0.15))]; for (let i = 0; i < 10; i++) { const a = u / 0.3 + i / 10, n = floor(a), q = (a - n) * 0.3; if (u > 0.3) spill(q, P.kidAt[0] + (i % 2 ? 0.35 : -0.35), 0.12, zs - 0.3 - q * 2, (i % 2 ? 1 : -1) * (2 + 2 * rnd(i + n)), 4 + 3 * rnd(i + n * 3), -1, 0.07 + 0.05 * rnd(i), 0.2); } }
    else if (off < 1) P.kidAt = [mix(bend(END, d), SX, off), 0.05 + 1.1 * hop(off), END, PI * ease(off), 0, 0];
    else if (back < 1) P.kidAt = [SX + 0.35 * sin(back * PI), 0.32 * abs(sin(back * 6 * PI)), mix(END, IN, back), PI, 0.16 * sin(back * 6 * PI), 0.12];
    else P.kidAt = [mix(SX, bend(IN, d), on), 0.05 + 1.0 * hop(on), IN, PI + PI * ease(on), 0, 0];
    // He steers with his whole house, and leans out to look after it.
    const kx = clamp01(P.kidAt[0] / SX); P.by = 0.05 * sin(k * 2 * PI) + 0.24 * kx; P.rz += -0.13 * kx; F.look = mix(0.35 * sin(d * FREQ), 0.9, kx); if (kx > 0.5) F.mood = 'chuckle';
  }

  // Blocked chimney, shut cap, and still he will not let go of one drop.
  function die(u, t, F, calm) {
    const B = 0.95, k = clamp01(u / B), s = u - B; P.shake = (0.5 + 1.9 * k * k) * calm; P.swell = 0.34 * k * k + 0.03 * sin(t * 47) * k; P.wet = mix(-0.72, 1.3, ease(k * 1.2)); P.y = 0.12 * k * k; P.rx = -0.18 * snap(u, 0.05, 0) * (1 - k) - 0.06 * k; P.rz = 0.05 * sin(u * 31) * k * calm; P.cap = 0.1 + 0.2 * k * abs(sin(t * 33)); P.pop = 0.5 * k * abs(sin(t * 37)); P.side = k; P.smoke = 0; P.lean = 0.12 * sin(t * 29) * k; P.crack = ease(k * 1.3 - 0.15); P.splay = -0.05 * k; P.drip = k; F.glow = k; F.mood = k < 0.35 ? 'stun' : 'shock'; F.brow = 1; if (s <= 0) return;
    cue('burst'); P.crack = P.side = P.shake = P.swell = P.drip = P.pop = 0; P.y = P.rx = P.rz = P.lean = P.cap = 0; P.wet = 1.3; F.glow = 0; F.mood = 'ko'; P.dead = 1; P.offR = P.offL = 1; P.free = 1; const v = (x, z) => V(x, 0, z);
    fling('body', s, v(-0.9, 0.3), E(0, 0.35, PI), 13, [0.3, 0, 1], 1); fling('cap', s, v(-4.0, 1.4), E(PI, 0.5, 0), 22, [1, 0, 0], 1); fling('stack', s, v(2.6, 3.3), E(PI / 2, 0.9, 0), 24, [1, 0, 0.3], 2); fling('tray', s, v(3.6, -2.6), E(0, 0.5, 0), 15, [1, 0, 0], 1); fling('drum', s, v(-2.9, 4.6), E(0, -0.5, 0), 17, [1, 0, 0], 2);
    fling('wheelL', s, v(4.7, 0.9), E(0, 0, PI / 2), 17, [1, 0, 0], 2); fling('wheelR', s, v(-3.6, -2.2), E(0, 0, -PI / 2), 19, [1, 0, 0], 2); fling('armL', s, v(3.4, 4.6), E(0, 1.1, PI / 2), 19, [0, 1, 0], 1); fling('armR', s, v(-1.8, -5.2), E(0, 0.5, PI / 2), 18, [1, 0, 0], 1); fling('pinL', s, v(1.9, 6.0), E(0, 0.4, 0.14), 14, [0, 1, 0], 2); fling('pinR', s, v(-0.6, 4.4), E(0, 0.8, -0.14), 16, [0, 1, 0], 2);
    fling('cylL', s, v(1.9, -4.0), E(0, 0.9, 0), 21, [1, 0, 0], 1); fling('cylR', s, v(-1.2, -4.6), E(0, -0.6, 0), 17, [1, 0, 0], 2); fling('rodL', s, v(5.6, 2.9), E(0, 2.4, 0), 20, [0, 1, 0], 1); fling('rodR', s, v(0.1, 5.4), E(0, 1.2, 0), 16, [1, 0, 0], 2);
    splash(s, 1.8, 26, 0, 1.2, 15); P.way.splat = [0, 1.4, 2.6 * ease((s - 0.12) / 0.2), 1]; for (let i = 1; i < 4; i++) cue('rain' + i, s > 0.42 + 0.17 * i);
  }

  // ---- numbers into joints
  const e = new T.Euler(), q = Q(), q2 = Q(), qb = Q(), v = V(), w = V(), M = new T.Matrix4(), N = new T.Matrix4(), X = V(), Y = V(), Z = V(), pa = V(), qa = Q(), sa = V(), axis = V(), D = V(), ONE = V(1, 1, 1), hubs = [V(), V()], CAR = J.car.position.clone(), BODY = J.body.position.clone(), KID = J.kid, trayHome = J.tray.position.clone(), sB = SIDE.map(([, s]) => V(S[0] * s, S[1] - AXLE[1], S[2] - AXLE[2])), pB = SIDE.map(([, s]) => V(PEG[0] * s, PEG[1] - AXLE[1], PEG[2] - AXLE[2]));
  function inAll(j, out) { j.updateMatrix(); out.copy(j.matrix); for (let p = j.parent; p && p !== J.all; p = p.parent) { p.updateMatrix(); out.premultiply(p.matrix); } return out; }
  // Turns a thing drawn along +z to point along d, its x kept across him.
  const point = (quat, d) => { Z.copy(d).normalize(); X.set(1, 0, 0).addScaledVector(Z, -Z.x).normalize(); Y.crossVectors(Z, X); return quat.setFromRotationMatrix(M.makeBasis(X, Y, Z)); };
  function flung({ n, t, to, lie, up, spin, turns }) {
    const j = J[n]; inAll(j, M).decompose(pa, qa, sa); const h0 = REST[n].y - 0.3, [h, k] = thrown(t, max(0, h0), up); q.identity().slerp(lie, ease(k)); q2.setFromAxisAngle(axis.set(...spin).normalize(), turns * 2 * PI * (1 - min(1, k / 0.96)) * (turns ? 1 : 0)); q.premultiply(q2);
    v.set(mix(REST[n].x, to.x, k), 0, mix(REST[n].z, to.z, k)); v.y = h - lowOf(n, q); const stay = 1 - ease(t / 0.14); if (stay > 0) { v.lerp(pa, stay); q.slerp(qa, stay); v.y = max(v.y, -lowOf(n, q)); }
    N.compose(v, q, ONE); if (j.parent !== J.all) N.premultiply(inAll(j.parent, M).invert()); N.decompose(j.position, j.quaternion, w);
  }
  function apply() {
    const t = P.t, wob = P.shake * P.calm, body = J.body; clock.value = t; for (const n in HOME) { J[n].position.copy(HOME[n]); J[n].quaternion.identity(); }
    J.car.position.set(CAR.x + P.x, 0, CAR.z + P.z); J.car.rotation.set(0, P.ry, 0);
    // Wheels. When he teeters, the whole axle tips over the wheel that stays down.
    const tip = P.tip ?? 0, lifted = WHEELX * abs(sin(tip)); SIDE.forEach(([n, s], i) => { const j = J['wheel' + n], roll = (gone + P.drive - s * P.ry * WHEELX * P.steer) / RW + P['sl' + n], a = P.splay; j.rotation.set(roll, 0, -s * a + tip, 'ZXY'); const up = RW * cos(a) + 0.45 * abs(sin(a)); j.position.set(s * (WHEELX * cos(tip) + 0.42 * max(0, a)), (a > 0.001 ? up : RW) + lifted + s * WHEELX * sin(tip), 0); void i; });
    body.position.set(BODY.x, BODY.y + P.y + lifted + max(-0.12, G.y.x), BODY.z + P.bz); body.rotation.set(P.rx + G.rx.x + 0.011 * wob * sin(t * 97), P.by + 0.008 * wob * sin(t * 71), P.rz + G.rz.x + 0.012 * wob * sin(t * 83));
    qb.setFromEuler(body.rotation);
    // Tray and what slops in it.
    const slide = 2.62 * P.out; J.tray.position.set(trayHome.x, trayHome.y, trayHome.z + slide); me.slop.set(P.level, G.slop2.x, G.slop.x);
    // The drum, in the space of the car, and the two eyes of the fork that hold it.
    const drum = J.drum; D.set(0, R + max(P.dy, -0.42), FRONT + P.dz); if (P.hold > 0) { v.set(0, S[1] - AXLE[1] + sin(P.ha + 0.4 * G.hang.x) * P.hl, S[2] - AXLE[2] + cos(P.ha) * P.hl).applyQuaternion(qb).add(body.position); D.lerp(v, P.hold); } D.y = max(D.y, 0.86 + 1.5 * abs(sin(P.tilt)));
    const capNow = max(-0.11, min(1.03, P.cap + G.cap.x * 0.5)), tilt = P.tilt, turn = P.turn; axis.set(cos(tilt) * cos(turn), sin(tilt), -cos(tilt) * sin(turn)); q2.copy(qb).invert(); let shift = V();
    SIDE.forEach(([n, s], i) => {
      const arm = J['arm' + n], S0 = sB[i]; let len;
      if (P.free > 0 && P.free < 1.01) v.set(0, 0, 0);
      w.copy(D).addScaledVector(axis, s * S[0]); hubs[i].copy(w); w.sub(body.position).applyQuaternion(q2).sub(S0); // from shoulder to eye, in his own space
      if (P.free) { const a = P['a' + n] + G[i ? 'hang2' : 'hang'].x; v.set(P['i' + n] * P['l' + n], sin(a) * P['l' + n], cos(a) * P['l' + n]); w.lerp(v, P.free); }
      if (n === 'L' && P.grip > 0) { const th = STUD.a - capNow * SHUT, k = P.grip; v.set(0.11, CAP[1] + sin(th) * STUD.r - S[1], CAP[2] + cos(th) * STUD.r - S[2]); w.lerp(v, k); w.x += 0.6 * sin(PI * k); }
      len = w.length(); const L = max(2.12, min(ARM + STROKE, len)); if (len !== L) { v.copy(w).multiplyScalar(L / len - 1).applyQuaternion(qb); if (!P.free) shift.addScaledVector(v, 0.5); w.multiplyScalar(L / len); }
      point(arm.quaternion, w); arm.position.copy(S0); J['ram' + n].position.set(0, 0, L - ARM);
      // The empty fork may not go through the floor.
      if (P.free) { v.copy(w).applyQuaternion(qb).add(v0.copy(S0).applyQuaternion(qb)).add(body.position); if (v.y < 0.46) { const drop = v0.copy(S0).applyQuaternion(qb).add(body.position).y - 0.46, l = L, h = sqrt(max(0.01, l * l - drop * drop)); w.set(w.x, 0, 0); v.set(0, -drop, h).applyQuaternion(q2); v.x += w.x * 0.5; point(arm.quaternion, v); } }
      const cyl = J['cyl' + n], rod = J['rod' + n], peg = pB[i]; v.set(0, sin(LEAN) * LEVER, cos(LEAN) * LEVER).applyQuaternion(arm.quaternion).add(S0); const off = P['off' + n] ?? 0; if (off) { const a = -0.4 + 0.12 * max(0, G.droop.x); v.lerp(v0.set(peg.x, peg.y + sin(a) * 2.2, peg.z + cos(a) * 2.2), off); } w.copy(v).sub(peg); point(cyl.quaternion, w); cyl.position.copy(peg); rod.quaternion.copy(cyl.quaternion); rod.position.copy(v); J['pin' + n].position.copy(HOME['pin' + n]); J['pin' + n].quaternion.identity();
    });
    D.add(shift); drum.position.copy(D); point(drum.quaternion, v.set(0, 0, 1)); drum.rotation.set(0, turn, tilt, 'YZX'); let floorAt = D.y + P.y * 0, spin = (gone + P.dr) / R;
    if (P.dip > 0.01) floorAt = mix(9, D.y - (body.position.y + trayHome.y + 0.12), P.dip);
    if (P.lost) { const { k, dist } = P.lost, a = LOST.yaw * ease(k * 2.5); drum.position.set(k * LOST.x, R - 0.03, HUB[2] + 0.0 + k * (LOST.z - HUB[2])); drum.rotation.set(0, a, 0, 'YZX'); J.car.updateMatrix(); drum.updateMatrix(); N.copy(J.car.matrix).invert().multiply(drum.matrix).decompose(drum.position, drum.quaternion, w); spin = (gone + dist) / R; floorAt = R - 0.03; }
    // Cap, chimney.
    const cap = capNow; J.cap.rotation.x = cap * SHUT; J.cap.position.copy(HOME.cap); J.cap.rotation.y = J.cap.rotation.z = 0; J.stack.position.copy(HOME.stack); J.stack.position.y += max(0, P.pop) * 0.55; J.stack.rotation.set((P.nodd ?? 0) + G.nod.x, 0, -P.lean + G.lean.x);
    P.fl.sort((a, b) => (a.n < 'pin' ? 0 : 1) - (b.n < 'pin' ? 0 : 1)); for (const f of P.fl) flung(f); // arms before the pins that hang on them
    if (P.dead) { inAll(drum, M).decompose(pa, qa, sa); floorAt = pa.y < R + 0.1 ? pa.y : 9; }
    J.discs.rotation.x = spin; me.drum.set({ spin, floor: floorAt, swell: P.swell, twist: P.twist, wet: P.wet, t, shiver: P.shiver, slope: P.lost || P.dead ? 0 : sin(tilt) });
    // Paint on the floor.
    const W = P.way, u = me.way.u; if (W.trail) { W.z1 = 2.5 + P.dz; W.z0 = W.z1 - trail; W.fade = 6.6; } else if (fadeTrail > 0 && !W.k && !W.dab && !W.splat && St.phase === 'idle') { W.z1 = 2.5; W.z0 = 2.5 - trail; W.k = 1; W.dry = 1 - fadeTrail; W.fade = 6.6; }
    me.way.mesh.visible = !!(W.k || W.dab || W.splat); u.uRect.value.set(W.k ? W.z0 : 90, W.k ? W.z1 : 90, W.w, W.k); u.uWave.value.set(W.wave, W.at, W.fade, W.freq); W.flaw ? u.uFlaw.value.set(...W.flaw, W.wide) : u.uFlaw.value.set(0, 0, 0, 0); u.uSplat.value.set(...(W.splat ?? [0, 0, 0, 0])); u.uDab.value.set(...(W.dab ?? [0, 0, 0, 0])); u.uDry.value = W.dry; me.way.tracks(W.tr);
    // Drops: what was thrown, and what falls off a wet drum.
    const B = me.wet; B.clear(); for (const d of P.sp) B.put(...d); if (P.drip > 0.01 && !P.lost && !P.dead) { inAll(drum, M); for (let i = 0; i < 9; i++) { const T0 = 0.5 + 0.2 * rnd(i), a = t / T0 + rnd(i + 30), n = floor(a), k = a - n; v.set((rnd(i + n * 3) * 2 - 1) * 1.35, 0, (rnd(i + n * 5) - 0.5) * 0.5).applyMatrix4(M); const y0 = v.y - R - P.swell * R, y = k < 0.35 ? y0 + 0.05 : y0 - 23 * ((k - 0.35) * T0) ** 2 * 1.6; if (y > 0.02) B.put(v.x, y, v.z, 0.1 * P.drip * min(1, k * 4), k < 0.35 ? 1 + k : 1.5); } } B.done();
    KID.visible = !!P.kid; if (P.kid) { const [x, y, z, a, b, c] = P.kidAt; KID.position.set(x, y + 0.02 + 0.5 * abs(sin(b)) + 0.45 * abs(sin(c)), z); KID.rotation.set(c, a, b, 'YXZ'); }
    const cr = me.cracks; cr.visible = P.crack > 0.02; if (cr.visible) { const k = P.crack * (0.8 + 0.3 * sin(t * 51)); cr.material.color.setRGB(0.7 * k, 2.0 * k, 0.1 * k); }
    Object.assign(live, { smoke: P.smoke, side: P.side, dizzy: P.dizzy, whirl: P.whirl });
    const F = P.F, face = me.face; face.express(F.mood, F.k ?? 1); face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up))); face.brow = F.brow; face.glow = F.glow; face.flash = clamp01(St.flash ?? 0); face.reduce = !!St.reduce;
    const flash = me.paint?.shared?.uFlash; if (flash) flash.value = clamp01(St.flash ?? 0) * (St.reduce ? 0.02 : 0.1);
  }

  const SOLID = new Set(['t', 'calm', 'free', 'offR', 'offL', 'dead', 'kid', 'dip']), near = (a, b, step) => a - Math.round((a - b) / step) * step;
  function pose(s) {
    St = s; const { time: t = 0, phase: k = 'idle' } = s, id = k + (s.extra?.act ?? ''), old = P; aim(s);
    // What was cut short fades into what comes next; wheels and drum take the short way round.
    if (id !== wasK || t < wasT) { from = t >= wasT && t - wasT < 0.12 && !old.fl.length && !P.fl.length ? old : null; if (from) { from.drive = near(from.drive, P.drive, (2 * PI * RW) / 5); from.dr = near(from.dr, P.dr, (2 * PI * R) / 5); from.slL = from.slR = 0; from.ry = near(from.ry, P.ry, 2 * PI); } start = t; heard = {}; }
    wasK = id; wasT = t; const left = from ? 1 - ease((t - start) / 0.12) : 0;
    if (left > 0) for (const n in from) if (typeof P[n] === 'number' && typeof from[n] === 'number' && !SOLID.has(n)) P[n] = mix(P[n], from[n], left);
    apply();
  }

  // ---- what is heard and seen the moment something happens
  const emit = (n, o) => me.fx?.emit(n, o), at = (n, x, y, z, o = {}) => ({ on: J[n], x, y, z, ...o }), here = (x, z) => { const c = cos(P.ry), s = sin(P.ry); return { x: P.x + x * c + z * s, z: P.z - 1.5 - x * s + z * c }; };
  const dust = (x, z, n = 5, r = 0.2, speed = 1.5) => emit('puff', { on: me.root, ...here(x, z), y: 0.05, n, r, speed }), toot = (n = 2, r = 0.18, speed = 2.4) => emit('puff', at('stack', 0, 3.0, 0, { kind: 'steam', n, r, speed, dir: [0, 1, 0] }));
  const DO = {
    dip: () => { G.slop.v += 5; G.slop2.v += 3; }, drawer: () => { G.rx.v -= 0.5; G.slop.v -= 4; }, dab: () => 0, back: () => { dust(-2, 0.6, 3); dust(2, 0.6, 3); }, rear: () => { toot(5, 0.26, 4); dust(-2, 0.4, 5, 0.24); dust(2, 0.4, 5, 0.24); },
    slam: () => { emit('slam', { on: me.root, x: 0, y: 0.02, z: P.z + 2.9, r: 1.7, cracks: true, star: false }); emit('puff', { on: me.root, x: 0, y: 0.06, z: P.z + 3, n: 9, r: 0.28, speed: 2.6 }); G.cap.v += 6; G.lean.v += 3; G.nod.v += 5; G.slop.v += 6; },
    seat: () => { emit('slam', { on: me.root, x: 0, y: 0.04, z: P.z, r: 1.5, cracks: false, star: false }); G.lean.v += 5; G.nod.v -= 3; }, sigh: () => toot(4, 0.24, 1.2), clap: () => { G.rx.v += 0.6; }, plop: () => { G.lean.v += 4; G.y.v -= 1.5; },
    knock1: () => { G.lean.v += 2; emit('clink', at('stack', -0.4, 0.4, 0.2, { dir: [-1, 0.4, 0.4], r: 0.35 })); toot(1, 0.14); }, knock2: () => { emit('clink', at('stack', 0.4, 0.4, 0.2, { dir: [1, 0.4, 0.4], r: 0.35 })); toot(1, 0.14); }, knock3: () => toot(1, 0.1, 1), tink: () => { G.lean.v += 2; emit('sparks', at('stack', 0.3, 0.2, 0.3, { dir: [0.4, 1, 0.4], n: 4, speed: 2 })); },
    whip: () => { G.cap.v += 3; G.rz.v += 0.8; }, chin: () => { emit('clink', at('body', 0, 1.2, 3.1, { dir: [0, 0.4, 1], r: 0.55 })); G.nod.v -= 5; toot(4, 0.24, 4); }, pins: () => { for (const s of [1, -1]) { emit('clink', { on: me.root, x: 2.3 * s, y: 1.15, z: 2.5, dir: [s, 0.2, 0.3], r: 0.6 }); emit('sparks', { on: me.root, x: 2.2 * s, y: 1.15, z: 2.5, dir: [s, 0.6, 0], n: 12, speed: 5 }); } G.hang.v += 3; G.hang2.v += 2; G.lean.v += 3; },
    stop: () => { dust(-2, 1.0, 4); dust(2, 1.0, 4); G.nod.v += 4; }, clank: () => { for (const s of [1, -1]) emit('sparks', { on: me.root, x: 1.93 * s, y: 0.06, z: P.z + 2.6, dir: [0, 1, 0.5], n: 12, speed: 4 }); emit('slam', { on: me.root, x: 0, y: 0.02, z: P.z + 2.6, r: 0.9, cracks: false, star: false }); G.droop.v += 4; G.cap.v += 4; }, hush: () => toot(3, 0.2, 1.4),
    burst: () => { emit('blast', at('body', 0, 1.6, 1.6, { r: 1.6, colors: ['red', 'blue', 'yellow', 'brass'] })); emit('puff', at('body', 0, 1.6, 1.6, { kind: 'steam', n: 12, r: 0.5, speed: 4 })); emit('chips', at('body', 0, 1.6, 1.6, { n: 16, speed: 6, colors: ['red', 'blue', 'yellow'] })); },
  };
  function hear(n) {
    if (DO[n]) return DO[n](); const k = n.replace(/-?\d+$|[LR]$/, ''), i = +(n.match(/\d+$/)?.[0] ?? 0);
    if (k === 'chuff') toot(1, 0.13, 1.6); else if (k === 'toot' || k === 'ha') { toot(k === 'ha' ? 3 : 4, 0.2, 3.4); G.lean.v += (i % 2 ? 1 : -1) * 0.8; } else if (k === 'breath') toot(1, 0.12, 1.2); else if (k === 'rev') { toot(2, 0.2, 4); G.cap.v += 1; } else if (k === 'go') { for (const s of [2, -2]) dust(s, -0.6, 1, 0.2, 1); } else if (k === 'skid') { for (const s of [2, -2]) dust(s, 0.5, 2, 0.18); } else if (k === 'slap') { emit('puff', { on: me.root, ...here(0, 4), y: 0.05, n: 4, r: 0.17, speed: 1.5 }); G.nod.v += 1; } else if (k === 'slurp') { G.slop.v += i % 2 ? 2.5 : -2; } else if (k === 'snip') { emit('sparks', at(i % 2 ? 'ramL' : 'ramR', 0, 0.3, ARM, { dir: [0, 1, 0], n: 4, speed: 2.5 })); }
    else if (k === 'clang') emit('sparks', { on: me.root, x: -1.4, y: 0.06, z: 3.4, n: 8 - 2 * i, speed: 2.4 }); else if (k === 'rain') emit('puff', { on: me.root, x: [0, 3, -3, 1][i], y: 0.05, z: [0, 1, 0, 4][i], n: 5, r: 0.2, speed: 1.2 }); else if (k === 'squeeze') { G.rz.v += 0.5; toot(2, 0.16); } else if (k === 'tip') dust(n.endsWith('L') ? 2 : -2, 0, 3, 0.16);
  }

  // The kit has no mouth turned down: the same mouth, upside down (from pounder/acting.js).
  const MOUTH = 68, mine = [], raw = []; let frown = 0; function mouth(dt) {
    const u = me.face?.uniforms, L = u?.uP?.value, want = P.F.sad ?? 0; if (!L) return; frown += (want - frown) * (1 - exp(-dt * 30)); if (abs(want - frown) < 0.01) frown = want; const n = u.uL.value[2].y, B = u.uB.value[2]; let lo = 1e9, hi = -1e9;
    if (mine.n !== n || mine.some((y, i) => y !== L[MOUTH + i].y)) { raw.length = 0; for (let i = 0; i < n; i++) raw.push(L[MOUTH + i].y); } for (const y of raw) { lo = min(lo, y); hi = max(hi, y); }
    mine.length = 0; mine.n = n; raw.forEach((y, i) => mine.push((L[MOUTH + i].y = mix(y, lo + hi - y, frown)))); if (frown) { B.y = lo; B.w = hi; }
  }
  // ---- time passes
  const top = V(), was = V(), vel = V(), acc = V(), turned = Q(), root = V(), rootWas = V(); let seen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1); const size = me.root.scale.x || 1; J.body.updateWorldMatrix(true, false); top.set(0, 1.6, 0).applyMatrix4(J.body.matrixWorld).divideScalar(size); J.body.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0); if (seen && top.distanceTo(was) < 40 * dt + 0.3) { acc.copy(top).sub(was).divideScalar(dt); v.copy(acc); acc.sub(vel).divideScalar(max(dt, 1 / 60)).clampLength(0, 200); if (seen < 2) acc.set(0, 0, 0); vel.copy(v); seen = 2; } else { vel.set(0, 0, 0); seen = 1; } was.copy(top); acc.applyQuaternion(turned);
      root.copy(me.root.position).divideScalar(size); const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt; speed = go > 0.4 && go < 16 ? mix(speed ?? go, go, 0.35) : null; rootWas.copy(root);
      // The road under his wheels: his real speed, or his own pace when he drives on the spot.
      const mv = St.phase === 'idle' ? clamp01(St.move ?? 0) : 0, sp = mv > 0.01 ? speed ?? mv * WALK : 0; gone += sp * dt; if (sp > 0) { if (fadeTrail < 1 && trail && !(fadeTrail > 0)) trail = 0; trail = min(9.2, trail + sp * dt); fadeTrail = 1; } else { fadeTrail = max(0, fadeTrail - dt * 1.6); if (!fadeTrail) trail = 0; }
      const a = P.fl.length > 4 ? acc.set(0, 0, 0) : acc.multiplyScalar(P.calm);
      run(G.rx, dt, P.rx, -a.z * 0.02); run(G.rz, dt, P.rz, a.x * 0.02); run(G.y, dt, P.y, -a.y * 0.03); run(G.lean, dt, 0, a.x * 0.12); run(G.nod, dt, 0, -a.z * 0.12); run(G.cap, dt, P.cap, -a.y * 0.12 + a.z * 0.05); run(G.slop, dt, 0, a.z * 0.12); run(G.slop2, dt, 0, a.x * 0.12); run(G.hang, dt, P.free ? P.aL : 0, -a.y * 0.05); run(G.hang2, dt, P.free ? P.aR : 0, -a.y * 0.05); run(G.droop, dt, P.offR ?? 0, -a.y * 0.2);
      const b = floor(((St.time ?? 0) + 0.7) / 3.3); if (b !== winks) { winks = b; if (St.phase === 'idle') me.face?.blink?.(); }
      for (const n in P.on) if (!heard[n]) hear(n); for (const n in heard) if (!P.on[n]) delete heard[n]; for (const n in P.on) heard[n] = true;
      apply();
    }
    me.face?.tick?.(dt); mouth(dt);
  }
  pose(St); void STACK; void TRAY;
  // `punch(dir, power)`: a blow knocks at everything loose, whatever he is doing. `dir` in his own space.
  return { pose, tick, punch([x, , z], power = 1) { G.rx.v += 1.6 * z * power; G.rz.v -= 1.6 * x * power; G.lean.v += 4 * x * power; G.nod.v -= 4 * power; G.cap.v += 4 * power; G.slop.v += 3 * power; } };
}
