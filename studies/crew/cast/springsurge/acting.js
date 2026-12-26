// How Springsurge moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// One spring, one length: the more ribbon lies outside, the fewer turns are left behind the glass, and key and arbor turn by exactly those turns (ribbon.js).
// He is wound by his own feet: one stamp, one click, an eighth of a turn. He can never leave it at that.
import * as T from 'three';
import { ease, clamp01, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { spring, run, where, toss, Floor } from './moves.js';
import { AXLE, HIP, ANKLE, ROD, SLEEVE, SLOT, SOLE } from './model.js';
import { loose, LONG } from './ribbon.js';
const { exp, hypot, floor, atan2 } = Math, TAU = 2 * PI, NONE = Object.freeze({}), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k, Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z));
export const CARD = { name: 'Springsurge', line: 'Wound far too tight, and he does the winding himself.', weapon: 'A roll of spring steel under his chin that shoots out along the floor like a carpet', tool: 'Jump the ribbon. While it lies there limp, knock the brass clamp off the left end of the slot: the whole spring runs out of him with a sigh.', helps: 'Lets his ribbon out one click at a time and pushes a little cart out of the mud, holding his breath so that nothing jerks', size: [2.0, 2.5, 12] };
export const SOLES = ['bootL', 'bootR'];
const QY = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
const act = (what, time) => [['act', time, { extra: { act: what } }]], WIND = 3.4, STRIKE = 0.8, RECOVER = 4.8, OFF = 5.6, SUR = 4.8, HELPS = 6, DIE = 2.6;
export const REEL = {
  'Overwound!': [['notice', 0.5], ['wind', WIND], ['strike', STRIKE], ['recover', RECOVER]],
  'Blow-out': [['notice', 0.4], ['wind', 0.8, { mode: 'toot' }], ['strike', 1.0, { mode: 'toot' }], ['recover', 2.6, { mode: 'toot' }]],
  'Walk': [['idle', 2.6, { move: 1 }]], 'Fidget': [['act', 8, { calm: true, extra: { act: 'fidget' } }]], 'Laugh': [['laugh', 1.9]], 'Gasp': [['gasp', 0.8]], 'Panic': [['panic', 1.7]], 'Punched': [['ouch', 0.45, { hit: 1 }]], 'Dizzy': [['stun', 2, { hit: 1 }]],
  'Disarmed': act('disarmed', OFF), 'Surrender': act('surrender', SUR), 'Helps': act('helps', HELPS), 'Knocked out': [['die', DIE]],
};
// He stands this much higher than he is drawn, so that one sees his legs. Longest leg. `far`: from the length outside as the poses say it to steel that is out: a fat roll is always left at the end.
const LIFT = 0.2, REACH = SLEEVE + ROD - 0.1, far = (x) => (x < 3.8 ? 7.0 + (x - 3.8) * 0.9 : x < 7.1 ? 7.0 + (x - 3.8) * 0.68 : 9.24 + ((x - 7.1) * (LONG - 9.24)) / (LONG - 7.1));
const STEP = 1.05, SPEED = 2.7, FOOT = ['x', 'y', 'z', 'p', 'w', 'd'], OUT = 3.8, IN = 0.62;
// The stamps of the wind-up. The last click has no stamp under it: nobody asked for that one.
const STAMPS = [0.3, 0.76, 1.17, 1.53, 1.84, 2.1, 2.32];
const snap = (s, at) => { const u = s - at; return u <= 0 ? 0 : ease(u / 0.07) + 0.16 * sin(u * 46) * exp(-u * 13) * ease(u / 0.07); };

