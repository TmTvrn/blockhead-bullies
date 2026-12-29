// His head as the picture has it: one smooth ball of black vinyl. Seams, eyes and mouth are worked out in pixels
// of the picture, brow and seams bend the light, screws and the disc at the side are solid. (After studies/archive/lab/face.js.)
import * as T from 'three';
import { NOISE } from '../common/pbr.js';
import { thin } from './mist.js';

const n1 = (x) => Number(x).toFixed(3);
const list = (p) => `vec2[${p.length}](${p.map(([x, y]) => `vec2(${n1(x)},${n1(y)})`).join(',')})`;
// The points were read in a crop six times as large, whose corner is at 720, 460.
const at = ([x, y]) => [720 + x / 6, 460 + y / 6];
const smooth = (p, n) => {
  const c = new T.CatmullRomCurve3(p.map(at).map(([x, y]) => new T.Vector3(x, y, 0)));
  return Array.from({ length: n }, (_, i) => { const q = c.getPoint(i / (n - 1)); return [q.x, q.y]; });
};
const BROW = smooth([[425, 480], [470, 458], [530, 455], [600, 478], [680, 522], [760, 592], [830, 682], [880, 765], [925, 832], [960, 852], [990, 852], [1040, 826], [1130, 762], [1200, 692], [1250, 642], [1295, 612], [1330, 602]], 28);
const RING = smooth([[203, 590], [212, 540], [235, 460], [268, 402], [320, 350], [372, 322], [440, 255], [520, 205], [620, 170], [710, 152]], 12),
  LOW = smooth([[198, 868], [212, 905], [235, 945]], 4),
  MIDDLE = smooth([[925, 195], [965, 260], [990, 330], [1008, 420], [1010, 520], [1001, 640], [985, 740], [968, 850]], 10);

const HEAD = `
varying vec3 vO;varying mat3 vTo;
const vec2 brow[${BROW.length}]=${list(BROW)};
const vec2 ringA[${RING.length}]=${list(RING)};const vec2 lowA[${LOW.length}]=${list(LOW)};const vec2 midA[${MIDDLE.length}]=${list(MIDDLE)};
vec3 near_(vec2 p,vec2 a,vec2 b,vec3 best){vec2 d=b-a,q=p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.);float l=length(q);return l<best.x?vec3(l,q/max(l,1e-3)):best;}
vec3 seams(vec2 p){vec3 b=vec3(99.,0.,0.);
  for(int i=0;i<${RING.length - 1};i++)b=near_(p,ringA[i],ringA[i+1],b);for(int i=0;i<${LOW.length - 1};i++)b=near_(p,lowA[i],lowA[i+1],b);b.x+=.55;b.x+=0.;vec3 c=vec3(99.,0.,0.);for(int i=0;i<${MIDDLE.length - 1};i++)c=near_(p,midA[i],midA[i+1],c);c.x-=.35;return c.x<b.x?c:b;}
float egg(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;float l=length(q);return (l-1.)*l/max(length(q/r),1e-4);}
float spotA(vec2 p,vec2 c,float a,vec2 r){vec2 d=p-c;d=vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a))/r;return exp(-dot(d,d));}
float pane(vec2 p,vec2 a,vec2 b,vec2 c,vec2 d,float w){ // a b / d c
  vec2 e=mix(b-a,c-d,.5),f=mix(d-a,c-b,.5),q=p-(a+b+c+d)*.25;float k=e.x*f.y-e.y*f.x;vec2 u=vec2(q.x*f.y-q.y*f.x,e.x*q.y-e.y*q.x)/k;
  vec2 o=abs(u),s=vec2(w/length(e),w/length(f));vec2 in_=1.-smoothstep(.5-s*.5,.5+s*.5,o),bar=smoothstep(vec2(.045),.045+s,o);return in_.x*in_.y*bar.x*bar.y;}
vec3 iris(vec2 p,vec2 c,vec2 r,vec2 c2,vec2 r2,float w){vec2 q=(p-c)/r;float a=atan(q.y,q.x),l=length(q),l2=length((p-c2)/r2);
  float fib=n3(vec3(a*13.,l*2.2,3.))*.6+n3(vec3(a*34.,l*3.,7.))*.4,down=smoothstep(-.75,.75,q.y);
  vec3 col=mix(vec3(.13,.012,.11),vec3(.58,.003,.15),down);col*=.70+.62*fib;col=mix(col,vec3(.86,.03,.27),smoothstep(.3,1.,down)*smoothstep(.55,.8,l)*fib*.7);
  col*=1.-.6*smoothstep(.90,1.,l);return mix(vec3(.004,.002,.003),col,smoothstep(1.-w/r2.x,1.+w/r2.x,l2));}
`;
const EL = 'vec2(826.7,580.),vec2(43.8,43.7)', IL = 'vec2(839.7,583.7),vec2(30.3,33.5)', PL = 'vec2(847.,583.7),vec2(22.4,21.7)',
  ER = 'vec2(913.,603.3),vec2(27.,36.2)', IR = 'vec2(909.5,600.8),vec2(23.,30.)', PR = 'vec2(910.,597.5),vec2(15.8,21.7)';
