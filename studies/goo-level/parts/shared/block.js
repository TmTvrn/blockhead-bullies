// A thrown block of sponge.

import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const blockParts = (K) => {
  const g = new RoundedBoxGeometry(1.34, 1.1, 1.34, 4, 0.2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 1 + 0.05 * (K.noise(x * 2.4 + 3, y * 2.4, z * 2.4) - 0.5);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.deleteAttribute('uv');
  return [K.own('foam', 'block', g)];
};
