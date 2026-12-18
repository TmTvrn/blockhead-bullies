import {solid} from './geometry.js';
import {drawRoll,makeRoll} from './backbeatView.js';
import {BAR} from '../combat/backbeat.js';
import {ivory,rail,stageOrder,voiceColors} from '../core/palette.js';

const {abs,min,max,PI,sin}=Math;
const mint=0x67ffcd,plum=0x573d6d;
const sat=u=>min(1,max(0,u));

// Three short ranks of pipes hold up the singers' platform. The same
// colours and left-to-right order appear in the big organ beyond it.
export function makeSoundcheck(group,p,lit){
  const floor=solid((box,drum,panel)=>{
    box(0,-.69,0,p.w,1.22,p.d,rail,.43);
    box(0,-.42,0,p.w+.1,.16,p.d+.1,ivory,.49);
    box(0,-.11,0,p.w,.22,p.d,plum,.42);
    for(const [j,id] of stageOrder.entries()){
      const x=(j-1)*2.8,c=voiceColors[id];
      for(let i=-1;i<=1;i++){
        const height=2.48-.69*abs(i);
        drum(x+i*.67,-1.17-height/2,0,.35,.35,height,c,6);
        drum(x+i*.67,-1.07-height,0,.39,.39,.23,rail,6);
      }
      panel(x,.012,1.82,2.52,.2,c);
      panel(x,.012,-1.82,2.52,.2,c);
      panel(x,-.88,p.d/2+.012,1.82,.4,c,true);
      panel(x,-.88,p.d/2+.017,1.33,.17,rail,true);
    }
    // An inset keyboard stays visible when the moving row is at rest.
    const stride=(p.w-.8)/10;
    for(let i=0;i<10;i++){
      const x=(i-4.5)*stride;
      panel(x,.012,0,stride-.063,2.93,0x86648f);
      if(i<9&&i%7!==2&&i%7!==6)panel(x+stride*.5,.019,-.77,.36,1.39,rail);
    }
  },lit);
  floor.name='Soundcheck';
  const row=makeRoll(p.w,10);
  group.add(floor,row);
  function update(f,open,still){
    row.visible=false;
    floor.visible=open;
    if(!open)return;
    const u=still||!f.sungAt?1:sat((f.time-f.sungAt)/.52);
    floor.position.set(p.x,p.y-5*(1-u)**3,p.z);
    row.position.y=p.y;
  }
  return {floor,row,update};
}

// A short arc of notes is both a sightline across the channel and a
// jump gauge. Keep the pads themselves clear for Pip's landing.
function arc(d,x,z,dx,dz,y,dy,t,still){
  for(let j=0;j<3;j++){
    // Along the camera axis, keep the notes clear of Pip's antenna.
    const u=dz?.26+.255*j:.33+.17*j;
    const px=x+u*dx-(dz?(Math.sign(x)||1)*.95:0),pz=z+u*dz;
    const pulse=still?0:max(0,sin(6.5*t-j*1.38))**3;
    const py=y+dy*u+1.68*sin(PI*u)+.17*pulse;
    for(const rim of [true,false]){
      const c=rim?rail:pulse>.6?ivory:mint,w=rim?.11:0;
      d.fleck(px-.057,py,pz,-.41,.42+w,.31+w,c);
      d.fleck(px+.092,py+.226,pz-.182,0,.116+w,.59+w,c);
    }
  }
}

export function drawCrossing(instrument,d,f,still){
  const {hero:h,time:t,mask,surface:s,block}=f;
  const {steps:[west,key,heart],soundcheck:p}=block;
  const b=f.soundcheck;
  if(b&&!b.hit&&(!b.passed||b.returned||t-b.at<BAR.lead+BAR.flight)){
    d.surface(p,f.height);
    drawRoll(instrument.row,d,b,t,still);
  }
  if(!f.started||f.fall||abs(h.z-heart.z)>10||abs(h.x)>23)return;
  const near=s===heart||s===key;
  if(near&&mask===7){
    arc(d,s.x,s.z,0,p.z-s.z,s.y-f.height,p.y-s.y,t,still);
  }else if(s===p){
    if(b?.hit)arc(d,h.x,p.z,0,-5,0,0,t,still);
  }else if(mask===3||mask===5||mask===7){
    const dir=mask===3?1:mask===5?-1:-Math.sign(h.x);
    const from=dir>0?key:heart,to=dir>0?heart:key;
    const lip=west.x+west.w/2-1.25;
    if(near){
      const end=s===from?to:{x:-lip*dir,y:west.y};
      arc(d,s.x,s.z,end.x-s.x,0,s.y-f.height,end.y-s.y,t,still);
    }else if(s.index===(dir>0?1:2)){
      arc(d,lip*dir,key.z,from.x-lip*dir,0,west.y-f.height,from.y-west.y,t,still);
    }
  }
}
