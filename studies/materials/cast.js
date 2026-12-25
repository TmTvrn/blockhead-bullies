// Die-cast things of the car canyon: old enamel, bare cast metal, steel turned on a lathe. Two programs of one family.
// Look-ups: 2 mix (clouds, dirt that runs down), 1 mix (sand), 1 wear, close by 1 wear for the flakes; the lathe has 1 mix, 1 wood, 1 wear.
// Plastic road, rubber, glass and far buttes are in road.js. To recolor a thing change its line in LOOK, nothing else.
import { make, num, rgb } from './base.js';
// The slope of something that is only known pixel by pixel, such as the step at the lip of a chip.
export const DENT = `
uniform float uSeed;
vec3 dent(float h){vec3 r=cross(dY,n),q=cross(n,dX);float d=dot(dX,r);d=abs(d)<1e-12?1e-12:d;return (dFdx(h)*r+dFdy(h)*q)/d;}
`;
const body = DENT + `
uniform vec3 uDeep,uLight,uPrime,uBare,uRust,uDust;uniform vec4 uBody,uChip,uAge,uSand,uSize;
void body(){
  vec4 c=lumps_(vec2(.62,.55)*uSize.x,vec2(0.));vec3 soft=slope;
  vec4 r=lumps_(vec2(.42,3.1)*uSize.x,vec2(.21,(c.b-.5)*.05));
  vec4 s=lumps_(vec2(1.,.91)*uSand.y,vec2(.3,.1));vec3 sand=slope;
  vec4 w=two(tWear,vec2(1.,.93)*uSize.y,vec2(.13,.4),NONE);
  // Where hands and falls have been, and where nobody ever touched it.
  float used=smoothstep(.40,.62,c.a),up=max(n.y,0.),wall=1.-abs(n.y),foot=1.-smoothstep(uSize.z*.25,uSize.z,p.y-uSeed*.9+(c.b-.5)*uSize.z);
  // ---- chips: how far inside one a spot lies. 0 is the lip of the paint; further in comes primer, then metal.
  float torn=(w.b-.5)*1.25+(s.b-.5)*.55+(c.a-.5)*.95,crest=smoothstep(.12,1.,rim),spot=w.a*used;
  float deep=max(rim*uChip.x*(.62+.45*used)+torn*1.35-.60-(1.-smoothstep(0.,.35,rim)),max(torn-uChip.y,(spot-.45)*uChip.z));
  float aa=max(.025,fwidth(deep)*1.1),gone=smoothstep(-aa,aa,deep),core=smoothstep(-aa,aa,deep-uChip.w*(.55+(s.b-.5)*2.+(1.-crest)*.5)),lip=smoothstep(-.10,-.01,deep)*(1.-gone);
  // ---- the skin: enamel or bare casting, cloudy, stained, faded where the sun lies on it
  float cloud=(c.b-.5)*uAge.w+(r.b-.5)*uAge.w*.45+((s.b-.5)*.8+(w.b-.5)*.7)*uSand.z;
  col=mix(uDeep,uLight,sat(.5+cloud));metal=uBody.x;rough=uBody.y+(c.a-.5)*.16+(s.b-.5)*uSand.z*.5;coat=uBody.z;coatRough=uBody.w;
  col=mix(col,uBare,crest*(1.-uBody.z)*(.10+.90*smoothstep(.40,.66,w.b+(c.a-.5)*1.1))*(.35+.65*used)*.95);rough-=crest*(1.-uBody.z)*.14;
  bump=sand*uSand.x*(1.-.7*smoothstep(.002,.010,px))+soft*.003;skin=soft*.003+sand*uSand.x*.35;
  // Flakes of metal under the lacquer: each lies a little otherwise, so some flash and most do not.
  #if defined(USE_CLEARCOAT) && !defined(LOW)
  if(uSand.w>0.){float fine=1.-smoothstep(.0012,.0045,px);if(fine>0.){vec4 f=two(tWear,vec2(6.1,5.7),vec2(.57,.21),NONE);float k=f.a*fine*uSand.w;col=mix(col,uBare*(.6+1.1*f.b),k*.8);metal=mix(metal,.9,k);bump+=(f.b-.5)*k*1.6*normalize(dX+dY*.7+1e-6);}}
  #endif
  // ---- dirt: runs down the walls, sits in the hollows, leaves clean places between
  float run=smoothstep(.50,.92,r.a+(c.a-.5)*.7+(w.b-.5)*.25)*smoothstep(.36,.66,c.b)*wall*uAge.y,grime=sat(run+hollow*.85*step(.001,uAge.y)+smoothstep(.50,.92,c.b+(w.b-.5)*.6)*uAge.y*.5),hand=w.g*used;
  col=mix(col,col*uPrime*1.6+uPrime*.10,grime*.8);rough+=grime*.22;coatRough+=grime*.20+hand*.16;rough+=hand*.10;coat*=1.-grime*.45;
  // Rust creeps out from under the paint and weeps downwards.
  float sick=smoothstep(.47,.64,c.b+(r.b-.5)*.5),halo=smoothstep(-.34,.02,deep)*(1.-gone)*sick,weep=smoothstep(.54,.86,r.b+(w.b-.5)*.2)*wall*sick*smoothstep(.02,.3,crest+used*.5);
  float rust=sat((halo*.75+weep*.55)*uAge.x);col=mix(col,uRust*(.6+.9*w.b),rust);rough+=rust*.3;coat*=1.-rust*.8;metal*=1.-rust*.8;
  // ---- broken paint: a dark step, primer, metal that is bright where it still gets rubbed
  col*=1.-lip*.30*uBody.z;float shine=sat(crest*.9+(s.b-.5)*1.4+(w.b-.5)*.8+.12);
  vec3 iron=mix(uBare*.30,uBare,shine);iron=mix(iron,uRust*(.5+w.b),sat(sick*uAge.x*(1.-shine*.6)));
  col=mix(col,uPrime*(.75+.5*s.b),gone);col=mix(col,iron,core);metal=mix(metal,mix(.0,.88,core)*(1.-sick*uAge.x*(1.-shine)*.8),gone);rough=mix(rough,mix(.66,.55-.22*shine,core),gone);coat*=1.-gone;
  float nick=w.r*(1.-gone)*near;col=mix(col,uBare,nick*uSize.w);rough+=nick*.12;coatRough+=nick*.25;
  if(near>0.){vec3 step_=dent(-(gone*.6+core*.4)*.0011)*near;bump+=step_;skin+=step_*.6;}
  // ---- dust, last of all: low down and on what lies flat
  float dust=sat((foot*(.45+.9*(c.a-.2))+up*up*smoothstep(.36,.95,c.b+(w.b-.5)*.35)*.6)*uAge.z)*(1.-crest*.7);col=mix(col,uDust*(.8+.4*w.b),dust*.72);rough=mix(rough,.85,dust*.8);coat*=1.-dust*.8;metal*=1.-dust*.7;
  open=(1.-hollow*.45)*(1.-gone*(1.-core)*.15);col*=1.-hollow*.30;
}`;
// deep, light: the two tones of the paint or casting · prime: primer and grime · bare: the metal under it · rust, dust: the same for all unless a line names its own
// size: clouds, chips and scratches (larger is finer), height of the dust in metres, how bright scratches are · body: metal, roughness, lacquer, its roughness
// chip: along edges, flakes in the open (higher is rarer), stone chips, how far in the metal begins · age: rust, grime, dust, clouds · sand: relief, how fine, tone, flakes under the lacquer
const RUST = '#6b2f12', DUST = '#a8805f';
const LOOK = {
  silver: { deep: '#a59da2', light: '#ddd5d6', prime: '#38291f', bare: '#d9d2cc', body: [0.35, 0.34, 1, 0.07], chip: [1.02, 0.74, 0.9, 0.16], age: [0.8, 0.45, 0.7, 0.9], sand: [0.0002, 4.1, 0.15, 0.7], size: [1.5, 1.9, 0.16, 0.10] },
  stripe: { deep: '#0c0b0e', light: '#1f1c20', prime: '#4a4340', bare: '#c9c0ba', body: [0, 0.38, 1, 0.09], chip: [0.95, 0.78, 0.8, 0.10], age: [0.3, 0.3, 0.6, 0.9], sand: [0.0002, 4.1, 0.15, 0], size: [1.5, 1.9, 0.16, 0.18] },
  red: { deep: '#8c0d0b', light: '#c41a12', prime: '#57463c', bare: '#cfc6be', body: [0, 0.36, 1, 0.08], chip: [1.05, 0.72, 0.9, 0.12], age: [0.6, 0.5, 0.8, 0.8], sand: [0.0003, 4.1, 0.2, 0], size: [1.6, 2.0, 0.16, 0.18] },
  blue: { deep: '#122a78', light: '#2549ad', prime: '#57463c', bare: '#cfc6be', body: [0, 0.36, 1, 0.08], chip: [1.05, 0.72, 0.9, 0.12], age: [0.6, 0.5, 0.8, 0.8], sand: [0.0003, 4.1, 0.2, 0], size: [1.6, 2.0, 0.16, 0.18] },
  teal: { deep: '#0f4a4a', light: '#2b827c', prime: '#5d5a5a', bare: '#b5aeac', body: [0, 0.46, 0.7, 0.20], chip: [1.05, 0.80, 0.8, 0.05], age: [0.75, 0.8, 0.35, 1.5], sand: [0.0011, 3.1, 0.35, 0], size: [0.7, 0.85, 0.01, 0.12] },
  iron: { deep: '#615e63', light: '#a9a5a9', prime: '#2f2620', bare: '#f6f0ec', body: [0.86, 0.36, 0, 0.3], chip: [-1, 1.3, 0, 0.2], age: [0.40, 0.55, 0.14, 0.55], sand: [0.0017, 12, 0.38, 0], size: [1.4, 1.9, 0.01, 0.35] },
  worn: { deep: '#8d847a', light: '#cdc4b9', prime: '#4a3524', bare: '#fff8ee', body: [0.85, 0.27, 0, 0.3], chip: [0.50, 0.66, 1, 0.8], age: [0.85, 0.75, 0.45, 0.8], sand: [0.0005, 4.3, 0.45, 0], size: [1.7, 2.2, 0.12, 0.35] },
  rock: { deep: '#5f5b62', light: '#a09ba1', prime: '#40353a', bare: '#f2eae4', body: [0.62, 0.42, 0, 0.3], chip: [-1, 1.3, 0, 0.2], age: [0.35, 0.55, 0.22, 1.0], sand: [0.0028, 6.1, 0.5, 0], size: [0.65, 0.9, 0.01, 0.3] },
};
const looks = (l) => ({ uDeep: rgb(l.deep), uLight: rgb(l.light), uPrime: rgb(l.prime), uBare: rgb(l.bare), uRust: rgb(l.rust ?? RUST), uDust: rgb(l.dust ?? DUST), uBody: num(...l.body), uChip: num(...l.chip), uAge: num(...l.age), uSand: num(...l.sand), uSize: num(...l.size) });
// ---- the lathe. The tool ran round x: on the mantle every line keeps its x, on the ends its distance from the axis (the part's own origin).
const turned = DENT + `
uniform vec3 uDeep,uLight,uBare,uGrime;uniform vec4 uLine,uTurn;vec3 axis_=vec3(0.),across_=vec3(1.,0.,0.);float brush_=0.;
void body(){
  vec4 c=lumps_(vec2(1.1,.9),vec2(0.));vec3 soft=slope;vec4 w=two(tWear,vec2(1.7,1.5),vec2(.13,.4),NONE);
  vec3 q=p-uSeed*vec3(1.7,.9,2.3);float R=max(length(q.yz),1e-4);vec3 out_=vec3(0.,q.yz/R);
  if(A_==0){aA=vec2(.37,R);xA=vec2(length(dX)*.1,dot(dX,out_));yA=vec2(0.,dot(dY,out_));LA=vec3(0.);CA=out_;}
  if(B_==0){aB=vec2(.37,R);xB=vec2(length(dX)*.1,dot(dX,out_));yB=vec2(0.,dot(dY,out_));LB=vec3(0.);CB=out_;}
  vec4 l=two(tWood,vec2(.13,uLine.y),vec2(0.,(c.b-.5)*.0004),WOOD);vec3 cut=slope;
  float cap=smoothstep(.6,.8,abs(n.x));across_=normalize(mix(vec3(1.,0.,0.)-n*n.x,out_-n*dot(out_,n),cap)+1e-5);axis_=cross(n,across_);
  // Fine lines, broad bands where the tool was set anew, and now and then a groove that went too deep.
  float line=(l.r-.5),band=(l.b-.5),groove=smoothstep(.30,.75,l.a),crest=smoothstep(.35,1.,rim);
  col=mix(uDeep,uLight,sat(.60+line*uLine.x+band*uLine.w));col=mix(col,uBare,crest*.6);col*=1.-groove*.16;
  // Oil: thin, brown, wiped round the drum.
  float oil=smoothstep(.46,.86,c.a+band*.35)*uTurn.z,hand=w.g*smoothstep(.4,.6,c.b),muck=sat(hollow*.9+smoothstep(.56,1.,c.b+(w.b-.5)*.5)*uTurn.w);
  col=mix(col,col*uGrime*2.2,oil*.55);col=mix(col,uGrime*.55,muck*.8);
  rough=uTurn.x+line*.10+band*.12+oil*.14+hand*.08+muck*.3+w.r*.1;metal=1.-muck*.35;brush_=uTurn.y*(1.-muck*.3)*(1.-crest*.4);
  bump=cut*uLine.z+soft*.0015;float nick=w.r*near;col=mix(col,uBare,nick*.25);col*=1.-w.a*.3;open=1.-hollow*.5;
}`;
// line: contrast of fine lines, tiles per metre across, relief, contrast of bands · turn: roughness, how far highlights stretch, oil, grime
const LATHE = { chrome: { deep: '#77757a', light: '#d6d5d8', bare: '#ffffff', grime: '#5a3f2a', line: [0.42, 2.9, 0.000012, 0.35], turn: [0.23, 0.74, 0.5, 0.16] } };
// Lines round the axis smear a highlight along it. three.js knows how, once it is told which way the lines run on this pixel.
function brushed(m) {
  const first = m.onBeforeCompile; m.defines.USE_UV = '';
  m.onBeforeCompile = (s) => { first(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{float k=clamp(brush_,0.,1.);material.anisotropy=k;material.anisotropyT=normalize(vTurn*across_);material.anisotropyB=normalize(vTurn*axis_);material.alphaT=mix(pow2(material.roughness),1.,k*k);}'); };
  return m;
}
export const CAST = {
  ...Object.fromEntries(Object.entries(LOOK).map(([name, l]) => [name, (s) => make(name, l.body[2] ? {} : { clearcoat: 0, metalness: 1 }, { family: 'cast', body, uses: ['mix', 'wear'], uniforms: looks(l) }, s)])),
  ...Object.fromEntries(Object.entries(LATHE).map(([name, l]) => [name, (s) => brushed(make(name, { metalness: 1, clearcoat: 0, anisotropy: 0.7 }, { family: 'lathe', body: turned, lay: [2, 2, 1], uses: ['mix', 'wood', 'wear'],
    uniforms: { uDeep: rgb(l.deep), uLight: rgb(l.light), uBare: rgb(l.bare), uGrime: rgb(l.grime), uLine: num(...l.line), uTurn: num(...l.turn) } }, s))])),
};
