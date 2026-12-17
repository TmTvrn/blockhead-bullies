import {classic,glacier} from './palette.js';
import * as THREE from 'three';
import {drawFace} from './faces.js';
import {buildKiln} from './kiln.js';
import {buildConductor} from './spellguard.js';
import {FIELD} from './poles.js';
import {punchPath,uncoil} from './crownFx.js';
import {SALVO,STAMP,CAST,KO,PINCH,PARADE,JAB,HOOK} from './fight.js';

const {red,blue,gold,ink}=classic;
const ice=0x75eaff;
const snow=0xf8ffff, mint=0x35e6ca, deep=0x105969, glass=0x092138;
const {PI,sin,cos,max,min}=Math, half=PI/2, sides=[-1,1];
const ramp=x=>min(1,max(0,x)), ease=x=>(x=ramp(x),x*x*(3-2*x));
const pulse=(p,a=.25,b=.6)=>ease(p/a)*(1-ease((p-b)/(1-b)));
// Phase curves are evaluated from the combat clock, including during hit-stop.
const beat=(p,start,peak,hold,end)=>ease((p-start)/(peak-start))*(1-ease((p-hold)/(end-hold)));
const recoil=(p,hits=2)=>sin(2*PI*hits*p)*(1-p)**2;
const cache=new Map();
// Use the same ink for every expression, independent of hit lighting.
const facePaint=new THREE.MeshBasicMaterial({vertexColors:true});

// Bake each rigid piece once, including its colors. Only the joints move at runtime.
function shape(key,build){
  if(cache.has(key)) return cache.get(key);
  const xyz=[],rgb=[],v=new THREE.Vector3(),c=new THREE.Color();
  function add(g,color,x,y,z,ax=0,ay=0,az=0){
    g.rotateX(ax);g.rotateY(ay);g.rotateZ(az);
    const pos=g.attributes.position, idx=g.index;
    c.setHex(color);
    for(let i=0;i<(idx?idx.count:pos.count);i++){
      v.fromBufferAttribute(pos,idx?idx.getX(i):i);
      xyz.push(v.x+x,v.y+y,v.z+z);rgb.push(c.r,c.g,c.b);
    }
    g.dispose();
  }
  function box(color,x,y,z,w,h,d,...angles){
    add(new THREE.BoxGeometry(w,h,d),color,x,y,z,...angles);
  }
  function drum(color,x,y,z,lower,upper,h,n,...angles){
    add(new THREE.CylinderGeometry(upper,lower,h,n),color,x,y,z,...angles);
  }
  function poly(color,pts,z=0,d=0,x=0,y=0,...angles){
    const path=new THREE.Shape();
    for(let i=0;i<pts.length;i+=2)path[i?'lineTo':'moveTo'](pts[i],pts[i+1]);
    const g=d?new THREE.ExtrudeGeometry(path,{depth:d,bevelEnabled:false}):new THREE.ShapeGeometry(path);
    add(g,color,x,y,z,...angles);
  }
  // Pip's bells, boots and core use one continuous shell. Each ring gives the
  // height, half-width, half-depth and paint of the interval beneath it, with an
  // optional toe offset and face color. This avoids hidden interior box faces.
  function shell(rings){
    function quad(tint,one,two,three,four){
      c.setHex(tint);
      xyz.push(...one,...two,...three,...one,...three,...four);
      for(let i=0;i<6;i++)rgb.push(c.r,c.g,c.b);
    }
    let last;
    for(const [y,w,d,tint,z=0,front=tint] of rings){
      const rim=[[-w,y,z-d],[-w,y,z+d],[w,y,z+d],[w,y,z-d]];
      if(!last)quad(tint,rim[3],rim[2],rim[1],rim[0]);
      else for(let i=0;i<4;i++){
        const j=(i+1)%4;
        quad(i===1?front:tint,last[i],last[j],rim[j],rim[i]);
      }
      last=rim;
    }
    quad(rings[rings.length-1][3],...last);
  }
  build({box,drum,poly,add,shell});
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  g.computeVertexNormals();
  cache.set(key,g);
  return g;
}
function joint(parent,x=0,y=0,z=0){
  const j=new THREE.Group();parent.add(j);j.position.set(x,y,z);return j;
}

// Each expression is one rigid piece, including both eyes and the smile.
function expression(id,mood,element){
  const frost=element==='frost';
  return shape('face/'+id+'/'+mood+(frost?'/ice':''),({poly})=>{
    drawFace(poly,id,mood,ink,frost?glacier.gold:gold);
  });
}

// The airborne and docked mitt are the same rigid piece. Local +Z is the
// knuckle face. The short inside thumb leaves a notch above the cuff.
const mittPaint=new THREE.MeshLambertMaterial({vertexColors:true});
export function makeHand(side){
  const g=shape('pip/hand/'+side,({box})=>{
    box(mint,0,0,-.223,.443,.44,.188);
    box(snow,.037*side,0,.088,.483,.525,.445);
    box(snow,-.246*side,-.085,.139,.194,.242,.28,0,0,.19*side);
  });
  const mitt=new THREE.Mesh(g,mittPaint);
  mitt.name=side<0?'gloveL':'gloveR';
  return mitt;
}

function buildHero(part,body){
  const core=part(body,({shell,poly})=>{
    shell([[0,.176,.165,glass],[.462,.294,.224,deep]]);
    poly(mint,[0,.345,-.112,.223,0,.101,.112,.223],.234);
  },0,.414,0);
  const bell=part(core,({shell})=>{
    shell([
      [-.341,.503,.36,deep],[-.245,.535,.4,snow],
      [-.173,.452,.353,snow],[.179,.434,.353,deep,0,glass],
      [.338,.324,.242,snow]
    ]);
  },0,.762,0);
  // A crooked tuning fork keeps the bell identifiable from behind, even
  // with both hands in flight. The tines snap back on the second beat.
  const fork=part(bell,({poly})=>{
    poly(mint,[-.241,.487,-.241,.103,0,-.042,.241,.103,.241,.572,.092,.572,.092,.211,-.092,.211,-.092,.487],-.084,.168);
  },.061,.297,.084);
  const eyes=part(bell,({poly})=>{
    for(const d of sides)poly(0xb5fff1,[-.054,-.112,.054,-.112,.054,.112,-.054,.112],0,0,.171*d);
  },0,.01,.357);
  eyes.name='visorEyes';
  const limbs=sides.map((d,i)=>{
    const boot=part(body,({shell})=>shell([
      [-.43,.197,.291,deep,.08],[-.32,.197,.291,mint,.08],
      [-.162,.191,.25,snow,.045],[.035,.148,.143,snow,-.019]
    ]));
    boot.name=d<0?'bootL':'bootR';
    const mitt=makeHand(d);
    mitt.material=core.material;
    body.add(mitt);
    return {d,i,boot,mitt};
  });
  return (t,k,p,m,w,c)=>{
    const fire=k==='fire',twin=fire&&c.mode==='encore';
    const parry=k==='parry',deflect=k==='deflect';
    const air=c.jump>0?sin(PI*ramp(c.jump/.64)):k==='jump'?sin(PI*p):c.tuck;
    // Load the boots on button-down. The bell leads, then the fork and
    // mitts catch up. A soft landing can finish over the next run or shot.
    const active=c.launch&&c.launch.time>c.catchAt&&k!=='stun';
    const u=active?(t-c.launch.time)/c.launch.duration:2;
    const skid=active?c.launch.braking:0;
    const push=beat(u,-.086,.072,.125,.32),dash=beat(u,.048,.324,.535,1.08);
    const trail=beat(u,.11,.414,.605,1.19),brake=beat(u,.69,.988,1.067,1.46)*(.46+.54*skid);
    const settleBoots=beat(u,1.056,1.36,1.39,1.72);
    const brace=parry?pulse(p,.103,.453)*(active?.41:1):deflect?1-ease(p/.219):0;
    const carve=active?sin(c.dashYaw-c.launch.yaw)*trail:0;
    const peal=deflect?beat(p,0,.267,.515,1):0;
    // The brief draw-in ends on the simulation's release. Body recoil
    // continues independently while either hand crosses the court.
    const draw=fire?beat(p,0,.126,.138,.278):0;
    const kick=fire?beat(p,.19,.32,.358,.77)*(twin?1.46:1):0;
    const settle=fire?beat(p,.524,.782,.799,1):0;
    const tilt=fire?c.side*(kick-.67*draw-.26*settle):0;
    const sway=sin(4.17*t),ready=c.riposte>0?1:0;
    const profile=sin(c.yaw)**2;
    const run=m*(1-max(air,brace,dash,push,.75*trail));
    const step=sin(16*t)*run;
    const x=sin(c.moveYaw-c.yaw), z=cos(c.moveYaw-c.yaw);
    const dx=sin(c.dashYaw-c.yaw), dz=cos(c.dashYaw-c.yaw);
    const lean=.86*dash-.23*push-.31*brake+.078*settleBoots;
    const press=.217*push-.071*dash+.178*brake-.045*settleBoots;
    core.scale.set(1+.52*press,1-press,1+.52*press);
    core.position.set(.034*tilt+.091*x*run+.19*dx*lean,
      .414+.066*Math.abs(step)+.02*sway-.106*brace-.073*draw+.032*dash+.072*peal-.43*press,
      .056*draw-.114*kick-.069*brace+.037*settle+.19*dz*lean);
    core.rotation.set(.074+.162*run*z+lean*dz+.091*draw-.204*kick+.157*brace-.205*peal,
      .125*step+.379*tilt+.28*carve,-.162*run*x-lean*dx+.22*carve+.057*step-.168*tilt);
    // Favor the camera slightly in profile. The fork swivels on top so its
    // notch stays open while Pip aims and strafes independently.
    // Lift the visor above the near hand on a catch. Only the head turns
    // slightly toward the camera. The gloves still point down the aim lane.
    const glance=profile*(deflect?1-ease((p-.52)/.48):.46*brace);
    bell.rotation.set(-.14-.59*core.rotation.x+.122*brace+.075*kick-.37*glance,
      -(.421*profile+.27*glance)*sin(c.yaw)-.84*core.rotation.y+.066*sin(t*2.62)*(1-m),-.088*air+.061*sway-.53*core.rotation.z);
    const lag=.57*trail-.31*brake+.102*settleBoots;
    fork.rotation.set(.085-.216*draw+.38*kick-.149*settle-.326*peal-dz*lag,
      -c.yaw+.551*sin(c.yaw),-.32+.08*sway+.107*step+.354*tilt+dx*lag);
    eyes.scale.y=sin(3*t)>.989&&!m&&!fire&&!parry&&!deflect?.084:1-.53*kick-.574*brace+.216*peal+.19*glance;
    eyes.scale.x=1+.31*kick+.427*brace;
    eyes.position.x=.045*sin(2.62*t)*(1-max(m,+fire));
    for(const {d,i,boot,mitt} of limbs){
      const stride=d*step,lift=max(0,d*cos(16*t))*run;
      const rear=ramp(.5-.5*d*(dx+dz));
      const skate=trail*(.161-.716*rear)+.29*brake*(1-rear);
      boot.position.set(d*(.263+.069*brace+.055*peal)+.113*x*stride+dx*skate,
        .43+.197*lift+air*(.22-.044*d)+trail*(.082+.197*rear),
        d*(.045+.141*profile)+.181*z*stride+.171*d*air+dz*skate);
      boot.rotation.set(-.547*z*stride+(.214-.806*d)*air+.641*trail*dz,.126*d,-.314*stride*x+.125*d*brace-.47*trail*dx);
      const hand=c.hands?.[i];
      mitt.visible=!hand||hand.phase==='dock';
      if(!mitt.visible)continue;
      const catchUp=hand&&hand.age<.16?sin(PI*hand.age/.16):0;
      const lead=fire&&(twin||d===c.side);
      const wind=lead?draw:0;
      // Pull the wrist to its socket at launch and ease it back out on catch.
      const dock=max(lead?beat(p,0,.18,.22,.47):0,hand?1-ease(hand.age/.135):0);
      const idle=sin(t*4.17+.93*d);
      const spread=1.017+.074*profile+.091*air+.145*peal+.031*ready-.257*brace+.038*catchUp;
      mitt.position.set(d*(spread+.18*dx*dx*dash)-.74*dx*lag,
        .763+.073*idle+.199*air+.118*brace+.124*ready+.338*peal+.06*stride-.22*d*dx*trail+.14*brake,
        .137-.22*stride+.922*profile**3+d*.056-.118*wind-.108*catchUp+.446*brace-dz*lag);
      mitt.position.x+=(d/1.08-mitt.position.x)*dock;
      mitt.position.y+=(.88/1.08-mitt.position.y)*dock;
      mitt.position.z+=((.15+.4*profile**2)/1.08-mitt.position.z)*dock;
      mitt.rotation.set((.833+.179*idle-.524*profile+.26*stride+.518*dash-.36*brace)*(1-dock),
        d*(.069-.686*brace+.457*peal),d*(.058+.296*air+.317*peal+.272*brace));
      const size=1+.098*trail+.115*wind+.161*ready+.178*catchUp+.194*peal;
      mitt.scale.set(size,size,size-.244*wind-.269*catchUp);
    }
    if(k==='show'&&c.triangle&&!c.reduce&&t<.82){
      // Pip conducts the last notes with the same two flying hands.
      const flick=beat(t,0,.093,.136,.278)+beat(t,.216,.302,.342,.48)+beat(t,.432,.51,.565,.79);
      fork.rotation.z+=.45*flick;
      bell.rotation.z-=.13*flick;
      eyes.scale.y=1+.19*flick;
      for(const {d,mitt} of limbs){
        const cue=d>0?beat(t,0,.11,.135,.31)+beat(t,.406,.536,.58,.82):beat(t,.181,.315,.35,.6);
        mitt.position.y+=(d>0?.73:.51)*cue;
        if(d<0)mitt.position.x-=.48*cue;
        mitt.position.z+=.45*cue;
        mitt.rotation.z-=d*.71*cue;
      }
    }
    if(k==='powerdown'){
      // The two clappers go silent a beat apart, then the fork droops.
      const down=ease((p-.26)/.35), bounce=beat(p,.57,.68,.7,.83);
      core.position.y+=.19*bounce-.23*down;
      core.rotation.x-=.31*(1-down);
      bell.rotation.x=-.19+.38*down-.19*bounce;
      bell.rotation.z=-.33*down+.21*bounce;
      fork.rotation.z+=.47*sin(p*25)*(1-p)-.39*ease((p-.62)/.29);
      eyes.scale.y=1.44-1.35*ease((p-.23)/.38);
      eyes.scale.x=1+.63*down;
      for(const {d,boot,mitt} of limbs){
        const u=ramp((p-.12-d*.034)/.55);
        const hop=sin(PI*u);
        boot.position.x+=d*.13*down;
        boot.position.z+=.22*down;
        mitt.position.set(d*(1+.65*u),.77+.93*hop-.47*u+.16*beat(p,.7,.76,.77,.93),.46*u);
        mitt.rotation.set(.78*(1-u),0,d*PI*u);
      }
    }
  };
}

