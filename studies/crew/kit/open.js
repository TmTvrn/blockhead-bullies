// When can his tools be taken? Shut: the metal round the mount is dull and dark and a fist rings off it. Open: it gleams, and a glint runs over it every .8 s. No mesh, no light, no draw call: four numbers per mount in his paint.
//   const shut = makeShut(me, { mounts, windows: crew.json's `windows`, fight: () => fight, calm, on })     me = his rig (joints, paint, face); without paint he only keeps the time
//   makeFight({ ..., guard: shut.guard })          shut: makeFight answers { type: 'none', why: 'closed', mount }; then call shut.rang(mount): he sneers
//   shut.tick(dt, { clip, t, phase })              every frame AFTER his acting has posed and before the picture. clip = the name in his REEL or null, t = seconds since it began, phase = state.phase
//   shut.open(i)     shut.any     shut.left(i)     is it open, is any, how many seconds still
//   shut.rest()      his metal looks as it was painted (after the surrender this happens by itself)
// Events, on(e): { type: 'mountOpen', mount, x, y, z } the flash        { type: 'mountShut', mount, x, y, z } the dull clunk        { type: 'mountRing', mount, x, y, z } a fist rang off him
// Open are: the windows of his clip; every mount while he is dizzy; a mount that a clap has jammed. Everything else is shut. A returned rocket or a slab from above does not ask: `guard` lets it pass.
import { gleam, SLOTS } from '../../bullies-v2/skin/gleam.js';
const { exp, max } = Math,
  EVERY = 0.8,
  RUN = 0.42,
  ALWAYS = new Set(['stun']),
  SNEER = 0.7,
  WIDE = 1.15;
export function makeShut(me, { mounts = me.mounts ?? [], windows = {}, fight = () => null, calm = false, on } = {}) {
  const u = me.paint?.shared?.uMount ? me.paint.shared : gleam(),
    list = mounts.slice(0, SLOTS).map((m, i) => ({ i, open: false, k: 0, flash: 0, since: 0, left: 0 })),
    P = [0, 0, 0],
    face = me.face;
  let sneer = 0,
    off = false;
  // He knows that it was the wrong moment: for a while his acting asks for its moods in vain.
  if (face?.express) {
    const was = face.express;
    face.express = (...a) => (sneer > 0 ? was.call(face, 'smug') : was.apply(face, a));
  }
  const say = (type, m) => {
    fight()?.where(m.i, P);
    on?.({ type, mount: m.i, x: P[0], y: P[1], z: P[2] });
  };
  const until = (i, clip, t) => {
    let l = 0;
    for (const [m, a, b] of windows[clip] ?? []) if (m === i && t >= a && t < b) l = max(l, b - t);
    return l;
  };
  function show(m, r) {
    const g = u.uGleam.value[m.i],
      s = m.since % EVERY;
    u.uMount.value[m.i].set(P[0], P[1], P[2], r * WIDE);
    g.x = m.k;
    g.y = m.k > 0.02 && !calm && s < RUN ? (s / RUN) * 2.6 - 1.3 : 9;
    g.z = m.flash * (calm ? 0.35 : 1);
  }
  const self = {
    get any() {
      return list.some((m) => m.open);
    },
    open: (i) => !!list[i]?.open,
    left: (i) => list[i]?.left ?? 0,
    guard: (i, kind) => (kind === 'fist' || kind === 'pull') && !list[i]?.open,
    rang(i) {
      if (list[i]) {
        sneer = SNEER;
        say('mountRing', list[i]);
      }
    },
    rest() {
      off = true;
      u.uGleam.value[0].w = 0;
      for (const c of u.uMount.value) c.w = 0;
      for (const m of list) {
        m.open = false;
        m.k = 0;
        m.left = 0;
      }
    },
    tick(dt, { clip = null, t = 0, phase = 'idle' } = {}) {
      sneer = max(0, sneer - dt);
      const f = fight();
      if (!f || (f.state !== 'armed' && f.state !== 'tough')) {
        if (!off) self.rest();
        return;
      }
      off = false;
      u.uGleam.value[0].w = 1;
      for (const m of list) {
        const r = f.record.mounts[m.i] > 0 ? f.where(m.i, P) : 0;
        if (!r) {
          m.open = false;
          m.k = 0;
          m.left = 0;
          u.uMount.value[m.i].w = 0;
          continue;
        }
        m.left = until(m.i, clip, t);
        const was = m.open;
        m.open = m.left > 0 || ALWAYS.has(phase) || f.jammed(m.i);
        if (m.open !== was) {
          m.since = 0;
          if (m.open) m.flash = 1;
          if (dt) on?.({ type: m.open ? 'mountOpen' : 'mountShut', mount: m.i, x: P[0], y: P[1], z: P[2] });
        } else m.since += dt;
        m.k += ((m.open ? 1 : 0) - m.k) * (dt ? 1 - exp(-dt * (m.open ? 40 : 14)) : 1);
        m.flash *= exp(-dt * 9);
        show(m, r);
      }
    },
  };
  return self;
}
