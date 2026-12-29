// The old pump room. Three groups: 'pump' the room itself (only while he is in it, all walls with their inside only: room.js, tanks.js), 'pumpout' door, corridor and hatch,
// 'pumpshell' the iron house as one sees it from the breathing room and from the far deck (boilerhouse.js).
// Acid is bright green everywhere and wears one sign: on the press, over the channel, on both tanks, on the door.
import { inner } from '../../view/shapes/rooms.js';
import { boilerHouse } from './boilerhouse.js';
import { ROOM as R } from './places.js';
import { hangingLamps, ledgeAndCorridor, mirror, roomInside } from './room.js';
import { acidTanks } from './tanks.js';

const { sin, PI, max, min, hypot } = Math;
const id = 'pump';
const Y = R.y;

export default function (ctx) {
  roomInside(ctx);
  acidTanks(ctx);
  ctx.set(id, 'gauge', { at: [98.2, Y + 5.2, R.z0 + 0.3], size: 1.4 });
  ctx.set(id, 'gauge', { at: [85.6, Y + 5.6, R.z0 + 0.3], size: 1.1 });
  ctx.set(id, 'pump', { at: [103.2, Y, -137.2], yaw: -PI / 2 + 0.2, size: 0.9 });
  ctx.set(id, 'slime-barrel', { at: [82.0, Y, -146], yaw: 1, size: 0.8 });
  ctx.set(id, 'broken-nozzle', { at: [R.x0 + 0.3, Y + 9, -147.5], yaw: PI / 2, size: 1.1 });
  mirror(ctx);
  ledgeAndCorridor(ctx);
  boilerHouse(ctx);
  const tickLamps = roomLamps(ctx);
  hangingLamps(ctx);
  const tickRooms = closedRooms(ctx);
  return {
    tick(dt, time) {
      tickLamps(tickRooms(), dt, time);
    },
  };
}

// Shows what he can see: the room is closed, from in there nothing of the other parts is drawn, and from outside nothing of the room.
// => () => is he inside?
function closedRooms(ctx) {
  const room = inner(ctx, id);
  const shell = inner(ctx, 'pumpshell');
  const out = inner(ctx, 'pumpout');
  let isWide = false;
  return () => {
    const h = ctx.L.s.hero;
    const inside =
      h.x > 77.2 && h.x < 106 && h.z < -126.3 && h.z > -158 && h.y > 47 && h.y < 66 && !(h.x < 82.4 && h.z > -134);
    const close = (ctx.close ??= {});
    close.pump = inside && h.z < -131.5;
    room.show(inside);
    out.show(hypot(h.x - 78, h.z + 140) < 64);
    shell.show(!inside);
    ctx.reach = close.pit || close.pump ? 0.5 : (ctx.far_ ??= ctx.reach);
    // From now on this runs always, whoever is hidden.
    if (!isWide) for (const n of [id, 'pumpout']) ctx.groups[n].userData.box.expandByScalar(999);
    isWide = true;
    return inside;
  };
}

// Warm ones, and green ones that go out with the acid: the one at the channel as it falls, the two at the tanks as the press stops.
function roomLamps(ctx) {
  const { L } = ctx;
  const acid = L.pools.find((p) => p.partId === id);
  const lamps = [
    ['#ffb765', 46, [86, Y + 7, -140], 15],
    ['#c6ff3e', 50, [102, Y + 3.4, -149.5], 11],
    ['#ffd9a0', 36, [92, Y + 5.6, -143.5], 14],
    ['#b9ff36', 34, [90, Y + 0.6, -132], 12],
    ['#c6ff3e', 26, [83.4, Y + 3, -150.5], 9],
  ].map(([c, p, at, far]) => ctx.light(id, c, p, at, far));
  const power = lamps.map((l) => l.power);
  const [, , warm, low] = lamps;
  const green = [lamps[1], low, lamps[4]];
  let off = 0;
  return (isOn, dt, time) => {
    off += ((L.flags.press === 'off' ? 1 : 0) - off) * min(1, dt * 1.5);
    // The warm lamp goes with him: his plate stays gold.
    const q = L.foes.find((f) => f.id === 'squeezer');
    if (q && !q.dead) warm.at.x += (q.x - warm.at.x) * min(1, dt * 4);
    lamps.forEach((l, i) => {
      if (!isOn) l.power = 0;
      else if (green.includes(l))
        l.power =
          power[i] * (l === low ? max(0, 1 - (50.35 - acid.y) / 3) : 1 - 0.65 * off) * (1 + 0.05 * sin(time * 3 + i));
      else l.power = power[i] * (1 + 0.45 * off);
    });
  };
}