function buildBomb(part,body,face){
  const rig=joint(body),orb=joint(rig);
  // Two red caps part to reveal a jagged gold grin around the equator.
  const upper=part(orb,({shell,poly})=>{
    shell([[0,.895,.794,red],[.37,.82,.773,red],[.84,.437,.416,red]]);
    poly(ink,[-.075,.806,.085,.806,.036,1.132,-.306,1.391,-.366,1.263,-.117,1.041],-.093,.186);
  });
  const lower=part(orb,({shell,box,poly})=>{
    shell([[-.84,.451,.407,red],[-.37,.82,.773,red],[0,.895,.794,red]]);
    box(ink,0,.191,0,1.57,.416,1.453);
    const zigzag=[-.73,.025,-.382,.247,-.173,.179,.16,.364,.337,.253,.735,.367,
      .396,.098,.15,.193,-.109,.02,-.369,.112,-.73,.004];
    for(const side of sides)poly(gold,zigzag,0,0,.79*side,0,0,side*half);
    poly(gold,zigzag,.731);
  });
  const block=part(orb,({poly})=>poly(gold,[-.557,.557,.557,.557,.557,-.497,
    .387,-.646,-.387,-.646,-.557,-.497],-.159,.243),0,.036,.824);
  const act=face(block,1.117,.096);
  const star=part(upper,({poly})=>{
    const pts=[];
    for(let i=0;i<12;i++){
      const r=i%2?.154:.382;
      pts.push(r*sin(i*PI/6),r*cos(i*PI/6));
    }
    poly(gold,pts,-.094,.188);
  },-.355,1.347);
  const boots=sides.map(d=>{
    const boot=part(rig,({shell})=>shell([
      [-.207,.223,.411,blue,.073],[-.034,.224,.411,blue,.073],
      [.092,.212,.316,blue,-.021],[.11,.197,.203,blue,-.135],[.308,.186,.192,blue,-.135]
    ]));
    boot.name=d<0?'leftBoot':'rightBoot';
    return boot;
  });
  return (t,k,p,m,w,c)=>{
    const wind=k==='wind',pop=(k==='recover'||k==='stun')&&c.mode==='pop';
    const tick=wind?p*3:0,blink=wind?pulse(tick%1,.137,.235):0;
    const swell=wind?(.118*blink+.052*tick+.176*ease((p-.882)/.118)):0;
    const flat=pop?1-ease((p-.55)/.328):0;
    const bounce=pop?Math.abs(sin(PI*3*p))*(1-p)**2:0;
    const run=wind?ease((tick-2)/.983):pop?1-ease((p-.121)/.558):0;
    const panic=wind&&tick>=2||pop&&p<.72;
    const dir=c.swing||1;
    // Escape screen-left or screen-right even while the body faces Pip.
    rig.rotation.y=-c.yaw;
    const roll=.36*sin(c.yaw),flick=wind?.065*tick*sin(29*tick)*tick/3:0;
    orb.position.y=1.352+.054*sin(4.2*t)+.116*m*Math.abs(sin(t*11))+.33*blink+.362*tick/3
      -.684*flat+.668*bounce-.147*c.tuck;
    orb.rotation.set(-.31+.072*blink-.122*flat,roll,
      .096*m*sin(11*t)+flick-.335*dir*flat+.095*sin(3.52*t));
    orb.scale.set(1+swell-.429*flat,1+swell-.508*flat+.086*blink,1+swell-.41*flat);
    const gap=wind?.049*tick+.062*blink:0;
    upper.position.y=gap;lower.position.y=-gap;
    star.scale.setScalar(1+.365*blink+.27*tick/3-.76*flat);
    star.rotation.z=t*1.74+tick*.76+.725*blink;
    act(flat>.26?'dazed':tick>2?'shock':tick>1?'grit':tick>.15?'angry':'idle');
    for(let i=0;i<2;i++){
      const boot=boots[i],d=sides[i],pace=panic?1:m;
      const step=d*pace*sin((panic?38:14)*t);
      const turn=wind?ease((tick-1.78)/.35):pop?1-2*ease(p/.137)+ease((p-.51)/.217):0;
      boot.position.set(dir*4.76*run+d*(.581-.213*run)+.328*step*dir*turn,
        .218+.041*pace+.246*Math.abs(step)+.173*max(0,step)+.203*c.tuck,
        .129+.293*d*run+.256*step*(1-run));
      boot.rotation.set(-.598*step+.28*c.tuck,dir*turn*half+roll*(1-run)+.145*d,-.192*d*pace);
    }
  };
}

function buildPoles(part,body,face){
  const bridge=part(body,({poly})=>{
    for(const d of sides)poly(d<0?red:blue,[0,0,d*.64,.018,d*1.31,.422,d*1.413,.799,
      d*.61,.797,d*.379,.611,0,.607],-.396,.792);
  });
  const twins=sides.map(d=>{
    const boot=part(body,({poly})=>{
      poly(blue,[-.36,-.202,.33,-.202,.141,.107,-.199,.167],-.177,.354,0,0,0,half);
    },d*.49,.202);
    const arm=part(bridge,({poly,box})=>{
      const color=d<0?red:blue;
      poly(color,[-.428*d,-.063,.352*d,-.313,.516*d,.152,.516*d,1.733,-.367*d,1.733,
        -.367*d,.272],-.438,.872);
      box(color,d*.074,1.339,.498,.885,.87,.217);
    },d*.924,.717);
    const head=part(arm,({box})=>box(gold,0,0,0,1.04,1.04,.641));
    head.name=d<0?'north':'south';
    const act=face(head,1.04,.329,head.name);
    return {d,boot,arm,head,act};
  });
  return (t,k,p,m,w,c)=>{
    const wind=k==='wind',fire=k==='strike',rest=k==='recover',stun=k==='stun';
    // One notices Pip, then the other. They lean apart under tension,
    // snap cheek to cheek on the hit frame, and pry themselves loose.
    const lift=wind?beat(p,0,.182,.24,.419):0;
    const charge=wind?ease((p-.194)/.437):fire?1-ease(p/FIELD.snap):0;
    const smack=fire?ease(p/FIELD.snap):rest||stun?1-ease((p-.245)/.222):0;
    const pop=(rest||stun)?beat(p,.343,.523,.531,.772):0;
    const rattle=wind?beat(p,.536,.793,.965,1)*sin(58*p):0;
    const spring=fire?recoil(ramp((p-FIELD.snap)/(1-FIELD.snap)),1.5):0;
    const step=m*sin(t*14);
    // Keep the cutout broad and both expressions visible on cross-court shots.
    bridge.rotation.set(-.103*charge+.21*smack-.26*spring-.178*pop,
      -c.yaw+.451*sin(c.yaw),.043*step+.065*sin(3*t)*(1-smack)-.08*lift+.193*spring);
    bridge.position.y=.261+.056*Math.abs(step)+.22*pop+.257*c.tuck-.057*charge;
    for(const {d,boot,arm,head,act} of twins){
      const north=d<0,peek=north?lift:wind?beat(p,.162,.343,.375,.622):0;
      const tilt=d*(-.084-.154*charge+.428*smack-.168*pop+.017*rattle-.081*peek);
      arm.rotation.z=tilt;
      head.rotation.set(-.194-.193*peek+.17*smack,-d*(.097+.217*charge-.097*smack),-tilt+d*(.069+.147*peek)*(1-smack));
      head.position.set(d*.068,1.367+.206*peek-.062*d*charge+.022*rattle,
        .794+.174*peek-.134*d*charge+.157*smack);
      head.scale.y=1+.105*peek+.113*spring;
      act(smack>.5?(fire?'shock':'dazed'):pop>.3?'shock':charge>.62?
        (north?'chuckle':'grit'):'idle');
      boot.position.y=.205+.174*max(0,d*step)+.145*c.tuck;
      boot.position.z=.195*d*step+.093*smack;
      boot.rotation.set(-d*.388*step,.146*d,d*(-.18*charge+.317*pop));
    }
  };
}

function buildBonk(part,body,face){
  part(body,({drum})=>{
    drum(ink,0,.043,0,.786,.84,.086,8);
    drum(blue,0,.134,0,.84,.816,.103,8);
    drum(red,0,.25,0,.782,.696,.213,8);
    drum(red,0,.425,0,.695,.495,.141,8);
    drum(red,0,.551,0,.495,.495,.114,8);
  });
  const spring=part(body,({add})=>{
    const curve=[];
    for(let i=0;i<=50;i++){
      const a=i*PI/10;
      curve.push(new THREE.Vector3(.354*cos(a),i/50,.354*sin(a)));
    }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve),30,.112,5,false),blue,0,0,0);
  },0,.548);
  const head=part(body,({box,drum,poly})=>{
    box(gold,0,0,0,1.126,1.126,1.126);
    // Crimp the last coil under the chin. A black striking cap and the
    // forked tail keep the two ends distinct through the head swing.
    drum(ink,0,-.597,0,.405,.509,.144,8);
    drum(red,-.779,0,0,.36,.384,.498,8,0,0,half);
    drum(red,-1.207,0,0,.534,.617,.479,8,0,0,half);
    drum(ink,-1.493,0,0,.624,.594,.149,8,0,0,half);
    poly(red,[.515,.379,.94,.373,1.257,.242,1.429,.047,1.19,-.153,.97,-.073,.788,-.072,.515,-.265],-.349,.698);
  });
  const claw=part(head,({poly})=>{
    for(const d of sides)poly(red,[-.079,.195,.138,.113,.39,-.184,.568,-.66,.465,-.66,.212,-.35,-.033,-.226],.208*d-.143,.286);
  },1.2,.08);
  const act=face(head,1.126);
  head.rotation.order='YXZ';
  // Shear along the spring's axis to keep both ends attached during the swing.
  spring.name='spring';
  spring.matrixAutoUpdate=false;
  return (t,k,p,m,w,c)=>{
    const strike=k==='strike'||k==='dash', recover=k==='recover';
    // Rebound, blink at the crowd, strain against the spring, then break loose.
    const stuck=recover?1-ease((p-.517)/.167):0;
    const daze=recover?beat(p,0,.138,.336,.507):0;
    const pull=recover?beat(p,.34,.497,.533,.651):0;
    const pop=recover?beat(p,.553,.677,.696,.915):0;
    const ring=recover?recoil(ramp((p-.663)/.337),1.5):0;
    // The spring stretches before the hammer's heavy end swings through at .61.
    const hit=strike?ease((p-.232)/.37):stuck;
    const flight=strike?beat(p,0,.246,.304,.599):0;
    const quiver=sin(p*66)*pull;
    // A parried hammer goes slack. The cap drops and rocks on its coil
    // while the face turns to the crowd, then springs back up to idle.
    const slack=k==='stun'?1-ease((p-.62)/.38):0;
    const nod=slack*sin(p*PI*4)*(1-p);
    const free=1-max(w,hit,flight);
    const sway=(.047*sin(t*3.4)+.086*m*sin(t*11))*free;
    const ang=sway-.532*w+hit*1.17-.655*flight-.718*daze-.243*pull-.386*pop+.376*ring+.055*quiver+.49*slack+.21*nod;
    const y=2.285+free*(.061*sin(t*4.9)+.125*m*sin(t*12))-w*.747-hit*.566
      +.334*flight+.321*daze+.111*pull+.413*pop+.244*ring-.418*c.tuck-.64*slack+.16*nod;
    head.position.set(-.231*hit+.119*w,y,.04+hit*.898-.198*flight-.284*pop-.357*daze-.151*pull);
    claw.rotation.z=-.298*w+.332*hit+.182*quiver-.413*ring-.352*pop-.34*slack;
    const yaw=-.17+.288*w+1.03*hit+.223*flight;
    const look=c.yaw+(recover?.86:yaw);
    const glance=recover||slack?Math.atan2(sin(look),cos(look)):0;
    head.rotation.set(-.13+.21*hit-.176*flight-.676*daze-.408*pull-.254*pop-.46*slack,
      yaw-glance*(.86*daze+.52*pull+.86*slack),ang);
    const dx=.52*sin(ang);
    spring.matrix.set(1,head.position.x+dx*cos(head.rotation.y),0,0,
                      0,y-.47*cos(ang)-.548,0,.548,
                      0,head.position.z-dx*sin(head.rotation.y)-.52*sin(head.rotation.x),1,0,
                      0,0,0,1);
    spring.matrixWorldNeedsUpdate=true;
    act(daze>.16?'dazed':pull>.2?'grit':hit>.87||pop>.12?'shock':flight>.28?'smug':w>.55?'angry':'idle');
  };
}

// Broad transparent-looking cuts in solid colour. Each crystal edge
// spins on the same axle as the blade, with no extra draw or glow pass.
function iceBlade({drum,poly},teeth,r){
  const rim=[];
  for(let i=0;i<teeth;i++){
    const a=i*2*PI/teeth,b=a+3.6/teeth;
    rim.push(.69*r*cos(a),.69*r*sin(a),r*cos(b),r*sin(b));
  }
  poly(snow,rim,0,.21,-.105,0,0,half);
  drum(ink,0,0,0,.744,.744,.22,teeth,0,PI/teeth,half);
  drum(glacier.blue,0,0,0,.602,.602,.24,teeth,0,PI/teeth,half);
  drum(glacier.red,0,0,0,.31,.31,.346,6,0,0,half);
}

