// Brush strokes in space: an arc round a middle, or a bent line. Each has its own way in 3D and is drawn as broad as a pen would draw it
// from wherever you look, so it never vanishes from the side. A light heart, a dark edge that is heavier on one side, pointed ends, dry gaps.
import * as T from 'three';
import { NOISE, OUT, OVER, Pool, put4 } from './pool.js';
const LONG = 44;
export function makeStrokes(n = 160) {
  const g = new T.BufferGeometry(),
    at = [],
    idx = [];
  for (let i = 0; i <= LONG; i++) {
    at.push(i / LONG, -1, 0, i / LONG, 1, 0);
    if (i < LONG) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3));
  g.setIndex(idx);
  const pool = new Pool(
    g,
    n,
    { mid: 4, uu: 4, vv: 4, run: 4, hue: 4, more: 4 },
    new T.ShaderMaterial({
      ...OVER,
      side: T.DoubleSide,
      uniforms: { uPx: { value: 0.0006 }, uTime: { value: 0 } },
      vertexShader: `attribute vec4 mid,uu,vv,run,hue,more;uniform float uPx,uTime;varying vec4 k,m;varying vec3 c,f;varying float side;${NOISE}
      vec3 way(float t){
        if(mid.w<.5){float a=run.x+run.y*t,r=1.+more.y*(t-.5);return mid.xyz+(uu.xyz*cos(a)+vv.xyz*sin(a))*r+more.x*normalize(cross(uu.xyz,vv.xyz));}
        vec3 p=mid.xyz+uu.xyz*t+vv.xyz*t*t;
        // Smoke climbs in a curl that opens as it goes.
        if(mid.w>1.5){float w=t*t*more.x,a=t*9.-uTime*3.4+vv.w*40.;p+=vec3(sin(a)+.5*sin(a*.43+2.),0.,cos(a*.8)+.5*cos(a*.37))*w;}
        return p;}
      void main(){float t=position.x,len=mid.w<.5?abs(run.y)*length(uu.xyz):length(uu.xyz+vv.xyz),W=min(uu.w,.075*len);vec4 p=viewMatrix*vec4(way(t),1.);vec3 a=(viewMatrix*vec4(way(t+.006),1.)).xyz,b=(viewMatrix*vec4(way(t-.006),1.)).xyz;
        vec2 d=a.xy/-a.z-b.xy/-b.z;float l=length(d);d=l>1e-7?d/l:vec2(1.,0.);
        // Fat near its head, thin and long behind; now and then the pen lifts.
        float tip=smoothstep(0.,more.z,t)*smoothstep(1.,more.z+.16,t);tip=pow(tip,.85);if(hue.w>.01&&abs(run.y)>.7&&W<.03*len)tip*=smoothstep(.10,.38,n1(t*3.2+vv.w*177.));if(mid.w>1.5)tip=(.25+.75*t)*(.35+.65*abs(sin(t*7.-uTime*1.9+vv.w*9.)));
        float lost=max(p.z<0.?-p.z*uPx:1e-3,1e-6),w=W*tip,fat=max(w,lost*.7);
        side=position.y;k=vec4(t,position.y*(fat+lost),fat,lost);c=hue.rgb;f=vec3(run.z*min(1.,w/(lost*.7)+.12),run.w,hue.w);m=vec4(vv.w,W,abs(run.y),mid.w);
        p.xy+=vec2(-d.y,d.x)*position.y*(fat+lost);gl_Position=f.x>.002&&p.z<0.?projectionMatrix*p:vec4(2.,2.,2.,1.);}`,
      fragmentShader: `varying vec4 k,m;varying vec3 c,f;varying float side;${NOISE}${OUT}
      void main(){float t=k.x,y=k.y,fat=k.z,px=k.w,s=m.x*57.;
        if(m.w>1.5){float d=abs(y)/fat,a=smoothstep(1.,.1,d)*f.x*smoothstep(0.,.06,t)*pow(1.-t,1.3)*(.6+.4*n2(vec2(t*9.-s,y/m.y)));gl_FragColor=show(c,1.,a);return;}
        // A wavering edge: the hand is quick, not perfect.
        float hand=(n1(t*11.+s)-.5)*.17*fat,edge=fat-abs(y+hand*.5)+.2*hand;float body=clamp(edge/px+.5,0.,1.);
        // The dark edge is heavy on the lee side.
        float ink=f.y*(y>0.?.40:.20)*m.y,heart=clamp((fat-abs(y+hand*.5)-ink)/px+.5,0.,1.);
        // Bristles run dry towards the tail, and the pen lifts now and then.
        float hair=n2(vec2(t*4.+s,y/m.y*3.2+s))*.62+n2(vec2(t*13.+s*2.,y/m.y*6.+s))*.38,dry=f.z*(1.15-t);float worn=smoothstep(dry-.12,dry+.06,hair+.10);
        
        vec3 q=mix(vec3(.020,.010,.012),c*(.86+.20*smoothstep(.2,.9,t)),mix(1.,heart,step(.001,f.y)));
        float a=body*worn*f.x;if(a<.004)discard;gl_FragColor=show(q,1.,a);}`,
    }),
    8,
  );
  const A = pool.a;
  return {
    pool,
    mesh: pool.mesh,
    px: pool.mesh.material.uniforms.uPx,
    time: pool.mesh.material.uniforms.uTime,
    // Arc: middle c, directions u and v (length = radius), from angle a over `sweep`, head at the end.
    arc(c, u, v, a, sweep, width, color, alpha, ink, dry, seed, off = 0, open = 0, belly = 0.6) {
      const i = pool.next();
      if (i < 0) return;
      put4(A.mid, i, c.x, c.y, c.z, 0);
      put4(A.uu, i, u.x, u.y, u.z, width);
      put4(A.vv, i, v.x, v.y, v.z, seed);
      put4(A.run, i, a, sweep, alpha, ink);
      put4(A.hue, i, color.r, color.g, color.b, dry);
      put4(A.more, i, off, open, belly, 0);
    },
    // Line: from p, by d, bent by b.
    line(x, y, z, dx, dy, dz, bx, by, bz, width, color, alpha, ink, dry, seed, belly = 0.6) {
      const i = pool.next();
      if (i < 0) return;
      put4(A.mid, i, x, y, z, 1);
      put4(A.uu, i, dx, dy, dz, width);
      put4(A.vv, i, bx, by, bz, seed);
      put4(A.run, i, 0, 1, alpha, ink);
      put4(A.hue, i, color.r, color.g, color.b, dry);
      put4(A.more, i, 0, 0, belly, 0);
    },
    curl(x, y, z, dx, dy, dz, bx, by, bz, width, open, color, alpha, seed) {
      const i = pool.next();
      if (i < 0) return;
      put4(A.mid, i, x, y, z, 2);
      put4(A.uu, i, dx, dy, dz, width);
      put4(A.vv, i, bx, by, bz, seed);
      put4(A.run, i, 0, 1, alpha, 0);
      put4(A.hue, i, color.r, color.g, color.b, 0);
      put4(A.more, i, open, 0, 0.6, 0);
    },
  };
}
