// The road: orange plastic that shines. What it mirrors is painted: evening sky, sun, gaps between
// the rocks, all drawn out towards the eye, broken up by the fine grain in driving direction.
import * as T from 'three';
import { pbr } from '../common/pbr.js';
import { FAN } from './track-path.js';

// One picture of grain that repeats without a seam, x along the road: fine lines, broad bands, scratches, blotches.
export function grainPicture() {
  const W = 512,
    H = 512,
    d = new Uint8Array(W * H * 4);
  let seed = 11;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const noise = (nx, ny) => {
    const g = Float32Array.from({ length: nx * ny }, r);
    return (u, v) => {
      const x = u * nx,
        y = v * ny,
        i = Math.floor(x),
        j = Math.floor(y);
      let a = x - i,
        b = y - j;
      a = a * a * (3 - 2 * a);
      b = b * b * (3 - 2 * b);
      const at = (p, q) => g[(((q % ny) + ny) % ny) * nx + (((p % nx) + nx) % nx)];
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    };
  };
  const f1 = noise(5, 256), f2 = noise(9, 128), f3 = noise(3, 64),
    b1 = noise(3, 17), b2 = noise(5, 41), b3 = noise(7, 9),
    c1 = noise(8, 8), c2 = noise(24, 24), c3 = noise(70, 70), c4 = noise(170, 170);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const u = x / W,
        v = y / H,
        i = (y * W + x) * 4;
      d[i] = 255 * (f1(u, v) * 0.42 + f2(u, v) * 0.33 + f3(u, v) * 0.25);
      d[i + 1] = 255 * (b1(u, v) * 0.4 + b2(u, v) * 0.35 + b3(u, v) * 0.25);
      d[i + 3] = 255 * (c1(u, v) * 0.4 + c2(u, v) * 0.27 + c3(u, v) * 0.2 + c4(u, v) * 0.13);
    }
  // Scratches: long, nearly along the road, thin, broken.
  const dot = (x, y, a) => {
    const i = ((((y | 0) + H * 4) % H) * W + (((x | 0) + W * 4) % W)) * 4 + 2;
    d[i] = Math.max(d[i], a * 255);
  };
  for (let k = 0; k < 150; k++) {
    const long = 20 + r() * r() * 330,
      y0 = r() * H,
      x0 = r() * W,
      tilt = (r() - 0.5) * (r() < 0.2 ? 1.3 : 0.12),
      bend = (r() - 0.5) * 0.0006,
      a = 0.25 + 0.75 * r();
    for (let x = 0; x < long; x += 0.5) dot(x0 + x, y0 + x * tilt + x * x * bend, a * Math.min(1, (long - x) / 14) * (0.55 + 0.45 * r()));
  }
  const t = new T.DataTexture(d, W, H);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

