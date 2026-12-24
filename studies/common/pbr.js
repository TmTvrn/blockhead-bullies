// Procedural PBR for the places. Everything is worked out from noise in space, so
// nothing repeats and nothing needs unwrapping. One recipe gives color, roughness,
// metal, height (as normals), scratches, chipped edges, grime, dust and lacquer.
//
//   const m = pbr({ color: '#6b5a86', color2: '#8f7fae', ... });
//
// Optional attributes: `edge` (1 on edges that stick out, -1 in hollows; see edges() in
// hero/surface.js) and `shade` (1 where tucked in; see hero/shade.js). Works with instancing.
import * as T from 'three';

export const NOISE = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return n3(p)*.53+n3(p*2.03+7.1)*.27+n3(p*4.1+3.7)*.13+n3(p*8.3+1.3)*.07;}
// Thin lines in one of several directions, broken up along their length.
float scratch(vec3 p,float k){float c=0.;for(int i=0;i<3;i++){float a=float(i)*1.9+.4;vec3 d=vec3(cos(a),sin(a*1.7)*.6,sin(a));
  float u=dot(p,d)*k+n3(p*.9+float(i)*9.)*1.6,j=floor(u),e=abs(fract(u)-.5);
  c=max(c,(1.-smoothstep(.0,.045,e))*step(.62,n3(vec3(j*3.1,dot(p,d.zxy)*1.3,float(i)*5.))));}return c;}
`;

export function pbr(o = {}) {
  const {
    color = '#808080', color2 = color, // two tones that drift into each other
    drift = 0.35, // size of the drift: smaller is larger patches
    grain = 6, // how fine the surface grain is
    height = 0.012, // depth of the grain, in units of the world
    stretch = [1, 1, 1], // squeeze the grain along an axis: wood, brushed metal
    roughness = 0.4, vary = 0.18, // and how much it wanders
    metalness = 0, scratches = 0.4, scale = 1.4,
    chip = 0, under = '#9a948c', underMetal = 0.7, // paint worn off along `edge`
    grime = 0.4, grimeColor = '#2a2026', dust = 0.15, dustColor = '#b9b0b8',
    coat = 0, // clear lacquer
    glow = '#000000', // light of its own
    world = true, // noise in world space, or stuck to a thing that moves
    side = T.FrontSide, transparent = false, opacity = 1,
    head = '', // extra GLSL before main, and
    paint = '', // GLSL that may change col, rough, metal, up (height), glowing, given p and n (world or object)
    uniforms = {}, mist = null, // mist(shader) as the last change
    key = '',
    ...more
  } = o;
  const m = new T.MeshPhysicalMaterial({ side, transparent, opacity, clearcoat: coat, clearcoatRoughness: 0.12, ...more });
  const v = (c) => `vec3(${new T.Color(c).toArray().map((x) => x.toFixed(4))})`,
    f = (x) => Number(x).toFixed(4);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader =
      'attribute float edge,shade;varying float vEdge,vShade;varying vec3 vP,vN;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vEdge=edge;vShade=shade;vP=position;vN=normal;
        ${world ? `{vec4 q=vec4(position,1.),w=vec4(normal,0.);
        #ifdef USE_INSTANCING
        q=instanceMatrix*q;w=instanceMatrix*w;
        #endif
        vP=(modelMatrix*q).xyz;vN=(modelMatrix*w).xyz;}` : ''}`,
      );
    s.fragmentShader = `varying float vEdge,vShade;varying vec3 vP,vN;float gR,gM,gU;vec3 gG;\n${NOISE}${head}\n${s.fragmentShader}`
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 p=vP,n=normalize(vN);float edge_=max(vEdge,0.),tucked=clamp(vShade+max(-vEdge,0.)*.6,0.,1.);
        vec3 q=p*vec3(${stretch.map(f)});
        float big=fbm(p*${f(drift)}),mid=fbm(q*${f(scale)}+4.),fine=n3(q*${f(grain)})*.6+n3(q*${f(grain * 2.7)})*.4;
        // Fine grain fades out before it gets smaller than a pixel.
        float near=1.-smoothstep(.25,.9,length(fwidth(q))*${f(grain)});fine=mix(.5,fine,near);
        vec3 col=mix(${v(color)},${v(color2)},smoothstep(.3,.7,big))*(.86+.28*mid)*(.95+.1*fine);
        float rough=${f(roughness)}+(mid-.5)*2.*${f(vary)},metal=${f(metalness)},up=(fine-.5)*${f(height)};vec3 glowing=${v(glow)};
        float cut=${scratches ? `scratch(p*${f(scale)},2.1)*${f(scratches)}*near` : '0.'};
        col*=1.-cut*.22;rough+=cut*.25;up-=cut*.006;
        float off=${chip ? `smoothstep(.0,.08,edge_*${f(0.9 * chip)}+fbm(p*5.)*.7-.82+.25*${f(chip)}*big)` : '0.'};
        ${paint}
        col=mix(col,${v(under)}*(.7+.6*fine),off);rough=mix(rough,.4,off);metal=mix(metal,${f(underMetal)},off);up-=off*.008;
        float dirt=clamp((tucked*1.1+.18)*smoothstep(.35,.8,mid*.6+big*.5+tucked*.25),0.,1.)*${f(grime)};
        col=mix(col,${v(grimeColor)},dirt);rough+=dirt*.3;metal*=1.-dirt*.5;
        float lies=smoothstep(.4,1.,n.y)*smoothstep(.4,.75,fbm(p*2.3+9.))*${f(dust)};
        col=mix(col,${v(dustColor)},lies*.6);rough+=lies*.3;
        gR=rough;gM=metal;gU=up;gG=glowing;diffuseColor.rgb*=col;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR,.05,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(gM,0.,1.);')
      .replace(
        '#include <normal_fragment_maps>',
        `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        vec3 g=sign(det)*(dFdx(gU)*r1+dFdy(gU)*r2);normal=normalize(abs(det)*normal-g);}`,
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gG;')
      .replace('#include <aomap_fragment>', 'float open_=1.-clamp(vShade,0.,1.)*.85;reflectedLight.indirectDiffuse*=open_;reflectedLight.indirectSpecular*=mix(open_,1.,.3);');
    mist?.(s);
  };
  const id = JSON.stringify([o.color, o, key, !!mist], (k, x) => (k === 'uniforms' || k === 'mist' ? undefined : x));
  m.customProgramCacheKey = () => id;
  return m;
}
