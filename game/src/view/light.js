// One lighting rig for the stage, the title and the render lab. A top face in
// full sun shows its palette colour at almost exactly 1.0. The sun stands in
// the south-west, low enough for long shadows and for the cut land to glow.
import * as T from 'three';
import { makeNow } from './land/air.js';

export function makeLights(scene, { shadows = true, size = 2048, span = 17 } = {}) {
  const now = makeNow();
  const sky = new T.HemisphereLight();
  const sun = new T.DirectionalLight();
  const offset = new T.Vector3(-10.5, 15, 10.5);
  sun.position.copy(offset);
  if (shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(size, size);
    const c = sun.shadow.camera;
    c.left = c.bottom = -span;
    c.right = c.top = span;
    c.near = 1;
    c.far = 70;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 2.4;
  }
  // A kicker from behind picks silhouettes off the ground.
  const rim = new T.DirectionalLight(0xffffff, 0.55);
  rim.position.set(6, 7, -10);
  scene.add(sky, sun, sun.target, rim);
  const wear = (n) => {
    sky.color.copy(n.sky);
    sky.groundColor.copy(n.ground);
    sky.intensity = n.skyI;
    sun.color.copy(n.sun);
    sun.intensity = n.sunI;
    rim.color.copy(n.rim);
  };
  wear(now);
  return {
    sky, sun, rim, now, wear,
    // Snap the shadow frustum to its own texels, or edges crawl as Pip runs.
    follow(x, y, z) {
      const texel = 2 * span / size;
      sun.target.position.set(Math.round(x / texel) * texel, Math.round(y / texel) * texel, Math.round(z / texel) * texel);
      sun.position.copy(sun.target.position).addScaledVector(offset, 1.6);
      sun.target.updateMatrixWorld();
    },
  };
}
