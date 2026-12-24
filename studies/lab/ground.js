import * as T from 'three';
import { pbr } from '../common/pbr.js';
import { HOLE } from './place.js';

// Stand-in. Returns { root, update(dt, time, calm, me), quality(level), steps, blocks, glow(x, y, z, power) }.
export function makeGround({ mist }) {
  const root = new T.Group(),
    s = new T.Shape([[-30, -40], [30, -40], [30, 14], [-30, 14]].map(([x, z]) => new T.Vector2(x, -z)));
  s.holes.push(new T.Path(HOLE.map(([x, z]) => new T.Vector2(x, -z))));
  const m = new T.Mesh(new T.ShapeGeometry(s).rotateX(-Math.PI / 2), pbr({ color: '#5d5272', color2: '#7a6d92', coat: 0.6, mist }));
  m.receiveShadow = true;
  root.add(m);
  return { root, update() {}, quality() {} };
}
