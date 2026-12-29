// The shaders of the slime. `form` bends a vertex: P place, N normal, Q where it lies in the pattern. All in the mesh's own space.
// For everything that has a form of its own: goo() in goo.js. The walls of the basins wear FILM.
export const RINGS = 10; // ripples a pool can have at a time
export const TOUCH = 12; // things that move in it and make a shore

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
export const POOL_V = `uniform float uTime,uCalm;uniform vec4 uField,uRing[${RINGS}];uniform vec2 uAt;uniform sampler2D tBank;${SWELL}
void form(inout vec3 P,inout vec3 N,inout vec3 Q){vec4 f=texture2D(tBank,(P.xz-uField.xy)*uField.zw);vec2 s;float d=max(mix(f.x,f.z,smoothstep(.02,.4,modelMatrix[3].y-f.y)),0.);P.y+=swell(P.xz+uAt,s)*smoothstep(0.,1.8,d)+.07*exp(-d*5.);s=vec2(0.);P.y+=clamp(rings(P.xz,s)*.75,-.28,.2)*smoothstep(0.,.6,d);}`;
export const POOL = `uniform vec3 uDeep,uMid,uLight,uHot;uniform float uCalm,uHigh;uniform vec4 uField,uRing[${RINGS}],uTouch[${TOUCH}];uniform vec2 uAt;uniform sampler2D tBank;${SWELL}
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
export const DRINK =
  'float drunk_=max(clearcoatSpecularIndirect.r,max(clearcoatSpecularIndirect.g,clearcoatSpecularIndirect.b));clearcoatSpecularIndirect*=vec3(.28,.40,.06)/(1.+drunk_*7.);reflectedLight.indirectSpecular*=vec3(.3,.42,.08)/(1.+drunk_*4.);{float c=max(clearcoatSpecularDirect.r,max(clearcoatSpecularDirect.g,clearcoatSpecularDirect.b));clearcoatSpecularDirect*=vec3(1.,1.,.60)*smoothstep(12.,160.,c)*min(1.,2.2/max(c,.01));}{float k=max(reflectedLight.directSpecular.r,max(reflectedLight.directSpecular.g,reflectedLight.directSpecular.b));reflectedLight.directSpecular*=vec3(.30,.40,.10)/(1.+k*2.5);}';
export const FILM = `uniform float uLevel,uTide,uUp;uniform vec3 uGoo;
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
  glow+=goo*(max(wet_,damp)*.66+skin_*(1.-wet_)*.14)+uGoo*lip*.16+uGoo*low*(.10+.22*(1.-ndv))*(1.-wet_);{float k=min(.8,uUp*exp(-max(y,0.)*.75))*(1.-wet_);col*=1.-k;glow+=uGoo*k*.5;}rough=mix(rough,.14,any);coat=mix(coat,1.,any)*(1.-.5*wet_);coatRough=mix(coatRough,.05,any);alpha=max(alpha,max(wet_,damp)*.95);}`;
export const STREAM_V = `uniform float uTime;uniform vec3 uGo,uSide;uniform vec4 uRun,uForm;varying mat3 vTurn;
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
export const DRIP_V = `uniform float uTime,uFlow;attribute vec4 aDrip;attribute vec3 aRoot;
// aDrip: phase, length, radius, seconds a round. position.y 0..1 the strand from top to bottom, 2..3 the drop
void form(inout vec3 P,inout vec3 N,inout vec3 Q){
  float c=fract(uTime/aDrip.w+aDrip.x),L=aDrip.y*uFlow,R=aDrip.z*(.35+.65*uFlow),grow=smoothstep(0.,.62,c),pull=smoothstep(.55,.72,c),off=max(0.,c-.72)*aDrip.w,back=smoothstep(.72,.86,c),l=L*mix(.42+.30*grow+.28*pull,.42,back);vec2 o=P.xz;
  if(P.y<1.5){float v=P.y,neck=mix(1.,.34-.12*pull*(1.-back),smoothstep(0.,.55,v)),tip=1.+.7*smoothstep(.55,.9,v)*(1.-back*.4);float r=R*neck*tip*sqrt(max(0.,1.-pow(smoothstep(.86,1.,v),2.)))*(1.+.35*pow(1.-min(1.,v*3.),2.))*sqrt(max(0.,1.-pow(1.-min(1.,v*7.),2.)));
    P=aRoot+vec3(o.x*r,-v*l+.02+R*.9*(1.-min(1.,v*7.)),o.y*r);N=normalize(vec3(o.x,-smoothstep(.85,1.,v)*2.+.4*(1.-min(1.,v*5.)),o.y));}
  else{float v=P.y-2.,b=v*3.14159,s=R*(.55+.65*grow)*step(.02,uFlow)*(1.-smoothstep(.55,.62,off)),k=off>0.?1.35:1.1;float y=-l+R*.2-(off>0.?L*.45*0.+.5*20.*off*off:0.);if(off>0.)y-=0.;
    P=aRoot+vec3(o.x*s*sin(b)*(1.-.28*cos(b)*k),y+s*k*cos(b)*1.15,o.y*s*sin(b)*(1.-.28*cos(b)*k));N=normalize(vec3(o.x*sin(b),cos(b),o.y*sin(b)));}
  Q=P*.9;}`;
