// The fight without a picture: the original game's hero (hero-v2/moves.js, untouched) against one or two of the crew on a round floor with a low wall. Runs in the page and under node (play.mjs).
//   const A = makeArena({ calm });
//   A.enter([body, body?])               bodies of body.js. Everything begins anew
//   A.tick(dt, { x, z })                 stick in the WORLD. The bodies are posed in here: what touches whom is asked of their real shells
//   A.press / A.release / A.me / A.camera / A.on(name, fn)     as in moves.js
//   A.foes [Fighter]   A.crates   A.shots   A.over -> null | { how: 'friend' | 'burst', time }     A.time   A.falls (how often he went down)
// Events besides those of moves.js: strike { foe, clip } · toolOff · tough · surrender · helps · crack · ko · crate · lost (he is down) · up · shut (a fist rang on him)
//
// A round: he walks up, begins one of his attacks (his own clip with its own tell), locks his aim at two thirds of the wind-up, strikes, stands open, starts again.
//   Shut (standing, walking, winding up, striking): the first fist of a round counts, the others only ring. Open (recover, dizzy, laughing): every fist counts, three at most, then he hops back.
//   A big fist counts as two of them.
//   A clap at the right moment stops the blow: he is dizzy. From the second clap on his nearest tool sits loose as well, and both hands (the hands button close to it) or the next fist take it off at once.
//   From the floor his fists go for the brass, out of a jump for the face.
import { Solid, rect, floorAt, wallAt } from '../../../game/src/game/course/solids.js';
import { makePipState } from '../../../game/src/game/hero/body.js';
import { caughtBlow, clapping, hurt } from '../../../game/src/game/hero/blows.js';
import { pickUp } from '../../../game/src/game/hero/carry.js';
import { sendHome } from '../../../game/src/game/hero/mitts.js';
import { boom, launch, tickMissiles, tickWaves } from '../../../game/src/game/systems/missiles.js';
import { wrapAngle } from '../../../game/src/core/math.js';
import { makeMoves } from '../../hero-v2/moves.js';
import { makeFight } from '../kit/fight.js';
import { HERO, RULES, blows } from './rules.js';
const { sin, cos, atan2, hypot, min, max, abs, exp, sign, PI } = Math,
  FAR = 1e5,
  FIST_Y = 0.86;
export const ROOM = 11; // metres from the middle to the wall
const OPEN = new Set(['recover', 'stun', 'laugh', 'gasp', 'panic', 'fume']),
  PATIENCE = 3,
  BUSY = new Set(['wind', 'strike', 'notice']);
const CRATES = [
  [-6.6, -4.6, 0.3],
  [7.2, -2.4, -0.5],
  [6.4, -3.7, 0.2],
  [-7.6, 2.8, 0.9],
  [4.9, 7.2, 0.15],
  [-3.6, 7.9, -0.35],
];
const bearing = (from, to) => atan2(to.x - from.x, to.z - from.z),
  hit3 = {},
  seen = {},
  seen2 = {},
  P = {},
  W = {};

