import test from 'node:test';
import assert from 'node:assert/strict';
import { APART, PRESS } from '../../src/core/space.js';
import { LOGO, REACH, TILT, titlePlan } from '../../src/print/titlePlan.js';

const WINDOWS = [
  [667, 375], [844, 390, { top: 0, right: 47, bottom: 21, left: 47 }], [375, 667], [390, 844, { top: 47, right: 0, bottom: 34, left: 0 }],
  [820, 1180], [1180, 820], [1280, 720], [2560, 1080],
];
const ROWS = 5;
const angle = (TILT * Math.PI) / 180;
const each = (name, check) => test(name, () => {
  for (const [w, h, safe] of WINDOWS) check(titlePlan(w, h, ROWS, safe), `${w}x${h}`);
});
// The height of a line of the leaning column, `down` from its top, at `x`.
const line = ({ x: x0, y }, down, x) => y + down / Math.cos(angle) - (x - x0) * Math.tan(angle);
const above = (a, b, size) => assert.ok(a <= b + 0.01, `${size}: ${a.toFixed(1)} is not above ${b.toFixed(1)}`);
// The tightest box around a round button, which lies crooked by six degrees.
const box = ({ x, y, d }) => {
  const more = (d * (Math.cos(0.105) + Math.sin(0.105) - 1)) / 2;
  return { left: x - more, top: y - more, right: x + d + more, bottom: y + d + more };
};

each('everything on the title is large enough for a thumb', ({ u, menu, corner }, size) => {
  for (const d of [menu.pitch, menu.hot, corner.speaker.d, corner.watch.d]) assert.ok(d * u >= PRESS - 0.01, size);
  assert.ok(corner.watch.d > corner.speaker.d, size);
});

each('words and buttons stay in the room', ({ room, menu, logo: [x, y, k], corner }, size) => {
  above(room.left, menu.x, size);
  above(menu.y + menu.height * Math.cos(angle), room.bottom, size);
  above(room.left, x + LOGO.left * k, size);
  above(x + LOGO.right * k, room.right, size);
  above(room.top, y + LOGO.top * k, size);
  above(box(corner.speaker).right, room.right, size);
  above(box(corner.watch).bottom, room.bottom, size);
});

each('the name, the places and the round buttons keep apart', ({ u, menu, logo: [, y, k], corner }, size) => {
  above(y + LOGO.bottom * k, menu.y, size);
  const watch = box(corner.watch);
  above(watch.right + APART / u, box(corner.speaker).left, size);
  // The column may be as wide as it likes, it passes over them.
  if (menu.x + (menu.long + 250) * menu.size > watch.left) above(line(menu, menu.height, watch.left) + APART / u, watch.top, size);
});

each('his fist stays off the words, and he is still the largest thing', ({ W, tall, menu, hole: [cx, cy], pip }, size) => {
  if (tall) above(cy + REACH.fist * pip, line(menu, 0, cx), size);
  else above(menu.x + menu.long * menu.size, cx + REACH.left * pip, size);
  assert.ok((REACH.right - REACH.left) * pip > W * 0.45 || W > 2000, size);
});
