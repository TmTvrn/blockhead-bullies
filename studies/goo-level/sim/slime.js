// Slime: a level surface inside an outline. It only ever moves slowly and says so before.
//   new Pool({ poly: [[x, z], ...] | r, x, z | w, d, x, z,  y, deep, over, high })
//   high: the highest it can come. Ground below that is no safe place to come back to.
//   The twin: stand still beside slime for a while and it makes itself a hero of goo who apes you, a blink late and the wrong way round. L.twin says how he stands.
//   He waves, he claps (clap back three times: beads), he hops when you hop, a fist makes him burst, then he peeps out and comes again. He is only a joke:
//   nothing solid, never near a bully, never in the way of a fist that means a sponge, and gone as soon as you go.
//   Events: twin { act: 'rise' 'sink' 'clap' 'hop' 'burst' 'peep' 'gift', x, y, z }
//   pool.to(y, seconds)   rises or sinks there      pool.breathe({ low, high, rest, rise, stay, fall })   does it for ever; pool.phase says what it does now, pool.p how far (0..1)
import { ease } from '../../../game/src/core/math.js';
const { hypot, abs, sin, cos, min, max, atan2, round, PI } = Math;
export class Pool {
  constructor(o) {
    Object.assign(this, { deep: 8, over: 40, vy: 0, on: true, phase: 'still', p: 0, calm: 1 }, o);
    this.y0 = this.y;
    if (this.poly) {
      const xs = this.poly.map((p) => p[0]),
        zs = this.poly.map((p) => p[1]);
      this.x = (Math.min(...xs) + Math.max(...xs)) / 2;
      this.z = (Math.min(...zs) + Math.max(...zs)) / 2;
      this.w = Math.max(...xs) - Math.min(...xs);
      this.d = Math.max(...zs) - Math.min(...zs);
    }
  }
  inside(x, z) {
    if (this.r) return hypot(x - this.x, z - this.z) < this.r;
    if (abs(x - this.x) > this.w / 2 || abs(z - this.z) > this.d / 2) return false;
    if (!this.poly) return true;
    let odd = false;
    for (let i = 0, p = this.poly, j = p.length - 1; i < p.length; j = i++)
      if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0])
        odd = !odd;
    return odd;
  }
  to(y, time) {
    this.go = { from: this.y, y, time, t: 0 };
    this.wave = null;
    this.high = undefined;
  } // for good: it no longer rises, so what it leaves dry is no danger
  breathe(o) {
    this.wave = { rest: 4, rise: 5, stay: 3, fall: 5, t: 0, ...o };
    this.high = o.high;
    return this;
  }
  tick(L, dt) {
    if (L.pools[0] === this) {
      if (L.twin?.home !== this) L.twin = new Twin(this);
      L.twin.tick(L, dt);
    }
    const was = this.y;
    if (this.go) {
      const g = this.go;
      g.t += dt;
      this.p = ease(g.t / g.time);
      this.y = g.from + (g.y - g.from) * this.p;
      if (g.t >= g.time) {
        this.go = null;
        this.phase = 'still';
      }
    } else if (this.wave) {
      const w = this.wave,
        all = w.rest + w.rise + w.stay + w.fall,
        old = this.phase;
      w.t = (w.t + dt) % all;
      let t = w.t;
      if (t < w.rest) {
        this.phase = 'low';
        this.p = t / w.rest;
        this.y = w.low;
      } else if ((t -= w.rest) < w.rise) {
        this.phase = 'rise';
        this.p = t / w.rise;
        this.y = w.low + (w.high - w.low) * ease(this.p);
      } else if ((t -= w.rise) < w.stay) {
        this.phase = 'high';
        this.p = t / w.stay;
        this.y = w.high;
      } else {
        this.phase = 'fall';
        this.p = (t - w.stay) / w.fall;
        this.y = w.high + (w.low - w.high) * ease(this.p);
      }
      if (this.phase !== old) L.emit('tide', { x: this.x, y: this.y, z: this.z, phase: this.phase, pool: this.id });
    }
    this.vy = (this.y - was) / dt;
  }
}

const N = 48,
  W = 8,
  LATE = 0.26,
  turn = (a) => atan2(sin(a), cos(a));