function buildSaw(part,body,face,element){
  const frozen=element==='frost';
  const {red,blue,gold}=frozen?glacier:classic;
  // Dasher is a sprinter. His wheels sit on a narrow waist, crest and
  // boot blades rake back, and the feet disappear as he folds into a roll.
  const hull=part(body,({drum,box})=>{
    drum(red,0,-.24,0,.438,.785,.608,8);
    drum(red,0,.267,0,.785,.538,.411,8);
    drum(ink,0,.492,0,.532,.482,.064,8);
    for(const s of sides){
      box(blue,s*.811,.133,0,.373,.44,.54);
      drum(blue,s*1.246,.133,0,.19,.19,.66,8,0,0,half);
    }
  });
  const head=part(hull,({box,poly})=>{
    box(gold,0,0,0,.806,.806,.806);
    if(frozen){
      // One swept fin, broad enough to read above the wheels edge-on.
      poly(blue,[-.293,.353,.476,.68,.92,.927,.448,.331],-.168,.336,0,0,0,half);
      poly(ice,[-.293,.353,.476,.68,.92,.927,.479,.869],-.168,.336,0,0,0,half);
    }
  },0,.873,.138);
  const act=face(head,.806);
  const wheels=sides.map(d=>{
    const leg=part(hull,({box,shell})=>{
      box(red,0,-.21,0,.243,.505,.267,0,0,.218*d);
      shell([[-.579,.19,.408,blue,.115],[-.44,.193,.383,blue,.088],[-.306,.133,.237,blue,-.022]]);
      if(frozen)box(snow,0,-.621,.102,.109,.101,.904);
    },.339*d,-.47);
    const blade=part(hull,({drum,poly})=>{
      if(frozen)return iceBlade({drum,poly},9,1.099);
      drum(gold,0,0,0,.914,.914,.135,20,0,0,half);
      drum(blue,0,0,0,.267,.267,.283,8,0,0,half);
      for(let i=0;i<18;i++){
        const a=i*PI/9,pts=[];
        for(const [x,y] of [[-.181,.837],[.088,1.099],[.147,.84]])pts.push(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a));
        poly(gold,pts,0,.114,-.057,0,0,half);
      }
    },1.603*d,.133);
    return {leg,blade,d};
  });
  return (t,k,p,m,w,c)=>{
    const roll=k==='strike'||k==='dash'||k==='spin', recover=k==='recover';
    const rev=k==='wind'?p*p:roll?1+2*p:recover?1-(1-p)**4:0;
    const brake=recover?1-ease(p/.42):0;
    const skid=recover?recoil(p,1.5):0;
    const tuck=recover?1-ease((p-.246)/.433):max(+roll,ease((w-.32)/.6),c.tuck);
    const drive=roll?ease(p/.09):brake;
    const ready=roll?1-drive:w;
    const loose=1-tuck;
    hull.position.y=1.07+loose*(.033+.047*Math.abs(sin(t*10))*m+.018*(1+sin(t*4)))+.073*Math.abs(skid);
    hull.rotation.x=-.176*ready+.286*drive-.61*skid;
    head.rotation.set(-.179+.067*ready-.194*drive+.229*skid,
      -.123*sin(t*3)*loose+.488*skid,.108-.24*ready+.42*skid);
    head.position.y=.873-.104*ready+.108*drive;
    act(recover&&p<.47?'shock':recover&&p<.74?'dazed':drive>.24?'wink':ready>.54?'grit':'idle');
    for(const {leg,blade,d} of wheels){
      leg.rotation.x=d*.462*sin(t*12)*m*loose+.917*skid*d;
      leg.position.y=-.492+.514*tuck+.11*Math.abs(sin(t*12))*m*loose;
      leg.scale.y=1-tuck*.72;
      blade.position.x=d*(1.603+.147*ready-.158*drive);
      blade.position.y=.133-.094*tuck;
      blade.rotation.set(t*1.79+rev*4*PI,d*.205*loose,d*(.285*ready-.087*drive+.317*skid),'ZXY');
    }
  };
}

function buildMimic(part,body,face){
  const jaw=part(body,({box,drum})=>{
    box(gold,0,-.264,0,1.585,.53,1.321);
    box(ink,0,0,0,1.448,.025,1.191);
    for(let i=-1;i<=1;i++)drum(red,.358*i,.182,.435,.203,0,.387,4,0,PI/4);
  });
  const lid=part(jaw,({box,drum})=>{
    box(gold,0,.276,.66,1.585,.553,1.321);
    box(ink,0,0,.66,1.448,.024,1.191);
    for(let i=0;i<4;i++)drum(red,.354*(i-1.5),-.17,1.104,0,.201,.379,4,0,PI/4);
  },0,0,-.66);
  const mask=joint(lid,0,.109,1.327);
  const act=face(mask,1.245,0);
  const legs=[];
  for(const d of sides)for(const f of sides){
    const leg=part(jaw,({box})=>{
      box(blue,.173*d,0,0,.402,.162,.181);
      box(blue,.378*d,-.194,0,.173,.477,.187,0,0,.259*d);
      box(blue,.447*d,-.437,0,.324,.129,.261);
    },.648*d,-.292,.423*f);
    legs.push({leg,sign:d*f,d});
  }
  return (t,k,p,m,w,c)=>{
    const strike=k==='strike'||k==='dash',recover=k==='recover';
    const leap=strike?beat(p,0,.177,.423,.867):0;
    const bite=strike?ease((p-.32)/.129):recover?1-ease((p-.428)/.34):0;
    const open=strike?1-bite:w;
    const rattle=recover?pulse(p,.134,.452)*sin(40*p):0;
    const jerk=recover?beat(p,.502,.729,.746,.941):0;
    const free=1-open-bite;
    const gape=(.641+.071*sin(t*5))*free+1.17*open+.031*bite+.088*Math.abs(rattle)+.265*jerk;
    jaw.position.set(.084*rattle,.798+.045*Math.abs(sin(t*14))*m-.113*w+.216*leap+.115*jerk,.689*leap+.175*bite);
    jaw.rotation.set(.086*leap+.1*bite,-.065*rattle,.05*rattle);
    lid.rotation.x=-gape-.151*c.tuck;
    // A bite pinches the eyes. Leave enough room above them for a wide
    // double take without drawing beyond the yellow lid.
    mask.position.y=.109+.092*bite;
    mask.scale.y=.777+.077*open-.336*bite;
    act(jerk>.24?'shock':recover?'dazed':bite>.36?'grit':open>.41?'angry':'idle');
    for(const {leg,sign,d} of legs){
      leg.rotation.x=sign*(m*.478*sin(t*16)+leap*.461+.958*rattle-.597*c.tuck);
      leg.rotation.z=d*(.309*w-.237*leap+.32*bite+.471*c.tuck);
      leg.position.y=-.292+.114*max(0,sign*sin(t*16))*m+.167*max(0,sign*rattle);
    }
  };
}

function buildRotor(part,body,face){
  // Keep the imp's broad red fairing and tiny hanging gold boots. The
  // head swivels independently while the heels point down the track.
  const rig=joint(body);
  const head=part(rig,({poly,drum,box})=>{
    poly(red,[-1.04,0,-.72,.69,.72,.69,1.04,0,.72,-.69,-.72,-.69],-.61,1.22);
    box(gold,0,0,.602,1.16,1.16,.15);
    drum(red,0,.88,0,.153,.119,.42,4);
  });
  const mood=face(head,1.14,.683);
  const rotor=part(head,({box,drum})=>{
    box(blue,0,0,0,3.72,.139,.329);
    box(blue,0,0,0,.329,.139,3.72);
    for(const d of sides){
      box(gold,d*1.92,0,0,.141,.149,.332);
      box(gold,0,0,d*1.92,.332,.149,.141);
    }
    drum(blue,0,.047,0,.243,.171,.23,6);
  },0,1.067,0);
  rotor.name='propeller';
  const hips=joint(rig);
  const boots=sides.map(d=>part(hips,({box,shell})=>{
    box(red,0,-.207,0,.21,.533,.22);
    shell([[-.949,.228,.368,gold,.133],[-.714,.239,.379,gold,.133],
      [-.635,.21,.329,gold,.101],[-.61,.21,.211,gold],[-.426,.235,.214,gold]]);
  },.377*d,-.567,0));
  return (t,k,p,m,w,c)=>{
    const wind=k==='wind',pass=k==='strike',down=k==='recover'||k==='stun';
    const bank=c.swing||1;
    const ready=wind?ease(p/.6):0;
    const lift=wind?beat(p,.18,.52,.81,1):0;
    const kick=pass?1:wind?ease((p-.74)/.26):down?1-ease(p/.18):0;
    const flop=down?pulse(p,.18,.61):0;
    const bob=sin(5.43*t)*(1-max(ready,kick,flop));
    rig.position.y=1.61+.093*bob-.106*kick-.612*flop-.087*c.land;
    head.rotation.set(-.15-.191*lift+.12*m+.217*flop,
      -c.yaw+.68*sin(c.yaw)+.257*bank*flop,
      .066*bob+bank*(.235*lift-.233*kick+.256*flop)+.37*(down?recoil(p):0),'YXZ');
    rotor.rotation.set(-.122,c.travel||t*7,.071*bob+.352*flop*sin(18*t));
    hips.rotation.y=-.48*sin(c.yaw)*(1-kick);
    for(let i=0;i<2;i++){
      const d=sides[i],boot=boots[i];
      const scissor=d*(.34*sin(9*t)+.16)*(1-max(ready,kick,flop));
      boot.rotation.set(scissor+.33*m-1.33*lift-.59*kick-1.42*flop,
        .1*d+.44*d*flop,d*(.067+.31*lift+.17*kick+.41*flop));
    }
    mood(down?'dazed':pass?'manic':wind?(p<.5?'wink':'grit'):'idle');
  };
}

function buildWizard(part,body,face){
  // The robe is a hanging bell. A clapper below the flared red rim
  // and two cupped mitts cue the ring even when Pip is across the room.
  const robe=part(body,({drum,poly})=>{
    drum(gold,0,-.347,.32,.111,.282,.217,6);
    drum(gold,0,-.087,.32,.282,.127,.305,6);
    drum(ink,0,.089,0,.974,.992,.121,8,0,PI/8);
    drum(red,0,.227,0,.991,.821,.158,8,0,PI/8);
    drum(blue,0,.703,0,.828,.371,.798,8,0,PI/8);
    drum(blue,0,1.198,0,.381,.669,.197,8,0,PI/8);
    drum(ink,0,1.31,0,.617,.617,.048,8,0,PI/8);
    // The four-point star on the belfry sits flush with this bell, too.
    poly(gold,[0,.332,.074,.075,.249,0,.074,-.075,0,-.332,-.074,-.075,-.249,0,-.074,.075],
      .563,0,0,.703,-.487);
  });
  const head=part(robe,({box,drum,add})=>{
    box(gold,0,0,0,.871,.871,.871);
    drum(red,0,.478,0,.962,.92,.151,8);
    drum(ink,0,.611,0,.574,.528,.164,8);
    // Lean each section by shifting its top ring. The elbow stays sealed.
    for(const [x,y,w,r,h,shift] of [[0,.689,.534,.266,.487,.16],[.16,1.176,.266,0,.238,.58]]){
      const section=new THREE.CylinderGeometry(r,w,h,7);
      const v=section.attributes.position;
      for(let i=0;i<v.count;i++)if(v.getY(i)>0)v.setX(i,v.getX(i)+shift);
      add(section,red,x,y+h/2,0);
    }
  },0,1.722,.048);
  const act=face(head,.871);
  const hands=sides.map(d=>part(robe,({shell,box})=>{
    shell([[-.322,.198,.183,ink],[-.184,.257,.241,ink],
      [.183,.286,.254,red],[.317,.218,.19,red]]);
    box(red,-d*.179,-.024,.244,.25,.281,.21,0,0,-d*.29);
  },1.149*d,1.107,.278));
  return (t,k,p,m,w,c)=>{
    const gate=c.mode==='gate', strike=k==='strike', recover=k==='recover';
    const clap=strike?ease(p/.219):recover?1-ease((p-.277)/.365):0;
    const pop=strike?beat(p,.239,.428,.465,.99):0;
    const recoilY=recover?recoil(p,1.42):0;
    const raise=max(w*(1-clap),clap);
    const sweep=strike?1-clap:w;
    const wobble=recover?beat(p,.15,.358,.474,.911):0;
    // The bell floats as one piece. Its brim and detached hands trail the sway.
    const drift=1-max(sweep,clap,c.tuck), hover=t*3.12;
    robe.position.set(.097*sin(hover*.5)*drift,
      .229+sin(hover)*.091*drift+.282*sweep+.153*pop,.045*cos(hover)*drift);
    robe.rotation.set((.087*m+.036*cos(hover))*drift+.139*clap-.193*pop,
      .115*sin(hover*.5-.63)*drift,.076*recoilY+.067*cos(hover*.5)*drift);
    head.rotation.set(-.425-.175*sweep-.23*clap-.165*pop,-.134*sin(t*1.56)*drift,
      -.152+.187*clap+.318*recoilY-.098*cos(hover*.5-.5)*drift);
    act(wobble>.32?'dazed':clap>.62?'shock':sweep>.62?'smug':'idle');
    for(let i=0;i<2;i++){
      const d=sides[i],h=hands[i];
      const gap=gate ? .74:.292;
      h.position.set(d*(1.149+.309*sweep-(1.149-gap)*clap+.094*pop+.173*wobble),
        1.157+1.017*sweep+.039*clap+.112*sin(hover-.98+d*.732)*(1-raise)-.206*pop+d*.179*recoilY+.286*c.tuck,
        .345+.854*clap+.16*sweep+.223*pop);
      h.rotation.set(sin(t*1.985)*.313*(1-raise),.177*d*(1-clap),d*(.335+.675*sweep)*(1-clap)+d*wobble*PI*2);
    }
  };
}

