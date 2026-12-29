// The car canyon's stone blocks, far cliff, old bronze, brushed brass and leather. Five programs: brass has one of its own, because its highlights stretch. To recolor a thing change its line in a table, nothing else.
// Look-ups: blocks 3 mix (clouds, chips, rain), 1 wear, 1 foam (pits), close by 1 foam more (sand); cliff 3 mix, 1 wear, 1 foam; bronze 2 mix, 1 wear, 1 foam; brass 1 wood more (brush lines); leather 1 mix, 1 flow, 1 wear and nine dice for the pebbles.
import { make, num, rgb } from './base.js';
const STEP = `
uniform float uSeed;
// The slope of something smooth that has no tile, here the edge value of the geometry.
// Tiles meet softly on round bevels. The common "spread" changes sides at a hard line there, which broken edges would show.
void ease_edges(){float k=.5*smoothstep(.60,1.,abs(n[B_])/max(abs(n[A_]),1e-4));if(k>0.&&W_.y<=0.)side(B_,aB,xB,yB,LB,CB);W_=vec2(1.-k,k);}
// Worn edges. Not "rim": that one jumps from facet to facet, which shows on broad bevels. Where nothing bends there is no edge.
float worn_(){return vEdge*smoothstep(.4,1.8,length(abs(dFdx(vUp))+abs(dFdy(vUp)))/max(px,1e-6));}
vec3 lean(float h){vec3 r=cross(dY,n),q=cross(n,dX);float d=dot(dX,r);d=abs(d)<1e-12?1e-12:d;return (dFdx(h)*r+dFdy(h)*q)/d;}
// A broken place: d how far inside (below 0 whole), g the slope of d, wide how much of d the broken wall takes. Gives how broken, and the wall's slope for a depth of 1.
float brk(float d,vec3 g,float wide,out vec3 wall,out float lit){float pix=px*length(g)*.5,w=max(wide,pix*2.);float t=clamp(d/w,0.,1.);wall=-g*6.*t*(1.-t)/w;lit=4.*t*(1.-t);return smoothstep(0.,max(pix*1.5,.004),d);}
`;
const block =
  STEP +
  `
uniform vec3 uDeep,uLight,uFresh,uGrime,uRust;uniform vec4 uPit,uChip,uAge,uSkin;
void body(){
  ease_edges();vec4 c=lumps_(vec2(.57,.49),vec2(0.));vec3 soft=slope;
  vec4 s=lumps_(vec2(2.1,1.9)*uChip.w,vec2(.3,.1));vec3 shape=slope;
  vec4 r=lumps_(vec2(.23,2.3),vec2(.21,(c.b-.5)*.10));
  vec4 w=two(tWear,vec2(1.3,1.21),vec2(.13,.4)+(s.ba-.5)*.01,NONE);vec2 crooked=((s.ba-.5)*.09+(w.b-.5)*vec2(.012,-.010))/uPit.w+vec2(0.,p.y*uSkin.y);
  vec4 f=two(tFoam,vec2(1.,.93+uSkin.y*1.6)*uPit.w,vec2(.37,.11)+crooked,FOAM);vec3 hole=slope;
  // Close by: the sand itself, with pinholes.
  vec4 g=vec4(.5);vec3 sandy=vec3(0.);
  #ifndef LOW
  if(px<.006){g=two(tFoam,vec2(5.3,4.9),vec2(.17,.71),FOAM);sandy=slope*(1.-smoothstep(.0015,.006,px));g=mix(g,vec4(.5,.5,0.,.5),smoothstep(.0015,.006,px));}else g.b=0.;
  #else
  g.b=0.;
  #endif
  float ed=worn_(),crest=smoothstep(.10,.95,ed),wall_=1.-abs(n.y),used=smoothstep(.40,.62,c.a),foot=1.-smoothstep(.05,.42,p.y-uSeed*.9+(c.b-.5)*.5),fine=1.-smoothstep(.0025,.009,px);
  // ---- broken places: mostly along edges, seldom in the open
  float d=(s.b-.5)+(w.b-.5)*.10*fine+(c.a-.5)*(.6+ed*.7)+sqrt(ed)*uChip.x-uChip.y;vec3 wall;float lit;
  float gone=brk(d,shape+soft*.3+lean(ed)*uChip.x*.5,.085,wall,lit),inside=smoothstep(.02,.16,d);
  // ---- pits: they come in swarms; elsewhere only a trace of them is left
  float swarm=smoothstep(uPit.x,uPit.x+.16,c.b+(s.a-.5)*.35),pit=smoothstep(.10,.55,f.b)*swarm*(1.-gone*.7);
  // ---- the stone itself, colored through: clouds, sand, bands of rain
  float grain=(w.b-.5)*.8+(f.a-.5)*.4+(g.a-.5)*1.3-g.b*.35,cloud=(c.b-.5)*uAge.x+(s.a-.5)*uAge.x*.45+grain*uSkin.z;
  col=mix(uDeep,uLight,sat(.5+cloud));rough=uSkin.x+(c.a-.5)*.45+grain*.22;
  float rubbed=smoothstep(.50,.72,c.a+(w.b-.5)*.3)*(1.-gone);col=mix(col,uLight,rubbed*.35);rough-=rubbed*uSkin.w;
  // ---- grime low down, on top in the dents, and washed down the sides
  float run=smoothstep(.50,.78,r.b+(c.a-.5)*.5+(w.b-.5)*.12)*smoothstep(.35,.6,c.b+.08)*wall_,low=foot*wall_*smoothstep(.30,.62,c.a*.5+s.a*.5+(w.b-.5)*.3);
  float dirt=sat(run*uAge.y+(low*.8+smoothstep(.54,.8,s.a+(c.b-.5)*.6)*.35)*uAge.w+hollow*.8);col=mix(col,col*uGrime*2.,dirt*.75);rough+=dirt*.14;
  // ---- edges: rubbed pale, with ragged borders
  float pale=smoothstep(.40,1.05,crest*.75+(w.b-.5)*1.1+(s.b-.5)*1.1+(c.a-.5)*.9+(g.a-.5)*.5)*smoothstep(.0,.5,crest);col=mix(col,uFresh,pale*.75);rough+=pale*.05;
  // ---- scratches, short and pale
  float cut=w.r*(.25+.75*used)*uAge.z*(1.-gone);col=mix(col,uFresh,cut*.75*near);rough+=cut*.15;
  // ---- fresh stone in the broken places: lighter, coarse, dust in its low corner
  vec3 raw=uFresh*(.80+.45*grain+.35*(s.a-.5));raw=mix(raw,uRust,smoothstep(.45,.62,s.a+(c.b-.5)*.8)*uPit.z*inside*.8);
  col=mix(col,raw,gone*.88);col*=1.-lit*.10;rough=mix(rough,.88,gone);
  // ---- pits: brown sand has collected in some
  vec3 dark=mix(col*.42,uRust*(.55+.5*grain),uPit.z*smoothstep(.40,.56,s.a));col=mix(col,dark,pit*.9);rough=mix(rough,.93,pit);
  bump=soft*.012+shape*(.0022+.010*gone)+wall*uChip.z+hole*uPit.y*mix(.05,1.,swarm)*(1.-gone*.6)*(1.-.6*smoothstep(.003,.012,px))+sandy*.0035*(1.+gone);
  open=(1.-hollow*.45)*(1.-pit*.55)*(1.-lit*.25);
}`;
// deep, light: two tones of the stone · fresh: broken stone, rubbed edges, scratches · grime: what rain leaves (multiplied) · rust: sand in the pits
// pit: where swarms begin (lower: more), depth in metres, how rusty, how fine · chip: along edges, how rare, depth in metres, how fine
// age: clouds, rain, scratches, grime · skin: roughness, how slanted the pits, sand in the color, how much smoother where it was rubbed
const BLOCKS = {
  plum: {
    deep: '#533352',
    light: '#84587f',
    fresh: '#a97f98',
    grime: '#594853',
    rust: '#4a2c2a',
    pit: [0.56, 0.1, 0.3, 1.5],
    chip: [0.5, 0.5, 0.012, 1],
    age: [1.4, 0.6, 1, 0.5],
    skin: [0.54, 0.5, 0.7, 0.14],
  },
  terracotta: {
    deep: '#a34936',
    light: '#cd7458',
    fresh: '#e3a083',
    grime: '#6e5044',
    rust: '#5e2f20',
    pit: [0.48, 0.12, 0.4, 1.9],
    chip: [0.48, 0.52, 0.01, 1.2],
    age: [1.2, 0.5, 0.7, 0.6],
    skin: [0.6, 0.7, 0.8, 0.12],
  },
  sandstone: {
    deep: '#bd9864',
    light: '#e0c698',
    fresh: '#f0d29a',
    grime: '#7c664c',
    rust: '#7a4020',
    pit: [0.46, 0.17, 1, 1.1],
    chip: [0.52, 0.49, 0.016, 0.9],
    age: [1.1, 0.7, 0.4, 0.8],
    skin: [0.64, 0.12, 0.8, 0.1],
  },
  apricot: {
    deep: '#a3562c',
    light: '#d68c52',
    fresh: '#eebc88',
    grime: '#6a4a34',
    rust: '#5c3018',
    pit: [0.56, 0.1, 0.6, 1.6],
    chip: [0.46, 0.52, 0.01, 1],
    age: [1.6, 1, 0.8, 0.9],
    skin: [0.58, 0.3, 0.7, 0.12],
  },
};
const rock =
  STEP +
  `
uniform vec3 uDeep,uLight,uFresh,uGrime;uniform vec4 uBed,uAge;
float dice(vec2 i){vec3 q=fract(i.xyx*vec3(.1031,.1030,.0973)+.137);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// Which piece of a row v lies in, when the joints sit unevenly: its number, and how far it is to the joint below and the one above.
vec3 piece(float v,float row){float i=floor(v),lo=i+.55*(dice(vec2(i,row))-.5),hi=i+1.+.55*(dice(vec2(i+1.,row))-.5);if(v<lo){hi=lo;i-=1.;lo=i+.55*(dice(vec2(i,row))-.5);}else if(v>hi){lo=hi;i+=1.;hi=i+1.+.55*(dice(vec2(i+1.,row))-.5);}return vec3(i,v-lo,hi-v);}
void body(){
  ease_edges();vec4 c=lumps_(vec2(.21,.17),vec2(0.));vec3 soft=slope;
  vec4 s=lumps_(vec2(.57,.49),vec2(.3,.1));vec3 lump=slope;
  vec4 r=lumps_(vec2(1.05,.06),vec2((c.b-.5)*.05,.2));
  vec4 w=two(tWear,vec2(.61,.53),vec2(.13,.4)+(s.ba-.5)*.04,NONE),f=two(tFoam,vec2(1.5,1.3),vec2(.37,.11)+(s.ba-.5)*.03,FOAM);vec3 crumb=slope;
  float side_=smoothstep(.25,.75,1.-abs(n.y)),crest=smoothstep(.1,.9,worn_()),fine=1.-smoothstep(.006,.030,px),grain=((w.b-.5)*.9+(f.a-.5)*.7)*fine;
  // Broad beds, each broken into a few blunt chunks. Joints wander with the lumps of the rock; x + z runs on round a corner.
  float wave=(s.b-.5)*.42+(c.b-.5)*.5;vec3 lean_=lump*.42+soft*.5;
  vec3 y=piece((p.y+wave)*uBed.x,3.),x=piece((p.x+p.z+(s.a-.5)*.30)*uBed.y+dice(vec2(y.x,8.))*5.,y.x);y.yz/=uBed.x;x.yz/=uBed.y;
  float me=dice(vec2(x.x,y.x+20.)),there=smoothstep(.30,.42,dice(vec2(x.x,y.x+40.))),after_=smoothstep(.30,.42,dice(vec2(x.x+1.,y.x+40.)));
  // A bed is round at its top, where light lies, and cut back below, where it is dark. Some joints have all but healed.
  float R=.050+.07*sat(c.a*1.6-.4),below=exp(-y.y/R),above=exp(-y.z/(R*1.5)),left=exp(-x.y/R)*there,right=exp(-x.z/R)*after_,strong=.22+.78*smoothstep(.40,.62,c.a+(s.a-.5)*.9);
  vec3 up_=vec3(0.,1.,0.)+lean_,on=vec3(1.,0.,1.);
  vec3 round_=(up_*(below*1.1-above*1.2)+on*(left-right)*.8)*strong*side_;
  float thick=.010+.030*sat(w.b*.6+s.a-.55)+px*.7,joint=max(1.-smoothstep(thick*.3,thick*1.5,min(y.y,y.z*1.6)),max((1.-smoothstep(thick*.2,thick,x.y))*there,(1.-smoothstep(thick*.2,thick,x.z))*after_))*strong*side_;
  vec2 tilt=vec2(me-.5,dice(vec2(x.x,y.x+60.))-.5);
  // ---- color: every chunk a little other, crumbly grain, clouds
  col=mix(uDeep,uLight,sat(.50+(me-.5)*uAge.x*side_+(c.b-.5)*1.0+(s.b-.5)*.7+grain*1.3));
  float broken=sat(max(max(above,below*.55),max(left,right))*side_*strong*1.15+crest*.8);broken=smoothstep(.45,.95,broken*.62+(w.b-.5)*.9+(s.a-.5)*.9+.12);col=mix(col,uFresh*(1.+grain*.5),broken*.55);
  col=mix(col,uFresh,max(n.y,0.)*smoothstep(.36,.66,c.a+(s.a-.5)*.7+(w.b-.5)*.3)*uAge.z);
  // ---- desert varnish washed down over beds and joints
  float run=smoothstep(.50,.70,r.b+(w.b-.5)*.22+(s.b-.5)*.25)*smoothstep(.40,.60,c.b+(r.a-.5)*.4)*side_;col=mix(col,uGrime*(.8+grain*.5),run*uAge.y);
  float shade=side_*strong*exp(-y.y/.11)*.24,pit=smoothstep(.2,.7,f.b)*fine*smoothstep(.40,.60,s.a+(c.a-.5)*.5);
  col*=(1.-joint*.42*(1.-.5*smoothstep(.008,.03,px)))*(1.-shade)*(1.-pit*.35);
  rough=.88+grain*.12-run*.18-broken*.02;bump=soft*.10+lump*uBed.z+round_*uBed.w+(vec3(0.,tilt.x,0.)+vec3(tilt.y,0.,tilt.y))*.42*side_+crumb*.085*(.35+.65*fine);open=(1.-joint*.6)*(1.-shade*.6)*(1.-pit*.3);
}`;
// bed: beds and chunks per metre, relief of the lumps, how round the chunks are · age: how different the chunks are, dark streaks, dust on top
const CLIFFS = {
  cliff: {
    deep: '#85564f',
    light: '#bd8677',
    fresh: '#d9ae99',
    grime: '#5b3d42',
    bed: [1.4, 0.85, 0.1, 0.85],
    age: [0.9, 0.6, 0.35, 0],
  },
};
const alloy =
  STEP +
  `
uniform vec3 uDeep,uLight,uBright,uGrime,uRust;uniform vec4 uCast,uShine,uAge,uSize;vec3 across_=vec3(1.,0.,0.);float brush_=0.;
void body(){
  ease_edges();vec4 c=lumps_(vec2(.9,.8)*uSize.x,vec2(0.));vec3 soft=slope;
  vec4 s=lumps_(vec2(1.,.92)*uSize.y,vec2(.3,.1));vec3 sand=slope;
  vec4 w=two(tWear,vec2(1.,.93)*uSize.z,vec2(.13,.4)+(s.ba-.5)*.01,NONE),l=vec4(.5,.5,0.,.5);vec3 lines=vec3(0.);
  vec4 f=two(tFoam,vec2(1.,.94)*uShine.w,vec2(.37,.11),FOAM);vec3 cast_=slope;
  if(uCast.y>0.){l=two(tWood,vec2(.31,uSize.w),vec2(0.,(c.a-.5)*.004),WOOD);lines=slope;}
  float line=l.r-.5,crest=smoothstep(.15,1.,worn_()+(s.b-.5)*.5*vEdge),fine=1.-smoothstep(.002,.008,px),grit=(w.b-.5)*.7+(s.b-.5)*.5+(f.a-.5)*.7;
  // Patina first; hands and chains then polished it away, along edges and on what stands out.
  float foot=1.-smoothstep(.0,.30,p.y-uSeed*.9+(c.b-.5)*.3),held=smoothstep(uAge.x-uAge.w,uAge.x+uAge.w,c.b+(s.b-.5)*uCast.z+(w.b-.5)*.12+line*uCast.y*.25+crest*.42-foot*.08-hollow*.4);
  col=mix(uDeep,uLight,held*.85+.15*sat(.5+grit*1.5));float gold=smoothstep(.42,1.0,crest*.8+(w.b-.5)*1.3+(c.a-.5)*1.5+(s.a-.5)*.9)*smoothstep(0.,.3,crest);col=mix(col,uBright,max(gold*.85,held*smoothstep(.50,.70,c.a+(w.b-.5)*.2)*.45));
  col*=1.+line*uCast.y*.12+grit*uCast.x;
  rough=mix(uShine.x,uShine.y,max(held,gold))+(line*.40+(l.b-.5)*.20)*uCast.y+grit*.25*uCast.x+(c.a-.5)*.15;metal=mix(uShine.z,1.,max(held,gold));
  float hand=w.g*smoothstep(.42,.56,c.a);rough+=hand*uAge.z;col*=1.-hand*.10;
  // Reddish spots where the metal sickened; brown dirt low down.
  float red=smoothstep(.70,.84,s.a+(c.a-.5)*.7+(w.b-.5)*.35)*(1.-gold);col=mix(col,uRust*(.8+grit),red*uAge.y);rough+=red*uAge.y*.2;metal*=1.-red*uAge.y*.6;
  float dirt=sat(hollow+foot*smoothstep(.45,.62,s.a*.6+c.a*.4+(w.b-.5)*.3)*.7)*(1.-crest*.8)*(1.-uCast.y*.9);col=mix(col,uGrime*(.8+grit),dirt*.8);rough=mix(rough,.8,dirt*.8);metal*=1.-dirt*.6;
  // Nicks: a dark dent with a bright lip.
  float cut=w.r*near*(.4+.6*smoothstep(.4,.6,c.a));col=mix(col,uBright,cut*.45);
  float few=smoothstep(.44,.58,c.a-uCast.y*.24),nick=f.b*few*fine;col*=1.-nick*.45;rough+=nick*.15+cut*.08;
  // Sheet metal is never flat: long, shallow waves bend what it mirrors.
  bump=sand*uCast.w*(1.-.5*held)*(.4+.6*fine)+soft*(.004+uCast.y*.030)+lines*.000010*fine*(1.-W_.y*2.)+cast_*uCast.w*max(few,.55-uCast.y)*(1.-.6*smoothstep(.003,.010,px));across_=normalize(CA-n*dot(CA,n)+1e-5);brush_=.62*(W_.y>0.?mix(1.-2.*W_.y,1.,pow(dot(normalize(CA),normalize(CB)),2.)):1.)*(1.-dirt*.6)*(1.-hand*.3);open=mix(.72,1.,max(held,crest))*(1.-hollow*.4);
}`;
// deep: patina · light: rubbed metal · bright: edges and what is touched most · cast: sand in the color, brush lines, raggedness of the patina, relief of the sand
// shine: roughness of patina, of rubbed metal, how metallic the patina is, how fine the casting pores · age: how much patina, red spots, fingerprints, how soft its borders are · size: clouds, sand, wear, lines
const ALLOYS = {
  bronze: {
    deep: '#643f2a',
    light: '#d89a5e',
    bright: '#ffd392',
    grime: '#2e1f15',
    rust: '#6e3a22',
    cast: [0.14, 0, 0.12, 0.0062],
    shine: [0.6, 0.25, 0.75, 3.7],
    age: [0.47, 0.6, 0.06, 0.2],
    size: [0.9, 5.1, 1.7, 1],
  },
  clip: {
    deep: '#99683a',
    light: '#fbc27c',
    bright: '#ffe2b0',
    grime: '#3a2814',
    rust: '#7a4522',
    cast: [0.05, 0.5, 0.06, 0.0003],
    shine: [0.46, 0.21, 1, 2.1],
    age: [0.3, 0.15, 0.16, 0.2],
    size: [0.9, 4.3, 2.3, 7],
  },
};
// Brush lines smear a highlight across themselves. three.js knows how, once it is told which way they run on this pixel.
function brushed(m) {
  const first = m.onBeforeCompile;
  m.defines.USE_UV = '';
  m.onBeforeCompile = (s) => {
    first(s);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_physical_fragment>',
      '#include <lights_physical_fragment>\n{float k=clamp(brush_,0.,1.);material.anisotropy=k;material.anisotropyT=normalize(vTurn*across_);material.anisotropyB=normalize(vTurn*cross(n,across_));material.alphaT=mix(pow2(material.roughness),1.,k*k);}',
    );
  };
  return m;
}
const hide =
  STEP +
  `
uniform vec3 uDeep,uLight,uPale,uRub;uniform vec4 uGrain,uAge;
// Pebbles: each point belongs softly to the nearest seeds, which gives round tops, soft valleys and an exact slope without a single hard line.
vec4 pebble(vec2 u,out float tone){vec2 i=floor(u),f=u-i,g=vec2(0.);float a=0.,top=0.,t=0.;for(int k=0;k<9;k++){vec2 o=vec2(k%3-1,k/3-1);vec3 r=fract(vec3((i+o).xyx)*vec3(.1031,.1030,.0973));r+=dot(r,r.yzx+33.33);r=fract((r.xxy+r.yzz)*r.zyx);
  vec2 q=f-o-.5-(r.xy-.5)*.8;float w=exp(-7.*dot(q,q)+r.z*.8);a+=w;top=max(top,w);g+=w*q;t+=w*r.z;}tone=t/a;return vec4(-2.*g/a,top/a,log(a)/7.);}
void body(){
  ease_edges();vec4 c=lumps_(vec2(1.7,1.5),vec2(0.));vec4 s=flow_(vec2(1.5,3.3),vec2(.3,.1),vec3(0.));vec3 mid=slope;
  vec4 w=two(tWear,vec2(3.1,2.9),vec2(.13,.4),NONE);
  float fine=1.-smoothstep(.0022,.0056,px),crest=smoothstep(.25,1.,worn_()),tone=.5;
  // Hands and backs have polished the pebbles flat along the edges and in a few places on the faces.
  float worn=sat(crest*.8+smoothstep(.54,.76,c.a+(w.b-.5)*.2)*.6);
  vec4 b=vec4(0.,0.,.8,0.);vec3 dome=vec3(0.);
  if(fine>0.){vec2 way=(s.ba-.5)*uGrain.z,k=vec2(.86,1.)*uGrain.x;b=pebble(aA*k+way,tone);dome=(b.x*LA*k.x+b.y*CA*k.y);if(W_.y>.02){float t;vec4 o=pebble(aB*k+way+7.,t);dome=dome*W_.x+(o.x*LB*k.x+o.y*CB*k.y)*W_.y;b=mix(o,b,W_.x);tone=mix(t,tone,W_.x);}}
  float valley=(1.-smoothstep(.34,.78,b.z))*fine;
  col=mix(uDeep,uLight,sat(.62+(c.b-.5)*.8+(s.a-.5)*.3+(tone-.5)*.12*fine));
  // Folds where the hide gives: broad, round, without a line, in one or two places.
  float v=(s.b-.5)/uAge.w,here=smoothstep(.50,.62,c.a+(c.b-.5)*.3),fold=exp(-v*v)*here;
  float gray=smoothstep(.48,.74,c.a*.45+c.b*.55+(w.b-.5)*.20+crest*.16);col=mix(col,uRub,gray*uAge.x);
  col=mix(col,uPale,worn*.40*(1.-gray*.6));col*=1.-valley*uAge.y*(1.-worn*.6)-fold*.05;
  float scuff=(w.r*.6+w.a*.3)*near*smoothstep(.42,.6,c.a);col=mix(col,uPale,scuff*uAge.z);col=mix(col,uDeep*.45,hollow*.6);
  rough=uGrain.w+valley*.14+gray*.12-worn*.09+(c.b-.5)*.30+w.g*.07+scuff*.12;
  bump=dome*uGrain.y*(1.-worn*.45)*fine/uGrain.x+mid*(.004+2.*v/uAge.w*fold*.0032);open=(1.-valley*.12)*(1.-hollow*.45);
}`;
// grain: pebbles per metre, their height (of their width), how crooked, roughness · age: gray rubbing, shade between pebbles, scuffs, how broad the folds are
const HIDES = {
  leather: {
    deep: '#bcae9c',
    light: '#e2d8ca',
    pale: '#f3ece1',
    rub: '#a2968a',
    grain: [330, 0.17, 7, 0.42],
    age: [0.55, 0.16, 0.5, 0.09],
  },
};
const values = (l) =>
  Object.fromEntries(
    Object.entries(l).map(([k, v]) => ['u' + k[0].toUpperCase() + k.slice(1), Array.isArray(v) ? num(...v) : rgb(v)]),
  );
const kinds = (table, params, how) =>
  Object.fromEntries(
    Object.entries(table).map(([name, l]) => [
      name,
      (s) => make(name, { clearcoat: 0, ...params }, { ...how, uniforms: values(l) }, s),
    ]),
  );
export const STONE = {
  ...kinds(BLOCKS, {}, { family: 'block', body: block, uses: ['mix', 'wear', 'foam'] }),
  ...kinds(CLIFFS, {}, { family: 'cliff', body: rock, lay: [2, 0, 0], uses: ['mix', 'wear'] }),
  ...kinds(
    { bronze: ALLOYS.bronze },
    { metalness: 1 },
    { family: 'alloy', body: alloy, uses: ['mix', 'wear', 'wood', 'foam'] },
  ),
  clip: (s) =>
    brushed(
      make(
        'clip',
        { metalness: 1, clearcoat: 0, anisotropy: 0.7 },
        { family: 'alloy-brushed', body: alloy, uses: ['mix', 'wear', 'wood', 'foam'], uniforms: values(ALLOYS.clip) },
        s,
      ),
    ),
  ...kinds(HIDES, {}, { family: 'hide', body: hide, uses: ['mix', 'flow', 'wear'] }),
};
