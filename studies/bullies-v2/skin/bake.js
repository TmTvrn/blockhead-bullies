// Paints every map of him on the graphics card while the page loads, from the formulas in fields.js.
//   sky     how open each spot lies (a) and which way the open air is (rgb), from 64 directions
//   color   colour, and in a how much clear lacquer lies on it
//   normal  relief, and in a how dull that lacquer is
//   orm     r what it is made of, g roughness, b metal
//   brush   which way the metal was brushed (rg) and how strongly (b)
//   relief  heights, only used on the way and by the map viewer
// That is how `whole: true` keeps them. Otherwise the same is packed tight, 17 MB instead of 38 at size 1024 (see `pack` below, and PACKED in material.js):
//   color   as above        orm   as above, and in a how open the spot lies        sky   which way the open air is, small
//   normal  relief (rg; b follows from them), how dull the lacquer is (b), and in a on metal how strongly it was brushed, on paint how far inside a chip (WORN in enamel.js, -.30 to .27)
//   bakeMaps(renderer, toys, o)   all at once        baking(renderer, toys, o)   the same as a generator: it stops every few milliseconds of work, with the renderer as it was
// The programs for this are made once per renderer and kept. The sheets needed only on the way are kept too, for the next one, and let go 4 s after the last (freeBake(renderer) does it at once).
import * as T from 'three';
import { FIELDS, KINDS, SCARS } from './fields.js';
const { max, sqrt, sin, cos } = Math;
const EYE = 768; // corners of the picture from each direction
const FULL = 'out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const target = (size, o = {}) =>
  new T.WebGLRenderTarget(size, size, {
    depthBuffer: false,
    generateMipmaps: false,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    ...o,
  });

