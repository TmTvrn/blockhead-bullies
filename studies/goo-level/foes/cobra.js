// Cobra: a coil of blue and brass with two soaked sponges for a hood. Whatever is in them comes out of the fangs. He aims at a spot, not
// at a person, and leaves a puddle. Upright he shows his face. While he spits, and after it, his head hangs low and the brass cups of his
// two fangs hang beside it: from the front corners a fist finds a fang, knock one off, half a cobra; both, a long polite hose. Straight from the front,
// or out of a jump, it finds his face. So the player chooses, by where he stands.
// His hood is two sponges full of the stuff. Who lands on it while he fills his cheeks wrings them out over his own chin: nothing left to spit, and he is dizzy.
//   extra.aim { x, z, r }  where it will land     extra.puddle { x, z, r, t }  mode 'low' while his head hangs     extra.wet [left, right] 0..1 what is left of each fang
import { Bully, inDisc } from './kit.js';

const { sin, cos, max, min, PI } = Math;

export class Cobra extends Bully {
  constructor(k, at, o) {
    const low = () => this.phase === 'strike' || this.open;
    super(
      k,
      {
        kind: 'cobra',
        body: 'cobra',
        stand: 'bomb',
        hp: 10,
        size: 1.2,
        r: 1.0,
        h: 3.4,
        aimY: 1.8,
        toolY: 1.8,
        faceY: 2.7,
        sight: 10,
        weight: 3,
        fixed: true,
        pay: 5,
        gawk: 3.4,
        mounts: {
          left: { at: PI / 3, wide: 0.72, low: 2.35, hp: 4, open: low },
          right: { at: -PI / 3, wide: 0.72, low: 2.35, hp: 4, open: low },
        },
      },
      at,
      o,
    );
    Object.assign(this.extra, {
      wet: [1, 1],
      aim: { x: at[0], z: at[2], r: 1.3 },
      puddles: [0, 1].map(() => ({ x: 0, y: at[1], z: 0, r: 0, t: 9 })),
    });
    this.next = 0;
    k.thing({
      view: 'spit',
      at: this,
      foe: this,
      range: 40,
      tick: (_, dt) => this.pools(dt),
      danger: (h) => !this.beaten && this.gap(h) < 6,
    });
  }
  get lag() {
    return 0.3;
  }
  onMount(s, m, n, b) {
    const i = m.name === 'left' ? 0 : 1;
    this.extra.wet[i] = max(0, m.hp / m.full);
    this.L.emit('squirt', {
      x: b.x,
      y: b.y,
      z: b.z,
      from: { x: b.x, y: b.y, z: b.z },
      to: { x: b.x + sin(b.yaw) * 2.2, y: this.y, z: b.z + cos(b.yaw) * 2.2 },
      yaw: b.yaw,
      n: 0.5,
      time: 0.45,
    });
  }
  on_idle(s, dt, h) {
    this.turn(this.toward(h), 2.4, dt);
    this.move = 0;
    if (this.p >= 1 && this.gap(h) < 8.5 && Math.abs(h.y - this.y) < 2.5 && s.mayAttack(this)) {
      this.tell(s, 1.35);
      this.extra.aim.r = this.mounts.some((m) => m.off) ? 0.95 : 1.35;
    }
  }
  on_wind(s, dt, h) {
    if (this.p < 0.6) {
      this.turn(this.toward(h), 4, dt);
      this.extra.aim.x = h.x;
      this.extra.aim.z = h.z;
    }
    if (this.p >= 1) {
      this.go('strike', 1.1);
      this.done = false;
      this.L.emit('spit', {
        x: this.x,
        y: this.y + 1.9,
        z: this.z,
        yaw: this.yaw,
        to: { ...this.extra.aim, y: this.y },
      });
    }
  }
  on_strike() {
    const a = this.extra.aim;
    if (!this.done && this.age > 0.3) {
      this.done = true;
      const p = this.extra.puddles[this.next++ % 2];
      Object.assign(p, { x: a.x, z: a.z, r: a.r, t: 0 });
      this.L.emit('plop', { x: a.x, y: this.y, z: a.z });
    }
    if (this.p >= 1) {
      this.mode = 'low';
      this.go('recover', 2.3);
    }
  }
  // Landed on: a hood is a sponge, and a sponge gives back what is in it.
  stomp(s) {
    if (this.phase === 'wind' || (this.phase === 'strike' && !this.done)) {
      this.done = true;
      this.mode = '';
      this.taken = 0;
      this.peace = 0;
      this.go('stun', 3.2);
      this.flash = 0.6;
      const y = this.y + 2.9;
      for (const d of [-1, 1])
        this.L.emit('squirt', {
          x: this.x,
          y,
          z: this.z,
          from: { x: this.x + cos(this.yaw) * d * 0.9, y, z: this.z - sin(this.yaw) * d * 0.9 },
          to: {
            x: this.x + sin(this.yaw) * 1.5 + cos(this.yaw) * d * 1.3,
            y: this.y,
            z: this.z + cos(this.yaw) * 1.5 - sin(this.yaw) * d * 1.3,
          },
          yaw: this.yaw,
          n: 0.8,
          time: 0.5,
        });
      this.L.emit('squish', { x: this.x, y, z: this.z, power: 1.5 });
      s.emit({ type: 'stun', kind: 'cobra', x: this.x, y: this.y + this.h, z: this.z });
    }
    return { height: 2.2, power: 1 };
  }
  on_recover() {
    if (this.p >= 1) {
      this.mode = '';
      this.go('rest', 0.8);
    }
  }
  on_stun() {
    if (this.p >= 1) this.go('rest', 0.4);
  }
  pools(dt) {
    const s = this.L.s;
    const h = s.hero;
    for (const p of this.extra.puddles) {
      p.t += dt;
      const r = p.r * min(1, p.t < 2.2 ? 1 : 1 - (p.t - 2.2) / 0.6);
      if (r > 0.2 && p.t < 2.8 && h.y < p.y + (p.t < 0.35 ? 1.4 : 0.2) && inDisc(h, p.x, p.y, p.z, r - 0.3))
        s.blow({ x: p.x, z: p.z }, { push: 7, clap: false });
    }
  }
  marks(m) {
    if (this.phase === 'wind' || (this.phase === 'strike' && !this.done)) {
      const a = this.extra.aim;
      m.disc(a.x, this.y, a.z, a.r, {
        p: this.phase === 'wind' ? this.p : 1,
        locked: this.phase === 'strike' || this.p > 0.6,
      });
    }
  }
}
export const cobra = (k, at, o) => new Cobra(k, at, o);
