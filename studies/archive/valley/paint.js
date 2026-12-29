// The surfaces of the valley: lacquered planks, turned hills, varnished trees, brass, resin, sky and haze.
// All of it is worked out from noise in space: nothing repeats, nothing is a picture.
import * as T from 'three';
import { NOISE } from '../common/pbr.js';
import { SHOT, ray } from './shot.js';

export const SUN = new T.Vector3(-0.6, 0.66, -0.45).normalize();
const DISC = ray(127, 78, 1).sub(new T.Vector3(0, SHOT.eye, 0)).normalize(); // where the picture shows it
const v3 = (v) => `vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)})`;
const rgb = (hex) => { const c = new T.Color(hex); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };

// ---- haze: peach toward the sun, lilac away from it; it lies in the valleys far away like milk
const HAZE = `varying vec3 vWorld;
vec3 hazeOf(vec3 d){float s=max(0.,dot(normalize(d.xz+1e-5),normalize(vec2(${DISC.x.toFixed(3)},${DISC.z.toFixed(3)}))));
  return mix(${rgb('#d3d4dd')},${rgb('#f6d2ba')},smoothstep(.93,1.,s));}
vec3 haze(vec3 c,float much){vec3 d=vWorld-cameraPosition;float far=length(d);
  float f=1.-exp(-pow(far/160.,2.4));f+=(1.-f)*smoothstep(12.,-6.,vWorld.y)*smoothstep(50.,105.,far)*.82;
  return mix(c,hazeOf(d),f*much);}
`;
const VWORLD = `#include <project_vertex>
{vec4 q=vec4(transformed,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;
#endif
vWorld=(modelMatrix*q).xyz;}`;
export function mist(s, much = 1) {
  s.vertexShader = 'varying vec3 vWorld;\n' + s.vertexShader.replace('#include <project_vertex>', VWORLD);
  s.fragmentShader = HAZE + s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight=haze(outgoingLight,${much.toFixed(2)});\n#include <opaque_fragment>`).replace('#include <fog_fragment>', '');
}
// The toys stand out: less haze on them.
export const thin = (s) => mist(s, 0.3);

