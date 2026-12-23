// Momentum. Rises while Pip keeps going, falls when he stops or gets hit.
// Doing the same thing twice counts for less than doing something new, so the
// best run is also the one that is most fun to watch.
import { FLOW } from '../tuning.js';

const { hypot, min, max } = Math;
const FEATS = {
  hit: 0.04, ko: 0.14, bossKO: 1, catch: 0.17, throw: 0.05, follow: 0.1, zip: 0.05, hook: 0.08, fling: 0.03,
  cable: 0.08, slingGo: 0.12, yank: 0.1, cageRip: 0.08, humFree: 0.18, marble: 0.01, bigMarble: 0.3,
};
// Both hands full or both feet waiting. Not his fault.
const BUSY = new Set(['sling', 'tug', 'fly', 'zip', 'swing', 'ride', 'hoist', 'press', 'win', 'rest']);

export class Flow {
  constructor(stage) {
    this.stage = stage;
    this.value = 0;
    // Feats in a row, for the counter on screen.
    this.combo = 0;
    this.tier = 0;
    this.calm = 0;
    this.last = '';
  }

  add(gain, name) {
    const { hero } = this.stage;
    const fresh = name === this.last ? 0.7 : 1.15;
    this.last = name;
    this.value = min(1, this.value + gain * fresh);
    // Reaching the top buys a moment to enjoy it.
    this.calm = this.value >= 1 ? FLOW.glory : max(this.calm, FLOW.grace);
    const was = this.tier;
    while (this.tier < 3 && this.value >= FLOW.up[this.tier]) this.tier++;
    if (this.tier > was) this.stage.emit({ type: 'flowUp', power: this.tier, x: hero.x, y: hero.y, z: hero.z });
  }

  drop(to) {
    const { hero } = this.stage;
    this.value = min(this.value, to);
    const was = this.tier;
    while (this.tier > 0 && this.value < FLOW.up[this.tier - 1] - FLOW.slack) this.tier--;
    if (this.tier < was) this.stage.emit({ type: 'flowDown', power: this.tier, x: hero.x, y: hero.y, z: hero.z });
  }

  event(e) {
    if (e.type === 'hurt') {
      this.calm = 0;
      this.combo = 0;
      this.drop(this.value * FLOW.hurt);
    } else if (e.type === 'fall' || e.type === 'dead') {
      this.calm = 0;
      this.combo = 0;
      this.drop(0);
    } else {
      // A head to step on is a feat. A spring that was bolted there is not.
      const gain = e.type === 'bounce' ? (e.power === 1 ? 0.06 : 0) : FEATS[e.type];
      if (!gain) return;
      if (e.type !== 'marble' && e.type !== 'hit') this.combo++;
      this.add(gain, e.type);
    }
  }

  tick(dt) {
    const h = this.stage.hero;
    this.calm = max(0, this.calm - dt);
    if (BUSY.has(h.state)) return;
    const v = hypot(h.vx, h.vz);
    if (h.state === 'cable') this.value = min(1, this.value + FLOW.ride * dt);
    else if (v > 5 && this.value < FLOW.jog) this.value = min(FLOW.jog, this.value + FLOW.run * dt);
    else if (!this.calm) {
      this.drop(max(0, this.value - (v < 2 ? FLOW.idle : FLOW.fade) * dt));
      if (this.value < 0.05) this.combo = 0;
    }
  }
}
