// The first real catch is the lesson. Nothing changes the contact check,
// its 120 Hz step or the direction of a button press.
import {GUARD} from '../combat/fight.js';
import {catchIn} from '../core/timing.js';

export class FirstCatch {
  constructor(touch=false){
    this.tap=touch?'TAP PRISM':'TAP X';
    this.done=false;
    this.reset();
  }
  reset(){
    this.ready=false;
    this.label='';
    this.rate=1;
  }
  step(f,overview=false){
    if(this.done)return;
    const h=f.hero;
    const beach=f.compact&&!f.tuned&&!f.mask&&f.surface.index===0;
    const canAct=beach&&f.started&&f.status==='live'&&!overview&&!f.air&&!f.fall&&
      !h.inv&&!h.parry&&!h.guardHeld&&h.phase!=='stun'&&h.phase!=='dash';
    const due=canAct?catchIn(f):Infinity;
    if(due<=0||due>=.42){
      // A passing white preview may disappear as Pip walks out of range.
      // Only spend the lesson on a real mint window, a catch or a KO.
      this.done=(!overview&&this.ready)||!!(f.tuned&1);
      this.reset();
      return;
    }
    this.ready=due<=GUARD;
    // Running straight through the first windup can put the water within
    // dash range. Keep the stop instruction until the stick is neutral.
    this.label=this.ready?(h.move?'STOP THEN '+this.tap:this.tap):
      h.move?'STOP MOVING':'GET READY';
    // Ease only the last fraction of the tell. A player has just over
    // half a second to recognize mint. Hitstop always runs at normal speed.
    const p=Math.min(1,(.42-due)/(.42-GUARD));
    const mintRate=GUARD/.58;
    this.rate=f.freeze>0?1:1-(1-mintRate)*p*p*(3-2*p);
  }
}

// Keep the prompt below the contact diamonds so it can't hide the attacker
// or the singer. Text and the light/dark inversion carry the same cue.
export function drawCatchCue(c,lesson,x,y,reduce){
  const ink='#10162e',mint='#68ffde',pale='#fff4cf';
  const ready=lesson.ready;
  c.save();
  c.translate(x,y);
  c.font='italic 1000 40px Arial Black, sans-serif';
  const w=Math.ceil(c.measureText(lesson.label).width/2)+24;
  c.beginPath();
  c.moveTo(-w+6,-30);c.lineTo(w+6,-30);
  c.lineTo(w-6,30);c.lineTo(-w-6,30);c.closePath();
  c.fillStyle=ready?mint:ink;
  c.lineWidth=10;c.strokeStyle=ink;
  c.stroke();c.fill();
  c.fillStyle=ready?ink:pale;
  c.fillText(lesson.label,0,1);
  const slide=reduce||ready?0:23*lesson.rate;
  for(const side of [-1,1]){
    const edge=side*(w+14+slide);
    c.beginPath();
    c.moveTo(edge,0);c.lineTo(edge+side*19,-22);c.lineTo(edge+side*19,22);c.closePath();
    c.stroke();c.fillStyle=ready?mint:pale;c.fill();
  }
  c.restore();
  return w+40+slide;
}
