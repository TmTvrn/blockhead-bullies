// Dusk haze: violet above, glowing orange low down and between the walls. Every material ends with mist().
const HAZE = `varying vec3 vWorld;
vec3 haze(vec3 c){vec3 d=vWorld-cameraPosition;float far=length(d);vec3 n=d/far;
float low=exp(-max(0.,vWorld.y+1.)*.16);
float f=1.-exp(-pow(max(0.,far-9.)*.0125,1.35)*(1.+2.2*low));
vec3 warm=mix(vec3(.62,.25,.13),vec3(.36,.20,.24),smoothstep(-.1,.45,abs(n.x)));
return mix(c,mix(warm,vec3(.11,.07,.11),smoothstep(0.,16.,vWorld.y)),f*.92);}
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