export function faceSkin({ mid, far }) {
  const m = new T.MeshPhysicalMaterial({ color: '#100f14', roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.5 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vO;varying mat3 vTo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vTo=normalMatrix;');
    s.fragmentShader = (NOISE + HEAD + `float gEye;vec3 gLight;vec2 gBend;vec2 pix;\n` + s.fragmentShader)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        pix=vec2(768.,512.)+vec2(1.,-1.)*(vO.xy+vec2(${n1(mid[0])},${n1(mid[1])}))/(1.-vO.z/${n1(far)})*100.;
        float w=max(length(vec2(dFdx(pix.x),dFdy(pix.y))),.35),front=step(.0,vO.z);
        // The brow: how far below its edge we are.
        vec3 bd=vec3(99.,0.,0.);float b=900.,sl=0.;for(int i=0;i<${BROW.length - 1};i++){bd=near_(pix,brow[i],brow[i+1],bd);if(pix.x>=brow[i].x){vec2 e=brow[i+1]-brow[i];sl=e.y/e.x;b=brow[i].y+sl*(pix.x-brow[i].x);}}
        if(pix.x<${n1(BROW[0][0])})b=528.;
        float under=pix.y>b?bd.x:-bd.x,open=smoothstep(-w,w,under)*front;vec2 down=pix.y>b?bd.yz:-bd.yz;if(pix.x<793.)under=max(under,0.)+20.,open=front;
        vec3 sm=seams(pix);float bx=smoothstep(792.,806.,pix.x);
        float eL=egg(pix,${EL}),eR=egg(pix,${ER}),e=min(eL,eR),in_=(1.-smoothstep(-w,w,e))*open,left=step(eL,eR);
        vec3 white=vec3(.76,.66,.72)*mix(1.04,.78,smoothstep(0.,1.,left>.5?(pix.x-786.)/70.:(pix.x-925.)/-40.));
        white*=mix(.50,1.,smoothstep(0.,12.,under))*mix(vec3(1.),vec3(.80,.72,.70),smoothstep(598.,628.,pix.y));
        float ii=left>.5?egg(pix,${IL}):egg(pix,${IR});
        vec3 ir=left>.5?iris(pix,${IL},${PL},w):iris(pix,${IR},${PR},w);
        vec3 ey=mix(white,ir,1.-smoothstep(-w,w,ii));ey*=mix(.4,1.,smoothstep(0.,6.,under));
        float win=max(pane(pix,vec2(832.,558.5),vec2(847.,563.5),vec2(841.,577.),vec2(828.,570.3),w),pane(pix,vec2(905.,580.),vec2(914.8,581.5),vec2(911.7,596.2),vec2(901.4,592.8),w))*open;
        // Mouth.
        float t=(pix.x-846.7)/32.5,k_=clamp(t,0.,1.),top=628.4+7.8*(1.-(1.-k_)*(1.-k_)),bot=mix(631.,636.,k_)+13.5*pow(max(0.,sin(3.1416*pow(k_,.85))),.62);
        float mo=smoothstep(-w,w,pix.y-top)*smoothstep(-w,w,bot-pix.y)*smoothstep(-.02,.02,t)*smoothstep(1.02,.98,t)*front;
        vec3 mouth=mix(vec3(.55,.008,.05),vec3(.92,.055,.11),smoothstep(632.,642.,pix.y));mouth=mix(vec3(.95,.60,.55),mouth,smoothstep(1.,2.4,pix.y-top));
        // Black lines round the eyes, the seams and the shadow under the brow.
        float line=max(1.-smoothstep(.55,1.5,sm.x),0.),ringE=(1.-smoothstep(.5,2.2,abs(e-1.)))*step(0.,under);
        float mring=(1.-mo)*smoothstep(3.,.5,max(max(top-pix.y,pix.y-bot),max(-t,t-1.)*32.5))*front;
        diffuseColor.rgb*=1.-.85*max(max(line,ringE),mring);gEye=max(in_,mo);gLight=mix(ey,mouth,mo*(1.-in_));
        diffuseColor.rgb=mix(diffuseColor.rgb,gLight*.5,gEye);gLight*=.56*gEye;
        gBend=vec2(0.);float d=sm.x;gBend+=sm.yz*(-1.0*exp(-pow((d-1.5)/.7,2.)))*front;
        gBend+=down*bx*(.95*exp(-pow((under+4.6)/2.6,2.))-.3*exp(-pow((under+1.)/1.4,2.)))*front;
        gBend-=normalize((pix-(left>.5?vec2(826.7,580.):vec2(913.,603.3)))/(left>.5?vec2(1918.,1910.):vec2(729.,1310.)))*.7*exp(-pow((e-3.)/1.2,2.))*step(0.,under);
        // Soft lamps in the vinyl, brushed a little.
        vec2 br=vec2(dot(pix,vec2(.83,.55)),dot(pix,vec2(-.55,.83)));float brush=.66+.6*n3(vec3(br.x*.2,br.y*1.7,2.));
        vec3 l=vec3(1.,.86,.76)*(.80*spotA(pix,vec2(885.,528.),.25,vec2(9.,4.6))*brush+.26*spotA(pix,vec2(886.,529.),.35,vec2(25.,13.))*brush);
        l+=vec3(1.,.72,.58)*(.42*spotA(pix,vec2(768.,533.),-.6,vec2(5.,4.5))*brush+.13*spotA(pix,vec2(768.,533.),-.7,vec2(14.,10.)));
        l+=vec3(.40,.42,.62)*.10*spotA(pix,vec2(815.,500.),-.35,vec2(48.,16.))*brush;
        l+=vec3(.95,.70,.52)*.42*spotA(pix,vec2(934.,550.),.75,vec2(6.,2.4));
        l+=vec3(.55,.42,.38)*.20*exp(-pow((under+7.5)/1.6,2.))*bx*(1.-smoothstep(905.,935.,pix.x)*.4);
        // The horn throws its pink on the back of his head.
        l+=vec3(1.,.02,.30)*(.62*spotA(pix,vec2(731.,545.),-1.25,vec2(44.,8.5))+.42*spotA(pix,vec2(762.,493.),-.68,vec2(40.,8.))+.10*spotA(pix,vec2(748.,535.),-1.1,vec2(45.,20.)));
        l+=vec3(1.,.55,.72)*(.6*spotA(pix,vec2(742.,519.),-.9,vec2(6.,2.2)));
        l+=vec3(1.,.42,.18)*.055*(spotA(pix,vec2(868.,652.),-.05,vec2(50.,8.))+spotA(pix,vec2(770.,620.),.6,vec2(40.,10.)));
        l*=(1.-line)*(1.-gEye)*front*(1.-.9*ringE)*(1.-mring);
        // Dust and hairlines.
        l+=vec3(.5,.45,.45)*smoothstep(.90,.96,n3(vec3(pix*1.3,4.)))*smoothstep(.5,.7,n3(vec3(pix*.05,1.)))*.04*(1.-gEye);
        gLight+=l+vec3(1.,.98,1.)*win*1.3;`,
      )
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+vTo*vec3(gBend.x,-gBend.y,0.)*.55*(1.-gEye));')
      .replace('#include <clearcoat_normal_fragment_maps>', 'clearcoatNormal=normal;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.5,gEye);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gLight;')
      .replace('#include <opaque_fragment>', `{float nv=clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);vec3 up_=inverseTransformDirection(normal,viewMatrix);
        // A dark sheen, and the low sun along the top and the right.
        vec3 own=totalEmissiveRadiance+totalDiffuse;outgoingLight=mix(own+max(outgoingLight-own,0.)*.13,own*1.08,gEye);
        float side=smoothstep(.05,.75,up_.y*.62+up_.x*.80);
        outgoingLight+=(1.-gEye)*(vec3(1.25,.80,.50)*pow(1.-nv,6.)*side*3.+vec3(.34,.20,.22)*pow(1.-nv,4.)*.35);}
        #include <opaque_fragment>`);
    thin(s);
  };
  m.customProgramCacheKey = () => 'canyon-face';
  return m;
}
