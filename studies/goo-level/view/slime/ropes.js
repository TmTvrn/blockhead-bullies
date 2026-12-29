// A rope of goo: where it falls fast it is thin, with bulges. The shader bends it; streams.js and squirts.js move it.
import * as T from 'three';
import { geometry, tube } from './goo.js';
import { STREAM_V } from './shaders.js';

// newRope(partId or null, radius, how many times wider than that) -> { m: mesh, u: uniforms }
//   u: uGo speed at the mouth, uSide the way it is wide, uRun = seconds in the air, front, tail, radius   uForm = wide, bulges, splash at the end, fall
export function makeRopes({ calm }, { goo, add }) {
  const rows = [
      ...Array.from({ length: 27 }, (_, i) => i / 26),
      ...Array.from({ length: 9 }, (_, i) => 1.0002 + i / 8),
    ],
    shape = geometry(tube(rows, 26));
  return function newRope(id, r, wide) {
    const u = {
        uGo: { value: new T.Vector3() },
        uSide: { value: new T.Vector3(1, 0, 0) },
        uRun: { value: new T.Vector4(1, 1, 0, r) },
        uForm: { value: new T.Vector4(wide, calm ? 0.6 : 1, 1, 15) },
      },
      m = new T.Mesh(shape, goo('stream', { vertex: STREAM_V, uniforms: u, turned: true }));
    m.boundingSphere = new T.Sphere(new T.Vector3(), 1);
    m.name = 'stream';
    add(m, id);
    return { m, u };
  };
}
