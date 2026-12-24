import * as T from 'three';
import { pbr } from '../common/pbr.js';
import { road } from './place.js';

// Stand-in.
export function makeTrack({ mist }) {
  const root = new T.Group(),
    g = new T.PlaneGeometry(60, 60, 60, 60).rotateX(-Math.PI / 2).translate(0, 0, -12),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, road(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const m = new T.Mesh(g, pbr({ color: '#e0561c', color2: '#f07a2c', roughness: 0.25, coat: 0.7, mist }));
  m.receiveShadow = true;
  root.add(m);
  return { root, update() {}, quality() {} };
}
