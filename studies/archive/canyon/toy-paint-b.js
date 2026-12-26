// B: the lacquer of paint-fields.js worked out for every pixel. C: the same lacquer read from a baked sheet.
import * as T from 'three';
import { NOISE } from '../common/pbr.js';
import { BUMP, DENTS, FIELD_SET, FIELD_VARYINGS, FIELD_VERT, FIELDS } from './paint-fields.js';

const LOOKS = { envMapIntensity: 0.8, specularIntensity: 0.55 };
const END = (s, mist) => {
  s.fragmentShader = s.fragmentShader
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor.rgb*vKind.w;');
  mist(s);
};
export function paintB(mist, { dents, hit, size, torn }) {
  const m = new T.MeshPhysicalMaterial({ vertexColors: true, ...LOOKS });
  m.userData = { dents, hit };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDents: { value: dents }, uHit: hit, uSize: { value: size }, uTorn: { value: new T.Vector4(...torn) } });
    s.vertexShader = FIELD_VERT + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FIELD_SET);
    s.fragmentShader = (`${FIELD_VARYINGS}uniform vec4 uTorn;uniform float uHit,uSize;float gRough,gMetal,gDeep;${FIELDS}${DENTS}\n` + s.fragmentShader)
      .replace('#include <color_fragment>', `Paint q=lacquer(vAt,vKind,vColor.rgb,vHitA,vHitB,vShade,uSize,uTorn);gRough=q.rough;gMetal=q.metal;gDeep=q.deep;
        gDeep+=dent(vAt,q.col,gRough,gMetal,1.-smoothstep(.3,.7,vKind.y));diffuseColor.rgb=mix(q.col,vec3(1.),uHit*.4);`)
      .replace('#include <normal_fragment_maps>', BUMP);
    END(s, mist);
  };
  m.customProgramCacheKey = () => 'canyon-toy-b';
  return m;
}
export function paintC(mist, { dents, hit, sheet }) {
  const m = new T.MeshPhysicalMaterial({ vertexColors: true, map: sheet.color, normalMap: sheet.normal, roughnessMap: sheet.data, metalnessMap: sheet.data, ...LOOKS });
  m.userData = { dents, hit };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDents: { value: dents }, uHit: hit });
    s.vertexShader = 'attribute vec4 kind;varying vec4 vKind;varying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;vKind=kind;');
    s.fragmentShader = (`varying vec4 vKind;varying vec3 vAt;uniform float uHit;float gRough,gMetal,gDeep;${NOISE}${DENTS}\n` + s.fragmentShader)
      .replace('#include <color_fragment>', `vec4 data=texture2D(roughnessMap,vRoughnessMapUv);gRough=data.g;gMetal=data.b;
        gDeep=dent(vAt,diffuseColor.rgb,gRough,gMetal,1.-smoothstep(.3,.7,vKind.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),uHit*.4);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP);
    END(s, mist);
  };
  m.customProgramCacheKey = () => 'canyon-toy-c';
  return m;
}
