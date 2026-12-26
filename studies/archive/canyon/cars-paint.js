// What the vehicles are made of: worn pearl paint, chrome and rubber, and glowing headlights.
import * as T from 'three';
import { pbr } from '../common/pbr.js';
import { marks, marksHead } from './cars-marks.js';
import { AXLE, BACK, MOUTH, PIT, TIRE } from './cars-body.js';

const { sin, cos } = Math;
const MASKS = `
float pitAt(vec2 q){return (pow(pow(abs(q.x)/${PIT.x},${PIT.n})+pow(abs(q.y-(${PIT.z}))/${PIT.l},${PIT.n}),1./${PIT.n})-1.)*${PIT.x};}
float mouthAt(vec2 q){float v=q.y-${MOUTH.y},n=v>0.?${MOUTH.n}:${MOUTH.m};return (pow(pow(abs(q.x)/${MOUTH.x},n)+pow(abs(v)/(v>0.?${MOUTH.up}:${MOUTH.down}),n),1./n)-1.)*.2;}
float archAt(vec3 p){float w=abs(p.z)-${AXLE},f=step(0.,p.z),h=p.y-mix(${BACK},${TIRE},f);
return (h>0.?length(vec2(h,w)):abs(w)+h*(p.z>${AXLE}?.28:.12))-mix(.72,.635,f);}`;

// Chips along the edges, in two layers: a brown rim of primer, then gray metal with a little rust.
const WEAR = `
void wear(vec3 p,float e,float amount,inout vec3 col,inout float rough,inout float metal,inout float up,float fine){
  float a=fbm(p*3.1+2.),b=fbm(p*11.+5.),c=n3(p*34.);
  float line=e*.92+(a-.5)*1.5+(b-.5)*1.0+(c-.5)*.22-1.02+amount;
  float spot=smoothstep(.86,.89,n3(p*24.+31.)*.8+c*.25)*smoothstep(.45,.6,a);
  float primer=max(smoothstep(-.10,-.06,line),spot),bare=max(smoothstep(.0,.04,line),spot*step(.5,c));
  float rust=smoothstep(.4,.7,fbm(p*7.+11.));
  col=mix(col,vec3(.115,.062,.040)*(.6+.8*b),primer);
  col=mix(col,mix(vec3(.42,.39,.37),vec3(.20,.095,.045),rust*.75)*(.6+.7*c),bare);
  rough=mix(rough,.55,primer);rough=mix(rough,.36+.35*rust,bare);metal=mix(metal,.1,primer);metal=mix(metal,.85-.6*rust,bare);
  up-=primer*.0035+bare*.0015;
}`;

