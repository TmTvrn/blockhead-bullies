// The picture of all blows on one toy: a blow stamps into it once, and a hundred blows cost no more to draw than one. What a stamp looks like, its maker says:
// hero-v2/skin/damage.js (dents, chips, soot) and bullies-v2/skin/damage.js (bowls and tears).
//   makeBlows(renderer, toys, joints, { size, lean, usual, varyings, vertexShader, stamp })
//     toys, joints   geometries laid out on one sheet, and which joint each hangs on: a blow marks only the joint it hit
//     lean           the picture is made by the first blow, and given back by clear(). Who was never hit costs nothing
//     usual          r (size) and chip of a blow that does not say its own
//     varyings, vertexShader, stamp   the formula of one blow: p = place on the toy, at = its middle, along = where it came from, power = dent, scrape, chip, soot
//   -> { texture, clear(), hit(which, at, { r, dent, scrape, chip, soot, along }) }     `which` is the mesh that was hit, `at` a place on it before it bends
import * as T from 'three';
const HELPERS = `
        float h(vec3 q){q=fract(q*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.x+q.y)*q.z);}
        float noise(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const picture = (size) =>
  new T.WebGLRenderTarget(size, size, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    type: T.HalfFloatType,
  });
// Only the deeper of two blows counts where they meet.
const stamping = (varyings, vertexShader, main) =>
  new T.ShaderMaterial({
    side: T.DoubleSide,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: T.CustomBlending,
    blendEquation: T.MaxEquation,
    blendSrc: T.OneFactor,
    blendDst: T.OneFactor,
    uniforms: {
      at: { value: new T.Vector3() },
      along: { value: new T.Vector3(1, 0, 0) },
      r: { value: 0.2 },
      power: { value: new T.Vector4() },
      seed: { value: 0 },
    },
    vertexShader,
    fragmentShader: `${varyings}uniform vec3 at,along;uniform float r,seed;uniform vec4 power;${HELPERS}${main}`,
  });
// Draws into the picture and leaves the renderer as it was.
function drawInto(renderer, target, draw) {
  const old = renderer.getRenderTarget(),
    { autoClear, toneMapping } = renderer,
    { autoUpdate } = renderer.shadowMap;
  renderer.autoClear = false;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.NoToneMapping;
  renderer.setRenderTarget(target);
  draw();
  renderer.setRenderTarget(old);
  Object.assign(renderer, { autoClear, toneMapping });
  renderer.shadowMap.autoUpdate = autoUpdate;
}
function wipe(renderer, color) {
  renderer.getClearColor(color);
  const alpha = renderer.getClearAlpha();
  renderer.setClearColor(0, 0);
  renderer.clear();
  renderer.setClearColor(color, alpha);
}
export function makeBlows(renderer, toys, joints, { size, lean, usual, varyings, vertexShader, stamp }) {
  const target = picture(size),
    material = stamping(varyings, vertexShader, stamp),
    scene = new T.Scene(),
    camera = new T.Camera(),
    color = new T.Color();
  const meshes = toys.map((geometry) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });
  const clear = () => (lean ? target.dispose() : drawInto(renderer, target, () => wipe(renderer, color)));
  clear();
  return {
    texture: target.texture,
    clear,
    hits: 0,
    hit(which, at, { r = usual.r, dent = 1, scrape = 0.8, chip = usual.chip, soot = 0, along } = {}) {
      const u = material.uniforms;
      u.at.value.copy(at);
      if (along) u.along.value.copy(along).normalize();
      else u.along.value.randomDirection();
      u.r.value = r;
      u.power.value.set(dent, scrape, chip, soot);
      u.seed.value = Math.random() * 90;
      meshes.forEach((mesh, i) => (mesh.visible = joints[i] === joints[which]));
      drawInto(renderer, target, () => renderer.render(scene, camera));
      this.hits++;
    },
  };
}
