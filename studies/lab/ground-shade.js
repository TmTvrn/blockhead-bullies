// What the shiny floor shows: the hall mirrored softly, light in the seams, lime around the slime,
// and the melted lip with the green shining through it.
import * as T from 'three';
import { pbr } from '../common/pbr.js';
import { FALL, PUDDLES, SLIME, TILES } from './place.js';

export const MAP = { x: -12, z: -19, w: 27, d: 18 }; // the patch of floor that knows how far the hole and the foam are
export const TILE = 3.32;
const n = (x) => Number(x).toFixed(4);
const TURN = `mat2(${n(Math.cos(TILES))},${n(-Math.sin(TILES))},${n(Math.sin(TILES))},${n(Math.cos(TILES))})`;

// Bends the normal by gB (world space), under the lacquer and in it. Smoother than taking differences between pixels.
const bend = (s) => {
  s.fragmentShader = ('vec3 gB=vec3(0.);\n' + s.fragmentShader).replace(
    'totalEmissiveRadiance+=gG;',
    `{vec3 t_=(viewMatrix*vec4(gB,0.)).xyz;normal=normalize(normal+t_);
    #ifdef USE_CLEARCOAT
    clearcoatNormal=normalize(clearcoatNormal+t_);
    #endif
    }totalEmissiveRadiance+=gG;`,
  );
};
// Little haze hangs down in the pit: it is the green that counts there.
const clear = (s, how) => (s.fragmentShader = s.fragmentShader.replace('outgoingLight=haze(outgoingLight);', `outgoingLight=mix(haze(outgoingLight),outgoingLight,${how});`));
// Where the melted rim is parted: directions seen from the middle of the hole.
const SEAMS = [3.086, -3.007, -2.935, -2.775, -2.678, -1.332, -1.114, -1.05, -0.933, -0.694, -0.465, 2.452, 2.773];
const HALL = `
uniform sampler2D uNear;uniform vec4 uPink;uniform vec4 uToy[4];uniform float uTime;
varying float vLip,vWarm,vTip;
const float cleft[${SEAMS.length}]=float[${SEAMS.length}](${SEAMS.map((x) => n(x)).join(',')});
// The hall in a mirror: where the ray meets the round wall, and what is painted there.
vec3 mirror(vec3 p,vec3 r,float soft){
  vec2 c=p.xz-vec2(0.,-13.);float a=dot(r.xz,r.xz)+1e-4,b=dot(c,r.xz),k=dot(c,c)-19.*19.;
  float t=(-b+sqrt(max(0.,b*b-a*k)))/a;vec3 q=p+r*t;float y=max(0.,q.y),back=smoothstep(4.,-14.,q.z+13.),turn=atan(q.x,-q.z-13.);
  vec3 h=mix(vec3(.05,.025,.065),vec3(.16,.115,.23),smoothstep(0.,11.,y));
  // The lamp's beam and the pale haze it makes.
  float bx=(q.x-.5)/(4.2+y*.12);h+=vec3(.80,.80,1.18)*exp(-bx*bx)*back*(.12+1.15*smoothstep(1.5,10.,y)*(1.-.88*smoothstep(11.,24.,y)))*(.45+.9*n3(vec3(turn*24.,y*.12,3.)));
  // Upright things: vessels and pipes, as long soft streaks.
  float bars=n3(vec3(turn*11.,y*.05,1.))*.65+n3(vec3(turn*31.,y*.09,5.))*.35;h*=.45+1.1*smoothstep(.25,.75,bars);
  h+=vec3(.55,.45,.80)*smoothstep(.66,.8,bars)*.5*smoothstep(12.,3.,y);
  float g=exp(-pow((q.x-(${n(FALL.foot.x - 1)}))/1.5,2.))*back*smoothstep(.5,4.,y);
  g+=.5*exp(-pow((q.x-9.)/3.,2.))*back*smoothstep(6.,9.,y)*smoothstep(15.,10.,y);h+=vec3(.36,.72,.02)*g*.24;
  // Windows and lamps behind the one who looks.
  h+=vec3(.75,.52,.95)*(1.-back)*smoothstep(.55,.8,n3(vec3(turn*3.5,y*.22,9.)))*smoothstep(1.,6.,y)*.6;
  h+=vec3(.95,.90,1.)*smoothstep(.55,1.,r.y)*.05;
  for(int i=0;i<4;i++){vec4 o=uToy[i];if(o.w<=0.)continue;vec2 d=o.xz-p.xz;float l2=dot(r.xz,r.xz)+1e-4,s=dot(d,r.xz)/l2;if(s<0.)continue;
    float off=length(d-r.xz*s),hi=(p.y+r.y*s-o.y)/o.w,w=.36*o.w,bl=.22+s*.22*soft;
    float m=(1.-smoothstep(w-bl,w+bl,off))*(1.-smoothstep(1.-bl*.4,1.+bl*.4,hi))*smoothstep(-.35,.0,hi);
    vec3 tint=i==0?mix(vec3(.02,.015,.03),vec3(.5,.02,.2),smoothstep(.75,1.,hi)):i==3?mix(vec3(.075,.055,.19),vec3(.34,.22,.05),smoothstep(.6,.7,hi)):
      mix(vec3(.03,.05,.24),vec3(.32,.03,.03),smoothstep(.15,.35,hi));
    if(i==3)tint+=vec3(1.6,.75,.25)*exp(-pow((off-w*.95)/.55,2.))*exp(-pow((hi-.80)/.14,2.));
    tint=mix(vec3(dot(tint,vec3(.4,.4,.2))),tint,.5);h=mix(h,tint+h*.35,m*.42);}
  return h;}
vec2 cell_(vec3 p){return (${TURN}*p.xz+vec2(1.39,8.98))/${n(TILE)};}
float lime_(vec3 p){vec2 u=(p.xz-vec2(${n(MAP.x)},${n(MAP.z)}))/vec2(${n(MAP.w)},${n(MAP.d)});vec4 k=texture2D(uNear,u);
  float out_=max(max(abs(u.x-.5),abs(u.y-.5))-.46,0.)*25.;float g=exp(-max(0.,k.r*4.-1.)*1.5)*(1.-min(1.,out_));
  ${PUDDLES.map((o) => `g+=.8*exp(-pow(max(0.,length((p.xz-vec2(${n(o.x)},${n(o.z)}))/vec2(${n(o.rx)},${n(o.rz)}))-.8),1.)*2.6);`).join('')}return g;}
`;
const PAINT = `
  vec2 g2=cell_(p),i2=floor(g2),f2=abs(fract(g2)-.5);float d1=(.5-f2.x)*${n(TILE)},d2=(.5-f2.y)*${n(TILE)};
  // Some tiles are cut in two.
  float half_=h31(vec3(i2,4.));if(half_>.72)d2=min(d2,abs(fract(g2.y)-.52)*${n(TILE)});
  float d0=min(d1,d2),px=length(fwidth(p.xz)),pick=h31(vec3(i2,half_>.72?step(.52,fract(g2.y)):0.));
  float quiet=d1<d2?.30:1.,seam=(1.-smoothstep(.012,.030+px,d0))*min(1.,.045/(.02+px))*quiet,bevel=(1.-smoothstep(.03,.085+px,d0))*quiet;
  float flat_=smoothstep(.7,.95,n.y)*(1.-vLip);
  // Cloudy inside: a second layer that slides under the first as one walks.
  vec3 look=normalize(cameraPosition-p);vec2 deep=p.xz-look.xz/max(.25,look.y)*.22;
  float cloud=fbm(vec3(deep*.55,3.)),wisps=n3(vec3(deep.x*2.2+cloud*2.,deep.y*.8,8.));
  col*=mix(1.,.74+.40*pick,flat_)*(.72+.56*cloud);col=mix(col,col*vec3(1.18,.93,1.2),smoothstep(.45,.7,wisps)*.5);
  float wipe=n3(vec3(p.x*.7+p.z*.25,p.z*2.6-p.x*.4,2.))*.6+n3(vec3(p.x*2.,p.z*9.,6.))*.4;
  rough+=(wipe-.5)*.16*flat_;rough+=smoothstep(.62,.8,fbm(p*1.7+20.))*.14*flat_;
  {vec2 to=(d1<d2?vec2(sign(fract(g2.x)-.5),0.):vec2(0.,1.));float fy=fract(g2.y);if(d1>=d2)to.y=half_>.72&&abs(fy-.52)<(.5-f2.y)?-sign(fy-.52):sign(fy-.5);
    to=to*${TURN};gB.xz+=to*bevel*.16*(1.-vLip*.7)*min(1.,.05/(.02+px));
    vec3 h_=vec3(p.xz*.9,1.);float n0=n3(h_);gB.xz+=(vec2(n3(h_+vec3(.2,0.,0.)),n3(h_+vec3(0.,.2,0.)))-n0)*.10*flat_;}
  col*=1.-seam*.55;
  {float sx=p.x*.98+p.z*.2,sz=p.z*.98-p.x*.2;float k1=sx*9.+n3(vec3(sz*.35,floor(sx*9.),2.))*.7;float j=floor(k1),on=step(.72,n3(vec3(j*2.7,sz*.7,4.)));
    float sc=(1.-smoothstep(.02,.05+px*9.,abs(fract(k1)-.5)))*on*min(1.,.04/(px*9.+.02));col+=vec3(.10,.08,.12)*sc*flat_;gB.x+=sc*.12*flat_;rough+=sc*.1;}
  float pulse=n3(vec3(p.xz*.8,3.));
  glowing+=vec3(.95,.13,.62)*quiet*(1.-smoothstep(.0,.022+px,abs(d0-.040)))*min(1.,.022/(.012+px))*(.03+.30*smoothstep(.4,.8,pulse))*(1.-vLip*.75);
  float foam_=texture2D(uNear,(p.xz-vec2(${n(MAP.x)},${n(MAP.z)}))/vec2(${n(MAP.w)},${n(MAP.d)})).g*2.;
  float inMap=step(${n(MAP.x)},p.x)*step(p.x,${n(MAP.x + MAP.w)})*step(${n(MAP.z)},p.z)*step(p.z,${n(MAP.z + MAP.d)});
  float hug=exp(-foam_*4.5)*inMap*flat_;col*=1.-hug*.75;glowing+=vec3(.55,.17,.02)*exp(-foam_*2.4)*(1.-hug)*inMap*.22*flat_;
  // Where acid is at work.
  col=mix(col,vec3(.30,.55,.05),vWarm*.65);glowing+=vec3(.32,.85,.02)*vWarm*vWarm*(.55+.25*sin(uTime*5.+p.x*3.));rough=mix(rough,.08,min(1.,vWarm*1.4));
  // The lip: clearer, paler, green where it hangs over the slime.
  col=mix(col,vec3(.15,.085,.18)*(.6+.8*cloud),vLip*.85);rough=mix(rough,.10+.08*wipe,vLip);
`;
const LAST = `{
  vec3 nw=inverseTransformDirection(normal,viewMatrix),v=normalize(cameraPosition-vWorld),r=reflect(-v,nw);float nv=clamp(dot(nw,v),0.,1.);
  float fres=.08+.92*pow(1.-nv,3.6);r.y=abs(r.y)*mix(1.,.8+.4*n3(vec3(vWorld.xz*vec2(5.,1.2),1.)),.5);
  float soft=clamp(gR*2.4,.35,1.4);
  vec3 m=mirror(vWorld,normalize(r),soft);
  float open_=1.-vLip;
  m*=vec3(1.30,1.10,1.42);outgoingLight=outgoingLight*mix(1.,.80,open_)+m*fres*mix(.55,1.75,open_)*(1.15-gR);
  float lime=lime_(vWorld);
  outgoingLight+=vec3(.36,.80,.03)*lime*(.05+.30*fres)*open_*(.6+.8*n3(vec3(vWorld.xz*vec2(2.6,.9),4.)));
  // Lavender light from the hall lies on it in long, soft, upright streaks; less of it close by.
  {float far_=smoothstep(10.5,16.,-vWorld.z),sx=vWorld.x/max(4.,-vWorld.z),st=n3(vec3(sx*26.,vWorld.z*.16,2.))*.6+n3(vec3(sx*70.,vWorld.z*.3,7.))*.4;
  outgoingLight*=mix(mix(.70,mix(.28,.98,smoothstep(6.0,9.8,-vWorld.z+.5*min(0.,.5-vWorld.x))),open_),1.,far_);outgoingLight*=mix(vec3(1.),vec3(1.03,.92,.97),(1.-far_)*open_);outgoingLight+=vec3(.165,.120,.205)*open_*far_*(.45+.95*smoothstep(.35,.75,st))*(1.-.45*smoothstep(16.,26.,-vWorld.z));}
  {vec2 b_=${TURN}*vWorld.xz;float fine_=1.-smoothstep(.02,.09,length(fwidth(vWorld.xz)));
  float br=n3(vec3(b_.x*2.2,b_.y*17.,4.))*.6+mix(.5,n3(vec3(b_.x*6.,b_.y*60.,9.)),fine_)*.4;
  outgoingLight*=mix(1.,.86+.28*br,open_)*mix(vec3(1.),vec3(.87,.95,1.02),open_*smoothstep(3.,-4.,vWorld.x)*smoothstep(8.,13.,-vWorld.z))*mix(1.,.90,open_);
  outgoingLight*=1.-.24*open_*smoothstep(-2.6,-1.,vWorld.x)*smoothstep(5.,2.,vWorld.x)*smoothstep(10.5,12.5,-vWorld.z)*(1.-smoothstep(14.,17.,-vWorld.z));
  outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.45,.35,.2))),.22*open_);
  outgoingLight+=vec3(.100,.074,.108)*open_*smoothstep(7.2,9.,-vWorld.z)*(1.-smoothstep(11.,15.,-vWorld.z))*(.65+.5*br)*smoothstep(3.5,.5,vWorld.x);}
  float shaded=0.;
  // The lamp stands in front of us: whoever jumps leaves a soft shadow a little behind him.
  {float dark=0.;for(int i=0;i<4;i++){vec4 o=uToy[i];if(o.w<=0.)continue;float up_=max(0.,o.y);vec2 d=vWorld.xz-o.xz;
    // Him: one wide pool for boots and fist, a smaller one behind it for the head.
    if(i==0){float k=clamp(up_/.9,0.,1.6);vec2 a1=(d-vec2(-.30,-1.50)*k)/mix(vec2(.85,.55),vec2(2.75,1.30),min(k,1.)),a2=(d-vec2(-.80,-3.25)*k)/mix(vec2(.4,.3),vec2(1.15,.95),min(k,1.));
      float s1=1.-smoothstep(.50,1.18,length(a1)),s2=1.-smoothstep(.55,1.16,length(a2));dark=max(dark,max(s1,s2)*(1.-min(.45,max(0.,up_-1.)*.14)));continue;}
    float k=o.w*.52;d+=vec2(up_*.3,up_*1.5+.12*o.w);float w=1.+up_*.35;
    vec2 a1=(d-vec2(.05,.35)*k)/(vec2(.62,.31)*k);dark=max(dark,(1.-smoothstep(.6,1.2*w,length(a1)))*(1.-min(.5,up_*.14)));}
  outgoingLight*=mix(vec3(1.),vec3(.22,.20,.19),dark*open_);shaded=dark;}
  // The walker's headlights: two warm streaks toward the eye. And a thin lime glow round every sole.
  {vec4 o=uToy[3];vec2 e=normalize(cameraPosition.xz-o.xz),q=vWorld.xz-o.xz;float along=dot(q,e),z_=smoothstep(5.8,7.6,along)*exp(-max(0.,along-8.4)*.4)*step(.01,o.w),wob=n3(vec3(vWorld.xz*vec2(3.,7.),2.));
    for(int i=0;i<2;i++){float dx=i==0?-0.90:-1.74,ac=dot(q,vec2(-e.y,e.x))-dx;outgoingLight+=mix(vec3(1.,.50,.14),vec3(1.,.95,.6),exp(-ac*ac*40.))*exp(-ac*ac*15.)*z_*open_*(.25+1.1*wob)*(i==0?.45:.75);}}
  // The pink of the hero, stretched toward the eye.
  vec2 q=vWorld.xz-uPink.xz,e=normalize(cameraPosition.xz-uPink.xz+1e-3);float along=dot(q,e),across=dot(q,vec2(-e.y,e.x)),lift=exp(-abs(uPink.y-vWorld.y)*.8);
  outgoingLight+=vec3(1.,.10,.52)*uPink.w*lift*(1.-.85*vLip)*.7*(1.-shaded*.8)*(.12*exp(-dot(q,q)*.35)+.34*fres*exp(-across*across*1.8)*smoothstep(-.8,.8,along)*exp(-max(0.,along-.8)*.55));
  // The rim of the hole is made of pieces: a seam between each two, and a bright line where the melted part begins.
  float out2=texture2D(uNear,(vWorld.xz-vec2(${n(MAP.x)},${n(MAP.z)}))/vec2(${n(MAP.w)},${n(MAP.d)})).r*4.-1.,in2=step(${n(MAP.x)},vWorld.x)*step(vWorld.x,${n(MAP.x + MAP.w)})*step(${n(MAP.z)},vWorld.z)*step(vWorld.z,${n(MAP.z + MAP.d)});
  {vec2 e=vWorld.xz-vec2(4.6,-10.2);float rr=length(e),px=length(fwidth(vWorld)),on=in2*(1.-smoothstep(.50,.56,out2));
    for(int i=0;i<${SEAMS.length};i++){float d=(e.x*sin(cleft[i])-e.y*cos(cleft[i]));if(dot(e,vec2(cos(cleft[i]),sin(cleft[i])))<0.)continue;
      d+=.05*sin(vWorld.y*5.+float(i));float w=i==5?.055:.016,l=1.-smoothstep(w,w+.02+px*.6,abs(d)),g=exp(-pow((d-w-.035)/(.018+px*.5),2.));
      outgoingLight*=1.-.62*l*on;outgoingLight+=vec3(.55,.47,.62)*g*on*.40;}
    float ln=exp(-pow((out2-.52)/(.016+px*.55),2.))*open_*in2*min(1.,.03/(.012+px));
    outgoingLight+=vec3(.60,.24,.58)*ln*(.05+.9*smoothstep(7.6,6.4,-vWorld.z))*(.35+.5*n3(vec3(vWorld.xz*1.3,7.)));
    // The melted part is a little paler than the tiles.
    outgoingLight=mix(outgoingLight,outgoingLight*1.12+vec3(.022,.014,.026),on*open_);}
  if(vLip>.01){
    // Clear lilac plastic, smoky where it is thick; lime light comes up through it, gathers in every tip and draws its lower edge.
    float dn=-vWorld.y,str=n3(vec3(vWorld.x*4.,vWorld.y*.7,vWorld.z*4.)),st2=n3(vec3(vWorld.x*17.,vWorld.y*1.3,vWorld.z*17.)),st3=n3(vec3(vWorld.x*50.,vWorld.y*2.5,vWorld.z*50.));
    float side_=1.-smoothstep(.55,.90,nw.y),edge2=pow(1.-nv,2.4),under=smoothstep(.10,-.55,nw.y);
    float g_=smoothstep(.12,.95,vTip+(str-.5)*.30);
    vec3 smoke=mix(vec3(.175,.125,.165),vec3(.155,.135,.080),smoothstep(.05,.6,dn))*(.72+.62*str);
    smoke+=vec3(.20,.17,.20)*smoothstep(.66,.82,st2)*.55+vec3(.16,.14,.16)*smoothstep(.72,.86,st3)*.45;
    vec3 green=mix(vec3(.17,.22,.012),vec3(.42,.66,.012),smoothstep(.35,1.,vTip+(st2-.5)*.3))*(.75+.55*str);
    smoke=mix(smoke,green,g_*.80);
    // Dark ring where the wall is seen through its thickness, then the bright skin.
    smoke*=1.-.42*smoothstep(.50,.32,nv)*smoothstep(.08,.24,nv);
    smoke+=mix(vec3(.50,.38,.56),vec3(.66,.84,.05),smoothstep(.05,.30,vTip+dn*.15))*edge2*(.65+.7*str);
    smoke+=vec3(.70,.90,.05)*under*smoothstep(.16,.45,dn)*(.25+.45*smoothstep(.1,.5,vTip));
    smoke+=vec3(.85,1.,.22)*smoothstep(.60,.88,st2*.55+str*.5)*g_*.55;
    // Lamps in the wet skin: a crisp broken line along the shoulder, small ones in the tips.
    vec3 rr=reflect(-v,nw);
    float sh=exp(-pow((nw.y-.66)/.15,2.))*smoothstep(.35,.70,n3(vec3(vWorld.xz*1.7,2.))*.65+st2*.35);
    float gl=smoothstep(.955,.985,dot(rr,normalize(vec3(-.30,.45,.84))))+.7*smoothstep(.965,.99,dot(rr,normalize(vec3(.45,.60,.66))));
    float by_=smoothstep(6.6,10.5,-vWorld.z);vec3 top_=outgoingLight*vec3(.95,.90,.92)*mix(.30,1.,by_)+vec3(.05,.035,.055);
    outgoingLight=mix(outgoingLight,mix(top_,smoke+outgoingLight*.16,side_),vLip);
    outgoingLight+=(vec3(.95,.86,1.08)*sh*.62*mix(.45,1.,by_)+vec3(1.,1.,.90)*gl*.30*smoothstep(.45,.6,st2))*vLip*smoothstep(.1,.5,vLip);
  }
}
`;
export function floorCoat(mist, uniforms) {
  return pbr({
    color: '#3f2d4a', color2: '#654c70', drift: 0.22, grain: 22, height: 0, roughness: 0.2, vary: 0.07, scratches: 0, scale: 1.1,
    grime: 0.3, grimeColor: '#2b2036', dust: 0.08, dustColor: '#a79bc0', coat: 1, clearcoatRoughness: 0.09, envMapIntensity: 0.1,
    head: HALL, paint: PAINT, uniforms, key: 'ground',
    mist: (s) => {
      s.vertexShader = 'attribute float lip,warm;varying float vLip,vWarm,vTip;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vLip=min(lip,1.);vTip=max(0.,lip-1.);vWarm=warm;\n#include <begin_vertex>');
      bend(s);
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', LAST + '#include <opaque_fragment>');
      mist(s);
      clear(s, 'vLip*smoothstep(.1,.5,-vWorld.y)');
    },
  });
}
// Wet walls down to the slime.
export const wallCoat = (mist) =>
  pbr({
    color: '#0b1204', color2: '#141f06', roughness: 0.3, vary: 0.1, scratches: 0, grain: 9, height: 0.003, stretch: [1, 0.2, 1], coat: 0.4, envMapIntensity: 0.16, dust: 0, key: 'wall', side: T.DoubleSide,
    paint: `float w=n3(vec3(p.x*3.,p.y*.35,p.z*3.)),w2=n3(vec3(p.x*9.,p.y*.6,p.z*9.)),h=p.y-(${n(SLIME)});
      col*=.6+.8*w;up=n.y>.7?0.:w*.03+w2*.006;float lit=exp(-max(0.,h)*1.9);
      glowing+=vec3(.12,.24,.0)*lit*(.6+.5*w)+vec3(.16,.34,.01)*smoothstep(.70,.9,w2)*lit*.25;glowing+=vec3(.012,.026,.003)*(.4+w);if(n.y>.7){glowing=vec3(.16,.40,.0)*(.5+w);rough=.12;}`,
    mist: (s) => (mist(s), clear(s, '.85')),
  });
