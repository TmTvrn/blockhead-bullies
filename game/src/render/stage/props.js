import * as T from 'three';
import {valley,ivory,ink,mint,mintDeep,red,blue,gold} from '../../core/valley.js';
import {clamp01,ease,mix} from '../../core/math.js';
import {bake,put,group,matte,turned,gloss,cloth,wind,roundRect,pictures,ivoryShade} from './propKit.js';

const {PI,sin,cos,exp,min,max,round,abs}=Math,half=PI/2;
// Ages arrive as Infinity until something has happened.
const ring=(age,rate,speed)=>age<9?exp(-rate*age)*sin(speed*age):0;
const idle=Object.freeze({});

// ---------------------------------------------------------------- the valley's

const mintBall=()=>bake('ball',({ball})=>ball(mint,0,0,0,.25));

// Three beads and a waist: the same lathe pattern on every ivory post.
function turnedPost(kit,x,z,bottom,top,r=.1){
  const h=top-bottom,y=v=>bottom+v;
  kit.turn([
    [0,y(0)],[r*2.3,y(0)],[r*2.45,y(.05)],[r*2.3,y(.11),ivoryShade],[r*1.55,y(.15)],
    [r*1.75,y(.21)],[r*1.55,y(.27),ivoryShade],[r*1.02,y(.31)],
    [r*1.18,y(h*.55)],[r*.92,y(h-.24),mint],[r*.95,y(h-.13),ivoryShade],
    [r*1.5,y(h-.12)],[r*1.9,y(h-.05)],[r*1.5,y(h)],[0,y(h)]
  ],x,0,z);
}

const eyeRing=()=>bake('ring',({hoop})=>{
  hoop(ink,0,0,-.012,.33,.03,0,0,0,40,6);
  hoop(ivory,0,0,.01,.33,.021,0,0,0,40,6);
});
const flash=new T.MeshBasicMaterial({vertexColors:true});
const spot=new T.Vector3(),grow=new T.Vector3();
// Turn a mesh to the lens just before it is drawn.
function faceLens(mesh){
  mesh.castShadow=mesh.receiveShadow=false;
  mesh.onBeforeRender=(_r,_s,camera)=>{
    spot.setFromMatrixPosition(mesh.matrixWorld);
    mesh.matrixWorld.compose(spot,camera.quaternion,mesh.getWorldScale(grow));
  };
  return mesh;
}

export function makeGrip(style='post',{length=style==='hang'?9:1.05}={}){
  const root=group(),sway=group(root,0,style==='hang'?length:0,0);
  const arm=group(sway,0,style==='hang'?-length:0,0);
  const ball=put(arm,mintBall(),gloss);
  put(arm,bake(`grip/${style}/${length}`,kit=>{
    const {turn,ball:orb,tube,hoop}=kit;
    if(style==='post'){
      turnedPost(kit,0,0,-length,-.2,.095);
    }else{
      turn([[.1,.31],[.17,.29],[.21,.21],[.235,.12],[.2,.1,ivoryShade],[0,.14]]);
      if(style==='hang'){
        tube(valley.rope,[[0,.28,0],[0,length*.5,0],[0,length,0]],.035,4,6);
        orb(valley.rope,0,.36,0,.075,.8,12);
      }else{
        tube(valley.rope,[[0,.28,0],[.03,.42,0],[0,.6,0]],.018,8,5);
        turn([[.0,.54],[.08,.55],[.05,.61],[.13,.66,ivory],[.36,.83],[.48,1.04],[.5,1.2,mint],[.48,1.36,ivory],[.36,1.55],[.18,1.66],[0,1.69]]);
        hoop(mintDeep,0,.6,0,.05,.018,half);
      }
    }
  }));
  const eye=faceLens(put(root,eyeRing(),flash));
  let near=0,held=0;
  return {root,update(state=idle,t=0,dt=1/60){
    const k=1-exp(-14*dt);
    near+=((state.near||0)-near)*k;
    held+=((state.held?1:0)-held)*(1-exp(-22*dt));
    const breathe=.035*sin(t*3.1+root.position.x),want=near*.08*(1+sin(t*9));
    ball.scale.set(1+breathe+want+.12*held,1+breathe+want-.16*held,1+breathe+want+.12*held);
    eye.visible=near>.03;
    // Wide and loose at the edge of reach, snug once a mitten can take it.
    eye.scale.setScalar(max(.01,mix(2.5,1.12,ease(near))*(1-.12*held)*min(1,near*4)));
    if(style==='float')arm.position.y=.07*sin(t*1.7+root.position.x*.7)-.12*held;
    if(style==='hang')sway.rotation.z=.018*sin(t*1.3+root.position.x)*(1-held);
    eye.position.copy(arm.position);
    if(style==='hang')eye.position.y=0;
  }};
}

