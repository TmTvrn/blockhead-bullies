import * as T from 'three';
import {classic} from '../../core/palette.js';
import {ivory} from '../../core/valley.js';
import {drawFace,registerMask} from '../faces.js';
import {
  PI,sin,cos,max,half,sides,ease,beat,recoil,ink,shape,sharedPaint,joint
} from './builder.js';

const {red,blue,gold}=classic;

registerMask('achoo',{ // Puffy lids up top, and what little mouth shows under the barrel
  eyes:['drop','low'],tense:['pinch','pinch'],side:1,gasp:2,
  teeth:[-41,-56,-29,-46,-14,-51,0,-47,14,-52,28,-46,41,-55,29,-59,12,-56,-2,-59,-16,-56,-30,-60]
});
registerMask('cube',{
  eyes:['cross','cross'],side:1,gasp:3,
  teeth:[-24,-16,-10,-22,4,-15,20,-22,22,-28,5,-23,-9,-31,-25,-24]
});

// The block he fires. Origin in the middle, 0.8 m on a side. One of its
// faces did not enjoy the trip.
export function makeCube(){
  const g=shape('achoo/cube',({box,poly})=>{
    box(ink,0,0,0,.76,.76,.76);
    for(const [x,y,z] of [[1,0,0],[0,1,0],[0,0,1]])
      box(blue,0,0,0,x?.8:.6,y?.8:.6,z?.8:.6);
    poly(gold,[-.26,-.26,.26,-.26,.26,.26,-.26,.26],.404);
    drawFace((color,pts,z=0)=>poly(color,pts.map(n=>n*.62),z+.409),'cube','idle',ink,gold);
  });
  const m=new T.Mesh(g,sharedPaint);
  m.name='cube';
  return m;
}