export function bodyPaint(mist) {
  const m = pbr({
    color: '#d9cde0',
    color2: '#e8dce8',
    drift: 0.8,
    grain: 22,
    height: 0.0006,
    roughness: 0.25,
    vary: 0.07,
    metalness: 0.2,
    scratches: 0,
    scale: 2.6,
    grime: 0.25,
    grimeColor: '#4a2c22',
    dust: 0,
    dustColor: '#b98a6c',
    coat: 0.7,
    clearcoatRoughness: 0.07,
    world: false,
    mist,
    uniforms: { uMarks: { value: marks() } },
    key: 'pearl3',
    head: `${WEAR}${MASKS}${marksHead()}
float gCoat,gBlack;
    float box2(vec2 q,vec2 h,float r){q=abs(q)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
    float groove(float d,float w){return 1.-smoothstep(w*.5,w,abs(d));}`,
    paint: `
      col/=(.86+.28*mid);col*=.97+.06*mid;
      float ax=abs(p.x),w=archAt(p),px=length(fwidth(p));
      vec3 cell=floor(p*150.);float fl=h31(cell);
      // Flakes: each one looks its own way, so they light up one by one.
      float wink=pow(max(0.,dot(normalize(vec3(h31(cell+3.),h31(cell+7.),h31(cell+13.))-.5),normalize(cameraPosition-vWorld))),10.);
      float seen=1.-smoothstep(.0006,.0022,px);
      col+=vec3(.5,.46,.48)*smoothstep(.84,.95,n3(p*70.))*(1.-smoothstep(.008,.02,px))*.5;
      col=mix(col,col*vec3(.94,.90,1.03),smoothstep(.2,.9,n.y));
      // The road throws its warm light on the flanks and the low nose.
      col*=mix(vec3(1.10,.62,.44),vec3(1.),smoothstep(-.20,.70,n.y+.25*(p.y-.8)));
      // Black paint, seams and worn places as drawn in cars-marks.js; the floor's edge and the tail end by their height.
      vec3 mk=marksAt(p,n);
      float tail=smoothstep(-px,px,.50-p.y-.06*sin(ax*2.))*step(p.z,-1.9);
      float chin=smoothstep(-px,px,.315-p.y)*(1.-step(.86,ax));
      float black=max(smoothstep(.4,.6,mk.r),max(tail,chin));
      float rimmed=smoothstep(.06,.3,mk.r)*(1.-smoothstep(.62,.9,mk.r));
      float inside=max(max(step(w,-.004)*step(.80,ax)*step(n.y,.4),step(pitAt(p.xz),.012)*step(.5,p.y)),step(mouthAt(p.xy),.006)*step(1.6,p.z));
      {vec2 to=vec2(mix(${BACK},${TIRE},step(0.,p.z))-p.y,sign(p.z)*${AXLE}-p.z);inside=max(inside,step(w,.05)*step(.8,ax)*step(.35,dot(n.yz,normalize(to))));}
      inside=max(inside,smoothstep(.29,.265,p.y)*(1.-step(.86,ax)));
      col=mix(col,vec3(.0105,.0105,.013)*(.8+.5*mid),black);metal*=1.-black;rough=mix(rough,.24+.14*mid,black);
      col=mix(col,vec3(.30,.13,.06),rimmed*smoothstep(.2,.5,fine+.25*mid));
      float gap=smoothstep(.02,.7,mk.g);
      up-=gap*.010;col*=1.-.86*gap;metal*=1.-gap;rough=mix(rough,.8,gap);
      float e_=max(edge_*.8,0.)+mk.b*1.35+.35*smoothstep(.1,.4,mk.g);
      e_+=.42*smoothstep(.10,.02,w)*smoothstep(-.02,.0,w)*step(1.,ax)+.4*smoothstep(.50,.28,p.y);
      wear(p,min(e_,1.5),-.15-.10*black,col,rough,metal,up,fine);
      col=mix(col,vec3(.012,.011,.012),inside);rough=mix(rough,.8,inside);metal*=1.-inside;up*=1.-inside;
      // Road dirt, thrown up from below.
      float mud=smoothstep(.75,.22,p.y+(fbm(p*vec3(5.,3.,5.))-.5)*.7)*.4*(1.-inside);
      col=mix(col,vec3(.16,.075,.045),mud);rough+=mud*.35;metal*=1.-mud*.7;
      gBlack=black*(1.-smoothstep(.2,.5,metal));gCoat=(1.-inside)*(1.-.8*black)*(1.-gap)*(1.-.7*mud);`,
  });
  // No lacquer in the dark places.
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    base(s);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=gCoat;')
      // Black paint shows little of the sky.
      .replace('outgoingLight=haze', 'outgoingLight=mix(outgoingLight,totalDiffuse+(outgoingLight-totalDiffuse)*vec3(.20,.22,.29),gBlack);outgoingLight=haze');
  };
  return m;
}
// Lets a pbr() material read `color` and `sort` (metal, roughness, glow) of each vertex, so that chrome,
// rubber and black paint can share one mesh.
function sorted(m) {
  const base = m.onBeforeCompile;
  m.vertexColors = true;
  m.onBeforeCompile = (s) => {
    base(s);
    s.vertexShader = 'attribute vec3 sort;varying vec3 vSort;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSort=sort;');
    s.fragmentShader = 'varying vec3 vSort;\n' + s.fragmentShader;
  };
  return m;
}
// Black parts show little of the sky.
function calm(m) {
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    base(s);
    s.fragmentShader = s.fragmentShader.replace('outgoingLight=haze', '{float k_=(1.-smoothstep(.02,.08,vColor.g))*(1.-smoothstep(.2,.5,metalnessFactor));outgoingLight=mix(outgoingLight,totalDiffuse+(outgoingLight-totalDiffuse)*vec3(.62,.58,.62),k_);}outgoingLight=haze');
  };
  return m;
}
export const trimPaint = (mist) =>
  calm(sorted(
    pbr({
      color: '#ffffff',
      drift: 1.1,
      grain: 14,
      height: 0.0012,
      vary: 0.12,
      scratches: 0,
      scale: 3,
      grime: 0.55,
      grimeColor: '#3a2016',
      dust: 0.12,
      dustColor: '#b98a6c',
      world: false,
      mist,
      key: 'trim',
      head: WEAR,
      paint: `metal=vSort.x;rough=vSort.y+(mid-.5)*.22;glowing=vColor.rgb*vSort.z;
      float paint_=1.-smoothstep(.3,.6,metal);
      // Black paint wears to brown metal, bright metal gets brown freckles.
      {vec3 own=vColor.rgb,c0=col*own;wear(p,max(edge_,0.),-.10,c0,rough,metal,up,fine);col=mix(col,c0/max(own,vec3(.004)),paint_);metal=mix(vSort.x,metal,paint_);up*=paint_;}
      float spots=smoothstep(.60,.72,fbm(p*6.+3.)*.7+fbm(p*21.)*.35)*(1.-paint_);
      col=mix(col,vec3(.50,.27,.15),spots*.75);rough+=spots*.3;metal-=spots*.35;`,
    }),
  ));
