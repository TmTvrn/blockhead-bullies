// What he does, in metres. How it looks is acting.js.
//
// This is not a copy of the original's movement, it IS the original's: Pip's own
// modules (game/src/game/hero) run here on a small stage of their own, with their
// own numbers (game/src/game/tuning.js). A change to the game is a change here.
//
//   const moves = makeMoves(makePlace(), calm);
//   moves.press.jump(); moves.release.jump();     // the same for hands
//   moves.press.clap();
//   moves.tick(dt, { x, z, jump });               // x, z in the WORLD, length up to 1; jump = still held (optional)
//   moves.events.on('hit', (e) => ...);           // '*' hears everything
//   moves.reset();
//   moves.camera                                  // the original's camera: x y z (what it looks at), yaw, pitch, dist, eye(out), aim(yaw, pitch, dist)
//
// ---- me -----------------------------------------------------------------------
// One object, always the same one, refreshed by every tick(). Metres, seconds, radians.
//   t                 his clock. It stands still in a hit stop
//   stop              seconds of hit stop left, 0 = running. Freeze the body, let the wobble go on
//   x y z  vx vy vz   the point between his soles, and its speed
//   turn              where he faces: 0 = +z, +PI/2 = +x. Snap turns are softened. `yaw` is the raw one
//   run 0..1          speed by running speed; more than 1 is possible after a fling (see `speed`, m/s)
//   step              phase of the legs, 0..2PI, both feet once around. Only moves on the ground
//   air, late         boots off the floor; seconds since then
//   groundY           the floor under him, wherever he is
//   act, actT         what the whole body does, and for how long:
//     stand run skid | jump handup fling fall | press (into a springy head) | hang hoist | zip swing | sling fly
//     fling = let go of a hook or kicked off somebody. fly = shot by the sling (flyP 0..1)
//   hoistP 0..1       how far up the ledge. ledge {x,y,z,nx,nz} = its edge and outward normal, or null
//   landT, landed     seconds since landing; how hard, 0..1, fading out over 0.35 s
//   handupT, clapT, caughtT, punchT[2]    seconds since, Infinity = never
//   clap 0..1         1 on the clap, down to 0 when his hands are free again
//   charged 0..1      what is left of the charge in his gloves after a catch. 0 = none
//   punch | null      { side, double, t, out, home, power, yaw, reach }
//                     side -1/1 = the glove that flies, 0 = both. t since the throw, out = when it turned (or will),
//                     home = when it is back. power 0.33 single, 0.72 double, 1 charged
//   combo             0, 1, 2: the next punch is right, left, both
//   fists[2]          [side -1, side 1], side as in the plan's parts (local x = side * out). The centre of the
//                     palm in the WORLD, for as long as `away` is 1:
//     { side, x,y,z, yaw, pitch, away 0|1, phase, role, age, gap, grab 0..1, power 0..1, dx,dy,dz }
//     phase dock | out | back | latch | ledge | clap | under | hold
//     dock: yours, float it where you like (x,y,z then is the original's dock, 0.74 out, 0.82 up).
//     latch: holds a hook or a post. under: the hand-up, both palms under his boots. hold: overhead.
//     gap = metres from the dock. grab = how closed it is on something. dx.. = direction of flight
//   hook | null       in zip to it and swing from it: { x,y,z, angle, w, dx,dz, yarn, taut }
//                     angle from hanging straight down, along (dx, dz); w = its speed; yarn = chest to hook
//   stretch 0..1      how far the sling is loaded
//   held | null       the dummy overhead (one of place.dummies)
//   aim | null        what the hands button would take hold of now: { kind, x, y, z }
//   flow 0..1, tier 0..3, combos    momentum: faster legs and fists, never higher
//   kick 0..1         how much the camera should shake (0 when calm)
//
// ---- events ---------------------------------------------------------------------
// e = { type, x, y, z, yaw?, power?, kind?, groundY, ... }
//   jump handup land(power = m/s) step skid
//   throwFist { side, double, power }   hit(power, kind = whom, thing)   clink (a fist on a block)   mittBack
//   clap catch(power = how many) bigmitts (gloves are charged)
//   grab { what: 'hook'|'ledge'|'post'|'dummy' }   zip (a fist leaves for a hook or a dummy)   swing
//   release { what: 'hook'|'foe' }   sling   slingPull(power 0..1)   throw { kind: 'throw'|'lob' }
//   follow (kicked off a small one in the air)   knock (the light one flies)   bounce (off a head)   hoist   flowUp flowDown
import { ease, wrapAngle } from '../../game/src/core/math.js';
import { Roam } from '../../game/src/game/camera/roam.js';
import { floorAt } from '../../game/src/game/course/solids.js';
import { caughtBlow, clapping } from '../../game/src/game/hero/blows.js';
import { isFree, makePipState } from '../../game/src/game/hero/body.js';
import { Flow } from '../../game/src/game/hero/flow.js';
import { tickHands } from '../../game/src/game/hero/hands.js';
import { makeMitts, tickMitts } from '../../game/src/game/hero/mitts.js';
import { tickPip } from '../../game/src/game/hero/pip.js';
import { jostle, overhead } from '../../game/src/game/systems/bodies.js';
import { CLAP, FLOW, MITT, PIP, STEP, SWING, THROW } from '../../game/src/game/tuning.js';
import { fence } from './place.js';

