// The twin: stand still beside slime for a while and it makes itself a hero of goo who apes you, a blink late and the wrong way round. L.twin says how he stands.
// He waves, he claps (clap back three times: beads), he hops when you hop, a fist makes him burst, then he peeps out and comes again. He is only a joke:
// nothing solid, never near a bully, never in the way of a fist that means a sponge, and gone as soon as you go.
// Events: twin { act: 'rise' 'sink' 'clap' 'hop' 'burst' 'peep' 'gift', x, y, z }
const { hypot, abs, sin, cos, min, max, atan2, round, PI } = Math;
const N = 48;
const W = 8;
const LATE = 0.26;
const turn = (a) => atan2(sin(a), cos(a));

// Is there room for him in this pool, and a clear view to the hero?
function isFree(L, h, p, x, z) {
  if (p.go || h.y - p.y < -0.2 || h.y - p.y > 6.5) return false;
  for (let i = 0; i < 6; i++) if (!p.inside(x + 1.1 * sin(i * 1.047), z + 1.1 * cos(i * 1.047))) return false;
  const isInWay = (s) =>
    s.on !== false &&
    s.top > p.y - 0.3 &&
    s.top - s.depth < h.y + 2.6 &&
    abs(s.x - x) < s.reach + 1.1 &&
    abs(s.z - z) < s.reach + 1.1 &&
    s.probe(x, z) < 1;
  if (L.solids.some(isInWay)) return false;
  for (let i = 1; i < 6; i++) if (L.s.wallAt(x + ((h.x - x) * i) / 6, h.y + 1.2, z + ((h.z - z) * i) / 6)) return false;
  return true;
}

