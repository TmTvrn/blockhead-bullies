// Drawing many at once. many(): equal bodies, one draw. makeCrowd(): many small shapes of one material together in one draw.
import * as T from 'three';

export const many = (scene, geometry, material, count) => {
  const o = new T.InstancedMesh(geometry, material, count);
  o.frustumCulled = false;
  o.userData.always = true;
  o.castShadow = true;
  o.receiveShadow = true;
  o.count = 0;
  o.visible = false;
  scene.add(o);
  return o;
};

// list: [[geometry, how many], ...]. Each of `shapes` is used like an instanced mesh: count, setMatrixAt; show(any) when all are placed.
export const makeCrowd = (scene, material, list) => {
  const sum = (f) => list.reduce((s, l) => s + f(l), 0),
    o = new T.BatchedMesh(
      sum(([, n]) => n),
      sum(([g]) => g.attributes.position.count),
      sum(([g]) => g.index.count),
      material,
    );
  o.perObjectFrustumCulled = o.sortObjects = o.frustumCulled = false;
  o.receiveShadow = true;
  o.name = 'folk';
  o.visible = false;
  scene.add(o);
  const shapes = list.map(([g, n]) => {
    const id = o.addGeometry(g),
      ids = Array.from({ length: n }, () => {
        const k = o.addInstance(id);
        o.setVisibleAt(k, false);
        return k;
      });
    return {
      count: 0,
      shown: 0,
      setMatrixAt(i, m) {
        o.setMatrixAt(ids[i], m);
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
