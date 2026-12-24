// The surfaces of the place: planks, carved hills, brass, resin, sky and haze.
import * as T from 'three';
import files from 'valley-textures';

export const SUN = new T.Vector3(-0.8, 0.56, -0.3).normalize();
export const WARM = '#ffcf9c',
  COOL = '#c3d3ec';
export async function loadCoats(renderer) {
  const tex = {};
  for (const n of Object.keys(files)) {
    const i = new Image();
    i.src = files[n];
    await i.decode();
    const t = (tex[n] = new T.Texture(i));
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    if (n !== 'chips') t.colorSpace = T.SRGBColorSpace;
    t.needsUpdate = true;
  }
  return tex;
}

// ---- haze: warm toward the sun, blue away from it, thickest in the hollows
export const air = { warm: { value: new T.Color(WARM) }, cool: { value: new T.Color(COOL) }, sun: { value: SUN }, thick: { value: 1 } };
const HAZE = `varying vec3 vWorld;uniform vec3 uWarm,uCool,uSun;uniform float uThick;
vec3 hazeOf(vec3 d){float s=max(0.,dot(normalize(d.xz+1e-5),normalize(uSun.xz)));return mix(uCool,uWarm,pow(s,2.5));}
vec3 haze(vec3 c){vec3 d=vWorld-cameraPosition;float far=length(d);
float f=1.-exp(-pow(far*.0060*uThick,1.9));f+=(1.-f)*smoothstep(3.,-4.,vWorld.y)*smoothstep(24.,58.,far)*.42*min(1.,uThick);
return mix(c,hazeOf(d),f);}
`;
export function mist(s) {
  Object.assign(s.uniforms, { uWarm: air.warm, uCool: air.cool, uSun: air.sun, uThick: air.thick });
  s.vertexShader =
    'varying vec3 vWorld;\n' +
    s.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      {vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      vWorld=(modelMatrix*q).xyz;}`,
    );
  s.fragmentShader = HAZE + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=haze(outgoingLight);\n#include <opaque_fragment>').replace('#include <fog_fragment>', '');
}
function patched(params, key, { vertex = '', begin = '', head = '', color = '', normal = '', glow = '', uniforms = {}, last } = {}) {
  const m = new T.MeshStandardMaterial(params);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'varying vec3 vAt,vOut;\n' + vertex + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;vOut=normal;' + begin);
    s.fragmentShader = (
      `varying vec3 vAt,vOut;float gRough,gUp;vec3 gGlow;
      vec3 tri(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z;}
      float hash(float n){return fract(sin(n*127.1)*43758.5453);}
      ` +
      head + '\n' +
      s.fragmentShader
    )
      .replace('#include <color_fragment>', '#include <color_fragment>\ngRough=roughness;gGlow=vec3(0.);gUp=0.;\n' + color)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough,.05,1.);')
      .replace(
        '#include <normal_fragment_maps>',
        `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        vec3 g=sign(det)*(dFdx(gUp)*r1+dFdy(gUp)*r2);normal=normalize(abs(det)*normal-g);}` + normal,
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGlow;');
    last?.(s);
    mist(s);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

export function makeCoats(tex, { fine }) {
  // What the planks pick up of him: where he is, how bright his horn burns, a mirror.
  const glow = { uPip: { value: new T.Vector4(0, -99, 0, 1) }, uMirror: { value: null }, uMirrorOn: { value: 0 }, uScreen: { value: new T.Vector2(1, 1) } };
  // Planks. `way`: how far along, how far from the side edge, how far to the far end, which piece.
  const wood = patched({ roughness: 0.4, envMapIntensity: 0.85 }, 'wood' + fine, {
    uniforms: { tWood: { value: tex['14-path-wood'] }, ...glow },
    vertex: 'attribute vec4 way;varying vec4 vWay;varying vec3 vOn;\n',
    begin: `vWay=way;vOn=normal;
      #ifdef USE_INSTANCING
      vOn=normal;
      #endif
      `,
    head: 'uniform sampler2D tWood,uMirror;uniform vec4 uPip;uniform float uMirrorOn;uniform vec2 uScreen;varying vec4 vWay;varying vec3 vOn;',
    color: `float s=vWay.x,ends=min(vWay.x,vWay.z),piece=vWay.w,up=smoothstep(.35,.8,vOn.y);
      float cutAt=4.3,k=floor(s/cutAt+piece*.37),f=(s/cutAt+piece*.37-k)*cutAt,seam=min(f,cutAt-f);
      if(piece<0.){k=-piece;seam=9.;}
      float pick=hash(k+1.7+piece*3.1),rosy=smoothstep(.50,.58,pick);
      vec2 g=up>.5?vAt.xz*vec2(.17,.22)+pick*7.:vec2(vAt.y*.35,(abs(vOn.x)>abs(vOn.z)?vAt.z:vAt.x)*.35)+pick*3.;
      vec3 w1=texture2D(tWood,g).rgb,w2=texture2D(tWood,g.yx*vec2(.0,.0)+g*vec2(.55,2.6)+.31).rgb;
      float grain=(w1.g+w2.g)*.5;grain=clamp((grain-.60)*10.,-1.5,1.3);
      vec3 cream=vec3(.76,.565,.34),rose=vec3(.60,.40,.29),honey=vec3(.80,.45,.035);
      vec3 top=mix(cream,rose,rosy*.85)*(.93+.14*hash(k+9.));
      float rim=piece<0.?min(vWay.y,ends):vWay.y;
      float border=1.-smoothstep(.36,.38,rim);
      // The edge strip is honey, except on some rosy pieces.
      vec3 band=mix(honey,rose*vec3(1.02,.98,.92),rosy*step(.72,hash(k+4.))*step(0.,piece));
      vec3 c=mix(top,mix(band*1.12,top,.12),border*up);c=mix(band*(.92+.1*hash(k+3.)),c,up);
      c*=1.+grain*mix(.30,.27,up);
      float worn=smoothstep(.35,.9,grain*.35+w1.r*.5+(1.-smoothstep(.0,.30,min(rim,ends))*1.)*.35);
      c=mix(c,vec3(.98,.74,.42),worn*.30*(1.-smoothstep(.1,.32,rim)));
      float px=length(fwidth(vAt))*.8;float line=max((1.-smoothstep(.008,.02+px,abs(rim-.37)))*.03/(.03+px)*.8,1.-smoothstep(.012,.03+px,seam))*step(.0,up-.2);
      line=max(line,(1.-up)*(1.-smoothstep(.012,.03+px,seam)));
      c*=1.-.62*line;gUp=-line*.02+grain*.002;
      // Dirt gathers low on the sides.
      c*=mix(1.,.55+.45*smoothstep(-1.35,-.2,vAt.y-0.*piece),0.);
      gRough=mix(.58,.29,up)-grain*.09+line*.3+rosy*.03;
      diffuseColor.rgb=c;
      #ifdef USE_INSTANCING
      #endif
      `,
    last: (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `{float flat1=smoothstep(.6,.95,vOn.y);vec3 v=normalize(cameraPosition-vWorld);
        // The pink of his horn, stretched toward the eye as lacquer does.
        vec2 q=vWorld.xz-uPip.xz,toEye=normalize(cameraPosition.xz-uPip.xz);float a=dot(q,toEye),b=dot(q,vec2(-toEye.y,toEye.x));
        float near=exp(-abs(uPip.y-vWorld.y)*.7);
        float lick=exp(-b*b*2.6)*smoothstep(-.6,1.0,a)*exp(-max(0.,a-1.)*.62);
        float pool=exp(-dot(q,q)*.22);
        // The low light in the sky glides over the lacquer.
        vec3 r=reflect(-v,normalize(vec3(vOn.x,vOn.y,vOn.z)));float sheen=pow(max(0.,dot(r,normalize(vec3(-.50,.40,-1.)))),16.);
        outgoingLight+=vec3(1.,.74,.44)*sheen*flat1*.30*smoothstep(.44,.20,gRough);
        outgoingLight+=vec3(1.,.05,.30)*uPip.w*near*flat1*(lick*.55*(1.-.75*uMirrorOn)+pool*.035);
        #ifdef MIRROR
        vec2 u=gl_FragCoord.xy/uScreen;vec4 m=vec4(0.);
        for(int i=0;i<7;i++){float k=float(i)-3.;m+=texture2D(uMirror,vec2(u.x+k*.0016,1.-u.y-abs(k)*.0030));}
        m/=7.;float fr=mix(.24,.70,pow(1.-abs(v.y),3.));outgoingLight=mix(outgoingLight,m.rgb*vec3(1.,.9,.8),m.a*fr*flat1*near*uMirrorOn);
        #endif
        }
        #include <opaque_fragment>`,
      );
    },
  });
  if (fine) wood.defines = { MIRROR: 1 };
  // Hills: carved and painted, long strokes that run down from the top.
  const sage = patched({ roughness: 0.62, vertexColors: true, envMapIntensity: 0.55 }, 'sage', {
    uniforms: { tHill: { value: tex['15-hill-paint'] } },
    vertex: 'attribute vec2 dome;varying vec2 vDome;\n',
    begin: 'vDome=dome;',
    head: 'uniform sampler2D tHill;varying vec2 vDome;',
    color: `vec3 w=pow(abs(normalize(vOut)),vec3(4.));w/=w.x+w.y+w.z;
      vec3 big=texture2D(tHill,vDome*vec2(.055,.16)).rgb,small=tri(tHill,vAt.yzx*.23+.4,w);
      float stroke=(big.g-.25)*1.7+(small.g-.25)*.8,gold=clamp((big.r-big.g+.02)*5.,0.,1.);
      vec3 c=vColor.rgb*(1.+clamp(stroke,-.55,.75)*.85);
      c=mix(c,vec3(.62,.55,.20),gold*.16);
      // Paint rubbed thin where a hill turns over.
      gUp=stroke*.045;gRough=.60-stroke*.18;
      c*=mix(.58,1.,smoothstep(-3.6,5.,vAt.y));
      diffuseColor.rgb=c;`,
    // Where a hill turns away the low sun runs along it.
    last: (s) => {
      s.uniforms.uSunny = { value: SUN };
      s.fragmentShader = 'uniform vec3 uSunny;\n' + s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `{vec3 v=normalize(cameraPosition-vWorld),n=inverseTransformDirection(normal,viewMatrix);
        outgoingLight+=vec3(1.,.74,.32)*pow(1.-max(0.,dot(v,n)),2.5)*max(0.,dot(n,uSunny)+.15)*.42;}
        #include <opaque_fragment>`,
      );
    },
  });
  const brass = patched({ roughness: 0.36, metalness: 0.92, envMapIntensity: 1.25, color: '#ffffff' }, 'brass', {
    uniforms: { tBrass: { value: tex['16-brass'] } },
    vertex: 'attribute vec4 kind;varying float vEdge;\n',
    begin: 'vEdge=kind.x;',
    head: 'uniform sampler2D tBrass;varying float vEdge;',
    color: `vec3 w=pow(abs(normalize(vOut)),vec3(4.));w/=w.x+w.y+w.z;
      vec3 a=tri(tBrass,vAt*.31,w),b=tri(tBrass,vAt.zxy*.52+.3,w);float t=(a.g+b.g)-.62;
      vec3 c=vec3(.88,.57,.18)*(1.+t*.6);float bright=smoothstep(.35,.95,vEdge+t);c=mix(c*.86,vec3(1.,.76,.38),bright*.75);
      gUp=t*.004;gRough=.40-t*.2-bright*.12;diffuseColor.rgb=c;`,
  });
  const steel = new T.MeshStandardMaterial({ color: '#a89c92', metalness: 1, roughness: 0.24, envMapIntensity: 1.1 });
  steel.onBeforeCompile = mist;
  // Turned trees, varnished.
  const leaf = patched({ roughness: 0.42, vertexColors: true, envMapIntensity: 0.7 }, 'leaf', {
    uniforms: { tHill: { value: tex['15-hill-paint'] }, tWood: { value: tex['14-path-wood'] } },
    head: 'uniform sampler2D tHill,tWood;',
    color: `float a=atan(vAt.x,vAt.z);vec3 h=texture2D(tHill,vec2(a*.95,vAt.y*.35)).rgb,h2=texture2D(tHill,vec2(vAt.y*1.1,a*.32)).rgb;
      float isWood=step(vColor.g,vColor.r);vec3 g=texture2D(tWood,vec2(vAt.y*.5,a*.8)).rgb;
      float t=mix((h.g-.25)*1.6+(h2.g-.25)*1.6,(g.g-.55)*3.,isWood);
      diffuseColor.rgb*=1.+clamp(t,-.5,.7)*.7;gUp=t*.018;gRough=mix(.40,.6,isWood)-t*.15;`,
  });
  return { wood, sage, brass, steel, leaf, glow };
}

