// How Mantis moves. His face, his front blade and his feet are a gentleman's. His second arm is not: it does what it likes behind his back.
// aim() turns a state into plain numbers: feet on the floor, wrists in the frame of his coat, and which way each blade points.
// apply() finds knees and elbows. The front foot is his left (1), the rear foot his right (0), and they never cross.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { makeFrame } from './frame.js';
import { run, spring } from './loose.js';
import { ANKLE, ARM, FORE, HIP, MID, SHIN, THIGH, TIP, UP } from './model.js';
const { exp, floor, sqrt } = Math, TAU = 2 * PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k;
export const CARD = { name: 'Mantis', line: 'A fencing master with perfect manners and one arm that has none.', weapon: 'Salutes, lunges and cuts, and salutes again. Never trust the second salute: the other blade comes from behind his back.', tool: 'He is ashamed of it and bows very low: the brass wrist pin stands still beside him. One pin for each blade.', helps: 'Cuts the melon into perfectly equal slices and serves the smallest guest first.', size: [2.3, 3.5, 10] };
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'After you': [['notice', 0.8], ['wind', 2.6], ['strike', 2.4], ['recover', 6.2]], 'Riposte': act('riposte', 2.8),
  'Walk': [['idle', 2.4, { move: 1 }]], 'Fidget': [['idle', 8.4, { calm: true }]], 'Laugh': [['laugh', 2]], 'Gasp': [['gasp', 0.9]], 'Panic': [['panic', 1.6]], 'Fume': [['fume', 1.1]],
  'Punched': [['ouch', 0.55, { hit: 1 }]], 'Dizzy': [['stun', 2.2, { hit: 1 }]], 'Disarmed': act('disarmed', 7.4), 'Surrender': act('surrender', 5.2), 'Helps': [...act('helps', 4.4), ...act('helps', 4.4)], 'Knocked out': [['die', 2.1]],
};
// Poses of an arm: wrist [x, y, z] in the coat's frame (x counted outward), elbow direction [out, up, front], blade [pitch, yaw, roll].
const A = {
  guard: [2.35, 1.5, 1.45, 0.9, -1, -0.5, 0.1, 0.95, 0.12], salute: [1.95, 1.75, 1.5, 0.9, -1, -0.1, -0.2, 1.35, 0], away: [2.75, 1.0, 0.7, 0.6, -0.6, -1, 1.5, 1.35, 0], thrust: [0.95, 2.05, 3.0, 0.8, -0.8, 0, 1.45, -0.05, 0.15], high: [2.2, 3.6, -0.2, 1, 0.2, -0.6, -0.9, 0, -0.25],
  back: [1.35, 1.75, -1.35, 1, -0.3, -0.7, -0.15, -1.5, -0.12], sly: [0.9, 2.5, -1.5, 1, -0.2, -0.6, -0.1, -1.5, -0.1], out: [2.9, 1.5, -0.6, 0.5, -0.2, -1, 1.45, 1.5, 0], sweep: [1.1, 1.0, 2.65, 1, -0.6, 0.1, 1.5, -0.55, 0], chest: [0.5, 0.95, 1.7, 1, -0.6, -0.2, 0.4, -0.9, 0], hang: [1.85, -0.9, 0.35, 0.8, -0.2, -0.8, 2.5, 0.2, 0], cover: [0.46, 3.3, 1.72, 0.35, -1, 0.55, 0, 0, 0], knee: [1.15, 0.0, 1.75, 1, -0.4, -0.2, 0, 0, 0], serve: [0.9, 1.2, 2.4, 1, -0.7, 0, 1.55, 0, 1.45], mouth: [0.35, 1.75, 1.75, 0.9, -1, 0.2, 0.2, -0.4, 0],
}, LOST = [0.08, 0.53], BURST = 0.36, WALK = 2.0, GUARD = { x1: 0.62, z1: 1.0, w1: 0.1, x0: -0.85, z0: -0.95, w0: -1.0 }, KEYS = ['x', 'y', 'z', 'ex', 'ey', 'ez', 'bx', 'by', 'bz'];
const SOLE = [[0.62, -0.72], [0.62, 0.74], [0.44, 1.18]].flatMap(([x, z]) => [V(x, -ANKLE, z), V(-x, -ANKLE, z)]);

