// Cool haze, thickest far away, with a pale beam from above. Every material of the lab ends with mist().
const HAZE = `varying vec3 vWorld;
vec3 haze(vec3 c){vec3 d=vWorld-cameraPosition;float far=length(d);
float f=1.-exp(-pow(far*.0225,2.2));vec3 a=mix(vec3(.075,.085,.15),vec3(.27,.36,.50),exp(-pow(length(vWorld.xz-vec2(1.,-24.))*.085,2.)));
return mix(c,a,f);}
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
// The same, but most of it kept off: for the characters, who must stand out clear.
export function thin(s) {
  mist(s);
  s.fragmentShader = s.fragmentShader.replace('outgoingLight=haze(outgoingLight);', 'outgoingLight=mix(outgoingLight,haze(outgoingLight),.16);');
}
