// The bullies of this level. Everybody can survive: a punch damages the part it strikes.
//
//   import { punchy, cobra, slinger, helper } from '../sim/foes/index.js';
//   const p = k.add(punchy(k, [26, 43, -84], { yaw: -Math.PI / 2, id: 'punchy3' }));      also: sight, tier (2 = quicker), pay (beads), duty (slinger)
//   p.beaten       true as soon as he is no danger any more, burst OR surrendered. Open your gate with this, not with p.dead
//   k.add(helper(k, 'punchy3', [12, 55, -90], { yaw: 0, job: 'crank', body: 'punchy' }))
//                  the same fellow later, with his dents, doing something kind there. Only if the player let him live. He is never seen
//                  arriving. h.here says whether he is there. ALWAYS leave another way if he is not: he may only make it easier or funnier.
//                  He works (the body plays 'helps') and, when he sees his old friend, he greets him (4 s, 'waves'; the saw has only his wheels). Who comes
//                  close for the first time gets a heart and three beads from him. Options: size, yaw, greet: how far he sees (30), look: false (never turns),
//                  unseenFrom: he turns up only while the hero is further away than this (16), work(L, f, dt): something of your own every step,
//                  arrive(L, f). f.greeting is true while he waves, f.p runs from 0 to 1 over the 4 s of either act. Events: helper { foe }, gift { foe }.
//                  Bodies: saw (two Ferris wheels), cobra (lies down as a stair and a slide), slinger (lobs parcels), squeezer (presses berries), guzzler, punchy.
// Whoever has fallen or died gets three seconds of peace from all of them (`calm`); after a death they are back at home and asleep, bosses only calm down.
//
// How a fight goes: idle -> notice -> wind (at least .7 s, his mark lies on the floor) -> strike -> recover (now!) and stun when clapped.
//   Shut (idle, wind, strike, back): he goes on with what he is doing. The first fist of a round leaves a scratch, the others bounce off him: clink.
//   Open (recover, stun, laughing at somebody): every fist counts, until he has had `patience` of them. Then ouch, he hops back and nobody can hurry him.
//   A caught blow that comes back, or anything thrown at him, counts three and breaks through everything, also through his wind-up.
// Parts: every bully has a core (the face) and mounts (what holds the weapon). Which one is struck depends on where the fist lands: from the
// side or the front, and for the tall ones from the floor or out of a jump (`toolY`, `faceY`: where fists go then).
//   core 0   -> cracks, bursts                                          events: ko (the game's; bosses: bossKO)
//   mounts 0 -> weapon gone -> 'act' disarmed -> phase 'surrender'      events: disarmed { foe, part }, surrender { foe }
//   either way: beaten { foe, how: 'burst' | 'friend' | 'lost' }
// Surrender: he covers his face. extra.peek 0..1 is how far he has dared to look; it rises while nobody is near and drops at every fist.
// For the picture: phase, p, move, flash, mode, extra { from, peek, off: { mount: true }, dents 0..1, act } as in the game's foes.
// L.flags.survivors[id] = { id, body, stand, dents }     L.flags.incidents counts silently (game/docs/DESIGN_V3.md, page 1). Never show it.
import { Foe } from '../../../../game/src/game/foes/foe.js';
import { floorAt } from '../../../../game/src/game/course/solids.js';
import { wrapAngle } from '../../../../game/src/core/math.js';
import { sendHome } from '../../../../game/src/game/hero/mitts.js';
export { inDisc, inLane, ahead, beside } from '../../../../game/src/game/foes/base/reach.js';
// `gawk`: seconds he looks at his empty hands before he gives up.
const { sin, cos, atan2, hypot, abs, min, max, PI } = Math,
  OPEN = new Set(['recover', 'stun', 'laugh', 'gasp', 'panic', 'fume', 'boast', 'vain']),
  under = {};

// Beads for a beaten bully come one after the other out of the place he stood on. Burst or friend: the same.
export const pay = (L, at, n) => {
  for (let i = 0; i < n; i++)
    L.later(0.25 + i * 0.07, () => {
      L.beads++;
      const a = i * 2.4;
      L.emit('gem', {
        x: at.x + sin(a) * 0.9,
        y: at.y + 1 + (i % 3) * 0.3,
        z: at.z + cos(a) * 0.9,
        n: L.beads,
        from: 'bully',
      });
      if (L.beads % 25 === 0 && L.s.hero.hp < L.s.hero.max) {
        L.s.hero.hp++;
        L.emit('heal', {});
      }
    });
};

