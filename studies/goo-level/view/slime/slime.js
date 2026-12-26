// All the slime of the level: pools with their basins, bubbles, streams, falls, drips, drops, splashes. Everybody may use it as `ctx.slime`.
//
//   ctx.mats.slime (kind 'slime')            goo that stands still, for ctx.still / ctx.moving / shapes.js. Good anywhere above a pool.
//   ctx.slime.stream(partId, o)              a pouring rope of goo, thin where it falls fast, with bulges and a splash where it lands. See `stream` below.
//       o = { from: [x, y, z], to: [x, y, z], r: .16, on: true, speed: 1 (downwards at the mouth), wide: 1, ring: true }
//       returns { on: bool (set it whenever you like: it runs out and starts again by itself), at(x, y, z) moves its end, mesh }
//       const s = ctx.slime.stream('p3', { from: [4, 9, 2], to: [4, 5, 2] }); s.on = thing.on; s.at(4, sponge.solid.top, 2);
//   ctx.slime.fall(partId, o)                a slime fall: a stream `w` metres wide. { from, to, w: 3, r: .22 }. Wide along x, or `yaw`.
//   ctx.slime.drips(partId, list, o)         drops that swell, hang and fall: list = [[x, y, z, length .2 to 1, r?], ...]. One draw for all of them. returns { flow: 0..1 }
//   ctx.slime.edge(partId, a, b, o)          drips all along an edge from a to b, no two alike. { every: .5, long: .6 }
//   ctx.slime.string(a, b, r, sag)           -> parts: a strand between two points, thin in the middle. ctx.still(partId, ctx.slime.string(...))
//   ctx.slime.basin(pool, o)                 the tub around a pool, inside and outside. Every pool gets one by itself unless it says `bare: true`.
//       o (or pool.basin) = { rim: .55 above the slime, thick: .62, drips: true, depth, gaps: [[x, z, r], ...] no rim there, ribs: 3.2 metres apart }
//   (pool.wave) the higher a breathing pool stands, the more green light its walls get (0 to 0.9). ctx.slime.up(pool) => { value } for other materials
//   ctx.slime.wet(pool, 'violet')            -> name of a kind for ctx.still(...): the same plastic, lit green from below, wet as high as the slime lately stood
//   ctx.slime.post(pool, x, z, r)            something round that stands in the pool and is no solid of the level (call it while the page is built)
//   ctx.slime.splash(x, y, z, power, o)      drops and a crown; ripples if there is a pool. ctx.slime.ripple(x, z, power, y)   ctx.slime.squirt(from, to, time, r)   ctx.slime.spray(x, y, z, n, o)
// Pools rise and sink by themselves with pool.y. Everything moves by L.time, so a picture of one moment is always the same.
import * as T from 'three';
import { materials } from '../../../materials/index.js';
import { lab, ground, PANEL } from '../engine/surfaces.js';
import { twin } from './twin.js';
import { floorAt } from '../../../../game/src/game/course/solids.js';
const { sin, cos, PI, min, max, hypot, abs, sqrt, ceil, floor, exp, atan2 } = Math,
  TAU = PI * 2,
  TOUCH = 12,
  RINGS = 10;
const hash = (n) => {
    const v = sin(n * 127.1 + 311.7) * 43758.5453;
    return v - floor(v);
  },
  clamp = (x, a = 0, b = 1) => max(a, min(b, x));

// ---- shaders. `form` bends a vertex: P place, N normal, Q where it lies in the pattern. All in the mesh's own space.
const SWELL = `
// Fat, slow, round-backed waves with narrow valleys, as thick goo makes them. s: the slope
float fold(float a,vec2 k,float size,inout vec2 s){float v=sin(a),f=sqrt(v*v+.10);s+=k*(size*v*cos(a)/f);return size*f;}
float swell(vec2 w,out vec2 s){float t=uTime*uCalm;s=vec2(0.);
  float h=fold(dot(w,vec2(.62,.27))+1.1*sin(dot(w,vec2(.19,-.23))+t*.21)+t*.17,vec2(.62,.27),.115,s);
  h+=fold(dot(w,vec2(-.41,.83))+.9*sin(dot(w,vec2(.31,.12))-t*.17)-t*.23,vec2(-.41,.83),.085,s);
  h+=fold(dot(w,vec2(1.31,-.92))+1.2*sin(dot(w,vec2(-.37,.45))+t*.3)+t*.31,vec2(1.31,-.92),.030,s);
  return h-.13;}
// Rings that run outwards. x, z, when, how strong
float rings(vec2 q,inout vec2 s){float h=0.;for(int i=0;i<${RINGS};i++){vec4 o=uRing[i];float a=uTime-o.z;if(o.w<=0.||a<0.||a>4.5)continue;vec2 v=q-o.xy;float d=length(v)+1e-3,x=d-2.3*a,k=o.w*exp(-a*1.15),e=.11*k*exp(-x*x*1.7);
    h+=e*cos(x*5.);float c=-.30*o.w*exp(-d*d*1.6)*exp(-a*4.5);h+=c;s+=v/d*(-e*(5.*sin(x*5.)+3.4*x*cos(x*5.))-c*3.2*d);}return h;}`;
const POOL_V = `uniform float uTime,uCalm;uniform vec4 uField,uRing[${RINGS}];uniform vec2 uAt;uniform sampler2D tBank;${SWELL}
void form(inout vec3 P,inout vec3 N,inout vec3 Q){vec4 f=texture2D(tBank,(P.xz-uField.xy)*uField.zw);vec2 s;float d=max(mix(f.x,f.z,smoothstep(.02,.4,modelMatrix[3].y-f.y)),0.);P.y+=swell(P.xz+uAt,s)*smoothstep(0.,1.8,d)+.07*exp(-d*5.);s=vec2(0.);P.y+=clamp(rings(P.xz,s)*.75,-.28,.2)*smoothstep(0.,.6,d);}`;
const POOL = `uniform vec3 uDeep,uMid,uLight,uHot;uniform float uCalm,uHigh;uniform vec4 uField,uRing[${RINGS}],uTouch[${TOUCH}];uniform vec2 uAt;uniform sampler2D tBank;${SWELL}
// Little bubbles under the skin, drawn as rings with one spark
float pearl(vec2 q,float size,float seed,vec2 lit){q/=size;vec2 i=floor(q);vec3 r=fract(sin(vec3(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(419.2,371.9)))+seed)*43758.5453);float crowd=sin(i.x*.51+seed+1.7*sin(i.y*.4))*sin(i.y*.47+seed*2.);if(r.x>.5||crowd<-.05)return 0.;
  float R=.10+.26*r.z*r.z,a=px/size/R;if(a>.8)return 0.;vec2 d=(q-i-.5-(r.xy-.5)*.4)/R;float g=length(d),in_=1.-smoothstep(1.-a,1.+a,g);return (in_*.10+smoothstep(.66,.95,g)*in_*.55*(.45+.55*smoothstep(-.6,.8,dot(d,lit)))+(1.-smoothstep(.10,.24+a,length(d-lit*.45)))*.9)*(1.-smoothstep(.3,.8,a));}
void body(){
  vec2 q=vAt.xz,tq=(q-uField.xy)*uField.zw;vec4 f=texture2D(tBank,tq);
  // f: how far to the nearest thing in it, how high that is, how far to the bank. What has sunk makes no shore any more, only a soft shadow under the skin.
  float over=uHigh-f.y,sunk=smoothstep(.02,.40,over),d=mix(f.x,f.z,sunk),ghost=sunk*exp(-max(f.x,0.)*2.6)*exp(-max(over,0.)*.42);if(f.z<-.25)discard;vec2 to=vec2(0.);
  if(d<1.4){float k=.22;vec4 x1=texture2D(tBank,tq+vec2(k,0.)*uField.zw),x0=texture2D(tBank,tq-vec2(k,0.)*uField.zw),y1=texture2D(tBank,tq+vec2(0.,k)*uField.zw),y0=texture2D(tBank,tq-vec2(0.,k)*uField.zw);to=mix(vec2(x1.x-x0.x,y1.x-y0.x),vec2(x1.z-x0.z,y1.z-y0.z),sunk);to/=max(length(to),1e-3);}
  for(int i=0;i<${TOUCH};i++){vec4 o=uTouch[i];if(o.z<=0.)continue;vec2 a=q-o.xy,b=abs(a)-(o.z-o.w),m=max(b,0.);float l=length(m),k=l+min(max(b.x,b.y),0.)-o.w;if(k<d){d=k;to=l>1e-4?sign(a)*m/l:to;}}
  d=abs(d);vec2 g,r=vec2(0.);float h=swell(q+uAt,g)*smoothstep(0.,1.8,d);g*=smoothstep(0.,1.8,d);float w=rings(q,r);g+=r*1.5;h+=w;
  {vec2 z=q+uAt+.35*vec2(sin(q.y*.9+uTime*.2),sin(q.x*.8-uTime*.17)),k=vec2(0.);float m=fold(dot(z,vec2(2.3,.9))+uTime*.31*uCalm,vec2(2.3,.9),.022,k)+fold(dot(z,vec2(-1.2,2.6))-uTime*.27*uCalm,vec2(-1.2,2.6),.020,k);float o=smoothstep(.2,1.2,d)*(1.-smoothstep(.03,.14,px));h+=(m-.026)*o;g+=k*o;}
  g=mix(g,r*1.2,smoothstep(.018,.10,px)*.86);h*=1.-smoothstep(.03,.16,px)*.7;
  float fade=1.-smoothstep(.015,.09,px),side=1.-ndv,depth=1.-exp(-d*.45),shore=exp(-d*2.2);vec2 run=vec2(uTime*.022,uTime*.009)*uCalm;vec3 into=refract(-e,n,.7);into-=n*dot(into,n);
  // One slow, faint change of tone, metres wide. No clouds: what makes it light or dark is depth, the back of a wave, and what stands in it.
  lod_+=1.6;vec4 a=flow_(vec2(.12,.13),run*.4,into*.30);
  float back=h*2.4*depth,light=.80-.64*depth+back+(a.b-.5)*.18*depth+shore*.34-ghost*.42+dot(g,vec2(.45,-.75))*.7;
  vec2 lit=normalize(vec2(.6,-.8));float pearls=(pearl(q+into.xz*.05+run,.92,3.,lit)+.8*pearl(q+into.xz*.16+run*.7,.41,8.,lit))*smoothstep(.1,.4,d);light+=pearls*.25;
  light=max(light,.02);vec3 c=mix(mix(uDeep,uMid,smoothstep(-.05,.40,light)),uLight,smoothstep(.36,.84,light));c=mix(c,uHot,smoothstep(.86,1.3,light));
  // What it mirrors: the long windows of the roof, bent by every wave. That makes it wet.
  vec3 N=normalize(vec3(-g.x*1.7,1.,-g.y*1.7)),R=reflect(-e,N);vec2 u=R.xz/max(R.y,.16);float soft=.015+px*1.6;vec2 z=vec2(dot(u,vec2(.82,.57)),dot(u,vec2(-.57,.82)));z=z*vec2(.75,.25)+vec2(.2,.35);vec2 bar=abs(fract(z)-.5),far_=fwidth(z);
  float thin_=soft+far_.x*.8,long_=soft+far_.y*.8,pane=smoothstep(.07+thin_,.07-min(thin_,.06),bar.x)*smoothstep(.35+long_,.35-long_,bar.y)*min(1.,.075/thin_)*(1.-smoothstep(3.6,6.5,length(u))),fres=.10+.90*pow(1.-max(dot(N,e),0.),4.);
  float line=smoothstep(.085,.03,d),lip=smoothstep(.22,.06,d)*(1.-line);c=mix(c,uLight,lip*.35);c=mix(c,uHot,line*.75);
  col=c*.30;glow=c*.5+mix(c,vec3(.86,1.,.42),.8)*pane*(.10+fres)*(.25+.75*fade)*2.6;rough=.16;coat=1.;coatRough=.05;
  vec3 up=vec3(g.x,0.,g.y)-vec3(to.x,0.,to.y)*exp(-d*7.)*.85;bump=up*.8;skin=up*.8;
}`;
// What a pool mirrors is swallowed by it: no soft box shows as a white patch. The key and the lamps stay, as small sharp sparks.
const DRINK =
  'float drunk_=max(clearcoatSpecularIndirect.r,max(clearcoatSpecularIndirect.g,clearcoatSpecularIndirect.b));clearcoatSpecularIndirect*=vec3(.28,.40,.06)/(1.+drunk_*7.);reflectedLight.indirectSpecular*=vec3(.3,.42,.08)/(1.+drunk_*4.);{float c=max(clearcoatSpecularDirect.r,max(clearcoatSpecularDirect.g,clearcoatSpecularDirect.b));clearcoatSpecularDirect*=vec3(1.,1.,.60)*smoothstep(12.,160.,c)*min(1.,2.2/max(c,.01));}{float k=max(reflectedLight.directSpecular.r,max(reflectedLight.directSpecular.g,reflectedLight.directSpecular.b));reflectedLight.directSpecular*=vec3(.30,.40,.10)/(1.+k*2.5);}';