export class Twin {
  // up 0..1 how far he is out (springy), low = where the slime is, y = his soles, hop = metres above that, wob = sideways, hands[2] = [side, up, forward] of his own
  constructor(home) {
    Object.assign(this, {
      home,
      phase: 'none',
      age: 0,
      still: 0,
      up: 0,
      uv: 0,
      x: 0,
      y: 0,
      z: 0,
      low: 0,
      yaw: 0,
      hop: 0,
      wob: 0,
      wv: 0,
      base: 0,
      claps: 0,
      given: false,
      gifts: 0,
      giftAt: 0,
      own: 0,
      wave: 0,
      clap: 0,
      rest: 0,
      lastClap: 9,
      pool: null,
      hands: [
        [0, 0, 0],
        [0, 0, 0],
      ],
      ring: new Float32Array(N * W),
      at: 0,
      seen: 0,
    });
    this.target = {
      x: 0,
      y: 0,
      z: 0,
      r: 0.6,
      h: 1.5,
      vx: 0,
      vz: 0,
      minor: true,
      dead: false,
      kind: 'goo',
      hit: (s, b) => {
        this.go('burst');
        this.uv = 0;
        this.burstYaw = b.yaw;
        s.emit({ type: 'hit', kind: 'goo', x: b.x, y: b.y, z: b.z, yaw: b.yaw, power: b.dmg });
        return 'hit';
      },
    };
  }
  get on() {
    return this.phase !== 'none';
  }
  go(phase) {
    this.phase = phase;
    this.age = 0;
    const act = { rise: 'rise', sink: 'sink', burst: 'burst', peep: 'peep' }[phase];
    if (act) this.say(act);
  }
  say(act) {
    this.L.emit('twin', {
      act,
      x: this.x,
      y: act === 'rise' || act === 'sink' || act === 'peep' ? this.low : this.y + 1,
      z: this.z,
      pool: this.pool,
      yaw: this.burstYaw ?? 0,
    });
  }
  // A free place in the slime beside or behind him as the camera sees it: nothing near it, nothing over it.
  find(L, h) {
    const cam = L.camera.yaw + PI;
    for (const r of [3.2, 4, 5, 6])
      for (const a of [0.95, -0.95, 0.6, -0.6, 1.3, -1.3, 0.25, 1.7, -1.7]) {
        const x = h.x + sin(cam + a) * r,
          z = h.z + cos(cam + a) * r,
          p = L.poolAt(x, h.y + 0.5, z);
        if (!p || p.on === false || p.go || h.y - p.y < -0.2 || h.y - p.y > 6.5) continue;
        let ok = true;
        for (let i = 0; i < 6 && ok; i++) ok = p.inside(x + 1.1 * sin(i * 1.047), z + 1.1 * cos(i * 1.047));
        if (!ok) continue;
        for (const s of L.solids)
          if (
            s.on !== false &&
            s.top > p.y - 0.3 &&
            s.top - s.depth < h.y + 2.6 &&
            abs(s.x - x) < s.reach + 1.1 &&
            abs(s.z - z) < s.reach + 1.1 &&
            s.probe(x, z) < 1
          ) {
            ok = false;
            break;
          }
        for (let i = 1; i < 6 && ok; i++)
          if (L.s.wallAt(x + ((h.x - x) * i) / 6, h.y + 1.2, z + ((h.z - z) * i) / 6)) ok = false;
        if (ok) {
          Object.assign(this, { x, z, pool: p, low: p.y, y: h.y - 0.05 });
          return true;
        }
      }
    return false;
  }
  tick(L, dt) {
    this.L = L;
    const s = L.s,
      h = s?.hero;
    if (!h) return;
    const me = L.me,
      calm = h.state === 'ground' && hypot(h.vx, h.vz) < 0.5,
      danger = L.foes.some((f) => !f.dead && !f.helper && hypot(f.x - h.x, f.z - h.z) < 15 && abs(f.y - h.y) < 9);
    if (h.state === 'ground') this.base = h.y;
    this.still = calm && !L.show ? this.still + dt : 0;
    this.age += dt;
    this.rest -= dt;
    if (this.phase === 'none') {
      this.up = 0;
      if (this.still > 2.6 && this.rest <= 0 && !danger) {
        this.rest = 1.1;
        if (this.find(L, h)) {
          this.go('rise');
          this.claps = 0;
          this.own = 0;
          this.uv = 0;
          this.ring.fill(0);
          for (let i = 0; i < N; i++) this.keep(h, me, i, false);
        }
      }
      if (!this.on) return;
    }
    // What he did, and what he did a blink ago.
    const c = (me.clapT ?? 9) < this.lastClap && (me.clapT ?? 9) < 0.1;
    this.lastClap = me.clapT ?? 9;
    this.at = (this.at + 1) % N;
    this.keep(h, me, this.at, c);
    const o = ((this.at - min(N - 1, round(LATE / dt)) + N) % N) * W,
      R = this.ring;
    const d = hypot(h.x - this.x, h.z - this.z),
      p = this.pool,
      out = this.phase === 'rise' || this.phase === 'play';
    this.low = p.y;
    this.y = max(this.y, p.y - 0.05);
    if (
      (this.phase === 'rise' || this.phase === 'play' || this.phase === 'peep') &&
      (d > 8.5 ||
        danger ||
        L.show ||
        p.go ||
        p.y > h.y + 0.3 ||
        abs(this.y - this.base) > 1.6 ||
        ['fall', 'dead', 'swing', 'zip', 'cable', 'press'].includes(h.state))
    )
      this.go('sink');
    if (this.phase === 'rise' && this.age > 0.9) this.go('play');
    if (this.phase === 'burst' && this.age > 2.6) this.go('peep');
    if (this.phase === 'peep' && this.age > 2.1) this.go('rise');
    if (this.phase === 'sink' && this.age > 0.7) {
      this.phase = 'none';
      this.rest = 2.5;
      return;
    }
    const want = this.phase === 'burst' || this.phase === 'sink' ? 0 : this.phase === 'peep' ? 0.3 : 1;
    this.uv += ((want - this.up) * (this.phase === 'sink' ? 60 : 85) - this.uv * 9) * dt;
    this.up = max(0, this.up + this.uv * dt);
    if (this.phase === 'burst') this.up = 0;
    this.yaw += turn(atan2(h.x - this.x, h.z - this.z) - this.yaw) * min(1, dt * 7);
    this.wv += (-this.wob * 90 - this.wv * 5) * dt;
    this.wob += this.wv * dt;
    const was = this.hop;
    this.hop = out ? max(0, R[o] * 0.9) : 0;
    if (was > 0.05 && this.hop <= 0.05) {
      this.uv -= 3.2;
      this.say('hop');
    }
    for (let i = 0; i < 2; i++) {
      const b = this.hands[i],
        q = o + 1 + (1 - i) * 3;
      b[0] = -R[q];
      b[1] = R[q + 1];
      b[2] = R[q + 2];
    } // his left is your right
    // Alone he waves now and then, and if nothing comes he claps three times, slowly: so you know what he likes.
    this.own =
      this.phase === 'play' && !R[o + 7] && this.hop < 0.05
        ? this.own + dt
        : R[o + 7] || this.hop > 0.05
          ? 0
          : this.own;
    const w = this.own % 9;
    this.wave = w > 1.2 && w < 3 ? min(1, (w - 1.2) * 4, (3 - w) * 4) : 0;
    this.clap = max(0, this.clap - dt * 3.4);
    if (this.phase === 'play')
      for (const t of [5, 5.6, 6.2])
        if (w >= t && w - dt < t) {
          this.clap = 1;
          this.say('clap');
        }
    if (R[o + 7] && out) {
      this.clap = 1;
      this.claps++;
      this.uv += 1.5;
      this.say('clap');
      if (this.claps >= 3 && !this.given) {
        this.given = true;
        this.gifts = 5;
        this.giftAt = 0.5;
        this.say('gift');
      }
    }
    if (this.gifts > 0 && (this.giftAt -= dt) < 0) {
      this.giftAt = 0.16;
      this.gifts--;
      if (L.beads < L.gems.length) L.beads++;
      L.emit('gem', { x: this.x, y: this.y + 1.9, z: this.z, n: L.beads });
      if (!this.gifts) L.emit('secret', { id: 'goo twin', x: this.x, y: this.y, z: this.z });
    }
    // Only a fist that is meant for him.
    if (
      this.phase === 'play' &&
      abs(turn(atan2(this.x - h.x, this.z - h.z) - h.yaw)) < 0.45 &&
      !L.sponges.some((q) => {
        if (!q.target) return false;
        const l = hypot(q.x - h.x, q.z - h.z) - q.r;
        return l < 2.5 || (l < 12 && abs(turn(atan2(q.x - h.x, q.z - h.z) - h.yaw)) < 0.7);
      })
    ) {
      const t = this.target;
      t.x = this.x;
      t.y = this.y + this.hop;
      t.z = this.z;
      s.targets.push(t);
    }
  }
  keep(h, me, i, clap) {
    const o = i * W,
      R = this.ring,
      c = cos(h.yaw),
      s = sin(h.yaw);
    R[o] = h.state === 'air' ? max(0, h.y - this.base) : 0;
    for (let k = 0; k < 2; k++) {
      const f = me.fists?.[k],
        x = (f?.x ?? h.x) - h.x,
        z = (f?.z ?? h.z) - h.z,
        q = o + 1 + k * 3;
      R[q] = max(-1.6, min(1.6, x * c - z * s));
      R[q + 1] = max(-0.4, min(2.4, (f?.y ?? h.y + 0.8) - h.y));
      R[q + 2] = max(-1, min(1.8, x * s + z * c));
    }
    R[o + 7] = clap ? 1 : 0;
  }
}
