// North is -Z everywhere, including the close combat camera. Bridges and
// rooftops use the same dimensions for walking, rendering and the pocket map.
import {yard,populateYard,yardTip,yardOpen,islandLines} from './yard.js';
import {Fight,STEP,MAX_HP} from './fight.js';
import {RUN} from './dash.js';
import {route,finale,districts,validStop} from './song.js';
import {acquire,recallHands} from './hands.js';
import {heightAt,buildCourse,patrol,machinery} from './course.js';

const {abs,hypot,min,max,PI}=Math;
const bit=i=>1<<i;
export const found=(mask,i)=>!!(mask&bit(i));
export const count=mask=>mask?1+count(mask&(mask-1)):0;
export const voicesIn=(mask,d)=>count((mask>>>(4*d))&15);
export const allVoices=bit(finale)-1;
export function available(mask,i){
  const base=i-i%4, prior=bit(base)-1;
  if((mask&prior)!==prior)return false;
  return i===base || found(mask,base)&&(i%4!==3||found(mask,base+1)&&found(mask,base+2));
}
export function readVoices(legacy,raw){
  const old=bit(validStop(legacy))-1, mask=Number(raw);
  if(!Number.isInteger(mask)||mask<0||mask>allVoices)return old;
  // Salvage a valid prefix even if an interrupted write leaves impossible bits.
  let result=old;
  for(let i=0;i<finale;i++)if(found(mask,i)&&available(result,i))result|=bit(i);
  return result;
}
export function nextStop(mask){
  for(let i=0;i<finale;i++)if(!found(mask,i))return i;
  return finale;
}
export const sides=[
  ['First light','The clock used to wake the whole street. One morning it called out and nobody answered.'],
  ['Last train','The conductor kept one whistle under his hat, just in case somebody came home late.'],
  ['Wild chorus','The first voice the Crown took was the echo in his own garden.'],
  ['One more song','On the back of the Crown’s record someone scratched “Please stay for one more song.”'],
  ['Low tide','At night the lighthouse taps out a tune for the ships that never came back.'],
  ['Curtain call','Long before he wore a crown, the Bruiser played the triangle. He only had one note.']
];
export const blocks=[], courts=[], decks=[], roads=[];
function deck(block,x,z,y,w,d,type,index){
  const node={x,z,y,w,d,type,index,district:block.district};
  block.decks.push(node);
  decks.push(node);
  if(type==='court')courts[index]=node;
  return node;
}
function bridge(block,a,b,w=4.6,gate=-1,bonus=false){
  // Each bridge begins flush at one lip and ends flush at the other.
  const cross=a.x!==b.x, axis=cross?'x':'z', span=cross?'w':'d';
  if(cross&&a.z!==b.z)throw Error('Use a landing to turn a bridge');
  const dir=Math.sign(b[axis]-a[axis]);
  const from=a[axis]+dir*a[span]/2, to=b[axis]-dir*b[span]/2;
  const road={x:a.x,z:a.z,w,d:w,a,b,from,to,axis,span,dir,gate,bonus,district:block.district};
  road[axis]=(from+to)/2;
  road[span]=abs(to-from);
  if(a===block.first&&cross){
    // A take-off lip and a catch lip, rendered from these exact endpoints.
    const width=block.district<2?2.1:block.district<4?2.36:2.6;
    const center=from+dir*(road.w*.58);
    road.gap={start:center-dir*width/2,end:center+dir*width/2};
  }
  block.roads.push(road);roads.push(road);
}
// Two routes around each landmark. Off the main ring the copper stepping
// stones end in a lost record. Both side streets cross a broken bridge.
const plans=[
  // left, right, length, side heights, top, record side, record bend
  [31,31,32,1.8,1.8,3.6,-1,0],
  [37,28,36,3.5,-1,2.5,1,1],
  [29,34,39,1,4.2,2,-1,-1],
  [34,38,32,-1,3.1,4.3,1,0],
  [37,30,38,2.7,-1.7,1,1,-1],
  [31,33,35,3.8,3.8,5.6,-1,1]
];
let front=0;
for(const [district,[left,right,length,low,high,top,side,bend]] of plans.entries()){
  const block={district,front,back:front-length,roads:[],decks:[],side};
  blocks.push(block);
  const add=(x,z,y,w,d,type='pier',index)=>deck(block,x,z+front,y,w,d,type,index);
  const link=(...args)=>bridge(block,...args);
  const court=(x,z,y,n)=>add(x,z,y,20,12,'court',district*4+n);
  const first=court(0,0,0,0), last=court(0,-length,top,3);
  block.first=first;block.last=last;
  block.entry=add(0,16,0,12,8,'entry');
  link(block.entry,first,5.6);
  if(district)link(blocks[district-1].last,block.entry,5.6,district*4-1);
  for(const s of [-1,1]){
    const x=s<0?-left:right, y=s<0?low:high;
    const wing=court(x,0,y,s<0?1:2);
    const turn=add(x,-length,top,10,9);
    const mid=add(x,-length/2,(y+top)/2,9,7);
    link(first,wing,6.6);link(wing,mid);link(mid,turn);link(turn,last);
    if(s!==side)continue;
    // Even the bent routes work using only cardinal
    // directions. The same keys lead back to the side street.
    const start=x-8*s;
    block.steps=[mid];
    for(let i=0;i<3;i++){
      const k=bend&&i>=1?1:0;
      const p=add(start-s*4.8*(i-k),-length/2+4.8*bend*k,mid.y+1+i*.9,
        i===2?5:3.3,i===2?5:3.3,i===2?'disc':'key');
      block.steps.push(p);
      if(i===2)block.disc=p;
    }
    // A record lowers a shortcut to the north street. Meet the transverse
    // road exactly at its edge so there are no overlapping walkable faces.
    link(block.disc,{x:block.disc.x,z:block.back,y:top,d:4.6},4.1,-1,true);
  }
  front=block.back-36;
}
const end=blocks.at(-1);
bridge(end,end.last,deck(end,0,front+7,6,20,12,'court',finale),5.6,finale-1);