// Open, wet, porous foam. FOAM is its skin alone, for other foam in the lab.
export const FOAM = {
  bend,
  look: { color: '#c4600f', color2: '#d8801f', drift: 0.6, scale: 1.8, grain: 12, height: 0.004, roughness: 0.66, vary: 0.1, scratches: 0, grime: 0.12, grimeColor: '#8a2f06', dust: 0, coat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 0.16, specularIntensity: 0.5 },
  head: `
      // Bubbles cut open by the skin: distance to the nearest center, and its size.
      // Gives the slope of the pit's wall and its depth.
      vec4 pores(vec3 p,float k,float much){p*=k;vec3 i=floor(p),f=fract(p);vec4 d=vec4(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),c=i+g;
        if(h31(c+.5)>much)continue;vec3 o=f-g-.2-.6*vec3(h31(c+7.),h31(c+13.),h31(c+29.));float r=.16+.30*h31(c+41.),l=length(o),w=1.-smoothstep(r*.5,r,l);
        if(w>d.w){float e=smoothstep(r*.45,r*.7,l)*(1.-smoothstep(r*.8,r*1.15,l));d=vec4(-o/max(l,1e-3)*e,w);}}return d;}`,
  paint: `float fade=1.-smoothstep(.012,.035,length(fwidth(p)));vec3 wob=p+n3(p*3.)*.12;
      // Pores: a few large open ones, many small, and a fine crumb.
      vec4 a=pores(wob,3.4,.34),b=pores(p*1.03+5.,8.5,.62)*smoothstep(.15,.45,mid+.1),c=fade>0.?pores(p+11.,21.,.62)*fade:vec4(0.);
      float lump=fbm(p*2.4+2.);vec3 eye_=normalize(cameraPosition-p);
      col*=(.80+.36*lump);
      vec3 bump=a.xyz*.10+b.xyz*.12+c.xyz*.22;
      vec3 s1=p*7.,s2=p*31.;float z1=n3(s1),z2=n3(s2);bump-=(vec3(n3(s1+vec3(.3,0,0)),n3(s1+vec3(0,.3,0)),n3(s1+vec3(0,0,.3)))-z1)*.12+(vec3(n3(s2+vec3(.3,0,0)),n3(s2+vec3(0,.3,0)),n3(s2+vec3(0,0,.3)))-z2)*.22*fade;
      gB+=(bump-n*dot(bump,n))*(.3+.7*smoothstep(.1,.6,dot(n,eye_)));
      float pit_=min(1.,a.w*.85+b.w*.60+c.w*.42);col*=mix(vec3(1.),vec3(.66,.38,.20),pit_);rough+=pit_*.25;
      float deep=tucked;col*=mix(vec3(1.),vec3(.52,.22,.08),deep*.72);
      // Light from above: tops pale and rosy, shoulders with a broad wet shine that the crumb breaks up, fronts deep and warm.
      glowing+=vec3(1.,.62,.36)*smoothstep(.55,.75,n3(p*vec3(17.,11.,17.)+3.)*.6+n3(p*47.)*.4)*smoothstep(-.1,.5,n.y)*.16*(1.-deep);
      float up_=smoothstep(.25,1.,n.y),crumb=n3(p*vec3(26.,44.,26.))*.6+n3(p*61.)*.4,wet=smoothstep(.34,.72,fbm(p*vec3(3.,6.,3.)+4.)),
        shoulder=smoothstep(mix(.30,.0,smoothstep(1.,.45,p.y)),.66,n.y)*(1.-smoothstep(.90,1.,n.y));
      glowing+=vec3(.03,.018,.016)*(1.-deep*.6);
      glowing+=vec3(1.,.70,.56)*shoulder*(.10+.62*wet*smoothstep(.25,.75,crumb))*(1.-pit_*.8)*(1.-deep)*.62;
      glowing+=vec3(1.,.80,.74)*shoulder*wet*smoothstep(.62,.80,crumb)*.42*(1.-pit_);
      glowing+=vec3(1.,.60,.42)*up_*(.045+.10*wet*crumb);
      // Light that has wandered through.
      float thin=pow(1.-clamp(dot(n,eye_),0.,1.),2.2);
      glowing+=vec3(.70,.24,.05)*thin*.34*(1.-deep)+vec3(.46,.165,.040)*(.65+.45*lump)*smoothstep(-.35,.75,p.y)*(1.-deep*.7)*(1.-pit_*.45);`,
};
export const foamCoat = (mist, uniforms) =>
  pbr({
    ...FOAM.look, uniforms, key: 'foam', head: 'uniform vec4 uGive[5];' + FOAM.head, paint: FOAM.paint,
    mist: (s) => {
      s.vertexShader = 'attribute float loaf;uniform vec4 uGive[5];\n' + s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {vec4 k=uGive[int(loaf+.5)];vec2 q=position.xz-k.xy;float w=exp(-dot(q,q)*.55),u=smoothstep(0.,1.,position.y);transformed.y-=k.z*w*u;transformed.xz+=q*k.z*.22*w*(1.-u);}`,
      );
      bend(s);
      // Lit from above: the tops glow, the fronts sink into a deep, warm orange.
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{float t_=smoothstep(.45,1.0,normalize(vN).y),low_=smoothstep(-.35,-.15,(vP.z+6.49)+.79*(vP.x+2.2)),g_=smoothstep(0.,1.1,vP.y+low_*.45);outgoingLight*=mix(vec3(.66,.54,.34)*mix(.52,1.18+.5*low_,g_),vec3(1.10,1.10,1.12),t_);outgoingLight+=vec3(.05,.035,.04)*t_;}\n#include <opaque_fragment>`);
      mist(s);
    },
  });