export class Bully extends Foe {
  // mounts: { name: { at: angle from his nose, wide: half angle, hp, top?: only from above, open?: () => boolean } }
  constructor(k, defaults, [x, y, z], o = {}) {
    super(
      { weight: 1, pay: 4, pause: 0.6, mounts: {}, stand: 'saw', gawk: 2.6, patience: 3, ...defaults },
      { yaw: 0, ...o, x, y, z },
    );
    this.L = k.L;
    this.kit = k;
    this.beaten = false;
    this.over = false;
    this.taken = 0;
    this.scratched = false;
    this.id = o.id ?? `${this.body}${Math.round(x)}${Math.round(z)}`;
    this.mounts = Object.entries(this.mounts).map(([name, m]) => ({
      name,
      wide: 0.6,
      hp: 2,
      ...m,
      full: m.hp ?? 2,
      off: false,
    }));
    Object.assign(this.extra, { off: {}, peek: 0, dents: 0, act: '' });
    this.peace = 0;
    k.on('respawn', () => this.relent(false));
    k.on('restart', () => this.relent(true));
  }
  // Nobody is hit while he is still finding his feet. What this one had already taken, dents and lost weapons, stays as it is.
  relent(home) {
    if (this.over || this.dead || this.doomed) return;
    this.peace = 3;
    this.mood = null;
    if (!home || this.boss) return;
    const o = this.home;
    Object.assign(this, {
      x: o.x,
      y: o.y,
      z: o.z,
      yaw: o.yaw,
      vx: 0,
      vy: 0,
      vz: 0,
      awake: false,
      mode: '',
      taken: 0,
      scratched: false,
    });
    this.go('idle', 1);
  }
  calmly(dt) {
    this.peace -= dt;
    if (
      this.phase === 'wind' ||
      this.phase === 'strike' ||
      (this.phase === 'notice' && this.age + dt * 2 > this.time)
    ) {
      this.mode = '';
      this.go('idle', 1);
    } else if (this.phase === 'idle' || this.phase === 'rest') this.age = this.p = 0;
  }
  get numb() {
    return this.over || super.numb;
  }
  mountAt(b) {
    const a = wrapAngle(atan2(b.x - this.x, b.z - this.z) - this.yaw);
    let best = null,
      near = 9;
    for (const m of this.mounts) {
      if (m.off || (m.open && !m.open())) continue;
      if (m.low && (b.y > this.y + m.low || (b.kind === 'punch' && this.L.s.hero.y > this.y + 0.9))) continue;
      const d = abs(wrapAngle(a - m.at));
      if (d < m.wide && d < near) {
        near = d;
        best = m;
      }
    }
    return best;
  }
  get open() {
    return OPEN.has(this.phase) || (this.phase === 'idle' && !this.awake);
  }
  hit(s, b) {
    if (this.dead || this.ghost || this.over) return null;
    const heavy = b.big || b.kind === 'throw' || b.kind === 'boom',
      open = this.open,
      m = b.mount ?? (b.kind === 'boom' ? null : this.mountAt(b)),
      dumb = !m && this.guard?.(s, b);
    this.awake = true;
    this.peace = 0;
    this.extra.from = wrapAngle(b.yaw - this.yaw);
    if (b.dmg <= 0) return 'hit'; // the second fist of a big pair
    // Shut: he takes no notice, but he rings like a bell and rocks on his feet.
    if (dumb || (!open && !heavy && this.scratched)) {
      this.flash = max(this.flash, 0.55);
      this.shove(b, 1.2);
      s.emit({ type: 'clink', kind: this.kind, foe: this, x: b.x, y: b.y, z: b.z, yaw: b.yaw });
      this.onClink?.(s, b);
      return 'clink';
    }
    if (!open && !heavy) this.scratched = true;
    const n = heavy ? 3 : 1;
    this.flash = 1;
    s.freeze = max(s.freeze, heavy ? 0.09 : open ? 0.05 : 0.03);
    s.emit({
      type: 'hit',
      kind: this.kind,
      part: m?.name ?? 'core',
      foe: this,
      x: b.x,
      y: b.y,
      z: b.z,
      yaw: b.yaw,
      power: n,
    });
    this.shove(b, heavy ? 9 : open ? 3.4 : 2);
    this.taken += n;
    if (m) {
      m.hp -= n;
      this.onMount?.(s, m, n, b);
      if (m.hp <= 0) {
        m.off = true;
        this.extra.off[m.name] = true;
        this.extra.dents = min(1, this.extra.dents + 0.3);
        const all = this.mounts.every((o) => o.off);
        this.L.emit('disarmed', { foe: this, part: m.name, all, x: b.x, y: b.y, z: b.z, yaw: b.yaw });
        if (all) this.disarm(s);
        else if (this.onHalf?.(s, m) !== 'stay') {
          this.taken = 0;
          this.mode = '';
          this.go('ouch', 0.5);
        }
        return 'hit';
      }
    } else {
      this.hp -= n;
      this.extra.dents = max(this.extra.dents, 1 - this.hp / this.max);
      this.onCore?.(s, n, b);
      if (this.hp <= 0) {
        this.beaten = true;
        this.die(s, b);
        return 'hit';
      }
    }
    if (heavy || (open && this.taken >= this.patience)) this.enough(s);
    return 'hit';
  }
  shove(b, v) {
    v /= this.weight;
    this.vx = sin(b.yaw) * v;
    this.vz = cos(b.yaw) * v;
  }
  // Now he comes to his senses. ouch -> back (a hop away, nobody can hurry him) -> rest.
  enough(s) {
    this.taken = 0;
    this.mood = null;
    this.mode = '';
    this.go('ouch', 0.45);
    s.emit({ type: 'ouch', kind: this.kind, x: this.x, y: this.y + this.h, z: this.z });
  }
  emote(s, dt) {
    if (this.phase !== 'ouch') return super.emote(s, dt);
    if (this.p >= 1) {
      this.go('back', 0.8);
      this.taken = 0;
    }
  }
  on_back(s, dt, h) {
    this.turn(this.toward(h), 5, dt);
    if (!this.fixed && this.p < 0.6 && this.gap(h) < 4.5) this.walk(s, this.toward(h) + PI, 3.4, dt);
    if (this.p >= 1) this.go('rest', 0.25);
  }
  tell(s, time, mode) {
    this.taken = 0;
    this.scratched = false;
    super.tell(s, time, mode);
  }
  rig() {
    return this.phase === 'back' ? 'idle' : super.rig();
  }
  flinch() {} // see hit
  // Nobody is ever pushed over an edge, and who is bolted to the floor slides home again.
  settle(s, dt) {
    const { x, z } = this;
    super.settle(s, dt);
    if (this.fixed) {
      const k = min(1, dt * 6);
      this.x += (this.home.x - this.x) * k;
      this.z += (this.home.z - this.z) * k;
    } else if (
      !this.floor &&
      this.vy > -3 &&
      this.kept &&
      !floorAt(s.solids, this.x, this.z, this.y, 0.1, 0.5, under)
    ) {
      this.x = x;
      this.z = z;
      this.vx = this.vz = 0;
      super.settle(s, 0);
    }
    this.kept = !!this.floor;
  }
  // Somebody wrung a sponge out over him: he shakes himself, nothing more.
  drench() {
    if (this.dead || this.over) return;
    this.awake = true;
    this.flash = max(this.flash, 0.4);
    if (!this.big && (this.phase === 'idle' || this.phase === 'rest')) this.go('gasp', 0.8);
  }
  // The weapon is gone. Whatever was on its way to him turns round, and nobody aims at him any more.
  disarm(s) {
    if (this.over) return;
    this.over = this.beaten = this.ghost = this.doomed = true;
    this.mood = null;
    this.extra.act = 'disarmed';
    this.extra.peek = 0;
    this.vx *= 0.4;
    this.vz *= 0.4;
    this.go('act', this.gawk);
    s.buffer.hand = 0;
    s.hero.charged = 0;
    sendHome(s);
    (this.L.flags.survivors ??= {})[this.id] = {
      id: this.id,
      body: this.body,
      stand: this.stand,
      size: this.size,
      dents: max(0.35, this.extra.dents),
      x: this.x,
      y: this.y,
      z: this.z,
    };
    pay(this.L, this, this.pay);
    this.onOver?.(s, 'friend');
    this.L.emit('beaten', { foe: this, how: 'friend', x: this.x, y: this.y, z: this.z });
    this.since = 0;
    this.fists = 0;
    const swing = (e) => {
      const h = this.L.s.hero;
      if (
        this.dead ||
        this.since < this.gawk + 0.6 ||
        this.gap(h) > 5 ||
        abs(h.y - this.y) > 2 ||
        abs(wrapAngle(this.toward(h) + PI - e.yaw)) > 0.5
      )
        return;
      this.extra.peek = 0;
      this.scare = 0.9;
      this.flash = 0.5;
      if (++this.fists === 3) this.L.flags.incidents = (this.L.flags.incidents ?? 0) + 1;
    };
    this.kit.on('punch', swing);
    this.kit.on('double', swing);
  }
  burst(s) {
    if (this.dead) return;
    this.beaten = true;
    super.burst(s);
    pay(this.L, this, this.pay);
    this.onOver?.(s, 'burst');
    this.L.emit('beaten', { foe: this, how: 'burst', x: this.x, y: this.y, z: this.z });
  }
  tick(s, dt) {
    if (this.faceY) this.aimY = s.hero.y > this.y + 0.9 ? this.faceY : this.toolY; // out of a jump the fists go for his face
    if (!this.over) {
      if (this.peace > 0 && !this.doomed) this.calmly(dt);
      return super.tick(s, dt);
    }
    this.flash = max(0, this.flash - dt * 7);
    this.move = 0;
    this.since += dt;
    this.advance(dt);
    const h = s.hero,
      far = this.gap(h);
    this.settle(s, dt);
    if (this.dead) return;
    if (this.phase === 'act') {
      if (this.p >= 1) {
        this.go('surrender', 4);
        this.extra.act = 'surrender';
        this.L.emit('surrender', { foe: this, x: this.x, y: this.y + this.h * 0.6, z: this.z });
      }
      return;
    }
    this.scare = max(0, (this.scare ?? 0) - dt);
    const dare = this.scare > 0 ? -5 : far > 3 ? 0.45 : far < 2.2 ? -1.6 : 0;
    this.extra.peek = max(0, min(1, this.extra.peek + dare * dt));
    if (this.extra.peek > 0.5) this.turn(this.toward(h), 1.6, dt);
    // He goes his own way when nobody looks: a helper elsewhere may be him.
    if (far > 27 && this.since > 6 && !this.stays) {
      this.dead = true;
      this.away = true;
    }
  }
  // Over the edge: gone, but he climbs out somewhere. A bully that falls into the slime by himself costs nobody anything.
  lost(s) {
    if (this.over) {
      this.dead = this.away = true;
      return;
    }
    this.beaten = true;
    super.lost(s);
    this.L.emit('beaten', { foe: this, how: 'lost', x: this.x, y: this.y, z: this.z });
  }
  floorMark(m, x, z, r) {
    m.disc(x, this.y, z, r, { p: this.p, locked: this.p > 0.62 });
  }
}

