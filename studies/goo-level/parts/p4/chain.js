// One link of the steel chains of the lift.
import * as T from 'three';

export const linkParts = (K) => {
  const g = new T.TorusGeometry(0.105, 0.036, 6, 11);
  g.scale(0.78, 1.35, 1);
  g.deleteAttribute('uv');
  return [K.own('steel', 'link', g)];
};
