import * as T from 'three';

// Stand-in.
export function makeSky() {
  return { root: new T.Group(), update() {}, quality() {} };
}