// ---- the sky. Two small passes per joint and direction, thousands per bully, so they talk to the card themselves: three.js does the same sums, but takes ten times as long to ask for them.
//   dark(): how deep it is, seen from there        light(): what is not hidden from there gets that much sky, on the sheet
function makeSun(gl) {
  const program = (v, f) => {
    const p = gl.createProgram();
    [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ].forEach(([type, text]) => {
      const s = gl.createShader(type);
      gl.shaderSource(
        s,
        '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;' + text,
      );
      gl.compileShader(s);
      gl.attachShader(p, s);
    });
    ['position', 'normal', 'uv'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    return p;
  };
  const A = program(
    'uniform mat4 P,M;in vec3 position;void main(){vec4 v=vec4(position,1.);v=M*v;gl_Position=P*v;}',
    'out vec4 o;void main(){o=vec4(1.);}',
  );
  const B = program(
    'uniform mat4 modelMatrix;in vec3 position;in vec3 normal;in vec2 uv;uniform mat4 m;uniform vec3 dir;out vec3 at;out vec3 n;out vec3 w;void main(){n=normal;vec4 q=modelMatrix*vec4(position+normal*.012,1.);at=(m*q).xyz*.5+.5;w=transpose(mat3(modelMatrix))*dir;gl_Position=vec4(uv*2.-1.,0.,1.);}',
    `in vec3 at;in vec3 n;in vec3 w;uniform sampler2D d;uniform float k;out vec4 o;void main(){float c=dot(normalize(n),w);if(c<=0.)discard;float s=0.;
        for(int i=0;i<4;i++){vec2 e=(vec2(float(i&1),float(i>>1))-.5)/${EYE}.;s+=step(at.z-.0016,texture(d,at.xy+e).r);}s*=.25;o=vec4(w*c*s,c*s)*k;}`,
  );
  let uA,
    uB,
    dark = null,
    open = null,
    wide = 0;
  const of = (p, l) => Object.fromEntries(l.map((n) => [n, gl.getUniformLocation(p, n)]));
  return {
    // Everything in one list, joint after joint; metal and paint of a joint lie on the same sheet and never on the same spot, so they go together. `list`: per group its pieces { rest, model, first, count }
    load(toys, groups) {
      const order = [],
        out = groups.map((g) => {
          const by = new Map();
          for (const t of toys)
            if (t.group === g) {
              const k = t.rest.elements.join();
              by.has(k) ? by.get(k).push(t) : by.set(k, [t]);
            }
          return [...by.values()].map((l) => {
            order.push(...l);
            return { rest: l[0].rest, model: new Float32Array(l[0].rest.elements), l };
          });
        });
      let n = 0,
        i = 0;
      for (const { geometry: g } of order) ((n += g.attributes.position.count), (i += g.index.count));
      const P = new Float32Array(n * 3),
        N = new Float32Array(n * 3),
        U = new Float32Array(n * 2),
        I = new Uint32Array(i);
      let v = 0,
        e = 0;
      const first = new Map();
      for (const t of order) {
        const g = t.geometry,
          l = g.index.array;
        first.set(t, e);
        P.set(g.attributes.position.array, v * 3);
        N.set(g.attributes.normal.array, v * 3);
        U.set(g.attributes.uv.array, v * 2);
        for (let q = 0; q < l.length; q++) I[e + q] = l[q] + v;
        v += g.attributes.position.count;
        e += l.length;
      }
      for (const g of out)
        for (const p of g) {
          p.first = first.get(p.l[0]) * 4;
          p.count = p.l.reduce((s, t) => s + t.geometry.index.count, 0);
          delete p.l;
        }
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const buffers = [
        [P, 3],
        [N, 3],
        [U, 2],
      ].map(([a, k], q) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(q);
        gl.vertexAttribPointer(q, k, gl.FLOAT, false, 0, 0);
        return b;
      });
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
      buffers.push(b);
      gl.bindVertexArray(null);
      return { list: out, vao, buffers };
    },
    start(renderer, S, half, all) {
      uA ??= of(A, ['P', 'M']);
      uB ??= of(B, ['modelMatrix', 'm', 'dir', 'k', 'd']);
      if (!S.raw0)
        S.raw0 = [S.eye, S.sky0].map((rt) => {
          renderer.setRenderTarget(rt);
          return gl.getParameter(gl.FRAMEBUFFER_BINDING);
        });
      [dark, open] = S.raw0;
      wide = half;
      gl.bindVertexArray(all.vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, renderer.properties.get(S.depth).__webglTexture);
      gl.useProgram(B);
      gl.uniform1i(uB.d, 0);
      for (const c of [
        gl.CULL_FACE,
        gl.SCISSOR_TEST,
        gl.STENCIL_TEST,
        gl.POLYGON_OFFSET_FILL,
        gl.SAMPLE_ALPHA_TO_COVERAGE,
      ])
        gl.disable(c);
      gl.depthFunc(gl.LEQUAL);
      gl.clearDepth(1);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE);
    },
    dark(P, list, eye, w) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dark);
      gl.viewport(0, 0, EYE, EYE);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.colorMask(false, false, false, false);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(A);
      gl.uniformMatrix4fv(uA.P, false, P.elements);
      for (const p of list) {
        gl.uniformMatrix4fv(uA.M, false, w.multiplyMatrices(eye, p.rest).elements);
        gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_INT, p.first);
      }
    },
    light(m, dir, k, list) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, open);
      gl.viewport(0, 0, wide, wide);
      gl.enable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.colorMask(true, true, true, true);
      gl.useProgram(B);
      gl.uniformMatrix4fv(uB.m, false, m.elements);
      gl.uniform3f(uB.dir, dir.x, dir.y, dir.z);
      gl.uniform1f(uB.k, k);
      for (const p of list) {
        gl.uniformMatrix4fv(uB.modelMatrix, false, p.model);
        gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_INT, p.first);
      }
    },
    stop(renderer) {
      gl.bindVertexArray(null);
      renderer.resetState();
    },
    drop({ vao, buffers }) {
      gl.deleteVertexArray(vao);
      for (const b of buffers) gl.deleteBuffer(b);
    },
  };
}
// ---- the programs, once per renderer
const kits = new WeakMap();
function makeTools() {
  const all = {};
  return {
    // Every empty spot takes the paint of the nearest piece, so that neither filtering nor small mip levels ever show a border.
    // `near` holds the way to that piece (rg, in texels), found by jump flooding: steps of 32, 16 ... 1.
    jump: new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      depthTest: false,
      uniforms: { t: { value: null }, hop: { value: 0 } },
      vertexShader: FULL,
      fragmentShader: `in vec2 u;uniform sampler2D t;uniform int hop;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(t,0)-1;
        if(hop==0){o=vec4(128./255.,128./255.,0.,step(.5,texelFetch(t,p,0).a));return;}
        o=texelFetch(t,p,0);if(o.a>.5&&o.rg==vec2(128./255.))return;float best=o.a>.5?length(o.rg*255.-128.):1e9;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 q=p+ivec2(x,y)*hop;if(any(lessThan(q,ivec2(0)))||any(greaterThan(q,z)))continue;vec4 c=texelFetch(t,q,0);if(c.a<.5)continue;
          vec2 w=floor(c.rg*255.+.5)-128.+vec2(x,y)*float(hop);float d=length(w);if(d<best&&d<126.){best=d;o=vec4((w+128.)/255.,0.,1.);}}}`,
    }),
    spread: (n) =>
      (all[n] ??= new T.ShaderMaterial({
        glslVersion: T.GLSL3,
        depthTest: false,
        uniforms: { t: { value: [] } },
        vertexShader: FULL,
        fragmentShader: `in vec2 u;uniform sampler2D t[${n + 1}];${[...Array(n)].map((_, i) => `layout(location=${i}) out vec4 o${i};`).join('')}
        void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 w=texelFetch(t[${n}],p,0);if(w.a>.5)p+=ivec2(floor(w.rg*255.+.5)-128.);
          ${[...Array(n)].map((_, i) => `o${i}=texelFetch(t[${i}],p,0);`).join('')}}`,
      })),
    mask: new T.ShaderMaterial({
      side: T.DoubleSide,
      depthTest: false,
      vertexShader: 'void main(){gl_Position=vec4(uv*2.-1.,0.,1.);}',
      fragmentShader: 'void main(){gl_FragColor=vec4(1.);}',
    }),
    // Smooths out the grain of so few directions, only inside each piece.
    calm: new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      depthTest: false,
      uniforms: { t: { value: null }, m: { value: null } },
      vertexShader: FULL,
      fragmentShader:
        'in vec2 u;uniform sampler2D t,m;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=vec4(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 q=p+ivec2(x,y);float k=texelFetch(m,q,0).a*(x==0?4.:1.)*(y==0?4.:1.);o+=texelFetch(t,q,0)*k;w+=k;}o/=max(w,1e-3);}',
    }),
    coat: new T.ShaderMaterial({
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
    }),
    // Relief into a normal map, in the very frame three.js will read it with.
    bend: new T.ShaderMaterial({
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
    }),
    // The way to the open air, half as fine, as a direction only.
    small: new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      depthTest: false,
      uniforms: { t: { value: null } },
      vertexShader: FULL,
      fragmentShader:
        'in vec2 u;uniform sampler2D t;out vec4 o;void main(){vec4 s=textureLod(t,u,1.);o=vec4(normalize(s.rgb+1e-6)*.5+.5,s.a);}',
    }),
  };
}
// Sheets needed on the way. Two that are painted at the same time get two sets.
function makeSheets(size, half) {
  const depth = new T.DepthTexture(EYE, EYE, T.UnsignedIntType),
    soft = { type: T.HalfFloatType },
    dots = { minFilter: T.NearestFilter, magFilter: T.NearestFilter };
  depth.minFilter = depth.magFilter = T.NearestFilter;
  const s = {
    size,
    busy: false,
    depth,
    eye: target(EYE, { depthBuffer: true, depthTexture: depth }),
    sky0: target(half, soft),
    sky1: target(half, soft),
    maskHalf: target(half),
    mask: target(size),
    hops: [half, half, size, size].map((n) => target(n, dots)),
    raw: target(size, { count: 4, ...dots }),
    raw2: target(size, { count: 2 }),
    high: target(size, soft),
  };
  s.raw.textures[0].type = s.raw.textures[2].type = T.HalfFloatType;
  s.free = () =>
    [s.eye, depth, s.sky0, s.sky1, s.maskHalf, s.mask, ...s.hops, s.raw, s.raw2, s.high].forEach((x) => x.dispose());
  return s;
}
const kitOf = (renderer) => {
  let k = kits.get(renderer);
  if (!k) {
    kits.set(renderer, (k = { ...makeTools(), sheets: [], timer: 0 }));
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      () => {
        clearTimeout(k.timer);
        kits.delete(renderer);
      },
      { once: true },
    );
  }
  return k;
};
export function freeBake(renderer) {
  const k = kits.get(renderer);
  if (!k) return;
  clearTimeout(k.timer);
  k.timer = 0;
  k.sheets = k.sheets.filter((s) => s.busy || s.free());
}

