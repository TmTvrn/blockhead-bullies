// How the hero looks while things happen to him. moves.js says where he is, in metres; here is the acting, in rig units.
//
// It is built the way the original Pip was (game/src/actors/pip):
//   1. A pose is a flat list of numbers, and every act is an exact function of time that blends towards something new,
//      so contacts are never late. The words are `to`, `boot`, `hand`, `mood`.
//   2. Where one act cuts into the next, the difference is handed to damped springs: every seam overshoots and settles.
//   3. On top of that, whatever hangs loose (coil, bowl, hands, neck) is a mass on a spring that feels his real speed change.
// New here: boots are nailed to the floor while they carry him, and a wrist always points back at the shoulder he has not got.
//
//   const acting = makeActing(rig, calm);
//   acting.tick(me, dt); acting.pose(me);      in play. Poses may be asked for as often as you like.
//   acting.idle(dt);                            the turntable: ticks and poses him where the root stands, no `me` needed
//   acting.fidget('box'); acting.FIDGETS        play one now (idle only)
//   acting.still('sheet'|'sceneA'|'sceneB'|'sceneD'); acting.still(null)     hold a picture's pose, or let go of it
//   acting.kick(up, along, across)              shake him, in rig units per second
//   rig.horn gets stream, flare and charge (0..1) written to it by pose(); hand them to the horn's own tick
//   acting.S                                    what can be read: stretch, sway, feet, stream, flare, seams
//   acting.cushion, acting.cushions[0|1]        0..1: how hard the portals in the boots push the bowl up now (all, his right, his left)
import * as T from 'three';
import { makeActs } from './acting/acts.js';
import { makeFidgets } from './acting/fidgets.js';
import { TELL, MOODS, NAMES, N, W, Z, AT, TURNS, B, M, makeWords } from './acting/list.js';
import { clamp, mix, ease, wrap, soft, SCALE, SIDE } from './acting/numbers.js';
import { PICTURES } from './acting/pictures.js';
import {
  ROUND,
  BALLS,
  HEMS,
  BOOT,
  TOP,
  AIR,
  DEEP,
  SOFT,
  Solid,
  Tube,
  Flame,
  sp,
  sn,
  sm,
  shove,
} from './acting/solids.js';

export { SCALE };
const { PI, sin, cos, abs, min, max, hypot, exp, atan2, asin, floor, sqrt } = Math;
const FULL = 7.4, // the speed of a full run, metres a second
  GAZE = 0.16, // how far the eyes go, in the units of face.js
  STEP = 1 / 240;
const CLOCKS = ['tAct', 'tAir', 'tFling', 'tLand', 'tUp', 'tClap', 'tCaught', 'tHeld', 'tCharge', 'tPunch', 'tBlink'];
// A damped spring with nothing to do but come back to zero, or to `to`.
class Loose {
  constructor(w, z) {
    this.w = w;
    this.z = z;
    this.x = this.v = 0;
  }
  step(dt, to = 0) {
    this.v += (this.w * this.w * (to - this.x) - 2 * this.z * this.w * this.v) * dt;
    this.x += this.v * dt;
  }
}

