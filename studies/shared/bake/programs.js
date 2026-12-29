// The programs that paint a sheet, see bake.js. Made once per renderer and kept.
import * as T from 'three';
const FULL = 'out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
// Every empty spot takes the paint of the nearest piece, so that neither filtering nor small mip levels ever show a border.
// `near` holds the way to that piece (rg, in texels), found by jump flooding: steps of 32, 16 ... 1.
const jump = () =>
  new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    depthTest: false,
    uniforms: { t: { value: null }, hop: { value: 0 } },
    vertexShader: FULL,
    fragmentShader: `in vec2 u;uniform sampler2D t;uniform int hop;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(t,0)-1;
        if(hop==0){o=vec4(128./255.,128./255.,0.,step(.5,texelFetch(t,p,0).a));return;}
        o=texelFetch(t,p,0);if(o.a>.5&&o.rg==vec2(128./255.))return;float best=o.a>.5?length(o.rg*255.-128.):1e9;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 q=p+ivec2(x,y)*hop;if(any(lessThan(q,ivec2(0)))||any(greaterThan(q,z)))continue;vec4 c=texelFetch(t,q,0);if(c.a<.5)continue;
          vec2 w=floor(c.rg*255.+.5)-128.+vec2(x,y)*float(hop);float d=length(w);if(d<best&&d<126.){best=d;o=vec4((w+128.)/255.,0.,1.);}}}`,
  });
const spread = (n) =>
  new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    depthTest: false,
    uniforms: { t: { value: [] } },
    vertexShader: FULL,
    fragmentShader: `in vec2 u;uniform sampler2D t[${n + 1}];${[...Array(n)].map((_, i) => `layout(location=${i}) out vec4 o${i};`).join('')}
        void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 w=texelFetch(t[${n}],p,0);if(w.a>.5)p+=ivec2(floor(w.rg*255.+.5)-128.);
          ${[...Array(n)].map((_, i) => `o${i}=texelFetch(t[${i}],p,0);`).join('')}}`,
  });
const mask = () =>
  new T.ShaderMaterial({
    side: T.DoubleSide,
    depthTest: false,
    vertexShader: 'void main(){gl_Position=vec4(uv*2.-1.,0.,1.);}',
    fragmentShader: 'void main(){gl_FragColor=vec4(1.);}',
  });
// Smooths out the grain of so few directions, only inside each piece.
const calm = () =>
  new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    depthTest: false,
    uniforms: { t: { value: null }, m: { value: null } },
    vertexShader: FULL,
    fragmentShader:
      'in vec2 u;uniform sampler2D t,m;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=vec4(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 q=p+ivec2(x,y);float k=texelFetch(m,q,0).a*(x==0?4.:1.)*(y==0?4.:1.);o+=texelFetch(t,q,0)*k;w+=k;}o/=max(w,1e-3);}',
  });
// The paint itself. `look`: { FIELDS, KINDS } of a skin/fields.js.
const coat = ({ FIELDS, KINDS }) =>
  new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    side: T.DoubleSide,
    depthTest: false,
    uniforms: {
      sA: { value: [] },
      sB: { value: [] },
      sC: { value: [] },
      sD: { value: [] },
      sN: { value: 0 },
      uWear: { value: 1 },
      tSky: { value: null },
    },
    vertexShader:
      'in float kind;in float node;in float edge;in vec3 axisdir;out vec3 p;out vec3 n;out vec3 x;out vec2 u;out float e;flat out float k;flat out float o;void main(){p=position;n=normal;x=axisdir;e=edge;k=kind;o=node;u=uv;gl_Position=vec4(uv*2.-1.,0.,1.);}',
    fragmentShader: `precision highp float;in vec3 p;in vec3 n;in vec3 x;in vec2 u;in float e;flat in float k;flat in float o;uniform sampler2D tSky;
        layout(location=0) out vec4 a;layout(location=1) out vec4 b;layout(location=2) out vec4 h;layout(location=3) out vec4 c;${FIELDS}
        void main(){vec3 m=normalize(n);Skin s=skin(p,m,k,o,e,clamp(texture(tSky,u).a,0.,1.),x);a=vec4(s.col,s.coat);b=vec4(k/${KINDS.length - 1}.,s.rough,s.metal,min(1.,texture(tSky,u).a+(fract(52.9829189*fract(gl_FragCoord.x*.06711056+gl_FragCoord.y*.00583715))-.5)/255.));h=vec4(s.high,s.brush,s.worn,1.);c=vec4(s.coatRough,0.,0.,1.);}`,
  });
