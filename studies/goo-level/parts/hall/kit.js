// Drawing kit for the great hall: big plain shapes that carry their own color, joined into a few meshes, and one cheap material for all of it.
//   const m = new Mass();  m.at(matrix)  m.ink('#6d3380', KIND.paint, glow)  m.box m.drum m.tube m.sheet m.disc    m.take() -> geometry
//   m.far = true: for things nobody comes near. Fewer sides, no cut edges on small boxes.
//   KIND: paint lacquered plastic · plates riveted wall (u along, v up in metres) · slime behind glass, bubbles rise (u round, v up) · lamp shines by itself
//         window warm glass with bars (u -1..1, v 0..1) · fall running slime (u 0..1, v metres) · lake the glowing deep
//   hallMaterial(T) .uniforms are set by view/light.js: uHaze uDeep uKey uSky uWall (the large color of a part) uWarm uThin uTime uDry uWay (where the next checkpoint lies: the haze is lighter there)
import * as T from 'three';
const { sin, cos, PI, hypot, max, min } = Math;
export const KIND = { paint: 0, plates: 1, slime: 2, lamp: 3, window: 4, fall: 5, lake: 6 };
const V = new T.Vector3(),
  W = new T.Vector3(),
  C = new T.Color();
export class Mass {
  constructor(far = false) {
    this.far = far;
    this.P = [];
    this.N = [];
    this.C = [];
    this.K = [];
    this.I = [];
    this.m = null;
    this.lamps = [];
    this.ink('#ffffff');
  }
  at(m) {
    this.m = m ?? null;
    if (m) this.nm = new T.Matrix3().getNormalMatrix(m);
    return this;
  }
  ink(color, kind = 0, glow = 0) {
    C.set(color);
    this.c = [C.r, C.g, C.b];
    this.k = kind;
    this.g = glow;
    return this;
  }
  v(x, y, z, nx, ny, nz, u = 0, v = 0) {
    if (this.m) {
      V.set(x, y, z).applyMatrix4(this.m);
      W.set(nx, ny, nz).applyMatrix3(this.nm).normalize();
      this.P.push(V.x, V.y, V.z);
      this.N.push(W.x, W.y, W.z);
    } else {
      this.P.push(x, y, z);
      this.N.push(nx, ny, nz);
    }
    this.C.push(...this.c);
    this.K.push(this.k, this.g, u, v);
    return this.P.length / 3 - 1;
  }
  quad(a, b, c, d) {
    this.I.push(a, b, c, a, c, d);
  }
  // f(u, v) -> [x, y, z, U?, V?]; the side it shows is du x dv
  sheet(f, nu = 1, nv = 1) {
    const o = this.P.length / 3,
      e = 1e-3;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          p = f(u, v),
          a = f(min(1, u + e), v),
          b = f(max(0, u - e), v),
          c = f(u, min(1, v + e)),
          d = f(u, max(0, v - e));
        const ux = a[0] - b[0],
          uy = a[1] - b[1],
          uz = a[2] - b[2],
          vx = c[0] - d[0],
          vy = c[1] - d[1],
          vz = c[2] - d[2];
        let nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        const l = hypot(nx, ny, nz) || 1;
        this.v(p[0], p[1], p[2], nx / l, ny / l, nz / l, p[3] ?? u, p[4] ?? v);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = o + j * (nu + 1) + i,
          r = q + nu + 1;
        this.quad(q, q + 1, r + 1, r);
      }
    return this;
  }
  // Middle and size, edges cut at `b` (bright line of light on every edge).
  box(x, y, z, w, h, d, b = 0) {
    if (this.far && min(w, h, d) < 1.25) b = 0;
    const X = w / 2,
      Y = h / 2,
      Z = d / 2,
      face = (n, u, v) => {
        const D = [X, Y, Z],
          ax = (a) => a.findIndex((q) => q),
          nu = D[ax(u)] - b,
          nv = D[ax(v)] - b,
          nn = D[ax(n)],
          p = (i, j) =>
            this.v(
              x + n[0] * nn + u[0] * nu * i + v[0] * nv * j,
              y + n[1] * nn + u[1] * nu * i + v[1] * nv * j,
              z + n[2] * nn + u[2] * nu * i + v[2] * nv * j,
              ...n,
              i,
              j,
            );
        this.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1));
      };
    face([1, 0, 0], [0, 0, -1], [0, 1, 0]);
    face([-1, 0, 0], [0, 0, 1], [0, 1, 0]);
    face([0, 1, 0], [1, 0, 0], [0, 0, -1]);
    face([0, -1, 0], [1, 0, 0], [0, 0, 1]);
    face([0, 0, 1], [1, 0, 0], [0, 1, 0]);
    face([0, 0, -1], [-1, 0, 0], [0, 1, 0]);
    if (b) {
      const s = Math.SQRT1_2,
        D = [X, Y, Z];
      for (let a = 0; a < 3; a++) {
        const i = (a + 1) % 3,
          j = (a + 2) % 3;
        for (const si of [-1, 1])
          for (const sj of [-1, 1]) {
            const q = (e, f, g) => {
                const p = [0, 0, 0],
                  n = [0, 0, 0];
                p[a] = e * (D[a] - b);
                p[i] = si * (D[i] - (f ? b : 0));
                p[j] = sj * (D[j] - (g ? b : 0));
                n[i] = si * s;
                n[j] = sj * s;
                return this.v(x + p[0], y + p[1], z + p[2], ...n);
              },
              r = [q(-1, 0, 1), q(1, 0, 1), q(1, 1, 0), q(-1, 1, 0)];
            si * sj > 0 ? this.quad(r[3], r[2], r[1], r[0]) : this.quad(r[0], r[1], r[2], r[3]);
          }
      }
    }
    return this;
  }
  // Turned round the y axis: [[r, y], ...] from bottom to top, hard edges. U = angle * r, V = y.
  drum(line, n = 24, from = 0, to = 2 * PI) {
    if (this.far) n = max(8, Math.round(n * 0.6));
    for (let i = 0; i < line.length - 1; i++) {
      const [r0, y0] = line[i],
        [r1, y1] = line[i + 1],
        l = hypot(r1 - r0, y1 - y0) || 1,
        nr = (y1 - y0) / l,
        ny = -(r1 - r0) / l,
        o = this.P.length / 3,
        big = max(r0, r1);
      for (let j = 0; j <= n; j++) {
        const a = from + ((to - from) * j) / n,
          s = sin(a),
          c = cos(a);
        this.v(s * r0, y0, c * r0, s * nr, ny, c * nr, a * big, y0);
        this.v(s * r1, y1, c * r1, s * nr, ny, c * nr, a * big, y1);
      }
      for (let j = 0; j < n; j++) {
        const q = o + j * 2;
        this.quad(q, q + 2, q + 3, q + 1);
      }
    }
    return this;
  }
  // A pipe through points, corners rounded with radius k. U = round, V = length in metres.
  tube(points, r, n = 12, k = r * 2.2) {
    const turns = this.far ? 3 : 6;
    if (this.far) n = max(5, Math.round(n * 0.6));
    const L = [],
      a = new T.Vector3(),
      b = new T.Vector3();
    points = points.map((p) => new T.Vector3(...p));
    L.push(points[0]);
    for (let i = 1; i < points.length - 1; i++) {
      const p = points[i];
      a.subVectors(points[i - 1], p);
      b.subVectors(points[i + 1], p);
      const q = min(k, a.length() * 0.49, b.length() * 0.49);
      a.setLength(q).add(p);
      b.setLength(q).add(p);
      for (let j = 0; j <= turns; j++) {
        const u = j / turns;
        L.push(
          new T.Vector3()
            .copy(a)
            .multiplyScalar((1 - u) ** 2)
            .addScaledVector(p, 2 * u * (1 - u))
            .addScaledVector(b, u * u),
        );
      }
    }
    L.push(points.at(-1));
    const t = new T.Vector3(),
      x = new T.Vector3(),
      y = new T.Vector3();
    let o = -1,
      long = 0;
    t.subVectors(L[1], L[0]).normalize();
    x.set(0, 1, 0);
    if (Math.abs(t.y) > 0.9) x.set(1, 0, 0);
    for (let i = 0; i < L.length; i++) {
      t.subVectors(L[min(L.length - 1, i + 1)], L[max(0, i - 1)]).normalize();
      x.addScaledVector(t, -x.dot(t)).normalize();
      y.crossVectors(t, x);
      if (i) long += L[i].distanceTo(L[i - 1]);
      const q = this.P.length / 3;
      for (let j = 0; j <= n; j++) {
        const g = (j / n) * 2 * PI,
          c = cos(g),
          s = sin(g),
          nx = x.x * c + y.x * s,
          ny = x.y * c + y.y * s,
          nz = x.z * c + y.z * s;
        this.v(L[i].x + nx * r, L[i].y + ny * r, L[i].z + nz * r, nx, ny, nz, g * r, long);
      }
      if (o >= 0) for (let j = 0; j < n; j++) this.quad(o + j, o + j + 1, q + j + 1, q + j);
      o = q;
    }
    return this;
  }
  disc(r, y = 0, n = 32, up = 1) {
    if (this.far) n = max(8, Math.round(n * 0.6));
    const o = this.v(0, y, 0, 0, up, 0, 0, 0);
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * 2 * PI;
      this.v(sin(a) * r, y, cos(a) * r, 0, up, 0, sin(a), cos(a));
    }
    for (let j = 0; j < n; j++) up > 0 ? this.I.push(o, o + 1 + j, o + 2 + j) : this.I.push(o, o + 2 + j, o + 1 + j);
    return this;
  }
  // lamps: [[x, y, z, reach, r, g, b], ...] their light is baked into the points
  take(lamps = []) {
    const g = new T.BufferGeometry(),
      n = this.P.length / 3,
      B = new Float32Array(n * 3),
      { P, N, K } = this;
    for (const [lx, ly, lz, far, r, gr, b] of lamps)
      for (let i = 0; i < n; i++) {
        const dx = lx - P[i * 3],
          dy = ly - P[i * 3 + 1],
          dz = lz - P[i * 3 + 2];
        if (Math.abs(dx) > far || Math.abs(dy) > far || Math.abs(dz) > far) continue;
        const d = hypot(dx, dy, dz);
        if (d > far || K[i * 4] > 1) continue;
        const f =
          (1 - d / far) ** 2 *
          (0.25 + 0.75 * max(0, (dx * N[i * 3] + dy * N[i * 3 + 1] + dz * N[i * 3 + 2]) / (d || 1)));
        B[i * 3] += r * f;
        B[i * 3 + 1] += gr * f;
        B[i * 3 + 2] += b * f;
      }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('ink', new T.Float32BufferAttribute(this.C, 3));
    g.setAttribute('kind', new T.Float32BufferAttribute(K, 4));
    g.setAttribute('lit', new T.BufferAttribute(B, 3));
    g.setIndex(this.I);
    return g;
  }
}
const HAZE = `uniform vec3 uHaze,uDeep;uniform vec4 uWay;uniform float uThin;
  // Haze: thicker far away and down in the pit, where it is green.
  vec3 haze_(vec3 c,vec3 at){float d=distance(at,cameraPosition),y=at.y,low=exp(-max(y,0.)*.055),f=1.-exp(-pow(d*uThin*(1.+.7*low),1.9));vec3 to=(at-cameraPosition)/d,h=mix(uHaze*(.55+.55*smoothstep(15.,95.,y)),uDeep,low);
  // A light opening behind the next place to go to.
  float g=max(dot(to,uWay.xyz),0.);g*=g;g*=g;g*=g;h*=1.+uWay.w*g*(1.-low);return mix(c,h,f);}`;