export const CROWN_V = `uniform float uTime;uniform vec4 uCrown;
// uCrown: when, how strong, radius, which one
void form(inout vec3 P,inout vec3 N,inout vec3 Q){float t=(uTime-uCrown.x)/(.34+.14*uCrown.y),a=atan(P.z,P.x),v=P.y,s=N.y;vec2 o=P.xz;if(t<0.||t>1.35){P=N=Q=vec3(0.,-.01,0.);N=vec3(0.,1.,0.);return;}
  float finger=.42+.58*pow(.5+.5*cos(a*7.+uCrown.w+.8*sin(a*2.+uCrown.w)),1.6),up=sin(min(1.,t*.78)*3.14159),H=uCrown.y*.95*up*(.35+.65*mix(1.,finger,smoothstep(.1,.9,v))),R=uCrown.z*(.55+.75*sqrt(min(t,1.4)));
  float r=R+v*v*.42*uCrown.y*min(1.,t*1.6)+s*(mix(.085,.03,v)+.055*smoothstep(.7,.95,v)*finger)*uCrown.y,y=v*H-.03-smoothstep(.8,1.25,t)*.45;P=vec3(o.x*r,y,o.y*r);N=normalize(vec3(o.x*s,-.45*s*v+(1.-abs(s)),o.y*s));Q=P;}`;
export const DROP_V = `uniform float uTime;attribute vec4 aFrom,aGo;attribute vec2 aEnd;
// aFrom: place and when. aGo: speed and size. aEnd: height of the ground, seconds
void form(inout vec3 P,inout vec3 N,inout vec3 Q){float t=uTime-aFrom.w;vec3 at=aFrom.xyz+aGo.xyz*t-vec3(0.,11.*t*t,0.);if(t<0.||t>aEnd.y||at.y<aEnd.x){P=vec3(0.,-99.,0.);return;}
  vec3 v=aGo.xyz-vec3(0.,22.*t,0.);float f=length(v),k=1.+min(1.1,f*.09),r=aGo.w*(.75+.25*sin(t*31.+aFrom.x*9.))*min(1.,t*24.+.35);vec3 d=v/max(f,1e-3);float a=dot(P,d);vec3 p=(P-d*a)*(1./sqrt(k))*(1.-.35*a)+d*a*k;Q=P*.3+aFrom.xyz;N=normalize(P+d*a*(1./k-1.));P=at+p*r;}`;
export const SPLAT_V = `uniform float uTime;attribute vec4 aFrom,aGo;
// aFrom: place and when. aGo: size, seconds, turn, unevenness
void form(inout vec3 P,inout vec3 N,inout vec3 Q){float t=uTime-aFrom.w;if(t<0.||t>aGo.y){P=vec3(0.,-99.,0.);return;}float a=atan(P.z,P.x),r=aGo.x*min(1.,.35+t*9.)*(1.-smoothstep(aGo.y*.55,aGo.y,t));r*=1.+(.22*sin(3.*a+aGo.z)+.17*sin(5.*a+aGo.z*2.3)+.08*sin(9.*a-aGo.z))*length(P.xz);P=aFrom.xyz+vec3(P.x*r,P.y*min(.07,r*.32),P.z*r);Q=P;N=normalize(vec3(N.x*.55,N.y,N.z*.55));}`;
