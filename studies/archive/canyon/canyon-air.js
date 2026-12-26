// Sky of the canyon, its rock and its far haze. All of it knows where the sun is, so silhouettes near it glow.
import * as T from 'three';
import { NOISE, pbr } from '../common/pbr.js';
import { mist } from './mist.js';
import { SHOT, ray } from './place.js';

// Exactly where the picture has it.
export const SUN = ray(1445, 105, 1).sub(new T.Vector3(0, SHOT.eye, 0)).normalize();

const v3 = (v) => `vec3(${v.toArray().map((x) => x.toFixed(5))})`,
  RIGHT = new T.Vector3(0, 1, 0).cross(SUN).normalize(),
  UP = SUN.clone().cross(RIGHT);
// A color of the picture, as light before the neutral tone mapping of three.js.
const seen = (hex) => {
  let c = new T.Color(hex).toArray();
  const m = Math.min(0.965, Math.max(...c));
  if (m > 0.76) {
    const peak = 0.0576 / (1 - m) + 0.52,
      g = 1 - 1 / (0.15 * (peak - m) + 1);
    c = c.map((x) => (Math.max(0, (Math.min(x, m) - g * m) / (1 - g)) * peak) / m);
  }
  return `vec3(${c.map((x) => (x + 0.04).toFixed(4))})`;
};
// Soft shafts that fan out from the sun.
const SHAFTS = `
float shafts(vec3 n,float t){float a=atan(dot(n,${v3(UP)}),dot(n,${v3(RIGHT)})),s=max(0.,dot(n,${v3(SUN)}));
  float w=.5+.5*sin(a*9.+sin(a*4.+t)*1.7)*sin(a*5.-t*.7+1.);return smoothstep(.45,1.,w)*pow(s,9.)*(1.-pow(s,220.));}
`;
// On top of the shared haze: ground mist deep in the canyon, and light of the sun that spills over far edges.
const AIR = `uniform float uAir;${SHAFTS}
vec3 air(vec3 c,float rose){vec3 d=vWorld-cameraPosition;float far=length(d);vec3 n=d/far;float a=max(0.,dot(n,${v3(SUN)}));
  c*=mix(vec3(1.),vec3(.86,.70,.80),pow(a,2.5)*rose*smoothstep(170.,90.,far));
  float low=smoothstep(15.,-11.,vWorld.y)*(1.-exp(-far*.028))*(1.-smoothstep(120.,260.,far));
  c=mix(c,mix(vec3(.31,.235,.25),vec3(.62,.38,.28),pow(a,3.)),low*.88);
  float deep=smoothstep(28.,100.,far);
  c+=vec3(1.,.50,.20)*(pow(a,130.)*.55+pow(a,16.)*.035+shafts(n,uAir)*.10)*deep;return c;}
`;
// keep: how much of the shared haze a thing takes, so that silhouettes stay readable.
const airy = (clock, keep = 1, rose = 0) => (s) => {
  s.uniforms.uAir = clock;
  mist(s);
  s.fragmentShader = s.fragmentShader.replace('outgoingLight=haze(outgoingLight);', `outgoingLight=air(mix(outgoingLight,haze(outgoingLight),mix(${keep.toFixed(2)},1.,smoothstep(105.,230.,length(vWorld-cameraPosition)))),${rose.toFixed(2)});`).replace('void main()', AIR + 'void main()');
};