export function hallMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uHaze: { value: new T.Color('#4a5482') },
    uDeep: { value: new T.Color('#4f7a1c') },
    uKey: { value: new T.Color('#dfe6ff') },
    uSky: { value: new T.Color('#6d78b4') },
    uWall: { value: new T.Color('#6a5690') },
    uWay: { value: new T.Vector4(0, 0, -1, 0) },
    uWarm: { value: 1 },
    uThin: { value: 0.0062 },
    uDry: { value: 0 },
  };
  const m = new T.ShaderMaterial({
    name: 'hall',
    uniforms,
    vertexShader: `attribute vec3 ink,lit;attribute vec4 kind;varying vec3 vInk,vLit,vN,vAt;varying vec4 vK;
    void main(){vInk=ink;vLit=lit;vK=kind;mat4 M=modelMatrix;
    #ifdef USE_INSTANCING
    M=M*instanceMatrix;
    #endif
    vec4 w=M*vec4(position,1.);vAt=w.xyz;vN=mat3(M)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform vec3 uKey,uSky,uWall;uniform float uTime,uWarm,uDry;varying vec3 vInk,vLit,vN,vAt;varying vec4 vK;${HAZE}
    float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
    void main(){vec3 n=normalize(vN),e=normalize(cameraPosition-vAt);float k=floor(vK.x+.5),nv=max(dot(n,e),0.),side=1.-nv;vec2 q=vK.zw;vec3 c=vInk,add=vec3(0.);float gloss=1.;
      if(k<1.5){
        float g=n2(vAt.xz*.21+vAt.y*.13)*.6+n2(vAt.xy*.63+vAt.z*.41)*.4,up=smoothstep(22.,66.,vAt.y),tone=dot(c,vec3(.30,.55,.15));c*=.78+.44*g;
        // The large color of the part; what is brass or orange keeps some of its own. The lower half is dark and quiet, the play stands in front of it.
        c=mix(c,uWall*tone*4.2,k>.5?.88:.62-.4*smoothstep(.0,.12,c.r-c.b));c*=mix(.42,1.,up);
        if(k>.5){ // riveted plates in shifted rows
          vec2 cell=vec2(4.7,6.2),a=q/cell;a.x+=.5*mod(floor(a.y),2.);vec2 id=floor(a),f=(fract(a))*cell,w=fwidth(q)+.0001;vec2 d=min(f,cell-f);
          float far=1.-smoothstep(.12,.6,max(w.x,w.y)),seam=smoothstep(.06+w.x,.05,d.x)+smoothstep(.06+w.y,.05,d.y),lip=smoothstep(.07,.10,f.y)*smoothstep(.30+w.y,.16,f.y);
          c*=.86+.28*h2(id);far*=.25+.75*up;c*=1.-.62*min(seam,1.)*far;c+=c*lip*.45*far;
          vec2 r=vec2(mod(f.x,.78)-.39,d.y-.42),r2=vec2(d.x-.42,mod(f.y,.775)-.39);float o=min(length(r),length(r2)),aa=max(w.x,w.y);float stud=smoothstep(.12+aa,.10,o)*(1.-smoothstep(.05,.16,aa));c+=stud*(.1+.9*up)*c*(.6+1.4*smoothstep(.0,.1,(length(r)<length(r2)?r.y:r2.y)+.03));
          float run=n2(vec2(q.x*1.7,q.y*.10))*n2(vec2(q.x*.35+7.,q.y*.03));c*=1.-.55*smoothstep(.30,.62,run);gloss=.75-.5*smoothstep(.3,.6,run);}
        float lo=exp(-max(vAt.y,0.)*.045);vec3 l=uSky*(.42+.36*n.y)+uKey*(max(dot(n,normalize(vec3(-.25,.9,.3))),0.)*.95+.10)*smoothstep(-10.,95.,vAt.y)+uDeep*lo*(1.35-.75*n.y);
        // The lacquer mirrors a long cool window above, a few strips, and the green below.
        gloss*=.35+.65*up;vec3 r=reflect(-e,n);float fr=.045+.75*pow(side,5.),az=atan(r.x,r.z);float strip=smoothstep(.93,1.,sin(az*3.+.6))*smoothstep(-.25,.2,r.y)*smoothstep(.95,.5,r.y),sky=smoothstep(.35,.62,r.y)*(1.-.5*smoothstep(.8,1.,r.y));
        c=c*(l+vLit*uWarm)+gloss*(fr*(uKey*(sky*1.5+strip*2.4)+uSky*.5+uDeep*smoothstep(.1,-.6,r.y)*lo*2.)+vLit*uWarm*.05*pow(side,2.));
        c+=vInk*vK.y;
      }else if(k<2.5){ // slime behind glass
        float a=q.x*.55,b=q.y*.5;vec2 p=vec2(a,b-uTime*.55);float s=n2(p*.42+n2(p*.9)*1.3),v=1.-abs(s-.5)*9.;vec3 mid=vInk;c=mix(mid*.30,mid*1.05,smoothstep(.2,.85,s*.7+pow(side,1.5)*.6));c+=mid*max(v,0.)*.55;
        vec2 g=vec2(q.x*.62,q.y*.62-uTime*.8*(.6+.4*h2(vec2(floor(q.x*.62),3.)))),id=floor(g),f=fract(g)-.5;float h=h2(id),R=.12+.26*h*h,d=length(f-(h-.5)*.3);float bub=step(.62,h2(id+9.))*(smoothstep(R,R-.05,d)*.18+smoothstep(.06,.0,abs(d-R+.04))*.8);c+=vec3(.75,1.,.35)*bub*.7;
        vec3 r=reflect(-e,n);float az=atan(r.x,r.z);c+=uKey*(smoothstep(.95,1.,sin(az*2.+.5))*.55+smoothstep(.98,1.,sin(az*5.))*.35)*(.3+.7*side)+uSky*pow(side,3.)*.6;c*=vK.y*mix(1.,.55,uDry);
      }else if(k<3.5){c=vInk*vK.y*(1.-.35*side);if(vInk.b>vInk.r)c=mix(c,vec3(1.35,1.18,.86)*vK.y,uDry);
      }else if(k<4.5){ // warm window: panes, bars, somebody's lamp behind, and now and then a wheel that turns
        vec2 g=vec2(q.x*1.,q.y*3.),id=floor(g),f=abs(fract(g)-.5);float bar=1.-smoothstep(.44,.465,max(f.x,f.y*.99)),s=vK.y*17.,w=length(vec2(q.x*1.05,(q.y-.36)*1.9));
        c=mix(vec3(1.,.30,.03),vec3(1.,.72,.26),exp(-w*w*1.7))*(.62+.55*h2(id+floor(s)));
        vec2 z=vec2(q.x*1.4+.35*sin(s*3.),q.y*3.3-.9);float R=length(z),A=atan(z.x,z.y)+uTime*.35*(fract(s)>.5?1.:-1.),shade=step(fract(s*2.3),.55)*(smoothstep(.62+.07*sign(sin(A*9.)),.58+.07*sign(sin(A*9.)),R)*(1.-smoothstep(.46,.42,R)*step(.16,R)*step(.13,abs(sin(A*2.))*R)));
        c*=1.-.72*shade;c=mix(vec3(.05,.02,.06),c*1.75,bar);c*=uWarm*mix(.55,1.,smoothstep(26.,60.,vAt.y));c=mix(c,mix(vec3(.30,.20,.16),vec3(1.5,1.30,.98),bar),uDry*.85);
      }else if(k<5.5){ // slime running down
        float t=uTime*5.,a=q.x*7.,s=n2(vec2(a,q.y*.22+t*.22))*.6+n2(vec2(a*2.3+4.,q.y*.35+t*.33))*.4;c=mix(vInk*.35,vInk*1.25,smoothstep(.25,.75,s))+vec3(.8,1.,.4)*smoothstep(.66,.8,s)*.5;c+=vInk*pow(side,2.)*.6;c*=vK.y*(1.-uDry);if(uDry>.985)discard;
      }else{ // the deep: slow glowing currents between dark machines
        vec2 p=vAt.xz*.045;float s=n2(p*1.6+vec2(n2(p*2.+uTime*.03)*1.6,uTime*.05)),v=1.-abs(s-.5)*7.;c=vInk*(.35+.9*smoothstep(.2,.9,s))+vec3(.55,.95,.12)*max(v,0.)*.35;c*=mix(1.,.45,uDry);}
      gl_FragColor=vec4(haze_(c,vAt),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(h2(gl_FragCoord.xy+fract(uTime))-.5)/255.;}`,
  });
  return m;
}
// Soft light without a body: glow = halos round lamps and windows (instanced, always facing us), shafts = daylight falling through the roof.
export const glowMaterial = (u) =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { uThin: u.uThin, uWarm: u.uWarm },
    vertexShader: `attribute vec4 spot;attribute vec4 tint;uniform float uThin;varying vec2 q;varying vec3 vC;void main(){q=position.xy*2.;vec4 v=viewMatrix*vec4(spot.xyz,1.);float d=length(v.xyz);v.xyz*=1.-min(.5,1.6/d);v.xy+=position.xy*2.*spot.w*(1.-min(.5,1.6/d));vC=tint.rgb*exp(-pow(d*uThin*.8,1.35))*smoothstep(4.,22.,d);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform float uWarm;varying vec2 q;varying vec3 vC;void main(){float r=length(q);if(r>1.)discard;float a=(1.-r);a*=a*a;gl_FragColor=vec4(vC*a*(.6+.4*uWarm),1.);}`,
  });
export const shaftMaterial = (u) =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { uKey: u.uKey, uTime: u.uTime, uDry: u.uDry },
    vertexShader: `varying vec2 u_;varying vec3 n_,v_;void main(){u_=uv;vec4 q=modelViewMatrix*vec4(position,1.);n_=normalMatrix*normal;v_=-q.xyz;gl_Position=projectionMatrix*q;}`,
    fragmentShader: `uniform vec3 uKey;uniform float uTime,uDry;varying vec2 u_;varying vec3 n_,v_;void main(){float d=length(v_),f=abs(dot(normalize(n_),v_/d)),s=u_.x*6.28318;float a=pow(f,2.4)*smoothstep(0.,.75,u_.y)*(.68+.32*sin(s*7.+uTime*.05)*sin(s*17.-uTime*.08))*smoothstep(8.,40.,d);gl_FragColor=vec4(uKey*a*(.17+.20*uDry),1.);}`,
  });
