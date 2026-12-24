// Warm evening haze: peach towards the sun, lilac away from it, thickest low down. Every material ends with mist().
const HAZE = `varying vec3 vWorld;
vec3 haze(vec3 c){vec3 d=vWorld-cameraPosition;float far=length(d);vec3 n=d/far;
float s=pow(max(0.,dot(n,normalize(vec3(.62,.12,-1.)))),4.);
float f=1.-exp(-pow(far*.0085,1.6)*mix(1.25,.7,smoothstep(0.,30.,vWorld.y)));
return mix(c,mix(vec3(.62,.44,.50),vec3(1.15,.66,.36),s),f);}
`;
export function mist(s) {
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
  s.fragmentShader = HAZE + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=haze(outgoingLight);\n#include <opaque_fragment>').replace('#include <fog_fragment>', '');
}
