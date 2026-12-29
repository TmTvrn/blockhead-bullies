// The ride: where he is on the chute, what he runs into, where he comes back to, and a camera that looks ahead.
import { ALL, GAPS, RUNS, clamp, heightAt, pastTheGaps, pathAt, runAt } from './path.js';
import { smash } from './props-play.js';

const { sin, PI, min, max, hypot, abs, atan2, exp } = Math;

// So long he flies from the end of the chute into the middle of the goal deck.
const FLIGHT = 1.13;

// home = { ride, look, wide }: the ride, and the camera of the goal as it is and as it was built.
export function addRide(k, home) {
  const { L } = k;
  const cam = k.zone([0, -999, 0], -999, { pitch: 0.36, dist: 12.5, lift: 0.4 });
  const mine = L.gems.filter((g) => g.partId === 'slide');
  const rolling = [];
  home.ride = k.thing({
    view: 'ride',
    always: true,
    riding: false,
    flown: 0,
    tick(_, dt) {
      const h = L.s.hero;
      const c = L.chute;
      const f = h.floor;
      const on = h.state === 'ground' && f?.skin === 'chute';
      for (const p of c.props) if (p.gone < 9) p.gone = min(8.9, p.gone + dt);
      if (!L.flags.chute) return;
      if (this.flown && h.state === 'air') steerFlight(L, this, h);
      rollBeads(rolling, dt);
      if (this.flown && L.time - this.flown < 2.5) {
        cam.r = -999;
        Object.assign(home.look, { x: h.x, y: h.y, z: h.z, r: 999, lift: -1.4, hold: 0.3, pitch: 0.42, dist: 15 });
        return;
      }
      if (home.look.r === 999) {
        this.flown = 0;
        this.riding = false;
        if (!L.won) Object.assign(home.look, home.wide);
      }
      if (on) {
        this.riding = true;
        c.s = f.s + (h.x - f.a[0]) * f.dx + (h.z - f.a[2]) * f.dz;
        this.upper = !!RUNS[f.run].upper;
      } else if (this.riding && h.state === 'ground') this.riding = false;
      if (c.spin > 0) spinRound(c, this, h, on, dt);
      c.on = this.riding;
      cam.r = this.riding ? 99 : -999;
      if (!this.riding) return;
      if (!on) c.s = nearestAhead(c.s, h);
      const here = pathAt(c.s - 1);
      lookAhead(cam, c, h, here);
      if (on || h.state === 'fall') comeBackTo(h, c.s);
      runInto(k, this, h, on, (n, o) => spill(L, { rolling, mine, upper: this.upper }, n, o));
      // Also out of a jump: nobody falls just before the goal.
      if (on ? c.s > ALL - 2.2 : h.state === 'air' && c.s > ALL - 3 && h.y > here.y - 2 && h.y < here.y + 5)
        this.kick(h);
    },
    // The last kick: it always lands him in the middle of the goal deck.
    kick(h) {
      L.bounce(3.4, 2);
      this.vx = h.vx = (-12.9 - h.x) / FLIGHT;
      this.vz = h.vz = (-0.9 - h.z) / FLIGHT;
      h.yaw = atan2(h.vx, h.vz);
      this.flown = L.time;
      L.emit('whee', { x: h.x, y: h.y, z: h.z });
    },
  });
  k.on('land', () => softLanding(L, home.ride));
  return rolling;
}

function steerFlight(L, ride, h) {
  const inTime = L.time - ride.flown < FLIGHT;
  h.spent = true;
  h.vx = inTime ? ride.vx : 0;
  h.vz = inTime ? ride.vz : 0;
}

// Beads he has picked up on the ride jump out of his pocket and roll ahead: the very same ones, so that the count stays right.
function spill(L, { rolling, mine, upper }, n, o) {
  let i = 0;
  const h = L.s.hero;
  for (const g of mine) {
    if (i >= n || L.beads < 1) break;
    if (!g.taken || hypot(g.x - h.x, g.z - h.z) > 60) continue;
    g.taken = false;
    L.beads--;
    rolling.push({ g, s: L.chute.s + 3 + i * 0.7, o: clamp(o + (i - 1) * 1.1, -1.7, 1.7), t: 0, up: upper });
    i++;
  }
  if (i) L.emit('spill', { n: i, x: h.x, y: h.y + 1, z: h.z });
}

