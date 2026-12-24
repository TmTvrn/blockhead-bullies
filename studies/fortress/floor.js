import * as T from 'three';
import { pbr } from '../common/pbr.js';
import { EDGE } from './place.js';

// Stand-in.
export function makeFloor({ mist }) {
  const root = new T.Group(),
    m = new T.Mesh(new T.BoxGeometry(70, 2, 40), pbr({ color: '#1b1826', roughness: 0.25, mist }));
  m.position.set(0, -1, EDGE + 20);
  m.receiveShadow = true;
  root.add(m);
  return { root, update() {}, quality() {} };
}