const HEAD = `
uniform sampler2D uGrain;uniform float uTime;uniform vec4 uCast[6],uCast2[6],uPink;uniform vec4 uBoost[3],uPool[16];uniform float uPoolW[16];uniform vec3 uLit;
varying vec2 vFlow;varying vec4 vWay;
vec4 gG4,gH4;float pool_,lilac_;float gLines,gWide,gRim;
float lobe(float a,float at,float w){a=(a-at)/w;return exp(-a*a);}
// The evening in a mirror. a: turn from straight ahead in the picture, to the right; e: height over the horizon.
vec3 evening_(vec3 r,float blur){
  float a=atan(r.x,-r.z),e=max(0.,r.y)/max(.05,length(r.xz)),front=smoothstep(-1.,.6,-r.z);
  float sunny=exp(-pow((a-.556)/1.05,2.));
  vec3 h=mix(vec3(.40,.16,.17),vec3(.44,.12,.06),sunny*front);
  h=mix(h,vec3(.36,.24,.31),smoothstep(.30,1.1,e));
  // Patches of lilac sky.
  h=mix(h,vec3(.62,.33,.42),front*(.9*lobe(a,.49,.10)*lobe(e,.29,.07)+.8*lobe(a,.62,.10)*lobe(e,.52,.10)+.9*lobe(a,-.30,.14)*lobe(e,.50,.12)+.6*lobe(a,-.20,.16)*lobe(e,.26,.07)));
  // Rocks stand up into it.
  float bars=n3(vec3(a*5.,1.,e*1.1))*.6+n3(vec3(a*15.,5.,e*2.))*.4;
  h=mix(h,h*vec3(.40,.30,.40),smoothstep(.50,.62,bars)*smoothstep(.62,.12,e)*.85);
  // Light that falls through the gaps, and the sun.
  float tall=smoothstep(.03,.14,e)*smoothstep(.56,.26,e);
  float t1=smoothstep(.20,.24,e)*smoothstep(.37,.30,e)+.5*smoothstep(.13,.155,e)*smoothstep(.20,.18,e);
  h+=vec3(1.,.50,.12)*.5*tall*lobe(a,.385,.06);
  h+=vec3(1.,.60,.22)*tall*(lobe(a,.27,.035)*1.+lobe(a,-.33,.10)*.55+lobe(a,-.12,.05)*.5+lobe(a,.02,.05)*.4);
  // The sun, cut into pieces by what stands before it.
  float su=lobe(a,.492,.034)*smoothstep(.31,.345,e)*smoothstep(.44,.40,e)+1.15*lobe(a,.558,.038)*smoothstep(.345,.375,e)*smoothstep(.475,.43,e)
    +.6*lobe(a,.495,.040)*smoothstep(.465,.485,e)*smoothstep(.55,.51,e)+.6*lobe(a,.572,.044)*smoothstep(.49,.51,e)*smoothstep(.60,.55,e);
  pool_=0.;lilac_=0.;for(int i=0;i<16;i++){vec4 q_=uPool[i];float w_=uPoolW[i];float o_=lobe(a,q_.x+(e-.5*(q_.z+q_.w))*-.12,q_.y)*smoothstep(q_.z-.012,q_.z+.02,e)*smoothstep(q_.w+.02,q_.w-.012,e);if(w_>0.)pool_=max(pool_,w_*o_);else lilac_=max(lilac_,-w_*o_);}
  h+=vec3(1.,.50,.12)*.5*smoothstep(.1,.3,e)*smoothstep(.8,.4,e)*lobe(a,.55,.08);
  h+=vec3(1.,.36,.12)*tall*lobe(a,.50,.30)*.16;
  // Soft light behind the one who looks.
  h+=vec3(.75,.62,.55)*(1.-front)*(.35+.5*smoothstep(.45,.75,bars));
  return h;}
`;
const PAINT = `
  float w_=vWay.x;
  // Two layers of the same picture, at sizes that never meet again.
  vec2 fd=p.xz-vec2(${FAN[0]}.,${FAN[1]}.),fa=vec2(length(fd),atan(fd.x,fd.y)*23.),fb=vFlow;
  vec4 g1=mix(texture2D(uGrain,fb*vec2(.060,.33)),texture2D(uGrain,fa*vec2(.060,.33)),w_);
  vec4 g2_=mix(texture2D(uGrain,fb*vec2(.017,.0337)+.37),texture2D(uGrain,fa*vec2(.017,.0337)+.37),w_);
  vec4 g3=mix(texture2D(uGrain,fb*vec2(.11,1.27)+.71),texture2D(uGrain,fa*vec2(.11,1.27)+.71),w_);
  gG4=g1;gH4=g3;gLines=(g1.r-.5)*.55+(g3.r-.5)*.6;gWide=(g2_.r-.5)*.5+(g2_.g-.5)*.7;gRim=max(0.,vWay.y);
  col=mix(vec3(.50,.042,.003),vec3(.82,.112,.008),clamp(.45+gWide*.35+gLines*.10+(big-.5)*.7,0.,1.));
  float pale=smoothstep(.62,.80,g1.r)*.7+smoothstep(.60,.75,g3.r)*.35;col=mix(col,vec3(.95,.33,.14),pale*.18);
  // Tire marks, rubbed in where everybody drives.
  float ac=mix(fb.y,fa.y,w_),mark=0.;
  for(int i=0;i<4;i++){float c=float(i)*1.45+2.6+(n3(vec3(mix(fb.x,fa.x,w_)*.05,float(i),3.))-.5)*1.6;mark=max(mark,(1.-smoothstep(.10,.24,abs(ac-c)))*smoothstep(.42,.72,g2_.a+(float(i)*.05)-.10))*.8;}
  col*=1.-mark*vec3(.24,.30,.2)*(.5+g1.r);rough=.24+mark*.16-gLines*.10+(g1.a-.5)*.25;
  // Scratches, light in one light and dark in another.
  float sc=max(g1.b,g3.b*.55);col=mix(col,vec3(.92,.50,.33),sc*.38);rough+=sc*.2;
  // Dust along the rails and in long drifts, scuffs, chips.
  float hug=exp(-gRim*1.7),dirt2=smoothstep(.42,.74,g2_.a*.55+g1.a*.3+hug*.42);
  col=mix(col,vec3(.58,.33,.24),dirt2*(.16+.42*hug));rough+=dirt2*.3*hug;
  float pit=smoothstep(.695,.72,g3.a*.62+g1.a*.38+hug*.05);col=mix(col,vec3(.95,.55,.36),pit*.55);rough+=pit*.3;
  // Joints between the pieces of track.
  float jx=vWay.z,jd=abs(fract(jx/14.+.5)-.5)*14.,jp=fwidth(jx)+1e-4;if(jp<1.){float jn=1.-smoothstep(.018,.03+jp,jd);col*=1.-jn*.18*min(1.,.05/(jp+.01));float jl=1.-smoothstep(.0,.03+jp,abs(jd-.07));col+=vec3(.25,.10,.04)*jl*.3*min(1.,.04/(jp+.01));}
  // Arrows of light before the drums.
  for(int i=0;i<3;i++){vec4 o=uBoost[i];float on=i==0?uLit.x:i==1?uLit.y:uLit.z;if(on<.01)continue;vec2 d=p.xz-o.xy;float al=dot(d,o.zw),cr=dot(d,vec2(-o.w,o.z));
    if(al<-11.||al>5.||abs(cr)>4.)continue;float k=fract((al+abs(cr)*.75)*.42-uTime*1.7),arm=smoothstep(.0,.06,k)*smoothstep(.42,.34,k)*smoothstep(3.1,2.9,abs(cr))*smoothstep(-10.5,-7.,al)*smoothstep(4.5,1.5,al);
    glowing+=on*(vec3(1.,.62,.12)*arm*1.5+vec3(1.,.30,.05)*.16*smoothstep(4.,1.,abs(cr))*smoothstep(-11.,-3.,al)*smoothstep(5.,2.,al));}
`;
const LAST = `{
  vec3 nw=normalize(vN),v=normalize(cameraPosition-vWorld);
  // The grain tips the mirror to the side, dents and waves tip it up and down.
  vec2 fl=normalize(vec2(vWay.w,sqrt(max(0.,1.-vWay.w*vWay.w))));
  float far_=length(cameraPosition-vWorld),calm_=1./(1.+far_*.03);
  nw=normalize(nw+vec3(fl.y,0.,-fl.x)*(gLines*.028+gWide*.012)*calm_+vec3(0.,0.,1.)*((gG4.a-.5)*.04+gWide*.05));
  float nv=clamp(dot(nw,v),0.,1.),fres=.05+.95*pow(1.-nv,3.4);
  vec3 nm=normalize(mix(vec3(0.,1.,0.),nw,vec3(.35,1.,.25))+(nw-normalize(vN))*.7);
  vec3 r=reflect(-v,nm);r.y=abs(r.y);
  float hug=exp(-gRim*1.1);
  vec3 m=evening_(normalize(r),gR);
  // Shine is torn into streaks by the grain.
  float tear=clamp(1.+gLines*2.3+gWide*.5,.72,2.2);
  vec3 shine=m*fres*1.35*mix(1.,tear,.9)*(1.18-gR*.9);
  // Fine bright lines, as if it all rushed past.
  shine+=vec3(1.,.44,.24)*(smoothstep(.60,.76,gG4.r)*.5+smoothstep(.62,.80,gH4.r)*.6)*(.03+fres*.2);
  // Sunlight on the plastic, torn into fine lines.
  {float lines_=smoothstep(.2,.8,.5+gLines*2.2+(gH4.r-.5)*.9);pool_=clamp(pool_*(1.-hug),0.,1.);pool_=smoothstep(.34*(1.-lines_),.70,pool_)*mix(.7,1.,lines_)*min(1.,fres*9.);}
  // The rail mirrors itself close by.
  shine=mix(shine,shine*.45+vec3(.95,.26,.04)*.36*fres,hug*.8);
  // Whatever stands on the road: a dark image of it drawn out towards the eye, and the shadow where it touches.
  float touch=0.,soft_=0.,shade_=0.,mirror_=0.;
  for(int i=0;i<6;i++){vec4 o=uCast[i],q=uCast2[i];if(q.y<=0.)continue;vec2 d=vWorld.xz-o.xy;float lift=max(0.,q.z-vWorld.y);
    if(dot(d,d)>400.)continue;
    float c=cos(q.x),s=sin(q.x);vec2 l=vec2(c*d.x-s*d.y,s*d.x+c*d.y)/o.zw;float n_=length(l),w=1.+lift*.5;
    touch=max(touch,q.y*(1.-smoothstep(.55,1.18*w,n_))*exp(-lift*.55));soft_=max(soft_,q.y*.5*(1.-smoothstep(.7,1.7*w,n_))*exp(-lift*.4));
    vec2 e=normalize(cameraPosition.xz-o.xy);float al=dot(d,e),ac=dot(d,vec2(-e.y,e.x)),wide=min(o.z,o.w)*.8,tall=q.w;
    if(tall>0.){
      // The long shadow over the road, to the left and a little away.
      vec2 L_=vec2(-.965,-.262);float sl=dot(d,L_),sc_=abs(dot(d,vec2(-L_.y,L_.x)));shade_=max(shade_,(1.-smoothstep(.62,1.0,sc_-.02*sl))*smoothstep(-.2,.5,sl)*smoothstep(9.,6.,sl));float img=(1.-smoothstep(wide*.6,wide*1.25,abs(ac)))*smoothstep(-.2,.3,al)*smoothstep(tall,tall*.3,al);shine*=1.-img*.8*q.y;mirror_=max(mirror_,img);pool_*=1.-img;shine+=vec3(.05,.045,.22)*img*fres*q.y*mix(1.,tear,.5);}}
  // The sun stands behind on the right: shadows fall to the left, towards us.
  // The sun's shadow shows in the mirror too.
  float lit_=clamp(totalDiffuse.r/max(.02,diffuseColor.r)*.9,0.,1.);
  shine*=mix(.45,1.,smoothstep(.25,.75,lit_));
  {float k_=max(shine.r,.001);shine*=min(1.,(.75+(1.-exp(-max(0.,k_-.75)))*.42)/k_);}
  outgoingLight=totalDiffuse*vec3(.27,.20,.20)+totalEmissiveRadiance+shine;
  {float pk=pool_*mix(.6,1.,smoothstep(.25,.75,lit_));outgoingLight=mix(outgoingLight,mix(vec3(1.,.42,.07),vec3(1.14,.93,.42),pk*pk),pk*.94);}
  outgoingLight=mix(outgoingLight,vec3(1.,.42,.36)*(.62+.5*smoothstep(.3,.8,.5+gLines*1.6)),lilac_*.55*(1.-hug));
  outgoingLight*=mix(vec3(1.),vec3(.38,.33,.40),shade_*.95)*mix(vec3(1.),vec3(.72,.62,.66),mirror_);
  outgoingLight*=mix(vec3(1.),vec3(.34,.20,.22),soft_);outgoingLight*=mix(vec3(1.),vec3(.07,.035,.045),touch);
  outgoingLight*=1.-.62*exp(-gRim*7.);
  // Light gets into the plastic and comes out deep orange.
  outgoingLight+=vec3(.20,.030,.0)*(.6+.8*gG4.g)*(1.-touch)*(1.-soft_*.6);
  vec2 pq=vWorld.xz-uPink.xz;outgoingLight+=vec3(1.,.10,.52)*uPink.w*exp(-dot(pq,pq)*.4)*.10*(1.-touch);
}
`;
export function roadCoat(mist, uniforms) {
  return pbr({
    color: '#c8481c', drift: 0.16, scale: 0.9, grain: 20, height: 0, roughness: 0.24, vary: 0, scratches: 0, grime: 0.12, grimeColor: '#5a2416', dust: 0,
    coat: 0, envMapIntensity: 0.12, head: HEAD, paint: PAINT, uniforms, key: 'road',
    mist: (s) => {
      s.vertexShader = 'attribute vec2 flow;attribute vec4 way;varying vec2 vFlow;varying vec4 vWay;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vFlow=flow;vWay=way;\n#include <begin_vertex>');
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', LAST + '#include <opaque_fragment>');
      mist(s);
    },
  });
}
