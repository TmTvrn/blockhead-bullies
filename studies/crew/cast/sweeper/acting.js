// How Sweeper moves. He is clockwork, and he cannot bear a speck on his floor. All times below are seconds of the step.
// The numbers of a pose: the post leans (rx, rz: in the room) and turns (ry); his boots stand in a frame of their own (fy), so that he can spin and they must run after him.
// The ring has its own height `s` (over the floor) and its own turn `Y`; clockwise like a clock hand = Y falls. AL, AR: 0 the log stands straight out, + folded back, - swung in to the front.
// Nothing is faked with the logs: they hang on their elbow, turn on their length (RL, RR), and the ring is lifted by as much as the lowest stud would be under the floor.
import * as T from 'three';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { STAND, FACE, TOP, RING, HIGH, OUTER, ELBOW, REST, STUD, ROWS, LONG, NUT, PITCH, BED, SHOE } from './model.js';
import { V, Q, TAU, clamp, mix, soft, part, bump, track, spring, run, hulls, lowest, bounce, toss, boots, burst } from './motion.js';
const { PI, sin, cos, min, max, abs, floor, round, sqrt, hypot, exp } = Math, U = 1 / SCALE;
export const CARD = { name: 'Sweeper', line: 'He cannot bear a single speck on his floor.', weapon: 'Two studded logs sweep round him close to the floor, slowly like a clock hand and then much too fast: jump over them', tool: 'After the sweep the logs stand straight out: hit the brass pin on each elbow and the log drops off', helps: 'Rolls planting holes into a garden bed, in perfect rows', size: [2.95, 2.5, 15.5] };
export const SOLES = ['bootL', 'bootR'];
const LEN = { notice: 1.7, wind: 2.5, strike: 2.4, recover: 5.6, windtick: 1.2, striketick: 3.1, recovertick: 2.9, disarmed: 7.4, surrender: 4.6, helps: 6, fidget: 9, die: 3.4 }, act = (what, o) => [['act', LEN[what], { ...o, extra: { act: what } }]];
export const REEL = {
  'Clean sweep!': [['notice', LEN.notice], ['wind', LEN.wind], ['strike', LEN.strike], ['recover', LEN.recover]],
  'Tick, tock': [['notice', LEN.notice], ['wind', LEN.windtick, { mode: 'tick' }], ['strike', LEN.striketick, { mode: 'tick' }], ['recover', LEN.recovertick, { mode: 'tick' }]],
  'Walk': [['idle', 3.2, { move: 1 }]], 'Fidget': act('fidget', { calm: true }),
  'Laugh': [['laugh', 2]], 'Gasp': [['gasp', 0.95]], 'Panic': [['panic', 1.8]], 'Punched': [['ouch', 0.55, { hit: 1 }]], 'Dizzy': [['stun', 2, { hit: 1 }]],
  'Disarmed': [...act('disarmed'), ...act('surrender')], 'Surrender': act('surrender'), 'Helps': [...act('helps'), ...act('helps')], 'Knocked out': [['die', LEN.die]],
};
const WALK = 0.72 * U, STEP = 0.46, STANDS = 0.56, LOW = 1.08, WEDGE = -1.72, BURST = 1.95, HITNUT = 0.56, CLONK = 1.62, NUTA = Math.atan2(NUT[2], NUT[0]);
const flatNut = Q(0, 0.3, 0), pinL = V(3.4, 0, 6.0), pinR = V(-6.4, 0, 0.6), lieL = Q(PI / 2, 0, 0.5), lieR = Q(PI / 2, 0, -0.8), spot = V(...NUT);

