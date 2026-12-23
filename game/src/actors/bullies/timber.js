import * as T from 'three';
import {blue,gold,red} from '../../core/palette.js';
import {registerMask} from '../faces.js';
import {clamp01,ease,mix,hop} from '../../core/math.js';
import {ink} from '../kit/builder.js';
import {PI,sin,cos,max,min,abs,half,sides,beat,recoil,now,span} from '../kit/curves.js';
import {tumble,wear} from '../kit/body.js';
import {feel} from '../kit/feel.js';

// He admires himself down the length of his nose.
registerMask('timber',{
  eyes:['arch','low'],tense:['blade','glare'],side:-1,gasp:0,
  teeth:[-27,-22,-13,-15,-2,-19,12,-13,31,-3,35,-9,27,-25,14,-29,2,-25,-11,-31]
});

const S=1.15,H=S/2,X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0);
// How badly each block was stacked: sideways, fore and aft, twist.
const SLOP=[{x:0,z:0,twist:.05},{x:.085,z:-.05,twist:-.13},{x:-.13,z:.06,twist:.1},{x:.1,z:.02,twist:-.09}];
// Fewer blocks have to try harder to look dangerous.
const NERVE=[1,2.6,1.7,1.25,1];
const SWAYS=[{from:0,size:-.026},{from:.19,size:.05},{from:.39,size:-.082}];
// How far a hole of one block has closed for the j-th block above it.
const closed=(fallen,j)=>S*(1-clamp01(fallen/.42-j*.17)**2);

