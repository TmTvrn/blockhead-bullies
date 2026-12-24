import * as T from 'three';

// Stand-in.
export function makeMagnet() {
  return { root: new T.Group(), steps: [], update() {}, quality() {} };
}
