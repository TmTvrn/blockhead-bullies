import * as T from 'three';
import {clampRange as clamp} from '../core/math.js';
import {catchIn} from '../core/timing.js';
import {drawCatchDiamonds} from '../ui/catchCue.js';
import {drawCatchCue} from '../ui/firstCatch.js';

const {min,max,abs}=Math;
const projVec=new T.Vector3();
const bounds=new T.Box3();

export function screenPoint(view,x,y,z){
  projVec.set(x,y,z).project(view.camera);
  return [(1+projVec.x)*800,(1-projVec.y)*500];
}

// Project only visible parts, so an invisible extended limb cannot push the
// bar into the HUD. Use the same rectangles to keep text clear of the hero.
export function projectActorBox(view,actor){
  return projectMeshBox(view,view.actors[actor.rigKey||actor.kind].root);
}

export function projectMeshBox(view,root){
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  root.traverseVisible(o=>{
    if(!o.isMesh||o.material.depthFunc===T.GreaterDepth)return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    bounds.copy(o.geometry.boundingBox);
    for(let i=0;i<8;i++){
      projVec.set((i&1?bounds.max:bounds.min).x,(i&2?bounds.max:bounds.min).y,
        (i&4?bounds.max:bounds.min).z).applyMatrix4(o.matrixWorld).project(view.camera);
      const x=(1+projVec.x)*800,y=(1-projVec.y)*500;
      left=min(left,x);right=max(right,x);top=min(top,y);bottom=max(bottom,y);
    }
  });
  return {left,right,top,bottom};
}

export function drawIndicator(view,x,y,isDanger){
  const c=view.ctx;
  if(!c)return;
  const dx=x-800,dy=y-500;
  const k=min(756/max(1,abs(dx)),350/max(1,abs(dy)));
  c.save();
  c.translate(800+dx*k,500+dy*k);
  c.rotate(Math.atan2(dy,dx));
  c.beginPath();c.moveTo(20,0);c.lineTo(-13,-16);c.lineTo(-8,0);c.lineTo(-13,16);c.closePath();
  c.fillStyle=isDanger?'#ff6033':'#ffde45';c.strokeStyle='#251437';c.lineWidth=10;
  c.stroke();c.fill();c.restore();
}

