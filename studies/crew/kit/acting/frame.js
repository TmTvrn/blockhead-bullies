// What stands behind every pose: fades between clips, pieces that leave, how far he walked, and moments
// that happen once.
//   const f = makeFrame(me, { fresh, aim(state, P, F), apply(P, springs), names })
//   f.pose(state)   f.leaving(tag, state, names) -> where these joints were in that state
//   f.moments((phase, act, over) => ...) in tick
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { clock } from '../stuff.js';
import { makeLoose } from './loose.js';
const mix = (a, b, k) => a + (b - a) * k;
// One frame for one bully; `fade` in seconds, `hard` = phases that start without a fade, `keep` = numbers never faded.
export function makeFrame(
  me,
  { fresh, aim, apply, names, fade = 0.15, hard = /^(strike|recover)$/, keep = /^(t|p|gone.*|burst|spin|m)$/ },
) {
  const f = { P: fresh(), S: { time: 0, phase: 'idle', p: 0 }, plain: false, loose: makeLoose(me, 'all', names) },
    left = new Map();
  let from = null,
    start = -9,
    key = '',
    time = -9;
  // The pose of one state, from nothing: a fresh P, filled by aim().
  const look = (s) => {
    const P = fresh(),
      F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 };
    Object.assign(P, { t: s.time ?? 0, p: s.p ?? 0, m: s.move ?? 0, calm: s.reduce ? 0.35 : 1 });
    aim({ phase: 'idle', p: 0, move: 0, flash: 0, ...s, extra: s.extra ?? {} }, P, F);
    P.F = F;
    return P;
  };
  // Sets joints and face for a state, faded in from the clip before.
  f.pose = (s) => {
    f.S = s;
    clock.value = s.time ?? 0;
    const t = s.time ?? 0,
      old = f.P,
      k = (s.phase ?? 'idle') + (s.extra?.act ?? '') + (s.move > 0.05 ? 'go' : ''),
      P = look(s);
    if (k !== key || t < time || (P.p < old.p - 0.3 && s.phase !== 'idle')) {
      from = t >= time && t - time < 0.12 && !hard.test(s.phase) && !(old.burst >= 0) ? old : null;
      start = t;
    }
    key = k;
    time = t;
    const lag = from ? 1 - ease((t - start) / fade) : 0;
    if (lag > 0)
      for (const n in P)
        if (typeof P[n] === 'number' && typeof from[n] === 'number' && !keep.test(n)) P[n] = mix(P[n], from[n], lag);
    f.P = P;
    apply(P, 1);
    const F = P.F,
      face = me.face;
    face.express(F.mood);
    face.look(Math.max(-1, Math.min(1, F.look)), Math.max(-1, Math.min(1, F.up)));
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = clamp01(s.flash ?? 0);
    face.reduce = !!s.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(s.flash ?? 0) * (s.reduce ? 0.02 : 0.1);
  };
  // Worked out once from the pose of that moment, without springs.
  f.leaving = (tag, state, list) => {
    if (left.has(tag)) return left.get(tag);
    const now = f.P,
      out = {};
    f.plain = true;
    f.P = look({ time: 0, ...state });
    apply(f.P, 0);
    for (const n of list) out[n] = f.loose.where(n);
    f.plain = false;
    f.P = now;
    left.set(tag, out);
    apply(now, 1);
    return out;
  };
  // Speed of the game's root in rig units; null when he stands on a stand.
  const a = new T.Vector3(),
    b = new T.Vector3();
  let seen = 0;
  f.go = null;
  f.travel = (dt) => {
    a.copy(me.root.position).divideScalar(me.root.scale.x || 1);
    const d = Math.hypot(a.x - b.x, a.z - b.z) / dt;
    f.go = seen++ && d > 0.4 && d < 14 ? mix(f.go ?? d, d, 0.35) : null;
    b.copy(a);
  };
  // Lets run() ask in tick whether a moment of the clip has just gone by; every moment answers yes once.
  let was = -1,
    wasK = '';
  f.moments = (run) => {
    const k = f.S.phase + (f.S.extra?.act ?? ''),
      p = f.P.p,
      w = k === wasK && p >= was ? was : -1;
    if (me.fx) run(f.S.phase, f.S.extra?.act, (x) => p >= x && w < x && p - x < 0.2);
    was = p;
    wasK = k;
  };
  return f;
}
