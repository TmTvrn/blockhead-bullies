import * as T from 'three';
import {courts as paints} from '../core/palette.js';
import {yard} from '../world/yard.js';
import {found,openRoad} from '../world/city.js';
import {route,finale} from '../world/song.js';
import {ease} from '../core/math.js';

const {abs,PI,min,max,hypot}=Math;
const projPoint=new T.Vector3();
const PANEL='#132f36';
const MINT_HEX='#76ffe0';
const GOLD_HEX='#ffde43';
const PALE_HEX='#fff3d5';
const TAG_INK='#10162e';

function drawCallout(c,x,y,halfW,fill,stroke,text,textColor,pointer=true){
  c.beginPath();
  c.moveTo(x-halfW+4,y-23);
  c.lineTo(x+halfW+4,y-23);
  c.lineTo(x+halfW-4,y+23);
  if(pointer){
    c.lineTo(x+10,y+23);
    c.lineTo(x,y+34);
    c.lineTo(x-10,y+23);
  }
  c.lineTo(x-halfW-4,y+23);
  c.closePath();
  if(stroke){
    c.lineWidth=6;
    c.strokeStyle=stroke;
    c.stroke();
  }
  c.fillStyle=fill;
  c.fill();
  c.fillStyle=textColor;
  c.fillText(text,x,y+1);
}

// Anchor the first introduction and the rescue prompt to the projected
// singer. Unlock, jump and rescue can move its crest by several metres.
// The bar and the action pose take priority over the name.
export function drawRescueTag(tagged,view,free,reserve){
  if(!tagged||!view.ctx)return;
  const {m,id,intro,charged}=tagged,c=view.ctx;
  const {top,left,right,bottom}=view.meshBox(m);
  const singerName=route[id].name.toUpperCase();
  const label=intro?singerName:charged?'GOLD READY':view.touch?'TAP RING':'V  ·  FREE '+singerName;
  c.save();
  c.font='italic 1000 30px Arial Black, sans-serif';
  const w=Math.ceil(c.measureText(label).width/2)+19;
  const x=(left+right)/2+(intro?18:0),y=top-42;
  const accent=charged?GOLD_HEX:'#73ffe0';
  // If the open note is against the HUD, tuck the name on the
  // outside of the stand instead of drawing it through the note.
  const side=id===2?1:-1;
  const poses=[[x,y,0]];
  if(!intro)poses.push([side>0?right+w+25:left-w-25,(top+bottom)/2,side]);
  for(const [px,py,edge] of poses){
    if(px<w+20||px>1580-w||py<117||py>818||!free(px,py,w+8,31))continue;
    reserve(px,py,w+8,31);
    drawCallout(c,px,py,w,intro||charged?accent:TAG_INK,TAG_INK,label,intro||charged?TAG_INK:accent,!edge);
    break;
  }
  c.restore();
}