export function buildAchoo(part,body,face){
  const rig=joint(body);
  const belly=part(rig,({shell,box})=>{
    shell([[-.3,.4,.34,blue],[-.06,.52,.42,blue],[.2,.46,.38,blue]]);
    box(ink,0,-.1,0,1.08,.09,.88);
  },0,.44);
  // The neck hinge sits low and far back, so a lean really swings the muzzle up.
  const neck=joint(rig,0,.6,-.12);
  const head=part(neck,({box})=>box(gold,0,0,0,1.24,1.24,1.2),0,.57,.12);
  const act=face(head,1.24,.607);
  head.getObjectByName('face').position.y=.13;
  const brows=sides.map(d=>part(head,({box})=>box(ink,0,0,0,.42,.13,.15),.3*d,.6,.59));
  // An ice pack for the fever. It sits loose, so it lags every jolt.
  const pack=part(head,({box,shell})=>{
    shell([[0,.34,.31,blue],[.1,.37,.34,blue],[.22,.22,.2,blue]]);
    box(ink,0,.27,0,.2,.12,.2);
  },.12,.62,-.1);
  const tears=sides.map(d=>part(head,({poly})=>poly(ivory,[-.075,0,0,.17,.075,0,.045,-.09,-.045,-.09],0,.05),.45*d,.1,.6));
  // Two pieces: a bag that fills and a mouth that spits. The swelling runs
  // from one to the other, which is the whole sneeze.
  const bag=part(head,({drum})=>{
    drum(ink,0,0,.03,.4,.4,.08,8,half,0,PI/8);
    drum(red,0,0,.2,.33,.38,.3,8,half,0,PI/8);
  },0,-.17,.6);
  const mouth=part(head,({drum,add})=>{
    drum(red,0,0,-.17,.36,.4,.2,8,half,0,PI/8);
    drum(ink,0,0,-.06,.45,.45,.06,8,half,0,PI/8);
    const lip=[[.4,-.24],[.5,-.18],[.5,0],[.34,0],[.34,-.1]].map(([x,y])=>new T.Vector2(x,y));
    add(new T.LatheGeometry(lip,8,PI/8),red,0,0,.2,half);
    add(new T.CircleGeometry(.37,8,PI/8),ink,0,0,.12);
  },0,-.17,1.05);
  mouth.name='muzzle';
  const arms=sides.map(d=>part(rig,({box})=>{
    box(blue,0,-.13,0,.19,.3,.2);
    box(red,0,-.36,.02,.3,.26,.32);
    box(red,-.17*d,-.33,.08,.1,.16,.18);
  },.56*d,.62,0));
  const feet=sides.map(()=>part(body,({shell})=>shell([
    [0,.25,.33,ink,.1],[.07,.25,.33,red,.1],[.19,.22,.27,red,.07],[.25,.17,.17,red,-.03]
  ])));

  let was='',last=-9,entered=-9;
  return (t,k,p,m,_w,c)=>{
    if(k!==was||t<last){entered=t-last>=0&&t-last<.1?t:-9;was=k;}
    last=t;
    const wind=k==='wind',strike=k==='strike',recover=k==='recover',stun=k==='stun';
    // ah, ah, AAAH. Every breath falls most of the way back, so there are
    // three separate silhouettes. The whip fits in the last tenth: the muzzle
    // is level again exactly when the shot leaves.
    const one=wind?beat(p,.01,.1,.17,.27):0,two=wind?beat(p,.3,.41,.48,.575):0;
    const three=wind?ease((p-.61)/.15):0,whip=wind?ease((p-.905)/.095):0,big=three*(1-whip);
    const full=(wind?.12*ease(p/.1)+.14*ease((p-.3)/.1):0)*(1-whip);
    const swell=.34*one+.62*two+big+full;
    const tremble=c.reduce?0:(.25*two+big)*sin(p*150);
    // The shot throws his head past level and the rest of him the other way.
    const snap=strike?beat(p,0,.13,.3,.95):0;
    const kick=strike?ease(p/.42):recover?1-ease((p-.42)/.5):0;
    const blast=strike?beat(p,-.01,.05,.12,.5):0;
    const skid=strike?beat(p,0,.16,.6,1.1):0;
    const woozy=strike?ease((p-.45)/.5):recover?1-ease((p-.3)/.22):stun?1-ease((p-.7)/.3):0;
    const orbit=t*11;
    const sniff=recover?beat(p,.5,.57,.62,.7)+.8*beat(p,.72,.78,.82,.92):0;
    const itch=k==='idle'?beat(t%3.7,2.2,2.32,2.7,3)*ease((t-entered)/.5):0;      // a false alarm now and then
    const gait=t*12,walk=max(m,recover?beat(p,.4,.5,.85,.96):0),busy=Math.abs(sin(gait));
    const breath=(1-swell)*(k==='idle'?1:0)*sin(t*2.6);

    rig.position.set(.05*walk*sin(gait)+.02*tremble,
      .02*breath+.05*one+.1*two+.17*big-.09*snap-.05*skid+.05*walk*busy-.06*woozy+.04*sniff,
      -.08*one-.15*two-.34*big-.62*kick);
    rig.rotation.set(-.1*one-.17*two-.36*big-.24*skid,0,.06*walk*sin(gait)+.05*woozy*sin(orbit));
    const fat=1+.05*one+.09*two+.18*big;
    belly.scale.set(fat,1+.05*two+.12*big-.14*snap,fat);

    neck.rotation.set(-.2*one-.36*two-.74*big-.1*full+.32*snap-.3*sniff-.14*itch+.14*woozy*cos(orbit)+.05*breath+.12*woozy,
      .03*tremble+.16*woozy*sin(orbit)+.05*sin(t*1.3)*(1-swell)*(k==='idle'?1:0),
      .035*tremble+.2*woozy*sin(orbit+.7)+.05*walk*sin(gait));
    neck.position.y=.6+.05*two+.1*big-.06*snap;
    head.scale.set(1-.05*big+.07*snap,1+.05*two+.1*big-.1*snap,1-.04*big);

    const toss=strike?beat(p,.0,.22,.26,.62):0;
    pack.position.set(.12,.62+.6*toss+.03*busy*walk,-.1-.06*two-.12*big);
    pack.rotation.set(-.1*two-.2*big-1.1*toss,.3,.1*woozy*sin(orbit+1.6)+.35*toss);
    pack.scale.y=1+.1*breath-.2*big+.3*toss;

    const inflate=.15*one+.3*two+.62*big+.14*full+.05*tremble+.1*itch+.12*sniff;
    bag.scale.set(1+inflate-.16*blast,1+inflate-.16*blast,1+.22*inflate+.3*blast);
    // Pinched shut while it builds, blown wide by the blast, then flapping.
    const flare=.3*blast-.09*two-.2*big-.1*sniff+(strike?.13*recoil(max(0,(p-.12)/.88),3):0);
    mouth.scale.set(1+flare,1+flare,1-.12*blast);
    mouth.position.z=1.05+.1*inflate+.17*blast-.15*sniff;

    for(let i=0;i<2;i++){
      const d=sides[i];
      brows[i].position.y=.6+.02*one+.05*two+.06*big-.12*snap-.07*whip+.03*breath;
      brows[i].rotation.z=-d*(.26+.16*two+.3*big-.55*(whip+snap));
      const drop=(t*.45+i*.5)%1;                             // one eye, then the other
      tears[i].position.set((.45+.22*blast)*d,.14-.34*ease(drop)-.1*blast,.6);
      const wet=ease(drop/.1)*(1-ease((drop-.75)/.25))*(1+.5*swell);
      tears[i].scale.setScalar(max(.01,wet*(1-.6*blast)));
      // Arms count along: a shrug, a jazz hand, both straight up.
      const wipe=i?sniff:0;
      arms[i].rotation.set(.3*walk*d*sin(gait)-1.9*wipe+.8*snap+.9*skid-.15*woozy,-.5*wipe,
        d*(.28+.5*one+1.05*two+2.35*big+.1*tremble+.75*skid+.3*woozy-.7*wipe));
      arms[i].scale.y=1+.25*two+.75*big;
      arms[i].position.set(d*(.56*fat+.1*big-.1*wipe),.62+.05*two+.14*big+.1*wipe,.12*wipe);
      // Toes leave the floor on the big breath and heels plough on the recoil.
      const toes=.12*one+.24*two+.5*big+.42*skid,lift=.17*walk*max(0,d*sin(gait));
      feet[i].rotation.set(-toes,d*(.2+.16*skid),0);
      feet[i].position.set(d*(.31+.1*skid+.03*big),lift+sin(toes)*.23,
        .02-.62*kick+.14*skid-.14*walk*d*cos(gait));
    }

    act(stun?'dazed':wind?(big>.55||two>.6||whip>.3?'grit':one>.4||p>.27&&p<.42||p>.57?'shock':'angry'):
      strike?(p<.42?'stun':'dazed'):recover?(sniff>.35?'blink':p<.5?'dazed':'idle'):itch>.4?'grit':'idle');
  };
}
