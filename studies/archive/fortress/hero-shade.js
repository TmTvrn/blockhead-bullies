// Light on the hero of the opening picture, worked out for the eye of its camera: a soft key from the upper left,
// peach light around every edge from the bulbs behind him, violet from the dusk above, pink from the floor and his horn.
import * as T from 'three';
import { NOISE } from '../common/pbr.js';
import { SKIN } from './hero-head.js';
import { LOOK } from './hero-fists.js';

const VERTEX = `attribute vec2 pix;attribute vec3 info;uniform vec2 uLive;centroid varying vec3 vN;centroid varying vec2 vP,vU;centroid varying vec3 vI;
void main(){vN=normal;vP=pix;vU=uv;vI=info;vec3 p=position;p.y+=uLive.x*info.z;p.x+=uLive.y*info.z*info.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const COMMON = `centroid varying vec3 vN;centroid varying vec2 vP,vU;centroid varying vec3 vI;${NOISE}
float lobe(vec3 n,vec3 h,float w){vec3 d=n-h;return exp(-dot(d,d)/(w*w));}
float ramp(float a,float b,float x){return smoothstep(a,b,x);}
float at(vec2 c,vec2 r,float a){vec2 d=vP-c;d=vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a))/r;return exp(-dot(d,d));}
`;
export const solidPaint = (skin, relief) =>
  new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { tSkin: { value: skin }, tFist: { value: relief }, uLive: { value: new T.Vector2() } },
    vertexShader: VERTEX,
    fragmentShader: `uniform sampler2D tSkin,tFist;${COMMON}
const vec3 KEY=vec3(-.16,.50,.85);
vec3 rimColor(vec3 n){ // peach all round, nearly white on top, red below
  vec3 c=mix(vec3(.93,.42,.37),vec3(1.,.63,.45),ramp(-.3,.5,n.x));
  return mix(c,vec3(1.,.88,.82),ramp(.25,.85,n.y));}
vec3 black(vec3 n,float key){
  vec3 c=mix(vec3(.080,.042,.046),vec3(.095,.066,.094),ramp(-.35,.55,n.y));
  c=mix(c,vec3(.28,.21,.32),ramp(.62,.98,n.y)*.8);
  // The warm wall behind, low at the sides.
  float side=1.-n.z;c+=vec3(.36,.17,.12)*side*side*ramp(-.9,.1,n.y)*.55*(.45+.55*ramp(-.2,.6,abs(n.x)));
  c+=vec3(.17,.09,.12)*lobe(n,KEY,.34)*key*.4;
  return c;}
vec3 white(vec3 n,float ao){
  vec3 c=mix(vec3(.52,.32,.32),vec3(.665,.51,.545),ramp(-.78,.0,n.y));
  c=mix(c,vec3(.86,.69,.70),ramp(.05,.80,n.y));
  float open=mix(ramp(.10,.55,ao),ramp(.72,.97,ao),ramp(-.15,.2,n.y)),e=ramp(.80,.12,n.z)*open;
  vec3 w=mix(vec3(.84,.46,.37),vec3(.98,.70,.58),ramp(-.6,.1,n.y));w=mix(w,vec3(1.,.94,.85),ramp(.0,.65,n.y+abs(n.x)*.25));
  c=mix(c,w,e*e*.95);
  c=mix(c,vec3(1.02,.955,.91),lobe(n,vec3(-.74,.46,.48),.42)*open*.9*step(vP.x,200.));c=mix(c,vec3(.98,.80,.71),lobe(n,vec3(.72,.40,.55),.45)*open*.75*step(200.,vP.x));
  c+=vec3(1.,.90,.88)*lobe(n,KEY,.30)*.08;
  // Light sinks in: folds turn a warm brown, not grey.
  return c*mix(vec3(.40,.27,.27),vec3(1.),ramp(.15,.90,ao));}
