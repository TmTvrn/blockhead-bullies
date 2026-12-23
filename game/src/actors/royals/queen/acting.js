// Which routine she plays, what flies off her and what comes out of her fan.
import { fan, gasp, point, scold } from './court.js';
import { gone, huff, leave } from './exit.js';
import { laugh } from './laugh.js';
import { calm, idle } from './rest.js';
import { makeRig } from './rig.js';
import { dizzy, gust, pant, rush, shriek, waltz, wind } from './tricks.js';

const ROUTINES = { laugh, fan, point, scold, gasp, wind, waltz, rush, pant, gust, shriek, dizzy, huff, leave, gone };

export function makeActing(parts) {
  const { pose, shoes, hair, shoe, gusts } = makeRig(parts);

  // `loose` is the box that is coming down, `shoe` where the shoe is.
  function shed(t, k, p, extra, still) {
    shoes[1].visible = !extra.shoe;
    shoe.visible = !!extra.shoe;
    if (shoe.visible) {
      const [x, y, z, size] = extra.shoe;
      shoe.position.set(x, y, z);
      shoe.scale.setScalar(1.7 * size);
      shoe.rotation.set(t * 7 * still, 0, t * 4 * still);
    }
    hair.forEach((l, i) => {
      l.visible = k === 'gasp' && extra.loose === i + 1 && p < 0.95;
      if (!l.visible) return;
      const u = p * 1.5;
      l.position.set(0.6 + 3.6 * u, 2.5 + 6 * u - 6.4 * u * u, 1 + 1.6 * u);
      l.rotation.set(u * 7 * still, 0, u * 4 * still);
    });
  }

  return (t, k, p, m, w, c) => {
    const { extra } = c;
    shed(t, k, p, extra, calm(c));
    const front = k === 'gust' ? extra.front || 0 : 0;
    gusts.forEach((g, i) => {
      const z = front - i * 0.9;
      g.visible = z > 1;
      g.position.set(0, 0, z - 0.7);
    });
    pose((ROUTINES[k] || idle)(t, p, c, (extra.look || 0) * 0.8), extra.lost || 0);
  };
}
