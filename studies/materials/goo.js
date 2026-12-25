// Things one looks into: slime and the cast resin of the river. Opaque; the depth is an optical trick: layers that slide under the skin
// as the eye moves, a dark body, light where there is little of it to look through. Look-ups: slime 3 flow and 1 wear, river 3 flow; twice that on round shapes.
import { make, num, rgb } from './base.js';
const slime = `
uniform vec3 uDeep,uMid,uLight,uHot;uniform vec4 uBody,uLive;
void body(){
  vec3 into=refract(-e,n,.7);into-=n*dot(into,n);vec2 run=vec2(uTime*uLive.x,0.);
  vec4 s=flow_(vec2(.55,.8),run,vec3(0.));vec3 lumps=slope;
  // Two layers of swirls, the lower one bent by the upper.
  vec4 a=flow_(vec2(.9,1.25),run*.8+vec2(.31,.17),into*.07),b=flow_(vec2(.55,.8),run*.6+(a.ba-.5)*.16,into*.24);
  float swirl=(a.b-.5)*.9+(b.b-.5)*1.3,fade=1.-smoothstep(.012,.07,px),edge_=1.-ndv,up_=smoothstep(.5,.9,n.y),thin=edge_*edge_;
  // Lying below the floor means a pool: dark where it is deep, bright on the waves.
  float deep=up_*(1.-smoothstep(-.5,0.,vPlace.y));
  float vein=thread(b.a+(a.b-.5)*.3,.020)*smoothstep(.40,.62,a.b)+.8*thread(a.a+(b.b-.5)*.5,.016)*smoothstep(.40,.58,b.b)+.35*thread(b.b+(a.a-.5)*.4,.06);
  #ifdef LOW
  float seed=0.;
  #else
  float seed=0.;if(near>0.)seed=near*two(tWear,vec2(.5,.7),run*.7,NONE).a;
  #endif
  float light=uBody.x-deep*.30+(s.b-.5)*deep*.8+swirl*uBody.y*(1.-up_*.6)*(.35+.65*fade)+vein*fade*uBody.z+seed*.25+smoothstep(.25,1.,edge_)*uBody.w;light=light>.8?.8+.5*(1.-exp(-(light-.8)*1.6)):light;
  vec3 c=mix(mix(uDeep,uMid,smoothstep(-.12,.42,light)),uLight,smoothstep(.38,.86,light));c=mix(c,uHot,smoothstep(.84,1.25,light));
  // Half of what one sees is light from inside, half the light of the room.
  col=c*uLive.y*(1.-deep*.35);glow=c*uLive.z;rough=.13;coat=1.;coatRough=.05;bump=lumps*uLive.w;skin=lumps*uLive.w*1.2;
}`;
const river = `
uniform vec3 uDeep,uMid,uLight,uHot;uniform vec4 uBody,uLive;
// Bubbles hang at one depth: a dark ring, a bright one inside it and a spark, as in glass.
vec2 bubble(vec3 into,float size,float seed){vec2 q=(aA+vec2(dot(into,LA),dot(into,CA)))/size,i=floor(q),f=q-i-.5;vec3 r=fract(sin(vec3(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(419.2,371.9)))+seed)*43758.5453);
  float R=.07+.15*r.z*r.z,g=length(f-(r.xy-.5)*.6)/R,a=px/size/R;if(r.x+r.y>.95||a>.9)return vec2(0.);vec2 d=(f-(r.xy-.5)*.6)/R;
  float in_=1.-smoothstep(1.-a,1.+a,g),ring=smoothstep(.55,.86,g)*in_;return vec2(in_*.18+ring*1.1*smoothstep(-.6,.8,d.y+d.x*.4)+1.3*(1.-smoothstep(.12,.30+a,length(d-vec2(-.35,.40)))),ring*(1.-smoothstep(-.5,.5,d.y)))*(1.-smoothstep(.35,.9,a));}
void body(){
  vec3 into=refract(-e,n,.72);into/=max(.3,-dot(into,n));into-=n*dot(into,n);vec2 run=vec2(uTime*uLive.x,0.);
  vec4 s=flow_(vec2(.42,1.15),run,vec3(0.));vec3 lumps=slope;
  vec4 a=flow_(vec2(.36,1.05),run*.8+vec2(.31,.17),into*.10),b=flow_(vec2(.22,.60),run*.6+(a.ba-.5)*.5,into*.30);
  // Threads of light on the bottom: where bent light meets. Thin, long, in clusters.
  float net=thread(a.a+(b.b-.5)*.55,.020)*smoothstep(.40,.62,b.a)+.8*thread(b.a+(a.b-.5)*.45,.016)*smoothstep(.45,.62,a.b)+.35*thread(a.b+(b.a-.5)*.5,.05);
  float up=smoothstep(.5,.9,abs(n.y)),pool=smoothstep(.52,.72,b.b*.6+a.a*.4),light=uBody.x+((a.b-.5)*.8+(b.b-.5)*1.3)*uBody.y+net*uBody.z+pool*.12;
  vec2 o=up*(bubble(into*.06,.17,3.)+bubble(into*.18,.31,8.)*.8);
  vec3 c=mix(mix(uDeep,uMid,smoothstep(0.,.45,light)),uLight,smoothstep(.40,.85,light));c=mix(c,uHot,smoothstep(.80,1.25,light));c=mix(c,uLight,pow(1.-ndv,3.)*uBody.w);
  c=mix(c,c*.62,o.y*.8);c+=uHot*o.x*.55;
  col=c*uLive.y;glow=c*uLive.z;rough=.09;coat=1.;coatRough=.045;bump=lumps*uLive.w;skin=bump;
}`;
// What slime mirrors is stained by it: only lamps stay white.
const SOAK = 'clearcoatSpecularIndirect*=vec3(.62,.80,.10);reflectedLight.indirectSpecular*=vec3(.62,.80,.10);';
// body: how bright inside, swirls, veins, edges · live: metres a second it drifts, share of the room's light, own light, lumps
export const GOO = {
  slime: (s) => make('slime', {}, { family: 'slime', after: SOAK, uses: ['flow', 'wear'], body: slime, stretch: [0.4, 1, 0.4], uniforms: { uDeep: rgb('#2b5000'), uMid: rgb('#86b200'), uLight: rgb('#cdee00'), uHot: rgb('#fbff80'), uBody: num(0.33, 0.6, 0.5, 0.75), uLive: num(0.02, 0.42, 0.42, 0.04) } }, s),
  river: (s) => make('river', {}, { family: 'river', uses: ['flow'], body: river, stretch: [1, 1, 1], uniforms: { uDeep: rgb('#2f7d9c'), uMid: rgb('#5fb0d0'), uLight: rgb('#a5dcee'), uHot: rgb('#ffffff'), uBody: num(0.34, 0.75, 0.6, 0.35), uLive: num(0.03, 0.75, 0.25, 0.012) } }, s),
};