export function buildTimber(part,body,face){
  const blocks=[
    // Notched corners.
    part(body,({box,poly})=>{
      const a=H,b=H-.17;
      poly(red,[-b,-a,b,-a,b,-b,a,-b,a,b,b,b,b,a,-b,a,-b,b,-a,b,-a,-b,-b,-b],0,S,0,-H,-half);
      for(const x of sides)for(const z of sides)box(ink,x*(b+.02),0,z*(b+.02),.17,S-.12,.17);
    }),
    // A line carved around the middle.
    part(body,({box})=>{
      box(blue,0,.32,0,S,.51,S);
      box(ink,0,0,0,S-.09,.2,S-.09);
      box(blue,0,-.32,0,S,.51,S);
    }),
    // Square studs. The back stays flush because it becomes a bridge.
    part(body,({box})=>{
      box(red,0,0,0,S,S,S);
      box(ink,0,0,0,S+.02,.62,.62);box(ink,0,0,0,.62,.62,S+.02);
      box(red,0,0,0,S+.17,.44,.44);box(red,0,0,0,.44,.44,S+.05);
    }),
    // The quiff points the way he will fall.
    part(body,({box,poly})=>{
      box(gold,0,0,0,S,S,S);
      poly(ink,[-.4,.57,.5,.57,.57,.76,.55,1.06,.4,1.27,.12,1.3,.27,1.12,.24,.95,.02,1,-.28,.84],0,.62,.31,0,0,-half);
    })
  ];
  const act=face(blocks[3],S*.97,H+.007);
  const base=new T.Vector3(),step=new T.Vector3(),lie=new T.Vector3(),
    turn=new T.Quaternion(),tip=new T.Quaternion(),spin=new T.Quaternion(),e=new T.Euler();
  // One block on its neighbour: how it tips, where it slides, how far it
  // jumps and turns. `n` counts from the bottom, the boss is the one with the face.
  let ax,az,slide,side,rise,spinY;

  function emote(t,k,p,n,count,boss,f,from){
    if(f.on){
      // The laugh starts in his boots and climbs. The quiff does the pointing.
      const h=t*10-n*1.15;
      rise=.11*max(0,sin(h));az+=.075*sin(h*.5+.6);spinY=.13*sin(h*.5);
      ax+=boss?.34*(1-f.back)-.3*f.back:.035*(1-f.back)-.03*f.back;
    }else if(k==='panic'){slide=.05*sin(t*40+n*2.4);if(boss)spinY=f.look*.8;}
    else if(k==='fume'){rise=n===0?0:.12*beat(p%.3,.04+n*.02,.1+n*.02,.12+n*.02,.24);az+=.03*sin(t*30+n);}
    else if(k==='gasp'||k==='notice'){rise=(.1+.16*n/count)*max(0,-f.squash*4)*(n?1:0);if(boss)spinY=f.look;}
    else if(k==='ouch'){const q=beat(p,-.02+n*.04,.1+n*.04,.25,1);az-=.1*q*sin(from);ax+=.1*q*cos(from);}
  }

  function poke(p,n,boss){
    // He has no finger. He has a bottom block.
    if(!n)slide=.85*beat(p,.36,.5,.55,.76)-.16*span(p,.2,.34,.1);
    ax+=(boss?.42:.06)*span(p,.3,.75,.16)*(n?1:0);
  }

  function glance(u){
    // Nothing to the left, nothing to the right, nothing behind him either.
    spinY=1.3*beat(u,.02,.1,.2,.26)-1.3*beat(u,.24,.33,.43,.5)+2*PI*ease((u-.55)/.33);
    rise=.09*beat(u,.55,.6,.82,.9);
  }

  function takeAim(t,u,n,boss){
    // Weight back, and the bottom block rattles like a loose tooth.
    if(!n){slide=-.52*ease((u-.1)/.45)+.06*sin(t*70)*ease((u-.5)/.2);side=.3*sin(u*PI*6)*beat(u,.05,.25,.7,.95);}
    else ax+=boss?.3*ease(u/.3)-.5*ease((u-.8)/.2):-.03;
    if(!n)ax-=.09*ease((u-.1)/.45);
  }

  return (t,k,p,m,w,c)=>{
    const boot=c.mode==='kick',f=feel(t,k,p,c,8,.6),what=k==='act'?c.extra.act:'';
    const wind=k==='wind'&&!boot,strike=k==='strike'&&!boot,down=k==='down',recover=k==='recover',stun=k==='stun';
    const count=max(1,min(4,c.extra.blocks??4)),gone=4-count,nerve=NERVE[count];
    const drop=c.extra.drop||0,fallen=1-drop;
    const back=wind?ease((p-.61)/.2)+.09*beat(p,.75,.84,.86,1):strike?1-ease(p/.4):0;
    const loose=down?0:strike?1-ease(p/.35):1;
    const fall=strike?half*p**2.5:0;
    const alarm=drop?beat(fallen,.2,.42,.78,1):0;
    const jolt=drop?recoil(clamp01((fallen-.5)/.5),2.5):0;
    const calm=wind?1-ease(p/.2):strike?0:1;
    // The blend at a phase change must not add a squash to a rigid tower.
    if(!stun&&k!=='die'){body.scale.setScalar(1);body.rotation.set(0,0,0);body.position.y=0;}
    const look=k==='idle'&&c.extra.calm?now(t,8.2,2.4,2):-1,preen=k==='idle'&&c.extra.calm?now(t,8.2,1.9,5.6):-1;
    const aim=k==='wind'&&boot?p:-1;
    base.set(0,0,0);turn.identity();
    let height=0,slideLast=0,sideLast=0;
    for(let i=0;i<4;i++){
      const b=blocks[i];
      b.visible=i>=gone;
      if(!b.visible)continue;
      const n=i-gone,boss=i===3;
      const s=stun?1-ease((p-.6)/.4):0;
      ax=slide=side=rise=spinY=0;
      az=calm*(.011*sin(t*1.7-n*.55)+m*.06*sin(t*7-n*1.1)*(n?-.5:1));
      // Later blocks answer late, so the sway travels up the tower like a whip.
      if(wind){
        const q=p-n*.018;
        for(const {from,size} of SWAYS)az+=size*nerve*beat(q,from,from+.1,from+.13,from+.235);
      }
      ax-=back*nerve*(n?.1:.06);
      if(stun)az+=.1*s*sin(p*PI*6-n*1.3);
      if(f.mood)emote(t,k,p,n,count,boss,f,c.extra.from||0);
      if(what==='poke'){
        poke(p,n,boss);
      }else if(what){
        az+=.085*sin(p*PI*2-n*.4);rise=n?.07*(.5-.5*cos(p*PI*4-n*.6)):0;
        if(boss)ax+=.2*sin(p*PI*2);
      }
      if(look>=0&&boss)glance(look);
      if(preen>=0){
        const q=beat(preen,n*.09,.12+n*.09,.15+n*.09,.34+n*.09);
        rise=n?.13*q:0;spinY=(n%2?1:-1)*.25*q;
      }
      if(aim>=0)takeAim(t,aim,n,boss);
      if(boss)ax+=.36*alarm+.05*calm*(1+sin(t*.9))*(1-m);
      // After a punch the stack drops in order, bottom block first.
      const gap=drop?closed(fallen,n)-(n?closed(fallen,n-1):0):0;
      const slop=SLOP[i],kick=loose*(1+1.6*jolt*(n%2?-1:1));
      // Tilt over an edge, like a real block. Nothing sinks into its neighbour.
      step.set((n?slop.x*kick:0)+(n===1?-sideLast:0)+side,gap+rise+H*(sin(abs(ax))+sin(abs(az))),(n?slop.z*kick:0)+(n===1?-slideLast:0)+slide);
      slideLast=slide;sideLast=side;
      base.add(step.applyQuaternion(turn));
      turn.multiply(tip.setFromEuler(e.set(ax,0,az)));
      b.position.copy(step.set(0,H,0).applyQuaternion(turn)).add(base);
      base.add(step.set(0,S,0).applyQuaternion(turn));
      b.quaternion.copy(turn).multiply(tip.setFromAxisAngle(Y,slop.twist*loose+spinY));
      let squash=0,seated=1;
      if(fall){
        // Rigid topple over the front bottom edge.
        const y=b.position.y,z=b.position.z-H,cf=cos(fall),sf=sin(fall);
        b.position.y=y*cf-z*sf;b.position.z=y*sf+z*cf+H;
        b.quaternion.premultiply(tip.setFromAxisAngle(X,fall));
      }else if(down||recover){
        // The head clatters round to face the sky, so nobody misses the look.
        const q=recover?clamp01((p-.05-n*.17)/.33):0,u=ease(q);
        const roll=boss?PI*(down?ease((p-.015)/.12):1):0;
        const air=down?(boss?.3*hop(clamp01(p/.15)):.075*hop(clamp01((p-.004-n*.008)/.055))):0;
        const shiver=down?.018*sin(t*52+n*2)*ease((p-.86)/.1):.018*sin(t*52+n*2)*(1-clamp01(p/.05+n*.4));
        lie.set(shiver,H+air,H+S*(n+.5));
        b.position.set(mix(lie.x,b.position.x,u),mix(lie.y,b.position.y,ease(q*1.25))+(.42+.12*n)*hop(q)+H*(cos(half*(1-u))+sin(half*(1-u))-1),mix(lie.z,b.position.z,u));
        e.set(half*(1-u),0,0);
        tip.setFromEuler(e).multiply(spin.setFromAxisAngle(Y,roll*(1-u)));
        b.quaternion.slerp(tip,1-u);
        seated=u;
        squash=recover?.13*beat(p,.35+n*.17,.4+n*.17,.41+n*.17,.5+n*.17):0;
      }
      // Squeezed from the top, so the bottom face stays on its neighbour.
      b.scale.set(1+.5*squash,1-squash,1+.5*squash);
      b.position.y-=squash*H+height*seated;
      height+=squash*S;
    }
    if(k==='die'){
      // The stack goes every way at once and the head drops straight down.
      for(let i=0;i<3;i++)blocks[i].position.x+=(i%2?1:-1)*.9*p*(i+1)*.5;
      tumble(body,p,c,S*count,.2);
    }else if(k==='idle'||f.mood||what)wear(body,f,k==='ouch'?0:.2);
    act(f.mood?f.mood:what?(what==='poke'?(p>.4&&p<.8?'haha':'smug'):p<.5?'smug':'haha'):aim>=0?(p<.5?'smug':'angry'):boot&&k==='strike'?'bellow':
      look>=0?(look<.5?'angry':'shock'):preen>=0?'smug':alarm>.1?'shock':wind?(p<.6?'smug':p<.8?'shock':'grit'):strike?'bellow':
      down?(p<.5?'dazed':'angry'):recover?(p<.7?'grit':'idle'):stun?'dazed':'idle');
  };
}