export function drawCityLabels(view,f,overview){
  if(f.approach||!view.ctx)return;
  const c=view.ctx,block=f.block;
  c.save();
  c.lineJoin='round';c.lineCap='round';c.textAlign='center';c.textBaseline='middle';
  function tag(x,y,text,color){
    c.font='italic 1000 28px Arial Black, sans-serif';
    const halfW=c.measureText(text).width*.5+18;
    if(x-halfW<14||x+halfW>1586||y<112||y>819)return;
    drawCallout(c,x,y,halfW,PANEL,null,text,color,true);
  }
  for(const p of block.decks){
    if(p.type!=='court')continue;
    const n=p.index, active=f.ringing(n), saved=found(f.mask,n);
    if(block.compact&&!overview&&n!==finale)continue;
    const h=f.hero;
    if(!overview&&(!active||f.targetFoe&&f.targetFoe.kind!=='bell'||hypot(h.x-p.x,h.z-p.z)>24||abs(h.x-p.x)<2.1&&h.z<p.z-1))continue;
    projPoint.set(p.bx??p.x,p.y-f.height+(overview?4.8:5.25),p.bz??p.z).project(view.camera);
    if(projPoint.z>1||projPoint.z< -1||projPoint.y>.89)continue;
    const title=block.compact&&n===finale?(overview?'CROWN PEAK':'DUEL'):(saved?'♫  ':'')+route[n].name.toUpperCase();
    tag(800+projPoint.x*800,overview?max(114,500-projPoint.y*500-(block.compact&&n===finale?69:39)):500-projPoint.y*500,title,saved?MINT_HEX:active?GOLD_HEX:'#91b5b5');
  }
  if(overview){
    const [x,y]=view.screen(f.hero.x,1,f.hero.z);
    c.fillStyle=PANEL;c.beginPath();c.arc(x,y,19,0,2*PI);c.fill();
    c.fillStyle='white';c.beginPath();c.arc(x,y,12,0,2*PI);c.fill();
    if(block.compact?!f.heart:!found(f.records,f.district)){
      const p=block.compact?block.heart:block.disc,[a,b]=view.screen(p.x,p.y-f.height+2,p.z);
      tag(a,b-37,block.compact?'SPARE HEART':'SHORTCUT',block.compact?'#ff9db8':PALE_HEX);
    }
  }else{
    // The street map uses the collision graph. No separate waypoint list.
    const mid=block.compact?-24.8:min((block.front+block.back)/2+3,f.hero.z+22);
    const scale=block.compact?2.16:2.8;
    if(block.compact){
      // Clear a sightline while the local cage or an attacking guard
      // crosses under the map. The full map is always available on F.
      const clear=(x,y,z)=>{
        projPoint.set(x,y,z).project(view.camera);
        const dx=abs(680+projPoint.x*800),dy=abs(300-projPoint.y*500);
        c.globalAlpha=min(c.globalAlpha,ease((max(dx,dy)-109)/69));
      };
      const p=f.surface;
      if(p.type==='court'&&!found(f.mask,p.index))clear(p.bx,2.7,p.bz);
      for(const a of f.foes)if(!a.dormant&&a.hp&&(a.phase==='wind'||a.phase==='strike'))
        clear(a.x,1.65+a.y+a.level,a.z);
    }
    c.translate(block.compact?120:177,200);
    c.fillStyle=block.compact?'rgba(17,22,47,.87)':'rgba(14,45,47,.88)';
    const halfW=block.compact?87:146;
    c.beginPath();c.roundRect(-halfW,-94,2*halfW,188,17);c.fill();
    c.beginPath();c.roundRect(6-halfW,-88,2*halfW-12,176,12);c.clip();
    c.scale(scale,scale);c.translate(0,-mid);
    const line=(a,b,color,w)=>{
      c.strokeStyle=color;c.lineWidth=w;c.beginPath();
      c.moveTo(a.x,a.z);c.lineTo(b.x,b.z);c.stroke();
    };
    if(block.compact){
      const floor=(p,col,inset=0)=>{
        c.fillStyle=col;c.beginPath();
        c.roundRect(p.x-p.w/2+inset,p.z-p.d/2+inset,p.w-2*inset,p.d-2*inset,1.2);c.fill();
      };
      for(const r of block.roads){
        if(openRoad(f.mask,r))floor(r,'#8ed3b5');
        if(r.gap){c.fillStyle=PANEL;c.fillRect(r.x-r.w/2,r.gap.end,r.w,r.gap.start-r.gap.end);}
      }
      for(const p of block.decks){
        if(p.type!=='court'){
          if(p.requires&&!openRoad(f.mask,p))continue;
          if(p===block.soundcheck){
            floor(p,f.soundcheck?.returned?'#67f8c4':'#ffeacc');
            for(const x of [-2,0,2]){
              c.fillStyle=PANEL;
              c.fillRect(x-.48,p.z-p.d*.5,.96,2.18);
            }
            continue;
          }
          floor(p,p===block.heart&&!f.heart?'#ff6493':'#7ad6be');
          if(p===block.heart&&!f.heart){
            c.fillStyle='#fffbe8';c.fillRect(p.x-1.45,p.z-.47,2.9,.94);c.fillRect(p.x-.47,p.z-1.45,.94,2.9);
          }
          continue;
        }
        const saved=found(f.mask,p.index);
        const open=f.ringing(p.index);
        floor(p,saved?'#5fdaba':open?'#f7d86a':'#79a399');
        floor(p,'#'+paints[p.index].field.toString(16).padStart(6,'0'),.8);
        c.fillStyle=saved?MINT_HEX:open?GOLD_HEX:p.index===finale?'#8da1a1':PALE_HEX;
        if(p===yard.last){
          c.beginPath();c.moveTo(p.bx+2.8,p.bz+.39);c.lineTo(p.bx,p.bz-4.28);
          c.lineTo(p.bx-3.6,p.bz+1.94);c.lineTo(p.bx+3.6,p.bz+1.94);
          c.strokeStyle=open?MINT_HEX:GOLD_HEX;c.lineWidth=1.37;c.lineJoin='round';c.stroke();
          continue;
        }
        c.save();c.translate(p.bx,p.bz);c.rotate(PI/4);
        c.fillRect(-2,-2,4,4);
        if(!saved&&!open){c.fillStyle=PANEL;c.fillRect(-1,-1,2,2);}
        c.restore();
      }
    }else{
      for(const r of block.roads)if(openRoad(f.mask,r,f.records))line(r.a,r.b,r.bonus?'#ffad6a':'#78aba2',2.8);
      if(found(f.mask,block.last.index))line(block.last,{x:0,z:block.back-22},MINT_HEX,3);
      for(const p of block.steps.slice(1)){
        c.fillStyle=found(f.records,f.district)?'#78aba2':'#ffac70';
        c.fillRect(p.x-1.5,p.z-1.5,3,3);
      }
      for(const p of block.decks)if(p.type==='court'){
        const n=p.index;
        c.fillStyle=PANEL;c.fillRect(p.x-5,p.z-4.6,10,9.2);
        c.fillStyle=found(f.mask,n)?MINT_HEX:f.ringing(n)?GOLD_HEX:'#627f81';
        c.fillRect(p.x-4,p.z-3.5,8,7);
      }
    }
    for(const a of f.foes)if(a.hp){
      c.fillStyle='#ff804d';c.beginPath();c.arc(a.x,a.z,1.37,0,2*PI);c.fill();
    }
    const h=f.hero;
    c.translate(h.x,block.compact?h.z:min(mid+29,max(mid-29,h.z)));c.rotate(-h.yaw);
    c.fillStyle='#fff';c.strokeStyle=PANEL;c.lineWidth=1.2;
    c.beginPath();c.moveTo(0,5.5);c.lineTo(3.6,-3.1);c.lineTo(0,-1.87);c.lineTo(-3.6,-3.1);c.closePath();c.stroke();c.fill();
  }
  c.restore();
}
