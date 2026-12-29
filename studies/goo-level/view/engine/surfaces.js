// How the surfaces of this level differ from the goo room's. surfaces(mats) changes the set in place, before anything is built.
// Rule of three values, true for whatever anybody builds, because the shader asks the level itself and not the builder:
//   what one may stand on is light, warm lilac-gray, with a pale worn rim   its sides are middle violet   vats, pipes, legs, walls are dark and bluer
//   lab(m, kind, own)  the same for a fresh material of studies/materials ('floor' or 'violet')
//   gooey(m)         the same for a fresh 'slime' that is seen through glass or as a body
//   matt(m)          the same for a fresh 'foam'
//   ground(L)        draws the map of everything that is stood on and never moves. Called once by view/slime/pools.js, before the first picture.
// The map: from above, 4 numbers per spot (which grounds lie there, up to four over each other); a table says where each is, how thick, how turned, how it is laid.
// What moves (lifts, floats, wheels) has a matrix of its own: its violet is always the middle one, because it is there to be used.
import * as T from 'three';
import { materials } from '../../../materials/index.js';
const CELL = 0.25,
  rgb = (hex) => ({ value: new T.Color(hex) }),
  blank = (w = 1, h = 1, type = T.UnsignedByteType) => {
    const t = new T.DataTexture(
      type === T.FloatType ? new Float32Array(w * h * 4) : new Uint8Array(w * h * 4),
      w,
      h,
      T.RGBAFormat,
      type,
    );
    t.needsUpdate = true;
    return t;
  };
