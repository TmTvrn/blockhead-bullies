// Smoke, dust and steam in chunks: each puff is a bunch of seven soft balls with real shape, lit by the light of the room and hot inside while young.
// It writes true depth, so puffs sit into bodies and into each other; woolly ones are laid in three thin sheets, so they fade into a wall; near the floor all thin out. It goes by breaking up, not by fading alone.
import * as T from 'three';
import { NOISE, OUT, OVER, Pool, exp, min, max, paint, put4, random, rnd, smooth } from './pool.js';
const TONES = {
  dust: ['#cdb79c', 0.62, 0.9],
  steam: ['#f1f3f5', 0.6, 0.8],
  soot: ['#766a65', 0.95, 0.25],
  smoke: ['#a49a94', 0.85, 0.4],
  black: ['#453b39', 1, 0.1],
};
export function makePuffs(fx, n = 120) {
  const uniforms = {
      uLight: { value: new T.Vector3(0, 1, 0) },
      uKey: { value: new T.Color(1, 1, 1) },
      uSky: { value: new T.Color(0.5, 0.5, 0.5) },
      uTime: { value: 0 },
    },
    pool = new Pool(
      new T.PlaneGeometry(2, 2),
      n * 2,
      { at: 4, how: 4, hue: 4, more: 4 },
      new T.ShaderMaterial({
        ...OVER,
        uniforms,
        vertexShader: `attribute vec4 at,how,hue,more;varying vec2 u;varying vec4 h,c,m,b[7];varying vec3 vp;${NOISE}
        void main(){h=how;c=hue;m=more;m.y=more.w;float s=how.x*61.,t=how.y;u=position.xy*1.25;vec4 p=viewMatrix*vec4(at.xyz,1.);vp=p.xyz;m.w=at.w;
          for(int i=0;i<7;i++){float f=float(i),a=f*2.4+s+more.y,y=1.-(f+.5)*.27,k=sqrt(max(0.,1.-y*y))*(.80+.4*h1(s+f));vec3 q=i==0?vec3(0.):vec3(cos(a)*k,y*.8,sin(a)*k)*.52;float r=(i==0?.60:.34+.20*h1(s+f*3.));r*=1.-smoothstep(.45+.4*h1(s+f*7.),1.15,t)*.9;b[i]=vec4(q,r);}
          p.xy+=u*at.w;gl_Position=c.a>.002&&p.z<0.?projectionMatrix*p:vec4(2.,2.,2.,1.);}`,
        fragmentShader: `uniform mat4 projectionMatrix;uniform vec3 uLight,uKey,uSky;uniform float uTime;varying vec2 u;varying vec4 h,c,m,b[7];varying vec3 vp;${NOISE}${OUT}
        void main(){float t=h.y,s=h.x*61.,wool=h.z;vec2 q=u+(vec2(fb(u*2.6+s),fb(u*2.6+s+20.))-.5)*(.24+.30*wool);
          float W=0.,Z=0.,in_=-1.;vec3 N=vec3(0.);
          for(int i=0;i<7;i++){vec2 d=q-b[i].xy;float r=b[i].w,k=r*r-dot(d,d);in_=max(in_,(r-length(d)));if(k>0.){float z=b[i].z+sqrt(k),w=exp(z*7.);W+=w;Z+=z*w;N+=vec3(d,sqrt(k))/r*w;}}
          if(W<=0.)discard;Z/=W;N=normalize(N);
          float fine=fb(q*5.5+s*2.),edge=smoothstep(0.,.05+.42*wool,in_),worn=smoothstep(t*1.25-.45,t*1.25-.45+.16+.3*wool,fine*.8+in_*.5);
          vec3 L=normalize((viewMatrix*vec4(uLight,0.)).xyz),up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;N=normalize(N+(vec3(fine,fb(q*5.5+s+40.),.5)-.5)*.7);
          float lit=clamp(dot(N,L)*.62+.38,0.,1.),sky=dot(N,up)*.5+.5,deep=smoothstep(-.15,.75,Z);lit*=lit;
          vec3 k=c.rgb*(uKey*lit*1.25+uSky*mix(.26,.95,sky))*mix(.62,1.,deep);
          // Fire shows in the folds and goes out from the outside in.
          float hot=h.w*(1.35-deep*.8)*(.55+.9*fine);vec3 fire=mix(vec3(.75,.06,.0),vec3(1.,.42,.03),smoothstep(.15,.55,hot));fire=mix(fire,vec3(1.,.88,.45),smoothstep(.6,1.05,hot));k=mix(k,fire,smoothstep(.12,.45,hot));
          vec3 at_=vec3(vp.xy+u*m.w,vp.z+Z*m.w*.8);float grain=h2(gl_FragCoord.xy*.71+s)-.5;
          float y=dot(at_,up)+cameraPosition.y-m.x,low=smoothstep(-.02,.45*m.w,y);
          float a=edge*worn*c.a*low*m.z;if(m.y!=0.)a=1.-pow(1.-min(a,.98),.333);if(a<.01)discard;
          vec4 o=projectionMatrix*vec4(at_.xy,at_.z+(m.y+grain*.12)*m.w,1.);gl_FragDepth=clamp(o.z/o.w*.5+.5,0.,1.);gl_FragColor=show(k,1.,a);}`,
      }),
      7,
    ),
    all = Array.from({ length: n }, () => ({
      life: 1,
      age: 9,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      r: 0.2,
      grow: 1,
      turn: 0,
      spin: 0,
      seed: 0,
      heat: 0,
      lift: 0,
      drag: 3,
      c: null,
      a: 1,
      wool: 0.5,
      d: 0,
    })),
    order = new Int16Array(n);
  let next = 0,
    live = 0;
  return {
    pool,
    mesh: pool.mesh,
    uniforms,
    // One puff; what comes back can be changed.
    add(x, y, z, vx, vy, vz, r, life, tone = 'dust', heat = 0) {
      const s = all[next++ % n],
        k = TONES[tone] ?? TONES.dust;
      s.age = 0;
      s.life = life;
      s.x = x;
      s.y = y;
      s.z = z;
      s.vx = vx;
      s.vy = vy;
      s.vz = vz;
      s.r = r;
      s.grow = 0.9;
      s.turn = random() * 6;
      s.spin = rnd(0.8);
      s.seed = random();
      s.heat = heat;
      s.lift = 0.35;
      s.drag = 3.2;
      s.c = paint(k[0]);
      s.a = k[1];
      s.wool = k[2];
      return s;
    },
    tick(dt, eye) {
      live = 0;
      for (let i = 0; i < n; i++) {
        const s = all[i];
        s.age += dt;
        if (s.age >= s.life) continue;
        const k = exp(-dt * s.drag);
        s.vx *= k;
        s.vy = s.vy * k + s.lift * dt;
        s.vz *= k;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        const f = fx.ground(s.x, s.z) + s.r * 0.3;
        if (s.y < f) {
          s.y = f;
          s.vy = max(0, s.vy);
        }
        s.turn += s.spin * dt * (fx.reduce ? 0.3 : 1);
        s.d = (s.x - eye.x) ** 2 + (s.y - eye.y) ** 2 + (s.z - eye.z) ** 2;
        let j = live++;
        while (j > 0 && all[order[j - 1]].d < s.d) {
          order[j] = order[j - 1];
          j--;
        }
        order[j] = i;
      }
      const A = pool.a;
      for (let j = 0; j < live; j++) {
        const s = all[order[j]],
          t = s.age / s.life,
          sheets = s.wool > 0.5 && !fx.reduce ? 3 : 1,
          r = s.r * (0.45 + 0.55 * smooth(0, 0.16, t) + s.grow * t);
        for (let l = 0; l < sheets; l++) {
          const i = pool.next();
          if (i < 0) return;
          put4(A.at, i, s.x, s.y, s.z, r);
          put4(A.how, i, s.seed, t, s.wool, s.heat * max(0, 1 - t * 2.6));
          put4(A.hue, i, s.c.r, s.c.g, s.c.b, s.a);
          put4(A.more, i, fx.ground(s.x, s.z), s.turn, 1 - smooth(0.6, 1, t), sheets > 1 ? (l - 1.01) * 0.24 : 0);
        }
      }
    },
  };
}
