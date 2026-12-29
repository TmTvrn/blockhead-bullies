// What stays on the floor: cracks, a ring of driven dust, soot, oil. Flat cards a hair above it, drawn by code.
import * as T from 'three';
import { NOISE, OUT, OVER, Pool, put4, random, smooth } from './pool.js';
const KIND = { cracks: 1, dust: 2, soot: 3, oil: 4, star: 5 };
export function makeFloor(fx, n = 24) {
  const uniforms = { uLight: { value: new T.Vector3(0, 1, 0) }, uKey: { value: new T.Color(1, 1, 1) } },
    pool = new Pool(
      new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      n,
      { at: 4, how: 4 },
      new T.ShaderMaterial({
        ...OVER,
        uniforms,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
        vertexShader:
          'attribute vec4 at,how;varying vec2 u;varying vec4 h;varying float R;void main(){u=position.xz;h=how;R=at.w;gl_Position=projectionMatrix*viewMatrix*vec4(at.xyz+vec3(position.x,0.,position.z)*at.w,1.);}',
        fragmentShader: `varying vec2 u;varying vec4 h;varying float R;uniform vec3 uLight,uKey;${NOISE}${OUT}
        float crack(vec2 p,float s,float open){float r=length(p),a=atan(p.y,p.x),best=-1.;
          for(int i=0;i<9;i++){float f=float(i),long_=(.55+.45*h1(s+f*3.1))*open,at_=(f+.7*h1(s+f))*.69813;
            // Each one zigzags in straight bits, and some fork.
            float k=r*7.+f,j=floor(k),z=mix(h1(j+s+f*13.)-.5,h1(j+1.+s+f*13.)-.5,fract(k))*.17*smoothstep(0.,.2,r)/max(r,.15)*.55;
            float d=mod(a-at_-z+3.14159,6.28319)-3.14159,w=.034*(1.-r/max(long_,.01))*(.6+.8*h1(j+f*5.+s));best=max(best,w-abs(d)*r);
            if(h1(s+f*9.)>.45&&r>long_*.4){float d2=d-(r-long_*.4)*(h1(s+f)>.5?.75:-.75)/max(r,.1);best=max(best,w*.8-abs(d2)*r);}}
          return max(best,.055*open*(.7+.6*n1(a*5.+s))-r);}
        void main(){float r=length(u),t=h.y,s=h.z*50.;if(r>1.)discard;
          if(h.x<1.5){float open=smoothstep(0.,.12,t)*.98,c=crack(u,s,open),px=max(.0015,length(vec2(dFdx(u.x),dFdy(u.y)))*.8+length(vec2(dFdx(u.y),dFdy(u.x)))*.8);vec2 l=normalize(uLight.xz+1e-4);float lip=crack(u+l*.016,s,open);float a=clamp(c/px+.5,0.,1.),b=clamp(lip/px+.5,0.,1.)*(1.-a);float gone=1.-smoothstep(.6,1.,t);
            vec4 o=show(vec3(.018,.014,.013),1.,a*.93*gone);o+=show(vec3(.85,.80,.74)*uKey,1.,b*.55*gone);gl_FragColor=o;}
          else if(h.x<2.5){float e=.30+.68*(1.-pow(1.-t,3.)),a=atan(u.y,u.x),w=fb(vec2(a*3.+s,r*5.-t*3.)),d=(r-e+(.5-w)*.30)/(.20*(1.-t*.5));float body=smoothstep(-1.,.35,d)*smoothstep(.5,.15,d)*smoothstep(1.,.95,r)*(1.-smoothstep(.35,1.,t))*(.45+.75*fb(vec2(a*11.+s,r*9.)));gl_FragColor=show(vec3(.74,.64,.52)*mix(vec3(.6),uKey,.6),1.,body*.6);}
          else if(h.x<3.5){float a=atan(u.y,u.x),ray=n1(a*4.775+15.+s)*.35+n1(a*14.3+45.+s)*.2;float d=smoothstep(.95,.05,r+ray*.55+(fb(u*7.+s)-.5)*.35);gl_FragColor=show(vec3(.030,.024,.022),1.,d*.72*smoothstep(0.,.08,t)*(1.-smoothstep(.55,1.,t)));}
          else if(h.x>4.5){float n=11.,a=(atan(u.y,u.x)+s)/6.2831853*n,i=floor(a),f=abs(fract(a)-.5)*2.,far=.70+.28*h1(i*3.7+s),an=3.14159/n;vec2 P=r*vec2(cos(f*an),sin(f*an)),A=vec2(far,0.),e=.50*vec2(cos(an),sin(an))-A;
            float d=(e.x*(P.y-A.y)-e.y*(P.x-A.x))/length(e),px=length(vec2(fwidth(u.x),fwidth(u.y)))*.7,mid_=e.y*far/length(e),hole=step(.42,t)*(.30+.58*smoothstep(.4,1.,t)),rim=min(d,hole>.01?(1.-hole)*mid_-d:9.);vec3 c=mix(vec3(.03,.012,.012),vec3(1.,.15,.005),clamp(.5+(rim-.03)/px,0.,1.));c=mix(c,vec3(1.,.45,.012),clamp(.5+(rim-.09)/px,0.,1.));gl_FragColor=show(c,1.,clamp(.5+rim/px,0.,1.));}
          else{float a=atan(u.y,u.x),e=.62*smoothstep(-.02,.10,t)+.20*(n1(a*1.9+s)-.5)+.10*sin(a*5.+s);float d=e-r,px=fwidth(r),in_=clamp(d/px,0.,1.)*(1.-smoothstep(.75,1.,t));vec2 g=normalize(u+1e-4)*smoothstep(.22,.0,d);float shine=pow(max(0.,dot(normalize(vec3(g*.9,1.)),normalize(vec3(uLight.x,uLight.z,uLight.y+.35)))),36.);gl_FragColor=show(vec3(.012,.010,.012)+shine*.9*uKey,1.,in_*.96);}}`,
      }),
      1,
    ),
    all = Array.from({ length: n }, () => ({ age: 9, life: 1, x: 0, y: 0, z: 0, r: 1, kind: 1, seed: 0 }));
  let next = 0;
  pool.mesh.material.extensions = {};
  return {
    pool,
    mesh: pool.mesh,
    uniforms,
    add(kind, x, z, r, life, y = fx.ground(x, z)) {
      const s = all[next++ % n];
      s.age = 0;
      s.life = life;
      s.x = x;
      s.y = y;
      s.z = z;
      s.r = r;
      s.kind = KIND[kind];
      s.seed = random();
    },
    tick(dt) {
      const A = pool.a;
      for (let j = 0; j < n; j++) {
        const s = all[j];
        s.age += dt;
        if (s.age >= s.life) continue;
        const i = pool.next();
        put4(A.at, i, s.x, s.y + 0.004 + 0.0012 * s.kind, s.z, s.r);
        put4(A.how, i, s.kind, s.age / s.life, s.seed, 0);
      }
    },
  };
}
