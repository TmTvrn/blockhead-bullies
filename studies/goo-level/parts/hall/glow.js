// Light of the hall without a body: halos, daylight, and the shine of the big tank.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glowMaterial, shaftMaterial } from './materials.js';

const { sin, hypot, max, min } = Math;

// Halos round lamps and windows: one instanced square each, always facing us. halos: [[x, y, z, r, red, green, blue], ...]
export function halosOf(halos, uniforms) {
  const quad = new T.InstancedBufferGeometry();
  const q = new T.PlaneGeometry(1, 1);
  quad.index = q.index;
  quad.setAttribute('position', q.attributes.position);
  quad.instanceCount = halos.length;
  quad.setAttribute('spot', new T.InstancedBufferAttribute(new Float32Array(halos.flatMap((h) => h.slice(0, 4))), 4));
  quad.setAttribute(
    'tint',
    new T.InstancedBufferAttribute(new Float32Array(halos.flatMap((h) => [h[4], h[5], h[6], 1])), 4),
  );
  const glow = new T.Mesh(quad, glowMaterial(uniforms));
  glow.frustumCulled = false;
  glow.renderOrder = 3;
  return glow;
}

// All daylight in one draw: it only adds, so order does not matter.
export function shaftsOf(cones, uniforms) {
  const shafts = new T.Mesh(mergeGeometries(cones), shaftMaterial(uniforms));
  shafts.renderOrder = 4;
  return shafts;
}

// The big tank shines through the haze from the very first step; close by the shine is gone.
export function tankShine(ctx, group) {
  const shine = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { k: { value: 0 } },
      vertexShader:
        'varying vec2 q;void main(){q=position.xy;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy*vec2(26.,44.);gl_Position=projectionMatrix*v;}',
      fragmentShader:
        'varying vec2 q;uniform float k;void main(){float d=max(0.,1.-length(q));gl_FragColor=vec4(vec3(.50,.86,.10)*d*d*k,1.);}',
    }),
  );
  shine.position.set(0, 62, -114);
  shine.renderOrder = 5;
  shine.frustumCulled = false;
  group.add(shine);
  return (t) => {
    const e = ctx.camera.position;
    const d = hypot(e.x - shine.position.x, e.z - shine.position.z);
    const k = max(0, min(1, (d - 40) / 60)) * (ctx.L.flags.drained ? 0 : 1);
    shine.visible = k > 0.01;
    shine.material.uniforms.k.value = 0.5 * k * (0.92 + 0.08 * sin(t * 0.7));
  };
}
