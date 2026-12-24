// The pink force that holds him together: a disc of flowing light that sits inside a metal cuff. (First stand-in.)
import * as T from 'three';
export const flow = { uTime: { value: 0 }, uPush: { value: 0 } };
/** A disc in the xz plane, facing +y, `r` rig units wide in radius. */
export function makePortal(r = 0.27) {
  return new T.Mesh(new T.CircleGeometry(r, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff2f92' }));
}
export function tick(dt) { flow.uTime.value += dt; }