const film = (which) => `uniform float uLevel,uTide,uUp;uniform vec3 uGoo;
// Where the slime stood until just now it still clings: a thick rolled brim, and out of it round-headed tongues that creep down, few and very unlike each other.
// a: metres along the wall, y: metres below the old brim, h: how far the slime has sunk since. < 0 inside, metres.
float tongues_(float a,float y,float h){float brim=y-.24-.10*sin(a*1.1)-.09*sin(a*.43+2.),d=max(brim,-y-.02+.03*sin(a*2.3)),i=floor(a/1.9),few=min(1.,h*.6);
  for(float k=-1.;k<=1.;k++){vec3 r=fract(sin(vec3((i+k)*127.1,(i+k)*311.7,(i+k)*74.7)+3.)*43758.5453);if(r.x<.18)continue;float c=(i+k+.5+(r.y-.5)*.9)*1.9,l=few*(.12+3.6*r.z*r.z*r.z+.4*r.x),v=clamp(y/max(l,.05),0.,1.),big=.6+.9*r.z,w=(mix(.36,.13+.05*r.y,smoothstep(0.,.6,v))+.09*smoothstep(.62,.97,v)*smoothstep(.3,.9,l))*big;
    float q=length(vec2(a-c-.05*sin(y*2.+r.x*9.),y-clamp(y,0.,l)))-w,m=clamp(.5+.5*(q-d)/.34,0.,1.);d=mix(q,d,m)-.34*m*(1.-m);}return d;}
void body(){float along=vEdge>5.?vEdge-10.:vPlace.x+vPlace.z;if(vEdge>5.)rim=0.;under_();
  // The wall of a basin is laid in tall plates: a dark joint with a light edge every 3.2 metres.
  if(vEdge>5.){float w=px*.8,a=abs(fract(along/3.2)-.5)*3.2,k=1.-smoothstep(.02-w,.02+w,a);col*=1.-.7*k;col+=col*.55*smoothstep(.10+w,.05,a)*(1.-k);coat*=1.-k;}
  float y=vPlace.y-uLevel,h=uTide-uLevel,low=exp(-max(y,0.)*.85);
  vec4 b=flow_(vec2(.12,.42),vec2(0.),vec3(0.));float down=h+.12-y,wet_=0.,lip=0.;vec3 goo=uGoo;
  // Right at the slime a damp line; what lies below the old brim is wet all over, thinner and thinner further down.
  float damp=smoothstep(.13+.08*b.b,.02,y),skin_=smoothstep(-.02,.10,down)*exp(-max(down-.2,0.)*.55)*(.30+.35*smoothstep(.4,.6,b.b));
  if(h>.12&&down>-.3&&down<4.5){float d=tongues_(along,down,h),e=.02,gx=tongues_(along+e,down,h)-d,gy=tongues_(along,down+e,h)-d,a=max(px,.004),thick=sat(-d/.19);wet_=smoothstep(a,-a,d)*sat((h-.12)*3.);
    // thick in the middle, round at the rim: the slope of half a sausage
    vec3 t=normalize(cross(vec3(0.,1.,0.),n)+1e-5);float s=.85*(1.-thick)*wet_;bump+=(-t*gx+vec3(0.,1.,0.)*gy)/e*-s;skin+=(-t*gx+vec3(0.,1.,0.)*gy)/e*-s;lip=wet_*(1.-smoothstep(.0,.055,-d));goo=mix(goo*vec3(.45,.62,.3),mix(goo,vec3(.62,1.,.02),.35),thick)*(1.+.35*smoothstep(.45,0.,down));}
  float any=max(max(wet_,damp),skin_);col=mix(col,goo*.42,max(wet_,damp)*.95);col=mix(col,col*.5+goo*.16,skin_*(1.-wet_));
  glow+=goo*(max(wet_,damp)*.66+skin_*(1.-wet_)*.14)+uGoo*lip*.16+uGoo*low*(${which ? '.05+.12' : '.10+.22'}*(1.-ndv))*(1.-wet_);{float k=min(.8,uUp*exp(-max(y,0.)*.75))*(1.-wet_);col*=1.-k;glow+=uGoo*k*.5;}rough=mix(rough,.14,any);coat=mix(coat,1.,any)*(1.-.5*wet_);coatRough=mix(coatRough,.05,any);alpha=max(alpha,max(wet_,damp)*.95);}`;
