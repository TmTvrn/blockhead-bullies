// Five small tiles that all materials share, drawn once by the graphics card when the first material shows. No picture files: every
// dot is a formula. Tiles instead of formulas per pixel because a look-up replaces the many sums of a noise call, and because their smaller
// copies (mipmaps) let every fine line fade out before it gets smaller than a pixel.
//   flow   the same without the fine half, for what one looks into: slime, resin, smoky plastic
//   mix    slope along, slope across, soft lumps, other soft lumps          wood   fibers, slope across, broad figure, pores
//   wear   scratches in bundles, fingers and smears, flakes, specks         foam   slope along, slope across, how deep in a pore, tone
import * as T from 'three';
const NOISE = `
float h(vec2 i,float s){vec3 p=fract(vec3(i.xyx+s*17.31)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
vec3 h3(vec2 i,float s){return vec3(h(i,s),h(i,s+3.7),h(i,s+9.1));}
vec2 dir(vec2 i,float s){float a=6.2831853*h(i,s);return vec2(cos(a),sin(a));}
// Smooth noise that closes after n cells, 0..1.
float g(vec2 u,vec2 n,float s){vec2 p=u*n,i=floor(p),f=p-i,w=f*f*f*(f*(f*6.-15.)+10.);
  float a=dot(dir(mod(i,n),s),f),b=dot(dir(mod(i+vec2(1,0),n),s),f-vec2(1,0)),c=dot(dir(mod(i+vec2(0,1),n),s),f-vec2(0,1)),d=dot(dir(mod(i+1.,n),s),f-1.);return .5+.72*mix(mix(a,b,w.x),mix(c,d,w.x),w.y);}
float fb(vec2 u,vec2 n,float s){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*(g(u,n,s+float(i))-.5);n*=2.;a*=.52;}return .5+v*1.25;}
// The middle of the thing that may lie in a cell, and its dice.
vec2 cell(vec2 u,vec2 n,vec2 o,float s,out vec3 r,out vec2 c){vec2 p=u*n,i=floor(p)+o;c=mod(i,n);r=h3(c,s);return p-i-.5-(r.xy-.5)*.7;}`;
const HIGH = {
  mix: { size: 512, slopes: 0.12, code: 'high=fb(u,vec2(4.),1.);a=high;b=fb(u,vec2(3.),40.);' },
  flow: {
    size: 256,
    slopes: 1,
    float: true,
    code: 'high=.5+(g(u,vec2(3.),201.)-.5)*.95+(g(u,vec2(7.),202.)-.5)*.42;b=.5+(g(u,vec2(3.),211.)-.5)*.95+(g(u,vec2(6.),212.)-.5)*.42;',
  },
  wood: {
    size: 1024,
    keen: 3,
    slopes: 0.005,
    code: `
    vec2 w=u;w.y+=(fb(u,vec2(2.,3.),3.)-.5)*.10;
    float f=g(w,vec2(5.,56.),11.)*.30+g(w,vec2(9.,130.),12.)*.38+g(w,vec2(16.,300.),13.)*.32;
    f=.5+(f-.5)*1.7;float fig=g(w,vec2(1.,7.),21.)*.6+g(w,vec2(2.,19.),22.)*.4;fig=.5+(fig-.5)*1.5;
    float pore=0.;vec3 r;vec2 c;for(int k=0;k<9;k++){vec2 q=cell(w,vec2(26.,150.),vec2(k%3-1,k/3-1),31.,r,c);if(h(c,37.)>.34)continue;
      float l=1.-smoothstep(.15+.35*r.z,.25+.55*r.z,abs(q.x)),t=1.-smoothstep(.05,.26,abs(q.y+.12*sin(q.x*3.+r.x*6.)));pore=max(pore,l*t*(.35+.65*h(c,41.)));}
    high=f*.7-pore*.9;a=f;b=fig;d=pore;`,
  },
  wear: {
    size: 1024,
    keen: 2,
    code: `
    float s=0.;vec3 r;vec2 c;for(int k=0;k<9;k++){vec2 q=cell(u,vec2(5.),vec2(k%3-1,k/3-1),51.,r,c);if(h(c,52.)>.55)continue;
      float t=6.283*h(c,53.),L=.18+.45*r.z;vec2 x=mat2(cos(t),-sin(t),sin(t),cos(t))*q;x.y+=x.x*x.x*(r.x-.5)*.9;
      for(int j=0;j<4;j++){vec3 e=h3(c+float(j)*7.,54.);float y=x.y-(float(j)-1.5)*(.028+.02*e.x)-e.y*.012,l=L*(.35+.65*e.z),w=.0035+.0035*e.x;s=max(s,(1.-smoothstep(w*.4,w,abs(y)))*(1.-smoothstep(l*.55,l,abs(x.x+(e.y-.5)*.2)))*(.35+.65*e.x));}}
    // Where fingers were: an oval with ridges, and where a hand slid along.
    float m=0.;for(int k=0;k<9;k++){vec2 q=cell(u,vec2(4.),vec2(k%3-1,k/3-1),61.,r,c);if(h(c,62.)>.42)continue;float t=6.283*r.z;q=mat2(cos(t),-sin(t),sin(t),cos(t))*q/(.20+.05*r.x);
      float o=length(q*vec2(1.3,1.)),l=length((q+vec2(0.,.3))*vec2(1.5,1.))+.12*g(u,vec2(24.),63.);m=max(m,(1.-smoothstep(.65,1.,o))*(.35+.65*smoothstep(-.2,.6,sin(l*52.)))*(.5+.5*r.y));}
    float slid=smoothstep(.55,.80,fb(u*mat2(1.,1.,-1.,1.),vec2(2.,7.),64.));
    a=s;high=clamp(m*.75+slid*.5,0.,1.);
    b=.5+(g(u,vec2(14.),71.)-.5)*.75+(g(u,vec2(31.),72.)-.5)*.6+(g(u,vec2(67.),73.)-.5)*.45+(g(u,vec2(150.),74.)-.5)*.3;
    d=0.;for(int k=0;k<9;k++){vec2 q=cell(u,vec2(22.),vec2(k%3-1,k/3-1),81.,r,c);if(h(c,82.)>.4)continue;d=max(d,1.-smoothstep(.02,.05+.13*r.z*r.z,length(q)));}`,
  },
  // Pores: many like pin heads, some like peas, few like coins. A thin raised lip, a round hollow.
  foam: {
    size: 1024,
    keen: 2,
    slopes: 0.2,
    code: `
    float hole=0.,lip=0.;vec3 r;vec2 c;for(int l=0;l<4;l++){float n=l==0?6.:l==1?13.:l==2?29.:61.,share=l==0?.30:l==1?.26:l==2?.40:.55;for(int k=0;k<9;k++){vec2 q=cell(u,vec2(n),vec2(k%3-1,k/3-1),91.+float(l),r,c);if(h(c,95.+float(l))>share)continue;
      q*=mat2(1.+.3*(r.x-.5),.2*(r.y-.5),.2*(r.z-.5),1.);float R=.07+.19*r.z*r.z,e=length(q)/R,y=6./n;hole=max(hole,(1.-smoothstep(.35,1.05,e))*(l<2?1.:.7));lip+=y*R*(-3.4*sqrt(max(0.,1.-e*e))*(e<1.?1.:0.)+.5*exp(-pow((e-1.12)*5.,2.)));}}
    float soft=fb(u,vec2(5.),99.),skin=g(u,vec2(46.),101.)*.55+g(u,vec2(97.),102.)*.45;
    high=lip*.13+soft*.05+skin*.013;b=hole;d=.5+(soft-.5)*.8+(skin-.5)*.6;`,
  },
};
const VERTEX = 'void main(){gl_Position=vec4(position.xy,0.,1.);}';
// Height first, exact; then its slope from neighbour to neighbour (the tile closes, so the ends know each other).
const PACK = {
  flow: ['vec4(high,0.,b,high)', 'vec4(X,Y,t.a,t.b)'],
  mix: ['vec4(high,0.,b,high)', 'vec4(X,Y,t.a,t.b)'],
  wood: ['vec4(high,a,b,d)', 'vec4(t.g,Y,t.b,t.a)'],
  wear: ['vec4(a,high,b,d)', 't'],
  foam: ['vec4(high,0.,b,d)', 'vec4(X,Y,t.b,t.a)'],
};
function draw(renderer, name, target, size) {
  const t = HIGH[name],
    quad = new T.Mesh(new T.PlaneGeometry(2, 2)),
    scene = new T.Scene(),
    camera = new T.Camera(),
    old = renderer.getRenderTarget(),
    { autoClear, toneMapping } = renderer,
    { autoUpdate } = renderer.shadowMap,
    { enabled } = renderer.xr;
  const raw = new T.WebGLRenderTarget(size, size, {
      type: T.HalfFloatType,
      depthBuffer: false,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    }),
    pass = (uniforms, fragmentShader) =>
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms,
        vertexShader: VERTEX,
        fragmentShader: 'precision highp float;' + fragmentShader,
      });
  const next = (x, y) => `texelFetch(raw,(i+ivec2(${x},${y})+n)%n,0).r`,
    k = (0.25 * size * (t.slopes ?? 0)).toFixed(5);
  const first = pass(
    {},
    `${NOISE}void main(){vec2 u=gl_FragCoord.xy/${size}.;float high=0.,a=0.,b=0.,d=0.;${t.code}gl_FragColor=${PACK[name][0]};}`,
  );
  const second = pass(
    { raw: { value: raw.texture } },
    `uniform sampler2D raw;void main(){ivec2 i=ivec2(gl_FragCoord.xy),n=ivec2(${size});vec4 t=texelFetch(raw,i,0);float X=.5+${k}*(${next(1, 0)}-${next(-1, 0)}),Y=.5+${k}*(${next(0, 1)}-${next(0, -1)});gl_FragColor=${PACK[name][1]};}`,
  );
  quad.frustumCulled = false;
  scene.add(quad);
  renderer.toneMapping = T.NoToneMapping;
  renderer.shadowMap.autoUpdate = false;
  renderer.xr.enabled = false;
  renderer.autoClear = true;
  quad.material = first;
  renderer.setRenderTarget(raw);
  renderer.render(scene, camera);
  quad.material = second;
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  renderer.setRenderTarget(old);
  Object.assign(renderer, { autoClear, toneMapping });
  renderer.shadowMap.autoUpdate = autoUpdate;
  renderer.xr.enabled = enabled;
  first.dispose();
  second.dispose();
  raw.dispose();
  quad.geometry.dispose();
}
// Turns a stored slope (-1..1) back into heights per tile.
export const STEEP = {
  flow: 1,
  mix: 1 / HIGH.mix.slopes,
  wood: 1 / HIGH.wood.slopes,
  wear: 0,
  foam: 1 / HIGH.foam.slopes,
};
// keen: how sharp a tile stays when seen at a slant (anisotropy). It is what costs most, so only grain, wear and pores have it.
// The tiles of one page. `half` for weak phones. Each is drawn the first time a material that needs it is seen.
export function tiles(half = false) {
  const all = {},
    done = new Map();
  for (const [name, t] of Object.entries(HIGH)) {
    const size = half ? t.size / 2 : t.size;
    all[name] = new T.WebGLRenderTarget(size, size, {
      type: t.float ? T.HalfFloatType : T.UnsignedByteType,
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: t.keen ? T.LinearMipmapLinearFilter : T.LinearMipmapNearestFilter,
      magFilter: T.LinearFilter,
      wrapS: T.RepeatWrapping,
      wrapT: T.RepeatWrapping,
      anisotropy: half ? 1 : (t.keen ?? 1),
    });
    all[name].texture.name = 'tile ' + name;
  }
  return {
    all,
    ready(renderer, names) {
      let set = done.get(renderer);
      if (!set) {
        done.set(renderer, (set = new Set()));
        renderer.domElement.addEventListener('webglcontextrestored', () => set.clear());
      }
      for (const n of names)
        if (!set.has(n)) {
          set.add(n);
          draw(renderer, n, all[n], all[n].width);
        }
    },
  };
}