export function makeActing(me) {
  const J = me.joints, live = (me.live = { dizzy: 0 }), G = { y: spring(20, 0.2, 0.2, 0.25), rx: spring(16, 0.2, 0.25, 0.25), rz: spring(16, 0.2, 0.25, 0.2), b: [spring(26, 0.09, 0.3, 0.45), spring(26, 0.09, 0.3, 0.45)], bz: [spring(22, 0.1, 0.2, 0.3), spring(22, 0.1, 0.2, 0.3)] };
  const fresh = () => { const P = { x: 0, y: 0, z: 0, hop: 0, rx: 0, ry: 0, rz: 0, hy: -0.6, gz: 0, shake: 0, dizzy: 0, gone0: -1, gone1: -1, burst: -1, y0: 0, y1: 0, p0: 0, p1: 0, ...GUARD }; for (const i of [0, 1]) KEYS.forEach((k, j) => (P['a' + i + k] = A[i ? 'guard' : 'back'][j])); return P; };
  const NAMES = ['hip', 'body', ...[0, 1].flatMap((i) => ['uarm', 'farm', 'blade', 'thigh', 'shin', 'foot'].map((n) => n + i))];
  let P; const arm = (i, to, k = 1) => { if (k > 0) KEYS.forEach((n, j) => (P['a' + i + n] = mix(P['a' + i + n], (typeof to === 'string' ? A[to] : to)[j], k))); }, nudge = (i, o) => { for (const n in o) P['a' + i + n] += o[n]; }, foot = (i, o, k = 1) => { for (const n in o) P[n + i] = mix(P[n + i], o[n], k); };
  // A foot travels from one spot to another between p0 and p1, in a low flat arc.
  const step = (p, i, p0, p1, z0, z1, high = 0.35) => { const u = clamp01((p - p0) / (p1 - p0)); P['z' + i] = mix(z0, z1, ease(u)); if (u > 0 && u < 1) { P['y' + i] = high * 4 * u * (1 - u); P['p' + i] = (z1 > z0 ? -0.35 : 0.25) * sin(PI * u) * (1 - u); } return u; };

  function aim({ time: t, phase: k, p, move: m, flash, mode, yaw, reduce, extra }, Q, F) {
    P = Q; const { calm } = P, f = feel(t, k, p, { extra, reduce, yaw, mode }, 12), a = extra.act; P.y = -0.12 + 0.035 * sin(t * 1.9) * calm; P.rx = -0.05; P.ry = 0.02 * sin(t * 0.8) * calm; nudge(1, { y: 0.05 * sin(t * 1.9 - 0.5) * calm, bx: 0.05 * sin(t * 1.3) * calm }); nudge(0, { y: 0.03 * sin(t * 1.9) * calm }); F.up = 0.12;
    if (m > 0) walk(t, m, F);
    if (k === 'wind') wind(t, p, F); else if (k === 'strike') strike(t, p, F); else if (k === 'recover') recover(t, p, F); else if (k === 'die') die(t, p, F);
    else if (k === 'act' && { riposte, disarmed, surrender, helps }[a]) ({ riposte, disarmed, surrender, helps })[a](t, p, F);
    else if (k === 'notice') { const up = beat(p, 0.02, 0.2, 0.45, 0.8), nod = beat(p, 0.45, 0.65, 0.75, 1); P.y += 0.3 * up; P.rx += -0.08 * up + 0.2 * nod; P.ry += 0.12 * f.look * up; arm(1, 'salute', ease(p / 0.6) * (1 - ease((p - 0.8) / 0.2))); F.mood = p < 0.35 ? 'shock' : 'smug'; F.look = f.look; }
    else if (k === 'laugh') { const ha = f.ha, fade = ease(p / 0.1) * (1 - ease((p - 0.88) / 0.12)); arm(1, 'away', 0.6 * fade); P.rx += (-0.16 * f.back + 0.05 * ha) * fade; P.y += (0.1 * ha - 0.05) * fade; P.rz += 0.04 * sin(t * 3.6) * fade; arm(0, 'sly', fade); nudge(0, { bx: -0.25 * ha * fade, y: 0.25 * ha * fade }); F.mood = f.mood; F.up = 0.3 * f.back; }
    else if (k === 'gasp') { const up = beat(p, 0, 0.1, 0.62, 1); P.y += 0.32 * up; P.rx -= 0.14 * up; arm(1, 'high', 0.75 * up); arm(0, 'sly', up); P.rz += 0.025 * sin(t * 38) * up; F.mood = 'shock'; F.brow = up; F.look = f.look; }
    else if (k === 'panic') { const w = ease(p / 0.1); P.y -= 0.14 * w; arm(1, [1.6, 1.6, 1.8, 0.6, -1, -0.3, 0.1, 0.1, 0.3 * sin(t * 15)], w); nudge(0, { bz: 0.3 * sin(t * 19) }); for (const i of [0, 1]) { const q = max(0, sin(t * 21 + i * PI)); P['y' + i] = 0.22 * q * calm * w; P['p' + i] = 0.15 * q * w; } P.rz += 0.06 * sin(t * 21) * w; P.shake = 0.3; F.mood = f.mood; F.look = f.look; F.brow = 1; }
    else if (k === 'fume') { const up = f.hop / 0.26, down = max(0, f.squash * 5.5); P.y += 0.12 * up - 0.18 * down; P.y1 = 0.45 * up; P.p1 = -0.25 * up; P.rx += 0.1; arm(1, 'salute', 0.7); nudge(1, { bx: 0.25 * down }); F.mood = f.mood; F.brow = -0.8; } // one stamp of the front foot, as at the start of a bout
    else if (k === 'ouch') { const e = extra.from || 0, hit = beat(p, -0.02, 0.09, 0.25, 0.9); P.rx -= 0.3 * hit * cos(e); P.rz += 0.24 * hit * sin(e); P.z -= 0.3 * hit * cos(e); P.y -= 0.14 * hit; arm(1, 'away', 0.8 * hit); nudge(0, { x: 0.5 * hit, bz: -0.5 * hit }); F.mood = p < 0.75 ? 'stun' : 'angry'; }
    else if (k === 'stun') { const w = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.15)), u = t * 4.6; P.rz += 0.15 * sin(u) * w; P.rx += 0.13 * cos(u) * w; P.x += -0.2 * sin(u) * w; P.y -= 0.2 * w; arm(1, 'hang', 0.85 * w); arm(0, 'hang', 0.85 * w); nudge(1, { x: 0.3 * sin(u - 1) * w }); nudge(0, { x: -0.3 * sin(u - 1) * w }); P.dizzy = w; F.mood = p < 0.28 ? 'stun' : 'dazed'; F.look = sin(u) * w; F.up = cos(u) * w; }
    else if (k === 'sleep') { P.y -= 0.12; P.rx += 0.22 + 0.04 * sin(t * 1.4); arm(1, 'hang', 0.9); F.mood = 'sleepy'; }
    else if (k === 'held' || k === 'thrown') { for (const i of [0, 1]) { P['z' + i] = 0.6 * sin(t * 13 + i * PI); P['y' + i] = 0.4; P['p' + i] = 0.4; } arm(1, 'high', 0.7); arm(0, 'out', 0.7); nudge(1, { bx: 0.4 * sin(t * 15) }); F.mood = f.mood; }
    else if (k === 'idle' && extra.calm && !m) fidget(t, F);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
  }
  // Gliding fencing steps: the front foot reaches, the rear foot follows, the coat does not even notice.
  function walk(t, m, F) {
    const v = frame?.go ?? m * WALK, T1 = 0.62, u = (((t / T1) % 1) + 1) % 1, L = v * T1, g = (o) => { const w = (u - o + 1) % 1, sw = 0.36; return w < sw ? { z: L * (-0.32 + ease(w / sw) * 0.64), y: sin(PI * (w / sw)), q: w / sw } : { z: L * (0.32 - ((w - sw) / (1 - sw)) * 0.64), y: 0, q: 0 }; };
    const f1 = g(0), f0 = g(0.42), up = min(1, m * 1.4); foot(1, { z: GUARD.z1 + f1.z, y: 0.26 * up * f1.y, p: -0.3 * up * sin(PI * f1.q) * (1 - f1.q) }); foot(0, { z: GUARD.z0 + f0.z, y: 0.2 * up * f0.y, p: 0.2 * up * f0.y * (1 - f0.q) }); P.z = 0.1 * L * sin(TAU * (u - 0.12)); P.y += -0.1 * up + 0.05 * up * cos(TAU * u * 2); arm(1, 'guard'); nudge(1, { z: 0.15 * up, bx: 0.12 * up + 0.05 * sin(TAU * u) }); P.rx -= 0.02; F.mood = 'smug'; F.up = 0.25;
  }

  function wind(t, p, F) {
    // Heels together, blade upright beside his face, a bow. So far, a perfect gentleman. En garde. Down on the rear leg. Wait for it.
    const close = ease((p - 0.02) / 0.12) * (1 - ease((p - 0.5) / 0.1)), sal = ease((p - 0.04) / 0.14), snap = beat(p, 0.15, 0.17, 0.18, 0.26), bow = beat(p, 0.24, 0.34, 0.42, 0.52), garde = ease((p - 0.54) / 0.08), load = ease((p - 0.68) / 0.14), hang = ease((p - 0.88) / 0.05), sly = span(p, 0.27, 0.46, 0.03);
    foot(1, { z: 0.15, x: 0.72, y: 0.35 * (beat(p, 0.02, 0.06, 0.08, 0.14) + beat(p, 0.5, 0.54, 0.56, 0.6)) }, 1); P.z1 = mix(GUARD.z1, 0.0, close); P.x1 = mix(GUARD.x1, 0.78, close); P.z = -0.45 * close - 0.55 * load; P.y += 0.24 * close - 0.5 * load + 0.06 * snap; P.rx += 0.42 * bow - 0.1 * load; P.hy = mix(-0.6, -0.35, close);
    arm(1, 'salute', sal); arm(1, 'away', bow); arm(1, 'guard', garde); arm(1, 'high', 0.85 * load); nudge(1, { bx: 0.5 * snap - 0.1 * hang * sin(t * 40) * 0.4 }); arm(0, 'sly', sly); nudge(0, { bz: 0.35 * sly * sin(p * 90) }); P.ry += 0.3 * load; P.shake = 0.35 * hang; // while he bows, the other blade peeps over his back
    F.mood = p < 0.22 ? 'smug' : bow > 0.4 ? 'sleepy' : p < 0.68 ? 'smug' : hang > 0.5 ? 'manic' : 'grit'; F.brow = -0.6 * load; F.glow = 0.35 * load;
  }
  const FAR = 2.3; // how far forward the front foot lands
  function strike(t, p, F) {
    // The lunge, one clean cut. Up, feet together, and a friendly salute: well fought. And then the other one.
    const go = clamp01(p / 0.11), cut = clamp01((p - 0.05) / 0.07), up = ease((p - 0.3) / 0.1), sal = ease((p - 0.33) / 0.09), nod = beat(p, 0.44, 0.5, 0.53, 0.58), out = ease((p - 0.56) / 0.07), sw = clamp01((p - 0.655) / 0.075) ** 1.6, see = ease((p - 0.86) / 0.03), ring = p > 0.12 ? exp(-(p - 0.12) * 14) * sin((p - 0.12) * 120) : 0;
    step(p, 1, 0, 0.1, GUARD.z1, FAR, 0.5); step(p, 0, 0.29, 0.4, GUARD.z0, 0.55, 0.3); P.z = mix(mix(-0.55, 1.05, ease(go)), 1.35, up); P.y += mix(mix(-0.5, -0.62, ease(go)), 0.05, up); P.rx += 0.2 * ease(go) * (1 - up) + 0.2 * nod; P.hy = mix(mix(-0.6, -0.95, ease(go)), -0.55, up); P.ry += mix(mix(0.3, -0.3, ease(cut)), 0, up);
    arm(1, 'high', 0.85 * (1 - ease(cut))); arm(1, 'thrust', ease(cut) * (1 - up)); nudge(1, { bx: 0.16 * ring * (1 - up), y: -0.25 * beat(p, 0.05, 0.12, 0.2, 0.3) }); arm(1, 'salute', sal); if (p > 0.4) nudge(1, { bx: 0.45 * beat(p, 0.4, 0.42, 0.43, 0.49) });
    // The second arm swings the whole gentleman round with it; his salute stays where it was.
    arm(0, 'out', out); arm(0, 'sweep', ease(sw)); P.ry += -0.5 * out * (1 - ease(sw)) + 0.75 * ease(sw); P.hy += 0.35 * ease(sw); P.y -= 0.32 * out; P.rz += -0.1 * out * (1 - sw) + 0.12 * ease(sw); P.rx += 0.1 * ease(sw); if (sw >= 1) nudge(0, { by: 0.25 * exp(-(p - 0.73) * 20) * sin((p - 0.73) * 100) });
    F.mood = p < 0.12 ? 'bellow' : p < 0.33 ? 'grit' : p < 0.56 ? 'sleepy' : p < 0.86 ? 'smug' : 'shock'; F.up = 0.2; F.look = see * -0.8; F.brow = see; F.glow = 0.5 * (1 - ease((p - 0.12) / 0.1));
  }
  function recover(t, p, F) {
    // He looks at his own arm. That was not him! No, no, no, says the good blade. Off with you. And then the deepest bow there is.
    const start = 1 - ease((p - 0.24) / 0.09), shy = ease((p - 0.14) / 0.05), no = span(p, 0.08, 0.23, 0.02), bow = ease((p - 0.36) / 0.05) * (1 - ease((p - 0.63) / 0.06)), peek = span(p, 0.5, 0.58, 0.015), home = ease((p - 0.7) / 0.25), sly = span(p, 0.52, 0.62, 0.02);
    const u = clamp01((p - 0.7) / 0.27) * 3, i = min(2, floor(u)), w = u - i, a = mix(0, 1, (i + ease(w / 0.5)) / 3), b = mix(0, 1, (i + ease((w - 0.4) / 0.5)) / 3), moving = p > 0.7 && p < 0.97; P.z0 = mix(0.55, GUARD.z0, a); P.z1 = mix(FAR, GUARD.z1, b); if (moving) { P.y0 = 0.24 * 4 * clamp01(w / 0.5) * (1 - clamp01(w / 0.5)); P.y1 = 0.24 * 4 * clamp01((w - 0.4) / 0.5) * (1 - clamp01((w - 0.4) / 0.5)); } P.z = 1.35 * (1 - home);
    P.y += -0.27 * start + 0.05 - 0.05 * home - 0.35 * bow; P.rz += 0.12 * start; P.rx += 0.1 * start + 0.62 * bow - 0.06 * peek; P.ry += 0.75 * start; P.hy = mix(-0.55, -0.6, home) + 0.35 * start; arm(1, 'salute'); arm(1, [1.1, 2.0, 2.15, 0.9, -1, 0, 0.25, 0, 0.1], no); nudge(1, { bz: 0.42 * no * sin((p - 0.08) * 170) }); arm(1, 'guard', ease((p - 0.32) / 0.05)); arm(1, 'away', bow);
    arm(0, 'sweep', start); nudge(0, { y: -0.35 * shy * start, bx: 0.35 * shy * start }); if (start < 1 && start > 0) arm(0, 'out', 4 * start * (1 - start) * 0.9); arm(0, 'sly', sly); nudge(0, { bz: 0.3 * sly * sin(p * 160) });
    F.mood = p < 0.08 ? 'shock' : p < 0.24 ? 'angry' : p < 0.36 ? 'dazed' : bow > 0.3 ? (peek > 0.4 ? 'wink' : 'sleepy') : 'smug'; F.look = -0.9 * (1 - ease((p - 0.26) / 0.05)) + 0.5 * peek; F.up = -0.4 * no + 0.9 * peek; F.brow = p < 0.08 ? 1 : no > 0.4 ? -0.8 : bow; 
  }
  // Second trick: the front foot stamps twice, three stabs like a sewing machine, and one full turn with the blade held level.
  function riposte(t, p, F) {
    const T0 = [0.2, 0.31, 0.42], tw = ease((p - 0.55) / 0.2), end = beat(p, 0.76, 0.82, 0.93, 1); let s = 0; for (const q of T0) s += beat(p, q - 0.05, q, q + 0.012, q + 0.055); for (const q of [0.06, 0.13]) P.y1 += 0.4 * beat(p, q - 0.03, q - 0.005, q, q + 0.02); const low = ease(p / 0.1) * (1 - ease((p - 0.85) / 0.1)), lift = tw > 0 && tw < 1 ? 1 : 0;
    P.y -= 0.22 * low; P.z = 0.35 * s; P.rx += 0.1 * s; P.ry += -0.3 * s; arm(1, 'guard'); nudge(1, { z: -0.2 * low, bx: 0.7 * low }); arm(1, 'thrust', s); if (lift) { P.hop = 0.55 * 4 * tw * (1 - tw); P.y0 = P.y1 = 0; } P.spin = TAU * tw; arm(1, 'away', beat(p, 0.5, 0.57, 0.7, 0.78)); arm(1, 'salute', end); F.mood = p < 0.5 ? 'manic' : p < 0.77 ? 'bellow' : 'smug'; F.brow = -0.7 * (1 - end); F.glow = 0.3 * s;
  }
  // First blade off: he bows, begs your pardon, and draws the other. Second off: he salutes with an empty wrist, and holds it, and holds it.
  function disarmed(t, p, F) {
    const [L1, L2] = LOST, one = p >= L1, two = p >= L2, h1 = one ? exp(-(p - L1) * 34) * min(1, (p - L1) * 80) : 0, h2 = two ? exp(-(p - L2) * 34) * min(1, (p - L2) * 80) : 0, look = span(p, 0.13, 0.21, 0.02), bow = beat(p, 0.22, 0.27, 0.3, 0.34), draw = ease((p - 0.33) / 0.05), swish = beat(p, 0.36, 0.39, 0.4, 0.44), sal = ease((p - 0.63) / 0.05), eye = span(p, 0.77, 0.86, 0.02), eye2 = span(p, 0.9, 0.98, 0.015);
    P.gone1 = one ? (p - L1) * 7.4 : -1; P.gone0 = two ? (p - L2) * 7.4 : -1; arm(1, 'away', 0.7 * (1 - ease((p - L1) / 0.05))); arm(1, [1.0, 1.7, 2.3, 0.9, -1, 0, 0, 0, 0], look); arm(1, 'chest', bow); if (p > 0.32) arm(1, 'back', ease((p - 0.32) / 0.05)); nudge(1, { z: -0.5 * h1, y: 0.4 * h1 });
    arm(0, 'out', ease((p - 0.31) / 0.04)); arm(0, 'guard', draw); nudge(0, { bx: 0.9 * swish, bz: -0.5 * swish }); nudge(0, { z: -0.5 * h2, y: 0.4 * h2 }); { arm(1, [0.6, 0.9, -1.45, 1, -0.4, -0.7, 0, 0, 0], ease((p - 0.38) / 0.1)); arm(0, 'salute', sal); nudge(0, { y: 0.12 * sal + 0.03 * sin(t * 31) * ease((p - 0.8) / 0.1) }); }
    P.rx += 0.42 * bow - 0.2 * (h1 + h2) + 0.12 * beat(p, 0.68, 0.71, 0.72, 0.76); P.rz += 0.14 * h1 - 0.14 * h2; P.y -= 0.12 * (h1 + h2); P.ry += 0.2 * look; F.look = 0.7 * look - 0.95 * (eye + eye2); F.up = 0.1 + 0.5 * (eye + eye2);
    F.mood = h1 > 0.35 || h2 > 0.35 ? 'stun' : p < L1 ? 'smug' : p < 0.22 ? 'shock' : p < 0.33 ? 'sleepy' : p < L2 ? 'smug' : p < 0.62 ? 'shock' : p < 0.77 ? 'smug' : eye > 0.4 ? 'dazed' : p < 0.89 ? 'smug' : 'dazed'; F.brow = p > 0.76 ? 0.9 : 0;
  }
  // Down on one knee, both forearms before his face like closed shutters. A slit. Then the shutters open and sink, palms down, to his knee.
  function surrender(t, p, F) {
    P.gone0 = P.gone1 = 9; const down = ease((p - 0.05) / 0.14), hide = ease(p / 0.09) * (1 - ease((p - 0.7) / 0.16)), shiver = hide * (1 - ease((p - 0.3) / 0.12)), slit = ease((p - 0.42) / 0.07) * (1 - 0.85 * beat(p, 0.57, 0.595, 0.61, 0.65)), low = ease((p - 0.7) / 0.18);
    P.y -= 0.38 * down; P.z = -0.35 * down; foot(0, { z: -1.75, x: -0.75, w: -0.1, p: 0.95 }, down); P.y0 = 0.5 * down * (1 - down); P.hy = mix(-0.6, -0.12, down); P.rx += 0.16 * down + 0.05 * low; for (const i of [0, 1]) { arm(i, i ? 'guard' : 'salute'); arm(i, 'cover', hide); nudge(i, { x: 0.36 * slit * hide }); arm(i, 'knee', low); } if (low > 0) nudge(0, { x: -0.75 * low, z: 0.1 * low }), nudge(1, { x: 0.05 * low });
    P.shake = 0.5 * shiver; F.look = slit > 0.4 && low < 0.5 ? 0.8 * (span(p, 0.47, 0.53, 0.015) - span(p, 0.63, 0.69, 0.02)) : 0; F.up = 0.35 * down - 0.4 * low; F.brow = 1.2; F.mood = p < 0.05 ? 'shock' : p < 0.42 ? 'stun' : p < 0.88 ? 'dazed' : 'sleepy';
  }
  // Later: one salute, one clean stroke, and the slice comes to you on the flat of his blade.
  function helps(t, p, F) {
    const sal = beat(p, 0, 0.08, 0.16, 0.22), hi = beat(p, 0.17, 0.26, 0.3, 0.34), c = clamp01((p - 0.31) / 0.05), low = ease(c) * (1 - ease((p - 0.42) / 0.08)), serve = ease((p - 0.44) / 0.13) * (1 - ease((p - 0.84) / 0.14)), give = span(p, 0.6, 0.8, 0.05); arm(1, 'salute', sal); arm(1, 'high', 0.7 * hi); arm(1, [0.9, 0.7, 2.6, 0.9, -0.8, 0, 1.75, 0, 0], low); arm(1, 'serve', serve); nudge(1, { y: -0.3 * give, z: 0.15 * give }); P.rx += 0.12 * low + 0.24 * give + 0.1 * sal; P.y -= 0.12 * low + 0.3 * give; P.ry += 0.12 * hi - 0.12 * low;
    F.mood = p < 0.2 ? 'smug' : p < 0.42 ? 'sniff' : give > 0.4 ? 'sleepy' : p < 0.8 ? 'idle' : 'chuckle'; F.up = 0.1 - 0.7 * (low + give); F.look = 0.3 * give; F.brow = 0.9;
  }
  function die(t, p, F) {
    const q = min(p, BURST), jerk = [0.08, 0.17, 0.26].reduce((s, a) => s + (q > a ? exp(-(q - a) * 26) * sin((q - a) * 70) : 0), 0), w = ease(q / BURST); P.burst = p > BURST ? (p - BURST) * 2.1 : -1; P.y += 0.2 * w ** 3 - 0.15 * abs(jerk); P.rx += -0.25 * jerk; P.rz += 0.14 * jerk; arm(1, 'salute', w); nudge(1, { bz: 0.5 * jerk }); nudge(0, { bz: -0.5 * jerk }); P.shake = w * w; F.mood = p < 0.08 ? 'stun' : p < BURST ? 'shock' : 'ko'; F.brow = 1; F.glow = p > BURST ? 0 : w; // he salutes to the very end
  }
  function fidget(t, F) {
    const edge = now(t, 8.4, 3.0, 0.4), bad = now(t, 8.4, 3.6, 4.2);
    if (edge >= 0) { // Is the edge straight? He sights along it with one eye. Two fine flicks.
      const w = ease(edge / 0.14) * (1 - ease((edge - 0.86) / 0.14)), flick = beat(edge, 0.62, 0.65, 0.66, 0.7) + beat(edge, 0.72, 0.75, 0.76, 0.8); arm(1, [1.3, 1.95, 2.1, 0.9, -1, 0, 0.75, 0.55, -0.15], w); nudge(1, { bz: 0.35 * w * sin(edge * 9), bx: 0.5 * flick }); P.ry += 0.14 * w; P.rx += 0.05 * w; F.look = 0.8 * w; F.up = 0.1; F.mood = w > 0.5 ? (edge < 0.6 ? 'wink' : 'sniff') : 'smug';
    } else if (bad >= 0) { // The other one creeps out beside his head, all by itself, and beckons. He coughs. It is gone. He hopes that you did not see it.
      const out = ease((bad - 0.05) / 0.2) * (1 - ease((bad - 0.56) / 0.03)), cough = beat(bad, 0.5, 0.54, 0.58, 0.64), see = span(bad, 0.3, 0.5, 0.03), after = ease((bad - 0.64) / 0.04) * (1 - ease((bad - 0.95) / 0.05)); arm(0, [2.2, 2.3, -0.75, 1, -0.3, -0.7, 0.2, -0.3, -0.15], out); nudge(0, { bx: 0.35 * out * sin(bad * 60) * span(bad, 0.22, 0.5, 0.03) }); P.y -= 0.1 * cough; P.rx += 0.16 * cough; P.ry += 0.06 * see; F.look = -0.95 * see + 0.7 * after; F.up = 0.3 * see + 0.35 * after; F.mood = see > 0.4 ? 'shock' : cough > 0.3 ? 'grit' : after > 0.4 ? 'smug' : 'idle'; F.brow = 0.6 * see; }
  }

  // ---- numbers into joints
  const q = new T.Quaternion(), e = new T.Euler(), hip = V(), v = V(), w = V(), mid = V(), end = V(), pole = V(), X = V(), Y = V(), M = new T.Matrix4(), DEEP = THIGH + SHIN - 0.03;
  const bone = (j, a, b, front) => { Y.subVectors(a, b).normalize(); w.copy(front).addScaledVector(Y, -front.dot(Y)).normalize(); X.crossVectors(Y, w); j.position.copy(a); j.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, w)); };
  const bend = (a, b, l1, l2, dir) => { const d = min(l1 + l2 - 0.02, max(abs(l1 - l2) + 0.3, a.distanceTo(b))); Y.subVectors(b, a).normalize(); b.copy(a).addScaledVector(Y, d); dir.addScaledVector(Y, -dir.dot(Y)).normalize(); const x = (d * d + l1 * l1 - l2 * l2) / (2 * d); mid.copy(a).addScaledVector(Y, x).addScaledVector(dir, sqrt(max(0, l1 * l1 - x * x))); };
  function apply(P, s) {
    const { t, calm } = P, { body, all } = J, sh = P.shake * calm * 0.05; for (const n of NAMES) J[n].scale.setScalar(1); all.position.set(0, P.hop, P.gz); all.rotation.set(0, P.spin ?? 0, 0);
    body.rotation.set(P.rx + s * G.rx.x + sh * 0.3 * sin(t * 97), P.ry + sh * 0.3 * sin(t * 71), P.rz + s * G.rz.x + sh * 0.4 * sin(t * 83), 'YXZ'); body.position.set(P.x + sh * sin(t * 89), MID + P.y + s * G.y.x, P.z + sh * 0.5 * sin(t * 61));
    const feet = [0, 1].map((i) => { e.set(P['p' + i], P['w' + i], 0, 'YXZ'); const r = new T.Quaternion().setFromEuler(e); let low = 0; for (const c of SOLE) low = min(low, v.copy(c).applyQuaternion(r).y); return { a: V(P['x' + i], max(0, P['y' + i]) - low, P['z' + i]), r }; });
    // The boots stay where they are; when a leg is too short, the hips come down to it.
    const hipAt = (i) => hip.set(sides[i] * HIP[0] * cos(P.hy), HIP[1], -sides[i] * HIP[0] * sin(P.hy)).add(body.position); for (let n = 0; n < 5; n++) { let down = 0; for (let i = 0; i < 2; i++) { const d = hipAt(i).distanceTo(feet[i].a); if (d > DEEP) down = max(down, ((d - DEEP) * d) / max(0.6, hip.y - feet[i].a.y)); } if (!down) break; body.position.y -= down; }
    J.hip.position.copy(body.position); J.hip.rotation.set(P.rx * 0.25, P.hy, P.rz * 0.25, 'YXZ');
    for (let i = 0; i < 2; i++) { hipAt(i); end.copy(feet[i].a); pole.set(sin(P['w' + i]) + sides[i] * 0.15, 0.2, cos(P['w' + i])); if (!i && P.p0 > 0.3) pole.lerp(v.set(-0.1, -1, 0.3), clamp01((P.p0 - 0.3) / 0.4)); bend(hip, end, THIGH, SHIN, pole); const front = pole.clone(); bone(J['thigh' + i], hip, mid, front); bone(J['shin' + i], mid, end, front); J['foot' + i].position.copy(end); J['foot' + i].quaternion.copy(feet[i].r); }
    for (let i = 0; i < 2; i++) {
      const g = (n) => P['a' + i + n], o = sides[i]; hip.set(o * ARM[0], ARM[1], ARM[2]); end.set(o * g('x'), g('y'), g('z')); pole.set(o * g('ex'), g('ey'), g('ez')); bend(hip, end, UP, FORE, pole); const front = pole.clone().negate(); bone(J['uarm' + i], hip, mid, front); bone(J['farm' + i], mid, end, front); J['blade' + i].position.copy(end); J['blade' + i].rotation.set(g('bx') + s * G.b[i].x, o * g('by'), o * -g('bz') + s * G.bz[i].x, 'YXZ');
    }
    if (!frame || frame.plain) return; floorOf(P); pieces(P); live.dizzy = P.dizzy;
  }
  // No blade goes into the floor: it is turned up by as much as its tip is too low.
  const LOW = V(...TIP); function floorOf(P) { J.body.updateMatrix(); for (let i = 0; i < 2; i++) { const j = J['blade' + i]; for (let n = 0; n < 24; n++) { v.copy(LOW).applyQuaternion(j.quaternion).add(j.position).applyMatrix4(J.body.matrix); if (v.y + P.hop > 0.12) break; j.rotation.x -= 0.09; } } }
  const THROW = { hip: [0.5, 5, -1.5], body: [-0.4, 11, 2], uarm0: [-4, 9, 1], farm0: [-6, 11, 2.5], blade0: [-5, 15, -1], uarm1: [4, 9, 1], farm1: [6, 11, 2.5], blade1: [4.6, 15, 1.5], thigh0: [-2.4, 5, -3], thigh1: [2.6, 5, 2], shin0: [-3.4, 4, -1], shin1: [3.6, 4, 3], foot0: [-2.2, 7, 4.6], foot1: [1.8, 8, 5.4] };
  function pieces(P) {
    for (const i of [1, 0]) { const n = 'blade' + i; if (P['gone' + i] >= 0) frame.loose.fly(n, frame.leaving(n, { phase: 'act', p: LOST[1 - i] - 1e-4, extra: { act: 'disarmed' } }, [n])[n], { v: i ? [0.7, 9, 0.8] : [-1.4, 10, 1.4], spin: [4, 1, i ? -7 : 7] }, P['gone' + i]); }
    if (P.burst >= 0) { const f = frame.leaving('burst', { phase: 'die', p: BURST - 1e-4 }, NAMES); NAMES.forEach((n, i) => frame.loose.fly(n, f[n], { v: THROW[n], spin: [4 * sin(i * 2.3 + 1), 3 * sin(i * 4.1), 6 * cos(i * 1.7)].map((x) => x * (n === 'body' ? 0.35 : 1)) }, P.burst)); }
  }

  let frame = null; frame = makeFrame(me, { fresh, aim, apply, names: NAMES, keep: /^(t|p|gone.|burst|m|spin)$/ });
  // ---- time passes
  const was = V(), vel = V(), acc = V(); let seen = 0, winks = 0; const emit = (name, node, o) => me.fx?.emit?.(name, { on: node ? J[node] : me.root, ...o });
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1); const P = frame.P, k = P.calm; frame.travel(dt); v.copy(J.body.position).sub(was).divideScalar(dt); was.copy(J.body.position); acc.subVectors(v, vel).divideScalar(max(dt, 1 / 60)).clampLength(0, 120).multiplyScalar(k); vel.copy(v); if (seen++ < 2 || P.burst >= 0) acc.set(0, 0, 0);
      run(G.y, dt, P.y); run(G.rx, dt, P.rx, -acc.z * 0.02); run(G.rz, dt, P.rz, acc.x * 0.02); for (const i of [0, 1]) { run(G.b[i], dt, P[`a${i}bx`], -acc.z * 0.06 + acc.y * 0.03); run(G.bz[i], dt, -sides[i] * P[`a${i}bz`], acc.x * 0.06); } events();
      const b = floor(((frame.S.time ?? 0) + 2.2) / 3.9); if (b !== winks) { winks = b; if (frame.S.phase === 'idle') me.face.blink(); }
    }
    me.face.tick(dt);
  }
  const events = () => frame.moments((k, a, over) => {
    const dust = (x, z, n = 5, r = 0.24) => emit('puff', null, { x, y: 0.05, z, n, r, speed: 1.8 }), ting = (i, r = 0.6) => emit('clink', 'blade' + i, { at: [0, 2.6, 1.0], dir: [0, 0.4, 1], r }), slash = (x, y, z, o = {}) => emit('slash', null, { x, y, z, r: 2.2, ...o });
    if (k === 'wind') { if (over(0.14)) emit('clink', null, { x: 0.2, y: 0.3, z: 0.6, dir: [0, 0.3, 1], r: 0.35 }); if (over(0.17)) ting(1, 0.45); if (over(0.9)) ting(1, 0.6); }
    if (k === 'strike') { if (over(0.1)) { dust(0.7, FAR, 8, 0.3); slash(0.6, 2.6, 4.6, { dir: [0, 0, 1] }); emit('sparks', null, { x: 0.8, y: 0.6, z: 5.4, dir: [0, 0.6, 1], n: 14, speed: 5 }); } if (over(0.42)) ting(1, 0.45); if (over(0.7)) slash(0, 1.6, 4.2, { dir: [1, 0, 0.4] }); if (over(0.73)) { emit('sparks', null, { x: 1.4, y: 1.2, z: 4.6, dir: [1, 0.4, 0.4], n: 16, speed: 6 }); dust(0.4, FAR, 6); } }
    if (k === 'recover') for (const i of [0, 1, 2]) if (over(0.7 + 0.09 * i + 0.045)) dust(-0.7, 0.2 - 0.5 * i, 3, 0.18);
    if (a === 'riposte') { for (const s of [0.06, 0.13]) if (over(s + 0.02)) dust(0.6, 1.6, 4, 0.2); for (const s of [0.2, 0.31, 0.42]) if (over(s)) ting(1, 0.5); if (over(0.65)) slash(0, 2.6, 2, { dir: [1, 0, 0] }); if (over(0.75)) dust(0, 0.3, 7); if (over(0.82)) ting(1, 0.45); }
    if (a === 'helps' && over(0.35)) emit('slash', null, { x: 0.8, y: 1.6, z: 3.6, r: 1.2, dir: [0, -1, 0.3] });
    if (a === 'disarmed') LOST.forEach((s, n) => { if (over(s)) { const x = n ? -1.8 : 2.4; emit('clink', null, { x, y: 4.0, z: 1.8, dir: [sides[1 - n], 0.2, 1], r: 0.7 }); emit('chips', null, { x, y: 4.0, z: 1.8, n: 6, colors: ['brass', 'steel'] }); } });
    if (k === 'die') { [0.08, 0.17, 0.26].forEach((s, i) => over(s) && emit('sparks', 'body', { at: [[1.4, 2.6, 0.5], [-1.4, 1, 0.5], [0, 3.6, 0.8]][i], n: 14, speed: 5 })); if (over(BURST)) emit('blast', null, { x: 0, y: 3.6, z: 0, r: 1.7, colors: ['red', 'blue', 'yellow', 'steel'] }); }
  });
  frame.pose(frame.S);
  return { pose: frame.pose, tick, punch([x, , z], power = 1) { G.rx.v += 2.4 * z * power; G.rz.v -= 2.4 * x * power; G.y.v -= 3 * power; for (const g of G.b) g.v += 5 * power; } };
}
