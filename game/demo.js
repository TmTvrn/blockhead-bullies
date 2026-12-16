import {PINCH, PARADE, STAMP, CAST, BLAST_RADIUS, POP} from './fight.js';
import {relayInput} from './relay.js';
import {skateIn} from './rotor.js';
import {snapIn} from './poles.js';
import {catchIn} from './timing.js';

const impact={pincer:PINCH.beat,bonk:.61,stepper:STAMP.beat,drill:.755,flame:CAST.beat,frost:CAST.beat};
const radius={pincer:PINCH.r,bonk:1.98,drill:1.68,stepper:STAMP.r,flame:CAST.circle};
const edge=n=>Math.sign(n)*Math.max(0,Math.abs(n)-1);
const open=a=>a.phase==='recover'||a.phase==='stun';

// Attract mode reads the visible tells and steers the same two hands as a
// player. No future state, auto-damage or special rules during takeover.
export function demoInput(f){
  if(f.relay)return relayInput(f);
  const h=f.hero;
  const distance=a=>Math.hypot(a.x-h.x,a.z-h.z);
  const enemies=f.foes.filter(a=>a.hp&&a.phase!=='enter');
  const move={x:0,z:0,hit:false,jump:false,parry:false};
  const aim=f.targetFoe;
  const steer=(x,z)=>{
    const scale=Math.max(1,Math.hypot(x,z));
    move.x=x/scale;move.z=z/scale;
  };
  if(aim){
    // Work in an arc just outside contact. At the rail, cut back into the
    // court. Keep the Bruiser close enough to show both halves of his hook.
    const d=distance(aim)||1,dx=(aim.x-h.x)/d,dz=(aim.z-h.z)/d;
    const reach=aim.kind==='bruiser'||aim.kind==='bomb'?2.86:4.35;
    const side=Math.sin(f.time*.99)>0?1:-1;
    const inward=Math.max(-1,Math.min(1,d-reach));
    steer(dx*inward+dz*side*.53-edge(h.x/6)*2.8,
          dz*inward-dx*side*.53-edge(h.z/3.35)*2.8);
    // In the boss duel hold back on his windup to catch the whole pattern.
    move.hit=aim.phase!=='roar'&&(h.riposte>0||open(aim)||aim.phase==='idle'||
      aim.kind!=='bruiser'&&(aim.phase!=='strike'||['bunker','vault','walker','wizard'].includes(aim.kind)));
    if(aim===f.crownDuel){
      // A jab and hook are close enough to bank a Duet. Show the player
      // how to hold the first catch, then fire both hands on the second.
      if(h.chord===1&&!open(aim)&&(aim.mode==='jab'||aim.mode==='hook'&&!aim.deflected))move.hit=false;
      if(h.counter&&f.crownGuard)move.hit=true;
      // Don't chase the leap. Stay on the open side and make the boss
      // come to us, with room to jump the incoming sweep on reaction.
      if(aim.phase==='bound'||aim.phase==='wind'&&f.crownEcho?.phase==='spin')steer(0,0);
    }
  }

  function guard(a,glide=false){
    if(h.parry||h.guardHeld||h.phase==='stun')return;
    move.parry=true;
    move.jump=false;
    if(glide)steer(a.x-h.x,a.z-h.z);
    else steer(0,0);
  }
  for(const a of enemies){
    if(move.parry)break;
    const k=a.mode,phase=a.phase,d=distance(a);
    const wind=phase==='wind'&&a.locked,strike=phase==='strike';
    const left=(1-a.p)*a.duration;
    if(a===f.crownDuel&&(wind||phase===k)){
      const due=catchIn(f);
      if(!a.contacts.has(h))steer(0,0);
      if(k==='jab'||k==='hook'){
        if(due<.08)guard(a);
      }else if(due<.17)move.jump=true;
      continue;
    }
    if(wind||strike){
      // Sidestep the Dasher into a portal or let a solo wheel rebound.
      if((f.gate?.saw===a&&!f.gate.used)||(k==='wheel'&&!a.leg&&enemies.length===1)){
        const u=Math.cos(a.yaw),v=-Math.sin(a.yaw);
        const side=a.x*u+a.z*v>0?-1:1;
        steer(u*side,v*side);
        continue;
      }
      if(impact[k]){
        // Pause under the opening hammer to show the catch, then shoot
        // both hands on the first beat of the recovery.
        const due=strike?(impact[k]-a.p)*a.duration:Infinity;
        if(due>0)steer(0,0);
        const near=k==='frost'?Math.min(Math.abs(a.aim.x-h.x),Math.abs(a.aim.z-h.z))<CAST.cross+h.r:
          distance(a.aim)<h.r+radius[k];
        if(near&&due>0){
          // Let the first boot hit the floor so the audience gets the
          // whole one-two. Catch the other boot and trip him on the spot.
          const jump=k==='bonk'&&enemies.length>1||k==='stepper'&&!a.stamp.second&&enemies.length===1;
          if(jump&&due<.16)move.jump=true;
          if(!jump&&due<.092)guard(a);
        }
      }
      if(k==='rotor'){
        const due=skateIn(a,h);
        if(due<.45)steer(0,0);
        if(due<.092)guard(a);
      }
      if(k==='vault'||k==='walker'){
        // Listen for the four laughs. Each descending note can be caught.
        steer(0,0);
        for(const s of a.shots)if(s.launched&&!s.landed&&s.p>.89&&distance(s.aim)<(k==='walker'?PARADE.r:BLAST_RADIUS)+h.r)guard(a);
      }
      if(k==='poles'){
        const due=snapIn(a,h);
        if(due<.34)steer(0,0);
        if(due<.092)guard(a);
      }
      if(k==='bomb'&&d<=POP.r+h.r){
        if(enemies.length===1||left<.26)steer(0,0);
        if(left<.092)guard(a);
      }
      if(k==='bunker'){
        // Run down the clear strip between the two saw paths.
        steer(a.x+Math.sin(a.yaw)*2.12-h.x,a.z+Math.cos(a.yaw)*2.12-h.z);
        if(strike)for(const b of a.blades)if(!b.blocked&&distance(b)<1.7)guard(a);
      }
      if(['kick','saw','mimic','wheel'].includes(k)){
        steer(0,0);
        if(wind&&left<.05&&d<2.65)guard(a);
        if(strike&&d<(k==='wheel'?3:3.45))guard(a,k!=='mimic'&&d>2.65);
      }
    }
    if(phase==='bounce'&&left<.05&&d<2.25)guard(a);
    if(phase==='jab'&&a.p<.17&&d<4.9)guard(a);
    if(phase==='hook'&&a.p>.1&&a.p<.25&&d<4)guard(a);
    if((phase==='spin'||phase==='flat'&&a.p>.04)&&d<4.6)move.jump=true;
  }
  if(f.backbeat&&!f.backbeat.returned){
    const b=f.backbeat;
    steer(0,0);
    move.hit=false;
    // Show both answers. Let the first line pass underneath, then
    // turn the second back with the same button as the hammer lesson.
    const due=catchIn(f);
    if(b.row===1&&!b.passed&&due<.18)move.jump=true;
    if(b.row===2&&!b.passed&&due<.08)guard(b);
  }else if(f.crownEcho&&f.crownEcho.phase!=='spin'){
    // Jump the first sweep, then catch its echo on the diamond cue.
    const due=catchIn(f);
    if(f.crownEcho.beat>=2)move.hit=false;
    // Back off the landing during the count. A little space gives the
    // wave time to travel and keeps the player outside the following jab.
    const e=f.crownEcho;
    const safeX=e.x+(e.x>0?-5:5);
    steer(safeX-h.x,Math.min(3.3,e.z+2.5)-h.z);
    if(due<.42)steer(0,0);
    if(due<.08)guard(e);
  }else if(!move.parry&&!h.jump){
    for(const wave of f.rings)if(!wave.passed&&distance(wave)-wave.r<1.82)move.jump=true;
  }
  return move;
}
