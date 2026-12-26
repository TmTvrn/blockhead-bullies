// Everything behind and between: dusk, the distant castle, mist, beams, embers.
import * as T from 'three';
import { dusk, makeBeams, makeDome, makeEmbers, makeMist } from './sky-air.js';
import { makeCastle } from './sky-castle.js';

export function makeSky({ calm, renderer }) {
  const root = new T.Group(),
    clock = { value: 0 },
    evening = { value: dusk() },
    beams = makeBeams(clock),
    mist = makeMist(clock),
    embers = makeEmbers(clock, renderer);
  root.add(makeDome(clock, evening), ...makeCastle(clock, evening), mist, beams, embers);
  return {
    root,
    beams,
    // Four lamps as { x, y, z, dir: { x, y, z }, long?, wide? }: left above, left below, right above, right below.
    follow: beams.userData.follow,
    update(dt, time, still = calm) {
      if (!still) clock.value = time;
    },
    quality(level) {
      mist.userData.level(level);
      embers.userData.level(level);
    },
  };
}
