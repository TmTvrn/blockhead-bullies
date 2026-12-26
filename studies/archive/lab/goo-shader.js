// The slime of the lab: thick, wet, lit from inside. One opaque surface that fakes its depth: two layers
// of drifting swirls seen through the skin, bright veins, trapped bubbles, thin edges that glow.
// No transparency, no extra passes. Its clock runs by itself (goo.js moves it).
//
//   import { slime } from './goo-shader.js';
//   const m = slime({ mist, tube: { r: 0.4, long: 6 }, flow: 0.8 });     // slime running through a pipe
//   const m = slime({ mist, light: 0.45, scale: 1.6 });                  // slime lying in a tank
//
// mist        mist(shader), as in pbr. Always pass it.
// light 0.42  how bright the inside is: 0 deep green, 0.5 lime, 1 yellow-white
// thin 0.5    how much brighter it gets where one looks through less of it (round edges)
// top 0.12    extra light where it faces up
// scale 1.3   size of the swirls, in swirls per unit: bigger is smaller
// depth 0.3   how far below the skin the swirls float, in units
// veins 0.6   bright streaks inside · beads 0.5  trapped bubbles · beadScale 3  bubbles per unit
// bump 0.03   height of the lumps in the skin, in units · rough 0.09
// strip 0.8   strength of two tall white lamps that it mirrors as streaks down round shapes
// flow 0      units per second the inside moves: a number (along a tube, or down) or [x, y, z]
// stretch     [1, 1, 1], or [1, 0.3, 1] for a tube: below 1 makes the pattern longer that way
// tube        { r, long }: the pattern follows a T.TubeGeometry (uv.x along, uv.y around) of radius r and
//             length long, in units. For a CylinderGeometry add `lathe: true` (uv.y along, uv.x around).
//             flow > 0 runs towards the end of the path.
// object      true: the pattern sticks to the thing (use it for things that move); else it hangs in the world
// side        as in three.js · clear 0..1  makes it see-through (transparent, one layer); leave out for opaque
// vertex      GLSL after `transformed` is known (may change transformed) · head, vertexHead  extra GLSL
// bend        GLSL that may add to `vec3 g`, the slope of the skin, given q (pattern space) and wp (world)
// paint       GLSL that may change light, body, rough_, clear_, given q, wp, ndv, wn (world normal), swirl
// uniforms, key (needed when vertex, bend or paint differ), ...more goes to MeshPhysicalMaterial
import * as T from 'three';

export const slimeClock = { value: 0 };
export const SLIME_COLORS = { deep: '#335000', mid: '#78b500', lime: '#bcee00', hot: '#f2ff55' };

const NOISE = `
float g31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
// Smooth noise and its slope.
vec4 n3d(vec3 x){vec3 i=floor(x),w=fract(x),u=w*w*w*(w*(w*6.-15.)+10.),du=30.*w*w*(w*(w-2.)+1.);
  float a=g31(i),b=g31(i+vec3(1,0,0)),c=g31(i+vec3(0,1,0)),d=g31(i+vec3(1,1,0)),e=g31(i+vec3(0,0,1)),f=g31(i+vec3(1,0,1)),g=g31(i+vec3(0,1,1)),h=g31(i+vec3(1,1,1));
  float k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+g,k6=a-b-e+f,k7=-a+b+c-d+e-f-g+h;
  return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,
    du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));}
// A soft glow with a thin bright heart, where the noise passes its middle.
float ridge(float n,float w){float d=abs(n-.5)/w;return .55*exp(-d*d*.35)+.6*exp(-d*d*4.);}
// Small round bubbles hanging in the slime, seen along d.
float beads(vec3 q,vec3 d){vec3 i=floor(q),f=q-i-.5;float h=g31(i+9.);
  vec3 c=(vec3(h,g31(i+3.7),g31(i+5.1))-.5)*.5;float r=.04+.17*h*h*h,l=length(cross(f-c,d));
  float px=fwidth(l);if(h<.55||px>r)return 0.;
  vec3 o=f-c-dot(f-c,d)*d;float in_=1.-smoothstep(r-px,r+px,l);
  return in_*(.1+.55*smoothstep(r*.4,r,l)*(.5-.5*o.y/max(l,1e-3))+.25*smoothstep(r*.7,r,l))+1.1*(1.-smoothstep(r*.08,r*.3,length(o-vec3(-.25,.45,.1)*r)));}
`;

