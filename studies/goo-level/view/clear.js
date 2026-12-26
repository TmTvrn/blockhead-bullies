// What stands between the camera and the hero gets a soft round hole, so that a post or a pipe never hides him. Only things on that line take the
// version of their material that can do it; everything else stays as fast as it was. clearView(ctx) after ctx.bake(); .tick(eye, hero) every frame.
import * as T from 'three';
const HOLE = `
  { vec3 q = -vViewPosition; float all = length(uHero), k = dot(q, uHero) / all;
    if (k > 0. && k < all - 1.5 && dot(q, uClearUp) > uClearY) { float near = k / all, r = length(q - uHero / all * k) / max(near, .12), n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
      if (smoothstep(1.05, 1.25, r) < n) discard; }
    if (dot(q, q) < .8 && dot(q, q) < all * all * .2) discard; }
`;
export function clearView(ctx) {
  const uHero = { value: new T.Vector3(0, 0, -10) }, uClearUp = { value: new T.Vector3(0, 1, 0) }, uClearY = { value: 0 }, // never a hole in the floor at his feet: only what is higher than they are
     twins = new Map(), S = new T.Sphere(), at = new T.Vector3(), line = new T.Line3(), near = new T.Vector3(), skip = new Set([ctx.mats.slime, ctx.mats.clear]);
  function twin(m) {
    if (twins.has(m)) return twins.get(m); if (!m || Array.isArray(m) || skip.has(m) || !(m.isMeshStandardMaterial) || m.transparent || m.transmission > 0) { twins.set(m, null); return null; }
    const first = m.onBeforeCompile, key = m.customProgramCacheKey.call(m) + '|hole', c = m.clone(); c.userData = m.userData; c.customProgramCacheKey = () => key;
    c.onBeforeCompile = (s, r) => { first.call(m, s, r); Object.assign(s.uniforms, { uHero, uClearUp, uClearY }); s.fragmentShader = ('uniform vec3 uHero, uClearUp;uniform float uClearY;\n' + s.fragmentShader).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + HOLE); };
    twins.set(m, c); return c;
  }
  const list = ctx.list.filter((f) => f.m.material && !f.many).map((f) => ({ f, m: f.m, plain: f.m.material, clear: twin(f.m.material), on: false })).filter((o) => o.clear);
  // The second programs are built at the start, not at the first post.
  const warm = new T.Group(); { const g = new T.BufferGeometry(); for (const n of ['position', 'normal']) g.setAttribute(n, new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3)); g.setAttribute('edge', new T.Float32BufferAttribute([0, 0, 0], 1)); for (const o of new Set(list.map((l) => l.clear))) { const m = new T.Mesh(g, o); m.receiveShadow = true; warm.add(m); } }
  return { warm, count: () => list.filter((o) => o.on).length, tick(camera, hero) {
    line.start.copy(camera.position); line.end.copy(hero); uHero.value.copy(hero).applyMatrix4(camera.matrixWorldInverse); const long = line.distance(); uClearUp.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); uClearY.value = hero.y - 0.75 + 0.3 - camera.position.y;
    for (const o of list) { const { f, m } = o; if (m.material !== o.plain && m.material !== o.clear) continue; let on = false;
      if (m.layers.mask) { if (f.at) { S.center.copy(f.at); S.radius = f.r; } else { S.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld); } line.closestPointToPoint(S.center, true, near); on = near.distanceTo(S.center) < S.radius + 1.2;
        if (on && f.at) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; on = false; for (let i = 0; i <= 8 && !on; i++) { at.lerpVectors(line.start, line.end, (i / 8) * Math.max(0, 1 - 1.2 / long)); on = b.distanceToPoint(at) < 1.1; } } }
      if (on !== o.on) { o.on = on; m.material = on ? o.clear : o.plain; } }
  } };
}
