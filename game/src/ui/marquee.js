import {voiceMotifs} from '../core/voiceMotifs.js';
import {courts,voiceColors,stageOrder as gate} from '../core/palette.js';
import {HOOK,JAB} from '../combat/fight.js';
import {salvoLesson} from '../world/yard.js';

// The short firing buffer can outlive a tap. Only the physical switch
// matters for a release instruction, including during a frozen hit.
export function heldShot(touch,keyDown,pointerDown){
  if(touch&&(pointerDown||keyDown))return 'Shoot';
  return pointerDown?'Mouse':keyDown?'V':'';
}
export function islandCue(tip,held){
  return held&&tip===salvoLesson?'Release '+held+' to save a catch   ·   Catch twice for a Duet':tip;
}

// Use the existing round banner for one lesson on the opening pair.
// If Pip spent the catch on an Encore, a Duet is no longer possible.
export function duelCue(f,held=''){
  const a=f.crownDuel;
  if(f.status==='live'&&f.backbeat){
    const b=f.backbeat;
    if(b.returned)return f.hero.riposte&&!held?'Reversed!  /  Fire both hands':'Reversed!';
    if(b.row===2&&b.passed)return '';
    return b.row===1&&!b.passed?'Backbeat  /  Jump twice or catch':'Last row  /  Jump or catch';
  }
  if(f.status==='live'&&f.crownEcho){
    if(f.crownEcho.phase==='spin')return a.contacts.has(f.hero)?
      'Crown Echo  /  Three bells':'Spin  /  Jump or catch';
    if(f.crownEcho.phase==='cue')return ['','1','1  ·  2','1  ·  2  ·  3'][f.crownEcho.beat]+'   /   Ring on 4';
    return 'Jump or catch the ring';
  }
  if(!a||a.cycle!==1||!a.hp||f.status!=='live')return '';
  if(a.mode==='jab'&&!a.contacts.has(f.hero)&&(a.phase==='wind'||a.phase==='jab'&&a.p<JAB.end))
    return held?'Release '+held+'   /   Catch twice':'Catch jab + hook for a Duet';
  if(f.hero.riposte>0&&f.hero.chord===1&&
    (a.phase==='jab'&&a.deflected||a.mode==='hook'&&(a.phase==='wind'||a.phase==='hook'&&a.p<HOOK.end)))
    return held?'Release '+held+'   /   Catch the hook':'Catch the hook for a Duet';
  if(!held&&a.mode==='hook'&&a.deflected&&f.hero.riposte>0&&f.hero.chord===2)
    return 'Duet ready  /  Fire both hands';
  return '';
}

// Hover and keyboard share the same yellow selection. A touch goes straight
// into the mode. Native button activation still works from the tab order.
export function makeMarquee(home,pitch,onChoose){
  const buttons=Array.from(home.querySelectorAll('.actions button'));
  let index=-1;
  function choose(n){
    if(n===index)return;
    buttons[index]?.classList.remove('gold');
    index=n;
    buttons[index].classList.add('gold');
    pitch.textContent=buttons[index].dataset.pitch;
    onChoose?.(buttons[index].id);
  }
  buttons.forEach((button,i)=>{
    button.onfocus=()=>choose(i);
    button.onpointerenter=e=>{
      if(e.pointerType==='touch')return;
      // Let an Enter press activate the button the mouse just picked.
      if(buttons.includes(document.activeElement))button.focus({preventScroll:true});
      choose(i);
    };
  });
  return {
    reset:()=>choose(0),
    confirm:()=>buttons[index].click(),
    move:n=>buttons[(index+n+buttons.length)%buttons.length].focus({preventScroll:true})
  };
}

const hex=color=>'#'+color.toString(16).padStart(6,'0');
const names=['Kit','Otto','Nell'];

export function goldRecap(golden){
  if(!golden)return 'Try for a gold note! Catch a hit, then ring a bell with your Encore.';
  const missing=names.filter((_,i)=>!(golden&1<<i));
  if(!missing.length)return 'All three gold notes! Even the Bruiser sings along.';
  const earned=missing.length===1?'2 gold notes!':'1 gold note!';
  return earned+' Next run, ring '+missing[0]+'’s bell with an Encore.';
}

// Cut the crests from the same shapes as the bridge locks. The bell body
// is wide enough to read even at the smaller sizes in the rescue counter.
export function portrait(id){
  const crest=voiceMotifs[id].map(([x,y,w,h,angle,light])=>
    '<rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+
    '" transform="translate('+x+' '+y+') rotate('+(angle*180/Math.PI)+')"'+
    (light?' fill="#fff0c9"':'')+'/>').join('');
  return '<svg viewBox="0 0 44 48" focusable="false" aria-hidden="true" style="--paint:'+hex(voiceColors[id])+'">'+
    '<path fill="#10152c" d="M0 43V36L3 33 6 20 14 12H30L38 20 41 33 44 36V43H28L25 48H19L16 43Z"/>'+
    '<g fill="currentColor"><g transform="translate(22 15) scale(20 -18)">'+crest+'</g>'+
    '<path d="M3 40V37L6 34 9 21 15 15H29L35 21 38 34 41 37V40ZM18 42H26L24 45H20Z"/></g>'+
    '<path fill="#141629" d="M8 34 10 21H34L36 34Z"/>'+
    '<path fill="currentColor" d="M13 24H18V30H13ZM26 24H31V30H26Z"/>'+
    '<path class="note" d="M32 3V13H28L25 16V19L28 22H34L37 19V10L42 13V7L35 3Z"/></svg>';
}

