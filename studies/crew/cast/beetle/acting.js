// How the beetle moves. He believes he is a grand champion: every fight starts with a bow and the full ceremony.
// `aim()` turns a state into plain numbers (P), `apply()` turns numbers and springs into joints, `tick()` runs springs, cues and lightning.
// A body frame for feet: with a0..a3 = 1 a foot hangs on him instead of standing on the floor. What broke off is thrown by `toss`, exact at any time.
import * as T from 'three';
import { ease, clamp01, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { BODY, AXLE, PIN, LUG, CYL, HIP, L1, L2, ANKLE, STANCE, LEGS, SIDE, CASE, CARRY, GRIP } from './model.js';
const { exp, floor, sqrt, hypot, round } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k, U = 1 / SCALE, NONE = Object.freeze({});
const TOUCH = -0.195, WALK = 1.2 * U, PACE = 1.45, STAND = 0.6, G = 34; // horns closed until the tips meet; walking speed; steps a second; how long a foot stands; gravity of toys
export const CARD = { name: 'Bonzo', line: 'A grand champion of the ring who bows first, charges second and thinks last.', weapon: 'Lightning climbs his horns; then he charges and flips you over his back.', tool: 'Punch the brass hinge pins of the horns while he bows or lies on his back: first one falls, then the other.', helps: 'His horns carry beams and little passengers, very carefully.', size: [2.1, 3.7, 11] };
const act = (what, time) => ['act', time, { extra: { act: what } }];
const T_WIND = 4.35, T_STRIKE = 1.4, T_OVER = 4.2, T_ZAP = 1.7, T_FID = 8.4, T_DIS = 6.2, T_SUR = 4.8, T_HELP = 4, T_DIE = 2;
export const REEL = {
  'Sumo!': [['notice', 0.45], ['wind', T_WIND], ['strike', T_STRIKE], ['recover', T_OVER]],
  'Spark clap!': [['notice', 0.45], ['wind', T_ZAP, { mode: 'zap' }], ['strike', 0.55, { mode: 'zap' }], ['recover', 1.9, { mode: 'zap' }]],
  'Walk': [['idle', 2.4, { move: 1 }]], 'Fidget': [['idle', T_FID, { calm: true }]],
  'Laugh': [['laugh', 1.7]], 'Gasp': [['gasp', 0.6]], 'Panic': [['panic', 1.3]], 'Punched': [['ouch', 0.34, { hit: 1 }]], 'Dizzy': [['stun', 1.9, { hit: 1 }]],
  'Disarmed': [act('disarmed', T_DIS)], 'Surrender': [act('surrender', T_SUR)], 'Helps': [act('helps', T_HELP), act('helps', T_HELP)], 'Knocked out': [['die', T_DIE]],
};
export const SOLES = LEGS.map(([n]) => 'foot' + n);
const spring = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
function run(s, dt, want, push = 0) {
  if (s.was !== null) s.x -= (want - s.was) * s.lag; s.was = want;
  for (let left = dt; left > 1e-6; left -= 1 / 240) { const h = min(left, 1 / 240); s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h; s.x += s.v * h; }
  if (abs(s.x) > s.limit) { s.x = max(-s.limit, min(s.limit, s.x)); s.v *= 0.4; }
}
const rnd = (n) => { const v = sin(n * 127.1 + 11.3) * 43758.5453; return v - floor(v); }, Q = (x, y, z, o = 'YXZ') => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, o));
const down = (t, a, b) => ease((t - a) / (b - a)), fall = (t, a, b) => clamp01((t - a) / (b - a)) ** 2, ring = (t, a, w, d) => (t > a ? exp(-(t - a) * d) * sin((t - a) * w) : 0); // ring: a struck spring from the moment a