export function makeArena({ calm = false } = {}) {
  const solids = [new Solid({ id: 'floor', skin: 'stone', x: 0, z: 0, top: 0, depth: 6, poly: rect(120, 120) })],
    foes = [],
    crates = [],
    timers = [],
    S = () => moves.stage,
    eye = { x: 0, z: 0, awake: true, dead: false, view: { dist: 0.6, lift: 0.35 } };
  let moves = null,
    press = 0,
    last = 0,
    over = null,
    falls = 0,
    bodies = [],
    clock = 0;
  const place = {
    rim: ROOM - 0.55,
    start: { x: 0, y: 0, z: 5.2, yaw: PI },
    blocks: [],
    solids,
    hits: [],
    dummies: [],
    gate: { x: FAR, y: 0, z: FAR, yaw: 0, dx: 0, dz: 1, posts: [], off: true },
    hook: { tug() {}, hold: {} },
    floorAt: (x, z, y = 50) => floorAt(solids, x, z, y, 0, 0.05, {})?.y ?? 0,
    wallAt: (x, y, z) => wallAt(solids, x, y, z),
    mark() {},
    tick() {},
    reset() {},
  };
  const stage = {
    springs: [],
    gates: [],
    waves: [],
    crates: [],
    walls: [],
    freed: 0,
    later(time, run) {
      timers.push({ time, run });
    },
    revive() {},
    blow(from, o = {}) {
      const s = S(),
        h = s.hero;
      if (h.hp <= 0 || s.status !== 'live' || over) return 'miss';
      if (o.clap !== false && clapping(h)) {
        caughtBlow(s, o.at || from, o.silent);
        if (!o.silent) from.stun?.(s);
        return 'caught';
      }
      return hurt(s, o.at || from, o) ? 'hurt' : 'miss';
    },
    launch(o) {
      launch(S(), o);
    },
    drop(h) {
      const c = h.carry;
      h.carry = null;
      if (c) S().emit({ type: 'crate', kind: c.kind, x: h.x, y: h.y + 1.8, z: h.z });
    },
    boom(x, y, z, r, own) {
      boom(S(), x, y, z, r, own);
    },
    wave(x, y, z, limit, speed, from) {
      S().waves.push({ x, y, z, r: 0.6, limit, speed, from });
    },
    strike,
  };
  moves = makeMoves(place, calm, { stage, lift: (kind) => (kind === 'rocket' ? 2.02 : 2.14), gather, after });
  const s = moves.stage,
    on = moves.events.on.bind(moves.events),
    emit = (type, o) => s.emit({ type, x: s.hero.x, y: s.hero.y, z: s.hero.z, ...o });
  // One press of the button is one blow, however many fists fly.
  for (const n of ['punch', 'double'])
    on(n, () => {
      press++;
      for (const m of s.mitts)
        if (m.phase === 'out' && m.age === 0) {
          m.press = press;
          m.pressAt = s.time;
        }
      for (const f of foes) f.aim = f.spot.on ? f.spot.which : 0;
    });

  // ---- the hero's fists
  function strike(m, r) {
    const h = s.hero,
      close = m.dist < 0.5,
      back = close ? hypot(m.x - h.x, m.y - h.y - FIST_Y, m.z - h.z) : 0.3,
      ox = close ? h.x : m.x - m.dx * 0.3,
      oy = close ? h.y + FIST_Y : m.y - m.dy * 0.3,
      oz = close ? h.z : m.z - m.dz * 0.3,
      tip = m.big ? 0.42 : 0.18;
    for (const c of crates)
      if (!c.gone && !m.struck.includes(c) && m.y < 1.15 && hypot(c.x - m.x, c.z - m.z) < 0.5 + r * 0.5) {
        m.struck.push(c);
        smash(c, atan2(m.dx, m.dz));
        return 'hit';
      }
    for (const f of foes) {
      if (f.dead || f.waiting || m.struck.includes(f) || hypot(f.x - m.x, f.z - m.z) > f.reach + 1.2) continue;
      let dx = m.dx,
        dy = m.dy,
        dz = m.dz;
      if (close && back > 0.05) {
        dx = (m.x - ox) / back;
        dy = (m.y - oy) / back;
        dz = (m.z - oz) / back;
      }
      const seenHit = f.body.skin.cast(ox, oy, oz, dx, dy, dz, back + tip, hit3),
        at = seenHit ? { x: hit3.x, y: hit3.y, z: hit3.z } : f.brush(m, tip);
      if (!at) continue;
      m.struck.push(f);
      return f.blow({
        point: at,
        dir: { x: m.dx, y: m.dy, z: m.dz },
        shell: seenHit,
        kind: 'fist',
        big: m.big > 0,
        dmg: m.dmg,
        press: m.press,
        at: m.pressAt,
        yaw: atan2(m.dx, m.dz),
      });
    }
    return null;
  }
  function smash(c, yaw) {
    if (c.gone) return;
    c.gone = true;
    c.solid.on = false;
    c.hold.off = true;
    emit('crate', { kind: 'cube', x: c.x, y: 0.5, z: c.z, yaw });
    const h = s.hero;
    if (h.hp > 0 && h.hp < h.max) {
      h.hp++;
      emit('heal', {});
    }
  }

  // ---- before and after every step of his
  function gather() {
    const h = s.hero;
    if (h.carry && !h.carry.foe) h.carry.foe = {};
    s.targets = foes.filter((f) => f.spot.on && !f.dead).map((f) => f.spot);
    const near = foes.some((f) => !f.dead && !f.ghost && hypot(f.x - h.x, f.z - h.z) < f.r + 2.6);
    for (const c of crates) {
      c.hold.off = c.gone || near || !!h.carry;
      if (!c.hold.off) s.holds.push(c.hold);
    }
    for (const f of foes) for (const g of f.holds) if (!g.off) s.holds.push(g);
  }
  function after(_, dt) {
    const h = s.hero,
      d = hypot(h.x, h.z),
      rim = ROOM - 0.42;
    if (d > rim) {
      h.x *= rim / d;
      h.z *= rim / d;
    }
    tickMissiles(s, dt);
    tickWaves(s, dt);
    for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].time -= dt) <= 0) timers.splice(i, 1)[0].run();
    // He is never out. A moment on his back, then he stands up with all his beads, and the fight goes on where it was.
    if (h.state === 'dead' && h.age > 1.5) {
      const { x, z, yaw } = h;
      Object.assign(h, makePipState({ x, y: 0, z, yaw }), { inv: 2.2, vy: 5 });
      h.state = 'air';
      s.status = 'live';
      sendHome(s, true);
      emit('up', {});
    }
  }
  on('dead', () => {
    falls++;
    emit('lost', {});
  });

  // ---- one of the crew
  class Fighter {
    constructor(body, x, z, yaw) {
      const { facts } = body,
        core = body.me.core ? body.me.joints[body.me.core.node] : null,
        r = max(0.5, min(1.3, min(facts.r, facts.height * 0.32)));
      Object.assign(this, {
        body,
        id: body.id,
        kind: 'bully',
        bully: true,
        awake: true,
        big: true,
        r,
        h: facts.height * 0.9,
        reach: max(facts.r, facts.reach ?? 0) + 0.6,
        x,
        y: 0,
        z,
        rx: x,
        rz: z,
        bx: x,
        bz: z,
        vx: 0,
        vz: 0,
        yaw,
        dead: false,
        ghost: false,
        waiting: false,
        core,
        home: null,
        claps: 0,
        aim: 0,
        owed: false,
        wide: min(1.9, max(facts.r, r)) * 0.92,
        doing: 'stand',
        rest: 0.9,
        turns: 0,
        ct: 0,
        clip: null,
        attack: null,
        taken: 0,
        scratched: false,
        struck: false,
        lock: false,
        heard: [],
        holds: [],
        burst: body.burst,
        left: 0,
        pace: facts.speed ?? 2,
        last: { x, z },
        stuckFor: 0,
        cool: 0,
        flat: 0,
      });
      this.spot = {
        kind: 'bully',
        bully: true,
        hp: 1,
        x,
        y: 0,
        z,
        h: 1,
        r: 0.4,
        aimY: 0.5,
        on: false,
        which: -1,
        look: 0,
        dead: false,
        ghost: false,
        hit: (_, b) => this.thrown(b),
        get phase() {
          return '';
        },
      };
      this.fight = makeFight({
        id: body.id,
        joints: body.me.joints,
        mounts: body.mounts.map((m, _, l) => ({ ...m, hits: blows(m, l.length, bodies.length) })),
        core: body.core,
        falls: body.falls,
        hits: { core: (RULES[body.id]?.core ?? 5) - (bodies.length > 1) },
        cover: 1.3,
      });
      this.holds = body.mounts.map((m, i) => ({
        kind: 'knob',
        x: 0,
        y: 0,
        z: 0,
        range: 2.3,
        cone: 1.3,
        bias: -1,
        off: true,
        i,
        pull: (p) => {
          this.tug = p;
        },
        done: () => {
          this.tug = 0;
          const g = this.holds[i];
          this.blow({
            point: { x: g.x, y: g.y, z: g.z },
            dir: { x: -sin(s.hero.yaw), y: 0, z: -cos(s.hero.yaw) },
            kind: 'pull',
            press: ++press,
            yaw: s.hero.yaw + PI,
          });
        },
      }));
      body.listen = (n, o) => {
        if (n === 'slam' || n === 'blast' || (n === 'slash' && o.r > 0.9)) this.heard.push([n, o]);
        else if (this.rule?.shots === n) this.heard.push(['shot', o]);
      };
      const st = body.state;
      Object.assign(st, {
        time: 3,
        phase: 'idle',
        p: 0,
        move: 0,
        flash: 0,
        mode: '',
        enraged: false,
        locked: false,
        reduce: calm,
        extra: { calm: false },
      });
      body.player.stop();
      body.skin.forget();
      this.pose(0);
      this.home = this.offset();
      this.pose(0);
    }
    top() {
      return this.y + this.h;
    }
    stomp() {
      return { height: 1.15, power: 0 };
    }
    get open() {
      return this.doing !== 'tough' && OPEN.has(this.body.state.phase);
    }
    // Who attacks for longer than ten seconds leaves fewer openings: one blow more in each.
    get patience() {
      return PATIENCE + (this.next().seconds > 10);
    }
    get phase() {
      return this.body.state.phase;
    }
    // ---- where he is. His root is moved by the game, his body by his clips: both are asked.
    offset() {
      if (!this.core) return { x: 0, z: 0 };
      const e = this.core.matrixWorld.elements,
        x = e[12] - this.rx,
        z = e[14] - this.rz,
        c = cos(this.yaw),
        n = sin(this.yaw);
      return { x: c * x - n * z, z: n * x + c * z };
    }
    pose(dt) {
      const { me, state, act } = this.body;
      state.yaw = this.yaw - moves.camera.yaw;
      state.time += dt;
      state.flash = max(0, state.flash - dt * 7);
      me.root.position.set(this.rx, this.y, this.rz);
      me.root.rotation.set(0, this.yaw, 0);
      act.pose(state);
      if (dt) act.tick?.(dt, A.lens);
      const skin = me.paint?.shared.uFlash;
      if (skin) skin.value = min(0.035, skin.value * 0.2);
      if (me.face) me.face.flash = min(0.3, me.face.flash ?? 0);
      me.root.updateMatrixWorld(true);
      // The clip was cut and the next one begins in the middle: he stays where he was.
      if (this.stay && this.home) {
        const o = this.offset(),
          c = cos(this.yaw),
          n = sin(this.yaw),
          dx = c * o.x + n * o.z + this.rx - this.stay.x,
          dz = c * o.z - n * o.x + this.rz - this.stay.z;
        this.stay = null;
        if (hypot(dx, dz) > 0.3) {
          this.rx -= dx;
          this.rz -= dz;
          me.root.position.set(this.rx, this.y, this.rz);
          me.root.updateMatrixWorld(true);
          this.body.skin.forget();
        }
      }
      if (this.home) {
        const o = this.offset(),
          ox = o.x - this.home.x,
          oz = o.z - this.home.z,
          c = cos(this.yaw),
          n = sin(this.yaw);
        this.x = this.bx = this.rx + c * ox + n * oz;
        this.z = this.bz = this.rz + c * oz - n * ox;
      }
    }
    play(name, then) {
      const { player, REEL } = this.body;
      if (!REEL[name]) {
        then?.();
        return;
      }
      if (this.core) {
        const e = this.core.matrixWorld.elements;
        this.stay = { x: e[12], z: e[14] };
      }
      this.clip = name;
      this.ct = 0;
      this.then = then ?? null;
      this.heard.length = 0;
      this.lock = false;
      player.play(name);
    }
    stop() {
      const st = this.body.state;
      if (this.attack) this.turns++;
      if (this.clip && this.core) {
        const e = this.core.matrixWorld.elements;
        this.stay = { x: e[12], z: e[14] };
      }
      this.clip = null;
      this.then = null;
      this.rule = null;
      this.attack = null;
      this.body.player.stop();
      st.extra.calm = false;
      st.locked = false;
    }
    stand(rest) {
      this.stop();
      this.doing = 'stand';
      this.rest = rest;
      this.taken = 0;
    }

    // ---- what he does
    frame(dt) {
      const st = this.body.state,
        h = s.hero,
        { fight } = this;
      if (this.waiting) return;
      this.after = max(0, (this.after ?? 0) - dt);
      this.owes = this.owed && !this.dead && !this.ghost ? (this.owes ?? 0) + dt : 0;
      if (this.owes > 5) this.owed = false;
      fight.tick(dt);
      this.burst?.tick(dt);
      this.cool = max(0, this.cool - dt);
      if (this.dead) return;
      this.rx += this.x - this.bx;
      this.rz += this.z - this.bz; // elbows
      const far = this.clip ? hypot(h.x - this.x, h.z - this.z) : hypot(h.x - this.rx, h.z - this.rz),
        to = bearing(this, h),
        k = exp(-6 * dt);
      this.rx += this.vx * dt;
      this.rz += this.vz * dt;
      this.vx *= k;
      this.vz *= k;
      let walks = 0;
      if (this.clip) {
        this.ct += dt;
        const said = this.body.player.tick(dt);
        if (this.attack) this.during(dt, h, to);
        if (said === 'done' || said === 'back' || (said === 'boom' && this.attack)) {
          const f = this.then;
          this.then = null;
          this.clip = null;
          if (said === 'boom') {
            this.boomed = true;
            const r = this.attack?.rule.boom ?? 2.3;
            if (
              this.attack &&
              !over &&
              hypot(h.x - this.x, h.z - this.z) < r &&
              h.y < 1.7 &&
              s.blow(this, { push: 9, at: { x: this.x, z: this.z }, clap: false }) === 'hurt'
            )
              this.hurtHim();
          }
          if (f) f();
        }
      }
      if (this.doing === 'stand') {
        const second = this.second && !this.owed;
        this.rest -= dt;
        const a = second ? { from: 4.6, near: 3.9, bear: 0, seconds: 0 } : this.next();
        // The one who is not on turn stands aside and makes fun of the hero now and then.
        if (second && this.rest < -0.6 && far < 6 && !this.teased && this.body.REEL.Laugh) {
          this.teased = true;
          this.doing = 'laugh';
          this.play('Laugh', () => this.stand(0.3));
          this.pose(dt);
          this.fence();
          this.look(dt, h);
          return;
        }
        if (!second) this.teased = false;
        let d = wrapAngle(to - (a.bear ?? 0) - this.yaw);
        this.turn(to - (a.bear ?? 0), 3.4, dt);
        if (far > a.from + (a.hi ? min(0.35, (a.hi - a.from) * 0.4) : 0.35) && !over) {
          walks = 1;
          const v =
            max(1.5, this.pace) *
            (second ? 1 : 1 + min(0.8, max(0, -0.6 - this.rest) * 0.3)) *
            dt *
            (abs(d) > 1.2 ? 0.2 : 1);
          this.rx += sin(to) * v;
          this.rz += cos(to) * v;
        } else if (far < a.near && this.rest < 0.8 && this.space(to + PI) > 0.8) {
          walks = 0.8;
          const v = this.pace * 0.7 * dt;
          this.rx -= sin(to) * v;
          this.rz -= cos(to) * v;
          this.shy = (this.shy ?? 0) + dt;
        }
        // Whoever is close but keeps just out of his reach does not hold him off for ever: he tries it from farther and farther away.
        this.eager =
          !second && this.rest <= 0 && this.may() && far < a.from + 2.2
            ? (this.eager ?? 0) + dt
            : max(0, (this.eager ?? 0) - dt);
        if (
          !second &&
          this.rest <= 0 &&
          abs(d) < 0.5 &&
          far < (a.hi ? max(a.from + 0.15, a.hi - 0.1) : a.from + 0.45) + min(1.5, max(0, this.eager - 2) * 0.8) &&
          (far >= a.near || (this.shy ?? 0) > 1.2) &&
          this.may()
        )
          this.begin(a);
      } else if (this.doing === 'back') {
        this.left -= dt;
        walks = 1;
        this.turn(to, 5, dt);
        if (this.space(to + PI) > 0.4 && far < 4.5) {
          this.rx -= sin(to) * 3 * dt;
          this.rz -= cos(to) * 3 * dt;
        }
        if (this.left <= 0) this.stand(0.35);
      } else if (this.doing === 'sorry' && !this.clip) {
        const l = this.body.REEL[this.sorry]?.at(-1);
        if (l)
          Object.assign(st, {
            phase: l[0],
            p: 1,
            move: 0,
            mode: '',
            extra: { calm: false, from: 0.6, ...l[2]?.extra },
          });
        this.left -= dt;
        if (this.left <= 0) this.help();
      }
      if (this.doing === 'sorry') this.turn(to, 3.2, dt);
      if (!this.clip && this.doing !== 'sorry') st.move += ((walks ? 1 : 0) - st.move) * min(1, dt * 9);
      this.pose(dt);
      this.apart(dt);
      this.fence();
      this.touch(dt, h);
      this.look(dt, h);
    }
    next() {
      const l = this.body.attacks;
      return l[this.turns % l.length];
    }
    may() {
      const h = s.hero;
      return (
        !over &&
        h.hp > 0 &&
        h.state !== 'hurt' &&
        h.state !== 'dead' &&
        this.fight.mayAttack &&
        !foes.some((f) => f !== this && !f.dead && ((f.attack && BUSY.has(f.phase)) || (f.owed && f.free))) &&
        !(this.after > 0)
      );
    }
    // Of two each strikes in turn. Who has just struck waits until the other one has begun, or cannot.
    get free() {
      return !this.dead && !this.ghost && this.fight.mayAttack && (this.doing === 'stand' || this.doing === 'laugh');
    }
    get second() {
      return (
        foes.length > 1 &&
        this.doing === 'stand' &&
        foes.some((f) => f !== this && !f.dead && !f.ghost && (f.attack || f.owed))
      );
    }
    begin(a) {
      this.owed = false;
      for (const f of foes)
        if (f !== this) {
          f.owed = !f.dead && !f.ghost;
          f.after = 0.7;
        }
      this.shy = 0;
      this.eager = 0;
      this.taken = 0;
      this.struck = false;
      this.dashed = 0;
      this.play(a.name, () => this.end());
      this.doing = 'attack';
      this.attack = a;
      this.rule = a.rule;
      this.shot = 0;
      emit('begin', { foe: this, clip: a.name, x: this.x, y: this.h, z: this.z });
    }
    // His attack is over. If it got him he has to laugh: that costs him a moment, too.
    end() {
      const hit = this.struck;
      this.scratched = false;
      this.stand(0.45);
      if (hit && this.body.REEL.Laugh) {
        this.doing = 'laugh';
        this.play('Laugh', () => this.stand(0.2));
      }
    }
    during(dt, h, to) {
      const st = this.body.state,
        a = this.attack,
        { rule } = a,
        was = this.lock;
      if (st.phase === 'notice' || (st.phase === 'wind' && st.p < 0.66)) {
        this.lock = false;
        this.turn(to - (a.bear ?? 0), 3.6, dt);
      } else if (st.phase === 'wind') this.lock = true;
      st.locked = this.lock;
      if (this.lock && !was) this.dashed = 0;
      if (
        rule.chase &&
        (st.phase === 'wind' || st.phase === 'strike') &&
        hypot(h.x - this.x, h.z - this.z) > 1.3 &&
        this.space(this.yaw) > 0.1
      ) {
        const v = rule.chase * min(1, st.p * 5) * dt;
        this.lock = false;
        this.turn(to, 2.2, dt);
        this.rx += sin(this.yaw) * v;
        this.rz += cos(this.yaw) * v;
      }
      if (rule.dash && st.phase === 'strike') {
        const left = min(rule.len - this.dashed, this.space(this.yaw)),
          v = min(rule.dash * min(1, 0.35 + st.p * 3.85), left / max(dt, 1e-4)) * dt;
        if (v > 0) {
          this.dashed += v;
          this.rx += sin(this.yaw) * v;
          this.rz += cos(this.yaw) * v;
        }
      }
    }
    // Metres of floor in that direction before the wall.
    space(yaw) {
      const R = ROOM - this.r - 0.35,
        dx = sin(yaw),
        dz = cos(yaw),
        b = this.x * dx + this.z * dz,
        c = this.x * this.x + this.z * this.z - R * R;
      return c >= 0 && b > 0 ? 0 : max(0, -b + Math.sqrt(max(0, b * b - c)));
    }
    turn(yaw, rate, dt) {
      const d = wrapAngle(yaw - this.yaw),
        t = sign(d) * min(abs(d), rate * dt);
      if (this.home) {
        const c0 = cos(this.yaw),
          n0 = sin(this.yaw),
          hx = this.home.x,
          hz = this.home.z;
        void c0;
        void n0;
        void hx;
        void hz;
      }
      this.yaw += t;
    }
    // Two never stand in each other. Who strikes keeps his way, the other one gives it.
    apart(dt) {
      for (const f of foes) {
        if (f === this || f.dead || this.dead) continue; // Between clips his place is his root: what sways on it must not push.
        const dx = (this.clip ? this.x : this.rx) - (f.clip ? f.x : f.rx),
          dz = (this.clip ? this.z : this.rz) - (f.clip ? f.z : f.rz),
          d = hypot(dx, dz) || 0.01,
          room = this.wide + f.wide,
          mine = this.attack && this.phase !== 'recover' ? 0.15 : 1;
        if (d < room) {
          const k = min(room - d, (this.doing === 'helps' ? 1.5 : 4.5) * dt) * mine;
          this.rx += (dx / d) * k;
          this.rz += (dz / d) * k;
          this.x = this.bx = this.x + (dx / d) * k;
          this.z = this.bz = this.z + (dz / d) * k;
        }
      }
    }
    // Nobody leaves the floor, whatever his clip does.
    fence() {
      const R = ROOM - this.r - 0.25,
        d = hypot(this.x, this.z);
      if (d > R) {
        const k = (d - R) / d;
        this.rx -= this.x * k;
        this.rz -= this.z * k;
        this.x = this.bx = this.x * (1 - k);
        this.z = this.bz = this.z * (1 - k);
      }
      for (const c of crates)
        if (!c.gone && hypot(c.x - this.x, c.z - this.z) < this.r * 0.9 + 0.42) smash(c, this.yaw);
    }

    // ---- what he touches
    touch(dt, h) {
      const st = this.body.state,
        live = this.attack && dt > 0 && !over,
        strikes = live && st.phase === 'strike';
      if (live)
        for (const [n, o] of this.heard) {
          where(o, W);
          if (n === 'shot') {
            this.fire(W);
            continue;
          }
          const r = n === 'slam' ? (o.r ?? 1.6) : n === 'slash' ? o.r * 0.8 : (o.r ?? 2);
          if (st.phase !== 'strike' && st.phase !== 'wind') continue;
          if (
            hypot(h.x - W.x, h.z - W.z) < r * (n === 'slam' ? 0.92 : 1) + 0.15 &&
            (n === 'slam' ? h.y < 0.42 : abs(h.y + 0.7 - W.y) < (n === 'slash' ? 1.15 : r)) &&
            s.blow(this, { push: 8, at: { x: W.x, z: W.z }, clap: false }) === 'hurt'
          )
            this.hurtHim();
          for (const c of crates) if (!c.gone && hypot(c.x - W.x, c.z - W.z) < r + 0.3) smash(c, this.yaw);
        }
      const p = live && this.attack.spill;
      if (p && this.ct >= p[0] && this.ct - dt < p[0]) {
        const c = cos(this.yaw),
          n = sin(this.yaw),
          X = this.rx + c * p[1] + n * p[2],
          Z = this.rz + c * p[2] - n * p[1];
        if (
          hypot(h.x - X, h.z - Z) < p[3] + 0.2 &&
          h.y < 0.42 &&
          s.blow(this, { push: 6, at: { x: this.x, z: this.z }, clap: false }) === 'hurt'
        )
          this.hurtHim();
        for (const q of crates) if (!q.gone && hypot(q.x - X, q.z - Z) < p[3] + 0.3) smash(q, this.yaw);
      }
      this.heard.length = 0;
      if (!strikes) {
        if (this.sweeping) this.body.skin.forget();
        this.sweeping = false;
        return;
      }
      this.sweeping = true;
      const x = this.body.skin.sweep(h, HERO.tall, HERO.wide, 2.4, dt, P);
      if (!x || h.inv > 0) return;
      const said = s.blow(this, { push: min(10, 5 + x.v * 0.3), at: { x: this.x, z: this.z } });
      if (said === 'hurt') this.hurtHim();
      this.by = x.name;
    }
    hurtHim() {
      this.struck = true;
      this.hits = (this.hits ?? 0) + 1;
    }
    fire(at) {
      const h = s.hero,
        i = this.shot++,
        m = this.body.me.mouth?.(i % 4, this.body.v) ?? at;
      launch(s, {
        kind: 'rocket',
        owner: 'foe',
        from: this,
        x: m.x,
        y: m.y,
        z: m.z,
        vx: sin(this.yaw) * 8.6,
        vy: 0,
        vz: cos(this.yaw) * 8.6,
        seek: 1.75,
        life: 4.6,
        dmg: 1,
      });
      void h;
    }

    // ---- what the hero could hit from here: the brass from the floor, the face out of a jump, whatever is not hidden behind something
    look(dt, h) {
      const t = this.spot;
      t.look -= dt;
      const { fight } = this,
        n = this.body.mounts.length;
      t.dead = this.dead;
      for (const g of this.holds) {
        g.off = !(fight.record.mounts[g.i] > 0) || !fight.jammed(g.i) || this.ghost || this.dead;
        if (!g.off) fight.where(g.i, g);
      }
      if (this.ghost && !this.dead) {
        t.which = -1;
        t.sure = true;
        t.on = this.fight.visible && h.state === 'air' && far(h, this) < 5;
      }
      if (this.dead) t.on = false;
      if (this.dead || (this.ghost && !t.on)) return;
      if (t.look <= 0 && !this.ghost) {
        t.look = 0.08;
        let best = Infinity;
        t.on = false;
        const air = h.state === 'air',
          free = [];
        for (let i = -1; i < n; i++) {
          if (i >= 0 && !(fight.record.mounts[i] > 0)) continue;
          const r = fight.where(i < 0 ? 'core' : i, seen);
          if (!r) continue;
          const ok = this.clear(h, seen, r);
          free.push([i, ok, hypot(seen.x - h.x, seen.z - h.z) + abs(seen.y - h.y - FIST_Y) * 0.8, seen.y]);
        }
        // Brass that high is only hit out of a jump, like the face: then what is nearest to the fist counts.
        const brass = free.some((f) => f[0] >= 0 && f[1]),
          high = free.some((f) => f[0] >= 0 && f[1] && f[3] > 2.3);
        for (const [i, ok, d] of free) {
          let v = d + (ok ? 0 : 30) + (i === t.which ? -0.3 : 0);
          if (i < 0) v += air ? (high ? 0 : -4) : fight.left ? 100 : 0;
          else if (air && this.lowBrass) v += 1;
          if (v < best) {
            best = v;
            t.which = i;
            t.sure = ok;
          }
        }
        if (!air) this.lowBrass = brass;
        this.brassHigh = !!free.length && free.every((f) => f[0] < 0 || f[3] > 2.3);
        if (best < Infinity) t.on = true;
      }
      if (t.on) {
        const r = fight.where(t.which < 0 ? 'core' : t.which, seen);
        t.x = seen.x;
        t.z = seen.z;
        t.y = seen.y - 0.5;
        t.r = max(0.3, min(0.6, r));
      }
    }
    clear(h, c, r) {
      const oy = h.y + FIST_Y,
        dx = c.x - h.x,
        dy = c.y - oy,
        dz = c.z - h.z,
        l = hypot(dx, dy, dz) || 1,
        x = this.body.skin.cast(h.x, oy, h.z, dx / l, dy / l, dz / l, l, seen2);
      return !x || hypot(x.x - c.x, x.y - c.y, x.z - c.z) <= r + 0.14;
    }
    // The fist met no shell, but it is inside of what can be hit there: thin things.
    brush(m, tip) {
      for (let i = -1; i < this.body.mounts.length; i++) {
        if (i >= 0 && !(this.fight.record.mounts[i] > 0)) continue;
        const r = this.fight.where(i < 0 ? 'core' : i, seen);
        if (r && hypot(seen.x - m.x, seen.y - m.y, seen.z - m.z) < r * 0.8 + tip * 0.5)
          return { x: m.x, y: m.y, z: m.z };
      }
      return null;
    }

    // ---- being hit. Returns what the original asks for: 'hit', 'clink' or null
    blow(b) {
      const { fight, body } = this,
        st = body.state,
        say = (type, o) =>
          emit(type, { foe: this, kind: this.id, x: b.point.x, y: b.point.y, z: b.point.z, yaw: b.yaw, ...o });
      if (this.dead) return null;
      if (b.dmg <= 0) return 'hit'; // the second fist of a big pair
      const given = fight.state === 'surrendered',
        heavy = b.big || b.kind !== 'fist',
        open = this.open || given;
      st.extra.from = wrapAngle(b.yaw - this.yaw);
      this.lastYaw = b.yaw;
      if (!open && !heavy && this.scratched) {
        st.flash = max(st.flash, 0.5);
        this.shove(b.yaw, 0.7);
        say('clink');
        say('shut');
        return 'clink';
      }
      // Who has given up is let be as long as the other one still fights: no fist meant for that one may break him.
      if (given && b.kind === 'fist' && foes.some((f) => f !== this && !f.dead && !f.ghost)) {
        this.left = max(this.left, 1.5);
        st.flash = 0.4;
        say('clink');
        return 'clink';
      }
      // While he still has his tools his face only counts for a fist that was meant for it: thrown out of a jump, when the ring was on the face. Nobody breaks him by accident.
      const asked = {
        point: b.point,
        dir: b.dir,
        fresh: true,
        kind: b.kind,
        press: -1,
        power: 1,
        r: b.big ? 0.3 : undefined,
      };
      if (!given && b.kind === 'fist' && this.aim >= 0 && fight.left) {
        const e = makeFight({
          joints: body.me.joints,
          mounts: body.mounts,
          core: body.core,
          record: { ...fight.record, fate: 'armed', dents: [] },
        }).hit(asked)[0].type;
        if (e === 'crack' || e === 'burst') {
          this.dent(b);
          st.flash = max(st.flash, 0.5);
          this.shove(b.yaw, 0.8);
          say('clink');
          say('plate');
          return 'clink';
        }
      }
      const list = fight.hit({
          point: b.point,
          dir: b.dir,
          fresh: true,
          kind: b.kind,
          press: b.press,
          age: s.time - (b.at ?? s.time),
          power: b.big ? 2 : 1,
          r: b.big ? 0.3 : undefined,
        }),
        is = (t) => list.find((e) => e.type === t),
        miss = is('none');
      if (given) {
        this.left = max(this.left, 2.6);
        if (this.doing === 'helps') {
          this.doing = 'sorry';
          this.sorry = body.clipOf('surrender');
          this.play(this.sorry);
        }
        if (miss && miss.why !== 'gone') {
          st.flash = 0.4;
          say('clink');
          return 'clink';
        }
      }
      if (miss && !given) {
        st.flash = max(st.flash, 0.6);
        this.dent(b, 0.2);
        this.shove(b.yaw, 0.8);
        say('clink');
        return 'clink';
      }
      if (!open && !heavy) this.scratched = true;
      st.flash = 1;
      s.freeze = max(s.freeze, heavy ? 0.09 : 0.05);
      this.shove(b.yaw, heavy ? 5 : 2);
      body.act.punch?.([sin(b.yaw - this.yaw), 0, cos(b.yaw - this.yaw)], heavy ? 1.4 : 1);
      const cracked = is('crack'),
        off = is('toolOff');
      say('hit', { power: heavy ? 3 : 1, part: is('mount') ? 'mount' : 'core' });
      this.dent(b, 0, cracked);
      if (cracked) say('crack', { share: cracked.share });
      this.taken += b.big && b.kind === 'fist' ? 2 : 1;
      if (off) {
        this.burst?.toolOff(off.tool, {
          dir: [sin(b.yaw) + cos(b.yaw) * 0.4, 0, cos(b.yaw) - sin(b.yaw) * 0.4],
          power: heavy ? 1.2 : 0.9,
        });
        say('toolOff', { tool: off.tool, left: off.left });
      }
      if (is('burst')) {
        this.breakUp(b);
        return 'hit';
      }
      if (is('surrender')) {
        this.giveUp();
        return 'hit';
      }
      if (given) {
        this.sorry = body.clipOf('surrender');
        this.play(this.sorry);
        return 'hit';
      }
      const t = is('tough');
      if (t) {
        say('tough');
        this.scratched = true;
        this.doing = 'tough';
        this.stop();
        if (t.play === 'gasp') this.play(body.REEL.Gasp ? 'Gasp' : 'Punched', () => this.goBack());
        else {
          this.play(body.clipOf('disarmed'));
          this.cutAt = t.until - 1 / 60;
        }
        this.toughFor = max(0.5, t.until);
        timers.push({
          time: t.play === 'gasp' ? 0.9 : t.until,
          run: () => {
            if (this.doing === 'tough') this.goBack();
          },
        });
        return 'hit';
      }
      // Nobody can keep him busy for ever: after three he hops back.
      if (this.phase === 'stun' && this.taken < this.patience) return 'hit';
      if (this.taken >= this.patience || heavy) {
        this.doing = 'ouch';
        this.play('Punched', () => this.goBack());
      } else if (this.doing !== 'attack' || this.phase === 'recover') {
        if (!this.clip || this.phase === 'ouch') {
          this.doing = 'ouch';
          this.play('Punched', () => this.stand(0.5));
        }
      }
      return 'hit';
    }
    // Something thrown at him. It finds its way to what he is looking at anyway.
    thrown(b) {
      const c = this.spot,
        d = hypot(c.x - b.x, c.y + 0.5 - b.y, c.z - b.z) || 1;
      return this.blow({
        point: { x: c.x, y: c.y + 0.5, z: c.z },
        dir: { x: (c.x - b.x) / d, y: (c.y + 0.5 - b.y) / d, z: (c.z - b.z) / d },
        kind: b.kind === 'boom' ? 'rocket' : 'ricochet',
        press: ++press,
        yaw: b.yaw,
        power: 2,
        big: true,
      });
    }
    dent(b, r, deep) {
      const x = b.shell && hit3.mesh;
      if (!x || !this.body.me.damage || x.userData.toy === undefined) return;
      const at = { x: hit3.lx, y: hit3.ly, z: hit3.lz };
      if (r) this.fight.dent(this.body.me.damage, x.userData.toy, at, { r, dent: 1, scrape: 0.8, chip: 0.8 });
      else this.fight.scar(this.body.me.damage, x.userData.toy, at, deep);
    }
    shove(yaw, v) {
      v /= max(0.8, this.r);
      this.vx += sin(yaw) * v;
      this.vz += cos(yaw) * v;
    }
    goBack() {
      this.stop();
      this.taken = 0;
      this.scratched = true;
      this.doing = 'back';
      this.left = 0.55;
      emit('back', { foe: this, x: this.x, y: 0, z: this.z });
    }
    // Caught between two palms.
    stun() {
      if (this.ghost || this.dead) return;
      this.jam();
      this.taken = 0;
      this.doing = 'stun';
      this.stop();
      this.vx = this.vz = 0;
      this.play('Dizzy', () => this.stand(0.4));
      emit('stun', { foe: this, kind: this.id, x: this.x, y: this.h, z: this.z });
    }
    // The first clap only stops him. From the second on the nearest tool sits loose as well.
    jam() {
      if (++this.claps < 2) return;
      let i = -1,
        best = Infinity;
      const h = s.hero;
      this.fight.record.mounts.forEach((hp, k) => {
        if (hp > 0 && this.fight.where(k, seen)) {
          const d = hypot(seen.x - h.x, seen.y - h.y - FIST_Y, seen.z - h.z);
          if (d < best) {
            best = d;
            i = k;
          }
        }
      });
      if (i < 0) return;
      this.fight.where(i, seen);
      this.fight.hit({ kind: 'clap', point: { x: seen.x, y: seen.y, z: seen.z } });
      if (this.fight.jammed(i)) emit('loose', { foe: this, mount: i, x: seen.x, y: seen.y, z: seen.z });
    }
    lay() {
      s.buffer.hand = 0;
      s.hero.charged = 0;
      sendHome(s);
    }
    giveUp() {
      this.ghost = true;
      this.spot.on = false;
      this.lay();
      this.stop();
      this.doing = 'sorry';
      this.sorry = this.body.clipOf('surrender');
      this.left = 2.6;
      this.play(this.sorry);
      emit('surrender', { foe: this, x: this.x, y: this.h, z: this.z });
      done();
    }
    help() {
      this.doing = 'helps';
      /* what he lost is his again, for something better */ this.burst?.reset();
      this.body.skin.forget();
      const go = () => this.doing === 'helps' && this.play(this.body.clipOf('helps'), go);
      emit('helps', { foe: this, x: this.x, y: this.h, z: this.z });
      go();
    }
    breakUp(b) {
      this.lay();
      this.dead = this.ghost = true;
      this.spot.on = false;
      this.doing = 'gone';
      const live = this.body.me.live;
      for (const k in live) {
        if (typeof live[k] === 'number') live[k] = 0;
        else live[k]?.fill?.(0);
      }
      this.body.state.flash = 0;
      this.burst?.burst({ dir: [sin(b.yaw), 0, cos(b.yaw)], power: 1, stay: Infinity });
      emit('ko', { foe: this, kind: this.id, x: this.x, y: 0, z: this.z, h: this.h, yaw: b.yaw, power: 2 });
      done();
    }

    // Where he or his blow will be in the next moments, for the camera. [[x, z]]
    goes() {
      const a = this.attack,
        st = this.body.state,
        l = [];
      if (!a || this.dead || !BUSY.has(st.phase)) return l;
      const c = cos(this.yaw),
        n = sin(this.yaw);
      if (a.rule.dash) {
        const v =
          max(0, min(a.rule.len - (this.dashed ?? 0), this.space(this.yaw))) *
          (st.phase === 'notice' ? 0.4 : st.phase === 'wind' ? 0.5 + 0.5 * st.p : 1);
        l.push([this.x + n * v, this.z + c * v]);
        return l;
      }
      for (const [t, x, z] of a.marks) if (t > this.ct) l.push([this.rx + c * x + n * z, this.rz + c * z - n * x]);
      return l;
    }
    // Where the next blow lands, on the floor. `m` = marks of bullies-v2/marks.js
    marks(m) {
      const a = this.attack,
        st = this.body.state;
      if (!a || this.dead || (st.phase !== 'wind' && st.phase !== 'strike')) return;
      const c = cos(this.yaw),
        n = sin(this.yaw),
        at = (x, z) => [this.rx + c * x + n * z, this.rz + c * z - n * x];
      if (a.rule.dash) {
        if (st.phase === 'wind')
          m.lane(this.x, 0, this.z, this.yaw, min(a.rule.len, this.space(this.yaw)), 1.9, {
            p: st.p,
            locked: this.lock,
          });
        return;
      }
      let k = 0;
      for (const [t, x, z, r] of a.marks) {
        const left = t - this.ct;
        if (left < 0 || left > 1.5 || k >= 3) continue;
        k++;
        const [X, Z] = at(x, z);
        m.disc(X, 0, Z, r, { p: 1 - left / 1.5, locked: this.lock || left < 0.5 });
      }
      if (!a.marks.length && a.line && st.phase === 'wind')
        m.lane(this.x, 0, this.z, this.yaw + (a.bear ?? 0), a.far, 1.1, { p: st.p, locked: this.lock });
    }
  }
  const far = (a, b) => hypot(a.x - b.x, a.z - b.z);
  function where(o, out) {
    let x = o?.at?.[0] ?? o?.x ?? 0,
      y = o?.at?.[1] ?? o?.y ?? 0,
      z = o?.at?.[2] ?? o?.z ?? 0;
    if (o?.on) {
      o.on.updateWorldMatrix(true, false);
      const e = o.on.matrixWorld.elements;
      [x, y, z] = [
        e[0] * x + e[4] * y + e[8] * z + e[12],
        e[1] * x + e[5] * y + e[9] * z + e[13],
        e[2] * x + e[6] * y + e[10] * z + e[14],
      ];
    }
    out.x = x;
    out.y = y;
    out.z = z;
    return out;
  }
  function done() {
    if (foes.every((f) => f.dead || f.ghost)) {
      over = { how: foes.every((f) => f.dead) ? 'burst' : foes.some((f) => f.dead) ? 'both' : 'friend', time: clock };
      emit('over', over);
    }
  }

  // ---- beginning
  function enter(list) {
    for (const b of bodies) {
      b.burst?.reset();
      b.me.damage?.clear?.();
      b.me.root.visible = false;
    }
    bodies = list;
    foes.length = crates.length = timers.length = 0;
    solids.length = 1;
    over = null;
    falls = 0;
    clock = 0;
    moves.reset();
    Object.assign(s, { shots: [], waves: [], status: 'live', freeze: 0, boss: eye });
    last = 0;
    list.forEach((b, i) => {
      b.burst?.reset();
      b.me.damage?.clear?.();
      b.me.root.visible = true;
      const x = list.length > 1 ? (i ? 3.4 : -3.4) : 0;
      const f = new Fighter(b, x, -3.6 - (list.length > 1 ? 0.6 : 0), 0);
      f.rest = 0.9 + i * 1.4;
      f.turns = i;
      f.waiting = !!b.waiting;
      foes.push(f);
    });
    for (const [x, z, yaw] of CRATES) {
      const c = { x, z, yaw, top: 0.92, gone: false };
      const a = cos(yaw),
        b = sin(yaw),
        h = 0.46;
      c.solid = new Solid({
        id: 'crate',
        skin: 'crate',
        x,
        z,
        top: 0.92,
        depth: 1.5,
        poly: rect(h * 2, h * 2, 0.06).map(([u, v]) => [u * a + v * b, v * a - u * b]),
      });
      c.hold = {
        kind: 'crate',
        x,
        y: 0.5,
        z,
        range: 1.75,
        cone: 0.8,
        off: false,
        take(stage) {
          c.gone = true;
          c.solid.on = false;
          c.hold.off = true;
          pickUp(stage, { kind: 'cube', wide: 0.46, foe: {}, yaw }, { x, y: 0.46, z });
          emit('lift', { x, y: 0.5, z });
        },
      };
      solids.push(c.solid);
      crates.push(c);
    }
    frame(0);
    moves.camera.find(s.hero);
  }
  function frame(dt) {
    let x = 0,
      z = 0,
      n = 0;
    for (const f of foes) {
      f.frame(dt);
      if (f.cutAt && f.doing === 'tough' && f.clip && f.ct >= f.cutAt) {
        f.cutAt = 0;
        f.goBack();
      }
      if (!f.dead) {
        x += f.x;
        z += f.z;
        n++;
      }
    }
    if (n) {
      eye.x = x / n;
      eye.z = z / n;
    }
    eye.dead = !n;
    eye.awake = n > 0;
  }
  const A = {
    lens: null,
    foes,
    crates,
    on,
    emit,
    enter,
    ROOM,
    me: moves.me,
    stage: s,
    camera: moves.camera,
    press: moves.press,
    release: moves.release,
    get shots() {
      return s.shots;
    },
    get waves() {
      return s.waves;
    },
    get over() {
      return over;
    },
    get falls() {
      return falls;
    },
    get time() {
      return clock;
    },
    tick(dt, want) {
      const d = min(dt, 11 / 120);
      if (!over) clock += d;
      moves.tick(d, want);
      const t = s.time - last;
      last = s.time;
      frame(min(0.1, t));
      return moves.me;
    },
  };
  return A;
}
