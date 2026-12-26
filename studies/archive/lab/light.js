// The light of the lab, for every shader that wants it: the great lamp at the back (LAMP), the lime that the slime
// throws up from below, and the hall as shiny things mirror it. Worked out from places in the world, so it holds
// when somebody walks about.
import * as T from 'three';
import { PUDDLES, ray } from './place.js';

export const LAMP = ray(820, -60, 30);
const n = (x) => Number(x).toFixed(3),
  v = (p) => `vec3(${n(p.x)},${n(p.y)},${n(p.z)})`;
export const LIGHT = `
const vec3 LAMP=${v(LAMP)};
// Cool light from behind: tops turned to the lamp, and a thin bright line where a round thing turns away.
float lampOn(vec3 p,vec3 n){return max(0.,dot(n,normalize(LAMP-p)));}
float lampRim(vec3 p,vec3 n,vec3 v,float thin){vec3 l=normalize(LAMP-p);return pow(1.-clamp(dot(n,v),0.,1.),thin)*smoothstep(-.15,.55,dot(n,l));}
// Lime from the pool and the puddles: strongest close by and on what looks down at them.
float from_(vec3 p,vec3 n,vec3 s,float r){vec3 d=s-p;float l=length(d);return smoothstep(-.02,.98,dot(n,d/l))*r*r/(r*r+l*l);}
float limeOn(vec3 p,vec3 n){return from_(p,n,vec3(4.6,-1.9,-9.8),4.6)+.9*from_(p,n,vec3(${n(PUDDLES[0].x)},-.3,${n(PUDDLES[0].z + 0.4)}),1.7)+.7*from_(p,n,vec3(${n(PUDDLES[1].x + 0.8)},-.3,${n(PUDDLES[1].z + 0.8)}),1.2)+.16*smoothstep(-.1,-.9,n.y)*exp(-max(0.,p.y)*.12);}
const vec3 LIME=vec3(.62,.95,.03);
float win_(vec3 r,vec3 c,float a,float b){vec3 u=normalize(cross(vec3(0.,1.,0.),c)),w=cross(c,u);vec2 q=vec2(dot(r,u),dot(r,w))/vec2(a,b);float s=step(0.,dot(r,c));q=abs(q);return s*(1.-smoothstep(.7,1.15,max(q.x,q.y)));}
// What a shiny thing mirrors: violet machines, a pale roof, tall windows behind us, the lamp, green below.
vec3 hallAt(vec3 r,float blur){
  float az=atan(r.x,-r.z),bars=.5+.25*sin(az*9.+1.)+.25*sin(az*23.+r.y*2.);
  vec3 c=mix(vec3(.045,.035,.075),vec3(.24,.25,.42),smoothstep(-.1,.75,r.y));
  c+=vec3(.42,.20,.62)*bars*smoothstep(-.25,.05,r.y)*smoothstep(.6,.15,r.y);
  c=mix(c,vec3(.34,.55,.03),smoothstep(-.12,-.75,r.y)*.9);
  c+=vec3(.85,.93,1.15)*(win_(r,normalize(vec3(-.42,.50,.76)),.16,.30)*5.+win_(r,normalize(vec3(.62,.38,.69)),.10,.34)*2.6);
  c+=vec3(.75,.86,1.2)*smoothstep(.80,1.,dot(r,normalize(vec3(.05,.72,-.70))))*3.2;
  return c;}
`;
// Lets a shader know how much of the overhead light reaches a point: gShade, 0 to 1.
export const withShade = (s) => {
  const chunk = T.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\([^;]*\)) : 1\.0;/, 'if(receiveShadow){gShade=$1;directLight.color*=gShade;}');
  s.fragmentShader = 'float gShade=1.;\n' + s.fragmentShader.replace('#include <lights_fragment_begin>', chunk);
};
// For plain glossy parts, after mist(): the lamp's crisp rim and the slime's lime on top of the usual light.
export const lampLit = (s, { rim = 1, lime = 1, thin = 3 } = {}) => {
  s.fragmentShader = LIGHT + s.fragmentShader.replace(
    'outgoingLight=haze(outgoingLight);',
    `{vec3 nw_=normalize(inverseTransformDirection(normal,viewMatrix)),ve_=normalize(cameraPosition-vWorld);
    outgoingLight+=vec3(.78,.80,1.25)*lampRim(vWorld,nw_,ve_,${n(thin)})*${n(rim)};
    float lo_=limeOn(vWorld,nw_);outgoingLight+=(diffuseColor.rgb*.7+.06)*LIME*lo_*${n(lime)}+LIME*pow(1.-clamp(dot(nw_,ve_),0.,1.),2.5)*smoothstep(-.2,-.85,nw_.y)*${n(0.35 * lime)};}
    outgoingLight=haze(outgoingLight);`,
  );
};
// Polished steel, warm and dark, as the picture paints it: a pale roof, a black band, brown below, and lime at the foot.
export const chrome = (s, tint = 'vec3(1.,.93,.92)', green = 1, extra = '') => {
  s.fragmentShader = LIGHT + s.fragmentShader.replace(
    'outgoingLight=haze(outgoingLight);',
    `{vec3 nw_=normalize(inverseTransformDirection(normal,viewMatrix)),ve_=normalize(cameraPosition-vWorld),r=reflect(-ve_,nw_);
    float y=r.y+.08*sin(atan(r.x,-r.z)*5.),side=.5+.5*sin(atan(r.x,-r.z)*3.+.8);
    vec3 c=mix(vec3(.16,.115,.115),vec3(.035,.03,.04),smoothstep(-.35,.05,y));
    c=mix(c,vec3(.60,.52,.56),smoothstep(.10,.42,y)*(1.-.75*smoothstep(.50,.85,y))*mix(.45,1.15,side));
    c=mix(c,vec3(.46,.50,.04),smoothstep(-.35,-.80,y)*smoothstep(-.45,-.85,nw_.y)*${n(0.9 * green)});
    c+=vec3(.85,.88,1.1)*(win_(r,normalize(vec3(-.42,.50,.76)),.12,.26)*1.2+win_(r,normalize(vec3(.62,.38,.69)),.07,.30)*.7);
    c+=vec3(.9,.92,1.35)*(lampRim(vWorld,nw_,ve_,2.6)*1.3+smoothstep(.82,.98,dot(r,normalize(LAMP-vWorld)))*.7);
    c+=${n(green)}*(LIME*limeOn(vWorld,nw_)*.35+vec3(.55,.62,.05)*pow(1.-clamp(dot(nw_,ve_),0.,1.),2.)*smoothstep(-.3,-.85,nw_.y)*.5);
    ${extra}outgoingLight=c*${tint};}
    outgoingLight=haze(outgoingLight);`,
  );
};