function patched(params, key, { vertex = '', begin = '', head = '', color = '', uniforms = {}, last, much = 1 } = {}) {
  const m = new T.MeshPhysicalMaterial(params);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'varying vec3 vAt,vOut;\n' + vertex + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;vOut=normal;' + begin);
    s.fragmentShader = (`varying vec3 vAt,vOut;float gRough,gUp,gCoat;vec3 gGlow;${NOISE}\n${head}\n` + s.fragmentShader)
      .replace('#include <color_fragment>', '#include <color_fragment>\ngRough=roughness;gGlow=vec3(0.);gUp=0.;gCoat=1.;\n' + color)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough,.05,1.);')
      .replace(
        '#include <normal_fragment_maps>',
        `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        vec3 g=sign(det)*(dFdx(gUp)*r1+dFdy(gUp)*r2);normal=normalize(abs(det)*normal-g);}`,
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGlow;');
    last?.(s);
    mist(s, much);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

export function makeCoats() {
  // What the planks pick up of him: where he is, how bright his horn burns, a mirror.
  const glow = { uPip: { value: new T.Vector4(0, -99, 0, 1) }, uMirror: { value: null }, uMirrorOn: { value: 0 }, uScreen: { value: new T.Vector2(1, 1) } };
  // Planks. way: along, how far from the side edge, how far to the next seam, width of the rim. grain: across, along, own number.
  const wood = patched({ roughness: 0.4, vertexColors: true, envMapIntensity: 0.55, specularIntensity: 0.8 }, 'valley-wood', {
    much: 0.5,
    uniforms: glow,
    vertex: 'attribute vec4 way;attribute vec3 grain,band;varying vec4 vWay;varying vec3 vGrain,vBand;\n',
    begin: 'vWay=way;vGrain=grain;vBand=band;',
    head: 'uniform sampler2D uMirror;uniform vec4 uPip;uniform float uMirrorOn;uniform vec2 uScreen;varying vec4 vWay;varying vec3 vGrain,vBand;',
    color: `float up=smoothstep(.30,.75,normalize(vOut).y),px=length(fwidth(vAt)),o=vGrain.z*5.7;
      vec2 u=vGrain.xy;float bend=fbm(vec3(u.x*.22,u.y*.55,o))*1.6;
      // Long fibers across the way, short pores in them; on the sides they stand upright.
      float show=1.-smoothstep(.07,.20,px),fineShow=1.-smoothstep(.025,.075,px);
      float broad=fbm(vec3(u.x*.30,(u.y+bend)*2.1,o)),fiber=mix(.5,n3(vec3(u.x*.55,(u.y+bend*.4)*14.,o)),show),hair=mix(.5,n3(vec3(u.x*1.1,(u.y+bend*.2)*30.,o+3.)),fineShow);
      float pore=smoothstep(.70,.86,n3(vec3(u.x*2.1,u.y*34.,o+9.)))*fineShow;
      float rim=smoothstep(vWay.w+.012+px*.5,vWay.w-.012-px*.5,vWay.y);
      vec3 top=vColor.rgb*(.74+.52*broad)*(.83+.34*fiber)*(.86+.28*hair)*(1.-.35*pore);top=mix(top,top*vec3(1.05,.86,.74),smoothstep(.45,.75,fbm(vec3(u.x*.5,(u.y+bend)*.9,o+20.)))*.7);
      // The rim runs along the way.
      float turn=fbm(vec3(u.y*.5,vWay.y*5.,o+4.))*.6+mix(.5,n3(vec3(u.y*.8,vWay.y*34.,o)),fineShow)*.4;
      vec3 edge=mix(vBand,vColor.rgb,.5)*(.86+.42*turn);top=mix(top,edge,rim);
      float sideways=vWay.x+vGrain.x*.7,drip=fbm(vec3(sideways*5.,vAt.y*.55,o)),streak=mix(.5,n3(vec3(sideways*21.,vAt.y*1.1,o)),show);
      vec3 flank=vBand*(.84+.46*drip)*(.86+.28*streak);
      vec3 c=mix(flank,top,up);
      // A cut between rim and plank, and between planks; here and there a splinter shines beside it.
      float w=.013+px*.4,cut=(1.-smoothstep(w,w+.014+px*.6,abs(vWay.y-vWay.w)))*up,gap=1.-smoothstep(.026,.050+px*1.0,vWay.z);
      float bits=n3(vAt*6.5+o)*.55+n3(vAt*2.1+o+7.)*.45,deep=max(cut*.95,gap)*(.016/(.016+px*.25));
      c=mix(c,c*vec3(.22,.13,.10),deep);
      float chip=smoothstep(.55,.72,bits*.7+.3*n3(vAt*26.))*show;
      c=mix(c,vec3(.93,.72,.50),chip*.22*max(up*(1.-smoothstep(.02,.05,abs(vWay.y-vWay.w-.03))),(1.-smoothstep(.04,.09,vWay.z))*(1.-gap)));
      // Lacquer worn thin on the corner, pale wood below.
      float corner=smoothstep(.05,.12,vWay.z)*smoothstep(.02,.40,normalize(vOut).y)*(1.-smoothstep(.62,.98,normalize(vOut).y));
      c=mix(c,vec3(.90,.70,.46),clamp(corner*(.12+.9*smoothstep(.35,.62,bits)),0.,.85));
      gUp=-deep*.020+(streak-.5)*.004*(1.-up)-pore*.0004-corner*smoothstep(.45,.6,bits)*.004;
      gRough=mix(.50,.33,up)+(fiber-.5)*.16+pore*.2+corner*.2;gCoat=1.-corner*.7-deep;
      diffuseColor.rgb=c;`,
    last: (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `{float flat1=smoothstep(.6,.95,vOut.y)*step(abs(uPip.y-vWorld.y),6.);vec3 v=normalize(cameraPosition-vWorld);
        // The pink of his horn on the lacquer: where the sun shines through it, and stretched toward the eye.
        // Lacquer under a low sun: warm sheets of light, torn by the grain.
        {vec3 rr=reflect(-v,vec3(0.,1.,0.));float s=max(0.,dot(normalize(rr.xz),normalize(vec2(-.60,-.80)))),low=pow(1.-max(0.,v.y),2.);
        float sheet=smoothstep(.30,.75,fbm(vec3(vWorld.xz*vec2(.55,.32),3.))),thread=n3(vec3(vWorld.x*3.,vWorld.z*26.,2.))*.6+n3(vec3(vWorld.x*9.,vWorld.z*60.,5.))*.4;
        outgoingLight+=vec3(1.,.74,.42)*pow(s,6.)*low*sheet*smoothstep(.35,.8,thread)*dot(outgoingLight,vec3(.33))*8.*flat1;}
        vec2 q=vWorld.xz-uPip.xz;float near=exp(-abs(uPip.y-vWorld.y)*.7);
        vec2 s1=q-vec2(.72,1.75);float pool=exp(-dot(s1*vec2(1.9,.75),s1*vec2(1.9,.75)));
        float grainy=.65+.7*n3(vec3(vWorld.x*2.,vWorld.z*17.,1.));
        outgoingLight+=vec3(1.,.09,.32)*uPip.w*near*flat1*(pool*.50*(1.-.6*uMirrorOn)*grainy+exp(-dot(q,q)*.16)*.05);
        #ifdef MIRROR
        vec2 u=gl_FragCoord.xy/uScreen;vec4 m=vec4(0.);
        for(int i=0;i<7;i++){float k=float(i)-3.;m+=texture2D(uMirror,vec2(u.x+k*.0016,1.-u.y-abs(k)*.0030));}
        m/=7.;float fr=mix(.12,.60,pow(1.-abs(v.y),3.));outgoingLight=mix(outgoingLight,m.rgb*vec3(1.,.9,.8),m.a*fr*flat1*near*uMirrorOn);
        #endif
        }
        #include <opaque_fragment>`,
      );
    },
  });
  // Hills: turned wood under soft paint. Fine rings run around, the paint drifts a little.
  const niche = { uNiche: { value: Array.from({ length: 4 }, () => new T.Matrix4()) }, uHole: { value: Array.from({ length: 4 }, () => new T.Vector2(-1, 0)) } };
  const sage = patched({ roughness: 0.62, vertexColors: true, envMapIntensity: 0.55, specularIntensity: 0.55 }, 'valley-sage', {
    uniforms: niche,
    vertex: 'attribute vec2 dome;varying vec2 vDome;\n',
    begin: 'vDome=dome;',
    head: 'float gStreak;uniform mat4 uNiche[4];uniform vec2 uHole[4];varying vec2 vDome;',
    color: `for(int i=0;i<4;i++){vec3 h=(uNiche[i]*vec4(vAt,1.)).xyz;if(length(h.xy)<uHole[i].x&&h.z>uHole[i].y+.02&&h.z<uHole[i].x*1.6)discard;}
      float px=length(fwidth(vAt)),show=1.-smoothstep(.04,.22,px),fine=1.-smoothstep(.010,.05,px);
      float big=fbm(vAt*.33),mid=fbm(vec3(vDome.x*.7,vDome.y*3.2,2.)),ring=mix(.5,n3(vec3(vDome.x*2.6,vDome.y*13.,5.)),show),hair=mix(.5,n3(vec3(vDome.x*4.5,vDome.y*34.,8.)),fine);
      vec3 c=vColor.rgb*(.74+.52*big)*(.84+.32*mid)*(.92+.16*ring)*(.80+.40*hair)*mix(.62,1.12,smoothstep(-4.,9.,vWorld.y));
      c=mix(c,c*vec3(1.35,1.18,.80),smoothstep(.5,.75,fbm(vAt*.7+9.))*.35);
      gStreak=smoothstep(.35,.75,mix(ring,hair,.5));gUp=((ring-.5)*.0025+(hair-.5)*.003);gRough=.60+(ring-.5)*.2;
      diffuseColor.rgb=c;`,
    // Low sun runs along whatever turns away from us, as on flock.
    last: (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `{vec3 v=normalize(cameraPosition-vWorld),n=inverseTransformDirection(normal,viewMatrix);
        float rim=pow(1.-max(0.,dot(v,n)),2.6);outgoingLight+= (vColor.rgb*2.0+vec3(.12,.11,.06))*vec3(1.,.90,.68)*rim*(.55+.8*gStreak)*(.12+max(0.,dot(n,${v3(SUN)})+.25))*1.0;}
        #include <opaque_fragment>`,
      );
    },
  });
  const brass = patched({ roughness: 0.3, metalness: 0.72, envMapIntensity: 1.15 }, 'valley-brass', {
    much: 0.3,
    vertex: 'attribute vec4 kind;varying vec2 vEdge;\n',
    begin: 'vEdge=kind.xy;',
    head: 'varying vec2 vEdge;',
    color: `float a=fbm(vAt*3.1),b=n3(vAt*13.+4.),d=n3(vAt*31.),dark=step(vEdge.y,.5);
      vec3 c=mix(vec3(.60,.34,.09),vec3(.80,.52,.18),a);c*=.92+.24*smoothstep(.45,.8,d*.6+b*.4);c=mix(c,vec3(1.,.80,.44),smoothstep(.45,1.,vEdge.x+(b-.5)*.5)*.7);
      // Old lacquer has gone brown in the pits.
      c=mix(c,vec3(.36,.19,.07),smoothstep(.56,.80,fbm(vAt*5.+7.))*.16);c=mix(c,vec3(.03,.02,.015),dark);
      #ifdef USE_COLOR
      c*=vColor.rgb;
      #endif

      gUp=(a*.5+b*.3+d*.2)*.006;gRough=.24+a*.2+dark*.4;diffuseColor.rgb=c;`,
  });
  const steel = patched({ color: '#cbbcae', metalness: 1, roughness: 0.18, envMapIntensity: 1.15 }, 'valley-steel', { color: 'float a=fbm(vAt*vec3(4.,9.,4.));gRough=.13+a*.14;diffuseColor.rgb*=.75+.4*a;' });
  // Turned trees, varnished.
  const leaf = patched({ roughness: 0.42, vertexColors: true, envMapIntensity: 0.6, specularIntensity: 0.35, clearcoat: 0.06, clearcoatRoughness: 0.4 }, 'valley-leaf', {
    color: `float a=atan(vAt.x,vAt.z),isWood=step(vColor.g,vColor.r),r=length(vAt.xz);
      float px=length(fwidth(vAt)),show=1.-smoothstep(.003,.010,px);
      float drift=fbm(vAt*vec3(5.,3.,5.)),run=mix(.5,n3(vec3(sin(a)*13.,cos(a)*13.,vAt.y*4.)),1.-smoothstep(.01,.05,px)),hair=mix(.5,n3(vec3(sin(a)*34.,cos(a)*34.,vAt.y*7.)),show);
      vec3 c=diffuseColor.rgb*.74*(.72+.56*drift)*(.82+.36*run)*(.88+.24*hair);
      c=mix(c,c*vec3(1.75,1.35,.55),smoothstep(.45,.75,fbm(vAt*vec3(7.,2.5,7.)+3.))*.4*(1.-isWood));
      gUp=((run-.5)*.005+(hair-.5)*.003);gRough=mix(.40,.62,isWood)-(run-.5)*.2;diffuseColor.rgb=c;`,
    last: (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `{vec3 v=normalize(cameraPosition-vWorld),n=inverseTransformDirection(normal,viewMatrix);float rim=pow(1.-max(0.,dot(v,n)),2.4);
        outgoingLight+=(vColor.rgb*2.5+vec3(.18,.13,.05))*vec3(1.,.86,.55)*rim*max(0.,dot(n,${v3(SUN)})+.2)*2.2;}
        #include <opaque_fragment>`,
      );
    },
  });
  return {
    wood, sage, brass, steel, leaf, glow,
    niches: (list) => list.forEach(([m, r, z], i) => (niche.uNiche.value[i].copy(m), niche.uHole.value[i].set(r, z))),
  };
}