export function makeActing(me) {
  weld(me);
  const J = me.joints, live = (me.live = { dizzy: 0 }); me.tip = J.lid;
  const PIECES = { body: [2.6, 6, -3.2, 3], back: [-4.4, 7, -3.6, 4], plate: [-1.6, 9, 5.4, 6], lid: [5.6, 11, 1.6, 4], key: [-2.6, 12, 2.4, 9], ring: [-1.0, 14, 0.2, 1.5], race: [1.2, 11, -3.4, 2], armL: [3.6, 7, 3.4, 3], armR: [-3.2, 6, 2.4, 3], latchL: [2.0, 11, -3, 9], latchR: [-2.4, 10, 3.6, 9], bootL: [2.6, 5, 3.6, 6], bootR: [-2.8, 7, 3.2, 6], legL: [1.2, 9, 4.4, 7], legR: [-4.4, 8, 1.2, 7], thighL: [4.8, 9, 1.4, 6], thighR: [-0.6, 9, 4.6, 7] };
  const hull = hulls(J, new Set([...Object.keys(PIECES), 'nut']));
  const under = (q) => min(lowest(hull('body'), q), lowest(hull('back'), q)), fresh = () => ({ x: 0, y: 0, z: 0, rx: 0, rz: 0, ry: 0, fx: null, fz: null, fy: 0, sit: 0, hang: 0, s: RING, Y: 0, tx: 0, tz: 0, ox: 0, oz: 0, lv: 0.4, AL: REST, AR: REST, RL: 0, RR: 0, uL: 0, uR: 0, dL: 0, dR: 0, lid: 0, lt: 0, plate: 0, split: 0, key: 0, shake: 0,
    x0: 0, y0: 0, z0: 0, p0: 0, w0: 0.1, x1: 0, y1: 0, z1: 0, p1: 0, w1: 0.1, t: 0, calm: 1, boom: -1, offL: 0, offR: 0, dizzy: 0 });
  let P = fresh(), F = {}, S = { time: 0, phase: 'idle', p: 0 }, from = null, start = -9, wasK = '', wasT = -9, speed = null, winks = 0, last = { k: '', p: 0 }, apart = false;
  const G = { rx: spring(12, 0.2, 0.25, 0.2), rz: spring(12, 0.2, 0.25, 0.2), y: spring(19, 0.26, 0.2, 0.2), s: spring(24, 0.2, 0.12, 0.16), tx: spring(15, 0.13, 0.3, 0.13), tz: spring(16, 0.13, 0.3, 0.13), eL: spring(13, 0.2, 0.1, 0.2), eR: spring(14, 0.2, 0.1, 0.2), lid: spring(30, 0.16, 0, 0.12), lt: spring(26, 0.12, 0, 0.12), plate: spring(70, 0.1, 0, 0.06), key: spring(40, 0.14, 0.5, 0.6) };
  const go = (t, list) => track(P, t, list), both = (o) => { for (const n in o) P[n + 0] = P[n + 1] = o[n]; }, arms = (a) => { P.AL = P.AR = a; }, face = (list, t) => { for (const [a, mood, look = F.look, up = F.up, k = 1] of list) if (t >= a) { F.mood = mood; F.look = look; F.up = up; F.k = k; } };
  const nut = (at = spot, q = flatNut) => { F.nut = { at: at.clone(), q }; };

  // It falls out from under his own lid, beside his face, tinks and settles. He knows nothing of it.
  const nutIn = (s) => { if (s < 0.06) return; if (s > 1.6) return nut(); const d = s - 0.06, o = toss(d, V(1.2, STAND + TOP - 0.1, 0.9), spot, 2.6, 0.9, hull('nut'), flatNut, 15), l = 1 - (1 - part(d, 0.56, 1.05)) ** 2; o.at.x = mix(mix(1.1, 2.1, soft(d / 0.3)), NUT[0], l); o.at.z = mix(0.9 + 2.5 * min(1, d / 0.56), NUT[2], l); nut(o.at, o.q); }, lidPop = (s) => { const b = bump(s, 0, 0.07, 0.1, 0.24); P.lid += 0.42 * b; P.lt -= 0.16 * b; };
  // And when he does not look, it rolls home on its edge: round his boots, under him, and in with a hop. u 0..1
  function nutHome(from, u) {
    if (u >= 1) { F.nut = null; return; } const sd = from.x < 0 ? -1 : 1, way = [from, V(sd * 2.5, 0, 2.6), V(sd * 1.95, 0, -0.5), V(0, 0, -1.02)], e = clamp(u / 0.88) ** 1.5 * 0.999, B = (k) => { const a = 1 - k; return V().addScaledVector(way[0], a * a * a).addScaledVector(way[1], 3 * a * a * k).addScaledVector(way[2], 3 * a * k * k).addScaledVector(way[3], k * k * k); };
    const p = B(e), d = B(min(1, e + 0.01)).sub(B(max(0, e - 0.01))).normalize(), up = soft(u / 0.2); let q0 = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(d.z, 0, -d.x)), roll = 0; for (let i = 0; i < 24; i++) roll += B((e * (i + 1)) / 24).distanceTo(B((e * i) / 24)); q0 = Q().slerp(new T.Quaternion().setFromAxisAngle(V(d.z, 0, -d.x), roll / 0.4).multiply(q0), up); if (up < 1) q0.copy(flatNut.clone().slerp(q0, up)); p.y = 0.004 - lowest(hull('nut'), q0) + 1.5 * soft((u - 0.88) / 0.12); nut(p, q0);
  }

  // One boot after the other for `way` units of floor, `long` units to a round of both.
  function shuffle(way, long, k = 1, lift = 0.2) { const a = (long * STANDS) / 2, u = way / long; for (let i = 0; i < 2; i++) { const w = (((u + i / 2) % 1) + 1) % 1; if (w < STANDS) P['z' + i] = a * k * (1 - (2 * w) / STANDS); else { const v = (w - STANDS) / (1 - STANDS); P['z' + i] = -a * k * cos(PI * v); P['y' + i] = lift * k * sin(PI * v); P['p' + i] = 0.25 * k * sin(TAU * v); } } return u * TAU; }

  // He stands with his heels together and ticks on, a sixtieth of a turn each second, staring at one speck on the floor. After five of them he whirs back.
  function ticking(t, calm) {
    const n = floor(t), f = t - n, i = ((n % 5) + 5) % 5, e = soft(f / 0.07), whir = i === 0 ? 5 * soft(f / 0.35) : 0; P.Y = i === 0 ? -0.105 * (5 - whir) : -0.105 * (i - 1 + e); P.key = -(n - 1 + e) * (PI / 4) - 0; P.ry = -0.05 * bump(f, 0, 0.06, 0.1, 0.4) * calm; P.lid = 0.04 * bump(f, 0, 0.05, 0.06, 0.16) * calm; P.rx = 0.035; P.y = 0.012 * sin(t * 2.1) * calm; F.look = 0.35; F.up = -0.7; F.mood = 'idle';
  }
  function walk(t, m) {
    if (m < 0.01) return; const v = speed ?? m * WALK, k = min(1, m * 1.5), long = v * STEP, a = shuffle((t / STEP) * long, long, min(1, k), 0.2 * k), c = cos(a - 0.9);
    // He holds the ring up like a skirt and waddles; it swings against him. Is there a speck on the left? On the right?
    const g = t * 0.62, side = sin(TAU * g) > 0 ? 1 : -1, peer = soft(abs(sin(TAU * g)) * 2.2) * k; P.fx = P.fz = 0; P.Y *= 1 - k; P.Y += 0.1 * k * sin(a); P.AL = P.AR = mix(REST, 1.42, k); P.rx = (0.06 + 0.07 * peer) * k; P.rz = 0.125 * k * c; P.x = -0.17 * k * c; P.y = 0.09 * k * abs(sin(a - 0.9)) - 0.04 * k; P.s = mix(RING, 1.8, k) + 0.06 * k * abs(cos(a)); P.tz = -0.09 * k * cos(a - 1.7); P.lv = mix(0.4, 0, k); P.ry = 0.05 * k * sin(a) + 0.26 * side * peer; P.key = -t * 3; P.RL = 0.3 * sin(a) * k; P.RR = -0.3 * sin(a) * k; P.lid = 0.03 * k * abs(sin(a)); F.look = mix(F.look, 0.9 * side * peer, k); F.up = -0.3 - 0.6 * peer; if (peer > 0.6) F.mood = 'grit';
  }

  function aim(st) {
    const { time: t = 0, phase: k = 'idle', move: m = 0, flash = 0, mode = '', reduce = false } = st, extra = st.extra ?? {}, p = clamp(st.p ?? 0), calm = reduce ? 0.35 : 1;
    P = fresh(); P.t = t; P.calm = calm; F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0, flinch: 0, k: 1, nut: null, L: null, R: null, pinL: null, pinR: null, bed: null, pal: null };
    ticking(t, calm); const tick = mode === 'tick', s = (LEN[k === 'act' ? extra.act : k + (tick ? 'tick' : '')] ?? 1) * p;
    if (k === 'idle') { walk(t, m); if (flash > 0.42) F.mood = 'stun'; P.rx -= 0.12 * clamp(flash); }
    else if (k === 'notice') notice(s);
    else if (k === 'wind') (tick ? raiseHand : wind)(s, t); else if (k === 'strike') (tick ? tickTock : sweep)(s, t); else if (k === 'recover') (tick ? exact : sits)(s, t);
    else if (k === 'laugh') laugh(p, t); else if (k === 'gasp') gasp(p); else if (k === 'panic') panic(p, t); else if (k === 'ouch') ouch(p); else if (k === 'stun') dizzy(p, t);
    else if (k === 'act') (({ disarmed, surrender, helps, fidget })[extra.act] ?? nod)(s, t, p); else if (k === 'die') dies(s, t);
    else if (k === 'sleep') { const b = sin(t * 1.7); P.s = 0.95 + 0.04 * b; P.y = -0.12 + 0.03 * b; P.rx = 0.09; P.Y = 0; arms(1.2); F.mood = 'sleepy'; }
    else if (k === 'held') { P.Y = 0; P.y = 1.1; P.hang = 1; P.rz = 0.2 * sin(t * 5); P.s = 2.3 + 0.2 * sin(t * 11); P.p0 = 0.6 * sin(t * 15); P.p1 = -P.p0; P.AL = 0.6 + 0.5 * sin(t * 13); P.AR = 0.6 - 0.5 * sin(t * 13); F.mood = 'shock'; }
    else if (k === 'thrown') { P.Y = -t * 9; P.y = 1.6; P.hang = 1; P.rx = t * 7; P.lv = 1; P.s = 2.6; arms(0.3); F.mood = 'shock'; }
  }

  // ---- Something falls out from under his lid, and he goes on ticking. Tink. A speck! He stares at it. He leans over. It is really there.
  function notice(s) {
    P.Y *= 1 - soft(s / 0.3); P.ry = 0; nutIn(s); lidPop(s); go(s, [[0.6, { rx: 0.035 }], [0.7, { rx: -0.13, y: 0.13, s: 1.95 }, 'out'], [0.9, { rx: -0.05, y: 0, s: RING }], [1.12, { rx: 0.2, z: 0.12, ry: 0.2 }], [1.45, { rx: 0.22 }], [1.7, { rx: 0.06, z: 0, ry: 0 }]]); P.fx = P.fz = 0; P.lid += 0.14 * bump(s, 0.62, 0.72, 0.76, 0.95);
    face([[0, 'idle', -0.4, 0.2], [0.1, 'wink', -0.4, 0.4], [0.28, 'idle', -0.3, 0], [0.64, 'shock', 0.35, -1], [1.0, 'grit', 0.4, -1, 0.7], [1.2, 'sniff', 0.4, -1], [1.45, 'angry', 0.2, -0.3]], s); F.brow = s < 0.62 ? 0 : s < 1.0 ? 0.8 : -0.5;
  }
  // ---- Clean sweep. Arm one, arm two, down with the ring. Then five ticks backwards, like a clock being wound.
  const COCK = 1.3;
  function wind(s, t) {
    P.Y = P.ry = 0; nut(); P.fx = P.fz = 0; go(s, [[0.12, { AR: null }], [0.24, { AR: 0 }, 'back'], [0.42, { AL: null }], [0.54, { AL: 0 }, 'back'], [0.72, { s: null }], [0.84, { s: LOW }, 'slam'], [0.26, { rz: 0.05 }]].sort((a, b) => a[0] - b[0])); go(s, [[0.24, { rz: 0.06 }], [0.4, { rz: 0 }], [0.56, { rz: -0.06 }], [0.72, { rz: 0, y: 0.08 }], [0.86, { y: -0.1 }, 'in'], [1.0, { y: 0 }]]);
    const n = part(s, 0.95, 1.75) * 5, i = floor(min(4.999, n)), e = soft((n - i) / 0.4); P.Y = (COCK / 5) * (s < 0.95 ? 0 : i + e); P.ry = 0.35 * P.Y; P.key = PI / 4 * (P.Y / COCK) * 5; P.lid = 0.05 * (s > 0.95 && s < 1.75 ? bump(n - i, 0, 0.2, 0.25, 0.6) : 0);
    const hold = soft((s - 1.75) / 0.35), wh = part(s, 1.75, 2.5); P.Y += 0.12 * hold; P.y -= 0.13 * hold; P.rx = -0.02 - 0.05 * hold; P.shake = 1.1 * hold; P.RL = P.RR = 5 * wh * wh; P.w0 = P.w1 = 0.1 + 0.2 * hold; F.glow = 0.55 * hold; face([[0, 'grit', 0.2, -0.2], [0.72, 'angry', 0, 0], [0.95, 'smug', 0.5, 0], [1.8, 'manic', 0.2, 0]], s); F.brow = -0.4;
  }
  const FULL = 2 * TAU, round1 = (s) => (s < 1.5 ? COCK + 0.12 - (FULL + COCK + 0.12 - 0.906) * (s / 1.5) ** 1.8 : -FULL + 0.906 * (1 - part(s, 1.5, CLONK)) ** 2), spun = (u) => -FULL * (1 - (1 - clamp(u)) ** 2);
  function sweep(s, t) {
    arms(0); P.fx = P.fz = 0; P.s = LOW; P.Y = round1(s); P.y = -0.13 + 0.06 * soft(s / 0.4); P.rx = -0.07; P.RL = P.RR = 5 - 24 * s; P.w0 = P.w1 = 0.3; const v = min(1, s / 1.2), a = -P.Y, up = 1 - soft((s - 1.5) / 0.1); P.rx += 0.075 * v * sin(a + PI / 2) * up; P.rz = -0.075 * v * cos(a + PI / 2) * up; P.ry = (0.48 - 0.75 * soft(s / 0.5)) * up; P.shake = 0.5 * v * up; P.lid = 0.05 * v * abs(sin(s * 23)) * up;
    // The nut is gone before the first lap is half round. It will be back.
    const h = s - HITNUT; const o = 1 - exp(-5 * h); if (h < 0) nut(); else if (h < 0.8) nut(V(NUT[0] + 0.7 * o, NUT[1] + 19 * h, NUT[2] + 2.1 * o), Q(19 * h, 7 * h, 0));
    // Brake! One pin jumps, its log swings in, bites into the ring, and the swing goes where it can: into him.
    const b = part(s, 1.5, CLONK); P.AL = WEDGE * b * b; P.uL = 0.36 * soft((s - 1.48) / 0.08); if (s > 1.5) { P.RL = P.RR = -31 - 5 * part(s, 1.5, 1.9); P.RL = -31; } P.tz = 0.05 * bump(s, 1.6, 1.64, 1.66, 2.0); spins(s - CLONK);
    face([[0, 'rage', 0.1, 0], [0.7, 'manic', 0, 0], [1.42, 'grit', 0, 0], [1.56, 'shock', 0.6, 0], [1.75, 'stun', 0, 0]], s); F.glow = 0.5 * (1 - soft((s - 1.3) / 0.2)); F.brow = s < 1.5 ? -0.6 : 0.8;
  }
  // The post turns inside the ring like a top, his boots run after it. d: seconds since the clonk.
  function spins(d) { if (d < 0) return; const u = d / 1.3, r = d < 1.3 ? 1 : 0; P.ry = d < 1.3 ? spun(u) : 0; P.fy = d < 1.45 ? max(-FULL, spun((d - 0.09) / 1.3)) : 0; if (d >= 1.3 && r === 0 && d < 1.45) P.fy += FULL; const w = soft(d / 0.15) * (1 - soft((d - 1.15) / 0.2)), a = d * 15; P.rx = -0.05 + 0.13 * w * cos(a); P.rz = 0.13 * w * sin(a); P.y = 0.03 + 0.06 * w; const q = d * 34; P.y0 = w * (0.07 + 0.2 * max(0, sin(q))); P.y1 = w * (0.07 + 0.2 * max(0, -sin(q))); P.p0 = 0.3 * w * sin(q); P.p1 = -0.3 * w * sin(q); }
  // He sits. The world turns a little longer. And then something small comes back from very far up.
  const LEAN = 0.32, SEAT = 0.008 - under(Q(-LEAN)) - STAND;
  function sits(s, t) {
    P.s = LOW; P.Y = 0; P.fx = P.fz = 0; P.AR = 0; P.AL = WEDGE; P.uL = 0.36; P.RL = -31; P.RR = -36; P.lv = 0.35; P.key = 0; P.ry = 0; spins(s + LEN.strike - CLONK); const down = part(s, 0.55, 0.78), sit = s < 3.35 ? 1 : 0;
    if (s >= 0.52) { P.y = 0.03 * (1 - down) + SEAT * down * down; P.rx = -LEAN * down; P.rz = 0; }
    // The boots shoot out in front of him, under the ring, heels on the floor and toes up. The ring stays in the air a moment longer, then its back meets the floor and its front lies on his shins.
    const out = soft(part(s, 0.52, 0.7)) * (1 - soft((s - 3.3) / 0.2)), toes = soft(part(s, 0.62, 0.8)) * (1 - soft((s - 3.22) / 0.13)), hop = 1.4 * out * (1 - out); if (s >= 0.52) { P.sit = sit ? soft(down * 2) : out; both({ z: 3.62 * out, x: 0.1 * out, p: -1.24 * toes, y: s > 3 ? hop * 0.5 : 0, w: 0.1 + 0.03 * out }); const wag = bump(s, 0.95, 1.1, 1.6, 1.8); P.w0 += 0.16 * sin(t * 6) * wag; P.w1 += 0.16 * sin(t * 6 + 1.6) * wag; const c = bump(s, 0.7, 0.85, 1.35, 1.8); P.rz = 0.06 * sin(t * 5) * c; P.rx += 0.03 * cos(t * 5) * c; P.dizzy = c; }
    go(s, [[0.4, { s: LOW, tx: 0 }], [0.6, { s: 2.25, tx: -0.1 }, 'out'], [0.7, { s: 2.25 }], [0.9, { s: 0.98 }, 'in'], [0.98, { s: 1.08 }, 'out'], [1.06, { s: 0.98 }, 'in'], [3.2, { s: 0.98, tx: -0.1 }], [3.34, { s: 2.3, tx: 0 }, 'out'], [3.5, { s: 2.3 }], [3.64, { s: LOW }, 'in']]);
    // Tink. On the lid, and then exactly where it was.
    const hit = 2.05, top = V(0.6, TOP + 0.42, 0.5).applyQuaternion(Q(-LEAN)).add(V(0, STAND + SEAT + 0.2, 0)), f = part(s, hit, 2.6), g = s - 2.6; if (s > 1.8 && s < hit) nut(top.clone().setY(top.y + 38 * (hit - s)), Q(9 * s, 0, 4 * s)); else if (s >= hit && f < 1) { const at = top.clone().lerp(spot, f); at.y += 13 * f * (1 - f); at.x += 0.9 * sin(PI * f); nut(at, Q(TAU * 2 * f, 0, 0).multiply(flatNut)); } else if (g >= 0) { const w = 0.5 * exp(-g * 5) * (g < 0.8 ? 1 - g / 0.8 : 0), q = Q(w * cos(g * 26), 0, w * sin(g * 26)).multiply(flatNut), at = spot.clone(); at.y = 0.0 + max(0, 1.6 * bump(g, 0, 0.09, 0.09, 0.2) * 0.3) - lowest(hull('nut'), q); nut(at, q); }
    P.lid += 0.18 * bump(s, 5.36, 5.42, 5.44, 5.56); P.y += 0.05 * bump(s, 5.36, 5.42, 5.44, 5.58); P.rx += 0.1 * bump(s, hit, hit + 0.05, hit + 0.07, hit + 0.35); P.lid += -0.03 * bump(s, hit, hit + 0.02, hit + 0.03, hit + 0.12) + 0.12 * bump(s, hit + 0.05, hit + 0.1, hit + 0.12, hit + 0.3);
    const lean = bump(s, 2.75, 3.05, 3.2, 3.35); P.rx += 0.16 * lean; P.shake = 0.9 * lean;
    // Up. Shakes the log loose, bangs the pin home, folds up. Never happened.
    if (s >= 3.2) go(s, [[3.2, { y: P.y, rx: P.rx }], [3.38, { y: 0.5, rx: 0.08 }, 'out'], [3.58, { y: 0, rx: 0.02 }, 'in']]);
    go(s, [[3.75, { AL: WEDGE, uL: 0.36, AR: 0 }], [3.95, { AL: 0.2 }, 'in'], [4.05, { uL: 0.5 }], [4.12, { uL: 0 }, 'slam'], [4.3, { AL: 0.2, AR: 0, s: LOW }], [4.5, { AL: REST, AR: REST }, 'back'], [4.6, { s: RING }, 'back']]); const pull = bump(s, 3.65, 3.75, 3.85, 3.97); P.ry = -0.22 * pull; P.rz += 0.09 * pull; const prim = bump(s, 4.55, 4.75, 5.3, 5.5); P.ry -= 0.3 * prim; P.rx = mix(P.rx, -0.07, prim); if (s > 4.62) nutHome(spot, (s - 4.62) / 0.8);
    face([[0, 'stun', 0, 0], [0.8, 'dazed', sin(t * 5), cos(t * 5)], [1.75, 'stun', 0.2, 1, 0.6], [1.9, 'shock', 0.2, 1], [2.05, 'stun', 0, 0], [2.3, 'shock', 0.35, -0.4], [2.62, 'shock', 0.4, -1, 0.6], [2.95, 'grit', 0.4, -1], [3.3, 'angry', 0.2, 0], [3.7, 'grit', 0.7, -0.5], [4.2, 'grit', 0, 0], [4.62, 'sniff', -0.7, 0.4], [5.4, 'shock', 0, 0.5, 0.5], [5.52, 'idle', 0, 0]], s); F.brow = s > 2.3 && s < 2.95 ? 1 : s > 2.95 && s < 4.5 ? -0.8 : 0;
  }

  // ---- Tick, tock. Here he is the clock: six exact ticks, each one a blow. And then the whole half hour back at once.
  function raiseHand(s) { P.Y = P.ry = 0; P.fx = P.fz = 0; nut(); go(s, [[0.1, { AL: null, AR: null }], [0.25, { AL: 0, AR: 0 }, 'back'], [0.4, { s: null, y: 0.06 }], [0.52, { s: LOW, y: -0.08 }, 'slam'], [0.7, { y: 0 }], [1.2, { rx: 0 }]]); P.ry = 0.25 * soft((s - 0.6) / 0.3); P.lid = 0.06 * bump(s, 0.95, 1, 1.02, 1.12); face([[0, 'grit', 0, 0], [0.6, 'smug', 0.3, 0], [0.9, 'smug', -0.7, 0.2]], s); }
  const TICK = 0.36, SIXTH = PI / 6;
  function tickTock(s, t) {
    arms(0); P.s = LOW; P.fx = P.fz = 0; const n = min(5.999, s / TICK), i = floor(n), e = soft((n - i) / 0.2), f = n - i; P.Y = -SIXTH * (i + e); P.key = -(PI / 4) * (i + e); P.ry = 0.25; P.rz = (i % 2 ? 1 : -1) * 0.07 * mix(-1, 1, e); P.lid = 0.05 * bump(f, 0, 0.12, 0.16, 0.45); P.y = 0.05 * bump(f, 0, 0.1, 0.12, 0.4); F.look = i % 2 ? 0.7 : -0.7; F.mood = 'smug';
    const w = s - 6 * TICK; if (w > 0) { const hold = part(w, 0, 0.3), b = part(w, 0.34, 0.64); P.rz *= 1 - soft(w / 0.1); P.Y = -PI - 0.14 * soft(hold) + (PI + 0.14 + 0.2) * b ** 1.4; P.ry = 0.25 + 0.2 * soft(hold) - 0.6 * soft(b); P.shake = 1.1 * hold * (1 - b); P.y = -0.12 * soft(hold) * (1 - b); P.RL = P.RR = 6 * b; F.look = 0; F.mood = w < 0.32 ? 'manic' : w < 0.7 ? 'bellow' : 'grit'; F.glow = 0.5 * soft(hold) * (1 - b); }
    // The nut goes with the first tick that meets it.
    const hitT = 2 * TICK + 0.05, h = s - hitT; if (h < 0) nut(); else { const o = toss(h, spot, V(-3.2, 0, 5.6), 9, 0.9, hull('nut'), flatNut, 16); nut(o.at, o.q); }
  }
  // One hair too far. He closes one eye, and puts it right. One hair back.
  function exact(s) { P.fx = P.fz = 0; P.ry = -0.15; arms(0); P.s = LOW; go(s, [[0.45, { Y: 0.2 }], [0.52, { Y: 0.05 }], [0.95, { Y: 0.05 }], [1.02, { Y: -0.03 }], [1.4, { Y: -0.03 }], [1.46, { Y: 0 }]]); if (s <= 0.45) P.Y = 0.2; go(s, [[1.6, { AL: 0, AR: 0, s: LOW }], [1.8, { AL: REST, AR: REST }, 'back'], [1.95, { s: RING }, 'back']]); go(s, [[0.3, { rx: 0.1, rz: -0.09 }], [1.35, { rx: 0.1, rz: -0.09 }], [1.6, { rx: -0.05, rz: 0, ry: 0 }]]); { const lie = V(-3.2, NUT[1], 5.6); s < 1.95 ? nut(lie) : nutHome(lie, (s - 1.95) / 0.75); } P.lid += 0.18 * bump(s, 2.64, 2.7, 2.72, 2.84); face([[0, 'grit', 0.8, -0.3], [0.4, 'wink', 0.9, -0.2], [1.5, 'smug', 0.5, 0.3], [2.68, 'shock', 0, 0.5, 0.5], [2.82, 'idle', 0, 0]], s); P.y = 0.05 * bump(s, 1.46, 1.55, 1.6, 1.75); }

  // ---- laugh: the ring clatters up and down on its rails, the logs flap like the elbows of somebody who holds his belly
  function laugh(p, t) { const a = t * 9.2, h = abs(sin(a)), on = soft(p / 0.08) * (1 - soft((p - 0.92) / 0.08)); P.Y = 0.1 * sin(a) * on; P.ry = 0; P.s = RING - 0.35 * on + 0.75 * h * on; P.AL = P.AR = REST - 0.15 * on + 0.45 * (h - 0.5) * on; P.y = (0.13 * h - 0.07) * on; P.rx = (-0.13 + 0.05 * sin(a * 2)) * on; P.rz = 0.05 * sin(a) * on; P.lid = 0.22 * h * h * on; P.lt = 0.09 * h * on; P.tz = 0.09 * sin(a + 0.7) * on; P.p0 = -0.25 * max(0, sin(a)) * on; P.p1 = -0.25 * max(0, -sin(a)) * on; P.RL = 0.8 * h; P.RR = -0.8 * h; F.mood = p < 0.94 ? 'haha' : 'chuckle'; F.up = 0.4; F.look = 0; }
  // ---- the fright: his ring slides down round his boots like a pair of trousers. He pulls it up again.
  function gasp(p) { P.Y = 0; P.ry = 0; const up = bump(p, 0, 0.1, 0.55, 0.8); P.y = 0.27 * up; P.rx = -0.1 * up; go(p, [[0.12, { s: null, AL: null, AR: null }], [0.26, { s: 0.82, AL: 0.45, AR: 0.45 }, 'in'], [0.34, { s: 0.98 }, 'out'], [0.42, { s: 0.82 }, 'in'], [0.72, { s: 0.82 }], [0.9, { s: 1.82, AL: REST, AR: REST }, 'back'], [1, { s: RING }]]); P.lid = 0.3 * bump(p, 0, 0.1, 0.2, 0.4); P.lt = 0.12 * bump(p, 0, 0.1, 0.2, 0.4); face([[0, 'shock', 0, 0.4], [0.45, 'shock', 0, -1], [0.72, 'grit', 0.7, 0], [0.9, 'sniff', 0, 0]], p); F.brow = p < 0.7 ? 1 : 0; }
  function panic(p, t) { const on = soft(p / 0.1) * (1 - soft((p - 0.86) / 0.14)), a = p * TAU * 2, q = t * 22; P.Y = -TAU * 2 * soft(p); P.ry = 0.55 * sin(a * 1.5) * on; P.fy = 0.4 * sin(a * 1.5 - 0.5) * on; P.AL = REST - (0.55 + 0.4 * sin(q * 0.5)) * on; P.AR = REST - (0.55 - 0.4 * sin(q * 0.5)) * on; P.s = RING + (0.5 + 0.35 * sin(q * 0.5)) * on; P.y0 = (0.05 + 0.32 * max(0, sin(q))) * on; P.y1 = (0.05 + 0.32 * max(0, -sin(q))) * on; P.y = 0.1 * abs(sin(q)) * on; P.rz = 0.09 * sin(q) * on; P.rx = 0.07 * cos(a) * on; P.tx = 0.08 * sin(q * 0.5) * on; P.lid = 0.12 * abs(sin(q)) * on; P.key = -t * 9; F.mood = 'shock'; F.look = sin(t * 9); F.up = 0; F.brow = 1; }
  function ouch(p) { const h = bump(p, -0.02, 0.07, 0.16, 1); P.Y = 0; P.fx = P.fz = 0; P.rx = -0.33 * h; P.z = -0.34 * h; P.ry = 0.12 * h; P.p0 = -0.16 * h; P.p1 = -0.22 * h; P.s = RING + 0.3 * bump(p, 0.02, 0.18, 0.2, 0.6); P.AL = REST - 0.75 * bump(p, 0, 0.18, 0.25, 0.9); P.AR = REST - 0.6 * bump(p, 0.03, 0.22, 0.3, 0.95); P.lid = 0.25 * bump(p, 0.02, 0.14, 0.18, 0.5); P.lt = -0.14 * bump(p, 0.02, 0.14, 0.18, 0.5); F.mood = p < 0.7 ? 'stun' : 'grit'; F.flinch = -h; F.look = F.up = 0; }
  // ---- dizzy: he keeps the ring up with his hips, round and round, like a hoop
  function dizzy(p, t) { const on = soft(p / 0.12) * (1 - soft((p - 0.86) / 0.13)), a = t * 5.6; P.Y = -(t * 5.6) * 0.0 - TAU * soft(p); P.ry = 0; P.fx = P.fz = 0; P.x = 0.2 * cos(a) * on; P.z = 0.16 * sin(a) * on; P.rz = 0.12 * cos(a) * on; P.rx = -0.1 * sin(a) * on; P.lv = 0; P.tx = 0.13 * cos(a - 0.5) * on; P.tz = 0.13 * sin(a - 0.5) * on; P.ox = -0.12 * cos(a) * on; P.oz = -0.1 * sin(a) * on; P.s = 1.8 + 0.12 * sin(a * 0.5); P.s = mix(RING, P.s, on); P.AL = P.AR = REST - 0.55 * on; P.lt = 0.1 * sin(a) * on; P.lid = 0.05 * on; P.dizzy = on; F.mood = p < 0.15 ? 'stun' : 'dazed'; F.look = cos(a) * on; F.up = sin(a) * on; }
  function nod(s, t, p) { P.rx = 0.12 * abs(sin(p * PI * 4)); F.mood = 'smug'; }

  // ---- Idle, two things. The speck must lie right: one hair, no, one hair more. So. And folding up he sweeps it across the room.
  // Then the logs: this one hangs a finger lower. Now that one does. Now both.
  const nutAt = (s) => { const lie = V(6.6, NUT[1], 3.2); s < 7.95 ? nut(lie) : nutHome(lie, (s - 7.95) / 0.85); };
  function fidget(s, t) {
    P.ry = 0; if (s < 5) { lidPop(s);
      const REACH = [-0.53, -1.5], q = bump(s, 0.3, 0.85, 3.95, 4.15), tap = (a) => bump(s, a, a + 0.1, a + 0.12, a + 0.3), T1 = 1.35, T2 = 2.55, d1 = 0.16 * soft((s - T1) / 0.1), d2 = 0.1 * soft((s - T2) / 0.08), dir = V(-0.4, 0, 0.92); const k = soft(s / 0.4); P.Y = mix(P.Y * (1 - k), REACH[0], q); P.s = mix(RING, 0.83, q); P.AR = mix(REST, 0.6, q); go(s, [[0.4, { AL: null }], [0.95, { AL: REACH[1] - 0.1 }], [3.95, { AL: REACH[1] - 0.1 }], [4.12, { AL: 0.1 }, 'in'], [4.4, { AL: REST }, 'back']]); P.AL += 0.17 * (tap(T1) + tap(T2)) + 0.05 * q * 0;
      P.rx = 0.1 * q; P.ry = 0.2 * q; const cock = bump(s, 1.7, 1.9, 2.3, 2.45) - bump(s, 2.85, 3.05, 3.3, 3.45); P.rz = 0.11 * cock; P.lv = 0.2; P.shake = 0.3 * (bump(s, 1.1, 1.2, 1.35, 1.4) + bump(s, 2.35, 2.45, 2.55, 2.6)); P.y = 0.07 * bump(s, 3.4, 3.5, 3.55, 3.7);
      const gone = s - 4.03, base = spot.clone().addScaledVector(dir, d1 + d2 - 0.26); if (s < 1.25) nutIn(s); else if (gone < 0) nut(base.lerp(spot, 1 - soft((s - T1) / 0.1)), Q(0, 0.3 + 1.2 * d1 - 2 * d2, 0)); else { const o = toss(gone, base, V(6.6, 0, 3.2), 7, 0.8, hull('nut'), flatNut, 18); nut(o.at, o.q); }
      face([[0, 'idle', -0.4, 0.2], [0.66, 'shock', 0.4, -1], [0.95, 'grit', 0.4, -1, 0.7], [1.7, 'sniff', 0.4, -1], [2.45, 'grit', 0.4, -1, 0.7], [2.9, 'idle', 0.4, -1], [3.35, 'smug', 0.1, 0], [4.0, 'smug', 0.1, 0], [4.12, 'shock', 0.9, 0], [4.55, 'sniff', -0.8, 0.3]], s);
    } else {
      // Shoulders up, both logs level, very proud. Clunk: the left one. He heaves it up. Clunk: the right one. Up. Level at last ... clunk, clunk. He lets them.
      const fall = (a) => soft((s - a) / 0.13), up = (a) => soft((s - a) / 0.28), L = fall(5.5) - up(6.12) + fall(7.45), R = fall(6.44) - up(6.98) + fall(7.45), back = soft((s - 8.5) / 0.4), on = soft((s - 5) / 0.35) * (1 - back); nutAt(s); P.Y = 0; P.AL = P.AR = mix(REST, 0.12, on); P.dL = mix(0, -0.2 + 0.44 * L, on); P.dR = mix(0, -0.2 + 0.44 * R, on);
      const heave = bump(s, 6.08, 6.22, 6.3, 6.42) - bump(s, 6.94, 7.08, 7.16, 7.28), lop = (L - R) * on, tired = soft((s - 7.48) / 0.14) * (1 - back); P.rz = -0.15 * lop + 0.06 * heave; P.tz = -0.07 * lop; P.lv = 0.6; P.x = 0.16 * lop; P.fx = P.fz = 0; P.s = mix(RING, 1.86, on) - 0.32 * tired; P.y = 0.1 * abs(heave) + 0.05 * on * (1 - tired) - 0.12 * bump(s, 7.6, 7.9, 8.3, 8.8); P.rx = -0.05 * on * (1 - tired) + 0.17 * bump(s, 7.62, 7.9, 8.3, 8.8); P.ry = 0.16 * lop; P.lid = 0.07 * bump(s, 8.0, 8.08, 8.2, 8.45);
      face([[5, 'smug', 0, 0.2], [5.54, 'shock', 0.5, 0], [5.72, 'grit', 1, -0.6], [6.36, 'smug', 0.2, 0], [6.5, 'shock', -0.4, 0], [6.66, 'grit', -1, -0.6], [7.2, 'smug', 0, 0.2], [7.47, 'stun', 0, 0, 0.7], [7.72, 'dazed', 0, -0.8], [8.0, 'yawn', 0, -0.5, 0.6], [8.55, 'idle', 0.3, -0.7]], s);
    }
  }

  // ---- a loose log rolls on a curve round a point far out on its own line, so its stump goes farther than its tip. d: seconds since it came off
  // The left one ends in front of him, lying across; the right one swings right round, is thrown out and ends with its cap to the front. far, turn, thrown out by x, z. a0: the way it points when it comes off
  const PATH = { L: [8, -0.3, 0, 0], R: [-2.2, -1.3, -2.2, 0.2] };
  function loose(side, d, a0, y0, y1 = 6) { const [far, turn, dx, dz] = PATH[side], e = 1 - (1 - clamp((d - 0.06) / 1.5)) ** 2.2, a = a0 + turn * e, sg = side === 'L' ? 1 : -1, c = cos(a0), n = sin(a0); F[side] = { at: V((ELBOW + far) * c - far * cos(a) + dx * e, bounce(d, y0, y1, STUD, 0.3), (ELBOW + far) * n - far * sin(a) + dz * e), q: Q(0, side === 'L' ? -a : PI - a, 0), spin: (sg * -turn * e * (far - 2.2)) / STUD }; P['off' + side] = 1; }
  const pinOff = (side, d, a) => { const from = V(ELBOW * cos(a), 1.6, ELBOW * sin(a)), o = toss(d, from, side === 'L' ? pinL : pinR, 9, 1.0, hull('latch' + side), side === 'L' ? lieL : lieR, 17); F['pin' + side] = o; };
  const A2 = 0.5, OFF2 = 3.25; // where the second log points when it comes off, and when
  function disarmed(s, t) {
    P.fx = P.fz = 0; P.ry = 0; P.Y = 0; P.AL = 0; P.AR = 0; P.s = LOW; P.key = 0; nutIn(s); lidPop(s); loose('R', s, PI, LOW); pinOff('R', s, PI); P.lv = 0.3;
    P.rz = -0.13 * bump(s, 0, 0.08, 0.14, 0.5); P.s = LOW + 0.0; P.ry = -0.4 * bump(s, 0.28, 0.5, 1.0, 1.25); P.rx = 0.03;
    // On with one. The log is heavy and there is nothing on the other side: it drags him about like a badly loaded wheel.
    go(s, [[1.2, { Y: 0 }], [1.62, { Y: 0.75 }], [1.72, { Y: 0.8 }], [2.35, { Y: -2.5 }, 'in'], [2.5, { Y: -2.75 }, 'out'], [2.62, { Y: -2.7 }], [3.12, { Y: -A2 }, 'in'], [3.2, { Y: -A2 + 0.05 }, 'out']]); go(s, [[1.2, { s: LOW }], [1.5, { s: 1.85 }], [3.25, { s: 1.85 }], [4.2, { s: 1.85 }], [4.35, { s: LOW }, 'in']]); const pull = bump(s, 1.6, 1.95, 3.1, 3.4), a = -P.Y; P.rx = 0.03 + 0.17 * pull * sin(a); P.rz -= 0.17 * pull * cos(a); P.x = 0.3 * pull * cos(a); P.z = 0.3 * pull * sin(a); P.lv = mix(0.3, 0.05, pull); P.RL = -8 * soft((s - 1.6) / 1.6); const tilt = pull * 0.9; P.y0 = 0.22 * tilt * max(0, cos(a)) ; P.y1 = 0.22 * tilt * max(0, -cos(a)); P.shake = 0.5 * bump(s, 1.3, 1.6, 1.7, 1.8);
    if (s >= OFF2) { const d = s - OFF2; loose('L', d, A2, 1.85, 5); pinOff('L', d, A2); P.rz += 0.16 * bump(d, 0, 0.1, 0.15, 0.6); P.rx -= 0.1 * bump(d, 0, 0.1, 0.15, 0.6); }
    // And now with the two empty forks, three times round, as hard as he can.
    const e = part(s, 4.45, 5.85); P.Y += -3 * TAU * (e < 0.8 ? (e / 0.8) ** 1.6 * 0.86 : 0.86 + 0.14 * (1 - (1 - (e - 0.8) / 0.2) ** 2)) + (e >= 1 ? 3 * TAU : 0); P.Y += A2 * soft(e) * 1; const v = bump(e, 0, 0.4, 0.8, 1); P.rx += 0.05 * v * sin(s * 20); P.rz += 0.05 * v * cos(s * 20); P.shake += 0.6 * v; P.rx += -0.08 * bump(s, 5.8, 5.95, 6.15, 6.3) + 0.15 * bump(s, 6.3, 6.5, 6.75, 6.95); P.ry = P.ry + 0.2 * bump(s, 6.3, 6.5, 6.75, 6.9); P.y += 0.05 * bump(s, 5.86, 5.95, 6.0, 6.15);
    face([[0, 'stun', -0.6, 0], [0.18, 'shock', -1, -0.2], [0.95, 'shock', -0.3, 0], [1.2, 'angry', 0.6, 0], [1.75, 'rage', 0.3, 0], [2.0, 'shock', 0.6, 0], [2.5, 'grit', -0.4, 0], [2.75, 'shock', 0, 0], [3.27, 'stun', 0.6, 0], [3.45, 'shock', 1, -0.2], [4.15, 'grit', 0, 0], [4.45, 'rage', 0, 0], [5.88, 'smug', 0, 0.2], [6.35, 'stun', 0.4, -1, 0.5], [6.6, 'shock', 0.4, -1, 0.7], [6.85, 'shock', 0.9, 0], [7.08, 'shock', -0.9, 0], [7.26, 'shock', 0, 0]], s); F.brow = s > 6.4 ? 1 : 0; F.glow = 0.3 * v;
  }
  const without = () => { P.fx = P.fz = 0; P.Y = P.ry = 0; P.key = 0; arms(0); nut(); loose('L', 9, A2, 1); loose('R', 9, PI, 1); pinOff('L', 9, A2); pinOff('R', 9, PI); };
  // ---- He pulls the ring up until it hides his eyes, like a child in a barrel. Only the mouth is there, and it trembles. A hand's width down. Left, right. Nobody. Then click by click.
  function surrender(s) {
    without(); const HIDE = 3.68, PEEK = 3.02, n = part(s, 3.15, 4.2) * 6, i = floor(min(5.999, n)), down = s < 3.15 ? 0 : (i + soft((n - i) / 0.35)) / 6; P.s = LOW; go(s, [[0.12, { s: LOW - 0.08 }], [0.42, { s: HIDE }], [1.35, { s: HIDE }], [1.75, { s: PEEK }], [2.42, { s: PEEK }], [2.55, { s: HIDE }]]); if (down > 0) P.s = mix(HIDE, LOW, down);
    const hid = soft((s - 0.3) / 0.2) * (1 - soft((s - 3.0) / 0.9)), peek = bump(s, 1.35, 1.75, 2.42, 2.55); P.y = -0.13 * soft(s / 0.4) + 0.05 * down; P.rx = 0.04 * hid + 0.07 * down; P.w0 = P.w1 = 0.1 - 0.16 * hid; P.x0 = P.x1 = -0.1 * soft(s / 0.4); const bout = soft(0.5 + 1.6 * sin(s * 5.2 - 1.2)); P.shake = 1.05 * hid * (1 - 0.75 * peek) * bout; P.ry = peek * 0.12 * sin((s - 1.75) * 9); P.tz = 0.022 * hid * sin((s - 0.04) * 60) * (1 - peek) * bout; P.lt = 0;
    F.mood = 'shock'; F.k = 0.75; F.brow = 1; F.up = -0.1; F.look = 0; if (peek > 0.5) F.look = 0.95 * sin((s - 1.72) * 8.5); if (hid > 0.5 && peek < 0.3) { F.mood = 'stun'; F.k = 0.8; } if (s > 2.95) { F.mood = 'shock'; F.k = 0.65; F.up = s > 4.15 ? -0.8 : 0.1; }
  }
  // ---- Later. One log is back on, and there is a garden. He walks backwards, so that he can keep an eye on his rows. Perfect rows. But that hole there, in the middle!
  // Stop. Log up, two steps back, he leans over the bed, one stud goes into the one crooked hole. So. And on. The little one walks backwards too, because he does, and drops the seeds.
  const way = (s) => { const o = { w: 0 }; track(o, s, [[2.2, { w: 2.6 }, 'lin'], [2.62, { w: 2.6 }], [3.12, { w: 1.5 }], [4.35, { w: 1.5 }], [4.75, { w: 1.72 }, 'in'], [6, { w: 3 }, 'lin']]); return o.w * PITCH; };
  function helps(s, t) {
    without(); F.nut = F.L = F.pinL = null; F.R = F.pinR = { gone: true }; P.offL = 0; const w = way(s), a = shuffle(-w, PITCH, 1, 0.2), c = cos(a - 0.9), busy = bump(s, 2.2, 2.45, 4.0, 4.4), lift = bump(s, 2.5, 2.75, 3.1, 3.24) + 0.7 * bump(s, 3.62, 3.76, 3.86, 4.05), press = bump(s, 3.18, 3.25, 3.5, 3.62), nods = bump(s, 3.86, 3.96, 3.98, 4.08) + bump(s, 4.1, 4.2, 4.22, 4.34);
    P.AR = 0; P.s = STUD + BED.soil - 0.1 + 0.5 * lift - 0.05 * press; P.lv = 0; P.tz = 0.1 * lift; P.RL = -w / STUD; P.fx = P.fz = 0; P.key = -w * 1.5; P.Y = 0.05 * press * sin((s - 3.2) * 24);
    P.rz = -0.04 + 0.1 * c * (1 - busy) - 0.2 * busy + 0.1 * nods; P.x = -0.1 * c * (1 - busy) + 0.22 * busy; P.rx = 0.04 + 0.1 * busy + 0.16 * nods; P.y = 0.06 * abs(sin(a - 0.9)) * (1 - busy) - 0.14 * press; P.ry = 0.36 + 0.34 * busy - 0.3 * nods; P.lid = 0.03 * abs(sin(a)) * (1 - busy) + 0.06 * press; P.shake = 0.5 * press;
    // The little one: how far it has come (it waits while he goes back), its hops, its seeds
    const seen = max(way(min(s, 2.3)), w), u = (seen / PITCH) * 2, h = abs(sin(PI * u)), ahead = seen - w, aside = bump(s, 2.2, 2.42, 4.2, 4.42), jump = 0.4 * (bump(s, 2.2, 2.31, 2.31, 2.42) + bump(s, 4.2, 4.31, 4.31, 4.42)), fall = [], drop = (phase, xs) => { const f = seen / PITCH - phase, v = f - floor(f); if (v < 0.3) for (const x of xs) { const e = v / 0.3; fall.push([mix(0, x, e), BED.soil + 0.5 * (1 - e * e) + 0.25 * e * (1 - e), (1.86 + v) * PITCH + ahead]); } }; drop(0.35, [0]); drop(0.85, [-0.85, 0.85]);
    F.bed = { way: w, crook: [1, s < 3.2 ? 0.55 : 0], fall }; F.pal = { at: V(BED.x + 0.95 * aside, BED.soil + 0.2 * h * (1 - bump(s, 2.15, 2.2, 4.42, 4.5)) + jump + 0.2 * bump(s, 3.8, 3.82, 4.1, 4.2) * abs(sin((s - 3.8) * 12)), 1.28 + ahead + 0.35 * aside), q: Q(0.1 * sin(TAU * u), 0.3 - 0.75 * bump(s, 2.4, 2.6, 3.7, 4.0), 0.12 * sin(PI * u)) };
    face([[0, 'chuckle', 0.7, -0.7, 0.6], [2.1, 'shock', 0.7, -0.8], [2.42, 'grit', 1, -0.9, 0.6], [3.22, 'bellow', 0.9, -0.9, 0.5], [3.62, 'sniff', 0.9, -0.8], [3.84, 'smug', 0.3, 0], [4.4, 'chuckle', 0.7, -0.6, 0.6]], s); F.brow = s > 2.4 && s < 3.6 ? -0.5 : 0.4;
  }

  // ---- Knocked out: overwound. The ring goes faster and faster, the castings gape, light in the crack, and up it goes like a whirligig.
  function dies(s, t) {
    const u = clamp(s / BURST); P.fx = P.fz = 0; P.ry = 0; P.key = -30 * u ** 3; P.Y = -26 * u ** 3; arms(REST * (1 - soft((s - 0.25) / 0.6))); P.s = RING; go(s, [[0.25, { s: LOW }], [0.6, { s: LOW }], [1.72, { s: 1.7 }], [BURST, { s: 4.9 }, 'in']]); P.RL = P.RR = 20 * u * u; P.rx = -0.2 * bump(s, 0, 0.1, 0.14, 0.4) + 0.08 * u * sin(t * 21); P.rz = 0.09 * u * cos(t * 21); P.shake = 0.3 + 1.2 * u; const n = (s > 0.75) + (s > 1.15) + (s > 1.5); P.split = 0.05 * n + 0.05 * u * (n > 0); P.plate = 0.02 * n; P.lid = (0.06 * n) * (0.6 + 0.4 * sin(t * 50)); P.lt = 0.05 * n * sin(t * 37); P.y = 0.05 * u * abs(sin(t * 25)); P.y0 = 0.14 * u * max(0, sin(t * 25)); P.y1 = 0.14 * u * max(0, -sin(t * 25)); P.lv = 0.2;
    face([[0, 'stun', 0, 0], [0.3, 'shock', 0.7, 0], [0.75, 'dazed', 0, 0], [1.15, 'shock', sin(t * 12), 0.4]], s); F.glow = 0.7 * u; F.brow = 1; P.boom = s > BURST ? s - BURST : -1; if (P.boom >= 0) { F.mood = 'ko'; const o = toss(P.boom, V(0.2, 3.4, 0.8), spot, 15, 1.0, hull('nut'), flatNut, 20); nut(o.at, o.q); }
  }

  // ---- numbers into joints
  const lean = Q(), qr = Q(), q = Q(), v = V(), w = V(), M = new T.Matrix4(), keyAt = J.key.position.clone(), keyTurn = J.key.quaternion.clone(), Zq = Q(), Z = V(0, 0, 1), Yv = V(0, 1, 0), e = new T.Euler();
  const place = (n, o) => { J[n].position.copy(o.at); J[n].quaternion.copy(o.q); };
  function apply() {
    const t = P.t, wob = P.shake * P.calm, body = J.body, boom = P.boom >= 0; if (boom !== apart) { apart = boom; boom ? me.unweld() : me.reweld(); }
    lean.setFromEuler(e.set(P.rx + G.rx.x + 0.012 * wob * sin(t * 97), 0, P.rz + G.rz.x + 0.012 * wob * sin(t * 83), 'XZY')); body.quaternion.copy(lean).multiply(q.setFromAxisAngle(Yv, P.ry + 0.012 * wob * sin(t * 71))); body.position.set(P.x, max(STAND + P.y + G.y.x, 0.008 - under(body.quaternion)), P.z);
    J.plate.position.set(FACE[0], FACE[1], FACE[2] + max(0, G.plate.x) + P.plate); J.plate.rotation.set(-0.5 * G.plate.x + P.plate, 0, 0.5 * P.plate); J.back.position.set(0, 0, -P.split); J.back.quaternion.identity(); me.glow.visible = P.split > 0.01 && !boom; me.glow.scale.set(1, 1, 1 + P.split * 1.2);
    J.lid.position.set(0, TOP + max(0, P.lid + G.lid.x), 0); J.lid.rotation.set(P.lt * 0.7 * (P.lid > 0.01 ? 1 : 0), 0, (P.lt + G.lt.x * 0.5) * (P.lid > 0.01 ? 1 : 0)); J.key.position.copy(keyAt); J.key.quaternion.copy(keyTurn).multiply(Zq.setFromAxisAngle(Z, P.key + G.key.x)); body.updateMatrix();
    // The ring hangs loose on its rails: it leans less than he does.
    qr.setFromEuler(e.set((P.rx + G.rx.x) * P.lv + P.tx + G.tx.x, 0, (P.rz + G.rz.x) * P.lv + P.tz + G.tz.x, 'XZY')).multiply(q.setFromAxisAngle(Yv, P.Y)); const ring = J.ring; ring.quaternion.copy(qr); const high = P.s + G.s.x + P.y * 0.6 * (1 - P.sit), up1 = v.copy(Yv).applyQuaternion(lean).y; ring.position.set(P.ox, up1 > 0.7 ? (high - body.position.y) / up1 : P.s + G.s.x - STAND, P.oz).applyQuaternion(lean).add(body.position); ring.position.y = high;
    const n = v.copy(Yv).applyQuaternion(qr).y; let low = ring.position.y - HIGH * n - OUTER * sqrt(max(0, 1 - n * n));
    const arm = (side, s) => { const j = J['arm' + side], off = P['off' + side], o = F[side], L = J['latch' + side], pin = F['pin' + side]; j.visible = L.visible = !o?.gone; if (o?.gone) return;
      if (off && o) { place('arm' + side, o); J['roll' + side].rotation.set(o.spin, 0, 0); } else { j.position.set(s * ELBOW, 0, 0).applyQuaternion(qr).add(ring.position); j.quaternion.copy(qr).multiply(q.setFromAxisAngle(Yv, s * P['A' + side] + G['e' + side].x)).multiply(q.setFromAxisAngle(Z, -s * P['d' + side])); J['roll' + side].rotation.set(P[side === 'L' ? 'RL' : 'RR'], 0, 0); w.set(s, 0, 0).applyQuaternion(j.quaternion); const k = sqrt(max(0, 1 - w.y * w.y)); for (const [x, r] of [[ROWS[0], STUD], [ROWS[2], STUD], [LONG, 0.5]]) low = min(low, j.position.y + w.y * x - r * k); }
      if (pin?.at) place('latch' + side, pin); else { L.quaternion.copy(qr).multiply(Q(0.3 * P['u' + side], 0, 0)); L.position.set(s * ELBOW, P['u' + side], 0).applyQuaternion(qr).add(ring.position); } };
    arm('L', 1); arm('R', -1); if (low < 0.004) { const up = 0.004 - low; ring.position.y += up; for (const side of ['L', 'R']) { if (!P['off' + side]) J['arm' + side].position.y += up; if (!F['pin' + side]?.at) J['latch' + side].position.y += up; } }
    // The track rides on the rails and turns with him, a hand below the ring's upper edge.
    J.race.quaternion.copy(body.quaternion); w.copy(Yv).applyQuaternion(lean); J.race.position.copy(body.position).addScaledVector(w, max(0.18, min(3.02, v.copy(ring.position).sub(body.position).dot(w) + SHOE)));
    boots(J, P, lean); J.nut.visible = !!F.nut; if (F.nut) place('nut', F.nut);
    J.pal.visible = !!F.pal; if (F.pal) place('pal', F.pal); for (const m of me.bed.meshes) m.visible = !!F.bed; if (F.bed) { J.bed.rotation.y = PI; me.bed.set(F.bed.way, 0, F.bed.crook, F.bed.fall); }
    if (boom) burst(J, PIECES, P.boom, hull);
    live.dizzy = P.dizzy; const f = me.face; f.express(F.mood, F.k); f.look(max(-1, min(1, F.look)), max(-1, min(1, F.up))); f.brow = F.brow; f.glow = max(0, F.glow); f.flinch = F.flinch; f.flash = clamp(S.flash ?? 0); f.reduce = !!S.reduce; const flash = me.paint?.shared?.uFlash; if (flash) flash.value = clamp(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }

  const KEEP = new Set(['t', 'calm', 'boom', 'offL', 'offR', 'dizzy', 'sit', 'RL', 'RR']);
  function pose(s) {
    S = s; clock.value = s.time ?? 0; const { time: t = 0, phase: k = 'idle' } = s, key = k + (s.mode ?? '') + (s.extra?.act ?? '') + (k === 'idle' && s.move > 0.01 ? 'walk' : ''), old = P; aim(s);
    if (key !== wasK || t < wasT) { from = k !== 'strike' && k !== 'die' && t >= wasT && t - wasT < 0.12 && old.boom < 0 && old.offL === P.offL && old.offR === P.offR ? old : null; start = t; } wasK = key; wasT = t; const left = from ? 1 - soft((t - start) / 0.16) : 0;
    if (left > 0) { const f = { ...from, fx: from.fx ?? from.x, fz: from.fz ?? from.z }; P.fx ??= P.x; P.fz ??= P.z; for (const n of ['ry', 'fy', 'Y', 'key']) f[n] -= TAU * round((f[n] - P[n]) / TAU); for (const n in P) if (!KEEP.has(n)) P[n] = mix(P[n], f[n], left); }
    apply();
  }

  // ---- what happens once, on its moment
  const puff = (x, z, n = 4, r = 0.22, o) => me.fx?.emit('puff', { on: me.root, x, y: 0.06, z, n, r, speed: 1.6, ...o }), spark = (j, n, o) => me.fx?.emit('sparks', { on: J[j], x: 0, y: 0.4, z: 0, n, speed: 3.5, ...o }), clink = (j, r, o) => me.fx?.emit('clink', { on: J[j], x: 0, y: 0.6, z: 0, dir: [0, 0, 1], r, ...o }), jolt = (n) => { G.plate.v += 1.1 * n; G.key.v += 3 * n; G.lid.v += 1.2 * n; G.tx.v += 0.5 * n; }, thud = (r) => { me.fx?.emit('slam', { on: me.root, x: P.x, y: 0.03, z: P.z, r }); };
  const snapL = () => { G.eL.v += 2.4; jolt(0.4); clink('latchL', 0.3); }, snapR = () => { G.eR.v -= 2.4; jolt(0.4); clink('latchR', 0.3); }, tock = () => { jolt(0.35); G.tz.v += 0.4; };
  const tinks = (k) => [at(k, 0.05, () => clink('lid', 0.2, { x: 1.2, y: 0.1, z: 1 })), at(k, 0.6, () => { clink('nut', 0.3, { y: 0 }); puff(NUT[0], NUT[2], 2, 0.12); })], at = (k, s, f) => [k, s / (LEN[k.replace(/^act/, '')] ?? 1), f], EVENTS = [
    ...tinks('notice'), ...tinks('actfidget'), ...tinks('actdisarmed'),
    at('wind', 0.24, snapR), at('wind', 0.54, snapL), at('wind', 0.84, () => { jolt(1); puff(1.8, 1.6, 3); puff(-1.8, 1.6, 3); }), ...[0, 1, 2, 3, 4].map((i) => at('wind', 0.97 + i * 0.16, tock)),
    at('strike', HITNUT, () => { me.fx?.emit('clink', { on: me.root, x: NUT[0], y: 0.4, z: NUT[2], dir: [0, 0, 1], r: 0.4 }); me.fx?.emit('sparks', { on: me.root, x: NUT[0], y: 0.4, z: NUT[2], n: 8 }); }), at('strike', 1.5, () => { spark('latchL', 14); puff(-1, 1, 4); puff(1, 1, 4); }), at('strike', CLONK, () => { jolt(2.5); G.tz.v += 1.5; G.s.v += 1.6; clink('armL', 0.8, { x: 1.5, z: -0.8, y: 0.2 }); spark('armL', 18, { x: 1.4, z: -0.7, y: 0.2 }); }), at('strike', 1.9, () => puff(0.6, 1.2, 3)), at('strike', 2.2, () => puff(-0.6, 1.2, 3)),
    at('recover', 0.78, () => { jolt(1.8); G.y.v -= 1; thud(1.1); puff(1.4, 2.2, 5); puff(-1.4, 2.2, 5); }), at('recover', 2.05, () => { jolt(0.5); G.lt.v += 1; clink('lid', 0.4, { x: 0.5, y: 0.5, z: 0.9 }); }), at('recover', 2.6, () => puff(NUT[0], NUT[2], 2, 0.12)), at('recover', 0.92, () => { clink('ring', 0.4, { y: 0.4, z: 2.5 }); puff(0, -2.4, 4); jolt(0.8); }), at('recover', 5.38, () => jolt(0.6)), at('recover', 3.58, () => { puff(0, 1.4, 5); jolt(0.6); }), at('recover', 4.12, () => { snapL(); spark('latchL', 6); }), at('recover', 4.5, () => { snapL(); snapR(); }),
    at('windtick', 0.25, () => { snapL(); snapR(); }), at('windtick', 0.52, () => { jolt(1); puff(1.8, 1.6, 3); puff(-1.8, 1.6, 3); }), ...[0, 1, 2, 3, 4, 5].map((i) => at('striketick', i * TICK + 0.06, () => { tock(); const a = -P.Y; puff(5 * cos(a), 5 * sin(a), 2, 0.16); puff(-5 * cos(a), -5 * sin(a), 2, 0.16); })), at('striketick', 2 * TICK + 0.05, () => me.fx?.emit('clink', { on: me.root, x: NUT[0], y: 0.4, z: NUT[2], dir: [0, 0, 1], r: 0.4 })), at('striketick', 2.82, () => { jolt(1.5); G.eL.v += 2; G.eR.v += 2; puff(1, 1, 4); puff(-1, 1, 4); }), at('recovertick', 0.5, tock), at('recovertick', 1, tock), at('recovertick', 1.44, tock), at('recovertick', 1.8, () => { snapL(); snapR(); }),
    ['gasp', 0.26, () => { jolt(0.8); puff(1.8, 1.8, 4); puff(-1.8, 1.8, 4); thud(0.7); }], ['ouch', 0.06, () => { jolt(2); clink('ring', 0.4, { y: 0, z: 2.6 }); }], ['stun', 0.03, () => jolt(1.5)],
    at('actfidget', 1.45, () => clink('nut', 0.15, { y: 0 })), at('actfidget', 2.65, () => clink('nut', 0.15, { y: 0 })), at('actfidget', 4.04, () => { clink('nut', 0.4, { y: 0 }); spark('nut', 6); }), at('actfidget', 5.62, () => { snapL(); puff(6.2, 0, 4); }), at('actfidget', 6.56, () => { snapR(); puff(-6.2, 0, 4); }), at('actfidget', 7.57, () => { snapL(); snapR(); jolt(0.8); puff(6.2, 0, 4); puff(-6.2, 0, 4); }), at('actfidget', 8.76, () => jolt(0.4)),
    at('actdisarmed', 0.02, () => { jolt(2); spark('latchR', 16); clink('latchR', 0.6); }), at('actdisarmed', 0.45, () => puff(-5.6, -1.4, 5)), at('actdisarmed', 2.4, () => puff(-0.6, 1, 4)), at('actdisarmed', 3.27, () => { jolt(2); spark('latchL', 16); clink('latchL', 0.6); }), at('actdisarmed', 3.7, () => puff(4.4, 3.2, 5)), at('actdisarmed', 4.36, () => { jolt(0.8); puff(1.8, 1.6, 3); puff(-1.8, 1.6, 3); }), at('actdisarmed', 5.86, () => jolt(1)),
    at('acthelps', 3.24, () => { jolt(0.9); puff(BED.x, 0.4, 4, 0.16, { y: BED.soil + 0.1 }); }),
    at('actsurrender', 0.4, () => jolt(0.4)), ...[0, 1, 2, 3, 4, 5].map((i) => at('actsurrender', 3.2 + i * 0.175, () => { G.s.v += 0.5; G.key.v += 1; })),
    ...[0.75, 1.15, 1.5].map((s, i) => at('die', s, () => { jolt(1.5 + i); spark('body', 10, { y: 2, z: 1.2 }); me.fx?.emit('chips', { on: J.plate, x: 0.8 - 0.7 * i, y: 0.7 - 0.5 * i, z: 0.1, n: 5 + i, colors: ['red', 'yellow'] }); })), at('die', BURST, () => { const o = { on: me.root, x: 0, y: 2.6, z: 0 }; clink('all', 1.6, { y: 2.6, z: 1.4 }); me.fx?.emit('chips', { ...o, n: 34, speed: 6, size: 0.09, colors: ['red', 'red', 'blue', 'blue', 'yellow'] }); me.fx?.emit('sparks', { ...o, n: 22, speed: 6, spread: 1 }); me.fx?.emit('puff', { ...o, n: 9, r: 0.34, speed: 4 }); }), at('die', 2.97, () => clink('nut', 0.3, { y: 0 })),
  ];
  const root = V(), rootWas = V(), velWas = V(), vel = V(); let turned = 0, YWas = 0, seen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1); const size = me.root.scale.x || 1, k = P.calm; root.copy(me.root.position).divideScalar(size); vel.copy(root).sub(rootWas).divideScalar(dt); const g = hypot(vel.x, vel.z); speed = seen && g > 0.4 && g < 14 ? mix(speed ?? g, g, 0.35) : null; let ax = 0, az = 0; if (seen > 1 && g < 14) { v.copy(vel).sub(velWas).divideScalar(max(dt, 1 / 60)).clampLength(0, 60).applyAxisAngle(Yv, -me.root.rotation.y); ax = v.x * k; az = v.z * k; } velWas.copy(vel); rootWas.copy(root); seen = min(2, seen + 1);
      if (S.phase === 'strike' || S.phase === 'die') for (const n of ['rx', 'rz', 'y', 's']) if (G[n].was !== null) G[n].was = mix(P[n], G[n].was, 0.3);
      run(G.rx, dt, P.rx, -az * 0.05); run(G.rz, dt, P.rz, ax * 0.05); run(G.y, dt, P.y); run(G.s, dt, P.s); run(G.tx, dt, P.rx + P.tx, -az * 0.04); run(G.tz, dt, P.rz + P.tz, ax * 0.04); run(G.eL, dt, P.Y + P.AL, 0); run(G.eR, dt, P.Y - P.AR, 0); run(G.lid, dt, 0); run(G.lt, dt, 0); run(G.plate, dt, 0); run(G.key, dt, P.key);
      // Dust before the logs as long as they fly low.
      const key = S.phase + (S.mode ?? '') + (S.extra?.act ?? ''), fast = abs(P.Y - YWas) / dt; if (key === 'strike' && fast > 4 && fast < 40) { turned += abs(P.Y - YWas); if (turned > 0.8) { turned = 0; for (const o of [0, PI]) { const a = -P.Y + o + 0.1; puff(5.6 * cos(a), 5.6 * sin(a), 1, 0.24, { dir: [-sin(a), 0.25, cos(a)], speed: 2.4 }); } } } YWas = P.Y;
      const p = S.p ?? 0, before = last.k === key && p >= last.p ? last.p : -1; for (const [n, a, f] of EVENTS) if (n === key && before < a && p >= a && p - a < 0.2) f(); last = { k: key, p };
      const b = floor(((S.time ?? 0) + 0.4) / 2.9); if (b !== winks) { winks = b; if (S.phase === 'idle') me.face.blink(); } apply();
    }
    me.face.tick(dt);
  }
  pose(S);
  return { pose, tick, punch([x, , z], power = 1) { G.rx.v += 4 * z * power; G.rz.v -= 4 * x * power; jolt(2 * power); } };
}
