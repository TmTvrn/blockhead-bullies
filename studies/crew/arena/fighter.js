// One of the crew in the fight: when he strikes, what he hits, what a fist does to him, and what he says to the camera and the marks on the floor. How he moves: mover.js. The rules: sim.js.
import { wrapAngle } from '../../../game/src/core/math.js';
import { launch } from '../../../game/src/game/systems/missiles.js';
import { sendHome } from '../../../game/src/game/hero/mitts.js';
import { hush } from '../../bullies-v2/fx/fx.js';
import { makeFight } from '../kit/fight.js';
import { Mover } from './mover.js';
import { HERO, RULES, blows } from './rules.js';
const { sin, cos, atan2, hypot, min, max, abs, PI } = Math,
  OPEN = new Set(['recover', 'stun', 'laugh', 'gasp', 'panic', 'fume']),
  BUSY = new Set(['wind', 'strike', 'notice']),
  PATIENCE = 3,
  HIGH = 2.3, // metres: brass above that is only hit out of a jump
  ASIDE = { from: 4.6, near: 3.9, bear: 0, seconds: 0 }; // where he stands while the other one is on turn
export const FIST_Y = 0.86; // how high the hero's fists fly
const seen = {}, // read anew each time, so that no picture makes garbage
  behind = {},
  spot = {},
  touched = {};
const apart = (a, b) => hypot(a.x - b.x, a.z - b.z);
// Where an effect happens in the world: `at` or x, y, z, in the space of the joint `on` if it names one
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

