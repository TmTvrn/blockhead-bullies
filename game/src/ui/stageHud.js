// Spring Valley's interface. Pip's things are round, ivory, mint and ink.
// The bullies' things are square. update() runs every frame, so it only
// writes to the DOM when a value has changed.
import {gamepads,icons} from './stageInput.js';

export const HEALTH=6;

export function formatTime(seconds){
  const s=Math.max(0,Math.floor(seconds||0));
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
}
export function bossBlocks(hp,max){
  const n=max>0&&max<=16?Math.round(max):12;
  return {n,full:hp>0&&max>0?Math.min(n,Math.ceil(hp/max*n-1e-6)):0};
}
// "World 1 / Spring Valley" reads the same whichever way round it arrives.
export function cardLines({title='',sub='',act,small}){
  const eyebrow=/^(world|act)\b/i;
  const flip=sub&&eyebrow.test(title);
  return {
    top:flip?title:'',main:flip?sub:title,under:flip?'':sub,
    act:!!(act||small||/^act\b/i.test(title))
  };
}

const cap=label=>({cap:label}),pic=name=>({pic:name});
export function glyphs(action,device){
  if(action==='release')return {keys:[],hold:false};
  const verb={jump:'jump',bounce:'jump',handup:'jump',punch:'hand',grab:'hand',sling:'hand',clap:'clap'}[action]??'jump';
  const one=device==='touch'?pic(verb):
    cap(device==='pad'?{jump:'A',hand:'X',clap:'RB'}[verb]:{jump:'Space',hand:'V',clap:'X'}[verb]);
  return {keys:action==='handup'?[one,one]:[one],hold:action==='sling'};
}

const CONTROLS={
  keys:[['Move',['WASD','Arrows']],['Jump',['Space','C']],['Hand-up',['Jump again']],
    ['Punch and grab',['V','J','Left click']],['Sling',['Hold V']],['Clap',['X','K','Right click']]],
  pad:[['Move',['Left stick','D-pad']],['Jump',['A']],['Hand-up',['Jump again']],
    ['Punch and grab',['X','B']],['Sling',['Hold X']],['Clap',['RB','RT','Y']]],
  touch:[['Move',['Left thumb']],['Jump',['@jump']],['Hand-up',['@jump','@jump']],
    ['Punch and grab',['@hand']],['Sling',['Hold','@hand']],['Clap',['@clap']]]
};

const mitten='<path d="M-9 9C-13 5-13-1-9-2L-7-1C-7-12 10-12 10 0V6C10 14-3 15-9 9Z" fill="#fff4df" stroke="#14121f" stroke-width="3" stroke-linejoin="round"/>';
export function pawn(crown=false){
  return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">'+
    '<g stroke="#14121f" stroke-width="3.5" stroke-linejoin="round">'+
    '<path d="M34 62H66L76 93Q50 101 24 93Z" fill="#fff4df"/>'+
    '<circle cx="50" cy="39" r="29" fill="#fff4df"/>'+
    '<path d="M29 59Q50 72 71 59L74 68Q50 82 26 68Z" fill="#2fe0bd"/>'+
    '<path d="M67 68 88 72 84 82 66 75Z" fill="#2fe0bd"/></g>'+
    '<g fill="#14121f"><ellipse cx="40" cy="39" rx="5" ry="10"/><ellipse cx="60" cy="39" rx="5" ry="10"/></g>'+
    '<g fill="#fff4df"><circle cx="41.5" cy="34.5" r="2"/><circle cx="61.5" cy="34.5" r="2"/></g>'+
    (crown?'<path d="M31 17 29 1H38V8H45V0H55V8H62V1H71L69 17Q50 10 31 17Z" fill="#ffdf08" stroke="#14121f" stroke-width="3.5" stroke-linejoin="round"/>':'')+
    '<g class="sh-mitt sh-mitt-l" transform="translate(13 75)">'+mitten+'</g>'+
    '<g class="sh-mitt sh-mitt-r" transform="translate(87 57) scale(-1 1)">'+mitten+'</g></svg>';
}
const marble=cls=>'<svg class="'+cls+'" viewBox="0 0 32 32" aria-hidden="true" focusable="false">'+
  '<circle cx="16" cy="16" r="13.5" fill="#2fe0bd" stroke="#14121f" stroke-width="3"/>'+
  '<path d="M6 20C12 24 14 10 27 11C26 25 14 31 6 20Z" fill="#159a86"/>'+
  '<path d="M8 17C13 19 17 9 25 9" fill="none" stroke="#fff4df" stroke-width="2.6" stroke-linecap="round"/>'+
  '<circle cx="11" cy="10" r="3" fill="#fff"/></svg>';

