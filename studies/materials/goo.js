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
// Bubbles hang below the skin, in loose groups, most of them small and a few large. Drawn round to the eye, not flat on the water:
// a clear body, a thin ring that is bright towards the light and dark away from it, and one spark.
vec2 away_;float squash_;
vec2 bubble(vec3 into,float size,float seed,float few){vec2 q=(aA+vec2(dot(into,LA),dot(into,CA)))/size,i=floor(q);vec3 r=fract(sin(vec3(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(419.2,371.9)))+seed)*43758.5453);
  float group=sin(i.x*.61+seed+1.7*sin(i.y*.43))*sin(i.y*.53+1.3*sin(i.x*.37+seed)),R=.04+.13*r.z*r.z*r.z,a=px/size/R;if(group<-.38||r.x+r.y>few||a>.7)return vec2(0.);
  vec2 d=q-i-.5-(r.xy-.5)*.30;float y=dot(d,away_)*squash_/R,x=dot(d,vec2(away_.y,-away_.x))/R,g=length(vec2(x,y)),in_=1.-smoothstep(1.-a,1.+a,g),ring=smoothstep(.78,.95,g)*in_,lit=smoothstep(-.7,.9,y*.8-x*.5);
  return vec2(in_*.07+ring*(.25+.9*lit)+1.5*(1.-smoothstep(.10,.22+a,length(vec2(x+.38,y-.42)))),ring*(1.-lit))*(1.-smoothstep(.3,.7,a));}
void body(){
  vec3 into=refract(-e,n,.72);into/=max(.3,-dot(into,n));into-=n*dot(into,n);vec2 run=vec2(uTime*uLive.x,0.);
  vec4 s=flow_(vec2(.42,1.15),run,vec3(0.));vec3 lumps=slope;
  vec4 a=flow_(vec2(.36,1.05),run*.8+vec2(.31,.17),into*.10),b=flow_(vec2(.17,.43),run*.6+(a.ba-.5)*.5,into*.30);
  // the attribute edge of the water is its nearness to a bank: shallow and clear there, deeper blue in the middle.
  float bank=smoothstep(.0,.9,vEdge),up=smoothstep(.5,.9,abs(n.y)),busy=smoothstep(.44,.60,b.b*.65+a.a*.35);
  // Light on the bottom: threads that break off, knots where two of them meet, and calm water between.
  float one=thread(a.a+(b.b-.5)*.55,.022)*smoothstep(.42,.60,s.a),two_=thread(b.a+(a.b-.5)*.5,.018)*smoothstep(.45,.60,a.b),wide=thread(a.b+(b.a-.5)*.5,.07);
  float net=busy*(one*.75+two_*.75+wide*.18)+(one+.25)*(two_+wide*.5)*busy*1.3;
  float light=uBody.x+((a.b-.5)*.6+(b.b-.5)*1.1)*uBody.y+net*uBody.z+bank*.27;
  // Small sparks where the ripples stand towards the light.
  float lift_=s.b+(a.a-.5)*.9,spark=up*smoothstep(.60,.67,lift_)*(1.-.75*smoothstep(.68,.78,lift_))*smoothstep(.50,.62,a.b);light+=spark*.5*(.2+busy)*(1.-bank*.7);
  vec3 t=e-n*dot(e,n);away_=-normalize(vec2(dot(t,LA),dot(t,CA))+1e-5);squash_=max(ndv,.42);
  vec2 o=up>.5?bubble(into*.05,.38,3.,1.45)+bubble(into*.16,.21,8.,1.05)*.75:vec2(0.);
  vec3 c=mix(mix(uDeep,uMid,smoothstep(0.,.42,light)),uLight,smoothstep(.36,.82,light));c=mix(c,uHot,smoothstep(.78,1.2,light));c=mix(c,uLight,pow(1.-ndv,3.)*uBody.w);
  c=mix(c,c*.55,sat(o.y*.8));c+=uHot*o.x*.6;
  col=c*uLive.y;glow=c*uLive.z;rough=.09;coat=1.;coatRough=.045;bump=lumps*uLive.w;skin=bump;
}`;
// What slime mirrors is stained by it: only lamps stay white.
const SOAK = 'clearcoatSpecularIndirect*=vec3(.62,.80,.10);reflectedLight.indirectSpecular*=vec3(.62,.80,.10);';
// body: how bright inside, swirls, veins, edges · live: metres a second it drifts, share of the room's light, own light, lumps
export const GOO = {
  slime: (s) =>
    make(
      'slime',
      {},
      {
        family: 'slime',
        after: SOAK,
        uses: ['flow', 'wear'],
        body: slime,
        stretch: [0.4, 1, 0.4],
        uniforms: {
          uDeep: rgb('#2b5000'),
          uMid: rgb('#86b200'),
          uLight: rgb('#cdee00'),
          uHot: rgb('#fbff80'),
          uBody: num(0.33, 0.6, 0.5, 0.75),
          uLive: num(0.02, 0.36, 0.78, 0.04),
        },
      },
      s,
    ),
  river: (s) =>
    make(
      'river',
      {},
      {
        family: 'river',
        uses: ['flow'],
        body: river,
        stretch: [1, 1, 1],
        uniforms: {
          uDeep: rgb('#3585ac'),
          uMid: rgb('#6db8d6'),
          uLight: rgb('#a9e3f5'),
          uHot: rgb('#ffffff'),
          uBody: num(0.38, 0.75, 0.62, 0.35),
          uLive: num(0.03, 0.6, 0.42, 0.01),
        },
      },
      s,
    ),
};