function buildBruiser(part,body,face){
  const arm=new THREE.Vector3(),unwind=new THREE.Quaternion();
  // Four triangular flaps meet at one point. Open the same hinges into a sliding net.
  const chest=part(body,({box})=>{
    for(const d of sides){
      box(red,0,0,.779*d,1.864,.175,.31);
      box(red,d*.779,0,0,.31,.175,1.256);
    }
    box(0xa21831,0,-.07,0,1.26,.042,1.26);
  });
  const head=part(chest,({box})=>box(gold,0,0,0,.775,.775,.775),0,.349,0);
  const act=face(head,.775);
  head.rotation.order='YXZ';
  const wings=[];
  for(let i=0;i<4;i++){
    const corner=joint(chest);
    corner.rotation.y=i*half;
    wings.push(part(corner,({poly})=>{
      poly(red,[-.929,0,.929,0,0,-2.052],-.049,.098);
    },0,-.049,.914));
  }
  const limbs=sides.map(d=>{
    const shoulder=joint(chest,d*.759,-.281,0);
    const stem=part(shoulder,({drum})=>{
      drum(red,d*.297,0,0,.234,.234,.806,5,0,0,half);
    });
    const fist=part(shoulder,({drum})=>{
      drum(blue,0,0,0,.516,.516,.42,6,0,0,half);
    },.819*d);
    fist.name=d<0?'jabGlove':'hookGlove';
    // The cuff locks over the blue fist on the first guarded frame.
    // Swap the baked shape so the glove still takes one draw and stays
    // a single piece during the final knockout.
    const bare=fist.geometry;
    const cuff=shape('crown-cuff/'+d,({drum})=>{
      drum(blue,0,0,0,.564,.564,.56,6,0,0,half);
      drum(ink,d*.08,0,0,.602,.602,.245,6,0,0,half);
      drum(ice,d*.08,0,0,.612,.612,.142,6,0,0,half);
      drum(ink,d*.31,0,0,.563,.563,.095,6,0,0,half);
      drum(ice,d*.376,0,0,.467,.467,.053,6,0,0,half);
      drum(blue,d*.409,0,0,.32,.32,.059,6,0,0,half);
    });
    const foot=part(chest,({drum})=>{
      drum(red,0,-.079,0,.146,.21,.249,5);
      drum(gold,0,-.523,0,0,.174,.682,4);
    },.341*d,-1.349,0);
    return {d,shoulder,stem,fist,foot,bare,cuff};
  });
  return (t,k,p,m,w,c)=>{
    const {mode,anger,roar,tuck}=c, recover=k==='recover';
    // Hit-stop holds the wince at age zero. The second beat can continue
    // from a caught hook into its opening, but never through the next tell.
    const age=c.duetAge;
    const duet=age>=0&&age<.42&&c.echo<0&&(k==='idle'||recover&&mode!=='flat'||
      c.deflected&&(k==='jab'||k==='hook'));
    const crush=duet?1-ease((age-.021)/.07):0;
    const spring=duet&&!c.reduce?beat(age,.021,.13,.158,.314):0;
    const settle=duet&&!c.reduce?beat(age,.265,.333,.34,.42):0;
    const press=(c.reduce?.36:1)*crush+.23*settle;
    const jolt=press+spring;
    // A caught punch is spent, but a second punch may still follow. Fold
    // the striking arm up and back without moving the upcoming attack.
    const blocked=c.deflected&&(k==='jab'||k==='hook')?ease((c.time-c.deflectAt)/.057):0;
    const recoilArm=blocked*(1-ease((p-.74)/.26));
    const jab=k==='jab'||k==='strike'?pulse(p,JAB.start,JAB.end)*(1-blocked):0;
    const hook=k==='hook'?pulse(p,HOOK.start,HOOK.end)*(1-blocked):0;
    const firing=max(jab,hook);
    const cock=mode==='hook'||k==='hook'?1:-1;
    const loading=k==='wind'&&(mode==='jab'||mode==='hook');
    const load=loading?ease(p/.51):k==='jab'||k==='hook'?1-ease(p/(cock<0?JAB.start:HOOK.start)):
      mode==='spin'||mode==='flat'?0:w;
    const follow=recover&&(mode==='hook'||mode==='jab')?pulse(p,.224,.54):0;
    const coil=mode==='spin'&&k==='wind'?w:k==='spin'?1-(c.crown&&!c.reduce?uncoil(p):ease(p/.18)):0;
    const spin=k==='spin'?pulse(p,.14,.874):0;
    const flat=k==='flat' ? .64+.36*ease(p/.145):k==='wind'&&mode==='flat' ? .64*w:
      recover&&mode==='flat'?1-ease((p-.168)/.376):0;
    const refold=recover&&mode==='flat'?beat(p,.411,.574,.603,.94):0;
    const count=c.echo;
    const bound=k==='bound'?sin(PI*min(1,p/.84)):0;
    const clap=count>=0?beat(count,.73,.983,1.014,1.23):0;
    const lift=count>=0?beat(count,.008,.59,.74,.976):0;
    const flop=recover&&mode==='spin'&&count<0?pulse(p,.263,.571):0;
    const reel=recover&&mode==='spin'?recoil(p,2.19):0;
    const inhale=k==='roar'?beat(p,0,.143,.182,.358):0;
    const shake=roar*sin(38*t);
    // Wind the arms wide, then throw both fists up on the shockwave.
    const cheer=k==='roar'?beat(p,.528,.67,.729,.893):0;
    const free=1-max(load,coil,spin,flat,roar,firing);
    const stomp=m*Math.abs(sin(t*5));
    chest.position.y=2.147+.064*stomp-.123*load-.23*spin-1.889*flat-(.267-.119*anger)*flop+.075*follow+
      .255*sin(PI*flop)+.495*sin(PI*flat)+.142*refold+.313*roar-.194*inhale+.044*shake;
    const turn=k==='spin'?(6+2*anger)*PI*ease(p):0;
    // Retract the shoulder on the loaded side. Drive it through the
    // centerline on release while the head tracks the promised strike.
    const twist=(cock>0?.72:-.51)*load+.57*jab-(.15+.78*ease(p/HOOK.end))*hook;
    chest.rotation.set(.068*(1-flat)+.127*firing-.185*roar+.1*inhale-.19*recoilArm+.11*spin,
      -1.594*coil+twist+turn+.174*reel,
      (cock>0?-.07:-.17)*load+1.454*flop+.074*shake+.146*follow+.21*recoilArm*cock+.137*spin);
    chest.scale.set(1-.265*flat+.128*roar,1-.764*flat+.087*roar,1-.265*flat);
    for(const flap of wings)flap.rotation.x=.461-2.032*flat-.094*roar;
    // Keep the head looking down the lane while the pyramid spins independently.
    // On Unfold the face hinges up to become the centre tile of the sliding net.
    const size=1.132+.178*anger+.147*roar+.082*cheer+.219*flat;
    const bank=.5*(1-cos(c.yaw));
    const pitch=-.382-.79*bank-.126*anger+.112*refold;
    head.position.y=.498-.049*load+.111*anger+.133*roar-.074*inhale+.079*flat;
    head.scale.setScalar(size);
    head.rotation.set(pitch*(1-flat)-1.47*flat-.068*roar+.03*shake,
      -.96*twist+.11*follow+1.51*coil-turn-(.676+.39*recoilArm)*sin(c.yaw),
      .052*sin(3*t)*free+.211*flop+.244*reel-.226*follow);
    if(bound){
      const tilt=Math.sign(c.yaw)*bound;
      chest.rotation.z+=.29*tilt;
      chest.rotation.x+=.14*bound;
      head.rotation.z-=.41*tilt;
      head.rotation.x-=.19*bound;
      head.rotation.y-=.38*c.yaw*bound;
    }
    // The head faces the audience while the gloves describe the spin.
    // Wait for yaw to lock before blending through a possible ±π seam.
    if(c.crown&&mode==='spin'){
      const faceOn=k==='wind'?ease((p-.51)/.26):k==='spin'?1:
        recover?1-ease(p/(count>=0?.23:.13)):0;
      head.rotation.x+=(-.65-head.rotation.x)*faceOn;
      head.rotation.y+=(-chest.rotation.y-c.yaw+.25*sin(c.yaw)-head.rotation.y)*faceOn;
      head.position.y+=.14*faceOn;
    }
    if(k==='bow'){
      const nod=beat(p,.12,.34,.47,.73);
      chest.rotation.x+=.58*nod;
      chest.position.y-=.34*nod;
      chest.position.z=.33*nod;
    }else chest.position.z=0;
    // The chorus folds the hinged panels back into a pyramid.
    // The head pops into place on the high D.
    const repair=k==='bow'&&c.triangle&&!c.reduce&&t<.76;
    const down=repair?1-ease((t-.065)/.29):0;
    const loose=repair?1-ease((t-.23)/.22):0;
    if(repair){
      const up=beat(t,.105,.26,.31,.44),pop=beat(t,.358,.492,.514,.623);
      chest.position.y+=.27*up-1.26*down;
      chest.rotation.x-=.068*down;
      for(const flap of wings)flap.rotation.x-=2.032*(1-ease((t-.163)/.238));
      head.position.y+=.57*pop-.12*down;
      head.rotation.z+=.34*(1-ease((t-.298)/.215))-.19*pop;
      head.scale.multiplyScalar(1+.15*pop-.086*beat(t,.515,.544,.553,.692));
    }
    const marquee=k==='marquee',bar=p*8;
    const call=marquee?beat(bar,3.62,4.16,4.58,5.6):0;
    const answer=marquee?beat(bar,5.35,5.86,6.02,6.65):0;
    if(marquee){
      chest.rotation.z=.072-.147*call+.098*answer;
      chest.rotation.y=-.14+.375*call-.276*answer;
      head.rotation.y-=chest.rotation.y*.9;
      head.rotation.z=-.053+.11*call-.091*answer;
      chest.position.y-=.104*answer;
      head.scale.multiplyScalar(1.057);
    }
    if(count>=0){
      // Conduct with both hands, then crack the stage on the downbeat.
      chest.position.y+=.19*lift-.397*clap;
      chest.rotation.x+=.28*clap;
      chest.scale.y*=1+.052*lift-.15*clap;
      head.rotation.z+=.143*lift;
    }
    chest.position.x=0;
    if(duet){
      // Pitch the pyramid along the shot without moving its floor anchor.
      // Open both shoulders toward the camera and let the head lag behind.
      const side=sin(c.duetYaw-c.yaw),ahead=cos(c.duetYaw-c.yaw);
      const bend=.32*spring-.13*press,open=-.68*sin(c.yaw)*jolt;
      chest.position.x=side*.48*spring;
      chest.position.z=ahead*.48*spring;
      chest.position.y+=.45*spring-.5*press;
      chest.scale.x*=1+.22*press;
      chest.scale.y*=1-.255*press+.118*spring;
      chest.scale.z*=1+.16*press;
      chest.rotation.x+=ahead*bend;
      chest.rotation.z-=side*bend;
      chest.rotation.y+=open;
      head.position.y+=.145*spring;
      head.scale.multiplyScalar(1+.173*jolt);
      head.rotation.x-=.77*ahead*bend;
      head.rotation.y-=.81*open;
      head.rotation.z+=side*bend-.18*spring;
    }
    if(repair&&t<.535)act(t<.26?'dazed':'shock');
    else if(duet&&age<.35)act(age<.052?'stun':age<.26?'shock':'dazed');
    else act(clap>.52?'bellow':lift>.23?'smug':call>.53?'wink':answer>.42?'grit':k==='bow'?'chuckle':roar>.16?'bellow':flop>.177||recoilArm>.05?'shock':refold>.17?'dazed':follow>.24?(c.deflected?'dazed':'smug'):
      anger>.45?'rage':spin>.42?'smug':firing>.15?'grit':load>.71&&cock>0?'wink':load>.71?'angry':'idle');
    for(const {d,shoulder,stem,fist,foot,bare,cuff} of limbs){
      fist.geometry=c.guarded?cuff:bare;
      const pull=load*(d===cock?1:-.72);
      // The costume is reused after the curtain. Quaternion blends can
      // rotate the unused axes too, so author the whole pose every time.
      shoulder.rotation.x=0;
      foot.rotation.y=0;
      shoulder.rotation.y=-d*(.102+.061*sin(t*4)*d*free-.566*pull+.501*inhale);
      shoulder.rotation.z=d*(.066+.104*sin(t*5+d)*free+.385*pull+
        .674*roar+.341*cheer+.068*shake+.245*anger*(1-max(flat,spin,coil,firing,roar))+.325*tuck-.371*follow+
        (d===cock?.91:-.36)*recoilArm);
      shoulder.rotation.z+=d*(.83*lift-1.347*clap);
      if(k==='bow'&&d>0&&c.triangle)shoulder.rotation.z+=.49;
      let stretch=1+.548*spin+.4*coil+.573*roar+.24*load-.318*inhale+.26*lift+.47*clap;
      if(k==='bow'&&d>0&&c.triangle)stretch+=.62;
      if(d===cock&&(loading||k==='jab'||k==='hook'||k==='strike')){
        // Solve the telescoping arm in shoulder space. Body twist must
        // never bend the jab or pull the hook away from the painted arc.
        const end=d<0?JAB.end:HOOK.end;
        const weight=loading?load:(1-blocked)*(1-ease((p-end)/(1-end)));
        punchPath(arm,d<0,loading?0:p).sub(chest.position)
          .applyQuaternion(unwind.copy(chest.quaternion).invert()).sub(shoulder.position);
        shoulder.rotation.y+=(Math.atan2(-d*arm.z,d*arm.x)-shoulder.rotation.y)*weight;
        shoulder.rotation.z+=(Math.atan2(d*arm.y,Math.hypot(arm.x,arm.z))-shoulder.rotation.z)*weight;
        stretch+=(1+(arm.length()-.788)/.716-stretch)*weight;
      }
      if(duet){
        shoulder.rotation.y*=1-jolt;
        shoulder.rotation.z=shoulder.rotation.z*(1-jolt)+d*(.87*spring-.41*press);
        stretch+=.41*spring+.23*press;
      }
      stem.scale.x=stretch;
      fist.position.x=d*(.788+.716*(stretch-1));
      fist.rotation.x=.384*pull*d+(k==='spin'?p*4*PI:0)+.543*roar;
      fist.scale.setScalar(1+.212*anger+.185*roar+(d===cock?.155*load+.113*firing:0));
      foot.rotation.z=d*(.452+.493*spin+.249*roar+.43*spring);
      foot.rotation.x=.503*m*d*sin(t*11)+spin*1.32+coil+.884*tuck+.531*reel*d;
      foot.position.y=-1.349+.21*load+.31*spin+1.198*flat+.132*m*max(0,d*sin(t*11))+.284*inhale+.24*press;
      if(repair){
        foot.position.y+=1.17*down;
        foot.rotation.z+=.87*d*down;
        shoulder.rotation.z+=d*(.31*down-(d>0?.49:0)*loose-.49*beat(t,.207,.29,.33,.48));
        stem.scale.x*=1-.999*loose;
        fist.position.x+=d*(d>0?.14:.61)*loose;
        fist.rotation.x+=d*2.35*loose;
      }
      if(marquee){
        const up=d>0?1-call:call;
        shoulder.rotation.z=d*(.39+up*.42+.2*answer+.07*sin(bar*PI+d));
        shoulder.rotation.y=-d*(.39+.39*up);
        fist.scale.setScalar(1.13+.094*up);
      }
    }
  };
}

