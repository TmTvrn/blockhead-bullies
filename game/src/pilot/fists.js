// Fighting: whom to hit, how to open somebody who is guarding himself, and what
// to do about the three hires.
import { OFF, UP, small } from '../game/hero/aim.js';
import { HIRE, ballComing, netComing, shoutComing } from './eyes.js';
import { Hands } from './hands.js';

const { sin, cos, hypot, abs, min, max } = Math;
// How far he stays off a boss who is busy.
const ROUND = { spin: 5.6, tantrum: 7, wind: 4.6 };
const FOOLED = new Set(['stun', 'returned', 'hooded', 'down']);

export class Fists extends Hands {
  // The way he plays when somebody watches: never the same blow twice.
  show = false;
  // Which way round a boss.
  turn = 1;

  foe(kind, x, z, r = 9) {
    return this.s.foes.find((f) => f.kind === kind && !f.dead && !f.taxi && hypot(f.home.x - x, f.home.z - z) < r);
  }

  // Everyone within reach of a point, until nobody is left.
  * clear(x, z, r = 9, limit = 40) {
    const { s } = this;
    const end = s.time + limit;
    const next = () => s.foes.find((f) => !f.dead && !f.sleep && !f.line && !f.patrol && !f.taxi && f.kind !== 'thud' && hypot(f.home.x - x, f.home.z - z) < r);
    for (let foe = next(); foe; foe = next()) {
      if (s.time > end) this.fail(`could not beat ${foe.kind}`);
      yield* this.duel(foe);
    }
    yield* this.wait(0.25);
  }

  * duel(foe, over = () => foe.dead, limit = 30) {
    const { s, h } = this;
    const end = s.time + limit;
    const often = this.often();
    while (!over()) {
      if (h.hp <= 0) this.fail(`lost to ${foe.kind}`);
      if (s.time > end) this.fail(`${foe.kind} would not go down`);
      if (!this.react() && foe.phase !== 'edge' && !(this.show && this.swagger(foe))) this.fight(foe, often);
      yield;
    }
  }

  // One look at him, one decision.
  fight(foe, often) {
    const { s, h, keys } = this;
    const { kind, phase } = foe;
    const d = this.gap(foe);
    const busy = phase === 'wind' || phase === 'strike';
    const range = kind === 'timber' ? min(4.8, foe.length + 1.4) : 4.4 + foe.r * 0.5;
    if (h.carry) {
      this.to(foe.x, foe.z, 0.3);
      if (h.fetch <= 0) keys.hand = true;
    } else if (kind === 'bomb') this.take(foe, 0.8);
    else if (kind === 'blockade' && foe.extra.door) {
      // He only counts as open from the front, knob first.
      if (busy) return;
      if (s.focus === foe.grab && d < 5) keys.hand = true;
      else this.to(foe.x + sin(foe.yaw) * 3.4, foe.z + cos(foe.yaw) * 3.4, 0.8);
    } else if (kind === 'king' && phase === 'wind' && foe.mode === 'lane' && !h.charged) {
      // His lane follows Pip and ends on him. Stand there and catch it.
    } else if (kind === 'saw' && busy && !foe.patrol) {
      // Let him come. Reflexes do the rest.
    } else if (foe.open === false && !h.charged) this.tempt(foe, d);
    else if (d > range) this.stalk(foe);
    else {
      this.to(foe.x, foe.z, 0.32);
      if (d < range * 0.5 && kind !== 'bonk') this.retreat(foe, 0.6);
      if (!UP.has(s.focus?.kind) && s.focus?.kind !== 'knob' && often(0.13)) keys.hand = true;
    }
  }

  // His guard is up. Stay near enough to tempt him and clap the blow.
  tempt(foe, d) {
    const far = foe.big ? 3.6 : 3.2;
    if (foe.boss) this.circle(foe, ROUND[foe.phase] || 4.8, foe.phase === 'wind' ? 0.45 : 1);
    else if (d > far + 0.5) this.to(foe.x, foe.z, 0.9);
    else if (d < far - 0.7) this.retreat(foe, 0.8);
    else this.to(foe.x, foe.z, 0.05);
  }