export const wheelPaint = (mist, speed) =>
  sorted(
    pbr({
      color: '#ffffff',
      drift: 0.8,
      grain: 9,
      height: 0.002,
      vary: 0.06,
      scratches: 0,
      scale: 3,
      grime: 0.35,
      grimeColor: '#4a2a1c',
      dust: 0,
      world: false,
      mist,
      uniforms: { uSpeed: speed },
      key: 'wheel',
      head: 'uniform float uSpeed;',
      paint: `metal=vSort.x;rough=vSort.y;glowing=vColor.rgb*vSort.z;
      float r_=length(p.yz),soft=1.-smoothstep(.3,.6,metal),a_=atan(p.y,p.z);
      // Rings that the road and the turning have rubbed in: broad and fine.
      float rings=n3(vec3(p.x*34.,r_*34.,1.))*.6+n3(vec3(p.x*95.,r_*95.,4.))*.4;
      col*=mix(.82+.36*rings,.62+.8*rings,soft);rough+=(rings-.5)*mix(.14,.30,soft);
      // Dust sits on the tread and the shoulders.
      col=mix(col,vec3(7.5,5.2,3.9),soft*smoothstep(.45,.9,rings*.6+mid*.6)*.16);
      // Ten slots in the dish; at speed they run into one dark ring.
      float zone=smoothstep(.185,.20,r_)*(1.-smoothstep(.285,.30,r_))*(1.-soft);
      float hole=smoothstep(-.1,.25,cos(a_*10.));
      hole=mix(hole,.55,uSpeed);
      col*=1.-.35*zone*hole;metal*=1.-.3*zone*hole;`,
    }),
  );

// Headlights: a white-hot middle behind fluted glass, amber towards the ring; and the light they spill into the air.
export function lamps(spots, r, halo) {
  const power = { value: 1 },
    dome = [];
  for (let i = 0; i <= 7; i++) dome.push(new T.Vector2(r * sin(1.35 * (1 - i / 7)) / sin(1.35), r * 0.24 * (cos(1.35 * (1 - i / 7)) - cos(1.35))));
  const lens = new T.InstancedMesh(
      new T.LatheGeometry(dome, 28).rotateX(Math.PI / 2),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { power },
        vertexShader: `varying vec2 q;varying vec3 N,E;void main(){q=position.xy/${r.toFixed(4)};vec4 w=modelViewMatrix*instanceMatrix*vec4(position,1.);N=normalize(normalMatrix*mat3(instanceMatrix)*normal);E=normalize(-w.xyz);gl_Position=projectionMatrix*w;}`,
        fragmentShader: `varying vec2 q;varying vec3 N,E;uniform float power;void main(){float r=length(q);
          float flute=.5+.5*sin(q.x*46.),cross_=.5+.5*sin(q.y*17.+cos(q.x*46.)*.5);
          vec3 c=mix(vec3(1.,.99,.92),vec3(1.,.84,.42),smoothstep(.34,.76,r+flute*.10));
          c=mix(c,vec3(.80,.42,.12),smoothstep(.68,.92,r+flute*.05-cross_*.04));c=mix(c,vec3(.22,.10,.05),smoothstep(.88,1.,r));
          c*=1.-.13*flute*cross_*smoothstep(.2,.5,r);
          vec3 off=vec3(.30,.27,.25)*(.6+.5*flute);
          c=mix(off,c,clamp(power,0.,1.));float rim=pow(1.-abs(dot(normalize(N),E)),3.);c+=vec3(.9,.7,.6)*rim*.25;
          c+=vec3(1.)*smoothstep(.10,.05,length(q-vec2(-.34,.44)))*.35;
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
          }`,
      }),
      spots.length,
    ),
    air = new T.InstancedMesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { power, wide: { value: halo } },
        vertexShader: 'varying vec2 u;uniform float wide;void main(){u=uv*2.-1.;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz)*wide;c.xy+=position.xy*s;c.z+=.3*s;gl_Position=projectionMatrix*c;}',
        fragmentShader: 'varying vec2 u;uniform float power;void main(){float d=length(u),g=pow(max(0.,1.-d),2.4)*.42+.5*exp(-d*d*42.);gl_FragColor=vec4(vec3(1.,.66,.28)*g*power,1.);}',
      }),
      spots.length,
    );
  spots.forEach((m, i) => {
    lens.setMatrixAt(i, m);
    air.setMatrixAt(i, m);
  });
  lens.frustumCulled = air.frustumCulled = false;
  air.renderOrder = 9;
  return { lens, air, set: (v) => (power.value = v) };
}
