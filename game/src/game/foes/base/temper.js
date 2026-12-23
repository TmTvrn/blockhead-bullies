// A temper: noticing Pip, laughing at him, taking it badly, and what he does to
// pass the time until then.
import { ACTS } from '../../hums/teasing.js';
import { Target } from './target.js';

const { hypot, abs } = Math;
// Phases he can be pulled out of by a feeling.
const FREE = new Set(['idle', 'rest', 'walk']);
const FEEL = { laugh: 1.7, gasp: 0.55, panic: 1.15, fume: 0.95, ouch: 0.34 };

export class Temper extends Target {
  constructor(defaults, o) {
    super(defaults, o);
    this.mood = null;
    if (o.act) this.play(o.act);
  }

  // ---- Seeing Pip -----------------------------------------------------------

  // One look, one hop of surprise, and he is in the game. Somebody coming at
  // him at full speed gets a bigger hop.
  sense(s, up = 3.4) {
    if (this.awake) return true;
    const h = s.hero;
    if (h.state === 'fly' || h.hp <= 0 || this.gap(h) > this.sight || abs(h.y - this.y) > up) return false;
    this.wake(s);
    return false;
  }

  wake(s) {
    const h = s.hero;
    this.awake = true;
    this.driven = false;
    this.extra.rush = hypot(h.vx || 0, h.vz || 0) > 6;
    this.vy = this.extra.rush ? 4.4 : 3.4;
    this.floor = null;
    this.go('notice', 0.42);
    s.emit({ type: 'notice', kind: this.kind, x: this.x, y: this.y + this.h, z: this.z, power: this.extra.rush ? 2 : 1 });
  }

  // ---- Feelings -------------------------------------------------------------

  // Machines, dancers and sleepers have a job to do.
  get numb() {
    return this.boss || this.line || this.sleep || this.patrol || this.taxi || this.kind === 'thud';
  }

  // Pip's bad luck is funny, a friend's is not. What he saw waits until he has
  // finished what he was doing.
  watch(s, dt) {
    const h = s.hero;
    const hurts = (h.hits || 0) + (h.falls || 0);
    const freed = s.freed || 0;
    if (this.hurts !== undefined && this.gap(h) < 15) {
      if (hurts > this.hurts) this.stir('laugh', 2.8);
      else if (freed > this.freed && this.awake) this.stir('fume', 1);
    }
    this.hurts = hurts;
    this.freed = freed;
    if (!this.mood) return;
    this.mood.left -= dt;
    if (this.mood.left <= 0) this.mood = null;
    else if (this.floor || this.flies) {
      const { feel } = this.mood;
      if (FREE.has(this.phase) || (feel === 'laugh' && this.phase === 'recover' && this.p > 0.25 && !this.stuck)) this.show(s, feel);
    }
  }

  stir(feel, left) {
    if (this.mood?.feel !== 'laugh') this.mood = { feel, left };
  }

  show(s, feel) {
    this.mood = null;
    this.go(feel, FEEL[feel]);
    s.emit({ type: feel, kind: this.kind, x: this.x, y: this.y + this.h, z: this.z, yaw: this.yaw });
  }

  get feeling() {
    return this.phase in FEEL;
  }

  emote(s, dt) {
    if (this.phase !== 'ouch' && !this.fixed) this.turn(this.toward(s.hero), 6, dt);
    if (this.p >= 1) this.go(this.awake ? 'rest' : 'idle', 0.2);
  }

  // A friend went down close by. The last one left takes it badly.
  mourn(s, gone) {
    if (this.numb || this.dead || this.doomed || !this.awake || this.gap(gone) > 12) return;
    const alone = !s.foes.some((f) => f !== this && f !== gone && !f.numb && !f.dead && !f.doomed && f.gap(this) < 13);
    this.stir(alone ? 'panic' : 'gasp', 0.8);
  }

  // A solid punch knocks the plan out of his head.
  flinch(s) {
    if (this.boss || this.big || this.numb) return;
    const { phase } = this;
    if (!FREE.has(phase) && !this.feeling && phase !== 'act' && phase !== 'wind' && phase !== 'notice') return;
    this.mood = null;
    this.go('ouch', FEEL.ouch);
    s.emit({ type: 'ouch', kind: this.kind, x: this.x, y: this.y + this.h, z: this.z });
  }

  // ---- Passing the time -----------------------------------------------------

  // One loop of a vignette. With `p` somebody else keeps the time.
  play(act, p) {
    if (this.phase !== 'act') this.go('act');
    this.time = ACTS[act].time;
    this.extra.act = act;
    this.driven = p !== undefined;
    if (this.driven) this.p = p;
  }

  // The same for anything he can do. The scene moves him, he only acts.
  pose(o) {
    this.driven = true;
    this.x = o.x;
    this.y = o.y;
    this.z = o.z;
    this.yaw = o.yaw;
    this.move = o.move || 0;
    this.mode = o.mode || '';
    this.phase = o.act ? 'act' : o.phase || 'idle';
    this.extra.act = o.act;
    this.p = o.p || 0;
  }

  perform(s) {
    if (this.age >= this.time) {
      this.age -= this.time;
      this.p = this.age / this.time;
    }
    this.sense(s);
  }
}
