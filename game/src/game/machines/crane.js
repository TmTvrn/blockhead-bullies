// Nut and Bolt's first machine: a crane that is a crane. It pecks, the beak
// sticks in the floor, and its own hook is the way up to the two in the tub.
import { clamp01, ease, mix, wrapAngle } from '../../core/math.js';
import { NECK, REACH, TUB, bend } from './craneShape.js';
import { Foe, inDisc } from '../foes/foe.js';
import { Freight } from './freight.js';
import { riseTo, setState } from '../hero/body.js';
import { farewell } from '../camera/royalShots.js';
import { eject } from '../royals/helpers.js';
import { SWING } from '../tuning.js';

const { sin, cos, hypot, atan2, abs, min, max } = Math;
const PECK = 1.75;
const FLOOR = 0.12;
const joint = {};

export class Crane extends Foe {
  // It is placed by the middle of its floor. `from` is where it stands to
  // begin with, `fall` the way it goes over in the end, `roam` how far it walks.
  constructor(o) {
    super({
      kind: 'crane', title: 'Nut and Bolt', boss: true, big: true, hp: 3, r: 1.5, h: 5.4, aimY: 3.4, weight: 99, sight: 17, pay: 20,
      from: { x: -4.4, z: -4.4 }, fall: { x: -22, z: -28 }, roam: 5, view: { lift: 2, dist: 5 }, extra: { reach: 6.5, hits: 0 },
    }, o);
    this.x += this.from.x;
    this.z += this.from.z;
    this.round = 1;
    this.freight = new Freight(o.hums);
    this.extra.load = o.hums?.length || 0;
    this.left = 0;
    this.turnsTaken = 0;
    this.grab = { kind: 'hook', x: this.x, y: this.y, z: this.z, vx: 0, vz: 0, range: 12, cone: 2.4, bias: -2, held: false, off: true };
  }

  // Steel all the way down. Only the two on top are soft.
  guard() {
    return true;
  }

  get open() {
    return this.phase === 'stuck';
  }

  stun() {}

  settle() {}

  // How often he has been kicked decides everything.
  get kicks() {
    return this.max - this.hp;
  }

  spot(f, y = 0) {
    return { x: this.x + sin(this.yaw) * f, y: this.y + y, z: this.z + cos(this.yaw) * f };
  }

  stomp() {
    return { height: 2, power: 0 };
  }

  think(s, dt) {
    const h = s.hero;
    if (this.extra.load) this.freight.ride(s, this.yaw, (i) => this.spot(-2.9 - i, 2));
    if (!this.awake) {
      if (this.gap(h) > this.sight || abs(h.y - this.y) > 3.5 || h.state === 'fly' || h.state === 'swing') return;
      this.awake = true;
      this.hum = 'engine';
      s.emit({ type: 'engineOn', kind: 'crane', x: this.x, y: this.y + 3, z: this.z });
      s.startBoss(this);
      this.go('roar', 2.2);
      s.emit({ type: 'entrance', who: 'nut', kind: 'crane', foe: this, title: 'Nut and Bolt', sub: 'Certified crane operators', x: this.x, y: this.y + 5, z: this.z });
      return;
    }
    this[`on_${this.phase}`]?.(s, dt, h);
  }

  on_roar(s, dt, h) {
    this.turn(this.toward(h), 1.5, dt);
    if (this.p >= 1) this.go('walk', 0.7);
  }

  on_walk(s, dt, h) {
    this.turn(this.toward(h), 1.9, dt);
    const gap = this.gap(h);
    const v = gap > 7.4 ? 2.5 : gap < 4.8 ? -2 : 0;
    if (v) {
      const x = this.x + sin(this.yaw) * v * dt;
      const z = this.z + cos(this.yaw) * v * dt;
      // Closer to the middle is always allowed.
      const now = hypot(this.x - this.home.x, this.z - this.home.z);
      const then = hypot(x - this.home.x, z - this.home.z);
      if (then < this.roam || then < now) Object.assign(this, { x, z });
      this.move = 1;
    }
    if (this.p < 1 || h.hp <= 0) return;
    this.turnsTaken++;
    // Too close to peck, or simply in the mood.
    if (gap < 3.6 || (this.kicks && this.turnsTaken % 2 === 0)) {
      this.go('stomp', 1.15);
      s.emit({ type: 'wind', kind: 'crane', x: this.x, y: this.y, z: this.z, power: 1 });
      return;
    }
    this.left = this.kicks;
    this.windUp(s, 1.3);
  }

