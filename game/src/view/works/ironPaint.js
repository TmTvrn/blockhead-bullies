// The paint on everything the bullies built. Steel that comes between the lens
// and Pip thins out in a pattern of holes instead of hiding him. That is
// comfort for the camera, the look never depends on it.
import * as T from 'three';

// How far Pip is from the lens. Steel is whole beyond 0.75 of that and gone at
// 0.55. In a wide shot he is far away and nothing has to make room for him.
const reach = { value: 0 };
const MOST = 14;

export const clearView = (camera, h) => {
  const d = Math.hypot(camera.position.x - h.x, camera.position.y - h.y - 0.8, camera.position.z - h.z);
  reach.value = Math.min(d, MOST);
};

const holes = `
float grid(vec2 p) {
  vec2 a = floor(mod(p, 2.));
  vec2 b = floor(mod(p * .5, 2.));
  return (4. * mod(2. * a.x + 3. * a.y, 4.) + mod(2. * b.x + 3. * b.y, 4.) + .5) / 16.;
}`;

// With `floors` the mesh says itself which parts stay (see Forge.solid).
export function ironPaint({ floors = false, ...more } = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, ...more });
  m.onBeforeCompile = (s) => {
    s.uniforms.uReach = reach;
    if (floors) s.vertexShader = `attribute float whole;\nvarying float vWhole;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWhole = whole;')}`;
    s.fragmentShader = `uniform float uReach;\n${floors ? 'varying float vWhole;\n' : ''}${holes}\n${s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (${floors ? 'vWhole < .5 && ' : ''}(length(vViewPosition) / max(uReach, .01) - .55) / .2 < grid(gl_FragCoord.xy)) discard;`)}`;
  };
  m.customProgramCacheKey = () => `iron${floors}`;
  return m;
}