// Clear blue resin, poured into the valley.
export function makeRiver() {
  const time = { value: 0 };
  const water = new T.ShaderMaterial({
    uniforms: { t: time, uWarm: air.warm, uCool: air.cool, uSun: air.sun, uThick: air.thick },
    vertexShader: 'attribute vec4 way;varying vec4 w;varying vec3 vWorld;void main(){w=way;vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}',
    fragmentShader: `varying vec4 w;uniform float t;
      ${HAZE}
      float web(vec2 p){float a=0.;mat2 r=mat2(.8,-.6,.6,.8);for(int i=0;i<3;i++){p=r*p*1.35+vec2(t*.10,-t*.07);p+=.55*sin(p.yx*1.7+t*.22);a+=1.-abs(sin(p.x)+cos(p.y))*.5;}return a/3.;}
      void main(){vec3 v=normalize(cameraPosition-vWorld);vec2 p=vWorld.xz;
        // The floor of the pool, seen a little lower down.
        vec2 low=p-v.xz/max(.25,v.y)*.9;float a=web(low*1.1),b=web(p*.75+9.);
        float line=smoothstep(.66,.84,a),soft=smoothstep(.42,.8,b),edge=w.y;
        float deep=smoothstep(.1,2.2,edge);
        vec3 c=mix(vec3(.42,.74,.80),vec3(.05,.33,.54),deep);
        c=mix(c,vec3(.16,.55,.74),soft*.6);c+=vec3(.55,.80,.85)*line*.62*(.35+.65*soft);
        c*=.86+.3*smoothstep(-30.,-8.,vWorld.z);
        vec3 n=normalize(vec3((a-.5)*.16+(b-.5)*.10,1.,(b-.5)*.16));vec3 r=reflect(-v,n);
        float fr=.03+.97*pow(1.-max(0.,dot(v,n)),5.);
        vec3 sky=mix(hazeOf(r),vec3(.36,.58,.92),smoothstep(0.,.6,r.y));
        c=mix(c,sky,fr*.75);float s=max(0.,dot(r,uSun));c+=vec3(1.,.86,.62)*(pow(s,90.)*2.2+pow(s,9.)*.14);
        c+=vec3(.75,.95,1.)*(1.-smoothstep(.0,.16,edge))*.35;
        gl_FragColor=vec4(haze(c),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  // The raised lip: clear, seen by its bright edges.
  const clear = (key, body) => {
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uWarm: air.warm, uCool: air.cool, uSun: air.sun, uThick: air.thick },
      vertexShader: `varying vec3 vWorld,n;void main(){vec4 q=vec4(position,1.);vec3 o=normal;
        #ifdef USE_INSTANCING
        q=instanceMatrix*q;o=mat3(instanceMatrix)*o;
        #endif
        vWorld=q.xyz;n=normalize(o);gl_Position=projectionMatrix*viewMatrix*q;}`,
      fragmentShader: `varying vec3 n;
        ${HAZE}
        void main(){vec3 v=normalize(cameraPosition-vWorld),m=normalize(n);m*=sign(dot(m,v));float f=1.-abs(dot(m,v));vec3 r=reflect(-v,m);
          vec3 sky=mix(hazeOf(r),vec3(.45,.66,.95),smoothstep(0.,.6,r.y));float s=max(0.,dot(r,uSun));
          ${body}
          gl_FragColor=vec4(haze(c),a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    m.name = key;
    return m;
  };
  const bank = clear('bank', 'float a=.16+.62*pow(f,2.2)+.35*smoothstep(.75,1.,m.y)+pow(s,30.);vec3 c=mix(vec3(.55,.85,.92),sky,.45)+vec3(1.,.9,.7)*pow(s,40.)*1.6;a=min(a,.95);');
  const bubble = clear('bubble', 'float a=.22+.78*pow(f,2.)+pow(s,60.);vec3 c=mix(vec3(.62,.9,1.),vec3(1.),pow(f,4.))+vec3(1.)*pow(s,80.)*2.;a=min(a,1.);');
  return { water, bank, bubble, time };
}

// ---- sky
export function makeSky() {
  const sky = new T.Mesh(
    new T.SphereGeometry(200, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthTest: false,
      depthWrite: false,
      uniforms: { uSpot: { value: new T.Vector3(-0.53, 0.13, -1).normalize() } },
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 uSpot;void main(){vec3 n=normalize(d);float s=max(0.,dot(n,uSpot)),h=n.y;
        vec3 c=mix(vec3(.80,.86,.96),vec3(.52,.70,.95),smoothstep(.0,.26,h));c=mix(c,vec3(.36,.58,.90),smoothstep(.25,.9,h));
        c=mix(c,vec3(1.,.83,.64),pow(s,7.)*.62*smoothstep(.7,.0,h));c=mix(c,vec3(1.,.82,.56),pow(s,60.)*.45);
        c=mix(c,vec3(1.,.985,.90),smoothstep(.99905,.99925,s));gl_FragColor=vec4(c,1.);}`,
    }),
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  sky.onBeforeRender = (_r, _s, c) => sky.modelViewMatrix.copy(c.matrixWorldInverse).setPosition(0, 0, 0);
  return sky;
}
// The same light for reflections.
export function skyLight() {
  const s = new T.Scene();
  s.add(
    new T.Mesh(
      new T.SphereGeometry(30, 32, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        uniforms: { sun: { value: SUN } },
        vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 d;uniform vec3 sun;void main(){vec3 n=normalize(d);float s=max(0.,dot(n,sun));
          vec3 c=mix(vec3(1.,.80,.60),vec3(.42,.60,.92),smoothstep(-.02,.65,n.y));
          c=mix(c,vec3(.40,.27,.14),smoothstep(.02,-.25,n.y));
          c+=vec3(1.,.68,.36)*pow(s,5.)*1.3+vec3(1.,.82,.56)*smoothstep(.985,.995,s)*20.;
          // A soft bright cloud behind the camera, so that what faces us is not dull.
          c+=vec3(1.,.93,.84)*smoothstep(.55,.95,dot(n,normalize(vec3(-.35,.5,.8))))*1.5;
          gl_FragColor=vec4(c,1.);}`,
      }),
    ),
  );
  return s;
}
// Painted cotton: soft round blots, lit from the left.
export function cloudPicture(seed) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  let q = seed;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const puffs = [];
  for (let i = 0; i < 11; i++) {
    const u = (i + 0.5) / 11,
      top = Math.sin(u * Math.PI) ** 0.8;
    puffs.push([70 + u * 372, 200 - top * (26 + 74 * r()), 26 + top * (22 + 34 * r())]);
  }
  for (let i = 0; i < 13; i++) puffs.push([60 + (i / 12) * 392, 200, 20 + 14 * Math.sin((i / 12) * Math.PI)]);
  const lay = (dx, dy, k, inner, outer) => {
    for (const [x, y, s] of puffs) {
      const f = g.createRadialGradient(x + dx * s, y + dy * s, s * 0.1, x + dx * s, y + dy * s, s * k);
      f.addColorStop(0, inner);
      f.addColorStop(0.72, inner);
      f.addColorStop(1, outer);
      g.fillStyle = f;
      g.beginPath();
      g.arc(x + dx * s, y + dy * s, s * k, 0, 7);
      g.fill();
    }
  };
  lay(0, 0, 1.08, 'rgba(226,222,232,.95)', 'rgba(226,222,232,0)');
  g.globalCompositeOperation = 'source-atop';
  for (const [x, y, s] of puffs) {
    const f = g.createRadialGradient(x - 0.25 * s, y - 0.3 * s, 0, x - 0.1 * s, y - 0.1 * s, s);
    f.addColorStop(0, 'rgba(255,252,247,.95)');
    f.addColorStop(0.6, 'rgba(255,246,238,.6)');
    f.addColorStop(1, 'rgba(240,226,232,0)');
    g.fillStyle = f;
    g.fillRect(x - s, y - s, 2 * s, 2 * s);
  }
  const f = g.createLinearGradient(0, 130, 0, 232);
  f.addColorStop(0, 'rgba(206,190,214,0)');
  f.addColorStop(1, 'rgba(204,198,220,.7)');
  g.fillStyle = f;
  g.fillRect(0, 0, 512, 256);
  g.globalCompositeOperation = 'destination-out';
  const b = g.createLinearGradient(0, 205, 0, 236);
  b.addColorStop(0, 'rgba(0,0,0,0)');
  b.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = b;
  g.fillRect(0, 200, 512, 60);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
