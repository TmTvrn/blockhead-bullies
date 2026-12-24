// What the vehicles are made of: worn pearl paint, chrome and rubber, and glowing headlights.
import * as T from 'three';
import { pbr } from '../common/pbr.js';
import { AXLE, BACK, MOUTH, PIT, TIRE } from './cars-body.js';

const { sin, cos } = Math;
const MASKS = `
float pitAt(vec2 q){return (pow(pow(abs(q.x)/${PIT.x},${PIT.n})+pow(abs(q.y-(${PIT.z}))/${PIT.l},${PIT.n}),1./${PIT.n})-1.)*${PIT.x};}
float mouthAt(vec2 q){float v=q.y-${MOUTH.y},n=v>0.?${MOUTH.n}:${MOUTH.m};return (pow(pow(abs(q.x)/${MOUTH.x},n)+pow(abs(v)/(v>0.?${MOUTH.up}:${MOUTH.down}),n),1./n)-1.)*.2;}
float archAt(vec3 p){float w=abs(p.z)-${AXLE},f=step(0.,p.z),h=p.y-mix(${BACK},${TIRE},f);
return (h>0.?length(vec2(h,w)):abs(w)+h*(p.z>${AXLE}?.1:.12))-mix(.72,.635,f);}`;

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
    color: '#cdc6d2',
    color2: '#dcd6dc',
    drift: 0.8,
    grain: 22,
    height: 0.0006,
    roughness: 0.25,
    vary: 0.07,
    metalness: 0.22,
    scratches: 0,
    scale: 2.6,
    grime: 0.4,
    grimeColor: '#4a2c22',
    dust: 0.1,
    dustColor: '#b98a6c',
    coat: 0.85,
    clearcoatRoughness: 0.07,
    world: false,
    mist,
    key: 'pearl2',
    head: `${WEAR}${MASKS}
float gCoat;
    float box2(vec2 q,vec2 h,float r){q=abs(q)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
    float groove(float d,float w){return 1.-smoothstep(w*.5,w,abs(d));}`,
    paint: `
      col/=(.86+.28*mid);col*=.97+.06*mid;
      float ax=abs(p.x),w=archAt(p),px=length(fwidth(p));
      vec3 cell=floor(p*150.);float fl=h31(cell);
      // Flakes: each one looks its own way, so they light up one by one.
      float wink=pow(max(0.,dot(normalize(vec3(h31(cell+3.),h31(cell+7.),h31(cell+13.))-.5),normalize(cameraPosition-vWorld))),10.);
      float seen=1.-smoothstep(.0015,.0055,px);
      col*=1.+(fl-.5)*.16*seen;col+=vec3(1.,.93,.95)*wink*.35*seen;
      col=mix(col,col*vec3(.94,.90,1.03),smoothstep(.2,.9,n.y));
      // Black paint: a stripe over hood and tail, the fields before the windshield, the sill, the tail end.
      float stripe=smoothstep(-px,px,.17-ax)*step(.6,p.y)*step(-.2,n.y+.6*step(p.z,0.));
      float field=max(max(pitAt(p.xz)-.24,.36-ax),.42-p.z+.2*(1.-ax));
      float inset=(1.-smoothstep(-px,px,field))*step(.6,n.y);
      float sill=smoothstep(-px,px,.50-p.y)*step(abs(p.z),.80)*step(.9,ax);
      float tail=smoothstep(-px,px,.50-p.y-.06*sin(ax*2.))*step(p.z,-1.9);
      float chin=smoothstep(-px,px,.315-p.y);
      float black=max(max(max(stripe,inset),max(sill,tail)),chin);
      float inside=max(max(step(w,-.004)*step(.80,ax)*step(n.y,.4),step(pitAt(p.xz),.012)*step(.5,p.y)),step(mouthAt(p.xy),.006)*step(1.6,p.z));
      inside=max(inside,smoothstep(.29,.265,p.y));
      col=mix(col,vec3(.0105,.0105,.013)*(.8+.5*mid),black);metal*=1.-black;rough=mix(rough,.24+.14*mid,black);
      // Seams: the door, the hood, the panel under the door, the lid at the back; and a vent behind the wheel.
      float flank=step(1.02,ax)*step(n.y,.72);
      float door=box2(vec2(p.z+.17-.10*(p.y-.8),p.y-.95),vec2(.44,.47),.07);
      float gap=groove(door,.011)*flank*step(.5,p.y);
      gap=max(gap,groove(p.z+.77,.010)*step(.98,ax)*step(p.y,1.30));
      gap=max(gap,groove(p.y-.50,.011)*step(abs(p.z),.80)*step(.9,ax));
      float lid=box2(vec2(p.x,p.z-1.55),vec2(.60-.10*(p.z-1.),.78),.16);
      gap=max(gap,groove(lid,.010)*step(.35,n.y)*step(.9,p.y)*step(1.01,p.z)*step(p.z,2.25));
      float boot_=box2(vec2(p.x,p.z+2.0),vec2(.52,.30),.12);
      gap=max(gap,groove(boot_,.010)*step(.2,n.y)*step(p.z,-1.62));
      gap=max(gap,groove(field,.014)*step(.6,n.y));
      float slot=0.;for(int i=0;i<3;i++)slot=max(slot,1.-smoothstep(-.004,.006,box2(vec2(p.z-.50+float(i)*.075+(p.y-.9)*.25,p.y-.90),vec2(.020,.13),.018)));
      slot*=flank;
      gap=max(gap,slot);
      up-=gap*.010;col*=1.-.88*gap;metal*=1.-gap;rough=mix(rough,.8,gap);
      float e_=edge_+.55*groove(door,.03)*flank*step(.5,p.y)+.35*groove(field,.03)*step(.6,n.y);
      e_+=(.78+.3*step(1.4,p.z))*smoothstep(.13,.02,w)*smoothstep(-.02,.0,w)*step(1.,ax)+.5*smoothstep(.55,.28,p.y)+.12*step(.6,ax)*smoothstep(1.9,2.25,p.z);
      wear(p,min(e_,1.25),-.15-.10*black,col,rough,metal,up,fine);
      col=mix(col,vec3(.012,.011,.012),inside);rough=mix(rough,.8,inside);metal*=1.-inside;up*=1.-inside;
      // Road dirt, thrown up from below.
      float mud=smoothstep(.75,.22,p.y+(fbm(p*vec3(5.,3.,5.))-.5)*.7)*.4*(1.-inside);
      col=mix(col,vec3(.16,.075,.045),mud);rough+=mud*.35;metal*=1.-mud*.7;
      gCoat=(1.-inside)*(1.-.45*black)*(1.-gap)*(1.-.7*mud);`,
  });
  // No lacquer in the dark places.
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    base(s);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=gCoat;');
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
export const trimPaint = (mist) =>
  sorted(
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
      {vec3 own=vColor.rgb,c0=col*own;wear(p,max(edge_,0.),-.22,c0,rough,metal,up,fine);col=mix(col,c0/max(own,vec3(.004)),paint_);metal=mix(vSort.x,metal,paint_);up*=paint_;}
      float spots=smoothstep(.60,.72,fbm(p*6.+3.)*.7+fbm(p*21.)*.35)*(1.-paint_);
      col=mix(col,vec3(.50,.27,.15),spots*.75);rough+=spots*.3;metal-=spots*.35;`,
    }),
  );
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
      col*=1.-.9*zone*hole;metal*=1.-.8*zone*hole;`,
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
          vec3 c=mix(vec3(1.,.985,.90),vec3(1.,.86,.46),smoothstep(.22,.62,r+flute*.10));
          c=mix(c,vec3(.98,.60,.16),smoothstep(.58,.86,r+flute*.05-cross_*.04));c=mix(c,vec3(.40,.16,.04),smoothstep(.86,1.,r));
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
