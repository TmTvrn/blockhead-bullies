// The hero's head as he flies at us in the picture: one smooth ball of black vinyl. Seams, eyes and mouth are
// worked out in pixels of the picture, the brow and the seams bend the light, screws and the disc at the side are solid.
import * as T from 'three';
import { NOISE } from '../common/pbr.js';
import { mist } from './mist.js';

const n1 = (x) => Number(x).toFixed(3);
const list = (p) => `vec2[${p.length}](${p.map(([x, y]) => `vec2(${n1(x)},${n1(y)})`).join(',')})`;
const smooth = (p, n) => {
  const c = new T.CatmullRomCurve3(p.map(([x, y]) => new T.Vector3(x, y, 0)));
  return Array.from({ length: n }, (_, i) => { const q = c.getPoint(i / (n - 1)); return [q.x, q.y]; });
};
const BROW = smooth([[628, 243], [636, 237.5], [646, 235], [658, 236], [673, 240], [690, 250], [704, 263], [720, 281], [733, 296], [739, 300.5], [746, 302], [752, 301], [760, 293], [772, 278], [782, 262], [789, 250.5], [796, 247], [803, 251], [809, 263]], 26);
const RING = smooth([[604, 274], [607, 254], [616, 231], [631, 210], [654, 192.5], [680, 183], [712, 180]], 11),
  LOW = smooth([[612, 326], [621, 338], [634, 351], [648, 363]], 5),
  MID = smooth([[726, 189], [736, 208], [742, 230], [745.5, 262], [746, 302]], 7);