function buildKick(part,body,face){
  const hip=part(body,({box})=>box(blue,0,0,0,.907,.29,.638));
  const head=part(hip,({box})=>box(gold,0,0,0,1.262,1.262,1.262),0,.744,0);
  const act=face(head,1.262);
  const legs=sides.map(d=>{
    const thigh=part(hip,({box,drum})=>{
      box(red,0,-.24,0,.228,.48,.229);
      drum(blue,0,-.456,0,.19,.19,.347,8,0,0,half);
    },d*.338,-.034);
    const shin=part(thigh,({box})=>box(red,0,-.202,0,.24,.442,.266),0,-.456);
    const boot=part(shin,({box,drum})=>{
      // A tapered toe cap over an eight-sided flared sole.
      drum(blue,0,-.249,.212,.496,.473,.158,8,0,PI/8);
      drum(red,0,-.102,.209,.437,.419,.187,8,0,PI/8);
      drum(red,0,.041,.209,.419,.327,.108,8,0,PI/8);
      box(red,0,.11,-.027,.545,.414,.453);
      box(red,0,.303,-.021,.7,.165,.64);
      box(blue,0,-.34,-.065,.53,.08,.22);
      for(let j=-1;j<2;j++)box(0x0e269c,0,-.334,.222+j*.219,.543,.024,.098);
    },0,-.433,0);
    boot.scale.set(.918,1,1.331);
    return {d,thigh,shin,boot};
  });
  return (t,k,p,m,w,c)=>{
    const strike=k==='strike'||k==='dash',recover=k==='recover';
    const flight=strike?sin(p*PI):0;
    const kick=strike?ease(p*4.1):recover?1-ease((p-.51)/.365):0;
    const squat=max(w*(1-kick),.842*c.tuck);
    const step=m*(1-kick)*(1-squat)*sin(t*11.45);
    const bounce=recover?Math.abs(recoil(p,1.86)):0;
    const scramble=recover?beat(p,.054,.223,.373,.518)*sin(p*37):0;
    hip.position.set(0,1.268-.319*squat*squat-.845*kick+.317*sin(PI*kick)+1.119*flight+.079*Math.abs(step)+.387*bounce,
      -.098*squat-.347*kick);
    hip.rotation.set(-.917*squat-.418*kick-.353*bounce,0,.075*scramble);
    head.rotation.set(-.11+.251*squat-.149*kick+.32*bounce,-.182*squat+.129*scramble,.09+.079*step+.234*squat);
    act(recover&&p<.49?'shock':recover&&p<.793?'dazed':kick>.38?'grit':squat>.8?'smug':'idle');
    for(const {d,thigh,shin,boot} of legs){
      const bend=.1+1.679*squat+.477*max(0,step*d);
      const lift=-.5*bend+(step*d)*.49-1.727*kick-.346*max(0,d*scramble);
      thigh.rotation.x=lift-hip.rotation.x;
      thigh.position.x=d*(.411+.056*squat+.044*kick+.063*bounce);
      shin.rotation.x=bend;
      boot.rotation.set(-lift-bend-1.515*kick,.143*d*(1-kick),.044*d*kick+.117*scramble);
    }
  };
}

function buildDrill(part,body,face){
  const shell=part(body,({box,drum})=>{
    box(red,0,0,0,1.81,1.108,1.312);
    drum(red,0,-.643,0,1.01,1.158,.238,4,0,PI/4);
    for(const d of sides){
      drum(blue,.975*d,.164,0,.298,.298,.259,8,0,0,half);
      drum(red,1.286*d,.164,0,.509,.509,.55,12,0,0,half);
    }
  });
  const head=part(shell,({box})=>box(gold,0,0,0,1.213,1.213,1.213),0,.354,.206);
  const act=face(head,1.213);
  const drills=sides.map(d=>{
    const pivot=joint(shell,1.286*d,.164,0);
    const bit=part(pivot,({drum})=>{
      drum(blue,0,0,.472,.192,.192,.432,8,half);
      drum(blue,0,0,.801,.375,.354,.391,8,half);
      drum(blue,0,0,1.454,.342,0,1.08,8,half);
      for(let i=0;i<3;i++){
        const r=.415-.117*i;
        drum(gold,0,0,.962+i*.327,r,r-.022,.089,8,half,0,i*.25);
      }
    });
    return {pivot,bit,d};
  });
  const legs=[];
  for(const d of sides)for(const f of sides){
    const leg=part(shell,({box,drum})=>{
      box(blue,.357*d,0,0,.768,.204,.205);
      drum(blue,.809*d,-.316,0,.104,.173,.686,4,0,PI/4,.312*d);
    },.712*d,-.663,.479*f);
    legs.push({leg,d,f});
  }
  return (t,k,p,m,w,c)=>{
    const strike=k==='strike',recover=k==='recover';
    const stuck=recover?1-ease((p-.558)/.269):0;
    const rise=strike?beat(p,.48,.69,.874,.992):0;
    const dig=strike?1-rise:max(w,stuck);
    const flail=recover?beat(p,0,.112,.456,.669)*sin(PI*p*11):0;
    const free=recover?beat(p,.602,.807,.824,.995):0;
    const walk=sin(14*t)*m*(1-dig), sway=.041*walk+.025*flail;
    shell.visible=!(strike&&p>=.18&&p<.69);
    shell.position.set(sway,1.35-.315*dig+.035*sin(4*t)*(1-dig)+.06*Math.abs(walk)+.174*free,0);
    head.rotation.set(-.111+.129*dig-.194*rise-.24*free,.101*walk,.044*sin(t*4)*(1-dig)+flail*.182);
    act(recover&&p<.624?'shock':free>.18?'dazed':rise>.51?'grit':dig>.53?'angry':sin(16*t)>.3?'chatter':'idle');
    const spin=k==='wind'?p*p*4*PI:strike?12*PI*p:0;
    for(const {pivot,bit,d} of drills){
      pivot.rotation.set(.273+.387*dig-.931*rise-.344*free,
        .133*d*(1-dig)-.105*d*sin(PI*dig)+.377*d*c.tuck,0,'YXZ');
      bit.rotation.z=d*(spin+.108*flail);
    }
    for(const {leg,d,f} of legs){
      const beat=d*f*walk;
      leg.rotation.set(.246*beat+.608*d*f*flail,-.119*d*f+.175*beat,
        d*(.368*dig+.146*max(0,beat)+.376*rise+.428*stuck*ease(p/.144)+.424*c.tuck)+f*.284*flail);
    }
  };
}

function buildWheel(part,body,face){
  const axle=.91;
  const tyre=part(body,({drum})=>{
    drum(red,0,0,0,.732,.732,1.058,12,0,0,half);
    for(const d of sides){
      drum(0xc11324,d*.533,0,0,.574,.574,.033,12,0,0,half);
      drum(red,d*.549,0,0,.477,.477,.048,12,0,0,half);
      drum(ink,d*.598,0,0,.223,.223,.126,8,0,0,half);
      for(let i=0;i<12;i++){
        const a=(i+.5)*PI/6;
        drum(gold,d*.306,.789*cos(a),.789*sin(a),.179,0,.24,4,a);
      }
    }
  },0,axle);
  const fork=part(body,({drum,box})=>{
    box(blue,0,1.002,-.257,1.517,.195,.608);
    for(const d of sides){
      drum(blue,.738*d,0,0,.178,.178,.203,8,0,0,half);
      drum(ink,.863*d,0,0,.109,.109,.077,8,0,0,half);
      box(blue,.713*d,.271,-.151,.167,.698,.213,-.48);
      box(blue,.713*d,.845,-.284,.188,.597,.231,.067);
      drum(blue,.774*d,1.083,-.256,.213,.213,.479,8,0,0,half);
    }
  },0,axle);
  const head=part(fork,({box})=>box(gold,0,0,0,1.086,1.086,1.086),0,1.51,-.179);
  const act=face(head,1.086);
  const brakes=sides.map(d=>{
    const arm=part(fork,({drum,box})=>{
      drum(ink,0,0,0,.134,.134,.106,8,0,0,half);
      box(blue,0,-.303,0,.166,.592,.185);
      box(red,0,-.587,0,.234,.223,.328);
      drum(red,.075*d,-.657,.04,.168,.168,.519,8,0,0,half);
    },d*1.035,1.083,-.256);
    return {arm,d};
  });
  return (t,k,p,m,w,c)=>{
    const wind=k==='wind',strike=k==='strike',bounce=k==='bounce',recover=k==='recover';
    const crash=recover?1-ease((p-.42)/.468):0;
    const squash=bounce?pulse(p,.208,.418):recover?pulse(p,.126,.336):0;
    const fling=wind?ease((p-.389)/.122):bounce?1-beat(p,0,.27,.43,.814):strike?1:crash;
    const brake=wind?beat(p,0,.265,.375,.483):bounce?beat(p,.14,.3,.412,.72):0;
    const snap=wind?beat(p,.438,.512,.54,.68):bounce?beat(p,.612,.82,.83,1):0;
    const drive=strike?ease(p/.11):bounce||recover?1-ease(p/.18):0;
    const flop=recover?recoil(p,1.73):0;
    const wiggle=.065*sin(t*5)*(1-max(brake,fling,crash))+flop*.426;
    // Spin in place as the brakes lift. Nine treads match the running pose.
    const rev=wind?ramp((p-.49)/.51)**2:0;
    tyre.rotation.x=c.travel/axle+1.5*PI*rev;
    fork.rotation.x=.088*m-.269*brake+.423*drive-.478*squash+.228*flop;
    fork.scale.y=1-.246*squash-.085*c.tuck;
    head.rotation.set(-.268-.70*fork.rotation.x-.149*brake,-.48*sin(c.yaw),wiggle+.102*fling-.327*crash*(1-drive));
    head.position.y=1.51+.025*cos(t*5)*(1-fling)-.071*brake+.042*snap;
    act(crash>.45?'dazed':squash>.32?'shock':brake>.45?'grit':drive>.47?'wink':rev>.08?'angry':'idle');
    for(const {arm,d} of brakes){
      arm.rotation.set(-.953+.793*brake-1.809*fling-.276*snap+.92*crash*(1-drive)+d*(wiggle+.209*c.tuck),
        .157*d,d*(.252-.863*fling+.48*crash*(1-drive)),'ZYX');
    }
  };
}

// The returning projectiles and the Bunker's held blades share the same profile.
const bladePaint=new THREE.MeshLambertMaterial({vertexColors:true});
export function makeBlade(element){
  const frozen=element==='frost';
  const g=shape(frozen?'bunker/ice':'bunker/disc',({drum,poly})=>{
    if(frozen)return iceBlade({drum,poly},12,1.05);
    const rim=[];
    for(let i=0;i<14;i++){
      const a=i*PI/7;
      rim.push(.884*cos(a),.884*sin(a),1.05*cos(a+.135),1.05*sin(a+.135));
    }
    poly(gold,rim,0,.16,-.08,0,0,half);
    drum(blue,0,0,0,.258,.258,.35,8,0,0,half);
  });
  return new THREE.Mesh(g,bladePaint);
}

function buildBunker(part,body,face,element){
  const frozen=element==='frost';
  const {red,blue,gold}=frozen?glacier:classic;
  // Bunker hunkers down into an armored box. Wide flat boots and high
  // side cheeks give him a different profile from the narrow Dasher.
  const hull=part(body,({shell,box})=>{
    shell([[-.66,.858,.619,ink],[-.48,1.067,.792,ink],
      [.201,1.138,.856,red],[.391,.947,.674,red]]);
    box(ink,0,.39,0,1.31,.142,1.156);
    for(const d of sides){
      box(blue,d*1.086,.078,0,.317,.445,.614);
      // The sloped shoulder plates keep the central pilot in a deep notch.
      box(red,d*.881,.467,-.091,.411,.616,1.201,.245,0,-d*.141);
      if(frozen)box(ice,d*.924,.776,-.012,.411,.094,1.201,.245,0,-d*.141);
    }
  });
  const head=part(hull,({box})=>box(gold,0,0,0,.917,.917,.917),0,.741,.119);
  const act=face(head,.917);
  const arms=sides.map(d=>{
    const shoe=part(body,({shell})=>{
      shell([[0,.439,.531,ink,.08],[.117,.463,.586,ink,.098],
        [.37,.438,.548,blue,.071],[.492,.321,.334,blue,-.061],[.733,.222,.26,red,-.114]]);
    });
    const arm=part(hull,({drum})=>{
      drum(blue,.344*d,0,0,.144,.189,.793,7,0,0,half);
      drum(blue,.698*d,0,0,.219,.219,.126,8,0,0,half);
    },d*1.016,.068,.082);
    const blade=makeBlade(element);
    blade.material=hull.material;
    body.add(blade);
    return {d,shoe,arm,blade};
  });
  return (t,k,p,m,w,c)=>{
    const strike=k==='strike',recover=k==='recover',wind=k==='wind';
    const plant=wind?ease(p/.437):strike?1:recover?1-ease((p-.244)/.537):0;
    const fire=strike?beat(p,0,.084,.126,.341):0;
    const wait=strike?beat(p,.173,.36,.697,1):0;
    const catchBack=recover?recoil(p,1.37):0;
    const step=m*sin(t*10)*(1-plant),rock=sin(t*3.76)*(1-plant);
    hull.position.set(.061*step,1.279+.036*rock-.258*plant+.107*fire+.134*Math.abs(catchBack),
      -.158*plant-.252*fire-.282*catchBack);
    hull.rotation.set(-.096*plant-.227*fire-.318*catchBack,.122*step,.092*catchBack);
    head.position.y=.815-.074*plant+.106*wait+.071*fire;
    head.rotation.set(-.25-.064*plant,-.413*sin(c.yaw)+.636*wait*sin(12*p),.069*rock+.307*catchBack);
    act(recover&&p<.38?'shock':recover&&p<.7?'dazed':wait>.43?'wink':wind&&p>.12?(p<.48?'grit':'angry'):'idle');
    for(const {d,shoe,arm,blade} of arms){
      shoe.position.set(d*(.561+.209*plant),.196*max(0,step*d)+.217*c.tuck,.123*d*(1-plant)+.148*step*d);
      shoe.rotation.set(.326*c.tuck,-d*(.203+.116*plant),-.193*d*c.tuck);
      arm.rotation.set(0,-d*(.366+.113*plant+.726*fire-.82*wait),-d*(.083+.448*wait-.278*catchBack));
      arm.scale.x=.802+.235*plant+.221*fire+.142*catchBack;
      blade.visible=!strike;
      blade.position.set(d*(1.696+.124*plant+.162*catchBack),1.06+.243*(1-plant)+.061*rock+.175*Math.abs(catchBack),
        .24+.183*(1-plant)-.419*catchBack);
      const rev=wind?2*p*p:recover?1-(1-p)**4:0;
      // Match the world clock of the detached disks, even for a second Bunker.
      blade.rotation.set(1.047*c.time+2*PI*rev,d*(.855-.515*plant+.322*catchBack),0,'YXZ');
    }
  };
}