const sheet=(cls,id,body)=>'<div class="sh-sheet '+cls+'" role="dialog" aria-modal="true" aria-labelledby="'+id+'" hidden>'+
  '<div class="sh-panel">'+body+'</div></div>';
const action=(name,label,cls='')=>'<button type="button" class="'+cls+'" data-action="'+name+'">'+label+'</button>';

const markup=
  '<div class="sh-life"><div class="sh-face">'+pawn()+'</div>'+
    '<div class="sh-beads" role="meter" aria-label="Pip health" aria-valuemin="0">'+'<i></i>'.repeat(HEALTH)+'</div></div>'+
  '<div class="sh-loot"><div class="sh-count">'+marble('sh-marble')+'<b></b><small></small></div>'+
    '<div class="sh-shooters" role="img">'+('<i>'+marble('')+'</i>').repeat(3)+'</div></div>'+
  '<div class="sh-check" role="status">Checkpoint</div>'+
  '<div class="sh-boss" hidden><strong></strong><div class="sh-blocks" role="meter" aria-valuemin="0"></div></div>'+
  '<div class="sh-hint" role="status" aria-live="polite"><div class="sh-pill"><span class="sh-glyphs" aria-hidden="true"></span><span class="sh-say"></span></div></div>'+
  '<div class="sh-card" aria-live="polite" hidden><small></small><strong></strong><span></span></div>'+
  sheet('sh-pause','sh-paused',
    '<h2 id="sh-paused">Paused</h2><div class="sh-cols"><div class="sh-menu">'+
    action('resume','Resume','sh-primary')+action('checkpoint','Restart from checkpoint')+action('restart','Restart stage')+
    action('finish','<span>World finish</span><em><b>Crafted</b><b>Flat</b></em>','sh-finish')+action('title','Title')+
    '</div><dl class="sh-controls"></dl></div>')+
  sheet('sh-results','sh-promoted',
    '<div class="sh-hero">'+pawn(true)+'</div><h2 id="sh-promoted">Promoted!</h2>'+
    '<div class="sh-time"><span>Time</span><strong></strong><em></em></div>'+
    '<div class="sh-stats"><div class="sh-got"><span>Marbles</span><strong data-k="marbles"></strong></div>'+
      '<div class="sh-got"><span>Shooters</span><p class="sh-shooters" role="img">'+('<i>'+marble('')+'</i>').repeat(3)+'</p></div>'+
      '<div><span>KOs</span><strong data-k="kos"></strong></div>'+
      '<div><span>Catches</span><strong data-k="catches"></strong></div>'+
      '<div><span>Falls</span><strong data-k="falls"></strong></div></div>'+
    '<div class="sh-row">'+action('again','Play again','sh-primary')+action('title','Title')+'</div>');