export function drawLabels(view,f){
  const c=view.ctx;
  if(!c)return;
  if(view.red){c.fillStyle='rgba(255, 40, 20,'+view.red*.7+')';c.fillRect(0,0,1600,1000);}
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  const busy=[view.box(f.hero)];
  if(f.compact){
    // The minimap is drawn after this pass. Reserve the note and its
    // singer too, especially when a catch unlocks a bell directly above Pip.
    busy.push({left:26,top:95,right:213,bottom:302});
    for(const singer of view.town.nearSingers)busy.push(view.meshBox(singer));
  }
  const free=(x,y,w,h)=>!busy.some(b=>x+w>b.left-7&&x-w<b.right+7&&y+h>b.top-7&&y-h<b.bottom+7);
  const reserve=(x,y,w,h)=>busy.push({left:x-w,right:x+w,top:y-h,bottom:y+h});
  // Project from the same foot ring as the guard. Draw just the two
  // diamonds above the world so a foreground claw cannot swallow one.
  const h=f.hero,due=catchIn(f);
  if(h.hp&&h.y>=0&&due<.42&&!h.parry&&h.phase!=='dash'&&h.phase!=='stun'){
    const [cx,cy]=view.screen(h.x,.093,h.z);
    if(f.lesson?.label){
      const y=min(850,cy+156);
      const w=drawCatchCue(c,f.lesson,cx,y,view.reduce);
      reserve(cx,y,w,39);
    }
    drawCatchDiamonds(view,h,cx,due,reserve);
  }
  const bars=[];
  for(const a of f.foes){
    if(!a.hp||a.dormant||a.y<-.35)continue;
    if(a.phase==='strike'&&a.kind==='bunker'){
      for(const b of a.blades){
        if(b.blocked)continue;
        const [x,y]=view.screen(b.x,1.06,b.z);
        const closeView=view.camera===view.perspective;
        const goal=b.returning||a.p>=.45?b.from:b.to;
        if(closeView&&(x<0||x>1600||y>950||y<60)&&
           (goal.x-b.x)*(f.hero.x-b.x)+(goal.z-b.z)*(f.hero.z-b.z)>0)
          view.indicator(x,y,true);
        reserve(x,y,closeView?104:70,closeView?114:74);
      }
    }
    if(a.phase==='strike'&&(a.kind==='vault'||a.kind==='walker')){
      for(const b of a.shots){
        if(b.launched&&!b.landed)reserve(...view.screen(b.x,b.y+(a.level||0),b.z),34,41);
      }
    }
    const [rawX,rawY]=view.screen(a.x,view.actors[a.rigKey||a.kind].root.position.y+1,a.z);
    if((f.city||view.camera===view.perspective)&&(rawX<0||rawX>1600||rawY>950||rawY<60)){
      view.indicator(rawX,rawY,!['enter','idle','recover','stun'].includes(a.phase));
      continue;
    }
    const actorBox=view.box(a);
    if(!Number.isFinite(actorBox.top))continue;
    busy.push(actorBox);
    if(a.kind!=='bruiser'&&a.phase!=='enter')bars.push({a,actorBox,rawX});
  }
  for(const {a,actorBox,rawX} of bars){
    const w=f.compact?98:clamp(a.max*11,72,121),x=clamp(rawX,85,1515);
    const y=[actorBox.top-18,actorBox.bottom+18,actorBox.top-42].find(py=>py>=98&&py<=867&&free(x,py,w/2+4,8));
    if(y===undefined)continue;
    const locked=a===f.targetFoe;
    reserve(x,y,w/2+(locked?23:4),10);
    if(locked){
      c.fillStyle=f.hero.riposte?'#fff880':'#63ffea';
      c.strokeStyle='#251437';c.lineWidth=7;
      for(const side of [-1,1]){
        const edge=x+side*(w/2+7);
        c.beginPath();c.moveTo(edge,y);c.lineTo(edge+side*14,y-10);c.lineTo(edge+side*14,y+10);
        c.closePath();c.stroke();c.fill();
      }
    }
    if(f.compact){
      // Solid quarters stay legible against sky, ice and the fire trail.
      // A sliver of health still has its exact proportional width.
      const left=Math.round(x-w/2),top=Math.round(y)-4;
      c.fillStyle='#141830';c.fillRect(left-4,top-4,w+8,16);
      c.fillStyle='#493953';c.fillRect(left,top,w,8);
      c.fillStyle=['stun','recover'].includes(a.phase)?'#78ffda':'#ffda58';
      c.fillRect(left,top,w*a.hp/a.max,8);
      c.fillStyle='#141830';
      for(let i=1;i<4;i++)c.fillRect(left+Math.round(i*w/4)-1,top,2,8);
      continue;
    }
    c.fillStyle='#251437';c.fillRect(x-w/2-4,y-8,w+8,16);
    c.fillStyle=['stun','recover'].includes(a.phase)?'#78ffda':'#ffdc3b';
    const step=w/a.max;
    for(let i=0;i<a.hp;i++)c.fillRect(x-w/2+i*step,y-4,step-1.7,8);
  }
  // Placement of the remaining enemies' health bars takes priority. Keep
  // floating KO text away from the face at the crest of its last bounce.
  if(view.texts.length)for(const a of f.foes){
    if(a.phase==='die'&&a.p<.83)busy.push(view.box(a));
  }
  if(f.compact)view.town.rescueTag(view,free,reserve);
  for(const e of view.texts){
    const [sx,sy]=view.screen(e.x,2.44,e.z);
    if(sx<-80||sx>1680||sy>1100)continue;
    c.font='italic 1000 44px Arial Black, sans-serif';
    const w=c.measureText(e.label).width/2+13,h=35+.09*w;
    const x=clamp(sx,w+28,1572-w);
    const y=clamp(sy-120-112*(e.duration-e.time),110+h,848-h);
    const options=[[x,y],[x,y-80],[x,y-160],[sx-w-117,y+46],[sx+w+117,y+46],[x,sy+224]];
    if(f.crownDuel&&e.label==='SLIP!'){
      const hero=busy[0],mid=(hero.top+hero.bottom)/2;
      options.push([hero.left-20-w,mid],[hero.right+20+w,mid]);
    }
    const spot=options.find(([px,py])=>px>w+12&&px<1588-w&&py>94+h&&py<866-h&&free(px,py,w,h));
    if(!spot)continue;
    reserve(...spot,w,h);
    c.save();
    c.translate(...spot);c.rotate(-.09);c.globalAlpha=min(1,e.time*6);
    c.lineWidth=11;c.strokeStyle='#251437';c.strokeText(e.label,0,0);
    c.fillStyle=e.color;c.fillText(e.label,0,0);c.restore();
  }
}