// One table of values for the whole level. Dark and light of each, the bevel's worn color.
const VALUES = {
  uTop0: rgb('#6d5b7f'),
  uTop1: rgb('#9985ae'),
  uRim: rgb('#d3c5da'), // stood on
  uSide0: rgb('#4c2563'),
  uSide1: rgb('#79418f'),
  uSideE: rgb('#c39ad8'), // what carries it
  uBack0: rgb('#221b45'),
  uBack1: rgb('#403775'),
  uBackE: rgb('#6a63a8'), // everything else
};
// Walls of a room that shall be a bright place: lacquer panels one step lighter than his helmet. Use: lab(m, 'violet', PANEL), or the kind panel(ctx).
export const PANEL = { uBack0: rgb('#5a3f94'), uBack1: rgb('#8a68c0'), uBackE: rgb('#cdb6f0') };
export const panel = (ctx) => {
  ctx.mats.panel ??= lab(materials(['violet'], { low: ctx.quality?.fine === 0 }).violet, 'violet', PANEL);
  return 'panel';
};
const MAP = {
  tWalk: { value: blank() },
  tDeck: { value: blank(4, 1, T.FloatType) },
  uWalk: { value: new T.Vector4(0, 0, 1 / CELL, 0) },
};
const HEAD = `
uniform highp sampler2D tWalk,tDeck;uniform vec4 uWalk;uniform vec3 uTop0,uTop1,uRim,uSide0,uSide1,uSideE,uBack0,uBack1,uBackE;flat varying float vOwn;
vec4 dA=vec4(0.),dB=vec4(0.),dC=vec4(0.);float upward=0.;
// Which ground this spot belongs to. dA: x, z, top, thickness. dB: cos, sin, half its width, half its depth (or radius, 0). dC: how it is laid, plates across, plates along, 1 = it goes on at both ends, no rim there
bool deck_(){ivec2 c=ivec2(floor((vPlace.xz-uWalk.xy)*uWalk.z)),s=textureSize(tWalk,0);if(c.x<0||c.y<0||c.x>=s.x||c.y>=s.y)return false;vec4 i=floor(texelFetch(tWalk,c,0)*255.+.5);
  for(int k=0;k<4;k++){int j=int(i[k]);if(j==0)return false;vec4 a=texelFetch(tDeck,ivec2(0,j),0);if(vPlace.y<a.z+.09&&vPlace.y>a.z-a.w){dA=a;dB=texelFetch(tDeck,ivec2(1,j),0);dC=texelFetch(tDeck,ivec2(2,j),0);return true;}}return false;}
void where_(){vec3 v=vTurn*n;upward=dot(v,vec3(viewMatrix[1].x,viewMatrix[1].y,viewMatrix[1].z));}`;
// Lacquer over fine metal. Everything on it has one size in metres, wherever it lies: hair lines, scuffs where boots go, joints with a bevel.
const FLOOR = `
float line_(float d,float w){float a=px*.8;return (1.-smoothstep(w-a,w+a,abs(d)))*min(1.,w/max(a*.7,1e-4)+.15);}
void body(){
  where_();bool on=deck_();float top=smoothstep(.75,.95,upward);
  vec4 c=flow_(vec2(.17,.19),vec2(.3,.1),vec3(0.)),s=flow_(vec2(.62),vec2(0.),vec3(0.));vec3 soft=slope;
  float tone=.5+(c.b-.5)*.42+(s.a-.5)*.22,seam=0.,lip=0.,rimmed=0.,plate_=0.;vec3 cut=vec3(0.);
  if(on&&top>.5&&dC.x>.5){
    vec2 q=vPlace.xz-dA.xy;q=vec2(q.x*dB.x-q.y*dB.y,q.y*dB.x+q.x*dB.y);vec2 id;float toEdge;
    if(dC.x>2.5){float r=length(q),R=dB.z,a=atan(q.x,q.y)/6.2831853+.5,ring_=floor(r/R*dC.y),n_=max(1.,floor(dC.z*(ring_+.35)/dC.y+.5)),w=R/dC.y;float t=a*n_+ring_*.5,dr=(r/w-ring_);dr=min(dr,1.-dr)*w;if(r>R-w*.5)dr=max(dr,(ring_+1.)*w-r);float da=ring_<.5?9.:min(fract(t),1.-fract(t))*6.2831853*r/n_;id=vec2(ring_,floor(t));toEdge=R-r;
      if(mod(dC.x,2.)>.5){float d=min(dr,da);seam=line_(d,.013);lip=line_(d-.030,.010);}}
    else{vec2 t=vec2(dB.z*2./dC.y,dB.w*2./dC.z),u=(q+dB.zw)/t,f=fract(u);id=floor(u);vec2 d=min(f,1.-f)*t,e=dB.zw-abs(q);toEdge=dC.w>.5?e.x:min(e.x,e.y);if(mod(dC.x,2.)>.5){if(e.x<t.x*.5)d.x=9.;if(e.y<t.y*.5)d.y=9.;float m=min(d.x,d.y);seam=line_(m,.013);lip=line_(m-.030,.010);}}
    plate_=fract(sin(dot(id,vec2(12.7,41.3))+dA.x)*4375.5)-.5;
    if(mod(dC.x,2.)>.5){rimmed=1.-smoothstep(.20-px,.20+px,toEdge);seam=max(seam*(1.-rimmed),line_(toEdge-.215,.013));lip*=1.-rimmed;}
  }
  #ifdef LOW
  vec4 w=vec4(0.,0.,.5,0.);
  #else
  // From some 25 metres on the flakes are finer than a pixel: their mean will do.
  vec4 w=vec4(0.,0.,.5,0.);if(px<.06){w=mix(two(tWear,vec2(.77,.69),vec2(.13,.4),NONE),w,smoothstep(.035,.06,px));w.rg*=1.-smoothstep(.010,.030,px);}
  #endif
  // Hair lines all one way, thin as hair: gone long before they could turn into a blur.
  float hair=0.;if(px<.010){vec4 h=two(tWood,vec2(.9,2.6),vec2(0.),NONE);hair=((h.r-.5)+(h.b-.5)*.6)*(1.-smoothstep(.0035,.010,px));}
  float scuff=smoothstep(.50,.70,s.a+(c.a-.5)*.5)*w.g,nick=w.r*(.35+.65*smoothstep(.45,.6,c.b));
  float bevel_=max(smoothstep(.45,.95,rim),0.),worn=bevel_*(.55+.45*smoothstep(.40,.62,w.b+(s.b-.5)*.6));
  col=mix(uTop0,uTop1,sat(tone+plate_*.55));col*=1.+hair*.07;col=mix(col,uRim,sat(rimmed*(.55+.25*w.b)+lip*.38+worn*.85+scuff*.13+nick*.30));col*=1.-seam*.72;
  rough=.34+hair*.10+scuff*.12+nick*.15;coat=1.-worn*.5-seam*.8;coatRough=.055+scuff*.22+nick*.25+hair*.03+seam*.4;
  col*=1.-hollow*.35;coat*=1.-hollow*.6;bump=soft*.0015;skin=soft*.0010;
  // Its sides and its underside are not ground.
  vec3 b=on||vOwn>.5?mix(uSide0,uSide1,tone):mix(uBack0,uBack1,tone);b=mix(b,on||vOwn>.5?uSideE:uBackE,worn*.7);col=mix(b,col,on||vOwn>.5?top:top*.45);
}`;
const VIOLET = `
void lab_(){where_();bool on=deck_();float up_=smoothstep(.80,.96,upward),t=sat((col.g-uDeep.g)/max(uLight.g-uDeep.g,1e-3)),crest=smoothstep(.45,.95,rim);
  bool mine=on||vOwn>.5;vec3 b=mine?mix(uSide0,uSide1,t):mix(uBack0,uBack1,t);b=mix(b,mine?uSideE:uBackE,crest*(mine?.75:.45));
  // The frame round a floor: pale, lighter than the plates it holds, so that the outline of every landing place is one unbroken line.
  if(on){float k=up_*smoothstep(.16,.08,abs(vPlace.y-dA.z));b=mix(b,mix(uTop1,uRim,.40+.35*(t-.5)+crest*.4),k);rough=mix(rough,.36,k);}
  else if(vOwn<.5){coat*=.75;coatRough+=.06;}
  col=mix(b,b*vec3(.45,.9,.08),sat((1.-smoothstep(uUse.w-.42,uUse.w+.04,vPlace.y))*.85));}`;