// The survivor at work. See the top.
const WAVES = new Set(['cobra', 'slinger', 'squeezer', 'guzzler', 'punchy']),
  LOOP = 4;
export function helper(k, id, [x, y, z], o = {}) {
  const L = k.L,
    body = o.body ?? 'punchy',
    home = o.yaw ?? 0,
    sees = o.greet ?? 30;
  const f = {
    id: `helper-${id}`,
    kind: body,
    body,
    stand: o.stand ?? 'saw',
    size: o.size ?? { saw: 0.9, punchy: 1.2, cobra: 1.2, slinger: 1, squeezer: 1.3, guzzler: 1.7 }[body],
    x,
    y,
    z,
    vx: 0,
    vz: 0,
    yaw: home,
    r: 0.8,
    h: 2,
    hp: 1,
    phase: 'act',
    p: 0,
    move: 0,
    flash: 0,
    mode: '',
    extra: { act: 'helps', job: o.job ?? 'wave', off: {}, peek: 1, dents: 0.5, calm: true },
    dead: false,
    ghost: true,
    doomed: true,
    beaten: true,
    helps: true,
    here: false,
    unseen: true,
    job: o.job ?? 'wave',
    greeting: false,
    cheer: 0,
    mourn() {},
    top: () => y + 2,
    tick() {},
  };
  k.thing({
    at: f,
    always: true,
    tick(_, dt) {
      const h = L.s.hero,
        d = hypot(h.x - x, h.z - z);
      if (!f.here) {
        const who = L.flags.survivors?.[id];
        if (who && d > (o.unseenFrom ?? 16)) {
          const old = L.foes.find((b) => b.id === id);
          if (!old || old.dead || (old.over && hypot(h.x - old.x, h.z - old.z) > 24)) {
            if (old) old.dead = old.away = true;
            f.here = true;
            f.unseen = false;
            f.extra.dents = who.dents;
            L.flags.helpers = (L.flags.helpers ?? 0) + 1;
            o.arrive?.(L, f);
          }
        }
        return;
      }
      // He greets when he sees him, once in a while, and goes on working. One act always ends before the next begins.
      f.cheer -= dt;
      f.p += dt / LOOP;
      if (f.p >= 1) {
        f.p -= 1;
        const near = d < sees && abs(h.y - y) < 14,
          wave = near && f.cheer <= 0 && WAVES.has(body);
        f.greeting = wave;
        f.extra.act = wave ? 'waves' : 'helps';
        if (wave || (near && f.cheer <= 0)) {
          f.cheer = 13;
          L.emit('helper', { foe: f, x, y: y + 1.6, z });
        }
      }
      f.extra.job = f.greeting ? 'wave' : f.job;
      const a = o.look !== false && f.greeting ? atan2(h.x - x, h.z - z) : home;
      f.yaw += wrapAngle(a - f.yaw) * min(1, dt * (f.greeting ? 4 : 2.5));
      if (!f.gave && d < 4.2 && abs(h.y - y) < 2.5 && h.state === 'ground') {
        f.gave = true;
        if (h.hp < h.max) {
          h.hp++;
          L.emit('heal', {});
        }
        pay(L, f, 3);
        L.emit('gift', { foe: f, x, y: y + 1.4, z });
      }
      o.work?.(L, f, dt);
    },
  });
  return f;
}