export function openRoad(mask,r,records=0){
  if(r.requires)return (mask&r.requires)===r.requires;
  if(r.bonus)return found(records,r.district);
  return r.gate<0||found(mask,r.gate);
}
const within=(p,x,z,slop)=>abs(x-p.x)<=p.w/2+slop&&abs(z-p.z)<=p.d/2+slop;
const streets={decks,roads};
export function ground(x,z,mask,slop=0,records=0,{decks,roads}=streets){
  for(const p of decks)if((!p.requires||openRoad(mask,p))&&within(p,x,z,slop))return {p,y:p.y};
  for(const p of roads){
    if(!openRoad(mask,p,records)||!within(p,x,z,slop))continue;
    const u=p.axis==='x'?x:z;
    if(p.gap&&(u-p.gap.start)*p.dir>slop&&(p.gap.end-u)*p.dir>slop)continue;
    return {p,y:heightAt(p,x,z)};
  }
  return null;
}
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const bellRange=3.7;
export const ready=(mask,i)=>available(mask,i)&&!found(mask,i);
const note='Move up · Hold V to fire · X catches the hammer';
export const entryTime=.56;

export class City extends Fight {
  // No wave director on the street. Only Midnight changes the camera
  // and hands control over to a separate, enclosed battle.
  spawn(){}
  schedule(){}
  constructor(emit,mask=0,records=0,at=nextStop(mask),returning=false,compact=false){
    super(emit);
    this.city=true;
    this.compact=compact;
    this.layout=compact?yard:streets;
    this.started=!compact;
    this.tuned=mask;
    this.mask=mask;
    this.voices=count(mask);
    this.records=compact?0:records&63;
    this.heart=0;
    this.status='live';
    this.foes=[];this.rings=[];this.nextAttack=0;
    Object.assign(this,compact?populateYard(mask):buildCourse(blocks,mask));
    // Nearest-first targeting reshuffles patrols. The rig belongs to the
    // individual, so swapping places never exchanges faces or KO fragments.
    const copies={};
    for(const a of this.patrols){
      const key=a.element?a.element+'/'+a.kind:a.kind,n=copies[key]||0;
      a.rigKey=n?key+'#'+n:key;
      copies[key]=n+1;
    }
    this.nearby=[];
    this.flashTime=this.fall=this.approach=0;
    const i=validStop(at),court=compact?yard.decks.find(p=>p.index===i):courts[i];
    const start=!compact&&i%4===0&&i!==finale&&!returning?blocks[court.district].entry:court;
    const h=this.hero;
    h.x=start.x;h.z=start.z+(start===court?3:1);
    if(compact){
      h.x=returning?court.bx:0;
      h.z=returning?court.bz+1.65:7.65;
      h.inv=returning?1:0;
      this.started=returning;
    }
    this.settle(ground(h.x,h.z,mask,0,records,this.layout));
    if(returning)this.say(route[i].name+'   “'+(compact?islandLines[i]:route[i].line)+'”',4.5);
    else if(start.type==='entry')this.say(districts[this.district][1],4.3);
    this.checkpoint=i;
    patrol(this);machinery(this);this.guide();
  }
  say(line,seconds){
    this.flashTime=seconds;
    this.message=line;
  }
  settle({p,y}){
    const h=this.hero,previous=this.surface,previousZ=this.safeZ;
    this.surface=p;this.height=this.safeY=y;
    this.safeX=h.x;this.safeZ=h.z;
    const d=p.axis&&p.gate>=0&&h.z>p.z?p.a.district:p.district;
    if(this.compact){
      this.district=d;
      // Only the Wheel lane is Spike Crossing. Name vertical links for
      // their destination and keep that name while stopped or recoiling.
      if(p.name)this.title=p.name;
      else if(previous!==p||h.move&&Math.abs(h.z-previousZ)>.008)
        this.title='To '+(h.z<previousZ?p.b:p.a).name;
    }else if(d!==this.district){
      this.district=d;
      this.title=districts[d][0];
      if(this.time)this.say(districts[d][1],4.3);
    }
  }
  confine(h){
    if(this.fall)return;
    // A jump can just clear either missing bridge. Keep Pip outside the
    // locked Crown wall so a missed crossing drops into the water.
    if(this.compact&&!yardOpen(this.mask,finale))
      h.z=max(h.z,yard.last.z+yard.last.d/2+h.r);
    if(h.jump||h.phase==='dash'||h.glide){
      this.air=true;
      // Follow a sloped bridge through a dash. For a rising step, lift
      // the baseline as Pip comes down instead of snapping on touchdown.
      const under=ground(h.x,h.z,this.mask,.09,this.records,this.layout);
      if(under&&abs(under.y-this.safeY)<(this.compact?2:1.8)){
        const follow=under.p.axis?1:.21;
        this.height+=(under.y-this.height)*follow;
      }
      return;
    }
    const wasAir=this.air;
    this.air=this.spring=false;
    const check=(x,z)=>{
      const floor=ground(x,z,this.mask,.09,this.records,this.layout);
      return floor && floor.y-this.safeY<=(wasAir?this.compact?2:1.8:.26)?floor:null;
    };
    let floor=check(h.x,h.z);
    if(!floor&&wasAir){
      this.fall=STEP;
      this.event('relayDrop',h);
      return;
    }
    // Always allow sliding along the edge with a digital stick. Only a
    // mistimed leap or dash can drop Pip into the canal.
    if(!floor){
      if((floor=check(h.x,this.safeZ)))h.z=this.safeZ;
      else if((floor=check(this.safeX,h.z)))h.x=this.safeX;
      else {h.x=this.safeX;h.z=this.safeZ;return}
    }
    this.settle(floor);
  }
  // Kit teaches the catch. The two side islands ask for a follow-up:
  // land the return shot or bank a second catch. A KO always works.
  tune(i,spent=false){
    if(!this.compact||i==null||found(this.tuned,i))return;
    this.tuned|=bit(i);
    this.opened=i;this.openedAt=this.time;this.spentEncore=spent;
    const {bx:x,bz:z}=i===finale?yard.last:this.layout.decks[i];
    this.event('relayLand',{x,z});
  }
  threat(origin,low){
    const caught=super.threat(origin,low);
    if(caught&&this.compact){
      const h=this.hero,{index:i,bx,bz}=this.surface;
      // The first standing catch can happen all the way back at spawn.
      // Allow a direct run to Kit plus time to start moving and fire.
      if(i===0&&!this.tuned&&this.parries===1){
        const run=(hypot(bx-h.x,bz-h.z)-bellRange)/RUN;
        h.riposte=max(h.riposte,min(1.95,run+.6));
      }
      h.riposteSpan=h.riposte;
      if(i===0||i===finale||h.chord>=2)this.tune(i);
    }
    return caught;
  }
  damage(a,n,source,label,encore=false){
    super.damage(a,n,source,label);
    const spent=encore&&source===this.hero;
    if(!a.hp||spent)this.tune(a.voice,spent);
  }
  get block(){return this.compact?yard:blocks[this.district]}
  ringing(i){
    return this.compact?yardOpen(this.mask,i)&&found(this.tuned,i):ready(this.mask,i);
  }
  guide(){
    const h=this.hero,p=this.surface,i=p.index;
    const active=p.type==='court'&&this.ringing(i);
    const spot=this.compact?{x:p.bx,z:p.bz}:p;
    // Keep a singer targeted through recoil at the edge of the circle.
    // Only a hand released at that bell can keep it live until contact.
    const aimed=this.compact&&i<3&&this.bell?.index===i&&
      this.hands.some(hand=>hand.phase==='out'&&hand.bell===i);
    const near=active&&!this.fall&&(aimed||distance(spot,h)<(i===finale&&!this.compact?7.5:bellRange));
    this.index=i??this.district*4;
    if(!near)this.bell=null;
    else if(this.bell?.index!==i){
      this.bell={index:i,kind:'bell',x:spot.x,z:spot.z,y:.65,hp:1,r:1.02,phase:'idle'};
    }
    acquire(this);
    if(this.compact){this.tip=yardTip(this);return}
    const d=this.district, n=voicesIn(this.mask,d), base=d*4;
    const west=!found(this.mask,base+1), enemy=this.targetFoe;
    const trap=this.nearby.find(m=>m.phase==='wind'&&distance(m,h)<m.r+1.8);
    this.tip=near?i===finale?'V to ring midnight':'V to free '+route[i].name:
      trap?trap.kind==='saw'?'C over the teeth · X to catch':'X when diamonds turn mint':
      h.riposte>0?'V to fire both hands · Encore!':
      p.gap?'Run over the spring · C or dash across the break':
      this.flashTime>0?this.message:
      enemy?enemy.name+'   ·   Hold V to fire · X at impact':
      p.type==='disc'&&found(this.records,d)?'Shortcut open · Cross the new bridge to the north street':
      p.type==='key'||p.type==='disc'||p===blocks[d].steps[0]&&!found(this.records,d)?
        'C to jump between the copper keys':
      n===0?note:n===1?'Two bells awake · Take either spring bridge':
      n===2?'Find '+route[base+(west?1:2)].name+' on the '+(west?'west':'east')+' side':
      n===3?'Both voices are back · Head north to '+route[base+3].name:
      d===5?'The Crown is waiting · Cross the north bridge':'North bridge open · '+districts[d+1][0]+' ahead';
  }
  ring(power=false){
    const bell=this.bell;
    if(!bell||this.approach||this.fall)return;
    const i=bell.index,h=this.hero;
    this.bell=this.targetFoe=null;
    if(i===finale){
      this.entering=this.compact?yard.last:courts[i];this.approach=STEP;
      this.foes=[];this.rings=[];
      recallHands(h);
      this.event(this.compact?'triangle':'relayLand',bell,'',4);
      return;
    }
    // A bell has targeting priority. Let a banked Encore carry through
    // the rescue and make breathing room without cancelling locked attacks.
    const gold=power&&this.compact;
    if(gold){
      this.pulse={x:bell.x,z:bell.z,at:this.time,hit:new Set(),bell:true};
      // Like the rescued singers, gold notes survive a retry at this bell.
      if(this.short)this.short.golden|=bit(i);
    }
    this.mask|=bit(i);this.voices=count(this.mask);this.checkpoint=i;
    this.sungAt=this.time;
    // The note leaves the raised stand exactly where the hands touched
    // it. Sprinting away or jumping after the rescue mustn't drag it.
    if(this.compact)this.ringFrom={x:h.x,y:h.y,z:h.z,age:this.opened===i?this.time-this.openedAt:Infinity};
    h.hp=min(MAX_HP,h.hp+1);h.inv=max(h.inv,.64);
    this.event('rescue',bell,route[i].name.toUpperCase()+(gold?' + GOLD!':'!'));
    if(gold)this.event('goldNote',bell,'',1+i);
    const line=this.compact&&this.mask===7?'His triangle! That’s how we call him!':
      gold&&this.short?.golden===bit(i)?'A gold note! You saved that catch for me!':
      this.compact?islandLines[i]:route[i].line;
    this.say(route[i].name+'   “'+line+'”',3.15);
  }
  step(input,dt=STEP){
    if(this.status!=='live')return;
    if(this.freeze>0){this.freeze-=dt;return}
    this.time+=dt;
    if((this.chainTime-=dt)<=0)this.chain=0;
    this.flashTime=max(0,this.flashTime-dt);
    const h=this.hero;
    if(this.approach){
      this.approach=min(entryTime,this.approach+dt);
      const t=this.approach/entryTime, k=t*t*(3-2*t);
      h.x=this.safeX+(this.entering.x-this.safeX)*k;
      h.z=this.safeZ+(this.entering.z+3-this.safeZ)*k;
      h.yaw=PI;h.move=1;h.phase='idle';h.launch=null;
      for(const hand of this.hands)hand.phase='dock';
      if(t===1)this.status='arrived';
      return;
    }
    if(this.fall){
      this.fall+=dt;h.y=-36*this.fall*this.fall;
      if(this.fall>=.32){
        Object.assign(h,{x:this.safeX,z:this.safeZ,y:0,phase:'idle',launch:null,vx:0,vz:0,dash:0,parry:0,guardAt:-Infinity,queuedGuard:null});
        this.fall=0;this.air=this.spring=false;this.height=this.safeY;h.inv=max(.55,h.inv);
        this.event('land',h,'',.3);
      }
      return;
    }
    if(!this.started&&(input.x||input.z||input.hit||input.jump||input.parry||input.dash)){
      this.started=true;this.startedAt=this.time;
    }
    patrol(this);
    this.guide();
    this.player(input,dt);
    if(this.fall||this.approach)return;
    machinery(this);
    this.combat(dt);
    if(this.fall||this.approach)return;
    const d=this.district,block=this.block;
    if(this.compact){
      if(!this.air&&!this.heart&&this.surface===block.heart&&distance(h,block.heart)<2){
        this.heart=1;this.pickedAt=this.time;
        this.event('heal',h,'SPARE HEART!');
      }
    }else if(!this.air&&this.surface===block.disc&&!found(this.records,d)&&distance(h,block.disc)<2){
      this.records|=bit(d);this.pickedAt=this.time;
      this.say('♫  '+sides[d][0]+'   ·   '+sides[d][1],5.3);
      this.event('rescue',h,'SHORTCUT!');
    }
    this.guide();
  }
}
