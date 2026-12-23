// The chimneys on the hat. Smoke comes in blocks here.
import * as T from 'three';
import { Swarm } from '../works/batch.js';
import { STACKS } from './overhang.js';

const { min } = Math;

// `puffs` a chimney.
export function makeSmoke(puffs, reduce) {
  const root = new Swarm([new T.BoxGeometry().toNonIndexed()], puffs * STACKS.length, new T.MeshLambertMaterial({ color: 0xffe3bd }), { cast: false, receive: false });
  return {
    root,
    update(t) {
      root.begin();
      STACKS.forEach(([x, y, z], j) => {
        for (let i = 0; i < puffs; i++) {
          const u = (t * (reduce ? 0.03 : 0.07) + i / puffs + j * 0.07) % 1;
          root.put(x + 9 * u * u, y + 26 * u, z - 6 * u, 5.4 * (1 - u) * min(1, u * 6) + 0.01, i + u * 1.5);
        }
      });
      root.end();
    },
  };
}
