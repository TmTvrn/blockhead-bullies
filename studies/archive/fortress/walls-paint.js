// What the walls are made of: worn blue-violet steel, red braces, brass, glowing bulbs and their halos.
import * as T from 'three';
import { pbr } from '../common/pbr.js';

const f = (x) => Number(x).toFixed(3);

// `lamps`: [from, to, reach, power], rows of bulbs that light the steel around them.
export function steel(lamps, mist) {
  return pbr({
    color: '#3f3f50', color2: '#54515f', drift: 0.22, grain: 10, height: 0.007, scale: 1.1,
    roughness: 0.52, vary: 0.2, metalness: 0.3, scratches: 0.4,
    chip: 0.3, under: '#94786f', underMetal: 0.5,
    grime: 0.55, grimeColor: '#1d1720', dust: 0.12, dustColor: '#a58a90',
    vertexColors: true, mist, key: 'fortress-walls',
    head: `
      const vec4 LA[${lamps.length}]=vec4[](${lamps.map(([a, , r]) => `vec4(${f(a.x)},${f(a.y)},${f(a.z)},${f(r)})`)});
      const vec4 LB[${lamps.length}]=vec4[](${lamps.map(([, b, , p]) => `vec4(${f(b.x)},${f(b.y)},${f(b.z)},${f(p)})`)});`,
    paint: `
      diffuseColor.rgb=vec3(1.);
      float isRed=step(.25,vColor.r)*step(vColor.r,.75),isBrass=step(.75,vColor.r)*step(vColor.r,1.5),isFire=step(1.5,vColor.r);
      col=mix(col,vec3(.25,.026,.018)*(.7+.6*mid),isRed);
      col=mix(col,vec3(.60,.33,.09)*(.75+.5*mid),isBrass);metal=mix(metal,.85,isBrass);rough=mix(rough,.36,isBrass);
      // Cloudy wear, rusty flecks, and streaks that run down.
      float wear=fbm(p*vec3(1.7,.7,1.7)+20.);col*=.72+.56*wear;rough+=(.5-wear)*.3;
      float run=n3(vec3(p.x*5.,p.y*.35,p.z*5.));col*=1.-.22*smoothstep(.55,.85,run)*(1.-abs(n.y));
      float fl=smoothstep(.845,.9,n3(p*11.+3.))*smoothstep(.36,.6,big)*near*(1.-.8*abs(n.y));
      col=mix(col,vec3(.40,.20,.13),fl*.75);up-=fl*.005;
      col*=vColor.g;
      // Decks: plates with holes one can look into.
      if(n.y>.8){
        vec2 a=p.xz/1.5,c=fract(a)-.5,j=abs(fract(p.xz/6.)-.5);
        vec3 e=normalize(p-cameraPosition);float d=length(c),aa=fwidth(d)+1e-4,in_=1.-smoothstep(.17-aa,.17+aa,d);
        vec2 low=c-e.xz/min(e.y,-.12)*.22;float side=smoothstep(.17,.18,length(low));
        col=mix(col,mix(vec3(.012,.008,.012),col*.35,side),in_);
        edge_=max(edge_,.8*smoothstep(.04,0.,abs(d-.19)));
        float seam=smoothstep(.485,.492,max(j.x,j.y));col*=1.-.85*seam;rough+=.3*seam;metal*=1.-in_;
      }
      off=max(off,smoothstep(.72,1.02,edge_*.62+fbm(p*4.)*.62)*.85)*(1.-isBrass);
      float deep=clamp(vColor.b,0.,1.);col*=1.-deep*.93;rough=mix(rough,.8,deep);off*=1.-deep;metal*=1.-deep;
      {vec3 sum=vec3(0.);
      for(int i=0;i<${lamps.length};i++){vec3 a=LA[i].xyz,b=LB[i].xyz-a,v=p-a;float t=clamp(dot(v,b)/max(dot(b,b),1e-3),0.,1.);
        v=a+b*t-p;float l=length(v),k=l/LA[i].w;sum+=vec3(1.,.27,.03)*LB[i].w*exp(-k*k*1.6)*(.35+.65*max(0.,dot(n,v/max(l,.01))));}
      glowing+=mix(col,vec3(.5,.42,.38),off*.8)*sum*(1.-deep*.6);}
      glowing+=isFire*vColor.g*mix(vec3(.50,.12,.006),vec3(.22,.035,.004),smoothstep(7.,10.,p.y)*step(p.z,-52.));`,
  });
}
export const brass = (mist) =>
  pbr({
    color: '#cf8c34', color2: '#e8b45c', drift: 0.8, grain: 12, height: 0.012, scale: 2,
    roughness: 0.33, vary: 0.2, metalness: 0.75, scratches: 0.4, grime: 0.45, grimeColor: '#2b160c', dust: 0, mist, key: 'fortress-bolts',
  });
// A lens in its socket. The position tells how far from the middle one is.
export function bulbs(clock, mist) {
  const m = new T.MeshBasicMaterial();
  m.onBeforeCompile = (s) => {
    s.uniforms.clock = clock;
    s.vertexShader = `varying float vR;varying vec3 vNn;varying float vLit;uniform float clock;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vR=length(position.xy);vNn=mat3(instanceMatrix)*normal;float id=instanceMatrix[3].x*3.1+instanceMatrix[3].y*5.3;
      vLit=1.+.05*sin(clock*2.3+id)+.04*sin(clock*7.1+id*2.);`,
    );
    s.fragmentShader = `varying float vR;varying vec3 vNn;varying float vLit;\n${s.fragmentShader}`.replace(
      '#include <opaque_fragment>',
      `float r=vR;vec3 n=normalize(vNn);
      vec3 c=mix(vec3(1.25,.92,.34),vec3(1.1,.55,.07),smoothstep(.0,.62,r));
      c=mix(c,vec3(.72,.22,.015),smoothstep(.55,.92,r));
      c=mix(c,vec3(.22,.06,.012),smoothstep(.93,1.,r));
      vec3 ring=vec3(.50,.23,.07)*(.45+.75*max(0.,dot(n,normalize(vec3(-.4,.8,.45)))))+vec3(.30,.09,.01)*smoothstep(1.3,1.03,r);
      c=mix(c*vLit,ring,step(1.03,r));outgoingLight=c;
      #include <opaque_fragment>`,
    );
    mist(s);
  };
  m.customProgramCacheKey = () => 'fortress-bulbs';
  return m;
}
export function halos(clock) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { clock },
    vertexShader: `attribute vec4 at;attribute vec4 how;varying vec2 u;varying vec3 c;uniform float clock;
      void main(){u=uv*2.-1.;float id=at.x*3.1+at.y*5.3;c=how.rgb*(1.+.05*sin(clock*2.3+id)+.04*sin(clock*7.1+id*2.));
      vec4 q=modelViewMatrix*vec4(at.xyz,1.);q.xyz*=1.-.5/max(1.,length(q.xyz));q.xy+=position.xy*vec2(at.w,how.w);gl_Position=projectionMatrix*q;}`,
    fragmentShader: `varying vec2 u;varying vec3 c;void main(){float d=length(u),g=max(0.,1.-d);gl_FragColor=vec4(c*(g*g*g*1.1+g*g*.18),1.);
      #include <colorspace_fragment>
      }`,
  });
}