// A swallow-tailed pennant that starts at x=0. `sway` grows towards the loose end.
function pennant(key,w,h,bands,tail=.3,cols=12){
  return bake(key,({add})=>{
    const step=h/bands.length;
    bands.forEach((color,row)=>{
      const g=new T.PlaneGeometry(1,1,cols,3),p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const u=p.getX(i)+.5,v=(p.getY(i)+.5+row)/bands.length;
        const cut=tail*(1-abs(2*v-1));
        p.setXY(i,u*(w-cut),(v-.5)*h*(1-.12*u));
      }
      add(g,color);
    });
    return step;
  });
}
function flag(parent,geo,x,y,z,width){
  if(!geo.attributes.sway){
    geo.computeBoundingBox();
    const p=geo.attributes.position,s=new Float32Array(p.count),w=width||geo.boundingBox.max.x;
    for(let i=0;i<p.count;i++)s[i]=p.getX(i)/w;
    geo.setAttribute('sway',new T.BufferAttribute(s,1));
  }
  const m=put(parent,geo,cloth,x,y,z);
  m.receiveShadow=false;
  return m;
}

const BAND=28,SIDES=7,SPAN=1.6,GRIP_Y=1.25;
// The band is one loop of yarn, rebuilt from its pull point. It holds its own
// spring so the snap after release needs nothing from the sim.
function makeBand(){
  const rows=BAND+1,geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(rows*SIDES*3),3).setUsage(T.DynamicDrawUsage);
  const nor=new T.BufferAttribute(new Float32Array(rows*SIDES*3),3).setUsage(T.DynamicDrawUsage);
  const col=new T.BufferAttribute(new Float32Array(rows*SIDES*3),3);
  const a=new T.Color(mint),b=new T.Color(0x7ff0d8),d=new T.Color(mintDeep),index=[];
  for(let i=0;i<rows;i++)for(let j=0;j<SIDES;j++){
    const c=(i+j)%SIDES<2?b:(i+j)%SIDES>5?d:a;
    col.setXYZ(i*SIDES+j,c.r,c.g,c.b);
    if(i<BAND){
      const p=i*SIDES+j,q=i*SIDES+(j+1)%SIDES;
      index.push(p,q,p+SIDES,q,q+SIDES,p+SIDES);
    }
  }
  geo.setAttribute('position',pos);geo.setAttribute('normal',nor);geo.setAttribute('color',col);geo.setIndex(index);
  const line=new Float32Array(rows*3);
  return {geo,shape(px,py,pz,tight){
    for(let i=0;i<rows;i++){
      const u=i/BAND*2-1,s=abs(u);
      // Rounded at the pull point so it cups Pip's back.
      const w=1-(Math.sqrt(s*s+.02)-.1414)/.8686;
      line[i*3]=u*SPAN*(1-w)+(px+u*.42)*w;
      line[i*3+1]=GRIP_Y+(py-GRIP_Y)*w-.1*(1-tight)*(1-u*u);
      line[i*3+2]=pz*w;
    }
    const r=.1-.03*tight;
    for(let i=0;i<rows;i++){
      const i0=max(0,i-1)*3,i1=min(BAND,i+1)*3;
      const tx=line[i1]-line[i0],tz=line[i1+2]-line[i0+2],l=Math.hypot(tx,tz)||1;
      const nx=-tz/l,nz=tx/l;
      for(let j=0;j<SIDES;j++){
        const ang=j*2*PI/SIDES,c=cos(ang),s=sin(ang),k=i*SIDES+j;
        nor.setXYZ(k,nx*c,s,nz*c);
        pos.setXYZ(k,line[i*3]+nx*c*r,line[i*3+1]+s*r,line[i*3+2]+nz*c*r);
      }
    }
    pos.needsUpdate=nor.needsUpdate=true;
  }};
}
export function makeGate(){
  const root=group();
  put(root,bake('gate',kit=>{
    for(const s of [-1,1]){
      turnedPost(kit,s*SPAN,0,0,GRIP_Y-.2,.12);
      // The flagpole rises out of the ball.
      kit.turn([[.035,GRIP_Y+.2],[.028,3.3],[.028,3.3,ivory],[.075,3.33],[.09,3.4],[.075,3.47],[0,3.5]],s*SPAN,0,0,12);
      kit.hoop(mint,s*SPAN,GRIP_Y-.22,0,.17,.05,half);
      kit.hoop(mintDeep,s*SPAN,GRIP_Y-.3,0,.15,.04,half);
    }
  }));
  const balls=[-1,1].map(s=>{
    const m=put(root,mintBall(),gloss,s*SPAN,GRIP_Y,0);m.scale.setScalar(1.12);return m;
  });
  const cut=pennant('gate/flag',1.35,.62,[mint,ivory,mint],.34);
  for(const s of [-1,1])flag(root,cut,s*SPAN,2.92,0);
  const band=makeBand(),mesh=put(root,band.geo,turned);
  mesh.frustumCulled=false;
  let x=0,y=GRIP_Y,z=0,vx=0,vy=0,vz=0,settled=false;
  return {root,update(state=idle,t=0,dt=1/60){
    wind.value=t;
    const pull=clamp01(state.pull||0),beat=1.12+.04*sin(t*3)+.08*pull;
    balls[0].scale.setScalar(beat);balls[1].scale.setScalar(beat);
    if(pull>0){
      const nx=state.x??0,ny=state.y??GRIP_Y,nz=state.z??0,inv=1/max(dt,1/240);
      vx=(nx-x)*inv*.2;vy=(ny-y)*inv*.2;vz=(nz-z)*inv*.2;
      x=nx;y=ny;z=nz;settled=false;
    }else if(!settled){
      for(let left=min(dt,.05);left>0;left-=1/240){
        const h=min(left,1/240),f=exp(-6.5*h);
        vx=(vx-x*2100*h)*f;vy=(vy-(y-GRIP_Y)*2100*h)*f;vz=(vz-z*2100*h)*f;
        x+=vx*h;y+=vy*h;z+=vz*h;
      }
      if(abs(x)+abs(y-GRIP_Y)+abs(z)+(abs(vx)+abs(vy)+abs(vz))*.02<.004){x=z=vx=vy=vz=0;y=GRIP_Y;settled=true;}
      else if(dt===0)return;
    }else if(mesh.userData.drawn)return;
    mesh.userData.drawn=settled;
    band.shape(x,y,z,max(pull,min(1,abs(z)*.8)));
  }};
}

