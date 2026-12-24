import * as T from 'three';
import { pbr } from '../common/pbr.js';
import { BOMB_D, BOMB_Y, SAW_D, SAW_Y, WALL_D, WALL_Y, ray } from './place.js';

// Stand-in: the wall with its gate, and the two platforms.
export function makeWalls({ mist }) {
  const root = new T.Group(),
    mat = pbr({ color: '#3b3a52', roughness: 0.5, mist }),
    steps = [],
    box = (x0, x1, top, z0, z1) => {
      const m = new T.Mesh(new T.BoxGeometry(x1 - x0, top + 12, z0 - z1), mat);
      m.position.set((x0 + x1) / 2, (top - 12) / 2, (z0 + z1) / 2);
      m.castShadow = m.receiveShadow = true;
      root.add(m);
      steps.push((x, z) => (x > x0 && x < x1 && z < z0 && z > z1 ? top : null));
    };
  box(ray(350, 0, SAW_D).x, ray(655, 0, SAW_D).x, SAW_Y, -SAW_D + 2, -SAW_D - 3);
  box(ray(1020, 0, BOMB_D).x, ray(1465, 0, BOMB_D).x, BOMB_Y, -BOMB_D + 2, -BOMB_D - 3);
  box(ray(600, 0, WALL_D).x, ray(860, 0, WALL_D).x, WALL_Y, -WALL_D + 1.5, -WALL_D - 8);
  box(ray(1125, 0, WALL_D).x, ray(1500, 0, WALL_D).x, WALL_Y, -WALL_D + 1.5, -WALL_D - 8);
  return { root, steps, update() {}, quality() {} };
}