const STREAM_V = `uniform float uTime;uniform vec3 uGo,uSide;uniform vec4 uRun,uForm;varying mat3 vTurn;
void form(inout vec3 P,inout vec3 N,inout vec3 Q){
  float u=min(P.y,1.),v=max(P.y-1.,0.),g=uForm.w,t=mix(uRun.z,uRun.y,u),born=uTime-t;vec2 o=P.xz;vec3 to=uGo-vec3(0.,g*t,0.);float fast=length(to),wide=uForm.x;vec3 Y=-to/max(fast,1e-3),S=normalize(uSide-Y*dot(uSide,Y)),Z=cross(S,Y);
  // Every bit of it keeps the thickness it left the mouth with, and gets thinner as it falls faster.
  float lump=1.+uForm.y*(.20*sin(born*8.3)+.13*sin(born*13.7+1.3)+.08*sin(born*23.+2.)),thin=mix(1.,sqrt(max(1.2,length(uGo))/max(fast,1.2)),.62);
  float a=atan(o.y,o.x),fold=1.+uForm.y*(.10*cos(3.*a+born*1.7)+.055*cos(5.*a-born*2.6)+(wide>1.5?.16*sin(o.x*wide*2.3+born*1.1)+.10*sin(o.x*wide*5.1-born*1.7):0.));
  float r=uRun.w*lump*thin*fold,end=uRun.y<uRun.x-.001?sqrt(1.-pow(smoothstep(.80,1.,u),2.6)*.999)*(.62+.75*smoothstep(.45,.82,u))*(1.+.16*sin(u*17.+uRun.w*40.)):1.,start=uRun.z>.001?sqrt(1.-pow(1.-smoothstep(0.,.25,u),2.)*.999):1.;r*=end*start;
  vec3 mid=uGo*t-vec3(0.,.5*g*t*t,0.);
  if(P.y>1.0001){
    float k=uForm.z,R=uRun.w*thin,ring=sin(v*11.-uTime*10.)*(1.-v)*v*.9,w=1.+.15*sin(4.*a+uTime*1.3)+.08*sin(7.*a-uTime*2.1);
    float rr=R*(1.+(1.9+min(1.,.35/R))*v*w)*k;vec3 A=normalize(vec3(uSide.x,0.,uSide.z)),B=vec3(-A.z,0.,A.x);
    P=mid+A*(o.x*(rr+uRun.w*(wide-1.)))+B*o.y*rr+vec3(0.,(R*1.1*pow(1.-v,2.4)+R*ring*.55-.05*v)*k,0.);N=normalize(A*o.x+B*o.y+vec3(0.,.35+1.7*v+ring*1.2,0.));Q=P-mid;Q.xz-=normalize(Q.xz+1e-4)*uTime*.35;vTurn=normalMatrix;
  }else{P=mid+(S*o.x*wide*mix(1.,1./thin,min(1.,(wide-1.)*.25))+Z*o.y)*r;N=normalize(vec3(o.x/wide,0.,o.y));Q=vec3(o.x*wide*uRun.w,born*3.6,o.y*uRun.w);vTurn=normalMatrix*mat3(S,Y,Z);}
}`;
const DRIP_V = `uniform float uTime,uFlow;attribute vec4 aDrip;attribute vec3 aRoot;
// aDrip: phase, length, radius, seconds a round. position.y 0..1 the strand from top to bottom, 2..3 the drop
void form(inout vec3 P,inout vec3 N,inout vec3 Q){
  float c=fract(uTime/aDrip.w+aDrip.x),L=aDrip.y*uFlow,R=aDrip.z*(.35+.65*uFlow),grow=smoothstep(0.,.62,c),pull=smoothstep(.55,.72,c),off=max(0.,c-.72)*aDrip.w,back=smoothstep(.72,.86,c),l=L*mix(.42+.30*grow+.28*pull,.42,back);vec2 o=P.xz;
  if(P.y<1.5){float v=P.y,neck=mix(1.,.34-.12*pull*(1.-back),smoothstep(0.,.55,v)),tip=1.+.7*smoothstep(.55,.9,v)*(1.-back*.4);float r=R*neck*tip*sqrt(max(0.,1.-pow(smoothstep(.86,1.,v),2.)))*(1.+.35*pow(1.-min(1.,v*3.),2.))*sqrt(max(0.,1.-pow(1.-min(1.,v*7.),2.)));
    P=aRoot+vec3(o.x*r,-v*l+.02+R*.9*(1.-min(1.,v*7.)),o.y*r);N=normalize(vec3(o.x,-smoothstep(.85,1.,v)*2.+.4*(1.-min(1.,v*5.)),o.y));}
  else{float v=P.y-2.,b=v*3.14159,s=R*(.55+.65*grow)*step(.02,uFlow)*(1.-smoothstep(.55,.62,off)),k=off>0.?1.35:1.1;float y=-l+R*.2-(off>0.?L*.45*0.+.5*20.*off*off:0.);if(off>0.)y-=0.;
    P=aRoot+vec3(o.x*s*sin(b)*(1.-.28*cos(b)*k),y+s*k*cos(b)*1.15,o.y*s*sin(b)*(1.-.28*cos(b)*k));N=normalize(vec3(o.x*sin(b),cos(b),o.y*sin(b)));}
  Q=P*.9;}`;
const CROWN_V = `uniform float uTime;uniform vec4 uCrown;
// uCrown: when, how strong, radius, which one
void form(inout vec3 P,inout vec3 N,inout vec3 Q){float t=(uTime-uCrown.x)/(.34+.14*uCrown.y),a=atan(P.z,P.x),v=P.y,s=N.y;vec2 o=P.xz;if(t<0.||t>1.35){P=N=Q=vec3(0.,-.01,0.);N=vec3(0.,1.,0.);return;}
  float finger=.42+.58*pow(.5+.5*cos(a*7.+uCrown.w+.8*sin(a*2.+uCrown.w)),1.6),up=sin(min(1.,t*.78)*3.14159),H=uCrown.y*.95*up*(.35+.65*mix(1.,finger,smoothstep(.1,.9,v))),R=uCrown.z*(.55+.75*sqrt(min(t,1.4)));
  float r=R+v*v*.42*uCrown.y*min(1.,t*1.6)+s*(mix(.085,.03,v)+.055*smoothstep(.7,.95,v)*finger)*uCrown.y,y=v*H-.03-smoothstep(.8,1.25,t)*.45;P=vec3(o.x*r,y,o.y*r);N=normalize(vec3(o.x*s,-.45*s*v+(1.-abs(s)),o.y*s));Q=P;}`;
const DROP_V = `uniform float uTime;attribute vec4 aFrom,aGo;attribute vec2 aEnd;
// aFrom: place and when. aGo: speed and size. aEnd: height of the ground, seconds
void form(inout vec3 P,inout vec3 N,inout vec3 Q){float t=uTime-aFrom.w;vec3 at=aFrom.xyz+aGo.xyz*t-vec3(0.,11.*t*t,0.);if(t<0.||t>aEnd.y||at.y<aEnd.x){P=vec3(0.,-99.,0.);return;}
  vec3 v=aGo.xyz-vec3(0.,22.*t,0.);float f=length(v),k=1.+min(1.1,f*.09),r=aGo.w*(.75+.25*sin(t*31.+aFrom.x*9.))*min(1.,t*24.+.35);vec3 d=v/max(f,1e-3);float a=dot(P,d);vec3 p=(P-d*a)*(1./sqrt(k))*(1.-.35*a)+d*a*k;Q=P*.3+aFrom.xyz;N=normalize(P+d*a*(1./k-1.));P=at+p*r;}`;
const SPLAT_V = `uniform float uTime;attribute vec4 aFrom,aGo;
// aFrom: place and when. aGo: size, seconds, turn, unevenness
void form(inout vec3 P,inout vec3 N,inout vec3 Q){float t=uTime-aFrom.w;if(t<0.||t>aGo.y){P=vec3(0.,-99.,0.);return;}float a=atan(P.z,P.x),r=aGo.x*min(1.,.35+t*9.)*(1.-smoothstep(aGo.y*.55,aGo.y,t));r*=1.+(.22*sin(3.*a+aGo.z)+.17*sin(5.*a+aGo.z*2.3)+.08*sin(9.*a-aGo.z))*length(P.xz);P=aFrom.xyz+vec3(P.x*r,P.y*min(.07,r*.32),P.z*r);Q=P;N=normalize(vec3(N.x*.55,N.y,N.z*.55));}`;

const once = (text, a, b) => {
  if (!text.includes(a)) throw new Error('slime: the shader has changed at ' + a.slice(0, 50));
  return text.replace(a, () => b);
};
// Dresses a finished material of studies/materials in other clothes: own uniforms, `vertex` with form(), `body` instead of or around its own.
export function dress(m, name, { uniforms = {}, vertex, body, around, turned }) {
  const first = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    first.call(m, s, r);
    Object.assign(s.uniforms, uniforms);
    if (vertex)
      s.vertexShader = once(
        vertex + '\n' + s.vertexShader,
        'vEdge=edge;vUp=normal;vAt=position+uSeed*vec3(1.7,.9,2.3);vPlace=(modelMatrix*vec4(position,1.)).xyz;',
        'vec3 P_=position,N_=normal,Q_=position;form(P_,N_,Q_);transformed=P_;vEdge=edge;vUp=N_;vAt=Q_+uSeed*vec3(1.7,.9,2.3);vPlace=(modelMatrix*vec4(P_,1.)).xyz;',
      );
    let f = s.fragmentShader;
    const a = f.indexOf('void body(){'),
      b = f.indexOf('void main() {');
    if (a < 0 || b < a) throw new Error('slime: no body');
    if (around) f = f.slice(0, a) + 'void under_(){' + f.slice(a + 12, b) + around + '\n' + f.slice(b);
    else if (body) {
      const c = f.lastIndexOf('uniform vec3', a);
      f = f.slice(0, c) + 'uniform vec3 uCream;float near_(){return near;}\n' + body + '\n' + f.slice(b);
    }
    if (turned)
      f = once(
        f,
        '#ifdef USE_INSTANCING\nflat varying mat3 vTurn;\n#else',
        '#if 1\nvarying mat3 vTurn;\n#elif 0\n#else',
      );
    if (name === 'pool') {
      f = f.replace(
        /clearcoatSpecularIndirect\*=vec3\(\.62,\.80,\.10\);reflectedLight\.indirectSpecular\*=vec3\(\.62,\.80,\.10\);/,
        () => DRINK,
      );
      if (!f.includes('drunk_')) throw new Error('slime: no shine');
    }
    if (body || turned || name === 'drip' || name === 'drop' || name === 'crown')
      f = f.replace('clearcoatSpecularIndirect*=vec3(.62,.80,.10)', 'clearcoatSpecularIndirect*=vec3(.86,.95,.50)');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'goo-' + name + (m.defines.LOW === '' ? '-low' : '');
  m.name = name;
  return m;
}

