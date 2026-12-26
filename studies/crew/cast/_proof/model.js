import * as T from 'three';
import { Board } from '../../../bullies-v2/kit/solid.js';
import { glass, liquid, crystal, lava, sponge, grains, tire, rubber, Tread, Coil, Tube, goo } from '../../kit/stuff.js';
export function makeModel() {
  const nodes = [{ name: 'all', at: [0, 0, 0] }],
    parts = [],
    b = new Board(),
    put = (mesh, x, y, z = 0) => {
      mesh.position.set(x, y, z);
      parts.push({ node: 'all', mesh, name: 'm' });
      return mesh;
    };
  b.box(0, 0.6, -1.2, 9, 0.2, 0.6);
  parts.push(b.take('all', 'red', 'bar'));
  const pot = new T.CylinderGeometry(0.62, 0.62, 1.7, 32),
    L = put(liquid(pot, {}), -3.6, 1.0);
  L.set(0.6, 0.25, 0);
  put(glass(new T.CylinderGeometry(0.7, 0.7, 1.9, 32)), -3.6, 1.0);
  put(crystal(new T.OctahedronGeometry(0.7), {}), -2, 0.8);
  put(lava(new T.SphereGeometry(0.7, 32, 20)), -0.4, 0.8);
  put(sponge(new T.BoxGeometry(1.2, 1.2, 1.2)), 1.2, 0.7);
  put(grains(new T.ConeGeometry(0.7, 0.8, 32)), 2.8, 0.4);
  put(rubber(tire({ r: 0.7, width: 0.5 })), 4.2, 0.7);
  const t = new Tread({
    wheels: [
      [-1, 0.4, 0.35],
      [1, 0.4, 0.35],
      [0.4, 0.8, 0.25],
    ],
    width: 0.5,
  });
  put(t.mesh, -2.2, 2.2);
  const c = new Coil({ h: 1.4 });
  c.stretch(1.4, 0.4);
  put(c.mesh, 0.6, 2);
  const s = new Tube(40, 0.16, goo(), 12);
  s.set(
    (u, o) => o.set(u * 1.6, 1.4 - u * u * 1.6, 0),
    (u) => 1 - 0.5 * u,
  );
  put(s.mesh, 2.2, 2);
  return { nodes, parts };
}
