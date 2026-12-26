// The old pump room, off part 5. A round door in the wall of the breathing room, under slime most of the time. Behind it the acid press,
// Squeezer who poses in front of his own reflection, and three little workers in the press.
// Out: a hatch high up that opens from the inside only, back onto the deck at (77, 55, -126); once open it stays open.
//   L.flags.press = 'off'      L.flags.hatch
// ACID SIGN: one sign, a drop over a wave, on machine, channel and tank: view/things/deep.js acidSign(ctx, partId, matrix, size).
import { squeezer } from '../sim/foes/index.js';
const { hypot, min, max, PI, abs } = Math;
export const ROOM = { x0: 79.6, x1: 105.2, z0: -155.6, z1: -130.2, y: 51, top: 68 },
  DOOR = { x: 76, y: 50.9, z: -140 },
  HATCH = { x: 82.6, y: 55, z: -128.4 };
export default function (k) {
  const { L } = k,
    S = () => L.s,
    R = ROOM,
    Y = R.y,
    tide = L.pools.find((p) => p.partId === 'p5' && p.wave) ?? { y: 0 };
  k.part('pump', 'The old pump room');
  // ---- the way in, dry for a few seconds at the lowest slime
  // (the sill in front of it is part 5's)
  k.deck([77.3, DOOR.y, -140], 5.4, 3.8, { depth: 2, skin: 'hidden' });
  for (const z of [-142.4, -137.6]) k.wall([77.6, DOOR.y - 1, z], 5.2, 5, 1, { skin: 'hidden' });
  const flap = k.solid('hidden', [DOOR.x, DOOR.y + 3.8, DOOR.z], k.rect(0.5, 3.8), 3.9, { slick: true });
  const door = k.thing({
    view: 'rounddoor',
    at: { x: DOOR.x, y: DOOR.y, z: DOOR.z },
    open: 0,
    range: 60,
    before(_, dt) {
      const dry = tide.y < 51.5,
        was = this.want;
      this.want = dry;
      if (was !== undefined && was !== dry)
        L.emit(dry ? 'dooropen' : 'doorshut', { x: DOOR.x, y: DOOR.y + 1.5, z: DOOR.z });
      this.open += ((dry ? 1 : 0) - this.open) * min(1, dt * (dry ? 5 : 9));
      const h = S().hero;
      flap.on = !(
        dry ||
        (abs(h.x - DOOR.x) < 0.8 && abs(h.z - DOOR.z) < 2 && abs(h.y - DOOR.y) < 3 && this.open > 0.05)
      );
    },
  });
  void door;
  // ---- the room
  k.solid('hidden', [(R.x0 + R.x1) / 2, Y, -145], k.rect(R.x1 - R.x0 + 0.6, 22), 6);
  const wall = (x0, x1, z0, z1, y = 47, h = 20) =>
    k.wall([(x0 + x1) / 2, y, (z0 + z1) / 2], x1 - x0, h, z1 - z0, { skin: 'hidden' });
  wall(R.x0 - 1.2, R.x0, -157, -141.9);
  wall(R.x0 - 1.2, R.x0, -138.1, -134);
  wall(R.x1, R.x1 + 1.2, -157, -129);
  wall(R.x0 - 1.2, R.x1 + 1.2, R.z0 - 1.2, R.z0);
  wall(88.6, R.x1 + 1.2, -130, -128.8);
  wall(77, 78, -134.4, -129.6, 47, 7.6);
  wall(77, 82.6, -130, -129, 47, 7.6);
  // ---- the channel along the front. Acid as long as the press works
  k.solid('hidden', [91, 48.3, -132], k.rect(28, 4.2), 2);
  const acid = k.pool({ x: 91.4, z: -132, w: 27.6, d: 4, y: 50.35, deep: 3, over: 4, bare: true, acid: true });
  // ---- up and out
  k.sponge([86, Y, -137], [1.4], { kind: 'bale', dry: 1.1, spring: 5.2 });
  k.solid('hidden', [85.6, 55, -128.6], k.rect(6, 4.4), 4.6);
  k.trail([86, 55, -133.6], [86, 55.2, -129.6], 4, 1.2);
  const lid = k.solid('hidden', [HATCH.x - 0.2, 59, HATCH.z], k.rect(0.6, 4.4), 4.1, { slick: true });
  const hatch = k.thing({
    view: 'hatch',
    at: { x: HATCH.x, y: HATCH.y, z: HATCH.z },
    open: 0,
    tick(_, dt) {
      const h = S().hero;
      if (
        !L.flags.hatch &&
        h.x > HATCH.x &&
        h.x < HATCH.x + 3.2 &&
        abs(h.z - HATCH.z) < 2.4 &&
        abs(h.y - HATCH.y) < 1.5
      ) {
        L.flags.hatch = true;
        L.emit('hatch', { x: HATCH.x, y: HATCH.y + 1.5, z: HATCH.z });
      }
      if (L.flags.hatch) {
        this.open = min(1, this.open + dt * 2);
        lid.on = this.open < 0.4;
      }
    },
  });
  void hatch;
  k.solid('hidden', [85.6, 60, -126.1], k.rect(6.4, 0.5), 5, { slick: true });
  // ---- shields, locks, press
  const shields = [
    [98, -147, 2],
    [92, -147, 1],
    [92, -141, 0],
    [86, -141, 1],
  ].map(([x, z, a], i) => {
    const o = { i, x, z, a, y: Y, spun: 0, turn: (a * PI) / 4, wob: 0, last: -9 };
    k.solid('hidden', [x, Y + 1.7, z], k.disc(0.34, 10), 1.7, { slick: true });
    k.thing({
      view: 'shield',
      at: o,
      shield: o,
      range: 45,
      target: k.target({
        x,
        y: Y,
        z,
        r: 0.75,
        h: 1.9,
        kind: 'shield',
        hit() {
          if (L.time - o.last < 0.12) return 'hit';
          o.last = L.time;
          o.a = (o.a + 1) % 4;
          o.spun = 1;
          o.wob = 1;
          L.emit('turn', { x, y: Y + 1, z, shield: o, by: 'pip' });
        },
      }),
      tick(_, dt) {
        let d = (o.a * PI) / 4 - o.turn;
        d -= PI * Math.round(d / PI);
        o.turn += d * min(1, dt * 16);
        o.wob = max(0, o.wob - dt * 2);
      },
    });
    return o;
  });
  // One turn (right shield), two turns (left one), three turns on two shields: checked with a search over all 256 positions. The middle shield stands askew: one
  // turn and lane 92 comes straight back at him, but somebody has to make that turn.
  const locks = [
    { x: 104.7, z: -147, yaw: -PI / 2 },
    { x: 104.7, z: -141, yaw: -PI / 2 },
    { x: 92, z: -155.1, yaw: 0 },
  ].map((l, i) => ({ ...l, i, y: Y + 1.05, open: false, done: false, heat: 0, knock: 0 }));
  const boss = k.add(
    squeezer(k, [92, Y, -152.3], {
      yaw: 0,
      id: 'squeezer',
      room: R,
      lanes: [86, 92, 98],
      shields,
      locks,
      nudge: shields[1],
    }),
  );
  for (const l of locks)
    k.thing({
      view: 'lock',
      at: l,
      lock: l,
      boss,
      range: 45,
      tick(_, dt) {
        l.knock = max(0, l.knock - dt * 2);
        l.heat = max(0, l.heat - dt * 0.6);
      },
    });
  const press = k.thing({
    view: 'press',
    at: { x: 92, y: Y + 2, z: -158.5 },
    boss,
    open: 0,
    push: 0,
    crew: [],
    tick(_, dt) {
      this.open += ((L.flags.press === 'off' ? 1 : 0) - this.open) * min(1, dt * 2);
      this.push = L.flags.press === 'off' ? max(0, this.push - dt) : 0.5 + 0.5 * Math.sin(L.time * 1.7);
    },
  });
  k.thing({
    view: 'spray',
    at: boss,
    boss,
    range: 45,
    danger: (h) => !boss.beaten && h.x > R.x0 + 3 && h.z < -138 && h.x < R.x1 && h.y < Y + 4 && h.y > Y - 1,
  });
  // The little ones in the press. `jar` keeps them from being picked up through the glass.
  for (let i = 0; i < 3; i++) {
    const f = k.friend(`worker${i + 1}`, [90.6 + i * 1.4, Y + 2.2, -158.0], { yaw: 0 });
    f.jar = true;
    f.captive = true;
    press.crew.push(f);
  }
  k.on('press', () => {
    acid.to(47.2, 5);
    press.crew.forEach((f, i) =>
      L.later(1.8 + i * 0.6, () => {
        f.hop = { x: f.x, y: f.y, z: f.z, tx: 89 + i * 3, ty: Y, tz: -149.6 + (i % 2), t: 0 };
      }),
    );
    L.emit('workers', { x: 92, y: Y + 1, z: -156, n: 3 });
  });
  k.thing({
    at: { x: 92, z: -150 },
    tick(_, dt) {
      for (const f of press.crew)
        if (f.hop && f.hop.t < 1) {
          const o = f.hop;
          o.t = min(1, o.t + dt / 0.8);
          f.x = o.x + (o.tx - o.x) * o.t;
          f.z = o.z + (o.tz - o.z) * o.t;
          f.y = o.y + (o.ty - o.y) * o.t + 6 * o.t * (1 - o.t);
          if (o.t >= 1) {
            f.captive = f.jar = false;
            L.free(f);
          }
        }
    },
  });
  // ---- the cage nobody locked. Sit beside it, do nothing.
  const shy = k.friend('shy', [82.2, Y, -135.9], { yaw: 0.6 });
  shy.jar = true;
  shy.captive = true;
  k.thing({
    view: 'cage',
    at: { x: 82.2, y: Y, z: -135.9 },
    friend: shy,
    trust: 0,
    open: 0,
    tick(_, dt) {
      const h = S().hero,
        d = hypot(h.x - this.at.x, h.z - this.at.z),
        quiet =
          d < 3.4 &&
          abs(h.y - Y) < 1 &&
          h.state === 'ground' &&
          hypot(h.vx, h.vz) < 0.4 &&
          h.punch[0] > 0.8 &&
          h.punch[1] > 0.8;
      if (shy.free) return;
      this.trust = max(0, min(1, this.trust + (quiet ? dt / 4 : d < 5 ? -dt * 0.9 : -dt * 0.2)));
      this.open = max(0, (this.trust - 0.35) / 0.65);
      shy.x = this.at.x + this.open * 1.5;
      shy.z = this.at.z - this.open * 0.7;
      if (this.trust >= 1) {
        shy.jar = shy.captive = false;
        L.free(shy);
      }
    },
  });
  k.solid('hidden', [82.2, Y + 1.9, -136.55], k.rect(1.5, 0.2), 1.9, { slick: true, thin: true });
  // ---- what the empty channel uncovers
  k.ring([80.4, 48.3, -132], 1, 5);
  k.trail([84, 48.3, -132], [102, 48.3, -132], 7);
  const deep = k.friend('moss', [103.6, 48.3, -132], { yaw: -PI / 2 });
  void deep;
  // Cameras: over the shields onto his belly; steep in the doorway, so that no wall comes between; the first look into the room is a picture of him, posing.
  k.zone([92, Y, -145], 9, { look: k.N, pitch: 0.38, dist: 17, lift: 1.6 });
  k.zone([77.6, 51, -140], 3.4, { look: k.N, pitch: 1.0, dist: 8 });
  k.zone([84.4, 51, -140.5], 3.2, { look: k.N - 0.36, pitch: 0.4, dist: 16, lift: 1.4 });
  k.zone([83, 51, -136], 1.6, { look: k.N, pitch: 0.9, dist: 8 });
  k.zone([86, 52, -137], 1.6, { look: k.N - 0.24, pitch: 0.1, dist: 7 });
  k.zone([86, 55, -128.6], 2.5, { look: k.N, pitch: 0.35, dist: 11 });
  k.thing({
    at: { x: 82, z: -140 },
    tick() {
      const h = S().hero;
      if (
        L.flags.pumpSeen ||
        boss.awake ||
        h.state !== 'ground' ||
        h.x < 80.6 ||
        abs(h.y - Y) > 1 ||
        h.z > -136 ||
        h.x > 88
      )
        return;
      L.flags.pumpSeen = true;
      if (!boss.over)
        k.film({ eye: [88.6, 52.4, -143.4], at: [91.6, 54.2, -152.3], eyeTo: [89.6, 52.7, -145.2], time: 2.4 });
    },
  });
  let inside = false;
  k.thing({
    at: { x: 92, z: -143 },
    always: true,
    tick() {
      const h = S().hero,
        o = h.safe;
      if (h.state !== 'fall' && h.state !== 'dead')
        inside = h.x > 77.5 && h.y > 44 && h.y < 60 && h.z < -126 && h.z > -158 && (h.x > 83 || h.z < -131);
      if (
        h.state === 'ground' &&
        abs(h.y - Y) < 1 &&
        h.x > R.x0 &&
        h.z < -134 &&
        h.z > R.z0 &&
        (o.x < R.x0 || o.z > -134 || o.z < R.z0 || abs(o.y - Y) > 2)
      )
        Object.assign(o, { x: 82, y: Y, z: -140, yaw: PI / 2 });
    },
  });
  k.on('restart', () => {
    if (!inside) return;
    inside = false;
    const h = S().hero;
    Object.assign(h, { x: 81.4, y: Y, z: -140, yaw: PI / 2 });
    Object.assign(h.safe, { x: h.x, y: h.y, z: h.z, yaw: h.yaw });
    L.camera.find(h);
  });
}
