// What a polished floor shows: the room once more, upside down, drawn small and blurred. One extra pass a frame, only while the floor is seen.
// Small because the floor is not glass: 240 wide is plenty, and its smaller copies (mipmaps) are the blur.
import * as T from 'three';
export function mirror(height, width = 240) {
  const target = new T.WebGLRenderTarget(width, Math.round(width / 1.5), {
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    }),
    eye = new T.PerspectiveCamera(),
    flip = new T.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * height, 0, 0, 1, 0, 0, 0, 0, 1),
    plane = new T.Vector4(),
    box = new T.Box3(),
    gone = [];
  target.texture.name = 'mirror';
  eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false;
  let drawn = -1,
    busy = false;
  // On: 1 as soon as there is something to show. A camera below the floor sees no mirror.
  const uniforms = {
    tMirror: { value: target.texture },
    uMirror: { value: new T.Vector3(0, height, Math.log2(width)) },
    uScreen: { value: new T.Vector2() },
  };
  return {
    uniforms,
    dispose: () => target.dispose(),
    draw(renderer, scene, camera, floors) {
      const now = renderer.info.render.frame;
      if (busy || drawn === now || !camera.isPerspectiveCamera) return;
      const old = renderer.getRenderTarget(),
        up = camera.matrixWorld.elements[13] > height + 0.02;
      if (old) old.viewport ? uniforms.uScreen.value.set(old.width, old.height) : 0;
      else renderer.getDrawingBufferSize(uniforms.uScreen.value);
      uniforms.uMirror.value.x = up ? 1 : 0;
      if (!up) return;
      busy = true;
      // The same eye behind the floor. Its picture is turned left to right as well, so that front faces stay front faces.
      eye.matrixWorld.copy(flip).multiply(camera.matrixWorld);
      eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
      eye.layers.mask = camera.layers.mask;
      eye.near = camera.near;
      eye.far = camera.far;
      const e = eye.projectionMatrix.copy(camera.projectionMatrix).elements;
      e[0] *= -1;
      e[4] *= -1;
      e[8] *= -1;
      e[12] *= -1;
      // The near plane is the floor: what lies below it must not show.
      plane.set(0, 1, 0, -height).applyMatrix4(new T.Matrix4().copy(eye.matrixWorld).transpose());
      const qx = (Math.sign(plane.x) * Math.sign(e[0]) + e[8]) / e[0],
        qy = (Math.sign(plane.y) + e[9]) / e[5],
        qw = (1 + e[10]) / e[14],
        k = 2 / (plane.x * qx + plane.y * qy - plane.z + plane.w * qw);
      e[2] = plane.x * k;
      e[6] = plane.y * k;
      e[10] = plane.z * k + 1;
      e[14] = plane.w * k;
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      // Its cost is the shapes, not the pixels: leave out what lies below the floor and what is too small to be made out in a blur.
      scene.traverseVisible((o) => {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
        const g = o.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
        if (box.max.y < height + 0.04 || box.max.distanceTo(box.min) < 0.25) gone.push(o);
      });
      const layers = gone.map((o) => o.layers.mask);
      gone.forEach((o) => (o.layers.mask = 0));
      const seen = floors.map((m) => m.visible),
        { autoUpdate } = renderer.shadowMap,
        { enabled } = renderer.xr;
      floors.forEach((m) => (m.visible = false));
      renderer.shadowMap.autoUpdate = false;
      renderer.xr.enabled = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, eye);
      renderer.setRenderTarget(old);
      renderer.shadowMap.autoUpdate = autoUpdate;
      renderer.xr.enabled = enabled;
      floors.forEach((m, i) => (m.visible = seen[i]));
      gone.forEach((o, i) => (o.layers.mask = layers[i]));
      gone.length = 0;
      drawn = renderer.info.render.frame;
      busy = false;
    },
  };
}
