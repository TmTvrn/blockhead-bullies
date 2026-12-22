// The distance: sky dome, sun, clouds, horizon hills and the hazy valley floor.
// Nothing here is lit or textured, so it stays behind the toys. The floor keeps
// to L 40 to 50 straight down and only lifts into mist far away.
import * as T from 'three';
import {valley,keep} from '../../core/valley.js';
import {Bin} from './finish.js';

const {PI,sin,cos,max}=Math;
const lin=hex=>new T.Color(hex);
const hash=n=>{const v=sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};

const noise=`
float hash(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.3);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
`;
const common=`uniform vec3 uTop,uLow,uMist,uPit,uDeep,uNear,uFar,uCloud,uSun;uniform float uTime,uWarm;
float haze(float d){return 1.-exp(-pow(max(0.,d-95.)/150.,1.6));}
// Teal and gold are opposites and meet in grey. Bend the way there through leaf green.
vec3 air(vec3 c,float h){return mix(c,uMist,h)*(1.+uWarm*h*(1.-h)*vec3(.12,.5,-.35));}`;

export function makeSky(scene,{floorY=-46}={}){
  const root=new T.Group();root.name='sky';
  const pairs={
    uTop:['skyTop'],uLow:['skyLow'],uMist:['mist'],uPit:['pit'],uDeep:['pitDeep']
  };
  const from={},to={},uniforms={uTime:{value:0},uWarm:{value:0},uSun:{value:new T.Vector3(-.42,.36,-.83).normalize()}};
  for(const [u,[k]] of Object.entries(pairs)){
    from[u]=lin(valley[k]);to[u]=lin(keep[k]);uniforms[u]={value:from[u].clone()};
  }
  // Late haze picks up the low gold of the sky, or it would go grey.
  to.uMist.setHex(0xdccfa6);
  const extra={uNear:[valley.hillNear,0x8a9c86],uFar:[valley.hillFar,0xb9bf9f],uCloud:[valley.cloud,0xfdecd0]};
  for(const [u,[a,b]] of Object.entries(extra)){from[u]=lin(a);to[u]=lin(b);uniforms[u]={value:lin(a)};}

  const make=(vertexShader,fragmentShader,o={})=>new T.ShaderMaterial({
    uniforms,vertexShader:common+vertexShader,
    fragmentShader:common+noise+fragmentShader.replace('END','gl_FragColor=linearToOutputTexel(vec4(c,1.));'),...o
  });

  // Dome. It hugs the far plane whatever its size, so it never clips.
  const dome=new T.Mesh(new T.SphereGeometry(1,40,20),make(`
    varying vec3 vDir;
    void main(){vDir=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p.xyww;}`,`
    varying vec3 vDir;
    void main(){
      vec3 d=normalize(vDir);float h=d.y;
      vec3 c=mix(uLow,uTop,smoothstep(.02,.62,h));
      c=mix(uMist,c,smoothstep(-.06,.16,h));
      float a=dot(d,uSun);
      c=mix(c,vec3(1.,.96,.82),(.4+.25*uWarm)*smoothstep(.88,1.,a));
      c=mix(c,vec3(1.,.985,.92),smoothstep(.9962,.9972,a));
      END
    }`,{side:T.BackSide,depthWrite:false,depthTest:true}));
  dome.frustumCulled=false;dome.renderOrder=-10;

  // Valley floor: giant faint checker fields, hedgerows and a pale river.
  const floor=new T.Mesh(new T.CircleGeometry(620,48).rotateX(-PI/2),make(`
    varying vec3 vW;
    void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,`
    varying vec3 vW;
    float box(vec2 p){vec2 w=max(fwidth(p),1e-4);
      vec2 i=2.*(abs(fract((p-.5*w)*.5)-.5)-abs(fract((p+.5*w)*.5)-.5))/w;return .5-.5*i.x*i.y;}
    void main(){
      vec2 p=vW.xz,q=p+7.*vec2(sin(p.y*.021),cos(p.x*.018));
      float big=soft(p*.012),small=soft(p*.05+9.);
      vec3 c=mix(uDeep,uPit,.1+.3*box(q/17.)+.42*big);
      c=mix(c,c*vec3(1.06,1.1,.98),smoothstep(.5,.8,small)*.7);
      // The river wanders north beside the course.
      float x=p.x-26.*sin(p.y*.017)-13.*sin(p.y*.041+1.)-14.,w=8.+3.*sin(p.y*.03),e=fwidth(x)+.4;
      float river=1.-smoothstep(w-e,w+e,abs(x)),bank=1.-smoothstep(w+2.-e,w+3.+e,abs(x));
      c=mix(c,uDeep*.94,bank*.55);
      float glint=smoothstep(.62,.7,soft(vec2(p.x*.09,p.y*.35+uTime*.25)));
      c=mix(c,mix(uPit,uMist,.2+.1*glint),river);
      float d=distance(vW,cameraPosition);
      c=air(c,haze(d));
      END
    }`));
  floor.frustumCulled=false;floor.renderOrder=-8;

  // Round treetops far below. The grid wraps around the camera in the shader.
  const COUNT=420,SPAN=440;
  const top=new Bin();
  top.lathe(0,0,0,[[0,1],[.5,.86],[.9,.42],[1,-.3]],10,0xffffff);
  const gt=new T.InstancedBufferGeometry(),src=top.geometry();
  gt.index=src.index;gt.setAttribute('position',src.attributes.position);gt.setAttribute('normal',src.attributes.normal);
  const seat=new Float32Array(COUNT*4);
  for(let i=0;i<COUNT;i++){
    // Copses of a few trees each, not an even sprinkle.
    const g=Math.floor(i/6),gx=hash(g*3.1)*SPAN,gz=hash(g*5.7+2)*SPAN,a=hash(i+.5)*2*PI,r=4+11*hash(i*2.3);
    seat.set([gx+cos(a)*r,gz+sin(a)*r,2.4+3.4*hash(i*7.7),hash(i*1.9)],i*4);
  }
  gt.setAttribute('seat',new T.InstancedBufferAttribute(seat,4));gt.instanceCount=COUNT;
  const woods=new T.Mesh(gt,make(`
    attribute vec4 seat;varying vec3 vN;varying vec3 vW;varying float vS;
    void main(){
      vec2 o=mod(seat.xy-cameraPosition.xz,${SPAN}.)-${SPAN/2}.;
      float r=seat.z*(1.-smoothstep(${SPAN/2-40}.,${SPAN/2-2}.,max(abs(o.x),abs(o.y))));
      vec2 at=o+cameraPosition.xz;
      float x=at.x-26.*sin(at.y*.017)-13.*sin(at.y*.041+1.)-14.;
      r*=smoothstep(11.,16.,abs(x));
      vec4 w=vec4(position*r+vec3(at.x,modelMatrix[3].y+r*.35,at.y),1.);
      vW=w.xyz;vN=normal;vS=seat.w;gl_Position=projectionMatrix*viewMatrix*w;
    }`,`
    varying vec3 vN;varying vec3 vW;varying float vS;
    void main(){
      float l=.5+.5*dot(normalize(vN),normalize(vec3(-.38,.8,.4)));
      vec3 c=mix(uDeep*.88,mix(uPit*1.08,uNear,.12+.2*vS),l*l);
      c=air(c,haze(distance(vW,cameraPosition)));
      END
    }`));
  woods.frustumCulled=false;woods.renderOrder=-7;
  floor.position.y=floorY;woods.position.y=floorY;

  // Domed hills in three layers, each paler than the one in front of it.
  const hills=new Bin();
  for(let layer=0;layer<3;layer++){
    const n=[15,13,11][layer],R=[285,360,440][layer];
    for(let i=0;i<n;i++){
      const a=(i+.55*hash(i*3.3+layer*17))/n*2*PI,w=[52,74,108][layer]*(.75+.6*hash(i*9.1+layer)),h=w*(.62+.42*hash(i*4.7+layer*3));
      hills.lathe(cos(a)*R,0,sin(a)*R,[[0,h],[w*.26,h*.965],[w*.5,h*.86],[w*.72,h*.68],[w*.89,h*.42],[w,0],[w*1.03,-12]],22,0xffffff,[layer,h,0,0]);
    }
  }
  const range=new T.Mesh(hills.geometry(),make(`
    attribute vec4 aux;varying vec3 vN;varying vec2 vH;varying float vL;varying vec3 vW;
    void main(){vN=normal;vL=aux.x;vW=(modelMatrix*vec4(position,1.)).xyz;vH=vec2(position.y,aux.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`
    varying vec3 vN;varying vec2 vH;varying float vL;varying vec3 vW;
    void main(){
      float l=.5+.5*dot(normalize(vN),normalize(vec3(-.5,.75,.42)));
      vec3 c=mix(uNear,uFar,min(1.,vL*.55));
      c*=mix(.86,1.1,l);
      // Broad turned bands, like growth rings on a wooden bead.
      c*=1.-.035*step(.5,fract(vH.x/13.));
      // Feet dissolve into the same haze as the floor, so no waterline shows.
      vec3 foot=air(mix(uDeep,uPit,.45),haze(distance(vW,cameraPosition)));
      c=mix(mix(foot,uMist,smoothstep(0.,30.,vH.x)),c,smoothstep(2.,vH.y*.8+22.,vH.x)*(.96-.2*vL)+.02);
      END
    }`));
  range.frustumCulled=false;range.renderOrder=-9;range.position.y=floorY;

  // Puffy clouds: a few turned balls on a flat base. One mesh, slow drift.
  const puff=new Bin();
  [[0,0,0,9,6.4],[8.6,-.9,1,6.6,4.7],[-8.4,-.7,-1,7,4.9],[14.5,-1.6,0,4.2,2.9],[-14.4,-1.7,.6,4.4,3],[3.6,2.1,-1.4,6,4.6]]
    .forEach(([x,y,z,r,h])=>puff.ball(x,y,z,r,h,r*.72,0xffffff,{seg:14,rings:8}));
  const gc=new T.InstancedBufferGeometry(),pc=puff.geometry(),CLOUDS=13;
  gc.index=pc.index;gc.setAttribute('position',pc.attributes.position);gc.setAttribute('normal',pc.attributes.normal);
  const berth=new Float32Array(CLOUDS*4);
  for(let i=0;i<CLOUDS;i++)berth.set([(i+.6*hash(i*3.9))/CLOUDS*2*PI,34+74*hash(i*5.3+1),190+70*hash(i*8.1),.75+.85*hash(i*2.7)],i*4);
  gc.setAttribute('berth',new T.InstancedBufferAttribute(berth,4));gc.instanceCount=CLOUDS;
  const clouds=new T.Mesh(gc,make(`
    attribute vec4 berth;varying vec3 vN;varying float vY;
    void main(){
      float a=berth.x+uTime*.0035;vec3 o=vec3(cos(a),0.,sin(a));
      vec3 side=vec3(-o.z,0.,o.x),p=position;p.y=max(p.y,-3.2+.12*p.y);
      vec3 w=cameraPosition*vec3(1.,.55,1.)+o*berth.z+vec3(0.,berth.y,0.)+(side*p.x+vec3(0.,p.y,0.)+o*p.z)*berth.w;
      vN=side*normal.x+vec3(0.,normal.y,0.)+o*normal.z;vY=p.y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`,`
    varying vec3 vN;varying float vY;
    void main(){
      float l=.5+.5*dot(normalize(vN),normalize(vec3(-.45,.85,.25)));
      vec3 c=mix(mix(uTop,uLow,.35)*.93,uCloud,smoothstep(.18,.78,l));
      c=mix(c,mix(uTop,uLow,.5),.3*(1.-smoothstep(-3.,1.,vY)));
      END
    }`));
  clouds.frustumCulled=false;clouds.renderOrder=-6;

  root.add(dome,range,floor,woods,clouds);
  scene.add(root);
  scene.background=null;
  const fog=scene.fog=new T.Fog(valley.mist,58,520);
  const fogA=lin(valley.mist),fogB=to.uMist;
  return {
    root,
    update(t,camera,warmth=0){
      uniforms.uTime.value=t;uniforms.uWarm.value=warmth;
      for(const k in from)uniforms[k].value.lerpColors(from[k],to[k],warmth);
      fog.color.lerpColors(fogA,fogB,warmth);
      const p=camera.position;
      floor.position.x=p.x;floor.position.z=p.z;
      range.position.x=p.x;range.position.z=p.z;
      // Climbing lowers the hills a little, never enough to lose the horizon.
      range.position.y=floorY+max(0,p.y)*.55;
    },
    dispose(){root.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});root.removeFromParent();}
  };
}
