// Stage controls: keyboard and mouse, gamepad, and two thumbs. Edges latch
// until read() takes them; any buffering belongs to the game.

const svg=body=>'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+body+'</svg>';
const mitt='M8 21V17C5 16 4 14 4 11V9a2 2 0 0 1 4 0v1V6a5 5 0 0 1 10 0v7c0 2-1 3-2 4v4Z';
export const icons={
  jump:svg('<path d="M12 2 20 11H15V15H9V11H4Z"/><path d="M3 22c1-4 4-5 9-5s8 1 9 5Z"/>'),
  hand:svg('<path d="'+mitt+'"/>'),
  clap:svg('<path d="M2 9a2 2 0 0 1 3 0l1 2V8a3 3 0 0 1 5 0v10l-1 4H5v-4l-3-4ZM22 9a2 2 0 0 0-3 0l-1 2V8a3 3 0 0 0-5 0v10l1 4h5v-4l3-4Z"/>'+
    '<path d="M11 1h2v4h-2ZM6.2 2.4 7.8 1.2 10 4.4 8.4 5.6ZM17.8 2.4 16.2 1.2 14 4.4 15.6 5.6Z"/>')
};

export const KEYS={
  jump:['Space','KeyC'],hand:['KeyV','KeyJ'],clap:['KeyX','KeyK'],
  left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],up:['KeyW','ArrowUp'],down:['KeyS','ArrowDown']
};
export const PAD={jump:[0],hand:[2,1],clap:[5,7,3],pause:[9]};
const ACTIONS=['jump','hand','clap'];
const INNER=.22,OUTER=.94;

// An embedded page that may not use gamepads throws where others return none.
export function gamepads(win){
  try{return win.navigator?.getGamepads?.()??[];}catch{return [];}
}

// Radial, rescaled so the first movement past the dead zone is gentle.
export function deadzone(x,y,out={x:0,y:0}){
  const d=Math.hypot(x,y);
  if(d<=INNER){out.x=out.y=0;return out;}
  const k=Math.min(1,(d-INNER)/(OUTER-INNER))/d;
  out.x=x*k;out.y=y*k;
  return out;
}