export function makeStageHud(host,{device='keys',release}={}){
  const doc=host.ownerDocument,win=doc.defaultView;
  const root=host.appendChild(doc.createElement('div'));
  root.className='sh';
  root.hidden=true;
  root.innerHTML=markup;
  const $=q=>root.querySelector(q);
  const face=$('.sh-face'),beadBox=$('.sh-beads'),beads=[...beadBox.children];
  const count=$('.sh-count'),countNow=count.querySelector('b'),countAll=count.querySelector('small');
  const shooterBox=$('.sh-loot .sh-shooters'),slots=[...shooterBox.children];
  const check=$('.sh-check'),bossBox=$('.sh-boss'),bossName=bossBox.firstElementChild,blocks=bossBox.lastElementChild;
  const hintBox=$('.sh-hint'),hintGlyphs=$('.sh-glyphs'),hintSay=$('.sh-say');
  const cardBox=$('.sh-card'),pauseBox=$('.sh-pause'),endBox=$('.sh-results'),controls=$('.sh-controls');
  const now=()=>typeof device==='function'?device():device;

  const last={},was={shooters:[]};
  let hintState=null,hintKey='',open=null,opened=0,poll=0,finish='crafted',held=new Set(),shownFor='';

  // Restarting a CSS animation needs the old class gone and a style flush.
  function replay(el,cls){
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
  const changed=(key,value)=>{
    if(last[key]===value)return false;
    last[key]=value;return true;
  };

  function health(hp,max){
    const before=last.hp;
    if(!changed('hp',hp))return;
    beads.forEach((b,i)=>{
      b.classList.toggle('lost',i>=hp);
      if(before!==undefined&&i>=hp&&i<before)replay(b,'pop');
      else if(before!==undefined&&i<hp&&i>=before)replay(b,'mend');
      else b.classList.remove('pop','mend');
    });
    beadBox.classList.toggle('last',hp===1);
    beadBox.setAttribute('aria-valuemax',max);
    beadBox.setAttribute('aria-valuenow',hp);
  }
  function boss(b){
    if(changed('bossOn',!!b)){
      bossBox.hidden=!b;
      root.classList.toggle('dueling',!!b);
      delete last.bossFull;delete last.bossHp;
    }
    if(!b)return;
    if(changed('bossName',b.name)){bossName.textContent=b.name;blocks.setAttribute('aria-label',b.name+' health');}
    if(changed('bossPhase',b.phase))bossBox.dataset.phase=Math.max(1,Math.min(3,Number(b.phase)||1));
    if(changed('bossOpen',!!b.open))bossBox.classList.toggle('open',!!b.open);
    if(!changed('bossHp',b.hp+'/'+b.max))return;
    const {n,full}=bossBlocks(b.hp,b.max);
    if(blocks.children.length!==n){blocks.innerHTML='<i></i>'.repeat(n);delete last.bossFull;}
    const before=last.bossFull??full;
    Array.from(blocks.children).forEach((c,i)=>{
      c.classList.toggle('gone',i>=full);
      if(i>=full&&i<before)replay(c,'break');
    });
    last.bossFull=full;
    blocks.setAttribute('aria-valuemax',b.max);
    blocks.setAttribute('aria-valuenow',Math.max(0,b.hp));
    // An empty bar has nothing left to say. Its place goes to the last prompt.
    bossBox.classList.toggle('spent',full===0);
    root.classList.toggle('dueling',full>0);
  }

  function update(s){
    health(s.hp,s.max??HEALTH);
    const marbles=s.marbles??0,before=last.marbles;
    if(changed('marbles',marbles)){
      countNow.textContent=marbles;
      if(before!==undefined&&marbles>before)replay(count,'bump');
    }
    if(changed('total',s.total))countAll.textContent=s.total?'/ '+s.total:'';
    let got=0,fresh=false;
    for(let i=0;i<3;i++){
      const has=!!s.shooters?.[i];
      if(has)got++;
      if(has===was.shooters[i])continue;
      slots[i].classList.toggle('got',has);
      slots[i].classList.toggle('new',has&&was.shooters[i]===false);
      was.shooters[i]=has;fresh=true;
    }
    if(fresh)shooterBox.setAttribute('aria-label',got+' of 3 shooter marbles');
    const charge=Math.ceil(Math.max(0,Math.min(1,s.charged||0))*48);
    if(changed('charge',charge)){
      face.classList.toggle('charged',charge>0);
      face.style.setProperty('--charge',charge/48*360+'deg');
    }
    if(changed('carrying',!!s.carrying))face.classList.toggle('carrying',!!s.carrying);
    boss(s.boss);
    const mark=last.checkpoint;
    if(changed('checkpoint',s.checkpoint)&&mark!==undefined&&s.checkpoint>mark)replay(check,'on');
    if(hintState&&now()!==shownFor)drawHint();
    if(open===pauseBox&&now()!==last.controls)drawControls();
  }

  const glyphHtml=g=>g.cap?'<kbd class="'+(shownFor==='pad'?'sh-pad sh-pad-'+g.cap:'')+'">'+g.cap+'</kbd>':
    '<i class="sh-touchcap sh-touchcap-'+g.pic+'">'+icons[g.pic]+'</i>';
  function drawHint(){
    shownFor=now();
    const {keys,hold}=glyphs(hintState.action,shownFor);
    hintGlyphs.innerHTML=(hold?'<em>Hold</em>':'')+keys.map(glyphHtml).join('');
    hintSay.textContent=hintState.text;
  }
  function hint(h){
    const key=h?h.action+'|'+h.text:'';
    if(key===hintKey){if(hintState&&now()!==shownFor)drawHint();return;}
    hintKey=key;
    hintState=h?{action:h.action,text:h.text}:null;
    // The old words stay while the pill fades out.
    if(!h){hintBox.classList.remove('on');return;}
    drawHint();
    replay(hintBox,'on');
  }

  function card(data){
    const c=cardLines(data);
    cardBox.hidden=false;
    cardBox.classList.toggle('act',c.act);
    cardBox.children[0].textContent=c.top;
    cardBox.children[1].textContent=c.main;
    cardBox.children[2].textContent=c.under;
    replay(cardBox,'on');
  }
  cardBox.addEventListener('animationend',e=>{if(e.target===cardBox)cardBox.hidden=true;});

  function drawControls(){
    last.controls=now();
    controls.innerHTML=CONTROLS[last.controls].map(([name,keys])=>'<div><dt>'+name+'</dt><dd>'+keys.map(k=>
      k[0]==='@'?'<i class="sh-touchcap sh-touchcap-'+k.slice(1)+'">'+icons[k.slice(1)]+'</i>':
        k==='Jump again'||k==='Hold'||k==='Left thumb'?'<span>'+k+'</span>':
          '<kbd class="'+(last.controls==='pad'&&k.length<3?'sh-pad sh-pad-'+k:'')+'">'+k+'</kbd>').join('')+'</dd></div>').join('');
  }

  const buttons=()=>Array.from(open?.querySelectorAll('button')??[]);
  const focus=el=>el?.focus({preventScroll:true});
  function move(step){
    const all=buttons();
    if(!all.length)return;
    const i=all.indexOf(doc.activeElement);
    focus(all[i<0?0:(i+step+all.length)%all.length]);
  }
  function emit(name){
    if(name==='finish'){
      setFinish(finish==='crafted'?'flat':'crafted');
    }
    api.onAction?.(name);
  }
  function setFinish(next){
    finish=next==='flat'?'flat':'crafted';
    const b=$('.sh-finish');
    b.dataset.finish=finish;
    b.setAttribute('aria-label','World finish: '+(finish==='flat'?'Flat':'Crafted'));
  }
  setFinish(finish);
  root.addEventListener('click',e=>{
    const b=e.target.closest('button[data-action]');
    if(!b)return;
    // A thumb still jumping as the results appear must not restart.
    if(open===endBox&&Date.now()-opened<500)return;
    emit(b.dataset.action);
  });
  root.addEventListener('pointerover',e=>{
    const b=e.target.closest('button[data-action]');
    if(b&&e.pointerType!=='touch')focus(b);
  });
  // Capture first, so menu keys never reach the game as jumps.
  function onKey(e){
    if(!open)return;
    const step={ArrowUp:-1,KeyW:-1,ArrowLeft:-1,KeyA:-1,ArrowDown:1,KeyS:1,ArrowRight:1,KeyD:1,Tab:e.shiftKey?-1:1}[e.code];
    if(step){e.preventDefault();e.stopPropagation();move(step);}
    else if(e.code==='Enter'||e.code==='Space'){
      e.stopPropagation();
      if(!buttons().includes(doc.activeElement)){e.preventDefault();focus(buttons()[0]);}
    }
  }

  function padState(){
    const down=new Set();
    for(const g of gamepads(win)){
      if(!g?.connected)continue;
      const b=i=>!!g.buttons[i]?.pressed;
      if(b(12)||b(14)||g.axes[1]<-.6||g.axes[0]<-.6)down.add('prev');
      if(b(13)||b(15)||g.axes[1]>.6||g.axes[0]>.6)down.add('next');
      if(b(0))down.add('ok');
      if(b(1))down.add('back');
    }
    return down;
  }
  function watchPad(){
    const down=padState(),pressed=name=>down.has(name)&&!held.has(name);
    const prev=pressed('prev'),next=pressed('next'),ok=pressed('ok'),back=pressed('back');
    held=down;
    poll=win.requestAnimationFrame(watchPad);
    if(prev)move(-1);
    if(next)move(1);
    if(ok&&buttons().includes(doc.activeElement))doc.activeElement.click();
    else if(back&&open===pauseBox)emit('resume');
  }

  function present(next){
    if(open===next)return;
    const had=open;
    if(poll)win.cancelAnimationFrame(poll);
    poll=0;
    if(had){
      had.hidden=true;
      if(had.contains(doc.activeElement))doc.activeElement.blur();
    }else if(next)win.addEventListener('keydown',onKey,true);
    open=next;
    root.classList.toggle('sheeted',!!next);
    doc.body.classList.toggle('sh-open',!!next);
    if(!next){
      win.removeEventListener('keydown',onKey,true);
      if(had)release?.();
      return;
    }
    next.hidden=false;
    opened=Date.now();
    held=padState();
    focus(next.querySelector('button'));
    poll=win.requestAnimationFrame(watchPad);
  }

  function pause(on,options){
    if(options?.finish)setFinish(options.finish);
    if(on){drawControls();present(pauseBox);}
    else if(open===pauseBox)present(null);
  }
  function results(r){
    if(!r){if(open===endBox)present(null);return;}
    const best=r.best==null?r.time:Math.min(r.best,r.time);
    $('.sh-time strong').textContent=formatTime(r.time);
    const record=!r.assisted&&(r.best==null||r.time<=r.best);
    $('.sh-time').classList.toggle('record',record);
    $('.sh-time em').textContent=r.assisted?'Demo run':record?'New best!':'Best '+formatTime(best);
    for(const el of endBox.querySelectorAll('[data-k]')){
      const k=el.dataset.k;
      el.textContent=k==='marbles'&&r.total?r.marbles+' / '+r.total:r[k]??0;
    }
    const row=endBox.querySelector('.sh-shooters');
    Array.from(row.children).forEach((slot,i)=>slot.classList.toggle('got',!!r.shooters?.[i]));
    row.setAttribute('aria-label',Array.from(row.children).filter(c=>c.classList.contains('got')).length+' of 3 shooter marbles');
    hint(null);
    present(endBox);
  }

  // Also forgets the last run, so a fresh start never replays its pops.
  function show(on){
    if(root.hidden===!on)return;
    root.hidden=!on;
    if(!on){
      present(null);
      hint(null);
      cardBox.hidden=true;
      for(const key of Object.keys(last))delete last[key];
      was.shooters.length=0;
      bossBox.hidden=true;
      root.classList.remove('dueling');
      check.classList.remove('on');
      count.classList.remove('bump');
    }
  }

  const api={show,update,card,hint,pause,results,onAction:null};
  return api;
}
