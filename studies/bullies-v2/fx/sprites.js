// Flat things that face the eye: cut-out stars with a dark rim and bands of color, and small soft glows.
import * as T from 'three';
import { OUT, OVER, NOISE, Pool, put4 } from './pool.js';
export function makeSprites(n = 90) {
  const pool = new Pool(
      new T.PlaneGeometry(2, 2),
      n,
      { at: 4, how: 4, hue: 4, two: 4 },
      new T.ShaderMaterial({
        ...OVER,
        vertexShader: `attribute vec4 at,how,hue,two;varying vec2 u;varying vec4 h,c,d;void main(){h=how;c=hue;d=two;u=position.xy;vec4 p=viewMatrix*vec4(at.xyz,1.);float k=max(.3,1.-d.w/max(.2,length(p.xyz)));p.xyz*=k;p.xy+=position.xy*at.w*k;gl_Position=c.a>.002&&p.z<0.?projectionMatrix*p:vec4(2.,2.,2.,1.);}`,
        // how: points (0 = glow), turn, inner radius, hole that eats it from the middle. two: rim color, how far drawn towards the eye.
        fragmentShader: `varying vec2 u;varying vec4 h,c,d;${NOISE}${OUT}void main(){float r=length(u);
      if(h.x<.5){float g=max(0.,1.-r);g=g*g*(.35+.65*g);gl_FragColor=show(c.rgb,h.w,1.)*g*c.a;return;}
      float n=h.x,a=(atan(u.y,u.x)+h.y)/6.2831853*n,i=floor(a),f=abs(fract(a)-.5)*2.,id=mod(i,n);
      // Straight sided points of uneven length.
      float far=.72+.26*h1(id*3.7+floor(h.y*7.)),near=h.z,an=3.14159/n;
      vec2 P=r*vec2(cos(f*an),sin(f*an)),A=vec2(far,0.),B=near*vec2(cos(an),sin(an)),e=B-A;
      float s=(e.x*(P.y-A.y)-e.y*(P.x-A.x))/length(e),px=fwidth(u.x)*1.1;
      float body=clamp(.5+s/px,0.,1.)*1.;// The hole has the shape of the star: mid_ is how deep the middle lies.
      float mid_=e.y*far/length(e),left=(1.-h.w)*mid_-s;if(h.w>.01)body*=clamp(.5+left/px,0.,1.);float rim=min(s,h.w>.01?left:9.);
      vec3 q=mix(vec3(.030,.012,.012),d.rgb,clamp(.5+(rim-.035)/px,0.,1.));q=mix(q,c.rgb*vec3(1.,.72+.40*smoothstep(.95,.2,r),1.),clamp(.5+(rim-.085)/px,0.,1.));q=mix(q,vec3(1.,.97,.86),clamp(.5+(s-.20)/px,0.,1.)*step(h.w,.02));
      gl_FragColor=show(q,1.,body*c.a);}`,
      }),
      10,
    ),
    A = pool.a;
  return {
    pool,
    mesh: pool.mesh,
    star(x, y, z, size, points, turn, inner, hole, color, rim, alpha = 1, near = 0.1) {
      const i = pool.next();
      if (i < 0) return;
      put4(A.at, i, x, y, z, size);
      put4(A.how, i, points, turn, inner, hole);
      put4(A.hue, i, color.r, color.g, color.b, alpha);
      put4(A.two, i, rim.r, rim.g, rim.b, near);
    },
    glow(x, y, z, size, color, alpha, cover = 0, near = 0.1) {
      const i = pool.next();
      if (i < 0) return;
      put4(A.at, i, x, y, z, size);
      put4(A.how, i, 0, 0, 0, cover);
      put4(A.hue, i, color.r, color.g, color.b, alpha);
      put4(A.two, i, 0, 0, 0, near);
    },
  };
}
