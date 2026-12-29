// One of the crew as something that stands and walks on the floor of the arena: his place, his clips, and what pushes him about. What he does there and what hits him: fighter.js.
//   His root is moved by the game (rx, rz), his body by his clips: x, z is where the body is seen, bx, bz the same as this picture began, so whoever changes x, z pushes him.
import { wrapAngle } from '../../../game/src/core/math.js';
const { sin, cos, hypot, min, max, abs, exp, sign } = Math;
export const ROOM = 11; // metres from the middle to the wall
export class Mover {
  // `world`: see sim.js. `yaw`: 0 looks along +z
  constructor(world, body, x, z, yaw) {
    const { facts, me } = body,
      r = max(0.5, min(1.3, min(facts.r, facts.height * 0.32)));
    Object.assign(this, {
      world,
      body,
      core: me.core ? me.joints[me.core.node] : null,
      r,
      h: facts.height * 0.9,
      wide: min(1.9, max(facts.r, r)) * 0.92,
      pace: facts.speed ?? 2,
      x,
      y: 0,
      z,
      rx: x,
      rz: z,
      bx: x,
      bz: z,
      vx: 0,
      vz: 0,
      yaw,
      home: null, // where the middle of him stands from his root at rest, in his own frame
      stay: null, // where it was when his clip was cut
      clip: null,
      ct: 0, // seconds of the clip
      then: null,
      lock: false,
      heard: [],
    });
  }
  // ---- where he is. His root is moved by the game, his body by his clips: both are asked.
  offset() {
    if (!this.core) return { x: 0, z: 0 };
    const e = this.core.matrixWorld.elements,
      x = e[12] - this.rx,
      z = e[14] - this.rz,
      c = cos(this.yaw),
      n = sin(this.yaw);
    return { x: c * x - n * z, z: n * x + c * z };
  }
  pose(dt) {
    const { me, state, act } = this.body;
    state.yaw = this.yaw - this.world.moves.camera.yaw;
    state.time += dt;
    state.flash = max(0, state.flash - dt * 7);
    me.root.position.set(this.rx, this.y, this.rz);
    me.root.rotation.set(0, this.yaw, 0);
    act.pose(state);
    if (dt) act.tick?.(dt, this.world.lens);
    const skin = me.paint?.shared.uFlash;
    if (skin) skin.value = min(0.035, skin.value * 0.2);
    if (me.face) me.face.flash = min(0.3, me.face.flash ?? 0);
    me.root.updateMatrixWorld(true);
    if (this.stay && this.home) this.stayPut();
    if (this.home) this.readPlace();
  }
  // The clip was cut and the next one begins in the middle: he stays where he was.
  stayPut() {
    const { root } = this.body.me,
      o = this.offset(),
      c = cos(this.yaw),
      n = sin(this.yaw),
      dx = c * o.x + n * o.z + this.rx - this.stay.x,
      dz = c * o.z - n * o.x + this.rz - this.stay.z;
    this.stay = null;
    if (hypot(dx, dz) <= 0.3) return;
    this.rx -= dx;
    this.rz -= dz;
    root.position.set(this.rx, this.y, this.rz);
    root.updateMatrixWorld(true);
    this.body.skin.forget();
  }
  readPlace() {
    const o = this.offset(),
      ox = o.x - this.home.x,
      oz = o.z - this.home.z,
      c = cos(this.yaw),
      n = sin(this.yaw);
    this.x = this.bx = this.rx + c * ox + n * oz;
    this.z = this.bz = this.rz + c * oz - n * ox;
  }
  remember() {
    if (!this.core) return;
    const e = this.core.matrixWorld.elements;
    this.stay = { x: e[12], z: e[14] };
  }
  // ---- his clips. `then` is called at the end of this one
  play(name, then) {
    const { player, REEL } = this.body;
    if (!REEL[name]) {
      then?.();
      return;
    }
    this.remember();
    this.clip = name;
    this.ct = 0;
    this.then = then ?? null;
    this.heard.length = 0;
    this.lock = false;
    player.play(name);
  }
  stop() {
    const { state, player } = this.body;
    if (this.clip) this.remember();
    this.clip = null;
    this.then = null;
    player.stop();
    state.extra.calm = false;
    state.locked = false;
  }
  // ---- what moves him
  // His body was pushed since the last picture (elbows): his root goes along.
  follow() {
    this.rx += this.x - this.bx;
    this.rz += this.z - this.bz;
  }
  // What is left of a shove
  drift(dt) {
    const k = exp(-6 * dt);
    this.rx += this.vx * dt;
    this.rz += this.vz * dt;
    this.vx *= k;
    this.vz *= k;
  }
  step(yaw, v) {
    this.rx += sin(yaw) * v;
    this.rz += cos(yaw) * v;
  }
  turn(yaw, rate, dt) {
    const d = wrapAngle(yaw - this.yaw);
    this.yaw += sign(d) * min(abs(d), rate * dt);
  }
  shove(yaw, v) {
    v /= max(0.8, this.r);
    this.vx += sin(yaw) * v;
    this.vz += cos(yaw) * v;
  }
  // Metres of floor in that direction before the wall.
  space(yaw) {
    const R = ROOM - this.r - 0.35,
      dx = sin(yaw),
      dz = cos(yaw),
      b = this.x * dx + this.z * dz,
      c = this.x * this.x + this.z * this.z - R * R;
    return c >= 0 && b > 0 ? 0 : max(0, -b + Math.sqrt(max(0, b * b - c)));
  }
  // Two never stand in each other. Who strikes keeps his way, the other one gives it.
  apart(dt) {
    for (const f of this.world.foes) {
      if (f === this || f.dead || this.dead) continue; // Between clips his place is his root: what sways on it must not push.
      const dx = (this.clip ? this.x : this.rx) - (f.clip ? f.x : f.rx),
        dz = (this.clip ? this.z : this.rz) - (f.clip ? f.z : f.rz),
        d = hypot(dx, dz) || 0.01,
        room = this.wide + f.wide,
        mine = this.attack && this.phase !== 'recover' ? 0.15 : 1;
      if (d < room) {
        const k = min(room - d, (this.doing === 'helps' ? 1.5 : 4.5) * dt) * mine;
        this.rx += (dx / d) * k;
        this.rz += (dz / d) * k;
        this.x = this.bx = this.x + (dx / d) * k;
        this.z = this.bz = this.z + (dz / d) * k;
      }
    }
  }
  // Nobody leaves the floor, whatever his clip does.
  fence() {
    const R = ROOM - this.r - 0.25,
      d = hypot(this.x, this.z);
    if (d > R) {
      const k = (d - R) / d;
      this.rx -= this.x * k;
      this.rz -= this.z * k;
      this.x = this.bx = this.x * (1 - k);
      this.z = this.bz = this.z * (1 - k);
    }
    for (const c of this.world.crates)
      if (!c.gone && hypot(c.x - this.x, c.z - this.z) < this.r * 0.9 + 0.42) this.world.smash(c, this.yaw);
  }
}