  // Round and round a boss, never past the ropes.
  circle(foe, r, m) {
    const { h } = this;
    const { x, z } = foe.home;
    const d = this.gap(foe) || 1;
    const ox = (h.x - foe.x) / d;
    const oz = (h.z - foe.z) / d;
    const pull = max(-1, min(1, (r - d) * 0.7));
    const way = (turn) => ({ x: ox * pull + oz * turn, z: oz * pull - ox * turn });
    const free = (v) => hypot(h.x + v.x * 2.4 - x, h.z + v.z * 2.4 - z) < (foe.arena || 11) - 1.6;
    if (!free(way(this.turn)) && this.gap({ x, z }) > 4) {
      if (!free(way(-this.turn))) {
        this.to(x, z, m);
        return;
      }
      this.turn *= -1;
    }
    const v = way(this.turn);
    this.push(v.x, v.z, m);
  }

  // Picks up whoever is not looking and throws him at the next one, or jumps
  // and goes after his own fist. True if that is what he is doing.
  swagger(foe) {
    const { s, h, keys } = this;
    if (h.carry || !small(foe) || foe.ghost || abs(foe.y - h.y) > 1.6) return false;
    const d = this.gap(foe);
    if (h.state === 'air') {
      this.to(foe.x, foe.z);
      if (h.vy < 3 && d < 7.5 && !s.focus && !foe.doomed) this.lunge(0.3);
      return true;
    }
    if (h.state !== 'ground') return true;
    if (OFF.has(foe.phase) && d < 9 && s.foes.some((f) => f !== foe && !f.dead && !f.ghost && f.hp < 90 && abs(f.y - h.y) < 2 && this.gap(f) < 12)) {
      this.stalk(foe);
      keys.hand = d < 2.4;
      return true;
    }
    if (d > 7 || d < 2.6 || !this.ground(foe.x, foe.z, 1.7, 1.7)) return false;
    this.to(foe.x, foe.z);
    this.jump();
    return true;
  }

  // ---- The three hires ------------------------------------------------------------

  // One of the three, or somebody next to them: his own shout, ball or net first,
  // fists for what is left. With nobody watching the fists have to do.
  * fool(kind, x, z, limit = 9) {
    const { s } = this;
    const foe = this.foe(kind, x, z, 2);
    if (!foe) return;
    const far = HIRE[kind];
    const end = s.time + (this.show && far ? limit : 0);
    const out = () => foe.dead || foe.doomed;
    while (!out() && !FOOLED.has(foe.phase) && s.time < end) {
      if (!this.answer() && !this.react() && this.settle(foe, far)) this.face(foe);
      yield;
    }
    // Under his own net he does not need any help.
    while (!out() && foe.phase === 'hooded') {
      if (!this.answer() && !this.react() && this.gap(foe) < 2.4) this.retreat(foe);
      yield;
    }
    const duel = this.duel(foe, out);
    while (!duel.next().done) {
      this.answer();
      yield;
    }
    yield* this.wait(0.25);
  }

  // Shouts are clapped back, balls punched back, nets stepped round and pulled.
  answer() {
    const { s, h, keys } = this;
    if (h.state !== 'ground' && h.state !== 'air' || h.carry) return false;
    for (const f of s.foes) {
      if (!HIRE[f.kind] || f.dead || f.doomed) continue;
      if (f.kind === 'oi') {
        if (h.clapWait > 0 || !shoutComing(f, h)) continue;
        keys.clap = true;
        keys.hand = false;
        return true;
      }
      if (f.kind === 'conk') {
        if (!ballComing(f, h, 1.6)) continue;
        // It comes from above: too early and the fist goes under it.
        this.face(f);
        if (f.p > 0.5) this.lunge(0.07);
        return true;
      }
      if ((f.phase === 'wind' && f.p > 0.6 || f.phase === 'strike') && netComing(f, h, 2)) {
        this.aside(f);
        return true;
      }
      if (this.pull(f)) return true;
    }
    return false;
  }

  // Yoink's own net, while he is still looking for what he caught.
  pull(f) {
    if (f.phase !== 'recover' || this.gap(f) >= 5) return false;
    this.to(f.grab.x, f.grab.z, 0.5);
    this.keys.hand = this.s.focus === f.grab;
    return true;
  }
}