export function makeActing(me) {
  const J = me.joints, live = (me.live = { dizzy: 0, arc: 0 }), F0 = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 };
  const fresh = () => { const p = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, over: 0, hx: 0, hrx: 0, hry: 0, hrz: 0, hood: 0, k: 0.1, qL: 0.02, qR: 0.02, cL: 0, cR: 0, fan: 0, arc: 0, lev: 0, mad: 0, lone: 0, shake: 0, heat: 0, fork: 0, tip: 0, slide: 0, rise: 0, palL: 0, palR: 0, palLean: 0, palTurn: 0, palHop: 0, touch: 0 }; for (let i = 0; i < 4; i++) Object.assign(p, { ['x' + i]: 0, ['y' + i]: 0, ['z' + i]: 0, ['p' + i]: 0, ['w' + i]: 0, ['a' + i]: 0 }); return p; };
  let P = fresh(), from = null, start = -9, wasK = '', wasT = -9, S = { time: 0, phase: 'idle', p: 0 }, speed = null, fanAt = 0, winks = 0;
  const X = { rx: spring(13, 0.22, 0.25, 0.25), rz: spring(12, 0.2, 0.25, 0.25), y: spring(19, 0.26, 0.15, 0.2), hL: spring(23, 0.13, 0.45, 0.4), hR: spring(21, 0.13, 0.45, 0.4), k: spring(17, 0.2, 0.3, 0.4), hood: spring(30, 0.13, 0.5, 0.6), cL: spring(34, 0.13, 0.45, 0.5), cR: spring(31, 0.13, 0.45, 0.5), nod: spring(18, 0.18, 0.3, 0.3), tilt: spring(16, 0.18, 0.2, 0.3) };
  const foot = (i, x, y, z, p = 0, w = 0) => { P['x' + i] = x * LEGS[i][1]; P['y' + i] = y; P['z' + i] = z; P['p' + i] = p; P['w' + i] = w * LEGS[i][1]; }; // x: outwards
  // A small step from the old place to a new one, k 0..1: it is in the air while it moves.
  const step = (i, k, x, z, w = 0) => foot(i, x * k, 0.45 * hop(clamp01(k)), z * k, 0, w * k);
  // A foot that hangs on him: x, y, z from its place under him, in his own frame. k = how much.
  const hang = (i, k, x, y, z, p = 0) => { if (k <= 0) return; const s = LEGS[i][1]; P['a' + i] = k; P['x' + i] = mix(P['x' + i], x * s, k); P['y' + i] = mix(P['y' + i], y, k); P['z' + i] = mix(P['z' + i], z, k); P['p' + i] = mix(P['p' + i], p, k); };
  const paddle = (k, t, pace, big = 1) => { for (let i = 0; i < 4; i++) { const a = t * pace + [0, 2.2, 3.4, 5][i]; hang(i, k, -0.35 + 0.3 * cos(a * 0.5) * big, 0.5 + 0.38 * sin(a) * big, 0.55 * cos(a) * big, 0.5 * sin(a + 1) * big); } };
  // Steps over the floor: [which feet, from, to, where]. A foot stands dead still between its steps.
  const PAIR = [0, 1, 1, 0], travel = (t, z0, list, lift = 0.55) => { for (let i = 0; i < 4; i++) { let z = z0, y = 0, pitch = 0; for (const [pair, a, b, to] of list) { if (pair !== PAIR[i] || t <= a) continue; const k = clamp01((t - a) / (b - a)); y = k < 1 ? lift * hop(k) : 0; pitch = k < 1 ? 0.3 * sin(2 * PI * k) : 0; z = mix(z, to, ease(k)); } foot(i, 0, y, z, pitch); } };
  // All feet turned round him by `ang`, each as far as its own k says; between 0 and 1 it is in the air.
  const plant = (i, ang, k, lift = 0.45) => { const x = STANCE[0] * LEGS[i][1], z = STANCE[1][i < 2 ? 0 : 1] - BODY[2], a = ang * k, c = cos(a), s = sin(a), n = (k * 2) % 1; P['x' + i] = x * c + z * s - x; P['z' + i] = -x * s + z * c - z; P['y' + i] = lift * hop(n) ** 0.5; P['w' + i] = a; };
  const horns = (q) => { P.qL = P.qR = q; }, cases = (c) => { P.cL = P.cR = c; };

  // He waddles like a wrestler: two feet at a time, crosswise, his whole weight over the pair that stands.
  function walk(t, m, v = null, pace = PACE, lift = 0.7) {
    if (m < 0.01) return; v ??= speed ?? m * WALK; const a = min(1.0, (v * STAND) / pace / 2), up = min(1, m * 1.4);
    for (let i = 0; i < 4; i++) { const u = (((t * pace + (i === 0 || i === 3 ? 0 : 0.5)) % 1) + 1) % 1; if (u < STAND) foot(i, 0, 0, a * (1 - (2 * u) / STAND)); else { const s = (u - STAND) / (1 - STAND); foot(i, 0.18 * sin(PI * s) * up, lift * up * sin(PI * s), -a * cos(PI * s), 0.35 * up * sin(2 * PI * s)); } }
    const q = (t * pace - STAND / 2) * 2 * PI; P.rz += 0.125 * up * cos(q - 0.3); P.x += -0.16 * up * cos(q); P.ry += 0.07 * up * sin(q); P.y += 0.09 * up * abs(cos(q)) - 0.04; P.rx += 0.03 * up * cos(2 * q); P.hrz -= 0.06 * up * cos(q - 0.6); P.qL += 0.05 * up * sin(q - 1); P.qR -= 0.05 * up * sin(q - 1); P.k += 0.05 * cos(2 * q - 1) * up;
  }

  function aim({ time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, mode = '', reduce = false, extra = NONE }) {
    P = fresh(); extra = extra ?? NONE; const F = { ...F0 }, calm = reduce ? 0.35 : 1; P.loose = null; P.F = F; P.t = t; P.calm = calm; P.gone = 0; P.clip = k; P.ct = 0;
    // Resting: he breathes with his shoulders, the horns drift, a small spark now and then jumps from tooth to tooth.
    const br = sin(2.1 * t); P.y = -0.03 + 0.05 * br * calm; P.k = 0.1 + 0.025 * sin(2.1 * t - 0.7) * calm; P.qL = 0.02 + 0.03 * br * calm; P.qR = 0.02 + 0.03 * sin(2.1 * t - 0.3) * calm; P.hrx = 0.02 * sin(2.1 * t - 1); P.hood = 0.02 + 0.02 * br; P.rz = 0.012 * sin(1.3 * t) * calm;
    if (k === 'idle' && (t * 0.37) % 1 < 0.06) { P.arc = 0.5; P.lev = 1; }
    walk(t, m);
    const sec = (len) => (P.ct = p * len);
    if (k === 'notice') notice(p, F);
    else if (k === 'wind') { if (mode === 'zap') { P.clip = 'zap'; ladder(sec(T_ZAP), F, calm); } else { P.clip = 'sumo'; ceremony(sec(T_WIND), t, F, calm); } }
    else if (k === 'strike') { if (mode === 'zap') { P.clip = 'clap'; clap(sec(0.55), F, calm); } else { P.clip = 'charge'; charge(sec(T_STRIKE), t, F, calm); } }
    else if (k === 'recover') { if (mode === 'zap') { P.clip = 'fried'; fried(sec(1.9), t, F, calm); } else { P.clip = 'over'; over(sec(T_OVER), t, F, calm); } }
    else if (k === 'laugh') laugh(sec(1.7), t, F, calm);
    else if (k === 'gasp') gasp(p, t, F); else if (k === 'panic') panic(sec(1.3), t, F, calm); else if (k === 'ouch') ouch(p, F); else if (k === 'stun') stun(sec(1.9), t, F, calm);
    else if (k === 'die') die(sec(T_DIE), t, F, calm);
    else if (k === 'act') { const a = extra.act; P.clip = a; if (a === 'disarmed') disarmed(sec(T_DIS), t, F, calm); else if (a === 'surrender') surrender(sec(T_SUR), t, F, calm); else if (a === 'helps') helps(p, t, F, calm); }
    else if (k === 'idle' && extra.calm && m < 0.01) { P.clip = 'fidget'; fidget(p > 0 ? sec(T_FID) : (P.ct = Math.max(0, (t % 12) - 3)), t, F, calm); }
    else if (k === 'sleep') { P.y = -0.95 + 0.05 * br; P.hood = 0.75; P.k = 1.0; P.hrx = 0.12; F.mood = 'sleepy'; P.cL = P.cR = 0.05 + 0.04 * br; }
    if ((k === 'idle' || k === 'recover') && flash > 0) { P.rx -= 0.14 * clamp01(flash); P.hood += 0.2 * clamp01(flash); if (flash > 0.42) F.mood = 'stun'; }
  }

  function notice(p, F) { const u = beat(p, 0, 0.25, 0.6, 1); P.y += 0.35 * u; P.rx -= 0.12 * u; P.k -= 0.12 * u; horns(0.02 + 0.3 * u); P.hood -= 0.22 * u; F.mood = p > 0.15 ? 'smug' : 'idle'; P.arc = 0.8 * u; P.lev = 4; }

  // Ceremony: a bow so polite that the horns touch the floor; left stamp, right stamp; a pinch of dust; then the lightning climbs.
  function ceremony(t, now, F, calm) {
    const bow = beat(t, 0, 0.32, 0.72, 0.98);
    P.rx += 0.3 * bow; P.y -= 0.35 * bow; P.z -= 0.25 * bow; P.k = mix(P.k, 2.3, bow); P.touch = bow; horns(mix(0.02, 0.1, bow)); P.hrx += 0.14 * bow; P.hood += 0.12 * bow; F.mood = bow > 0.5 ? 'blink' : t < 0.4 ? 'smug' : 'grit';
    // Shiko: lean over three feet, throw the fourth to the sky, hold it, and down like a hammer.
    for (const [i, a, sd] of [[0, 1.0, 1], [1, 1.78, -1]]) {
      const lean = down(t, a, a + 0.22) * (1 - fall(t, a + 0.56, a + 0.68)), up = down(t, a + 0.08, a + 0.34) * (1 - fall(t, a + 0.56, a + 0.66)), l = t - a - 0.66, sh = 0.03 * sin(now * 26) * up * calm; if (t < a) continue;
      P.rz += sd * (0.5 * lean + sh); P.x -= sd * 0.95 * lean; P.y += 0.3 * lean; foot(i, 0.45 * up, 4.1 * up, 0.5 * up, -0.5 * up); P['w' + i] = 0; P.hrz -= sd * 0.3 * lean; P.k -= 0.16 * lean; P[sd > 0 ? 'qL' : 'qR'] += 0.16 * lean; P[sd > 0 ? 'qR' : 'qL'] += 0.3 * lean; P.ry += sd * 0.1 * lean;
      if (l > 0) { const r = exp(-l * 9); P.y -= 0.42 * r * cos(l * 22); P.hood += 0.18 * r * abs(sin(l * 24)); cases(0.14 * r * abs(sin(l * 26))); P.arc = max(P.arc, r); P.lev = 1; }
      if (lean > 0.3) { F.mood = up > 0.6 ? 'grit' : 'angry'; F.look = -sd * 0.6; F.up = -0.3; } if (l > 0 && l < 0.3) F.mood = 'bellow';
    }
    // A pinch of dust, thrown high with the horns: he watches it fall.
    const dip = beat(t, 2.42, 2.62, 2.66, 2.78), fling = beat(t, 2.7, 2.8, 2.95, 3.1); P.k = mix(P.k, 2.1, dip); P.touch = max(P.touch, dip); P.rx += 0.2 * dip - 0.24 * fling; P.k -= 0.5 * fling; horns(P.qL + 0.25 * fling); P.hrx -= 0.12 * fling; if (fling > 0.3) { F.mood = 'smug'; F.up = 0.9; } if (dip > 0.3) F.mood = 'grit';
    // He backs up to the rope with small quick steps. Then down into the crouch, and the lightning climbs along the working edges to the tips.
    if (t > 2.98) travel(t, 0, [[0, 3.0, 3.17, -1.4], [1, 3.13, 3.31, -2.7], [0, 3.27, 3.45, START], [1, 3.41, 3.58, START]], 0.6);
    const bk = ease((t - 3.0) / 0.58), c = down(t, 3.52, 3.75), u = clamp01((t - 3.62) / 0.6); if (t > 2.98) { P.z += START * bk; P.rx -= 0.1 * beat(t, 3.0, 3.1, 3.4, 3.58); P.rz += 0.07 * sin((t - 3.0) * 23) * beat(t, 3.0, 3.08, 3.5, 3.6) * calm; if (t < 3.55) { F.mood = 'smug'; F.look = 0.5; } }
    if (c > 0) { P.y -= 0.6 * c; P.z -= 0.55 * c; P.rx += 0.08 * c; P.k = mix(P.k, 0.6, c); horns(mix(P.qL, 0.42, c)); P.arc = c; P.lev = min(4, floor(u * 5)); P.shake = 0.5 * u * u + 0.1; F.mood = 'rage'; F.glow = u; F.brow = -1; F.look = 0; P.heat = 0.3 * u; P.hx += 0.15 * c; }
  }

  // Short fast steps, horns low. Then the greatest throw anyone has ever seen, and nobody to stop it.
  const START = -3.2; // where he starts his run
  function charge(t, now, F, calm) {
    const lean = beat(t, 0, 0.14, 0.17, 0.3), run = clamp01((t - 0.17) / 0.5), far = run ** 1.6, low = down(t, 0.1, 0.24) * (1 - down(t, 0.78, 0.86)), stop = t > 0.67 ? exp(-(t - 0.67) * 9) : 0, dip = beat(t, 0.6, 0.7, 0.73, 0.8), up = down(t, 0.75, 0.86), tipp = down(t, 0.88, 1.34);
    travel(t, START, [[0, 0.16, 0.29, -2.0], [1, 0.26, 0.4, -0.6], [0, 0.38, 0.51, 0], [1, 0.49, 0.62, 0]], 0.75);
    P.z = START - 0.55 - 0.5 * lean + (0.55 - START - 0.45) * far - 0.7 * down(t, 0.75, 1.0); P.y += -0.6 - 0.12 * lean + 0.6 * up + 0.16 * abs(sin(run * 4 * PI)) * (run < 1 ? 1 : 0); P.rz *= 0.4; P.rz += 0.07 * sin(run * 4 * PI) * calm; P.rx = 0.08 - 0.12 * lean + 0.1 * low + 0.12 * stop + 0.1 * dip - 0.46 * up * (1 - 0.6 * tipp); P.hx = 0.25 * low;
    P.k = mix(mix(mix(0.6, 0.25, lean), 2.0, down(t, 0.17, 0.36)), 2.3, dip); P.touch = dip; horns(mix(0.42, 0.62, run));
    P.k = mix(P.k, -0.42, up); horns(mix(P.qL, -0.05, up)); P.arc = 1; P.lev = 4; P.mad = 0.5 * beat(t, 0.72, 0.82, 0.94, 1.15); P.heat = 0.3; F.mood = t < 0.6 ? 'rage' : 'bellow'; F.glow = 0.8; F.brow = -1; P.hrx = -0.1 * low - 0.12 * up; P.hood += 0.1;
    if (up > 0) { cases(0.35 * beat(t, 0.76, 0.86, 0.96, 1.2)); teeter(tipp, now, up); if (t > 1.05) { F.mood = 'shock'; F.glow = 0.2; F.brow = 0.6; F.look = -0.7; } P.arc = 1 - tipp; }
  }
  // On two feet, over the edge of falling: k 0..1. They hop under him to catch the weight.
  function teeter(k, now, up = 1) {
    P.rz = 1.02 * k; P.x = -0.9 * k; P.y = mix(0.3 * up, 1.25, k); foot(0, 0.2 * up * (1 - k), 0.9 * up * (1 - k), 0.5 * up, -0.4 * up); for (const i of [1, 3]) foot(i, -1.1 * k, 0.55 * hop(k), 0); hang(0, k, 0.4, 0.9 + 0.2 * sin(now * 19), 0.4, -0.5); hang(2, k, 0.3, 0.8 + 0.2 * sin(now * 19 + 2), -0.3, 0.5);
  }

  // His own swing takes him over. On his round back; the wing cases try to help; the last pop does.
  function over(t, now, F, calm) {
    const R = 2.2; P.k = -0.42; horns(-0.05);
    if (t < 0.42) { teeter(1, now); P.rz += (0.1 * sin(t * 15) * (1 - t) + 0.16 * fall(t, 0.2, 0.42)) * calm; P.k = mix(-0.42, 0.5, down(t, 0, 0.4)); F.mood = 'shock'; F.look = -0.8 + 1.0 * down(t, 0.05, 0.2); F.brow = 1; P.qL = 0.4 * down(t, 0, 0.3); P.qR = 0.1; return; }
    const roll = clamp01((t - 0.42) / 0.26), land = 0.68, jump = clamp01((t - 3.14) / 0.42), feet = 3.56;
    if (t < 3.14) {
      const l = max(0, t - land), r = exp(-l * 1.15), w1 = l * 5.6, grow = down(t, 2.3, 3.0), g = sin((t - 2.3) * 8.2) * grow * (t > 2.3 ? 1 : 0);
      P.over = down(t, 0.42, 0.6); P.rz = mix(1.18, PI, roll ** 1.4) + (t > land ? (0.42 * r * sin(w1) * (1 - grow) + 0.5 * g) * calm : 0); P.rx = t > land ? (0.2 * r * sin(w1 * 0.73 + 0.6) * (1 - grow) - 0.08) * calm : 0; P.ry = 0.35 * l * 0.35 * (1 - grow) * calm;
      P.x = mix(-0.9, 0, ease(roll)) - R * 0.8 * (P.rz - PI) * (t > land ? 1 : 0); P.y = 0; P.up = 1.3 * hop(roll) * 0.6 + (t > land ? 0.35 * max(0, sin(min(PI, l * 13))) : 0);
      P.k = mix(0.5, 2.3, down(t, 0.42, 0.66)) + 0.12 * sin(now * 7) * (l > 0 ? r : 0); horns(0.3 + 0.12 * sin(now * 5.2));
      paddle(down(t, 0.42, 0.6), now, mix(17, 24, grow), 1 - 0.5 * beat(t, 1.42, 1.5, 2.0, 2.2)); P.hood = 0.12;
      // Pop: the cases open below him and lift him like a jack; the fans blow at the floor. Nothing. They give up.
      const c = beat(t, 1.42, 1.5, 2.02, 2.16); cases(0.95 * c + 0.05 * sin(now * 40) * c * calm); P.rx += 0.16 * c; P.rz += 0.09 * sin(now * 9) * c; P.fan = 46 * beat(t, 1.44, 1.75, 1.95, 2.4); P.shake = 0.5 * c;
      F.mood = t < land + 0.35 ? 'stun' : t < 1.42 ? 'dazed' : t < 1.7 ? 'manic' : t < 2.02 ? 'grit' : t < 2.36 ? 'dazed' : 'grit'; F.look = -sin(w1) * 0.7; F.brow = t > 2.02 && t < 2.4 ? 1 : 0; P.dizzy = t > land && t < 1.4 ? 1 : 0; return;
    }
    // The click of a real beetle: both cases slam open against the floor and throw him up and round.
    const l = t - feet; if (l < 0) { P.over = 1 - jump; P.rz = PI + 0.3 * (1 - jump) + (PI - 0.3) * ease(jump * 1.05); P.up = 2.1 * hop(jump) * calm + 0.2; P.x = 0; cases(1.0 * (1 - down(t, 3.24, 3.5))); P.k = mix(2.3, 0.3, jump); horns(0.2); paddle(1 - down(t, 3.36, 3.54), now, 10, 0.6); F.mood = 'shock'; P.y = 0; P.fan = 20 * (1 - jump); return; }
    const r = exp(-l * 7); P.y -= 0.7 * r * cos(l * 17); horns(0.02 + 0.3 * r * cos(l * 15)); cases(0.2 * r * abs(sin(l * 18))); P.hood += 0.5 * r; P.k += 0.5 * r * cos(l * 13);
    const s = beat(t, 3.68, 3.74, 3.92, 4.0); P.rz += 0.12 * sin(l * 34) * s * calm; P.hry += 0.12 * sin(l * 34 + 1) * s; F.mood = l < 0.16 ? 'shock' : t < 3.95 ? 'grit' : 'smug'; const pr = down(t, 3.9, 4.05); P.rx -= 0.08 * pr * (1 - down(t, 4.1, 4.2)); 
  }

  // The second trick: a ladder of light, and he brings his horns together on it.
  function ladder(t, F, calm) {
    const c = down(t, 0, 0.3), u = clamp01((t - 0.2) / 1.25), s = floor(u * 5), into = (u * 5) % 1; P.y -= 0.5 * c - 0.16 * s * 0.6 * c; P.rx -= 0.02 + 0.1 * u; horns(0.02 + 0.13 * c + 0.1 * s * c); P.k = 0.1 + 0.25 * c; P.arc = c; P.lev = min(4, s); P.y += 0.12 * exp(-into * 5) * (u < 1 ? 1 : 0); P.shake = 0.15 * s; F.mood = s < 1 ? 'smug' : s < 3 ? 'manic' : 'rage'; F.up = u; F.glow = 0.2 * s; P.heat = 0.08 * s; P.hood -= 0.15 * c; step(0, down(t, 0, 0.22), 0.3, 0.1); step(1, down(t, 0.2, 0.42), 0.3, 0.1);
  }
  function clap(t, F, calm) {
    const go = fall(t, 0.06, 0.16), l = t - 0.16; P.y += -0.1 + 0.5 * beat(t, 0, 0.07, 0.1, 0.16); P.rx = mix(-0.12, 0.14, go); horns(mix(0.62, TOUCH, go) + (l > 0 ? 0.16 * exp(-l * 6) * abs(sin(l * 30)) : 0)); P.k = mix(0.35, 0.75, go); P.arc = 1; P.lev = 4; P.mad = l > 0 ? exp(-l * 3) : 0.2; F.mood = 'bellow'; F.glow = 0.9; if (l > 0) { P.y -= 0.5 * exp(-l * 7) * cos(l * 20); cases(0.3 * exp(-l * 6)); P.hood += 0.15; } foot(0, 0.3, 0, 0.1); foot(1, 0.3, 0, 0.1);
  }
  // The rest of the charge has to go somewhere: through him.
  function fried(t, now, F, calm) {
    const z = beat(t, 0, 0.06, 0.62, 0.72), s = sin(now * 71), o = down(t, 0.72, 0.8), done = down(t, 1.55, 1.9); P.mad = z; P.arc = z; P.lev = 4 - floor(min(4, t * 6)); P.k = mix(0.75, 0.1, ease(t)) + 0.1 * s * z; P.rz += 0.07 * s * z * calm; P.y += 0.42 * z + 0.06 * sin(now * 83) * z; P.qL = 0.1 + 0.16 * sin(now * 61) * z; P.qR = 0.1 - 0.16 * sin(now * 67) * z; cases((0.28 + 0.16 * sin(now * 57)) * z); P.hood += (0.25 + 0.22 * sin(now * 52)) * z; for (let i = 0; i < 4; i++) { const b = down(t, 1.55 + 0.1 * (i % 2), 1.8 + 0.1 * (i % 2)); foot(i, 0.3 * (i < 2 ? 1 - b : 0), 0.13 * max(0, sin(now * 66 + i * 2)) * z + 0.45 * hop(b) * (i < 2 ? 1 : 0), 0.1 * (i < 2 ? 1 - b : 0)); } P.fan = 30 * z; P.heat = z; F.glow = z;
    if (o > 0) { const sag = o * (1 - done); P.y -= 0.55 * sag; P.rx += 0.1 * sag; P.k = mix(P.k, 1.05, sag); horns(mix(P.qL, 0.5, sag)); P.hrz = 0.16 * sag; P.hood += 0.3 * sag; const c = beat(t, 1.12, 1.18, 1.22, 1.36); P.rx -= 0.16 * c; P.hood -= 0.3 * c; P.hx += 0.2 * c; F.mood = c > 0.3 ? 'shock' : t > 1.5 ? 'smug' : 'dazed'; } else F.mood = 'chatter';
  }

  // Castanets.
  function laugh(t, now, F, calm) {
    const w = t * 17, ha = abs(sin(w / 2 + 0.4)), on = beat(t, 0, 0.12, 1.5, 1.7), clack = cos(w) > 0 ? 1 - ease(cos(w) * 1.3) : 1; horns(mix(0.02, mix(TOUCH, 0.3, clack), on)); P.y += on * (0.3 * ha - 0.18) * calm; P.rx -= on * (0.17 + 0.07 * sin(w)) * calm; P.rz += on * 0.1 * sin(t * 5.3) * calm; P.k = 0.1 + 0.1 * on * sin(w); cases(on * (0.05 + 0.24 * (1 - ha))); P.hood += on * 0.16 * (1 - ha); P.hx = on * (0.12 - 0.3 * (1 - ha)); P.hrx -= 0.08 * on; F.mood = t > 0.06 && t < 1.62 ? 'haha' : 'smug'; F.up = 0.5;
    const b = max(0, sin(w / 2)) * on; foot(0, 0.2 * b * b, 0.75 * b, 0.45 * b * b, -0.4 * b * b); const b2 = max(0, -sin(w / 2)) * on; foot(1, 0.2 * b2 * b2, 0.75 * b2, 0.45 * b2 * b2, -0.4 * b2 * b2); P.arc = 0; 
  }
  function gasp(p, now, F) { const u = beat(p, 0, 0.18, 0.5, 1), a = beat(p, 0, 0.16, 0.24, 0.42); P.up = 0.9 * a; P.rx -= 0.24 * u; P.z -= 0.3 * u; horns(0.02 + 0.55 * u); P.k -= 0.4 * u; cases(0.75 * u); P.hood -= 0.35 * u; P.fan = 24 * u; P.hx -= 0.55 * u; for (let i = 0; i < 4; i++) { const b = down(p, 0.6 + 0.08 * (i % 2), 0.88 + 0.08 * (i % 2)), o1 = down(p, 0, 0.14), o = p < 0.24 ? o1 : 1 - b; foot(i, 0.35 * o, 0.4 * hop(b) + 0.3 * (p < 0.24 ? sin(o1 * 1.57) * (1 - down(p, 0.2, 0.24)) : 0), (i < 2 ? 0.25 : -0.3) * o, 0); } for (let i = 0; i < 4; i++) hang(i, a, 0.4, 0.3, (i < 2 ? 0.28 : -0.33), i < 2 ? -0.5 : 0.5); F.mood = 'shock'; F.brow = 1; P.arc = a; P.lev = 0; }
  // He hides under his hood while the feet run, one way and then the other; none of them agrees to leave.
  function panic(t, now, F, calm) {
    const on = beat(t, 0, 0.1, 1.15, 1.3), way = sin(t * 9.6); for (let i = 0; i < 4; i++) { const s = max(0, sin(now * 29 + PAIR[i] * PI)) * on; foot(i, 0.25 * way * s * s * LEGS[i][1], 0.75 * s, 0.8 * way * s * s, 0.5 * way * s); } P.rz -= 0.12 * way * on; P.ry += 0.5 * way * on; P.x = 0.45 * way * on; P.y += 0.12 * on + 0.14 * abs(sin(now * 29)) * on; horns(0.2); P.qL += 0.32 * sin(now * 27) * on * calm; P.qR += 0.32 * sin(now * 27 + 2) * on * calm; P.k += 0.3 * sin(now * 13) * on; P.hood = on * (0.3 + 0.55 * max(0, sin(t * 15))); P.hx = -0.5 * on; cases(on * (0.18 + 0.16 * sin(now * 31))); P.fan = 25 * on; F.mood = 'shock'; F.look = way; F.brow = 1; P.arc = 0.7 * on; P.lev = floor(now * 11) % 3;
  }
  function ouch(p, F) { const u = beat(p, 0, 0.12, 0.3, 1); P.rx -= 0.3 * u; P.z -= 0.55 * u; P.hx -= 0.75 * u; P.hrz = 0.2 * u; P.rz += 0.08 * u; P.k -= 0.35 * u; P.qL += 0.4 * u; P.qR += 0.25 * u; P.hood += 0.5 * u; cases(0.3 * u); F.mood = 'stun'; foot(0, 0.05, 0.4 * u, 0.2 * u, -0.4 * u); }
  // The dome swims round like a coin that is about to lie down; the horns are too heavy now.
  function stun(t, now, F, calm) {
    const on = beat(t, 0, 0.12, 1.5, 1.9), a = t * 5.2, r = on * (1 - 0.35 * t / 1.9); P.rx += 0.2 * r * sin(a) * calm; P.rz += 0.24 * r * cos(a) * calm; P.x += -0.5 * r * cos(a - 0.4); P.z += 0.4 * r * sin(a - 0.4); P.y -= 0.25 * on; P.k = mix(P.k, 0.45 + 0.28 * sin(a + 1), on); P.qL = 0.4 * on + 0.12 * sin(a * 1.4); P.qR = 0.5 * on + 0.12 * cos(a * 1.4); P.hrz = -0.3 * r * cos(a - 1); P.hood = on * (0.1 + 0.14 * sin(a * 1.5)); P.cL = on * (0.1 + 0.1 * sin(a)); P.cR = 0.3 * on;
    [[-0.5, 0.35, 0.02], [0.45, -0.15, 0.2], [0.3, -0.2, 0.12], [-0.55, 0.3, 0.3]].forEach(([x, z, a0], i) => { const g = down(t, a0, a0 + 0.22) - down(t, 1.45 + a0 * 0.6, 1.65 + a0 * 0.6); step(i, g, x, z); }); const st = beat(t, 0.8, 0.94, 0.96, 1.1); P.y1 += 0.8 * st; P.rz -= 0.1 * st; F.mood = t < 0.45 ? 'stun' : 'dazed'; F.look = cos(a); F.up = sin(a); P.dizzy = on;
  }

  // 0.3: he turns his side to you: the fans! They can lift him. Exactly one foot. 4.7: he wipes his feet, squats and shows his horns.
  function fidget(t, now, F, calm) {
    if (t > 0.3 && t < 4.55) {
      const TURN = -1.05, o = beat(t, 0.95, 1.18, 3.4, 3.56), rise = down(t, 1.15, 1.5) * (1 - down(t, 3.2, 3.45)), sp = down(t, 1.3, 2.1) * (1 - down(t, 3.05, 3.5)), str = down(t, 1.75, 2.4) * (1 - fall(t, 3.2, 3.34)), one = beat(t, 2.35, 2.6, 3.12, 3.3), l = max(0, t - 3.34), r = t > 3.34 ? exp(-l * 6) : 0;
      const turned = (d) => (down(t, 0.35 + d, 0.53 + d) + down(t, 0.65 + d, 0.83 + d)) / 2 - (down(t, 3.6 + d, 3.78 + d) + down(t, 3.9 + d, 4.08 + d)) / 2; for (let i = 0; i < 4; i++) plant(i, TURN, turned(PAIR[i] * 0.15)); const tn = (turned(0) + turned(0.15)) / 2; P.ry += TURN * tn; P.hry += 0.5 * tn;
      cases(1.5 * o + 0.04 * sin(now * 47) * sp * calm); P.rise = rise; P.fan = 52 * sp; P.y += 0.85 * str - 0.6 * r * cos(l * 18); P.shake = 0.7 * str; P.rx += 0.06 * o - 0.1 * str; P.k += 0.35 * str; horns(0.02 + 0.22 * str + 0.2 * r); P.hood += 0.4 * r;
      P.y0 += 1.5 * one; P.p0 = (-0.45 + 0.25 * sin(now * 20)) * one; P.rz += 0.17 * one; P.hrz -= 0.14 * one; P.hrx -= 0.1 * str;
      F.mood = t < 1.6 ? 'smug' : t < 2.45 ? 'grit' : t < 3.22 ? 'manic' : t < 3.7 ? 'shock' : 'dazed'; F.look = one > 0.3 ? 0.9 : 0.7 * tn; F.up = one > 0.3 ? -0.8 : 0.4 * str; F.brow = t > 3.3 ? 1 : 0; if (t > 4.0) { const s = beat(t, 4.0, 4.15, 4.35, 4.55); P.hrz -= 0.14 * s; F.look = 0.7 * s; P.y -= 0.25 * s; }
    } else if (t > 4.7 && t < 8.3) {
      const w = (a, i, sd) => { const o = beat(t, a, a + 0.15, a + 0.85, a + 1), s = ((t - a - 0.12) / 0.26) % 1, pull = ease(s * 1.7); if (o <= 0) return; foot(i, 0.1 * o, 0.3 * hop(o) + (0.07 + 0.5 * hop(clamp01((s - 0.6) / 0.4)) + 0.01) * o, (0.75 - 1.4 * (s < 0.6 ? pull : 1 - ease((s - 0.6) / 0.4))) * o, -0.18 * o); P.rz += sd * 0.17 * o; P.x -= sd * 0.4 * o; P.hrz -= sd * 0.16 * o; P.rx += (0.1 + 0.06 * sin(s * 6.28)) * o; P.k += (0.4 + 0.12 * sin(s * 6.28)) * o; F.mood = 'angry'; F.look = sd * 0.7; F.up = -0.8; };
      // The pose: feet wide, deep squat, chest up, horns thrown open with a spark between them; pumped twice, then the wink.
      w(4.75, 0, 1); w(5.8, 1, -1); const q = beat(t, 6.85, 7.05, 7.95, 8.25), pump = t > 7.1 && t < 7.7 ? abs(sin(((t - 7.1) / 0.6) * 2 * PI)) : 0; P.y -= 0.75 * q - 0.22 * pump; P.rx -= 0.3 * q; P.ry -= 0.3 * q; P.hry += 0.2 * q; P.hood -= 0.1 * q; horns(P.qL + (0.62 - 0.42 * pump) * q); P.k += (0.05 + 0.2 * pump) * q; P.arc = q * (t < 7.75 ? 1 : 0.4); P.lev = 4; cases(0.14 * q * pump); for (let i = 0; i < 4; i++) if (t > 6.85) step(i, down(t, 6.85 + (i % 2) * 0.12, 7.02 + (i % 2) * 0.12) - down(t, 7.96 + (i % 2) * 0.12, 8.12 + (i % 2) * 0.12), 0.45, i < 2 ? 0.3 : -0.2); if (q > 0.3) { F.mood = t < 7.72 ? 'bellow' : 'wink'; F.look = F.up = 0; } P.hrz += 0.14 * beat(t, 7.72, 7.8, 7.95, 8.1);
    }
  }

  // ---- broken, sorry, useful
  const REST = { hornL: [[5.3, -1.4], Q(-PI / 2, 0, 0).premultiply(Q(0, -0.5, 0))], hornR: [[-5.4, -1.2], Q(-PI / 2, 0, 0).premultiply(Q(0, 0.6, 0))] };
  function disarmed(t, now, F, calm) {
    const a = 0.12, a2 = 3.75, drop = (n, t0, side) => { const s = t - t0; if (s > 0.34) (P.loose ??= {})[n] = { s: s - 0.34, v: 2.5, spin: [0.6, 0.4 * side, -1.2 * side], to: REST[n] }; if (s > 0.34) P[side > 0 ? 'qL' : 'qR'] = 0.75; else if (s > 0) P[side > 0 ? 'qL' : 'qR'] = 0.75 * fall(s, 0, 0.3) + 0.06 * sin(s * 60); };
    drop('hornL', a, 1); drop('hornR', a2, -1); const n1 = t > a + 0.34 ? 1 : 0, n2 = t > a2 + 0.34 ? 1 : 0; P.gone = n1 + n2;
    const hit = t > a ? exp(-(t - a) * 6) : 0; P.rx -= 0.25 * hit; P.rz += -0.16 * hit; P.y += 0.18 * hit; P.k -= 0.2 * hit;
    // He looks where it went, looks at the camera, and pretends.
    const see = beat(t, 0.7, 0.95, 1.55, 1.8), show = beat(t, 2.15, 2.4, 3.7, 3.9), pump = t > 2.35 && t < 3.75 ? sin((t - 2.35) * 10.5) : 0;
    P.hry += 0.34 * see; P.ry += 0.2 * see; P.rz -= 0.09 * see; P.y -= 0.15 * see; if (t < a + 0.2) F.mood = 'stun'; else if (t < 2.15) { F.mood = 'shock'; F.look = 0.95 * see; F.up = -0.6 * see; F.brow = 0.7; }
    P.y += 0.48 * show; P.rx -= 0.2 * show; P.rz += 0.1 * show; P.ry += 0.42 * show; cases(0.22 * show); P.hood -= 0.18 * show; P.k += show * (-0.1 + 0.16 * pump); if (!n2 && t < a2) P.qR = 0.02 + show * (0.12 + 0.2 * pump); P.hry -= 0.25 * show; if (show > 0.2 && t < a2 + 0.55) { F.mood = t < 2.9 ? 'rage' : 'smug'; F.look = -0.5; F.up = 0.4; }
    P.lone = t > 2.3 && t < a2 ? 1 : 0; P.heat = 0;
    // The other one goes. He holds the pose a moment too long.
    if (t > a2 + 0.55) { const e = t - a2 - 0.55, sag = down(e, 0.2, 0.9), lk = beat(e, 0.05, 0.2, 0.5, 0.7), sh = beat(e, 0.75, 0.9, 1.0, 1.25); P.hry -= 0.34 * lk; P.ry -= 0.2 * lk; F.mood = e > 1.12 && e < 1.22 ? 'blink' : 'shock'; F.look = -0.95 * lk; F.up = -0.6 * lk + 0.85 * down(e, 0.8, 1.0); F.brow = 1; P.y -= 0.5 * sag; P.rx += 0.07 * sag; P.hood += 0.24 * sag; P.k += 0.75 * sag - 0.7 * sh; P.hx -= 0.3 * sag; }
  }
  const lying = () => { P.gone = 2; P.loose = { hornL: { s: 9, to: REST.hornL }, hornR: { s: 9, to: REST.hornR } }; };
  // He has no hands. He has a shell: the face goes in between the walls, the hood comes down. He peeks, waits, flinches once more at nothing,
  // and only then lets you see him. The mouth stays small.
  function surrender(t, now, F, calm) {
    lying(); const inn = down(t, 0.05, 0.62), peek = down(t, 1.75, 2.0), again = beat(t, 2.86, 2.94, 3.0, 3.35), out = down(t, 3.1, 3.95), fl = beat(t, 4.05, 4.11, 4.18, 4.5), end = down(t, 4.35, 4.75), sh = sin(now * 47) * (1 - 0.8 * down(t, 1.5, 2.1)) * inn * (1 - out) * calm, l = max(0, t - 0.6), th = exp(-l * 9) * (t > 0.6 ? 1 : 0);
    const inside = inn * (1 - 0.6 * out) + 0.14 * fl; P.y -= 1.0 * inside; P.y += 0.12 * th * abs(sin(l * 20)); P.x += 0.022 * sh; P.rz += 0.007 * sh; P.hood = mix(mix(mix(1.5 * inn, 0.3, peek) + 0.8 * again, 0.24, out), 0.17, end) + 0.95 * fl + 0.012 * sh + 0.04 * th; P.hx = -1.9 * inn * (1 - 0.58 * max(0, peek - again) - 0.26 * out) - 0.6 * fl; P.k = mix(0.1, 0, inn * (1 - 0.6 * out)); P.hrx = -0.1 * max(peek, out); P.cL = P.cR = 0; P.rx = 0.03 * inn;
    for (let i = 0; i < 4; i++) step(i, down(t, 0.05 + 0.1 * i, 0.25 + 0.1 * i) - down(t, 3.15 + 0.17 * (i ^ 1), 3.4 + 0.17 * (i ^ 1)), -0.42, i < 2 ? -0.25 : 0.35);
    const lk = beat(t, 2.05, 2.15, 2.38, 2.48) - beat(t, 2.48, 2.58, 2.8, 2.9); F.look = 0.95 * lk; F.up = 0.9 * peek * (1 - abs(lk)); P.hry = 0.12 * lk; F.mood = (t > 3.62 && t < 3.72) || (t > 4.06 && t < 4.2) ? 'blink' : 'shock'; F.brow = 1; P.hrz = 0.09 * out;
  }
  // With his horns back on, one strapped, one patched, he carries: a beam in two saddles and a small friend who walks along it; so he leans, very gently, the other way.
  function helps(p, now, F, calm) {
    const a = p * 2 * PI, up = 0.5 - 0.5 * cos(a), sway = sin(2 * a), top = clamp01((up - 0.72) / 0.2); P.fork = 1; P.y = -0.62 + 1.1 * up; P.rx = 0.05 - 0.1 * up; P.k = CARRY - P.rx + 0.03 * sway * calm; horns(GRIP); P.rz = 0.075 * sway * calm * (1 - 0.6 * top); P.x = -0.2 * sway; P.hrz = -0.1 * sway; P.hrx = -0.14 - 0.06 * up; P.hood = 0;
    P.slide = 1.3 * sin(2 * a - 0.9) * calm; const tilt = cos(2 * a - 0.9); P.palLean = -0.28 * sway * (1 - top) * calm; P.palTurn = 0.7 * tilt * (1 - top); P.palHop = top * abs(sin(now * 11)) * 0.6 * calm; P.palL = mix(0.15 + 0.6 * sway, 1.15 + 0.25 * sin(now * 22), top); P.palR = mix(0.15 - 0.6 * sway, 1.15 - 0.25 * sin(now * 22), top);
    F.up = 0.9; F.look = 0.75 * sin(2 * a - 0.9); F.mood = up > 0.82 ? 'haha' : up < 0.12 ? 'smug' : abs(sway) > 0.55 ? 'shock' : 'smug'; F.brow = 0.5; P.arc = 0;
  }

  // Too much of his own lightning: it leaks from every seam, then he comes apart. The fans have not heard about it.
  const BURST = 0.55;
  function shiver(t, now, F, calm) { const u = clamp01(t / BURST); P.mad = 0.4 + 0.6 * u; P.arc = 1; P.lev = floor(now * 13) % 5; P.shake = 1.2 * u + 0.3; P.y += -0.35 + 0.75 * u * u; horns(0.3 + 0.2 * sin(now * 37) * calm); P.k = 0.1 - 0.4 * u; cases(0.08 + 0.3 * u + 0.05 * sin(now * 60) * calm); P.hood = 0.2 * abs(sin(now * 30)) * calm; P.rx -= 0.14 * u; P.heat = 0.3 + 1.2 * u; F.mood = 'shock'; F.glow = u; F.brow = 1; P.fan = 40 * u; }
  const SPOTS = {
    caseL: [[5.0, -3.2], Q(-0.35, 0.9, 0.5), 9.5, [2, 1, 5]], caseR: [[-5.0, -2.4], Q(0.2, -0.7, PI * 0.96), 10.5, [1, -1, 4]], hood: [[-2.9, 4.6], Q(-1.9, 0.7, 0), 11, [7, 1, 0]], head: [[-1.2, 4.7], Q(-0.35, -0.25, 1.25), 6, [-6.0, 0, 0]], yoke: [[0.6, -4.9], Q(-1.2, 0.15, 0), 9, [0, 0, 0]],
    hornL: [[5.2, 1.9], Q(-PI / 2, 0, 0).premultiply(Q(0, -0.4, 0)), 12.5, [3, 5, -6]], hornR: [[-4.6, 1.4], Q(-PI / 2, 0, 0).premultiply(Q(0, 2.2, 0)), 13.5, [2, -4, 7]],
    thighFL: [[2.6, 5.0], Q(0, 0.4, PI / 2), 8, [3, 0, 6]], thighFR: [[-5.9, 3.7], Q(0, 1.2, PI / 2), 9, [5, 0, 4]], thighBL: [[6.7, -0.5], Q(0, 2.4, PI / 2), 9, [1, 0, 7]], thighBR: [[-2.4, -5.6], Q(0, 0.3, PI / 2), 10, [6, 0, 2]],
    shinFL: [[4.0, 4.4], Q(0, 1.9, PI / 2), 10, [2, 0, 6]], shinFR: [[-1.2, 6.1], Q(0, 0.2, PI / 2), 11, [4, 0, 6]], shinBL: [[2.7, -5.3], Q(0, 1.1, PI / 2), 11, [5, 0, 1]], shinBR: [[-6.7, -0.4], Q(0, 2.8, PI / 2), 8, [4, 0, 3]],
    footFL: [[2.3, 6.3], Q(0, 0, 0), 7, [6.28, 0, 0]], footFR: [[-4.4, 5.4], Q(PI * 0.62, 0.5, 0), 8, [6, 0, 3]], footBL: [[5.6, 4.6], Q(0, 0.6, 0), 9, [0, 0, 6.28]], footBR: [[-5.6, -5.0], Q(PI, 0.6, 0), 10, [4, 0, 3]],
  };
  function die(t, now, F, calm) {
    shiver(min(t, BURST), t < BURST ? now : 0, F, calm); if (t < BURST) return; const s = t - BURST; P.gone = 3; P.loose = {}; P.mad = max(0, 1 - s * 4); P.arc = 0; P.shake = 0; P.heat = 1.5 * exp(-s * 5); P.fan = 34; F.mood = 'ko'; F.glow = exp(-s * 3); F.brow = 0;
    for (const n in SPOTS) { const [xz, q, v, spin] = SPOTS[n]; P.loose[n] = { s, v: v * mix(1, 0.7, reduceOf()), spin, to: [xz, q] }; }
    // The tub drops on its belly and stays.
    P.y = mix(P.y, -1.7, fall(s, 0, 0.22)); P.ry = 2.45 * ease(s / 0.75); P.rx = 0; P.rz = 0.07 * ease(s / 0.2);
  }
  const reduceOf = () => (S.reduce ? 1 : 0);

  // ---- numbers into joints
  // Corner points of a joint's own metal, to know what touches the floor.
  const ways = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * i + 1) / n, a = i * 2.39996, r = sqrt(1 - y * y); return V(cos(a) * r, y, sin(a) * r); }), FLAT = Array.from({ length: 60 }, (_, i) => { const a = i * 2.39996, r = 0.2 * (i / 60) ** 1.5; return [V(cos(a) * r, -1, sin(a) * r), V(cos(a) * r, 1, sin(a) * r)]; }).flat(), FEW = [...ways(300), ...FLAT], MANY = [...ways(1000), ...FLAT], HULL = {};
  for (const n in J) { const WAYS = /case|yoke|hood|body|head|horn/.test(n) ? MANY : FEW, best = WAYS.map(() => [-1e9, null]), v = V(); for (const m of J[n].children) if (m.isMesh && m !== me.arc && !m.material.transparent) { const A = m.geometry.attributes.position; for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i); for (let k = 0; k < WAYS.length; k++) { const d = v.dot(WAYS[k]); if (d > best[k][0]) best[k] = [d, v.clone()]; } } } HULL[n] = [...new Set(best.map((b) => b[1]).filter(Boolean))].filter((p, i, l) => l.findIndex((o) => o.distanceToSquared(p) < 1e-4) === i); }
  const v = V(), w = V(), u = V(), hip = V(), ank = V(), knee = V(), pole = V(), nx = V(), ny = V(), nz = V(), q = new T.Quaternion(), q2 = new T.Quaternion(), M = new T.Matrix4(), e = new T.Euler(0, 0, 0, 'YXZ'), ONE = V(1, 1, 1), bodyInv = new T.Matrix4();
  const lowest = (n, m) => { let y = 1e9; const E = m.elements; for (const p of HULL[n]) y = min(y, E[1] * p.x + E[5] * p.y + E[9] * p.z + E[13]); return y; };
  const HOME = Object.fromEntries(Object.entries(J).map(([n, j]) => [n, j.position.clone()])), Am = Object.fromEntries(Object.keys(J).map((n) => [n, new T.Matrix4()]));
  const compose = (n, parent) => { J[n].updateMatrix(); parent ? Am[n].multiplyMatrices(Am[parent], J[n].matrix) : Am[n].copy(J[n].matrix); return Am[n]; };
  const AX = { L: CASE.axis(1), R: CASE.axis(-1) }, FANAX = V(0, 1, 0);
  let started = {};
  // A part that has come off: from where it was (Am) to where it will lie. h = height of its lowest point, so it never goes through the floor.
  function toss(n, { s, v: vy = 6, spin = [0, 0, 0], to: [xz, rest] }, parent) {
    const A = started[n], pos = V(), rot = new T.Quaternion(), h0 = max(0, A.low), T1 = (vy + sqrt(vy * vy + 2 * G * h0)) / G, vb = min(9, G * T1 - vy) * 0.36, T2 = (2 * vb) / G, T3 = T2 * 0.45, end = T1 + T2 + T3; let h = 0;
    if (s < T1) h = h0 + vy * s - (G * s * s) / 2; else if (s < T1 + T2) { const a = s - T1; h = vb * a - (G * a * a) / 2; } else if (s < end) { const a = s - T1 - T2; h = vb * 0.45 * a - (G * a * a) / 2; }
    const k = clamp01(s / end), far = 1 - (1 - k) ** 1.7, turn = clamp01(s / (T1 + T2 * 0.6)); rot.copy(A.q).slerp(rest, ease(turn)); const left = 1 - turn; if (left > 0) rot.premultiply(q2.setFromEuler(e.set(spin[0] * turn * left * 2, spin[1] * turn * left * 2, spin[2] * turn * left * 2)));
    if (s >= T1 && s < end + 0.6) { const a = s - T1; rot.premultiply(q2.setFromEuler(e.set(0.14 * exp(-a * 5) * sin(a * 19), 0, 0.12 * exp(-a * 5) * sin(a * 16)))); }
    M.compose(pos.set(0, 0, 0), rot, ONE); pos.set(mix(A.p.x, xz[0], far), max(0, h) - lowest(n, M), mix(A.p.z, xz[1], far)); M.compose(pos, rot, ONE); Am[n].copy(M); if (parent) M.premultiply(bodyInv.copy(Am[parent]).invert()); M.decompose(J[n].position, J[n].quaternion, w);
  }
  // Knee and ankle by the law of cosines; the knee looks up and out.
  function leg(i) {
    const [n, s] = LEGS[i], th = J['thigh' + n], sh = J['shin' + n], ft = J['foot' + n], f = i < 2 ? 0 : 1, B = J.body, a = P['a' + i]; if (P.gone === 3) return;
    v.set(STANCE[0] * s + P['x' + i], P['y' + i], STANCE[1][f] + P['z' + i]); e.set(P['p' + i], P['w' + i], 0); q.setFromEuler(e);
    if (a < 1) { ft.quaternion.copy(q); ft.position.copy(v); if (P['p' + i]) ft.position.y = v.y - lowest('foot' + n, M.compose(w.set(0, 0, 0), q, ONE)); }
    if (a > 0) { v.sub(w.set(...BODY)).applyQuaternion(B.quaternion).add(B.position); q2.copy(B.quaternion).multiply(q); if (a >= 1) { ft.position.copy(v); ft.quaternion.copy(q2); } else { ft.position.lerp(v, a); ft.quaternion.slerp(q2, a); } }
    hip.set(HIP[0] * s, HIP[1], HIP[2][f]).sub(w.set(...BODY)).applyQuaternion(B.quaternion).add(B.position);
    let clear = a > 0 && a < 1 ? 0.05 : 0; for (let n2 = 0; n2 < 2; n2++) { ank.set(0, ANKLE, 0).applyQuaternion(ft.quaternion).add(ft.position); u.subVectors(ank, hip); const far = u.length(), top = L1 + L2 - 0.015, lowr = 0.5; if (far > top) { ft.position.addScaledVector(u, (top - far) / far); clear = 0.05; } else if (far < lowr) ft.position.addScaledVector(u, (lowr - far) / max(far, 0.01)); }
    ank.set(0, ANKLE, 0).applyQuaternion(ft.quaternion).add(ft.position); const y = lowest('foot' + n, M.compose(ft.position, ft.quaternion, ONE)); if (y < clear) { ft.position.y += clear - y; ank.y += clear - y; } // a foot that is pulled along never drags
    u.subVectors(ank, hip); const d = min(L1 + L2 - 0.002, u.length()), along = (L1 * L1 - L2 * L2 + d * d) / (2 * d), up = sqrt(max(0, L1 * L1 - along * along)); u.normalize();
    pole.set(0.75 * s, 1, 0).applyQuaternion(B.quaternion); pole.y += 0.9 * (1 - a); pole.addScaledVector(u, -pole.dot(u)).normalize(); knee.copy(hip).addScaledVector(u, along).addScaledVector(pole, up); nz.crossVectors(pole, u).multiplyScalar(s).normalize();
    for (const [j, a0, b0] of [[th, hip, knee], [sh, knee, ank]]) { ny.subVectors(b0, a0).normalize(); nx.crossVectors(ny, nz).normalize(); w.crossVectors(nx, ny); M.makeBasis(nx, ny, w); j.quaternion.setFromRotationMatrix(M); j.position.copy(a0); }
  }
  function apply() {
    const t = P.t, B = J.body, sh = P.shake * P.calm, die3 = P.gone === 3; const g = (s) => X[s].x;
    e.set(P.rx + g('rx') * (1 - P.over) + 0.012 * sh * sin(t * 97), P.ry + 0.008 * sh * sin(t * 71), P.rz + g('rz') * (1 - P.over) + 0.012 * sh * sin(t * 83)); B.quaternion.setFromEuler(e);
    J.head.position.copy(HOME.head); J.head.position.z += P.hx; J.head.rotation.set(P.hrx + g('nod'), P.hry, P.hrz + g('tilt'));
    J.hood.position.copy(HOME.hood); J.hood.rotation.set(max(-0.12, P.hood + g('hood')), 0, 0);
    J.yoke.position.copy(HOME.yoke);
    for (const [n] of SIDE) { const c = J['case' + n]; c.position.copy(HOME['case' + n]); c.quaternion.setFromAxisAngle(AX[n], max(0, P['c' + n] + g('c' + n))); { const f = J['fan' + n], out = n === 'L' ? 1 : -1, b = HOME['fan' + n], h = b.y - 0.1 + 0.55 * P.rise; f.quaternion.setFromAxisAngle(w.set(0, 0, 1), -out * 0.5 * P.rise).multiply(q.setFromAxisAngle(FANAX, out * fanAt)); f.position.set(b.x, 0.1, b.z).add(v.set(0, h, 0).applyAxisAngle(w, -out * 0.5 * P.rise)); /* the post leans out of its mount */ } J['horn' + n].position.copy(HOME['horn' + n]); }
    const swing = (k) => { J.yoke.rotation.set(k, 0, 0); compose('yoke', 'body'); for (const [n, s] of SIDE) { J['horn' + n].rotation.set(0, 0, -s * max(TOUCH, min(1.1, P['q' + n] + (P.fork ? 0 : g('h' + n))))); compose('horn' + n, 'yoke'); } };
    B.position.set(BODY[0] + P.x, 0, BODY[2] + P.z); compose('body'); let k = P.k + (P.fork ? 0 : g('k')); swing(k); for (const n of ['head', 'hood', 'caseL', 'caseR']) compose(n, 'body');
    // How high he is: on his feet, but never with anything through the floor; on his back he lies on what is lowest.
    let low = 1e9; for (const n of ['body', 'hood', 'caseL', 'caseR', ...(P.gone < 3 ? ['head'] : []), ...(P.over > 0 || abs(P.rz) > 0.8 ? ['yoke', ...(P.gone ? [] : ['hornL', 'hornR'])] : [])]) low = min(low, lowest(n, Am[n]));
    if (die3) low = lowest('body', Am.body);
    B.position.y = max(mix(BODY[1] + P.y + (P.over ? 0 : g('y')), -low, P.over) + (P.up ?? 0), -low); for (const n in Am) if (n === 'body' || ['head', 'hood', 'caseL', 'caseR', 'yoke', 'hornL', 'hornR'].includes(n)) Am[n].elements[13] += B.position.y;
    // The horns stop at the floor.
    if (!(P.over > 0) && P.gone < 2) { const L = P.gone ? ['hornR'] : ['hornL', 'hornR'], deep = () => min(...L.map((n) => lowest(n, Am[n]))); if (deep() < 0.01) { let a = min(0.2, k), b = k; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; swing(m); if (deep() < 0.01) b = m; else a = m; } swing(a); } }
    if (P.loose) { const key = P.clip; if (started.key !== key) { started = { key }; } for (const n in P.loose) { if (!started[n]) { started[n] = origin(n); } toss(n, P.loose[n], n.startsWith('horn') ? 'yoke' : /thigh|shin|foot/.test(n) ? null : 'body'); if (n === 'yoke') { compose('yoke', 'body'); } } }
    // Pistons: the foot looks at the eye, the eye looks at the foot. With no horn they hang folded.
    for (const [n, s] of SIDE) { const c = J['cyl' + n], r = J['rod' + n]; v.set(CYL[0] * s, CYL[1] - AXLE[1], CYL[2] - AXLE[2]); if (P.loose?.['horn' + n]) w.set(CYL[0] * s + 0.62 * s, CYL[1] - AXLE[1] + 1.22, 0); else w.set((LUG[0] - PIN[0]) * s, LUG[1] - PIN[1], LUG[2] - PIN[2]).applyQuaternion(J['horn' + n].quaternion).add(HOME['horn' + n]); u.subVectors(w, v).normalize(); q.setFromUnitVectors(FANAX, u); c.position.copy(v); c.quaternion.copy(q); r.position.copy(w); r.quaternion.copy(q); }
    for (let i = 0; i < 4; i++) leg(i);
    J.beam.visible = J.pal.visible = P.fork > 0; if (P.fork > 0) carry();
    Object.assign(live, { dizzy: P.dizzy ?? 0, arc: P.arc });
    const F = P.F, face = me.face; if (face) { face.express(F.mood); face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up))); face.brow = F.brow; face.glow = F.glow; face.flash = clamp01(S.flash ?? 0); face.reduce = !!S.reduce; }
    const flash = me.paint?.shared?.uFlash; if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }
  // Where a part was when it came off: the same body, a moment before.
  function origin(n) { if (P.clip === 'die') { const keep = P; P = fresh(); Object.assign(P, { F: keep.F, t: 0, calm: keep.calm, gone: 0, clip: 'x', loose: null }); shiver(BURST, 0, { ...F0 }, 1); P.fan = 0; const g0 = {}; for (const k in X) { g0[k] = X[k].x; X[k].x = 0; } apply(); for (const m in SPOTS) { if (/thigh|shin|foot/.test(m)) compose(m); const p = V(), r = new T.Quaternion(), c = V(); Am[m].decompose(p, r, c); started[m] = { p, q: r, low: lowest(m, Am[m]) }; } for (const k in X) X[k].x = g0[k]; P = keep; apply2(); return started[n]; } const p = V(), r = new T.Quaternion(), c = V(); Am[n].decompose(p, r, c); return { p, q: r, low: lowest(n, Am[n]) }; }
  function apply2() { const l = P.loose; P.loose = null; apply(); P.loose = l; }
  // The beam lies in two saddles on the backs of the horns and goes where they go; the friend stands on it and balances with his arms.
  const palMesh = J.pal.children.find((m) => m.isMesh), palBase = palMesh.geometry.attributes.position.array.slice();
  function carry() {
    J.beam.position.setFromMatrixPosition(Am.yoke); J.beam.quaternion.setFromRotationMatrix(Am.yoke); q.setFromAxisAngle(nx.set(1, 0, 0), -CARRY).premultiply(J.beam.quaternion);
    const pal = J.pal; pal.position.set(...me.deck).applyMatrix4(Am.yoke).add(v.set(P.slide, 0.26 + 0.7 * P.palHop, 0).applyQuaternion(q)); pal.quaternion.copy(q).multiply(q2.setFromEuler(e.set(0, P.palTurn, P.palLean)));
    const A = palMesh.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const x = palBase[i * 3], y = palBase[i * 3 + 1] - 0.86; if (abs(x) < 0.47 || y < -0.2) continue; const s = x > 0 ? 1 : -1, r = s > 0 ? P.palL : P.palR, X = abs(x) - 0.46; A.array[i * 3] = s * (0.46 + X * cos(r) - y * sin(r)); A.array[i * 3 + 1] = 0.86 + X * sin(r) + y * cos(r); } A.needsUpdate = true;
  }

  function pose(s) {
    S = s; const { time: t = 0, phase: k = 'idle' } = s, old = P, key = k + (s.mode ?? '') + (s.extra?.act ?? ''); aim(s); clock.value = t;
    if (key !== wasK || t < wasT) { from = t >= wasT && t - wasT < 0.12 && k !== 'ouch' && !(old.gone || P.gone) && !(k === 'recover' || k === 'strike') ? old : null; start = t; started = {}; }
    wasK = key; wasT = t; const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0) { from.rz -= 2 * PI * round((from.rz - P.rz) / (2 * PI)); for (const n in P) if (typeof P[n] === 'number' && !['t', 'ct', 'calm', 'gone', 'lev', 'fork', 'slide', 'up'].includes(n)) P[n] = mix(P[n], from[n] ?? P[n], left); if (!(s.move > 0.01)) for (let i = 0; i < 4; i++) { const d = left * hypot(from['x' + i] - P['x' + i], from['z' + i] - P['z' + i]); if (d > 0.004 && P['a' + i] === 0) P['y' + i] = max(P['y' + i], 0.05 + 0.3 * min(1, d) * hop(left)); } }
    apply();
  }

  // ---- time passes: springs, cues, lightning
  const top = V(), was = V(), vel = V(), acc = V(), turned = new T.Quaternion(), root = V(), rootWas = V(); let seen = 0, cueK = '', cueT = 0;
  const puff = (x, z, n = 4, r = 0.26, o = {}) => me.fx?.emit('puff', { on: J.all, x, y: 0.08, z, n, r, ...o }), at = (n, p = [0, 0, 0]) => ({ on: J[n], x: p[0], y: p[1], z: p[2] }), stamp = (i, r = 1.1) => { const f = J['foot' + LEGS[i][0]].position; me.fx?.emit('slam', { on: J.all, x: f.x, y: 0.03, z: f.z, r, star: false }); puff(f.x, f.z, 6, 0.24); jolt(3); };
  const jolt = (k) => { k *= P.calm; X.hood.v += k * 1.1; X.cL.v += k; X.cR.v += k * 0.8; X.hL.v -= k * 0.7; X.hR.v -= k * 0.6; X.y.v -= k * 0.25; }, tips = (n = 10, sp = 4) => { for (const h of ['hornL', 'hornR']) if (!P.gone) me.fx?.emit('sparks', { ...at(h, me.touch[h[4]][4]), n, speed: sp }); };
  const CUES = {
    sumo: [[0.36, () => { puff(1.2, 5.4, 2, 0.16); puff(-1.2, 5.4, 2, 0.16); }], [1.66, () => stamp(0, 1.3)], [2.44, () => stamp(1, 1.3)], [2.74, () => { for (const x of [-1.6, 0, 1.6]) me.fx?.emit('puff', { on: J.all, x, y: 0.5, z: 5.6, n: 6, r: 0.24, speed: 4.2, dir: [x * 0.25, 1, -0.1] }); }], ...[3.17, 3.31, 3.45, 3.58].map((c, i) => [c, () => { for (const j of [0, 1, 2, 3]) if (PAIR[j] === i % 2) puff(3.85 * LEGS[j][1], P['z' + j] + (j < 2 ? 1.2 : -2.35), 2, 0.2); jolt(0.8); }]), [4.2, () => tips(8, 3)]],
    charge: [...[0.29, 0.4, 0.51, 0.62].map((c, i) => [c, () => { for (const j of [0, 1, 2, 3]) if (PAIR[j] === i % 2) { const x = 3.85 * LEGS[j][1], z = P['z' + j] + (j < 2 ? 1.2 : -2.35); puff(x, z - 0.6, 4, 0.28, { dir: [0, 0.4, -1], speed: 3 }); if (i > 1) me.fx?.emit('slam', { on: J.all, x, y: 0.03, z, r: 0.7, star: false }); } jolt(1.5); }]), [0.77, () => { me.fx?.emit('slash', { on: J.all, x: 0, y: 3.4, z: 2.6, axis: [-1, 0, 0], dir: [0, 0.7, 0.7], r: 2.2, sweep: 2.6, wide: 0.2, color: 'cream', life: 0.34 }); tips(14, 6); puff(0, 4.2, 8, 0.34); jolt(4); }]],
    over: [[0.68, () => { me.fx?.emit('slam', { on: J.all, x: P.x, y: 0.03, z: -0.6, r: 1.9, star: true }); puff(0, 0, 12, 0.36); jolt(6); }], [1.5, () => { puff(-3, -1, 5); puff(2.4, -1, 5); }], ...[1.62, 1.74, 1.86].map((c) => [c, () => { puff(-3.2, -2, 4, 0.22, { speed: 3 }); puff(2.4, -2, 4, 0.22, { speed: 3 }); }]), [2.16, () => { puff(P.x, 0, 6); jolt(3); }], [3.16, () => { me.fx?.emit('slam', { on: J.all, x: 0, y: 0.03, z: -1, r: 1.4, star: true }); puff(0, 0, 9, 0.3); }], [3.57, () => { for (let i = 0; i < 4; i++) stamp(i, 0.7); jolt(4); }]],
    zap: [0.2, 0.45, 0.7, 0.95, 1.2].map((c, l) => [c, () => { for (const n of ['L', 'R']) me.fx?.emit('sparks', { ...at('horn' + n, me.touch[n][l]), n: 5, speed: 2.4 }); jolt(1); }]),
    clap: [[0.16, () => { v.copy(V(...me.touch.L[4])).applyMatrix4(Am.hornL); me.fx?.emit('sparks', { on: J.all, x: v.x, y: v.y, z: v.z, n: 34, speed: 8, spread: 1 }); me.fx?.emit('clink', { on: J.all, x: v.x, y: v.y, z: v.z + 0.4, r: 1.0, dir: [0, 0, 1] }); me.fx?.emit('slam', { on: J.all, x: 0, y: 0.03, z: 3.5, r: 2.2, star: false }); jolt(5); }]],
    fried: [[0.75, () => { for (const n of ['L', 'R']) me.fx?.emit('puff', { ...at('horn' + n, me.touch[n][4]), kind: 'soot', n: 4, r: 0.2, dir: [0, 1, 0], speed: 0.8 }); }], [1.2, () => me.fx?.emit('puff', { ...at('head', [0, -0.5, 2.2]), kind: 'soot', n: 6, r: 0.22, dir: [0, 0.3, 1], speed: 2 })]],
    laugh: [0, 1, 2, 3, 4].map((i) => [(i * 2 * PI) / 17 + 0.37, () => { v.copy(V(...me.touch.L[4])).applyMatrix4(Am.hornL); me.fx?.emit('sparks', { on: J.all, x: v.x, y: v.y, z: v.z, n: 5, speed: 2.5 }); }]),
    gasp: [[0.25, () => { for (let i = 0; i < 4; i++) stamp(i, 0.5); }]],
    fidget: [...[0.53, 0.68, 0.83, 0.98, 3.78, 3.93, 4.08, 4.23].map((c, i) => [c, () => { for (const j of [0, 1, 2, 3]) if (PAIR[j] === i % 2) { const f = J['foot' + LEGS[j][0]].position; puff(f.x, f.z, 2, 0.18); } }]), ...[1.9, 2.2, 2.5, 2.8].map((c) => [c, () => { puff(-2.6, -3.4, 3, 0.2, { speed: 2.4 }); puff(3.4, -1.6, 3, 0.2, { speed: 2.4 }); }]), [3.3, () => { stamp(0, 0.9); jolt(4); }], ...[4.97, 5.23, 5.49].map((c) => [c, () => puff(3.8, 0.4, 4, 0.22, { dir: [0, 0.3, -1], speed: 2.4 })]), ...[6.02, 6.28, 6.54].map((c) => [c, () => puff(-3.8, 0.4, 4, 0.22, { dir: [0, 0.3, -1], speed: 2.4 })]), [7.1, () => { jolt(3); tips(6, 3); }], [7.7, () => jolt(2)]],
    disarmed: [[0.12, () => pop(1)], [1.02, () => { puff(5, -1, 9, 0.28); jolt(1); }], [3.75, () => pop(-1)], [4.72, () => { puff(-5, -1, 9, 0.28); jolt(1); }]],
    surrender: [[0.6, () => { puff(0, 2.6, 5, 0.22); puff(3, 0, 4, 0.22); puff(-3, 0, 4, 0.22); }]],
    die: [[BURST, () => { me.fx?.emit('blast', { on: J.all, x: 0, y: 2.6, z: 0, r: 1.7, colors: ['red', 'blue', 'brass', 'yellow'] }); puff(0, 0, 14, 0.4); }], [1.35, () => { puff(5, 2, 4); puff(-4.6, 1.4, 4); }]],
  };
  const pop = (s) => { const p = { on: J.yoke, x: PIN[0] * s, y: PIN[1] - AXLE[1], z: 0.8 }; me.fx?.emit('clink', { ...p, r: 0.6, dir: [0, 0, 1] }); me.fx?.emit('chips', { ...p, n: 9, speed: 5, dir: [s, 0.6, 1], colors: ['brass', 'red', 'steel'], size: 0.09 }); jolt(4); };

  function tick(dt, camera) {
    if (dt > 0) {
      dt = min(dt, 0.1); const size = me.root.scale.x || 1, B = J.body;
      top.set(0, 1.5, 1.5).applyQuaternion(B.quaternion).add(B.position); root.copy(me.root.position).divideScalar(size); top.add(root); turned.copy(B.quaternion).invert(); acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) { v.subVectors(top, was).divideScalar(dt); acc.copy(v).sub(vel).divideScalar(max(dt, 1 / 60)).clampLength(0, 220); if (seen < 2) acc.set(0, 0, 0); vel.copy(v); seen = 2; } else { vel.set(0, 0, 0); seen = 1; } was.copy(top); acc.applyQuaternion(turned).multiplyScalar(P.calm);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt; speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null; rootWas.copy(root);
      const a = acc, over1 = P.over > 0.02; run(X.rx, dt, over1 ? 0 : P.rx, -a.z * 0.03); run(X.rz, dt, over1 ? 0 : P.rz, a.x * 0.03); run(X.y, dt, over1 || P.gone === 3 ? 0 : P.y, 0); if (over1) { X.rx.was = X.rz.was = X.y.was = null; }
      run(X.hL, dt, P.qL, -a.y * 0.10 + a.x * 0.16); run(X.hR, dt, P.qR, -a.y * 0.10 - a.x * 0.16); run(X.k, dt, P.k, -a.z * 0.14 - a.y * 0.05); run(X.nod, dt, P.hrx, a.y * 0.10); run(X.tilt, dt, P.hrz, a.x * 0.10);
      run(X.hood, dt, P.hood, -a.y * 0.35); for (const n of ['cL', 'cR']) { run(X[n], dt, P[n], -a.y * 0.35); if (P[n] + X[n].x < 0) { X[n].x = -P[n]; if (X[n].v < 0) X[n].v *= -0.36; } }
      fanAt = (fanAt + dt * min(P.fan, 60)) % (2 * PI);
      if (P.clip !== cueK || P.ct < cueT - 0.01) { cueK = P.clip; cueT = P.ct > 0.12 ? P.ct : -1; } for (const [c, f] of CUES[cueK] ?? []) if (cueT < c && P.ct >= c) f(); cueT = P.ct;
      const b = floor(((S.time ?? 0) + 1.1) / 3.1); if (b !== winks) { winks = b; if (S.phase === 'idle') me.face?.blink?.(); }
      apply();
    }
    lightning(camera); me.face?.tick?.(dt);
  }

  // ---- lightning. Its shape is thrown anew 14 times a second; its ends always sit on the steel.
  const eye = V(), pA = V(), pB = V(), side = V(), a0 = V(), a1 = V(), inv = new T.Matrix4(), POS = me.arc.geometry.attributes.position, COL = me.arc.geometry.attributes.color; let n = 0;
  const vert = (p, d, k, c, al) => { if (n >= POS.count) return; POS.array[n * 3] = p.x + d.x * k; POS.array[n * 3 + 1] = max(0.04, p.y + d.y * k); POS.array[n * 3 + 2] = p.z + d.z * k; COL.array[n * 4] = c[0]; COL.array[n * 4 + 1] = c[1]; COL.array[n * 4 + 2] = c[2]; COL.array[n * 4 + 3] = al; n++; };
  const VIOLET = [0.30, 0.05, 0.95], WHITE = [0.93, 0.86, 1.0], strip = (p, d, r, sd, wide, c, alpha) => { for (const s of [-1, 1]) { vert(p, d, 0, c, alpha); vert(p, d, s * wide, c, 0); vert(r, sd, 0, c, alpha); vert(r, sd, 0, c, alpha); vert(p, d, s * wide, c, 0); vert(r, sd, s * wide, c, 0); } };
  function bolt(A, B, seed, amp, wide, power = 1, segs = 9, kids = 1) {
    const L = A.distanceTo(B), pts = [], sides = []; u.subVectors(B, A).normalize(); nx.crossVectors(u, w.set(0.2, 0.9, 0.4)).normalize(); ny.crossVectors(u, nx);
    for (let i = 0; i <= segs; i++) { const k = i / segs, z = i === 0 || i === segs ? 0 : amp * L * (0.35 + 0.65 * sin(PI * k)); const jx = (rnd(seed + i * 3.1) - 0.5) * 2 * z, jy = (rnd(seed + i * 5.7 + 40) - 0.5) * 2 * z; pts.push(V().lerpVectors(A, B, k + (i && i < segs ? (rnd(seed + i) - 0.5) * 0.6 / segs : 0)).addScaledVector(nx, jx).addScaledVector(ny, jy)); }
    for (let i = 0; i <= segs; i++) { a0.subVectors(pts[min(segs, i + 1)], pts[max(0, i - 1)]); a1.subVectors(eye, pts[i]); sides.push(V().crossVectors(a0, a1).normalize()); }
    for (let i = 0; i < segs; i++) strip(pts[i], sides[i], pts[i + 1], sides[i + 1], wide * 4.2, VIOLET, 0.62 * power); for (let i = 0; i < segs; i++) strip(pts[i], sides[i], pts[i + 1], sides[i + 1], wide * 1.5, [0.62, 0.42, 1], 0.95 * power); for (let i = 0; i < segs; i++) strip(pts[i], sides[i], pts[i + 1], sides[i + 1], wide * 0.75, WHITE, power);
    for (let c = 0; c < kids; c++) { const i = 1 + floor(rnd(seed + 9 * c + 2) * (segs - 2)), to = pts[i].clone().add(V(rnd(seed + c + 70) - 0.5, rnd(seed + c + 80) - 0.6, rnd(seed + c + 90) - 0.5).multiplyScalar(L * 0.42)); bolt(pts[i], to, seed + 33 + c, 0.14, wide * 0.55, power * 0.85, 4, 0); }
  }
  const spot = (n, l, out) => out.set(...me.touch[n][l]).applyMatrix4(Am['horn' + n]);
  function lightning(camera) {
    n = 0; const power = clamp01(P.arc), seed = floor((P.t ?? 0) * (S.reduce ? 4 : 14)) * 17.3, fl = 0.75 + 0.25 * rnd(seed);
    if ((power > 0.02 || P.mad > 0.02 || P.lone) && camera && P.gone < 2) {
      J.all.updateWorldMatrix(true, false); eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv.copy(J.all.matrixWorld).invert());
      if (power > 0.02 && !P.gone) { const l = max(0, min(4, P.lev | 0)); spot('L', l, pA); spot('R', l, pB); const w0 = 0.05 + 0.012 * l; bolt(pA, pB, seed, 0.11, w0 * power, fl, 11, 2); if (l > 1) { bolt(pA, pB, seed + 5, 0.16, w0 * 0.55 * power, fl * 0.9, 9, 1); spot('L', l - 1, a1); const c = a1.clone(); spot('L', l, pA); bolt(c, pA, seed + 11, 0.16, 0.03, 0.9, 5, 0); spot('R', l - 1, a1); const c2 = a1.clone(); spot('R', l, pB); bolt(c2, pB, seed + 12, 0.16, 0.03, 0.9, 5, 0); } }
      // One horn alone: the spark leaves the tip, looks for its partner and finds nothing.
      if (P.lone && !P.loose?.hornR && rnd(seed) > 0.35) { spot('R', 4, pA); pB.copy(pA).add(V(1.2 + rnd(seed + 1), -0.6 + 1.2 * rnd(seed + 2), 0.5 * rnd(seed + 3))); bolt(pA, pB, seed, 0.2, 0.045, 0.9, 6, 1); }
      if (P.mad > 0.02) for (let i = 0; i < 6; i++) { const nm = ['body', 'caseL', 'caseR', 'hood', 'body', 'yoke'][i], H = HULL[nm], A = H[floor(rnd(seed + i * 9) * H.length)]; let B = A, far = 9; for (let k = 0; k < 7; k++) { const c = H[floor(rnd(seed + i * 7 + k) * H.length)], d = c.distanceTo(A); if (d > 1.1 && d < far) { far = d; B = c; } } if (B === A) continue; pA.copy(A).multiplyScalar(1.06).applyMatrix4(Am[nm]); pB.copy(B).multiplyScalar(1.06).applyMatrix4(Am[nm]); pA.y = max(0.1, pA.y); pB.y = max(0.1, pB.y); bolt(pA, pB, seed + i * 31, 0.16, 0.05 * P.mad, 0.95, 6, 1); }
    }
    me.arc.visible = n > 0; me.arc.geometry.setDrawRange(0, n); if (n) { POS.needsUpdate = COL.needsUpdate = true; }
  }
  pose(S);
  return { pose, tick, punch([x, , z], power = 1) { X.rx.v += 2 * z * power; X.rz.v -= 2 * x * power; jolt(4 * power); } };
}
