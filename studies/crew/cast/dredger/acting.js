// What the dredger does. aim() turns a state into plain numbers (P), apply() turns numbers and springs into joints: body, three legs on planted
// feet, turntable, jib and ram, the rope from drum to pulley to hook, and the pail, a true pendulum on whatever rope is out (tick()).
// Everything he does goes round `P.turn`, in whole steps of his feet: a foot that stands, stands.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { V, mix, spring, run, keys, ring, leg, world, burst, rehang } from '../slinger/limbs.js';
import { MID, HIPS, THIGH, SHIN, ANKLE, FEET, SLEW, PIVOT, JIB, WHEEL, LUFF, RAM, LUG, EYE, DEEP } from './model.js';
const { exp, floor, hypot, atan2, sqrt } = Math, NONE = Object.freeze({}), TAU = 2 * PI, N = [0, 1, 2];
export const CARD = {
  name: 'Dredger', line: 'A tall, nervous waiter who carries everything with the greatest care and spills it all.', weapon: 'Scoops a pail of slime, winds up in growing circles and lets it fly all the way round him. The swing takes him along for the walk.',
  tool: 'Punch the eye off the hook while the pail is down: it drops. He swings the bare hook until the rope ties up his own legs.', helps: 'His pail is a lift now. He sets parcels down so softly that nothing even tips.', size: [3.3, 3.9, 17],
};
export const WIND = 3.4, SWEEP = 2.3, SERVE = [1.7, 1.3], GONE = 7.6;
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'Round it goes!': [['notice', 0.6], ['wind', WIND], ['strike', SWEEP], ['recover', 2.4]], 'Serve': [['wind', SERVE[0], { mode: 'serve' }], ['strike', SERVE[1], { mode: 'serve' }], ['recover', 2, { mode: 'serve' }]],
  'Walk': [['idle', 3, { move: 1 }]], 'Fidget': [['idle', 8.6, { calm: true }]], 'Laugh': [['laugh', 2]], 'Gasp': [['gasp', 0.8]], 'Panic': [['panic', 1.5]], 'Fume': [['fume', 1]], 'Punched': [['ouch', 0.45, { hit: 1 }]], 'Dizzy': [['stun', 2, { hit: 1 }]],
  'Disarmed': act('disarmed', GONE), 'Surrender': act('surrender', 4), 'Helps': [...act('helps', 5), ...act('helps', 5)], 'Knocked out': [['die', 2.6]],
};
const ROPE = 3.35, LEVEL = 0.72, CYCLE = 1.15, DUTY = 0.7, PACE = 1.05 / SCALE, STEPS = 6, G0 = 62, LONG = 13, SIZE = EYE + DEEP + 0.66, FLOOR = 0.06; // SIZE: from the end of the rope down to the bottom of the pail
const PAILOFF = [3.1, 0, 3.0], HOOKOFF = [-1.5, 0.2, 2.9];
const clicks = (u, n) => { if (u <= 0) return 0; if (u >= 1) return 1; const i = floor(u * n), s = u * n - i, k = min(1, s / 0.45); return (i + k * k * (3 - 2 * k)) / n; };
// Up and down a stair without ever standing between two steps for long: [height of the stair, 0..1 through the air].
const stair = (u) => { const i = floor(u), s = (u - i - 0.58) / 0.42; return s <= 0 ? [i, 0] : [i + ease(s), s]; };

