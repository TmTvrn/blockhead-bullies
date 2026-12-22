import {FirstCatch} from './ui/firstCatch.js';
import {demoInput} from './combat/demo.js';
import {ArcadeAudio} from './audio/audio.js';
import {Fight,STEP,PARRY,RIPOSTE,MAX_HP,roster,rounds} from './combat/fight.js';
import {Song,code,districts,route,finale,place} from './world/song.js';
import {City,readVoices,nextStop,available,count,found,voicesIn} from './world/city.js';
import {Color} from 'three';
import {View} from './render/view.js';
import {makePace} from './render/pace.js';
import {logo} from './ui/logo.js';
import {makePlaybill} from './ui/playbill.js';
import {makeMarquee,makeSingers,heldShot,islandCue,islesHint,duelCue,goldRecap} from './ui/marquee.js';
import {load,save,readNonNegInt} from './ui/storage.js';
import {makeStageHud,formatTime,pawn} from './ui/stageHud.js';
import {makeStageInput} from './ui/stageInput.js';
import {makeValley} from './stage/play.js';
import {makeTitle} from './render/stage/title.js';

const $=id=>document.getElementById(id);
const show=(id,visible)=>{const el=$(id);if(el.hidden!==!visible)el.hidden=!visible;};
const write=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text;};
const pad=n=>String(n).padStart(6,'0');
const tally=(n,word,plural=word+'s')=>n+' '+(n===1?word:plural);
const snd=new ArcadeAudio();
let view;
try{view=new View($('world'),$('labels'));}
catch(err){show('error',true);throw err;}
logo($('logo'));
const bill=makePlaybill($('record'),load('islesBest'));
// The playbill knows the older modes. Spring Valley only has a best time.
function playbill(id,best){
  bill.show(id,best);
  const time=id==='valley'?Number(load('valleyBest')):0;
  if(!(time>0))return;
  $('record').hidden=false;
  $('record').innerHTML='Spring Valley best<b>'+formatTime(time)+'</b>';
}
const marquee=makeMarquee($('home'),$('pitch'),id=>playbill(id));
const singers=makeSingers($('chorus'),$('kit'),$('route'));
let checkpoint=0,game=null,demo=false,assisted=false,screen='home',high=readNonNegInt('arcadeBest'),mute=load('mute')==='true',close=false;
const keys=new Set(),options=Object.keys(roster);
let pick=options.indexOf('wheel');
let touchX=0,touchZ=0,hitTouch=false,parry=false,dash=0,jump=0,tap=0,clock=0,lag=0,old=performance.now(),paused=false;
let dawn=null,guardDirection=null,dashDirection=null,graphicsLost=false;
let mask=readVoices(load('chorus'),load('voices')),records=Number(load('records'))&63;
let unlocked=count(mask),cleared=load('dawn')==='yes',stop=nextStop(mask);
const rescued=i=>i===finale?cleared:found(mask,i);
const reduceQuery=matchMedia('(prefers-reduced-motion: reduce)');
const coarseQuery=matchMedia('(pointer:coarse)');
let touch=coarseQuery.matches;
reduceQuery.addEventListener?.('change',e=>{view.reduce=e.matches;title?.dispose();title=null;});
coarseQuery.addEventListener?.('change',e=>{touch=view.touch=e.matches;});
const firstCatch=new FirstCatch(touch);
const chapters=[];
for(const [index,[title]] of districts.entries()){
  const row=$('songs').appendChild(document.createElement('div'));
  row.appendChild(document.createElement('strong')).textContent=title;
  for(let i=0;i<4;i++){
    const n=index*4+i,button=row.appendChild(document.createElement('button'));
    button.setAttribute('aria-label',code(n)+' '+route[n].name);
    button.onclick=()=>{track(n);button.blur();};
    chapters.push(button);
  }
}
chapters.push($('finale'));
$('finale').onclick=()=>{track(finale);$('finale').blur();};
function track(next){
  if(!available(mask,next)||next<0||next>finale)return;
  stop=next;
  chapters.forEach((b,i)=>{
    b.disabled=!available(mask,i);
    b.classList.toggle('found',rescued(i));
    b.setAttribute('aria-pressed',String(i===stop));
    if(i!==finale)b.textContent=b.disabled?'':rescued(i)?'♫':String(i%4+1);
  });
  const song=route[stop];
  write('saved',unlocked);
  write('hour',cleared?'12:00 AM':'11:59 PM');
  write('place',code(stop)+'  /  '+place(stop));
  write('goal',stop===finale?'Ring midnight':'Find '+song.name);
  write('lore',stop===finale?'Twenty-four voices. One last bully between us and morning.':districts[song.district][1]);
  show('replay',rescued(stop));
  snd.play('select');
}
function album(at=nextStop(mask)){
  game=null;
  select('album');
  track(at);
}
function sound(){
  snd.enable(!mute);
  if(!mute&&screen==='home')snd.warmup();
  $('sound').classList.toggle('off',mute);
  $('sound').setAttribute('aria-pressed',String(!mute));
  save('mute',mute);
}
sound();
const life=Array.from({length:MAX_HP},()=>$('health').appendChild(document.createElement('b')));
const steps=rounds.map(()=>$('steps').appendChild(document.createElement('b')));
function release(carry=false){
  guardDirection=dashDirection=null;
  dash=jump=tap=0;parry=false;
  if(game?.hero)game.hero.queuedGuard=null;
  // At the automatic duel handoff, carry continuous inputs only. A
  // held key will not send another down edge until it has been released.
  if(carry)return;
  keys.clear();
  touchX=touchZ=0;hitTouch=false;
  $('stick').firstElementChild.style.transform='';
}
// The title and Spring Valley borrow the older modes' renderer. Take its state
// down before the first loan and put it back when an older mode comes on.
let title=null,lent=null,wide=false;
const pace=makePace(sharp=>{view.sharp=sharp;view.size();});
function lend(){
  if(lent)return;
  const r=view.renderer;
  lent={shadows:r.shadowMap.enabled,type:r.shadowMap.type,clear:r.autoClear,tone:r.toneMapping,
    color:r.getClearColor(new Color()).getHex(),alpha:r.getClearAlpha()};
}
function reclaim(){
  if(!lent)return;
  const r=view.renderer;
  r.shadowMap.enabled=lent.shadows;r.shadowMap.type=lent.type;r.autoClear=lent.clear;r.toneMapping=lent.tone;
  r.setClearColor(lent.color,lent.alpha);
  r.setRenderTarget(null);r.setScissorTest(false);
  lent=null;
}
function drawTitle(dt){
  title??=makeTitle(view.renderer,{reduce:view.reduce});
  title.draw(dt);
}
function select(next,carry=false){
  screen=next;
  if(next==='home'||next==='stage')lend();else reclaim();
  // The title and the valley fill the window. The older modes keep the cabinet.
  document.body.classList.toggle('home',next==='home');
  document.body.classList.toggle('stage',next==='stage');
  if((next==='home'||next==='stage')!==wide){wide=!wide;view.sharp=wide?pace.scale:1;view.size();}
  pace.rest();
  if(next!=='end'){
    dawn=null;
    $('modal').classList.remove('dawn');
  }
  paused=next==='paused';
  $('modal').classList.toggle('islesPause',paused&&!!game?.short);
  release(carry);
  if(next==='home'){
    playbill('valley',high);
    marquee.reset();
  }
  show('album',next==='album');show('home',next==='home');show('select',next==='select');show('shade',!game&&next!=='home'&&next!=='stage');
  show('hud',next==='fight');show('pause',next==='fight'||next==='stage');
  show('modal',paused||next==='end');
  snd.golden=view.golden=game?.short?.golden||0;
  snd.music(next==='fight');
  if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
}
function change(n){
  pick=(pick+n+options.length)%options.length;
  const r=roster[options[pick]];
  write('pick',r[0]);write('pickTip',r[6]);
  snd.play('select');
}
function emit(e){
  if(e.type==='boss')snd.intensity(true);
  if(e.type==='rescue')snd.golden=view.golden=game?.short?.golden||0;
  view.event(e);
  const pan=e.type==='echoBell'?[0,-.72,-.45,.72][e.power]:
    game?.city?Math.max(-1,Math.min(1,(e.x-game.hero.x)/11)):e.x/10;
  snd.play(e.type==='wall'?'smash':e.type,pan,e.power);
}
// Spring Valley runs on the same renderer and canvas with its own loop, HUD
// and controls. It is built on first use.
let valley=null,stageHud=null,stageInput=null,opening=false;
const inValley=()=>screen==='stage';
// Building it takes a moment, so a curtain answers the button at once and goes
// up on the finished picture.
function startValley(watch=false){
  if(graphicsLost||opening)return;
  snd.start();
  if(valley){enterValley(watch);return;}
  opening=true;
  const curtain=$('curtain');
  curtain.innerHTML='<div>'+pawn()+'</div><b>Spring Valley</b>';
  curtain.hidden=false;
  curtain.onanimationend=e=>{if(e.target===curtain)curtain.hidden=true;};
  // The first frame paints it. The second is free to take its time.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    opening=false;
    enterValley(watch);
    curtain.classList.add('up');
  }));
}
function enterValley(watch){
  if(!valley){
    stageInput=makeStageInput({canvas:$('world'),touchRoot:$('stageTouch')});
    stageHud=makeStageHud($('cabinet'),{device:()=>stageInput.device,release:()=>stageInput.release()});
    valley=makeValley({renderer:view.renderer,canvas:$('world'),audio:snd,hud:stageHud,
      input:stageInput,reduce:view.reduce,onExit:leaveValley});
  }
  view.clear();
  game=null;demo=false;
  snd.intensity(false);
  select('stage');
  stageInput.attach();
  stageHud.show(true);
  show('demoBar',watch);
  document.body.classList.toggle('watching',watch);
  valley.start({watch});
}
function leaveValley(){
  if(!inValley())return;
  valley.stop();
  stageInput.detach();
  stageHud.show(false);
  show('demoBar',false);
  document.body.classList.remove('watching');
  select('home');
}
let overview=false;
// A saved bell is a checkpoint. Choosing an unheard voice plots the
// approach from a safe landing, never a warp past the obstacles.
function explore(at=nextStop(mask),returning=false,short=null){
  if(!short&&!found(mask,at)&&at!==finale&&at%4){
    const base=at-at%4;
    at=at%4===3?base+2:base;
    returning=true;
  }
  view.clear();
  demo=assisted=overview=false;
  snd.intensity(false);
  if(short)snd.singers(short.mask);else snd.voices=unlocked;
  show('menu',true);
  show('demoBar',false);
  $('hud').classList.remove('watching');
  $('modal').classList.add('story');
  game=short?new City(emit,short.mask,0,at,returning,true):
    new City(emit,mask,records,at,returning||found(mask,at));
  game.short=short;
  if(short){
    game.heart=short.heart;
    game.parries=short.parries;
    game.kos=short.kos;
  }
  if(short&&!short.mask&&!firstCatch.done){
    firstCatch.reset();
    game.lesson=firstCatch;
  }
  select('fight');lag=0;
  if(!returning)snd.play('start');
  hud();
}
function alley(){
  explore(0,false,{mask:0,golden:0,heart:0,parries:0,kos:0});
}
function start(practice='',watch=false,from=0,story=false,pack=0,short=null){
  const carry=game?.city&&game.status==='arrived';
  show('menu',true);
  checkpoint=from;
  demo=watch;
  assisted=watch||!story&&from>0;
  snd.intensity(false);
  show('demoBar',demo);
  $('hud').classList.toggle('watching',demo);
  view.clear();
  if(short)snd.singers(short.mask);else snd.voices=story?unlocked:0;
  $('modal').classList.toggle('story',story);
  write('menu',story?watch?'Route':'City':'Menu');
  game=story?new Song(emit,from,pack):new Fight(emit,practice,from);
  if(story){game.voices=unlocked;game.mask=mask;game.records=records;}
  if(short){
    game.short=short;
    game.mask=short.mask;game.heart=short.heart;
    game.title='Crown Peak  /  One last note';
    game.voices=3;
    write('menu','Title');
  }
  select('fight',carry);lag=0;
  snd.play('start');
  hud();
}
function takeover(){
  if(inValley()){
    if(!valley.demo)return;
    valley.takeover();
    $('take').blur();
    show('demoBar',false);
    document.body.classList.remove('watching');
    snd.play('select');
    return;
  }
  if(!demo||screen!=='fight')return;
  demo=false;
  $('take').blur();
  show('demoBar',false);
  $('hud').classList.remove('watching');
  snd.play('select');
}
function menu(){
  if(inValley())return leaveValley();
  if(game?.stop&&!game.short){
    demo=false;
    if(assisted||game.index===finale&&game.status==='win')album();
    else explore(game.index);
    return;
  }
  const practice=game?.practice;
  demo=false;game=null;select(practice?'select':'home');
  snd.play('select');
}
function pause(){
  if(screen!=='fight'&&!paused)return;
  snd.play('pause');
  if(paused){select('fight');return;}
  select('paused');
  write('result',game.title);write('banner','Paused');
  write('again','Resume');write('reset','Restart');show('reset',true);
  if(game.short){
    write('menu','Title');write('reset','Restart isles');
    write('recap',islesHint(game,touch));
    write('pauseKeys',touch?
      'Prism catches   ·   Move + Prism dashes   ·   Jump clears low hits   ·   Hold Shoot to fire':
      'WASD move   ·   X catches   ·   Move + X dashes   ·   C jumps   ·   Hold V to fire   ·   F '+(game.city?'map':'view'));
    return;
  }
  if(game.city){
    write('menu','Title');write('reset','Route');
    write('recap',unlocked+' of 24 voices   ·   '+count(records)+' of 6 records\n'+
      (touch?'Tap Ring by a bell to free its voice. Prism catches blows.':'V near a bell frees its voice. X catches blows and moving X dashes.')+' Take both spring bridges, then head north.\n'+
      'Copper keys lead to lost records. Choose Route for fast travel, demos and replays.');
    return;
  }
  const controls=touch?'Aim follows the nearest bully. Hold Shoot to fire. Jump over low attacks.':'Arrows or WASD move  ·  C jumps  ·  Hold V to shoot  ·  Auto-aim nearest  ·  F changes view';
  const guard=touch?'Tap Prism':'Tap X';
  const lesson=game.relay?'Jump across the keys. Stand still on the last one. '+guard+' as the ring touches you.':
    controls+'\n'+guard+' at impact to catch. Move with it to dash. Fire after a catch for Encore.\nTime your tap as the diamonds close. Save two catches for a Duet or three for a heal.';
  write('recap',game.relay?lesson:(touch?touchPrompt(game.tip,$('punch').textContent):game.tip)+'\n'+lesson);
}
function finishStop(win){
  const {index,stop:stage}=game;
  const record=win&&!assisted;
  if(record){
    if(index===finale){cleared=true;save('dawn','yes');}
    else mask|=1<<index;
    unlocked=count(mask);
    save('voices',mask);
    save('chorus',nextStop(mask));
  }
  const closing=index===finale;
  if(record&&!closing){
    explore(index,true);
    return;
  }
  if(win&&closing){
    dawn=clock;
    $('modal').classList.add('dawn');
    snd.voices=finale;
    snd.intensity(false);
    snd.music(!document.hidden);
  }
  write('result',assisted?'Demo  /  Progress unchanged':win?unlocked+' of 24 voices restored':game.title);
  write('banner',!win?'Try again':closing?'Good morning!':stage.name+' sings!');
  const line=!win?'Retry from this encounter with full health.':closing?
    'The clock strikes twelve. The Bruiser takes a bow. This time, everybody claps.':
    '“'+stage.line+'”';
  write('recap',win&&closing?line:line+'\n'+game.kos+' KOs   ·   '+game.parries+' catches   ·   '+game.bank+' friendly hits');
  write('again',!win?'Retry':'Route');
  write('reset',win?'Replay':'Restart stage');
  show('reset',!win||!closing);
  show('menu',!win||!assisted&&!closing);
}
function end(){
  show('menu',true);
  if(game.short){
    const win=game.status==='win',s=game.short;
    select('end');
    if(win){
      const best=bill.win(game.score,s.golden,load('islesBest'));
      if(best)save('islesBest',best);
      dawn=clock;
      snd.play(view.reduce?'triangle':'curtain');
      $('modal').classList.add('dawn');
      snd.intensity(false);snd.music(!document.hidden);
    }
    write('result',win?'Crash Isles   /   '+(s.golden===7?'Golden chorus':'All three voices rescued'):game.title);
    write('banner',win?'Crown down!':'One more time!');
    write('recap',win?goldRecap(s.golden)+'\n'+
      tally(game.parries+s.parries,'catch','catches')+'   ·   '+tally(game.kos+s.kos,'KO')+
      (s.heart===2?'   ·   1 reboot':s.heart?'   ·   Spare heart saved':'')+
      '   ·   '+game.score.toLocaleString('en-US')+' boss pts ('+game.healthBonus.toLocaleString('en-US')+' health bonus)':
      'Retry '+(game.city?s.mask?'at your last bell':'on Breaker Beach':'the Bruiser')+' with full health.');
    write('again',win?'Play again':'Retry');write('reset','Restart isles');
    write('menu','Title');show('reset',!win);
    return;
  }
  if(game.city){
    select('end');
    write('result',game.title+'   /   '+unlocked+' of 24 voices');
    write('banner','One more time!');
    write('recap','Retry from the last checkpoint with full health. Saved voices and records stay safe.');
    write('again','Retry');write('reset','Route');write('menu','Title');show('reset',true);
    return;
  }
  if(game.stop){
    select('end');
    finishStop(game.status==='win');
    return;
  }
  const win=game.status==='win',record=!assisted&&!game.practice&&game.score>high;
  if(record){high=game.score;save('arcadeBest',high);}
  select('end');
  write('result',checkpoint?'Checkpoint run':assisted?'Demo run':game.practice?'Practice complete':record?'New high score':game.title);
  write('banner',game.practice?'Knockout!':win?'Court champ!':'Game over');
  write('recap',pad(game.score)+' pts   ·   '+game.kos+' KOs   ·   '+game.parries+' parries   ·   '+game.bank+' friendly hits   ·   '+game.bestChain+'× best combo');
  const retry=!win&&game.index>0&&!game.practice;
  if(retry)write('recap',$('recap').textContent+'\nRetry from '+game.title+' with full health. New runs count toward high scores.');
  write('again',win?'Play again':retry?'Retry fight':'Retry');
  write('reset','New run');show('reset',retry);
}
function touchPrompt(tip,shot){
  return tip.replace('Release V','Release Shoot').replace(/\bX\b/g,'Prism').replace(/\bC jumps /g,'Jump over ').replace(/\bC\b/g,'Jump')
    .replace('Hold ↑','Move up').replace(/\bHold V\b/g,'Hold '+shot).replace('V near ','Tap Ring near ')
    .replace(/\bV (?:fires|to fire) both hands(?: for an Encore| · Encore!)?/,'Tap '+shot+' to fire both hands')
    .replace('V fires a stronger Encore','Tap '+shot+' to fire both hands')
    .replace(/\bV to /g,'Tap '+shot+' to ').replace(/\bV\b/g,shot);
}
function healthMeter(id,hp,max,unlimited=false){
  const el=$(id),value=unlimited?'Unlimited':hp+' of '+max;
  if(el.getAttribute('aria-valuetext')===value)return;
  el.setAttribute('aria-valuemax',max);
  el.setAttribute('aria-valuenow',unlimited?max:hp);
  el.setAttribute('aria-valuetext',value);
}
function hud(){
  const f=game, boss=f.foes.find(a=>a.kind==='bruiser');
  $('hud').classList.toggle('exploring',!!f.city);
  $('hud').classList.toggle('isles',!!f.compact);
  show('pilot',!f.city);show('health',true);show('total',!!f.city);
  show('brief',f.compact&&!f.started&&!overview);
  show('chorus',f.compact);
  if(f.compact)singers(f);
  write('score',f.compact?f.kos:f.city?count(records)+' / 6':pad(f.score));
  write('unit',f.compact?f.kos===1?'KO':'KOs':f.city?'Records':f.short?'Boss pts':'PTS');
  show('spare',f.heart===1);
  write('viewName',f.city?overview?f.compact?'Play':'Street':'Map':'View');
  show('touchMap',!f.relay);
  write('touchMap',f.city?(overview?f.compact?'Play':'Street':'Map'):close?'Wide':'Close');
  if(f.city)write('total',f.compact?f.voices+' / 3 voices':unlocked+' / 24 voices');
  const held=heldShot(touch,keys.has('KeyV'),hitTouch);
  const r=f.relay,cue=duelCue(f,held);
  $('hud').classList.toggle('crossing',!!r);
  $('route').classList.toggle('duel',!!f.crownDuel);
  $('route').classList.toggle('cue',!!cue);
  write('round',r?'Free '+f.stop.name+'  /  '+(r.furthest+1)+' of '+r.pads.length:
    f.practice?'Practice  /  '+f.title:cue||f.title);
  show('steps',!f.practice&&!f.compact);
  if(!f.practice&&!f.compact){
    const current=f.city?voicesIn(f.mask,f.district):r?r.furthest:f.stop?f.pack:f.index;
    const visible=f.city?4:r?r.pads.length:f.stop?f.stop.packs.length:rounds.length;
    steps.forEach((b,i)=>{
      if(b.hidden!==(i>=visible))b.hidden=i>=visible;
      const state=i===current?'now':i<current?'done':'';
      if(b.className!==state)b.className=state;
    });
  }
  life.forEach((e,i)=>e.classList.toggle('full',i<f.hero.hp));
  healthMeter('health',f.hero.hp,MAX_HP,f.practice);
  if(f.practice)write('health','∞');
  else if(!life[0].isConnected)$('health').replaceChildren(...life);
  for(let i=0;i<2;i++)$('ammo').children[i].classList.toggle('away',f.hands[i].phase!=='dock');
  write('guardName',f.hero.glide||!r&&f.hero.move&&!f.hero.parry?'Dash parry':'Prism');
  $('guard').classList.toggle('charging',!!f.hero.parry);
  $('guard').style.setProperty('--ready',(100-100*f.hero.parry/PARRY)+'%');
  $('parry').classList.toggle('charging',!!f.hero.parry);
  $('hud').classList.toggle('catchNow',!!f.lesson?.ready&&!overview);
  const primed=f.hero.riposte>0;
  if(primed)$(touch?'punch':'strike').style.setProperty('--bank',f.hero.riposte/(f.hero.riposteSpan||RIPOSTE));
  $('strike').classList.toggle('primed',primed);
  $('punch').classList.toggle('primed',primed);
  const shot=f.bell?(f.compact&&f.bell.index===finale?'Duel':'Ring'):primed?['','Encore','Duet','Chorus'][f.hero.chord]:'Shoot';
  write('attackName',shot);
  write('punch',shot);
  write('combo',f.chain>1?f.chain+' hits':'');
  show('boss',!!boss);
  $('route').classList.toggle('fury',!!boss?.enraged);
  if(boss){
    healthMeter('bar',boss.hp,boss.max);
    $('boss').classList.toggle('fury',boss.enraged);
    const fill=$('bar').firstElementChild,scale='scaleX('+boss.hp/boss.max+')';
    if(fill.style.transform!==scale)fill.style.transform=scale;
    const guarded=boss.hp>0&&!!f.crownGuard;
    const open=!guarded&&boss.hp>0&&(boss.deflected||boss.phase==='recover'||boss.phase==='stun');
    $('boss').classList.toggle('guarded',guarded);
    $('boss').classList.toggle('open',open);
    write('form',!boss.hp?'KO':guarded?'Guard':open?'Open':boss.enraged?'Fury':'Calm');
  }
  const left=f.city?f.approach?0:1:r?1:f.notice-f.time;
  show('prompt',!boss&&left>0);
  if(left>0){
    let tip=r?r.tip:f.compact?islandCue(f.tip,held):f.tip;
    if(f.compact&&overview)tip=(f.started?'Action stays live':'Find Kit on Breaker Beach')+
      (touch?'   ·   Tap Play to return':'   ·   F to return');
    if(touch)tip=touchPrompt(tip,shot);
    // Keep each half of a two-part island hint on its own line.
    else if(f.compact&&(tip.length>36||f.bell)&&tip.indexOf('·')===tip.lastIndexOf('·'))
      tip=tip.replace(/ +· +/,'\n');
    write('prompt',tip);
    $('prompt').style.opacity=Math.min(1,Math.max(0,left*3));
  }
}
function confirm(){
  if(screen==='home')marquee.confirm();
  else if(inValley())return;
  else if(screen==='album')explore(stop);
  else if(screen==='select')start(options[pick]);
  else if(paused)pause();
  else if(screen==='end'&&game.short){
    if(game.status==='win')alley();
    else if(game.city)explore(game.checkpoint,!!game.mask,game.short);
    else start('',false,finale,true,0,game.short);
  }
  else if(screen==='end'&&game.city)explore(game.checkpoint);
  else if(screen==='end'&&game.stop){
    if(game.status==='lose')start('',false,game.index,true,game.pack);
    else album();
  }
  else if(screen==='end')start(game.practice,false,game.status==='lose'?game.index:0);
}
$('valley').onclick=()=>startValley();
$('alley').onclick=alley;
$('story').onclick=()=>explore();
$('replay').onclick=()=>start('',false,stop,true);
$('go').onclick=confirm;
$('listen').onclick=()=>start('',true,stop,true);
$('play').onclick=()=>start();
$('watch').onclick=()=>startValley(true);
$('take').onclick=takeover;
$('train').onclick=()=>{select('select');change(0);};
$('prev').onclick=()=>change(-1);$('next').onclick=()=>change(1);
$('spar').onclick=$('again').onclick=confirm;
$('reset').onclick=()=>game.short?alley():game.city?album(nextStop(mask)):game.stop?start('',false,game.index,true):start(game.practice);
$('pause').onclick=()=>{if(!inValley())return pause();$('pause').blur();valley.pause();};
$('sound').onclick=()=>{mute=!mute;sound();snd.play('select');$('sound').blur();};
for(const b of document.querySelectorAll('.back'))b.onclick=menu;
document.addEventListener('pointerdown',()=>snd.start());
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(graphicsLost){e.preventDefault();return;}
  const k=e.code;
  // The stage reads its own controls. Only sound stays global.
  if(inValley()){
    snd.start();
    if(k==='KeyM'&&!e.repeat)$('sound').click();
    if(k==='Enter'&&!e.repeat&&!(e.target instanceof HTMLButtonElement))takeover();
    return;
  }
  if(e.target instanceof HTMLButtonElement&&(k==='Enter'||k==='Space'))return;
  if(k.startsWith('Arrow')||k==='Space')e.preventDefault();
  if(e.repeat)return;
  snd.start();keys.add(k);
  if(screen==='home'){
    if(k==='ArrowRight'||k==='ArrowDown')marquee.move(1);
    if(k==='ArrowLeft'||k==='ArrowUp')marquee.move(-1);
  }
  if(k==='KeyM')$('sound').click();
  if(k==='Enter'){
    if(demo&&screen==='fight')takeover();else confirm();
    return;
  }
  if(screen==='album'){
    const delta={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,ArrowUp:-4,KeyW:-4,ArrowDown:4,KeyS:4}[k];
    if(delta)track(stop+delta);
  }
  if(k==='Escape'||k==='KeyP'){
    if(demo&&k==='Escape')menu();else if(game&&screen!=='end')pause();else menu();
  }
  if(screen==='select'){
    if(k==='ArrowLeft'||k==='KeyA')change(-1);
    if(k==='ArrowRight'||k==='KeyD')change(1);
  }
  if(screen==='fight'){
    if(k==='Space'||k.startsWith('Shift')){
      dashDirection=heading();dash=.15;
    }
    if(k==='KeyC')jump=.22;
    if(k==='KeyX')guardPress();
    if(k==='KeyV')tap=.2;
    if(k==='KeyF')toggleView();
  }
});
document.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{release();if(screen==='fight')pause();else if(inValley())valley.pause();});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    if(screen==='fight')pause();
    else if(inValley())valley.pause();
    snd.suspend?.();
  }
  if(dawn!==null)snd.music(!document.hidden&&!graphicsLost);
});
// Three restores the GPU resources. Keep the encounter frozen until the
// player can see the next tell and explicitly chooses to resume.
$('world').addEventListener('webglcontextlost',e=>{
  e.preventDefault();
  graphicsLost=true;
  if(screen==='fight')pause();
  else if(inValley())valley.pause();
  if(dawn!==null)snd.music(false);
  write('error','Graphics interrupted. Waiting for the display to return.');
  show('error',true);
});
$('world').addEventListener('webglcontextrestored',()=>{
  graphicsLost=false;
  show('error',false);
  if(paused)view.render(clock,0,game,null,game.city?overview:close);
  if(dawn!==null)snd.music(!document.hidden);
});
// On hybrid devices a touch outside the controls is not a mouse shot.
$('world').onpointerdown=e=>{if(e.pointerType==='touch')e.preventDefault();};
// Mouse events still report the second button when the first is held.
$('world').onmousedown=e=>{
  if(screen!=='fight'||demo)return;
  if(e.button===0){hitTouch=true;tap=.2;}
  if(e.button===2)guardPress();
};
$('world').oncontextmenu=e=>{if(screen==='fight')e.preventDefault();};
window.addEventListener('mouseup',e=>{if(e.button===0)hitTouch=false;});
function toggleView(){
  if(screen!=='fight'||game.relay)return;
  if(game.city)overview=!overview;
  else close=!close;
}
$('touchMap').onclick=()=>{toggleView();$('touchMap').blur();};
$('jump').onpointerdown=()=>jump=.22;
$('parry').onpointerdown=guardPress;
$('punch').onpointerdown=e=>{hitTouch=true;tap=.2;e.currentTarget.setPointerCapture(e.pointerId);};
$('punch').onlostpointercapture=()=>hitTouch=false;
// Keyboard and assistive button activation have no pointerdown. Physical
// taps were already queued at contact, so never repeat them on release.
for(const id of ['jump','parry','punch'])$(id).onclick=e=>{
  if(e.detail!==0||screen!=='fight'||demo)return;
  snd.start();
  if(id==='jump')jump=.22;
  else if(id==='parry')guardPress();
  else tap=.2;
};
const stick=$('stick');
function drag(e){
  if(!stick.hasPointerCapture(e.pointerId))return;
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2;
  const d=Math.max(r.width*.32,Math.hypot(x,z));
  // A thumb resting near center should always get the standing guard.
  const tilt=Math.hypot(x,z)/d;
  touchX=tilt<.22?0:x/d;touchZ=tilt<.22?0:z/d;
  stick.firstElementChild.style.transform='translate('+touchX*53+'%,'+touchZ*53+'%)';
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);drag(e);};
stick.onpointermove=drag;
stick.onlostpointercapture=()=>{touchX=touchZ=0;stick.firstElementChild.style.transform='';};
const key=(a,b)=>+(keys.has(a)||keys.has(b));
function heading(){
  return {x:key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+touchX,
    z:key('KeyS','ArrowDown')-key('KeyW','ArrowUp')+touchZ};
}
function guardPress(){
  // Capture direction on the actual edge, even mid-hitstop. Releasing a
  // key before the next fixed step must not change a glide into a block.
  guardDirection=heading();parry=true;
}
function tick(){
  if(game.status==='lose'){
    game.powerDown=(game.powerDown||0)+STEP;
    return;
  }
  const h=game.hero,live=game.status==='live'&&game.freeze<=0;
  const press={...heading(),guardDirection,hit:hitTouch||keys.has('KeyV')||tap>0,
    dash:dash>0,dashDirection,jump:jump>0,parry};
  game.step(demo?demoInput(game):press);
  game.lesson?.step(game,overview);
  if(game.short)game.short.heart=game.heart;
  if(game.city){
    if(game.short){
      const s=game.short;
      if(game.mask!==s.mask)snd.singers(game.mask);
      // Bank at the rescue and again at duel entry. A retry rewinds
      // the failed stretch, including progress toward a third-KO heal.
      if(game.mask!==s.mask||game.status==='arrived'){
        s.mask=game.mask;
        s.parries=game.parries;s.kos=game.kos;
      }
    }else if(game.mask!==mask){
      mask=game.mask;
      unlocked=snd.voices=game.voices;
      save('voices',mask);save('chorus',nextStop(mask));
    }
    if(!game.short&&game.records!==records){records=game.records;save('records',records);}
    if(game.status==='arrived'){
      start('',false,game.entering.index,true,0,game.short);
      return;
    }
  }
  if(live){
    parry=false;guardDirection=null;
    dash=h.phase==='dash'?0:dash-STEP;
    if(dash<=0)dashDirection=null;
    jump=h.jump>0?0:jump-STEP;
    tap=h.phase==='fire'&&h.p===0?0:tap-STEP;
  }
}
function frame(now){
  if(graphicsLost||opening){old=now;requestAnimationFrame(frame);return;}
  const dt=Math.min(.085,(now-old)/1000);
  if(wide&&!paused)pace.sample((now-old)/1000);
  old=now;clock+=dt;
  if(inValley()){
    valley.frame(dt);
    requestAnimationFrame(frame);
    return;
  }
  if(screen==='home'){
    drawTitle(dt);
    requestAnimationFrame(frame);
    return;
  }
  if(screen==='fight'){
    // Exit the lesson on the input edge. Even the first guard or jump
    // after a slow frame is accepted at the regular tick rate.
    const rate=parry||dash>0||jump>0||overview?1:game.lesson?.rate??1;
    lag+=dt*rate;
    while(lag>=STEP){lag-=STEP;tick();}
    hud();
    if(game.status==='win'||game.powerDown>=.91)end();
  }
  if(dawn!==null)view.render(clock-dawn,dt,null,game.short?'alleyDawn':'dawn',false);
  else if(!paused&&screen!=='end')view.render(clock,dt,game,screen==='album'?'album':screen==='select'?options[pick]:null,game?.city?overview:close);
  requestAnimationFrame(frame);
}
const params=new URLSearchParams(location.search);
const preview=options.indexOf(params.get('practice'));
if(preview>=0){
  pick=preview;
  select('select');change(0);
}else if(params.has('valley'))startValley(params.has('demo'));
else if(params.has('demo'))start('',true);
else if(params.has('isles')||params.has('alley'))alley();
else if(params.has('city'))explore();
else select('home');
requestAnimationFrame(frame);
