import {GUARD} from '../combat/fight.js';

const sides=[-1,1];
function diamond(c,x,y,w,h){
  c.moveTo(x,y-h);c.lineTo(x+w,y);c.lineTo(x,y+h);c.lineTo(x-w,y);c.closePath();
}

// Draw back for the first 100 ms, then spring onto the guard ring. Sample
// contact time directly so a late lock, hitstop or slow lesson stays in sync.
export function drawCatchDiamonds(view,h,cx,due,reserve){
  const c=view.ctx;
  if(!c)return;
  const ready=due<=GUARD;
  let gap=1.03,width=ready?1:.78,height=width;
  if(!ready&&!view.reduce){
    const lead=Math.min(1,Math.max(0,due-.32)/.10);
    const pull=1-lead*lead;
    const spring=(Math.max(0,.32-due)/(.32-GUARD))**2;
    gap+=.48+.26*pull-.74*spring;
    width+=-.22*pull+.37*spring;
    height+=.22*pull-.40*spring;
  }
  c.save?.();
  try{
    for(const side of sides){
      const [x,y]=view.screen(h.x+side*gap,.093,h.z);
      const r=Math.min(27,Math.max(17,Math.abs(x-cx)*.29));
      const rx=r*width,ry=r*height;
      reserve(x,y,rx+6,ry+6);
      c.beginPath();
      diamond(c,x,y,rx,ry);
      // Hollow until the actual input window. Both contours share one stroke
      // and fill, and the change to solid works even with motion disabled.
      if(!ready)diamond(c,x,y,.42*rx,.42*ry);
      c.lineWidth=8;c.strokeStyle='#10152c';c.stroke();
      c.fillStyle=ready?'#57ffe1':'#fff4cf';c.fill('evenodd');
      if(ready){c.lineWidth=2.5;c.strokeStyle='#ffffff';c.stroke();}
    }
  }finally{
    c.restore?.();
  }
}
