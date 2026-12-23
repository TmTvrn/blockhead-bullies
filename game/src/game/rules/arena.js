// The yard sends rounds of bullies, and every one counts for more in a chain.
import { makeFoe } from '../foes/roster.js';
import { Given } from './given.js';

const { sin, cos, atan2, hypot, abs, min, max, floor, PI, round } = Math;

const POINTS = {
  boing: 100, bomb: 150, imp: 200, oi: 250, yoink: 250, bonk: 250, saw: 250, achoo: 300, blockade: 300, conk: 300, timber: 350, thud: 200, walker: 1200, king: 5000,
};
const CHAIN = 4.2;
const BREATH = 2.6;
const READY = 1.5;
// Nobody comes down closer to Pip than this.
const ROOM = 3.4;
// Out of the way is out of sight, and too far off to answer a clap.
const AWAY = 500;
const FAR = 24;

// Under one of a mallet's arms.
const swept = (m, f) => {
  const dx = f.x - m.x;
  const dz = f.z - m.z;
  if (hypot(dx, dz) > m.len + 0.5) return false;
  for (let i = 0; i < m.arms; i++) {
    const a = m.angle + i * 2 * PI / m.arms;
    if (dx * sin(a) + dz * cos(a) > 0.2 && abs(dx * cos(a) - dz * sin(a)) < 0.4 + f.r * 0.5) return true;
  }
  return false;
};

export class Arena {
  constructor(stage, { rounds, drop = 9, at = { x: 0, y: 0, z: 0 } }) {
    Object.assign(this, { stage, rounds, drop, at, index: 0, wave: -1, phase: 'ready', age: 0, score: 0, chain: 0, best: 0, calm: 0, clean: true, given: new Given() });
  }

  begin() {
    const { stage } = this;
    const { mallets, rails, swaps, grips } = stage;
    stage.won ||= {};
    // Everything that comes and goes, and how to send it.
    this.yard = [
      ...mallets.map((m) => ({ o: m, r: m.len + 0.9, set: (on) => { m.dead = !on; } })),
      ...rails.map((r) => ({
        o: r, x: r.from.x, y: r.y, z: r.from.z, r: 2, lane: { x: r.to.x - r.from.x, z: r.to.z - r.from.z },
        set: (on) => {
          r.dead = !on;
          // He always sets off from his own end.
          r.offset = -stage.time;
        },
      })),
      ...swaps.map((s) => ({ o: s, home: s.x, y: s.top, set(on) { s.x = this.home + (on ? 0 : AWAY); } })),
      ...grips.map((g) => ({ o: g, set: (on) => { g.dead = g.off = !on; } })),
    ].filter((p) => p.o.prop);
    for (const p of this.yard) {
      p.x ??= p.home ?? p.o.x;
      p.y ??= p.o.y;
      p.z ??= p.o.z;
      p.on = p.o.prop === 'grip';
      p.wait = 0;
      p.set(p.on);
    }
    this.call(this.index);
  }

  get round() {
    return this.rounds[this.index];
  }

  // Everybody in this round, dropped in one wave at a time.
  call(index) {
    this.index = index;
    this.wave = -1;
    this.phase = 'ready';
    this.age = 0;
    this.clean = true;
    const { stage } = this;
    const use = this.round.use || [];
    for (const p of this.yard) {
      const { prop } = p.o;
      // She needs the ledge to herself.
      const want = prop === 'grip' ? !use.includes('king') : use.includes(prop);
      if (want && !p.on) p.wait = READY;
      else if (!want && p.on) {
        p.on = false;
        p.set(false);
        stage.emit({ type: 'foeDrop', kind: prop, x: p.x, y: p.y, z: p.z });
      }
    }
    for (const y of stage.yarns) y.taken = index < 2;
    stage.won.hook = use.includes('hook');
    stage.emit({ type: 'round', power: index, x: this.at.x, y: this.at.y, z: this.at.z });
  }

  // The yard puts its toys out: a warning on the floor, then up they come, but
  // never under Pip's boots.
  setUp(dt) {
    const { stage } = this;
    for (const p of this.yard) {
      if (!(p.wait > 0)) continue;
      p.wait -= dt;
      if (p.wait > 0) continue;
      if (p.r && stage.near(p, p.r + 1)) p.wait = 0.01;
      else {
        p.on = true;
        p.set(true);
        stage.emit({ type: 'slam', kind: 'yard', x: p.x, y: p.y, z: p.z, power: 1 });
      }
    }
  }

  marks(m) {
    for (const { wait, o, lane, x, y, z, r } of this.yard) {
      if (!(wait > 0) || !r) continue;
      const how = { p: 1 - wait / READY, locked: wait < 0.4 };
      if (lane) m.lane(x, y, z, atan2(lane.x, lane.z), hypot(lane.x, lane.z), 1.7, how);
      else m.disc(o.x, o.y, o.z, r, how);
    }
  }

  // Saws and mallets do not take sides.
  share() {
    const { stage } = this;
    for (const f of stage.foes) {
      if (f.dead || f.ghost || f.boss || f.big || f.numb || f.y > this.at.y + 0.9 || stage.time < (f.cut || 0)) continue;
      const by = this.yard.find(({ on, o, lane }) => on && (lane ? o.now && hypot(f.x - o.now.x, f.z - o.now.z) < 0.7 + f.r : o.arms && swept(o, f)));
      if (!by) continue;
      const from = by.o.now || by.o;
      f.cut = stage.time + 0.8;
      f.hit(stage, { dmg: 2, big: true, kind: 'throw', friend: true, yaw: atan2(f.x - from.x, f.z - from.z), x: f.x, y: f.y + f.h * 0.5, z: f.z });
    }
  }

