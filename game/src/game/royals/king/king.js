// King Vertex, the last bully. Three rounds, and every one of them is about
// hands. The Queen watches, and that does not help him.
import { wrapAngle } from '../../../core/math.js';
import { Foe } from '../../foes/foe.js';
import { Finale } from './finale.js';
import { Fist, loose, looseStates } from './fists.js';
import { Flight } from './flight.js';
import { lane, laneStates, pair } from './lane.js';
import { lastStand, lastStandStates } from './lastStand.js';
import { leap, leapStates } from './leap.js';
import { spin, spinStates } from './spin.js';
import { tantrum, tantrumStates } from './tantrum.js';

const { sin, cos, hypot, abs, min, max, PI } = Math;

// What he does, in order. A round loops until its share of health is gone, and
// no opening is worth more than FILL, so everybody gets to see every move.
const PLAN = {
  1: ['lane', 'slam', 'lane'],
  2: ['tantrum', 'pair', 'spin', 'slam'],
  3: ['loose', 'tantrum', 'spin', 'slam'],
};
const HP = 54;
const FILL = 6;
// How much sooner a blow comes and how fast he walks, round by round.
const QUICK = [0, 1, 1.16, 1.24];
const PACE = [0, 2.3, 2.9, 3.4];
const OPEN = new Set(['recover', 'stun', 'reel', 'dizzy', 'sob']);
// Busy with himself or with her. Nothing gets through to him.
const DEAF = new Set(['last', 'rip', 'roar', 'meek', 'blast']);
const POSE = { walk: 'idle', reel: 'recover', dizzy: 'recover', shrug: 'roar', last: 'tug' };

// `begin` gives the first sign of a blow, `wind` is what he does until it comes.
const BLOWS = { lane, pair, slam: leap, spin, tantrum, loose };
const thenWalk = (time) => (king) => {
  if (king.p >= 1) king.go('walk', time);
};

// One function per phase, called once a tick.
const STATES = {
  // Half turned towards her, so that everybody can see what it does to him.
  taunt(king, s, dt, h) {
    king.wife ??= s.foes.find((f) => f.kind === 'queen' && f.gap(king) < 30) || null;
    const q = king.lady;
    king.glance();
    king.turn(q ? king.toward(q) + 1.75 : king.toward(h), 3, dt);
    if (king.gap(h) >= king.sight || abs(h.y - king.y) >= 1.5 || h.state === 'fly') return;
    king.awake = true;
    if (q) {
      q.awake = true;
      q.do(s, 'point');
      king.go('meek', 1.2);
    } else king.enter(s);
  },
  meek(king, s, dt, h) {
    king.turn(king.toward(h), 2, dt);
    king.glance();
    if (king.p < 1) return;
    if (s.boss === king) king.rouse();
    else king.enter(s);
  },
  roar(king, s, dt, h) {
    king.turn(king.toward(h), 3, dt);
    if (king.p >= 1) king.go('walk', 0.7);
  },
  walk(king, s, dt, h) {
    const gap = king.gap(h);
    king.turn(king.toward(h), 3.4, dt);
    if (gap > 4.6) {
      const v = PACE[king.round] * dt;
      king.x += sin(king.yaw) * v;
      king.z += cos(king.yaw) * v;
      king.move = 1;
    }
    // One thing at a time: nothing new while a fist is still out hunting.
    if (king.p >= 1 && h.hp > 0 && h.state !== 'dead' && !king.hunting) king.next(s);
  },
  wind(king, s, dt, h) {
    BLOWS[king.mode].wind(king, s, dt, h);
  },
  shrug: thenWalk(0.25),
  recover: thenWalk(0.5),
  dizzy: thenWalk(0.4),
  stun(king) {
    king.extra.reach = max(0, king.extra.reach - 0.06);
    if (king.p < 1) return;
    king.extra.reach = 0;
    king.go('walk', 0.4);
  },
  blast(king, s) {
    king.flight.tick(s);
  },
  ...laneStates, ...leapStates, ...spinStates, ...tantrumStates, ...looseStates, ...lastStandStates,
};

export class King extends Foe {
  constructor(o) {
    super({
      kind: 'king', title: 'King Vertex', boss: true, big: true, hp: HP, r: 1.35, h: 3.7, aimY: 2.1, scale: 1.3, sight: 12,
      weight: 60, pay: 0, arena: 11,
      extra: { side: 1, reach: 0, fists: [true, true], strain: 0 },
    }, o);
    this.round = 1;
    this.step = 0;
    this.taken = 0;
    this.fists = [-1, 1].map((side) => new Fist(this, side));
    this.go('taunt', 1);
  }

  get lady() {
    return this.wife?.dead ? null : this.wife;
  }

  // Which way she is, from where his face points.
  glance() {
    const q = this.lady;
    this.extra.look = q ? max(-1.1, min(1.1, wrapAngle(this.toward(q) - this.yaw))) : 0;
  }