// Near blocks: teal paint on cast gray metal. `near` is the grid of distances from nearness().
export function castRock(clock, near) {
  return pbr({
    color: '#6c6261', color2: '#8a7b74', drift: 0.22, scale: 0.8, grain: 9, height: 0.011,
    roughness: 0.5, vary: 0.2, metalness: 0.3, scratches: 0.55, chip: 0.36, under: '#c4ae9e', underMetal: 0.55,
    grime: 0.6, grimeColor: '#211a1e', dust: 0.22, dustColor: '#b99f92', envMapIntensity: 0.8,
    uniforms: near, key: 'cast rock',
    head: `varying vec3 vTone;uniform highp sampler3D uNear;uniform vec3 uNearLo,uNearSpan;float gTuck;
      float open3(vec3 p){vec3 u=(p-uNearLo)/uNearSpan;if(any(lessThan(u,vec3(0.)))||any(greaterThan(u,vec3(1.))))return 3.;return texture(uNear,u).r*4.-1.;}`,
    paint: `
      gTuck=clamp(max(1.-open3(p+n*.7)/.7,0.)*.55+max(1.-open3(p+n*2.2)/2.2,0.)*.65,0.,1.);
      tucked=clamp(gTuck*1.15,0.,1.);
      float seed=vTone.y,paint_=vTone.x;vec3 o=p+seed*37.;
      // Rain and rust ran down the sides.
      float run_=fbm(o*vec3(1.7,.16,1.7)),cloud=fbm(o*.55),pit=n3(o*13.)*near;
      float side_=1.-smoothstep(.5,.9,abs(n.y));
      vec3 teal=mix(vec3(.005,.066,.086),vec3(.016,.165,.178),smoothstep(.25,.75,cloud*.7+run_*.35));
      teal=mix(teal,vec3(.02,.09,.13),smoothstep(.45,.75,fbm(o*.31+3.))*.7);
      vec3 bare=mix(vec3(.050,.045,.047),vec3(.130,.116,.112),smoothstep(.25,.75,cloud*.55+run_*.5));
      col=mix(bare,teal,paint_)*(.86+.28*mid)*vTone.z;
      col*=1.-.38*side_*smoothstep(.5,.72,run_);
      col*=(.92+.16*fine)*mix(1.,.88+.24*n3(o*6.5),near*(1.-.5*paint_));
      // Casting: pits, light flecks and big, shallow dents.
      float fleck=smoothstep(.77,.86,n3(o*8.5))*smoothstep(.45,.7,n3(o*1.9));
      col=mix(col,vec3(.42,.33,.28),fleck*.22*near);
      float hole=smoothstep(.72,.9,pit);col*=1.-hole*.16;up-=hole*.006*(1.-paint_*.6);
      float dent=smoothstep(.62,.80,n3(o*.95));up-=dent*.010;up+=(n3(o*2.7)-.5)*.004;
      // Paint lost in the middle of a face too.
      float lost=paint_*smoothstep(.79,.82,fbm(o*1.35+vec3(0.,seed*9.,0.))+edge_*.05);
      col=mix(col,vec3(.20,.165,.16)*(.7+.6*fine),lost);up-=lost*.012;
      // Handled edges stay a touch lighter even where the paint holds.
      col*=1.+edge_*vec3(1.6,1.3,1.1);
      metal=mix(.38,.04,paint_*(1.-lost));rough=mix(rough,rough-.10,paint_)+lost*.1;
      `,
    mist(s) {
      s.vertexShader = 'attribute vec3 tone;varying vec3 vTone;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTone=tone;');
      s.fragmentShader = s.fragmentShader.replace('clamp(vShade,0.,1.)*.85', 'gTuck*.68').replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directDiffuse*=.78-gTuck*.25;');
      airy(clock, 0.32)(s);
    },
  });
}

// Screws: domed heads with a cross cut in by the shader, so that a head costs few triangles.
export const screwMetal = (clock) =>
  pbr({
    color: '#8d8582', color2: '#b5aaa3', world: false, drift: 1.2, scale: 3, grain: 14, height: 0.012, roughness: 0.34, vary: 0.16,
    metalness: 0.85, scratches: 0.9, grime: 0.7, dust: 0.1, chip: 0, key: 'screw', envMapIntensity: 1.15,
    paint: `vec2 k=abs(p.xz);float cross_=min(max(k.x-.50,k.y-.115),max(k.y-.50,k.x-.115)),top_=step(.3,n.y);
      float cut_=(1.-smoothstep(-.05,.03,cross_))*top_;col*=1.-.86*cut_;up-=cut_*.10;metal*=1.-cut_*.6;rough+=cut_*.3;
      float rim=smoothstep(.93,1.02,length(p.xz))*(1.-smoothstep(.0,.12,p.y));col*=1.-.75*rim;`,
    mist: airy(clock, 0.45),
  });

// Rock that is far away: plain light, a little noise.
export function farRock(clock) {
  const m = new T.MeshLambertMaterial();
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec3 tone;varying vec3 vTone;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTone=tone;');
    s.fragmentShader = `varying vec3 vTone;${NOISE}\n` + s.fragmentShader.replace(
      '#include <color_fragment>',
      `vec3 o=vWorld+vTone.y*37.;float a=n3(o*vec3(.4,.05,.4)),b=n3(o*.22),c=fbm(o*.8);
      vec3 col=mix(vec3(.105,.088,.112),vec3(.175,.150,.172),a*.5+b*.5);
      col=mix(col,mix(vec3(.03,.13,.135),vec3(.06,.21,.20),b),vTone.x)*(.80+.4*c)*vTone.z;
      // Every column is a stack of its own: joints, and each block a shade apart.
      float tall=5.+4.*fract(vTone.y*7.3),st=vWorld.y/tall+vTone.y*5.,id=floor(st),j=min(fract(st),1.-fract(st))*tall;
      col*=(.88+.24*h31(vec3(id,vTone.y*91.,3.)))*(1.-.3*(1.-smoothstep(.06,.06+.0035*length(vWorld-cameraPosition),j)));
      col=mix(col,vec3(.30,.235,.21),smoothstep(.62,.75,n3(o*vec3(1.6,.3,1.6)))*.10);
      diffuseColor.rgb=col;`,
    );
    airy(clock, 0.9, 1)(s);
  };
  m.customProgramCacheKey = () => 'canyon far rock';
  return m;
}

