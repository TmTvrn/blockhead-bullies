import * as T from 'three';
import { stand, ready } from './kit.js';
import { plain } from '../paint.js';
const go = stand();
Object.keys(plain)
  .slice(0, 9)
  .forEach((k, i) => {
    const m = new T.Mesh(new T.SphereGeometry(0.62, 64, 48), plain[k]);
    m.position.set((i % 3) * 1.5 - 1.5, 3.6 - Math.floor(i / 3) * 1.4, 0);
    m.castShadow = true;
    go.scene.add(m);
  });
go.look(0, 0.05, 14, [0, 2.2, 0]);
ready();