function buildVault(part,body,face,element){
  const lava=element==='lava';
  const chest=part(body,({box,drum,poly})=>{
    // Recess the spine into the four square pods.
    box(ink,0,0,0,1.457,1.457,.76);
    drum(blue,0,-.854,0,.362,.766,.302,6);
    for(const d of sides){
      if(lava){
        // Swept fins repeat the rocket's tail even in profile. The
        // central notch keeps the head separate from both red tips.
        const x=1.016*d-.282,y=.102*d;
        poly(blue,[-.37,-.43,.47,-.43,.74,.72,-.068,.72,-.37,.217],0,.6,x,y,0,half,-.35*d);
        poly(red,[-.068,.72,.74,.72,.87,1.315,.338,1.315],0,.6,x,y,0,half,-.35*d);
      }
      else{
        drum(ink,.862*d,0,0,.311,.311,.221,6,0,0,half);
        drum(red,.974*d,0,0,.191,.191,.071,6,0,0,half);
      }
      for(const row of sides){
        box(blue,d*.39,row*.39,0,.736,.736,.98);
        box(ink,d*.39,row*.39,0,.603,.603,1.043);
        if(!lava)box(red,d*.39,row*.39,-.536,.394,.394,.086);
      }
    }
  });
  chest.name='vaultChest';
  const size=lava?.946:.838;
  const head=part(chest,({box})=>box(gold,0,0,0,size,size,size),0,1.133,.048);
  const act=face(head,size);
  const boots=sides.map(d=>{
    const foot=part(body,({box,poly,shell})=>{
      if(lava){
        // The long red heels are the fulcrum when the chest snaps back.
        shell([[0,.453,.737,ink,.087],[.132,.453,.737,ink,.087],
          [.32,.425,.702,red,.07],[.612,.39,.46,red,-.151],
          [.715,.366,.416,ink,-.14]]);
        // The staggered heels reach back under the same chest.
        box(blue,-.214*d,.887,-.065-.184*d,.536,1.014,.51,0,0,.619*d);
        return;
      }
      box(blue,-.107*d,.721,-.061,.417,.796,.421,0,0,.46*d);
      // The out-turned square toes echo the shape of the four pods.
      box(ink,0,.555,-.071,.577,.127,.536);
      box(ink,0,.066,.136,.67,.132,1.055);
      poly(red,[.373,.121,.314,.549,-.19,.549,-.255,.337,-.592,.26,-.65,.121],0,.65,-.325,0,0,half);
    });
    foot.name=d<0?'vaultBootL':'vaultBootR';
    return {d,foot};
  });
  // Local order is upper left, upper right, lower left, lower right.
  const ammo=[];
  for(let i=0;i<4;i++){
    const tip=part(chest,({drum,box})=>{
      drum(red,0,0,0,lava?.432:.343,0,.343,4,half,0,PI/4);
      // Each red square on the back empties with its matching corner.
      if(lava)box(red,0,0,-1.208,.447,.447,.113);
    },i%2 ? .39:-.39,i<2 ? .39:-.39,.659);
    tip.name='vaultTip'+i;
    ammo.push(tip);
  }
  return (t,k,p,m,w,c)=>{
    const strike=k==='strike',recover=k==='recover',wind=k==='wind';
    const seconds=p*SALVO.duration;
    const shot=min(3,Math.floor(seconds/SALVO.interval));
    const side=shot%2?1:-1;
    const dt=seconds-SALVO.interval*shot;
    const kick=strike?beat(dt,0,.061,.083,.295):0;
    const fall=recover?beat(p,0,.176,.266,.63):0;
    const brace=wind?ease(p/.568):strike?1:recover?1-ease((p-.46)/.467):0;
    const laugh=sin(t*11)*(1-.74*brace)+kick;
    const step=sin(t*(lava?7.5:10.48))*m*(1-brace);
    chest.position.set(.081*step-.066*kick*side,1.643+.017*brace+.058*Math.abs(step)+.066*kick-.234*fall,
      -.228*kick-.131*fall);
    chest.rotation.set(-.128-.202*brace-.16*kick+.272*fall+.06*c.tuck,0,
      (1-brace)*(.071*sin(t*3.5)+.103*step)+.185*side*kick+.092*fall);
    head.position.y=1.129+.052*laugh+.053*kick;
    head.rotation.set(-.162+.134*brace-.209*kick,-.477*sin(c.yaw),.108+.184*laugh+.292*side*kick-.442*fall);
    // Plant both heels, compress, and spring back onto the four fixed
    // release positions. The knees take the load without a hopping foot.
    const sit=lava&&wind?beat(p,.19,.51,.673,1):0;
    const spring=lava&&strike?beat(dt,.118,.197,.216,.313):0;
    if(lava){
      chest.position.y+=.155*(1-brace)-.409*sit-.331*kick+.127*spring;
      chest.position.z+=.132*sit-.196*kick+.119*spring;
      // Let the head throw back on the laugh while the shoulders
      // stay upright enough to see the remaining squares from behind.
      chest.rotation.x+=.284*sit+.207*kick+.096*spring;
      chest.rotation.z-=.143*side*kick;
      head.position.y+=.075+.104*kick;
      head.rotation.x-=.245*sit;
    }
    act(fall>.337?'dazed':strike&&seconds>1.426||recover&&p<.11?'shock':kick>.47?'chuckle':wind&&p>.44?'grit':'idle');
    for(const {d,foot} of boots){
      if(lava){
        const lift=max(0,d*step);
        foot.position.set(d*(.842+.167*brace),.263*lift+.203*c.tuck,
          -.046+d*(.127+.267*step+.172*brace));
        foot.rotation.set(-.214*lift+.286*c.tuck,d*(.219+.119*brace),0);
        foot.scale.y=1-.142*sit-.151*kick+.089*spring;
        continue;
      }
      const hop=d===side?kick:0;
      foot.position.set(d*(.698+.116*brace),.196*max(0,step*d)+.225*hop+.203*c.tuck,
        -.046+.118*step*d+.144*hop);
      foot.rotation.set(-.326*hop+.286*c.tuck,-.188*d,.091*d*hop);
    }
    for(let i=0;i<4;i++){
      const tip=ammo[i];
      const spent=strike&&seconds>=i*SALVO.interval;
      const reload=recover?ease((p-.262-i*.116)/.137):1;
      tip.visible=!spent&&reload>0;
      // Slide both ends of a lava pod together as the square fills.
      tip.scale.set(reload,reload,lava?1:reload);
      tip.position.z=.659-(lava?.3385:.167)*(1-reload)-.053*(1-brace);
    }
  };
}

// High Stepper holds the foot still while the body keeps moving. Fit the red
// struts between three animated pins instead of swinging the sole off its mark.
// Each arm is a rigid segment with an animated attachment at either end.
// The same construction pins the Walker's feet while the hips recoil.
function linkage(overlap=0){
  const up=new THREE.Vector3(0,1,0),delta=new THREE.Vector3();
  return (mesh,a,b)=>{
    delta.subVectors(b,a);
    mesh.position.lerpVectors(a,b,.5);
    mesh.scale.y=delta.length()+overlap;
    mesh.quaternion.setFromUnitVectors(up,delta.normalize());
  };
}

function buildPincer(part,body,face){
  const shell=part(body,({add})=>{
    const layer=(r,R,y,h,color)=>add(new THREE.CylinderGeometry(R,r,h,8)
      .rotateY(PI/8).scale(1.52,1,.99),color,0,y,0);
    layer(.61,.97,-.291,.462,red);
    layer(.97,.99,-.01,.10,ink);
    layer(1.034,.58,.354,.628,red);
  });
  const head=part(shell,({box})=>{
    box(ink,0,0,-.157,1.152,1.114,1.057);
    box(gold,0,0,0,1.03,1.03,.845);
  },0,.062,.602);
  const act=face(head,1.03,.43);
  const legs=[];
  for(const d of sides)for(let i=-1;i<=1;i++){
    const leg=part(body,({poly})=>{
      poly(gold,[-.07*d,.059,.379*d,.145,.656*d,.013,.848*d,-.69,.408*d,-.238,.021*d,-.196],-.163,.326);
    });
    legs.push({d,i,leg});
  }
  const arms=sides.map((d,i)=>{
    const arm=part(body,({box})=>box(blue,0,0,0,.435,1,.471));
    const wrist=joint(body);
    // The claw has two separate, toothed profiles. Canting the wrist
    // makes the negative space between the jaws read from above.
    const jaws=sides.map(s=>part(wrist,({poly,drum})=>{
      const width=s>0?.741:.666;
      poly(blue,[.243,.037*s,.068,.429*s,-.518,.49*s,-1.124,.091*s,
        -.93,-.019*s,-.618,.154*s,-.389,-.007*s,-.088,.054*s],
        0,width,-width/2,0,0,half);
      // Place the axle on the hinge axis. It can follow the upper half
      // even when both claws meet and pull in opposite directions.
      if(s>0)drum(ink,0,0,0,.297,.297,.824,8,0,0,half);
    }));
    wrist.name=d<0?'clawL':'clawR';
    return {d,i,wrist,jaws,arm};
  });
  const pin=new THREE.Vector3(),between=linkage();
  return (t,k,p,m,w,c)=>{
    const wind=k==='wind',strike=k==='strike',down=k==='recover'||k==='stun';
    const ready=wind?ease(p/.65):strike?1:0;
    const hit=strike?ramp(p/PINCH.beat):0;
    const snap=hit**2.55;
    const close=strike?ease((hit-.58)/.42):0;
    // The fingertips meet over the actual strike marker. The wrists
    // overshoot on different levels, hook together and then tug free.
    const stuck=down?1-ease((p-.56)/.24):0;
    const grab=snap+stuck;
    const cross=strike?ease((p-PINCH.beat)/.21):stuck;
    const rattle=strike?recoil(ramp((p-PINCH.beat-.21)/.41),1.52):0;
    const tug=down?beat(p,.05,.176,.196,.312)+beat(p,.32,.451,.46,.568):0;
    const free=down?beat(p,.567,.737,.755,1):0;
    const spread=(1-snap)*ready;
    const side=c.swing||1;
    const sidle=wind?side*sin(4*PI*p)*beat(p,0,.135,.453,.682):0;
    const effort=wind?beat(p,.48,.698,.906,1)*sin(62*p):0;
    const lean=.243*sidle+.069*sin(t*15)*m;
    const lift=.046*sin(4.8*t)*(1-max(ready,stuck))+.052*Math.abs(sidle);
    const height=1.021+lift-.112*spread+.198*grab+.144*cross+.181*free+.063*tug+.132*rattle;
    shell.position.set(lean,height,-.227*spread+.369*grab-.432*cross-.214*tug-.091*free);
    shell.rotation.set(-.103-.162*spread+.142*grab-.267*free,0,-.221*lean+.078*tug);
    head.rotation.set(-.139-.117*grab,-.26*sin(c.yaw)-.178*sidle,.17*sidle+.19*tug-.144*free+.19*rattle);
    act(down?p<.29?'shock':p<.71?'grit':'dazed':cross>.19?'shock':
      strike?'manic':wind?p<.293?'wink':p<.57?'chatter':'angry':'idle');
    for(const {d,i,leg} of legs){
      const wave=d*sin(t*16+i*2.21)*m+d*sin(8*PI*p+i*1.91)*Math.abs(sidle);
      const foot=.222*max(0,wave)+.246*c.tuck+.233*free;
      leg.position.set(shell.position.x+d*(i?.62:.94),height-.313,shell.position.z+.48*i);
      leg.scale.set(1+.136*spread,(leg.position.y-foot)/.69,1);
      leg.rotation.y=-d*i*.769+.252*wave;
    }
    for(const {d,i,wrist,jaws,arm} of arms){
      const when=PINCH.clicks[side>0?i:1-i];
      const click=wind?beat(p,when-.067,when,when+.031,when+.112):0;
      const reach=PINCH.reach-.794;
      const span=1.343+.109*spread-.549*grab-.512*cross+.272*free+.159*tug;
      wrist.position.set(d*span+.149*sidle,
        .993+.079*sin(4.27*t+d)*(1-grab)+.264*spread+.182*click-.206*grab+(.153+.388*d)*cross+.231*free+.132*tug+.09*c.tuck,
        .823-.203*spread+(reach-.823)*grab+.42*cross+.267*click-.132*tug+.048*effort*d+.121*rattle);
      wrist.rotation.set(.046+.139*click+.116*tug,
        d*(.392+.465*spread-(PI/4+.392)*grab-.345*cross-.216*tug),
        d*(-.759-.025*spread+.759*grab+.279*free),'YXZ');
      const open=(1-click)*(.316+.443*spread)*(1-max(close,stuck));
      jaws[0].rotation.x=open;
      jaws[1].rotation.x=-open;
      pin.set(.92*d,-.039,.275).applyQuaternion(shell.quaternion).add(shell.position);
      between(arm,pin,wrist.position);
    }
  };
}

