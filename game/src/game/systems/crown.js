// The last thing that falls.
import { ease, mix } from '../../core/math.js';
import { setState } from '../hero/body.js';
import { sendHome } from '../hero/mitts.js';

const { sin, min, max, PI } = Math;
// Pip's win pose expects the crown this many seconds in.
const POSE = 1.4;

export function crownFalls(stage, { x, y, z }) {
  stage.crown = { x, y: y + 4.4, z, age: 0, from: { x, y: y + 4.4, z }, time: 3.1 };
}

// Up it goes, over and over, and there is only one bare head up here.
export function tickCrown(stage, dt) {
  const c = stage.crown;
  if (!c) return;
  const h = stage.hero;
  c.age += dt;
  if (stage.status === 'live') {
    stage.status = 'won';
    sendHome(stage);
    h.inv = 0;
  }
  // He looks up, then holds still, and his win pose catches the rest.
  if (h.state !== 'win') {
    c.age = min(c.age, c.time - POSE);
    if (h.state === 'ground' && c.age >= c.time - POSE) {
      setState(h, 'win');
      h.vx = h.vz = 0;
    }
  }
  if (h.state === 'win') h.yaw += (stage.camera.yaw - h.yaw) * min(1, dt * 6);
  if (h.crowned) return;
  const u = min(1, c.age / c.time);
  c.x = mix(c.from.x, h.x, ease(u));
  c.z = mix(c.from.z, h.z, ease(u));
  c.y = mix(c.from.y, h.y + 1.62, u * u) + 5.5 * sin(PI * u);
  if (u < 1) return;
  h.crowned = true;
  h.age = max(h.age, 0);
  stage.emit({ type: 'crown', x: h.x, y: h.y + 1.7, z: h.z });
  stage.emit({ type: 'win', x: h.x, y: h.y, z: h.z });
  stage.later(4.6, () => {
    stage.status = 'win';
  });
}