// ---- outlines
// The pool's edge as a list of { x, z, nx, nz, s }: n points away from the slime, s = metres along. Sharp corners get a fan of normals.
export function outline(p, step = 0.4) {
  const out = [];
  let s = 0;
  const push = (x, z, nx, nz) => {
    const q = out.at(-1);
    if (q) s += hypot(x - q.x, z - q.z);
    out.push({ x, z, nx, nz, s });
  };
  if (p.r) {
    const n = max(24, ceil((TAU * p.r) / step));
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      push(p.x + p.r * sin(a), p.z + p.r * cos(a), sin(a), cos(a));
    }
    return out;
  }
  let l = p.poly ?? [
      [p.x - p.w / 2, p.z - p.d / 2],
      [p.x + p.w / 2, p.z - p.d / 2],
      [p.x + p.w / 2, p.z + p.d / 2],
      [p.x - p.w / 2, p.z + p.d / 2],
    ],
    area = 0;
  l.forEach((a, i) => {
    const b = l[(i + 1) % l.length];
    area += a[0] * b[1] - b[0] * a[1];
  });
  if (area > 0) l = [...l].reverse();
  const n = l.length,
    dir = l.map((a, i) => {
      const b = l[(i + 1) % n],
        q = hypot(b[0] - a[0], b[1] - a[1]);
      return { x: (b[0] - a[0]) / q, z: (b[1] - a[1]) / q, q };
    });
  for (let i = 0; i < n; i++) {
    const a = l[i],
      d = dir[i],
      e = dir[(i + 1) % n],
      b = l[(i + 1) % n],
      m = max(1, ceil(d.q / step));
    for (let j = i ? 1 : 0; j < m; j++) push(a[0] + (d.x * d.q * j) / m, a[1] + (d.z * d.q * j) / m, -d.z, d.x);
    const a0 = atan2(d.x, -d.z),
      turn = atan2(d.x * e.z - d.z * e.x, d.x * e.x + d.z * e.z),
      c = max(1, ceil(abs(turn) / 0.26));
    for (let j = 0; j <= c; j++) {
      const w = a0 + (turn * j) / c;
      push(b[0], b[1], cos(w), sin(w));
    }
  }
  // It begins where the last corner ended.
  const f = out.at(-1);
  out[0].nx = f.nx;
  out[0].nz = f.nz;
  return out;
}
// How far a point is from the edge of the pool, positive inside.
function inward(p, x, z) {
  if (p.r) return p.r - hypot(x - p.x, z - p.z);
  if (!p.poly) {
    const a = p.w / 2 - abs(x - p.x),
      b = p.d / 2 - abs(z - p.z);
    return a > 0 || b > 0 ? min(a, b) : -hypot(a, b);
  }
  let best = 1e9;
  p.poly.forEach((a, i) => {
    const b = p.poly[(i + 1) % p.poly.length],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz));
    best = min(best, hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  });
  return p.inside(x, z, 0) ? best : -best;
}
// A band along the outline. profile: [[out, up, edge], ...]; f(point, j, row) may move it. Profiles run up the outside, over the top and down the inside; then faces look out.
function band(line, profile, f) {
  const P = [],
    N = [],
    E = [],
    I = [],
    n = line.length,
    m = profile.length,
    v = (i, j) => {
      const q = line[i],
        [o, y] = f ? f(q, j, profile[j]) : profile[j];
      return [q.x + q.nx * o, y, q.z + q.nz * o];
    };
  const a = new T.Vector3(),
    b = new T.Vector3(),
    u = (i, j) => new T.Vector3(...v(clamp(i, 0, n - 1), clamp(j, 0, m - 1)));
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const q = line[i];
      P.push(...v(i, j));
      a.set(q.nz, 0, -q.nx);
      if (f) {
        a.copy(u(i + 1, j)).sub(u(i - 1, j));
        if (a.lengthSq() < 1e-6) a.set(q.nz, 0, -q.nx);
      }
      b.copy(u(i, j + 1)).sub(u(i, j - 1));
      a.cross(b).normalize();
      N.push(a.x, a.y, a.z);
      E.push(profile[j][2] ?? 0);
      if (i < n - 1 && j < m - 1) {
        const k = j * n + i;
        I.push(k, k + 1, k + n + 1, k, k + n + 1, k + n);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('edge', new T.Float32BufferAttribute(E, 1));
  g.setIndex(I);
  return g;
}
function geometry(P, N, I, more = {}) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(P.length / 3), 1));
  for (const k in more) g.setAttribute(k, new T.Float32BufferAttribute(more[k][0], more[k][1]));
  g.setIndex(I);
  return g;
}
const tube = (rows, n) => {
  const P = [],
    N = [],
    I = [];
  rows.forEach((y, j) => {
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      P.push(cos(a), y, sin(a));
      N.push(cos(a), 0, sin(a));
      if (i < n && j < rows.length - 1) {
        const k = j * (n + 1) + i;
        I.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1);
      }
    }
  });
  return { P, N, I };
};