export function makeActing(rig, calm = false) {
  const { root, body, head, bootL, bootR, handL, handR } = rig.nodes,
    boots = [bootR, bootL],
    mitts = [handR, handL],
    REST = rig.REST,
    rh = [REST.hand[0] + 0.2, REST.hand[1], REST.hand[2]], // relaxed they hang a little further out than they were built
    rf = REST.foot,
    foot = Array.isArray(rf) ? rf : [rf, 0, 0.06],
    GAP = REST.head - REST.bowl,
    quiet = calm ? 0.25 : 1;
  const words = makeWords(),
    { P, both } = words,
    off = new Float64Array(N),
    vel = new Float64Array(N),
    was = new Float64Array(N),
    before = new Float64Array(N);

  // ---- what he remembers
  const mem = {
    clock: 0,
    first: true,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    rate: 0,
    act: '',
    air: false,
    held: false,
    away: [false, false],
    tAct: 9,
    tAir: 9,
    tLand: 9,
    tUp: 9,
    tClap: 9,
    tCaught: 9,
    clap: 0,
    caught: 0,
    wasUp: 9,
    sub: '',
    tHeld: 9,
    tCharge: 9,
    tFling: 9,
    tPunch: 9,
    punch: 0,
    impact: 0,
    fall: 0,
    charge: 0,
    speed: 0,
    along: 0,
    across: 0,
    svx: 0,
    svz: 0,
    surge: 0,
    sway: 0,
    step: 0,
    omega: 12,
    pace: 0,
    skid: 0,
    blink: 2,
    tBlink: 9,
    twice: false,
  };
  const L = {
    up: new Loose(21, 0.12),
    sx: new Loose(14, 0.13),
    sz: new Loose(14, 0.13),
    spin: new Loose(17, 0.24), // the coil
    tx: new Loose(17, 0.3),
    tz: new Loose(17, 0.3), // the bowl
    hands: [0, 1].map((i) => [0, 1, 2].map(() => new Loose(i ? 15.5 : 14, 0.36))),
    big: [new Loose(26, 0.42), new Loose(26, 0.42)],
    stream: new Loose(9, 0.7),
    flare: new Loose(9, 1),
    hover: new Loose(13, 0.2), // the bowl on its cushion
    gx: new Loose(38, 0.9),
    gy: new Loose(38, 0.9),
  };
  // Where the hands of the last frame were, in the root's space, to be able to go on from there.
  const fly = [0, 1].map(() => ({
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    ox: new Loose(75, 1),
    oy: new Loose(75, 1),
    oz: new Loose(75, 1),
    q: new T.Quaternion(),
    oq: new T.Quaternion(),
    k: 0,
    home: true,
  }));
  const feet = [0, 1].map((i) => ({
    x: SIDE[i] * foot[0],
    y: 0,
    z: foot[2],
    p: 0,
    t: 0.12 * SIDE[i],
    r: 0,
    on: true,
    lx: 0,
    lz: 0,
    ly: 0,
    lp: 0,
    k0: 0,
    u: 1,
    span: 0.15,
    wait: 0,
    mode: 'stand',
    push: 0,
  }));
  let hold = null,
    holdK = 0;
  const acts = makeActs(words, { mem, rh, foot, quiet, calm }),
    fidgets = makeFidgets(words, { mem, kick, quiet, calm });

  // ================================================================ which act
  function kind(me) {
    const a = String(me.act ?? '').toLowerCase();
    if (/hurt|dead/.test(a)) return 'hurt';
    if (/zip|reel|^fly/.test(a)) return 'zip';
    if (me.hook || /swing/.test(a)) return 'swing';
    if (/mantle|hoist|climb/.test(a)) return 'hoist';
    if (/ledge|hang/.test(a)) return 'ledge';
    if (/sling/.test(a)) return 'sling';
    if (/tug|haul/.test(a)) return 'tug';
    if (/press/.test(a)) return 'press';
    return me.air ? 'air' : 'ground';
  }
  function compose(me, dt, showcase) {
    const k = mem.act;
    acts.atEase(!showcase);
    if (k === 'ground') acts.ground();
    else if (k === 'air') acts.air(me);
    else if (k === 'swing') acts.swinging();
    else if (k === 'ledge') acts.ledge(me);
    else if (k === 'hoist') acts.hoisting(clamp(me.hoistP ?? mem.tAct / 0.3));
    else if (k === 'sling') acts.pulling(clamp(me.stretch ?? mem.tAct / 0.5), 0);
    else if (k === 'tug') acts.pulling(0.6, 0.5 + 0.5 * sin(mem.clock * 7.5));
    else if (k === 'zip') acts.arrow(me);
    else if (k === 'hurt') acts.hurting(mem.tAct);
    else if (k === 'press') acts.pressing(mem.tAct);
    if (k === 'ground' || k === 'air') {
      if (mem.held) acts.carrying();
      else {
        if (mem.mighty > 0.01) acts.mighty(mem.mighty);
        if (mem.tHeld < 0.4) acts.throwing(mem.tHeld);
      }
      if (mem.charge > 0) acts.charging(me, ease(mem.tCharge / 0.12));
      acts.punching(me);
      if (mem.tClap < 0.5) acts.clapping(mem.tClap);
      if (mem.tCaught < 0.75 && !mem.held && k === 'ground') acts.caught(mem.tCaught);
    }
    if (k === 'ground' && mem.tLand < 0.55) acts.landing();
    if (showcase) fidgets.tick(dt, !!hold);
    if (hold) PICTURES[hold]({ ...words, foot, rh });
  }

  function kick(up = 0, along = 0, across = 0) {
    L.up.v += up;
    L.sz.v += along;
    L.sx.v += across;
  }

  // ================================================================ the clock
  function follow(me, dt) {
    const m = mem,
      frozen = me.stop > 0;
    // In a hit stop his clocks stand still and only what hangs loose goes on.
    if (frozen) return { seam: false, jumped: false };
    m.clock += dt;
    for (const k of CLOCKS) m[k] += dt;
    const x = me.x ?? 0,
      y = me.y ?? 0,
      z = me.z ?? 0,
      yaw = me.turn ?? 0,
      vx = me.vx ?? 0,
      vy = me.vy ?? 0,
      vz = me.vz ?? 0,
      dx = x - m.x,
      dy = y - m.y,
      dz = z - m.z,
      jumped = m.first || hypot(dx, dy, dz) > 2.5;
    let seam = false;
    const dyaw = jumped ? 0 : wrap(yaw - m.yaw);
    if (dt > 0) m.rate += (clamp(dyaw / dt, -14, 14) - m.rate) * (1 - exp(-dt / 0.06));
    const sy = sin(yaw),
      cy = cos(yaw);
    // His real change of speed, in his own frame, shakes what hangs loose.
    if (!jumped && dt > 0) {
      const ax = (vx - m.vx) / SCALE,
        ay = clamp((vy - m.vy) / SCALE, -60, 60),
        az = (vz - m.vz) / SCALE,
        fwd = ax * sy + az * cy,
        left = ax * cy - az * sy,
        q = quiet;
      L.up.v -= 0.2 * ay * q;
      L.hover.v -= 0.035 * ay * q;
      L.sz.v -= 0.24 * fwd * q;
      L.sx.v -= 0.24 * left * q;
      L.tz.v -= 0.05 * fwd * q;
      L.tx.v -= 0.05 * left * q;
      L.spin.v -= 0.45 * (dyaw / dt - m.yawRate) * 0.12 * q;
      for (const h of L.hands) {
        h[0].v -= 0.34 * left * q;
        h[1].v -= 0.26 * ay * q;
        h[2].v -= 0.34 * fwd * q;
      }
    }
    m.yawRate = dt > 0 ? dyaw / dt : (m.yawRate ?? 0);
    // Feet are nailed to the world: what he moves, they move back.
    if (!jumped) {
      const lx = (dx * cy - dz * sy) / SCALE,
        lz = (dx * sy + dz * cy) / SCALE,
        c = cos(dyaw),
        s = sin(dyaw);
      for (const f of feet) {
        const px = f.x - lx,
          pz = f.z - lz;
        m.dy = dy;
        if (f.mode !== 'free' && f.on) {
          f.x = px * c - pz * s;
          f.z = px * s + pz * c;
          f.t -= dyaw;
        }
      }
    }
    m.x = x;
    m.y = y;
    m.z = z;
    m.vx = vx;
    m.vz = vz;
    m.yaw = yaw;
    m.along = (vx * sy + vz * cy) / SCALE;
    m.across = (vx * cy - vz * sy) / SCALE;
    m.speed = hypot(m.along, m.across);
    const near = 1 - exp(-dt / 0.09);
    if (jumped) {
      m.svx = m.along;
      m.svz = m.across;
    }
    m.svx += (m.along - m.svx) * near;
    m.svz += (m.across - m.svz) * near;
    m.surge = m.along - m.svx;
    m.sway = m.across - m.svz;

    // Acts and their little clocks. One that starts over is a seam.
    const act = kind(me),
      air_ = !!me.air;
    if (act !== m.act) {
      m.act = act;
      m.tAct = 0;
      seam = true;
      m.swingRate = 0;
    }
    if ((me.act ?? '') !== m.sub) {
      if (/press|fling/.test(me.act)) {
        m.tFling = 0;
        seam = true;
      }
      m.sub = me.act ?? '';
    }
    // The swing runs along its own line. He may face the other way.
    if (me.hook) {
      const h = me.hook,
        way = cos(wrap(atan2(h.dx ?? 0, h.dz ?? 1) - yaw));
      m.angle = (h.angle ?? 0) * way;
      m.swingRate = (h.w ?? 0) * way;
      m.taut = h.taut ?? 0.5;
    }
    if (air_ && !m.air) {
      m.tAir = 0;
      seam = true;
      m.fall = 0;
    }
    if (air_) {
      if (
        me.handupT !== undefined ? me.handupT < m.wasUp : !jumped && vy - m.vy > 4 && m.tAir > 0.05 && act === 'air'
      ) {
        m.tUp = 0;
        seam = true;
      }
      m.fall = max(0, -vy);
    }
    m.wasUp = me.handupT;
    if (!air_ && m.air) {
      m.tLand = 0;
      seam = true;
      m.impact = (me.landed !== undefined ? max(clamp(me.landed), 0.18) : clamp(0.1 + m.fall / 19)) * (calm ? 0.5 : 1);
      m.tUp = 9;
      L.up.v -= 5.5 * m.impact * quiet;
      L.hover.v -= 1.5 * m.impact * quiet;
      for (const h of L.hands) h[1].v -= 7 * m.impact * quiet;
    }
    m.vy = vy;
    m.air = air_;
    const held = !!me.held;
    if (held !== m.held) {
      m.held = held;
      m.tHeld = 0;
      seam = true;
    }
    const clap = me.clapT ?? (me.clap > 0 ? (1 - me.clap) * 0.4 : 9);
    if (clap < m.clap && clap < 0.3) {
      m.tClap = 0;
      seam = true;
    }
    m.clap = clap;
    if ((me.caughtT ?? 9) < m.caught) {
      m.tCaught = 0;
      seam = true;
    }
    m.caught = me.caughtT ?? 9;
    // `charged` may be a number from 0 to 1 while a punch loads. Both fists full after a clap: `mighty`.
    const load = me.loading ?? 0,
      c = load === true ? 1 : +load || 0;
    if (c > 0 && !(m.charge > 0)) {
      m.tCharge = 0;
      seam = true;
    }
    if (!(c > 0) && m.charge > 0) seam = true;
    m.charge = c;
    m.mighty = (m.mighty ?? 0) + (clamp((+me.charged || 0) * 5) - (m.mighty ?? 0)) * (1 - exp(-dt / 0.06));
    const p = me.punch;
    if (p && (p !== m.p || (p.t ?? 0) < m.pt - 1e-6)) {
      // A second fist that leaves within a blink of the first makes it a double.
      const s = +p.side || 0;
      m.punch = s;
      m.tPunch = p.t ?? 0;
      m.power = +p.power || 0;
      seam = true;
      L.up.v += 1.6 * quiet;
    }
    if (me.fists?.[0]?.away && me.fists?.[1]?.away && m.tPunch < 0.12) m.punch = 0;
    m.p = p;
    m.pt = p?.t ?? 0;

    // The gait: contacts at whole half turns of `step`, boot 0 first.
    let step = me.step ?? m.step + dt * min(m.speed * SCALE * 3.6, 30),
      dk = step - m.step;
    if (dk < -PI) dk += 2 * PI;
    if (dt > 0 && dk >= 0 && dk < 2) {
      const w = dk / dt;
      if (w > 0.5) m.omega += (clamp(w, 3, 40) - m.omega) * (1 - exp(-dt / 0.05));
    }
    m.step = step;
    const run = clamp(me.run ?? (m.speed * SCALE) / FULL),
      speedK = clamp(((m.speed * SCALE) / FULL) * 1.25);
    m.pace = jumped
      ? min(run, speedK)
      : m.pace + (min(1, max(run * 0.6, speedK)) * (m.speed > 0.7) - m.pace) * (1 - exp(-dt / 0.05));
    if (m.pace < 0.004) m.pace = 0;
    const skid = act === 'ground' && !held ? clamp((-m.surge - 2.2) / 4) * clamp(m.along / 5) : 0;
    m.skid += (skid - m.skid) * (1 - exp(-dt / (skid > m.skid ? 0.02 : m.speed > 9 ? 0.05 : 0.17)));
    if (m.skid < 0.004) m.skid = 0;

    if (m.clock > m.blink) {
      m.tBlink = 0;
      m.twice = sin(m.clock * 37) > 0.4;
      m.blink = m.clock + 2.1 + 2 * abs(sin(m.clock * 12.9));
    }
    if (jumped) {
      snapFeet();
      seam = false;
    }
    return { seam, jumped };
  }

  const snapFeet = () => {
    for (const [i, f] of feet.entries())
      Object.assign(f, {
        x: SIDE[i] * foot[0],
        y: 0,
        z: foot[2],
        p: 0,
        t: 0.1 * SIDE[i],
        r: 0,
        on: true,
        u: 1,
        mode: 'stand',
      });
  };

  // ---------------------------------------------------------------- boots
  // The sole reaches from the heel to the toe; tipping it about either one lifts the boot.
  const HEEL = -0.45,
    TOE = 0.55,
    sole = (p) => max(TOE * sin(p), HEEL * sin(p), 0);
  function walk(i, f, dt) {
    const m = mem,
      d = SIDE[i],
      k = B[i],
      tau = 2 * PI,
      phase = (((m.step + (i ? PI : 0)) % tau) + tau) % tau,
      mode =
        m.act !== 'ground' || hold ? 'free' : m.skid > 0.3 ? 'slide' : m.pace > 0.05 && m.speed > 0.7 ? 'run' : 'stand';
    const lift = (span) => {
      f.on = false;
      f.u = 0;
      f.span = span;
      f.lx = f.x;
      f.lz = f.z;
      f.ly = f.y;
      f.lp = f.p;
      f.k0 = phase;
      f.lt = f.t;
    };
    if (mode === 'free' || mode === 'slide') {
      f.mode = mode;
      f.on = false;
      const w = mode === 'free' ? 1 : 1 - exp(-dt / 0.03);
      f.x += (d * (P[k.x] + off[AT[k.x]]) - f.x) * w;
      f.z += (P[k.z] + off[AT[k.z]] - f.z) * w;
      f.y += (P[k.y] + off[AT[k.y]] - f.y) * w;
      f.p += (P[k.p] + off[AT[k.p]] - f.p) * w;
      f.t += (d * (P[k.t] + off[AT[k.t]]) - f.t) * w;
      f.r += (d * (P[k.r] + off[AT[k.r]]) - f.r) * w;
      f.u = 1;
      f.free = true;
      return;
    }
    if (f.mode === 'free' || f.mode === 'slide') {
      f.on = true;
      f.land = true;
      f.k0 = 0;
      f.wait = 0;
    }
    f.r *= exp(-dt / 0.03);
    const fresh = f.mode !== mode;
    f.mode = mode;
    if (mode === 'run') {
      // How long a boot stands follows from his speed: it can not be somewhere else than where he left it.
      const v = m.speed,
        reach = 0.6 + 0.22 * m.pace,
        stance = clamp((2 * reach * m.omega) / max(v, 0.1), 1.0, PI * 1.05),
        along = m.along / v,
        across = m.across / v;
      if (phase < stance) {
        if (!f.on && (f.was ?? 0) >= stance) {
          f.on = true;
        } else if (fresh && f.on) f.on = true;
        if (f.on) {
          const s = phase / stance,
            p = -0.36 * m.pace * (1 - ease(s / 0.3)) + 0.42 * m.pace * ease((s - 0.52) / 0.48);
          f.p += (p - f.p) * (1 - exp(-dt / 0.014));
          f.y *= exp(-dt / 0.012);
          // Left too far behind: let it go early.
          if (hypot(f.x, f.z) > 1.25) lift();
        }
      } else if (f.on || fresh) lift();
      if (!f.on) {
        const end = phase < f.k0 ? tau : phase,
          u = clamp((end - f.k0) / max(tau - f.k0, 0.2)),
          T_ = (tau - f.k0) / m.omega,
          back = v * T_,
          tx = d * foot[0] * 0.9 + across * reach,
          tz = foot[2] + along * ((v / m.omega) * stance * 0.5),
          h00 = (1 + 2 * u) * (1 - u) ** 2,
          h10 = u * (1 - u) ** 2,
          h01 = u * u * (3 - 2 * u),
          h11 = u * u * (u - 1),
          n0 = -0.5 * back,
          n1 = -0.75 * back;
        f.u = u;
        f.x = h00 * f.lx + h01 * tx + across * (h10 * n0 + h11 * n1);
        f.z = h00 * f.lz + h01 * tz + along * (h10 * n0 + h11 * n1);
        // Low enough to pass under the bowl.
        const high = 0.16 + 0.12 * m.pace;
        f.y = f.ly * (1 - u) ** 2 + high * sin(PI * u ** 0.75) ** 0.9;
        f.p =
          m.pace *
          (mix(f.lp / max(m.pace, 0.2), 1.0, ease(u / 0.2)) * (1 - ease((u - 0.18) / 0.34)) -
            0.36 * ease((u - 0.55) / 0.35));
        f.t += (d * 0.05 - f.t) * (1 - exp(-dt / 0.04));
        if (u >= 1) {
          f.on = true;
          f.y = 0;
        }
      }
      f.was = phase;
      return;
    }
    // Standing: a boot stays where it is until it is wanted somewhere else. Then it is picked up, one at a time.
    const tx = d * P[k.x],
      tz = P[k.z],
      tt = d * P[k.t],
      miss = hypot(tx - f.x, tz - f.z) + 0.3 * abs(wrap(tt - f.t)),
      rush = m.tPunch < 0.2 || m.tClap < 0.2;
    if (f.on) {
      f.wait += dt;
      f.y *= exp(-dt / 0.012);
      f.p += (P[k.p] - f.p) * (1 - exp(-dt / 0.03));
      const other = feet[1 - i];
      if (miss > (f.wait > 0.3 ? 0.06 : 0.17) && (rush || other.on) && (m.tLand > 0.3 || miss > 0.3))
        lift(rush ? 0.075 : m.tLand < 0.5 || m.pace > 0 ? 0.12 : 0.19);
    }
    if (!f.on) {
      if (fresh) {
        lift(max(0.09, 0.16 * (1 - f.u)));
      }
      f.u = min(1, f.u + dt / f.span);
      const e = ease(f.u);
      f.x = mix(f.lx, tx, e);
      f.z = mix(f.lz, tz, e);
      f.t = mix(f.lt, tt, e);
      const far = hypot(tx - f.lx, tz - f.lz);
      f.y = f.ly * (1 - e) + min(0.3, 0.08 + 0.3 * far) * sin(PI * f.u);
      f.p = mix(f.lp, P[k.p], e) + 0.35 * sin(PI * f.u) * min(1, far * 2);
      if (f.u >= 1) {
        f.on = true;
        f.wait = 0;
      }
    }
  }

  // ---------------------------------------------------------------- the springs
  function settle(seam, jumped, dt) {
    if (seam)
      for (let i = 0; i < N; i++) {
        let d = was[i] - P[NAMES[i]];
        if (TURNS.has(i)) d = wrap(d);
        off[i] = d;
        vel[i] = clamp((was[i] - before[i]) / max(dt, 1e-3), -14, 14) * 0.6;
      }
    if (jumped) {
      off.fill(0);
      vel.fill(0);
    }
    const n = max(1, min(40, floor(dt / STEP + 0.99))),
      s = dt / n;
    if (dt > 0)
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < N; i++) {
          vel[i] += (-W[i] * W[i] * off[i] - 2 * Z[i] * W[i] * vel[i]) * s;
          off[i] += vel[i] * s;
        }
        L.up.step(s);
        L.hover.step(s);
        L.sx.step(s);
        L.sz.step(s);
        L.spin.step(s);
        L.tx.step(s);
        L.tz.step(s);
        for (const h of L.hands) for (const o of h) o.step(s);
        L.stream.step(s, P.stream * (calm ? 0.5 : 1));
        L.flare.step(s, P.flare);
        L.gx.step(s, P.gx);
        L.gy.step(s, P.gy);
        for (const f of fly) {
          f.ox.step(s);
          f.oy.step(s);
          f.oz.step(s);
        }
      }
    for (let i = 0; i < N; i++) {
      before[i] = was[i];
      was[i] = P[NAMES[i]] + off[i];
      P[NAMES[i]] = was[i];
    }
  }

  function tick(me, dt, showcase = false) {
    dt = min(dt, 0.1);
    faceDt += dt;
    const { seam, jumped } = follow(me, dt);
    compose(me, dt, showcase);
    // The boots want the pose as it was meant, not as it is bridged.
    if (mem.act === 'ground' && !hold) both((i) => walk(i, feet[i], dt));
    settle(seam || holdK > 0, jumped, dt);
    if (mem.act !== 'ground' || hold) both((i) => walkFree(i));
    holdK = 0;
    for (const i of [0, 1]) {
      const m = me.fists?.[i],
        want = P[M[i].big] + (hold ? 0 : (m?.away ? 0.75 : 0.42) * (+m?.power || 0));
      L.big[i].step(min(dt, 0.02), want);
      if (jumped) L.big[i].x = want;
      if (dt > 0.02) L.big[i].step(min(dt - 0.02, 0.02), want);
    }
    place(me, dt, jumped);
    mem.first = false;
  }
  function walkFree(i) {
    const f = feet[i],
      d = SIDE[i],
      k = B[i];
    f.x = d * P[k.x];
    f.y = P[k.y];
    f.z = P[k.z];
    f.p = P[k.p];
    f.t = d * P[k.t];
    f.r = d * P[k.r];
    f.on = false;
    f.mode = 'free';
  }

  // ================================================================ putting the parts there
  const v = new T.Vector3(),
    v2 = new T.Vector3(),
    q = new T.Quaternion(),
    qt = new T.Quaternion(),
    qb = new T.Quaternion(),
    e = new T.Euler(),
    X = new T.Vector3(1, 0, 0),
    Y = new T.Vector3(0, 1, 0),
    Zed = new T.Vector3(0, 0, 1),
    q2 = new T.Quaternion(),
    pv = new T.Vector3();
  const out = {
    body: [new T.Vector3(), new T.Quaternion()],
    head: [new T.Vector3(), new T.Quaternion()],
    boots: [0, 1].map(() => [new T.Vector3(), new T.Quaternion()]),
    hands: [0, 1].map(() => [new T.Vector3(), new T.Quaternion()]),
  };
  const tip = (p, rot) => {
    p.sub(pv).applyQuaternion(qt).add(pv);
    rot?.premultiply(qt);
  };
  // Knuckles along `dir`, the back of the hand up or forward, whichever is natural there.
  function wristTo(rot, dir, d, roll, flex, splay) {
    const l = dir.length() || 1,
      th = asin(clamp(dir.x / l, -1, 1)) + d * splay,
      p = atan2(dir.z, -dir.y);
    rot
      .setFromAxisAngle(X, -p)
      .multiply(q2.setFromAxisAngle(Zed, th))
      .multiply(q2.setFromAxisAngle(Y, d * roll))
      .multiply(q2.setFromAxisAngle(X, -flex));
  }

  function place(me, dt, jumped) {
    const stretch = P.sq + soft(L.up.x, -0.2, 0.55),
      sx = P.hdx + soft(L.sx.x, -0.5, 0.5),
      sz = P.hdz + soft(L.sz.x, -0.55, 0.6),
      yaw = P.twist,
      bend = 0.42;
    S.stretch = stretch;
    S.sway = sz;
    pv.set(0, P.pivot, 0);
    qt.setFromEuler(e.set(P.rx, P.ry, P.rz, 'YXZ'));
    const [bp, br] = out.body,
      [hp, hr] = out.head;
    bp.set(P.px, REST.bowl + P.py + soft(L.hover.x, -0.14, 0.12), P.pz);
    br.setFromEuler(e.set(P.lean + 0.5 * soft(L.tz.x, -0.4, 0.4), yaw, P.roll - 0.5 * soft(L.tx.x, -0.4, 0.4), 'YXZ'));
    // The coil bends: the head hangs over to one side, and tips that way.
    qb.setFromEuler(e.set(P.lean * 0.85, yaw, P.roll * 0.85, 'YXZ'));
    hp.set(sx, max(GAP + soft(stretch, -0.27, 1.2), 1.18) - 0.22 * (sx * sx + sz * sz), sz)
      .applyQuaternion(qb)
      .add(bp);
    hr.setFromEuler(
      e.set(
        P.lean * 0.45 + P.hx + bend * (sz - 0.6 * P.hdz),
        yaw * 0.55 + P.hy + soft(L.spin.x, -0.4, 0.4),
        P.roll * 0.4 + P.hz - bend * sx,
        'YXZ',
      ),
    );
    tip(bp, br);
    tip(hp, hr);
    up.set(0, 1, 0).applyQuaternion(qt);
    for (const i of [0, 1]) {
      const f = feet[i],
        [p, r] = out.boots[i],
        ground_ = mem.act === 'ground' && !me.air;
      p.set(
        f.x,
        ground_ ? max(f.y, 0) + sole(f.p) : f.y,
        f.z + (ground_ && f.p > 0 && f.mode !== 'free' ? TOE * (1 - cos(f.p)) : 0),
      );
      r.setFromEuler(e.set(f.p, f.t, f.r, 'YXZ'));
      // In the air the boots belong to the tipped body.
      if (P.rx || P.rz || P.ry) {
        if (P.pivot > 0.01) tip(p, r);
        else if (P.ry) r.premultiply(q2.setFromAxisAngle(Y, P.ry));
      }
    }
    float();
    for (const i of [0, 1]) mitt(i, me, dt, jumped);
    apart(me, dt, jumped);
  }

  // ---- the cushion. Under the bowl two portals push: the closer it comes to a rim, the harder, and it never gets there.
  const up = new T.Vector3(),
    rim = new T.Vector3(),
    cushions = [0, 0];
  function float() {
    const [bp] = out.body,
      [hp] = out.head;
    let floor_ = -9,
      sum = 0;
    for (const i of [0, 1]) {
      const [p, r] = out.boots[i],
        share = 1 - ease((feet[i].y - 0.02) / 0.3);
      let top = 0,
        w = 0;
      for (let k = 0; k < 8; k++) {
        rim
          .set(0.27 * sin((k * PI) / 4), TOP, 0.27 * cos((k * PI) / 4) - 0.07)
          .applyQuaternion(r)
          .add(p)
          .sub(bp);
        // How high the bowl's underside is above that place, by how far out it lies.
        const h = rim.dot(up),
          far = sqrt(max(0, rim.lengthSq() - h * h)),
          y = h + AIR + DEEP * (1 - 0.8 * fat01()) * (1 - ease((far - 0.52) / 0.3)),
          u = exp(y * 30);
        top += u * y;
        w += u;
      }
      // Wide apart they still hold him up between them.
      rim.copy(p).sub(bp);
      const flat_ =
          rim.dot(up) - (feet[i].mode === 'free' ? 0 : sole(feet[i].p)) + TOP + AIR + DEEP * (1 - 0.8 * fat01()),
        v_ = exp((flat_ - top / w) * 26);
      top = (top / w + flat_ * v_) / (1 + v_);
      top = top - 9 * (1 - share) * (1 - share);
      cushions[i] = top;
      const u = exp(min(top, 2) * 26);
      floor_ = sum ? (floor_ * sum + top * u) / (sum + u) : top;
      sum += u;
    }
    const d = -floor_,
      lost = d < SOFT ? SOFT * exp((d - SOFT) / SOFT) - d : 0;
    for (const i of [0, 1]) {
      const q = -cushions[i] + lost,
        c = clamp(0.25 * exp(-max(q - SOFT, 0) / 0.2) + 0.75 * (1 - ease(q / SOFT)));
      cushions[i] = c;
    }
    S.cushion = max(cushions[0], cushions[1]);
    if (lost > 0) {
      bp.addScaledVector(up, lost);
      // What the bowl can not sink, the spring takes: it shuts a bit more.
      const long = rim.subVectors(hp, bp).length(),
        give = min(0.6 * lost, max(0, long + lost - 1.2) * 0.8);
      hp.addScaledVector(up, lost - give);
    }
  }
  const fat01 = () => clamp(P.fat, -0.06, 0.12);

  // ---- last of all, parts that would run into each other make room: boots for the bowl and each other, hands for everything.
  const own = (from) => ({ bowl: new Solid(ROUND.bowl, from), lid: new Solid(ROUND.lid, from) }),
    bs = own(out.body),
    coil = new Tube(out.body, out.head),
    flame = new Flame(out.head),
    head_ = [new Solid(ROUND.skull, out.head), new Solid(ROUND.ears, out.head), new Solid(ROUND.neck, out.head)],
    shoe = [0, 1].map((i) => {
      const m = (s) => [s[0] * SIDE[i], ...s.slice(1)];
      return [
        new Solid(m(ROUND.shoe), out.boots[i]),
        new Solid(m(ROUND.sole), out.boots[i]),
        new Solid(m(ROUND.cuff), out.boots[i]),
      ];
    }),
    trunk = [bs.bowl, bs.lid, coil, ...head_],
    reach = [0, 1].map(() => [...trunk, flame, ...shoe[0], ...shoe[1]]),
    balls = [0, 1].map(() => new Float64Array((9 + 24) * 4)),
    kick_ = new Float64Array(BOOT.length);
  const push = [0, 0].map(() => new T.Vector3()),
    loose = [0, 0],
    wq = new T.Quaternion(),
    wp = new T.Vector3(),
    hv = new T.Vector3();
  function apart(me, dt, jumped) {
    for (const o of trunk) o.set();
    flame.set();
    const near = jumped ? 1 : 1 - exp(-dt / 0.035);
    // Boots that carry him stay where they are; one in the air makes way.
    for (const i of [0, 1]) {
      const f = feet[i],
        w = f.mode === 'free' ? 1 : f.on ? 0 : ease(f.y / 0.1);
      loose[i] += (w - loose[i]) * near;
    }
    for (const i of [0, 1]) {
      if (loose[i] < 0.01) continue;
      const [p, r] = out.boots[i];
      for (let k = 0; k < BOOT.length; k += 4) {
        sp.set(BOOT[k] * SIDE[i], BOOT[k + 1], BOOT[k + 2]).applyQuaternion(r);
        kick_[k] = sp.x;
        kick_[k + 1] = sp.y;
        kick_[k + 2] = sp.z;
        kick_[k + 3] = BOOT[k + 3];
      }
      const y = p.y;
      shove(p, kick_, BOOT.length, trunk, loose[i]);
      for (const o of shoe[1 - i]) o.set();
      shove(p, kick_, BOOT.length, shoe[1 - i], loose[i] / (1 + 0.6 * loose[1 - i]));
      if (mem.act === 'ground' && !hold) p.y = max(p.y, min(y, 0));
    }
    for (const l of shoe) for (const o of l) o.set();
    for (const i of [0, 1]) {
      const m = me.fists?.[i],
        ph = m?.away && !hold ? m.phase : '',
        [p, r] = out.hands[i],
        S_ = balls[i],
        big = max(0.6, L.big[i].x),
        d = SIDE[i],
        shut = clamp(fly[i].shut ?? 0);
      // The glove, as closed as it is, then the cuff on its wrist.
      const a = shut < 0.4 ? BALLS[0] : BALLS[1],
        b = shut < 0.4 ? BALLS[1] : BALLS[2],
        t = shut < 0.4 ? shut / 0.4 : (shut - 0.4) / 0.6;
      let n = 0;
      for (; n < 36; n += 4) {
        sp.set(mix(a[n], b[n], t) * d * big, mix(a[n + 1], b[n + 1], t) * big, mix(a[n + 2], b[n + 2], t) * big);
        sp.applyQuaternion(r).toArray(S_, n);
        S_[n + 3] = (mix(a[n + 3], b[n + 3], t) + 0.012) * big;
      }
      wq.setFromAxisAngle(Zed, 0.4 * (1 - shut));
      for (let k = 0; k < HEMS.length; k += 3, n += 4) {
        wp.fromArray(HEMS, k).applyQuaternion(wq);
        sp.set((wp.x - 0.12 * (1 - shut)) * d * big, (wp.y + mix(0.27, 0.23, shut)) * big, wp.z * big);
        sp.applyQuaternion(r).toArray(S_, n);
        S_[n + 3] = 0.02 * big;
      }
      hv.copy(p);
      // Hands that hold on to the world stay there; under his soles they carry him.
      if (ph === 'under') p.y = min(p.y, min(out.boots[0][0].y, out.boots[1][0].y) - 0.36 * big);
      else shove(p, S_, n, reach[i], ph === 'latch' || ph === 'ledge' ? 1 - ease((m.age - 0.03) / 0.06) : 1);
      push[i].copy(p).sub(hv);
      p.copy(hv);
    }
    // Two hands meet halfway. Meant to touch, they may press into each other, as far as leather gives.
    const join = clamp(P.join + (me.fists?.[0]?.phase === 'clap' && !hold ? 1 : 0));
    S.join = join;
    for (const i of [0, 1]) out.hands[i][0].add(push[i]);
    {
      const [p, q] = [out.hands[0][0], out.hands[1][0]],
        A = balls[0],
        C = balls[1];
      for (let it = 0; it < 4; it++) {
        let s2 = 0,
          s3 = 0;
        sm.set(0, 0, 0);
        for (let a = 0; a < 132; a += 4)
          for (let b = 0; b < 132; b += 4) {
            sn.set(p.x + A[a] - q.x - C[b], p.y + A[a + 1] - q.y - C[b + 1], p.z + A[a + 2] - q.z - C[b + 2]);
            // Too far away for even the thinnest glove to be felt.
            const most = 0.051 + A[a + 3] + C[b + 3];
            if (sn.x * sn.x + sn.y * sn.y + sn.z * sn.z > most * most) continue;
            const l = max(sn.length(), 1e-4),
              g = l - A[a + 3] - C[b + 3] + 0.1 * join;
            if (g >= 0.05) continue;
            const s = g > -0.05 ? (0.05 - g) ** 2 / 0.2 : -g;
            s2 += s * s;
            s3 += s * s * s;
            sm.addScaledVector(sn, (s * s) / l);
          }
        if (s2 < 1e-12 || sm.length() < 1e-9) break;
        sm.normalize().multiplyScalar((0.5 * s3) / s2);
        p.add(sm);
        q.sub(sm);
      }
    }
  }

  function mitt(i, me, dt, jumped) {
    const d = SIDE[i],
      k = M[i],
      o = L.hands[i],
      f = fly[i],
      m = me.fists?.[i],
      away = !!m?.away && !hold,
      [p, r] = out.hands[i],
      shut = P[k.shut];
    if (away) {
      // World metres to his own frame.
      const s = 1 / SCALE,
        x = (m.x - mem.x) * s,
        z = (m.z - mem.z) * s,
        c = cos(mem.yaw),
        n = sin(mem.yaw);
      p.set(x * c - z * n, (m.y - mem.y) * s, x * n + z * c);
      // The cuff trails back to him.
      v.copy(p).sub(v2.set(d * 0.3, mem.act === 'swing' || mem.act === 'ledge' ? 1.5 : 1.7, 0));
      if (mem.punch && p.z > 0.6 && mem.act !== 'swing') v.x *= 0.5;
      if (v.lengthSq() < 0.01) v.set(0, -0.3, 1);
      const ph = m.phase,
        tw = quiet * sin(m.age * 19 + i * 2);
      f.bar = 0;
      f.grab = 1;
      if (ph === 'ledge') {
        v.set(0, 0.1, 1);
        wristTo(r, v, d, 0, 0, 0);
        f.grab = 0.6;
      } else if (ph === 'clap') {
        v.set(0, 0.25, 1);
        wristTo(r, v, d, PI / 2, 0.15, 0);
        f.grab = 0.05;
      } else if (ph === 'under') {
        v.set(d * 0.15, 0, 1);
        wristTo(r, v, d, PI, -0.3, 0);
        f.grab = 0.05;
      } else if (ph === 'hold') {
        v.set(d * 0.2, 1, 0.1);
        wristTo(r, v, d, 0, 1.3, 0);
        f.grab = 0.15;
      } else if (ph === 'latch') {
        wristTo(r, v, d, 0, 0, 0);
        f.bar = 1;
      }
      // On the way home the cuff leads and the knuckles tumble after it.
      else if (ph === 'back') {
        wristTo(r, v, d, 0.3 + 0.5 * tw, 0.2 * tw, 0.2 * tw);
        f.grab = 0.85;
      } else wristTo(r, v, d, 0.25, 0, 0);
    } else {
      const own = 1 - P.mp,
        t = P.twist * 0.55,
        c = cos(t),
        n = sin(t),
        hx = d * P[k.x],
        hz = P[k.z];
      // At home they float beside the bowl: they ride its bob late and turn with it halfway.
      p.set(hx * c + hz * n + P.px * 0.5, P[k.y] + P.py * 0.55, hz * c - hx * n + P.pz * 0.7);
      const up = ease((p.y - 1.4) / 0.9),
        side = mix(0, 0.5, clamp(shut));
      v.set((p.x - d * 0.25) * side, p.y - 2.2, p.z + 0.6 * up);
      if (P.aw0 + P.aw1 > 0 || P[k.aw] !== 0) {
        const w = clamp(P[k.aw]),
          a = P[k.ap],
          l = v.length();
        if (w > 0) {
          v2.set(-d * sin(P[k.at]) * sin(max(a, 0.6)), -cos(a), sin(a) * cos(P[k.at])).multiplyScalar(l);
          v.lerp(v2, w);
        }
      }
      wristTo(
        r,
        v,
        d,
        P[k.roll],
        P[k.flex] - soft(o[2].x, -0.5, 0.5) * 0.6,
        P[k.splay] + 0.4 * soft(o[1].x, -0.5, 0.5),
      );
      if (P.mp > 0) {
        v.copy(p);
        q.copy(r);
        tip(v, q);
        p.lerp(v, P.mp);
        r.slerp(q, P.mp);
      }
      p.x += soft(o[0].x, -0.6, 0.6) * own;
      p.y += soft(o[1].x, -0.6, 0.6);
      p.z += soft(o[2].x, -0.6, 0.6);
      if (!me.air && mem.act === 'ground') p.y = max(p.y, 0.45);
    }
    // A new errand starts from where the hand really is, at the speed it had.
    const home = !away;
    if (jumped) {
      f.ox.x = f.oy.x = f.oz.x = f.ox.v = f.oy.v = f.oz.v = 0;
      f.k = 0;
    } else if (home !== f.home) {
      const w = home ? 23 : 75,
        z = home ? 0.5 : 1,
        cap = home ? 16 : 0;
      for (const [s, a, b, u] of [
        [f.ox, f.x, p.x, f.vx],
        [f.oy, f.y, p.y, f.vy],
        [f.oz, f.z, p.z, f.vz],
      ]) {
        s.x = a - b;
        s.v = clamp(u * 0.3, -cap, cap);
        s.w = w;
        s.z = z;
      }
      f.oq.copy(f.q);
      f.k = 1;
      if (home) {
        // Caught: he takes the knock.
        const z_ = clamp(f.vz, -40, 40),
          y_ = clamp(f.vy, -30, 30);
        if (mem.act === 'ground' || mem.act === 'air') {
          kick(0.06 * y_ * quiet, 0.085 * z_ * quiet, 0.03 * f.vx * quiet);
          L.tz.v += 0.06 * z_ * quiet;
        }
      }
    }
    f.home = home;
    p.x += f.ox.x;
    p.y += f.oy.x;
    p.z += f.oz.x;
    if (f.k > 0) {
      r.slerp(f.oq, ease(f.k));
      f.k = max(0, f.k - dt / (home ? 0.16 : 0.05));
    }
    if (dt > 0) {
      f.vx = (p.x - f.x) / dt;
      f.vy = (p.y - f.y) / dt;
      f.vz = (p.z - f.z) / dt;
    }
    f.x = p.x;
    f.y = p.y;
    f.z = p.z;
    f.q.copy(r);
    const goal = away ? (f.grab ?? 1) : shut,
      quick = jumped ? 1 : 1 - exp(-dt / (away ? 0.02 : 0.035));
    f.shut = (f.shut ?? goal) + (goal - (f.shut ?? goal)) * quick;
    if (!away) f.bar = 0;
  }

  // ---------------------------------------------------------------- his face
  const goal = {};
  let faceDt = 0;
  const tell = (o, ...a) => {
    if (typeof o === 'function') o(...a);
    else if (o?.value?.set) o.value.set(...a);
    else if (o && 'value' in o) o.value = a[0];
  };
  function face() {
    const F = rig.face;
    if (!F) return;
    // Every mood he is in, by weight, on top of the one he always has.
    if (F.moods) {
      let left = 1;
      const base = F.moods.cocky;
      for (const k in base) goal[k] = 0;
      for (const n of MOODS) {
        const w = clamp(P[n]) * (left > 0 ? 1 : 0),
          u = min(w, left),
          m = F.moods[TELL[n]];
        if (u > 0 && m) {
          left -= u;
          for (const k in base) goal[k] += u * m[k];
        }
      }
      for (const k in base) goal[k] += left * base[k];
      goal.upL -= 0.9 * P.lid;
      goal.upR -= 0.9 * P.lid;
      F.express(goal, mem.first || hold ? 1 : 1 - exp(-faceDt / 0.045));
    } else F.express?.(TELL[MOODS.reduce((a, b) => (P[b] > P[a] ? b : a))], 0.3);
    const t = mem.clock,
      b = (x) => (x > 0 && x < 0.15 ? sin((PI * x) / 0.15) : 0),
      wide = 1 - max(P.shock, 0);
    S.blink = max(b(mem.tBlink), mem.twice ? b(mem.tBlink - 0.22) : 0) * wide * (hold ? 0 : 1);
    // Eyes jump, they do not glide; now and then they check a corner.
    const n = floor(t / 1.7),
      dart =
        mem.pace < 0.1 && !hold && mem.act === 'ground' && !fidgets.on
          ? (sin(n * 12.9) > 0.35 ? 0.32 * sin(n * 78.2) : 0) * quiet
          : 0;
    tell(F.gaze, GAZE * clamp(L.gx.x + dart, -1, 1), GAZE * clamp(L.gy.x, -1, 1));
    if (F.blinks) F.blinks(faceDt, !hold && wide > 0.5);
    else tell(F.lid, 1.2 - 1.95 * S.blink - 0.9 * P.lid, -1.2 + 0.72 * S.blink);
    faceDt = 0;
  }

  const S = { cushion: 0, cushions, join: 0, stretch: 0, sway: 0, blink: 0, stream: 0, flare: 0, feet, mem, P, L };
  const set = (node, [p, r]) => {
    node.position.copy(p);
    node.quaternion.copy(r);
  };
  function pose(me) {
    if (me) {
      root.position.set(me.x ?? 0, me.y ?? 0, me.z ?? 0);
      root.rotation.set(0, me.turn ?? 0, 0);
    }
    set(body, out.body);
    set(head, out.head);
    const fat = clamp(P.fat, -0.1, 0.12);
    head.scale.set(1 + 0.5 * fat, 1 - 0.8 * fat, 1 + 0.5 * fat);
    body.scale.set(1 + 0.6 * fat, 1 - 0.6 * fat, 1 + 0.6 * fat);
    for (const i of [0, 1]) {
      set(boots[i], out.boots[i]);
      set(mitts[i], out.hands[i]);
      mitts[i].scale.setScalar(max(0.6, L.big[i].x));
      rig.hands?.[i]?.close?.(clamp(fly[i].shut ?? 0), fly[i].bar ?? 0);
    }
    S.stream = clamp(L.stream.x, 0, 1.15);
    S.flare = clamp(L.flare.x);
    const h = rig.horn;
    if (h) {
      h.stream = S.stream;
      h.flare = S.flare;
      h.charge = mem.charge;
    }
    face();
    rig.wind?.();
  }

  const REST_ME = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, turn: 0, run: 0, step: 0, act: 'idle' };
  tick(REST_ME, 0, true);
  mem.first = true;
  fidgets.stop(2.5);
  return {
    get cushion() {
      return S.cushion;
    },
    cushions,
    tick(me, dt) {
      fidgets.stop();
      tick(me, dt, false);
    },
    pose,
    S,
    kick,
    idle(dt) {
      REST_ME.x = root.position.x;
      REST_ME.y = root.position.y;
      REST_ME.z = root.position.z;
      REST_ME.turn = root.rotation.y;
      tick(REST_ME, dt, true);
      pose(REST_ME);
    },
    fidget: fidgets.begin,
    FIDGETS: fidgets.names,
    still(name) {
      if (name !== hold) {
        hold = name in PICTURES ? name : null;
        holdK = 1;
        fidgets.stop(2.5);
      }
    },
    STILLS: Object.keys(PICTURES),
  };
}
