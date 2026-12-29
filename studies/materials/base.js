// What all materials share: where a pixel lies on the thing, how to read a tile there without unwrapping, and how a finished
// surface gets into three.js' own light. A family (wood.js, metal.js, ...) only writes `void body()`, which fills the variables of SURFACE.
import * as T from 'three';
import { STEEP, tiles } from './maps.js';
export const see = { value: 0 }; // cubes.js only: 0 finished, 1 color, 2 gloss (dark is shiny), 3 metal, 4 relief as gray clay, 5 lacquer. Needs the define SEE.
export const clock = { value: 0 }; // seconds; slime and river drift by it. Leave it at 0 and everything stands still.
const f = (x) => Number(x).toFixed(4);
const VERTEX = `
attribute float edge;uniform float uSeed;varying float vEdge;varying vec3 vAt,vUp,vPlace;
#ifdef WAY
attribute vec3 way;varying vec3 vWay;
#endif
#ifdef USE_INSTANCING
flat varying mat3 vTurn;
#endif
`;
const FRAGMENT = (low) => `
varying float vEdge;varying vec3 vAt,vUp,vPlace;uniform float uTime;uniform int uSee;uniform ivec3 uLay;uniform vec3 uStretch;
uniform sampler2D tMix,tFlow,tWood,tWear,tFoam;
#ifdef WAY
varying vec3 vWay;
#endif
#ifdef USE_INSTANCING
flat varying mat3 vTurn;
#else
uniform mat3 normalMatrix;
#define vTurn normalMatrix
#endif
// ---- SURFACE: p place, n normal, e towards the eye, all in the thing's own space; ndv how squarely we look at it; rim 1 on worn edges;
// px size of a pixel in metres; near 1 close by, 0 where fine things are smaller than a pixel; hollow 1 in rounded inner corners
vec3 p,n,e;float ndv,rim,px,near,hollow;
vec3 col=vec3(.5),bump=vec3(0.),skin=vec3(0.),glow=vec3(0.);float rough=.5,metal=0.,coat=0.,coatRough=.1,alpha=1.,open=1.;
// ---- reading tiles: from the side a surface faces most, and from the second one only where it turns the corner.
// aA place in the tile (along, across, in metres), xA yA its change per pixel, LA CA which way along and across lie on the thing
int A_,B_;vec2 W_,aA,aB,xA,xB,yA,yB;vec3 LA,CA,LB,CB,slope,dX,dY,wX,wY;float lod_;
void side(int s,out vec2 a,out vec2 x,out vec2 y,out vec3 L,out vec3 C){int i=uLay[s],j=3-s-i;float k=uStretch[s];a=vec2(p[i]*k,p[j])+float(s)*vec2(3.71,1.37);x=vec2(dX[i]*k,dX[j]);y=vec2(dY[i]*k,dY[j]);L=C=vec3(0.);L[i]=k;C[j]=1.;
  #ifdef WAY
  // A bent plank says itself how its grain runs (way.z 1). Its sides keep their height as the other direction. A log (way.z 2) is unrolled all the way round.
  if(vWay.z>.5){if(s==1||vWay.z>1.5){a=vWay.xy;x=wX.xy;y=wY.xy;}else if(i==1){a.y=vWay.x;x.y=wX.x;y.y=wY.x;}else{a.x=vWay.x;x.x=wX.x;y.x=wY.x;}
    vec3 r=cross(dY,n),q=cross(n,dX);float d=dot(dX,r);d=abs(d)<1e-12?1e-12:d;L=(x.x*r+y.x*q)/d;C=(x.y*r+y.y*q)/d;}
  #endif
}
void spread(){vec3 m=abs(n);A_=m.x>m.y&&m.x>m.z?0:m.y>m.z?1:2;int c=m.x<m.y&&m.x<m.z?0:m.y<m.z?1:2;if(c==A_)c=(A_+1)%3;B_=3-A_-c;
  // Half and half where both face alike, so that no seam runs along a rounded edge.
  float k=.5*smoothstep(.62,1.,m[B_]/max(m[A_],1e-4));W_=vec2(1.-k,k);
  side(A_,aA,xA,yA,LA,CA);if(W_.y>0.)side(B_,aB,xB,yB,LB,CB);}
// Sharp tiles. k tiles per metre, moved by o. steep: which slopes the tile holds; they land in \`slope\`.
vec4 two(sampler2D t,vec2 k,vec2 o,vec2 steep){vec4 a=textureGrad(t,(aA+o)*k,xA*k,yA*k);vec2 s=(a.rg*2.-1.)*k*steep;slope=s.x*LA+s.y*CA;if(W_.y>0.){vec4 b=textureGrad(t,(aB+o)*k,xB*k,yB*k);s=(b.rg*2.-1.)*k*steep;slope=slope*W_.x+(s.x*LB+s.y*CB)*W_.y;a=a*W_.x+b*W_.y;}return a;}
// Soft tiles (mix, flow): no need to look sharp at a slant, so one plain look-up does. into: seen that far below the skin, sliding as the eye moves.
vec4 ease_(sampler2D t,float size,vec2 k,vec2 o,vec2 steep,vec3 into){float l=lod_+log2(size*max(k.x,k.y));vec4 a=textureLod(t,(aA+o+vec2(dot(into,LA),dot(into,CA)))*k,l);vec2 s=(a.rg*2.-1.)*k*steep;slope=s.x*LA+s.y*CA;
  if(W_.y>0.){vec4 b=textureLod(t,(aB+o+vec2(dot(into,LB),dot(into,CB)))*k,l);s=(b.rg*2.-1.)*k*steep;slope=slope*W_.x+(s.x*LB+s.y*CB)*W_.y;a=a*W_.x+b*W_.y;}return a;}
vec4 lumps_(vec2 k,vec2 o){return ease_(tMix,${low ? 256 : 512}.,k,o,vec2(${f(STEEP.mix)}),vec3(0.));}
vec4 flow_(vec2 k,vec2 o,vec3 into){return ease_(tFlow,${low ? 128 : 256}.,k,o,vec2(${f(STEEP.flow)}),into);}
#define WOOD vec2(0.,${f(STEEP.wood)})
#define FOAM vec2(${f(STEEP.foam)})
#define NONE vec2(0.)
float sat(float x){return clamp(x,0.,1.);}
// A thin glowing line where a soft lump passes its middle.
float thread(float v,float w){float d=(v-.5)/w;return exp(-d*d);}
// The normal after a slope. It never tips over, and never turns its back on the eye: that would mirror the whole room at full strength.
vec3 bent_(vec3 g){g-=n*dot(g,n);vec3 b=normalize(n-g*min(1.,1.4/max(length(g),1e-4)));return b+e*max(0.,.06-dot(b,e));}
void place_(){p=vAt;n=normalize(vUp)*(gl_FrontFacing?1.:-1.);e=normalize(vViewPosition)*vTurn;e=normalize(e);ndv=abs(dot(n,e));dX=dFdx(vAt);dY=dFdy(vAt);px=length(abs(dX)+abs(dY));lod_=log2(px)-.9;near=1.-smoothstep(.006,.016,px);
  hollow=smoothstep(3.,14.,-(dot(dFdx(vUp),dX)+dot(dFdy(vUp),dY))/max(dot(dX,dX)+dot(dY,dY),1e-10));
  // Wear belongs on narrow bevels: a tight bend, or an edge value that climbs quickly. Broad roundings with edge 1 all over keep their paint.
  float bend=length(abs(dFdx(vUp))+abs(dFdy(vUp)))/max(px,1e-6),climb=fwidth(vEdge)/max(px,1e-6);rim=vEdge*max(.3,max(smoothstep(14.,34.,bend),smoothstep(8.,24.,climb)))*(1.-smoothstep(.008,.03,px)*.75);
  #ifdef WAY
  wX=dFdx(vWay);wY=dFdy(vWay);
  #endif
  spread();}
`;
// name, three.js parameters, { family, body, uniforms, after: code once the light is known, defines, lay: which axis is "along" on the x, y and z sides, stretch, tiles }
export function make(
  name,
  params,
  {
    family,
    body,
    after = '',
    uniforms = {},
    defines = {},
    lay = [1, 0, 1],
    stretch = [1, 1, 1],
    uses = ['mix', 'wear'],
    before,
  },
  shared,
) {
  const m = new T.MeshPhysicalMaterial({ clearcoat: 1, ...params }),
    seed = { value: 0 },
    low = shared.low;
  m.name = name;
  m.defines = { ...m.defines, ...defines, ...(low ? { LOW: '' } : {}) };
  // The look can still be tuned from outside: m.userData.look.uLight.value.set('#...')
  m.userData.look = uniforms;
  m.onBeforeCompile = (s) => {
    Object.assign(
      s.uniforms,
      uniforms,
      { uSeed: seed, uTime: clock, uSee: see, uLay: { value: lay }, uStretch: { value: new T.Vector3(...stretch) } },
      Object.fromEntries(
        Object.entries(shared.tiles.all).map(([k, t]) => ['t' + k[0].toUpperCase() + k.slice(1), { value: t.texture }]),
      ),
    );
    s.vertexShader =
      VERTEX +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      vEdge=edge;vUp=normal;vAt=position+uSeed*vec3(1.7,.9,2.3);vPlace=(modelMatrix*vec4(position,1.)).xyz;
      #ifdef WAY
      vWay=way+vec3(uSeed*vec2(1.7,.9)*step(.5,way.z),0.);
      #endif
      #ifdef USE_INSTANCING
      vAt+=vec3(gl_InstanceID%13,gl_InstanceID%7,gl_InstanceID%17)*vec3(.73,.31,.57);vTurn=normalMatrix*mat3(instanceMatrix);vPlace=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      #endif`,
      );
    const turned = s.instancing ? '#ifndef USE_INSTANCING\n#define USE_INSTANCING\n#endif\n' : ''; // three.js tells only the corners that there are many of one thing
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', turned + FRAGMENT(low) + body + '\nvoid main() {')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nplace_();body();diffuseColor.rgb*=max(col,0.);diffuseColor.a*=clamp(alpha,0.,1.);',
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rough,.045,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(metal,0.,1.);')
      // `bump` is the slope of the solid under the lacquer, `skin` that of the lacquer itself.
      .replace('#include <normal_fragment_maps>', `normal=normalize(vTurn*bent_(bump));`)
      .replace(
        '#include <clearcoat_normal_fragment_maps>',
        `
        #ifdef USE_CLEARCOAT
        clearcoatNormal=normalize(vTurn*bent_(skin));
        #endif`,
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=glow;')
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
        material.clearcoat=clamp(coat*clearcoat,0.,1.);material.clearcoatRoughness=min(max(coatRough,.045)+geometryRoughness,1.);
        #endif`,
      )
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        #ifdef SEE
        if(uSee>0){vec3 v=vec3(0.);if(uSee==1)v=pow(max(col,0.),vec3(.4545));else if(uSee==2)v=vec3(rough);else if(uSee==3)v=vec3(metal);else if(uSee==4){vec3 b=bent_(bump*1.6);v=vec3(.16+.78*max(dot(b,normalize(vec3(-.55,.75,.6))),0.));}else v=vec3(coat*(1.-coatRough*1.6));gl_FragColor=vec4(clamp(v,0.,1.),1.);}
        #endif`,
      )
      .replace(
        '#include <aomap_fragment>',
        `reflectedLight.indirectDiffuse*=open;reflectedLight.indirectSpecular*=open;${after}`,
      );
  };
  m.customProgramCacheKey = () => 'material-' + family;
  let last = 0;
  // Draws the tiles before the first use. `object.userData.seed = 5` gives a repeated thing other marks than its twin.
  m.onBeforeRender = (renderer, scene, camera, geometry, object) => {
    shared.tiles.ready(renderer, uses);
    before?.(renderer, scene, camera);
    const s = object.userData.seed ?? 0;
    if (s !== last) {
      last = seed.value = s;
      m.uniformsNeedUpdate = true;
    }
  };
  return m;
}
export const shared = (low) => ({ low, tiles: tiles(low) });
export const rgb = (hex) => ({ value: new T.Color(hex) });
export const num = (...v) => ({ value: v.length === 1 ? v[0] : new T['Vector' + v.length](...v) });
