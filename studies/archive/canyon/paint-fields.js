// Walker's lacquer, second look: thick clean paint, a few hard knocks at corners that stick out, small nicks that trail
// off along the rim, cool metal below a thin dark line of primer. One set of fields, used twice: straight in the
// picture (toy-paint-b.js) or painted once into a sheet (bake.js). Needs vAt, vKind, vHitA, vHitB, vShade, vColor.
import { NOISE } from '../common/pbr.js';

export const FIELD_VARYINGS = 'varying vec4 vKind;varying vec3 vAt;varying vec4 vHitA,vHitB;varying float vShade;\n';
export const FIELD_VERT = 'attribute vec4 kind,hitA,hitB;attribute float shade;' + FIELD_VARYINGS;
export const FIELD_SET = 'vAt=position;vKind=kind;vHitA=hitA;vHitB=hitB;vShade=shade;';
export const FIELDS = `${NOISE}
struct Paint{vec3 col;float rough,metal,deep;};
float knock(vec4 h,vec3 p){return h.w>0.?1.-length(p-h.xyz)/h.w:-9.;}
// size: scale of the noise. torn: where the lacquer was ripped off, and how far.
Paint lacquer(vec3 at,vec4 kind,vec3 base,vec4 ha,vec4 hb,float shade,float size,vec4 torn){
  Paint o;vec3 p=at*size;
  float edge=clamp(kind.x,0.,1.),painted=1.-smoothstep(.3,.7,kind.y);
  float big=fbm(p*1.3+3.),mid=n3(p*6.5),fine=n3(p*19.),tiny=n3(p*52.);
  float k=max(knock(ha,at),knock(hb,at)),rag=(mid-.5)*1.1+(fine-.5)*.7+(tiny-.5)*.25;
  // The knock itself: a ragged bite. Around it, along the rim only, nicks that get fewer.
  float bite=k*1.15-.42+rag*.62;
  float trail=smoothstep(-2.6,.2,k),nick=(fine-.5)*1.5+(mid-.5)*.9+edge*.62+trail*.42-1.24;
  // A place that was rubbed for years: only where the rim noise is strong.
  float rub=edge*.62+(big-.5)*1.9+(mid-.5)*.8+(fine-.5)*.5-1.16;
  float line=max(max(bite,nick*step(.02,edge)),rub),aa=max(fwidth(line),.012),rip=0.,crease=0.;
  if(torn.w>0.){float r=length(at-torn.xyz)/torn.w+(fbm(p*3.3+11.)-.5)*1.5+(fine-.5)*.35;rip=smoothstep(1.,.98-aa,r);crease=clamp(.55+(fbm(p*5.+vec3(.12,.16,.1))-fbm(p*5.))*3.2,0.,1.);line=max(line,(1.-r)*.6);}
  float bare=smoothstep(-.5*aa,.5*aa,line)*painted,rim=smoothstep(-.10,-.015,line)*(1.-bare)*painted;
  // Quiet lacquer, a little deeper here and there; faint rubs.
  vec3 col=base*(.90+.20*big);
  float rubs=smoothstep(.62,.84,fbm(p*vec3(2.6,9.,2.6)+21.))*painted;
  col=mix(col,col*1.25+vec3(.012),smoothstep(.45,1.,edge)*painted*.5);
  col=mix(col,vec3(.045,.03,.032),rim*.85);
  vec3 raw=mix(vec3(.60,.59,.60),vec3(.33,.27,.24),smoothstep(.55,.85,fbm(p*4.+5.)))*(.72+.5*fine);
  raw=mix(raw,vec3(.46,.38,.32)*(.22+1.15*crease),rip);
  col=mix(col,raw,bare);
  float fleck=(1.-painted)*smoothstep(.6,.78,fbm(p*5.+2.));col=mix(col,vec3(.30,.18,.12),fleck*.5);
  // Dirt gathers where parts meet.
  float dark=smoothstep(.25,.95,shade);col*=1.-.72*dark;
  o.col=col;o.metal=mix(kind.y,.85-.6*rip,bare)*(1.-fleck*.4);
  o.rough=clamp(mix(kind.z*.8+rubs*.16+(mid-.5)*.05+dark*.3,.36+.2*fine,bare)+fleck*.25,.08,1.);
  o.deep=-bare*.010-rim*.003-(tiny-.5)*.0003;
  return o;
}
`;
// Dents of a fist, fresh each time, so never part of the sheet. Skipped where there are none.
export const DENTS = `uniform vec4 uDents[8];
float dent(vec3 at,inout vec3 col,inout float rough,inout float metal,float painted){float deep=0.;
  for(int i=0;i<8;i++){vec4 d=uDents[i];if(d.w<=0.)continue;float r=length(at-d.xyz)/d.w;if(r>1.4)continue;
    float rag=(n3(at*9.)-.5)*.9+(n3(at*27.)-.5)*.5,line=(1.-smoothstep(.55,1.1,r+rag*.5))-.5,bare=smoothstep(-.02,.02,line)*painted,rim=smoothstep(-.22,-.03,line)*(1.-bare)*painted;
    col=mix(mix(col,vec3(.045,.03,.032),rim*.85),vec3(.60,.59,.60)*(.7+.6*n3(at*30.)),bare);rough=mix(rough,.4,bare);metal=mix(metal,.85,bare);
    deep-=d.w*.5*pow(max(0.,1.-r*r*.7),2.)+bare*.01;}
  return deep;}
`;
export const BUMP = `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
  vec3 g=sign(det)*(dFdx(gDeep)*r1+dFdy(gDeep)*r2);normal=normalize(abs(det)*normal-g);}`;