export function makeDrawer(w=3,h=1.2,d=2.4){
  const root=group();
  put(root,bake(`drawer/${w}/${h}/${d}`,({add,box})=>{
    const [a,b]=valley.plank,lip=.14;
    // Boards on the walkable top line up with nothing on purpose: it is furniture.
    const boards=max(2,round(d/.62)),step=(d-lip)/boards;
    for(let i=0;i<boards;i++)box(i%2?a:b,0,h/2-.05,-lip-step*(i+.5),w-.1,.1,step-.03);
    box(valley.clayBand,0,-.06,-d/2-lip/2,w-.16,h-.12,d-lip);
    for(const s of [-1,1])box(valley.wood,s*(w/2-.06),-.04,-d/2,.08,h-.16,d-.1);
    const slab=(color,sw,sh,r,z,depth)=>add(new T.ExtrudeGeometry(roundRect(sw,sh,r),
      {depth,bevelThickness:.03,bevelSize:.03,bevelSegments:2,curveSegments:5}),color,0,0,z);
    slab(valley.wood,w-.06,h-.06,.12,-lip,lip-.03);
    slab(valley.clayDeep,w-.42,h-.36,.12,-.03,.02);
    slab(a,w-.52,h-.46,.09,-.02,.025);
  }),matte);
  const collar=put(root,bake('drawer/collar',({turn})=>turn([
    [.27,0],[.28,.05],[.24,.09,ivoryShade],[.13,.11],[.11,.18],[.2,.21],[0,.24]
  ])),turned,0,0,.03);
  collar.rotation.x=half;
  const knob=put(root,mintBall(),gloss,0,0,.42);
  return {root,update(state=idle,t=0){
    // It breathes until it has been used, then it is just a step.
    const shut=1-ease(state.out||0);
    knob.scale.setScalar(1.06+.07*shut*sin(t*3.2+root.position.x));
  }};
}

export function makeBell(){
  const root=group();
  put(root,bake('bell/post',kit=>{
    const {turn,tube,ball,hoop}=kit;
    turn([[0,0],[.42,0],[.45,.06],[.42,.14,ivoryShade],[.3,.17],[.33,.24],[.24,.32,ivoryShade],[.12,.36],
      [.135,1.2],[.105,2.2,mint],[.11,2.34,ivoryShade],[.17,2.35],[.2,2.43],[.16,2.52,ivoryShade],[.08,2.54],[.13,2.62],[.16,2.72],[.12,2.82],[0,2.86]]);
    tube(ivory,[[0,2.43,0],[.3,2.6,0],[.62,2.62,0],[.78,2.47,0]],.062,18,9);
    ball(ivory,.78,2.44,0,.085,1,14);
    hoop(mint,.78,2.34,0,.055,.02,0,half);
  }));
  const bell=group(root,.78,2.32,0);
  put(bell,bake('bell/bell',({turn})=>turn([
    [0,0],[.09,-.02],[.12,-.08],[.27,-.15],[.37,-.3],[.41,-.48,ivoryShade],[.415,-.52,mint],[.45,-.6],[.52,-.7],
    [.525,-.75,mintDeep],[.44,-.76],[.36,-.5],[0,-.3]
  ].map(([r,y,c])=>[r,y,c||ivory]).reverse().map((row,i,all)=>[row[0],row[1],all[i+1]?.[2]??ivory]),0,0,0,30)),gloss);
  const clapper=group(bell,0,-.3,0);
  put(clapper,bake('bell/clapper',({ball})=>ball(mint,0,-.5,0,.13,1,16)),gloss);
  const pole=group(root,0,2.0,0);
  const cut=flag(pole,pennant('bell/flag',1.15,.56,[mint,ivory,mint],.3),-.1,0,0);
  cut.rotation.y=PI;
  let open=0;
  return {root,update(state=idle,t=0,dt=1/60){
    wind.value=t;
    const age=state.age??Infinity,swing=state.rung&&age<6?.95*exp(-.85*age)*sin(age*8.4):.035*sin(t*1.6);
    bell.rotation.z=swing;
    clapper.rotation.z=state.rung&&age<6?-.62*exp(-.85*age)*sin(age*8.4-.75):0;
    open+=((state.rung?1:0)-open)*(1-exp(-7*dt));
    const snap=state.rung?ring(age,3.4,13)*.22:0;
    // Rolled tight against the post until it is rung.
    cut.scale.set(max(.05,open+snap),.34+.66*open,1);
  }};
}

