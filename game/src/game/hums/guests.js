// The last ring. Everybody Pip freed is back to watch.
import { ease, mix } from '../../core/math.js';

const { sin, cos, abs, max, min, floor, PI } = Math;

// Everybody Pip freed comes down on the ropes, opposite the camera.
export function seatAll(hums, ring) {
  hums.crew.length = 0;
  const guests = hums.list.filter((h) => h.free);
  guests.forEach((h, i) => {
    const row = floor(i / 11);
    const count = min(11, guests.length - row * 11);
    const u = count > 1 ? (i % 11) / (count - 1) : 0.5;
    const a = PI + mix(-1.75, 1.75, u) + row * 0.12;
    const r = ring.r + 0.15 + row * 1.5;
    h.state = 'seat';
    h.age = -0.5 - 0.13 * ((i * 7) % guests.length);
    h.seat = { x: ring.x + r * sin(a), y: ring.y + 0.95 + row * 0.9, z: ring.z + r * cos(a), yaw: a + PI };
    h.spin = h.roll = h.squash = 0;
    h.scale = 1;
    h.glee = 0;
    h.scare = 0;
  });
}

export function sit(h, time, dt) {
  const { seat, age } = h;
  const u = ease(age / 1.3);
  h.glee = max(0, h.glee - dt);
  h.scare = max(0, h.scare - dt);
  h.x = seat.x;
  h.z = seat.z;
  h.yaw = seat.yaw + (1 - u) * 7;
  const land = age - 1.3;
  const hop = h.glee > 0 ? abs(sin(h.glee * 11 + h.index)) : 0;
  h.y = seat.y + (1 - u) * 16 + 0.45 * hop;
  h.squash = land > 0 && land < 0.4 ? 0.4 * sin(land * PI / 0.4) : -0.16 * hop;
  h.mood = h.glee > 0 || u < 1 ? 'joy' : h.scare > 0 ? 'cower' : (floor(time * 0.5 + h.index * 0.37) % 4 ? 'curious' : 'whimper');
}