// Clear blue resin, poured into the valley: ripples set in it, light on the floor below.
export function makeRiver() {
  const time = { value: 0 };
  const water = new T.ShaderMaterial({
    uniforms: { t: time },
    vertexShader: 'attribute vec4 way;varying vec4 w;varying vec3 vWorld;void main(){w=way;vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}',
    fragmentShader: `varying vec4 w;uniform float t;${NOISE}
      ${HAZE}
      float waves(vec2 p){p+=vec2(fbm(vec3(p*.5,t*.05)),fbm(vec3(p*.5+7.,t*.05)))*1.6;return fbm(vec3(p*vec2(.55,1.5),t*.12))*.75+n3(vec3(p*vec2(1.6,5.),t*.25))*.25;}
      float net(vec2 p){float a=0.;mat2 r=mat2(.8,-.6,.6,.8);for(int i=0;i<3;i++){p=r*p*1.45+vec2(t*.10,-t*.07);p+=.6*sin(p.yx*1.6+t*.2);a+=1.-abs(sin(p.x)+cos(p.y))*.5;}return a/3.;}
      void main(){vec3 v=normalize(cameraPosition-vWorld);vec2 p=vWorld.xz;float far=length(cameraPosition-vWorld),px=length(fwidth(p));
        float e=.05+px*.5,h=waves(p),hx=waves(p+vec2(e,0.)),hz=waves(p+vec2(0.,e));
        vec3 n=normalize(vec3((h-hx)/e*.09,1.,(h-hz)/e*.09));
        // The floor of the pool, bent by the ripples.
        vec2 low=p-v.xz/max(.3,v.y)*.8+n.xz*1.6;float web=net(low*.95),line=smoothstep(.70,.92,web),soft=smoothstep(.35,.85,net(low*.45+3.)),edge=w.y;
        float deep=smoothstep(.0,1.8,edge);
        vec3 c=mix(vec3(.12,.52,.68),vec3(.025,.215,.350),deep);c=mix(c,vec3(.045,.36,.58),soft*.65);
        c+=vec3(.42,.72,.80)*line*(.22+.45*soft);
        vec3 r=reflect(-v,n);float fr=.035+.965*pow(1.-max(0.,dot(v,n)),5.);
        vec3 sky=mix(${rgb('#d9ecf2')},${rgb('#8fc2ee')},smoothstep(.05,.45,r.y));
        // Hills stand in the reflection, broken up by the ripples.
        sky=mix(sky,${rgb('#7fa79c')},.45*smoothstep(.36,.12,r.y+(h-.5)*.3)*smoothstep(.2,.8,n3(vec3(p*vec2(.35,.2),3.))));
        c=mix(c,sky,min(.55,fr*1.7));
        // Glints: long, broken, wherever a ripple leans toward the light.
        float s=max(0.,dot(normalize(r),normalize(vec3(-.30,.42,-1.))));
        float g1=smoothstep(.60,.80,h+.35*(s-.6))*smoothstep(.45,.75,n3(vec3(p*vec2(.45,.35)+4.,t*.08)));
        c+=vec3(1.,.96,.88)*(g1*.38+pow(s,40.)*.9*smoothstep(.40,.62,n3(vec3(p*vec2(3.,9.),t*.3))));
        // Foam and light along the bank.
        float foam=(1.-smoothstep(.0,.22+.16*n3(vec3(p*3.,t*.2)),edge));c=mix(c,vec3(.62,.88,.95),foam*.55);
        gl_FragColor=vec4(haze(c,1.),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  // The raised lip and the bubbles: clear, seen by their bright edges.
  const clear = (body, extra = '') =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `${extra ? 'attribute vec2 run;varying vec2 vRun;' : ''}varying vec3 vWorld,n;void main(){vec4 q=vec4(position,1.);vec3 o=normal;${extra ? 'vRun=run;' : ''}
        #ifdef USE_INSTANCING
        q=instanceMatrix*q;o=mat3(instanceMatrix)*o;
        #endif
        vWorld=q.xyz;n=normalize(o);gl_Position=projectionMatrix*viewMatrix*q;}`,
      fragmentShader: `varying vec3 n;${extra}${NOISE}
        ${HAZE}
        void main(){vec3 v=normalize(cameraPosition-vWorld),m=normalize(n);m*=sign(dot(m,v));float f=1.-abs(dot(m,v));vec3 r=reflect(-v,m);
          vec3 sky=mix(${rgb('#f6dcc8')},${rgb('#a9c8f0')},smoothstep(.0,.6,r.y));float s=max(0.,dot(r,${v3(SUN)}));
          ${body}
          gl_FragColor=vec4(haze(c,1.),a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
  const bank = clear(
    `float top=smoothstep(.55,.95,abs(n.y)),x=vRun.x,low=smoothstep(-1.95,-2.6,vWorld.y);
      // Light stands in the wall in upright bars.
      float bar=smoothstep(.55,.85,n3(vec3(x*2.6,vWorld.y*.4,1.))),thinBar=smoothstep(.62,.85,n3(vec3(x*8.,vWorld.y*.3,4.)));
      vec3 c=mix(vec3(.12,.56,.82),sky,.06+.25*f);c=mix(c,vec3(1.,.97,.90),max(top*.8,bar*.35+thinBar*.3));
      float a=.22+.22*f*f+.62*top+bar*.12+thinBar*.14+.30*smoothstep(.75,1.,low);a=min(a,.94);`,
    'varying vec2 vRun;',
  );
  bank.side = T.DoubleSide;
  const bubble = clear('float ring=smoothstep(.28,.62,f)*(1.-.5*smoothstep(.85,1.,f)),lit=pow(max(0.,dot(m,normalize(vec3(-.45,.75,.5)))),40.);float a=.08+.95*ring*(.7+.3*m.y)+lit;vec3 c=mix(vec3(.35,.66,.80),vec3(.95,1.,1.),ring);c+=lit;a=min(a,1.);');
  return { water, bank, bubble, time };
}

// ---- sky
export function makeSky() {
  const sky = new T.Mesh(
    new T.SphereGeometry(300, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',
      // Angles are written as rows of the picture, 1500 to one.
      fragmentShader: `varying vec3 d;void main(){vec3 n=normalize(d);float h=n.y/length(n.xz)*1500.,s=distance(n,${v3(DISC)})*1755.;
        vec3 c=mix(${rgb('#dad8e2')},${rgb('#c4d8f3')},smoothstep(0.,55.,h));c=mix(c,${rgb('#aecdf3')},smoothstep(45.,125.,h));c=mix(c,${rgb('#93bdf0')},smoothstep(110.,215.,h));c=mix(c,${rgb('#5f96dc')},smoothstep(215.,1500.,h));
        c=mix(c,${rgb('#f3d6d2')},.98*smoothstep(440.,130.,s));c=mix(c,${rgb('#f6d3c4')},smoothstep(190.,60.,s));c=mix(c,${rgb('#fbe3cc')},smoothstep(80.,46.,s));
        c=mix(c,${rgb('#fefeec')},smoothstep(47.5,44.5,s));gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  return sky;
}
// The glare of the sun, laid over hills and trees. It stands where the sun stands.
export function makeGlare() {
  const m = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 q;void main(){float r=length(q),e=smoothstep(1.,.6,r);gl_FragColor=vec4((vec3(.13,.055,.030)*exp(-r*r*13.)+vec3(.08,.040,.016)*exp(-r*r*4.))*e*smoothstep(.09,.2,r),1.);}',
    }),
  );
  m.renderOrder = 6;
  m.frustumCulled = false;
  m.name = 'glare';
  return { mesh: m, put: (c) => (m.position.copy(c.position).addScaledVector(DISC, 100), m.quaternion.copy(c.quaternion), m.scale.setScalar(58)) };
}
// The same light for reflections, with a big soft lamp behind the camera on the left, as in a studio.
export function skyLight() {
  const s = new T.Scene();
  s.add(
    new T.Mesh(
      new T.SphereGeometry(30, 32, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 d;void main(){vec3 n=normalize(d);float s=max(0.,dot(n,normalize(vec3(-.62,.42,-.66))));
          vec3 c=mix(vec3(.84,.62,.42),vec3(.40,.58,.92),smoothstep(-.02,.65,n.y));
          c=mix(c,vec3(.36,.25,.12),smoothstep(.02,-.25,n.y));
          c+=vec3(1.,.68,.36)*pow(s,5.)*1.2+vec3(1.,.82,.56)*smoothstep(.95,.985,s)*12.;
          c+=vec3(1.,.94,.86)*smoothstep(.86,.95,dot(n,normalize(vec3(.12,.62,.78))))*4.;
          c+=vec3(.55,.66,.9)*smoothstep(.7,.95,dot(n,normalize(vec3(.9,.3,.2))))*.8;
          gl_FragColor=vec4(c,1.);}`,
      }),
    ),
  );
  return s;
}
// Clouds of soft round puffs, lit from the left: middle and radius of each in pixels of the picture.
const CLOUDS = [
  { d: 230, box: [440, -10, 750, 130], low: [88, 90], puffs: [[665, 86, 26], [697, 84, 21], [622, 56, 42], [590, 72, 44], [556, 50, 41], [535, 80, 34], [510, 72, 21], [482, 88, 19], [640, 82, 30]] },
  { d: 240, box: [880, 30, 1130, 142], low: [112, 101], puffs: [[1084, 107, 17], [1066, 103, 22], [1031, 84, 33], [1010, 96, 30], [992, 90, 28], [957, 100, 21], [975, 106, 24], [925, 112, 16], [940, 110, 18], [1048, 100, 26]] },
  { d: 235, box: [1400, -30, 1640, 78], low: [53, 49], puffs: [[1600, 30, 24], [1560, 20, 34], [1516, 24, 32], [1500, 38, 24], [1476, 40, 22], [1445, 54, 17], [1460, 50, 18]] },
];
export function clouds() {
  return CLOUDS.map(({ d, box: [x0, y0, x1, y1], low, puffs }) => {
    const K = 2, c = document.createElement('canvas'), w = (c.width = (x1 - x0) * K), h = (c.height = (y1 - y0) * K), g = c.getContext('2d'), out = g.createImageData(w, h);
    const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); },
      high = new Float32Array(w * h), cover = new Float32Array(w * h);
    // One soft body: how thick the cloud is at every point, then its slope toward the sun.
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const x = x0 + i / K, y = y0 + j / K, q = j * w + i;
        for (const [cx, cy, R] of puffs) {
          const l = Math.hypot(x - cx, y - cy) / R, t = l < 1 ? R * Math.sqrt(1 - l * l) : 0, k = 9, e = Math.max(k - Math.abs(high[q] - t), 0) / k;
          high[q] = Math.max(high[q], t) + (t > 0 ? e * e * k * 0.25 : 0);
          cover[q] = Math.max(cover[q], ease(1.05, 0.84, l));
        }
      }
    for (let pass = 0; pass < 2; pass++)
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const from = high.slice();
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, n = 0; for (let u = -4; u <= 4; u++) { const a = i + u * dx, b = j + u * dy; if (a >= 0 && b >= 0 && a < w && b < h) (s += from[b * w + a]), n++; } high[j * w + i] = s / n; }
      }
    for (let j = 1; j < h - 1; j++)
      for (let i = 1; i < w - 1; i++) {
        const x = x0 + i / K, y = y0 + j / K, q = j * w + i, gx = (high[q + 1] - high[q - 1]) * K * 0.5, gy = (high[q + w] - high[q - w]) * K * 0.5,
          m = ease(0.1, 1.15, (gx * 0.74 + gy * 0.67) / Math.sqrt(1 + 0.3 * (gx * gx + gy * gy))), base = low[0] + ((low[1] - low[0]) * (x - x0 - 30)) / (x1 - x0 - 60);
        out.data.set([217 + 38 * m, 208 + 36 * m, 218 + 12 * m, 238 * cover[q] * ease(7, -9, y - base)], q * 4);
      }
    g.putImageData(out, 0, 0);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(new T.PlaneGeometry(((x1 - x0) / SHOT.f) * d, ((y1 - y0) / SHOT.f) * d), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
    m.position.copy(ray((x0 + x1) / 2, (y0 + y1) / 2, d));
    m.renderOrder = -5;
    m.name = 'cloud';
    return m;
  });
}
