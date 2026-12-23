import * as T from 'three';
import { blue, gold, pink } from '../../core/palette.js';
import { ink, shape, sharedPaint } from '../kit/builder.js';
import { PI, half, sides } from '../kit/curves.js';

const WIDE = 1.9,
  TALL = 1.9,
  DEEP = 0.28;

// Somebody's front door, still wearing the hinges it was torn off with.
// The knob sits proud of the middle and is the only pink on any bully.
export function door({ box, drum, add }) {
  const w = WIDE,
    h = TALL,
    d = DEEP,
    f = d / 2;
  box(ink, 0, 0, 0, w, h, d * 0.82);
  box(blue, 0, 0.02, 0, w - 0.13, h - 0.13, d);
  // Panels are cut as ink frames, so the lines hold at distance. The back
  // face gets the same two rails because the camera sees that side as well.
  for (const x of sides)
    for (const [y, tall] of [
      [0.54, 0.5],
      [-0.5, 0.58],
    ]) {
      box(ink, x * 0.45, y, 0, 0.66, tall, d + 0.03);
      box(blue, x * 0.45, y, 0, 0.5, tall - 0.16, d + 0.075);
    }
  box(gold, 0, 0.54, f + 0.02, 0.1, 0.34, 0.09); // letter slot, turned on its end
  for (const y of [-0.62, 0.02, 0.66]) {
    box(gold, -w / 2 - 0.03, y, 0.05, 0.2, 0.25, 0.34);
    box(gold, -w / 2 - 0.19, y + 0.04, -0.02, 0.2, 0.2, 0.09, 0, 0.5, y * 0.4);
  }
  drum(gold, 0, -0.04, f + 0.03, 0.3, 0.3, 0.07, 8, half, 0, PI / 8);
  drum(ink, 0, -0.04, f + 0.1, 0.12, 0.12, 0.1, 6, half);
  add(new T.SphereGeometry(0.215, 9, 6), pink, 0, -0.04, f + 0.24);
}

export function makeDoor() {
  const m = new T.Mesh(shape('blockade/door', door), sharedPaint);
  m.name = 'door';
  return m;
}