void main(){
  vec3 n=normalize(vN);if(n.z<0.)n.z=-n.z;int k=int(vI.x+.5);float ao=vI.y,rim=ramp(.40,.10,n.z);vec3 c;
  float cloud=fbm(vec3(vP*.09,float(k)));
  if(k==4){ // the head
    vec4 s=texture2D(tSkin,vec2((vP.x-${SKIN.x}.)/${SKIN.w}.,1.-(vP.y-${SKIN.y}.)/${SKIN.h}.));
    c=mix(vec3(.095,.048,.056),vec3(.10,.075,.105),ramp(-.35,.6,n.y));c*=.92+.16*cloud;
    c=c*(1.-s.a)+s.rgb;
    float r=ramp(.30,.09,n.z),top=ramp(.2,.8,n.y);
    vec3 w=mix(vec3(.90,.40,.36),vec3(.92,.56,.44),ramp(0.,.6,n.x));w=mix(w,vec3(1.,.86,.80),top*(1.-ramp(.35,.62,n.x)));w=mix(w,vec3(.62,.48,.56),top*ramp(.45,.65,n.x)*.8);
    c=mix(c,w,r*.92);
  }else if(k==0){ // black vinyl
    c=black(n,step(880.,vP.y));
    // Boots and legs: long lights where the painter put them, pink from the horn on the left toe.
    vec3 l=vec3(1.,.72,.50)*(.85*at(vec2(321.5,898.),vec2(8.5,2.6),.72)+.8*at(vec2(133.,899.),vec2(8.,1.5),-1.0)+.6*at(vec2(203.5,906.),vec2(9.,2.4),1.25)+.75*at(vec2(289.,876.),vec2(9.,2.),1.02)+.5*at(vec2(162.,868.),vec2(7.,1.5),-.95));
    float toe=step(.95,vI.y);l+=vec3(1.,.80,.84)*toe*(at(vec2(162.,893.),vec2(2.8,2.8),0.)+.22*at(vec2(162.,893.),vec2(8.,7.),0.)+.8*at(vec2(270.8,902.),vec2(2.6,2.6),0.)+.18*at(vec2(271.,902.),vec2(9.,8.),0.)+.35*at(vec2(292.4,903.),vec2(.8,8.),.12));
    l+=toe*vec3(.95,.12,.42)*(.62*at(vec2(162.,880.),vec2(18.,2.8),.02)+.25*at(vec2(150.,889.),vec2(16.,7.),-.6));
    l+=vec3(.9,.85,.9)*(.55*at(vec2(180.,869.5),vec2(3.,1.2),.3)+.8*at(vec2(270.5,878.),vec2(1.8,1.6),0.)+.6*at(vec2(275.,890.5),vec2(4.,.9),-.08)+.6*at(vec2(265.5,872.),vec2(3.,.8),1.));
    if(vP.y<835.){c=mix(vec3(.17,.11,.12),vec3(.40,.27,.25),ramp(.5,.95,n.y));l=vec3(.75,.38,.24)*(at(vec2(266.,827.),vec2(3.,5.),0.)*.7+.4*at(vec2(277.,827.),vec2(2.,5.),0.))+vec3(.30,.28,.38)*at(vec2(232.,824.),vec2(22.,2.),.03);rim*=.7;}
    c+=l;c=mix(c,rimColor(n),rim*.88);
  }else if(k==1){ // the fists
    ${LOOK}vec3 f=texture2D(tFist,q).xyz;n.xy=f.xy*2.-1.;n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));ao=f.z;
    c=white(n,ao);
    vec3 l=vec3(1.,.93,.91)*(.60*at(vec2(334.5,820.5),vec2(3.,2.),-.7)+.20*at(vec2(334.,821.),vec2(7.,4.),-.6)+.7*at(vec2(111.8,798.8),vec2(3.,1.4),-.3)+.7*at(vec2(102.,831.),vec2(1.3,1.1),0.)+.6*at(vec2(91.,834.6),vec2(1.9,1.1),-.3)+.7*at(vec2(148.2,824.3),vec2(1.1,1.1),0.)+.45*at(vec2(370.5,844.5),vec2(1.4,1.),.6)+.28*at(vec2(357.,806.),vec2(7.,3.),0.)+.32*at(vec2(380.,821.),vec2(7.,2.),.9)+.3*at(vec2(391.,810.),vec2(1.),0.));
    l+=vec3(.20,.10,.09)*at(vec2(388.,832.),vec2(12.,20.),0.);
    c*=.965+.07*cloud;c+=l*ramp(.3,.9,ao);
    vec3 w=mix(vec3(1.,.56,.42),vec3(1.,.70,.56),ramp(-.6,.0,n.y));w=mix(w,vec3(1.,.97,.90),ramp(.0,.55,n.y+abs(n.x)*.2));
    c=mix(c,w,ramp(.38,.13,n.z)*.92*mix(ramp(.10,.55,ao),ramp(.72,.97,ao),ramp(-.15,.2,n.y)));
  }else if(k==2){ // pink enamel
    float low=ramp(842.,882.,vP.y)*step(170.,vP.x)*step(vP.x,290.)*step(835.,vP.y);
    c=mix(vec3(.42,.0,.17),vec3(.90,.02,.40),ramp(-.6,.40,n.y));c=mix(c,vec3(1.,.08,.50),ramp(.25,.75,n.y));c+=vec3(1.,.75,.82)*lobe(n,vec3(-.1,.80,.60),.20)*.25;
    if(vP.x>170.&&vP.x<290.&&vP.y>835.){ // the bowl
      float x=(vP.x-229.)/51.;c=mix(vec3(.60,.012,.26),vec3(.84,.04,.36),ramp(.45,1.,-x));c=mix(c,vec3(.88,.05,.33),ramp(.66,1.,x));{float q=vP.y-840.,d=vP.x-200.-q*q*.0105;c*=1.-.32*exp(-d*d*2.5);c+=vec3(.09,.01,.04)*exp(-(d-1.2)*(d-1.2)*2.5);}c*=mix(1.05,.55,ramp(.12,.95,-n.y));c=mix(c,vec3(.52,.05,.16),ramp(.80,.98,-n.y)*.6);
      c+=vec3(1.,.42,.58)*(1.-ramp(840.3,842.4,vP.y-x*1.6))*.38+vec3(.32,.05,.16)*at(vec2(268.,843.5),vec2(5.,1.),0.);c*=.95+.1*cloud;rim*=.85;c=mix(c,vec3(.98,.24,.36),rim*.7);
    }else c=mix(c,vec3(.95,.12,.42),rim*.45)+vec3(1.,.80,.88)*(.8*at(vec2(122.,784.),vec2(3.,1.2),.3)+.8*at(vec2(323.5,807.),vec2(5.,1.2),-.8)+.8*at(vec2(340.,798.),vec2(2.2,1.2),0.));
  }else if(k==3){ // screws
    c=mix(vec3(.46,.29,.25),vec3(.70,.55,.55),ramp(-.4,.3,n.y));c=mix(c,vec3(1.,.93,.90),ramp(.22,.62,n.y-n.x*.25));c=mix(c,vec3(.95,.62,.36),ramp(.35,.75,n.x-n.y*.3)*.8);c*=.78+.25*cloud;
  }else if(k==5){c=vec3(.050,.018,.026);
  }else if(k==6){ // white rubber: the soles and the band
    float band=step(vP.y,850.);
    c=mix(vec3(.61,.44,.46),vec3(.90,.66,.58),ramp(.45,.98,abs(n.x)));c=mix(c,vec3(.90,.74,.71),band*ramp(.2,.9,-n.x)*.8);c+=band*vec3(.07,.05,.04);c+=band*vec3(.23,.21,.20)*ramp(.9,.0,abs(n.x));c=mix(c,vec3(.93,.80,.77),ramp(.45,.9,n.y));
    c=mix(c,vec3(.30,.15,.13),ramp(-.28,-.85,n.y));c*=.95+.10*cloud;c+=vec3(.25,.2,.2)*(at(vec2(154.,924.),vec2(2.,.8),0.)+at(vec2(205.,831.),vec2(1.5,1.5),0.));
    c=mix(c,vec3(1.,.82,.72),ramp(.34,.08,n.z)*.75*ramp(-.7,-.1,n.y));
  }else if(k==7){ // the collar
    float e=vU.y;c=mix(vec3(.84,.012,.38),vec3(.54,.02,.24),ramp(688.,722.,vP.y));
    c=mix(c,vec3(1.,.30,.62),ramp(.40,.5,e)*(1.-ramp(.52,.68,e))*.0);
    // Rings of the mesh: 1 the edge, 2 to 3.5 the lip, 5 the plate.
    e*=11.;c=mix(c,mix(vec3(.93,.05,.42),vec3(.80,.03,.38),ramp(690.,728.,vP.y)),1.-ramp(3.,4.6,e));
    float lip=exp(-pow((e-3.3)/.9,2.));c=mix(c,mix(vec3(1.,.62,.86),vec3(.95,.12,.48),ramp(690.,728.,vP.y)),lip*.95*ramp(136.,150.,vP.x));
    c=mix(c,vec3(.45,.0,.2),1.-ramp(.7,1.4,e));
  }else if(k==8){ // the cuffs, light and dark by turns around the ring
    float a=vU.x;vec3 q=vec3(1.14,.97,.84);
    q=mix(q,vec3(.78,.57,.57),ramp(.10,.19,a));q=mix(q,vec3(1.,.90,.92),ramp(.24,.33,a));q=mix(q,vec3(.43,.33,.40),ramp(.36,.44,a));q=mix(q,vec3(.27,.19,.23),ramp(.50,.60,a));
    q=mix(q,vec3(.22,.12,.11),ramp(.66,.74,a));q=mix(q,vec3(.62,.38,.20),ramp(.80,.86,a));q=mix(q,vec3(.40,.20,.11),ramp(.88,.93,a));q=mix(q,vec3(.92,.58,.28),ramp(.94,.99,a));
    float br=n3(vec3(vU.y*26.,a*3.,1.));c=q*(.90+.2*br);
    c=mix(c,vec3(1.,.86,.72),ramp(.84,.96,vU.y)*mix(.95,.75,a));c*=mix(.55,1.,ramp(.12,.34,vU.y));
  }else{ // the spring
    float y=n.y,x=(vP.x-230.)/30.;c=mix(vec3(.19,.08,.065),vec3(.34,.18,.14),ramp(-.05,.25,y));
    c=mix(c,mix(vec3(1.05,.76,.60),vec3(.93,.83,.92),ramp(.8,.1,abs(x))),exp(-pow((y-.40)/.22,2.)));c=mix(c,vec3(.60,.35,.24),ramp(.72,.95,y));
    c=mix(c,vec3(.80,.47,.28),ramp(-.62,-.85,y)*.8);c+=vec3(.9,.8,.75)*(at(vec2(202.,797.),vec2(2.,2.),0.)+at(vec2(201.,810.),vec2(2.,2.),0.))*.5*ramp(.0,.4,y);
    c=mix(c,vec3(.98,.66,.38),ramp(.70,1.0,x)*ramp(-.2,.4,y)*.6);c*=(.92+.3*n3(vec3(vP*.35,2.)))*mix(.7,1.,ramp(781.,789.,vP.y));
    // The far side of the coil lies in the shade.
    c*=mix(vec3(.62,.50,.48),vec3(1.),ramp(.3,.7,vI.y));
  }
  // A little dust and grain, as on a real toy.
  c=mix(c,vec3(.52,.36,.36),.015);
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`,
  });
// Clear resin with light inside.
export const resinPaint = (uLive) =>
  new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { uLive },
    vertexShader: VERTEX,
    fragmentShader: `${COMMON}