export function makeActing(me) {
  weld(me);
  const J = me.joints, R = me.ribbon, hulls = new Floor(me), live = (me.live = { dizzy: 0, sigh: 0 });
  const fresh = () => { const o = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, h: 0, turn: 0, fr: 0, shake: 0, wind: 0, spin: 0, out: OUT, q: IN, zf: 1.0, air: 0, up: 0, wa: 0, wp: 0, pile: 0, fall: 9, ring: 0, free: 0, raise: 0, drop: 0, tip: 0, shiver: 0, tight: 0, off: -1, dizzy: 0, sigh: 0, cart: 0, cu: 0, die: 0 }; for (const i of [0, 1]) FOOT.forEach((n) => { o['f' + n + i] = 0; }); return o; };
  let P = fresh(), from = null, start = -9, wasK = '', wasT = -9, S = { time: 0, phase: 'idle', p: 0 }, way = 0, winks = 0;
  const G = { y: spring(17, 0.15, 0.1, 0.22), rx: spring(13, 0.13, 0.12, 0.13), rz: spring(13, 0.13, 0.12, 0.13), fr: spring(30, 0.12, 0, 0.07), key: spring(22, 0.09, 0, 0.5), q: spring(15, 0.11, 0.1, 0.35), wave: spring(9, 0.16, 0.5, 0.5) };
  const foot = (i, o, k = 1) => { k = clamp01(k); if (k > 0) for (const n in o) P['f' + n + i] = mix(P['f' + n + i], o[n], k); }, feet = (o, k) => { foot(0, o, k); foot(1, o, k); }, cue = (n, c = true) => { if (c) P.on[n] = true; };
  // One stamp with foot i (1 = left) that comes down at `at`: he leans off it, lifts it, drops everything on it.
  const stamp = (s, at, i, size = 1, lead = 0.26) => { const up = beat(s, at - lead, at - 0.07, at - 0.05, at), hit = beat(s, at - 0.01, at + 0.03, at + 0.05, at + 0.2), d = i ? 1 : -1; P.rz += d * 0.19 * up * size - d * 0.05 * hit; P.y += 0.16 * up * size - 0.13 * hit * size; P.x -= d * 0.2 * up * size; foot(i, { y: 0.44 * size, p: -0.16 }, up); cue('stamp' + i + '-' + at, s > at && s < at + 0.5); return hit; };

  function aim({ time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, mode = '', reduce = false, extra = NONE }) {
    // At rest he is overwound and acts relaxed: shoulders up, knees together, a hum in the metal. The key creeps on by a click when nobody looks.
    P = fresh(); P.on = {}; extra = extra ?? NONE; const F = { mood: 'smug', look: 0, up: 0, brow: 0, glow: 0, k: 1 }, calm = reduce ? 0.35 : 1, b = sin(t * 2.1);
    P.y = 0.07 + 0.025 * b; P.rx = -0.03; P.shake = 0.22; feet({ x: -0.1, w: -0.1 }); P.wind = 0.1;
    if (k === 'idle' && m < 0.5) { const u = ((t % 5.2) + 5.2) % 5.2; P.wind += 0.125 * (snap(u, 2.9) - ease((u - 4.6) / 0.25)); const eye = span(u, 3.1, 4.4, 0.12); F.look = 0.9 * eye; F.brow = 0.6 * eye; P.y += 0.07 * beat(u, 2.9, 2.96, 3.2, 4.6); P.ry = 0.05 * sin(t * 0.8) + 0.1 * eye; F.mood = eye > 0.4 ? 'grit' : 'smug'; }
    if (m > 0.01) waddle(m, F, calm);
    const f = feel(t, k, p, { extra, reduce }, 9.4); if (f.mood && k !== 'idle') { F.mood = f.mood; F.look = f.look; }
    if (k === 'wind') mode === 'toot' ? inhale(p * 0.8, F) : windUp(t, p * WIND, F, calm);
    else if (k === 'strike') mode === 'toot' ? toots(p, F) : letGo(t, p * STRIKE, F, calm);
    else if (k === 'recover') mode === 'toot' ? slap(t, p * 2.6, F, calm) : letGo(t, STRIKE + p * RECOVER, F, calm);
    // Hiccups: with every ha he slips a click and his tongue of steel wags.
    else if (k === 'laugh') { const on = ease(p / 0.1) * (1 - ease((p - 0.9) / 0.1)), n = p * 1.9 * 3.1, i = floor(n), r = n - i, ha = hop(clamp01(r / 0.72)); P.rx = (-0.2 + 0.1 * ha) * on; P.y += (0.16 * ha - 0.1) * on; P.q = IN + 1.15 * ha * on; P.out = OUT + 0.9 * ha * on; P.zf = 1 + 0.6 * ha * on; P.rz = 0.1 * (i % 2 ? 1 : -1) * ha * on * calm; foot(i % 2, { y: 0.26 * ha, p: -0.2 * ha }, on); P.wind = 0.1 + 0.125 * (i % 2 ? 1 - ease(r / 0.12) : ease(r / 0.12)) * on; F.mood = r < 0.62 ? 'haha' : 'chuckle'; cue('ha' + (i % 2), r > 0.7 && on > 0.5); }
    else if (k === 'notice') { const u = beat(p, 0.04, 0.2, 0.55, 0.95); P.y += 0.16 * u; P.rx = 0.12 * u; P.wind = 0.1 + 0.125 * snap(p * 0.5, 0.06) * (1 - ease((p - 0.75) / 0.25)); P.q = IN - 0.2 * u; F.mood = p < 0.5 ? 'shock' : 'angry'; F.brow = -0.5; }
    else if (k === 'gasp') { const u = beat(p, 0, 0.1, 0.6, 1), j = hop(clamp01(p / 0.34)); P.h = 0.4 * j; P.y += 0.16 * u; P.rx = -0.2 * u; P.q = IN - 0.35 * u; P.out = OUT - 0.5 * u; P.tight = u; P.fr = -0.05 * u; P.wind = 0.1 + 0.375 * u; feet({ x: -0.24, w: -0.3, p: 0.3 * j }, u); P.shake = 1.3 * u; F.mood = 'shock'; F.brow = u; }
    // The key races off without him.
    else if (k === 'panic') { const on = ease(p / 0.08) * (1 - ease((p - 0.88) / 0.12)), a = t * 21; P.spin = -5 * ease(p); for (const i of [0, 1]) { const s = sin(a + i * PI); foot(i, { y: 0.34 * max(0, s), z: 0.34 * cos(a + i * PI), p: 0.16 * cos(a + i * PI), x: 0 }, on); } P.ry = 0.5 * sin(t * 5.3) * on; P.rz = 0.1 * sin(a) * on * calm; P.y += 0.14 * abs(cos(a)) * on; P.q = IN + (0.65 + 0.65 * sin(t * 17)) * on; P.out = OUT + 0.8 * on; P.zf = 1 + 0.7 * on; P.shake = 0.8 * on; F.mood = 'shock'; F.look = 0.9 * on * (sin(t * 5.3) > 0 ? 1 : -0.6); F.brow = 1; }
    else if (k === 'ouch') { const hit = beat(p, -0.02, 0.06, 0.24, 1), a = extra.from || 0; P.rx = -0.3 * hit * cos(a); P.rz = 0.24 * hit * sin(a); P.y -= 0.12 * hit; P.z = -0.2 * hit; P.q = IN + 1.5 * beat(p, 0.02, 0.16, 0.3, 1); P.out = OUT + 1.2 * beat(p, 0.02, 0.16, 0.3, 1); P.zf = 1 + 0.8 * hit; P.wind = 0.1 - 0.25 * hit; foot(1, { p: -0.25, y: 0.14 }, hit); }
    else if (k === 'stun') { const w = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.14)); limp(t, w, F); const u = p * 2, late = sin((t - 0.55) * 2.6), catch_ = beat(u, 0.86, 1.02, 1.04, 1.18), wide = ease((u - 0.9) / 0.2) * (1 - ease((u - 1.62) / 0.2));
      // The key swings like the pendulum of a clock that runs down, the roll sags and curls in half a beat behind him; once a boot has to catch him.
      P.q = mix(IN, 1.9 + 0.75 * late, w); P.out = mix(OUT, 4.6, w); P.zf = mix(1, 1.6 + 0.25 * late, w); P.spin = 0.2 * sin(t * 4.4 - 0.6) * w; P.rz += 0.1 * catch_; foot(1, { x: 0.62, z: 0.2, w: 0.5 }, wide); P.fy1 += 0.34 * catch_ + 0.2 * beat(u, 1.6, 1.7, 1.74, 1.84); cue('step1', u > 1.16 && u < 1.4); P.dizzy = w; F.mood = p < 0.3 ? 'stun' : 'dazed'; }
    else if (k === 'act') ({ disarmed, surrender, helps, fidget }[extra.act] ?? nod)(t, p, F, calm);
    else if (k === 'die') { const s = p * DIE, on = ease(s / 0.7); P.die = max(0, s - 0.8); P.shake = 2.6 * on; P.fr = 0.34 * on + 0.05 * sin(t * 50) * on; P.y += 0.2 * on + 0.05 * sin(t * 61) * on; P.spin = -3 * on * on; P.rz = 0.1 * sin(t * 31) * on * calm; P.q = IN + 0.5 * on * (1 + sin(t * 37)); P.zf = 1.4; P.wind = 0.1 - 0.4 * on; F.mood = s < 0.3 ? 'shock' : 'ko'; F.glow = on; F.brow = 1; }
    else if (k === 'sleep') { limp(t * 0.4, 0.7, F); F.mood = 'sleepy'; }
    else if (k === 'idle' && extra.calm && m < 0.01) fidget(t, (((t % 8) + 8) % 8) / 8, F, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    P.F = F; P.t = t; P.calm = calm; P.k = k;
  }
  const nod = (t, p) => { P.rx = 0.14 * hop(p); };
  // All tension gone: he hangs on his own legs like washing.
  function limp(t, w, F) { const s = sin(t * 2.6), c = cos(t * 2.6); P.shake *= 1 - w; P.y = mix(P.y, -0.3 + 0.04 * c, w); P.rx = mix(P.rx, 0.19 + 0.06 * c, w); P.rz += 0.17 * s * w; P.x += 0.16 * s * w; P.fr = 0.1 * w; feet({ x: 0.36, w: 0.55 }, w); if (w < 1) for (const i of [0, 1]) P['fy' + i] += 0.16 * hop(clamp01(w)); P.wind = mix(P.wind, 0, w); F.look = 0.4 * s * w; }

  // A waddle that runs down, step by step, till a double stamp winds him up again.
  const RUN = [1.15, 1, 0.82, 0.62, 0.42, 1.3];
  function waddle(m, F, calm) {
    const c = way / STEP, n = ((floor(c) % 6) + 6) % 6, r = c - floor(c), A = mix(RUN[n], RUN[(n + 1) % 6], ease((r - 0.6) / 0.4)); P.shake = 0; let w = 0;
    for (const i of [0, 1]) { const u = (((c / 2 + i * 0.5) % 1) + 1) % 1, st = 0.58, reach = STEP * st, g = clamp01((u - st) / (1 - st)); foot(i, u < st ? { z: reach - 2 * reach * (u / st), y: 0, p: 0, x: 0, w: 0.05 } : { z: -reach + 2 * reach * ease(g), y: 0.3 * A * hop(g), p: 0.3 * sin(g * TAU) * (1 - g) * A, x: 0, w: 0.05 }, m); w += (i ? 1 : -1) * (u >= st ? hop(g) : 0); cue('step' + i, u < 0.12 && A > 0.55); }
    P.rz = 0.2 * w * A * calm * m; P.x = -0.2 * w * A * m; P.y = mix(P.y, (0.17 * abs(w) - 0.05) * A, m); P.ry = -0.13 * w * A * m; P.rx = 0.07 * m; const tired = (n + r) / 6; P.wind = mix(P.wind, 0.35 - 0.3 * ease(tired * 1.15), m); P.q = IN + 0.12 * abs(w); if (n === 5) { P.wind = mix(0.05, 0.35, (snap(r, 0.2) + snap(r, 0.62)) / 2); P.y += 0.1 * (beat(r, 0.05, 0.16, 0.18, 0.24) + beat(r, 0.46, 0.57, 0.6, 0.66)); } F.mood = n < 3 ? 'smug' : n < 5 ? 'sleepy' : 'grit';
  }

  // Tick. Tick. Tick... He gets smaller and stiffer. One click too many, and he hangs there on his toes and wishes he had not.
  function windUp(t, s, F, calm) {
    let n = 0, c = 0; P.wind = 0.1; STAMPS.forEach((at, i) => { stamp(s, at, (i + 1) % 2, i > 3 ? 0.8 : 1, i > 3 ? 0.2 : 0.28); c += snap(s, at) / 7; if (s > at) n = i + 1; }); P.wind += 0.875 * c; const hang = ease((s - 2.5) / 0.22), tn = n / 7;
    P.y -= 0.27 * c; P.rx = mix(-0.03, 0.14, c) - 0.25 * hang; P.shake = 0.2 + 1.1 * c + 0.9 * hang; P.fr = -0.06 * c; P.tight = c; P.out = mix(OUT, 3.2, c); P.q = mix(IN, 0.4, c); P.zf = mix(1, 0.85, c); for (const i of [0, 1]) { let k = 0; STAMPS.forEach((at, j) => { if ((j + 1) % 2 === i) k += ease((s - at + 0.2) / 0.15) / (i ? 4 : 3); }); foot(i, { x: -0.28, w: -0.16 }, k); }
    P.y += 0.6 * hang; feet({ p: 0.46 }, hang); P.rz += 0.045 * sin(s * 9) * hang * calm; P.x += 0.06 * sin(s * 9) * hang; const plea = s - 2.5; P.ry = 0.16 * beat(plea, 0.1, 0.2, 0.34, 0.44) * hang;
    F.mood = s < 0.7 ? 'smug' : s < 1.5 ? 'angry' : s < 2.3 ? 'grit' : plea < 0.15 ? 'shock' : plea < 0.45 ? 'grit' : 'shock'; F.brow = hang > 0.3 ? 1 : -0.4 * tn; F.look = 0.95 * beat(plea, 0.1, 0.18, 0.36, 0.44); F.up = plea > 0.45 ? 0.35 : 0; F.glow = 0.7 * c * c;
  }
  // All of it, at once. Then nothing hurts any more. Then: where is everything?
  function letGo(t, s, F, calm) {
    const go = 1 - (1 - clamp01(s / 0.3)) ** 2, kick = beat(s, 0, 0.07, 0.14, 0.5), bliss = ease((s - 0.42) / 0.5) * (1 - ease((s - 2.75) / 0.2)), up = beat(s, 2.72, 2.86, 3.02, 3.2), t1 = s - 3.05, roll = clamp01(t1 / 1.05), tugs = min(3, floor(roll * 3)) / 3 + ease(((roll * 3) % 1) * 1.25) / 3, home = roll >= 1 ? 1 : tugs, slap = t1 - 1.05, late = s - 4.1;
    P.wind = 0.975 * (1 - go); P.wind = max(0, P.wind); P.spin = -4 * (1 - (1 - clamp01(s / 1.7)) ** 2.6); P.out = mix(3.2, 7.1, go); P.q = mix(0.4, 5.0, go); P.zf = mix(0.85, 2.1, go); P.tight = 1 - go; const ring = exp(-max(0, s - 0.24) * 1.9) * ease((s - 0.2) / 0.1); P.wa = 1.15 * ring; P.wp = s * 13;
    P.h = 0.34 * hop(clamp01(s / 0.34)); P.rx = -0.3 * kick; P.z = -0.18 * kick; P.shake = 1.4 * kick; P.fr = 0.16 * kick; feet({ x: 0.1, p: -0.2, w: 0.2 }, kick); P.y = 0.1 * (1 - bliss);
    limp(s, bliss, F); P.sigh = span(s, 0.95, 1.9, 0.2); P.y -= 0.07 * P.sigh;
    if (t1 > 0) { P.q = mix(5.0, IN, home); P.out = mix(7.1, OUT, ease((home - 0.45) / 0.55)); P.zf = mix(2.1, 1, ease((home - 0.5) / 0.5)); const pull = roll < 1 ? sin(((roll * 3) % 1) * PI) : 0; P.rx = -0.2 * pull; P.y += 0.12 * pull; foot(floor(roll * 3) % 2, { p: -0.22, x: 0.1, y: 0.12 }, pull); P.wa = 0.12 * pull; P.wp = -s * 16; }
    const bump = beat(slap, -0.02, 0.05, 0.08, 0.4); P.rx -= 0.24 * bump; P.y += 0.1 * bump; P.q -= 0.15 * bump; const w1 = late - 0.5, w2 = late - 0.85; if (late > 0) { stamp(s, 4.6, 1, 0.9); stamp(s, 4.95, 0, 0.9); P.wind = 0.05 * (snap(s, 4.6) + snap(s, 4.95)); } feet({ x: -0.1, w: -0.1 }, ease(w1 / 0.3)); P.shake += 0.5 * ease(w2 / 0.1) * (1 - 0.6 * ease((w2 - 0.3) / 0.3));
    cue('twang', s < 0.5); cue('reach', s > 0.27 && s < 1); cue('slap', slap > 0 && slap < 0.6); F.look += 0.1 * up;
    F.mood = s < 0.3 ? 'bellow' : s < 0.62 ? 'manic' : s < 0.95 ? 'dazed' : s < 1.75 ? 'yawn' : s < 2.72 ? 'sleepy' : s < 3.12 ? 'shock' : slap < 0 ? 'grit' : slap < 0.4 ? 'stun' : s < 5 ? 'angry' : 'smug'; F.up = -0.7 * up - 0.3 * (slap < 0 && t1 > 0 ? 1 : 0); F.brow = s > 2.7 && s < 3.1 ? 1 : 0; F.glow = 0.7 * (1 - go); void t; void calm;
  }

  // Second trick: he blows his ribbon like a party whistle. Toot. Toot. The third one comes back.
  function inhale(s, F) { const u = ease(s / 0.55); P.rx = -0.2 * u; P.y += 0.16 * u; P.fr = 0.14 * u; P.q = mix(IN, 0.35, u); P.out = mix(OUT, 3.3, u); P.air = u; P.up = -1.1 * u; P.tight = u; P.wind = 0.1 + 0.25 * u; P.shake = 0.8 * u; F.mood = s < 0.3 ? 'chuckle' : 'grit'; F.brow = -0.6; }
  const toot = (s, a, long, stay) => clamp01((s - a) / 0.12) ** 0.6 * (1 - ease((s - a - stay) / 0.16)) * long;
  function toots(p, F) { const s = p; inhale(0.8, F); const a = toot(s, 0.02, 3.8, 0.26), b = toot(s, 0.5, 4.4, 0.26), q = a + b, k = min(1, q / 4); P.q = 0.35 + q; P.out = 3.3 + q * 0.92; P.up = mix(-1.1, 0.05, min(1, k * 1.6)); P.rx = mix(-0.2, 0.16, k); P.z = 0.24 * k; P.y = mix(P.y, 0.02, k); P.fr = 0.14 - 0.2 * k; P.wind = 0.35 * (1 - k); foot(0, { p: 0.35 }, k); foot(1, { p: -0.14 * k }, k); cue('toot1', s < 0.4); cue('toot2', s > 0.5); F.mood = k > 0.3 ? 'bellow' : 'grit'; }
  function slap(t, s, F, calm) {
    inhale(0.8, F); const go = clamp01(s / 0.16) ** 0.7, back = ease((s - 0.3) / 0.16), hit = s - 0.44, o = clamp01(hit / 0.09), daze = ease(hit / 0.2) * (1 - ease((s - 1.85) / 0.4)), fall = ease((s - 0.62) / 0.4); P.up = mix(-0.6, 1.7, go); P.q = 0.35 + 3.6 * go * (1 - back) + 0.75 * back; P.out = 3.3 + 3.2 * go * (1 - back) + 0.5 * back; P.air = 1 - fall; P.rx = mix(-0.2, 0.06, go) - 0.34 * beat(hit, 0, 0.06, 0.12, 0.6); P.y = mix(0.1, -0.05, o); P.shake = 1 - go; P.fr = 0.14 * (1 - o);
    P.q = mix(P.q, 1.7, fall); P.out = mix(P.out, 4.4, fall); P.zf = mix(1, 1.6, fall); limp(s * 1.4, daze, F); P.dizzy = daze * ease((hit - 0.1) / 0.2); const end = ease((s - 2.0) / 0.35); P.q = mix(P.q, IN, end); P.out = mix(P.out, OUT, end); P.zf = mix(P.zf, 1, end); P.wind = 0.1 * end + 0.35 * (1 - go); P.y += 0.1 * beat(s, 2.2, 2.32, 2.36, 2.5); cue('toot3', s < 0.3); cue('nose', hit > 0 && hit < 0.5); F.mood = s < 0.2 ? 'bellow' : s < 0.44 ? 'shock' : s < 0.8 ? 'stun' : s < 1.95 ? 'dazed' : s < 2.35 ? 'sniff' : 'smug'; F.up = s < 0.44 && s > 0.15 ? 0.9 : 0; void calm; void t;
  }

  // The clamp goes, and with it all of him that was ever tense. Seconds of bliss; then he stamps to wind up nothing.
  function disarmed(t, p, F, calm) {
    const s = p * OFF, flow = ease((s - 0.3) / 1.6), run = clamp01((s - 0.3) / 1.6), gone = ease((s - 1.85) / 0.35); P.off = s; P.out = mix(OUT, LONG, 0.25 * run + 0.75 * flow); P.q = mix(IN, 2.5, ease((s - 0.25) / 0.3)); P.zf = mix(1, 1.75, ease((s - 0.25) / 0.3)); P.pile = 1; P.fall = s; P.ring = 0.2 * sin((s - 2.3) * 8.5) * exp(-max(0, s - 2.3) * 1.1) * ease((s - 2.1) / 0.3) + 0.07 * G.wave.x; P.free = gone; P.wind = 0.1 * (1 - ease(s / 0.3)); P.spin = -4 * (1 - (1 - clamp01((s - 0.3) / 2.5)) ** 2);
    const hit = beat(s, 0, 0.06, 0.12, 0.5), bliss = ease((s - 0.6) / 0.5) * (1 - ease((s - 2.5) / 0.3)); P.rz = 0.16 * hit; P.x = -0.15 * hit; P.y += 0.1 * hit; limp(s * 1.2, bliss, F); P.sigh = span(s, 0.7, 1.8, 0.2); const try_ = ease((s - 2.75) / 0.25), sad = ease((s - 4.75) / 0.4); P.shake = 0; P.rx = mix(P.rx, 0.08, try_);
    [[3.1, 1], [3.45, 0], [3.75, 1], [4.45, 0]].forEach(([at, i], n) => { stamp(s, at, i, n === 3 ? 1.25 : 1); P.spin += 0.125 * snap(s, at); cue('empty' + n, s > at && s < at + 0.3); }); const fall = ease((s - 4.72) / 0.34); P.spin -= 0.5 * fall; const see = span(s, 3.95, 4.24, 0.12), look = span(s, 2.2, 2.7, 0.14); P.ry = 0.16 * see + 0.12 * beat(s, 4.75, 4.9, 5.1, 5.3); P.y -= 0.2 * sad; P.rx += 0.16 * sad; feet({ x: 0.1, w: 0.16 }, sad); P.fr = 0.1 * max(bliss, sad);
    F.mood = s < 0.3 ? 'shock' : s < 0.75 ? 'stun' : s < 1.7 ? 'yawn' : s < 2.2 ? 'sleepy' : s < 2.8 ? 'shock' : s < 3.8 ? 'angry' : s < 4.2 ? 'grit' : s < 4.5 ? 'rage' : s < 5.1 ? 'shock' : 'dazed'; F.look = 0.95 * see + 0.9 * span(s, 4.7, 5.05, 0.1) + (bliss > 0.3 ? F.look : 0); F.up = -0.8 * look - 0.7 * sad; F.brow = s > 4.7 || look > 0.3 ? 1 : s > 2.8 ? -0.7 : 0; cue('clamp', s < 0.4); cue('flop', s > 1.95 && s < 2.4); void t; void calm;
  }
  // One last curl is left in it. He pulls it up before his eyes like a blanket.
  function surrender(t, p, F, calm) {
    // He shivers in short bouts and holds his breath between them; the steel before his face follows a little later.
    const s = p * SUR, up = ease((s - 0.05) / 0.36), peek = span(s, 1.55, 2.25, 0.2), low = ease((s - 3.1) / 1.05), hide = up * (1 - low), bout = (span(s, 0.45, 0.85, 0.08) + 0.7 * span(s, 1.12, 1.42, 0.08) + 0.8 * span(s, 2.42, 2.85, 0.08)) * calm, sh = (x) => sin(x * TAU * 10) * bout;
    P.off = 99; P.out = LONG; P.q = 2.5; P.zf = 1.75; P.pile = 1; P.free = 1; P.wind = 0; P.shake = 0; P.raise = hide; P.drop = 1.5 * peek; P.tip = 0.66 * peek; P.shiver = 0.022 * sh(s - 0.04);
    P.y = -0.3 * up + 0.16 * low + 0.06 * peek; P.rx = 0.05 + 0.13 * hide; P.rz = 0.024 * sh(s) - 0.09 * peek; P.x = 0.1 * peek; feet({ x: -0.14, w: -0.22 }, up * (1 - 0.5 * low)); P.ry = 0.07 * peek; F.mood = s < 0.2 ? 'shock' : hide > 0.6 && peek < 0.4 ? 'blink' : s < 4.35 ? 'shock' : 'blink'; F.brow = 1; F.k = 0.8; F.look = peek > 0.4 ? 0.7 * sin((s - 1.55) * 8) : 0; F.up = -0.5 * low;
  }
  // Mended, and careful. Every click lifts the cart a bit further out of its hole, and half of that it slips back. The last one brings it over the rim.
  const CL = Array.from({ length: 7 }, (_, i) => 0.17 + i * 0.068), POP = CL[6];
  const effort = (p) => { let c = 0; CL.forEach((at, i) => { const u = (p - at) * HELPS; c += i < 6 ? 0.092 * snap(u, 0) - 0.045 * ease((u - 0.14) / 0.2) : 0; }); return c + (1 - c) * ease(((p - POP) * HELPS) / 0.46); };
  function helps(t, p, F, calm) {
    const back = ease((p - 0.72) / 0.16), c = effort(p), k = c * (1 - back), hold = ease((p - 0.13) / 0.05) * (1 - ease((p - POP - 0.012) / 0.03)), puff = span(p, POP + 0.03, POP + 0.12, 0.03); let jolt = 0, n = 0; CL.forEach((at) => { jolt += beat((p - at) * HELPS, -0.1, 0.02, 0.05, 0.3); if (p > at) n++; });
    P.cart = 1; P.cu = p; P.q = 0.62 + 0.3 * ease((p - 0.1) / 0.06) * (1 - back) + 2.8 * k; P.out = OUT + 2.7 * k; P.zf = mix(1, 1.9, ease(k * 1.6)); P.wind = 0.1 + 0.125 * (7 - n) * (1 - back) * ease((p - 0.1) / 0.05); P.shake = 0.22 + 0.5 * hold * (0.4 + 0.6 * p / POP);
    // On his toes, all of him over it, cheeks full of air.
    P.y = 0.05 + 0.34 * hold - 0.05 * jolt * hold - 0.24 * puff; P.rx = 0.19 * hold + 0.05 * jolt * hold - 0.14 * puff; P.z = 0.24 * hold + 0.05 * jolt * hold; P.fr = 0.16 * hold - 0.06 * puff; feet({ x: -0.12, w: -0.1, p: 0.42 * hold }); P.rz = 0.03 * sin(p * 60) * hold * calm; P.sigh = puff;
    const ride = p > POP ? (p - POP) / 0.5 : p < 0.1 ? (p + 1 - POP) / 0.5 : -1, look = ride >= 0 && ride < 1 ? sin(ride * PI) : 0; F.look = 0.8 * look; P.ry = 0.26 * look; P.y += 0.05 * abs(sin(t * 9)) * (p > 0.8 && p < 0.98 ? 1 : 0) * calm; F.up = -0.6 * hold; F.mood = p < 0.09 ? 'chuckle' : p < 0.14 ? 'shock' : hold > 0.5 ? (jolt > 0.5 ? 'stun' : 'grit') : p < 0.72 ? 'yawn' : p < 0.8 ? 'smug' : 'haha'; F.brow = hold > 0.3 ? 0.7 : 0; cue('free', p > POP && p < POP + 0.08); cue('mud', p > 0.075 && p < 0.16); CL.forEach((at, i) => i < 6 && cue('tug' + i, p > at && p < at + 0.03));
  }
  // One: a coil jumps out. Nobody saw that; back in it goes, with the boot. Two: how far can he wind himself before he gets scared? Four clicks.
  function fidget(t, p, F, calm) {
    const s = p * 8;
    if (s > 0.4 && s < 3.9) {
      // It pops out: he freezes on his toes, leans over to look at it, checks left and right for witnesses, and gulps it down so hard that he lands on his heels.
      const pop = snap(s, 0.75), inn = ease((s - 2.86) / 0.09), o = pop * (1 - inn), toe = ease((s - 0.75) / 0.08) * (1 - ease((s - 2.84) / 0.06)), bow = ease((s - 1.12) / 0.5) * (1 - ease((s - 2.02) / 0.22)), left = span(s, 2.06, 2.36, 0.1), right = span(s, 2.4, 2.7, 0.1), load = beat(s, 2.66, 2.8, 2.83, 2.9), jerk = beat(s, 2.86, 2.95, 3.06, 3.42), wob = exp(-(s - 0.75) * 2) * sin((s - 0.75) * 19) * (s > 0.75 ? 1 : 0), vain = span(s, 3.4, 3.85, 0.12);
      P.q = IN + 1.45 * o + 0.3 * wob * o - 0.2 * jerk; P.out = OUT + 1.5 * o; P.zf = 1 + 0.75 * o; P.h = 0.2 * hop(clamp01((s - 0.75) / 0.24)); P.wind = 0.1 - 0.05 * o; P.shake = 0.25 + 0.6 * toe * (1 - bow) * (s < 1.2 ? 1 : 0.3);
      P.y += 0.32 * toe - 0.16 * load + 0.04 * jerk; feet({ p: 0.4, x: -0.16, w: -0.16 }, toe); P.rx += 0.3 * bow + 0.12 * load - 0.32 * jerk; P.z += 0.26 * bow - 0.24 * jerk; feet({ p: -0.3 }, jerk); P.ry = 0.34 * (left - right) + 0.16 * vain * sin((s - 3.4) * 9); P.rz += 0.06 * (right - left);
      F.mood = s < 0.75 ? 'smug' : s < 1.2 ? 'shock' : s < 2.0 ? 'sniff' : s < 2.66 ? 'shock' : s < 2.88 ? 'grit' : s < 3.3 ? 'stun' : 'smug'; F.look = 0.95 * (left - right) + 0.9 * vain * sin((s - 3.4) * 9); F.up = -0.9 * bow + 0.4 * vain; F.brow = s > 0.75 && s < 2.66 ? 1 : 0; cue('sproing', s > 0.75 && s < 1); cue('gulp', s > 2.9 && s < 3.2);
    } else if (s >= 3.9 && s < 7.9) {
      const u = s - 4; let c = 0; [0.4, 0.95, 1.45, 1.85].forEach((at, i) => { stamp(u, at, i % 2, 0.85); c += snap(u, at) / 4; }); const fear = ease((u - 1.95) / 0.12), let_ = ease((u - 2.75) / 0.9), k = c * (1 - let_); P.wind = 0.1 + 0.5 * k; P.shake = 0.2 + 1.7 * k * (0.4 + 0.6 * fear); P.tight = k; P.q = mix(IN, 0.42, k); P.out = mix(OUT, 3.4, k); const toe = fear * (1 - let_); P.y += 0.24 * toe - 0.05 * c - 0.14 * span(u, 3.0, 3.6, 0.2); P.rx -= 0.1 * toe - 0.1 * span(u, 3, 3.6, 0.2); feet({ x: -0.26, w: -0.2 }, k); feet({ p: 0.3 }, toe); P.sigh = span(u, 2.85, 3.5, 0.2);
      F.mood = u < 0.4 ? 'smug' : u < 1.5 ? 'chuckle' : u < 1.95 ? 'manic' : u < 2.75 ? 'shock' : u < 3.55 ? 'yawn' : 'smug'; F.look = 0.95 * (span(u, 0.55, 0.9, 0.1) + span(u, 2.15, 2.55, 0.1)); F.brow = fear * (1 - let_); void calm;
    }
  }

  // ---- numbers into joints
  const v = V(), w = V(), u = V(), q1 = new T.Quaternion(), eu = new T.Euler(), UP = V(0, 1, 0), rest = Object.fromEntries(Object.keys(J).map((n) => [n, [J[n].position.clone(), J[n].quaternion.clone()]])), keyRot = J.key.rotation.clone(), slot = V(), EDGE = [[-SOLE[0], SOLE[1]], [SOLE[0], SOLE[1]], [SOLE[0], SOLE[2]], [-SOLE[0], SOLE[2]], [0.52, SOLE[3]], [-0.52, SOLE[3]]], RIDGE = SLOT[1] - AXLE[1], HIPS = [HIP[1] - AXLE[1], 0.52], TOPS = [[0.52, 0.72, 0.29], [0.52, 0.9, 0.15], [0.52, 0.9, -0.15], [0.52, 0.72, -0.29], [0.55, 0.56, 0.34], [0.5, 0.56, 0.5], [0.55, 0.56, -0.66], [0.6, 0.36, 0.8], [0.5, 0.36, 1.04]].flatMap(([x, y, z]) => [V(x, y, z), V(-x, y, z)]), M1 = new T.Matrix4(), CORNERS = [-1.72, 1.72].flatMap((x) => [V(x, -2.03, 2.0), V(x, -2.03, 1.0)]);
  const LEGS = [['L', 1, 1], ['R', -1, 0]], sunk = [0, 0];
  const PIECES = [['body', [-0.6, 0, -2.6], [-1.3, 0.55, 0], 1.2], ['front', [1.7, 0, 3.4], [-PI / 2, 0.32, 0], 2.6], ['window', [-4.6, 0, 0.6], [0, 0, -PI / 2], 2.4], ['key', [4.4, 0, -0.6], [0, 0.9, 0], 3.4], ['clamp', [4.2, 0, 3.2], [-PI / 2, 1, 0], 3.2], ['bootL', [3.9, 0, 1.4], [0, 0.7, 0], 1.6], ['bootR', [-3.4, 0, 3.0], [0, 0.4, PI / 2], 2], ['legL', [2.7, 0, -2.6], [PI / 2, 0.6, 0], 2.4], ['legR', [-4.6, 0, -1.8], [PI / 2, -1.1, 0], 2.6]], HOMES = PIECES.map((x) => V(...x[1])), flying = new Set(PIECES.map((x) => x[0]));
  const o = { out: 0, q: 0, wind: 0, zf: 1, air: 0, up: 0, wave: [0, 0], pile: 0, fall: 9, ring: 0, free: 0, raise: 0, drop: 0, tip: 0, shiver: 0, tight: 0, wild: 0, at: [0, 0, 0, 1, 0, 1] };
  function apply() {
    const t = P.t, sh = P.shake * P.calm, buzz = (a, k) => k * sh * sin(t * a); for (const n of ['front', 'window', 'clamp', 'arbor', 'key', 'cart', 'axleA', 'axleB']) { J[n].position.copy(rest[n][0]); J[n].quaternion.copy(rest[n][1]); }
    J.all.position.set(0, 0, 0); J.all.rotation.set(0, P.turn, 0); const B = J.body; B.quaternion.setFromEuler(eu.set(P.rx + G.rx.x + buzz(83, 0.006), P.ry + buzz(59, 0.004), P.rz + G.rz.x + buzz(71, 0.009), 'YXZ'));
    B.position.set(0, AXLE[1] - HIP[1], 0).applyQuaternion(B.quaternion).add(v.set(P.x + buzz(97, 0.012), HIP[1] + LIFT + min(P.y + G.y.x, 0.5) + P.h + buzz(89, 0.008), P.z)); let low = 9; for (const c of CORNERS) low = min(low, v.copy(c).applyQuaternion(B.quaternion).y); v.set(1, 0, 0).applyQuaternion(B.quaternion); low = min(low, -2.05 * Math.sqrt(max(0, 1 - v.y * v.y)) - 1.7 * abs(v.y)) + B.position.y; if (low < 0.03) B.position.y += 0.03 - low; B.updateMatrix();
    J.front.position.z += P.fr + G.fr.x + buzz(103, 0.006);
    for (const [n, s, i] of LEGS) {
      const f = J['boot' + n], g = (k) => P['f' + k + i], pt = g('p'); f.quaternion.setFromEuler(eu.set(pt, s * g('w'), 0, 'YXZ')); let y = 9; for (const [x, z] of EDGE) y = min(y, v.set(x, 0, z).applyQuaternion(f.quaternion).y);
      const tip = (pt > 0 ? SOLE[3] : SOLE[1]) * (1 - cos(pt)); sunk[i] = y; f.position.set(s * (HIP[0] + g('x')), g('y') + P.h - y * (1 - ease(g('y') / 0.9)), g('z') + tip);
    }
    // He sits down ON his boots: nothing of them ever goes up into the housing.
    for (let k = 0; k < 2; k++) { let deep = 0; M1.copy(B.matrix).invert(); for (const [n] of LEGS) { const f = J['boot' + n]; for (const c of TOPS) { v.copy(c).applyQuaternion(f.quaternion).add(f.position).applyMatrix4(M1); const under = abs(v.z) < 0.64 && abs(abs(v.x) - HIP[0]) < 0.58 ? -2.23 : v.z < 2.1 && v.z > -1.2 && abs(v.x) < 1.76 ? -2.06 : 9; deep = max(deep, v.y - under); } } if (deep <= 0) break; B.position.y += deep; B.updateMatrix(); }
    for (const [n, s, i] of LEGS) {
      const f = J['boot' + n], leg = J['leg' + n], y = sunk[i];
      // Block and rod always point from the ankle to the hip. Out of rod, the boot comes along.
      const top = u.set(s * HIP[0], HIPS[0], 0).applyMatrix4(B.matrix), a = w.set(0, ANKLE, 0).applyQuaternion(f.quaternion).add(f.position); v.subVectors(top, a); let far_ = v.length(); if (far_ > REACH) { v.multiplyScalar((far_ - REACH) / far_); f.position.add(v); a.add(v); v.subVectors(top, a); far_ = REACH; } if (v.y < 0.2) { f.position.y = max(-y, f.position.y - (0.2 - v.y)); a.copy(w.set(0, ANKLE, 0).applyQuaternion(f.quaternion).add(f.position)); v.subVectors(top, a); far_ = v.length(); }
      leg.position.copy(a); leg.quaternion.setFromUnitVectors(UP, v.normalize()); J['rod' + n].position.set(0, far_, 0); J['rod' + n].quaternion.identity();
    }
    // The ribbon, and with it key and arbor.
    slot.set(0, RIDGE, SLOT[2] + P.fr + G.fr.x); const boom = P.die > 0, D = P.die; Object.assign(o, { out: far(P.out), q: max(0.25, P.q + (P.free || P.pile ? 0 : G.q.x)), wind: P.wind, zf: P.zf, air: P.air, up: P.up, pile: P.pile, fall: P.fall, ring: P.ring, free: P.free, raise: P.raise, drop: P.drop, tip: P.tip, shiver: P.shiver, tight: P.tight, wild: boom ? ease(D / 0.16) : 0 }); o.wave[0] = P.wa; o.wave[1] = P.wp;
    if (boom) { const k = clamp01(D / 1.35), h = D < 0.62 ? 2.4 * hop(D / 0.62) : D < 0.95 ? 0.55 * hop((D - 0.62) / 0.33) : 0, sq = 1 - 0.3 * exp(-(D - 0.62) * 5) * cos((D - 0.62) * 21) * (D > 0.62 ? 1 : 0); o.at[0] = mix(0, -1.5, k); o.at[3] = 1.7; o.at[1] = 1.72 * sq + h; o.at[2] = mix(0, 0.9, 1 - (1 - k) ** 2); o.at[4] = 1.4 - 5.2 * (1 - (1 - k) ** 2); o.at[5] = sq; }
    // Key and arbor turn by exactly the turns that are left inside.
    const yaw = P.ry * (1 - P.free); R.lay(o, B.matrix, slot, yaw); R.draw(); const turn = TAU * (loose(far(P.out)) + P.wind + P.spin) + G.key.x; J.key.rotation.set(keyRot.x, keyRot.y, keyRot.z + turn); J.arbor.rotation.set(turn, 0, 0);
    if (P.off >= 0) drop(P.off);
    ride(); if (boom) burst(D);
    const F = P.F, face = me.face; face.express(F.mood, F.k); face.look?.(max(-1, min(1, F.look)), F.up); face.brow = F.brow; face.glow = F.glow; face.flash = clamp01(S.flash ?? 0); face.reduce = !!S.reduce; const flash = me.paint?.shared?.uFlash; if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1); live.dizzy = P.dizzy; live.sigh = P.sigh;
  }
  // The clamp flies off to his left and stays there.
  const cAt = V(4.3, 0, 2.6), c0 = V(), cq = new T.Quaternion(), lieC = Q(-PI / 2, 0, 0.7), axC = V(0.4, 0.8, -0.5).normalize(), alone = new Set();
  function drop(s) { if (s <= 0) return; where(me.root, J.clamp, c0, cq); const k = toss(v, c0, cAt, 0.6, 1.5, s); q1.setFromAxisAngle(axC, (1 - k) * TAU * 1.5); hulls.place('clamp', v, cq.slerp(lieC, min(1, k * 1.2)).premultiply(q1), alone); }
  const bv = V(), bq = new T.Quaternion(), p0 = PIECES.map(() => [V(), new T.Quaternion()]);
  function burst(s) { PIECES.forEach(([n], i) => where(me.root, J[n], ...p0[i])); PIECES.forEach(([n, , turn, tall], i) => { const [at, tq] = p0[i], k = toss(bv, at, HOMES[i], 0.62 + (i % 4) * 0.09, tall, s); bq.setFromAxisAngle(w.set(sin(i * 2.4 + 1), 0.3, cos(i * 2.4)).normalize(), (1 - k) * TAU * (i > 1 ? 1 : 0)); hulls.place(n, bv, tq.slerp(QY(...turn), k).premultiply(bq), flying); }); }
  // The little cart: stuck, pushed, free, once round for joy, and into the mud again.
  const MUD = 5.55, BACK = 0.9, PUSH = 1.0, loop = new T.CatmullRomCurve3([[0, MUD + PUSH], [0.45, 6.85], [1.5, 6.75], [2.45, 6.1], [2.65, 5.3], [2.0, 4.75], [0.95, 5.0], [0, MUD]].map(([x, z]) => V(x, 0, z)), false, 'centripetal'), LEN = loop.getLength();
  // How high a wheel stands: on the floor in the hole, over its soft rim, on the floor again.
  const rim = (x, z) => { const r = hypot(x / 1.18, z - MUD); return 0.17 * max(0, 1 - abs(r - 1.0) / 0.3); };
  function ride() {
    const on = !!P.cart; for (const m of me.cart) m.visible = on; if (!on) return; const p = P.cu; me.cart[3].position.set(0, 0, MUD); let yaw = 0, roll = 0, dist = 0; const g = p > POP + 0.08 ? (p - POP - 0.08) / 0.44 : p < 0.1 ? (p + 1 - POP - 0.08) / 0.44 : -1;
    if (g >= 0) { const e = g < 0.15 ? (g * g) / 0.3 / 0.925 : (g - 0.075) / 0.925, d = min(1, e); loop.getPointAt(d, u); loop.getTangentAt(d, v); yaw = atan2(v.x, v.z); if (g > 0.8) yaw = mix(yaw, yaw < -PI * 0.5 ? -TAU : 0, ease((g - 0.8) / 0.18)); dist = LEN * d + PUSH; roll = -0.09 * sin(min(1, g) * PI); }
    // The roll pushes it: it is where the steel is.
    else { const front = R.info.roll.z + R.info.r + 0.13 + BACK; u.set(0, 0, min(MUD + PUSH, max(MUD, front))); dist = u.z - MUD; }
    const nose = rim(u.x + sin(yaw) * 0.5, u.z + cos(yaw) * 0.5), tail = rim(u.x - sin(yaw) * 0.5, u.z - cos(yaw) * 0.5), stuck = max(0, 1 - hypot(u.x, u.z - MUD) / 0.5) * (g > 0 && g < 0.9 ? 0 : 1), tilt = -(nose - tail) + 0.13 * stuck;
    J.cart.position.set(u.x, 0.36 + (nose + tail) / 2 + 0.5 * abs(sin(tilt)) + 0.7 * abs(sin(roll)), u.z); J.cart.rotation.set(tilt, yaw, roll, 'YXZ'); for (const n of ['axleA', 'axleB']) J[n].rotation.set(dist / 0.36, 0, 0);
  }

  const KEEP = new Set(['t', 'calm', 'off', 'cart', 'cu', 'die', 'spin', 'free', 'pile', 'fall', 'wp']);
  function pose(s) {
    S = s; clock.value = s.time ?? 0; const { time: t = 0, phase: k = 'idle' } = s, old = P, id = k + (s.extra?.act ?? '') + (s.mode ?? '') + ((s.move ?? 0) > 0.5 ? 'walk' : ''); aim(s);
    if (id !== wasK || t < wasT) { from = k !== 'strike' && k !== 'die' && t >= wasT && t - wasT < 0.12 && !old.die && old.free === P.free && old.cart === P.cart ? old : null; start = t; } wasK = id; wasT = t;
    const left = from ? 1 - ease((t - start) / 0.2) : 0; if (left > 0) { for (const n in P) if (typeof P[n] === 'number' && !KEEP.has(n)) P[n] = mix(P[n], from[n] ?? P[n], left); for (const i of [0, 1]) if (abs(from['fx' + i] - P['fx' + i]) + abs(from['fw' + i] - P['fw' + i]) + abs(from['fz' + i] - P['fz' + i]) > 0.02) P['fy' + i] += 0.12 * hop(left); }
    apply();
  }

  // ---- time passes
  const seenCues = {}, was = V(), vel = V(), acc = V(), top = V(), rootWas = V(), turned = new T.Quaternion(); let seen = 0;
  const dust = (fx, joint, at, n = 5, r = 0.24, speed = 1.6) => fx?.emit('puff', { on: joint, at, n, r, speed });
  function happen(name, fx) {
    const i = name.startsWith('stamp') ? +name[5] : 0, side = i ? 'bootL' : 'bootR';
    if (name.startsWith('stamp')) { dust(fx, J[side], [0, 0.05, 0.3], 5, 0.2, 1.9); G.key.v += 3; G.q.v += 1.6; G.fr.v += 0.8; if (P.k === 'wind') fx?.emit('slam', { on: J[side], at: [0, 0.03, 0.2], r: 0.7, cracks: false, star: false }); }
    else if (name.startsWith('step')) dust(fx, J[name[4] === '1' ? 'bootL' : 'bootR'], [0, 0.05, 0.4], 2, 0.16, 1);
    else if (name === 'twang') { fx?.emit('sparks', { on: J.front, at: [0, -1.7, 1], dir: [0, 0.3, 1], n: 16, speed: 6 }); fx?.emit('slash', { on: J.body, at: [3, 0, 0], axis: [1, 0, 0], dir: [0, 0.4, -1], r: 0.55, sweep: -3, wide: 0.07, life: 0.25, color: 'cream' }); dust(fx, J.all, [0, 0.05, 2.4], 9, 0.3, 2.6); G.fr.v += 2; G.key.v -= 9; }
    else if (name === 'reach') { fx?.emit('slam', { on: J.all, at: [0, 0.03, 6.8], r: 1.0, cracks: false }); dust(fx, J.all, [0, 0.05, 6.9], 8, 0.28, 2.4); }
    else if (name === 'slap' || name === 'nose') { fx?.emit('clink', { on: J.front, at: name === 'nose' ? [0, 0.7, 1.2] : [0, -1.2, 1.2], r: 0.8 }); G.rx.v -= 1.2; G.key.v += 6; G.q.v -= 3; }
    else if (name.startsWith('toot')) { fx?.emit('puff', { on: J.front, kind: 'steam', at: [0, -1.6, 1.2], dir: [0, 0.2, 1], n: 6, r: 0.22, speed: 3 }); G.fr.v += 1.2; G.key.v -= 6; }
    else if (name === 'clamp') { fx?.emit('sparks', { on: J.front, at: [1.3, -1.7, 1], dir: [1, 0.6, 0.6], n: 16, speed: 5 }); fx?.emit('clink', { on: J.front, at: [1.3, -1.7, 1.1], r: 0.8 }); G.rz.v += 1.2; }
    else if (name === 'flop') { dust(fx, J.all, [0, 0.05, 3.2], 8, 0.28, 2); G.wave.v += 5; }
    else if (name.startsWith('empty')) { G.key.v += 7; G.wave.v += 2.4; } else if (name === 'gulp') { fx?.emit('clink', { on: J.front, at: [0, -1.7, 1.1], r: 0.6 }); dust(fx, J.all, [0, 0.05, -0.8], 5, 0.2, 1.4); G.key.v += 9; } else if (name.startsWith('tug')) { fx?.emit('oil', { on: J.ground, at: [0, 0.35, MUD - 1], n: 3, dir: [0, 1, -0.5], size: 0.07 }); G.key.v += 4; }
    else if (name === 'sproing') { fx?.emit('sparks', { on: J.front, at: [0, -1.7, 1], dir: [0, 0.6, 1], n: 6, speed: 3 }); G.key.v -= 5; } else if (name === 'mud' || name === 'free') fx?.emit('oil', { on: J.ground, at: [0, 0.35, MUD + (name === 'mud' ? 0 : 0.9)], n: 10, dir: [0, 1, name === 'mud' ? -0.4 : 0.5], size: 0.1 });
    else if (name === 'boom') fx?.emit('blast', { on: J.all, at: [0, 3, 0], r: 1.8, colors: ['red', 'yellow', 'blue', 'steel'] }); else if (name.startsWith('ha')) dust(fx, J.all, [name[2] === '1' ? 1 : -1, 0.05, 0.4], 2, 0.16, 1);
  }
  function tick(dt, camera) {
    void camera; if (dt > 0) {
      dt = min(dt, 0.1); const size = me.root.scale.x || 1, k = P.calm; v.copy(me.root.position).divideScalar(size); if (seen) { const dx = v.x - rootWas.x, dz = v.z - rootWas.z, go = hypot(dx, dz); if (go > 1e-4 && go < 2) way += dx * sin(me.root.rotation.y) + dz * cos(me.root.rotation.y); else way += SPEED * (S.move ?? 0) * dt; } rootWas.copy(v);
      J.body.updateWorldMatrix(true, false); top.setFromMatrixPosition(J.body.matrixWorld).divideScalar(size); J.body.getWorldQuaternion(turned).invert(); acc.set(0, 0, 0); if (seen && !P.die && top.distanceTo(was) < 40 * dt + 0.3) { acc.copy(top).sub(was).divideScalar(dt); v.copy(acc); acc.sub(vel).divideScalar(max(dt, 1 / 60)).clampLength(0, 120); if (seen < 2) acc.set(0, 0, 0); vel.copy(v); seen = 2; } else { vel.set(0, 0, 0); seen = 1; } was.copy(top); const a = acc.applyQuaternion(turned).multiplyScalar(k);
      run(G.y, dt, P.y); run(G.rx, dt, P.rx, -a.z * 0.04); run(G.rz, dt, P.rz, a.x * 0.04); run(G.fr, dt, 0, -a.z * 0.05); run(G.key, dt, 0, a.y * 0.12); run(G.q, dt, 0, -a.y * 0.16 - a.z * 0.08); run(G.wave, dt, 0);
      if (P.die > 0) P.on.boom = true; for (const n in P.on) if (!seenCues[n]) { seenCues[n] = true; happen(n, me.fx); } for (const n in seenCues) if (!P.on[n]) delete seenCues[n];
      const b = floor(((S.time ?? 0) + 1.3) / 3.4); if (b !== winks) { winks = b; if (S.phase === 'idle') me.face.blink?.(); } apply();
    }
    me.face?.tick?.(dt);
  }
  pose(S);
  return { pose, tick, punch([x, , z], power = 1) { G.rx.v += 1.6 * z * power; G.rz.v -= 1.6 * x * power; G.y.v -= 1.4 * power; G.q.v += 3 * power; G.key.v += 5 * x * power; G.fr.v -= 1.2 * power; } };
}