  windUp(s, time) {
    this.locked = false;
    this.go('wind', time);
    s.emit({ type: 'wind', kind: 'crane', x: this.x, y: this.y + 6, z: this.z, power: 2 });
  }

  on_wind(s, dt, h) {
    if (this.p < 0.64) {
      this.turn(this.toward(h), 3.4, dt);
      const reach = max(REACH.near, min(REACH.far, this.gap(h)));
      this.extra.reach += (reach - this.extra.reach) * min(1, dt * 9);
    } else if (!this.locked) {
      this.locked = true;
      s.emit({ type: 'lock', kind: 'crane', x: this.x, y: this.y, z: this.z });
    }
    if (this.p < 1) return;
    this.go('strike', 0.13);
    s.emit({ type: 'strike', kind: 'crane', x: this.x, y: this.y + 6, z: this.z });
  }

  on_strike(s, dt, h) {
    if (this.p < 1) return;
    const at = this.spot(this.extra.reach);
    s.emit({ type: 'slam', kind: 'crane', x: at.x, y: this.y, z: at.z, power: 2 });
    if (inDisc(h, at.x, this.y, at.z, PECK)) s.blow(this, { at, push: 9, clap: false });
    if (this.left > 0) {
      this.left--;
      this.go('lift', 0.34);
      return;
    }
    // Nothing to punch now, so that the hands go for the hook.
    this.ghost = true;
    this.go('stuck', 3.4 - 0.3 * this.kicks);
    bend(this.extra.reach, FLOOR, joint);
    Object.assign(this.grab, this.spot(joint.f, joint.y - 0.55), { off: false, held: false });
    s.emit({ type: 'stuck', kind: 'crane', x: at.x, y: this.y, z: at.z });
  }

  on_lift(s) {
    if (this.p >= 1) this.windUp(s, 0.78);
  }

  on_stuck(s, dt, h) {
    const swings = h.state === 'swing' && h.swing.hook === this.grab;
    const flies = h.state === 'air' && h.soar && this.riding;
    if (swings) {
      if (!this.riding) this.aimSwing(h.swing);
      this.riding = true;
    } else if (!flies && h.state !== 'zip') this.riding = false;
    if (swings || flies) {
      const tub = this.spot(TUB.f, TUB.y);
      if (hypot(h.x - tub.x, h.y + 0.8 - tub.y, h.z - tub.z) < 2.4) {
        this.kicked(s);
        return;
      }
    }
    if (this.p < 1 || this.grab.held || this.riding) return;
    this.grab.off = true;
    this.ghost = false;
    this.go('free', 0.7);
    s.emit({ type: 'unstuck', kind: 'crane', x: this.x, y: this.y, z: this.z });
  }

  // Whichever way he came in, this hook only swings at the tub.
  aimSwing(g) {
    g.dx = -sin(this.yaw);
    g.dz = -cos(this.yaw);
    g.a = min(-0.5, -abs(g.a));
    g.w = SWING.enter / SWING.yarn;
  }

  // Boots first, straight through the management.
  kicked(s) {
    const h = s.hero;
    const tub = this.spot(TUB.f, TUB.y);
    this.hp--;
    this.riding = false;
    this.flash = 1;
    this.extra.hits = this.kicks;
    this.round = min(3, 1 + this.kicks);
    Object.assign(this.grab, { off: true, held: false });
    // Back to the middle, wherever that is from here.
    const dx = this.home.x - h.x;
    const dz = this.home.z - h.z;
    const l = hypot(dx, dz) || 1;
    const v = min(7, l * 1.1);
    Object.assign(h, { vx: dx / l * v, vz: dz / l * v, vy: riseTo(1.6), floor: null, soar: false, spent: false, inv: max(h.inv || 0, 1) });
    setState(h, 'air');
    s.freeze = 0.14;
    s.emit({ type: 'hit', kind: 'crane', x: tub.x, y: tub.y, z: tub.z, yaw: this.yaw + Math.PI, power: 3 });
    if (this.hp > 0) {
      s.emit({ type: 'bicker', kind: 'crane', who: 'nut', x: tub.x, y: tub.y + 1, z: tub.z });
      this.ghost = false;
      this.go('reel', 2);
      return;
    }
    s.clearShots();
    this.start = { x: this.x, z: this.z, yaw: this.yaw };
    this.ghost = true;
    this.go('haywire', 2.6);
    s.emit({ type: 'haywire', kind: 'crane', x: this.x, y: this.y + 5, z: this.z });
  }

