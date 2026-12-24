// The brains. She does not fight, she has people for that. She stands where
// she can be seen, laughs at Pip and blames the King.
import { wrapAngle } from '../../../core/math.js';
import { LAUGH } from '../../beats.js';
import { Foe } from '../../foes/foe.js';
import { Duel } from './duel.js';

const { abs, min, max } = Math;
// Every bully can laugh and gasp. Hers take longer and go by another name.
const TIME = { howl: LAUGH.time, point: 1.5, scold: 1.6, fan: 2.4, aghast: 1.6 };
const SOUND = { howl: 'fan', point: 'order', scold: 'shriek', aghast: 'gasp', fan: 'fan' };
const POSE = { howl: 'laugh', aghast: 'gasp', off: 'idle' };

const BEATS = [...LAUGH.ho, LAUGH.snap, LAUGH.land];

export class Queen extends Foe {
  constructor(o) {
    super({ kind: 'queen', title: 'Queen Trapezia', r: 1.1, h: 5, scale: 1.12, sight: 19, weight: 9, pay: o.duel ? 24 : 0, ghost: true, fixed: true, grand: true, extra: { look: 0 } }, o);
    this.rest = 2;
    this.size = this.scale;
    this.away = 0;
    this.beat = 0;
    // `duel: true` and she takes off her gloves.
    this.fight = o.duel ? new Duel(this) : null;
  }

  guard() {
    return true;
  }

  stun(s) {
    this.fight?.stun(s);
  }

  marks(m, h) {
    this.fight?.marks(m, h);
  }

  // Nobody makes her jump, fall or feel sorry.
  get numb() {
    return true;
  }

  settle() {}

  say(s, type, more) {
    s.emit({ type, who: 'queen', kind: 'queen', x: this.x, y: this.y + 3.4, z: this.z, yaw: this.yaw, ...more });
  }

  do(s, phase) {
    if (this.phase === 'gone' || this.phase === 'off') return;
    this.go(phase, TIME[phase]);
    this.beat = 0;
    this.say(s, SOUND[phase], { power: 1 });
  }

  think(s, dt) {
    if (this.fight) {
      this.fight.tick(s, dt);
      return;
    }
    const h = s.hero;
    const { phase } = this;
    if (phase === 'gone') return;
    if (phase === 'off') {
      this.ride();
      return;
    }
    // She turns from the neck. The dress only follows when it has to.
    const to = this.toward(h);
    this.extra.look = max(-0.8, min(0.8, wrapAngle(to - this.yaw)));
    const far = abs(wrapAngle(to - this.home.yaw)) > 0.9 ? to : this.home.yaw;
    if (phase !== 'howl') this.turn(far, 1.6, dt);
    if (!this.awake) {
      if (this.gap(h) > this.sight || abs(h.y - this.y) > 9 || h.state === 'fly') return;
      this.awake = true;
      this.arrive(s);
      return;
    }
    const hurt = this.gloat(h);
    this.rest -= dt;
    const free = phase === 'idle';
    if (phase === 'howl') this.laugh(s);
    else if (!free && this.p >= 1) this.go(phase === 'scold' ? 'fan' : 'idle', phase === 'scold' ? TIME.fan : 1);
    if (hurt && this.rest <= 0 && phase !== 'howl') {
      this.rest = 5;
      this.do(s, 'howl');
    }
  }

  // Has he been hit or fallen off something since she last looked?
  gloat(h) {
    const before = this.hurts;
    this.hurts = (h.hits || 0) + (h.falls || 0);
    return this.hurts > before;
  }

  arrive(s) {
    this.gloat(s.hero);
    if (this.quiet) return;
    this.do(s, 'howl');
    this.say(s, 'entrance', { foe: this, title: this.title, sub: this.sub || 'The brains' });
  }

  // On the dot, whoever is or is not looking: the third HO comes 1.93 s after
  // this call. For staged pieces, near or far.
  cue(s) {
    this.awake = this.boss = true;
    this.gloat(s.hero);
    this.rest = 5;
    this.do(s, 'howl');
  }

  laugh(s) {
    while (this.beat < BEATS.length && this.p >= BEATS[this.beat]) {
      const i = this.beat++;
      if (i < 3) this.say(s, 'ho', { power: i + 1 });
      if (i === 2) this.say(s, 'crownOff');
      if (i === 3) this.say(s, 'fan', { power: 2 });
      if (i === 4) this.say(s, 'crownLand');
    }
    if (this.p < 1) return;
    if (this.leave) this.depart(s);
    else this.go('idle', 1);
  }

  // `leave` sends her off after her laugh, with whatever she is standing on.
  // `away` runs from 0 to 1 for the one who moves the ground.
  depart(s) {
    this.route = { x: 0, y: 26, z: -46, time: 6, ...this.leave };
    // Bosses are kept awake and drawn at any distance.
    this.boss = true;
    this.go('off', this.route.time);
    this.say(s, 'queenOff', { power: this.route.time });
  }

  ride() {
    const { x, y, z } = this.route;
    this.away = this.p * this.p;
    this.x = this.home.x + x * this.away;
    this.y = this.home.y + y * this.away;
    this.z = this.home.z + z * this.away;
    if (this.p >= 1) this.dead = true;
  }

  // The King is on his way out and he is taking her with him.
  sweep(s) {
    this.go('gone', 1);
    this.say(s, 'gasp', { power: 2 });
  }

  rig() {
    return POSE[this.phase] || this.phase;
  }

  top() {
    return this.y + min(this.h, 5);
  }
}