export function makeStageInput({canvas,touchRoot,win=globalThis.window}){
  const doc=win.document??globalThis.document;
  const keys=new Set(),mouse=new Set(),pointers=new Map(),offs=[];
  const edge={jump:false,hand:false,clap:false,any:false};
  const out={x:0,z:0,jump:false,jumpHeld:false,hand:false,handHeld:false,clap:false,any:false};
  const pad={x:0,y:0},held=new Set(),stick={id:null,ox:0,oy:0,x:0,z:0};
  let device=win.matchMedia?.('(pointer:coarse)').matches?'touch':'keys';
  let attached=false,raf=0,touched=-1e9,base=null,knob=null;
  const buttons={};

  const api={read,release,attach,detach,onPause:null,get device(){return device;}};

  function use(next){
    if(device===next)return;
    device=next;
    touchRoot?.classList.toggle('on',device==='touch');
    if(doc?.body)doc.body.dataset.device=device;
  }
  const press=action=>{edge[action]=true;edge.any=true;};
  const down=action=>KEYS[action].some(code=>keys.has(code));
  const touching=action=>{
    for(const name of pointers.values())if(name===action)return true;
    return false;
  };

  function pollPad(){
    const list=gamepads(win);
    pad.x=pad.y=0;
    const now=new Set();
    let active=false;
    for(const g of list){
      if(!g?.connected)continue;
      const b=i=>!!g.buttons[i]&&(g.buttons[i].pressed||g.buttons[i].value>.5);
      for(const action of ['jump','hand','clap','pause'])if(PAD[action].some(b))now.add(action);
      g.buttons.forEach((_,i)=>{if(b(i))now.add(i);});
      deadzone(g.axes[0]??0,g.axes[1]??0,pad);
      const dx=b(15)-b(14),dy=b(13)-b(12);
      if(dx||dy){const d=Math.hypot(dx,dy);pad.x=dx/d;pad.y=dy/d;}
      if(pad.x||pad.y)active=true;
      break;
    }
    for(const code of now){
      if(held.has(code))continue;
      active=true;
      if(code==='pause'){use('pad');api.onPause?.();}
      else if(ACTIONS.includes(code))press(code);
      else edge.any=true;
    }
    held.clear();
    for(const code of now)held.add(code);
    if(active)use('pad');
  }

  function read(){
    pollPad();
    let x=down('right')-down('left'),z=down('down')-down('up');
    if(x&&z){x*=Math.SQRT1_2;z*=Math.SQRT1_2;}
    if(!x&&!z){
      if(stick.id!==null){x=stick.x;z=stick.z;}
      else{x=pad.x;z=pad.y;}
    }
    out.x=x;out.z=z;
    out.jump=edge.jump;out.hand=edge.hand;out.clap=edge.clap;out.any=edge.any;
    out.jumpHeld=down('jump')||held.has('jump')||touching('jump');
    out.handHeld=down('hand')||mouse.has(0)||held.has('hand')||touching('hand');
    edge.jump=edge.hand=edge.clap=edge.any=false;
    return out;
  }

  function release(){
    keys.clear();mouse.clear();pointers.clear();
    edge.jump=edge.hand=edge.clap=edge.any=false;
    endStick();
    for(const b of Object.values(buttons))b.classList.remove('down');
    // Buttons still physically down must not arrive again as new presses,
    // or the A that chose "Resume" would also jump.
    const cb=api.onPause;
    api.onPause=null;
    pollPad();
    api.onPause=cb;
    edge.jump=edge.hand=edge.clap=edge.any=false;
  }

  function onKeyDown(e){
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    const code=e.code;
    if(code==='Escape'||code==='KeyP'){
      e.preventDefault();
      if(!e.repeat){use('keys');api.onPause?.();}
      return;
    }
    const action=Object.keys(KEYS).find(name=>KEYS[name].includes(code));
    if(!action)return;
    e.preventDefault();
    use('keys');
    if(e.repeat)return;
    keys.add(code);
    if(ACTIONS.includes(action))press(action);
    else edge.any=true;
  }
  const onKeyUp=e=>keys.delete(e.code);

  function onMouseDown(e){
    // Touch screens replay taps as mouse events.
    if(Date.now()-touched<800||(e.button!==0&&e.button!==2))return;
    e.preventDefault?.();
    use('keys');
    mouse.add(e.button);
    press(e.button===0?'hand':'clap');
  }
  const onMouseUp=e=>mouse.delete(e.button);

  const radius=()=>Math.min(win.innerWidth,win.innerHeight)*.13||50;
  function placeStick(){
    if(!base)return;
    base.style.transform='translate('+stick.ox+'px,'+stick.oy+'px)';
    const r=radius();
    knob.style.transform='translate('+stick.x*r*.72+'px,'+stick.z*r*.72+'px)';
  }
  function moveStick(e){
    const r=radius();
    let dx=e.clientX-stick.ox,dy=e.clientY-stick.oy;
    const d=Math.hypot(dx,dy);
    // The base follows a thumb that wanders, so turning back is immediate.
    if(d>r){
      stick.ox+=dx*(1-r/d);stick.oy+=dy*(1-r/d);
      dx*=r/d;dy*=r/d;
    }
    const v=deadzone(dx/r,dy/r);
    stick.x=v.x;stick.z=v.y;
    placeStick();
  }
  function endStick(){
    stick.id=null;stick.x=stick.z=0;
    base?.classList.remove('live');
    if(knob)knob.style.transform='';
  }

  function onPointerDown(e){
    if(e.pointerType!=='touch'&&e.pointerType!=='pen')return;
    e.preventDefault();
    touched=Date.now();
    use('touch');
    const button=e.target?.closest?.('[data-act]');
    if(button){
      const action=button.dataset.act;
      if(action==='pause'){api.onPause?.();return;}
      if(!touching(action))press(action);
      pointers.set(e.pointerId,action);
      button.classList.add('down');
    }else if(stick.id===null&&e.clientX<win.innerWidth/2){
      stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;
      stick.x=stick.z=0;
      edge.any=true;
      base?.classList.add('live');
      placeStick();
    }else edge.any=true;
    try{touchRoot.setPointerCapture?.(e.pointerId);}catch{
      // A pointer that already lifted cannot be captured.
    }
  }
  function onPointerMove(e){
    if(e.pointerId===stick.id){e.preventDefault();moveStick(e);}
  }
  function onPointerEnd(e){
    if(e.pointerType==='touch')touched=Date.now();
    if(e.pointerId===stick.id)endStick();
    const action=pointers.get(e.pointerId);
    if(action&&pointers.delete(e.pointerId)&&!touching(action))buttons[action]?.classList.remove('down');
  }

  function build(){
    if(!touchRoot?.ownerDocument||base)return;
    const make=(tag,cls,html='')=>{
      const el=touchRoot.ownerDocument.createElement(tag);
      el.className=cls;el.innerHTML=html;
      return touchRoot.appendChild(el);
    };
    base=make('div','sh-stick','<i></i>');
    knob=base.firstElementChild;
    base.setAttribute('aria-hidden','true');
    for(const [action,label] of [['jump','Jump'],['hand','Hand'],['clap','Clap'],['pause','Pause']]){
      const b=buttons[action]=make('button','sh-tap sh-tap-'+action,(icons[action]??'')+'<span>'+label+'</span>');
      b.type='button';
      b.dataset.act=action;
      b.tabIndex=-1;
    }
  }

  function listen(target,type,fn,options){
    if(!target)return;
    target.addEventListener(type,fn,options);
    offs.push(()=>target.removeEventListener(type,fn,options));
  }
  // Start must pause and unpause even while the game is not reading.
  function watch(){
    pollPad();
    raf=win.requestAnimationFrame(watch);
  }
  function attach(){
    if(attached)return;
    attached=true;
    build();
    touchRoot?.classList.toggle('on',device==='touch');
    if(doc?.body)doc.body.dataset.device=device;
    listen(win,'keydown',onKeyDown);
    listen(win,'keyup',onKeyUp);
    listen(win,'mouseup',onMouseUp);
    listen(win,'blur',release);
    listen(doc,'visibilitychange',()=>{if(doc.hidden)release();});
    for(const el of [canvas,touchRoot]){
      listen(el,'mousedown',onMouseDown);
      listen(el,'contextmenu',e=>e.preventDefault());
    }
    listen(touchRoot,'pointerdown',onPointerDown);
    listen(touchRoot,'pointermove',onPointerMove);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(touchRoot,type,onPointerEnd);
    listen(touchRoot,'touchmove',e=>e.preventDefault(),{passive:false});
    release();
    if(win.requestAnimationFrame)raf=win.requestAnimationFrame(watch);
  }
  function detach(){
    if(!attached)return;
    attached=false;
    while(offs.length)offs.pop()();
    if(raf)win.cancelAnimationFrame(raf);
    raf=0;
    release();
    touchRoot?.classList.remove('on');
  }
  return api;
}
