// Warm evening haze: peach towards the sun, lilac away from it, thickest low down. Every material ends with mist().
const HAZE = (much) => `#define HAZE_ ${much.toFixed(2)}
varying vec3 vWorld;
vec3 haze(vec3 c){vec3 d=vWorld-cameraPosition;float far=length(d);vec3 n=d/far;
float s=pow(max(0.,dot(n,normalize(vec3(.62,.12,-1.)))),4.);
float f=HAZE_*(1.-exp(-pow(far*.0085,1.6)*mix(1.25,.7,smoothstep(0.,30.,vWorld.y))));
return mix(c,mix(vec3(.56,.42,.45),vec3(1.0,.62,.42),s),f);}
`;
export function mist(s, much = 1) {
  s.vertexShader =
    'varying vec3 vWorld;\n' +
    s.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      {vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      vWorld=(modelMatrix*q).xyz;}`,
    );
  s.fragmentShader = HAZE(much) + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=haze(outgoingLight);\n#include <opaque_fragment>').replace('#include <fog_fragment>', '');
}
// The toys stand out: hardly any haze on them.
export const thin = (s) => mist(s, 0.25);
