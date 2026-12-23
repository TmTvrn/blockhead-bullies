import * as T from 'three';
import { pink, pinkDeep } from '../../core/palette.js';
import { bake, group, put } from './kit.js';

const { sin, max } = Math;

export function makeYarn() {
  const root = group(),
    ball = group(root);
  put(
    ball,
    bake('yarn/ball', ({ ball: orb, add }) => {
      orb(pinkDeep, 0, 0, 0, 0.285, 1, 16);
      const tones = [pink, 0xff6fb9, pinkDeep];
      // Bundles of parallel strands, each wound at its own angle.
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 4; j++) {
          const off = (j - 1.5) * 0.068,
            r = Math.sqrt(0.3 * 0.3 - off * off) + 0.005 * (i % 3);
          add(new T.TorusGeometry(r, 0.036, 4, 22).translate(0, 0, off), tones[(i + j) % 3], 0, 0, 0, i * 2.4, i * 1.13);
        }
    }),
  );
  const tail = put(
    root,
    bake('yarn/tail', ({ tube, ball: orb }) => {
      tube(
        pink,
        [
          [0.1, -0.27, 0.12],
          [0.3, -0.31, 0.2],
          [0.5, -0.31, 0.08],
          [0.62, -0.31, 0.26],
          [0.82, -0.29, 0.22],
          [0.86, -0.22, 0.12],
        ],
        0.032,
        24,
        6,
      );
      orb(0x62ecd1, 0.86, -0.2, 0.11, 0.05, 1, 10);
    }),
  );
  return {
    root,
    update(_state, t = 0) {
      ball.rotation.set(0.3 * sin(t * 1.9), t * 0.9, 0);
      ball.position.y = 0.03 * max(0, sin(t * 3.8));
      tail.rotation.y = 0.12 * sin(t * 1.9);
    },
  };
}
