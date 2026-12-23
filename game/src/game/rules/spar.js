// Practice sends the same bully until Pip has had enough.
import { sendHome } from '../hero/mitts.js';
import { setState } from '../hero/body.js';
import { makeFoe } from '../foes/roster.js';
import { Given } from './given.js';

// The King wants the middle of the floor, and ropes that fit on it.
const BY = { king: { z: 4, arena: 8.4 } };
const HOLDING = new Set(['sling', 'tug', 'ride', 'zip', 'press']);

export class Spar {
  constructor(stage, { foe, tier = 1, at = { x: 0, y: 0, z: -4 } }) {
    Object.assign(this, { stage, foe, at, wait: 0.9, wins: 0, hits: 0, catches: 0, tier, given: new Given() });
  }

  call(foe, tier = this.tier) {
    const { stage } = this;
    this.foe = foe;
    this.tier = tier;
    this.wins = this.hits = this.catches = 0;
    stage.clearShots();
    for (const f of stage.foes) f.dead = true;
    stage.boss = null;
    // Whatever he was holding has just gone.
    const { hero: h } = stage;
    h.carry = null;
    sendHome(stage);
    if (HOLDING.has(h.state)) setState(h, 'air');
    this.wait = 0.5;
  }

  tick(dt) {
    const { stage, at } = this;
    const h = stage.hero;
    this.given.tick(h);
    if (h.hp > 0 && h.hp < h.max && !(h.inv > 0)) h.hp = h.max;
    if (stage.foes.some((f) => !f.dead)) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    const o = { ...(this.foe.kind ? this.foe : { kind: this.foe }), ...BY[this.foe.kind || this.foe] };
    const foe = makeFoe({ yaw: 0, ...o, x: at.x + (o.x || 0), y: at.y + (o.y || 0), z: at.z + (o.z || 0), extra: { tier: this.tier } });
    foe.born = stage.time;
    foe.pay = 0;
    if (foe.solid) stage.solids.push(foe.solid);
    stage.foes.push(foe);
    // The grip hangs outside his ropes.
    for (const g of stage.grips) g.dead = g.off = !!foe.arena;
    this.wait = 1.4;
  }

  event(e) {
    if (e.type === 'ko' || e.type === 'bossKO' || this.given.back(e)) this.wins++;
    else if (e.type === 'hurt') this.hits++;
    else if (e.type === 'catch') this.catches++;
  }

  view() {
    const { foe, tier, wins, hits, catches } = this;
    return { kind: 'spar', foe: foe.kind || foe, tier, wins, hits, catches };
  }
}