// `sky`: a sheet from skySheet(size) to paint the open sky on, if somebody has to know it before. It stays his: maps.dispose() leaves it alone.
// With `renderer` it is white from the start: all open.
export function skySheet(size, renderer) {
  const s = target(Math.min(1536, size * 0.75) / 2, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  if (!renderer) return s;
  const c = renderer.getClearColor(new T.Color()),
    a = renderer.getClearAlpha(),
    t = renderer.getRenderTarget(),
    gl = renderer.getContext();
  renderer.setClearColor(0xffffff, 1);
  renderer.setRenderTarget(s);
  renderer.clear();
  renderer.setRenderTarget(t);
  renderer.setClearColor(c, a);
  renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(s.texture).__webglTexture);
  gl.generateMipmap(gl.TEXTURE_2D);
  renderer.state.unbindTexture();
  return s;
}
// `toys`: [{ geometry (uv, position, normal, kind, node, edge, axisdir?), rest: Matrix4, group }]. Things of one group shade each other.
export function bakeMaps(renderer, toys, o) {
  const w = baking(renderer, toys, o);
  for (;;) {
    const { done, value } = w.next();
    if (done) return value;
  }
}
export function* baking(
  renderer,
  toys,
  { size = 2048, texels, scars = [], wear = 1, rays = 64, anisotropy = 8, before, whole = false, sky: given },
) {
  const kit = kitOf(renderer),
    half = Math.min(1536, size * 0.75);
  clearTimeout(kit.timer);
  let S = kit.sheets.find((s) => !s.busy && s.size === size);
  if (!S) {
    freeBake(renderer);
    kit.sheets.push((S = makeSheets(size, half)));
  }
  S.busy = true;
  let old;
  const enter = () => {
    old = {
      rt: renderer.getRenderTarget(),
      color: renderer.getClearColor(new T.Color()),
      a: renderer.getClearAlpha(),
      tone: renderer.toneMapping,
      shadow: renderer.shadowMap.autoUpdate,
      clear: renderer.autoClear,
    };
    renderer.toneMapping = T.NoToneMapping;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = false;
    renderer.setClearColor(0, 0);
  };
  const leave = () => {
    renderer.shadowMap.autoUpdate = old.shadow;
    renderer.autoClear = old.clear;
    renderer.toneMapping = old.tone;
    renderer.setClearColor(old.color, old.a);
    renderer.setRenderTarget(old.rt);
  };
  function* rest() {
    leave();
    yield;
    enter();
  }
  enter();
  const cam = new T.Camera(),
    scene = new T.Scene(),
    plane = new T.Mesh(new T.PlaneGeometry(2, 2)),
    flat = new T.Scene(),
    trash = [plane.geometry];
  plane.frustumCulled = false;
  flat.add(plane);
  const meshes = toys.map((t) => {
    const m = new T.Mesh(t.geometry);
    m.matrixAutoUpdate = false;
    m.matrix.copy(t.rest);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  scene.updateMatrixWorld(true);
  const go = (rt, mat, clear = true) => {
    for (const m of meshes) ((m.material = mat), (m.visible = true));
    renderer.setRenderTarget(rt);
    if (clear) renderer.clear();
    renderer.render(scene, cam);
  };
  const screen = (rt, mat) => {
    plane.material = mat;
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(flat, cam);
  };
  const { jump, calm, coat, bend } = kit;
  const nearest = (mask, a, b) => {
    for (const hop of [0, 32, 16, 8, 4, 2, 1]) {
      jump.uniforms.t.value = hop ? a.texture : mask.texture;
      jump.uniforms.hop.value = hop;
      screen(b, jump);
      [a, b] = [b, a];
    }
    return a;
  };
  const fill = (to, from, near) => {
    const m = kit.spread(from.length);
    m.uniforms.t.value = [...from, near.texture];
    screen(to, m);
    return to;
  };
  const finish = (rt, n, near, spaces, mips = true, type) => {
    const end = target(rt.width, {
      count: n,
      generateMipmaps: mips,
      minFilter: mips ? T.LinearMipmapLinearFilter : T.LinearFilter,
      type: type ?? T.UnsignedByteType,
    });
    end.textures.forEach((x, i) => {
      x.anisotropy = anisotropy;
      x.colorSpace = spaces?.[i] ?? T.NoColorSpace;
      if (type?.[i]) x.type = type[i];
    });
    return fill(end, rt.textures.slice(0, n), near);
  };

  // ---- 1. the open sky, seen from every spot
  const { sky0, sky1, eye, depth, maskHalf, mask, raw, raw2 } = S,
    see = new T.OrthographicCamera(-4.2, 4.2, 4.2, -4.2, 0.1, 20);
  const groups = [...new Set(toys.map((t) => t.group))];
  renderer.setRenderTarget(sky0);
  renderer.clear();
  const heads = groups.map((g) => {
    const b = new T.Box3();
    meshes.forEach((m, i) => toys[i].group === g && b.expandByObject(m));
    const s = b.getBoundingSphere(new T.Sphere());
    return s;
  });
  const sun = (kit.sun ??= makeSun(renderer.getContext())),
    all = sun.load(toys, groups),
    dir = new T.Vector3(),
    m = new T.Matrix4(),
    w = new T.Matrix4();
  let began = performance.now();
  sun.start(renderer, S, half, all);
  for (let i = 0; i < rays; i++) {
    if (performance.now() - began > 4) {
      sun.stop(renderer);
      yield* rest();
      began = performance.now();
      sun.start(renderer, S, half, all);
    }
    const y = 1 - (2 * i + 1) / rays,
      r = sqrt(max(0, 1 - y * y)),
      a = i * 2.399963;
    dir.set(cos(a) * r, y, sin(a) * r);
    for (let n = 0; n < groups.length; n++) {
      const { center, radius } = heads[n];
      see.left = see.bottom = -radius;
      see.right = see.top = radius;
      see.far = radius * 2.2;
      see.updateProjectionMatrix();
      see.position.copy(center).addScaledVector(dir, radius * 1.1);
      see.up.set(Math.abs(y) > 0.9 ? 1 : 0, Math.abs(y) > 0.9 ? 0 : 1, 0);
      see.lookAt(center);
      see.updateMatrixWorld();
      m.multiplyMatrices(see.projectionMatrix, see.matrixWorldInverse);
      sun.dark(see.projectionMatrix, all.list[n], see.matrixWorldInverse, w);
      sun.light(m, dir, 4 / rays, all.list[n]);
    }
  }
  sun.stop(renderer);
  sun.drop(all);
  yield* rest();
  go(maskHalf, kit.mask);
  go(mask, kit.mask);
  calm.uniforms.m.value = maskHalf.texture;
  for (const [from, to] of [
    [sky0, sky1],
    [sky1, sky0],
  ]) {
    calm.uniforms.t.value = from.texture;
    screen(to, calm);
  }
  const nearHalf = nearest(maskHalf, S.hops[0], S.hops[1]),
    near = nearest(mask, S.hops[2], S.hops[3]),
    open = finish(sky0, 1, nearHalf, null, true, T.HalfFloatType);
  let sky = open;
  before?.();
  yield* rest();

  // ---- 2. the paint
  const four = (f) =>
    Array.from({ length: SCARS }, (_, i) => new T.Vector4(...(scars[i] ? f(scars[i]) : [0, 0, 0, -9])));
  const set = (m, o) => {
    for (const k in o) m.uniforms[k].value = o[k];
  };
  set(coat, {
    sA: four((s) => [...s.a, s.node]),
    sB: four((s) => [...s.b, s.w]),
    sC: four((s) => [...s.m, s.power]),
    sD: four((s) => [s.kind, s.seed, 0, 0]),
    sN: scars.length,
    uWear: wear,
    tSky: open.texture,
  });
  go(raw, coat);
  before?.();
  yield* rest();
  const done = finish(
      raw,
      whole ? 3 : 2,
      near,
      [T.SRGBColorSpace, T.NoColorSpace],
      true,
      whole ? [T.UnsignedByteType, T.UnsignedByteType, T.HalfFloatType] : null,
    ),
    high = whole ? done.textures[2] : fill(S.high, [raw.textures[2]], near).texture;
  if (!whole) {
    sky = given ?? skySheet(size);
    sky.texture.anisotropy = anisotropy;
    kit.small.uniforms.t.value = open.texture;
    screen(sky, kit.small);
    open.dispose();
  }

  // ---- 3. relief into a normal map, in the very frame three.js will read it with
  set(bend, { h: high, c: raw.textures[3], px: 1 / size, pack: whole ? 0 : 1 });
  if (whole) go(raw2, bend);
  else
    for (const pack of [1, 2]) {
      meshes.forEach((m, i) => {
        m.material = bend;
        m.visible = !!toys[i].metal === pack > 1;
      });
      bend.uniforms.pack.value = pack;
      renderer.setRenderTarget(raw2);
      if (pack < 2) renderer.clear();
      renderer.render(scene, cam);
    }
  const last = finish(raw2, whole ? 2 : 1, near);
  for (const x of trash) x.dispose();
  for (const m of [calm, coat, bend, jump, kit.small, kit.spread(1), kit.spread(2), kit.spread(3)])
    for (const u of Object.values(m.uniforms))
      if (u.value?.isTexture || Array.isArray(u.value)) u.value = Array.isArray(u.value) ? [] : null;
  leave();
  S.busy = false;
  clearTimeout(kit.timer);
  kit.timer = setTimeout(() => freeBake(renderer), 4000);
  const px = size * size * (4 / 3);
  return {
    color: done.textures[0],
    orm: done.textures[1],
    relief: whole ? high : null,
    normal: last.textures[0],
    brush: last.textures[1] ?? null,
    sky: sky.texture,
    whole,
    size,
    texels,
    bytes: whole ? px * (4 * 4 + 8) + half * half * (4 / 3) * 8 : px * 4 * 3 + ((half * half) / 3) * 4,
    targets: [done, last, sky],
    dispose() {
      [done, last, sky].forEach((t) => t !== given && t.dispose());
    },
  };
}
