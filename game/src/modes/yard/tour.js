// How the pilot fights in the yard: whoever is worth hitting next, for as long
// as he stays worth it.
import { OFF, small } from '../../game/hero/aim.js';
import { HIRE } from '../../pilot/eyes.js';
import { busy, trapped, watch } from './watch.js';

const { abs, min, sign } = Math;
// In Practice everybody gets his turn, that is what it is for.
const TURN = { ...HIRE, boing: 3.4, bonk: 3.2, timber: 4, saw: 5, achoo: 6, blockade: 3.6 };
const SORRY = new Set(['recover', 'stun', 'down', 'hooded', 'die']);
// Nobody is waited for longer than this.
const PATIENCE = 7;

class Brawl {
  constructor(p, { fair = false } = {}) {
    this.p = p;
    // Everybody has his go before he is hit. The three hires always do: they
    // are fools for a bit of patience.
    this.fair = fair;
    this.turns = fair ? TURN : HIRE;
    this.met = new Map();
    this.prey = null;
    // Off to the yarn: the edge is where he wants to go.
    this.loose = false;
  }

  // Still to have his go.
  shy(f) {
    const { time } = this.p.s;
    if (!this.met.has(f)) this.met.set(f, time);
    return !!this.turns[f.kind] && !SORRY.has(f.phase) && time - this.met.get(f) < PATIENCE;
  }

  // Close, open and dangerous come first. Nobody is worth a walk off the deck.
  pick() {
    const { p } = this;
    let best = null;
    let low = Infinity;
    for (const f of p.s.foes) {
      if (f.dead || f.doomed || f.ghost || f.hp >= 90) continue;
      let v = p.gap(f);
      if (f.kind === 'bomb') v -= 3;
      // Him first, while his friends are still there to share it.
      if (HIRE[f.kind]) v -= this.shy(f) ? 6 : 1.5;
      if (trapped(p, f)) v += 9;
      if (OFF.has(f.phase) || f.phase === 'recover') v -= 2;
      if (f.phase === 'edge') v += 20;
      if (abs(f.y - p.h.y) > 3) v += 8;
      if (f === this.prey) v -= 2.5;
      if (v < low) {
        low = v;
        best = f;
      }
    }
    this.prey = best;
    return best;
  }

  // In front of him, at the distance he likes, until he tries.
  * tempt(foe) {
    const { p } = this;
    const far = this.turns[foe.kind];
    while (!foe.dead && !foe.doomed && this.shy(foe) && p.s.status === 'live' && p.h.hp > 0) {
      if (!p.react() && p.settle(foe, far)) p.to(foe.x, foe.z, 0.05);
      yield;
      if (this.pick() !== foe) return;
    }
  }

  * bout(foe) {
    const { s, h } = this.p;
    const from = s.time;
    const over = () => foe.dead || foe.doomed || foe.phase === 'last' || s.status !== 'live'
      || !foe.boss && s.time - from > 1.2 && h.state === 'ground' && !h.carry && !busy(foe) && this.pick() !== foe;
    yield* this.p.duel(foe, over, foe.boss ? 300 : 24);
  }

  // Down to his last beads he goes for the yarn on the step, and comes back.
  * mend({ x, z }) {
    const { p } = this;
    const inside = x - sign(x) * 4.4;
    this.loose = true;
    yield* p.walk(inside, z, { near: 0.7, limit: 3 });
    yield* p.leap(x, z, { early: 4, limit: 3 });
    yield* p.leap(inside - sign(x) * 1.5, z, { still: true, limit: 3 });
  }

  // While nobody is there: to the middle, or to the side of whatever is in it.
  idle() {
    const { p } = this;
    const { s, h, keys } = p;
    p.react();
    if (h.carry) keys.hand = h.fetch <= 0;
    // Somebody has to stand under a Thud, or he never falls for it.
    const thud = this.fair && s.foes.find((f) => f.kind === 'thud' && f.phase === 'idle');
    const to = thud || { x: 0, z: s.mallets.some((m) => !m.dead) ? 5.6 : 3.4 };
    if (p.gap(to) > 0.5) p.to(to.x, to.z, min(1, p.gap(to) * 0.6));
  }

  // The next thing worth doing about somebody.
  go(foe) {
    const { s, h } = this.p;
    const yarn = h.hp < 4 && !h.carry && h.state === 'ground' && !s.boss && s.yarns.find((y) => !y.taken);
    if (yarn) return this.mend(yarn);
    return this.shy(foe) && !h.carry ? this.tempt(foe) : this.bout(foe);
  }

  * fights() {
    const { p } = this;
    const { s, h } = p;
    while (s.status === 'live') {
      const foe = this.pick();
      if (h.state === 'sling') p.keys.handHeld = h.stretch < 0.97;
      else if (foe && (foe.awake || foe.floor || foe.boss || foe.kind === 'imp' || foe.y < 1)) {
        p.show = small(foe) && s.rails.every((r) => r.dead) && s.mallets.every((m) => m.dead);
        try {
          yield* this.go(foe);
        } catch (e) {
          // One he cannot get at is no reason to go home.
          if (h.hp <= 0) throw e;
        }
        this.loose = false;
        if (s.status !== 'live') return;
      } else this.idle();
      yield;
    }
  }

  // A last look at the buttons before they are pressed.
  * play() {
    const { p } = this;
    const { h } = p;
    const fights = this.fights();
    while (!fights.next().done) {
      if (h.state === 'ground' && h.y > 2.4) this.climbDown();
      else if (h.state === 'ground' || h.state === 'air') watch(p, this);
      yield;
    }
  }

  // From the ledge, or from somebody's head.
  climbDown() {
    const { p } = this;
    const back = p.h.z < -9;
    p.to(0, back ? 0 : 4);
    p.keys.jump = p.keys.jumpHeld = back;
  }
}

export function* brawl(p) {
  p.mark('the yard');
  yield* new Brawl(p).play();
  yield* p.until(() => p.s.status === 'win', 8, 'the yard is not won');
}

// Practice never ends.
export function* lesson(p) {
  p.mark('practice');
  yield* new Brawl(p, { fair: true }).play();
}