export function makeActing(me) {
  const J = me.joints, root = me.root, live = (me.live = { dizzy: 0 });
  const fresh = () => { const o = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, turn: 0, slew: 0, luff: LUFF, L: ROPE, sx: 0, sz: 0, tip: 0, twist: 0, level: LEVEL, cross: 0, bend: 0, fall: 0, loose: 1, squeeze: 0, wrap: 0, whirl: 0 }; for (const i of N) o['x' + i] = o['y' + i] = o['z' + i] = o['p' + i] = o['q' + i] = 0; return o; };
  const calmStuff = () => ({ blob: 0, at: [0, 0, 0], long: 1, splat: 0, spot: [0, 0, 3.4], pail: 0, hook: 0, gift: false, stream: 0, boom: -1 });
  let slack = 0, P = fresh(), L = calmStuff(), F = {}, from = null, start = -9, wasK = '', wasT = -9, S = { time: 0, phase: 'idle', p: 0 }, prev = { what: '', p: 0 }, speed = null, winks = 0;
  const G = { rx: spring(7, 0.2, 0.3, 0.2), rz: spring(7, 0.2, 0.3, 0.2), y: spring(13, 0.2, 0, 0.3), jib: spring(19, 0.13, 0.25, 0.16), key: spring(40, 0.16, 0.6, 0.5), juiceX: spring(11, 0.12, 0, 0.42), juiceZ: spring(11, 0.12, 0, 0.42) }, swing = { x: 0, z: 0, vx: 0, vz: 0, L: ROPE };
  const foot = (i, x, y, z, pitch = 0) => { P['x' + i] = x; P['y' + i] = max(0, y); P['z' + i] = z; P['p' + i] = pitch; };

  // One leg at a time, like something that has been told not to wake anybody.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * PACE, reach = min(1.05, (v * DUTY * CYCLE) / 2), up = min(1, m * 1.3), c = t / CYCLE;
    for (const i of N) { const u = (((c + [0, 0.667, 0.333][i]) % 1) + 1) % 1; if (u < DUTY) foot(i, 0, 0, reach * (1 - (2 * u) / DUTY), 0.34 * ease((u / DUTY - 0.8) / 0.2) * up); else { const s = (u - DUTY) / (1 - DUTY); foot(i, 0, 1.05 * sin(PI * s) ** 0.8 * up, reach * (-1 + 2 * ease(s)), (0.34 * (1 - ease(s / 0.4)) - 0.3 * sin(PI * s)) * up); } }
    const q = c * TAU; P.x = 0.16 * up * sin(q + 0.5); P.rz = -0.05 * up * sin(q + 0.2); P.y -= 0.16 * up + 0.07 * up * cos(3 * q); P.rx += 0.03 * up; P.ry = 0.07 * up * sin(q); P.luff += 0.03 * up * sin(3 * q); P.L -= 0.3 * up;
  }

  function aim({ time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, mode = '', yaw = 0, reduce = false, extra = NONE }) {
    P = fresh(); L = calmStuff(); extra = extra ?? NONE; F = { mood: 'idle', look: 0, up: 0, brow: 0.25, glow: 0 }; live.dizzy = 0;
    const calm = reduce ? 0.35 : 1, b = sin(t * 2.1) * calm;
    P.y = 0.05 * b; P.x = 0.07 * sin(t * 1.05) * calm; P.rz = -0.02 * sin(t * 1.05) * calm; P.rx = 0.02 + 0.012 * sin(t * 2.1 - 0.7) * calm; P.luff += 0.012 * sin(t * 2.1 - 1) * calm;
    if (extra.broken) lost(); walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 8), serve = mode === 'serve';
    if (k === 'wind') serve ? draw(p * SERVE[0], t, calm) : scoop(p * WIND, t, calm);
    else if (k === 'strike') serve ? dish(p * SERVE[1], t, calm) : sweep(p * SWEEP, t, calm);
    else if (k === 'recover') again(p, serve, t, calm);
    else if (k === 'act') (extra.act === 'surrender' ? surrender : extra.act === 'helps' ? helps : extra.act === 'disarmed' ? disarmed : strut)(p, t, calm);
    else if (k === 'die') fold(p, t, calm);
    else if (k === 'stun') dizzy(p, t, calm);
    else if (f.mood) emote(k, p, t, f, calm);
    else if (k === 'idle' && extra.calm && !extra.broken && m < 0.05) fidget(t, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle' || k === 'recover') P.rx -= 0.14 * clamp01(flash);
    P.t = t; P.calm = calm;
  }
  const lost = () => { L.pail = L.hook = 9; P.L = 0.3; P.level = 0; P.loose = 0; };
  // Weight on the legs that stand while one is in the air.
  const lean = (dx, dz) => { P.x += dx; P.z += dz; };

  // ---- down into the puddle, tip, fill, up again without a drop, and then round and round and wider
  const FULL = 5.35; // rope out when the pail is on the floor (he bends as well)
  function scoop(q, t, calm) {
    const low = keys(q, [[0, 0], [0.42, 1], [0.86, 1], [1.34, 0]]), dip = beat(q, 0.40, 0.56, 0.70, 0.92), up = clicks((q - 0.86) / 0.58, 5), u = clamp01((q - 1.5) / 1.9), big = u * u;
    P.L = q < 0.86 ? keys(q, [[0, ROPE], [0.40, FULL, 'i'], [0.86, FULL]]) : mix(FULL, ROPE - 0.25, up) + 0.95 * big; P.y += -0.95 * low - 0.95 * big; P.luff = LUFF - 0.17 * low - 0.10 * big + 0.03 * beat((q - 0.86) * 5 / 0.58 % 1, 0, 0.2, 0.3, 0.9) * (q > 0.86 && q < 1.44); P.tip = 0.95 * dip; P.level = mix(0.18, 0.92, ease((q - 0.5) / 0.3)); if (q < 0.5) P.level = mix(LEVEL, 0.18, ease(q / 0.4));
    P.rx += 0.22 * low - 0.05 * up * (1 - u); L.splat = 0.85 * keys(q, [[0.1, 0], [0.4, 1], [0.7, 1], [1.2, 0]]); L.spot = [0, 0, 3.45];
    // Nothing spilled. He cannot believe it himself.
    const proud = beat(q, 1.40, 1.5, 1.56, 1.7), az = TAU * 2 * u ** 1.35, wide = 0.10 * ease(u / 0.15) + 0.52 * big; P.sx = wide * sin(az); P.sz = wide * cos(az) * (cos(az) < 0 ? 0.62 : 1); P.slew = 0.30 * sin(az) * u;
    // He leans against it, and one foot after the other gets light.
    const a = 0.02 + 0.14 * u; P.rx += -a * cos(az) * ease(u / 0.1); P.rz += a * sin(az) * ease(u / 0.1); lean(-0.42 * u * sin(az), -0.42 * u * cos(az));
    for (const i of N) { const at = atan2(FEET[i][0], FEET[i][1]), light = max(0, cos(az - at - PI)) ** 3 * u; P['y' + i] = 0.34 * light; P['p' + i] = 0.25 * light; }
    F.mood = q < 0.4 ? 'idle' : q < 0.9 ? 'grit' : q < 1.4 ? 'shock' : q < 1.66 ? 'smug' : u < 0.55 ? 'grit' : 'manic'; F.up = q < 0.9 ? -0.9 * low : -0.4 * (1 - u); F.look = 0.8 * sin(az) * ease(u / 0.1); F.brow = 0.5 * (1 - u) - 0.6 * u; F.glow = 0.7 * u; P.az = az; void proud;
  }
  // The pail goes round him twice. The first time he turns the crane, the second time the crane turns him.
  function sweep(s, t, calm) {
    const all = keys(s, [[0, 0], [1.72, 1, 'o'], [2.3, 1]]), az = 2 * TAU * all, turn = TAU * keys(s, [[0.38, 0], [0.9, 0.42, 'i'], [1.95, 1, 'o']]), out = keys(s, [[0, 0.62], [0.16, 0.80], [0.95, 0.76], [1.9, 0.14]]), lag = 0.30 * (1 - all), low = keys(s, [[0, 1], [0.12, 1.45], [0.9, 1.25], [1.8, 0]]);
    P.sx = out * sin(az - lag); P.sz = out * cos(az - lag); P.slew = az; P.L = keys(s, [[0, ROPE + 0.70], [0.18, ROPE + 1.1], [1.0, ROPE + 0.9], [2.0, ROPE - 0.1]]); P.y += -0.95 * low; P.luff = keys(s, [[0, LUFF - 0.10], [0.15, LUFF - 0.24], [1.0, LUFF - 0.14], [2.0, LUFF]]); P.level = keys(s, [[0, 0.92], [0.12, 0.85], [1.3, 0.22]]); L.stream = beat(s, 0.03, 0.12, 0.95, 1.5);
    // First he holds against it, then he hangs after it.
    const hold = keys(s, [[0, 1], [0.4, 0.9], [0.75, -0.9], [1.5, -0.6], [2.2, 0]]), a = 0.17 * hold; P.rx += -a * cos(az); P.rz += a * sin(az); lean(-0.45 * hold * sin(az), -0.45 * hold * cos(az)); pace(turn, 0.85); P.fix = 1;
    F.mood = s < 0.45 ? 'manic' : s < 1.75 ? 'shock' : 'dazed'; F.glow = 0.7 * (1 - ease(s / 0.6)); F.brow = 0.6 * ease((s - 0.4) / 0.2); F.look = 0.8 * sin(az - turn);
  }
  // Tiptoe round himself: `turn` is where the body faces, the feet follow in STEPS steps a turn, each in its own time.
  function pace(turn, high) { P.turn = turn; const u = (turn / TAU) * STEPS; for (const i of N) { const o = [0, 0.29, 0.56][i], [a, s] = stair(u + o), w = ((a) * TAU) / STEPS; P['q' + i] = w; P['y' + i] = high * sin(PI * s) * (s > 0); const on = turn > 0.02 && turn < TAU - 0.02 ? 1 : 0; P['p' + i] = 0.34 * on * (1 - 0.6 * (s > 0) * sin(PI * s)); } }
  function again(p, serve, t, calm) {
    // A swaying mast; then the look into the pail: empty. One drop is left.
    const sway = (1 - ease(p / 0.4)) * ring(p + 0.02, serve ? 1.2 : 2.2, 1.5), look = beat(p, 0.26, 0.40, 0.72, 0.9), shake = beat(p, 0.44, 0.47, 0.56, 0.60); P.rz += 0.16 * sway * !serve; P.x += 0.5 * sway * !serve; P.sz = 0.3 * ring(p, 2.2, 5); if (!serve) for (const i of N) { const u = p * 4.4 + i / 3, s = p < 0.36 ? max(0, sin(TAU * u)) : 0; P['y' + i] = 0.3 * s; P['p' + i] = 0.2 * s; }
    P.L = ROPE - 1.45 * look; P.luff = LUFF + 0.20 * look; P.tip = 1.75 * beat(p, 0.42, 0.5, 0.62, 0.74) + 0.18 * shake * sin(p * 190); P.level = keys(p, [[0, 0.22], [0.42, 0.2], [0.46, 0.05], [0.72, 0.06], [1, LEVEL]]); P.rx += 0.16 * look; P.z += 0.1 * look; P.y -= 0.2 * look;
    if (p > 0.60 && p < 0.80) { const u = (p - 0.60) / 0.13; L.blob = 0.32; L.at = [0, 4.2 - 4.1 * min(1, u) ** 2, 3.5]; L.long = 1.4; if (u > 1) L.blob = 0; } L.splat = 0.3 * beat(p, 0.72, 0.75, 0.86, 0.98); L.spot = [0, 0, 3.5];
    F.mood = p < 0.26 ? 'dazed' : p < 0.42 ? 'idle' : p < 0.72 ? 'shock' : p < 0.9 ? 'dazed' : 'idle'; F.up = -0.5 * look; F.brow = 0.9 * look + 0.25; live.dizzy = serve ? 0 : 0.8 * (1 - ease((p - 0.15) / 0.15));
  }
  // ---- the short way: a plain swing, back, and into your face
  function draw(q, t, calm) {
    const back = keys(q, [[0, 0], [0.4, 0.4], [0.72, 0.12], [1.15, 1], [1.7, 1]]), hold = ease((q - 1.15) / 0.2); P.sz = -0.40 * back + 0.20 * beat(q, 0.45, 0.66, 0.68, 0.95); P.L = ROPE + 0.75 * back; P.y += 0.22 * back; P.z = -0.38 * back; P.rx += -0.16 * back; P.luff = LUFF + 0.12 * back; P.level = mix(LEVEL, 0.7, back); for (const i of [0, 1]) P['p' + i] = 0.30 * back;
    P.rz += 0.012 * hold * sin(t * 42) * calm; P.sx = 0.03 * hold * sin(t * 8); F.mood = q < 0.4 ? 'idle' : q < 1.15 ? 'grit' : 'wink'; F.brow = -0.4 * back; F.glow = 0.6 * back; F.up = -0.5 * (1 - back);
  }
  function dish(s, t, calm) {
    P.sz = keys(s, [[0, -0.40], [0.26, 0.62, 'i'], [0.36, 0.74, 'o'], [0.86, -0.22], [1.3, 0.08]]); P.L = keys(s, [[0, ROPE + 0.75], [0.3, ROPE + 0.55], [1.1, ROPE]]); const go = beat(s, 0.03, 0.24, 0.32, 0.8), late = beat(s, 0.3, 0.5, 0.6, 1.2); P.tip = -0.75 * beat(s, 0.18, 0.28, 0.4, 0.8); P.z = -0.38 * (1 - ease(s / 0.15)) + 0.62 * go - 0.2 * late; P.rx += -0.16 * (1 - ease(s / 0.15)) + 0.26 * go - 0.12 * late; P.y += 0.22 * (1 - ease(s / 0.2)) - 0.4 * go; P.luff = LUFF + 0.12 - 0.25 * go + 0.13 * ease(s); P.p2 = 0.5 * go; P.y2 = 0.35 * go; P.level = keys(s, [[0, 0.7], [0.22, 0.66], [0.34, 0.2]]); L.stream = beat(s, 0.12, 0.2, 0.3, 0.55);
    const u = s - 0.27, T0 = 0.62; if (u > 0) { const a = [0, 4.7, 7.0], b = [0.25, 0.2, 10.4], k = min(1, u / T0); L.blob = u < T0 ? 1.15 * min(1, 0.4 + u * 6) : 0; L.at = [mix(a[0], b[0], k), a[1] + (b[1] - a[1]) * k + 4 * k * (1 - k) * 1.25, mix(a[2], b[2], k)]; L.long = 1.25; L.spot = [b[0], 0, b[2]]; L.splat = 0.9 * ease((u - T0) / 0.1) * (1 - ease((s - 1.12) / 0.18)); }
    F.mood = s < 0.1 ? 'grit' : s < 0.9 ? 'manic' : 'smug'; F.glow = 0.7 * (1 - ease(s)); F.up = 0.4 * go;
  }

  // ---- feelings
  function emote(k, p, t, f, calm) {
    F.mood = f.mood; P.rx += f.lean * 0.55; P.rz += f.roll * 0.7; P.ry += f.look; F.look = f.look; P.y -= f.squash * 2.2;
    if (k === 'laugh') {
      // The pail goes up and down like a yo-yo and he knocks his knees.
      const on = ease(p / 0.1) * (1 - ease((p - 0.9) / 0.1)), h = abs(sin(t * 8)); P.L = ROPE - (0.95 * h - 0.2) * on; P.y += -0.75 * on + 0.35 * h * on * calm; P.bend = 0.9 * on; for (const i of [0, 1]) foot(i, (i ? -0.55 : 0.55) * on, 0, 0.1 * on, 0); P.tip = 0.16 * sin(t * 16) * on; F.up = 0.4 * f.back; P.whirl = 0; if (p > 0.55 && p < 0.9) { L.blob = 0.26; const u = (p - 0.55) / 0.2; L.at = [0.55, max(0, 4.1 - 4.1 * u * u), 3.7]; if (u > 1) { L.blob = 0; } } L.splat = 0.28 * beat(p, 0.74, 0.77, 0.9, 1); L.spot = [0.55, 0, 3.7];
    } else if (k === 'notice') { const up = beat(p, 0.03, 0.2, 0.55, 0.95); P.y += 0.36 * up; P.L = ROPE - 0.7 * up; for (const i of N) P['p' + i] = 0.4 * up; P.luff += 0.16 * up; }
    else if (k === 'gasp') { const up = beat(p, 0, 0.12, 0.6, 1), h = clamp01((p - 0.06) / 0.62); P.y += 0.3 * up; P.L = ROPE - 1.0 * up + 0.2 * ring(p - 0.12, 4, 6); for (const i of N) P['p' + i] = 0.5 * up; P.loose = 0.25; P.level = LEVEL - 0.3 * (h > 0 && h < 1); if (h > 0 && h < 1) { L.blob = 0.95; L.at = [0, 4.7 + 4 * h * (1 - h) * 2.2 + 0.4 * up, 4.4 - 0.7 * h]; L.long = 1.15; } F.up = 0.8 * up; }
    else if (k === 'panic') { const on = beat(p, 0, 0.08, 0.9, 1); P.L = ROPE - 1.9 * on; for (const i of N) { const s = sin(t * 27 + i * 2.1); foot(i, -FEET[i][0] * 0.3 * on, 0.42 * max(0, s) * on * calm, -FEET[i][1] * 0.3 * on, 0.3 * on); } P.y += 0.12 * on; P.slew = 0.5 * sin(t * 6) * on; P.sx = 0.16 * sin(t * 13) * on; }
    else if (k === 'fume') { const up = max(0, f.hop) * 1.8; P.y += up * 0.8; P.y0 = up * 1.5; P.p0 = 0.2 * up; P.x += 0.25 * min(1, up * 2); P.L = ROPE - 0.8 * up; F.brow = -1; F.glow = 0.3; }
    else if (k === 'ouch') { P.bend = 0.4 * f.squash; P.x -= f.roll * 1.2; P.z += f.lean * 0.8; P.slew = -f.roll * 1.2; P.y1 = 0.6 * beat(p, 0, 0.15, 0.3, 0.7) * (f.roll > 0); P.y0 = 0.6 * beat(p, 0, 0.15, 0.3, 0.7) * (f.roll <= 0); }
  }
  // Knees like noodles, and the crane goes looking for the way home.
  function dizzy(p, t, calm) {
    const on = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.15)), u = p * 2, a = u * 5.4, hit = beat(p, 0, 0.03, 0.05, 0.2); P.x = 0.75 * sin(a) * on; P.z = 0.5 * cos(a) * on; P.y += (-0.95 - 0.25 * sin(2 * a)) * on; P.rz = -0.2 * sin(a + 0.5) * on * calm; P.rx = 0.16 * cos(a + 0.5) * on * calm - 0.25 * hit; P.slew = TAU * ease(p / 0.92); P.luff = LUFF - 0.2 * on; P.L = ROPE - 0.8 * on; P.sx = 0.42 * sin(P.slew) * on; P.sz = 0.42 * cos(P.slew) * on; P.bend = -0.5 * on; F.mood = p < 0.32 ? 'stun' : 'dazed'; F.look = sin(a) * on; F.up = cos(a) * on; live.dizzy = on;
  }
  function fidget(t, calm) {
    const taste = now(t, 8.6, 3.2, 0.7), stork = now(t, 8.6, 3, 4.9);
    if (taste >= 0) {
      // Up to his nose with it. Is it warm, is it green, is it full? It is. He bows.
      const on = span(taste, 0.16, 0.66, 0.14), sniff = on * max(0, sin(taste * 60)) ** 2 * (taste > 0.26 && taste < 0.52), bow = beat(taste, 0.70, 0.80, 0.86, 0.98); P.L = ROPE - 1.62 * clicks((taste - 0.06) / 0.18, 4) * (1 - ease((taste - 0.6) / 0.14)); P.luff = LUFF + 0.20 * on; P.rx += 0.14 * on - 0.03 * sniff + 0.34 * bow; P.z += 0.12 * on - 0.2 * bow; P.y += -0.12 * on - 0.35 * bow; P.rz += 0.07 * on; F.mood = taste < 0.3 ? 'idle' : taste < 0.54 ? (sniff > 0.3 ? 'sniff' : 'sleepy') : 'smug'; F.up = -0.6 * on - 0.5 * bow; F.brow = 0.6 * on; P.sz = -0.10 * bow;
    } else if (stork >= 0) {
      // Something on his shoe. He lifts it, he shakes it, and he should not have.
      const on = span(stork, 0.12, 0.74, 0.12), shake = beat(stork, 0.26, 0.30, 0.42, 0.46), tilt = beat(stork, 0.44, 0.56, 0.62, 0.76); foot(1, 0.35 * on + 0.5 * tilt, 1.35 * on + 0.35 * tilt, 0.55 * on + 0.14 * shake * sin(stork * 150), -0.35 * on + 0.35 * shake * sin(stork * 150)); lean(-0.62 * on + 0.35 * tilt, -0.32 * on); P.rz += 0.05 * on - 0.24 * tilt + 0.05 * tilt * sin(stork * 60); P.rx += 0.10 * on - 0.12 * tilt; P.slew = -0.95 * tilt; P.luff += 0.1 * tilt; F.look = 0.8 * on - 0.8 * tilt; F.up = -0.9 * on * (1 - tilt); F.mood = tilt > 0.25 ? 'shock' : stork > 0.76 ? 'smug' : shake > 0.1 ? 'grit' : 'idle'; F.brow = 0.5;
    }
  }
  function strut(p) { const s = p * TAU; for (const i of N) { const u = max(0, sin(s + (i * TAU) / 3)); foot(i, 0, 0.8 * u, 0, -0.2 * u); } P.rz = 0.05 * sin(s); P.x = 0.15 * sin(s + 0.5); F.mood = 'smug'; }

  // ---- the pail falls. He has a hook left, and swings it, until the rope finds something to go round: his own legs.
  function disarmed(p, t, calm) {
    const q = p * GONE, jolt = beat(q, 0, 0.06, 0.1, 0.6), see = beat(q, 0.35, 0.6, 1.2, 1.5), tall = beat(q, 1.45, 1.7, 1.95, 2.2), u = clamp01((q - 2.0) / 1.7), az = TAU * 3 * u ** 1.3, wide = 0.75 * ease(u / 0.3) * (1 - ease((q - 3.6) / 0.25)), tie = ease((q - 3.55) / 0.55), free = ease((q - 5.75) / 0.14), tied = tie * (1 - free);
    L.pail = max(0.001, q); P.level = keys(q, [[0, LEVEL], [0.42, 0.45], [0.7, 0.02]]); P.y += 0.42 * jolt + 0.25 * tall - 0.3 * see; P.luff = LUFF + 0.22 * jolt - 0.12 * see + 0.1 * tall; P.L = keys(q, [[0, ROPE], [0.12, ROPE - 0.9, 'o'], [0.5, ROPE - 0.3], [2.0, ROPE - 0.4], [3.5, ROPE + 0.7], [4.1, 6]]); P.sz = 0.55 * ring(q, 1.5, 2.6); P.rx += 0.18 * see - 0.12 * tall; P.rz += -0.14 * jolt - 0.05 * see; P.ry = 0.4 * see * 0.8;
    P.sx = wide * sin(az); P.sz += wide * cos(az) * (cos(az) < 0 ? 0.6 : 1); P.slew = 0.35 * sin(az) * ease(u / 0.2) * (1 - tie) + 0.35 * see; lean(-0.25 * wide * sin(az), -0.25 * wide * cos(az)); P.wrap = 2.35 * tie * (1 - free);
    // Tied: feet together, two small hops for balance.
    P.squeeze = 0.66 * tied; const hop1 = beat(q, 4.5, 4.62, 4.66, 4.8), hop2 = beat(q, 5.0, 5.12, 5.16, 5.3), sway = tied * sin(q * 7) * 0.13; P.y += 0.45 * (hop1 + hop2) + 0.05 * tied; for (const i of N) { P['y' + i] = 0.45 * (hop1 + hop2) + (tie > 0 && tie < 1 ? 0.25 * sin(PI * tie) : 0) + (free > 0 && free < 1 ? 0.3 * sin(PI * free) : 0); } P.rz += sway * calm; P.x += -sway * 2.2; for (const i of N) P['x' + i] += 0.28 * (ease((q - 4.5) / 0.3) - ease((q - 5.0) / 0.3)); P.x += 0.28 * (ease((q - 4.5) / 0.3) - ease((q - 5.0) / 0.3));
    // The rope tears, the drum swallows it, the hook stays where it falls.
    if (q > 5.75) { L.hook = q - 5.75; P.L = keys(q, [[5.75, 5], [6.15, 0.3, 'i']]); P.whirl = 0; const sit = ease((q - 5.85) / 0.35); P.y += -1.25 * sit - 0.25 * ring(q - 6.2, 2, 4); P.bend = 0.35 * sit; P.rx += 0.12 * sit; P.luff -= 0.35 * ease((q - 6.1) / 0.8) - 0.1 * ring(q - 6.15, 3, 4); F.up = -0.6 * sit; P.loose = 1 - free; }
    L.spot = [PAILOFF[0] - 0.6, 0, PAILOFF[2] + 0.9]; L.splat = 0.95 * ease((q - 0.45) / 0.35);
    F.mood = q < 0.25 ? 'stun' : q < 1.4 ? 'shock' : q < 2.05 ? 'smug' : q < 3.55 ? (u > 0.4 ? 'manic' : 'grit') : q < 5.75 ? (hop1 + hop2 > 0.3 ? 'stun' : 'shock') : 'shock'; F.look = 0.7 * see + 0.8 * sin(az) * (u > 0 && u < 1); if (q < 5.75) F.up = -0.6 * see - 0.9 * tied; F.brow = 0.8 * max(see, tied, free); F.glow = 0.4 * wide;
  }
  // He folds down until his knees stand before his eyes, crossed.
  function surrender(p, t, calm) {
    const q = p * 4; lost(); L.pail = L.hook = 9; const small = keys(q, [[0, 0.35], [0.24, 1, 'o'], [3.0, 1], [4.0, 0.42]]), shut = keys(q, [[0, 0], [0.26, 1, 'o'], [1.5, 1], [1.82, 0.52], [2.0, 0.52], [2.1, 1], [2.5, 1], [2.95, 0.45], [3.3, 0.40], [3.95, 0]]), shake = (1 - ease((q - 0.8) / 1.3)) * calm, open = ease((q - 2.5) / 0.4), low = ease((q - 3.2) / 0.7);
    P.y = -3.32 * small; P.z = -0.35 * small; P.rx = 0.05 + 0.10 * small * shut; P.cross = shut; P.x = 0.016 * sin(t * 50) * shake; P.rz = 0.012 * sin(t * 44) * shake + 0.05 * small; P.luff = LUFF - 0.35 - 0.12 * small + 0.18 * low; P.slew = -0.25 * small;
    for (const i of [0, 1]) { const s = i ? 1 : -1; foot(i, -s * 1.1 * small, 0.35 * beat(q, 0, 0.1, 0.12, 0.26), (i ? 0.95 : 0.5) * small, 0); } foot(2, 0, 0, 0.55 * small, 0); P.ry = open * (1 - low) * 0.16 * sin((q - 2.5) * 5);
    F.mood = q < 1.45 ? 'blink' : 'shock'; F.look = 0.7 * beat(q, 1.55, 1.8, 2.0, 2.09) + open * (1 - low) * sin((q - 2.5) * 5); F.up = 0.2 * open; F.brow = 1;
  }
  // A lift with one attendant. From the left to the right, and the next lot back again.
  function helps(p, t, calm) {
    const way = p < 0.5 ? 1 : -1, h = (p * 2) % 1, q = h * 2.5, up = keys(q, [[0, 0], [0.12, 0], [0.75, 1], [1.45, 1], [2.25, 0], [2.5, 0]]), over = way * keys(q, [[0, 1], [0.6, 1], [1.7, -1], [2.5, -1]]), soft = beat(q, 2.0, 2.25, 2.3, 2.5), nod = beat(q, 2.28, 2.36, 2.38, 2.48); L.gift = true; P.level = 0;
    P.slew = 0.62 * over; P.L = mix(FULL + 0.15, ROPE - 0.35, up); P.y = -1.0 + 0.95 * up; P.luff = LUFF - 0.16 + 0.22 * up; P.ry = 0.42 * over; P.rx = 0.20 - 0.14 * up + 0.08 * soft + 0.06 * nod; P.x = -0.22 * over; P.rz = -0.05 * over; P.tip = 0.02 * sin(t * 3) * up; F.mood = up > 0.4 ? 'shock' : nod > 0.1 || q < 0.3 ? 'chuckle' : 'smug'; F.look = 0.5 * over; F.up = -0.8 + 0.4 * up; F.brow = 0.8; P.fix = 0.7;
  }
  // A tripod is put away: legs together, straight up, and over it goes.
  function fold(p, t, calm) {
    const q = p * 2.6, shut = ease((q - 0.10) / 0.30), tip = clamp01((q - 0.52) / 0.62), snap = 0.12 * ring(q - 0.4, 6, 9); P.squeeze = 0.90 * shut; P.y += 0.62 * shut + snap - 0.2 * beat(q, 0, 0.08, 0.1, 0.25); for (const i of N) P['y' + i] = 0.3 * sin(PI * shut); P.L = ROPE - 1.6 * shut; P.luff = LUFF + 0.55 * shut; P.fall = 1.42 * tip * tip * (0.35 + 0.65 * tip); P.rz = 0.03 * sin(q * 40) * (1 - shut) * calm; P.fix = 0.6; F.mood = q < 0.5 ? 'shock' : q < 0.8 ? 'dazed' : 'ko'; F.glow = 0.8 * tip; F.brow = 0.6; if (q > 1.14) L.boom = q - 1.14; P.level = 0.5 * (1 - tip); L.spot = [-6.6, 0, 1.2]; L.splat = 0.9 * ease((q - 1.2) / 0.15);
  }

  // ---- numbers into joints
  const v = V(), w = V(), pole = V(), piv = V(), dir = V(), hookAt = V(), a0 = V(), b0 = V(), e = new T.Euler(), q = new T.Quaternion(), q1 = new T.Quaternion(), qs = new T.Quaternion(), m = new T.Matrix4(), hips = N.map(() => V()), ankles = N.map(() => V()), turned = N.map(() => new T.Quaternion()), knees = N.map(() => V());
  // Moves with the turn of the whole of him.
  function apply() {
    const c = P.calm ?? 1, body = J.body, turn = P.turn, fall = P.fall; rehang(J, me.nodes);
    e.set(P.rx + G.rx.x * c, turn + P.ry, P.rz + G.rz.x * c, 'YXZ'); if (P.fix) { q1.setFromEuler(e.set(P.rx + G.rx.x * c, 0, P.rz + G.rz.x * c, 'XYZ')); body.quaternion.copy(q1).multiply(q.setFromAxisAngle(UP, turn + P.ry)); } else body.quaternion.setFromEuler(e); body.position.set(P.x, MID + P.y + G.y.x * c, P.z);
    for (const i of N) {
      const A = ankles[i], Q = turned[i], pitch = P['p' + i], k = 1 - P.squeeze, a = P['q' + i]; Q.setFromAxisAngle(X, pitch); q.setFromAxisAngle(UP, a); Q.premultiply(q);
      // On the front edge of the ring with the heel up, on the back edge with the toe up.
      const s = pitch >= 0 ? 0.62 : -0.62; A.set(0, ANKLE, -s).applyQuaternion(Q); A.x += (FEET[i][0] * k + P['x' + i]) * cos(a) + (FEET[i][1] * k + P['z' + i] + s) * sin(a); A.z += -(FEET[i][0] * k + P['x' + i]) * sin(a) + (FEET[i][1] * k + P['z' + i] + s) * cos(a); A.y += P['y' + i];
    }
    if (fall) { q.setFromAxisAngle(Z, fall); body.position.applyQuaternion(q); body.quaternion.premultiply(q); for (const i of N) { ankles[i].applyQuaternion(q); turned[i].premultiply(q); } body.position.y += 0.7 * sin(min(1.5, fall)); for (const i of N) ankles[i].y += 0.7 * sin(min(1.5, fall)); }
    // The longest leg decides how high he can stand.
    for (let n = 0; n < 7; n++) { let over = 0; for (const i of N) { hips[i].set(...HIPS[i]).applyQuaternion(body.quaternion).add(body.position); over = max(over, hips[i].distanceTo(ankles[i]) - (THIGH + SHIN - 0.02)); } if (over <= 0) break; if (fall) { v.set(0, 1, 0).applyQuaternion(body.quaternion); body.position.addScaledVector(v, -over * 1.1); } else body.position.y -= over * 1.1; }
    slack = 0; for (const i of N) { hips[i].set(...HIPS[i]).applyQuaternion(body.quaternion).add(body.position); const s = i === 1 ? 1 : i === 0 ? -1 : 0;
      // Knees point away from him; to hide his face they come in front and cross; `bend` turns them to each other.
      pole.set(s * 0.8, 0.1, s ? 0.75 : -1); if (s && P.bend) pole.x -= s * P.bend * 1.6; if (s && P.cross) pole.lerp(v.set(-s * 0.85, 0.9, s > 0 ? 1.2 : 0.8), P.cross); if (s && P.fall) pole.lerp(v.set(s, 0, 0.4), 0); pole.applyQuaternion(q.setFromAxisAngle(UP, mix(turn, P['q' + i], 0.5))); if (fall) pole.applyQuaternion(q.setFromAxisAngle(Z, fall)); slack = max(slack, leg(J['thigh' + i], J['shin' + i], J['foot' + i], body, hips[i], ankles[i], pole, turned[i], THIGH, SHIN)); knees[i].set(0, -THIGH, 0).applyMatrix4(world(J['thigh' + i], root)); }
    // The crane.
    const luff = P.luff + G.jib.x * c; J.slew.rotation.y = P.slew - turn - P.ry * (P.fix ? 1 : 0); J.jib.rotation.x = -luff; a0.set(...LUG).applyAxisAngle(X, -luff).add(v.set(...PIVOT)); b0.set(...RAM); v.subVectors(a0, b0); const push = atan2(-v.y, v.z); J.ram.rotation.x = push; J.rod.rotation.x = push + PI + luff;
    const tipY = PIVOT[1] + JIB * sin(luff), tipZ = PIVOT[2] + JIB * cos(luff), phi = atan2(tipY - PIVOT[1], tipZ + 0.52), up = phi + PI / 2, W = WHEEL + 0.035;
    // The pendulum: where the pose wants it, plus what the rope makes of it.
    const sx = P.sx + swing.x * c * P.loose, sz = P.sz + swing.z * c * P.loose, th = min(1.35, hypot(sx, sz)), kth = th > 1e-5 ? sin(th) / hypot(sx, sz) : 1; dir.set(sx * kth, -cos(th), sz * kth); qs.copy(body.quaternion).multiply(q.setFromAxisAngle(UP, J.slew.rotation.y)); w.copy(dir).applyQuaternion(q.copy(qs).invert());
    const off = atan2(w.z, -w.y), exit = max(-1.2, min(1.5, off)); m.copy(world(J.slew, root)); piv.set(0, tipY + sin(exit) * W, tipZ + cos(exit) * W).applyMatrix4(m);
    // Falling over: the pail reaches the floor before he does and slides ahead.
    if (fall) { const all = P.L + 0.72 + EYE, down = (piv.y - 1.1) / all; if (down < -dir.y) { const k = max(-0.2, down); dir.set(-sqrt(1 - k * k), -k, 0); } }
    let long = P.L; if (!L.pail && !fall) { const room = (piv.y - FLOOR - SIZE * 1.0) / -dir.y; long = min(long, max(0.4, room)); } P.long = long; hookAt.copy(piv).addScaledVector(dir, long); me.winch.long = LONG - long;
    J.drum.rotation.x = me.winch.set(v.set(0, tipY + sin(up) * W, tipZ + cos(up) * W)); J.pulley.rotation.x = (long / W) % TAU + luff;
    // Over the wheel and down; or down to his legs and round them.
    const wrap = P.wrap; if (wrap > 0.01) belt(wrap); me.line.set((u, o) => { if (u < 0.2) { const a = mix(up, exit, u / 0.2); o.set(0, tipY + sin(a) * W, tipZ + cos(a) * W).applyMatrix4(m); } else if (wrap > 0.01) { if (u < 0.32) o.lerpVectors(piv, loops[0], (u - 0.2) / 0.12); else { const i = min(loops.length - 1, ((u - 0.32) / 0.68) * (loops.length - 1)), j = floor(i); o.lerpVectors(loops[j], loops[min(j + 1, loops.length - 1)], i - j); } } else o.lerpVectors(piv, hookAt, (u - 0.2) / 0.8); });
    if (wrap > 0.01) { hookAt.copy(loops.at(-1)); dir.set(0, -1, 0); }
    const yaw = P.twist + (P.fix ? P.slew : turn + J.slew.rotation.y + P.ry); q1.setFromUnitVectors(DOWN, dir).multiply(q.setFromAxisAngle(UP, yaw)); J.hook.position.copy(hookAt); J.hook.quaternion.copy(q1); J.pail.position.set(0, -0.72, 0).applyQuaternion(q1).add(hookAt); J.pail.quaternion.copy(q1); J.tub.rotation.set(P.tip, 0, 0);
    drop(); const show = L.boom < 0; me.line.mesh.visible = me.winch.mesh.visible = show;
    J.key.rotation.z = -0.8 * P.L + 0.7 * floor((P.t ?? 0) / 0.8) + G.key.x * c;
    if (L.boom >= 0) { burst(J, root, PIECES, L.boom); J.tub.rotation.set(SIDE * ease(L.boom / 0.8), 0, 0); }
    // Slime: the surface stands square to the rope, as in any pail that is swung. It leaves over the rim.
    me.gifts.visible = L.gift; me.runs.visible = !L.gift; me.juice.visible = P.level > 0.03 && !L.gift; const n = L.pail ? 0 : 1; me.juice.set(clamp01(P.level) * 0.92, -atan2(-dir.x, max(0.2, -dir.y)) * -n + G.juiceX.x * c, atan2(dir.z, max(0.2, -dir.y)) * n + G.juiceZ.x * c, 1 + 6 * hypot(G.juiceX.x, G.juiceZ.x));
    J.blob.visible = L.blob > 0.01; J.blob.position.set(...L.at); J.blob.scale.set(L.blob * (1 + 0.1 * sin(P.t * 23)), L.blob * L.long, L.blob * (1 - 0.1 * sin(P.t * 23)));
    J.splat.visible = L.splat > 0.01; J.splat.position.set(L.spot[0], 0.01, L.spot[2]); J.splat.scale.set(1.75 * L.splat, 1.2, 1.75 * L.splat); trail();
    const f = me.face; f.express(F.mood); f.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up))); f.brow = F.brow; f.glow = max(F.glow, S.enraged ? 0.35 : 0); f.flash = clamp01(S.flash ?? 0) * 0.6; f.reduce = !!S.reduce; if (me.paint) me.paint.shared.uFlash.value = clamp01(S.flash ?? 0) * 0.12;
  }
  // The rope round three legs, pulled tight: at every angle it lies on the leg that stands out most.
  const loops = [];
  function belt(turns) {
    loops.length = 0; const n = 44, top = 3.9, low = 2.2, at = (i, y, o) => { const K = knees[i]; if (y > K.y) o.lerpVectors(K, hips[i], (y - K.y) / max(0.01, hips[i].y - K.y)); else o.lerpVectors(ankles[i], K, (y - ankles[i].y) / max(0.01, K.y - ankles[i].y)); return o; }, start = atan2(piv.x, piv.z);
    for (let k = 0; k <= n; k++) { const u = (k / n) * turns, y = top - ((top - low) * u) / 2.4, a = start + u * TAU, nx = sin(a), nz = cos(a); let best = -9, p = null; for (const i of N) { at(i, y, v); const d = v.x * nx + v.z * nz; if (d > best) { best = d; p = v.clone(); } } loops.push(p.set(p.x + nx * 0.25, y, p.z + nz * 0.25)); }
  }
  // What has come off lies where it fell.
  const OVER = 2.26, SIDE = -0.74, lieH = new T.Quaternion().setFromEuler(new T.Euler(0, 0.6, PI / 2));
  function drop() {
    // The pail lands, tips over on its rim and the straps fold down to the floor.
    if (L.pail) { const t = L.pail, k = min(1, t / 0.42), s = clamp01((t - 0.42) / 0.5), r = s * s, rock = 0.12 * ring(t - 0.92, 1.8, 3), high = mix(DEEP - 0.1, 1.07, r) + 0.35 * sin(PI * clamp01((t - 0.42) / 0.3)); J.pail.position.set(mix(0, PAILOFF[0], k), mix(3.95, high + EYE * cos(OVER * r), k * k), mix(3.7, PAILOFF[2], k) + 0.9 * r); J.pail.quaternion.setFromAxisAngle(UP, 0.45 * k).multiply(q.setFromAxisAngle(X, OVER * r)); J.tub.rotation.set(SIDE * r + rock, 0, 0); }
    if (L.hook) { const t = L.hook, k = min(1, t / 0.42); J.hook.position.set(mix(0.6, HOOKOFF[0], k), mix(2.5, HOOKOFF[1], k * k) + 0.35 * max(0, sin(PI * clamp01((t - 0.42) / 0.26))), mix(1.2, HOOKOFF[2], k)); J.hook.quaternion.setFromAxisAngle(X, 5 * (1 - k)).slerp(lieH, k); }
  }
  // ---- the ribbon of slime behind the swing: where the rim was, fallen since
  const past = []; let lastTrail = -9;
  function trail() { const on = L.stream > 0.02 && past.length > 4; me.ribbon.mesh.visible = on; if (!on) return; me.ribbon.set((u, o) => { const i = u * (past.length - 1), j = floor(i), a = past[j], b = past[min(j + 1, past.length - 1)]; o.lerpVectors(a.p, b.p, i - j); const age = mix(a.age, b.age, i - j); o.addScaledVector(a.v, age * 0.35); o.y = max(0.06, o.y - 9 * age * age); }, (u) => max(0.02, L.stream * (0.35 + 1.1 * sin(PI * min(1, u * 1.15 + 0.12))) * (0.8 + 0.35 * sin(u * 26 + P.t * 9)))); }
  const PIECES = [['body', { v: [-1.2, 7, 0.8], lie: [0.06, 0.5, 0], r: 1.03, spin: 1 }], ['slew', { v: [-3.4, 9, -1], lie: [0.5, 0.8, 0.1], r: 0.45, spin: 1 }], ['jib', { v: [-1.5, 11, 3], lie: [0.02, 1.2, 0], r: 0.46, spin: 0 }], ['thigh0', { v: [1.6, 6, 2.2], lie: [PI / 2, 0, 0.7], r: 0.3, spin: 1 }], ['shin0', { v: [2.0, 7, 2.6], lie: [PI / 2, 0, -0.9], r: 0.27, spin: 1 }], ['foot0', { v: [1.4, 6, 1.4], lie: [0, 0, 0], r: ANKLE, spin: 1 }], ['thigh1', { v: [0.6, 8, -2], lie: [PI / 2, 0, 1.6], r: 0.3, spin: 1 }], ['shin1', { v: [1.2, 6, -2.6], lie: [PI / 2, 0, 2.6], r: 0.27, spin: 1 }], ['foot1', { v: [2.6, 6, -0.6], lie: [PI, 0, 0], r: 0.06, spin: 1 }], ['thigh2', { v: [2.2, 7, 0.6], lie: [PI / 2, 0, 0.1], r: 0.3, spin: 1 }], ['shin2', { v: [3.0, 6, 0.4], lie: [PI / 2, 0, -2], r: 0.27, spin: 1 }], ['foot2', { v: [3.2, 8, 1.6], lie: [0.2, 0, 0], r: ANKLE + 0.1, spin: 1 }], ['pail', { v: [-0.6, 5, 2], lie: [OVER, 0, 0], r: 0.22, spin: 0 }], ['hook', { v: [0.4, 6, 2.6], lie: [0, 0.6, PI / 2], r: 0.2, spin: 1 }]];

  const CYCLIC = new Set(['slew', 'turn', 'q0', 'q1', 'q2', 'twist']);
  function pose(s) {
    S = s; clock.value = s.time ?? 0; const { time: t = 0, phase: k = 'idle' } = s, name = k + (s.extra?.act ?? '') + (s.mode ?? ''), old = P; aim(s);
    if (name !== wasK || t < wasT) { from = k !== 'strike' && !(k === 'recover') && t >= wasT && t - wasT < 0.12 ? old : null; if (k === 'recover' && t - wasT < 0.12 && t >= wasT) from = old; start = t; }
    wasK = name; wasT = t; const left = from ? 1 - ease((t - start) / 0.2) : 0;
    if (left > 0) for (const n in P) if (typeof P[n] === 'number' && !['t', 'calm', 'az', 'fix', 'long', 'wrap', 'fall'].includes(n) && !(L.pail && (n === 'L' || n === 'level'))) { let o = from[n] ?? P[n]; if (CYCLIC.has(n)) o -= TAU * Math.round((o - P[n]) / TAU); P[n] = mix(P[n], o, left); }
    apply();
  }
  // ---- time passes
  const top = V(), was = V(), vel = V(), acc = V(), rootWas = V(), rim = V(), rimWas = V(); let seen = 0;
  const emit = (n, on, o) => me.fx?.emit?.(n, { on: J[on], ...o }), slime = (on, at, n = 8, speed = 3, d = [0, 1, 0]) => emit('chips', on, { at, n, speed, dir: d, colors: ['#7be314', '#4fb50c'], size: 0.065 });
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1); const c = P.calm;
      // The tip of the jib drags the pail behind it. When the rope gets shorter the swing gets faster, as it must.
      top.copy(piv); acc.set(0, 0, 0); if (seen) { v.copy(top).sub(was).divideScalar(dt); if (seen > 1) acc.copy(v).sub(vel).divideScalar(max(dt, 1 / 60)).clampLength(0, 130); vel.copy(v); } seen = min(2, seen + 1); was.copy(top);
      const l = max(0.5, P.long ?? ROPE) + 1.4, dl = (l - swing.L) / dt; swing.L = l; const quiet = P.loose && !L.pail ? (P.fix ? 0.25 : 1) : 0;
      for (let left = dt; left > 1e-6; left -= 1 / 120) { const h = min(left, 1 / 120); for (const [n, s] of [['x', acc.x], ['z', acc.z]]) { const V0 = 'v' + n; swing[V0] += (-(G0 / l) * swing[n] - 0.75 * swing[V0] - 2 * max(-6, min(6, dl)) / l * swing[V0] - (0.55 * quiet * s) / l) * h; swing[n] += swing[V0] * h; if (abs(swing[n]) > 0.5) { swing[n] = max(-0.5, min(0.5, swing[n])); swing[V0] *= 0.5; } } if (!quiet) { swing.vx *= 0.96; swing.vz *= 0.96; swing.x *= 0.96; swing.z *= 0.96; } }
      v.copy(root.position).divideScalar(root.scale.x || 1); const go = hypot(v.x - rootWas.x, v.z - rootWas.z) / dt; speed = go > 0.4 && go < 12 ? mix(speed ?? go, go, 0.35) : null; rootWas.copy(v);
      if ((S.flash ?? 0) > 0.7 && (prev.flash ?? 0) < 0.5) { const a = S.extra?.from ?? 0; G.rx.v += 1.6 * cos(a); G.rz.v -= 1.6 * sin(a); G.jib.v += 1.8; swing.vx += 2.4 * sin(a); swing.vz += 2.4 * cos(a); G.y.v -= 2; }
      // The pail pulls at him wherever it swings.
      run(G.rx, dt, 0, (swing.z * 6 - acc.z * 0.02)); run(G.rz, dt, 0, -(swing.x * 6 - acc.x * 0.02)); run(G.y, dt, 0, -abs(swing.vx * swing.vx + swing.vz * swing.vz) * 0.4); run(G.jib, dt, 0, -acc.y * 0.12 + (abs(dl) > 1 ? -dl * 0.6 : 0)); run(G.key, dt, floor((P.t ?? 0) / 0.8) * 0.7); run(G.juiceX, dt, 0, -swing.vx * 5 - acc.x * 0.12); run(G.juiceZ, dt, 0, -swing.vz * 5 - acc.z * 0.12);
      const b = floor(((S.time ?? 0) + 1.1) / 2.7); if (b !== winks) { winks = b; if (S.phase === 'idle') me.face.blink?.(); }
      // Where the rim has been.
      if (S.time < lastTrail || S.time - lastTrail > 0.2) past.length = 0; lastTrail = S.time; rim.set(0, -EYE + 0.1, 0.8).applyMatrix4(world(J.pail, root)); v.copy(rim).sub(rimWas).divideScalar(dt); rimWas.copy(rim); for (const o of past) o.age += dt; if (v.length() < 90) past.unshift({ p: rim.clone(), v: v.clone(), age: 0 }); while (past.length && (past.at(-1).age > 0.34 || past.length > 40)) past.pop();
      events(); apply();
    }
    me.face.tick?.(dt);
  }
  const mem = {};
  function events() {
    const k = S.phase, p = S.p ?? 0, what = k + (S.extra?.act ?? '') + (S.mode ?? ''), old = prev.what === what && p >= prev.p ? prev.p : 0, over = (x) => p >= x && old < x; prev = { what, p, flash: S.flash ?? 0 };
    const spill = (n, sp = 3) => slime('tub', [0, 0.2, 0.7], n, sp, [0, 0.6, 1]);
    if (k === 'wind' && S.mode !== 'serve') { if (over(0.45 / WIND)) slime('all', [0, 0.3, 3.4], 16, 3); for (let i = 0; i < 5; i++) if (over((0.9 + 0.116 * i) / WIND)) { emit('sparks', 'slew', { at: [0.5, 0.6, -0.6], n: 3, speed: 1.5 }); G.jib.v -= 0.5; } if (p > 0.6 && floor(p * 26) !== mem.w) { mem.w = floor(p * 26); spill(3, 2.4); } }
    else if (k === 'strike' && S.mode !== 'serve') { if (over(0.04)) emit('slash', 'all', { at: [0, 2.2, 0], axis: [0, 1, 0], dir: [1, 0, 0.6], r: 2.9, sweep: 3.0, color: 'cream', wide: 0.13 }); if (over(0.2)) emit('slash', 'all', { at: [0, 2.3, 0], axis: [0, 1, 0], dir: [-1, 0, -0.6], r: 2.9, sweep: 3.0, color: 'cream', wide: 0.11 }); if (p < 0.55 && floor(p * 34) !== mem.s) { mem.s = floor(p * 34); spill(5, 4); emit('puff', 'foot' + (mem.s % 3), { at: [0, -ANKLE, 0], n: 1, r: 0.2 }); } }
    else if (k === 'strike') { if (over(0.27 / SERVE[1])) { spill(18, 5); emit('slash', 'all', { at: [0, 8, 3.2], axis: [1, 0, 0], dir: [0, -0.8, 0.6], r: 1.9, sweep: -1.7, color: 'cream', wide: 0.1 }); } if (over(0.89 / SERVE[1])) { slime('all', [0.25, 0.2, 10.4], 26, 4); } }
    else if (k === 'laugh') { const a = floor(((S.time ?? 0) * 8) / PI); if (a !== mem.ha) { mem.ha = a; spill(4, 2.2); emit('sparks', 'all', { at: [0, 2.6, 1.6], n: 3, speed: 1.5 }); } }
    else if (k === 'gasp' && over(0.68)) spill(12, 2.6);
    else if (k === 'fume') [0.31, 0.61, 0.89].forEach((x) => over(x) && (emit('puff', 'foot0', { at: [0, -ANKLE, 0], n: 5 }), spill(3, 2)));
    else if (k === 'die') { if (over(1.14 / 2.6)) { emit('clink', 'body', { at: [0, 0, 1.4], dir: [0, 0, 1], r: 1.3 }); emit('chips', 'body', { at: [0, 0, 0], n: 32, speed: 6, colors: ['red', 'blue', 'yellow', 'brass'], size: 0.09 }); emit('sparks', 'body', { at: [0, 0, 0], n: 26, speed: 6, spread: 1 }); emit('puff', 'all', { at: [-5, 0.1, 0], n: 14, r: 0.42, speed: 3 }); slime('all', [-6.4, 0.6, 1.2], 24, 5); } if (over(0.4 / 2.6)) { emit('clink', 'all', { at: [0, 0.5, 0.8], dir: [0, 0, 1], r: 0.4 }); emit('puff', 'all', { at: [0, 0.05, 0], n: 5 }); } }
    else if (what === 'actdisarmed') { const g = (x) => over(x / GONE); if (g(0.02)) { emit('clink', 'hook', { at: [0, -0.7, 0.3], dir: [0, 0, 1], r: 0.6 }); emit('sparks', 'hook', { at: [0, -0.7, 0], n: 16 }); } if (g(0.42)) { slime('all', [0.6, 0.8, 3.6], 26, 4); emit('puff', 'all', { at: [0.6, 0.05, 3.6], n: 7 }); } for (const x of [2.7, 3.1, 3.4]) if (g(x)) emit('slash', 'all', { at: [0, 5.2, 3.2], axis: [0, 1, 0], dir: [sin(P.az ?? x * 9), 0, cos(x * 9)], r: 0.9, sweep: 2.6, color: 'cream', wide: 0.06 }); if (g(4.8) || g(5.3)) emit('puff', 'all', { at: [0, 0.05, 0.4], n: 5 }); if (g(5.76)) { emit('sparks', 'all', { at: [0, 3, 1], n: 18, speed: 4 }); G.jib.v += 2.5; } if (g(6.18)) emit('clink', 'hook', { at: [0, 0, 0], dir: [0, 1, 0], r: 0.25 }); }
    else if (what === 'acthelps' && (over(0.45) || over(0.95))) emit('puff', 'tub', { at: [0, -DEEP, 0], n: 2, r: 0.15, speed: 0.5 });
    if (S.move > 0.4) { const u = floor(((S.time ?? 0) / CYCLE) * 3); if (u !== mem.step) { mem.step = u; spill(2, 1.4); } }
  }
  pose(S);
  const mouth = (me.mouth = (target = new T.Vector3()) => { J.tub.updateWorldMatrix(true, false); return target.set(0, 0, 0).applyMatrix4(J.tub.matrixWorld); });
  return { pose, tick, mouth, springs: G, reel: REEL, get slack() { return slack; } };
}
const UP = new T.Vector3(0, 1, 0), DOWN = new T.Vector3(0, -1, 0), X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, 0, 1);
void SLEW; void exp;