// Relief into a normal map, in the very frame three.js will read it with.
const bend = () =>
  new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    side: T.DoubleSide,
    depthTest: false,
    uniforms: { h: { value: null }, c: { value: null }, px: { value: 0 }, pack: { value: 0 } },
    vertexShader:
      'in vec3 axisdir;out vec3 p;out vec3 n;out vec3 x;out vec2 u;void main(){p=position;n=normal;x=axisdir;u=uv;gl_Position=vec4(uv*2.-1.,0.,1.);}',
    fragmentShader: `precision highp float;in vec3 p;in vec3 n;in vec3 x;in vec2 u;uniform sampler2D h,c;uniform float px,pack;layout(location=0) out vec4 o;layout(location=1) out vec4 b;
      void main(){vec3 N=normalize(n),dx=dFdx(p),dy=dFdy(p);
        #define H(a,b) textureLod(h,u+vec2(a,b)*px,0.).r
        vec2 g=vec2(H(1.,0.)-H(-1.,0.),H(0.,1.)-H(0.,-1.))*.5;
        vec3 r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);vec3 m=normalize(abs(det)*N-sign(det)*(g.x*r1+g.y*r2));
        // three.js: T and B from the slope of uv over the surface, scaled by the longer one.
        float s=sign(det)/sqrt(max(dot(r1,r1),dot(r2,r2)));vec3 t=r1*s,v=r2*s;
        float a=dot(t,t),d=dot(v,v),e=dot(t,v),w=max(a*d-e*e,1e-8),mt=dot(m,t),mv=dot(m,v);
        vec3 l=vec3((mt*d-mv*e)/w,(mv*a-mt*e)/w,dot(m,N));l=normalize(l);
        // A little noise under the last bit, so that 8 bits never show as steps in a mirror image.
        vec2 e2=fract(52.9829189*fract(gl_FragCoord.xy*.06711056+gl_FragCoord.yx*.00583715+vec2(0.,.37)))-.5;o=vec4(l*.5+.5+vec3(e2,0.)/255.,texture(c,u).r);
        vec3 q=normalize(x-N*dot(x,N)+1e-6);vec2 z=normalize(vec2(dot(q,t),dot(q,v))+1e-6);b=vec4(z*.5+.5,textureLod(h,u,0.).g,1.);if(pack>.5)o=vec4(o.xy,o.a,pack>1.5?b.z:(textureLod(h,u,0.).b+.30)/.57);}`,
  });
// The way to the open air, half as fine, as a direction only.
const small = () =>
  new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    depthTest: false,
    uniforms: { t: { value: null } },
    vertexShader: FULL,
    fragmentShader:
      'in vec2 u;uniform sampler2D t;out vec4 o;void main(){vec4 s=textureLod(t,u,1.);o=vec4(normalize(s.rgb+1e-6)*.5+.5,s.a);}',
  });
export function makePrograms() {
  const spreads = {},
    coats = new Map();
  return {
    jump: jump(),
    mask: mask(),
    calm: calm(),
    bend: bend(),
    small: small(),
    spread: (n) => (spreads[n] ??= spread(n)),
    coat(look) {
      if (!coats.has(look)) coats.set(look, coat(look));
      return coats.get(look);
    },
  };
}
