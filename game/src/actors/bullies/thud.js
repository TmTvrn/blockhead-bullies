import * as T from 'three';
import {blue,gold,red} from '../../core/palette.js';
import {registerMask} from '../faces.js';
import {clamp01,ease} from '../../core/math.js';
import {ink} from '../kit/builder.js';
import {PI,sin,cos,max,abs,half,sides,beat,recoil,now} from '../kit/curves.js';
import {stand} from '../kit/body.js';
import {feel} from '../kit/feel.js';

// A long shift, a low brow and a full set of blocks for teeth.
registerMask('thud',{
  eyes:['low','low'],tense:['blade','wedge'],side:1,gasp:3,
  teeth:[-44,-12,-30,-12,-30,-19,-17,-19,-17,-12,-4,-12,-4,-19,9,-19,9,-12,22,-12,22,-19,33,-19,33,-12,44,-12,38,-33,-38,-33]
});

const TALL=1.9,TURNS=5,PITCH=.9,R=.43;

export function buildThud(part,body,face){
  const block=part(body,({box,poly})=>{
    box(red,0,1.05,0,2.44,1.62,2.44);
    // Everything he owns ends in a flat ink sole with gaps between the teeth.
    box(ink,0,.23,0,2.3,.14,2.3);
    for(const x of [-.9,-.3,.3,.9])for(const z of sides)box(ink,x,.12,z*1.02,.36,.24,.4);
    for(const x of sides)for(const z of [-.34,.34])box(ink,x*1.02,.12,z,.4,.24,.4);
    for(const x of sides)for(const z of sides)box(blue,x*1.14,1.06,z*1.14,.32,1.66,.32);
    // The deck is flat all the way out: a red field inside an ink rim, with a
    // gold plate on each corner that says a foot can go here.
    box(ink,0,1.875,0,2.56,.05,2.56);
    poly(red,[-1.1,-1.1,1.1,-1.1,1.1,1.1,-1.1,1.1],0,0,0,TALL+.005,-half);
    for(const x of sides)for(const z of sides)poly(gold,[-.24,-.24,.24,-.24,.24,.24,-.24,.24],z*.98,0,x*.98,TALL+.012,-half);
  });
  const mug=part(block,({box})=>{
    box(ink,0,0,-.05,1.86,1.36,.1);
    box(gold,0,0,.04,1.7,1.2,.2);
  },0,1.08,1.25);
  const act=face(mug,1.5,.147);
  // Baked with an open pitch, then each ring slides along the axis. The wire
  // keeps its thickness however far he hangs from the plate.
  const spring=part(body,({add})=>{
    const curve=[];
    for(let i=0;i<=TURNS*8;i++){
      const a=i*PI/4;
      curve.push(new T.Vector3(R*cos(a),i*PITCH/8,R*sin(a)));
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(curve),TURNS*7,.14,5,false),blue,0,0,0);
  });
  const wire=spring.geometry=spring.geometry.clone();
  const at=wire.attributes.position.setUsage(T.DynamicDrawUsage),along=new Float32Array(at.count),off=new Float32Array(at.count);
  for(let i=0;i<at.count;i++){
    const y=at.getY(i),a=Math.atan2(at.getZ(i),at.getX(i))/(2*PI);
    const centre=(a+Math.round(y/PITCH-a))*PITCH;
    along[i]=centre/(PITCH*TURNS);off[i]=y-centre;
  }
  let length=-1;
  function stretch(to){
    if(abs(to-length)<1e-4)return;
    length=to;
    for(let i=0;i<at.count;i++)at.setY(i,along[i]*to+off[i]);
    at.needsUpdate=true;
    wire.computeBoundingSphere();wire.computeBoundingBox();
  }
  const plate=part(body,({box,drum})=>{
    box(ink,0,.1,0,1.4,.2,1.4);
    box(blue,0,.29,0,1.06,.18,1.06);
    drum(ink,0,-.06,0,.6,.6,.12,8);
  });
  return (t,k,p,m,w,c)=>{
    const coil=max(.3,c.extra.coil??1.6),rider=!!c.extra.rider;
    const wind=k==='wind',strike=k==='strike',slam=k==='slam'||k==='recover',rise=k==='rise',stun=k==='stun';
    // The anchor never moves, so the block is squashed here and not by the cast.
    stand(body);
    let lift=0,tall=1,shake=0,rock=0,peek=0,tip=.05,roll=0,out=0,mood='idle';
    if(wind){
      // Double take, rattle, then up on the spring for a run at it.
      const see=beat(p,0,.12,.22,.36),up=ease((p-.42)/.34);
      peek=.17*see;tip=.05-.17*see+.12*up;roll=.1*see;
      shake=.055*sin(p*82)*beat(p,.22,.36,.62,.84);
      lift=.34*up-.1*beat(p,.22,.38,.4,.56);
      tall=1-.09*up+.05*see;
      mood=p<.3?'shock':'angry';
    }else if(strike){
      const go=ease(p/.3);
      lift=.34*(1-go);tall=1-.09*(1-go)+.17*go;tip=.17-.02*go;
      mood='bellow';
    }else if(slam){
      const hit=beat(p,0,.06,.11,.27),ring=recoil(clamp01((p-.2)/.4),2),smug=ease((p-.36)/.14);
      tall=1+.17*(1-ease(p/.05))-.27*hit+.06*ring;
      tip=.15-.23*smug+.1*ease((p-.88)/.12);peek=(.05+.025*abs(sin(p*15)))*smug*(1-ease((p-.88)/.12));
      roll=.11*smug*(1-ease((p-.88)/.12));
      mood=p<.18?'grit':p<.36?'blink':'smug';
    }else if(rise){
      // The spring does the lifting. He takes the credit.
      const effort=beat(p,.02,.16,.72,.92);
      tall=1+.085*effort*(.75+.25*sin(p*31));
      shake=.022*sin(p*120)*effort;rock=.022*sin(p*24)*effort;
      tip=.02+.03*ease((p-.8)/.2)+.1*effort;peek=-.07*effort;
      mood=p<.82?(p%.34<.17?'stun':'grit'):'idle';
    }else if(stun||k==='die'){
      const loose=1-ease((p-.6)/.4);
      rock=.07*sin(p*26)*loose;roll=.14*loose;mood='dazed';
    }
    // Bored. His whole face sags, then he hauls it back up.
    const bored=wind?1-ease(p/.16):rise?ease((p-.82)/.18):strike||slam||stun||k==='die'?0:1;
    if(bored){
      const sag=ease((t*.31)%1/.7)*(1-ease(((t*.31)%1-.82)/.18));
      peek-=.09*sag*bored;tip+=.1*sag*bored;roll+=.055*sin(t*.8)*bored;
    }
    const joy=k==='laugh'?1:c.extra.joy||0;
    if(joy&&!rider&&!wind&&!strike){
      const f=feel(t,'laugh',p,c,9);
      tall+=(.035-.07*f.ha)*joy;rock+=.022*sin(t*9)*joy;peek+=(.05+.05*f.ha)*joy;roll+=.12*sin(t*3.7)*joy;tip-=.16*f.back*joy;mood=f.mood;
    }else if(k==='idle'&&!rider&&(c.extra.coil??9)<9){
      // Hanging about all day is tiring.
      const yawn=now(t,11,2.4,3);
      if(yawn>=0){const gape=beat(yawn,0,.35,.62,.9);peek+=.1*gape;tall+=.05*gape;tip-=.12*gape;mood=yawn>.1&&yawn<.76?'yawn':'sleepy';}
    }
    if(rider){
      peek=.09+.015*sin(t*17);tip=-.24;out=.17;roll=.07*sin(t*3.1);mood='shock';
    }
    const wide=1-.62*(tall-1);
    block.position.set(shake,lift,0);
    block.rotation.z=rock;
    block.scale.set(wide,tall,wide);
    // Rocking digs a corner into the floor unless he is lifted by as much.
    block.position.y+=1.2*abs(sin(rock));
    mug.position.set(0,1.08+peek,1.25+out);
    mug.rotation.set(tip,0,roll);
    const deck=block.position.y+TALL*tall-.02,top=TALL+coil;
    spring.position.set(shake*.5,deck,0);
    stretch(max(.12,top-deck-.08));
    plate.position.y=top;
    act(mood);
  };
}