export default function (ctx) {
  const { L, shape: K, scene, calm, camera, still } = ctx,
    low = ctx.quality?.fine === 0,
    pools = [],
    streams = [],
    hung = [],
    now = { value: 0 },
    slow = { value: calm ? 0.35 : 1 },
    cream = { value: new T.Color('#f2ffa0') },
    fresh = (kind, own) => {
      const m = materials([kind], { low })[kind];
      return kind === 'violet' || kind === 'floor' ? lab(m, kind, own) : m;
    };
  ground(L);
  const goo = (name, o) => {
    const m = fresh('slime');
    return dress(m, name, { ...o, uniforms: { ...o.uniforms, uTime: now, uCalm: slow, uCream: cream } });
  };
  const add = (m, id) => {
    m.castShadow = false;
    m.receiveShadow = false;
    if (id) ctx.group(id).add(m);
    else {
      m.frustumCulled = false;
      scene.add(m);
    }
    return m;
  };
  let born = false; // the first tick has been
  // ---- pools
  const swellAt = (x, z, t) => {
    const f = (a, k) => k * sqrt(sin(a) ** 2 + 0.1);
    t *= slow.value;
    return (
      f(x * 0.62 + z * 0.27 + 1.1 * sin(x * 0.19 - z * 0.23 + t * 0.21) + t * 0.17, 0.115) +
      f(-x * 0.41 + z * 0.83 + 0.9 * sin(x * 0.31 + z * 0.12 - t * 0.17) - t * 0.23, 0.085) -
      0.115
    );
  };
  const shut = (p) => p.partId === 'drain' || p.partId === 'pump'; // closed rooms. All other pools hang in the group that is always on: from the slide and in the drain film one looks into every basin.
  for (const p of L.pools) {
    const w = (p.r ? p.r * 2 : p.w) + 0.5,
      d = (p.r ? p.r * 2 : p.d) + 0.5,
      plane = (n) => {
        const cell = max(0.4, sqrt((w * d) / n)),
          g = new T.PlaneGeometry(w, d, ceil(w / cell), ceil(d / cell));
        g.rotateX(-PI / 2);
        g.deleteAttribute('uv');
        g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));
        g.computeBoundingSphere();
        g.boundingSphere.radius += 1;
        return g;
      },
      g = plane(4000),
      far = plane(550);
    const u = {
      uField: { value: new T.Vector4(-w / 2, -d / 2, 1 / w, 1 / d) },
      uAt: { value: new T.Vector2(p.x, p.z) },
      tBank: { value: null },
      uHigh: { value: p.y },
      uRing: { value: Array.from({ length: RINGS }, () => new T.Vector4(0, 0, 0, 0)) },
      uTouch: { value: Array.from({ length: TOUCH }, () => new T.Vector4(0, 0, 0, 0)) },
      uDeep: { value: new T.Color('#0b3d00') },
      uMid: { value: new T.Color('#3a8a00') },
      uLight: { value: new T.Color('#9be000') },
      uHot: { value: new T.Color('#f0ff62') },
    };
    const m = new T.Mesh(g, goo('pool', { vertex: POOL_V, body: POOL, uniforms: u }));
    m.position.set(p.x, p.y, p.z);
    m.name = 'pool';
    add(m, shut(p) ? p.partId : 'p6');
    m.receiveShadow = true;
    pools.push({
      p,
      m,
      u,
      w,
      d,
      fine: g,
      coarse: far,
      next: 0,
      posts: [],
      level: { value: p.y },
      tide: { value: p.y },
      moving: null,
      up: { value: 0 },
    });
  }
  const of = (p) => pools.find((q) => q.p === p),
    at = (x, y, z) => {
      const p = L.poolAt(x, y, z);
      return p && of(p);
    };
  // Once everything stands: how far it is from every spot of the slime to the next wall. A deck that only the highest slime reaches is none (else its shape lies on the low slime).
  // Some pictures are slimmer down there than the ground above them: a stand on a stalk, a drum on its storey, the glass of the dam.
  const slim = (s) =>
    s.skin === 'stand' && s.depth > 3 ? s.r * 0.38 : s.skin === 'tower' ? s.r * 0.14 : s.skin === 'dam' ? 0.45 : 0;
  function survey(o, sunk) {
    const { p, w, d } = o,
      k = clamp(sqrt(42000 / (w * d)), 1.6, 5),
      nx = ceil(w * k),
      nz = ceil(d * k),
      A = new Uint16Array(nx * nz * 4),
      D = new Float32Array(nx * nz),
      H = new Float32Array(nx * nz),
      B = new Float32Array(nx * nz),
      half = T.DataUtils.toHalfFloat,
      lo = sunk ? p.y - 4.2 : (p.wave?.low ?? p.y),
      hi = sunk ? lo : (p.wave?.high ?? p.y),
      still = L.solids.filter(
        (s) =>
          !s.move &&
          !s.gx &&
          !s.gz &&
          s.on !== false &&
          s.skin !== 'hidden' &&
          !s.sponge &&
          s.top > lo &&
          s.top - s.depth < (lo + hi) / 2 + 0.01 &&
          inward(p, s.x, s.z) > -s.reach - 1,
      );
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const x = p.x - w / 2 + ((i + 0.5) / nx) * w,
          z = p.z - d / 2 + ((j + 0.5) / nz) * d;
        const e = inward(p, x, z);
        let v = e,
          t = 900,
          b = e;
        for (const s of still) {
          if (abs(x - s.x) - s.reach > max(v, 0) || abs(z - s.z) - s.reach > max(v, 0)) continue;
          const q = s.probe(x, z) + slim(s);
          if (s.top > hi + 0.2) b = min(b, q);
          if (q < v || (q === v && s.top > t)) {
            v = q;
            t = s.top > hi + 0.2 ? 900 : s.top;
          }
        }
        for (const q of o.posts) {
          const c = max(0, hypot(x - q[0], z - q[1]) - q[2]);
          if (c < v) {
            v = c;
            t = 900;
          }
          b = min(b, c);
        }
        const q = j * nx + i;
        D[q] = v;
        H[q] = t;
        B[q] = b;
      }
    for (let q = 0; q < D.length; q++) {
      A[q * 4] = half(D[q]);
      A[q * 4 + 1] = half(H[q]);
      A[q * 4 + 2] = half(B[q]);
    }
    const t = new T.DataTexture(A, nx, nz, T.RGBAFormat, T.HalfFloatType);
    t.magFilter = t.minFilter = T.LinearFilter;
    t.needsUpdate = true;
    if (sunk) {
      o.dry = t;
      return;
    }
    o.full = o.u.tBank.value = t;
    o.far = (x, z) =>
      D[
        clamp(floor(((z - p.z + d / 2) / d) * nz), 0, nz - 1) * nx +
          clamp(floor(((x - p.x + w / 2) / w) * nx), 0, nx - 1)
      ];
    o.moving = L.solids
      .filter(
        (s) =>
          s.move &&
          s.skin !== 'chute' &&
          s.skin !== 'hidden' &&
          (s.sponge?.kind === 'float' ||
            s.skin === 'cork' ||
            (inward(p, s.x, s.z) > 0 && s.top - s.depth < hi + 0.5 && s.top > lo - 1)),
      )
      .filter((s) => !s.sponge?.pool || s.sponge.pool === p)
      .filter((s) => inward(p, s.x, s.z) > -s.reach);
    foam(o);
  }
  // ---- bubbles: they swell, stand, and burst. All of it in the shader.
  const dome = tube([0, 0.05, 0.22, 0.48, 0.75, 1], low ? 12 : 18),
    film_ = new T.MeshPhysicalMaterial({
      color: '#a8dc1c',
      transparent: true,
      depthWrite: false,
      roughness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      emissive: '#8ccc00',
      emissiveIntensity: 0.35,
      envMapIntensity: 1.6,
    });
  film_.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: now, uCalm: slow });
    s.vertexShader = once(
      once(
        'uniform float uTime,uCalm;attribute vec4 aB;attribute float aP;varying float vPop,vUp_;\n' + s.vertexShader,
        '#include <beginnormal_vertex>',
        `float c=fract(uTime/aP+aB.w),k=floor(uTime/aP+aB.w),grow=smoothstep(0.,.5,c),pop=clamp((c-.93)*aP/.16,0.,1.),gone=step(1.,pop),b=position.y*1.5708,flat_=1.-pop;vPop=pop;vUp_=position.y;
      float R=aB.z*(.35+.65*grow)*(1.+.05*sin(uTime*2.3+aB.w*40.)*grow)*(1.+.3*pop)*(1.-gone),H=R*(.30+.72*grow)*(1.-.75*pop);vec3 objectNormal=normalize(vec3(position.x*cos(b),sin(b)*1.1+.02,position.z*cos(b)));`,
      ),
      '#include <begin_vertex>',
      `float foot=1.+.30*pow(1.-position.y,9.);vec3 transformed=vec3(aB.x,0.,aB.y)+vec3(position.x*cos(b)*R*foot,sin(b)*H,position.z*cos(b)*R*foot)+vec3(sin(k*7.1+aB.w*50.),0.,cos(k*5.3+aB.w*30.))*.45;transformed.y+=.02+.05*sin(uTime*.5+aB.x);`,
    );
    s.fragmentShader = once(
      once(
        'varying float vPop,vUp_;\n' + s.fragmentShader,
        '#include <opaque_fragment>',
        `float fr=1.-abs(dot(normalize(vViewPosition),normal));float rimmed=pow(fr,2.2),spark=smoothstep(.945,.975,dot(normal,vec3(-.42,.70,.577)))+.45*smoothstep(.90,.96,dot(normal,vec3(.55,-.05,.83)))*smoothstep(.2,.5,vUp_);diffuseColor.a=clamp(.20+rimmed*.9+.9*smoothstep(.14,.02,vUp_)+dot(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(.25)),0.,1.)*(1.-vPop*.6)+spark*.8*(1.-vPop);outgoingLight+=vec3(.95,1.,.7)*spark*.9+vec3(.75,1.,.18)*(rimmed*.75+.45*smoothstep(.14,.02,vUp_));\n#include <opaque_fragment>`,
      ),
      '#include <lights_physical_fragment>',
      '#include <lights_physical_fragment>',
    );
  };
  film_.customProgramCacheKey = () => 'goo-bubble';
  function foam(o) {
    const { p } = o,
      area = o.w * o.d,
      n = min(low ? 40 : 110, ceil(area / 14)),
      B = [],
      S = [];
    let seed = p.x * 3.1 + p.z;
    const r = () => hash((seed += 1.37));
    for (let i = 0; i < n * 3 && B.length < n * 4; i++) {
      const x = (r() - 0.5) * o.w,
        z = (r() - 0.5) * o.d,
        big = 0.16 + 0.78 * r() ** 3,
        many = 1 + floor(r() * 4.5);
      for (let j = 0; j < many && B.length < n * 4; j++) {
        const a = r() * TAU,
          q = j ? big * (1.1 + 0.6 * r()) : 0,
          R = j ? big * (0.22 + 0.42 * r()) : big,
          X = x + q * cos(a),
          Z = z + q * sin(a);
        if (o.far(X + p.x, Z + p.z) < R + 0.75) continue;
        B.push(X, Z, R, r());
        S.push(4 + 7 * r());
      }
    }
    if (!S.length) return;
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(dome.P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(dome.N, 3));
    g.setIndex(dome.I.flatMap((v, i, a) => (i % 3 ? [] : [a[i], a[i + 2], a[i + 1]])));
    g.setAttribute('aB', new T.InstancedBufferAttribute(new Float32Array(B), 4));
    g.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(S), 1));
    g.instanceCount = S.length;
    const m = new T.Mesh(g, film_);
    m.boundingSphere = new T.Sphere(new T.Vector3(), hypot(o.w, o.d) / 2 + 1);
    m.renderOrder = 3;
    m.name = 'bubbles';
    add(m, p.partId);
    m.position.set(p.x, p.y, p.z);
    o.bubbles = m;
    m.updateMatrixWorld();
  }
  // ---- basins
  const wet = (p, kind = 'violet') => {
    const o = of(p),
      name = `${kind}~${p.id}`;
    if (!ctx.mats[name]) {
      const m = fresh(kind, p.partId === 'p5' ? PANEL : undefined);
      ctx.mats[name] = dress(m, 'wet-' + kind, {
        around: film(kind === 'lilac'),
        uniforms: { uLevel: o.level, uTide: o.tide, uUp: o.up, uTime: now, uGoo: { value: new T.Color('#9ddc00') } },
      });
    }
    return name;
  };
  function basin(p, o = {}) {
    o = { rim: 0.55, thick: 0.62, drips: true, ribs: 3.2, gaps: [], ...p.basin, ...o };
    const id = p.partId,
      y = (p.wave?.high ?? p.y) + o.rim,
      D = o.depth ?? max(p.deep, 5.6) + o.rim + ((p.wave?.high ?? p.y) - (p.wave?.low ?? p.y)),
      t = o.thick,
      line = outline(p, 0.45),
      all = line.at(-1).s,
      parts = [],
      inner = wet(p, 'violet'),
      lip = 'lilac',
      geo = (kind, g) => parts.push(K.own(kind, kind, g));
    // Under a deck the rim ducks, so that it never stands up through a floor or across a way.
    const duck = line.map((q) => {
        let h = 0;
        for (const s of L.solids)
          if (
            s.on !== false &&
            !s.move &&
            s.skin !== 'hidden' &&
            s.skin !== 'sponge' &&
            s.top < y + 0.02 &&
            s.top > y - D + 1 &&
            s.probe(q.x + q.nx * 0.3, q.z + q.nz * 0.3) < 0.8
          )
            h = max(h, y - s.top + 0.2);
        for (const [x, z, r] of o.gaps) if (hypot(q.x - x, q.z - z) < r) h = max(h, o.rim + 0.3);
        return min(h, D - 2);
      }),
      sag = (q) => q.duck;
    line.forEach((q, i) => (q.duck = duck[i]));
    const bend = (q, j, [a, b]) => [a, y + (b > -1.1 ? b - sag(q) : min(b, -sag(q) - 1.1))];
    {
      const g = band(
          line,
          [
            [0.02, -D],
            [0.02, -D * 0.5],
            [0.02, -1.2],
            [0.02, -0.3],
            [-0.02, -0.2],
          ].reverse(),
          bend,
        ),
        e = g.attributes.edge;
      for (let i = 0; i < e.count; i++) e.setX(i, 10 + line[i % line.length].s);
      geo(inner, g);
    } // edge = 10 + metres along the wall: read by film()
    // The head of the wall: a fat worn roll with a groove under it, inside and out.
    geo(
      'violet',
      band(
        line,
        [
          [-0.02, -0.2],
          [-0.1, -0.17, 0.3],
          [-0.13, -0.09, 1],
          [-0.1, -0.02, 1],
          [-0.03, 0.02, 0.6],
          [t * 0.5, 0.05],
          [t + 0.03, 0.02, 0.6],
          [t + 0.1, -0.02, 1],
          [t + 0.13, -0.09, 1],
          [t + 0.1, -0.2, 0.3],
          [t - 0.02, -0.26],
          [t - 0.06, -0.34],
          [t - 0.05, -0.9],
          [t - 0.04, -D * 0.5],
          [t - 0.04, -D + 0.9],
        ].reverse(),
        bend,
      ),
    );
    geo(
      'floor',
      band(
        line,
        [
          [t - 0.04, -D + 0.9, 0],
          [t + 0.12, -D + 0.84, 1],
          [t + 0.14, -D + 0.6, 1],
          [t + 0.02, -D + 0.5],
          [t - 0.12, -D + 0.1],
          [t - 0.7, -D - 0.45],
          [t - 1.6, -D - 0.7],
        ].reverse(),
        (q, j, [a, b]) => [a, y + b],
      ),
    );
    // Its bottom, seen from inside when it is empty and from below.
    const pts = line.map((q) => new T.Vector2(q.x - p.x, p.z - q.z)),
      flat = new T.ShapeGeometry(new T.Shape(pts));
    flat.deleteAttribute('uv');
    const up = flat
        .clone()
        .rotateX(-PI / 2)
        .translate(p.x, y - D + 0.02, p.z),
      dn = flat
        .clone()
        .rotateX(PI / 2)
        .applyMatrix4(new T.Matrix4().makeScale(1, 1, 1));
    dn.translate(p.x, y - D - 0.7, p.z);
    {
      const q = dn.attributes.position,
        s = flat.attributes.position;
      for (let i = 0; i < q.count; i++) q.setXYZ(i, p.x + s.getX(i), y - D - 0.7, p.z - s.getY(i));
      const I = dn.index.array;
      for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
      for (let i = 0; i < q.count; i++) dn.attributes.normal.setXYZ(i, 0, -1, 0);
    }
    geo(inner, up);
    geo('floor', dn);
    // Ribs, a belt and screws outside.
    const b = new K.Board(),
      n = max(4, Math.round(all / o.ribs));
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) / n) * all,
        k = line.findIndex((q) => q.s >= s),
        q = line[k];
      if (!q || abs(line[max(0, k - 2)].nx - line[min(line.length - 1, k + 2)].nx) > 0.3 || q.duck > 0.02) continue;
      const a = atan2(q.nx, q.nz),
        h = D - 1.3;
      b.box(0, 0, 0, 0.34, h, 0.2, {
        bevel: 0.05,
        at: K.at(q.x + q.nx * t, y - 0.36 - h / 2, q.z + q.nz * t, 0, a, 0),
      });
      if (i % 2 === 0)
        for (const e of [-0.75, -D + 1.35])
          K.screw(parts, q.x + q.nx * (t + 0.1), y + e, q.z + q.nz * (t + 0.1), 0.085, PI / 2, 0, atan2(-q.nx, q.nz));
    }
    if (b.pos.length) parts.push(b.take('violet', 'ribs'));
    geo(
      'steel',
      band(
        line,
        [
          [t - 0.04, -D * 0.42],
          [t + 0.05, -D * 0.42 - 0.02, 1],
          [t + 0.05, -D * 0.42 - 0.2, 1],
          [t - 0.04, -D * 0.42 - 0.22],
        ].reverse(),
        (q, j, [a, c]) => [a, y + c],
      ),
    );
    // The melted lip: it hung over the slime while it was hot. Long tongues, short ones, calm places.
    if (o.drips) {
      const seed = p.x * 0.7 + p.z,
        tongue = (s) => {
          const a = K.noise(s * 0.42, seed, 0),
            c = K.noise(s * 1.25, seed, 7);
          return 0.1 + 0.55 * clamp((a - 0.42) * 2.4) * clamp((c - 0.2) * 1.6) + 0.1 * c;
        },
        fine = outline(p, low ? 0.34 : 0.24),
        hang = (q) => tongue(q.s) * min(1, o.rim / 0.55) * (q.duck > 0.02 ? 0.1 : 1);
      fine.forEach((q) => {
        q.duck = duck[clamp(floor((q.s / all) * line.length), 0, line.length - 1)];
      });
      geo(
        lip,
        band(
          fine,
          [
            [0.2, 0.0],
            [0.08, 0.085],
            [-0.12, 0.07],
            [-0.215, -0.05],
            [-0.215, -0.3],
            [-0.175, -0.75],
            [-0.13, -1],
            [-0.07, -0.85],
          ],
          (q, j, [a, c]) => {
            const h = hang(q);
            return [a, y - 0.01 - (q.duck > 0.02 ? q.duck : 0) + (c > -0.1 ? c : -0.1 + (c + 0.1) * h * 1.15)];
          },
        ),
      );
      // Real goo still hangs from it here and there.
      const strands = [];
      for (let s = 1; s < all; s += 1.3 + 3.2 * hash(s + seed)) {
        const q = fine.find((e) => e.s >= s);
        if (!q || q.duck > 0.02) continue;
        strands.push([
          q.x - q.nx * 0.2,
          y - 0.02 - hang(q) * 0.7,
          q.z - q.nz * 0.2,
          0.22 + 0.5 * hash(s * 3 + seed),
          0.05 + 0.05 * hash(s * 5),
        ]);
      }
      drips(id, strands);
    }
    ctx.still(id, parts);
  }
  // ---- streams
  const rope = (() => {
    const rows = [
        ...Array.from({ length: 27 }, (_, i) => i / 26),
        ...Array.from({ length: 9 }, (_, i) => 1.0002 + i / 8),
      ],
      q = tube(rows, 26);
    return geometry(q.P, q.N, q.I);
  })();
  function newStream(id, r, wide) {
    const u = {
        uGo: { value: new T.Vector3() },
        uSide: { value: new T.Vector3(1, 0, 0) },
        uRun: { value: new T.Vector4(1, 1, 0, r) },
        uForm: { value: new T.Vector4(wide, calm ? 0.6 : 1, 1, 15) },
      },
      m = new T.Mesh(rope, goo('stream', { vertex: STREAM_V, uniforms: u, turned: true }));
    m.boundingSphere = new T.Sphere(new T.Vector3(), 1);
    m.name = 'stream';
    add(m, id);
    return { m, u };
  }
  function stream(id, { from, to, r = 0.16, on = true, speed = 1, wide = 1, ring = true, yaw = 0 }) {
    const { m, u } = newStream(id, r, wide),
      g = u.uForm.value.w,
      end = [...to],
      run = u.uRun.value;
    m.position.set(...from);
    let front = on ? 9 : 0,
      tail = on ? 0 : 9,
      T_ = 1,
      splash = 0;
    const s = {
      mesh: m,
      on,
      from,
      end,
      at(x, y, z) {
        if (abs(end[0] - x) + abs(end[1] - y) + abs(end[2] - z) < 1e-4) return;
        end[0] = x;
        end[1] = y;
        end[2] = z;
        aim();
      },
      tick(dt, t) {
        // It ends on the slime, wherever that is by now.
        if (born && this.pool === undefined) {
          const p = at(end[0], end[1] + 0.4, end[2]);
          this.pool = p && abs(p.p.y - end[1]) < 0.6 ? p.p : null;
        }
        if (this.pool) this.at(end[0], this.pool.y, end[2]);
        if (this.on) {
          if (tail > 0) {
            tail = 0;
            front = 0;
          }
          front = min(9, front + dt);
        } else if (front > 0) {
          tail += dt;
          front = min(9, front + dt);
          if (tail >= T_) front = 0;
        } else if (tail < T_) tail = 9;
        m.visible = front > 0.01 && tail < T_;
        const lands = front >= T_ && tail < T_ * 0.9;
        splash += ((lands && ring ? 1 : 0) - splash) * min(1, dt * 12 + (dt ? 0 : 1));
        run.x = T_;
        run.y = min(front, T_);
        run.z = min(tail, T_);
        u.uForm.value.z = splash;
        if (m.visible && lands && floor(t * 2.2) !== s.beat && !calm) {
          s.beat = floor(t * 2.2);
          spray(end[0], end[1] + 0.12, end[2], 2, { up: 2.2, out: 1.6, size: r * 0.32 });
          const p = at(end[0], end[1] + 0.3, end[2]);
          if (p && abs(p.p.y - end[1]) < 0.4) ripple(end[0], end[2], 0.42, end[1]);
        }
      },
    };
    function aim() {
      const h = max(0.05, from[1] - end[1]);
      T_ = (-speed + sqrt(speed * speed + 2 * g * h)) / g;
      const dx = (end[0] - from[0]) / T_,
        dz = (end[2] - from[2]) / T_,
        l = hypot(dx, dz);
      u.uGo.value.set(dx, -speed, dz);
      if (wide > 1.01) u.uSide.value.set(cos(yaw), 0, -sin(yaw));
      else if (l > 0.05) u.uSide.value.set(dz / l, 0, -dx / l);
      m.boundingSphere.center.set((end[0] - from[0]) / 2, -h / 2, (end[2] - from[2]) / 2);
      m.boundingSphere.radius = hypot(end[0] - from[0], h, end[2] - from[2]) / 2 + r * wide + 1;
    }
    aim();
    streams.push(s);
    s.tick(0, 0);
    return s;
  }
  const fall = (id, { w = 3, r = 0.2, ...o }) => stream(id, { speed: 1.6, ...o, r, wide: w / 2 / r });
  // Squirts: a few ropes that everybody borrows. Out of a wrung sponge, `time` seconds in the air.
  const jets = Array.from({ length: 6 }, () => {
    const j = newStream(null, 0.16, 1);
    j.m.visible = false;
    j.t = 9;
    j.u.uForm.value.z = 0;
    return j;
  });
  let nextJet = 0;
  function squirt(from, to, time = 0.45, r = 0.2, long = 0.3) {
    const j = jets[nextJet++ % jets.length],
      g = 26;
    j.t = 0;
    j.time = time;
    j.long = long;
    j.to = to;
    j.m.position.set(from.x, from.y, from.z);
    j.u.uGo.value.set((to.x - from.x) / time, (to.y - from.y) / time + (g * time) / 2, (to.z - from.z) / time);
    const l = hypot(to.x - from.x, to.z - from.z) || 1;
    j.u.uSide.value.set((to.z - from.z) / l, 0, -(to.x - from.x) / l);
    j.u.uForm.value.w = g;
    j.u.uRun.value.w = r;
    j.done = false;
    j.m.visible = true;
  }
  // ---- drips
  // Near: round. Far: three-sided. Beyond 42 metres a drop is smaller than a pixel, so nothing. Long lists fall apart into places of 18 metres, each with its own distance.
  const unit = (n, up, ball) => {
      const a = tube(up, n),
        b = tube(
          ball.map((v) => 2 + v),
          n,
        ),
        k = a.P.length / 3;
      return { P: [...a.P, ...b.P], N: [...a.N, ...b.N], I: [...a.I, ...b.I.map((v) => v + k)] };
    },
    dripUnit = unit(7, [0, 0.03, 0.09, 0.2, 0.55, 0.8, 0.93, 1], [0, 0.2, 0.42, 0.64, 0.84, 1]),
    dripFar = unit(3, [0, 0.12, 0.6, 0.85, 1], [0, 0.35, 0.7, 1]);
  function drips(id, spots, { flow = 1 } = {}) {
    if (!spots.length) return { flow: 0, mesh: new T.Group() };
    if (id && spots.length > 6) {
      const by = new Map();
      for (const s of spots) {
        const k = [floor(s[0] / 18), floor(s[1] / 18), floor(s[2] / 18)].join();
        by.has(k) ? by.get(k).push(s) : by.set(k, [s]);
      }
      if (by.size > 1) {
        const all = [...by.values()].map((l) => cluster(id, l, flow));
        return {
          mesh: all[0].mesh,
          get flow() {
            return all[0].flow;
          },
          set flow(v) {
            for (const d of all) d.flow = v;
          },
        };
      }
    }
    return cluster(id, spots, flow);
  }
  function cluster(id, spots, flow) {
    const [cx, cy, cz] = spots[0],
      many_ = (U) => {
        const P = [],
          N = [],
          I = [],
          R = [],
          D = [];
        spots.forEach(([x, y, z, long = 0.5, r = 0.07], i) => {
          const n = P.length / 3;
          for (const v of U.P) P.push(v);
          for (const v of U.N) N.push(v);
          for (const v of U.I) I.push(v + n);
          const h = hash(x * 3.3 + z * 1.7 + i);
          for (let k = 0; k < U.P.length / 3; k++) {
            R.push(x - cx, y - cy, z - cz);
            D.push(h, long, r, 2.6 + 4.5 * hash(h * 91));
          }
        });
        const g = geometry(P, N, I, { aRoot: [R, 3], aDrip: [D, 4] });
        g.boundingSphere = new T.Sphere(new T.Vector3(), rr + 3);
        return g;
      };
    let rr = 0;
    for (const [x, y, z] of spots) rr = max(rr, hypot(x - cx, y - cy, z - cz));
    const u = { uFlow: { value: flow } },
      fine = many_(dripUnit),
      far = many_(dripFar),
      m = new T.Mesh(fine, goo('drip', { vertex: DRIP_V, uniforms: u }));
    m.position.set(cx, cy, cz);
    m.boundingSphere = new T.Sphere(new T.Vector3(), rr + 3);
    m.boundingBox = new T.Box3(new T.Vector3(-rr, -2, -rr), new T.Vector3(rr, 1, rr));
    m.name = 'drips';
    m.visible = flow > 0.03;
    const o = { m, u, at: new T.Vector3(cx, cy, cz), rr, fine, far };
    if (id) add(m, id);
    else o.loose = true;
    hung.push(o);
    return {
      mesh: m,
      get flow() {
        return u.uFlow.value;
      },
      set flow(v) {
        u.uFlow.value = v;
        m.visible = v > 0.03;
      },
    };
  }
  const edge = (id, a, b, { every = 0.55, long = 0.6, r = 0.07 } = {}) => {
    const l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      out = [];
    for (let s = every * 0.4; s < l; s += every * (0.45 + 1.4 * hash(s * 7.7 + a[0]))) {
      const u = s / l,
        h = hash(s * 3.1 + a[2]);
      out.push([
        a[0] + (b[0] - a[0]) * u,
        a[1] + (b[1] - a[1]) * u,
        a[2] + (b[2] - a[2]) * u,
        long * (0.25 + 0.95 * h * h),
        r * (0.6 + 0.8 * hash(s * 9.1)),
      ]);
    }
    return drips(id, out);
  };
  const string = (a, b, r = 0.06, sag = 0.3) => [
    K.skin(
      'slime',
      'string',
      (u, v) => {
        const w = u * TAU,
          k = 1 - 4 * v * (1 - v),
          q = r * (0.22 + 0.78 * k * k + 0.35 * exp(-(((v - 0.56) / 0.05) ** 2))),
          dx = b[0] - a[0],
          dz = b[2] - a[2],
          l = hypot(dx, dz) || 1;
        return [
          a[0] + dx * v + (cos(w) * q * dz) / l,
          a[1] + (b[1] - a[1]) * v - 4 * sag * v * (1 - v) + sin(w) * q,
          a[2] + dz * v - (cos(w) * q * dx) / l,
        ];
      },
      10,
      28,
      true,
    ),
  ];
  // ---- drops, puddles, crowns
  const many = (unit, n, sizes, name, vertex) => {
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(unit.P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(unit.N, 3));
    g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(unit.P.length / 3), 1));
    g.setIndex(unit.I);
    const a = {};
    for (const k in sizes) {
      a[k] = new T.InstancedBufferAttribute(new Float32Array(n * sizes[k]).fill(-99), sizes[k]);
      a[k].setUsage(T.DynamicDrawUsage);
      g.setAttribute(k, a[k]);
    }
    g.instanceCount = n;
    const m = add(new T.Mesh(g, goo(name, { vertex })));
    m.visible = false;
    m.name = name;
    return { m, a, n, i: 0, until: 0 };
  };
  const ballOf = (rows, n) => {
    const q = tube(
      Array.from({ length: rows + 1 }, (_, i) => i / rows),
      n,
    );
    for (let i = 0; i < q.P.length; i += 3) {
      const b = q.P[i + 1] * PI,
        x = q.P[i],
        z = q.P[i + 2];
      q.P[i] = q.N[i] = x * sin(b);
      q.P[i + 1] = q.N[i + 1] = cos(b);
      q.P[i + 2] = q.N[i + 2] = z * sin(b);
    }
    return q;
  };
  const drops = many(ballOf(6, 9), low ? 140 : 280, { aFrom: 4, aGo: 4, aEnd: 2 }, 'drop', DROP_V),
    splats = many(
      (() => {
        const q = tube([0, 0.45, 0.75, 0.93, 1], 30);
        for (let i = 0; i < q.P.length; i += 3) {
          const v = q.P[i + 1],
            x = q.P[i],
            z = q.P[i + 2];
          q.P[i] = x * v;
          q.P[i + 1] = sqrt(max(0, 1 - v ** 3));
          q.P[i + 2] = z * v;
          q.N[i] = x * v * v;
          q.N[i + 1] = 1;
          q.N[i + 2] = z * v * v;
        }
        return q;
      })(),
      70,
      { aFrom: 4, aGo: 4 },
      'splat',
      SPLAT_V,
    ),
    under = {};
  let dice = 0;
  const touchUp = (o, i) => {
      for (const k in o.a) {
        const a = o.a[k];
        a.addUpdateRange(i * a.itemSize, a.itemSize);
        a.needsUpdate = true;
      }
    },
    rnd = () => hash((dice += 0.731));
  const splat = (x, y, z, size, time) => {
    const i = splats.i++ % splats.n,
      t = now.value;
    splats.a.aFrom.setXYZW(i, x, y + 0.004 + 0.004 * rnd(), z, t + time);
    splats.a.aGo.setXYZW(i, size, 2.6 + 2 * rnd(), rnd() * 9, 1);
    touchUp(splats, i);
    splats.until = max(splats.until, t + time + 5);
    splats.m.visible = true;
  };
  // n drops from a place. dir: [x, z] it mainly flies to, out: speed sideways, up: speed upwards, size: radius
  function spray(x, y, z, n, { up = 4, out = 2.5, size = 0.07, dir = null, push = 4, marks = true, r = 0.1 } = {}) {
    if (calm) n = ceil(n / 3);
    const t = now.value;
    for (let k = 0; k < n; k++) {
      const i = drops.i++ % drops.n,
        a = rnd() * TAU,
        o = out * (0.35 + 0.85 * rnd()),
        vx = cos(a) * o + (dir ? dir[0] * push * (0.6 + 0.7 * rnd()) : 0),
        vz = sin(a) * o + (dir ? dir[1] * push * (0.6 + 0.7 * rnd()) : 0),
        vy = up * (0.45 + 0.75 * rnd()),
        s = size * (0.45 + 1.1 * rnd() ** 2),
        X = x + cos(a) * r,
        Z = z + sin(a) * r;
      let end = y - 9,
        time = 1.6;
      const p = L.poolAt(X, y, Z),
        f = floorAt(L.solids, X + vx * 0.45, Z + vz * 0.45, y + 0.3, 0, 0.3, under);
      if (p) end = p.y - 0.05;
      if (f && f.y > end && !f.solid.sponge) {
        end = f.y;
        const h = max(0, y - end);
        time = (vy + sqrt(vy * vy + 44 * h)) / 22;
        const ex = X + vx * time,
          ez = Z + vz * time;
        if (marks && s > 0.03 && f.solid.probe(ex, ez) < -s * 2 && !f.solid.move && !f.solid.gx && !f.solid.gz)
          splat(ex, end, ez, s * 2.6, time);
      }
      drops.a.aFrom.setXYZW(i, X, y, Z, t);
      drops.a.aGo.setXYZW(i, vx, vy, vz, s);
      drops.a.aEnd.setXY(i, end, 1.7);
      touchUp(drops, i);
    }
    drops.until = max(drops.until, t + 1.8);
    drops.m.visible = true;
  }
  const crownUnit = (() => {
    const V = [0, 0.3, 0.6, 0.85, 1, 1, 0.85, 0.6, 0.3, 0],
      n = 70,
      P = [],
      N = [],
      I = [];
    V.forEach((v, j) => {
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU;
        P.push(cos(a), v, sin(a));
        N.push(cos(a), j < 5 ? 1 : -1, sin(a));
        if (i < n && j < V.length - 1) {
          const k = j * (n + 1) + i;
          I.push(k, k + n + 2, k + 1, k, k + n + 1, k + n + 2);
        }
      }
    });
    return geometry(P, N, I);
  })();
  const crowns = Array.from({ length: 5 }, (_, i) => {
    const u = { uCrown: { value: new T.Vector4(-9, 1, 0.3, i * 2.1) } },
      m = add(new T.Mesh(crownUnit, goo('crown', { vertex: CROWN_V, uniforms: u })));
    m.visible = false;
    m.name = 'crown';
    return { m, u, until: -1 };
  });
  let nextCrown = 0;
  const crown = (x, y, z, power, r) => {
    const c = crowns[nextCrown++ % crowns.length];
    c.m.position.set(x, y, z);
    c.u.uCrown.value.set(now.value, power, r, nextCrown * 1.7);
    c.until = now.value + 1.1;
    c.m.visible = true;
  };
  function ripple(x, z, power = 1, y = null) {
    let o = null;
    for (const q of pools) if (q.p.inside(x, z) && (y === null || abs(q.p.y - y) < 1.5) && (!o || q.p.y > o.p.y)) o = q;
    if (!o) return null;
    o.u.uRing.value[o.next++ % RINGS].set(x - o.p.x, z - o.p.z, now.value, power * (calm ? 0.4 : 1));
    return o;
  }
  function splash(x, y, z, power = 1, { r = 0.3, n = ceil(9 * power), dir = null } = {}) {
    const o = ripple(x, z, min(2.6, power), y),
      Y = o ? o.p.y : y;
    if (power > 0.35) crown(x, Y, z, min(1.9, power) * (calm ? 0.4 : 1), r);
    spray(x, Y + 0.1, z, n, { up: 3.2 + 1.9 * power, out: 1.4 + 1.1 * power, size: 0.05 + 0.03 * power, dir, r });
  }
  // ---- what happens in the level
  const wetHero = { t: 9, next: 0 },
    burp = { x: 0, y: 0, z: 0, at: -1 };
  ctx.on('plop', (e) => splash(e.x, e.y, e.z, e.power ?? 1.25, { r: e.r ?? 0.9 }));
  ctx.on('splash', (e) => splash(e.x, e.y, e.z, e.power ?? 1));
  // He is gone: a hole, a high crown, then after a moment one fat bubble comes up.
  ctx.on('fall', (e) => {
    const o = at(e.x, e.y + 0.4, e.z);
    if (!o) return;
    splash(e.x, o.p.y, e.z, 1.9, { r: 0.55, n: 22 });
    Object.assign(burp, { x: e.x, y: o.p.y, z: e.z, at: now.value + 0.42 });
    wetHero.t = -1;
  });
  ctx.on('respawn', () => {
    if (wetHero.t < 0) wetHero.t = 0;
  });
  ctx.on('squirt', (e) => {
    const f = e.from,
      to = e.to,
      r = 0.12 + 0.16 * e.n,
      s = e.sponge,
      R = s?.r ?? 1;
    if (to) {
      squirt(f, to, e.time, r, 0.16 + 0.2 * e.n);
      squirt(
        { x: f.x + 0.2, y: f.y - 0.1, z: f.z + 0.2 },
        { x: to.x + 0.35, y: to.y, z: to.z - 0.3 },
        e.time * 1.06,
        r * 0.4,
        0.14,
      );
      spray(f.x, f.y, f.z, ceil(10 * e.n), { up: 3.4, out: 3.4, size: 0.075, r: R * 0.9 });
    } else {
      const d = [sin(e.yaw ?? 0), cos(e.yaw ?? 0)];
      for (let i = -1; i <= 1; i++) {
        const a = (e.yaw ?? 0) + i * 0.42,
          l = R + 2.6 - abs(i) * 0.7,
          X = f.x + sin(a) * l,
          Z = f.z + cos(a) * l,
          p = L.poolAt(X, f.y, Z),
          q = floorAt(L.solids, X, Z, f.y + 0.4, 0, 0.3, under),
          y = q ? q.y : p ? p.y : f.y - 3;
        squirt(
          { x: f.x + sin(a) * R * 0.8, y: f.y, z: f.z + cos(a) * R * 0.8 },
          { x: X, y, z: Z },
          0.36,
          r * (i ? 0.45 : 0.75),
          0.2,
        );
      }
      spray(f.x, f.y, f.z, ceil(16 * e.n), { up: 3.8, out: 3.2, size: 0.08, r: R * 0.9, dir: d, push: 1.8 });
    }
  });
  ctx.on('squish', (e) => {
    const s = e.sponge;
    if (s?.kind === 'float') {
      ripple(s.x, s.z, 0.5 + 0.5 * e.power, s.pool?.y ?? null);
      spray(e.x, s.pool ? s.pool.y + 0.1 : e.y, e.z, 5, { up: 2.4, out: 1.6, size: 0.05, r: s.r });
    }
  });
  ctx.on('glug', (e) => {
    ripple(e.x, e.z, 0.35 + 0.3 * e.w, e.pool?.y ?? null);
    const s = e.sponge;
    for (let i = 0; i < 3; i++) {
      const a = rnd() * TAU;
      spray(s.x + sin(a) * (s.r + 0.1), (e.pool?.y ?? s.y) + 0.05, s.z + cos(a) * (s.r + 0.1), 2, {
        up: 1.6 + e.w * 1.4,
        out: 0.5,
        size: 0.05,
        r: 0.05,
        marks: false,
      });
    }
  });
  let ape = null;
  const api = {
    material: ctx.mats.slime,
    stream,
    fall,
    drips,
    edge,
    string,
    basin,
    wet,
    splash,
    ripple,
    spray,
    squirt,
    splat,
    outline,
    goo,
    make: goo,
    now,
    pools,
    heightAt: (x, z, p) => p.y + swellAt(x, z, now.value),
    up: (p) => of(p).up,
    post(p, x, z, r) {
      of(p)?.posts.push([x, z, r]);
    },
    tick(dt, t) {
      now.value = t;
      ape?.tick(dt, t);
      const h = L.s.hero;
      if (!born) {
        born = true;
        for (const o of pools) {
          survey(o);
          o.y0 = o.p.wave?.low ?? o.p.y;
          survey(o, true);
        }
      }
      for (const o of pools) {
        const { p, m, u } = o;
        const near = ctx.group(p.partId).visible;
        m.visible = p.on !== false && (near || (ctx.reach > 10 && !shut(p)));
        if (!m.visible) continue;
        m.position.y = u.uHigh.value = p.y;
        const e = camera.position;
        m.geometry =
          hypot(max(0, abs(e.x - p.x) - o.w / 2), e.y - p.y, max(0, abs(e.z - p.z) - o.d / 2)) > 30 ? o.coarse : o.fine;
        u.tBank.value = p.y < o.y0 - 2 ? o.dry : o.full;
        if (o.bubbles) {
          o.bubbles.position.y = p.y;
          o.bubbles.visible = p.on !== false && inward(p, h.x, h.z) > -26 && abs(h.y - p.y) < 34;
        }
        o.level.value = p.y;
        o.up.value = p.wave ? 0.9 * clamp((p.y - p.wave.low) / (p.wave.high - p.wave.low)) : 0;
        o.tide.value = max(p.y, o.tide.value - dt * (p.y < o.tide.value - 0.02 ? 0.1 : 0));
        if (!near) continue;
        let n = 0;
        for (const s of o.moving) {
          if (n >= TOUCH) break;
          if (
            !s.on ||
            s.top < p.y - 0.12 ||
            s.top - s.depth > p.y + 0.05 ||
            (o.moving.length > TOUCH && (abs(s.x - h.x) > 26 || abs(s.z - h.z) > 26))
          )
            continue;
          const q = s.sponge,
            box = q ? q.size.length > 1 : !!s.w && !s.r,
            a = q ? (box ? min(...q.size) / 2 : q.r) : (s.r ?? min(s.w ?? s.reach * 2, s.d ?? s.reach * 2) / 2);
          u.uTouch.value[n++].set(s.x - p.x, s.z - p.z, a * (1 + 0.1 * (q?.w ?? 0)), box ? a * 0.34 : a);
        }
        while (n < TOUCH) u.uTouch.value[n++].z = 0;
      }
      for (const o of hung) {
        if (o.loose) o.m.getWorldPosition(o.at);
        const d = camera.position.distanceTo(o.at) - o.rr;
        o.m.visible = o.u.uFlow.value > 0.03 && d < 42 * (ctx.detail ?? 1);
        o.m.geometry = d < 17 ? o.fine : o.far;
      }
      for (const s of streams) {
        const g = s.mesh.parent;
        if (g === scene || g.visible) s.tick(dt, t);
      }
      for (const j of jets) {
        if (!j.m.visible) continue;
        j.t += dt;
        const r = j.u.uRun.value;
        r.x = j.time;
        r.y = min(j.time, j.t);
        r.z = max(0, j.t - j.long);
        if (!j.done && j.t >= j.time) {
          j.done = true;
          const o = at(j.to.x, j.to.y + 0.3, j.to.z);
          if (o && abs(o.p.y - j.to.y) < 0.5) splash(j.to.x, j.to.y, j.to.z, 0.7, { r: 0.2 });
          else spray(j.to.x, j.to.y + 0.1, j.to.z, 9, { up: 3, out: 2.2, size: 0.07 });
        }
        if (r.z >= j.time) j.m.visible = false;
      }
      for (const c of crowns) if (c.m.visible && (t > c.until || t < c.until - 2)) c.m.visible = false;
      for (const o of [drops, splats]) if (o.m.visible && (t > o.until || t < o.until - 12)) o.m.visible = false;
      if (burp.at > 0 && t > burp.at) {
        burp.at = -1;
        ripple(burp.x, burp.z, 1.1, burp.y);
        spray(burp.x, burp.y + 0.1, burp.z, 7, { up: 5.5, out: 0.6, size: 0.11 });
      }
      // Back on dry ground he still drips for a while.
      if (wetHero.t >= 0 && wetHero.t < 1.6) {
        wetHero.t += dt;
        if ((wetHero.next -= dt) < 0) {
          wetHero.next = 0.07 + wetHero.t * 0.1;
          spray(h.x, h.y + 0.5 + 0.7 * rnd(), h.z, 1, { up: 0.6, out: 0.7, size: 0.075, r: 0.28 });
        }
      }
    },
  };
  ctx.slime = api;
  ape = twin(ctx, api);
  for (const p of L.pools) if (!p.bare) basin(p);
  return api;
}