// Slime behind glass and in ropes: even green, lighter where one looks along it, slow round bubbles in two depths. No streaks.
const GOO = `
uniform vec3 uDeep,uMid,uLight,uHot;uniform vec4 uBody,uLive;
vec2 pearl_(vec2 q,float size,float seed){q/=size;vec2 i=floor(q);vec3 r=fract(sin(vec3(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(419.2,371.9)))+seed)*43758.5453);if(r.x>.42)return vec2(0.);float R=.10+.24*r.z*r.z,a=px/size/R;if(a>.7)return vec2(0.);
  vec2 d=(q-i-.5-(r.xy-.5)*.4)/R;float g=length(d),in_=1.-smoothstep(1.-a,1.+a,g);return vec2(in_*.12+smoothstep(.70,.96,g)*in_*(.35+.45*smoothstep(-.5,.8,dot(d,vec2(-.5,.8))))+(1.-smoothstep(.10,.24+a,length(d-vec2(-.34,.40))))*.9,in_)*(1.-smoothstep(.3,.7,a));}
void body(){
  vec3 into=refract(-e,n,.7);into-=n*dot(into,n);float T_=uTime*.09;vec3 m=abs(n);bool x_=m.x>m.z;vec2 q=m.y>max(m.x,m.z)?p.xz:x_?p.zy:p.xy,slip=m.y>max(m.x,m.z)?into.xz:x_?into.zy:into.xy;float flat_=smoothstep(.55,.95,max(m.y,max(m.x,m.z)))*step(max(m.y,.72),max(m.y,max(m.x,m.z)));
  lod_+=3.;vec4 big=flow_(vec2(.16,.11),vec2(uTime*.004),into*.2);lod_-=2.;vec4 a=flow_(vec2(.55,.30),vec2(uTime*.01,0.),into*.10);vec3 lumps=slope;float side=1.-ndv,up_=smoothstep(.5,.95,n.y);
  vec2 b=pearl_(q+slip*.05-vec2(0.,T_),.62,1.)+pearl_(q+slip*.22-vec2(.3,T_*.6),.40,5.)*.55;b*=flat_;
  float light=.44+(big.b-.5)*.20+(a.b-.5)*.14+side*side*.42+smoothstep(.70,1.,side)*.18+up_*.12+b.x*.36;light=light>.8?.8+.5*(1.-exp(-(light-.8)*1.6)):light;
  vec3 c=mix(mix(uDeep,uMid,smoothstep(-.12,.42,light)),uLight,smoothstep(.38,.86,light));c=mix(c,uHot,smoothstep(.84,1.25,light));
  col=c*.38;glow=c*.72;rough=.15;coat=1.;coatRough=.05;bump=lumps*.03;skin=lumps*.03;
}`;
// Lamps stay lamps, but no soft box may wash a whole floor white: what is mirrored is pressed together towards the top.
const CALM =
  'float shine_=max(clearcoatSpecularIndirect.r,max(clearcoatSpecularIndirect.g,clearcoatSpecularIndirect.b));clearcoatSpecularIndirect/=1.+shine_*SOFT_;reflectedLight.indirectSpecular*=.6;';
