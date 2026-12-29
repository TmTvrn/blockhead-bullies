// What the race runs on and with: the clear track, its rails, tires, headlights, the pink fin, the wet chute, far buttes. Owner: the material artist.
// To recolor a thing change its line in the tables, nothing else. Look-ups: resin 2 flow, 1 mix, 1 wear; enamel 1 flow, 2 mix, 1 wear;
// rubber 1 flow, 1 mix, 1 wood, 1 wear; lamp 1 flow, 1 mix, 1 wear; chute 1 mix, 1 flow, 1 wood, 1 wear; haze 1 mix. Six programs.
import * as T from 'three';
import { make, num, rgb } from './base.js';
const TOOLS = `
uniform float uSeed;uniform vec4 uHalf;uniform vec3 uMid;
// How far, in metres, a pixel lies beyond the line where a soft lump v passes the height t. g is its slope, so outlines stay smooth and lines keep their width.
float past(float v,float t,vec3 g){return (v-t)/max(length(g),.12);}
float fill(float d){return smoothstep(-.75,.75,d/px);}
// A line w metres wide; thinner than a pixel it grows faint instead of breaking up.
float hair(float d,float w){float a=max(w,px*.8);return exp(-d*d/(a*a))*min(1.,w/a);}
`;
// ---- clear plastic and resin. Opaque to the renderer. The ray is bent at the skin and followed to the far side: through the real block if the part
// is one, else through a sheet \`depth\` thick. How long it runs makes the color deep, where it comes out near an edge it finds light.
const resin =
  TOOLS +
  `
uniform vec3 uDeep,uLow,uMain,uLight,uHot,uDust;uniform vec4 uBody,uDepth,uLive,uTile,uUse;float thin_=0.;
vec2 along_(vec3 v){return vec2(dot(v,LA),dot(v,CA));}
// Air caught while the resin set: a dark ring, a bright one, a spark. Round to the eye.
vec2 bubble(vec3 into,float size,float s,float few){vec2 q=(aA+along_(into))/size,i=floor(q);vec3 r=fract(sin(vec3(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(419.2,371.9)))+s)*43758.5453);
  float R=.035+.12*r.z*r.z*r.z,a=px/size/R;if(r.x+r.y>few||a>.9)return vec2(0.);vec2 d=(q-i-.5-(r.xy-.5)*.5)/R;float g=length(d),ring=smoothstep(.55,.92,g)*(1.-smoothstep(1.-a,1.+a,g));
  return vec2(ring*smoothstep(-.8,.9,d.y-d.x*.5)*.8+1.4*(1.-smoothstep(.12,.25+a,length(d-vec2(-.35,.4)))),ring*smoothstep(.6,-.8,d.y-d.x*.5))*(1.-smoothstep(.4,.9,a));}
void body(){
  vec4 c=lumps_(uTile.xy,vec2(.11,.23));vec3 wave=slope*uLive.w;wave=(wave-n*dot(wave,n))*smoothstep(.02,.30,ndv);
  vec3 r=refract(-e,normalize(n-wave*.35),.67);r=mix(r,sign(r)*1e-3+r,step(abs(r),vec3(1e-3)));
  float L=uDepth.x/max(-dot(r,n),.42),edge_=1.,far_=1.,side_=0.,heart=0.;vec3 q=p-uSeed*vec3(1.7,.9,2.3)-uMid,h=uHalf.xyz;
  #ifdef WAY
  bool block=uHalf.w>.5&&vWay.z<.5;
  #else
  bool block=uHalf.w>.5;
  #endif
  if(block){vec3 t=(h*sign(r)-q)/r;L=max(min(t.x,min(t.y,t.z)),0.);vec3 X=q+r*L,m=h-abs(X),k=h-abs(q);
    far_=max(min(m.x,m.y),min(max(m.x,m.y),m.z));edge_=max(min(k.x,k.y),min(max(k.x,k.y),k.z));
    // Light falls in from above; the wall the ray ends at is brighter or darker accordingly.
    side_=t.y<=L+1e-5?(r.y>0.?.5:-.28):.12*sign(r.x)*step(t.x,L+1e-5)-.05+.25*X.y/h.y;}
  // A soft glow in the middle of the part: how near the ray passes to it.
  if(uUse.w>0.){vec3 u=q/h,v=r/h;u-=v*min(dot(u,v)/dot(v,v),0.);heart=exp(-dot(u,u)*4.);}
  vec3 S=r*L;S-=n*dot(S,n);
  vec4 a=flow_(uTile.xy*vec2(1.4,2.3),(c.ba-.5)*vec2(.2,.05),S*.22),b=flow_(uTile.xy*vec2(.8,1.),(a.ba-.5)*.12,S*.85);
  vec4 w=vec4(0.,0.,.5,0.);
  #ifndef LOW
  if(near>0.||rim>.05)w=two(tWear,uTile.zw,vec2(.13,.4),NONE);w.ra*=near;
  #endif
  float crest=smoothstep(.10,.9,rim),used=smoothstep(.38,.62,c.a),up=max(n.y,0.),lie=1.-smoothstep(.02,.09,px);
  // ---- the light inside
  float deep=1.-exp(-L*uDepth.y),turn=pow(max(1.-ndv,0.),3.),strand=thread(a.a,.035)*smoothstep(.45,.62,b.a)+thread(b.b+(a.b-.5)*.25,.022)*smoothstep(.46,.60,a.b);
  float shine=exp(-edge_/uDepth.w),back=exp(-far_/(uDepth.w*.8))*.65+exp(-far_/max(uDepth.w*.16,px*1.3))*.6*min(1.,uDepth.w*.16/px+.25);
  thin_=sat(crest*.9+shine*.55+turn*.5);
  float light=uBody.x-(block?0.:.18)+((a.b-.5)*uBody.y+(b.b-.5)*uBody.z)*(.4+.6*lie)+strand*uBody.w*lie-deep*.30+side_*uDepth.z*.45+back*uDepth.z*(1.-deep*.55)+(shine*.45+crest*.5)*uDepth.z+turn*.22+heart*.80;
  light=light>.8?.8+.45*(1.-exp(-(light-.8)*1.8)):light;
  vec3 k=mix(uDeep,uLow,smoothstep(-.10,.22,light));k=mix(k,uMain,smoothstep(.16,.48,light));k=mix(k,uLight,smoothstep(.46,.86,light));k=mix(k,uHot,smoothstep(.84,1.22,light));
  if(uUse.w>0.&&near>0.&&W_.x>.85){vec2 o=(bubble(S*.10,.050,3.,uUse.w)+bubble(S*.3,.031,8.,uUse.w*.9)*.6)*near;k*=1.-o.y*.4;k+=uHot*o.x*.7;}
  // ---- the skin: hair-thin scratches where things passed, their dust, dull gray traces of rubber
  float cut=w.r*(.45+.55*used),streak=smoothstep(.45,.85,w.b*.45+c.b*.55),worn=crest*smoothstep(.42,.80,w.b+(c.b-.5)*.5)*.8;
  float skid=smoothstep(.54,.74,c.b+(w.b-.5)*.12)*smoothstep(.46,.66,b.a)*uUse.z*up,dust=sat(smoothstep(.42,.90,c.a*.8+w.b*.2)*up*.55+hollow*.8+w.g*used*.25)*uUse.y;
  k=mix(k,uHot*.9,cut*uUse.x);k=mix(k,k*.35+vec3(.05),skid*.6);k=mix(k,uDust,dust*.35);k=mix(k,uHot*.8,worn*.22);
  col=k*uLive.x;glow=k*uLive.y*(1.-skid*.4)*(1.-hollow*.4);
  rough=.38;coat=1.-skid*.55-dust*.45-worn*.3;coatRough=uLive.z+streak*uLive.z*1.6+cut*.08+skid*.28+dust*.3+w.g*.10*used+worn*.25;
  skin=wave;bump=wave;open=1.-hollow*.4;
}`;
// The sun behind it shines through where there is little of it.
const THROUGH = `
  #if NUM_DIR_LIGHTS > 0
  {float back=pow(max(dot(geometryViewDir,-directionalLights[0].direction),0.),2.)+.4*max(-dot(geometryNormal,directionalLights[0].direction),0.);reflectedLight.directDiffuse+=directionalLights[0].color*uLight*(back*(.12+thin_)*.35);}
  #endif`;