const HEAD = `
varying vec3 vO;varying mat3 vTo;uniform vec4 uCam;uniform float uLid;
const vec2 brow[${BROW.length}]=${list(BROW)};
const vec2 ringA[${RING.length}]=${list(RING)};const vec2 lowA[${LOW.length}]=${list(LOW)};const vec2 midA[${MID.length}]=${list(MID)};
vec3 near_(vec2 p,vec2 a,vec2 b,vec3 best){vec2 d=b-a,q=p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.);float l=length(q);return l<best.x?vec3(l,q/max(l,1e-3)):best;}
vec3 seams(vec2 p){vec3 b=vec3(99.,0.,0.);
  for(int i=0;i<${RING.length - 1};i++)b=near_(p,ringA[i],ringA[i+1],b);for(int i=0;i<${LOW.length - 1};i++)b=near_(p,lowA[i],lowA[i+1],b);for(int i=0;i<${MID.length - 1};i++)b=near_(p,midA[i],midA[i+1],b);return b;}
float egg(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;float l=length(q);return (l-1.)*l/max(length(q/r),1e-4);}
float spotA(vec2 p,vec2 c,float a,vec2 r){vec2 d=p-c;d=vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a))/r;return exp(-dot(d,d));}
float pane(vec2 p,vec2 a,vec2 b,vec2 c,vec2 d,float w){ // a b / d c
  vec2 e=mix(b-a,c-d,.5),f=mix(d-a,c-b,.5),q=p-(a+b+c+d)*.25;float k=e.x*f.y-e.y*f.x;vec2 u=vec2(q.x*f.y-q.y*f.x,e.x*q.y-e.y*q.x)/k;
  vec2 o=abs(u),s=vec2(w/length(e),w/length(f));vec2 in_=1.-smoothstep(.5-s*.5,.5+s*.5,o),bar=smoothstep(vec2(.045),.045+s,o);return in_.x*in_.y*bar.x*bar.y;}
vec3 iris(vec2 p,vec2 c,vec2 r,vec2 c2,vec2 r2,float w){vec2 q=(p-c)/r;float a=atan(q.y,q.x),l=length(q),l2=length((p-c2)/r2);
  float fib=n3(vec3(a*13.,l*2.2,3.))*.6+n3(vec3(a*34.,l*3.,7.))*.4,down=smoothstep(-.55,.85,q.y);
  vec3 col=mix(vec3(.12,.004,.085),vec3(.74,.008,.235),down);col*=.72+.62*fib;col=mix(col,vec3(.96,.05,.36),smoothstep(.35,1.,down)*smoothstep(.55,.8,l)*fib*.7);
  col*=1.-.55*smoothstep(.90,1.,l);return mix(vec3(.004,.002,.006),col,smoothstep(1.-w/r2.x,1.+w/r2.x,l2));}
`;
export function makeFace({ P, V, MID: middle, FAR, add, turned, stand, cross, vinyl, steel }) {
  const g = new T.SphereGeometry(1, 72, 52).scale(1.147, 1.004, 1.0),
    at = P(692.2, 275.2, 0);
  g.translate(at.x, at.y, -0.02);
  const m = new T.MeshPhysicalMaterial({ color: '#0d0b11', roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 0.55 });
  const lid = { value: 0 };
  m.onBeforeCompile = (s) => {
    s.uniforms.uLid = lid;
    s.vertexShader = 'varying vec3 vO;varying mat3 vTo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vTo=normalMatrix;');
    s.fragmentShader = (NOISE + HEAD + `float gEye,gWet;vec3 gLight;vec2 gBend;vec2 pix;\n` + s.fragmentShader)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        pix=vec2(768.,512.)+vec2(1.,-1.)*(vO.xy+vec2(${n1(middle[0])},${n1(middle[1])}))/(1.-vO.z/${n1(FAR)})*100.;
        float w=max(length(vec2(dFdx(pix.x),dFdy(pix.y))),.35),front=step(.0,vO.z);
        // The brow: how far below its edge we are.
        float b=300.,sl=0.;for(int i=0;i<${BROW.length - 1};i++)if(pix.x>=brow[i].x){vec2 e=brow[i+1]-brow[i];sl=e.y/e.x;b=brow[i].y+sl*(pix.x-brow[i].x);}
        float lean=sqrt(1.+sl*sl),under=(pix.y-b)/lean-uLid*60.,open=smoothstep(-w,w,under)*step(628.,pix.x)*front;vec2 down=vec2(-sl,1.)/lean;
        vec3 sm=seams(pix);float bx=smoothstep(630.,662.,pix.x);
        // Eyes: white, iris, pupil.
        vec2 L=vec2(683.,285.),R=vec2(781.,292.5);
        float eL=egg(pix,L,vec2(50.5,48.5)),eR=egg(pix,R,vec2(24.5,45.)),e=min(eL,eR),in_=(1.-smoothstep(-w,w,e))*open;
        float left=step(eL,eR);
        vec3 white=vec3(.70,.60,.68)*mix(1.04,.80,smoothstep(0.,1.,left>.5?(pix.x-640.)/80.:(pix.x-770.)/40.));
        white*=mix(.50,1.,smoothstep(0.,16.,under))*mix(1.,.80,smoothstep(300.,338.,pix.y));
        float iL=egg(pix,vec2(699.5,284.),vec2(35.5,42.)),iR=egg(pix,vec2(778.,292.5),vec2(21.5,36.5)),ii=left>.5?iL:iR;
        vec3 ir=left>.5?iris(pix,vec2(699.5,284.),vec2(35.5,42.),vec2(703.,280.),vec2(23.5,31.5),w):iris(pix,vec2(778.,292.5),vec2(21.5,36.5),vec2(776.,286.),vec2(14.,29.),w);
        vec3 ey=mix(white,ir,1.-smoothstep(-w,w,ii));ey*=mix(.45,1.,smoothstep(0.,7.,under));
        float win=max(pane(pix,vec2(680.,260.5),vec2(698.,264.5),vec2(696.,284.),vec2(680.5,281.5),w),pane(pix,vec2(773.,270.),vec2(783.5,273.5),vec2(782.5,291.),vec2(772.5,288.5),w))*open;
        // Mouth.
        float t=(pix.x-717.)/37.5,top=337.+5.2*sin(clamp(t,0.,1.)*3.1416)*mix(.8,1.05,t),bot=mix(343.,337.,smoothstep(0.,1.,t))+15.*pow(max(0.,sin(3.1416*pow(clamp(t,0.,1.),.88))),.62);
        float mo=smoothstep(-w,w,pix.y-top)*smoothstep(-w,w,bot-pix.y)*smoothstep(-.02,.02,t)*smoothstep(1.02,.98,t)*front;
        vec3 mouth=mix(vec3(.34,.006,.03),vec3(.84,.045,.085),1.-smoothstep(-1.5,1.5,egg(pix,vec2(730.,353.),vec2(14.,12.))));mouth=mix(vec3(.90,.66,.50),mouth,smoothstep(2.4,3.6,pix.y-top));
        mouth*=mix(.75,1.1,smoothstep(340.,354.,pix.y));
        // Black lines round the eyes, the seams and the shadow under the brow.
        float line=max(1.-smoothstep(1.2,2.6,sm.x),0.),ringE=(1.-smoothstep(.5,3.,abs(e-1.2)))*step(0.,under);
        diffuseColor.rgb*=1.-.8*max(line,ringE);gEye=max(in_,mo);gLight=mix(ey,mouth,mo*(1.-in_));gWet=win;
        diffuseColor.rgb=mix(diffuseColor.rgb,gLight*.55,gEye);gLight*=.52*gEye;
        gBend=vec2(0.);float d=sm.x;gBend+=sm.yz*(-1.1*exp(-pow((d-1.4)/.8,2.)))*front;
        gBend+=down*bx*(1.05*exp(-pow((under+3.2)/2.6,2.))-.35*exp(-pow((under-1.6)/1.4,2.)))*front*step(628.,pix.x);
        gBend-=normalize((pix-(left>.5?L:R))/(left>.5?vec2(2550.,2350.):vec2(600.,2025.)))*.7*exp(-pow((e-3.4)/1.3,2.))*step(0.,under);
        // Lamps in the vinyl, brushed a little, as in the picture.
        vec2 br=vec2(dot(pix,vec2(.83,.55)),dot(pix,vec2(-.55,.83)));float brush=.72+.5*n3(vec3(br.x*.16,br.y*1.5,2.));
        vec3 l=vec3(1.,.96,1.)*(.95*spotA(pix,vec2(728.,227.),-.35,vec2(8.,6.))+.34*spotA(pix,vec2(727.,226.),-.4,vec2(24.,13.))*brush);
        l+=vec3(.95,.93,1.)*(.75*spotA(pix,vec2(612.,224.),-.95,vec2(11.,3.6))+.30*spotA(pix,vec2(615.,222.),-.95,vec2(24.,7.)))*brush;
        l+=vec3(.55,.66,1.)*(.85*spotA(pix,vec2(760.,203.),.62,vec2(13.,3.))+.35*spotA(pix,vec2(752.,199.),.6,vec2(34.,6.)));
        l+=vec3(.70,.80,1.)*(.8*spotA(pix,vec2(787.,250.),-1.0,vec2(7.,1.8))+.28*spotA(pix,vec2(790.,232.),1.0,vec2(20.,6.)));
        l+=vec3(.62,.52,.60)*.42*spotA(pix,vec2(682.,241.),.42,vec2(24.,2.2))+vec3(.42,.46,.62)*.16*spotA(pix,vec2(678.,205.),-.4,vec2(40.,13.))*brush;
        l+=vec3(.9,.03,.32)*(.26*spotA(pix,vec2(622.,206.),-.75,vec2(30.,7.))+.20*spotA(pix,vec2(640.,196.),-.5,vec2(12.,5.))+.16*spotA(pix,vec2(596.,240.),-1.2,vec2(24.,7.)));
        l+=vec3(.35,.55,.02)*(.42*spotA(pix,vec2(618.,346.),.75,vec2(9.,2.4))+.07*spotA(pix,vec2(640.,335.),.7,vec2(40.,16.))+.05*spotA(pix,vec2(745.,364.),-.2,vec2(40.,9.)));
        l+=vec3(.55,.5,.6)*.35*spotA(pix,vec2(648.,353.),-.2,vec2(5.,2.4));
        l*=(1.-line)*(1.-gEye)*front*(1.-.9*ringE);
        // Dust and hairlines.
        l+=vec3(.5)*smoothstep(.90,.96,n3(vec3(pix*1.1,4.)))*smoothstep(.5,.7,n3(vec3(pix*.05,1.)))*.10*(1.-gEye);
        gLight+=l+vec3(1.,.98,1.)*win*1.3;`,
      )
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+vTo*vec3(gBend.x,-gBend.y,0.)*.55*(1.-gEye));')
      .replace('#include <clearcoat_normal_fragment_maps>', 'clearcoatNormal=normal;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.5,gEye);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gLight;')
      .replace('#include <opaque_fragment>', `{float nv=clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);vec3 up_=inverseTransformDirection(normal,viewMatrix);
        // Not all of the hall: a dark sheen in the middle, the cool lamp behind him along the top, a little lime below.
        vec3 own=totalEmissiveRadiance+totalDiffuse;outgoingLight=mix(own+max(outgoingLight-own,0.)*.09,own*1.12,gEye);
        outgoingLight+=vec3(.62,.72,1.)*pow(1.-nv,3.2)*smoothstep(-.1,.75,up_.y+up_.x*.35)*.95+vec3(.28,.24,.32)*pow(1.-nv,4.)*.35+vec3(.30,.42,.02)*pow(1.-nv,3.)*smoothstep(-.35,-.95,up_.y)*.30;outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.34,.30,.34))),.75*(1.-gEye)*smoothstep(.2,-.3,up_.y));}
        #include <opaque_fragment>`);
    mist(s);
  };
  m.customProgramCacheKey = () => 'face';
  add(g, m).name = 'face';
  // The disc at the side and the screws.
  const black = [], steels = [], inks = [];
  const side = stand(P(602.5, 299, 0.585), [-0.78, -0.08, 0.62]);
  black.push(turned([[0.268, -0.035], [0.27, 0], [0.262, 0.035], [0.236, 0.05], [0.215, 0.038], [0.2, 0.03], [0, 0.034]].reverse(), 40).applyMatrix4(side));
  const put = (r, m4) => { const [h, ...sl] = cross(r); steels.push(h.applyMatrix4(m4)); for (const o of sl) inks.push(o.applyMatrix4(m4)); };
  put(0.122, side.clone().multiply(new T.Matrix4().makeTranslation(0, 0.035, 0.03)));
  const cap = stand(P(721.5, 183.5, 0.40), [0.22, 0.86, 0.46]);
  steels.push(turned([[0.142, -0.05], [0.142, 0.01], [0.125, 0.032], [0.095, 0.036], [0.08, 0.05], [0.05, 0.055], [0.045, 0.03], [0, 0.03]].reverse(), 32).applyMatrix4(cap));
  return { black, steels, inks, lid };
}