export class Fighter extends Mover {
  constructor(world, body, x, z, yaw) {
    super(world, body, x, z, yaw);
    const { facts } = body;
    Object.assign(this, {
      id: body.id,
      kind: 'bully',
      bully: true,
      awake: true,
      big: true,
      reach: max(facts.r, facts.reach ?? 0) + 0.6,
      burst: body.burst,
      dead: false,
      ghost: false, // he has given up
      waiting: false,
      doing: 'stand', // attack, laugh, back, ouch, stun, tough, sorry, helps, gone
      rest: 0.9, // seconds until he may strike again
      left: 0, // seconds this goes on
      turns: 0,
      attack: null,
      rule: null,
      shot: 0,
      dashed: 0,
      struck: false, // this attack got the hero
      sweeping: false,
      taken: 0, // blows since he last stood
      scratched: false, // the one blow that counts while he is shut is used up
      claps: 0,
      aim: 0,
      tug: 0,
      cutAt: 0,
      owed: false, // the other one has struck, now it is his turn
      owes: 0,
      after: 0,
      teased: false,
      shy: 0,
      eager: 0,
    });
    this.spot = {
      kind: 'bully',
      bully: true,
      phase: '',
      hp: 1,
      x,
      y: 0,
      z,
      h: 1,
      r: 0.4,
      aimY: 0.5,
      on: false,
      which: -1, // a mount, or -1 for the face
      look: 0,
      dead: false,
      ghost: false,
      hit: (_, b) => this.thrown(b),
    };
    const count = world.bodies.length;
    this.fight = makeFight({
      id: body.id,
      joints: body.me.joints,
      mounts: body.mounts.map((m, _, l) => ({ ...m, hits: blows(m, l.length, count) })),
      core: body.core,
      falls: body.falls,
      hits: { core: (RULES[body.id]?.core ?? 5) - (count > 1) },
      cover: 1.3,
    });
    this.holds = body.mounts.map((_, i) => this.holdOf(i));
    body.listen = (n, o) => {
      if (n === 'slam' || n === 'blast' || (n === 'slash' && o.r > 0.9)) this.heard.push([n, o]);
      else if (this.rule?.shots === n) this.heard.push(['shot', o]);
    };
    Object.assign(body.state, {
      time: 3,
      phase: 'idle',
      p: 0,
      move: 0,
      flash: 0,
      mode: '',
      enraged: false,
      locked: false,
      reduce: world.calm,
      extra: { calm: false },
    });
    body.player.stop();
    body.skin.forget();
    this.pose(0);
    this.home = this.offset();
    this.pose(0);
  }
  // A loose tool the hero can take hold of and pull off
  holdOf(i) {
    const { world } = this,
      hold = {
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
          const { yaw } = world.s.hero;
          this.tug = 0;
          this.blow({
            point: { x: hold.x, y: hold.y, z: hold.z },
            dir: { x: -sin(yaw), y: 0, z: -cos(yaw) },
            kind: 'pull',
            press: world.nextPress(),
            yaw: yaw + PI,
          });
        },
      };
    return hold;
  }
  // Asked by the original game of everybody one can jump on
  top() {
    return this.y + this.h;
  }
  stomp() {
    return { height: 1.15, power: 0 };
  }
  get open() {
    return this.doing !== 'tough' && OPEN.has(this.phase);
  }
  // Who attacks for longer than ten seconds leaves fewer openings: one blow more in each.
  get patience() {
    return PATIENCE + (this.next().seconds > 10);
  }
  get phase() {
    return this.body.state.phase;
  }
  // Of two each strikes in turn. Who has just struck waits until the other one has begun, or cannot.
  get free() {
    return !this.dead && !this.ghost && this.fight.mayAttack && (this.doing === 'stand' || this.doing === 'laugh');
  }
  get second() {
    const { foes } = this.world;
    return (
      foes.length > 1 &&
      this.doing === 'stand' &&
      foes.some((f) => f !== this && !f.dead && !f.ghost && (f.attack || f.owed))
    );
  }

  // ---- what he does
  stop() {
    if (this.attack) this.turns++;
    this.rule = null;
    this.attack = null;
    super.stop();
  }
  stand(rest) {
    this.stop();
    this.doing = 'stand';
    this.rest = rest;
    this.taken = 0;
  }
  frame(dt) {
    if (this.waiting) return;
    this.after = max(0, this.after - dt);
    this.owes = this.owed && !this.dead && !this.ghost ? this.owes + dt : 0;
    if (this.owes > 5) this.owed = false;
    this.fight.tick(dt);
    this.burst?.tick(dt);
    if (this.dead) return;
    this.follow();
    const h = this.world.s.hero,
      far = this.clip ? hypot(h.x - this.x, h.z - this.z) : hypot(h.x - this.rx, h.z - this.rz),
      to = atan2(h.x - this.x, h.z - this.z);
    this.drift(dt);
    if (this.clip) this.tickClip(dt, h, to);
    let walks = false;
    if (this.doing === 'stand') {
      const second = this.second && !this.owed;
      this.rest -= dt;
      if (second && this.mocks(far)) {
        this.pose(dt);
        this.fence();
        this.look(dt, h);
        return;
      }
      walks = this.approach(dt, to, far, second);
    } else if (this.doing === 'back') {
      walks = true;
      this.hopBack(dt, to, far);
    } else if (this.doing === 'sorry' && !this.clip) this.beSorry(dt);
    if (this.doing === 'sorry') this.turn(to, 3.2, dt);
    const { state } = this.body;
    if (!this.clip && this.doing !== 'sorry') state.move += ((walks ? 1 : 0) - state.move) * min(1, dt * 9);
    this.pose(dt);
    this.apart(dt);
    this.fence();
    this.touch(dt, h);
    this.look(dt, h);
    if (this.cutAt && this.doing === 'tough' && this.clip && this.ct >= this.cutAt) {
      this.cutAt = 0;
      this.goBack();
    }
  }
  tickClip(dt, h, to) {
    this.ct += dt;
    const said = this.body.player.tick(dt);
    if (this.attack) this.during(dt, h, to);
    if (said !== 'done' && said !== 'back' && !(said === 'boom' && this.attack)) return;
    const { then } = this;
    this.then = null;
    this.clip = null;
    if (said === 'boom' && !this.world.over && apart(h, this) < (this.rule.boom ?? 2.3) && h.y < 1.7)
      this.hurt(9, this);
    then?.();
  }
  // The one who is not on turn stands aside and makes fun of the hero now and then.
  mocks(far) {
    if (this.rest >= -0.6 || far >= 6 || this.teased || !this.body.REEL.Laugh) return false;
    this.teased = true;
    this.doing = 'laugh';
    this.play('Laugh', () => this.stand(0.3));
    return true;
  }
  // Walks to where his next attack begins, and begins it. Returns whether he walks.
  approach(dt, to, far, second) {
    const a = second ? ASIDE : this.next(),
      aim = to - (a.bear ?? 0),
      off = abs(wrapAngle(aim - this.yaw));
    let walks = false;
    if (!second) this.teased = false;
    this.turn(aim, 3.4, dt);
    if (far > a.from + (a.hi ? min(0.35, (a.hi - a.from) * 0.4) : 0.35) && !this.world.over) {
      const hurry = second ? 1 : 1 + min(0.8, max(0, -0.6 - this.rest) * 0.3);
      walks = true;
      this.step(to, max(1.5, this.pace) * hurry * dt * (off > 1.2 ? 0.2 : 1));
    } else if (far < a.near && this.rest < 0.8 && this.space(to + PI) > 0.8) {
      walks = true;
      this.step(to, -(this.pace * 0.7 * dt));
      this.shy += dt;
    }
    const ready = !second && this.rest <= 0 && this.may();
    // Whoever is close but keeps just out of his reach does not hold him off for ever: he tries it from farther and farther away.
    this.eager = ready && far < a.from + 2.2 ? this.eager + dt : max(0, this.eager - dt);
    const reach = (a.hi ? max(a.from + 0.15, a.hi - 0.1) : a.from + 0.45) + min(1.5, max(0, this.eager - 2) * 0.8);
    if (ready && off < 0.5 && far < reach && (far >= a.near || this.shy > 1.2)) this.begin(a);
    return walks;
  }
  hopBack(dt, to, far) {
    this.left -= dt;
    this.turn(to, 5, dt);
    if (this.space(to + PI) > 0.4 && far < 4.5) {
      this.rx -= sin(to) * 3 * dt;
      this.rz -= cos(to) * 3 * dt;
    }
    if (this.left <= 0) this.stand(0.35);
  }
  // He has given up and holds the last pose of it for a while.
  beSorry(dt) {
    const last = this.body.REEL[this.sorry]?.at(-1);
    if (last)
      Object.assign(this.body.state, {
        phase: last[0],
        p: 1,
        move: 0,
        mode: '',
        extra: { calm: false, from: 0.6, ...last[2]?.extra },
      });
    this.left -= dt;
    if (this.left <= 0) this.help();
  }

  // ---- his attacks
  next() {
    const l = this.body.attacks;
    return l[this.turns % l.length];
  }
  may() {
    const { s, over, foes } = this.world,
      h = s.hero;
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
  begin(a) {
    this.owed = false;
    for (const f of this.world.foes)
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
    this.world.emit('begin', { foe: this, clip: a.name, x: this.x, y: this.h, z: this.z });
  }
  // His attack is over. If it got the hero he has to laugh: that costs him a moment, too.
  end() {
    const { struck } = this;
    this.scratched = false;
    this.stand(0.45);
    if (struck && this.body.REEL.Laugh) {
      this.doing = 'laugh';
      this.play('Laugh', () => this.stand(0.2));
    }
  }
  // Aims until two thirds of the wind-up, then the aim is locked. Some run after the hero meanwhile, some dash forward.
  during(dt, h, to) {
    const { state } = this.body,
      { rule } = this,
      { phase, p } = state,
      was = this.lock;
    if (phase === 'notice' || (phase === 'wind' && p < 0.66)) {
      this.lock = false;
      this.turn(to - (this.attack.bear ?? 0), 3.6, dt);
    } else if (phase === 'wind') this.lock = true;
    state.locked = this.lock;
    if (this.lock && !was) this.dashed = 0;
    if (rule.chase && (phase === 'wind' || phase === 'strike') && apart(h, this) > 1.3 && this.space(this.yaw) > 0.1) {
      this.lock = false;
      this.turn(to, 2.2, dt);
      this.step(this.yaw, rule.chase * min(1, p * 5) * dt);
    }
    if (rule.dash && phase === 'strike') {
      const left = min(rule.len - this.dashed, this.space(this.yaw)),
        v = min(rule.dash * min(1, 0.35 + p * 3.85), left / max(dt, 1e-4)) * dt;
      if (v > 0) {
        this.dashed += v;
        this.step(this.yaw, v);
      }
    }
  }

  // ---- what he touches
  // A blow that no clap stops. `from`: the hero flies away from there
  hurt(push, from) {
    if (this.world.s.blow(this, { push, at: { x: from.x, z: from.z }, clap: false }) === 'hurt') this.struck = true;
  }
  smashNear(x, z, r) {
    const { crates, smash } = this.world;
    for (const c of crates) if (!c.gone && hypot(c.x - x, c.z - z) < r + 0.3) smash(c, this.yaw);
  }
  touch(dt, h) {
    const live = this.attack && dt > 0 && !this.world.over;
    if (live) {
      for (const [name, o] of this.heard) this.land(name, o, h);
      this.spill(dt, h);
    }
    this.heard.length = 0;
    this.sweep(dt, h, live && this.phase === 'strike');
  }
  // An effect of his that hurts: a slam reaches only who stands on the floor.
  land(name, o, h) {
    where(o, spot);
    if (name === 'shot') {
      this.fire(spot);
      return;
    }
    if (this.phase !== 'strike' && this.phase !== 'wind') return;
    const r = name === 'slam' ? (o.r ?? 1.6) : name === 'slash' ? o.r * 0.8 : (o.r ?? 2),
      near = apart(h, spot) < r * (name === 'slam' ? 0.92 : 1) + 0.15,
      level = name === 'slam' ? h.y < 0.42 : abs(h.y + 0.7 - spot.y) < (name === 'slash' ? 1.15 : r);
    if (near && level) this.hurt(8, spot);
    this.smashNear(spot.x, spot.z, r);
  }
  // Slime or steam on the floor, once in his clip
  spill(dt, h) {
    if (!this.attack.spill) return;
    const [t, x, z, r] = this.attack.spill;
    if (this.ct < t || this.ct - dt >= t) return;
    const [X, Z] = this.onFloor(x, z);
    if (hypot(h.x - X, h.z - Z) < r + 0.2 && h.y < 0.42) this.hurt(6, this);
    this.smashNear(X, Z, r);
  }
  // His own shells while he strikes. This one a clap can stop.
  sweep(dt, h, strikes) {
    if (!strikes) {
      if (this.sweeping) this.body.skin.forget();
      this.sweeping = false;
      return;
    }
    this.sweeping = true;
    const hit = this.body.skin.sweep(h, HERO.tall, HERO.wide, 2.4, dt, touched);
    if (!hit || h.inv > 0) return;
    const said = this.world.s.blow(this, { push: min(10, 5 + hit.v * 0.3), at: { x: this.x, z: this.z } });
    if (said === 'hurt') this.struck = true;
  }
  fire(at) {
    const i = this.shot++,
      m = this.body.me.mouth?.(i % 4, this.body.v) ?? at;
    launch(this.world.s, {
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
  }

  // ---- what the hero could hit from here: the brass from the floor, the face out of a jump, whatever is not hidden behind something
  look(dt, h) {
    const t = this.spot,
      { fight, ghost, dead } = this;
    t.look -= dt;
    t.dead = dead;
    for (const g of this.holds) {
      g.off = !(fight.record.mounts[g.i] > 0) || !fight.jammed(g.i) || ghost || dead;
      if (!g.off) fight.where(g.i, g);
    }
    if (ghost) {
      t.which = -1;
      t.sure = true;
      t.on = !dead && fight.visible && h.state === 'air' && apart(h, this) < 5;
    } else if (t.look <= 0) {
      t.look = 0.08;
      this.choose(h);
    }
    if (!t.on) return;
    const r = fight.where(t.which < 0 ? 'core' : t.which, seen);
    t.x = seen.x;
    t.z = seen.z;
    t.y = seen.y - 0.5;
    t.r = max(0.3, min(0.6, r));
  }
  // What the hero's ring lies on, into `spot`
  choose(h) {
    const t = this.spot,
      { fight } = this,
      air = h.state === 'air',
      parts = [];
    for (let i = -1; i < this.body.mounts.length; i++) {
      if (i >= 0 && !(fight.record.mounts[i] > 0)) continue;
      const r = fight.where(i < 0 ? 'core' : i, seen);
      if (!r) continue;
      const clear = this.clear(h, seen, r);
      parts.push({ i, clear, y: seen.y, far: apart(seen, h) + abs(seen.y - h.y - FIST_Y) * 0.8 });
    }
    // Brass that high is only hit out of a jump, like the face: then what is nearest to the fist counts.
    const brass = parts.filter((p) => p.i >= 0 && p.clear),
      high = brass.some((p) => p.y > HIGH);
    let best = Infinity;
    for (const { i, clear, far } of parts) {
      let v = far + (clear ? 0 : 30) + (i === t.which ? -0.3 : 0);
      if (i < 0) v += air ? (high ? 0 : -4) : fight.left ? 100 : 0;
      else if (air && this.lowBrass) v += 1;
      if (v < best) {
        best = v;
        t.which = i;
        t.sure = clear;
      }
    }
    if (!air) this.lowBrass = brass.length > 0;
    this.brassHigh = !!parts.length && parts.every((p) => p.i < 0 || p.y > HIGH);
    t.on = best < Infinity;
  }
  // Nothing of his own is between the hero's fists and this ball.
  clear(h, c, r) {
    const oy = h.y + FIST_Y,
      dx = c.x - h.x,
      dy = c.y - oy,
      dz = c.z - h.z,
      l = hypot(dx, dy, dz) || 1,
      hit = this.body.skin.cast(h.x, oy, h.z, dx / l, dy / l, dz / l, l, behind);
    return !hit || hypot(hit.x - c.x, hit.y - c.y, hit.z - c.z) <= r + 0.14;
  }
  // The fist met no shell, but it is inside of what can be hit there: thin things.
  brush(m, tip) {
    for (let i = -1; i < this.body.mounts.length; i++) {
      if (i >= 0 && !(this.fight.record.mounts[i] > 0)) continue;
      const r = this.fight.where(i < 0 ? 'core' : i, seen);
      if (r && hypot(seen.x - m.x, seen.y - m.y, seen.z - m.z) < r * 0.8 + tip * 0.5) return { x: m.x, y: m.y, z: m.z };
    }
    return null;
  }

  // ---- being hit
  // b: { point, dir, kind, big, dmg, press, at, yaw, shell }, `shell` = what skin.cast found. Returns what the original asks for: 'hit', 'clink' or null
  blow(b) {
    if (this.dead) return null;
    if (b.dmg <= 0) return 'hit'; // the second fist of a big pair
    const { fight, body } = this,
      { state } = body,
      given = fight.state === 'surrendered',
      heavy = b.big || b.kind !== 'fist',
      open = this.open || given;
    state.extra.from = wrapAngle(b.yaw - this.yaw);
    if (!open && !heavy && this.scratched) {
      this.ring(b, 0.5, 0.7);
      this.tell('shut', b);
      return 'clink';
    }
    // Who has given up is let be as long as the other one still fights: no fist meant for that one may break him.
    if (given && b.kind === 'fist' && this.world.foes.some((f) => f !== this && !f.dead && !f.ghost)) {
      this.left = max(this.left, 1.5);
      return this.shrug(b);
    }
    if (!given && this.isAccident(b)) {
      this.dent(b);
      this.ring(b, 0.5, 0.8);
      this.tell('plate', b);
      return 'clink';
    }
    const list = fight.hit(this.asBlow(b)),
      is = (type) => list.find((e) => e.type === type),
      miss = is('none');
    if (given) {
      this.left = max(this.left, 2.6);
      if (this.doing === 'helps') {
        this.doing = 'sorry';
        this.playSorry();
      }
      if (miss && miss.why !== 'gone') return this.shrug(b);
    } else if (miss) {
      this.dent(b, 0.2);
      return this.ring(b, 0.6, 0.8);
    }
    if (!open && !heavy) this.scratched = true;
    this.feel(b, heavy, is);
    if (is('burst')) this.breakUp(b);
    else if (is('surrender')) this.giveUp();
    else if (given) this.playSorry();
    else if (is('tough')) this.toughen(b, is('tough'));
    else this.flinch(heavy);
    return 'hit';
  }
  tell(type, { point: { x, y, z }, yaw }, o) {
    this.world.emit(type, { foe: this, kind: this.id, x, y, z, yaw, ...o });
  }
  // The fist only rings on him.
  ring(b, flash, push) {
    const { state } = this.body;
    state.flash = max(state.flash, flash);
    this.shove(b.yaw, push);
    this.tell('clink', b);
    return 'clink';
  }
  shrug(b) {
    this.body.state.flash = 0.4;
    this.tell('clink', b);
    return 'clink';
  }
  // As kit/fight.js wants it
  asBlow(b) {
    const { time } = this.world.s;
    return {
      point: b.point,
      dir: b.dir,
      fresh: true,
      kind: b.kind,
      press: b.press,
      age: time - (b.at ?? time),
      power: b.big ? 2 : 1,
      r: b.big ? 0.3 : undefined,
    };
  }
  // While he still has his tools his face only counts for a fist that was meant for it: thrown out of a jump, when the ring was on the face. Nobody breaks him by accident.
  isAccident(b) {
    const { fight, body } = this;
    if (b.kind !== 'fist' || !(this.aim >= 0) || !fight.left) return false;
    const trial = makeFight({
        joints: body.me.joints,
        mounts: body.mounts,
        core: body.core,
        record: { ...fight.record, fate: 'armed', dents: [] },
      }),
      { type } = trial.hit({ ...this.asBlow(b), press: -1, age: 0, power: 1 })[0];
    return type === 'crack' || type === 'burst';
  }
  // A blow that counts: how it looks and sounds, and what falls off him
  feel(b, heavy, is) {
    const { s } = this.world,
      { state, act } = this.body,
      cracked = is('crack'),
      off = is('toolOff');
    state.flash = 1;
    s.freeze = max(s.freeze, heavy ? 0.09 : 0.05);
    this.shove(b.yaw, heavy ? 5 : 2);
    act.punch?.([sin(b.yaw - this.yaw), 0, cos(b.yaw - this.yaw)], heavy ? 1.4 : 1);
    this.tell('hit', b, { power: heavy ? 3 : 1, part: is('mount') ? 'mount' : 'core' });
    this.dent(b, 0, cracked);
    if (cracked) this.tell('crack', b, { share: cracked.share });
    this.taken += b.big && b.kind === 'fist' ? 2 : 1;
    if (!off) return;
    this.burst?.toolOff(off.tool, {
      dir: [sin(b.yaw) + cos(b.yaw) * 0.4, 0, cos(b.yaw) - sin(b.yaw) * 0.4],
      power: heavy ? 1.2 : 0.9,
    });
    this.tell('toolOff', b, { tool: off.tool, left: off.left });
  }
  // He has lost one tool and has more. He plays only the part of it before the next one would fall.
  toughen(b, { play, until }) {
    const gasps = play === 'gasp';
    this.tell('tough', b);
    this.scratched = true;
    this.doing = 'tough';
    this.stop();
    if (gasps) this.play(this.body.REEL.Gasp ? 'Gasp' : 'Punched', () => this.goBack());
    else {
      this.play(this.body.clipOf('disarmed'));
      this.cutAt = until - 1 / 60;
    }
    this.world.timers.push({
      time: gasps ? 0.9 : until,
      run: () => {
        if (this.doing === 'tough') this.goBack();
      },
    });
  }
  // Nobody can keep him busy for ever: after three he hops back.
  flinch(heavy) {
    const enough = this.taken >= this.patience;
    if (this.phase === 'stun' && !enough) return;
    if (enough || heavy) {
      this.doing = 'ouch';
      this.play('Punched', () => this.goBack());
    } else if ((this.doing !== 'attack' || this.phase === 'recover') && (!this.clip || this.phase === 'ouch')) {
      this.doing = 'ouch';
      this.play('Punched', () => this.stand(0.5));
    }
  }
  // Something thrown at him. It finds its way to what he is looking at anyway.
  thrown(b) {
    const c = this.spot,
      y = c.y + 0.5,
      d = hypot(c.x - b.x, y - b.y, c.z - b.z) || 1;
    return this.blow({
      point: { x: c.x, y, z: c.z },
      dir: { x: (c.x - b.x) / d, y: (y - b.y) / d, z: (c.z - b.z) / d },
      kind: b.kind === 'boom' ? 'rocket' : 'ricochet',
      press: this.world.nextPress(),
      yaw: b.yaw,
      big: true,
    });
  }
  // A small one of size `r`, or what kit/fight.js leaves for this blow
  dent({ shell }, r, cracked) {
    const { damage } = this.body.me,
      toy = shell?.mesh?.userData.toy;
    if (!damage || toy === undefined) return;
    const at = { x: shell.lx, y: shell.ly, z: shell.lz };
    if (r) this.fight.dent(damage, toy, at, { r, dent: 1, scrape: 0.8, chip: 0.8 });
    else this.fight.scar(damage, toy, at, cracked);
  }
  goBack() {
    this.stop();
    this.taken = 0;
    this.scratched = true;
    this.doing = 'back';
    this.left = 0.55;
    this.world.emit('back', { foe: this, x: this.x, y: 0, z: this.z });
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
    this.world.emit('stun', { foe: this, kind: this.id, x: this.x, y: this.h, z: this.z });
  }
  // The first clap only stops him. From the second on the nearest tool sits loose as well.
  jam() {
    if (++this.claps < 2) return;
    const { fight } = this,
      h = this.world.s.hero;
    let nearest = -1,
      best = Infinity;
    fight.record.mounts.forEach((hp, i) => {
      if (!(hp > 0) || !fight.where(i, seen)) return;
      const d = hypot(seen.x - h.x, seen.y - h.y - FIST_Y, seen.z - h.z);
      if (d < best) {
        best = d;
        nearest = i;
      }
    });
    if (nearest < 0) return;
    fight.where(nearest, seen);
    const { x, y, z } = seen;
    fight.hit({ kind: 'clap', point: { x, y, z } });
    if (fight.jammed(nearest)) this.world.emit('loose', { foe: this, mount: nearest, x, y, z });
  }

  // ---- how it ends
  // The hero's hands come home: no blow of his is left in the air.
  callHands() {
    const { s } = this.world;
    s.buffer.hand = 0;
    s.hero.charged = 0;
    sendHome(s);
  }
  playSorry() {
    this.sorry = this.body.clipOf('surrender');
    this.play(this.sorry);
  }
  giveUp() {
    this.ghost = true;
    this.spot.on = false;
    this.callHands();
    this.stop();
    this.doing = 'sorry';
    this.left = 2.6;
    this.playSorry();
    this.world.emit('surrender', { foe: this, x: this.x, y: this.h, z: this.z });
    this.world.done();
  }
  help() {
    this.doing = 'helps';
    this.burst?.reset(); // what he lost is his again, for something better
    this.body.skin.forget();
    const go = () => this.doing === 'helps' && this.play(this.body.clipOf('helps'), go);
    this.world.emit('helps', { foe: this, x: this.x, y: this.h, z: this.z });
    go();
  }
  breakUp({ yaw }) {
    this.callHands();
    this.dead = this.ghost = true;
    this.spot.on = false;
    this.doing = 'gone';
    hush(this.body.me);
    this.body.state.flash = 0;
    this.burst?.burst({ dir: [sin(yaw), 0, cos(yaw)], power: 1, stay: Infinity });
    this.world.emit('ko', { foe: this, kind: this.id, x: this.x, y: 0, z: this.z, h: this.h, yaw, power: 2 });
    this.world.done();
  }

  // ---- for the camera and the marks
  // A place in his own frame, on the floor of the arena
  onFloor(x, z) {
    const c = cos(this.yaw),
      n = sin(this.yaw);
    return [this.rx + c * x + n * z, this.rz + c * z - n * x];
  }
  // Where he or his blow will be in the next moments, for the camera. [[x, z]]
  goes() {
    const a = this.attack,
      { phase, p } = this.body.state;
    if (!a || this.dead || !BUSY.has(phase)) return [];
    if (!a.rule.dash) return a.marks.filter(([t]) => t > this.ct).map(([, x, z]) => this.onFloor(x, z));
    const share = phase === 'notice' ? 0.4 : phase === 'wind' ? 0.5 + 0.5 * p : 1,
      way = max(0, min(a.rule.len - this.dashed, this.space(this.yaw))) * share;
    return [[this.x + sin(this.yaw) * way, this.z + cos(this.yaw) * way]];
  }
  // Where the next blow lands, on the floor. `m` = marks of bullies-v2/marks.js
  marks(m) {
    const a = this.attack,
      { phase, p } = this.body.state,
      lane = (yaw, long, wide) => m.lane(this.x, 0, this.z, yaw, long, wide, { p, locked: this.lock });
    if (!a || this.dead || (phase !== 'wind' && phase !== 'strike')) return;
    if (a.rule.dash) {
      if (phase === 'wind') lane(this.yaw, min(a.rule.len, this.space(this.yaw)), 1.9);
      return;
    }
    const soon = a.marks.filter(([t]) => t - this.ct >= 0 && t - this.ct <= 1.5);
    for (const [t, x, z, r] of soon.slice(0, 3)) {
      const left = t - this.ct,
        [X, Z] = this.onFloor(x, z);
      m.disc(X, 0, Z, r, { p: 1 - left / 1.5, locked: this.lock || left < 0.5 });
    }
    if (!a.marks.length && a.line && phase === 'wind') lane(this.yaw + (a.bear ?? 0), a.far, 1.1);
  }
}
