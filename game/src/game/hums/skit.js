// Bullies who only have each other, out of Pip's reach: only a clock and its
// noises. The view does the rest, so nobody in it can wake up, be hit or be
// counted.
import { SKITS, step } from './gags.js';

const LOUD = new Set(['laugh', 'gasp', 'fume', 'panic', 'ouch', 'notice']);

export function skit(stage, data) {
  const gag = SKITS[data.name];
  if (!gag) throw new Error(`Unknown skit ${data.name}`);
  const nobody = () => {};
  const cue = (kind, i) => {
    const e = { x: data.x, y: data.y + 1, z: data.z, yaw: data.yaw || 0 };
    if (LOUD.has(kind)) stage.emit({ type: kind, kind: gag.foes[i], ...e });
    else stage.emit({ type: 'gag', kind, who: gag.foes[i], ...e });
  };
  return {
    x: data.x,
    y: data.y,
    z: data.z,
    gag,
    age: data.start ?? 0,
    range: 60,
    tick(s, dt) {
      this.age += dt;
      step(gag, this.age, dt, nobody, nobody, cue);
    },
  };
}
