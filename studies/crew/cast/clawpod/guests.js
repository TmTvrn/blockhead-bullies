// The two little ones of the hut: in over the wall, roof on, knock, knock, out again and round for another go. Only in Helps.
import { clamp01, ease, hop as bow, mix } from '../../../../game/src/core/math.js';
import { blend, hop, little, walk } from '../../kit/little.js';
import { KNOCK, TOTAL } from './times.js';
const { PI, min, sin } = Math;

const SIZE = 1.35,
  FLOOR = 0.1, // of the hut
  LEAP = 0.48, // how long they fly over the wall
  FROM = [-1.6, 3.3], // where they jump in, and where they come down outside
  TO = [1.7, 3.2];
const KIDS = [
  { in: KNOCK.in[0], out: KNOCK.out[0], x: -0.62, late: 0 },
  { in: KNOCK.in[1], out: KNOCK.out[1], x: 0.62, late: 0.05 },
];

export function makeGuests(own) {
  const kids = little(2);
  own('all', kids, 'little ones');
  return kids;
}
export function placeGuests({ me: { guests }, P }) {
  if (P.hut) guests.show(...KIDS.map((k, i) => guest(k, i, P.play)));
  else guests.visible = false;
}

function guest(k, i, u) {
  const run = TOTAL.helps - k.out - LEAP + k.in, // so long they have for the way round
    s = u < k.in ? u + TOTAL.helps - k.out - LEAP : u - k.out - LEAP;
  if (u < k.in || s >= 0) return { size: SIZE, ...round(clamp01(s / run)) };
  if (u < k.in + LEAP) return { size: SIZE, ...leap((u - k.in) / LEAP, FROM, [k.x, -0.2], 0, FLOOR, -0.75, 0) };
  if (u > k.out) return { size: SIZE, ...leap((u - k.out) / LEAP, [k.x, -0.2], TO, FLOOR, 0, 0, 0.35) };
  return { size: SIZE, ...inside(k, i, u) };
}
const round = (k) => ({
  x: mix(TO[0], FROM[0], ease(k)),
  z: mix(TO[1], FROM[1], k) + 0.9 * sin(PI * k),
  yaw: mix(0.35, -0.75, ease(k * 3)),
  ...walk(4 * k, SIZE, 0.16),
  arms: [1.9, 0.3, 1.9, 0.3],
  mood: 'open',
  mouth: 1,
});
const leap = (k, a, b, ya, yb, from, to) => ({
  x: mix(a[0], b[0], k),
  z: mix(a[1], b[1], k),
  y: mix(ya, yb, k) + 1.75 * bow(k),
  yaw: mix(from, to, ease(k)),
  sq: -0.1 * bow(k),
  arms: [2.6, 0, 2.6, 0],
  mood: 'wide',
  mouth: 1,
});
// Landed, a look up; the first goes to the window. Then it is too quiet for them.
function inside(k, i, u) {
  const { drop, raps, lift } = KNOCK,
    came = u - k.in - LEAP,
    window = i ? 0 : ease((u - drop + 0.1) / 0.3) * (1 - ease((u - raps[0] + 0.25) / 0.2)),
    knock = raps.map((at) => clamp01((u - at + 0.06) / 0.32)).find((q) => q > 0 && q < 1),
    calm = {
      x: mix(k.x, 0, window),
      z: mix(-0.2 + 0.6 * ease((u - raps[0] + 0.25) / 0.2) * (1 - ease((u - lift) / 0.2)), 0.72, window),
      rx: 0.3 * window,
      y: FLOOR,
      yaw: 0.12 * sin(u * 3 + i),
      sq: 0.2 * bow(clamp01(came / 0.2)),
      arms: [0.5, 0, 0.5, 0],
      look: [0.5 * sin(u * 3.5) * window, 0.9 - 0.8 * window],
      mood: 'open',
      mouth: u > drop && u < raps[0] ? 0.4 : 0.9,
    };
  if (knock) return { ...calm, z: 0.4, y: FLOOR + 0.45 * bow(knock), arms: [2.8, 0, 2.8, 0], mood: 'wide', mouth: 1 };
  const wait = u > lift ? u - lift : u < drop - 0.2 ? came - 0.25 : -1;
  if (wait < 0) return calm;
  const j = hop((wait + k.late) / 0.3, 0.3);
  return blend(calm, { ...calm, ...j, y: FLOOR + j.y }, min(1, wait / 0.08));
}