  // Somewhere else on the deck if Pip is standing there, or a friend.
  spot(o, taken) {
    const { stage: { hero: h, swaps }, at } = this;
    const trap = o.trap && swaps.find((s) => s.on && s.prop);
    if (trap) return { x: trap.x + o.x, z: trap.z + o.z };
    for (const [i, k] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const p = { x: at.x + o.x * i, z: at.z + o.z * k };
      if (hypot(p.x - h.x, p.z - h.z) >= ROOM && !taken.some((q) => hypot(p.x - q.x, p.z - q.z) < 1.6)) return p;
    }
    const a = atan2(at.x - h.x, at.z - h.z);
    return { x: h.x + sin(a) * ROOM, z: h.z + cos(a) * ROOM };
  }

  send() {
    this.wave++;
    const { stage, at } = this;
    const taken = [];
    this.round.waves[this.wave].forEach((o, i) => {
      const put = o.stays || o.kind === 'king' ? { x: at.x + o.x, z: at.z + o.z } : this.spot(o, taken);
      taken.push(put);
      const foe = makeFoe({ yaw: 0, ...o, ...put, y: at.y + (o.y || 0) });
      foe.born = stage.time;
      if (!o.stays) {
        foe.y += this.drop + i * 1.1;
        foe.floor = null;
        // He gets to land first.
        foe.ghost = foe.dropping = !foe.boss;
      }
      if (foe.solid) stage.solids.push(foe.solid);
      stage.foes.push(foe);
      stage.emit({ type: 'drop', kind: foe.kind, x: foe.x, y: at.y, z: foe.z });
    });
  }

  // A king does not fall by himself. He is let down, and not on to Pip.
  land(dt) {
    const { stage, at } = this;
    for (const f of stage.foes) if (f.dropping && (f.floor || f.flies || f.y < at.y + 0.1)) {
      f.ghost = f.dropping = false;
      if (!f.awake) f.wake(stage);
    }
    const king = stage.foes.find((f) => f.boss && !f.awake && f.y > at.y && f.kind === 'king');
    if (!king || king.y < at.y + 5 && stage.near(king, 2.6)) return;
    king.y = max(at.y, king.y - 15 * dt);
    if (king.y === at.y) stage.emit({ type: 'slam', kind: 'king', x: king.x, y: king.y, z: king.z, power: 3 });
  }

  get left() {
    return this.stage.foes.reduce((n, f) => n + (f.dead || f.sleep || f.line || f.data?.stays ? 0 : 1), 0);
  }

  tick(dt) {
    const { stage } = this;
    this.age += dt;
    this.calm = max(0, this.calm - dt);
    if (!this.calm) this.chain = 0;
    if (stage.status !== 'live') return;
    this.given.tick(stage.hero);
    this.setUp(dt);
    this.share();
    this.sweep();
    if (this.phase === 'ready') {
      if (this.age < READY) return;
      this.phase = 'fight';
      this.send();
    } else if (this.phase === 'fight') {
      this.land(dt);
      const more = this.wave < this.round.waves.length - 1;
      if (more ? this.left <= (this.round.keep ?? 1) : !this.left) {
        if (more) return void this.send();
        this.over();
      }
    } else if (this.phase === 'clear' && this.age > BREATH && this.index < this.rounds.length - 1) this.call(this.index + 1);
    else if (this.phase === 'clear' && this.age > 0.6 && this.index === this.rounds.length - 1 && stage.hero.state === 'ground') this.win();
  }

  // Whoever has flown clean out of the picture has had it.
  sweep() {
    const { stage, at } = this;
    for (const f of stage.foes) if (!f.dead && !f.boss && !f.data?.stays && (hypot(f.x - at.x, f.z - at.z) > FAR || f.y < at.y - 9)) f.burst(stage);
  }

  over() {
    const { stage } = this;
    const { hero: h } = stage;
    this.phase = 'clear';
    this.age = 0;
    for (const f of stage.foes) if (f.data?.stays) f.dead = true;
    this.add(this.clean ? 1000 : 400);
    stage.emit({ type: 'roundClear', power: this.index, kind: this.clean ? 'clean' : '', x: h.x, y: h.y, z: h.z });
    h.hp = min(h.max, h.hp + 1);
  }

  win() {
    const { stage } = this;
    const { hero: h } = stage;
    stage.status = 'won';
    stage.bow();
    stage.emit({ type: 'win', x: h.x, y: h.y, z: h.z });
    stage.later(3.2, () => {
      stage.status = 'win';
    });
  }

  // Keep hitting without being hit and everything is worth more.
  get times() {
    return min(8, 1 + floor(this.chain / 3));
  }

  add(points) {
    this.score += round(points);
  }

  event(e) {
    const bomb = this.given.back(e);
    if (bomb || e.type === 'ko' || e.type === 'bossKO') {
      this.link();
      this.add((POINTS[bomb ? 'bomb' : e.kind] || 250) * this.times);
    } else if (e.type === 'catch') {
      this.link();
      this.add(80 * this.times);
    } else if (e.type === 'hurt') {
      this.chain = 0;
      this.clean = false;
    }
  }

  link() {
    this.chain++;
    this.best = max(this.best, this.chain);
    this.calm = CHAIN;
  }

  view() {
    return {
      kind: 'arena', phase: this.phase, round: this.index + 1, rounds: this.rounds.length, name: this.round.name, sub: this.round.sub,
      score: this.score, chain: this.chain, times: this.times, calm: this.calm / CHAIN, left: this.left, best: this.best,
    };
  }
}
