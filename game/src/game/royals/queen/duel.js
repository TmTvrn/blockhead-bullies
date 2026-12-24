// The Queen does it herself for once. Three storeys of hair, three rounds. She
// waltzes, she has herself carried, she fans up a storm, and each time it ends
// with her dizzy and the bottom box loose.
import { LAUGH } from '../../beats.js';
import { exitStates } from './exit.js';
import { Litter } from './litter.js';
import { TRICKS, trickStates } from './tricks.js';

const { sin, cos, hypot, abs, min, max, PI } = Math;
const PLAN = [['waltz'], ['rush'], ['shriek', 'gust', 'gust', 'gust']];
const DIZZY = 3.4;
const LOCK = 0.68;

const thenStroll = (time) => ({ q }) => {
  if (q.p >= 1) q.go('stroll', time);
};

// One function per phase, called once a tick.
const STATES = {
  howl(duel, s) {
    const { q } = duel;
    q.laugh(s);
    if (q.phase === 'howl') return;
    duel.first = false;
    q.gloat(s.hero);
    q.go('stroll', 0.8);
  },
  stroll(duel, s, dt, h) {
    const { q } = duel;
    q.turn(q.toward(h), 4, dt);
    const gap = q.gap(h);
    duel.glide(q.toward(h) + (gap > 7 ? 0 : gap < 4 ? PI : PI / 2), 2.6, dt);
    if (q.p >= 1 && h.state !== 'dead' && h.state !== 'fall') duel.next(s);
  },
  wind(duel, s, dt, h) {
    const { q } = duel;
    if (q.p < LOCK) q.turn(q.toward(h), 6, dt);
    if (q.p < 1) return;
    s.emit({ type: 'strike', kind: 'queen', who: 'queen', x: q.x, y: q.y + 1, z: q.z, yaw: q.yaw });
    TRICKS[duel.act].begin(duel, s);
  },
  recover({ q }, s, dt, h) {
    q.turn(q.toward(h), 3, dt);
    if (q.p >= 1) q.go('stroll', 0.7);
  },
  aghast(duel, s) {
    const { q } = duel;
    if (q.p < 1) return;
    q.extra.loose = 0;
    if (duel.lost < 3) q.do(s, 'scold');
    else duel.giveUp();
  },
  point: thenStroll(0.6),
  dizzy: thenStroll(0.6),
  scold: thenStroll(0.5),
  ...trickStates, ...exitStates,
};

export class Duel {
  constructor(q) {
    Object.assign(this, { q, lost: 0, step: 0, front: 0, waves: 0, gusts: 0, turns: 0, first: false, act: undefined });
    Object.assign(q, { boss: true, big: true });
    this.litter = new Litter(this);
    q.extra.lost = 0;
    q.grab = {
      kind: 'knob', foe: q, x: 0, y: 0, z: 0, range: 6, cone: 1.5, bias: -2, off: true,
      pull: (p) => {
        q.extra.tug = p;
      },
      done: () => this.pluck(),
    };
  }

  get crew() {
    return this.litter.crew;
  }

  // She laughs too long. She always has.
  get open() {
    const { q } = this;
    return q.phase === 'dizzy' || (q.phase === 'howl' && !this.first && !this.crew.length && q.p > LAUGH.ho[2] && q.p < 0.97);
  }

  begin(s) {
    const { q } = this;
    q.awake = true;
    q.ghost = false;
    this.first = true;
    q.gloat(s.hero);
    s.startBoss(q);
    q.do(s, 'howl');
    q.say(s, 'entrance', { foe: q, title: q.title, sub: q.sub || 'If you want it done properly' });
  }

  // The floor she fights for. She only learns which one it is on the stage.
  survey({ course: { ring } }) {
    const { home } = this.q;
    this.mid = ring ? { x: ring.x, z: ring.z, r: ring.r - 1.4 } : { x: home.x, z: home.z, r: 8 };
    this.floor = home.y;
  }

  tick(s, dt) {
    const { q } = this;
    const { grab } = q;
    const h = s.hero;
    this.s = s;
    if (!this.mid) this.survey(s);
    grab.x = q.x + sin(q.yaw) * 0.7;
    grab.y = q.y + 3.3 - 0.4 * this.lost;
    grab.z = q.z + cos(q.yaw) * 0.7;
    if (h.state === 'tug' && h.tugging?.target === grab) {
      q.age = min(q.age, q.phase === 'dizzy' ? 1 : LAUGH.time * 0.6);
      return;
    }
    q.extra.tug = 0;
    grab.off = !this.open;
    if (!q.awake) {
      if (q.gap(h) < q.sight && abs(h.y - q.y) < 3 && h.state === 'ground') this.begin(s);
      return;
    }
    // What happens in the middle of a trick, she only laughs about afterwards.
    if ((q.phase === 'stroll' || q.phase === 'recover') && q.gloat(h)) {
      q.do(s, 'howl');
      return;
    }
    this.litter.tick(s, dt);
    STATES[q.phase]?.(this, s, dt, h);
  }

  next(s) {
    const { q } = this;
    const plan = PLAN[this.lost];
    const act = plan[this.step++ % plan.length];
    const { warn, cue } = TRICKS[act];
    if (act === 'rush' && !this.crew.length) {
      this.litter.call(s);
      return;
    }
    this.act = q.extra.act = act;
    q.go('wind', warn);
    s.emit({ type: 'wind', kind: 'queen', who: 'queen', x: q.x, y: q.y, z: q.z, power: 1 });
    if (cue) q.say(s, cue, { power: 2 });
  }

  glide(way, speed, dt) {
    const { q, mid } = this;
    const x = q.x + sin(way) * speed * dt - mid.x;
    const z = q.z + cos(way) * speed * dt - mid.z;
    const k = min(1, mid.r / (hypot(x, z) || 1));
    q.x = mid.x + x * k;
    q.z = mid.z + z * k;
    q.move = 1;
  }

  // Her own wind in her own hair.
  stun(s) {
    if (this.q.phase === 'gust') this.daze(s);
  }

  daze(s) {
    const { q } = this;
    this.gusts = 0;
    q.go('dizzy', DIZZY);
    s.emit({ type: 'stun', kind: 'queen', x: q.x, y: q.y + 4.4, z: q.z });
  }

  // The bottom box, like a tablecloth. The rest comes down a floor.
  pluck() {
    const { q, s } = this;
    const { x, y, z } = q.grab;
    q.grab.off = true;
    q.extra.tug = 0;
    q.extra.lost = q.extra.loose = ++this.lost;
    q.hp = 3 - this.lost;
    q.flash = 1;
    this.step = 0;
    q.gloat(s.hero);
    s.freeze = max(s.freeze, 0.14);
    s.emit({ type: 'hairOff', kind: 'queen', who: 'queen', x, y, z, yaw: q.yaw, power: this.lost });
    s.emit({ type: 'hit', kind: 'queen', x, y, z, yaw: q.yaw + PI, power: 3 });
    q.do(s, 'aghast');
  }

  giveUp() {
    const { q } = this;
    q.ghost = true;
    this.beat = 0;
    q.go('huff', 2.4);
  }

  marks(m, h) {
    const { q } = this;
    if (q.phase === 'wind') TRICKS[this.act].mark(this, m, { p: q.p, locked: q.p > LOCK }, h);
    else if (q.phase === 'gust') TRICKS.gust.mark(this, m, { p: 1, locked: true }, h);
  }
}
