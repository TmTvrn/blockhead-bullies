// What a place asks of you. A journey only wants you at the far end. The
// yard sends rounds of bullies. Practice sends the same one until you have
// had enough. A rescue wants the Hums out before the boss will see you.
import { makeFoe } from './roster.js';

const { min, max, floor, round: near } = Math;

// Journey: the course and its boss decide everything.
class Journey {
  view() {
    return null;
  }
}

// ---- The yard ---------------------------------------------------------------

const POINTS = { boing: 100, bomb: 150, rotor: 200, bonk: 250, saw: 250, achoo: 300, blockade: 300, timber: 350, thud: 200, walker: 1200, bruiser: 5000 };
const CHAIN = 4.2;
const BREATH = 2.6;

class Arena {
  constructor(stage, { rounds, drop = 9, at = { x: 0, y: 0, z: 0 } }) {
    Object.assign(this, { stage, rounds, drop, at, index: 0, wave: -1, phase: 'ready', age: 0, score: 0, chain: 0, best: 0, calm: 0, clean: true });
  }

  begin() {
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
    for (const list of [stage.mallets, stage.rails]) for (const m of list) m.dead = m.round !== undefined && !this.round.use?.includes(m.round);
    stage.emit({ type: 'round', power: index, x: this.at.x, y: this.at.y, z: this.at.z });
  }

  send() {
    this.wave++;
    const { stage, at } = this;
    this.round.waves[this.wave].forEach((o, i) => {
      const foe = makeFoe({ yaw: 0, ...o, x: at.x + o.x, y: at.y + (o.y || 0), z: at.z + o.z });
      foe.born = stage.time;
      if (!foe.boss && !foe.fixed) {
        foe.y += this.drop + i * 1.1;
        foe.floor = null;
      }
      if (foe.solid) stage.solids.push(foe.solid);
      stage.foes.push(foe);
      stage.emit({ type: 'drop', kind: foe.kind, x: foe.x, y: at.y, z: foe.z });
    });
  }

  get left() {
    return this.stage.foes.reduce((n, f) => n + (f.dead || f.sleep || f.line ? 0 : 1), 0);
  }

  tick(dt) {
    const { stage } = this;
    this.age += dt;
    this.calm = max(0, this.calm - dt);
    if (!this.calm) this.chain = 0;
    if (stage.status !== 'live') return;
    if (this.phase === 'ready') {
      if (this.age < 1.5) return;
      this.phase = 'fight';
      this.send();
    } else if (this.phase === 'fight') {
      const more = this.wave < this.round.waves.length - 1;
      if (more ? this.left <= (this.round.keep ?? 1) : !this.left) {
        if (more) return void this.send();
        this.phase = 'clear';
        this.age = 0;
        this.add(this.clean ? 1000 : 400);
        stage.emit({ type: 'roundClear', power: this.index, kind: this.clean ? 'clean' : '', x: stage.hero.x, y: stage.hero.y, z: stage.hero.z });
        stage.hero.hp = min(stage.hero.max, stage.hero.hp + 1);
      }
    } else if (this.phase === 'clear' && this.age > BREATH) {
      if (this.index < this.rounds.length - 1) this.call(this.index + 1);
      else if (!stage.crown) stage.status = 'win';
    }
  }

  // Keep hitting without being hit and everything is worth more.
  get times() {
    return min(8, 1 + floor(this.chain / 3));
  }

  add(points) {
    this.score += near(points);
  }

  event(e) {
    if (e.type === 'ko' || e.type === 'bossKO') {
      this.link();
      this.add((POINTS[e.kind] || 250) * this.times);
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

// ---- Practice ---------------------------------------------------------------

class Spar {
  constructor(stage, { foe, at = { x: 0, y: 0, z: -4 } }) {
    Object.assign(this, { stage, foe, at, wait: 0.9, wins: 0, hits: 0, catches: 0, tier: 1 });
  }

  call(foe, tier = this.tier) {
    const { stage } = this;
    this.foe = foe;
    this.tier = tier;
    this.wins = this.hits = this.catches = 0;
    for (const f of stage.foes) f.dead = true;
    stage.clearShots();
    stage.boss = null;
    this.wait = 0.5;
  }

  tick(dt) {
    const { stage, at } = this;
    const h = stage.hero;
    if (h.hp > 0 && h.hp < h.max && !(h.inv > 0)) h.hp = h.max;
    if (stage.foes.some((f) => !f.dead)) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    const o = typeof this.foe === 'string' ? { kind: this.foe } : this.foe;
    const foe = makeFoe({ yaw: 0, ...o, x: at.x + (o.x || 0), y: at.y + (o.y || 0), z: at.z + (o.z || 0), extra: { tier: this.tier } });
    foe.born = stage.time;
    foe.pay = 0;
    if (foe.solid) stage.solids.push(foe.solid);
    stage.foes.push(foe);
    this.wait = 1.4;
  }

  event(e) {
    if (e.type === 'ko' || e.type === 'bossKO') this.wins++;
    else if (e.type === 'hurt') this.hits++;
    else if (e.type === 'catch') this.catches++;
  }

  view() {
    const { foe, tier, wins, hits, catches } = this;
    return { kind: 'spar', foe: foe.kind || foe, tier, wins, hits, catches };
  }
}

// ---- Rescue -----------------------------------------------------------------

class Rescue {
  constructor(stage, { need, places = [] }) {
    Object.assign(this, { stage, need, places, open: false });
    for (const s of stage.solids) if (s.gate) s.on = false;
  }

  tick() {
    if (this.open || this.stage.freed < this.need) return;
    this.unlock();
    const h = this.stage.hero;
    this.stage.emit({ type: 'gateOpen', x: h.x, y: h.y, z: h.z, power: this.need });
  }

  unlock() {
    this.open = true;
    for (const s of this.stage.solids) if (s.gate) s.on = true;
  }

  save() {
    return { open: this.open };
  }

  load(k) {
    if (k?.open) this.unlock();
  }

  view() {
    const { stage, need, open, places } = this;
    return { kind: 'rescue', need, freed: stage.freed, open, place: places[stage.camera.zone] || '' };
  }
}

export const RULES = { journey: Journey, arena: Arena, spar: Spar, rescue: Rescue };

export const makeRules = (stage, data) => new RULES[data?.kind || 'journey'](stage, data || {});