// deep .. hot: from the dark depth to where light gathers · body: how bright inside, shallow streaks, deep ones, threads of light
// depth: thickness if it is no block, how fast it gets dark (per metre), glow of the edges, how wide it is (metres) · live: share of the room's light, own light, gloss, waves in the skin
// tile: tiles per metre of the streaks (along, across), of the scratches · use: scratches, dust, traces of rubber, bubbles (0 none .. 1)
const RESIN = {
  track: {
    deep: '#03464c',
    low: '#077374',
    main: '#1fa79c',
    light: '#4fe0d2',
    hot: '#d2fff6',
    dust: '#b9ab98',
    body: [0.51, 0.55, 0.75, 0.24],
    depth: [0.22, 1.3, 0.6, 0.035],
    live: [0.32, 0.66, 0.05, 0.01],
    tile: [0.085, 1.25, 0.3, 4.7],
    use: [0.8, 0.4, 0.55, 0],
    lay: [2, 0, 0],
  },
  fin: {
    deep: '#94005a',
    low: '#cc0474',
    main: '#f01a93',
    light: '#ff62b4',
    hot: '#ffe0f0',
    dust: '#c9a9a0',
    body: [0.34, 0.6, 1.0, 0.3],
    depth: [0.12, 2.4, 0.5, 0.018],
    live: [0.27, 0.8, 0.05, 0.005],
    tile: [0.6, 1.7, 1.9, 2.3],
    use: [0.35, 0.25, 0, 0.62],
    lay: [1, 0, 1],
  },
};
// ---- rolled rail: enamel over a brown ground, old and handled.
const enamel =
  TOOLS +
  `
uniform vec3 uDeep,uLight,uStain,uUnder,uGray;uniform vec4 uGrain,uGloss,uAge,uTile;
void body(){
  vec4 c=flow_(uTile.xx*vec2(1.7,.6),vec2(.1,.3),vec3(0.));vec3 soft=slope;vec4 g=lumps_(uTile.xy*vec2(.5,1.),vec2(.3,.1));
  vec4 k=lumps_(uTile.zz*vec2(1.,.8),vec2(.2,.6));vec3 split=slope;vec4 w=two(tWear,uTile.ww*vec2(.55,1.1),vec2(.13,.4),NONE);
  float used=smoothstep(.42,.60,c.a),crest=smoothstep(.25,1.,rim);
  float cloud=(c.b-.5)*uGrain.x+(g.b-.5)*uGrain.y+(g.a-.5)*uGrain.y*.6;col=mix(uDeep,uLight,sat(.58+cloud));
  // Cracks run across the rail, thin as hair, in a few places only.
  float some=smoothstep(.46,.56,g.a*.5+k.a*.5),x=(aA.x+(c.b-.5)*.07+(k.b-.5)*.014)/.055,i=floor(x),d=(fract(x)-.2-.6*fract(sin(i*37.7)*913.3))*.055,crack=hair(d,.0007)*some*near*smoothstep(.44,.60,c.b+.35*(fract(sin(i*71.3)*517.1)-.5))*smoothstep(.6,.9,W_.x);
  // Chips: in the open the size of pin heads, on edges larger. in_ is how far inside one lies, in metres.
  float torn=k.b+(w.b-.5)*.10+crest*.15*(.2+used)+used*.05+(g.b-.5)*.10-uGloss.w,in_=torn/max(length(split),.5),chip=fill(in_),pin=smoothstep(.42,.42+max(.3,fwidth(w.a)),w.a)*smoothstep(.50,.60,c.a*.6+k.a*.4)*near;
  float gone=max(chip,pin),halo=smoothstep(-.012,0.,in_)*(1.-chip);
  float stain=sat(smoothstep(.60,.78,k.a*.5+g.a*.5)*.8+smoothstep(.02,.35,w.a)*.5*used+halo*.6+exp(-abs(d)*260.)*some*.35+hollow*.7);col=mix(col,uStain,stain*uAge.x);
  float scuff=smoothstep(.50,.78,g.b*.6+w.b*.4)*used,hand=w.g*used;col=mix(col,uGray,scuff*uAge.y+w.r*.22*used);
  col=mix(col,uLight*1.06,crest*.25);col=mix(col,uUnder*2.6,crest*smoothstep(.56,.72,w.b+(c.a-.5)*.7)*.4);
  col=mix(col,uUnder*(.7+.7*w.b),max(gone,crack*.75));
  rough=uGloss.x+(c.a-.5)*.14+scuff*.2+gone*.4;coat=uGloss.y*(1.-gone)*(1.-scuff*.5)*(1.-crack*.6);coatRough=uGloss.z+(g.b-.5)*.10+scuff*.22+hand*.14+stain*.10+w.r*.15;
  // The enamel is thick: its lip is round and catches light.
  vec3 out_=split/max(length(split),.5);float lip=exp(-pow((in_+.0006)/max(.0011,px),2.));
  bump=soft*uGrain.z-out_*lip*.55*near-LA*sign(d)*crack*.25;skin=bump;open=1.-hollow*.4;
}`;
// grain: clouds, grain along, waves · gloss: roughness, lacquer, its roughness, how rare chips are (higher is rarer) · age: stains, gray scuffs · tile: clouds, grain across, chips and cracks, wear (per metre)
const ENAMEL = {
  rail: {
    deep: '#d0bb95',
    light: '#f0e4cd',
    stain: '#b58a52',
    under: '#4a2c16',
    gray: '#a59c8e',
    grain: [0.6, 0.75, 0.005, 0],
    gloss: [0.36, 0.9, 0.1, 0.87],
    age: [0.45, 0.45, 0, 0],
    tile: [1.0, 3.6, 3.1, 2.1],
  },
};
// ---- rubber, black or white. Lines run the way the tire rolls.
const rubber =
  TOOLS +
  `
uniform vec3 uDeep,uLight,uRub,uDust;uniform vec4 uLine,uUse,uTile;
void body(){
  vec4 c=flow_(uTile.xx,vec2(.2,.1),vec3(0.));vec3 soft=slope;vec4 k=lumps_(uTile.yy*vec2(.8,1.),vec2(.3));
  vec4 l=two(tWood,uTile.zw,vec2(0.),WOOD);vec3 line=slope;vec4 w=two(tWear,vec2(1.3,2.7),vec2(.13,.4),NONE);w.ra*=near;
  float crest=smoothstep(.2,1.,rim),used=smoothstep(.40,.62,c.a),fine=1.-smoothstep(.003,.012,px),rib=(l.r-.5)*fine+(l.b-.5)*.55,low=1.-smoothstep(.0,.16,p.y-uSeed*.9+(c.b-.5)*.12);
  col=mix(uDeep,uLight,sat(.42+rib*uLine.x+(c.b-.5)*uLine.y+(k.b-.5)*uLine.y*.5));
  // Rubbed smooth where it bears; dull and dusty between.
  float smear=smoothstep(.42,.74,k.a*.6+c.a*.4),scuff=w.r*(.4+.6*used)+smoothstep(.56,.68,l.b*.5+k.b*.5)*used*.6;col=mix(col,uRub,sat(scuff*uUse.x+smear*uUse.w));
  float d=past(c.b,.5+(k.b-.5)*.05,soft),crack=hair(d,.0007)*smoothstep(.50,.58,k.a)*near*uLine.w,nick=smoothstep(.35,.75,w.a)*used*(1.-uLine.w*.85);
  col*=1.-crack*.6-nick*.45;
  float dust=sat(smoothstep(.62,.25,l.r+(c.a-.5)*.8)*uLine.x*.27*fine+low*uTile.x*.30*(.4+w.b)+hollow*.7+max(n.y,0.)*smoothstep(.42,.8,c.b*.6+w.b*.4)*.45+w.g*.16)*(1.-crest*.5);col=mix(col,uDust*(.8+.4*w.b),dust*uUse.z);
  rough=uUse.y-used*.20+rib*.16+dust*.2-crest*.10+scuff*.06;bump=line*uLine.z*fine+soft*.003;
  bump-=soft/max(length(soft),.5)*sign(d)*crack*.3;open=1.-hollow*.5-nick*.2;
}`;
// line: strength of the lines, of the clouds, their relief, cracks · use: scuffs, roughness, dust, smudges · tile: clouds, smudges and cracks, lines along and across (per metre)
const RUBBER = {
  rubber: {
    deep: '#232122',
    light: '#4e4a49',
    rub: '#67605c',
    dust: '#9f968b',
    line: [0.42, 0.1, 0.00045, 0],
    use: [0.45, 0.6, 0.36, 0.12],
    tile: [1.3, 2.6, 0.12, 2.9],
  },
  whitewall: {
    deep: '#c4b8a5',
    light: '#e6ddcf',
    rub: '#77706a',
    dust: '#8a6b4c',
    line: [0.03, 0.5, 0.00004, 1],
    use: [0.8, 0.6, 0.6, 0.27],
    tile: [1.9, 2.9, 0.3, 1.3],
  },
};
// ---- a lit lamp. Its middle and size come from the part itself (see \`sized\`). Behind thick pressed glass a bulb and a mirror.
const lamp =
  TOOLS +
  `
uniform vec3 uDeep,uAmber,uLight,uCore,uDust;uniform vec4 uBeam,uRib;
void body(){
  vec3 q=p-uSeed*vec3(1.7,.9,2.3)-uMid,a=abs(n),h=uHalf.xyz;
  // The lens looks along its shortest side; a block has a lamp in every face.
  int s=uHalf.w>.5?A_:(h.x<h.y&&h.x<h.z?0:h.y<h.z?1:2),i=s==0?2:0,j=s==1?2:1;vec2 u=vec2(q[i],q[j]),R=vec2(h[i],h[j]);vec3 I=vec3(0.),J=vec3(0.);I[i]=1.;J[j]=1.;
  vec4 c=flow_(vec2(2.3,3.1),vec2(0.),vec3(0.));vec3 soft=slope;vec4 m=lumps_(vec2(2.9,2.3),vec2(.2));vec4 w=two(tWear,vec2(2.7),vec2(.13,.4),NONE);
  // Ribs: round rods side by side. Each bends the ray, so the bulb behind shows once in every rod.
  float x=u.x/uRib.x,t=fract(x)*2.-1.,id=floor(x),fine=1.-smoothstep(.25,.6,px/uRib.x),dice=fract(sin(id*91.7)*437.5);
  vec3 into=refract(-e,n,.66);vec2 slide=vec2(dot(into,I),dot(into,J))/max(-dot(into,n),.4)*uRib.w;
  vec2 v=u+slide*vec2(1.,1.);v.x+=sin(t*3.1416)*uRib.y*fine;v+=(c.ba-.5)*.012;vec2 z=v/R;float d=length(z),face=length(u/R);
  float hot=exp(-d*d*uBeam.x),halo=exp(-d*d*uBeam.y),ring=hair((face-.86)*R.x,.0022)*.5+hair((d-.62)*R.x,.004)*.35;
  float groove=smoothstep(.55,1.,abs(t))*fine,shaft=.86+.20*dice*fine+(c.b-.5)*.5;
  float light=halo*uBeam.z*shaft+hot*(.86+.36*dice*fine+(c.a-.5)*.5)+ring*.35-groove*.03*(1.-hot)-smoothstep(.84,.98,face)*.10;
  vec3 k=mix(uDeep,uAmber,smoothstep(.02,.32,light));k=mix(k,uLight,smoothstep(.28,.72,light));k=mix(k,uCore,smoothstep(.70,1.15,light));
  float used=smoothstep(.42,.62,m.a),dust=sat(smoothstep(.5,.9,m.b*.6+w.b*.4)*.4+w.g*used*.5+smoothstep(.9,1.25,face)*.35*smoothstep(.35,.65,w.b)+w.a*.6*near+hollow);
  glow=k*uBeam.w*(.30+.95*smoothstep(.1,1.,light))*(1.-dust*.16);col=mix(k*.35,uDust,dust*.35);
  rough=.25;coat=1.-dust*.3;coatRough=.045+dust*.22+w.r*.2*near;skin=I*sin(t*3.1416)*uRib.z*fine*(1.-smoothstep(.5,1.,vEdge))+soft*.0012;bump=skin;open=1.-hollow*.3;
}`;
// beam: how small the white middle and the yellow round it are (higher is smaller), brightness of the yellow, of all · rib: width in metres, how much a rib bends, its relief, how deep behind the glass the bulb lies
const LAMP = {
  glass: {
    deep: '#d9730c',
    amber: '#f7a228',
    light: '#ffd76e',
    core: '#fff6d8',
    dust: '#c49a68',
    beam: [4.5, 0.42, 0.78, 1.05],
    rib: [0.0075, 0.005, 0.05, 0.016],
  },
};
// ---- the chute: steel polished by balls, with a running film of water. Lines run downhill; highlights spread across them.
const chute =
  TOOLS +
  `
uniform vec3 uDeep,uLight,uBare,uGrime;uniform vec4 uLine,uFilm,uTile;vec3 axis_=vec3(0.),across_=vec3(1.,0.,0.);float brush_=0.;
void body(){
  vec4 c=lumps_(uTile.xy,vec2(.2,.1));vec4 l=two(tWood,vec2(.10,uTile.z),vec2(0.,(c.b-.5)*.01),WOOD);vec3 line=slope;
  vec4 f=flow_(uTile.xy*vec2(2.2,1.5),vec2(uTime*uFilm.w,0.)+(c.ba-.5)*.1,vec3(0.));vec3 wave=slope;vec4 w=two(tWear,vec2(.55,uTile.w),vec2(.13,.4),NONE);w.ra*=near;
  across_=normalize(CA-n*dot(CA,n)+1e-5);axis_=cross(n,across_);
  float fine=1.-smoothstep(.004,.02,px),rib=(l.r-.5)*fine,band=(l.b-.5)+(c.b-.5)*.5,crest=smoothstep(.2,.9,rim),run=smoothstep(.35,.65,f.a);
  float side=0.;vec3 q=abs(p-uSeed*vec3(1.7,.9,2.3)-uMid),k_=uHalf.xyz-q;if(uHalf.w>.5)side=1.-smoothstep(.0,.09,max(min(k_.x,k_.y),min(max(k_.x,k_.y),k_.z))+(c.a-.5)*.05+(w.b-.5)*.05);
  col=mix(uDeep,uLight,sat(.55+rib*uLine.x+band*uLine.y));col=mix(col,uBare,run*.12);
  float muck=sat(side*.65*(.5+w.b)+hollow*.9+smoothstep(.55,.95,f.a*.7+w.b*.3)*.22);col=mix(col,uGrime,muck*.6);col=mix(col,uBare,sat(crest*.30*(1.-muck)+w.r*.6));
  metal=.90-muck*.3;rough=uLine.w+rib*.10+band*.10-run*.07+muck*.28+w.r*.1;brush_=.80*(1.-muck*.4)*(1.-crest*.5);bump=line*uLine.z*fine;
  // The film: thicker in some runs, broken near the edges. Its waves are what one sees of it.
  float wet=smoothstep(.22,.62,f.b*.6+c.a*.4)*(1.-side*.7);coat=wet*uFilm.x;coatRough=uFilm.y+(1.-wet)*.2;skin=wave*uFilm.z+bump*.3;bump+=wave*uFilm.z*.5*wet;rough=mix(rough,rough*.8,wet);open=1.-hollow*.5;
}`;
// line: contrast of fine lines, of bands, relief, roughness · film: how strong the water mirrors, its roughness, waves, metres a second it runs · tile: clouds along, across, lines across, scratches across (per metre)
const CHUTE = {
  chute: {
    deep: '#8d9dac',
    light: '#dde8f1',
    bare: '#f2f8ff',
    grime: '#2f2b2b',
    line: [0.18, 0.16, 0.00002, 0.17],
    film: [0.8, 0.11, 0.032, 0.05],
    tile: [0.3, 1.3, 3.3, 4.3],
  },
};
const haze = `
uniform vec3 uDeep,uLight;
void body(){vec4 c=lumps_(vec2(.05,.07),vec2(0.));col=mix(uDeep,uLight,sat(.45+(c.b-.5)*.7+n.y*.35+vEdge*.12));rough=.85;bump=slope*.02;}`;
const HAZE = { haze: { deep: '#7d6266', light: '#b0907f' } };
// Tells the shader how large the part is and whether it is a plain block, so that nobody has to write sizes down. Read once from each geometry.
const sizes = new WeakMap();
function size(g) {
  let s = sizes.get(g);
  if (s) return s;
  g.boundingBox ?? g.computeBoundingBox();
  const mid = g.boundingBox.getCenter(new T.Vector3()),
    h = g.boundingBox.getSize(new T.Vector3()).multiplyScalar(0.5),
    P = g.attributes.position;
  let on = 0;
  for (let i = 0; i < P.count; i++)
    if (
      Math.max(
        Math.abs(P.getX(i) - mid.x) / h.x,
        Math.abs(P.getY(i) - mid.y) / h.y,
        Math.abs(P.getZ(i) - mid.z) / h.z,
      ) > 0.9
    )
      on++;
  sizes.set(g, (s = { mid, half: new T.Vector4(h.x, h.y, h.z, !g.attributes.way && on > P.count * 0.97 ? 1 : 0) }));
  return s;
}
function sized(m) {
  const first = m.onBeforeRender,
    { uHalf, uMid } = m.userData.look;
  let last = null;
  m.onBeforeRender = (r, s, c, g, o, ...rest) => {
    first(r, s, c, g, o, ...rest);
    const z = size(g);
    if (z !== last) {
      last = z;
      uHalf.value.copy(z.half);
      uMid.value.copy(z.mid);
      m.uniformsNeedUpdate = true;
    }
  };
  return m;
}
// Lines smear a highlight across themselves. three.js knows how, once it is told which way they run on this pixel.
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
const set = (table, params, how, finish = (m) => m) =>
  Object.entries(table).map(([name, { lay, ...l }]) => [
    name,
    (s) =>
      finish(
        sized(
          make(
            name,
            params,
            {
              ...how,
              ...(lay ? { lay } : {}),
              uniforms: {
                uHalf: { value: new T.Vector4(1, 1, 1, 0) },
                uMid: { value: new T.Vector3() },
                ...Object.fromEntries(
                  Object.entries(l).map(([k, v]) => [
                    'u' + k[0].toUpperCase() + k.slice(1),
                    Array.isArray(v) ? num(...v) : rgb(v),
                  ]),
                ),
              },
            },
            s,
          ),
        ),
      ),
  ]);
export const ROAD = Object.fromEntries([
  ...set(
    RESIN,
    {},
    { family: 'resin', body: resin, after: THROUGH, defines: { WAY: '' }, uses: ['mix', 'flow', 'wear'] },
  ),
  ...set(
    ENAMEL,
    {},
    { family: 'enamel', body: enamel, defines: { WAY: '' }, lay: [2, 0, 0], uses: ['mix', 'flow', 'wear'] },
  ),
  ...set(
    RUBBER,
    { clearcoat: 0 },
    { family: 'rubber', body: rubber, lay: [1, 2, 1], uses: ['mix', 'flow', 'wood', 'wear'] },
  ),
  ...set(LAMP, {}, { family: 'lamp', body: lamp, lay: [1, 2, 1], uses: ['mix', 'flow', 'wear'] }),
  ...set(
    CHUTE,
    { metalness: 1, anisotropy: 0.7 },
    { family: 'chute', body: chute, lay: [1, 2, 1], uses: ['mix', 'flow', 'wood', 'wear'] },
    brushed,
  ),
  ...set(HAZE, { clearcoat: 0 }, { family: 'haze', body: haze, uses: ['mix'] }),
]);
