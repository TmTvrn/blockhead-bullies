// Metal and enamel of the car canyon: the hero's car, Bomb's truck, the rollers and the balls. To recolor a thing change its line, nothing else.
//   enamel  magenta, stripe, chalk, red, blue       bare  worn, ball       cast iron  iron       lathe  chrome       older  silver, teal, rock (go soon)
// Look-ups: enamel and bare 3 mix, 1 wear; iron 3 mix, 1 wear; lathe 1 mix, 1 wood, 1 wear. Hairlines, pinheads and metal flakes are worked out per pixel:
// each lies whole inside its own cell, so one dice throw a layer is enough and nothing comes round again.
import { make, num, rgb } from './base.js';
// The slope of something that is only known pixel by pixel. Only for soft things: across a hard edge it makes stairs.
const DENT = `
uniform float uSeed;
vec3 dent(float h){vec3 r=cross(dY,n),q=cross(n,dX);float d=dot(dX,r);d=abs(d)<1e-12?1e-12:d;return (dFdx(h)*r+dFdy(h)*q)/d;}
`;
const MARKS =
  DENT +
  `
vec3 dice(vec2 i){vec3 q=fract(vec3(i.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
vec2 spin(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
// The clouds without their finest grain: their outline is crooked, not frayed.
vec4 calm_(vec2 k,vec2 o,float least){float l=max(lod_+log2(512.*max(k.x,k.y)),least);vec4 a=textureLod(tMix,(aA+o)*k,l);vec2 s=(a.rg*2.-1.)*k*8.3333;slope=s.x*LA+s.y*CA;
  if(W_.y>0.){vec4 b=textureLod(tMix,(aB+o)*k,l);s=(b.rg*2.-1.)*k*8.3333;slope=slope*W_.x+(s.x*LB+s.y*CB)*W_.y;a=a*W_.x+b*W_.y;}return a;}
// Dirt over something bright: mixed as the eye sees it, or a tenth of white would still outshine the brown.
vec3 over(vec3 a,vec3 b,float t){a=mix(sqrt(max(a,0.)),sqrt(b),t);return a*a;}
// Hairlines: size of a cell in metres, how many cells hold one, width in metres. Thinner than a pixel they grow faint, not thin.
float hair(float size,float turn,float share,float wide){vec2 u=spin(aA,turn)/size+turn*7.,i=floor(u),f=u-i-.5;vec3 r=dice(i);if(r.x>share)return 0.;r.x/=share;vec2 d=spin(f,r.y*6.2832);d.y+=(r.z-.5)*.3+d.x*d.x*(r.x-.5)*.35;
  float L=.14+.28*fract(r.z*7.),w=wide/size,W=max(w,px*.55/size),a=abs(d.y),b=abs(d.y-.05*(r.x+.4));a=min(a,b+(r.z>.30?1.:0.));return (1.-smoothstep(W*.4,W,a))*(1.-smoothstep(L*.3,L,abs(d.x)))*min(1.,w/W*1.3)*(.22+.78*r.x*r.x);}
// Pinheads: how far inside one we are (above 0), crooked by \`rag\`; \`way_\` points outwards.
float pin(float size,float share,float big,float rag,out vec3 way_){vec2 u=spin(aA,.6)/size+3.7,i=floor(u),f=u-i-.5;vec3 r=dice(i);way_=vec3(0.);if(r.x>share)return -1.;vec2 d=f-(vec2(fract(r.x*57.),r.y)-.5)*.5;d=spin(d,r.z*6.28)*vec2(1.,1.+r.y);float l=length(d);d=spin(d/max(l,1e-4),-r.z*6.28-.6);way_=(d.x*LA+d.y*CA)/size;return big*(.15+.85*r.z*r.z)*(.75+rag)-l-smoothstep(.22,.75,px/size)*.6;}
`;
const enamel =
  MARKS +
  `
uniform vec3 uDeep,uLight,uPrime,uBare,uRust,uDust,uHair;uniform vec4 uChip,uPaint,uAge,uSize,uMarks;
void body(){
  vec4 m=calm_(vec2(2.13,1.91)*uSize.x,vec2(0.),1.);vec3 mS=slope;
  vec4 s=lumps_(vec2(7.3,6.7)*uSize.x,vec2(.31,.12));vec3 sS=slope;
  vec4 r=lumps_(vec2(.83,5.7),vec2(.21,(m.b-.5)*.03));
  vec4 w=two(tWear,vec2(2.3,2.1)*uSize.y,vec2(.13,.4),NONE);
  float used=smoothstep(.44,.66,m.a),wall=1.-abs(n.y),flat_=smoothstep(.55,.9,W_.x),crest=smoothstep(.45,1.,rim),low=1.-(p.y-uSeed*.9)/uSize.z;
  // ---- how far inside a chip: below 0 paint, then primer, then steel. Everything in it has a known slope, so its lip is crisp at any distance.
  float g=(m.b-.5)*uChip.w+(s.b-.5)*.46+(m.a-.5)*.55-uChip.y+rim*uChip.x*(.30+.40*used)+crest*uChip.x*.34*smoothstep(.40,.60,r.b);vec3 G=mS*uChip.w+sS*.46,o1,o2;
  float k1=pin(.034,uChip.z*(.25+.75*used),.30,(s.b-.5)*2.6+(w.b-.5)*1.5,o1),k2=pin(.011,uChip.z*(.12+.88*used)+crest*.4*uChip.z,.26,(s.a-.5)*2.+(w.b-.5)*1.4,o2);
  if(k1*.5>g){g=k1*.5;G=-o1*.5;}if(k2*.4>g){g=k2*.4;G=-o2*.4;}
  G-=n*dot(G,n);float aa=clamp(px*(.45+.5*smoothstep(.004,.012,px))*length(G),.004,.6),gone=smoothstep(-aa,aa,g),wideness=uSize.w*(.25+1.5*s.a),core=smoothstep(-aa,aa,g-wideness);
  // ---- the paint: calm, a little cloudy, thinner and paler where hands polish the bevels
  float tone=sat(.5+(m.a-.5)*uAge.w+(s.b-.5)*.22+(r.b-.5)*uAge.w*.5),wax=smoothstep(.15,.9,rim)*(1.-gone);
  col=mix(uDeep,uLight,tone);col=col*(1.+.30*wax)+uHair*.025*wax;metal=uPaint.x;rough=uPaint.y+(s.a-.5)*.10;coat=1.;coatRough=uPaint.z;
  bump=sS*.00035;skin=sS*.00022+mS*.0007;
  #ifdef FLAKES
  col*=mix(vec3(.62,.46,.58),vec3(1.08),smoothstep(.15,.95,ndv));
  // Metal flakes under the lacquer. Each lies a little otherwise: near the highlight they flash one by one, elsewhere they are specks of paler paint.
  {float f1=1.-smoothstep(.0009,.0026,px),f2=1.-smoothstep(.0030,.0085,px);
    if(f1>0.){vec2 u=aA/.0017;vec3 q=dice(floor(u));vec2 d=fract(u)-.5;float in_=(1.-smoothstep(.30,.50,length(d)))*f1*flat_;bump+=((q.x-.5)*LA+(q.y-.5)*CA)*.42*in_;col*=1.+(q.z-.42)*.75*in_;}
    if(f2>0.){vec2 u=spin(aA,.7)/.0052;vec2 i=floor(u);vec3 q=dice(i+37.);vec2 d=u-i-.5-(q.xy-.5)*.55;float R=.07+.20*q.z*q.z*q.z,a_=px*.30/.0052,in_=(1.-smoothstep(R-a_,R+a_,length(d)))*step(.30,q.z)*f2*flat_*min(1.,R/a_*.8);
      col=mix(col,uLight*1.7+vec3(.10,.07,.09),in_*(.18+.75*q.z*q.z));rough=mix(rough,.22,in_);bump+=((q.x-.5)*LA+(q.y-.5)*CA)*.9*in_;}}
  #endif
  // ---- the lacquer: mirror where nobody went, milky where hands and cloths did. Prints show in the highlight alone.
  float milk=smoothstep(.46,.74,m.a*.62+r.a*.30+(w.b-.5)*.30+.02)*uPaint.w,print_=w.g*smoothstep(.40,.60,r.a+(m.b-.5)*.4);
  coatRough+=milk*.24+print_*.16;coat*=1.-milk*.35;rough+=milk*.10;col=mix(col,col*.86+uHair*.022,milk*.5);
  // ---- hairlines in every direction, thick where it was used, nearly none elsewhere
  float many=uMarks.x*(.18+.95*used),line=0.;if(near>0.&&flat_>0.){line=max(hair(.260,.3,many*1.1,.00040),max(hair(.137,1.3,many,.00030),hair(.063,2.2,many*.7,.00024)));
    #ifndef LOW
    line=max(line,hair(.034,.9,many*many*.8,.00020));
    #endif
    line*=flat_*near;}
  float deepcut=smoothstep(.55,.85,line)*uMarks.z;col=mix(col,uHair,line*uMarks.y);col=mix(col,uPrime,deepcut*.5);coatRough+=line*.35;coat*=1.-line*.5;rough+=line*.12;
  float speck=w.a*(.25+.75*used)*uMarks.w;col=mix(col,mix(uRust,uHair*.55,step(.5,s.a)),speck*.8);coat*=1.-speck*.7;
  // ---- rust weeps from the chips, grime runs down and hides in corners
  float sick=smoothstep(.47,.62,r.b*.6+m.a*.4),halo=smoothstep(-.085,0.,g)*(1.-gone),weep=smoothstep(.55,.78,r.a)*wall*smoothstep(-.28,-.02,g);
  float stain=sat((halo*.75+weep*.8)*sick*uAge.x);col=mix(col,col*vec3(.44,.26,.16)+uRust*.16,stain);coat*=1.-stain*.5;coatRough+=stain*.25;
  float grime=sat(hollow+smoothstep(.56,.80,r.a+(w.b-.5)*.30+sat(low)*.10)*(.3+.7*wall)*smoothstep(.40,.62,r.b))*uAge.y;col=mix(col,col*.40+vec3(.030,.021,.014)*.5,grime*.75);coatRough+=grime*.25;coat*=1.-grime*.6;rough+=grime*.15;
  // ---- broken paint: a shaded lip, pale primer, steel that is bright where it is still rubbed, brown in the pits
  col*=1.-smoothstep(-.035,0.,g)*(1.-gone)*.30;float shine=sat(.30+crest*.55+(s.b-.5)*2.2+(w.b-.5)*.9),sore=smoothstep(.42,.60,s.a*.5+r.b*.5+(w.b-.5)*.25)*uAge.x;
  vec3 prime=uPrime*(.80+.40*w.b)*mix(vec3(1.),vec3(.80,.60,.42),sore*.7),steel=mix(uBare*.20,uBare,shine);steel=mix(steel,uRust*(.35+1.2*w.b),sat(sore*(1.15-shine*.7)));
  col=mix(col,prime,gone);col=mix(col,steel,core);metal=mix(metal,core*mix(.55,.95,shine)*(1.-sore*.75),gone);rough=mix(rough,mix(.68,.52-.24*shine+sore*.25,core),gone);coat*=1.-gone;
  // The step itself: paint is thick here. Its height is a smooth bend across the outline, never narrower than a pixel.
  float t=sat(g/max(aa,.016)*.5+.5),t2=sat((g-wideness)/max(aa,.016)*.5+.5);vec3 fall=G*(6.*t*(1.-t)*.00042+6.*t2*(1.-t2)*.00018)/max(aa,.016)*.5;bump-=fall;skin-=fall*.8;bump+=sS*.0011*core;
  // ---- road dust: low down, in drifts with clean gaps, and what fell on top
  float dust=sat(smoothstep(.05,.55,low*.75+(m.a-.5)*1.3+(s.b-.5)*.9+(w.b-.5)*.35-.28)*step(0.,low)*smoothstep(0.,.3,low)+smoothstep(.55,.95,n.y)*smoothstep(.55,.85,r.b+(s.b-.5)*.4)*.30+hollow*.4)*uAge.z*(1.-crest*.6);
  col=mix(col,uDust*(.75+.5*w.b),dust*.62);rough=mix(rough,.85,dust*.7);coat*=1.-dust*.75;coatRough+=dust*.2;metal*=1.-dust*.6;
  open=1.-hollow*.45;col*=1.-hollow*.30;
}`;
// deep, light: the two tones · prime: primer · bare: steel · hair: color of fine scratches
// chip: along edges, on faces (higher is rarer), pinheads, how large and round · paint: metal, roughness, roughness of the lacquer, milky patches · age: rust, grime, dust, clouds in the color
// size: chips, prints (larger is finer), height of the dust in metres, width of the primer rim · marks: how many hairlines, how pale, how many cut to the primer, specks
const RUST = '#7a3a16',
  DUST = '#b39a78',
  PRIMER = '#c6bba6';