// Swirls are traced through the glass, so they slide as the marble turns.
function glass(eye){
  return new T.ShaderMaterial({
    fog:true,
    uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{
      uGlass:{value:new T.Color(0x35e8c6)},uDeep:{value:new T.Color(0x0b7f7c)},
      uAqua:{value:new T.Color(0x4fd8ee)},uIvory:{value:new T.Color(ivory)},uInk:{value:new T.Color(ink)}
    }]),
    defines:eye?{EYE:1}:{},
    vertexShader:`
      varying vec3 vP,vV,vN;
      #include <fog_pars_vertex>
      void main(){
        mat4 m=modelMatrix;
        #ifdef USE_INSTANCING
          m=m*instanceMatrix;
        #endif
        vec4 w=m*vec4(position,1.);
        vP=normal;vV=transpose(mat3(m))*(cameraPosition-w.xyz);vN=mat3(m)*normal;
        vec4 mvPosition=viewMatrix*w;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform vec3 uGlass,uDeep,uAqua,uIvory,uInk;
      varying vec3 vP,vV,vN;
      #include <common>
      #include <fog_pars_fragment>
      void main(){
        vec3 n=normalize(vP),v=normalize(vV),w=normalize(vN);
        float face=max(0.,dot(n,v));
        vec3 ray=refract(-v,n,.7);
        float len=-2.*dot(n,ray);
        vec3 inner=vec3(0.);float solid=0.;
        for(int i=0;i<8;i++){
          vec3 p=n+ray*len*(float(i)+.5)/8.;
          float r=length(p);
          #ifdef EYE
            float lens=p.x*p.x/.66+p.y*p.y/.26;
            float d=(1.-smoothstep(.1,.2,abs(p.z)))*(1.-smoothstep(.82,.95,lens));
            float slit=1.-smoothstep(.8,.95,p.x*p.x/.034+p.y*p.y/.2);
            vec3 c=mix(uIvory,uInk,slit);
          #else
            float a=atan(p.z,p.x)+p.y*2.6;
            float d=(1.-smoothstep(.09,.18,r*abs(sin(a*1.5))))*(1.-smoothstep(.72,.86,r));
            vec3 c=mix(uIvory,uAqua,step(.5,sin(a+.8)));
          #endif
          float take=min(1.,d*.75)*(1.-solid);
          inner+=c*take;solid+=take;
        }
        vec3 body=mix(uDeep,uGlass,smoothstep(.12,.72,face));
        vec3 sun=normalize(vec3(-9.,19.,9.5));
        // Light gathers on the far side of real glass.
        body+=uGlass*.55*pow(max(0.,dot(w,normalize(vec3(.45,-.35,.5)))),3.);
        vec3 col=mix(body,inner/max(solid,.001),solid*.94*smoothstep(.18,.5,face));
        vec3 eye=normalize(mix(sun,vec3(0.,.56,.83),.3));
        float shine=smoothstep(.95,.965,dot(w,eye));
        shine+=.55*smoothstep(.985,.99,dot(w,normalize(eye+vec3(.62,-.42,.1))));
        col=mix(col,vec3(1.,1.,.97),min(1.,shine));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
}
const sphere=()=>bake('marble',({add})=>add(new T.SphereGeometry(1,20,13),ivory));
let swirl,catseye;
const seat=new T.Matrix4(),place=new T.Vector3(),turnQ=new T.Quaternion(),tilt=new T.Euler(),size=new T.Vector3();

export function makeMarbles(count=64){
  const mesh=new T.InstancedMesh(sphere(),swirl??=glass(false),count);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;mesh.castShadow=true;mesh.count=0;
  return {
    mesh,
    set(i,x,y,z,spin=0,scale=1){
      turnQ.setFromEuler(tilt.set(.35,spin,.25));
      mesh.setMatrixAt(i,seat.compose(place.set(x,y,z),turnQ,size.setScalar(.21*scale)));
      mesh.instanceMatrix.needsUpdate=true;
    },
    get count(){return mesh.count;},
    set count(n){mesh.count=min(n,count);}
  };
}
export function makeShooter(){
  const root=group(),orb=put(root,sphere(),catseye??=glass(true));
  orb.scale.setScalar(.45);
  return {root,update(state=idle,t=0){
    // Mostly watching the lens, with one full turn now and then.
    const lap=(t*.28)%1,spin=state.spin??(ease((lap-.7)/.3)*2*PI+.35*sin(t*1.4));
    orb.rotation.set(-.45,spin,.12*sin(t*1.1));
    orb.position.y=.06*sin(t*2.2);
  }};
}

export function makeYarn(){
  const root=group(),ball=group(root);
  put(ball,bake('yarn/ball',({ball:orb,add})=>{
    orb(mintDeep,0,0,0,.285,1,16);
    const tones=[mint,0x62ecd1,0x22c4a5];
    // Bundles of parallel strands, each wound at its own angle.
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){
      const off=(j-1.5)*.068,r=Math.sqrt(.3*.3-off*off)+.005*(i%3);
      add(new T.TorusGeometry(r,.036,4,22).translate(0,0,off),tones[(i+j)%3],0,0,0,i*2.4,i*1.13);
    }
  }));
  const tail=put(root,bake('yarn/tail',({tube,ball:orb})=>{
    tube(mint,[[.1,-.27,.12],[.3,-.31,.2],[.5,-.31,.08],[.62,-.31,.26],[.82,-.29,.22],[.86,-.22,.12]],.032,24,6);
    orb(0x62ecd1,.86,-.2,.11,.05,1,10);
  }));
  return {root,update(_state,t=0){
    ball.rotation.set(.3*sin(t*1.9),t*.9,0);
    ball.position.y=.03*max(0,sin(t*3.8));
    tail.rotation.y=.12*sin(t*1.9);
  }};
}

// ---------------------------------------------------------------- the bullies'

const octagon=PI/8;
export function makeSpring(){
  const root=group();
  put(root,bake('spring/base',({drum,box})=>{
    drum(ink,0,.03,0,.72,.72,.06,8,0,octagon);
    drum(ink,0,.09,0,.62,.56,.07,8,0,octagon);
    for(let i=0;i<4;i++)box(gold,.6*cos(i*half+PI/4),.08,.6*sin(i*half+PI/4),.13,.05,.13,0,-i*half-PI/4);
  }),matte);
  const coil=put(root,bake('spring/coil',({add})=>{
    const pts=[];
    for(let i=0;i<=42;i++){const a=i*2.75*2*PI/42;pts.push(new T.Vector3(.43*cos(a),i/42,.43*sin(a)));}
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),44,.075,5,false);
    // The coil is scaled in y, so keep its wire thin that way at rest.
    add(g,blue,0,0,0,0,0,0,true);
  }),matte,0,.12);
  const cushion=put(root,bake('spring/cushion',({drum,poly})=>{
    drum(ink,0,-.185,0,.66,.72,.05,8,0,octagon);
    drum(red,0,-.12,0,.78,.866,.1,8,0,octagon);
    drum(red,0,-.045,0,.866,.8,.05,8,0,octagon);
    drum(ink,0,-.02,0,.8,.79,.02,8,0,octagon);
    drum(red,0,-.01,0,.735,.725,.02,8,0,octagon);
    for(const z of [-.34,.02,.38])
      poly(ink,[-.42,.0,0,-.27,.42,.0,.42,.17,0,-.1,-.42,.17].map((v,i)=>i%2?-v:v),z-.02,0,0,.004,-half);
    // Little gold teeth on the skirt show the squash from low angles.
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      poly(gold,[-.13,-.035,.13,-.035,0,.045],.79*cos(a),0,.79*sin(a),-.115,0,a);
    }
  }),matte);
  return {root,update(state=idle){
    const y=.55-.33*ease(state.press||0)+(1-(state.press||0))*.42*ring(state.age??Infinity,6.5,24);
    const top=max(.2,y),tall=max(.03,top-.33);
    coil.scale.set(1+.16*(.22-tall),tall,1+.16*(.22-tall));
    cushion.position.y=top;
    const squash=1-.32*ease(state.press||0);
    cushion.scale.set(1+.1*(1-squash),squash,1+.1*(1-squash));
  }};
}

export function makeMallet(len=3,arms=2){
  const root=group();
  put(root,bake('mallet/post',({box})=>{
    box(ink,0,.05,0,1.1,.1,1.1);box(blue,0,.17,0,.86,.14,.86);box(gold,0,.27,0,.62,.08,.62);
    box(ink,0,.45,0,.4,.3,.4);
  }),matte);
  const head=group(root,0,.9,0);
  put(head,bake(`mallet/${len}/${arms}`,({box})=>{
    box(red,0,0,0,.66,.5,.66);box(gold,0,.32,0,.5,.16,.5);box(ink,0,.43,0,.26,.08,.26);
    for(let i=0;i<arms;i++){
      const a=i*2*PI/arms,s=sin(a),c=cos(a),b=(color,x,y,z,w,h,d)=>box(color,x*c+z*s,y,z*c-x*s,w,h,d,0,a);
      b(blue,0,0,len*.5,.26,.26,len);
      b(ink,0,0,.42,.36,.36,.14);b(ink,0,0,len-.5,.36,.36,.14);
      b(red,0,0,len,.98,.78,.74);
      for(const e of [-1,1]){b(gold,.52*e,0,len,.09,.84,.8);b(ink,.64*e,0,len,.17,.72,.68);}
      b(ink,0,.4,len,.3,.03,.3);
    }
  }),matte);
  return {root,update(state=idle){head.rotation.y=state.angle||0;}};
}

export function makeSawRail(len=6){
  const root=group();
  const m=put(root,bake(`rail/${len}`,({box})=>{
    const w=len+1.3;
    box(ink,0,.02,0,w,.04,.62);
    for(const s of [-1,1]){
      box(gold,0,.035,.25*s,w-.12,.05,.08);
      box(red,s*(w/2-.13),.09,0,.26,.18,.62);box(ink,s*(w/2-.13),.185,0,.12,.02,.34);
    }
    const n=round(len/.8);
    for(let i=0;i<=n;i++)box(blue,(i/n-.5)*len,.044,0,.09,.012,.3);
  }),matte);
  m.castShadow=false;
  return {root,update(){}};
}
export function makeRailSaw(){
  const root=group(),car=group(root),axle=group(car,0,.3,0);
  put(car,bake('saw/car',({box})=>{
    box(blue,0,.17,.31,.72,.24,.16);box(blue,0,.17,-.31,.72,.24,.16);
    box(ink,0,.3,.31,.3,.3,.2);box(ink,0,.3,-.31,.3,.3,.2);
  }),matte);
  put(axle,bake('saw/blade',({poly,drum})=>{
    const rim=[],n=12;
    for(let i=0;i<n;i++){
      const a=i*2*PI/n;
      rim.push(.74*cos(a),.74*sin(a),.98*cos(a+.1),.98*sin(a+.1));
    }
    poly(gold,rim,-.085,.17);
    drum(ink,0,0,0,.6,.6,.2,12,half);
    drum(gold,0,0,0,.46,.46,.22,12,half);
    drum(red,0,0,0,.27,.27,.5,4,half);
    drum(ink,0,0,0,.11,.11,.86,4,half);
  }),matte);
  return {root,update(state=idle){
    car.position.x=state.x||0;
    axle.rotation.z=-(state.spin||0);
  }};
}

export function makeCrate(){
  const root=group(),box0=group(root);
  put(box0,bake('crate',({box})=>{
    const [a,b]=valley.plank,s=1.4,e=s/2,y=e;
    box(valley.trunk,0,y,0,s-.14,s-.14,s-.14);
    for(let i=0;i<4;i++){
      const o=(i-1.5)*.31,c=i%2?a:b;
      for(const f of [-1,1]){
        box(c,o,y,f*(e-.06),.28,s-.2,.06);
        box(c,f*(e-.06),y,o,.06,s-.2,.28);
      }
      box(c,o,s-.06,0,.28,.06,s-.2);
    }
    // Red strapping, gold corners. Three bars per face, one of them a brace.
    for(const f of [-1,1])for(const g of [-1,1]){
      box(red,f*(e-.09),y,g*(e-.09),.18,s,.18);
      box(red,0,y+f*(e-.09),g*(e-.09),s,.18,.18);
      box(red,f*(e-.09),y+g*(e-.09),0,.18,.18,s);
      for(const h of [-1,1])box(gold,f*(e-.1),y+h*(e-.1),g*(e-.1),.26,.26,.26);
    }
    for(const f of [-1,1]){
      box(red,0,y,f*(e-.035),1.3,.17,.07,0,0,PI/4);
      box(red,f*(e-.035),y,0,.07,.17,1.3,PI/4);
    }
    box(ink,0,s-.022,0,.42,.044,.42);box(gold,0,s-.012,0,.26,.05,.26);
  }),matte);
  return {root,update(state=idle,t=0){
    const hit=clamp01(state.hit||0);
    box0.rotation.set(.1*hit*sin(t*38),0,.14*hit*sin(t*46));
    box0.scale.set(1+.1*hit,1-.14*hit,1+.1*hit);
  }};
}

export function makeWall(w=4,h=3,d=.9){
  const root=group();
  put(root,bake(`wall/${w}/${h}/${d}`,({box,poly})=>{
    const rows=max(2,round(h/.8)),rh=h/rows,cols=max(2,round(w/1.3)),cw=w/cols;
    box(ink,0,h/2,0,w-.06,h-.06,d-.08);
    for(let j=0;j<rows;j++){
      const shift=j%2?.5:0;
      for(let i=0;i<cols+(shift?1:0);i++){
        const x0=max(-w/2,(i-shift)*cw-w/2),x1=min(w/2,(i+1-shift)*cw-w/2);
        box((i+j)%2?blue:red,(x0+x1)/2,(j+.5)*rh,0,x1-x0-.05,rh-.05,d);
        if(j===rows-1)box((i+j)%2?blue:red,(x0+x1)/2,h+.05,0,(x1-x0)*.5,.12,d*.5);
      }
    }
    // Cracks run in square steps from the plate to the edges, both sides.
    const crack=(pts,width,flip)=>{
      for(let i=0;i+3<pts.length;i+=2){
        const [x0,y0,x1,y1]=pts.slice(i,i+4),l=Math.hypot(x1-x0,y1-y0),s=flip?-1:1;
        box(ink,s*(x0+x1)/2,h/2+(y0+y1)/2,s*(d/2+.004),l+width*.8,width*(1-i*.05),.03,0,0,s*Math.atan2(y1-y0,x1-x0));
      }
    };
    const u=w/2,v=h/2,r=min(w,h)*.24;
    for(const flip of [false,true]){
      crack([r*.8,r*.6,u*.5,v*.34,u*.55,v*.62,u*.86,v*.7,u*.92,v*.93],.13,flip);
      crack([-r*.8,r*.5,-u*.48,v*.58,-u*.66,v*.55,-u*.72,v*.92],.12,flip);
      crack([-r*.8,-r*.5,-u*.55,-v*.28,-u*.6,-v*.62,-u*.93,-v*.7],.13,flip);
      crack([r*.7,-r*.7,u*.42,-v*.62,u*.66,-v*.6,u*.74,-v*.92],.12,flip);
      crack([u*.55,v*.62,u*.42,v*.92],.08,flip);crack([-u*.55,-v*.28,-u*.9,-v*.12],.08,flip);
      const a=flip?PI:0,s=flip?-1:1,z=d/2;
      const paste=(color,pts,o,turn=0)=>poly(color,pts,s*(z+o-.03),.03,0,h/2,0,a,turn);
      const sq=e=>[-e,-e,e,-e,e,e,-e,e],oct=(e,x=0,y=0)=>Array.from({length:8},(_,i)=>
        [x+e*cos(i*PI/4+octagon),y+e*sin(i*PI/4+octagon)]).flat();
      paste(ink,sq(r*1.12),.02);paste(gold,sq(r),.035);
      paste(ink,oct(r*.6,-r*.08,-r*.16),.05);
      paste(ink,[r*.14,r*.26,r*.36,r*.04,r*.52,r*.2,r*.3,r*.42],.05);
      paste(ink,[r*.36,r*.36,r*.44,r*.28,r*.7,r*.56,r*.62,r*.64],.05);
      paste(red,[r*.52,r*.62,r*.62,r*.5,r*.6,r*.36,r*.74,r*.46,r*.9,r*.42,r*.82,r*.58,r*.92,r*.72,r*.76,r*.7,r*.66,r*.86,r*.64,r*.7],.06);
      paste(ivory,oct(r*.13,-r*.3,r*.06),.065);
    }
  }),matte);
  return {root,update(){}};
}

export function makeRocket(){
  const root=group(),body=group(root);
  put(body,bake('rocket',({box,drum})=>{
    drum(red,0,0,.02,.23,.23,.5,8,half);
    drum(gold,0,0,.3,.24,.24,.08,8,half);
    drum(ink,0,0,.44,.21,.06,.2,8,half);
    drum(ink,0,0,-.27,.24,.24,.08,8,half);
    drum(blue,0,0,-.35,.2,.13,.1,8,half);
    for(let i=0;i<4;i++){
      const a=i*half+PI/4,s=sin(a),c=cos(a);
      box(gold,.26*s,.26*c,-.22,.055,.26,.3,0,0,-a);box(ink,.4*s,.4*c,-.24,.07,.06,.34,0,0,-a);
    }
    // One angry square eye per side reads as a face while it homes in.
    for(const s of [-1,1])box(ivory,.095*s,.215,.1,.15,.05,.17);
    for(const s of [-1,1])box(ink,.07*s,.235,.13,.075,.03,.09);
  }),matte);
  const jet=put(body,bake('rocket/jet',({box})=>{
    box(gold,0,0,-.14,.2,.2,.28);box(red,0,0,-.3,.12,.12,.2);
  }),flash,0,0,-.4);
  jet.castShadow=jet.receiveShadow=false;
  return {root,update(state=idle,t=0){
    body.rotation.z=state.spin??t*4;
    const f=.8+.35*abs(sin(t*31));
    jet.scale.set(1.15-.2*f,1.15-.2*f,f);
  }};
}

// ---------------------------------------------------------------- signs and goal

const signs={
  jump({pawn,arrow,bar,dot}){
    bar(ink,0,-.42,.92,.05);pawn(-.16,.1,.98);arrow(.33,.02,1.35);
    for(const x of [-.32,-.16,0])dot(mintDeep,x,-.33,.022);
  },
  handup({pawn,arrow,mitt}){
    pawn(0,.16,.88);mitt(-.17,-.28,.95,0,1);mitt(.17,-.28,.95,0,-1);
    arrow(-.46,.04,1.05);arrow(.46,.04,1.05);
  },
  punch({pawn,mitt,bar,block}){
    pawn(-.42,-.04,.95);mitt(.12,-.04,1.15,-1.5708);
    for(const [y,w] of [[.1,.14],[-.04,.2],[-.18,.14]])bar(mintDeep,-.14,y,w,.032);
    block(.5,-.04,.24,red,.24);
    for(const [x,y,t] of [[.28,.24,.8],[.3,-.32,-.8]])bar(ink,x,y,.11,.034,t);
  },
  grab({pawn,mitt,bar,dot}){
    pawn(-.42,-.04,.95);bar(mintDeep,-.06,-.02,.5,.036);
    dot(ink,.4,-.02,.205);dot(mint,.4,-.02,.17);dot(ivory,.45,.05,.04);
    mitt(.2,-.02,1.05,-1.5708);
  },
  clap({mitt,bar,block}){
    block(0,-.04,.26,blue,.2);mitt(-.33,-.04,1.35,-1.5708+.2,-1);mitt(.33,-.04,1.35,1.5708-.2,1);
    for(const [x,y,t] of [[-.16,.33,2],[0,.39,1.5708],[.16,.33,1.14]])bar(ink,x,y,.13,.036,t);
  },
  sling({pawn,poly,dot,bar,arrow}){
    for(const s of [-1,1]){bar(ink,.44*s,-.1,.07,.62);dot(ink,.44*s,.2,.095);dot(mint,.44*s,.2,.066);}
    for(const s of [-1,1])poly(mintDeep,[.44*s,.23,.44*s,.17,.02*s,-.4,-.02*s,-.34]);
    pawn(0,-.14,.72);arrow(0,.31,.95);
  },
  bounce({pawn,poly,bar,arrow}){
    pawn(-.08,.22,.78);arrow(.38,.16,1.35);
    bar(ink,-.08,-.43,.6,.05,0,.004);
    for(const [y,t] of [[-.37,.2],[-.32,-.2],[-.27,.2]])bar(blue,-.08,y,.36,.045,t);
    poly(ink,[-.42,-.23,.26,-.23,.2,-.13,-.36,-.13]);
    poly(red,[-.39,-.22,.23,-.22,.18,-.14,-.34,-.14]);
  }
};
export function makeSign(kind='jump'){
  const root=group();
  put(root,bake('sign/post',({turn})=>turn([
    [0,0],[.24,0],[.26,.06],[.2,.13,valley.trunk],[.1,.17],[.12,.4],[.085,.8],[.085,1.25],[0,1.25]
  ].map(([r,y,c])=>[r,y,c||valley.wood]),0,0,0,14)));
  // Lean the plate back to meet a lens that looks down at it.
  const board=group(root,0,1.13,.2);
  board.rotation.x=-.42;
  put(board,bake('sign/board',({add,ball,hoop})=>{
    ball(valley.wood,0,.72,0,.13,1,14);hoop(mint,0,.63,0,.09,.035,half);
    const slab=(color,w,h,r,z,depth)=>add(new T.ExtrudeGeometry(roundRect(w,h,r),
      {depth,bevelThickness:.025,bevelSize:.025,bevelSegments:2,curveSegments:6}),color,0,0,z);
    slab(valley.wood,1.62,1.2,.22,-.06,.07);
    slab(valley.trunk,1.46,1.04,.17,.0,.022);
    slab(ivory,1.4,.98,.15,.02,.02);
  }));
  const card=put(board,bake('sign/'+kind,kit=>(signs[kind]||signs.jump)(pictures(kit,.068))),flash);
  card.castShadow=card.receiveShadow=false;
  return {root,update(){}};
}

export function makeFlag(){
  const root=group();
  put(root,bake('goal/pole',kit=>{
    kit.turn([[0,0],[.5,0],[.54,.07],[.5,.17,ivoryShade],[.36,.2],[.4,.3],[.28,.4,ivoryShade],[.12,.45],[.15,1.3],
      [.09,4.6,mint],[.1,4.75,ivoryShade],[.17,4.77],[.21,4.86],[.17,4.95,ivoryShade],[.09,4.98,mint],[.2,5.06],[.25,5.2],[.2,5.34],[0,5.42]]);
    kit.hoop(mint,0,.47,0,.14,.05,half);
  }));
  const cloths=group(root,0,3.75,0);
  flag(cloths,pennant('goal/cloth',2.5,1.5,[mint,ivory,ivory,ivory,mint],.42,16),0,0,0);
  // The pawn on the banner is wearing the crown.
  for(const side of [1,-1]){
    const emblem=bake('goal/emblem/'+side,({add})=>{
      const kit=pictures({add:(g,c,x,y,z,ax,ay,az)=>{
        g.rotateZ(az);if(side<0)g.rotateY(PI);
        add(g,c,side*x+.86,y,side*z);
      }},.035);
      kit.pawn(0,-.07,1.02);
      kit.poly(gold,[-.17,0,-.21,.17,-.09,.09,0,.21,.09,.09,.21,.17,.17,0],0,.26);
    });
    const m=flag(cloths,emblem,0,0,0,2.5);
    m.castShadow=false;
  }
  let up=0;
  return {root,update(state=idle,t=0,dt=1/60){
    wind.value=t;
    const want=state.up??1;
    up+=(want-up)*(1-exp(-5*dt));
    cloths.position.y=mix(1.45,3.75,up)+.25*ring(state.age??Infinity,3,11);
    cloths.scale.y=.4+.6*up;
  }};
}