const { sin, cos, atan2, hypot, min, max, abs, exp, ceil, sqrt, PI } = Math;
const clamp01 = (v) => max(0, min(1, v));

// What the original's picture answers with a shake, view/fx/answers. `p` is the event's power.
const KICK = {
  land: (p) => 0.25 * clamp01((p - 2) / 14),
  bounce: (p) => (p > 1 ? 0.08 * p : 0),
  hit: (p) => 0.16 * min(1.6, p || 1),
  counter: (p) => (p > 1 ? 0.52 : 0.42),
  catch: () => 0.5,
  bigmitts: () => 0.2,
  haul: () => 0.12,
  follow: () => 0.22,
  slingGo: () => 0.55,
  flowUp: () => 0.2,
  knock: (p) => 0.25 + 0.1 * p,
};
// The plan's names for the original's events.
const ALSO = {
  hook: [['grab', { what: 'hook' }], ['swing']],
  ledge: [['grab', { what: 'ledge' }]],
  haul: [['grab', { what: 'dummy' }]],
  slingGo: [['sling']],
  fling: [['release']],
};
const FLUNG = new Set(['fling', 'follow']);

// `more` lets somebody else fill the stage (bullies-v2/arena.js): { stage: what to add to `s`, gather(s), after(s, dt), lift(kind) }.
export function makeMoves(place, calm = false, more = null) {
  const ears = new Map(),
    under = {},
    pressed = { jump: false, hand: false, clap: false },
    held = { jump: false, hand: false };
  const camera = new Roam({ yaw: 0, pitch: 0.5, dist: 13 });
  camera.aim = (yaw = camera.feel.yaw, pitch = camera.feel.pitch, dist = camera.feel.dist) => {
    Object.assign(camera.feel, { yaw, pitch, dist });
    camera.yaw = yaw;
    camera.pitch = pitch;
  };

  const say = (e) => {
    ears.get(e.type)?.forEach((f) => f(e));
    ears.get('*')?.forEach((f) => f(e));
  };
  const events = {
    on(name, fn) {
      if (!ears.has(name)) ears.set(name, new Set());
      ears.get(name).add(fn);
      return () => ears.get(name).delete(fn);
    },
  };

  // ---- The stage: what his modules may ask of the world ----------------------------
  // Every field anybody gives it is named here from the start, or the browser keeps it as a hash table and each question to it takes ten times as long.
  // Forgetting a new one costs only speed.
  const s = {
    // Asked for, not kept. It stands behind the object, because a `get` inside makes a hash table of it as well.
    __proto__: {
      get flow() {
        return this.run.value;
      },
    },
    status: 'live',
    hero: undefined,
    mitts: undefined,
    run: undefined,
    time: undefined,
    freeze: undefined,
    kos: undefined,
    hurled: undefined,
    focus: undefined,
    gate: undefined,
    buffer: undefined,
    solids: place.solids,
    foes: place.dummies,
    springs: [],
    gates: [place.gate],
    cables: null,
    boss: null,
    shots: [],
    targets: [],
    holds: [],
    camera,
    learned: {},
    input: { jumpHeld: false, handHeld: false },
    stick: { x: 0, z: 0, m: 0, across: 0 },
    near: (o, d) => hypot(s.hero.x - o.x, s.hero.z - o.z) < d,
    killY: () => -1e9,
    danger: () => false,
    learn() {},
    flip() {},
    pay() {},
    launch() {},
    drop() {},
    later() {},
    overhead: (h, before) => overhead(s, h, before),
    wallAt: (x, y, z) => place.wallAt(x, y, z),
    emit(e) {
      if (e.groundY === undefined) e.groundY = floorAt(s.solids, e.x, e.z, e.y + 0.3, 0.1, 0, under)?.y ?? 0;
      s.run.event(e);
      if (!calm) kick = max(kick, KICK[e.type]?.(e.power) ?? 0);
      if (e.type === 'hit') place.mark(e);
      if (FLUNG.has(e.type)) flung = true;
      if (e.type === 'handup') flung = false;
      if (e.type === 'skid') skid = 0.22;
      if (e.type === 'land') hard = clamp01((e.power - 2) / 14);
      if (e.type === 'hook') place.hook.tug(sin(e.yaw) * 3, cos(e.yaw) * 3);
      if (e.type === 'fling' && e.kind === 'hook') place.hook.tug(-s.hero.vx * 0.3, -s.hero.vz * 0.3);
      if (e.type === 'throw') e.kind = lob ? 'lob' : 'throw';
      say(e);
      for (const [type, more] of ALSO[e.type] ?? [])
        say({ ...e, type, ...(type === 'release' && { what: e.kind }), ...more });
      if (e.type === 'punch' || e.type === 'double') swung(e);
    },
    // One flying glove against everything it could hit. As in game/stage.js.
    strike(m, r) {
      for (const t of s.targets) {
        if (t.dead || t.ghost || m.struck.includes(t)) continue;
        const dx = t.x - m.x,
          dz = t.z - m.z,
          far = t.r + r;
        if (dx * dx + dz * dz > far * far || m.y < t.y - r * 0.6 || m.y > t.y + t.h + r * 0.6) continue;
        m.struck.push(t);
        const out = t.hit(s, {
          dmg: m.dmg,
          big: m.big > 0,
          kind: 'punch',
          yaw: atan2(m.dx, m.dz),
          x: m.x,
          y: m.y,
          z: m.z,
        });
        if (out) return out;
      }
      return null;
    },
    blocked(m) {
      if (!place.wallAt(m.x, m.y - 0.1, m.z)) return false;
      s.emit({ type: 'clink', kind: 'stone', x: m.x, y: m.y, z: m.z });
      return true;
    },
    // Of those who fill the stage with more: the slime level, the arenas.
    grips: undefined,
    waves: undefined,
    walls: undefined,
    crates: undefined,
    freed: undefined,
    shotId: undefined,
    timeouts: undefined,
    mayAttack: undefined,
    blow: undefined,
    wave: undefined,
    boom: undefined,
    revive: undefined,
    snapCamera: undefined,
  };
  Object.assign(s, more?.stage);

  let kick, flung, skid, hard, lob, late, lastYaw;
  const fists = [-1, 1].map((side) => ({
      side,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      away: 0,
      phase: 'dock',
      role: '',
      age: 0,
      gap: 0,
      grab: 0,
      power: 0,
      dx: 0,
      dy: 0,
      dz: 0,
    })),
    punch = { side: 0, double: false, t: 0, out: 0, home: 0, power: 0, yaw: 0, reach: 0, on: false, turned: false },
    hook = { x: 0, y: 0, z: 0, angle: 0, w: 0, dx: 0, dz: 1, yarn: 0, taut: 0 },
    ledge = { x: 0, y: 0, z: 0, nx: 0, nz: 1 },
    aim = { kind: '', x: 0, y: 0, z: 0 },
    me = { fists, punchT: [Infinity, Infinity] };

  function reset() {
    place.reset();
    s.hero = makePipState(place.start);
    s.mitts = makeMitts(s.hero);
    s.run = new Flow(s);
    Object.assign(s, {
      time: 0,
      freeze: 0,
      kos: 0,
      hurled: [],
      focus: null,
      gate: null,
      buffer: { jump: 0, hand: 0, clap: 0 },
    });
    kick = skid = hard = late = 0;
    flung = lob = punch.on = false;
    pressed.jump = pressed.hand = pressed.clap = held.jump = held.hand = false;
    lastYaw = s.hero.yaw;
    Object.assign(me, { t: 0, step: 0, act: 'stand', actT: 0, kick: 0, stop: 0 });
    camera.find(s.hero);
    camera.tick(s, STEP);
    settle(0);
  }

  // ---- One step, in the original's order ---------------------------------------------
  function press(want) {
    const { buffer, input, stick } = s;
    input.jumpHeld = held.jump || !!want.jump;
    input.handHeld = held.hand;
    if (pressed.jump) buffer.jump = PIP.buffer;
    if (pressed.hand)
      buffer.hand = s.mitts.every((m) => m.phase === 'out' || m.phase === 'back') ? MITT.queue : PIP.buffer;
    if (pressed.clap) buffer.clap = 0.09;
    pressed.jump = pressed.hand = pressed.clap = false;
    const x = want.x || 0,
      z = want.z || 0,
      m = hypot(x, z),
      k = m > 1 ? 1 / m : 1;
    stick.m = min(1, m);
    stick.x = x * k;
    stick.z = z * k;
  }

  function step(dt, want) {
    press(want);
    if (s.freeze > 0) {
      s.freeze -= dt;
      return;
    }
    const h = s.hero,
      { buffer } = s;
    s.time += dt;
    s.targets.length = s.holds.length = 0;
    for (const d of place.dummies) if (s.near(d, 20)) s.targets.push(d);
    if (more) more.gather(s);
    else s.holds.push(place.hook.hold);
    tickPip(s, dt);
    // After a small one on the ground his boots would dip through the floor.
    h.y = max(0, h.y);
    if (!more) palms(h);
    // Standing still with nobody ahead he lobs it up instead: jump after it.
    const was = s.hurled.length;
    lob =
      !!h.carry &&
      s.stick.m < 0.2 &&
      !s.targets.some((t) => !t.ghost && abs(wrapAngle(atan2(t.x - h.x, t.z - h.z) - h.yaw)) < 1.2 && s.near(t, 17));
    tickHands(s, dt);
    const b = s.hurled.at(-1);
    if (lob && b?.age === 0 && s.hurled.length > was)
      Object.assign(b, { t: null, vx: b.vx * 0.12, vy: sqrt(2 * 14 * THROW.lob), vz: b.vz * 0.12 });
    s.hurled.forEach(fence);
    tickMitts(s, dt);
    carry(h);
    for (const d of place.dummies) d.tick(s, dt);
    more?.after(s, dt);
    jostle(s, dt);
    rim(h);
    place.tick(dt, h.state === 'swing' ? h.swing : null);
    s.run.tick(dt);
    for (const k in buffer) buffer[k] = max(0, buffer[k] - dt);
    camera.tick(s, dt);
    if (h.state === 'ground') me.step = (me.step + min(hypot(h.vx, h.vz) * 3.6, 30) * dt) % (2 * PI);
    if (h.state !== 'air') flung = false;
    skid = max(0, skid - dt);
  }

  // Nobody swings at him here. Two palms round a dummy count as the catch: the light one goes overhead, the others charge
  // his gloves.
  function palms(h) {
    if (!clapping(h) || h.carry) return;
    const d = place.dummies.find(
      (o) => !o.ghost && hypot(o.x - h.x, o.z - h.z) <= o.r + CLAP.reach && h.y < o.y + o.h && h.y + PIP.h > o.y,
    );
    if (d) caughtBlow(s, d);
  }

  // As hoistCargo in game/systems/missiles.js, which would bring the whole armoury along.
  function carry(h) {
    const c = h.carry;
    if (!c) return;
    const u = 1 - (h.fetch || 0) / 0.16,
      { from } = h;
    c.x = from.x + (h.x - from.x) * u;
    c.y = from.y + (h.y + (more?.lift(c.kind) ?? 2.14) - from.y) * u + 0.5 * sin(PI * u);
    c.z = from.z + (h.z - from.z) * u;
    Object.assign(c.foe, { x: c.x, y: c.y, z: c.z, yaw: h.yaw });
  }

  // The studio has no walls. Far out in the gray he simply gets no further.
  function rim(h) {
    const d = hypot(h.x, h.z);
    if (d <= place.rim || !isFree(h)) return;
    const nx = h.x / d,
      nz = h.z / d,
      out = max(0, h.vx * nx + h.vz * nz);
    h.x = nx * place.rim;
    h.z = nz * place.rim;
    h.vx -= nx * out;
    h.vz -= nz * out;
  }

  // ---- What the others see --------------------------------------------------------------
  function swung(e) {
    const double = e.type === 'double',
      big = double && e.power > 1,
      m = double ? null : s.mitts.find((o) => o.phase === 'out' && o.age === 0),
      reach = MITT.range + FLOW.reach * s.flow + (big ? 3 : 0),
      out = reach / (MITT.speed * (1 + FLOW.fists * s.flow));
    Object.assign(punch, {
      on: true,
      turned: false,
      t: 0,
      side: m?.side ?? 0,
      double,
      power: big ? 1 : double ? 0.72 : 0.33,
      yaw: e.yaw,
      reach,
      out,
      home: out + reach / MITT.home,
    });
    for (const o of s.mitts)
      if (o.phase === 'out' && o.age === 0)
        say({ ...e, type: 'throwFist', side: o.side, double, power: punch.power, x: o.x, y: o.y, z: o.z });
  }

  function what(h) {
    if (h.state === 'ground') return skid > 0 ? 'skid' : me.speed > 0.5 ? 'run' : 'stand';
    if (h.state === 'air') return h.handup < 0.34 ? 'handup' : flung ? 'fling' : h.vy > 0 ? 'jump' : 'fall';
    return h.state;
  }

  function settle(dt) {
    const h = s.hero;
    me.x = h.x;
    me.y = h.y;
    me.z = h.z;
    me.vx = h.vx;
    me.vy = h.vy;
    me.vz = h.vz;
    me.t = s.time;
    me.stop = max(0, s.freeze);
    // A snap turn becomes a very quick one, as in actors/pip/motion.js.
    const jumpBy = wrapAngle(h.yaw - lastYaw);
    if (abs(jumpBy) > 0.45) late = wrapAngle(late - jumpBy);
    late *= exp(-dt / 0.035);
    lastYaw = me.yaw = h.yaw;
    me.turn = h.yaw + late;
    me.speed = hypot(h.vx, h.vz);
    me.run = isFree(h) ? me.speed / PIP.run : 0;
    me.air = h.state !== 'ground' && h.state !== 'sling';
    me.late = !me.air ? 0 : (me.late || 0) + dt;
    me.groundY = h.groundY;
    const act = what(h);
    me.actT = act === me.act ? me.actT + dt : 0;
    me.act = act;
    me.flyP = h.state === 'fly' ? min(1, h.age / h.flight.time) : 0;
    me.hoistP = h.state === 'hoist' ? min(1, h.age / h.climb.time) : 0;
    me.ledge = null;
    if (h.state === 'hang' || h.state === 'hoist') {
      const { solid, x, z, nx, nz, lift } = h.hold;
      me.ledge = Object.assign(ledge, {
        x: solid.x + x - nx * PIP.r,
        y: solid.top + lift,
        z: solid.z + z - nz * PIP.r,
        nx,
        nz,
      });
    }
    me.landT = h.land;
    me.landed = hard * (1 - ease(h.land / 0.35));
    me.handupT = h.handup;
    me.clapT = h.clap;
    me.caughtT = h.caught;
    me.punchT[0] = h.punch[0];
    me.punchT[1] = h.punch[1];
    me.clap = h.clap < 1 ? clamp01(h.clapWait / (h.caught < h.clap ? CLAP.hit : CLAP.miss)) : 0;
    me.charged = h.charged / CLAP.charge;
    me.combo = h.chain > 0 ? h.combo || 0 : 0;
    me.stretch = h.stretch;
    me.held = h.carry?.foe ?? null;
    me.flow = s.run.value;
    me.tier = s.run.tier;
    me.combos = s.run.combo;
    me.kick = kick;

    const sy = sin(h.yaw),
      cy = cos(h.yaw);
    let busy = 0;
    for (let i = 0; i < 2; i++) {
      const m = s.mitts[i],
        f = fists[i];
      f.x = m.x;
      f.y = m.y;
      f.z = m.z;
      f.yaw = m.yaw;
      f.pitch = m.pitch;
      f.age = m.age;
      f.dx = m.dx;
      f.dy = m.dy;
      f.dz = m.dz;
      f.phase = m.phase;
      f.role = m.role;
      f.away = m.phase === 'dock' ? 0 : 1;
      f.gap = hypot(
        m.x - h.x - cy * m.side * 0.74 - sy * 0.1,
        m.y - h.y - 0.82,
        m.z - h.z + sy * m.side * 0.74 - cy * 0.1,
      );
      f.grab = m.phase === 'latch' || m.phase === 'ledge' || m.phase === 'hold' ? ease(m.age / 0.06) : 0;
      f.power = m.big ? 1 : m.phase === 'out' && m.role === 'punch' ? punch.power : me.charged > 0 ? 1 : 0;
      if ((punch.side === 0 || punch.side === m.side) && m.age <= punch.t + 0.02)
        busy |= m.phase === 'out' ? 1 : m.phase === 'back' ? 2 : 0;
    }
    me.punch = null;
    if (punch.on) {
      punch.t = min(...me.punchT);
      if (!(busy & 1) && !punch.turned) {
        punch.turned = true;
        const f = fists.reduce((a, b) => (a.gap > b.gap ? a : b));
        punch.out = min(punch.out, punch.t);
        punch.home = punch.out + f.gap / (MITT.home + me.speed);
      }
      if (punch.turned && !busy) punch.on = false;
      else me.punch = punch;
    }

    const grip =
      (h.state === 'zip' && h.zip.grip.kind === 'hook' && h.zip.grip) || (h.state === 'swing' && h.swing.hook) || null;
    me.hook = null;
    if (grip) {
      const g = h.state === 'swing' ? h.swing : null;
      hook.x = grip.x;
      hook.y = grip.y;
      hook.z = grip.z;
      hook.dx = g?.dx ?? h.zip.dx;
      hook.dz = g?.dz ?? h.zip.dz;
      hook.angle = g ? g.a : atan2((h.x - grip.x) * hook.dx + (h.z - grip.z) * hook.dz, grip.y - h.y);
      hook.w = g?.w ?? 0;
      hook.yarn = hypot(h.x - grip.x, h.y + 0.9 - grip.y, h.z - grip.z);
      hook.taut = g ? clamp01(0.4 + (g.w * g.w * SWING.yarn) / 40) : ease(h.age / 0.06);
      me.hook = hook;
    }
    me.aim = null;
    const g = s.gate ?? s.focus;
    if (g && isFree(h))
      me.aim = Object.assign(aim, { kind: s.gate ? 'post' : g.kind, x: g.x, y: s.gate ? g.y + 1.25 : g.y, z: g.z });
  }

  const none = { x: 0, z: 0, jump: false };
  reset();
  return {
    me,
    events,
    camera,
    place,
    reset,
    stage: s,
    press: {
      jump() {
        pressed.jump = held.jump = true;
      },
      hands() {
        pressed.hand = held.hand = true;
      },
      clap() {
        pressed.clap = true;
      },
    },
    release: {
      jump() {
        held.jump = false;
      },
      hands() {
        held.hand = false;
      },
      clap() {},
      all() {
        held.jump = held.hand = false;
      },
    },
    // Whole steps of 1/120 s where the display allows it, slightly shorter ones where it does not, so that motion never beats
    // against the refresh. As in game/src/app/hands.js.
    tick(dt, want = none) {
      if (!(dt > 0)) return me;
      dt = min(dt, 11 * STEP);
      const n = max(1, ceil(dt / STEP - 0.02)),
        gate = s.hero.state;
      for (let i = 0; i < n; i++) step(dt / n, want);
      if (s.hero.state === 'sling' && gate !== 'sling')
        say({
          type: 'grab',
          what: 'post',
          x: s.hero.x,
          y: s.hero.y + 1.25,
          z: s.hero.z,
          yaw: s.hero.yaw,
          groundY: s.hero.y,
        });
      kick *= exp(-7 * dt);
      if (kick < 0.004) kick = 0;
      settle(dt);
      return me;
    },
  };
}
