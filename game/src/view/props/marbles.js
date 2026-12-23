// Marbles, small and big. A course has hundreds of the small ones in one mesh.
import * as T from 'three';
import { ink, ivory } from '../../core/palette.js';
import { ease } from '../../core/math.js';
import { bake, group, put } from './kit.js';
import { idle } from './parts.js';

const { PI, sin, min } = Math;

// Swirls are traced through the glass, so they slide as the marble turns.
function glass(eye) {
  return new T.ShaderMaterial({
    fog: true,
    uniforms: T.UniformsUtils.merge([
      T.UniformsLib.fog,
      {
        uGlass: { value: new T.Color(0x35e8c6) },
        uDeep: { value: new T.Color(0x0b7f7c) },
        uAqua: { value: new T.Color(0x4fd8ee) },
        uIvory: { value: new T.Color(ivory) },
        uInk: { value: new T.Color(ink) },
      },
    ]),
    defines: eye ? { EYE: 1 } : {},
    vertexShader: `
      varying vec3 vP,vV,vN;
      #include <fog_pars_vertex>
      void main(){
        mat4 m=modelMatrix;
        #ifdef USE_INSTANCING
          m=m*instanceMatrix;
        #endif
        vec4 w=m*vec4(position,1.);
        vP=normal;vV=transpose(mat3(m))*(cameraPosition-w.xyz);vN=mat3(m)*normal;
        vec4 mvPosition=viewMatrix*w;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 uGlass,uDeep,uAqua,uIvory,uInk;
      varying vec3 vP,vV,vN;
      #include <common>
      #include <fog_pars_fragment>
      void main(){
        vec3 n=normalize(vP),v=normalize(vV),w=normalize(vN);
        float face=max(0.,dot(n,v));
        vec3 ray=refract(-v,n,.7);
        float len=-2.*dot(n,ray);
        vec3 inner=vec3(0.);float solid=0.;
        for(int i=0;i<8;i++){
          vec3 p=n+ray*len*(float(i)+.5)/8.;
          float r=length(p);
          #ifdef EYE
            float lens=p.x*p.x/.66+p.y*p.y/.26;
            float d=(1.-smoothstep(.1,.2,abs(p.z)))*(1.-smoothstep(.82,.95,lens));
            float slit=1.-smoothstep(.8,.95,p.x*p.x/.034+p.y*p.y/.2);
            vec3 c=mix(uIvory,uInk,slit);
          #else
            float a=atan(p.z,p.x)+p.y*2.6;
            float d=(1.-smoothstep(.09,.18,r*abs(sin(a*1.5))))*(1.-smoothstep(.72,.86,r));
            vec3 c=mix(uIvory,uAqua,step(.5,sin(a+.8)));
          #endif
          float take=min(1.,d*.75)*(1.-solid);
          inner+=c*take;solid+=take;
        }
        vec3 body=mix(uDeep,uGlass,smoothstep(.12,.72,face));
        vec3 sun=normalize(vec3(-9.,19.,9.5));
        // Light gathers on the far side of real glass.
        body+=uGlass*.55*pow(max(0.,dot(w,normalize(vec3(.45,-.35,.5)))),3.);
        vec3 col=mix(body,inner/max(solid,.001),solid*.94*smoothstep(.18,.5,face));
        vec3 eye=normalize(mix(sun,vec3(0.,.56,.83),.3));
        float shine=smoothstep(.95,.965,dot(w,eye));
        shine+=.55*smoothstep(.985,.99,dot(w,normalize(eye+vec3(.62,-.42,.1))));
        col=mix(col,vec3(1.,1.,.97),min(1.,shine));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}
const sphere = () => bake('marble', ({ add }) => add(new T.SphereGeometry(1, 20, 13), ivory));
let swirl, catseye;
const seat = new T.Matrix4(),
  place = new T.Vector3(),
  turnQ = new T.Quaternion(),
  tilt = new T.Euler(),
  size = new T.Vector3();

export function makeMarbles(count = 64) {
  const mesh = new T.InstancedMesh(sphere(), (swirl ??= glass(false)), count);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.count = 0;
  return {
    mesh,
    set(i, x, y, z, spin = 0, scale = 1) {
      turnQ.setFromEuler(tilt.set(0.35, spin, 0.25));
      mesh.setMatrixAt(i, seat.compose(place.set(x, y, z), turnQ, size.setScalar(0.21 * scale)));
      mesh.instanceMatrix.needsUpdate = true;
    },
    get count() {
      return mesh.count;
    },
    set count(n) {
      mesh.count = min(n, count);
    },
  };
}
export function makeShooter() {
  const root = group(),
    orb = put(root, sphere(), (catseye ??= glass(true)));
  orb.scale.setScalar(0.45);
  return {
    root,
    update(state = idle, t = 0) {
      // Mostly watching the lens, with one full turn now and then.
      const lap = (t * 0.28) % 1,
        spin = state.spin ?? ease((lap - 0.7) / 0.3) * 2 * PI + 0.35 * sin(t * 1.4);
      orb.rotation.set(-0.45, spin, 0.12 * sin(t * 1.1));
      orb.position.y = 0.06 * sin(t * 2.2);
    },
  };
}