// Four permanently hollow cheek ports flank an exposed cube. Each is
// animated independently so the last launch is readable even in profile.
function buildWalker(part,body,face,element){
  const lava=element==='lava';
  // Longer links keep a bent knee visible above the wider lava stance.
  const link=lava?1.158:.95;
  const hips=part(body,({drum,box})=>{
    drum(blue,0,0,0,.624,.69,.342,8,0,PI/8);
    drum(ink,0,.237,0,.389,.389,.162,6);
    box(blue,0,.78,-.27,lava?2.1:1.89,.523,.215);
  });
  hips.name='walkerHips';
  const head=part(hips,({box})=>box(gold,0,0,0,1.197,1.197,1.19),0,.78,0);
  const act=face(head,1.197,.604);
  const legs=[];
  for(let i=0;i<4;i++){
    const d=i%2?1:-1,f=i<2?-1:1;
    const thigh=part(body,({box,drum})=>{
      box(blue,0,0,0,lava?.417:.349,1,lava?.382:.334);
      const r=lava?.296:.256;
      for(const s of sides)drum(ink,0,.5*s,0,r,r,lava?.494:.436,6,0,0,half);
    });
    // A splayed boot, tapered shin and heavy knee make each of the
    // four weight transfers legible before the corresponding shot.
    const shin=part(body,({shell})=>shell(lava?[
      [-.46,.211,.202,blue],[-.092,.222,.219,blue],[.48,.143,.137,blue]
    ]:[
      [-.46,.145,.14,blue], [.214,.191,.183,blue], [.48,.161,.15,blue]
    ]));
    const foot=part(body,({shell,box})=>{
      shell([[0,.253,.448,ink,.088],[.094,.261,.447,ink,.088],
        [.165,.257,.414,blue,.079],[.28,.206,.202,blue,-.014]]);
      box(ink,0,.283,0,.438,.146,.391);
    });
    if(lava)foot.scale.set(1.32,1.19,1.21);
    foot.name='walkerBoot'+i;
    const barrel=loaded=>({drum,add})=>{
      if(lava){
        // Stagger the lower pair toward the camera. Broad flared mouths
        // keep all four plugs legible even from high behind the Walker.
        const depth=i<2?.39:.75;
        add(new THREE.CylinderGeometry(.32,.29,.592,6,1,true),blue,0,0,-.944,half,0,PI/6);
        add(new THREE.CylinderGeometry(.29,.368,depth,6,1,true),red,0,0,-1.24-depth/2,half,0,PI/6);
        add(new THREE.CircleGeometry(.368,6),ink,0,0,-1.24-depth,0,PI);
        if(loaded)add(new THREE.CircleGeometry(.209,6),gold,0,0,-1.247-depth,0,PI);
      }else{
        drum(blue,0,0,-.954,.335,.335,.583,6,half,0,PI/6);
        drum(red,0,0,-1.311,.26,.26,.188,6,half,0,PI/6);
      }
      const lip=[[.296,-.702],[.296,0],[.184,0],[.184,-.121]].map(([x,y])=>new THREE.Vector2(x,y));
      add(new THREE.LatheGeometry(lip,6,PI/6),red,0,0,0,half);
      add(new THREE.CircleGeometry(.185,6),ink,0,0,-.121);
    };
    const port=part(hips,barrel(true));
    // Reuse the two spent shells. No per-frame geometry or extra draws.
    const loaded=port.geometry,empty=lava?shape('lava/walker/spent/'+f,barrel(false)):loaded;
    port.name='walkerPort'+i;
    legs.push({i,d,f,thigh,shin,foot,port,loaded,empty});
  }
  const hip=new THREE.Vector3(),ankle=new THREE.Vector3(),knee=new THREE.Vector3();
  const between=linkage();
  return (t,k,p,m,w,c)=>{
    const wind=k==='wind',strike=k==='strike',recover=k==='recover'||k==='stun';
    const sec=p*PARADE.duration;
    const shot=min(3,Math.floor(sec/PARADE.interval));
    const shotSide=shot%2?1:-1;
    const kick=strike?beat((sec-shot*PARADE.interval)/PARADE.interval,0,.21,.328,.91):0;
    const step=wind?PARADE.stamps.reduce((n,v)=>n+beat(p,v-.022,v+.019,v+.026,v+.099),0):0;
    const brace=wind?ease(p/.77):strike?1:recover?1-ease((p-.25)/.545):0;
    const fold=strike?ease((p-.675)/.325):recover?1-ease((p-.23)/.397):0;
    const wobble=recover?recoil(p,1.64):0;
    const gait=t*(lava?8.38:11.6);
    const strut=m*sin(gait)*(1-brace);
    const sway=sin(t*3.48)*(1-brace);
    const cock=wind?beat(p,.637,.764,.862,1):0;
    hips.position.set(.054*strut-.074*shotSide*kick+.154*wobble,
      1.54+.108*(1-brace)+.037*sway+.044*Math.abs(strut)-.152*step+.103*kick-.338*fold-.121*cock,
      -.195*kick-.101*cock+.134*fold);
    hips.rotation.set(-.063*(1-brace)-.192*kick+.111*fold+.16*wobble,
      .076*strut,.115*strut+.134*shotSide*kick-.174*fold+.137*wobble);
    if(lava){
      // Throw the weight onto the other three feet. Each port is back
      // over its original mark before the following shot leaves.
      hips.position.x+=.121*strut-.189*shotSide*kick;
      hips.position.y+=.105*Math.abs(strut)-.102*step+.116*kick-.141*cock;
      hips.position.z-=.107*kick;
      hips.rotation.z+=.091*strut+.121*shotSide*kick;
      hips.rotation.y+=.134*shotSide*kick;
    }
    head.rotation.set(-.187-.156*kick-.059*fold,-.307*sin(c.yaw),.082*sway+.194*shotSide*kick+.222*wobble);
    head.position.y=.78+.079*kick+.072*step;
    act(fold>.3?'shock':recover&&p<.68?'dazed':strike?kick>.33?'chuckle':'manic':
      wind?p>.69?'angry':p>.4?'grit':'wink':'idle');
    for(const {i,d,f,thigh,shin,foot,port,loaded,empty} of legs){
      const land=PARADE.stamps[i];
      const up=wind?beat(p,max(0,land-.154),land-.046,land-.028,land):0;
      const planted=wind?ease((p-land+.105)/.105):brace;
      const fire=i===shot?kick:0;
      port.position.set(d*(.90+.119*up),i<2?1.07:.49,.82-.332*fire-.163*(1-brace)+.069*cock);
      port.rotation.set(-.148*up-.102*(1-brace),d*(.216*up+.099*(1-brace)),0);
      const walk=m*d*f*(1-brace),swing=sin(gait)*walk;
      const rise=max(0,walk*cos(gait))*(lava?.433:.258)
        +(lava?.739:.483)*up+(lava?.793:.421)*fire+.29*c.tuck;
      foot.position.set(d*(1.077-.107*f+.238*planted+.094*up+.162*fire),rise,
        f*(.89+.154*planted+.247*fire)+.287*swing);
      if(lava){
        // The matching tube snaps up before its shot and goes dark at
        // launch. It reloads in stamping order as the legs straighten.
        const lead=strike?i*PARADE.interval-sec:wind?i*PARADE.interval+(1-p)*PARADE.wind:1;
        const aim=beat(-lead,-.22,-.085,-.058,0);
        port.geometry=(strike&&lead<=0||k==='recover'&&p<.36+i*.117)?empty:loaded;
        foot.position.x+=d*(.094+.206*fire);
        foot.position.z+=f*(.129-.49*fire)+.144*swing;
        port.position.x+=d*(.189*(1-brace)+.209*fire+.092*aim);
        port.position.z-=.216*fire;
        port.rotation.x+=(i<2?.223:.097)+.113*aim;
        port.rotation.y-=d*(.124+.19*(1-brace)+.214*up+.179*fire);
      }
      foot.rotation.set(-.26*rise,-.053*d+d*(f>0?.59:2.54),.257*d*rise,'YXZ');
      // Solve a two-link knee in its radial plane. Planting another
      // foot or lifting a cheek never drags the other toes along.
      hip.set(.459*d,0,.329*f).applyQuaternion(hips.quaternion).add(hips.position);
      ankle.set(0,.165,0).applyQuaternion(foot.quaternion).add(foot.position);
      const x=ankle.x-hip.x,y=ankle.y-hip.y,z=ankle.z-hip.z;
      const r=Math.hypot(x,z),dist=Math.hypot(r,y);
      const out=Math.sqrt(max(0,link**2-dist**2/4))/dist;
      knee.lerpVectors(hip,ankle,.5);
      knee.x-=y*x/r*out;knee.z-=y*z/r*out;knee.y+=r*out;
      between(thigh,hip,knee);
      between(shin,knee,ankle);
    }
  };
}

function buildStepper(part,root,face){
  // A successful catch pitches the whole stilt assembly over its center.
  const axle=joint(root,0,1.46),body=joint(axle,0,-1.46);
  const head=part(body,({box})=>box(gold,0,0,0,1.278,1.278,1.278));
  const act=face(head,1.278);
  const beam=({box})=>box(red,0,0,0,.251,1,.244);
  const legs=sides.map(d=>{
    const knee=part(body,({drum})=>drum(blue,0,0,0,.205,.205,.412,6,0,0,half));
    const foot=part(body,({box})=>{
      box(blue,0,.182,0,.909,.364,1.117);
      box(blue,0,.426,-.166,.6,.225,.57);
      // Raised tread matches the printed sole in the warning circle.
      box(red,0,.196,.482,.929,.365,.224);
      for(const s of [-.31,0,.31])box(gold,.046*d,-.006,s,.632,.023,.136);
    });
    foot.name=d>0?'bootR':'bootL';
    return {d,knee,foot,thigh:part(body,beam),shin:part(body,beam)};
  });
  const between=linkage(.061),pin=new THREE.Vector3();
  return (t,k,p,m,w,c)=>{
    const wind=k==='wind',strike=k==='strike',recover=k==='recover';
    const s=c.stamp,side=s?.side||1;
    const second=!!s?.second;
    const trip=k==='stun'&&s?.tripped?beat(p,0,.226,.712,1):0;
    const bounce=trip&&p>.226?recoil(ramp((p-.226)/.39),1.67):0;
    axle.rotation.z=side*(PI*trip+.19*bounce+.08*sin(33*t)*trip);
    axle.position.y=1.46+.75*sin(trip*PI)+.29*bounce;
    const gather=wind?beat(p,0,.145,.178,.397):0;
    const fall=strike?ramp(p/STAMP.beat)**2:0;
    const up=wind?ease((p-.122)/.48):strike?1-fall:0;
    const press=strike?fall:recover?1-ease((p-.676)/.276):0;
    const transfer=wind&&second?1-ease(p/.52):0;
    const rebound=strike&&p>STAMP.beat?recoil((p-STAMP.beat)/(1-STAMP.beat),1.58):0;
    // Two failed tugs, then the stamp comes free in a small backward hop.
    const tug=recover?beat(p,.09,.231,.248,.347)+beat(p,.36,.512,.535,.617):0;
    const free=recover?beat(p,.651,.788,.81,.987):0;
    const blink=wind&&!second&&p>.286;
    const tilt=.108*sin(t*3.72)+side*(.224*up+.142*gather-.124*press+.188*tug);
    const step=sin(t*13.56)*m*(1-max(up,press));
    head.position.set(side*(-.34*up+.23*press-.23*transfer)+.057*step,
      2.24+.316*up-.231*gather-.32*(press+transfer)-.226*rebound+.211*tug+.235*free+.049*Math.abs(step),
      -.056*up+(second?.76:.465)*press+.465*transfer-.137*tug-.143*free);
    head.rotation.set(-.18+.312*press-.101*tug-.124*up+.169*rebound,
      (-c.yaw+.643*sin(c.yaw))*(1-2*trip)+.145*up-.104*press,tilt,'YXZ');
    act(blink?'wink':up>.01||tug>.25?'grit':free>.22?'shock':press>.4?'dazed':'idle');
    for(const {d,knee,foot,thigh,shin} of legs){
      const lead=d===side,h=lead?up:0,plant=lead?press:transfer;
      const stride=d*step;
      const lift=max(0,d*cos(t*13.56))*m;
      // The first foot stays pinned in world space while he starts the
      // turn. Unweight the heel and peel it away as the next knee rises.
      const mark=lead?s:s?.previous;
      const turn=!lead&&transfer?s.oldYaw-c.yaw:0;
      const x=mark?mark.x*cos(turn)+mark.z*sin(turn):d*STAMP.side;
      const z=mark?mark.z*cos(turn)-mark.x*sin(turn):STAMP.reach;
      const flick=sin(PI*transfer)*(lead?0:1);
      const flail=sin(25*t+d)*trip;
      foot.position.set(d*(.525*(1-plant)+.646*h+.045*gather+.27*trip)+x*plant,
        1.782*h+.271*lift+.443*c.tuck+(lead?.434:0)*free+.451*flick+.25*flail,
        .147+.271*stride+(second?2.17:1.68)*h+(z-.147)*plant+.42*flail);
      foot.rotation.set(-1.688*h-.266*lift+.319*c.tuck-.249*free+.38*flick+.38*flail,
        d*.103*(1-plant)+turn*plant,.054*stride+.142*h*d);
      const sole=1+(second?.74:.52)*h+.39*plant;
      foot.scale.set(sole,1+.34*h+.18*plant,sole);
      knee.position.set(d*(.562+.65*h+.25*plant)+.096*tug+.18*flail,
        1.104+1.463*h+.195*lift-.196*press+.144*tug+.111*free+.19*flick,
        .268+.636*h+.54*z*plant+.272*stride+.22*press+.25*flail);
      knee.rotation.x=.224*stride+.144*tug;
      pin.set(d*.314,-.478,.016).add(head.position);
      between(thigh,pin,knee.position);
      pin.set(0,.445,-.166).multiply(foot.scale).applyQuaternion(foot.quaternion).add(foot.position);
      between(shin,knee.position,pin);
    }
  };
}

