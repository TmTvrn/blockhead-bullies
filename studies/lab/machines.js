import * as T from 'three';

// Stand-in. Returns { root, update(dt, time, calm, me), quality(level) }.
export function makeMachines(ctx) {
  const root = new T.Group();
  return { root, update() {}, quality() {} };
}
