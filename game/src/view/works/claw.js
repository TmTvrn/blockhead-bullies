// The grabber that comes down for a whole hill. Four square fingers on a red
// head, on chains that go up farther than anybody can see.
import * as T from 'three';
import { ink, primer as P } from '../../core/palette.js';
import { Forge } from './forge.js';
import { links } from './iron.js';
import { ironPaint } from './ironPaint.js';

const { sin, cos, hypot, min } = Math;
// Bearings from the south. The gap in front is the widest: whoever stands there
// has to see the house going up between two fingers.
const FINGERS = [58, 122, -122, -58].map((a) => (a * Math.PI) / 180);
// Open and shut, in radians from straight down.
const WIDE = 0.75;
const TIGHT = 0.12;
// The head stays this much above the roofs, or it would hide what it steals.
const CLEAR = 3.6;

export function clawView(data) {
  const root = new T.Group();
  const { rx = 10.5, rz = 5.2 } = data;
  const paint = ironPaint();
  const mesh = (build) => {
    const f = new Forge(512);
    build(f);
    const m = f.mesh(paint);
    m.frustumCulled = false;
    return m;
  };
  const head = mesh((f) => {
    f.box(P.blue, 0, 5.6, 0, 7, 2.6, 5);
    f.hazard([-3.8, 4, 0], [3.8, 4, 0], 5.4, 0.8, { pitch: 1 });
    f.box(P.red, 0, 7.4, 0, 5, 1.2, 3.8);
    // It frowns while it works.
    for (const k of [-1, 1]) f.paper(P.amber, [[k * 0.7, 5.5], [k * 0.7, 6.1], [k * 2.6, 6.7], [k * 2.4, 5.6]], 2.52, 0.06);
    for (const [a, b] of [[-2, -1.4], [2, -1.4], [-2, 1.4], [2, 1.4]]) links(f, [a, 8, b], [a * 1.4, 64, b * 1.4], 2.2);
  });
  head.position.y = CLEAR;
  root.add(head);
  // A finger is hinged at the head and bends in at the knuckle.
  const fingers = FINGERS.map((a) => {
    const reach = 1 / hypot(sin(a) / rx, cos(a) / rz);
    const arm = new T.Group();
    arm.rotation.y = a;
    arm.position.y = 4.4 + CLEAR;
    const hinge = new T.Group();
    hinge.position.z = 2.9;
    const out = reach - hinge.position.z + 0.7;
    const top = mesh((f) => {
      f.beam(P.red, [0, 0, 0], [0, 0.4, out], 1.7, 1.3, P.red);
      f.drum(ink, 0, 0, 0, 0.95, 0.95, 2.2, 8, ink, 'x');
      f.beam(P.red, [0, 0.4, out - 0.3], [0, -6.4 - CLEAR, out + 0.5], 1.7, 1.2);
      f.drum(ink, 0, 0.4, out, 1, 1, 2.2, 8, ink, 'x');
      f.hazard([0, -3.2 - CLEAR, out + 0.1], [0, -6.6 - CLEAR, out + 0.5], 2, 1.5, { pitch: 0.9 });
      f.beam(P.ironLight, [0, -6.4 - CLEAR, out + 0.5], [0, -8 - CLEAR, out - 1.6], 1.6, 0.8);
    });
    hinge.add(top);
    arm.add(hinge);
    root.add(arm);
    return hinge;
  });
  let shut = 0;
  return {
    root,
    far: 400,
    update(thing, t, dt) {
      const { claw } = thing;
      root.rotation.y = 0;
      root.position.set(claw.x, claw.y, claw.z);
      shut += (claw.shut - shut) * min(1, dt * 14);
      for (const h of fingers) h.rotation.x = -WIDE * (1 - shut) + TIGHT * shut * 0.5;
      root.visible = thing.phase !== 'sit';
    },
  };
}
