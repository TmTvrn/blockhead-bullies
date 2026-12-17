// A single friendly row demonstrates the organ before the two-row duel.
// Same two-beat lift and guard check, slower travel, no damage on a miss.
import {BAR} from './backbeat.js';
import {guarding} from './fight.js';

export function soundcheck(f){
  const h=f.hero,p=f.block.soundcheck,t=f.time;
  let b=f.soundcheck;
  if(b?.returned){
    if(b.hit)return;
    const u=Math.min(1,(t-b.returned)/b.turn);
    b.z=b.from+(b.end-b.from)*u*(2-u);
    if(u===1){
      b.hit=t;
      f.tune(f.block.last.index);
      f.event('keyReturn',{x:0,z:b.end},'ROLLER OFF!');
    }
    return;
  }
  const floor=f.surface;
  // Pitch follows the pad, so taking the route backwards plays it in reverse.
  if(!f.air&&floor!==f.lastPad){
    f.lastPad=floor;
    if(floor.type==='key'||floor===f.block.heart)f.event('relayLand',h,'',floor.type==='key'?1:2);
  }
  if(floor!==p){
    f.soundcheck=null;
    return;
  }
  const back=p.z-p.d/2,front=p.z+p.d/2;
  if(!b||t-b.at>BAR.lead+BAR.flight+.9){
    if(f.air)return;
    b=f.soundcheck={at:t,z:back,front,turn:.49,passed:false,launched:false};
    f.event('keyLift',p);
  }
  const age=t-b.at-BAR.lead;
  if(age>=0&&!b.launched){
    b.launched=true;
    f.event('keyRush',p);
  }
  b.z=back+p.d*Math.max(0,Math.min(1,age/BAR.flight));
  if(b.passed)return;
  // The last fraction of the sweep can end between simulation ticks.
  // Test the front lip once before retiring the row.
  if(age>=BAR.flight)b.passed=true;
  // Don't catch from a neighbouring deck, even during a jump to the north.
  if(Math.abs(h.x-p.x)>p.w/2+.09||h.z<back-.09||h.z>front+.09)return;
  const due=Math.min(1,Math.max(0,(h.z-back)/p.d))*BAR.flight-age;
  if(due>0){
    f.dangerIn=Math.min(f.dangerIn,due);
    return;
  }
  b.passed=true;
  if(guarding(h,t)&&f.threat({x:h.x,z:b.z-.6},true)){
    b.from=b.z;
    b.end=f.block.last.z+f.block.last.d/2-2;
    b.returned=t;
  }
}