export function makeSky(clock) {
  const m = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { uAir: clock, uFine: { value: 1 } },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=q.xyww;}',
    fragmentShader: `varying vec3 d;uniform float uAir,uFine;${NOISE}${SHAFTS}
      float puff(vec3 q){return n3(q)*.5+n3(q*2.1+5.)*.27+n3(q*4.3+2.)*.14+(uFine>.5?n3(q*8.9)*.09:.045);}
      void main(){vec3 n=normalize(d);float h=max(n.y,0.),s=max(0.,dot(n,${v3(SUN)}));
        float w=pow(max(0.,dot(normalize(n.xz),normalize(${v3(SUN)}.xz)))*.999,3.5);
        vec3 low=mix(${seen('#c4a3a6')},${seen('#e6a893')},w),half_=mix(${seen('#b8abc0')},${seen('#eab39f')},w),high=mix(${seen('#a0a4c8')},${seen('#d8aeb4')},w);
        vec3 c=mix(low,half_,smoothstep(.02,.24,h));c=mix(c,high,smoothstep(.16,.46,h));c=mix(c,${seen('#7f86b8')},smoothstep(.45,1.,h));
        c=mix(c,${seen('#f6b196')},pow(s,20.)*.7);c=mix(c,${seen('#fdc28c')},pow(s,150.)*.75);
        // Clouds: long, low banks, lit from below and from the sun.
        vec3 q=vec3(n.x*6.5+uAir*.05,h*16.,n.z*6.5);float bank=n3(q*vec3(.35,.4,.35)+9.);
        float f=puff(q),lit=clamp((f-puff(q+vec3(.16,-.34,-.2)))*2.6+.55,0.,1.),band=smoothstep(.015,.07,h)*smoothstep(.75,.3,h);
        float cover=smoothstep(.50,.62,f+(bank-.5)*.5)*band;
        vec3 dark=mix(${seen('#b19cb4')},${seen('#cf8a80')},w),light=mix(${seen('#f0cbbd')},${seen('#ffd9a8')},w);
        c=mix(c,mix(dark,light,lit),cover*.85*(1.-pow(s,160.)));
        // Thin veils higher up.
        float veil=smoothstep(.5,.8,n3(vec3(n.x*2.+n.z,h*30.+n3(n*5.)*2.,n.z*2.5-uAir*.02)))*band;c=mix(c,light,veil*.20);
        c+=vec3(1.,.62,.26)*shafts(n,uAir)*.10;
        c+=vec3(1.,.66,.26)*(pow(s,420.)*.55+pow(s,1500.)*.7);
        // Where the canyon floor fades out it has the color of the haze.
        c=mix(mix(vec3(.56,.42,.45),vec3(1.0,.62,.42),pow(max(0.,dot(n,normalize(vec3(.62,.12,-1.)))),4.)),c,smoothstep(-.01,.07,n.y));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // The sun itself, as a color of the screen: white gold with a yellow rim and a wide, soft bloom.
        float a=acos(min(s,1.));vec3 q1=mat3(viewMatrix)*n,q2=mat3(viewMatrix)*${v3(SUN)};if(s>.7&&q1.z<-.1&&q2.z<-.1)a=length(q1.xy/q1.z-q2.xy/q2.z)*.77;gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.95,.66),(exp(-max(a-.034,0.)*48.)*.55));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(vec3(1.,.995,.93),vec3(1.,.97,.66),smoothstep(.012,.036,a)),1.-smoothstep(.0335,.0375,a));
      }`,
  });
  const sky = new T.Mesh(new T.SphereGeometry(10, 32, 20), m);
  sky.renderOrder = 5; // after everything solid, so that hidden sky costs nothing
  sky.frustumCulled = false;
  return sky;
}