// They slow down, stop before a hole, and are gone for good after five seconds.
function rollBeads(rolling, dt) {
  for (let i = rolling.length - 1; i >= 0; i--) {
    const q = rolling[i];
    const g = q.g;
    q.t += dt;
    const v = max(0, 9 + 14 * exp(-q.t * 1.3) - max(0, q.t - 2.2) * 6);
    let to = q.s + v * dt;
    for (const w of GAPS) if (q.s < w[0] && to > w[0] - 2.5) to = min(to, max(q.s, w[0] - 2.5));
    q.s = min(to, ALL - 4);
    if (!runAt(q.s, q.up)) q.up = false;
    const p = pathAt(q.s, q.o);
    g.x = p.x;
    g.z = p.z;
    g.y = heightAt(q.s, q.up) + 0.72 + 0.9 * abs(sin(q.t * 6)) * exp(-q.t * 1.1);
    if (g.taken || q.t > 5) rolling.splice(i, 1);
  }
}

// Out of a puddle: twice round himself.
function spinRound(c, ride, h, on, dt) {
  c.spin = max(0, c.spin - dt);
  const u = 1 - c.spin / 0.75;
  h.yaw = ride.face + 4 * PI * u * (2 - u);
  if (!on) return;
  const p = pathAt(c.s);
  h.vx = -p.dx * 3 * (1 - u);
  h.vz = -p.dz * 3 * (1 - u);
}

function nearestAhead(from, h) {
  let best = 1e9;
  let found = from;
  for (let n = 0; n < 8; n++) {
    const s = from + n * 0.25;
    const p = pathAt(s);
    const d = hypot(p.x - h.x, p.z - h.z);
    if (d < best) {
      best = d;
      found = s;
    }
  }
  return found;
}

function lookAhead(cam, c, h, here) {
  const ahead = pathAt(c.s + 9);
  cam.yaw = cam.home = atan2(ahead.x - here.x, ahead.z - here.z) + PI;
  cam.x = h.x;
  cam.y = h.y;
  cam.z = h.z;
}

// A fall puts him back on the chute, behind the hole he fell into.
function comeBackTo(h, s) {
  const back = min(pastTheGaps(s), ALL - 12);
  const p = pathAt(back);
  Object.assign(h.safe, { x: p.x, y: heightAt(back) + 0.05, z: p.z, yaw: atan2(p.dx, p.dz) });
}

// The ride is a present: nothing on it takes a heart.
function runInto(k, ride, h, on, spillBeads) {
  const { L } = k;
  const c = L.chute;
  const at = pathAt(c.s);
  const o = (h.x - at.x) * -at.dz + (h.z - at.z) * at.dx;
  for (const p of c.props) {
    if (p.gone < 9 || abs(p.s - c.s) > 5) continue;
    const ds = c.s - p.s;
    const high = h.y - p.y;
    if (high < -1.2 || high > 2.4) continue;
    if (p.kind === 'puddle') {
      if (!on || L.time <= (p.next ?? 0) || (ds / (p.l / 2)) ** 2 + ((o - p.o) / p.w) ** 2 >= 0.85) continue;
      p.next = L.time + 3;
      if (c.spin <= 0) {
        ride.face = atan2(at.dx, at.dz);
        c.spin = 0.75;
      }
      L.emit('whirl', { x: h.x, y: h.y, z: h.z });
      spillBeads(3, o);
    } else if (p.kind === 'beam') {
      if (L.time <= (p.next ?? 0) || abs(ds) >= 0.45 || high >= 0.62) continue;
      p.next = L.time + 3;
      L.emit('clack', { x: h.x, y: h.y + 0.4, z: h.z });
      L.bounce(1.2, 0);
      spillBeads(1, o);
    } else if (abs(ds) < 1.05 && abs(o - p.o) < 1.05 && high < 1.6) smash(L, p);
  }
}

// The chute's speed is already under his boots: whoever lands on it does not get it twice.
function softLanding(L, ride) {
  const h = L.s.hero;
  const f = h.floor;
  if (f?.skin === 'chute') {
    const a = h.vx * f.dx + h.vz * f.dz;
    const to = clamp(a - f.v, -1.5, 7.4);
    h.vx += f.dx * (to - a);
    h.vz += f.dz * (to - a);
  } else if (ride.flown && L.time - ride.flown < 3) {
    h.vx *= 0.3;
    h.vz *= 0.3;
    ride.flown = 0;
  }
}

// Out of beads on the way: back on the chute, not up on the lid.
export function rideAgain(k, home, rolling) {
  const { L } = k;
  k.on('restart', () => {
    rolling.length = 0;
    L.chute.spin = 0;
    if (!home.ride.riding || !L.flags.chute || L.chute.s < 6) return;
    const h = L.s.hero;
    const s = pastTheGaps(min(L.chute.s, ALL - 12));
    const p = pathAt(s);
    Object.assign(h, { x: p.x, y: heightAt(s) + 0.05, z: p.z, yaw: atan2(p.dx, p.dz) });
    Object.assign(h.safe, { x: h.x, y: h.y, z: h.z, yaw: h.yaw });
    L.camera.find(h);
  });
}
