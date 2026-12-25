// What all materials share: where a pixel lies on the thing, how to read a tile there without unwrapping, and how a finished
// surface gets into three.js' own light. A family (wood.js, metal.js, ...) only writes `void body()`, which fills the variables of SURFACE.
import * as T from 'three';
import { STEEP, tiles } from './maps.js';
export const clock = { value: 0 }; // seconds; slime and river drift by it. Leave it at 0 and everything stands still.
const f = (x) => Number(x).toFixed(4);
const VERTEX = `
attribute float edge;uniform float uSeed;varying float vEdge;varying vec3 vAt,vUp,vPlace;
#ifdef USE_INSTANCING
flat varying mat3 vTurn;
#endif
`;
const FRAGMENT = `
varying float vEdge;varying vec3 vAt,vUp,vPlace;uniform float uTime;uniform ivec3 uLay;uniform vec3 uStretch;
uniform sampler2D tMix,tFlow,tWood,tWear,tFoam;
#ifdef USE_INSTANCING
flat varying mat3 vTurn;
#else
uniform mat3 normalMatrix;
#define vTurn normalMatrix
#endif
// ---- SURFACE: p place, n normal, e towards the eye, all in the thing's own space; ndv how squarely we look at it; rim 1 on worn edges; px size of a pixel
vec3 p,n,e;float ndv,rim,px;
vec3 col=vec3(.5),bump=vec3(0.),skin=vec3(0.),glow=vec3(0.);float rough=.5,metal=0.,coat=0.,coatRough=.1,alpha=1.,open=1.;
// ---- reading tiles: from the two sides a surface faces most. A flat side costs one look-up, a round one two.
int A_,B_;vec2 W_,aA,aB,xA,xB,yA,yB;vec3 slope;
vec2 lay(vec3 v,int s){int a=uLay[s];return vec2(v[a]*uStretch[s],v[3-s-a]);}
vec3 lift(vec2 v,int s){int a=uLay[s];vec3 o=vec3(0.);o[a]=v.x*uStretch[s];o[3-s-a]=v.y;return o;}
void spread(){vec3 m=abs(n),dx=dFdx(vAt),dy=dFdy(vAt);A_=m.x>m.y&&m.x>m.z?0:m.y>m.z?1:2;int c=m.x<m.y&&m.x<m.z?0:m.y<m.z?1:2;if(c==A_)c=(A_+1)%3;B_=3-A_-c;
  W_=clamp((vec2(m[A_],m[B_])-.5773)/.4227,0.,1.);W_=max(W_*W_-.03,0.);W_/=max(W_.x+W_.y,1e-4);
  aA=lay(p,A_)+float(A_)*vec2(3.71,1.37);aB=lay(p,B_)+float(B_)*vec2(3.71,1.37);xA=lay(dx,A_);yA=lay(dy,A_);xB=lay(dx,B_);yB=lay(dy,B_);}
// Tile t, k tiles per metre, moved by o (along and across, in metres). steep: which slopes it holds; they land in \`slope\`.
vec4 two(sampler2D t,vec2 k,vec2 o,vec2 steep){vec4 a=textureGrad(t,(aA+o)*k,xA*k,yA*k);slope=lift((a.rg*2.-1.)*k*steep,A_);if(W_.y>.004){vec4 b=textureGrad(t,(aB+o)*k,xB*k,yB*k);slope=slope*W_.x+lift((b.rg*2.-1.)*k*steep,B_)*W_.y;a=a*W_.x+b*W_.y;}return a;}
// The same, seen \`deep\` metres below the skin: the tile slides under the surface as the eye moves.
vec4 below(sampler2D t,vec2 k,vec2 o,vec3 into){vec4 a=textureGrad(t,(aA+o+lay(into,A_))*k,xA*k,yA*k);if(W_.y>.004)a=a*W_.x+W_.y*textureGrad(t,(aB+o+lay(into,B_))*k,xB*k,yB*k);return a;}
#define MIX vec2(${f(STEEP.mix)})
#define FLOW vec2(${f(STEEP.flow)})
#define WOOD vec2(0.,${f(STEEP.wood)})
#define FOAM vec2(${f(STEEP.foam)})
#define NONE vec2(0.)
float sat(float x){return clamp(x,0.,1.);}
// A thin glowing line where a soft lump passes its middle.
float thread(float v,float w){float d=(v-.5)/w;return exp(-d*d);}
// The normal after a slope. It never tips over, and never turns its back on the eye: that would mirror the whole room at full strength.
vec3 bent_(vec3 g){g-=n*dot(g,n);vec3 b=normalize(n-g*min(1.,1.4/max(length(g),1e-4)));return b+e*max(0.,.06-dot(b,e));}
void place_(){p=vAt;n=normalize(vUp)*(gl_FrontFacing?1.:-1.);e=normalize(vViewPosition)*vTurn;e=normalize(e);ndv=abs(dot(n,e));px=length(fwidth(vAt));
  // Parts without an \`edge\` of their own arrive with 1 everywhere. A real bevel also bends sharply.
  float bend=length(fwidth(vUp))/max(px,1e-6);rim=vEdge*mix(1.,smoothstep(7.,16.,bend),step(.999,vEdge)*step(fwidth(vEdge),1e-5));spread();}
`;
// name, three.js parameters, { family, body, uniforms, defines, lay: which axis is "along" on the x, y and z sides, stretch, tiles }
export function make(name, params, { family, body, uniforms = {}, defines = {}, lay = [1, 0, 1], stretch = [1, 1, 1], uses = ['mix', 'wear'] }, shared) {
  const m = new T.MeshPhysicalMaterial({ clearcoat: 1, ...params }), seed = { value: 0 }, low = shared.low;
  m.name = name; m.defines = { ...m.defines, ...defines, ...(low ? { LOW: '' } : {}) };
  // The look can still be tuned from outside: m.userData.look.uLight.value.set('#...')
  m.userData.look = uniforms;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, { uSeed: seed, uTime: clock, uLay: { value: lay }, uStretch: { value: new T.Vector3(...stretch) } }, Object.fromEntries(Object.entries(shared.tiles.all).map(([k, t]) => ['t' + k[0].toUpperCase() + k.slice(1), { value: t.texture }])));
    s.vertexShader = VERTEX + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vEdge=edge;vUp=normal;vAt=position+uSeed*vec3(1.7,.9,2.3);vPlace=(modelMatrix*vec4(position,1.)).xyz;
      #ifdef USE_INSTANCING
      vAt+=vec3(gl_InstanceID%13,gl_InstanceID%7,gl_InstanceID%17)*vec3(.73,.31,.57);vTurn=normalMatrix*mat3(instanceMatrix);vPlace=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      #endif`);
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', FRAGMENT + body + '\nvoid main() {')
      .replace('#include <color_fragment>', '#include <color_fragment>\nplace_();body();diffuseColor.rgb*=max(col,0.);diffuseColor.a*=clamp(alpha,0.,1.);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rough,.045,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(metal,0.,1.);')
      // `bump` is the slope of the solid under the lacquer, `skin` that of the lacquer itself.
      .replace('#include <normal_fragment_maps>', `normal=normalize(vTurn*bent_(bump));`)
      .replace('#include <clearcoat_normal_fragment_maps>', `
        #ifdef USE_CLEARCOAT
        clearcoatNormal=normalize(vTurn*bent_(skin));
        #endif`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=glow;')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
        material.clearcoat=clamp(coat*clearcoat,0.,1.);material.clearcoatRoughness=min(max(coatRough,.045)+geometryRoughness,1.);
        #endif`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=open;reflectedLight.indirectSpecular*=open;');
  };
  m.customProgramCacheKey = () => 'material-' + family;
  let last = 0;
  // Draws the tiles before the first use. `object.userData.seed = 5` gives a repeated thing other marks than its twin.
  m.onBeforeRender = (renderer, scene, camera, geometry, object) => { shared.tiles.ready(renderer, uses); const s = object.userData.seed ?? 0; if (s !== last) { last = seed.value = s; m.uniformsNeedUpdate = true; } };
  return m;
}
export const shared = (low) => ({ low, tiles: tiles(low) });
export const rgb = (hex) => ({ value: new T.Color(hex) });
export const num = (...v) => ({ value: v.length === 1 ? v[0] : new T['Vector' + v.length](...v) });