class Twin {
  // up 0..1 how far he is out (springy), low = where the slime is, y = his soles, hop = metres above that, wob = sideways, hands[2] = [side, up, forward] of his own
  L = null;
  target = null;
  burstYaw = undefined;
  phase = 'none';
  age = 0;
  still = 0;
  up = 0;
  uv = 0;
  x = 0;
  y = 0;
  z = 0;
  low = 0;
  yaw = 0;
  hop = 0;
  wob = 0;
  wv = 0;
  base = 0;
  claps = 0;
  gifts = 0;
  giftAt = 0;
  own = 0;
  wave = 0;
  clap = 0;
  rest = 0;
  lastClap = 9;
  pool = null;
  hands = [
    [0, 0, 0],
    [0, 0, 0],
  ];
  ring = new Float32Array(N * W);
  at = 0;
  constructor(home) {
    this.home = home;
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
        const x = h.x + sin(cam + a) * r;
        const z = h.z + cos(cam + a) * r;
        const p = L.poolAt(x, h.y + 0.5, z);
        if (!p || !isFree(L, h, p, x, z)) continue;
        Object.assign(this, { x, z, pool: p, low: p.y, y: h.y - 0.05 });
        return true;
      }
    return false;
  }
  tick(L, dt) {
    this.L = L;
    const h = L.s?.hero;
    if (!h) return;
    const { me } = L;
    const isCalm = h.state === 'ground' && hypot(h.vx, h.vz) < 0.5;
    const danger = L.foes.some((f) => !f.dead && !f.helper && hypot(f.x - h.x, f.z - h.z) < 15 && abs(f.y - h.y) < 9);
    if (h.state === 'ground') this.base = h.y;
    this.still = isCalm && !L.show ? this.still + dt : 0;
    this.age += dt;
    this.rest -= dt;
    if (!this.on) this.wait(h, me, danger);
    if (!this.on) return;
    // What he did, and what he did a blink ago.
    const clapped = (me.clapT ?? 9) < this.lastClap && (me.clapT ?? 9) < 0.1;
    this.lastClap = me.clapT ?? 9;
    this.at = (this.at + 1) % N;
    this.keep(h, me, this.at, clapped);
    const o = ((this.at - min(N - 1, round(LATE / dt)) + N) % N) * W;
    const isOut = this.phase === 'rise' || this.phase === 'play';
    this.low = this.pool.y;
    this.y = max(this.y, this.low - 0.05);
    this.act(h, danger);
    if (!this.on) return;
    this.sway(h, dt);
    this.ape(o, isOut);
    this.applaud(o, isOut, dt);
    this.give(dt);
    this.offer(h);
  }
  // He is under the slime until somebody stands still beside it.
  wait(h, me, danger) {
    this.up = 0;
    if (this.still <= 2.6 || this.rest > 0 || danger) return;
    this.rest = 1.1;
    if (!this.find(this.L, h)) return;
    this.go('rise');
    this.claps = 0;
    this.own = 0;
    this.uv = 0;
    this.ring.fill(0);
    for (let i = 0; i < N; i++) this.keep(h, me, i, false);
  }
  // From one phase to the next.
  act(h, danger) {
    if (['rise', 'play', 'peep'].includes(this.phase) && this.isOver(h, danger)) this.go('sink');
    if (this.phase === 'rise' && this.age > 0.9) this.go('play');
    if (this.phase === 'burst' && this.age > 2.6) this.go('peep');
    if (this.phase === 'peep' && this.age > 2.1) this.go('rise');
    if (this.phase === 'sink' && this.age > 0.7) {
      this.phase = 'none';
      this.rest = 2.5;
    }
  }
  isOver(h, danger) {
    const p = this.pool;
    return (
      hypot(h.x - this.x, h.z - this.z) > 8.5 ||
      danger ||
      this.L.show ||
      p.go ||
      p.y > h.y + 0.3 ||
      abs(this.y - this.base) > 1.6 ||
      ['fall', 'dead', 'swing', 'zip', 'cable', 'press'].includes(h.state)
    );
  }
  // The springs: up and down, round to the hero, sideways.
  sway(h, dt) {
    const want = this.phase === 'burst' || this.phase === 'sink' ? 0 : this.phase === 'peep' ? 0.3 : 1;
    this.uv += ((want - this.up) * (this.phase === 'sink' ? 60 : 85) - this.uv * 9) * dt;
    this.up = max(0, this.up + this.uv * dt);
    if (this.phase === 'burst') this.up = 0;
    this.yaw += turn(atan2(h.x - this.x, h.z - this.z) - this.yaw) * min(1, dt * 7);
    this.wv += (-this.wob * 90 - this.wv * 5) * dt;
    this.wob += this.wv * dt;
  }
  // He hops and moves his hands as the hero did.
  ape(o, isOut) {
    const R = this.ring;
    const was = this.hop;
    this.hop = isOut ? max(0, R[o] * 0.9) : 0;
    if (was > 0.05 && this.hop <= 0.05) {
      this.uv -= 3.2;
      this.say('hop');
    }
    // His left is your right.
    for (let i = 0; i < 2; i++) {
      const b = this.hands[i];
      const q = o + 1 + (1 - i) * 3;
      b[0] = -R[q];
      b[1] = R[q + 1];
      b[2] = R[q + 2];
    }
  }
  // Alone he waves now and then, and if nothing comes he claps three times, slowly: so you know what he likes.
  applaud(o, isOut, dt) {
    const hasClapped = this.ring[o + 7];
    if (hasClapped || this.hop > 0.05) this.own = 0;
    else if (this.phase === 'play') this.own += dt;
    const w = this.own % 9;
    this.wave = w > 1.2 && w < 3 ? min(1, (w - 1.2) * 4, (3 - w) * 4) : 0;
    this.clap = max(0, this.clap - dt * 3.4);
    if (this.phase === 'play')
      for (const t of [5, 5.6, 6.2])
        if (w >= t && w - dt < t) {
          this.clap = 1;
          this.say('clap');
        }
    if (hasClapped && isOut) {
      this.clap = 1;
      this.claps++;
      this.uv += 1.5;
      this.say('clap');
      if (this.claps >= 3 && !this.L.flags.twin) {
        this.L.flags.twin = true; // he gives once, also after a reload
        this.L.owed += 5;
        this.gifts = 5;
        this.giftAt = 0.5;
        this.say('gift');
      }
    }
  }
  // Five beads, one after the other.
  give(dt) {
    if (this.gifts <= 0) return;
    this.giftAt -= dt;
    if (this.giftAt >= 0) return;
    const { L } = this;
    this.giftAt = 0.16;
    this.gifts--;
    L.owed--;
    if (L.beads < L.gems.length) L.beads++;
    L.emit('gem', { x: this.x, y: this.y + 1.9, z: this.z, n: L.beads });
    if (!this.gifts) L.emit('secret', { id: 'goo twin', x: this.x, y: this.y, z: this.z });
  }
  // A target only for a fist that is meant for him.
  offer(h) {
    const isAhead = (x, z, a) => abs(turn(atan2(x - h.x, z - h.z) - h.yaw)) < a;
    if (this.phase !== 'play' || !isAhead(this.x, this.z, 0.45)) return;
    const isSponge = this.L.sponges.some((q) => {
      if (!q.target) return false;
      const l = hypot(q.x - h.x, q.z - h.z) - q.r;
      return l < 2.5 || (l < 12 && isAhead(q.x, q.z, 0.7));
    });
    if (isSponge) return;
    const t = this.target;
    t.x = this.x;
    t.y = this.y + this.hop;
    t.z = this.z;
    this.L.s.targets.push(t);
  }
  keep(h, me, i, clap) {
    const o = i * W;
    const R = this.ring;
    const c = cos(h.yaw);
    const s = sin(h.yaw);
    R[o] = h.state === 'air' ? max(0, h.y - this.base) : 0;
    for (let k = 0; k < 2; k++) {
      const f = me.fists?.[k];
      const x = (f?.x ?? h.x) - h.x;
      const z = (f?.z ?? h.z) - h.z;
      const q = o + 1 + k * 3;
      R[q] = max(-1.6, min(1.6, x * c - z * s));
      R[q + 1] = max(-0.4, min(2.4, (f?.y ?? h.y + 0.8) - h.y));
      R[q + 2] = max(-1, min(1.8, x * s + z * c));
    }
    R[o + 7] = clap ? 1 : 0;
  }
}

// He lives in the first pool of the level; a level that is built anew gets a new one.
export function tickTwin(L, dt) {
  const [home] = L.pools;
  if (!home) return;
  if (L.twin?.home !== home) L.twin = new Twin(home);
  L.twin.tick(L, dt);
}