export function slime(o = {}) {
  const {
    mist = null, light = 0.42, thin = 0.5, top = 0.12, scale = 1.3, depth = 0.3, veins = 0.6, beads = 0.5, beadScale = 3,
    bump = 0.03, rough = 0.09, strip = 0.8, shine = 1, flow = 0, tube = null, stretch = tube ? [1, 0.3, 1] : [1, 1, 1], object = false,
    side = T.FrontSide, clear = null, vertex = '', vertexHead = '', head = '', bend = '', paint = '', uniforms = {}, key = '',
    ...more
  } = o;
  const f = (x) => Number(x).toFixed(4),
    v3 = (a) => `vec3(${a.map(f)})`,
    col = (c) => v3(new T.Color(c).toArray()),
    run = Array.isArray(flow) ? flow : tube ? [0, flow, 0] : [0, -flow, 0];
  const m = new T.MeshPhysicalMaterial({ color: '#fff', roughness: rough, ior: 1.75, side, transparent: clear !== null, envMapIntensity: 1.15, ...more });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, { slimeT: slimeClock });
    s.vertexShader =
      `uniform float slimeT;varying vec3 vQ,vM,vWP;${vertexHead}\n` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 slimeN=normal;
        ${vertex}
        {vec4 q=vec4(transformed,1.),w=vec4(slimeN,0.);
        #ifdef USE_INSTANCING
        q=instanceMatrix*q;w=instanceMatrix*w;
        #endif
        vWP=(modelMatrix*q).xyz;
        ${tube
          ? `vec2 tq=${tube.lathe ? 'vec2(1.-uv.y,uv.x)' : 'uv'};float ta=tq.y*6.2831853;vM=vec3(cos(ta),0.,sin(ta));vQ=vM*${f(tube.r)}+vec3(0.,tq.x*${f(tube.long)},0.);`
          : object ? 'vQ=transformed;vM=slimeN;' : 'vQ=vWP;vM=(modelMatrix*w).xyz;'}}`,
      );
    s.fragmentShader = `uniform float slimeT;varying vec3 vQ,vM,vWP;vec3 slimeGlow;\n${NOISE}${head}\n${s.fragmentShader}`
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness;')
      .replace(
        '#include <normal_fragment_maps>',
        `{vec3 q=vQ,wp=vWP,st=${v3(stretch)},drift=${v3(run)}*slimeT,qx=dFdx(vQ),qy=dFdy(vQ);
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        det=abs(det)<1e-12?1e-12:det;
        // Lumps in the skin.
        vec3 bq=(q-drift*1.15)*st*${f(scale * 1.7)};
        vec4 b1=n3d(bq+vec3(0.,slimeT*.13,0.)),b2=n3d(bq*2.3+7.+vec3(0.,0.,slimeT*.21));
        vec3 g=(b1.yzw+b2.yzw*.95)*st*${f(scale * 1.7 * bump)};
        ${bend}
        vec3 flat_=normal;
        vec3 up_=(dot(g,qx)*r1+dot(g,qy)*r2)/det;up_*=min(1.,1.1/max(length(up_),1e-4));
        normal=normalize(normal-up_);
        vec3 eye_=normalize(vViewPosition);float ndv=clamp(dot(normal,eye_),0.,1.);
        vec3 wn=inverseTransformDirection(normal,viewMatrix);
        // Into the slime: where the bent line of sight meets a layer below the skin.
        vec3 into=refract(-eye_,normal,.66),side_=into-flat_*dot(into,flat_);
        vec3 slide=dot(side_,r1)/det*qx+dot(side_,r2)/det*qy;slide*=min(1.,1.2/max(length(slide),1e-4));
        vec3 way=slide/max(.35,-dot(into,flat_))-normalize(vM);
        vec3 q1=(q+way*${f(depth * 0.45)}-drift)*st*${f(scale)},q2=(q+way*${f(depth)}-drift*.8)*st*${f(scale)};
        vec3 warp=vec3(n3d(q1*.8+vec3(0.,slimeT*.07,3.)).x,n3d(q1*.8+vec3(11.,-slimeT*.06,0.)).x,n3d(q2*.7+vec3(5.,0.,slimeT*.08)).x)-.5;
        float a1=n3d(q1*1.3+warp*3.2+slimeT*.05).x,a2=n3d(q2*1.1-warp*2.6+20.).x;
        float swirl=a1*.55+a2*.45;
        float vein=ridge(n3d(q1*2.1+warp*4.).x,.05)*smoothstep(.35,.75,a2)+.6*ridge(n3d(q2*1.5-warp*3.5+4.).x,.04)*smoothstep(.35,.7,a1);
        // Threads and flecks of light, finer than the swirls.
        vec3 q3=q1*vec3(1.,1.15,1.)*3.1+warp*5.;float a3=n3d(q3).x,fleck=smoothstep(.66,.95,n3d(q3*2.2+9.).x*.6+a3*.5)*smoothstep(.25,.6,a1);
        float bead=${beads ? `beads((q+way*${f(depth * 0.6)}-drift)*vec3(${stretch.map((x) => f(Math.max(x, 0.8) * beadScale))}),normalize(way))*${f(beads)}` : '0.'};
        float edge_=pow(1.-ndv,2.);
        float light=${f(light)}+(smoothstep(.2,.8,swirl)-.5)*.5+(a3-.5)*.38+edge_*${f(thin)}+max(wn.y,0.)*${f(top)}+(vein*.38+fleck*1.1)*${f(veins)}+bead*.45;
        light=light>.8?.8+.6*(1.-exp(-(light-.8)*1.3)):light;
        vec3 mir=reflect(-inverseTransformDirection(eye_,viewMatrix),wn);float az=atan(mir.x,mir.z),l1=(az+.75)*7.5,l2=(az-2.2)*6.;
        float strip=(exp(-l1*l1)+.5*exp(-l2*l2))*smoothstep(-.97,-.7,mir.y)*smoothstep(.85,.45,mir.y)*smoothstep(.22,.5,b1.x*.6+b2.x*.4)*${f(strip)};
        float rough_=roughness,clear_=${clear === null ? '1.' : f(1 - clear)};
        vec3 deep=${col(SLIME_COLORS.deep)},mid=${col(SLIME_COLORS.mid)},lime=${col(SLIME_COLORS.lime)},hot=${col(SLIME_COLORS.hot)},body=vec3(-1.);
        ${paint}
        if(body.x<0.)body=mix(mix(mix(deep,mid,smoothstep(-.15,.38,light)),lime,smoothstep(.36,.85,light)),hot,smoothstep(.85,1.4,light));
        diffuseColor=vec4(body*.12,clamp(clear_,0.,1.));slimeGlow=body*.9+vec3(.86,1.,.62)*strip;roughnessFactor=rough_;}`,
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=slimeGlow;')
      // Only lamps leave white marks. What is dimmer comes back green, as from inside.
      .replace('#include <opaque_fragment>', `{vec3 sh=reflectedLight.directSpecular+reflectedLight.indirectSpecular;sh=min(sh*${f(shine)},vec3(${shine < 0.1 ? '.10' : '9.'}));vec3 raw_=reflectedLight.directSpecular+reflectedLight.indirectSpecular;float k=smoothstep(.12,.55,sh.g);
        outgoingLight+=mix(sh*vec3(.35,.8,0.),sh*1.35,k)-raw_;}
        #include <opaque_fragment>`);
    mist?.(s);
    // It glows, so the haze takes less of it.
    s.fragmentShader = s.fragmentShader.replace('outgoingLight=haze(outgoingLight);', 'outgoingLight=mix(outgoingLight,haze(outgoingLight),.45);');
  };
  const id = 'slime' + JSON.stringify([light, thin, top, scale, depth, veins, beads, beadScale, bump, strip, shine, flow, tube, stretch, object, clear, vertex, vertexHead, head, bend, paint, key, !!mist]);
  m.customProgramCacheKey = () => id;
  return m;
}