function buildDie(part,body,face,element){
  if(element==='kiln')return buildKiln(part,body,face);
  const frozen=element==='frost',fiery=element==='flame';
  const {red,blue,gold}=frozen?glacier:classic;
  const float=joint(body),cube=part(float,({box,poly})=>{
    box(gold,0,0,0,1.78,1.78,1.78);
    for(const side of sides){
      if(element){
        box(frozen?blue:ink,0,side*.89,0,1.78,.008,1.78);
        box(frozen?red:ink,side*.89,0,0,.008,1.78,1.78);
      }
      poly(frozen?ice:fiery?red:ink,[-.568,0,-.129,.155,0,.58,.124,.155,.568,0,.124,-.134,0,-.58,-.129,-.134],
        0,0,.898*side,0,0,side*half);
    }
  });
  cube.name='dieBody';
  const hood=joint(cube,0,0,.896),reverse=joint(cube,0,0,-.896);
  const front=face(hood,1,0),back=face(reverse,1,0);
  const jaw=part(hood,({poly})=>{
    poly(gold,[-.344,.118,-.287,.118,-.232,.008,-.172,-.01,-.172,.033,-.088,.033,-.088,-.023,
      -.05,-.023,-.05,.022,.05,.022,.05,-.023,.088,-.023,.088,.033,.172,.033,.172,-.01,
      .232,.008,.287,.118,.344,.118,.281,-.077,.123,-.185,-.123,-.185,-.281,-.077],.007);
  });
  jaw.material=facePaint;
  // The skull on the rear face is upside down so that either landing
  // gives the audience a grin. Both sides use the same baked geometry.
  const backJaw=jaw.clone();
  reverse.rotation.x=PI;
  reverse.add(backJaw);
  const flame=part(cube,({poly})=>{
    poly(red,[-.57,-.192,-.397,.287,-.289,.081,-.102,.424,-.011,.739,.286,.427,.298,.097,
      .461,.258,.578,-.195,.449,-.496,.202,-.69,-.224,-.69,-.476,-.469]);
    poly(gold,[-.319,-.307,-.208,.009,-.121,-.122,.019,.259,.126,-.137,.237,-.051,.289,-.314,
      .154,-.523,-.132,-.523],.006);
  });
  const frost=part(cube,({poly})=>{
    for(let i=0;i<6;i++)poly(frozen?snow:blue,[-.073,0,-.073,.285,-.212,.398,-.212,.559,-.073,.448,
      -.073,.707,0,.778,.073,.707,.073,.448,.212,.559,.212,.398,.073,.285,.073,0],0,0,0,0,0,0,i*PI/3);
  });
  // Neither glyph changes faces during a roll. Three half turns swap
  // their physical positions and restore the upright skull each time.
  flame.name='flame';flame.rotation.x=half;flame.position.y=-.899;
  frost.name='frost';frost.rotation.x=-half;frost.position.y=.899;
  flame.material=frost.material=facePaint;
  // Local specialists have one marked face. A full turn lands on it
  // again without snapping to another spell at the start of each toss.
  if(frozen)flame.visible=false;
  if(fiery)frost.visible=false;
  const rags=part(float,({drum})=>{
    for(let i=-1;i<=1;i++)drum(fiery?red:blue,i*.462,-1.118,.379,0,.356,i?.694:.957,4,0,PI/4,.286*i);
    if(element){
      // One blunt, ice-tipped fin per side. Keep the top face clear so
      // the snowflake reads at a distance before and after the tumble.
      for(const d of sides){
        if(frozen){
          drum(red,d*.962,.446,-.48,.413,.273,1.12,4,0,PI/4,-d*.537);
          drum(ice,d*1.351,1.102,-.48,.273,0,.412,4,0,PI/4,-d*.537);
        }else{
          drum(red,d*.84,.65,-.675,.494,0,1.92,4,0,PI/4,-d*.468);
          drum(gold,d*.928,.41,-.227,.23,0,1.107,4,0,PI/4,-d*.75);
        }
      }
      if(fiery){
        drum(red,.008,.938,-1.229,.566,.301,.875,5,0,0,.212);
        drum(red,.009,1.605,-1.229,.32,0,.716,5,0,0,-.31);
        drum(gold,.055,1.006,-.967,.311,0,1.027,4,0,PI/4,.125);
      }
    }
  });
  const hands=sides.map(()=>part(float,({box,drum})=>{
    box(red,0,0,0,.442,.44,.391);
    box(red,.13,.042,.196,.217,.234,.127);
    if(element){
      drum(frozen?blue:ink,0,.224,0,.388,.341,.22,6);
      drum(frozen?ice:gold,0,.516,0,.314,0,.608,4,0,PI/4,.249);
    }
  }));
  return (t,k,p,m,w,c)=>{
    const wind=k==='wind',strike=k==='strike',recover=k==='recover';
    const roll=wind?ramp((p-.064)/(CAST.land-.064)):1;
    const toss=4*roll*(1-roll);
    const cast=strike?beat(p,0,CAST.beat,CAST.beat+.056,.91):0;
    const lift=wind?ease(roll):strike?1:recover?1-ease(p/.78):0;
    const charge=wind?ease(p/.466):strike?1-ease(p/CAST.beat):0;
    const wobble=sin(t*3.8)*(1-lift);
    const spin=((element||c.mode)==='flame'?PI:0)-(wind?(element?2:3)*PI*(1-ease(roll)):0);
    const squash=wind?.18*beat(p,CAST.land,CAST.land+.03,CAST.land+.033,CAST.land+.106):0;
    float.rotation.y=-c.yaw-.27+.12*sin(c.yaw)*(1-lift);
    // Keep the underside of the cube flush on the landing beat. Only
    // the hands and jaw move during the read and the actual spell.
    float.position.y=.89*(1-squash)+.808*(1-lift)+.086*wobble+1.29*toss;
    cube.scale.set(1+.1*squash,1-squash,1+.1*squash);
    cube.rotation.set(spin,.043*wobble,.116*wobble+.39*toss);
    // Only the airborne tumble needs both skulls submitted for drawing.
    hood.visible=toss>0||cos(spin)>0;
    reverse.visible=toss>0||cos(spin)<0;
    const eyes=toss>.08?'shock':charge>.3?'grit':cast>.18?'chuckle':recover&&p<.51?'dazed':'idle';
    front(eyes);back(eyes);
    backJaw.position.y=jaw.position.y=-.393-.039*Math.abs(sin(7*t))-.145*cast-.076*charge;
    const tuck=wind?ease(p/.105):lift;
    rags.visible=tuck<1;
    rags.position.y=.88*tuck;
    rags.rotation.x=.034*sin(5*t)+.075*m;
    if(element){
      rags.scale.y=(1-tuck)*(fiery?1+.081*sin(13*t)+.042*sin(24*t):1);
      rags.scale.x=rags.scale.z=1-tuck;
    }
    for(let i=0;i<2;i++){
      const d=sides[i],fist=hands[i];
      fist.position.set(d*(1.478+.39*toss+.187*charge-.075*cast),
        -.247+.118*sin(3.8*t+.824*d)+1.071*charge-.467*cast-.74*toss,.402+.35*cast);
      fist.rotation.set(-.254*charge+.293*cast,.73*(1+d),d*(.241+.594*charge-.379*cast));
    }
  };
}

const models={pincer:buildPincer,walker:buildWalker,bomb:buildBomb,poles:buildPoles,stepper:buildStepper,die:buildDie,wheel:buildWheel,bunker:buildBunker,vault:buildVault,drill:buildDrill,kick:buildKick,hero:buildHero,bonk:buildBonk,saw:buildSaw,bruiser:buildBruiser,mimic:buildMimic,wizard:buildWizard,rotor:buildRotor};
export function makeActor(kind,element){
  if(!Object.hasOwn(models,kind))throw new Error('Unknown actor '+kind);
  const design=element?element+'/'+kind:kind;
  const root=new THREE.Group(),body=joint(root);
  root.name=kind;
  const material=new THREE.MeshLambertMaterial({vertexColors:true});
  let n=0,reaction='',blinkTime=-1,flinch=0;
  function mesh(parent,geo,x=0,y=0,z=0){
    const m=new THREE.Mesh(geo,material);
    parent.add(m);m.position.set(x,y,z);
    return m;
  }
  function part(parent,build,x,y,z){
    return mesh(parent,shape(design+'/'+n++,build),x,y,z);
  }
  function face(parent,size,depth=size*.5+.007,id=kind){
    const panel=mesh(parent,expression(id,'idle',element),0,0,depth);
    panel.name='face';
    panel.material=facePaint;
    panel.scale.setScalar(size);
    // Stagger the idle blinks so partners never close their eyes in unison.
    const blinkAt=.58+.085*((id.charCodeAt(0)+id.charCodeAt(2))%23);
    let previous='idle';
    return mood=>{
      const closed=blinkTime>=blinkAt&&blinkTime<blinkAt+.091;
      const next=reaction||(closed?'blink':mood);
      if(next!==previous){
        panel.geometry=expression(id,next,element);
        previous=next;
      }
      if(id!=='die')panel.scale.set(size*(1-.06*flinch),size*(1+.12*flinch),size);
    };
  }
  const build=kind==='stepper'&&element==='arcane'?buildConductor:models[kind];
  const animate=build(part,body,face,element);
  const c={mode:'',swing:0,jump:0,tuck:0,land:0,anger:0,roar:0,yaw:0,travel:0};
  // A wall can cut short any dash. Save the last transforms only for a short
  // interrupted transition, never smooth the contact frames of a normal strike.
  const joints=[];
  body.traverse(o=>{
    if(o.matrixAutoUpdate)joints.push({o,pos:new THREE.Vector3(),q:new THREE.Quaternion(),scale:new THREE.Vector3()});
  });
  let previous='',lastP=0,lastT=-Infinity,blendStart=-Infinity,blendTime=.087;
  let lastRig=kind,stagger=0;
  function pose({time:t=0,phase:k='idle',p=0,move:m=0,flash=0,mode='',swing=0,jump=0,enraged=false,yaw=0,locked=false,travel=0,stamp,
                 moveYaw=yaw,hands,side=0,launch,dashYaw=moveYaw,catchAt=-Infinity,riposte=0,rigKey=kind,
                 deflected=false,deflectAt=-Infinity,guarded=false,crown=false,triangle=false,echo=-1,duetAge=Infinity,duetYaw=yaw+PI,reduce=false}={}){
    // City names copies kind#1, kind#2, ... Offset blinks and walking
    // cycles while keeping attack progress and hit-stop on the shared clock.
    if(lastRig!==rigKey){
      lastRig=rigKey;
      stagger=.217*(Number(rigKey.split('#')[1])||0);
    }
    const loop=t+stagger;
    c.time=t;
    c.deflected=deflected;c.deflectAt=deflectAt;c.guarded=guarded;c.crown=crown;c.triangle=triangle;c.echo=echo;
    c.duetAge=duetAge;c.duetYaw=duetYaw;c.reduce=reduce;
    if(previous!==k||t<lastT){
      blendStart=-Infinity;
      const cancel=kind==='hero'&&previous==='fire'&&(k==='parry'||k==='dash');
      const follow=kind==='hero'&&(previous==='deflect'&&k==='fire'||k==='deflect'&&previous==='parry');
      blendTime=cancel ? .035:follow ? .048:.087;
      if(t>=lastT&&t-lastT<.12&&(
        cancel||follow||(k==='recover'&&lastP<.955)||k==='stun'||k==='die'||k==='roar'||
        (k==='wind'&&previous!=='jab')||(k==='idle'&&previous==='stun'))){
        blendStart=k==='die'?t-p*(kind==='bruiser'?KO.boss:KO.regular):t;
        for(const j of joints){
          j.pos.copy(j.o.position);j.q.copy(j.o.quaternion);j.scale.copy(j.o.scale);
        }
      }
    }
    previous=k;lastP=p;lastT=t;
    const wind=k==='wind',enter=k==='enter',roar=k==='roar';
    const charge=wind?ease(p/.65):0;
    const w=wind?charge:k==='strike'||k==='jab'||k==='hook'?1-ease(p/.216):0;
    c.mode=mode;c.swing=swing;c.jump=jump;c.yaw=yaw;c.travel=travel;c.stamp=stamp;
    c.moveYaw=moveYaw;c.hands=hands;c.side=side;c.riposte=riposte;
    c.launch=launch;c.dashYaw=dashYaw;c.catchAt=catchAt;
    c.tuck=enter?beat(p,0,.257,.514,.775):k==='bound'?beat(p,0,.2,.49,.84):0;
    c.land=enter?beat(p,.685,.788,.799,.933)-.24*beat(p,.862,.928,.942,1):
      k==='bound'?beat(p,.765,.84,.861,1):0;
    c.roar=roar?beat(p,.178,.345,.76,.976):0;
    c.anger=kind==='bruiser'?(roar?ease((p-.23)/.126):+enraged):0;
    const preload=wind?beat(p,0,.164,.168,.432):0;
    const lock=wind?(kind==='bunker'||kind==='vault'?beat(p,.262,.353,.363,.463):beat(p,.431,.571,.579,.65)):0;
    const recoilHit=k==='stun'?pulse(p,.117,.31):0;
    // Squeeze on the catch, then wobble. A knockout has its own beat,
    // wide-eyed disbelief first and crosses on the big pop.
    reaction=k==='die'?(p<KO.split?'shock':'ko'):k==='stun'?(p<.32?'stun':'dazed'):
      k==='idle'&&flash>.42?'stun':'';
    blinkTime=k==='idle'?loop%2.96:-1;
    flinch=k==='die'?beat(p,0,.079,.103,KO.split):-recoilHit;
    // Lighten the original palette instead of bleaching the silhouette. Only the
    // hero's actual stun gets the squash; the invulnerability pulse is light only.
    const light=ramp(flash);
    material.color.setScalar(1+.57*light);
    material.emissive.setRGB(.086*light,.054*light,.031*light);
    const safe=k==='idle'||k==='recover'||k==='stun';
    const groundedDie=kind==='die'&&element!=='kiln'&&wind&&p>=CAST.land;
    const impact=kind==='hero'||groundedDie ? 0 : safe ? light : wind&&!locked ? .46*light*(1-charge) : 0;
    const press=groundedDie?0:.252*c.land+.071*preload-.036*lock+.105*recoilHit+.164*impact;
    body.rotation.set(-.248*recoilHit+.125*c.tuck-.107*impact,0,.1*c.tuck+.158*recoilHit*sin(22*t));
    // The wide stances need room for rear toes to clear the floor.
    const hop=kind==='walker'?.66:kind==='pincer'?.54:.218;
    body.position.y=(k==='show' ? .04*sin(t*4):0)+hop*recoilHit;
    if(element==='lava'&&(kind==='walker'||kind==='vault')){
      // Account for the longer heels when the entire rig pitches on a hit.
      body.position.y+=(kind==='walker'?.15:.196)*recoilHit+(kind==='walker'?.257:.132)*impact;
    }
    body.scale.set(1+.435*press,1-press,1+.361*press);
    animate(loop,k,p,m,w,c);
    const blend=1-ease((t-blendStart)/blendTime);
    if(blend>0)for(const j of joints){
      j.o.position.lerp(j.pos,blend);j.o.quaternion.slerp(j.q,blend);j.o.scale.lerp(j.scale,blend);
    }
  }
  pose();
  return {root,pose};
}

// Across the water a sleeping guard needs one draw. Bake the resting
// silhouette once per design. The full rig takes over before it wakes up.
const standbyPaint=new THREE.MeshLambertMaterial({vertexColors:true});
export function makeStandby(kind,element){
  const key='sentry/'+(element?element+'/':'')+kind;
  if(!cache.has(key)){
    const {root}=makeActor(kind,element);
    root.updateMatrixWorld(true);
    const point=new THREE.Vector3(),xyz=[],rgb=[];
    root.traverseVisible(m=>{
      if(!m.isMesh)return;
      const {position,color}=m.geometry.attributes;
      for(let i=0;i<position.count;i++){
        point.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld);
        xyz.push(point.x,point.y,point.z);
        rgb.push(color.getX(i),color.getY(i),color.getZ(i));
      }
    });
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();
    cache.set(key,g);
  }
  const root=new THREE.Mesh(cache.get(key),standbyPaint);
  return {root,pose:()=>{}};
}