const swap = (s, a, b) => {
  if (!s.includes(a)) throw new Error('surfaces: the shader has changed at ' + a.slice(0, 40));
  return s.replace(a, () => b);
};
export function lab(m, kind, own) {
  const first = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    first.call(m, s, r);
    Object.assign(s.uniforms, VALUES, MAP, own);
    s.vertexShader =
      'flat varying float vOwn;\n' +
      swap(
        s.vertexShader,
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvOwn=0.;if(dot(modelMatrix[3].xyz,modelMatrix[3].xyz)>1e-6)vOwn=1.;\n#ifdef USE_INSTANCING\nvOwn=1.;\n#endif',
      );
    let f = s.fragmentShader;
    const a = f.indexOf('#ifdef MIRROR'),
      b = f.indexOf('void main() {');
    if (a < 0 || b < a) throw new Error('surfaces: no body');
    const uses = 'uniform vec3 uDeep,uLight,uEdge,uThrough,uLip;uniform vec4 uGloss,uHaze,uUse;float wipe=0.;\n';
    if (kind === 'floor') f = f.slice(0, a) + uses + HEAD + FLOOR + '\n' + f.slice(b);
    else f = swap(f.slice(0, b) + HEAD + VIOLET + '\n' + f.slice(b), 'place_();body();', 'place_();body();lab_();');
    s.fragmentShader = swap(
      f,
      'reflectedLight.indirectSpecular*=open;',
      'reflectedLight.indirectSpecular*=open;' + CALM.replace('SOFT_', kind === 'floor' ? '1.3' : '1.1'),
    );
  };
  const low = m.defines.LOW === '' ? '-low' : '';
  m.customProgramCacheKey = () => 'lab-' + kind + low;
  return m;
}
// Dry foam is matt. Only what has drunk shines (view/slime/sponges.js), so gloss tells the player something.
export function matt(m) {
  const first = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    first.call(m, s, r);
    s.fragmentShader = swap(
      swap(s.fragmentShader, 'coat=.75*(1.-hole*.8)', 'coat=.12*(1.-hole*.8)'),
      'rough=.55+hole*.2',
      'rough=.86',
    );
  };
  const low = m.defines.LOW === '' ? '-low' : '';
  m.customProgramCacheKey = () => 'lab-foam' + low;
  return m;
}
export function gooey(m) {
  const first = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    first.call(m, s, r);
    const f = s.fragmentShader,
      a = f.indexOf('uniform vec3 uDeep'),
      b = f.indexOf('void main() {');
    if (a < 0 || b < a) throw new Error('surfaces: no slime');
    s.fragmentShader = swap(
      f.slice(0, a) + GOO + '\n' + f.slice(b),
      'clearcoatSpecularIndirect*=vec3(.62,.80,.10);',
      'float sip_=max(clearcoatSpecularIndirect.r,max(clearcoatSpecularIndirect.g,clearcoatSpecularIndirect.b));clearcoatSpecularIndirect*=vec3(.80,1.,.30)/(1.+sip_*3.);',
    );
  };
  const low = m.defines.LOW === '' ? '-low' : '';
  m.customProgramCacheKey = () => 'lab-slime' + low;
  return m;
}
export function surfaces(mats) {
  for (const kind of ['floor', 'violet']) if (mats[kind]) lab(mats[kind], kind);
  if (mats.slime) gooey(mats.slime);
  if (mats.foam) matt(mats.foam);
  // The softened lips: clear lavender, bright where they are thick, never a dark fringe.
  if (mats.lilac) {
    const u = mats.lilac.userData.look;
    u.uDeep.value.set('#6d4f86');
    u.uLight.value.set('#a786bb');
    u.uEdge.value.set('#f6e8ff');
  }
  // Glass: what it mirrors may shine, but no window of it goes white and hides what is behind.
  if (mats.clear) {
    const m = mats.clear,
      first = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      first.call(m, s, r);
      s.fragmentShader = swap(
        s.fragmentShader,
        'reflectedLight.indirectSpecular*=open;',
        'reflectedLight.indirectSpecular*=open;{float k=max(clearcoatSpecularIndirect.r,max(clearcoatSpecularIndirect.g,clearcoatSpecularIndirect.b));clearcoatSpecularIndirect*=.8/(1.+k*2.6);reflectedLight.indirectSpecular*=.35;}',
      );
    };
    const low = m.defines.LOW === '' ? '-low' : '';
    m.customProgramCacheKey = () => 'lab-clear' + low;
  }
  return mats;
}
// (a ledge that lies on the dam is one floor with it: no rim across the way)
// how a ground is laid: 0 plain · 1 straight plates with drawn joints · 2 straight plates somebody else built, only their tone · 3 rings with joints · 4 rings, tone only
const LAID = { toy: 2, deck: 1, ledge: 1, round: 3, stone: 3, tower: 3, grottofloor: 3, lid: 4, dam: 1 };
export function ground(L) {
  const list = L.solids
    .filter(
      (s) =>
        !s.move &&
        (!s.slick || (LAID[s.skin] && s.skin !== 'dam')) &&
        !s.sponge &&
        s.skin !== 'wall' &&
        s.skin !== 'glass' &&
        s.skin !== 'chute',
    )
    .concat(L.solids.filter((s) => s.skin === 'dam' || s.skin === 'sister'))
    .slice(0, 254);
  let x0 = 1e9,
    z0 = 1e9,
    x1 = -1e9,
    z1 = -1e9;
  for (const s of list) {
    x0 = Math.min(x0, s.x - s.reach);
    x1 = Math.max(x1, s.x + s.reach);
    z0 = Math.min(z0, s.z - s.reach);
    z1 = Math.max(z1, s.z + s.reach);
  }
  if (!list.length) return;
  x0 -= 1;
  z0 -= 1;
  const w = Math.ceil((x1 + 1 - x0) / CELL),
    h = Math.ceil((z1 + 1 - z0) / CELL),
    A = new Uint8Array(w * h * 4),
    D = new Float32Array(3 * 4 * (list.length + 1));
  let full = 0;
  list.forEach((s, i) => {
    const o = (i + 1) * 12,
      yaw = s.yaw ?? 0,
      own = s.partId === 'p3' || s.partId === 'p4',
      kind =
        s.skin === 'ledge' && list.some((q) => q.skin === 'dam' && q.top === s.top && q.probe(s.x, s.z) < 1)
          ? 2
          : (LAID[s.skin] ?? 0),
      r = s.r ?? (kind > 2 ? s.reach : 0),
      IN = s.skin === 'toy' ? 0.585 : 0,
      a = r || (s.w ?? 0) / 2 - IN,
      b = r ? 0 : (s.d ?? 0) / 2 - IN,
      round = r > 0,
      lay = !(a > 0)
        ? 0
        : round
          ? kind === 1
            ? 3
            : kind === 2
              ? 0
              : kind
          : kind > 2
            ? 0
            : own && kind === 1
              ? 0
              : kind;
    D.set(
      [
        s.x,
        s.z,
        s.top,
        s.depth + 0.12,
        Math.cos(yaw),
        Math.sin(yaw),
        a,
        b,
        lay,
        round ? Math.max(1, Math.round(a / 2.3)) : Math.max(1, Math.round((a * 2) / 1.75)),
        round ? Math.max(6, Math.round((a * 6.28) / 2.4)) : Math.max(1, Math.round((b * 2) / 1.75)),
        s.skin === 'dam' ? 1 : 0,
      ],
      o,
    );
    const R = s.reach + 0.4;
    for (let z = Math.max(0, Math.floor((s.z - R - z0) / CELL)); z < h && z0 + z * CELL < s.z + R; z++)
      for (let x = Math.max(0, Math.floor((s.x - R - x0) / CELL)); x < w && x0 + x * CELL < s.x + R; x++) {
        if (s.probe(x0 + (x + 0.5) * CELL, z0 + (z + 0.5) * CELL) > 0.32) continue;
        const q = (z * w + x) * 4;
        let k = 0;
        while (k < 4 && A[q + k]) k++;
        if (k < 4) A[q + k] = i + 1;
        else full++;
      }
  });
  const walk = new T.DataTexture(A, w, h, T.RGBAFormat, T.UnsignedByteType),
    deck = new T.DataTexture(D, 3, list.length + 1, T.RGBAFormat, T.FloatType);
  walk.unpackAlignment = 1;
  walk.needsUpdate = deck.needsUpdate = true;
  MAP.tWalk.value = walk;
  MAP.tDeck.value = deck;
  MAP.uWalk.value.set(x0, z0, 1 / CELL, 0);
  if (full > 50) console.log('surfaces: more than four grounds over each other at', full, 'spots');
}