float line(float x,float a,float w){float d=(x-a)/w;return exp(-d*d);}
void main(){vec3 n=normalize(vN);float s=vU.y,a=-cos(vU.x*6.28318),e=1.-abs(a);
  // a: -1 at the outer edge, 1 at the inner one; e: how far from an edge. s: 0 at the tip, 1 at the root.
  vec2 h=vP-vec2(149.,656.),g=vec2(dot(h,vec2(.66,.75)),dot(h,vec2(-.75,.66)));
  float bend=g.y+g.x*g.x*.004,grain=n3(vec3(bend*.5,g.x*.03,1.))*.6+n3(vec3(bend*1.4,g.x*.05,4.))*.4,cloud=fbm(vec3(vP*.03,2.));
  vec3 c=mix(vec3(.92,.095,.455),vec3(.96,.05,.45),ramp(.10,.55,s));
  c=mix(c,vec3(.92,.045,.42),ramp(-.25,-.6,a)*ramp(.2,.4,s)*(1.-ramp(.7,.95,s))*.8);
  c=mix(c,vec3(1.,.145,.60),line(a,.45,.42)*ramp(.25,.55,s)*.8);
  // The heart: light that comes up from the root.
  c=mix(c,vec3(1.,.27,.76),.95*exp(-dot(g/vec2(44.,24.),g/vec2(44.,24.))));
  c=mix(c,vec3(.98,.46,.90),.70*exp(-dot(g/vec2(29.,14.),g/vec2(29.,14.)))*(.7+.6*grain));
  c=mix(c,vec3(1.,.93,.98),clamp(exp(-dot(g/vec2(13.,4.2),g/vec2(13.,4.2)))*(.75+.5*grain),0.,1.)*.96);
  c=mix(c,vec3(1.,.80,.95),.55*exp(-pow((g.y+1.5+g.x*g.x*.003)/1.7,2.))*ramp(-52.,-18.,g.x)*ramp(16.,2.,g.x));
  // Down at the root it is deep and red.
  c=mix(c,vec3(.87,.015,.39),ramp(0.,1.,clamp((vP.x-161.)/10.+(vP.y-690.)/34.,0.,1.))*ramp(646.,680.,vP.y)*.85);
  c=mix(c,vec3(1.,.06,.52),line(vP.y,712.,8.)*.5);
  c*=.95+.09*cloud;c+=(grain-.5)*.05*exp(-dot(h,h)/900.);
  // Folds inside, along the grain.
  c=mix(c,vec3(1.,.42,.72),line(a,-.14-.18*ramp(.55,.8,s),.032)*ramp(.04,.12,s)*(1.-ramp(.66,.8,s))*.68);
  c=mix(c,vec3(1.,.10,.60),line(a,-.05-.16*ramp(.55,.8,s),.09)*ramp(.08,.3,s)*(1.-ramp(.66,.8,s))*.6);
  c=mix(c,vec3(1.,.66,.88),line(a,.60,.03)*ramp(.55,.63,s)*(1.-ramp(.72,.82,s))*.7);
  c=mix(c,vec3(1.,.42,.74),line(a,-.80,.028)*ramp(.52,.62,s)*(1.-ramp(.88,.97,s))*.6);
  // Bright skin. Peach on the inner side, where the wall of bulbs shines in.
  c=mix(c,vec3(1.,.46,.52),line(a,.80,.13)*ramp(.05,.15,s)*(1.-ramp(.5,.62,s))*.72);
  c=mix(c,vec3(1.,.36,.52),line(a,-.80,.12)*ramp(.05,.15,s)*(1.-ramp(.34,.5,s))*.62);
  float w=.030+.03*(1.-ramp(0.,.2,s));
  c=mix(c,vec3(1.,.34,.74),ramp(.09,.02,e)*.85);
  c=mix(c,vec3(1.,.86,.93),line(e,.095,w*1.2)*step(0.,a)*ramp(.02,.08,s)*.95);
  c=mix(c,vec3(1.,.82,.90),line(e,.045,w)*step(a,0.)*(1.-ramp(.40,.62,s))*ramp(.0,.012,s)*.95);
  // It melts into its collar.
  c=mix(c,vec3(.84,.012,.38),ramp(.86,1.,s)*ramp(-.80,-.35,a)*ramp(.98,.80,a)*.95);
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`,
  });

// What the horn's glow does to the air around it, and the dark the boots leave on the wet floor.
export const airPaint = () =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    vertexShader: 'attribute vec2 pix;varying vec2 vP;void main(){vP=pix;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    // Light is added where alpha is 0, dark is laid over where it is not.
    fragmentShader: `varying vec2 vP;float at(vec2 c,vec2 r,float a){vec2 d=vP-c;d=vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a))/r;return exp(-dot(d,d));}
    void main(){vec4 o=vec4(0.);
      if(vP.y<860.){o.rgb=vec3(.30,.06,.04)*at(vec2(78.,600.),vec2(40.,62.),.1)+vec3(.14,.01,.03)*at(vec2(110.,680.),vec2(26.,40.),-.7)+vec3(.13,.02,.04)*at(vec2(160.,590.),vec2(26.,60.),-.5);
        o.rgb*=smoothstep(10.,40.,vP.x)*smoothstep(490.,530.,vP.y);}
      else{float a=.55*max(at(vec2(167.,940.),vec2(50.,5.),0.),at(vec2(289.,951.),vec2(58.,5.),0.));a=max(a,.22*at(vec2(226.,962.),vec2(20.,40.),0.));a*=smoothstep(1010.,985.,vP.y);
        o=vec4(vec3(.20,.09,.15)*a,a);
        // His glow on the wet floor beside the boots.
        vec3 l=vec3(.42,.08,.18)*at(vec2(110.,972.),vec2(20.,60.),0.)+vec3(.30,.10,.11)*at(vec2(84.,912.),vec2(56.,26.),0.)+vec3(.28,.13,.13)*at(vec2(222.,909.),vec2(18.,20.),0.)+vec3(.32,.14,.18)*at(vec2(378.,930.),vec2(30.,38.),0.);
        o.rgb+=l*smoothstep(866.,884.,vP.y)*smoothstep(1023.,1000.,vP.y)*smoothstep(20.,50.,vP.x)*smoothstep(440.,410.,vP.x);}
      gl_FragColor=o;}`,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
  });
