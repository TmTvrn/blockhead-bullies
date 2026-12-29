// The old pump room, off part 5. A round door in the wall of the breathing room, under slime most of the time. Behind it the acid press,
// Squeezer who poses in front of his own reflection, and three little workers in the press.
// Out: a hatch high up that opens from the inside only, back onto the deck at (77, 55, -126); once open it stays open.
//   L.flags.press = 'off'      L.flags.hatch
// ACID SIGN: one sign, a drop over a wave, on machine, channel and tank: acidSign in view/shapes/rooms.js.
import { squeezer } from '../../foes/index.js';
import { openCage } from './cage-play.js';
import { hatch, roundDoor } from './doors-play.js';
import { ROOM as R } from './places.js';
import { acidPress } from './press-play.js';
import { lockSpots, setLocks, setShields } from './shields-play.js';

const { PI, abs } = Math;
const Y = R.y;

export default function (k) {
  k.part('pump', 'The old pump room');
  roundDoor(k);
  walls(k);
  const acid = channel(k);
  // Up and out.
  k.sponge([86, Y, -137], [1.4], { kind: 'bale', dry: 1.1, spring: 5.2 });
  k.solid('hidden', [85.6, 55, -128.6], k.rect(6, 4.4), 4.6);
  k.trail([86, 55, -133.6], [86, 55.2, -129.6], 4, 1.2);
  hatch(k);
  k.solid('hidden', [85.6, 60, -126.1], k.rect(6.4, 0.5), 5, { slick: true });
  const shields = setShields(k);
  const locks = lockSpots();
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
  setLocks(k, locks, boss);
  acidPress(k, boss, acid);
  openCage(k);
  // What the empty channel uncovers.
  k.ring([80.4, 48.3, -132], 1, 5);
  k.trail([84, 48.3, -132], [102, 48.3, -132], 7);
  k.friend('moss', [103.6, 48.3, -132], { yaw: -PI / 2 });
  cameras(k);
  firstLook(k, boss);
  wakeInside(k);
}

function walls(k) {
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
}

// The channel along the front: acid as long as the press works.
function channel(k) {
  k.solid('hidden', [91, 48.3, -132], k.rect(28, 4.2), 2);
  return k.pool({ x: 91.4, z: -132, w: 27.6, d: 4, y: 50.35, deep: 3, over: 4, bare: true, acid: true });
}

// Over the shields onto his belly; steep in the doorway, so that no wall comes between; the first look into the room is a picture of him, posing.
function cameras(k) {
  k.zone([92, Y, -145], 9, { look: k.N, pitch: 0.38, dist: 17, lift: 1.6 });
  k.zone([77.6, 51, -140], 3.4, { look: k.N, pitch: 1.0, dist: 8 });
  k.zone([84.4, 51, -140.5], 3.2, { look: k.N - 0.36, pitch: 0.4, dist: 16, lift: 1.4 });
  k.zone([83, 51, -136], 1.6, { look: k.N, pitch: 0.9, dist: 8 });
  k.zone([86, 52, -137], 1.6, { look: k.N - 0.24, pitch: 0.1, dist: 7 });
  k.zone([86, 55, -128.6], 2.5, { look: k.N, pitch: 0.35, dist: 11 });
}

function firstLook(k, boss) {
  const { L } = k;
  k.thing({
    at: { x: 82, z: -140 },
    tick() {
      const h = L.s.hero;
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
}

// Down for good in here: he wakes up in here.
function wakeInside(k) {
  const { L } = k;
  let inside = false;
  k.thing({
    at: { x: 92, z: -143 },
    always: true,
    tick() {
      const h = L.s.hero;
      const o = h.safe;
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
    const h = L.s.hero;
    Object.assign(h, { x: 81.4, y: Y, z: -140, yaw: PI / 2 });
    Object.assign(h.safe, { x: h.x, y: h.y, z: h.z, yaw: h.yaw });
    L.camera.find(h);
  });
}