const PAINT = {
  magenta: {
    deep: '#a5064c',
    light: '#e3187a',
    prime: '#d8c8bd',
    bare: '#cfc6be',
    hair: '#f3a4c8',
    chip: [0.42, 0.62, 0.075, 1.0],
    paint: [0.5, 0.32, 0.045, 0.7],
    age: [0.2, 0.22, 0.6, 0.7],
    size: [1, 1, 0.09, 0.09],
    marks: [1.0, 0.5, 0.5, 0.2],
  },
  stripe: {
    deep: '#060507',
    light: '#151317',
    prime: '#8f8478',
    bare: '#c9c0ba',
    hair: '#cbbfae',
    chip: [0.66, 0.47, 0.11, 1.0],
    paint: [0, 0.4, 0.05, 0.9],
    age: [0.35, 0.3, 0.45, 0.9],
    size: [1.1, 1, 0.08, 0.05],
    marks: [1.7, 1.0, 0.7, 0.35],
  },
  chalk: {
    deep: '#cbbb9d',
    light: '#f0e9da',
    prime: '#a8977f',
    bare: '#8f867d',
    hair: '#7d6d58',
    chip: [0.66, 0.47, 0.05, 1.0],
    paint: [0, 0.42, 0.08, 0.9],
    age: [0.7, 0.75, 0.8, 1.0],
    size: [1.1, 1, 0.14, 0.05],
    marks: [0.85, 0.42, 0, 0.5],
    dust: '#8f7452',
  },
  red: {
    deep: '#960a08',
    light: '#cf1c14',
    prime: PRIMER,
    bare: '#cfc6be',
    hair: '#f0b5a6',
    chip: [0.7, 0.165, 0.3, 1.0],
    paint: [0, 0.4, 0.06, 1],
    age: [1, 0.6, 0.45, 1.1],
    size: [1, 1, 0.09, 0.034],
    marks: [0.85, 0.45, 0.9, 0.5],
  },
  blue: {
    deep: '#1b3777',
    light: '#335cb0',
    prime: PRIMER,
    bare: '#cfc6be',
    hair: '#b9c8e6',
    chip: [0.7, 0.165, 0.3, 1.0],
    paint: [0, 0.4, 0.06, 1],
    age: [1, 0.6, 0.45, 1.1],
    size: [1, 1, 0.09, 0.034],
    marks: [0.85, 0.45, 0.9, 0.5],
  },
};
// ---- polished metal, old or new: bumper and springs, the balls
const bare =
  MARKS +
  `
uniform vec3 uDeep,uLight,uRust,uDust;uniform vec4 uShine,uPits,uAge,uMarks;uniform float uMetal;
void body(){
  vec4 m=calm_(vec2(2.3,2.1),vec2(0.),1.);vec3 mS=slope;vec4 s=lumps_(vec2(8.9,8.1),vec2(.31,.12));vec3 sS=slope;vec4 r=lumps_(vec2(1.1,5.1),vec2(.21,(m.b-.5)*.03));vec4 w=two(tWear,vec2(2.9,2.7),vec2(.13,.4),NONE);
  float used=smoothstep(.44,.66,m.a),wall=1.-abs(n.y),flat_=smoothstep(.55,.9,W_.x),crest=smoothstep(.45,1.,rim),low=sat(1.-(p.y-uSeed*.9)/uAge.w);
  // Haze: where the polish has gone blind. It has soft but clear borders, and shows in what the metal mirrors.
  float haze=smoothstep(.47,.66,m.b*.55+r.b*.30+s.b*.18+(w.b-.5)*.12)*uShine.z,print_=w.g*smoothstep(.40,.60,r.a);
  col=mix(uLight,uDeep,haze*.75+(s.b-.5)*.10);metal=uMetal;rough=uShine.x+haze*uShine.y+print_*uShine.w+(s.a-.5)*.05*uShine.z;bump=mS*uAge.z+sS*(.00006+.00035*haze*uShine.z);
  float many=uMarks.x*(.30+.85*used),line=0.;if(near>0.&&flat_>0.){line=max(hair(.190,.3,many,.00034),max(hair(.097,1.3,many,.00026),hair(.041,2.2,many*.7,.00020)));line*=flat_*near;}
  rough+=line*.30;col=mix(col,mix(uLight*1.1,uDeep*.4,step(.5,s.a)),line*uMarks.y);
  // Pits: dark, sharp, in swarms, some with a ring of rust.
  vec3 o1,o2,o3;float swarm=smoothstep(.46,.62,r.b*.5+m.b*.5+crest*.06),k1=pin(.021,uPits.x*swarm,.21,(s.b-.5)*2.4,o1),k2=pin(.0075,uPits.y*(.08+swarm),.30,(s.a-.5)*2.,o2),ding=pin(.052,uPits.z,.16,(s.b-.5)*.5,o3);
  float d1=px*.45/.021,d2=px*.45/.0075,pit=max(smoothstep(-d1,d1,k1),smoothstep(-d2,d2,k2)*min(1.,.45/max(d2*2.,1e-3)*.5)),ring=max(smoothstep(-.16,.0,k1),smoothstep(-.22,0.,k2)*.7);
  float bloom=smoothstep(.640,.705,m.b*.45+s.b*.35+r.b*.25+crest*.02)*uPits.w,rust=sat(max(ring*smoothstep(.50,.62,s.a)*.6,bloom)*uAge.x);
  col=over(col,uRust*(.3+1.5*w.b),sat(rust*1.15));metal*=1.-rust*.85;rough=mix(rough,.72,rust);bump+=sS*.0012*rust;
  col=over(col,vec3(.020,.014,.011),pit*.95);metal*=1.-pit*.6;rough+=pit*.35;bump+=o1*.0008*21.*smoothstep(-d1-.05,0.,k1)*(1.-smoothstep(0.,.08,k1))*.05;
  float dent_=smoothstep(-.02,.12,ding);bump-=o3*.0011*dent_*(1.-dent_)*4.;rough+=dent_*.05;
  // Brown grime: low down, in the corners, wiped off what stands out.
  float grime=sat(hollow+smoothstep(.30,.75,low*1.15+(m.a-.5)*.9+(s.b-.5)*.7+(w.b-.5)*.3)*step(.001,low)+smoothstep(.60,.80,r.a+(w.b-.5)*.2)*wall*.6)*uAge.y*(1.-crest*.8);
  col=over(col,uDust*(.45+1.*w.b),grime*.92);metal*=1.-grime*.7;rough=mix(rough,.66,grime*.85);open=1.-hollow*.5;col=mix(col,uLight,crest*.35*(1.-rust)*(1.-grime));
}`;
// shine: roughness, how much duller the haze is, how much haze, prints · pits: large, small, dings, rust blooms · age: rust, grime, how wavy, height of the grime · marks: hairlines, how strong
const POLISH = {
  worn: {
    deep: '#a0958a',
    light: '#e9e4dc',
    rust: '#6a3a1c',
    dust: '#5a4029',
    metal: 0.95,
    shine: [0.1, 0.2, 0.8, 0.12],
    pits: [0.34, 0.3, 0.12, 0.5],
    age: [0.7, 0.5, 0.0032, 0.13],
    marks: [1.2, 0.5],
  },
  ball: {
    deep: '#b9b8ba',
    light: '#eceaea',
    rust: '#8a4218',
    dust: '#4a4038',
    metal: 0.92,
    shine: [0.05, 0.08, 0.5, 0.1],
    pits: [0.02, 0.03, 0.25, 0],
    age: [0.2, 0.12, 0.0008, 0.05],
    marks: [0.75, 0.3],
  },
};
// ---- rusty cast iron: pebbles of the sand mould, every one a little otherwise colored
const crust =
  MARKS +
  `
uniform vec3 uDeep,uLight,uBlack,uRust,uBare,uDust;uniform vec4 uGrain,uAge;
void body(){
  vec4 m=lumps_(vec2(2.1,1.9),vec2(0.));vec3 mS=slope;vec4 s=lumps_(vec2(1.,.91)*uGrain.x,vec2(.31,.12));vec3 sS=slope;vec4 r=lumps_(vec2(1.,5.3),vec2(.21,(m.b-.5)*.04));vec4 w=two(tWear,vec2(4.3,4.1),vec2(.13,.4),NONE);
  float crest=smoothstep(.25,1.,rim),wall=1.-abs(n.y),grain=(s.b-.5)*.8+(w.b-.5)*1.1,area=(m.a-.5)*1.6+(m.b-.5)*.8;
  col=mix(uDeep,uLight,sat(.45+area*.7+grain*.5));
  float rust=smoothstep(.00,.52,grain*.75+area*.55+(r.b-.5)*.9-.20)*uAge.x,black=smoothstep(.04,.50,-grain*.85+(s.a-.5)*.7-area*.35);
  col=mix(col,uRust*(.55+.9*w.b),rust*.85);col=mix(col,uBlack,black*.80);
  metal=.45*(1.-rust);rough=.40+rust*.26+grain*.20-black*.06;
  float held=smoothstep(.52,.72,crest*.55+(w.b-.5)*.45+(m.b-.5)*.8+(s.b-.5)*.55+.12)*crest;col=mix(col,uBare*(.70+.5*w.b),held*uAge.z);metal=mix(metal,.9,held);rough=mix(rough,.34+(s.a-.5)*.2,held);
  float weep=smoothstep(.56,.78,r.a)*wall*smoothstep(.42,.60,m.b);col=mix(col,uRust*.75,weep*.35);rough+=weep*.08;
  bump=sS*uGrain.y*(1.-.6*smoothstep(.002,.010,px))*(1.-held*.6)+mS*uGrain.z+dent((w.b-.5)*uGrain.w)*near*(1.-held*.5);
  float dust=smoothstep(.55,.95,n.y)*smoothstep(.50,.80,r.b+(s.b-.5)*.5)*uAge.y+hollow*.3;col=mix(col,uDust,sat(dust)*.4);open=(1.-hollow*.5)*(1.-.45*smoothstep(.05,.40,-grain));
}`;
// grain: how fine the pebbles, their relief, that of the casting, that of the finest sand · age: rust, dust, rubbed edges
const IRON = {
  iron: {
    deep: '#3a2a2d',
    light: '#6d5349',
    black: '#1a1415',
    rust: '#8a4a22',
    bare: '#b0a59c',
    dust: '#a08468',
    grain: [10.7, 0.0026, 0.004, 0.0012],
    age: [1, 0.5, 0.85, 0],
  },
};
// ---- the lathe. The tool ran round x: on the mantle every line keeps its x, on the ends its distance from the axis (the part's own origin).
const turned =
  DENT +
  `
uniform vec3 uDeep,uLight,uBare,uGrime;uniform vec4 uLine,uTurn;uniform float uMetal;vec3 axis_=vec3(0.),across_=vec3(1.,0.,0.);float brush_=0.;
void body(){
  vec4 c=lumps_(vec2(1.1,.9),vec2(0.));vec3 soft=slope;vec4 w=two(tWear,vec2(1.7,1.5),vec2(.13,.4),NONE);
  vec3 q=p-uSeed*vec3(1.7,.9,2.3);float R=max(length(q.yz),1e-4);vec3 out_=vec3(0.,q.yz/R);
  if(A_==0){aA=vec2(.37,R);xA=vec2(length(dX)*.1,dot(dX,out_));yA=vec2(0.,dot(dY,out_));LA=vec3(0.);CA=out_;}
  if(B_==0){aB=vec2(.37,R);xB=vec2(length(dX)*.1,dot(dX,out_));yB=vec2(0.,dot(dY,out_));LB=vec3(0.);CB=out_;}
  vec4 l=two(tWood,vec2(.13,uLine.y),vec2(0.,(c.b-.5)*.0004),WOOD);vec3 cut=slope;
  float cap=smoothstep(.6,.8,abs(n.x));across_=normalize(mix(vec3(1.,0.,0.)-n*n.x,out_-n*dot(out_,n),cap)+1e-5);axis_=cross(n,across_);
  // Fine lines, broad bands where the tool was set anew, and now and then a groove that went too deep.
  float calm=1.-.6*smoothstep(.002,.010,px),line=(l.r-.5)*calm,band=(l.b-.5)*calm,groove=smoothstep(.30,.75,l.a),crest=smoothstep(.35,1.,rim);
  col=mix(uDeep,uLight,sat(.60+line*uLine.x+band*uLine.w));col=mix(col,uBare,crest*.6);col*=1.-groove*.16;col*=mix(vec3(.95,.985,1.04),vec3(1.05,1.,.92),smoothstep(.34,.66,c.a*.8+l.b*.2));
  // Oil: thin, brown, wiped round the drum.
  float oil=smoothstep(.46,.86,c.a+band*.35)*uTurn.z,hand=w.g*smoothstep(.4,.6,c.b),muck=sat(hollow*.9+smoothstep(.56,1.,c.b+(w.b-.5)*.5)*uTurn.w);
  col=mix(col,col*uGrime*2.2,oil*.55);col=mix(col,uGrime*.55,muck*.8);
  rough=uTurn.x+line*.10+band*.12+oil*.14+hand*.08+muck*.3+w.r*.1;metal=uMetal*(1.-muck*.35);brush_=uTurn.y*(1.-muck*.3)*(1.-crest*.4);
  bump=cut*uLine.z+soft*.0015;float nick=w.r*near;col=mix(col,uBare,nick*.25);col*=1.-w.a*.08;open=1.-hollow*.5;
}`;
// line: contrast of fine lines, tiles per metre across, relief, contrast of bands · turn: roughness, how far highlights stretch, oil, grime
const LATHE = {
  chrome: {
    deep: '#77757a',
    light: '#d6d5d8',
    bare: '#ffffff',
    metal: 0.8,
    grime: '#5a3f2a',
    line: [0.62, 3.7, 0.000016, 0.55],
    turn: [0.36, 0.6, 0.5, 0.16],
  },
};
// Lines round the axis smear a highlight along it. three.js knows how, once it is told which way the lines run on this pixel.
function brushed(m) {
  const first = m.onBeforeCompile;
  m.defines.USE_UV = '';
  m.onBeforeCompile = (s) => {
    first(s);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_physical_fragment>',
      '#include <lights_physical_fragment>\n{float k=clamp(brush_,0.,1.);material.anisotropy=k;material.anisotropyT=normalize(vTurn*across_);material.anisotropyB=normalize(vTurn*axis_);material.alphaT=mix(pow2(material.roughness),1.,k*k);}',
    );
  };
  return m;
}
const older =
  DENT +
  `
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
// The old plan's things, on the first enamel program. They go once nobody names them.
const OLD = {
  silver: {
    deep: '#a59da2',
    light: '#ddd5d6',
    prime: '#38291f',
    bare: '#d9d2cc',
    body: [0.35, 0.34, 1, 0.07],
    chip: [1.02, 0.74, 0.9, 0.16],
    age: [0.8, 0.45, 0.7, 0.9],
    sand: [0.0002, 4.1, 0.15, 0.7],
    size: [1.5, 1.9, 0.16, 0.1],
  },
  teal: {
    deep: '#0f4a4a',
    light: '#2b827c',
    prime: '#5d5a5a',
    bare: '#b5aeac',
    body: [0, 0.46, 0.7, 0.2],
    chip: [1.05, 0.8, 0.8, 0.05],
    age: [0.75, 0.8, 0.35, 1.5],
    sand: [0.0011, 3.1, 0.35, 0],
    size: [0.7, 0.85, 0.01, 0.12],
  },
  rock: {
    deep: '#5f5b62',
    light: '#a09ba1',
    prime: '#40353a',
    bare: '#f2eae4',
    body: [0.62, 0.42, 0, 0.3],
    chip: [-1, 1.3, 0, 0.2],
    age: [0.35, 0.55, 0.22, 1.0],
    sand: [0.0028, 6.1, 0.5, 0],
    size: [0.65, 0.9, 0.01, 0.3],
  },
};
const looks = (l) => ({
  uDeep: rgb(l.deep),
  uLight: rgb(l.light),
  uPrime: rgb(l.prime),
  uBare: rgb(l.bare),
  uRust: rgb(l.rust ?? '#6b2f12'),
  uDust: rgb(l.dust ?? '#a8805f'),
  uBody: num(...l.body),
  uChip: num(...l.chip),
  uAge: num(...l.age),
  uSand: num(...l.sand),
  uSize: num(...l.size),
});
// { deep: '#...', chip: [..4], metal: 1 } becomes { uDeep, uChip, uMetal }
const uniforms = (l) =>
  Object.fromEntries(
    Object.entries(l).map(([k, v]) => [
      'u' + k[0].toUpperCase() + k.slice(1),
      Array.isArray(v) ? num(...v, ...Array(4 - v.length).fill(0)) : typeof v === 'number' ? num(v) : rgb(v),
    ]),
  );
const all = (list, f) => Object.fromEntries(Object.entries(list).map(([name, l]) => [name, (s) => f(name, l, s)])),
  RAW = { clearcoat: 0, metalness: 1 };
export const CAST = {
  ...all(PAINT, (name, l, s) =>
    make(
      name,
      {},
      {
        family: 'enamel',
        body: enamel,
        defines: name === 'magenta' ? { FLAKES: '' } : {},
        uniforms: uniforms({ rust: RUST, dust: DUST, ...l }),
      },
      s,
    ),
  ),
  ...all(POLISH, (name, l, s) => make(name, RAW, { family: 'polish', body: bare, uniforms: uniforms(l) }, s)),
  ...all(IRON, (name, l, s) => make(name, RAW, { family: 'crust', body: crust, uniforms: uniforms(l) }, s)),
  ...all(LATHE, (name, l, s) =>
    brushed(
      make(
        name,
        { ...RAW, anisotropy: 0.7 },
        { family: 'lathe', body: turned, lay: [2, 2, 1], uses: ['mix', 'wood', 'wear'], uniforms: uniforms(l) },
        s,
      ),
    ),
  ),
  ...all(OLD, (name, l, s) => make(name, l.body[2] ? {} : RAW, { family: 'cast', body: older, uniforms: looks(l) }, s)),
};
