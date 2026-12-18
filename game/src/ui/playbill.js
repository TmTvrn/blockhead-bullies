import {portrait} from './marquee.js';
import {stageOrder} from '../core/palette.js';

const notes=mask=>stageOrder.filter(id=>mask&(1<<id)).length;
const valid=(score,golden)=>Number.isSafeInteger(score)&&score>0&&score<=999999&&
  Number.isInteger(golden)&&golden>=0&&golden<=7;

function read(stored){
  if(typeof stored!=='string')return null;
  try{
    const {score,golden}=JSON.parse(stored);
    if(valid(score,golden))return {score,golden};
  }catch{
    // Corrupted or non-JSON storage entries fall back to no saved record.
  }
  return null;
}

// The same three faces appear on the bridge, at ringside and in the HUD.
function singers(best){
  const mask=best?.golden||0;
  const label=best?notes(mask)+' of 3 gold notes in one run':'Otto, Kit and Nell';
  const faces=stageOrder.map(id=>
    '<span class="'+(mask&(1<<id)?'earned':'')+'">'+portrait(id)+'</span>').join('');
  return '<span class="voices'+(best?'':' missing')+'" role="img" aria-label="'+label+'">'+faces+'</span>';
}

const number=score=>'<b>'+String(score).padStart(6,'0')+'</b>';

export function makePlaybill(el,stored,arcadeBest=0){
  let best=read(stored),mode;
  function show(id,high=arcadeBest){
    mode=id;
    arcadeBest=Number.isSafeInteger(high)&&high>=0?high:0;
    const arcade=id==='play'||id==='watch';
    el.hidden=!arcade&&id!=='alley';
    if(el.hidden)return;
    if(arcade)el.innerHTML='Arcade best'+number(arcadeBest);
    else if(!best)el.innerHTML='Missing voices'+singers(null);
    else el.innerHTML='<span class="bests"><span>Boss best'+number(best.score)+
      '</span><span>Gold notes'+singers(best)+'</span></span>';
  }

  // Score already includes the health bonus. The notes are a second record.
  // Keep a single winning performance intact even when two runs tie.
  function win(score,golden,latest){
    if(!valid(score,golden))return null;
    // A second tab can finish a run while this one is still fighting.
    // On ties preserve the stored performance, never union both masks.
    const saved=read(latest);
    for(const prior of [best,saved]){
      if(!prior)continue;
      score=Math.max(score,prior.score);
      if(notes(prior.golden)>=notes(golden))golden=prior.golden;
    }
    const previous=saved||best;
    best={score,golden};
    if(mode==='alley')show(mode);
    if(previous?.score===score&&previous.golden===golden)return null;
    return JSON.stringify(best);
  }
  show('alley');
  return {show,win};
}
