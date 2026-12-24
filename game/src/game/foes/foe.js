// What every bully shares. Each layer adds one thing to the one before:
//
// base/body.js    where he stands, walking, turning
// base/target.js  being hit, dizzy, thrown, gone
// base/temper.js  seeing Pip, feelings, passing the time
// foe.js          the clock, his phases and his attacks
//
// A bully is then one method per phase: on_idle picks a fight and calls tell(),
// on_wind aims, on_strike hurts. Notice, rest and walk are idle unless he says
// otherwise, and whatever he does not mention ends in breathe().
import { Temper } from './base/temper.js';

const { abs, max, round } = Math;
// Nobody is ever hit sooner than this after the first sign of it.
const WARN = 0.6;

const methods = {};
const methodOf = (phase) => (methods[phase] ??= `on_${phase}`);

export class Foe extends Temper {
  constructor(defaults, o) {
    super(defaults, o);
    // Most do not live to see their second attack, so half of them open with the
    // new trick, and in the last act all of them do.
    this.turns = this.tier > 2 || (this.tier > 1 && round(abs(this.x) + abs(this.z)) % 2) ? 1 : 0;
  }

  tick(s, dt) {
    this.flash = max(0, this.flash - dt * 7);
    this.move = 0;
    if (this.doomed) {
      this.fly(s, dt);
      return;
    }
    if (!this.driven) this.advance(dt);
    this.extra.calm = !this.awake;
    // On a string: somebody else writes the lines.
    if (this.driven) return;
    this.always?.(s, dt);
    if (!this.numb) this.watch(s, dt);
    if (this.phase === 'act') this.perform(s);
    else if (this.feeling) this.emote(s, dt);
    else this.think(s, dt);
    if (!this.dead) this.settle(s, dt);
  }

  // `eyes` is how far above or below him he notices anybody.
  think(s, dt) {
    if (this.sense(s, this.eyes) || this.phase === 'notice') this.carryOn(s, dt);
  }

  carryOn(s, dt) {
    const own = this[methodOf(this.phase)];
    if (own) own.call(this, s, dt, s.hero);
    else this.breathe(s, dt, s.hero);
  }

  on_idle() {}

  on_notice(s, dt, h) {
    this.on_idle(s, dt, h);
  }

  on_rest(s, dt, h) {
    this.on_idle(s, dt, h);
  }

  on_walk(s, dt, h) {
    this.on_idle(s, dt, h);
  }

  // A moment to himself, `pause` seconds long.
  breathe() {
    if (this.p >= 1) this.go('rest', this.pause / this.quick);
  }

  // ---- Attacks --------------------------------------------------------------

  // Whoever else is in the middle of an attack close enough to matter.
  rival(s) {
    return s.foes.find((f) => f !== this && !f.dead && !f.doomed && !f.numb && (f.phase === 'wind' || f.phase === 'strike') && this.gap(f) < 11);
  }

  // From the second tier on his two attacks take turns. Beside a friend who is
  // already attacking he picks the one with a different answer.
  second(s, first = 'side', other = 'side') {
    if (this.tier < 2) return false;
    const asks = this.rival(s)?.asks;
    if (asks && first !== other) return asks === first;
    return this.turns++ % 2 === 1;
  }

  // Two blows never land on the same beat.
  tell(s, time, mode = '') {
    const rival = this.rival(s);
    const fair = max(WARN, time);
    const clash = rival && !this.fixed && !this.boss && abs(rival.due - fair - this.lag) < 0.28;
    this.mode = mode;
    this.go('wind', clash ? fair + 0.34 : fair);
    s.emit({ type: 'wind', kind: this.kind, x: this.x, y: this.y, z: this.z });
  }

  // From the start of a strike to the moment it can hurt.
  get lag() {
    return 0.15;
  }

  // Seconds until his next blow lands, for anybody who has to answer it.
  get due() {
    if (this.phase === 'wind') return this.time - this.age + this.lag;
    if (this.phase === 'strike') return max(0, this.lag - this.age);
    return Infinity;
  }

  // What the current blow wants from Pip: 'side' (step out of it) or 'jump'.
  get asks() {
    return 'side';
  }

  // He never looks who else is standing there. Everybody is struck once: start
  // a blow with an empty `struckBy`.
  clobber(s, inside, dmg = 2) {
    for (const f of s.foes) {
      if (!this.topples(f) || this.struckBy?.includes(f) || !inside(f)) continue;
      this.struckBy?.push(f);
      f.hit(s, { dmg, kind: 'throw', friend: true, yaw: this.toward(f), x: f.x, y: f.y + f.h * 0.5, z: f.z, push: 7 });
    }
  }

  // ---- For the picture ------------------------------------------------------

  // Where his next blow lands, drawn on the floor. A blow that a clap can stop
  // passes `left`, the seconds until it reaches `h`, and the mark's teeth meet
  // at nought.
  marks() {}

  // The phase his model plays.
  rig() {
    const { phase } = this;
    return phase === 'rest' || phase === 'walk' ? 'idle' : phase;
  }
}