  on_reel() {
    if (this.p >= 1) this.go('walk', 0.5);
  }

  on_free() {
    if (this.p >= 1) this.go('walk', 0.9);
  }

  on_stomp(s, dt, h) {
    if (this.p < 0.55) this.turn(this.toward(h), 2, dt);
    if (this.p < 1) return;
    s.emit({ type: 'slam', kind: 'crane', x: this.x, y: this.y, z: this.z, power: 2.5 });
    if (inDisc(h, this.x, this.y, this.z, 2.2)) s.blow(this, { push: 10, clap: false });
    s.wave(this.x, this.y, this.z, 13, 7.6, this);
    this.go('walk', 1.1);
  }

  // It bites its own tail, picks itself up and has no idea how to stop.
  on_haywire(s) {
    const l = hypot(this.fall.x, this.fall.z);
    const u = ease(clamp01((this.p - 0.35) / 0.65));
    const yaw = atan2(this.fall.x, this.fall.z);
    this.x = mix(this.start.x, this.home.x + this.fall.x / l * 8.4, u);
    this.z = mix(this.start.z, this.home.z + this.fall.z / l * 8.4, u);
    this.yaw = this.start.yaw + wrapAngle(yaw - this.start.yaw) * u;
    if (this.p < 1) return;
    const tub = this.spot(TUB.f, TUB.y - 0.7);
    const one = eject(s, tub, this.yaw, { x: -8, y: 30, z: -34 });
    s.kos++;
    this.freight.open(s, this.yaw);
    this.extra.load = 0;
    s.emit({ type: 'bossKO', kind: 'crane', x: tub.x, y: tub.y, z: tub.z, yaw: this.yaw, power: 2, moment: farewell(one) });
    s.emit({ type: 'blastOff', who: 'trio', kind: 'crane', x: tub.x, y: tub.y, z: tub.z, power: 2 });
    s.pay(this, this.pay);
    this.extra.empty = true;
    this.go('sway', 3);
  }

  // Nobody at the levers.
  on_sway(s) {
    if (this.p < 1) return;
    this.hum = null;
    s.emit({ type: 'engineOff', kind: 'crane', x: this.x, y: this.y + 3, z: this.z });
    this.go('topple', 0.95);
    s.emit({ type: 'timberFall', kind: 'crane', x: this.x, y: this.y, z: this.z });
  }

  on_topple(s) {
    if (this.p < 1) return;
    const tip = this.spot(NECK.f + NECK.upper + NECK.lower);
    s.emit({ type: 'slam', kind: 'crane', x: tip.x, y: this.y, z: tip.z, power: 3 });
    s.emit({ type: 'boomDown', kind: 'crane', x: tip.x, y: this.y, z: tip.z, yaw: this.yaw, groundY: this.y });
    this.boss = false;
    if (s.boss === this) s.boss = null;
    // A wreck is scenery, except where somebody is counting.
    if ((s.course.rules?.kind || 'journey') === 'journey') this.go('wreck');
    else this.dead = true;
  }

  marks(m) {
    if (this.phase === 'wind' && this.p > 0.12) {
      const at = this.spot(this.extra.reach);
      m.disc(at.x, this.y, at.z, PECK, { p: this.p, locked: this.p > 0.64 });
    } else if (this.phase === 'stomp') m.disc(this.x, this.y, this.z, 2.2, { p: this.p, locked: this.p > 0.6 });
  }

  rig() {
    return this.phase;
  }
}