  get open() {
    return OPEN.has(this.phase);
  }

  get hunting() {
    return this.fists.some((f) => f.hunting);
  }

  go(phase, time) {
    if (!OPEN.has(phase)) this.taken = 0;
    super.go(phase, time);
  }

  think(s, dt) {
    for (const f of this.fists) if (f.on) f.tick(s, dt);
    STATES[this.phase]?.(this, s, dt, s.hero);
  }

  enter(s) {
    this.go('roar', 1.9);
    s.emit({ type: 'roar', kind: 'king', x: this.x, y: this.y, z: this.z });
    s.startBoss(this);
    s.cheer('cheer');
  }

  next(s) {
    const plan = PLAN[this.round];
    BLOWS[plan[this.step++ % plan.length]].begin(this, s, QUICK[this.round]);
  }

  // The arena rim holds him, whatever he does. True when it had to.
  settle() {
    if (this.phase === 'blast') return false;
    const { home } = this;
    const dx = this.x - home.x;
    const dz = this.z - home.z;
    const d = hypot(dx, dz);
    const rim = this.arena - 1.6;
    if (d <= rim) return false;
    this.x = home.x + dx / d * rim;
    this.z = home.z + dz / d * rim;
    return true;
  }

  // ---- Being hit ------------------------------------------------------------

  // Fists up. Only a tired, dizzy or stunned King can be hurt.
  guard(s, b) {
    return !this.open && b.kind !== 'throw';
  }

  stomp() {
    return { height: this.phase === 'dizzy' || this.phase === 'sob' ? 3 : 2.2, power: 0 };
  }

  stun(s, time = 2.5) {
    this.y = this.home.y;
    super.stun(s, time);
    s.cheer('ooh', 1.3);
  }

  hit(s, b) {
    if (this.dead || DEAF.has(this.phase)) return null;
    // Rounds end on their own beat, so no single blow skips one.
    const floor = HP / 3 * (3 - this.round);
    const dmg = min(b.dmg, max(0, this.hp - floor));
    const out = super.hit(s, { ...b, dmg, push: 0 });
    if (out !== 'hit' || this.dead) return out;
    this.taken += dmg;
    if (this.hp <= floor) this.turnPage(s);
    else if (this.open && this.taken >= FILL) this.shrug(s);
    return out;
  }

  // He does not come apart. He leaves.
  die(s, b) {
    if (this.finished) super.die(s, b);
    else {
      this.hp = 0;
      this.turnPage(s);
    }
  }

  // Enough. Arms out, chest up, guard back.
  shrug(s) {
    this.extra.reach = 0;
    this.go('shrug', 0.62);
    s.emit({ type: 'shrug', kind: 'king', x: this.x, y: this.y, z: this.z });
    s.cheer('cheer');
  }

  turnPage(s) {
    this.extra.reach = 0;
    this.y = this.home.y;
    s.clearShots();
    if (this.round === 3) {
      lastStand(this, s);
      return;
    }
    this.round++;
    this.step = 0;
    // First she tells him what she thinks of that.
    if (this.lady) {
      this.lady.do(s, 'scold');
      this.go('meek', 1.7);
    } else this.rouse();
    s.emit({ type: 'bossPhase', x: this.x, y: this.y + 2, z: this.z, power: this.round });
    s.cheer('ooh', 1.5);
  }

  rouse() {
    if (this.round === 3) this.go('rip', 3);
    else this.go('roar', 1.7);
  }

  // Returned to sender.
  fistReturn(f) {
    f.recall();
  }

  // His own springs throw him through the royal box and over the horizon. Where
  // there is a hill to wake up, that takes a little longer.
  launchOff(s) {
    this.ghost = true;
    this.awake = false;
    this.flight = this.lady && s.course.oom ? new Finale(this, s) : new Flight(this);
    this.go('blast', this.flight.time);
    s.hero.inv = this.flight.safe;
    s.kos++;
    s.emit({ type: 'bossKO', kind: 'king', x: this.x, y: this.home.y + 1.6, z: this.z, yaw: PI, power: 2, moment: this.flight.moment });
  }

  // ---- Looks ----------------------------------------------------------------

  rig() {
    if (this.phase === 'taunt') return this.lady ? 'adore' : 'taunt';
    // In her lap, waiting for it.
    if (this.phase === 'blast') return this.flight.caught ? 'meek' : 'blast';
    return POSE[this.phase] || this.phase;
  }

  marks(m, h) {
    const jab = this.phase === 'wind' && this.mode === 'lane';
    if (jab || (h && this.phase === 'punch' && !this.struck)) lane.mark(this, m, h);
    if (this.phase === 'leap') leap.mark(this, m);
    for (const f of this.fists) f.mark(m, h);
  }
}
