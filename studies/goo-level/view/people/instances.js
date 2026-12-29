// Drawing many at once. many(): equal bodies, one draw. makeCrowd(): many small shapes of one material together in one draw.
import * as T from 'three';
import { lighter } from '../engine/chunks.js';
import { FAR, Flock } from '../engine/flock.js';

export const many = (ctx, geometry, material, count) => {
  const o = new Flock(geometry, material, count, { cast: true, receive: true });
  o.count = 0;
  return o.addTo(ctx, ctx.scene);
};

// list: [[geometry, how many], ...]. Each of `shapes` is used like an instanced mesh: count, setMatrixAt; show(any) when all are placed.
// Far from the camera each takes the lighter one of its two shapes.
export const makeCrowd = (ctx, material, list) => {
  const both = list.map(([g, n]) => [g, lighter(g, 0.012) ?? g, n]),
    sum = (f) => both.reduce((s, l) => s + f(l), 0),
    o = new T.BatchedMesh(
      sum(([, , n]) => n),
      sum(([g, h]) => g.attributes.position.count + h.attributes.position.count),
      sum(([g, h]) => g.index.count + h.index.count),
      material,
    ),
    at = new T.Vector3(),
    eye = ctx.camera.position;
  o.sortObjects = o.frustumCulled = false; // what is out of the picture is left out one by one
  o.receiveShadow = true;
  o.name = 'folk';
  o.visible = false;
  ctx.scene.add(o);
  const shapes = both.map(([near, far, n]) => {
    const id = [near, far].map((g) => o.addGeometry(g)),
      ids = Array.from({ length: n }, () => {
        const k = o.addInstance(id[0]);
        o.setVisibleAt(k, false);
        return k;
      });
    return {
      count: 0,
      shown: 0,
      setMatrixAt(i, m) {
        o.setMatrixAt(ids[i], m);
        o.setGeometryIdAt(ids[i], id[at.setFromMatrixPosition(m).distanceTo(eye) < FAR * ctx.detail ? 0 : 1]);
      },
      end() {
        for (let i = this.shown; i < this.count; i++) o.setVisibleAt(ids[i], true);
        for (let i = this.count; i < this.shown; i++) o.setVisibleAt(ids[i], false);
        this.shown = this.count;
      },
    };
  });
  return {
    shapes,
    show(any) {
      o.visible = any;
      for (const s of shapes) s.end();
    },
  };
};