export function makeSingers(chorus,kit,route){
  kit.innerHTML=portrait(0);
  chorus.innerHTML=gate.map(portrait).join('');
  let rescued,tuned,golden,location;
  return f=>{
    const zone=f.surface.index,notes=f.short?.golden||0;
    if(rescued===f.mask&&tuned===f.tuned&&golden===notes&&location===zone)return;
    rescued=f.mask;tuned=f.tuned;golden=notes;
    if(location!==zone){
      location=zone;
      route.style.setProperty('--paint',hex(courts[zone]?.accent??0xfff0c9));
    }
    const status=[];
    for(let i=0;i<gate.length;i++){
      const id=gate[i],mask=1<<id;
      const saved=!!(f.mask&mask),open=!!(f.tuned&mask);
      const badge=chorus.children[i];
      badge.classList.toggle('here',id===zone);
      badge.classList.toggle('open',open);
      badge.classList.toggle('saved',saved);
      badge.classList.toggle('golden',!!(golden&mask));
      status.push(names[id]+(golden&mask?' rescued with a gold note':saved?' rescued':open?' ready to ring':' captive'));
    }
    chorus.setAttribute('aria-label',status.join(', '));
  };
}

// Keep the pause screen useful as a quick reminder at the current obstacle.
// Progress and attack state come from the live run, including checkpoint retries.
export function islesHint(f,touch){
  const guard=touch?'Prism':'X',fire=touch?'Shoot':'V',ring=touch?'Ring':'V';
  if(!f.city){
    if(f.crownDuel?.phase==='die')return 'The crown is broken.\nThe three singers are ready for their last note.';
    if(f.crownDuel?.phase==='roar')return 'Jump the shockwave or catch it with '+guard+'.\nWatch where the Bruiser lands. His spin comes next.';
    if(f.backbeat?.returned)return 'The reversed keys stun the Bruiser.\nFire both hands before he recovers.';
    if(f.backbeat)return 'Jump the red edge of each row.\nOr catch one with '+guard+' to turn the keys against him.';
    if(f.crownEcho?.phase==='ring')return 'Jump the ring or catch its edge.\nTime the catch as the white diamonds close.';
    if(f.crownEcho?.phase==='cue')return 'Count three bells. The ring starts on four.\nJump the ring or catch its edge with '+guard+'.';
    if(f.crownEcho||f.crownDuel?.phase==='bound'||f.crownDuel?.mode==='spin')
      return 'Jump the spin or catch the leading edge.\nThe white diamonds close as the hit reaches Pip.';
    if(f.crownDuel?.mode==='flat')return 'Jump the slide or catch it with '+guard+'.\nFire when the Bruiser opens up.';
    return 'Catch the jab and hook for a Duet.\nRelease '+fire+' to save the first catch. Fire after the second.';
  }
  if(f.approach)return 'The Bruiser heard his triangle.\nThe three singers will join you at ringside.';
  const i=f.surface.index;
  if(i===0&&!(f.tuned&1)&&!(f.mask&1))
    return 'Stand still. Tap '+guard+' as the diamonds close.\nCatch a hit or score a KO, then tap '+ring+' near Kit.';
  if(f.mask===7){
    const strike='Tap '+(touch?'Duel':'V')+' beside the triangle to call the Bruiser.';
    if(f.soundcheck?.hit)return f.surface===f.layout.last?
      'The roller is silent. Watch the stars.\n'+strike:
      'The roller is silent and the triangle is open.\nJump north or take a bridge to Crown Peak.';
    if(f.surface.type==='soundcheck')return f.soundcheck?.returned?
      'The keys are heading for the roller.\nJump north, then tap '+(touch?'Duel':'V')+' by the triangle.':
      'Stand still. Tap '+guard+' as the keys reach Pip.\nA catch stops the roller. You can also jump north.';
    if(f.surface.type==='heart'||f.surface.type==='key')
      return 'Jump north to the little keyboard.\nCatch its practice sweep to silence the roller.';
    if(f.surface!==f.layout.last)return 'Take either north bridge to Crown Peak.\nOr jump to the heart pads to try Soundcheck.';
    if(f.ringing(i))return strike+'\nStay outside the roller’s lane on your way in.';
    return 'Catch one hit or score a KO to unlock the triangle.\n'+strike;
  }
  if(i>=0&&i<3&&!(f.mask&1<<i)){
    if(f.ringing(i))return 'Tap '+ring+' beside '+names[i]+' to free the singer.\n'+
      (f.hero.riposte?'Ring the bell before your charge fades for a gold note.':
        'For a gold note, save a catch for the bell.');
    return 'Catch a hit, then shoot a guard with your Encore.\nTwo catches in a row or one KO also open '+names[i]+'’s bell.';
  }
  if(!(f.mask&1))return 'Find Kit on Breaker Beach.\nCatch a hammer or knock out a guard to open the bell.';
  if(f.mask===1)return 'Take the spring to Otto or the ramp to Nell.\nThe west path leads to ice. The east path leads to lava.';
  return (f.mask&2?'Head east to Nell on Lava Launch.':'Head west to Otto on Sawtooth Glacier.')+
    '\nCross the Wheel’s bridge or jump the heart pads.';
}
